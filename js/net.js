// Freeride · Live multiplayer over Trystero (WebRTC, Nostr signaling), chat and beaming
// ---------------------------------------------------------------------------------------------
// Multiplayer without an own server (works on GitHub Pages).
// Browsers find each other through public Nostr relays (Trystero) and then talk directly via
// WebRTC. Everyone is always live and rides in one shared room on the same mountain.
// Messages: 'st' = rider state (27 numbers + name), 'chat' = text message.
// Everything received is validated, other players can never run code here.
// ---------------------------------------------------------------------------------------------
// Server: our own room on Cloudflare (cloudflare/worker.js), works in every network. Nostr and MQTT stay as a
// fallback for direct WebRTC: 10 of Trystero's Nostr relays (picked the same way for everybody), all public MQTT brokers.
const NET_SERVER='wss://freeride-mp.freeride-sumit.workers.dev';
const NET_WAYS=[{name:'server',server:NET_SERVER},{name:'nostr',urls:['https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm','https://esm.sh/trystero@0.27.0'],cfg:{relayConfig:{redundancy:10}}},
 {name:'mqtt',urls:['https://cdn.jsdelivr.net/npm/@trystero-p2p/mqtt@0.27.0/+esm','https://esm.sh/@trystero-p2p/mqtt@0.27.0'],cfg:{}}];
// Local test copies (localhost) meet in their own space, so tests never show up on the real mountain.
const NET_APP=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'freeride-summit-lokal-test'+MAPID:'freeride-summit-multiplayer-v1'+MAPID,PUBLIC_ROOM='berg',MAX_PEERS=40;
const ROOM=PUBLIC_ROOM;
const NAME_RE=/^[A-Za-z0-9ÄÖÜäöüß_-]{1,16}$/;
const peers=new Map(),greeted=new Set();
let nextSync=0,netEpoch=0,netOK=false,failures=0,mapTick=0;
let room=null,connecting=false,retryAt=0,pingAt=0,sendState=null,sendChat=null;
let joinedAt=0,hiddenAt=0,aliveCheck=0,blockedAt=-1e9,srvUp=false,srvDownAt=0;
// STUN finds the public address so two browsers can talk directly. (The free openrelay TURN server is gone, so none is listed.)
const NET_RTC={iceServers:[{urls:["stun:stun.l.google.com:19302","stun:stun1.l.google.com:19302","stun:stun.cloudflare.com:3478"]},{urls:["stun:stun.nextcloud.com:443","stun:global.stun.twilio.com:3478"]}]};
function liveLabel(){
 const now=performance.now(),srvOut=!!NET_SERVER&&!srvUp&&now-srvDownAt>5000,blocked=now-blockedAt<60000;
 const txt=OFFLINE?'Offline':!netOK?(failures?'Reconnecting …':'Connecting …'):peers.size?peers.size+' more '+(peers.size===1?'rider':'riders'):srvOut?(blocked?'Server unreachable, network blocked':'Server unreachable · direct only'):blocked?'Rider found, but not on the server':'Alone on the mountain';
 if(picker==='crew')roster();
 $('online').textContent=txt+' · Z';$('online').classList.toggle('off',!netOK);
 $('liveMap').textContent='● '+txt
}
// Riders beyond the minimap's rim sit on the rim as small arrows pointing towards them.
function edgePeers(px,py,k,W){
 const a=PI+cs.yaw,ca=Math.cos(a),sa=Math.sin(a),R=W/2-12;
 for(const [id,p] of peers){
  const [x,z]=mp(p.pos.x,p.pos.z),dx=(x-px)*k,dz=(z-py)*k,sx=dx*ca-dz*sa,sy=dx*sa+dz*ca,d=Math.hypot(sx,sy);
  if(d<R)continue;
  const ux=sx/d,uy=sy/d,cx=W/2+ux*R,cy=W/2+uy*R,col=spec&&spec.id===id?'#ffda48':'#ff287c';
  mmc.save();mmc.translate(cx,cy);mmc.rotate(Math.atan2(uy,ux));
  mmc.beginPath();mmc.moveTo(12,0);mmc.lineTo(-3,-9);mmc.lineTo(-3,9);mmc.closePath();
  mmc.lineWidth=5;mmc.strokeStyle='#07172b';mmc.stroke();mmc.fillStyle=col;mmc.fill();mmc.lineWidth=2;mmc.strokeStyle='#fff';mmc.stroke();
  mmc.restore()
 }
}
function paintPeers(c,k,scale){
 c.save();const used=[];
 for(const [id,p] of peers){
  const [x,z]=mp(p.pos.x,p.pos.z);
  c.beginPath();c.arc(x*k,z*k,(k===1?10:8)/scale,0,TAU);c.strokeStyle='#07172b';c.lineWidth=5/scale;c.stroke();c.fillStyle=spec&&spec.id===id?'#ffda48':'#ff287c';c.fill();c.strokeStyle='#fff';c.lineWidth=2.3/scale;c.stroke();
  if(k===1){
   c.font='bold '+18/scale+'px Arial';c.textAlign='center';c.textBaseline='middle';
   const w=(p.name.length*11+23)/scale,h=26/scale,px=clamp(x,w/2+3,MW-w/2-3);
   for(const shift of [-27,27,-57,57,-87,87]){
    const py=z+shift/scale;
    if(py<h/2||py>MW-h/2||used.some(([a,b,r])=>Math.abs(a-px)<(r+w)/2&&Math.abs(b-py)<h+1))continue;
    used.push([px,py,w]);c.fillStyle='#061d34f2';c.fillRect(px-w/2,py-h/2,w,h);c.fillStyle='#fff';c.fillText(p.name,px,py,w-6);break
   }
  }
 }
 c.restore()
}
// A separate skeleton and color buffers per rider. Never recolor the local rig.
const paintRules=new Map(PAINTS);
function makeRider(s,name){
 const root=new T.Group(),nodes=new Map(),owned=new Map(),kit=OUTFITS[s[9]];
 const equipment={board:s[10],trim:s[13],base:s[15],style:s[16],symbol:s[25]};
 function copy(src){
  const dst=src.clone(false);nodes.set(src,dst);if(src.userData.emblem)applyMark(dst,equipment.symbol);
  const g=src.geometry;
  const sx=g&&SKINX.find(x=>x.geo===g);
  if(g&&(g===skinGeo||sx||paintRules.has(g))){
   if(!owned.has(g)){
    const geo=g.clone();owned.set(g,geo);
    if(g===skinGeo){
     const attr=geo.attributes.color,col=new T.Color();
     SKINKEYS.forEach((key,i)=>{col.set(okey(key,kit)).convertSRGBToLinear();attr.setXYZ(i,col.r,col.g,col.b)})
    }else if(sx){
     const attr=geo.attributes.color,col=new T.Color();
     sx.keys.forEach((key,i)=>{col.set(okey(key,kit)).convertSRGBToLinear();attr.setXYZ(i,col.r,col.g,col.b)})
    }else paint(geo,paintRules.get(g),kit,equipment)
   }
   dst.geometry=owned.get(g)
  }
  // Parts this outfit does not wear are left out altogether.
  for(const child of src.children)if(!child.isLight&&(!child.userData.kp||kitShows(child.userData.kp,kit)))dst.add(copy(child));
  return dst
 }
 const body=copy(spinner),get=o=>nodes.get(o),bones=BONES.map(get),skin=get(SK.body);
 const skeleton=new T.Skeleton(bones,BINV.map(m=>m.clone()));
 skin.bind(skeleton,new T.Matrix4());for(const x of SKINX)get(x.mesh)?.bind(skeleton,new T.Matrix4());root.add(body);
 const actor={BONES:bones,SK:{head:get(SK.head),ski:SK.ski.map(get),cuff:SK.cuff.map(get),pole:SK.pole.map(get),body:skin},
  deck:get(deck),bootGaiters:bootGaiters.map(get),gear:equipment,
  AN:{...AN,cr:.2,crV:0,phi:0,ctr:0,wob:0,land:0,grabW:0,grabK:0,lean:0,wind:0,tuck:0,slide:0,brakeYaw:0,pole:[0,0]},
  P:{v:new V3(),pre:{s:0,f:0},pushPh:1,poleT:2,airT:1,toGround:1,brakeSide:1}};
 actor.SK.head.children.forEach(o=>o.visible=true);applyKitForm(kit,get);
 actor.deck.visible=equipment.board===1;actor.bootGaiters.forEach(o=>o.visible=equipment.board===1);{const sl=get(sledModel.g);if(sl)sl.visible=equipment.board===2}
 actor.SK.ski.forEach(o=>o.visible=!equipment.board);actor.SK.cuff.forEach(o=>o.visible=!equipment.board);
 bootsOnly(actor.SK,false);
 if(s[11]===8||s[10]===3||(s[10]===2&&(s[11]===3||s[11]===7))){
  actor.gear={...equipment,board:s[10]===3&&s[11]!==8?3:0};
  actor.deck.visible=false;actor.bootGaiters.forEach(o=>o.visible=false);
  get(sledModel.g).visible=false;
  actor.SK.pole.forEach(o=>o.visible=false);actor.SK.cuff.forEach(o=>o.visible=true);
  actor.SK.ski.forEach(o=>{o.visible=true;for(const m of o.children)m.visible=!!m.userData.boot})
 }
 const label=textTex([name],'#0a1c32','#ffffff',512,104);
 const marker=new T.Sprite(new T.SpriteMaterial({map:label,transparent:true,opacity:.96,depthWrite:false,toneMapped:false}));
 root.add(marker);scene.add(root);return {root,body,marker,actor,owned,skeleton}
}
function freeRider(p){
 const m=p.model;if(!m)return;
 m.root.parent?.remove(m.root);m.owned.forEach(g=>g.dispose());m.skeleton.dispose?.();
 m.marker.material.map.dispose();m.marker.material.dispose();p.model=null
}
function removePeer(id,p){freeRider(p);peers.delete(id);trackReset('p'+id)}
const smallInt=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
function validState(s){
 return Array.isArray(s)&&s.length===27&&s.every(Number.isFinite)&&s.every(v=>Math.abs(v)<1e10)&&
  smallInt(s[9],OUTFITS.length-1)&&smallInt(s[10],3)&&smallInt(s[11],8)&&(s[11]!==8||(Math.abs(s[0]-16)<=6&&Math.abs(s[2]-988)<=5))&&smallInt(s[12],1)&&
  smallInt(s[13],palette.length-1)&&smallInt(s[14],1)&&smallInt(s[15],palette.length-1)&&smallInt(s[16],patterns.length-1)&&smallInt(s[20],8)&&
  smallInt(s[24],1)&&smallInt(s[25],symbols.length-1)&&s[26]>=0
}
// One state message from one peer. Peers vanish on leave or after 6 s of silence.
function acceptPeer(id0,d,now=performance.now(),rk){
 if(!d||typeof d!=='object')return;
 const s=d.s,name=d.n;
 if(typeof name!=='string'||!NAME_RE.test(name)||!validState(s))return;
 if(peerBanned(name,d.u))return;
 if(d.u===UID)return;const id=rk?peerKey(rk,d):id0;
 let p=peers.get(id);
 if(!p){
  if(peers.size>=MAX_PEERS)return;
  p={pos:new V3(s[0],s[1],s[2]),yaw:s[6],pitch:s[7],lean:s[8],ping:0,chat:[]};peers.set(id,p);
  if(!greeted.has(id)){greeted.add(id);sysMsg(name+' joined the mountain');sfx.chime?.(1)}
  p.name=name;liveLabel()
 }
 if(p.name!==name){sysMsg(p.name+' is now called '+name)}
 p.name=name;const type=[name,s[11]===8,s[10]===2&&(s[11]===3||s[11]===7),s[9],s[10],s[13],s[15],s[16],s[25]].join('/');
 if(p.type!==type)freeRider(p);
 if(rk)(p.routes||(p.routes=new Set)).add(rk);
 // Snapshot buffer: every state gets a time on our clock. With the sender's clock (t) the spacing stays
 // exact even when packets arrive in bursts after a hiccup; the jitter estimate sets the playback delay.
 if(Number.isFinite(d.t)){if(p.lastT!=null&&d.t<=p.lastT&&p.lastT-d.t<6e4){p.expiry=now+12000;return}p.lastT=d.t}
 let at=now;
 if(Number.isFinite(d.t)){const off=now-d.t;if(p.off==null||off<p.off)p.off=off;else p.off+=Math.min(off-p.off,(now-(p.rx||now))*.002);at=d.t+p.off;p.jit=lerp(p.jit??25,clamp(now-at,0,220),.06)}
 p.rx=now;if(!p.buf)p.buf=[];const B=p.buf;if(B.length&&at<=B[B.length-1].t)at=B[B.length-1].t+1;
 if(p.pos.distanceToSquared(tv1.set(s[0],s[1],s[2]))>55*55||p.s&&(p.s[11]===8)!==(s[11]===8)){p.pos.copy(tv1);p.yaw=s[6];p.pitch=s[7];B.length=0}
 B.push({t:at,s});while(B.length>40||B.length>2&&B[0].t<now-3000)B.shift();
  p.type=type;p.s=s;p.at=now;p.expiry=now+12000
}
function packet(){
 const moving=!(waiting||paused||mapOn()||picker||wardrobe||done||helpOn()||spec);
 const v=moving?P.v:ZERO_LIVE,air=P.mode==='air';
 return [P.p.x,P.p.y,P.p.z,v.x,v.y,v.z,wrapA(P.yaw+(P.sw&&!gear.board?PI:0)+(air?P.spin:0)),air?wrapA(P.flip+P.pitch):0,clamp(P.edge,-1,1),OUTFITS.indexOf(OUT),+gear.board,Lodge.inside()?8:air?1:P.mode==='lift'?(P.lift.kind==='tow'?6:P.lift.kind==='cabin'?7:3):P.mode==='grind'?4:P.mode==='crash'?5:0,+P.sw,gear.trim,+moving,
 gear.base,gear.style,...[P.tuck,P.charge,P.brake].map(v=>Math.round(clamp(v,0,1)*100)),Lodge.inside()?Lodge.emote():air?P.grab+1:0,
 ...[P.latA,P.spinV,P.flipV].map(v=>Math.round(clamp(v,-40,40))+40),+(P.brakeSide>0),gear.symbol||0,wallet()].map(n=>Math.round(n*100)/100)
}
const ZERO_LIVE=new V3();
// A room on our own server that behaves like a Trystero room (makeAction, onPeerJoin/Leave, getPeers, ping, leave).
// It reconnects by itself; while it is down the riders stay reachable over the direct WebRTC ways.
function wsRoom(base,appId,roomId){
 const acts={},joins=[],leaves=[],peerSet=new Set();let ws=null,alive=true,tries=0,timer=0,rtt=0,pingAt=0;
 const url=base.replace(/\/$/,'')+'/room/'+encodeURIComponent(appId)+'/'+encodeURIComponent(roomId);
 const who=()=>url+'?n='+encodeURIComponent(riderName||'')+'&u='+UID+'&v='+encodeURIComponent(NET_VERSION);
 const lost=id=>{if(peerSet.delete(id))leaves.forEach(f=>f({peerId:id}))},found=id=>{if(!peerSet.has(id)){peerSet.add(id);joins.forEach(f=>f({peerId:id}))}};
 const open=()=>{
  if(!alive)return;try{ws=new WebSocket(who())}catch{timer=setTimeout(open,3000);return}
  ws.onopen=()=>{srvUp=true;liveLabel()};
  ws.onmessage=e=>{
   if(e.data==='pong'){rtt=performance.now()-pingAt;return}
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.type==='hi'){tries=0;const now=new Set(m.peers);[...peerSet].forEach(id=>{if(!now.has(id))lost(id)});m.peers.forEach(found)}
   else if(m.type==='join')found(m.id);
   else if(m.type==='leave')lost(m.id);
   else if(m.type==='sys')netSys(m);
   else if(m.a&&acts[m.a]&&typeof m.from==='string')acts[m.a].forEach(f=>f(m.d,{peerId:m.from}))
  };
  ws.onclose=()=>{if(srvUp){srvUp=false;srvDownAt=performance.now()}if(!alive)return;[...peerSet].forEach(lost);timer=setTimeout(open,Math.min(8000,600*2**tries++));setTimeout(liveLabel,5200)}
 };
 const beat=setInterval(()=>{if(ws&&ws.readyState===1){pingAt=performance.now();ws.send('ping')}},4000);
 srvUp=false;srvDownAt=performance.now();setTimeout(liveLabel,5200);open();
 return {
  makeAction(name){acts[name]=[];return {
   send(d,o){if(ws&&ws.readyState===1)ws.send(JSON.stringify(o&&o.target?{a:name,d,to:o.target}:{a:name,d}));return Promise.resolve()},
   onMessage(f){acts[name].push(f)}}},
  onPeerJoin(f){joins.push(f)},onPeerLeave(f){leaves.push(f)},onError(){},
  getPeers(){return Object.fromEntries([...peerSet].map(id=>[id,true]))},
  ping(){return Promise.resolve(rtt?Math.round(rtt*2):undefined)},
  leave(){alive=false;clearTimeout(timer);clearInterval(beat);try{ws&&ws.close()}catch{}peerSet.clear();return Promise.resolve()}
 }
}
async function loadLib(urls){
 for(const url of urls){try{const lib=await import(url);if(lib.joinRoom)return lib}catch{}}
 return null
}
// One session id per page load: the same person reached over two signalling ways counts once.
const UID=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>(b%36).toString(36)).join(''),UID_RE=/^[a-z0-9]{6,20}$/;
const alias=new Map();
function peerKey(rk,d){if(d&&typeof d.u==='string'&&UID_RE.test(d.u)){alias.set(rk,d.u);return d.u}return alias.get(rk)||rk}
const livePeerCount=()=>room?room.list.reduce((n,x)=>n+Object.keys(x.r.getPeers?.()||{}).length,0):0;
// Two independent ways to find each other: Nostr relays and MQTT brokers. Both run at the same time,
// so one dead relay network no longer leaves everybody alone; the data itself always goes directly via WebRTC.
async function connect(){
 connecting=true;const epoch=netEpoch;
 try{
  const libs=await Promise.all(NET_WAYS.map(w=>'server' in w?(w.server?{joinRoom:(c,rm)=>wsRoom(w.server,c.appId,rm)}:null):loadLib(w.urls)));
  if(epoch!==netEpoch)return;
  if(!libs.some(Boolean))throw Error('Multiplayer library not reachable');
  const R={list:[],failed:new Set()};room=R;joinedAt=performance.now();
  libs.forEach((lib,ri)=>{
   if(!lib)return;let r;
   try{r=lib.joinRoom({appId:NET_APP,rtcConfig:NET_RTC,...NET_WAYS[ri].cfg},ROOM)}catch(e){console.warn('Relay',NET_WAYS[ri].name,e);return}
   const st=r.makeAction('st'),ch=r.makeAction('chat'),x={r,st,ch,ri};R.list.push(x);
   st.onMessage((d,{peerId})=>{if(room===R)acceptPeer(peerId,d,performance.now(),ri+':'+peerId)});
   ch.onMessage((d,{peerId})=>{if(room===R)gotChat(ri+':'+peerId,d)});
   // Newcomers get our state right away, so they see us without waiting for the next tick.
   r.onPeerJoin(({peerId})=>{if(room!==R||!riderName)return;let d;try{d=statePacket()}catch{return}st.send(d,{target:peerId}).catch(()=>{})});
   r.onPeerLeave(({peerId})=>{if(room===R)dropRoute(ri+':'+peerId)});
   r.onError?.(e=>{
    if(room!==R||!e)return;
    if(e.code==='peer-connect-failed'){blockedAt=performance.now();liveLabel()}
    // All relays of every way down: open connections keep working, so only start over when nobody is connected.
    if(e.code==='relay-failed'){R.failed.add(ri);failures++;if(R.failed.size>=R.list.length&&!peers.size&&!livePeerCount()){netOK=false;liveLabel();rejoinMountain(4000)}}
   })
  });
  if(!R.list.length)throw Error('No relay');
  sendState=(d,target,ri)=>{for(const x of R.list)if(!target||x.ri===ri)x.st.send(d,target?{target}:undefined).catch(()=>{})};
  sendChat=t=>{for(const x of R.list)x.ch.send(t).catch(()=>{})};
  netOK=true;failures=0;nextSync=0
 }catch{
  if(epoch===netEpoch){room=null;netOK=false;failures++;retryAt=performance.now()+Math.min(30000,2000*2**failures)}
 }finally{connecting=false;liveLabel()}
}
const statePacket=()=>({s:packet(),n:riderName,t:Math.round(performance.now()),u:UID});
// One way to a peer closed: the peer only leaves once no way to it is left.
function dropRoute(rk){
 const id=alias.get(rk)||rk;alias.delete(rk);const p=peers.get(id);if(!p)return;
 p.routes?.delete(rk);if(p.routes&&p.routes.size)return;
 greeted.delete(id);sysMsg(p.name+' left the mountain');removePeer(id,p);liveLabel()
}
// Called every frame: connect lazily (only after a name was chosen) and send our state.
function netTick(now){
 if(OFFLINE)return;
 if(naming||!riderName)return;
 if(!room){if(!connecting&&now>=retryAt&&!banActive())connect();return}
 // Still alone after a while: signalling may have missed the others (dead relay, app was asleep), so join afresh.
 if(!peers.size&&!livePeerCount()&&now-joinedAt>45000){rejoinMountain(300);return}
 if(aliveCheck&&now>aliveCheck){aliveCheck=0;if(!peers.size&&!livePeerCount()){rejoinMountain(200);return}}
 if(now>=pingAt&&peers.size){
  pingAt=now+3000;
  for(const [id,p] of peers){let x,rk;for(const k of p.routes||[]){x=room.list.find(y=>y.ri===+k.split(":")[0]);if(x){rk=k;break}}if(x)x.r.ping(rk.slice(rk.indexOf(":")+1)).then(ms=>{if(Number.isFinite(ms))p.ping=Math.max(1,Math.round(ms))}).catch(()=>{})}
 }
 if(now<nextSync)return;
 if(!peers.size&&!livePeerCount()){nextSync=now+1000;return}
 const d=statePacket(),s=d.s;sendState(d);
 nextSync=now+(s[14]?(mapOn()?250:66):700)
}
function leaveMountain(){
 netEpoch++;netOK=false;
 const r=room;room=null;sendState=sendChat=null;
 if(r)for(const x of r.list)x.r.leave().catch(()=>{});alias.clear();
 for(const [id,p] of peers)removePeer(id,p);
 greeted.clear();liveLabel()
}

addEventListener('pagehide',()=>{if(room)leaveMountain()});
addEventListener('pageshow',()=>{nextSync=0;retryAt=0});
function rejoinMountain(ms){leaveMountain();retryAt=performance.now()+ms}
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=performance.now();return}
 // Back from the background: keep the open connections; only start over if nobody is reachable after a few seconds.
 nextSync=0;if(room&&performance.now()-hiddenAt>8000)aliveCheck=performance.now()+4000});
// While the tab is hidden the frame loop sleeps, so a slow heartbeat keeps us on the others' mountain.
setInterval(()=>{if(document.hidden&&room&&riderName&&sendState&&(peers.size||livePeerCount()))sendState(statePacket())},1000);

// ---- Chat --------------------------------------------------------------------------------------
let chatOpen=false,myChat=[];
function cleanText(t){return typeof t==='string'?t.replace(/[\u0000-\u001f\u007f​-‏‪-‮]/g,'').trim().slice(0,120):''}
function chatLine(name,text,cls){
 const box=$('chatlog'),row=document.createElement('div');if(cls)row.className=cls;
 if(name){const b=document.createElement('b');b.textContent=name+': ';row.appendChild(b)}
 row.appendChild(document.createTextNode(text));box.appendChild(row);
 while(box.children.length>7)box.firstChild.remove();
 setTimeout(()=>row.classList.add('old'),11000)
}
function sysMsg(t){chatLine('',t,'sys')}
function gotChat(rk,d){
 const p=peers.get(alias.get(rk)||rk),t=cleanText(d);if(!p||!t)return;
 // The same line arrives once per signalling way.
 const now0=performance.now();if(p.lastChat===t&&now0-p.lastChatAt<4000)return;p.lastChat=t;p.lastChatAt=now0;
 const now=performance.now();p.chat=p.chat.filter(x=>now-x<5000);if(p.chat.length>=6)return;p.chat.push(now);
 chatLine(p.name,t)
}
function openChat(){
 if(OFFLINE){toast("Offline");return}
 releaseAll();chatOpen=true;$('chatbar').hidden=false;$('chatlog').classList.add('open');
 const f=$('chatIn');f.value='';f.focus()
}
function closeChat(){chatOpen=false;$('chatbar').hidden=true;$('chatlog').classList.remove('open');$('chatIn').blur();releaseAll()}
function submitChat(){
 const t=cleanText($('chatIn').value);closeChat();if(!t)return;
 const now=performance.now();myChat=myChat.filter(x=>now-x<5000);
 if(myChat.length>=5){toast('Not so fast · wait a moment');return}myChat.push(now);
 chatLine(riderName,t,'me');
 if(adminMuted){toast('You are muted in chat');return}
 if(!sendChat)toast('Not connected yet');else if(!peers.size)toast('Nobody else is on the mountain right now');else sendChat(t)
}
$('chatIn').addEventListener('blur',()=>{if(chatOpen)setTimeout(()=>{if(chatOpen&&document.activeElement!==$('chatIn'))closeChat()},150)});

// ---- Beamen, Einladen, Raum ----------------------------------------------------------------------
function beamTo(p){
 if(!p||!p.s)return;
 closePicker();resumePlay();releaseAll();$('help').classList.remove('on');$('bp').classList.remove('on');buildOpen=false;
 if(p.s[11]===8){if(spec)stopSpec();travel(PINS.at(-1),PINS.length-1);return}
 const x=p.pos.x+Math.cos(p.yaw)*3,z=p.pos.z-Math.sin(p.yaw)*3;
 const start=P.start;teleport(x,z,p.yaw);P.start=start;stand(zoneInfo()?.name||'Open terrain');
 toast('Beamed to '+p.name)
}
function liveFrame(now,dt){
 if(document.hidden)return;
 netTick(now);
 const f=1-Math.exp(-dt*18),viewer=spec&&peers.get(spec.id)?.pos||P.p;
 for(const [id,p] of peers)try{
  if(now>p.expiry){removePeer(id,p);liveLabel();continue}
  // Play the snapshots back a little in the past (delay follows the measured jitter) and interpolate between
  // two real states; only past the newest one extrapolate briefly with its velocity.
  const want=clamp(55+2.2*(p.jit??25),70,320);p.delay=p.delay==null?want:p.delay+clamp(want-p.delay,-dt*100,dt*100);
  const s=p.s,B=p.buf||[],rt=now-p.delay;let k=-1,yawT=s[6],pitchT=s[7];
  for(let j=B.length-2;j>=0;j--)if(B[j].t<=rt){k=j;break}
  if(k>=0&&B[k+1].t>rt){const A=B[k].s,C=B[k+1].s,u=clamp((rt-B[k].t)/Math.max(1,B[k+1].t-B[k].t),0,1);
   tv1.set(lerp(A[0],C[0],u),lerp(A[1],C[1],u),lerp(A[2],C[2],u));yawT=A[6]+wrapA(C[6]-A[6])*u;pitchT=A[7]+wrapA(C[7]-A[7])*u}
  else if(B.length&&rt<B[0].t){const A=B[0].s;tv1.set(A[0],A[1],A[2]);yawT=A[6];pitchT=A[7]}
  else{const N=B.length?B[B.length-1]:{t:p.at,s},A=N.s,t=clamp((rt-N.t)*.001,0,.6);tv1.set(A[0]+A[3]*t,A[1]+A[4]*t-(A[11]===1?.5*G*t*t:0),A[2]+A[5]*t);yawT=A[6];pitchT=A[7]}
  const g=1-Math.exp(-dt*26);if(p.pos.distanceToSquared(tv1)>30*30)p.pos.copy(tv1);else p.pos.lerp(tv1,g);
  p.yaw+=wrapA(yawT-p.yaw)*g;p.pitch+=wrapA(pitchT-p.pitch)*g;p.lean=lerp(p.lean,s[8],f);
  const near=p.pos.distanceTo(P.p),dist=spec?p.pos.distanceTo(viewer):near;
  if((s[11]===8)!==Lodge.inside()){
   if(spec?.id===id)stopSpec();
   freeRider(p);trackReset('p'+id);continue
  }
  if(dist>(p.model?245:220)){freeRider(p);continue}
  if(!p.model)p.model=makeRider(s,p.name);
  if(s[11]===8){
   if(s[20]===3&&p.em!==3)Lodge.treat(p.name);p.em=s[20];
   Lodge.walk(p.model,p.pos,p.yaw,tv3.set(s[3],0,s[5]),false,dt,s[20]>3?0:s[20]);
   trackReset('p'+id);continue
  }
  const {root,body,marker}=p.model;
  root.visible=(spec||near>1.18)&&p.pos.distanceTo(cam.position)>.95;
  const range=p.pos.distanceTo(cam.position);
  marker.visible=range<220;
  const w=clamp(range*2*Math.tan(cam.fov*PI/360)*158/innerHeight,.72,68);
  marker.scale.set(w,w*.203,1);marker.position.y=2.15+w*.115;root.position.copy(p.pos);
  if(!s[11]||s[11]===6){
   root.position.y=hAt(p.pos.x,p.pos.z);
   normalAt(p.pos.x,p.pos.z,tv4);if(s[10]===3){root.quaternion.setFromAxisAngle(UPV,p.yaw);footSlope(p.model.actor.AN,tv4,p.yaw,dt)}else groundQuat(p.yaw,tv4,root.quaternion);if(s[10]&&s[10]!==3)root.quaternion.multiply(tq1.setFromAxisAngle(UPV,p.model.actor.AN.brakeYaw))
  }else root.quaternion.setFromAxisAngle(UPV,p.yaw);
  body.rotation.set(p.pitch,0,0,'YXZ');
  const kind=s[11]===7?'cabin':s[11]===6?'tow':s[11]===3?'chair':'';
  if(kind!==p.model.transport){
   if(p.model.vehicle)root.remove(p.model.vehicle);
   p.model.transport=kind;p.model.vehicle=null;
   if(kind){
    const vehicle=fleet[kind].player.clone();
    vehicle.visible=true;vehicle.position.set(0,0,0);vehicle.quaternion.identity();root.add(vehicle);p.model.vehicle=vehicle
   }
  }
  if(kind==='tow'){
   const v=p.model.vehicle;
   v.quaternion.copy(root.quaternion).invert().multiply(tq1.setFromAxisAngle(UPV,p.yaw));
   const L=LIFTDATA.find(l=>l.kind==='tow'&&Math.abs((p.pos.x-l.ax)*l.px+(p.pos.z-l.az)*l.pz)<10);
   if(L)towStem(v,cableY(L,(p.pos.x-L.ax)*L.dx+(p.pos.z-L.az)*L.dz)-root.position.y)
  }
  if(kind==='cabin')marker.position.y+=.76;
  const a=p.model.actor;
  a.SK.pole.forEach(o=>o.visible=!s[10]);
  a.P.v.set(s[3],s[4],s[5]);a.P.back=s[3]*Math.sin(p.yaw)+s[5]*Math.cos(p.yaw)<-.2;
  Object.assign(a.P,{mode:['ski','air','air','lift','grind','crash','ski','ski'][s[11]],sw:!!s[12],idleT:1,
   edge:p.lean,steer:p.lean,gSlide:p.lean,brakeSide:s[24]?1:-1,tuck:s[17]/100,charge:s[18]/100,
   brake:s[19]/100,grab:s[20]-1,latA:s[21]-40,spinV:s[22]-40,flipV:s[23]-40});
  poseSkier(Math.min(dt,.05),a);
  if(!s[11]&&near<160)trackStep('p'+id,Math.hypot(s[3],s[5])*dt,p.pos.x,p.pos.z,p.yaw,s[10],s[19]/100,a.AN.brakeYaw,a.AN.phi);else trackReset('p'+id)
 }catch(err){console.warn('Live rider removed',err);removePeer(id,p);liveLabel()}
 if(mapOn()&&now-mapTick>90){drawMap();mapTick=now}
}


// ---- Admin actions from the server (admin.html) ----------------------------------------------------
// Kick, ban, mute, announcements, countdown, weather for everybody, teleport and private messages.
const NET_VERSION=(document.querySelector('script[src*="net.js"]')?.src.match(/v=([\d.]+)/)||[])[1]||'';
let adminFrozen=false,adminMuted=false,adminWorld=null,adminBans={names:[],uids:[]},adminCountAt=0,adminCountText='';
const banKey=()=>'fs3d_ban_'+String(riderName||'').toLowerCase();
function banActive(){const u=Number(store.get(banKey(),0))||0;return u>Date.now()}
function peerBanned(name,uid){return adminBans.names.includes(String(name).toLowerCase())||(uid&&adminBans.uids.includes(uid))}
function dropBanned(){for(const [id,p] of peers)if(peerBanned(p.name,id)){removePeer(id,p);liveLabel()}}
// Leave the mountain on every way (server and direct) and stay away for ms.
function adminOut(text,ms){leaveMountain();retryAt=performance.now()+ms;sysMsg(text);say('Admin',text,'admin');toast(text)}
function adminBox(id,css){let e=document.getElementById(id);if(!e){e=document.createElement('div');e.id=id;e.style.cssText=css;document.body.appendChild(e)}return e}
function showAnnounce(a){
 const e=adminBox('adminSay','position:fixed;top:12%;left:50%;transform:translateX(-50%);z-index:80;max-width:min(86vw,760px);padding:14px 26px;background:#0b1826ee;border:3px solid #ffda48;color:#fff;font:bold clamp(18px,3.2vw,34px) Arial;text-align:center;border-radius:6px;box-shadow:0 8px 30px #0008;pointer-events:none');
 clearTimeout(showAnnounce.t);
 if(!a||!a.text||a.until<=Date.now()){e.style.display='none';return}
 e.innerHTML='<div style="font-size:.45em;letter-spacing:.2em;color:#ffda48">ANSAGE</div>';e.appendChild(document.createTextNode(a.text));e.style.display='block';
 sysMsg('Announcement: '+a.text);sfx.chime?.(3);
 showAnnounce.t=setTimeout(()=>{e.style.display='none'},a.until-Date.now())
}
function showCountdown(c){adminCountAt=c&&c.at>Date.now()-5000?c.at:0;adminCountText=c?String(c.text||''):'';tickCountdown()}
function tickCountdown(){
 const e=adminBox('adminCount','position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:79;padding:6px 16px;background:#0b1826dd;border:2px solid #ffda48;color:#fff;font:bold 18px Arial;border-radius:5px;pointer-events:none');
 if(!adminCountAt){e.style.display='none';return}
 const left=Math.ceil((adminCountAt-Date.now())/1000);
 if(left<-5){adminCountAt=0;e.style.display='none';return}
 e.style.display='block';
 e.textContent=adminCountText+' · '+(left>0?Math.floor(left/3600)?Math.floor(left/3600)+':'+String(Math.floor(left/60)%60).padStart(2,'0')+':'+String(left%60).padStart(2,'0'):Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'NOW!')
}
setInterval(tickCountdown,500);
function applyAdminWorld(w){
 adminWorld=w||null;if(!adminWorld)return;
 tod=clamp(adminWorld.tod|0,0,TOD.length-1);snowing=!!adminWorld.snow;snowfall.visible=snowing;applyTOD()
}
function netSys(m){
 switch(m.kind){
  case 'state':adminBans=m.bans||adminBans;adminMuted=!!m.muted;setFrozen(!!m.frozen,true);applyAdminWorld(m.world);showAnnounce(m.announce);showCountdown(m.countdown);dropBanned();break;
  case 'bans':adminBans=m.bans||adminBans;dropBanned();break;
  case 'announce':showAnnounce(m.announce);break;
  case 'countdown':showCountdown(m.countdown);break;
  case 'world':{const was=!!adminWorld;applyAdminWorld(m.world);if(m.world)toast('Admin: '+TOD[tod].name+(snowing?' · Snowfall':''));else if(was)toast('Weather is yours again');break}
  case 'teleport':if(started&&Number.isFinite(m.x)&&Number.isFinite(m.z)){closePicker?.();teleport(m.x,m.z,P.yaw);stand(zoneInfo()?.name||'Open terrain');toast('Teleported by the admin')}break;
  case 'whisper':chatLine('Admin',String(m.text||''),'sys');say('Admin',String(m.text||'').replace(/[<>&]/g,''),'admin');sfx.chime?.(2);break;
  case 'freeze':setFrozen(!!m.on);break;
  case 'muted':adminMuted=!!m.on;toast(m.on?'You are muted in chat':'You can chat again');break;
  case 'kick':adminOut('Kicked off the mountain by the admin'+(m.reason?': '+String(m.reason):'')+'. You can rejoin in one minute.',60000);break;
  case 'banned':{const u=m.until||Date.now()+3650*864e5;store.set(banKey(),u);
   adminOut('You are banned'+(m.until?' until '+new Date(m.until).toLocaleString('en-US'):'')+(m.reason?': '+String(m.reason):''),Math.min(2**31-1,u-Date.now()));break}
  case 'badname':adminOut('This name is not allowed. Please pick another one.',2**31-1);askName?.();break
 }
}
// Frozen by the admin: the rider stands still (no physics) until thawed; others still see him.
function setFrozen(on,quiet){
 if(on===adminFrozen)return;adminFrozen=on;
 if(on){P.v.set(0,0,0);if(race)clearRace();if(P.run){P.run=null;$('timer').style.display='none'}}
 const e=adminBox('adminFreeze','position:fixed;inset:0;z-index:78;pointer-events:none;box-shadow:inset 0 0 120px 30px #9fd8ffcc;border:6px solid #bfe6ff;display:none');
 e.style.display=on?'block':'none';
 if(!quiet||on){say(on?'Frozen':'Thawed',on?'The admin stopped you':'You can ride on','admin');toast(on?'Frozen by the admin':'Thawed again')}
}
