// Node 22+, faye-websocket. All network traffic stays on loopback. Run the
// unmodified client transport and Worker routing with a local Durable Object
// adapter. No Cloudflare credentials or real player data are used.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),http=require('node:http');
const {setTimeout:sleep}=require('node:timers/promises');
const Faye=require('faye-websocket');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const origin='https://llitus.github.io',app='freeride-summit-multiplayer-v1-v15';
const rooms=new Map(),clients=[],links=[],upgrades=new WeakMap();
let pair;
class LocalResponse{
 constructor(body,options){
  if(options?.status===101)return options;
  return new Response(body,options)
 }
}
// Optional argument: the trusted local 1.8.4 Worker for compatibility tests.
const legacy=process.argv[2];
const {Mountain,worker}=vm.runInNewContext(
 (legacy?fs.readFileSync(legacy,'utf8'):read('cloudflare/worker.js')).replace("import {DurableObject} from 'cloudflare:workers';",'')
 .replace('export default {','const worker={').replaceAll('export class','class')+'\n;({Mountain,worker})',
 {URL,Response:LocalResponse,Request,console,crypto,TextEncoder,WebSocketPair:class{constructor(){return {0:{},1:pair}}},
 DurableObject:class{constructor(ctx,env){this.ctx=ctx;this.env=env}}}
);
const env={MOUNTAIN:{idFromName:s=>s,get(key){
 if(!rooms.has(key)){
  const sockets=new Set(),data=new Map();
  let ready;
  const ctx={
   storage:{async get(k){return data.get(k)},async put(k,v){data.set(k,structuredClone(v))}},
   getWebSockets:()=>[...sockets],
   blockConcurrencyWhile(fn){ready=fn();return ready},
   acceptWebSocket(s){
    sockets.add(s);
    s.ws.on('message',e=>instance.webSocketMessage(s,e.data));
    s.ws.on('close',()=>{sockets.delete(s);instance.webSocketClose(s)})
   }
  };
  const instance=new Mountain(ctx,env);
  rooms.set(key,{instance,async fetch(req){
   await ready;
   if(upgrades.has(req)){
    const [request,socket,head]=upgrades.get(req),ws=new Faye(request,socket,head);
    pair={ws,send:s=>ws.send(s),close:(...args)=>ws.close(...args),
     serializeAttachment(v){this.value=structuredClone(v)},deserializeAttachment(){return structuredClone(this.value)}}
   }
   return instance.fetch(req)
  }})
 }
 return rooms.get(key)
}}};
const server=http.createServer(async(req,res)=>{
 let body='';for await(const s of req)body+=s;
 const response=await worker.fetch(new Request(base+req.url,{method:req.method,headers:req.headers,body}),env);
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text())
});
server.on('upgrade',async(req,socket,head)=>{
 const r=new Request(base+req.url,{headers:req.headers});
 upgrades.set(r,[req,socket,head]);
 const res=await worker.fetch(r,env);
 if(res.status!==101)socket.destroy()
});
let base;
const until=async(label,check)=>{
 const end=Date.now()+6500;
 while(!check()){if(Date.now()>end)throw Error('timeout: '+label);await sleep(20)}
 console.log('PASS',label)
};
function context(block){
 return {
  location:{hostname:'llitus.github.io'},performance,URLSearchParams,AbortController,setInterval,clearInterval,setTimeout,clearTimeout,
  addEventListener(){},removeEventListener(){},document:{hidden:false,addEventListener(){},removeEventListener(){}},
  WebSocket:class{constructor(url){
   if(block)throw Error('Simulated restricted network');
   const ws=new Faye.Client(url,[],{headers:{Origin:origin}});clients.push(ws);return ws
  }},
  fetch:async(url,opts)=>{
   const response=await fetch(url,{...opts,headers:{Origin:origin}});
   assert.equal(response.headers.get('access-control-allow-origin'),origin);return response
  }
 };
}
async function testPage(block){
 const doc=context(block),elements={start:{},result:{},ws:{dataset:{}},https:{dataset:{}}};
 doc.crypto=crypto;doc.document.getElementById=k=>elements[k];
 const script=read('verbindung.html').split('<script>')[1].split('</script>')[0];
 vm.runInNewContext(read('js/relay.js').replace(/wss:[^']+/,base.replace('http','ws'))+'\n'+script,doc);
 await elements.start.onclick();
 assert.equal(elements.start.disabled,false);
 assert.equal(elements.ws.dataset.good,block?'no':'yes',elements.result.textContent);
 assert.equal(elements.https.dataset.good,'yes',elements.result.textContent);
 console.log('PASS connection test page',block?'without WebSocket':'with both transports')
}
function join(name,block=false,room='berg'){
 const make=vm.runInNewContext(read('js/relay.js')+'\nmountainLink',context(block));
 const c={modes:[],states:[],msgs:[],sys:[]};
 const u=crypto.randomUUID().replaceAll('-','').slice(0,12);
 const link=make({base:base.replace('http','ws'),app,room,identity:()=>({n:name,u,v:'1.8.46'}),
  radio:m=>{if(m)c.clock=m},system:m=>c.sys.push(m),status:m=>c.modes.push(m)});
 links.push(link);c.link=link;
 const st=link.makeAction('st'),chat=link.makeAction('chat');
 st.onMessage(d=>c.states.push(d));chat.onMessage(m=>c.msgs.push(m));
 c.next=()=>{const s=Array(27).fill(0);s[0]=16;s[2]=988;s[11]=8;link.nextSong({s,n:name,u})};
 c.send=x=>{const s=Array(27).fill(0);s[0]=x;s[10]=3;return st.send({s,n:name,u,t:performance.now(),mark:[55,x,0,490]})};
 c.say=m=>chat.send(m);c.has=x=>c.states.some(d=>d.s[0]===x);c.count=()=>Object.keys(link.getPeers()).length;
 return c
}
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 base='http://127.0.0.1:'+server.address().port;
 const url=base+'/sync/'+app+'/berg';
 const post=(body,from=origin)=>fetch(url,{method:'POST',headers:{Origin:from},body:JSON.stringify(body)});
 if(!legacy){
 assert.equal((await post({},'https://example.invalid')).status,403);
 assert.equal((await post({token:'invalid'})).status,410);
 console.log('PASS origin and session checks');
 }
 const a=join('Alpha'),b=join('Bravo'),isolated=join('Local',false,'test');
 await until('two WebSocket clients join',()=>a.count()===1&&b.count()===1&&isolated.modes.includes('ws'));
 assert.equal(isolated.count(),0);await isolated.link.leave();
 const envelopes=[];
 clients[1].on('message',e=>{if(e.data!=='pong')envelopes.push(JSON.parse(e.data))});
 await a.send(1);await b.send(2);
 await until('WS movement both directions',()=>a.has(2)&&b.has(1));
 await a.say('Ski');await until('WS chat',()=>b.msgs.includes('Ski'));
 if(legacy){
  assert(envelopes.some(msg=>typeof msg==='string'&&JSON.parse(msg).a==='st'));
  console.log('PASS legacy double encoding reproduced and decoded');return
 }
 assert(envelopes.some(msg=>msg.a==='st')&&envelopes.some(msg=>msg.a==='chat'));
 assert(envelopes.every(msg=>typeof msg==='object'));
 console.log('PASS one JSON layer on wire for old and new clients');
 const c=join('Charlie',true);
 await until('blocked WebSocket falls back to HTTP in same room',()=>c.modes.includes('https')&&c.count()===2&&a.count()===2);
 await a.send(3);await a.send(4);await c.send(5);await b.say('Hello');await c.say('Hi');
 await until('mixed movement and chat both directions',()=>c.has(4)&&a.has(5)&&b.has(5)&&a.msgs.includes('Hi')&&c.msgs.includes('Hello'));
 assert(c.states.some(d=>d.mark?.[1]===4)&&a.states.some(d=>d.mark?.[1]===5));
 await until('clock for all three clients',()=>[a,b,c].every(x=>Number.isFinite(x.clock?.now)));
 assert.equal(a.clock.origin,c.clock.origin);
 c.next();
 await until('HTTPS song change reaches WebSocket and HTTPS listeners',()=>c.clock.origin!==0&&c.clock.origin===a.clock.origin&&b.clock.origin===a.clock.origin);
 const playing=a.clock.origin;
 a.next();await until('shared skip cooldown',()=>a.sys.some(msg=>msg.kind==='cooldown'));
 assert.equal(a.clock.origin,playing);
 const m=rooms.get(app+'/berg').instance;
 assert.equal(m.riders().length,3);
 m.s.mutes=[{name:'charlie'}];await c.say('muted');
 await until('server enforces moderation on fallback',()=>c.sys.some(s=>s.kind==='muted'));
 assert(!a.msgs.includes('muted'));m.s.mutes=[];
 const first=m.riders().find(s=>m.info(s).name==='Alpha');
 first.ws.close(1000,'reset');
 await until('socket drop recovers without reload',()=>a.modes.at(-1)==='https'&&a.count()===2&&b.count()===2);
 await a.send(6);await c.send(7);
 await until('two HTTP clients exchange positions',()=>a.has(7)&&c.has(6)&&b.has(7));
 const poll=m.riders().find(s=>m.info(s).name==='Alpha');
 poll.last-=20000;m.nextSweep=0;m.sweep();
 await until('expired HTTP session rejoins over socket',()=>a.modes.at(-1)==='ws'&&b.count()===2);
 await a.send(8);await until('recovered position',()=>b.has(8));
 await c.link.leave();await until('explicit HTTP departure',()=>a.count()===1&&b.count()===1);
 await b.link.leave();await until('clean WebSocket departure',()=>a.count()===0);
 await a.link.leave();
 await Promise.all([testPage(false),testPage(true)]);
 await until('isolated test rooms clean up',()=>[...rooms.values()].every(r=>!r.instance.riders().length))
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 await Promise.all(links.map(x=>x.leave()));await sleep(150);
 for(const c of clients)c._stream?.destroy();
 server.closeAllConnections();server.close()
});
