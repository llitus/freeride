// Freeride Summit · Multiplayer server on Cloudflare (Worker + one Durable Object per room).
// ---------------------------------------------------------------------------------------------
// Every rider opens one WebSocket to wss://<worker>/room/<app>/<room>. The room only forwards
// messages: it never looks inside the game data (the browsers validate everything they receive).
// Client -> server: {a:'st'|'chat', d:<data>, to?:<peer id>}
// Server -> client: {type:'hi', id, peers:[ids]} · {type:'join', id} · {type:'leave', id} · {a, d, from}
// The text 'ping' is answered with 'pong' by Cloudflare itself without waking the room (keep-alive, ping time).
// Uses the hibernation API, so an idle room costs nothing.
// ---------------------------------------------------------------------------------------------
import {DurableObject} from 'cloudflare:workers';

const ORIGINS=[/^https:\/\/llitus\.github\.io$/,/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const MAX_PEERS=60,MAX_MSG=4096,ACTIONS=new Set(['st','chat']),NAME_RE=/^[A-Za-z0-9_-]{1,64}$/;

export default {
 async fetch(req,env){try{return await route(req,env)}catch(e){console.error("worker",e.stack||e);return new Response("Fehler",{status:500})}}
};
async function route(req,env){{
  const url=new URL(req.url),m=url.pathname.match(/^\/room\/([^/]+)\/([^/]+)$/);
  if(!m)return new Response('Freeride Summit Multiplayer',{status:200});
  if(req.headers.get('Upgrade')!=='websocket')return new Response('WebSocket erwartet',{status:426});
  const origin=req.headers.get('Origin')||'';
  if(!ORIGINS.some(r=>r.test(origin)))return new Response('Nicht erlaubt',{status:403});
  if(!NAME_RE.test(m[1])||!NAME_RE.test(m[2]))return new Response('Ungültiger Raum',{status:400});
  const stub=env.MOUNTAIN.get(env.MOUNTAIN.idFromName(m[1]+'/'+m[2]));
  return stub.fetch(req)
 }
};

export class Mountain extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);
  try{this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping","pong"))}catch(e){console.error("auto",e.stack||e)}
 }
 peers(){return this.ctx.getWebSockets().filter(ws=>ws.deserializeAttachment()?.id)}
 async fetch(req){try{return this.accept()}catch(e){console.error("room",e.stack||e);return new Response("Fehler",{status:500})}}
 accept(){
  const list=this.peers();
  if(list.length>=MAX_PEERS)return new Response('Berg voll',{status:503});
  const pair=new WebSocketPair(),[client,server]=Object.values(pair);
  const id=crypto.randomUUID().replace(/-/g,'').slice(0,16);
  this.ctx.acceptWebSocket(server);
  server.serializeAttachment({id,n:0,win:Date.now()});
  server.send(JSON.stringify({type:'hi',id,peers:list.map(ws=>ws.deserializeAttachment().id)}));
  this.broadcast(JSON.stringify({type:'join',id}),server);
  return new Response(null,{status:101,webSocket:client})
 }
 broadcast(text,except){for(const ws of this.ctx.getWebSockets())if(ws!==except)try{ws.send(text)}catch{}}
 async webSocketMessage(ws,raw){
  if(typeof raw!=='string'||raw.length>MAX_MSG)return;
  const me=ws.deserializeAttachment();if(!me?.id)return;
  // Simple flood guard: at most 60 messages per second per rider.
  const now=Date.now();if(now-me.win>1000){me.win=now;me.n=0}if(++me.n>60){if(me.n===61)ws.serializeAttachment(me);return}
  if(me.n%10===1)ws.serializeAttachment(me);
  let msg;try{msg=JSON.parse(raw)}catch{return}
  if(!msg||!ACTIONS.has(msg.a))return;
  const out=JSON.stringify({a:msg.a,d:msg.d,from:me.id});
  if(typeof msg.to==='string'){for(const o of this.ctx.getWebSockets())if(o.deserializeAttachment()?.id===msg.to){try{o.send(out)}catch{}break}}
  else this.broadcast(out,ws)
 }
 async webSocketClose(ws){this.leave(ws)}
 async webSocketError(ws){this.leave(ws)}
 leave(ws){
  const me=ws.deserializeAttachment();if(!me?.id)return;
  ws.serializeAttachment({});try{ws.close(1000,'bye')}catch{}
  this.broadcast(JSON.stringify({type:'leave',id:me.id}),ws)
 }
}
