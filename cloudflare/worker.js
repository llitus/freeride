// Freeride Summit · Multiplayer server on Cloudflare (Worker + one Durable Object per room).
// ---------------------------------------------------------------------------------------------
// Riders:  wss://<worker>/room/<app>/<room>?n=<name>&u=<session id>&v=<version>
// Admins:  wss://<worker>/admin/<app>/<room>, first message {cmd:'auth', key}. The key is the Cloudflare
//          secret ADMIN_KEY (set with `wrangler secret put ADMIN_KEY`), it never appears in any code.
//
// Rider -> server: {a:'st'|'chat', d, to?}              Server -> rider: {type:'hi'|'join'|'leave'}, {a, d, from}
//                                                        and {type:'sys', kind:...} for admin actions.
// The text 'ping' is answered with 'pong' by Cloudflare itself (keep-alive, ping time).
// The room forwards game data without looking inside, except the name (bans) and chat text (filter, log).
// ---------------------------------------------------------------------------------------------
import {DurableObject} from 'cloudflare:workers';

const ORIGINS=[/^https:\/\/llitus\.github\.io$/,/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const MAX_PEERS=60,MAX_MSG=4096,MAX_ADMIN_MSG=20000,ACTIONS=new Set(['st','chat']),ROOM_RE=/^[A-Za-z0-9_-]{1,64}$/;
const NAME_RE=/^[A-Za-z0-9ÄÖÜäöüß_-]{1,16}$/,UID_RE=/^[a-z0-9]{6,20}$/;
const lower=s=>String(s||'').toLowerCase();
const today=()=>new Date().toISOString().slice(0,10);

export default {
 async fetch(req,env){try{return await route(req,env)}catch(e){console.error('worker',e&&e.stack||e);return new Response('Fehler',{status:500})}}
};
async function route(req,env){
 const url=new URL(req.url),m=url.pathname.match(/^\/(room|admin)\/([^/]+)\/([^/]+)$/);
 if(!m)return new Response('Freeride Summit Multiplayer',{status:200});
 if(req.headers.get('Upgrade')!=='websocket')return new Response('WebSocket erwartet',{status:426});
 if(!ORIGINS.some(r=>r.test(req.headers.get('Origin')||'')))return new Response('Nicht erlaubt',{status:403});
 if(!ROOM_RE.test(m[2])||!ROOM_RE.test(m[3]))return new Response('Ungültiger Raum',{status:400});
 return env.MOUNTAIN.get(env.MOUNTAIN.idFromName(m[2]+'/'+m[3])).fetch(req)
}

export class Mountain extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);
  try{this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))}catch{}
  this.ctx.blockConcurrencyWhile(async()=>{
   const g=async(k,d)=>(await this.ctx.storage.get(k))??d;
   this.s={bans:await g('bans',[]),mutes:await g('mutes',[]),frozen:await g('frozen',[]),filter:await g('filter',[]),world:await g('world',null),
    announce:await g('announce',null),countdown:await g('countdown',null),chat:await g('chat',[]),stats:await g('stats',{})};
   this.msgs=0
  })
 }
 // ---- helpers ------------------------------------------------------------------------------------
 info(ws){return ws.deserializeAttachment()||{}}
 setInfo(ws,o){ws.serializeAttachment(o)}
 riders(){return this.ctx.getWebSockets().filter(ws=>this.info(ws).role==='p')}
 admins(){return this.ctx.getWebSockets().filter(ws=>{const i=this.info(ws);return i.role==='a'&&i.auth})}
 send(ws,o){try{ws.send(typeof o==='string'?o:JSON.stringify(o))}catch{}}
 toRiders(o,except){const t=JSON.stringify(o);for(const ws of this.riders())if(ws!==except)this.send(ws,t)}
 toAdmins(o){const t=typeof o==='string'?o:JSON.stringify(o);for(const ws of this.admins())this.send(ws,t)}
 save(k){return this.ctx.storage.put(k,this.s[k])}
 live(list){const now=Date.now();return list.filter(b=>!b.until||b.until>now)}
 match(list,name,uid){const n=lower(name);return this.live(list).find(b=>(b.name&&b.name===n)||(b.uid&&uid&&b.uid===uid))}
 badWord(text){const t=lower(text);return this.s.filter.find(w=>w&&t.includes(w))}
 clean(text){let t=String(text);for(const w of this.s.filter){if(!w)continue;t=t.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),m=>'*'.repeat(m.length))}return t}
 banList(){const b=this.live(this.s.bans);return {names:b.map(x=>x.name).filter(Boolean),uids:b.map(x=>x.uid).filter(Boolean)}}
 peerRow(ws){const i=this.info(ws);return {id:i.id,name:i.name||'',uid:i.uid||'',v:i.v||'',since:i.since}}
 count(name){
  const d=today(),st=this.s.stats,day=st[d]||(st[d]={names:[],peak:0,msgs:0,joins:0});
  if(name&&!day.names.includes(lower(name))&&day.names.length<2000)day.names.push(lower(name));
  day.peak=Math.max(day.peak,this.riders().length);
  for(const k of Object.keys(st).sort().slice(0,-30))delete st[k]
 }
 adminState(){
  this.flushStats();
  return {type:'admin',peers:this.riders().map(ws=>this.peerRow(ws)),frozen:this.s.frozen,chat:this.s.chat,bans:this.live(this.s.bans),mutes:this.live(this.s.mutes),
   filter:this.s.filter,world:this.s.world,announce:this.s.announce,countdown:this.s.countdown,stats:this.s.stats,now:Date.now()}
 }
 flushStats(){if(this.msgs){const d=today(),st=this.s.stats;(st[d]||(st[d]={names:[],peak:0,msgs:0,joins:0})).msgs+=this.msgs;this.msgs=0}return this.save('stats')}
 // Close a rider with a message the game shows (kick, ban, bad name).
 drop(ws,kind,extra={}){this.send(ws,{type:'sys',kind,...extra});const i=this.info(ws);this.setInfo(ws,{...i,role:'gone'});try{ws.close(4000,kind)}catch{}
  if(i.role==='p'){this.toRiders({type:'leave',id:i.id});this.toAdmins({type:'leave',id:i.id})}}
 // ---- connect ------------------------------------------------------------------------------------
 async fetch(req){
  const url=new URL(req.url),admin=url.pathname.startsWith('/admin/');
  const pair=new WebSocketPair(),[client,server]=Object.values(pair);
  const id=crypto.randomUUID().replace(/-/g,'').slice(0,16);
  this.ctx.acceptWebSocket(server);
  if(admin){this.setInfo(server,{id,role:'a',auth:false,tries:0,since:Date.now()});return new Response(null,{status:101,webSocket:client})}
  const name=url.searchParams.get('n')||'',uid=url.searchParams.get('u')||'',v=(url.searchParams.get('v')||'').slice(0,12);
  const info={id,role:'p',name:NAME_RE.test(name)?name:'',uid:UID_RE.test(uid)?uid:'',v,since:Date.now(),n:0,win:Date.now()};
  this.setInfo(server,info);
  const ban=this.match(this.s.bans,info.name,info.uid);
  if(ban){this.drop(server,'banned',{until:ban.until,reason:ban.reason||''});return new Response(null,{status:101,webSocket:client})}
  if(info.name&&this.badWord(info.name)){this.drop(server,'badname');return new Response(null,{status:101,webSocket:client})}
  const others=this.riders().filter(ws=>ws!==server);
  if(others.length>=MAX_PEERS){this.drop(server,'full');return new Response(null,{status:101,webSocket:client})}
  this.send(server,{type:'hi',id,peers:others.map(ws=>this.info(ws).id)});
  this.send(server,{type:'sys',kind:'state',world:this.s.world,announce:this.s.announce,countdown:this.s.countdown,bans:this.banList(),
   muted:!!this.match(this.s.mutes,info.name,info.uid),frozen:this.s.frozen.includes(lower(info.name))});
  this.toRiders({type:'join',id},server);
  this.count(info.name);const d=this.s.stats[today()];d.joins++;this.save('stats');
  this.toAdmins({type:'join',...this.peerRow(server)});
  return new Response(null,{status:101,webSocket:client})
 }
 // ---- messages -----------------------------------------------------------------------------------
 async webSocketMessage(ws,raw){
  if(typeof raw!=='string')return;
  const me=this.info(ws);
  if(me.role==='a')return this.adminMessage(ws,me,raw);
  if(me.role!=='p'||raw.length>MAX_MSG)return;
  const now=Date.now();if(now-me.win>1000){me.win=now;me.n=0}
  if(++me.n>60){if(me.n===61)this.setInfo(ws,me);return}
  this.msgs++;
  let msg;try{msg=JSON.parse(raw)}catch{return}
  if(!msg||!ACTIONS.has(msg.a))return;
  if(msg.a==='st'&&msg.d&&typeof msg.d.n==='string'&&msg.d.n!==me.name&&NAME_RE.test(msg.d.n)){
   // Name known or changed: check bans and the word filter again.
   me.name=msg.d.n;if(typeof msg.d.u==='string'&&UID_RE.test(msg.d.u))me.uid=msg.d.u;this.setInfo(ws,me);
   const ban=this.match(this.s.bans,me.name,me.uid);if(ban)return this.drop(ws,'banned',{until:ban.until,reason:ban.reason||''});
   if(this.badWord(me.name))return this.drop(ws,'badname');
   if(this.s.frozen.includes(lower(me.name)))this.send(ws,{type:'sys',kind:'freeze',on:true});
   this.count(me.name);this.toAdmins({type:'peer',...this.peerRow(ws)})
  }else if(me.n%10===1)this.setInfo(ws,me);
  if(msg.a==='chat'){
   if(this.match(this.s.mutes,me.name,me.uid)){this.send(ws,{type:'sys',kind:'muted',on:true});return}
   if(typeof msg.d!=='string')return;
   msg.d=this.clean(msg.d.slice(0,240));
   this.s.chat.push({t:now,name:me.name,id:me.id,text:msg.d});if(this.s.chat.length>150)this.s.chat.splice(0,this.s.chat.length-150);this.save('chat');
  }
  const out=JSON.stringify({a:msg.a,d:msg.d,from:me.id});
  if(typeof msg.to==='string'){for(const o of this.riders())if(this.info(o).id===msg.to){this.send(o,out);break}}
  else this.toRiders(out,ws);
  this.toAdmins(out)
 }
 // ---- admin --------------------------------------------------------------------------------------
 async adminMessage(ws,me,raw){
  if(raw.length>MAX_ADMIN_MSG)return;
  let c;try{c=JSON.parse(raw)}catch{return}
  if(!c||typeof c.cmd!=='string')return;
  if(!me.auth){
   if(c.cmd!=='auth')return;
   const key=String(this.env.ADMIN_KEY||'').trim();
   if(!key){this.send(ws,{type:'auth',ok:false,why:'Auf dem Server ist noch kein Admin-Passwort gesetzt.'});return}
   if(!safeEqual(String(c.key||'').trim(),key)){
    me.tries=(me.tries||0)+1;this.setInfo(ws,me);this.send(ws,{type:'auth',ok:false,why:'Falsches Passwort.'});
    if(me.tries>=3)try{ws.close(4001,'auth')}catch{}
    return
   }
   me.auth=true;this.setInfo(ws,me);this.send(ws,{type:'auth',ok:true});this.send(ws,this.adminState());return
  }
  const findRider=()=>this.riders().find(o=>this.info(o).id===c.id);
  const target=()=>{const r=c.id&&findRider();if(r){const i=this.info(r);return {name:lower(i.name),uid:i.uid,label:i.name}}
   if(c.name)return {name:lower(c.name),uid:'',label:c.name};return null};
  const until=()=>Number(c.minutes)>0?Date.now()+Number(c.minutes)*60000:0;
  const ok=t=>this.send(ws,{type:'ok',text:t});
  switch(c.cmd){
   case 'state':this.send(ws,this.adminState());break;
   case 'kick':{const r=findRider();if(r){this.drop(r,'kick',{reason:String(c.reason||'').slice(0,120)});ok('Gekickt')}break}
   case 'ban':{
    const t=target();if(!t)break;
    this.s.bans=this.live(this.s.bans).filter(b=>b.name!==t.name);
    this.s.bans.push({name:t.name,uid:t.uid,label:t.label,until:until(),reason:String(c.reason||'').slice(0,120),at:Date.now()});await this.save('bans');
    for(const r of this.riders()){const i=this.info(r);if(lower(i.name)===t.name||(t.uid&&i.uid===t.uid))this.drop(r,'banned',{until:until(),reason:String(c.reason||'')})}
    this.toRiders({type:'sys',kind:'bans',bans:this.banList()});ok(t.label+' gebannt');this.send(ws,this.adminState());break}
   case 'unban':{this.s.bans=this.live(this.s.bans).filter(b=>b.name!==lower(c.name));await this.save('bans');
    this.toRiders({type:'sys',kind:'bans',bans:this.banList()});ok('Entbannt');this.send(ws,this.adminState());break}
   case 'mute':{
    const t=target();if(!t)break;
    this.s.mutes=this.live(this.s.mutes).filter(b=>b.name!==t.name);this.s.mutes.push({name:t.name,uid:t.uid,label:t.label,until:until(),at:Date.now()});await this.save('mutes');
    for(const r of this.riders()){const i=this.info(r);if(lower(i.name)===t.name)this.send(r,{type:'sys',kind:'muted',on:true,until:until()})}
    ok(t.label+' stummgeschaltet');this.send(ws,this.adminState());break}
   case 'freeze':{
    const t=target();if(!t||!t.name)break;const on=!!c.on;
    this.s.frozen=this.s.frozen.filter(n=>n!==t.name);if(on)this.s.frozen.push(t.name);await this.save('frozen');
    for(const r of this.riders()){const i=this.info(r);if(lower(i.name)===t.name)this.send(r,{type:'sys',kind:'freeze',on})}
    ok(t.label+(on?' eingefroren':' aufgetaut'));this.send(ws,this.adminState());break}
   case 'unmute':{this.s.mutes=this.live(this.s.mutes).filter(b=>b.name!==lower(c.name));await this.save('mutes');
    for(const r of this.riders()){const i=this.info(r);if(lower(i.name)===lower(c.name))this.send(r,{type:'sys',kind:'muted',on:false})}
    ok('Stummschaltung aufgehoben');this.send(ws,this.adminState());break}
   case 'announce':{
    const text=String(c.text||'').slice(0,200);if(!text)break;
    this.s.announce={text,until:Date.now()+Math.min(3600,Math.max(3,Number(c.secs)||8))*1000};await this.save('announce');
    this.toRiders({type:'sys',kind:'announce',announce:this.s.announce});ok('Ansage gesendet');break}
   case 'countdown':{
    const text=String(c.text||'').slice(0,120);
    this.s.countdown=c.minutes>0&&text?{text,at:Date.now()+Number(c.minutes)*60000}:null;await this.save('countdown');
    this.toRiders({type:'sys',kind:'countdown',countdown:this.s.countdown});ok(this.s.countdown?'Countdown läuft':'Countdown beendet');break}
   case 'world':{
    this.s.world=c.world&&typeof c.world==='object'?{tod:Math.max(0,Math.min(9,Number(c.world.tod)|0)),snow:!!c.world.snow}:null;await this.save('world');
    this.toRiders({type:'sys',kind:'world',world:this.s.world});ok(this.s.world?'Wetter für alle gesetzt':'Wetter wieder frei');break}
   case 'teleport':{
    const x=Number(c.x),z=Number(c.z);if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>3000||Math.abs(z)>3000)break;
    const msg={type:'sys',kind:'teleport',x,z};
    if(c.all){this.toRiders(msg);ok('Alle teleportiert')}else{const r=findRider();if(r){this.send(r,msg);ok('Teleportiert')}}break}
   case 'whisper':{const r=findRider(),text=String(c.text||'').slice(0,200);if(r&&text){this.send(r,{type:'sys',kind:'whisper',text});ok('Nachricht gesendet')}break}
   case 'filter':{
    this.s.filter=(Array.isArray(c.words)?c.words:[]).map(w=>lower(w).trim()).filter(w=>w.length>=2).slice(0,300);await this.save('filter');
    for(const r of this.riders()){const i=this.info(r);if(i.name&&this.badWord(i.name))this.drop(r,'badname')}
    ok('Wortfilter gespeichert');break}
   case 'clearChat':{this.s.chat=[];await this.save('chat');ok('Chat-Verlauf geleert');this.send(ws,this.adminState());break}
  }
 }
 async webSocketClose(ws){this.leave(ws)}
 async webSocketError(ws){this.leave(ws)}
 leave(ws){
  const me=this.info(ws);if(!me.id||me.role==='gone')return;
  this.setInfo(ws,{...me,role:'gone'});try{ws.close(1000,'bye')}catch{}
  if(me.role==='p'){this.toRiders({type:'leave',id:me.id});this.toAdmins({type:'leave',id:me.id});this.flushStats()}
 }
}
// Compare without leaking the length of the matching prefix through timing.
function safeEqual(a,b){
 const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let d=x.length^y.length;
 for(let i=0;i<Math.max(x.length,y.length);i++)d|=(x[i]||0)^(y[i]||0);return d===0
}
