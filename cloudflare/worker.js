// Freeride Summit · Multiplayer server on Cloudflare (Worker + one Durable Object per room).
// ---------------------------------------------------------------------------------------------
// Riders:  wss://<worker>/room/<app>/<room>?n=<name>&u=<session id>&v=<version>
// Admins:  wss://<worker>/admin/<app>/<room>, first message {cmd:'auth', key}. The key is the Cloudflare
//          secret ADMIN_KEY (set with `wrangler secret put ADMIN_KEY`), it never appears in any code.
//
// Rider -> server: {a:'st'|'chat', d, to?}              Server -> rider: {type:'hi'|'join'|'leave'}, {a, d, from}
//                                                        and {type:'sys', kind:...} for admin actions.
// HTTPS fallback: POST /sync/<app>/<room>. It goes to the same Mountain instance.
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
 async fetch(req,env){try{return await route(req,env)}catch(e){console.error('worker',e&&e.stack||e);return new Response('Error',{status:500})}}
};
async function route(req,env){
 const url=new URL(req.url),m=url.pathname.match(/^\/(room|admin|sync)\/([^/]+)\/([^/]+)$/);
 const am=url.pathname.match(/^\/acct\/([a-z]+)$/);if(am)return acctRoute(req,env,am[1]);
 if(!m)return new Response('Freeride Multiplayer',{status:200});
 const origin=req.headers.get('Origin')||'';
 if(!ORIGINS.some(r=>r.test(origin)))return new Response('Not allowed',{status:403});
 if(!ROOM_RE.test(m[2])||!ROOM_RE.test(m[3]))return new Response('Invalid room',{status:400});
 // Intentionally exclude the transport from the room key.
 const mountain=()=>env.MOUNTAIN.get(env.MOUNTAIN.idFromName(m[2]+'/'+m[3]));
 if(m[1]==='sync'){
  const headers={'Access-Control-Allow-Origin':origin,'Vary':'Origin','Cache-Control':'no-store',
   'Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json'};
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return new Response(null,{status:405,headers});
  if(Number(req.headers.get('Content-Length'))>8192)return new Response(null,{status:413,headers});
  const result=await mountain().fetch(req);
  return new Response(result.body,{status:result.status,headers})
 }
 if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket expected',{status:426});
 return mountain().fetch(req)
}

// Only the most recent position per rider is useful on a slow link. A separate
// bounded queue preserves chat and moderation events between HTTPS exchanges.
// Tokens are private to the polling client and never appear in rider metadata.
class PollRider{
 constructor(){
  this.events=[];this.positions=new Map();this.last=Date.now();this.info={}
 }
 enqueue(msg){
  if(this.closed)return;
  if(msg.a==='st'){this.positions.set(msg.from,msg);return}
  if(msg.type==='leave')this.positions.delete(msg.id);
  if(this.events.length>=64)this.events.shift();
  this.events.push(msg)
 }
 drain(){
  const events=[...this.positions.values(),...this.events];
  this.positions.clear();this.events.length=0;return events
 }
 close(){this.closed=true}
}

export class Mountain extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);
  this.pollers=new Map();this.nextSweep=0;
  try{this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))}catch{}
  this.ctx.blockConcurrencyWhile(async()=>{
   const g=async(k,d)=>(await this.ctx.storage.get(k))??d;
   this.s={radio:await g('radio',{origin:0,last:0}),bans:await g('bans',[]),mutes:await g('mutes',[]),frozen:await g('frozen',[]),filter:await g('filter',[]),world:await g('world',null),
    announce:await g('announce',null),countdown:await g('countdown',null),chat:await g('chat',[]),stats:await g('stats',{})};
   this.msgs=0
  })
 }
 // ---- helpers ------------------------------------------------------------------------------------
 info(ws){return ws instanceof PollRider?ws.info:ws.deserializeAttachment()||{}}
 setInfo(ws,o){if(ws instanceof PollRider)ws.info=o;else ws.serializeAttachment(o)}
 riders(){
  const online=this.ctx.getWebSockets().filter(ws=>this.info(ws).role==='p');
  for(const p of this.pollers.values())if(p.info.role==='p')online.push(p);
  return online
 }
 sweep(){
  const now=Date.now();
  if(now<this.nextSweep)return;
  this.nextSweep=now+1000;
  for(const [key,p] of this.pollers)if(now-p.last>15000){
   this.pollers.delete(key);this.leave(p)
  }
 }
 admins(){return this.ctx.getWebSockets().filter(ws=>{const i=this.info(ws);return i.role==='a'&&i.auth})}
 send(ws,o){if(ws instanceof PollRider){ws.enqueue(typeof o==='string'?JSON.parse(o):o);return}try{ws.send(typeof o==='string'?o:JSON.stringify(o))}catch{}}
 toRiders(o,except){
  const text=JSON.stringify(o);
  for(const ws of this.riders())if(ws!==except)this.send(ws,ws instanceof PollRider?o:text)
 }
 toAdmins(o){const t=typeof o==='string'?o:JSON.stringify(o);for(const ws of this.admins())this.send(ws,t)}
 save(k){return this.ctx.storage.put(k,this.s[k])}
 live(list){const now=Date.now();return list.filter(b=>!b.until||b.until>now)}
 match(list,name,uid){const n=lower(name);return this.live(list).find(b=>(b.name&&b.name===n)||(b.uid&&uid&&b.uid===uid))}
 badWord(text){const t=lower(text);return this.s.filter.find(w=>w&&t.includes(w))}
 clean(text){let t=String(text);for(const w of this.s.filter){if(!w)continue;t=t.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),m=>'*'.repeat(m.length))}return t}
 banList(){const b=this.live(this.s.bans);return {names:b.map(x=>x.name).filter(Boolean),uids:b.map(x=>x.uid).filter(Boolean)}}
 peerRow(ws){const i=this.info(ws);return {id:i.id,name:i.name||'',uid:i.uid||'',v:i.v||'',since:i.since}}
 // Every name of the last 30 days with the last day it was here.
 namesSeen(){const o={};for(const d of Object.keys(this.s.stats).sort())for(const n of this.s.stats[d].names)o[n]=d;return o}
 // Riders without a password have no account. The server keeps their name and Steez, so the admin can see and remove them too.
 async keepGuest(i){if(i.real&&this.env.ACCOUNTS&&i.name&&Number.isFinite(i.steez))try{await this.accounts('admin-guest',{name:i.name,steez:i.steez,since:i.since})}catch(e){console.error('guest',e&&e.message)}}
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
  // Only from the other mountain, see 'accounts' below: route() lets nothing but /room, /admin and /sync in.
  // Local tests and the connection test meet in rooms of their own and leave no names behind.
  if(/\/freeride-summit-multiplayer-v1-[a-z0-9]+\/berg$/.test(url.pathname))this.real=true;
  if(url.pathname==='/names')return new Response(JSON.stringify(this.namesSeen()));
  if(url.pathname.startsWith('/sync/'))return this.exchange(req);
  this.sweep();
  const pair=new WebSocketPair(),[client,server]=Object.values(pair);
  this.ctx.acceptWebSocket(server);
  if(admin)this.setInfo(server,{id:this.newId(),role:'a',auth:false,tries:0,since:Date.now()});
  else this.arrive(server,url.searchParams.get('n')||'',url.searchParams.get('u')||'',url.searchParams.get('v')||'');
  return new Response(null,{status:101,webSocket:client})
 }
 newId(){return crypto.randomUUID().replace(/-/g,'').slice(0,16)}
 async exchange(req){
  const reply=(obj,status=200)=>new Response(JSON.stringify(obj),{status});
  const raw=await req.text();
  if(raw.length>8192)return reply({},413);
  let b;try{b=JSON.parse(raw)}catch{return reply({},400)}
  if(!b||typeof b!=='object')return reply({},400);
  this.sweep();
  let key=b.token,p;
  if(key===undefined){
   if(typeof b.n!=='string'||!NAME_RE.test(b.n)||typeof b.u!=='string'||!UID_RE.test(b.u))return reply({},400);
   if(this.riders().length>=MAX_PEERS)return reply({events:[{type:'sys',kind:'full'}]},503);
   key=rndHex(24);p=new PollRider();this.pollers.set(key,p);
   this.arrive(p,b.n,b.u,String(b.v||''))
  }else{
   p=this.pollers.get(key);
   if(!p)return reply({},410);
   if(b.leave){this.pollers.delete(key);this.leave(p);return reply({})}
   if(!p.closed){
    p.last=Date.now();
    // Use the ordinary server message path for filtering, chat and admin controls.
    if(b.next)this.receive(p,JSON.stringify({a:'next',d:b.next}));
    if(b.state&&b.state.u===p.info.uid)this.receive(p,JSON.stringify({a:'st',d:b.state}));
    if(Array.isArray(b.chat))for(const d of b.chat.slice(0,5))this.receive(p,JSON.stringify({a:'chat',d}))
   }
  }
  if(p.closed){this.pollers.delete(key);return reply({events:p.drain()})}
  return reply({radio:this.clock(),token:key,events:p.drain(),peers:this.others(p)})
 }
 clock(){return {origin:this.s.radio.origin,now:Date.now()}}
 nextTrack(ws,state){
  const me=this.info(ws),s=state?.s;
  if(!Array.isArray(s)||s.length!==27||!s.every(Number.isFinite)||s[11]!==8||Math.abs(s[0]-16)>6||Math.abs(s[2]-988)>5||state.u!==me.uid)return;
  const now=Date.now(),r=this.s.radio;
  if(now-r.last<15000){this.send(ws,{type:'sys',kind:'cooldown'});return}
  // Track boundaries in ms, matching the three files in js/band.js.
  const t=(now-r.origin)%648840;
  r.origin=now-(t<207600?207600:t<435600?435600:0);r.last=now;
  this.save('radio');this.toRiders({type:'sys',kind:'radio',radio:this.clock()})
 }
 others(ws){return this.riders().filter(o=>o!==ws).map(o=>this.info(o).id)}
 arrive(server,name,uid,version){
  const id=this.newId(),v=version.slice(0,12);
  const info={id,role:'p',name:NAME_RE.test(name)?name:'',uid:UID_RE.test(uid)?uid:'',v,since:Date.now(),n:0,win:Date.now(),real:!!this.real};
  this.setInfo(server,info);
  const ban=this.match(this.s.bans,info.name,info.uid);
  if(ban){this.drop(server,'banned',{until:ban.until,reason:ban.reason||''});return}
  if(info.name&&this.badWord(info.name)){this.drop(server,'badname');return}
  const others=this.riders().filter(ws=>ws!==server);
  if(others.length>=MAX_PEERS){this.drop(server,'full');return}
  this.send(server,{type:'hi',id,radio:this.clock(),peers:others.map(ws=>this.info(ws).id)});
  this.send(server,{type:'sys',kind:'state',world:this.s.world,announce:this.s.announce,countdown:this.s.countdown,bans:this.banList(),
   muted:!!this.match(this.s.mutes,info.name,info.uid),frozen:this.s.frozen.includes(lower(info.name))});
  this.toRiders({type:'join',id},server);
  this.count(info.name);const d=this.s.stats[today()];d.joins++;this.save('stats');
  this.toAdmins({type:'join',...this.peerRow(server)});
 }
 // ---- messages -----------------------------------------------------------------------------------
 async webSocketMessage(ws,raw){
  this.sweep();
  if(raw==='ping'){try{ws.send('pong')}catch{}return}
  return this.receive(ws,raw)
 }
 receive(ws,raw){
  if(typeof raw!=='string')return;
  const me=this.info(ws);
  if(me.role==='a')return this.adminMessage(ws,me,raw);
  if(me.role!=='p'||raw.length>MAX_MSG)return;
  const now=Date.now();if(now-me.win>1000){me.win=now;me.n=0}
  if(++me.n>60)return;
  this.setInfo(ws,me);
  this.msgs++;
  let msg;try{msg=JSON.parse(raw)}catch{return}
  if(msg?.a==='next')return this.nextTrack(ws,msg.d);
  if(msg?.a==='roster'){this.send(ws,{type:'roster',radio:this.clock(),peers:this.others(ws)});return}
  if(!msg||!ACTIONS.has(msg.a))return;
  if(msg.a==='st'&&(!msg.d||!Array.isArray(msg.d.s)||msg.d.s.length!==27||!msg.d.s.every(Number.isFinite)||
     typeof msg.d.n!=='string'||!NAME_RE.test(msg.d.n)||msg.d.u!==me.uid))return;
  if(msg.a==='st'){
   const first=me.steez===undefined||msg.d.n!==me.name;me.steez=msg.d.s[26];this.setInfo(ws,me);
   if(first)this.keepGuest({...me,name:msg.d.n})
  }
  if(msg.a==='st'&&msg.d&&typeof msg.d.n==='string'&&msg.d.n!==me.name&&NAME_RE.test(msg.d.n)){
   // Name known or changed: check bans and the word filter again.
   me.name=msg.d.n;if(typeof msg.d.u==='string'&&UID_RE.test(msg.d.u))me.uid=msg.d.u;this.setInfo(ws,me);
   const ban=this.match(this.s.bans,me.name,me.uid);if(ban)return this.drop(ws,'banned',{until:ban.until,reason:ban.reason||''});
   if(this.badWord(me.name))return this.drop(ws,'badname');
   if(this.s.frozen.includes(lower(me.name)))this.send(ws,{type:'sys',kind:'freeze',on:true});
   this.count(me.name);this.toAdmins({type:'peer',...this.peerRow(ws)})
  }
  if(msg.a==='chat'){
   if(this.match(this.s.mutes,me.name,me.uid)){this.send(ws,{type:'sys',kind:'muted',on:true});return}
   if(typeof msg.d!=='string')return;
   msg.d=this.clean(msg.d.slice(0,240));
   this.s.chat.push({t:now,name:me.name,id:me.id,text:msg.d});if(this.s.chat.length>150)this.s.chat.splice(0,this.s.chat.length-150);this.save('chat');
  }
  // Keep the envelope as an object until the final send. Broadcast and
  // targeted packets must both decode to an object after one JSON.parse.
  const out={a:msg.a,d:msg.d,from:me.id};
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
   if(!key){this.send(ws,{type:'auth',ok:false,why:'No admin password is set on the server yet.'});return}
   if(!safeEqual(String(c.key||'').trim(),key)){
    me.tries=(me.tries||0)+1;this.setInfo(ws,me);this.send(ws,{type:'auth',ok:false,why:'Wrong password.'});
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
   case 'kick':{const r=findRider();if(r){this.drop(r,'kick',{reason:String(c.reason||'').slice(0,120)});ok('Kicked')}break}
   case 'ban':{
    const t=target();if(!t)break;
    this.s.bans=this.live(this.s.bans).filter(b=>b.name!==t.name);
    this.s.bans.push({name:t.name,uid:t.uid,label:t.label,until:until(),reason:String(c.reason||'').slice(0,120),at:Date.now()});await this.save('bans');
    for(const r of this.riders()){const i=this.info(r);if(lower(i.name)===t.name||(t.uid&&i.uid===t.uid))this.drop(r,'banned',{until:until(),reason:String(c.reason||'')})}
    this.toRiders({type:'sys',kind:'bans',bans:this.banList()});ok(t.label+' banned');this.send(ws,this.adminState());break}
   case 'unban':{this.s.bans=this.live(this.s.bans).filter(b=>b.name!==lower(c.name));await this.save('bans');
    this.toRiders({type:'sys',kind:'bans',bans:this.banList()});ok('Unbanned');this.send(ws,this.adminState());break}
   case 'mute':{
    const t=target();if(!t)break;
    this.s.mutes=this.live(this.s.mutes).filter(b=>b.name!==t.name);this.s.mutes.push({name:t.name,uid:t.uid,label:t.label,until:until(),at:Date.now()});await this.save('mutes');
    for(const r of this.riders()){const i=this.info(r);if(lower(i.name)===t.name)this.send(r,{type:'sys',kind:'muted',on:true,until:until()})}
    ok(t.label+' muted');this.send(ws,this.adminState());break}
   case 'freeze':{
    const t=target();if(!t||!t.name)break;const on=!!c.on;
    this.s.frozen=this.s.frozen.filter(n=>n!==t.name);if(on)this.s.frozen.push(t.name);await this.save('frozen');
    for(const r of this.riders()){const i=this.info(r);if(lower(i.name)===t.name)this.send(r,{type:'sys',kind:'freeze',on})}
    ok(t.label+(on?' frozen':' thawed'));this.send(ws,this.adminState());break}
   case 'unmute':{this.s.mutes=this.live(this.s.mutes).filter(b=>b.name!==lower(c.name));await this.save('mutes');
    for(const r of this.riders()){const i=this.info(r);if(lower(i.name)===lower(c.name))this.send(r,{type:'sys',kind:'muted',on:false})}
    ok('Mute lifted');this.send(ws,this.adminState());break}
   case 'announce':{
    const text=String(c.text||'').slice(0,200);if(!text)break;
    this.s.announce={text,until:Date.now()+Math.min(3600,Math.max(3,Number(c.secs)||8))*1000};await this.save('announce');
    this.toRiders({type:'sys',kind:'announce',announce:this.s.announce});ok('Announcement sent');break}
   case 'countdown':{
    const text=String(c.text||'').slice(0,120);
    this.s.countdown=c.minutes>0&&text?{text,at:Date.now()+Number(c.minutes)*60000}:null;await this.save('countdown');
    this.toRiders({type:'sys',kind:'countdown',countdown:this.s.countdown});ok(this.s.countdown?'Countdown running':'Countdown stopped');break}
   case 'world':{
    this.s.world=c.world&&typeof c.world==='object'?{tod:Math.max(0,Math.min(9,Number(c.world.tod)|0)),snow:!!c.world.snow}:null;await this.save('world');
    this.toRiders({type:'sys',kind:'world',world:this.s.world});ok(this.s.world?'Weather set for everyone':'Weather released');break}
   case 'teleport':{
    const x=Number(c.x),z=Number(c.z);if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>3000||Math.abs(z)>3000)break;
    const msg={type:'sys',kind:'teleport',x,z};
    if(c.all){this.toRiders(msg);ok('Everyone teleported')}else{const r=findRider();if(r){this.send(r,msg);ok('Teleported')}}break}
   case 'whisper':{const r=findRider(),text=String(c.text||'').slice(0,200);if(r&&text){this.send(r,{type:'sys',kind:'whisper',text});ok('Message sent')}break}
   case 'filter':{
    this.s.filter=(Array.isArray(c.words)?c.words:[]).map(w=>lower(w).trim()).filter(w=>w.length>=2).slice(0,300);await this.save('filter');
    for(const r of this.riders()){const i=this.info(r);if(i.name&&this.badWord(i.name))this.drop(r,'badname')}
    ok('Word filter saved');break}
   // Accounts are shared by all mountains, so they live in their own object. Only a signed-in admin gets here.
   case 'accounts':{
    const r=await this.accounts('admin-list',{}),names=[this.namesSeen()];
    // Names seen on the other mountain of the same game (c.other = its app name).
    if(ROOM_RE.test(c.other||''))try{names.push(await (await this.env.MOUNTAIN.get(this.env.MOUNTAIN.idFromName(c.other+'/berg')).fetch('https://room/names')).json())}catch{}
    this.send(ws,{type:'accounts',list:r.list||[],guests:r.guests||[],gone:r.gone||{},names});break}
   case 'accountDelete':{
    const r=await this.accounts('admin-delete',{name:String(c.name||'')});
    if(!r.ok){this.send(ws,{type:'ok',bad:true,text:'This name cannot be deleted'});break}
    // Whoever rides under this name right now asks the server at once and starts from zero.
    for(const o of this.riders()){const i=this.info(o);if(lower(i.name)===lower(r.name))this.send(o,{type:'sys',kind:'gone'})}
    this.toAdmins({type:'accountGone',name:r.name});ok(r.name+' deleted');break}
   case 'clearChat':{this.s.chat=[];await this.save('chat');ok('Chat history cleared');this.send(ws,this.adminState());break}
  }
 }
 async accounts(op,body){return (await this.env.ACCOUNTS.get(this.env.ACCOUNTS.idFromName('all')).fetch('https://acct/'+op,{method:'POST',body:JSON.stringify(body)})).json()}
 async webSocketClose(ws){this.leave(ws)}
 async webSocketError(ws){this.leave(ws)}
 leave(ws){
  const me=this.info(ws);if(!me.id||me.role==='gone')return;
  this.setInfo(ws,{...me,role:'gone'});try{ws.close(1000,'bye')}catch{}
  if(me.role==='p'){this.keepGuest(me);this.toRiders({type:'leave',id:me.id});this.toAdmins({type:'leave',id:me.id});this.flushStats()}
 }
}
// Compare without leaking the length of the matching prefix through timing.
function safeEqual(a,b){
 const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let d=x.length^y.length;
 for(let i=0;i<Math.max(x.length,y.length);i++)d|=(x[i]||0)^(y[i]||0);return d===0
}

// ---------------------------------------------------------------------------------------------
// Accounts (since 1.7.39): POST https://<worker>/acct/<op> with a JSON body (sent as text/plain, no preflight).
// The browser turns the password into a 256-bit key with PBKDF2 (100 000 rounds, salt = name); the password
// itself never leaves the device. The server stores only SHA-256(random salt + key). A login gives a random
// token (up to 8 devices); load, save and logout use it. All accounts live in one Durable Object.
// Synced data: steez, gear, outfit, best times, race records, ski jump best, leaderboard key, language.
// ---------------------------------------------------------------------------------------------
// Menu of the Gipfelstube (same prices as MENU in js/lodge.js).
const ITEMS={beer:10000,cocoa:5000,round:10000,fine:100000};
const HEX64=/^[0-9a-f]{64}$/,HEXTOK=/^[0-9a-f]{48}$/,ACCT_OPS=new Set(['check','register','login','load','save','logout','order','passwd']);
async function acctRoute(req,env,op){
 const origin=req.headers.get('Origin')||'',okOrigin=ORIGINS.some(r=>r.test(origin));
 const cors={'Access-Control-Allow-Origin':okOrigin?origin:'null','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400','Vary':'Origin'};
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(!okOrigin)return new Response('Not allowed',{status:403,headers:cors});
 if(req.method!=='POST'||!ACCT_OPS.has(op))return new Response('Not found',{status:404,headers:cors});
 const body=await req.text();if(body.length>40000)return new Response('Too large',{status:413,headers:cors});
 const r=await env.ACCOUNTS.get(env.ACCOUNTS.idFromName('all')).fetch('https://acct/'+op,{method:'POST',body,headers:{'X-IP':req.headers.get('CF-Connecting-IP')||'?'}});
 return new Response(r.body,{status:r.status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}})
}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const rndHex=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const num=(v,lo,hi)=>{v=Number(v);return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):null};
function numMap(o,max){const out={};if(o&&typeof o==='object')for(const [k,v] of Object.entries(o).slice(0,max)){const n=num(v,0,1e9);if(/^[\w.-]{1,60}$/.test(k)&&n!==null)out[k]=n}return out}
// Only known fields with sane values are kept.
function cleanData(d){
 d=d&&typeof d==='object'?d:{};const out={};
 const s=num(d.steez,0,2147483647);if(s!==null)out.steez=Math.round(s);
 if(d.gear&&typeof d.gear==='object'){out.gear={};for(const [k,max] of Object.entries({symbol:6,board:3,base:15,trim:15,style:7,poles:1})){const v=num(d.gear[k],0,max);if(v!==null)out.gear[k]=Math.round(v)}}
 if(typeof d.kit==='string')out.kit=d.kit.slice(0,40);
 out.best=numMap(d.best,400);out.records=numMap(d.records,800);
 const a=num(d.adler,0,1000);if(a!==null)out.adler=a;
 if(typeof d.lbkey==='string'&&HEX64.test(d.lbkey))out.lbkey=d.lbkey;
 if(d.lang==='en'||d.lang==='de')out.lang=d.lang;
 return out
}
// Two devices can play at the same time: keep the higher Steez and the better times instead of overwriting.
function mergeData(old,neu){
 old=old||{};const m={...old,...neu};
 if(neu.gear)m.gear={...old.gear,...neu.gear};
 m.steez=Math.max(old.steez||0,neu.steez||0);m.adler=Math.max(old.adler||0,neu.adler||0);
 m.best={...(old.best||{})};for(const [k,v] of Object.entries(neu.best||{}))if(!(k in m.best)||v<m.best[k])m.best[k]=v;
 m.records={...(old.records||{})};for(const [k,v] of Object.entries(neu.records||{})){const hi=/_2$/.test(k);if(!(k in m.records)||(hi?v>m.records[k]:v<m.records[k]))m.records[k]=v}
 return m
}
export class Accounts extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.tries=new Map()}
 // Sliding-window limit kept in memory: enough to stop password guessing at scale.
 limit(k,max,ms){
  const now=Date.now(),a=(this.tries.get(k)||[]).filter(t=>now-t<ms);
  if(this.tries.size>20000)this.tries.clear();
  if(a.length>=max){this.tries.set(k,a);return false}a.push(now);this.tries.set(k,a);return true
 }
 async fetch(req){
  const op=new URL(req.url).pathname.slice(1),ip=req.headers.get('X-IP')||'?',J=(o)=>new Response(JSON.stringify(o));
  let b;try{b=JSON.parse(await req.text())}catch{return J({ok:false,err:'bad'})}
  // Only the rooms (Mountain.accounts) call the operations admin-*; acctRoute lets nothing through that is not in ACCT_OPS.
  if(op==='admin-list')return J({ok:true,list:(await this.all('u:')).map(([,a])=>[a.name,a.data?.steez||0,a.data?.spent||0,a.made||0,a.seen||0]),
   guests:(await this.all('g:')).map(([,g])=>[g.name,g.steez,g.made,g.seen]),gone:Object.fromEntries((await this.all('x:')).map(([k,t])=>[k.slice(2),t]))});
  const name=String(b&&b.name||'');if(!NAME_RE.test(name))return J({ok:false,err:'name'});
  // Serialize the read/check/write sequence, including the asynchronous token digest.
  return this.ctx.blockConcurrencyWhile(()=>this.accountOp(op,ip,b,name,J))
 }
 // Storage: u:name = account, g:name = rider without a password, x:name = time an admin deleted this name.
 async all(prefix){
  const out=[];let startAfter;
  for(;;){
   const page=await this.ctx.storage.list({prefix,limit:200,...(startAfter&&{startAfter})});
   for(const e of page){startAfter=e[0];out.push(e)}
   if(page.size<200)return out
  }
 }
 async accountOp(op,ip,b,name,J){
  const low=lower(name),key='u:'+low,st=this.ctx.storage;
  if(op==='admin-guest'){
   if(await st.get(key))return J({ok:true});
   const old=await st.get('g:'+low),now=Date.now(),steez=Math.round(num(b.steez,0,2147483647)||0);
   // Someone who was already riding when the name was deleted must not bring it back by leaving.
   if((await st.get('x:'+low))>(Number(b.since)||0))return J({ok:true});
   await st.put('g:'+low,{name,steez,made:old?.made||now,seen:now});return J({ok:true})
  }
  // The time stays behind: progress also lives on the rider's own devices, and each of them clears it once (wipe below).
  if(op==='admin-delete'){
   const acc=await st.get(key),guest=await st.get('g:'+low);
   if(acc){await st.delete(key);await st.put('count',Math.max(0,((await st.get('count'))||0)-1))}
   if(guest)await st.delete('g:'+low);
   await st.put('x:'+low,Date.now());return J({ok:true,name:(acc||guest)?.name||name})
  }
  // w = the last deletion this device has already carried out.
  const goneAt=(await st.get('x:'+low))||0,wipe=goneAt>(Number(b.w)||0)?goneAt:0,answer=J;
  if(wipe)J=o=>answer(!o.ok||op==='check'||op==='register'||op==='login'?{...o,wipe}:o);
  if(op==='check'){if(!this.limit('c'+ip,120,60e3))return J({ok:false,err:'slow'});return J({ok:true,taken:!!(await st.get(key))})}
  if(op==='register'){
   if(!HEX64.test(String(b.key)))return J({ok:false,err:'bad'});
   if(!this.limit('r'+ip,8,3600e3))return J({ok:false,err:'slow'});
   if(await st.get(key))return J({ok:false,err:'taken'});
   const salt=rndHex(16),tok=rndHex(24),now=Date.now();
   const acc={name,salt,h:await sha(salt+b.key),toks:[await sha(tok)],data:cleanData(wipe?{lang:b.data?.lang}:b.data),made:now,seen:now};
   acc.data.spent=Math.min(acc.data.steez||0,Math.floor(num(b.data?.spent,0,2147483647)||0));
   await st.delete('g:'+low);
   await st.put(key,acc);await st.put('count',((await st.get('count'))||0)+1);
   return J({ok:true,token:tok,name,data:acc.data})
  }
  const acc=await st.get(key);
  if(op==='login'){
   if(!this.limit('l'+ip,20,900e3)||!this.limit('n'+low,40,900e3))return J({ok:false,err:'slow'});
   if(!acc)return J({ok:false,err:'none'});
   if(!HEX64.test(String(b.key))||!safeEqual(await sha(acc.salt+b.key),acc.h))return J({ok:false,err:'wrong'});
   const tok=rndHex(24);acc.toks=[await sha(tok),...acc.toks].slice(0,8);acc.seen=Date.now();await st.put(key,acc);
   return J({ok:true,token:tok,name:acc.name,data:acc.data})
  }
  if(!acc||!HEXTOK.test(String(b.token)))return J({ok:false,err:'token'});
  const th=await sha(b.token);if(!acc.toks.includes(th))return J({ok:false,err:'token'});
  if(op==='logout'){acc.toks=acc.toks.filter(t=>t!==th);await st.put(key,acc);return J({ok:true})}
  // New password: only a signed-in device may set it, every other device has to sign in again.
  if(op==='passwd'){
   if(!HEX64.test(String(b.newKey)))return J({ok:false,err:'bad'});
   if(!this.limit('p'+low,6,3600e3))return J({ok:false,err:'slow'});
   acc.salt=rndHex(16);acc.h=await sha(acc.salt+b.newKey);acc.toks=[th];acc.seen=Date.now();await st.put(key,acc);return J({ok:true,name:acc.name})
  }
  // 'steez' is lifetime earnings. Only this operation can increase spending after registration.
  if(op==='order'){
   const price=Object.hasOwn(ITEMS,b.item||'beer')?ITEMS[b.item||'beer']:0;if(!price)return J({ok:false,err:'bad'});
   if(!this.limit('o'+low,24,60000))return J({ok:false,err:'slow'});
   if(!/^[a-f0-9]{32}$/.test(b.id))return J({ok:false,err:'bad'});
   const spent=acc.data.spent||0;
   if(acc.orders?.includes(b.id))return J({ok:true,data:acc.data});
   if(spent!==b.spent)return J({ok:false,err:'changed',data:acc.data});
   if((acc.data.steez||0)-spent<price)return J({ok:false,err:'funds',data:acc.data});
   acc.data.spent=spent+price;
   acc.orders=[b.id,...(acc.orders||[])].slice(0,20);
  }
  if(op==='save'){
   if(!this.limit('s'+low,30,60e3))return J({ok:false,err:'slow'});
   acc.data=mergeData(acc.data,cleanData(b.data))
  }
  // Idle devices poll often: a plain load only writes every ten minutes.
  if(op!=='load'||Date.now()-(acc.seen||0)>6e5){acc.seen=Date.now();await st.put(key,acc)}
  return J({ok:true,name:acc.name,data:acc.data})
 }
}
