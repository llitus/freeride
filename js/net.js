// Freeride · One Cloudflare room for WebSocket and HTTPS riders.
// Optional direct routes can arrive later. Deduplicate them by the per-tab UID.
const NET_WAYS=[{name:'server',server:NET_SERVER},{name:'nostr',urls:['https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm','https://esm.sh/trystero@0.27.0'],cfg:{relayConfig:{redundancy:10}}},
 {name:'mqtt',urls:['https://cdn.jsdelivr.net/npm/@trystero-p2p/mqtt@0.27.0/+esm','https://esm.sh/@trystero-p2p/mqtt@0.27.0'],cfg:{}}];
// Local test copies (localhost) meet in their own space, so tests never show up on the real mountain.
const NET_APP=mountainApp(MAPID),PUBLIC_ROOM='berg',MAX_PEERS=60;
const ROOM=PUBLIC_ROOM;
const NAME_RE=/^[A-Za-z0-9ÄÖÜäöüß_-]{1,16}$/;
const peers=new Map(),greeted=new Set();
let nextSync=0,aloneAt=0,netEpoch=0,netOK=false,failures=0,mapTick=0;
let room=null,connecting=false,retryAt=0,pingAt=0,sendState=null,sendChat=null;
let serverMode='connecting',srvUp=false;
// STUN finds the public address so two browsers can talk directly. (The free openrelay TURN server is gone, so none is listed.)
const NET_RTC={iceServers:[{urls:["stun:stun.l.google.com:19302","stun:stun1.l.google.com:19302","stun:stun.cloudflare.com:3478"]},{urls:["stun:stun.nextcloud.com:443","stun:global.stun.twilio.com:3478"]}]};
function connectionText(){
 const de=LANG==='de';
 if(OFFLINE)return 'Offline';
 if(srvUp)return (de?'Verbunden':'Connected')+', '+(serverMode==='ws'?'WebSocket':'HTTPS');
 if(peers.size)return de?'Direktverbindung':'Direct connection';
 if(serverMode==='full')return de?'Berg voll, neuer Versuch':'Room full, retrying';
 if(serverMode==='fallback')return de?'Prüfe HTTPS …':'Trying HTTPS …';
 if(serverMode==='retry')return de?'Verbindung wird erneuert …':'Reconnecting …';
 return de?'Verbinde …':'Connecting …'
}
// Under the minimap (since 1.8.41): connected and how many ride here, you included. Nothing while the line is being set up, "Offline" only
// if that takes long. The rider list (Z) still names the details.
const OFF_WAIT=15000;let offAt=0,offTimer=0;
function connectionShort(){
 const de=LANG==='de',n=peers.size+1;
 if(netOK)return (de?'Verbunden':'Connected')+', '+n+(de?' Spieler':n===1?' player':' players');
 return OFFLINE||offAt&&performance.now()-offAt>=OFF_WAIT?'Offline':''
}
function liveLabel(){
 netOK=srvUp||peers.size>0;
 if(picker==='crew')roster();
 clearTimeout(offTimer);if(netOK)offAt=0;else{offAt=offAt||performance.now();if(performance.now()-offAt<OFF_WAIT)offTimer=setTimeout(liveLabel,OFF_WAIT+50)}
 const txt=connectionShort();
 $('online').textContent=txt;$('online').classList.toggle('off',!netOK);
 $('liveMap').textContent=txt&&'● '+txt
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
 const finishes=new Map();
 const equipment={board:s[10],trim:s[13],base:s[15],style:s[16],poles:s[25]===1?0:1};
 function copy(src){
  const dst=src.clone(false);nodes.set(src,dst);
  const mat=src.material;
  if(equipment.board===2&&(mat===sledModel.body||mat===sledModel.trim||mat===sledModel.glowMat)){
   if(!finishes.has(mat)){
    const finish=Gloss.copy(mat);finish.color.copy(lin(palette[mat===sledModel.body?equipment.base:equipment.trim][1]));
    finishes.set(mat,finish)
   }
   dst.material=finishes.get(mat)
  }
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
 const actor={BONES:bones,SK:{head:get(SK.head),ski:SK.ski.map(get),cuff:SK.cuff.map(get),pole:SK.pole.map(get),fist:SK.fist.map(get),palm:SK.palm.map(get),body:skin},
  sled:get(sledModel.g),deck:get(deck),bootGaiters:bootGaiters.map(get),gear:equipment,
  AN:{...AN,cr:.2,crV:0,phi:0,ctr:0,wob:0,land:0,grabW:0,grabK:0,lean:0,wind:0,tuck:0,slide:0,brakeYaw:0,pole:[0,0],hand:null},
  P:{v:new V3(),pre:{s:0,f:0},pushPh:1,poleT:2,airT:1,toGround:1,brakeSide:1}};
 {const open=freeHands(equipment);actor.SK.palm.forEach(o=>o.visible=open);actor.SK.fist.forEach(o=>o.visible=!open);if(!hasPoles(equipment))actor.SK.pole.forEach(o=>o.visible=false)}
 actor.SK.head.children.forEach(o=>o.visible=true);applyKitForm(kit,get);
 actor.deck.visible=equipment.board===1;actor.bootGaiters.forEach(o=>o.visible=equipment.board===1);{const sl=get(sledModel.g);if(sl)sl.visible=equipment.board===2}
 actor.SK.ski.forEach(o=>o.visible=!equipment.board);actor.SK.cuff.forEach(o=>o.visible=!equipment.board);
 bootsOnly(actor.SK,equipment.board===2);
 if(equipment.board===2){actor.SK.cuff.forEach(o=>o.visible=true);actor.SK.ski.forEach(o=>o.visible=true)}
 if(s[11]===8||s[10]===3)actor.gear={...equipment,board:s[11]===8?0:3};
 bootsRider(actor,s[11]===8||s[10]===3);
 const label=textTex([name],'#0a1c32','#ffffff',512,104);
 const marker=new T.Sprite(new T.SpriteMaterial({map:label,transparent:true,opacity:.96,depthWrite:false,toneMapped:false}));
 root.add(marker);scene.add(root);return {root,body,marker,actor,owned,skeleton,finishes,tread:get(sledModel.tread),bars:get(sledModel.bars),skids:sledModel.skids.map(get)}
}
// Without skis, board or snowmobile, only in boots (on foot, in the Gipfelstube, in a gondola and while getting in or out), or with them.
function bootsRider(a,on){
 if(a.boots===on)return;a.boots=on;const b=a.gear.board;
 a.deck.visible=!on&&b===1;a.bootGaiters.forEach(o=>o.visible=!on&&b===1);if(a.sled)a.sled.visible=!on&&b===2;
 a.SK.pole.forEach(o=>o.visible=!on&&!b&&hasPoles(a.gear));
 for(const list of [a.SK.cuff,a.SK.ski])list.forEach(o=>o.visible=on||!b||b===2);bootsOnly(a.SK,on||b===2)
}
function freeRider(p){
 const m=p.model;if(!m)return;Tumble.clear(m.actor.BONES);
 m.root.parent?.remove(m.root);m.owned.forEach(g=>g.dispose());m.finishes.forEach(f=>f.dispose());m.skeleton.dispose?.();
 m.marker.material.map.dispose();m.marker.material.dispose();p.model=null
}
function removePeer(id,p){freeRider(p);LiftScene.release(p);peers.delete(id);trackReset('p'+id);delete sprayAcc['p'+id]}
const smallInt=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
function validState(s){
 return Array.isArray(s)&&s.length===27&&s.every(Number.isFinite)&&s.every(v=>Math.abs(v)<1e10)&&
  smallInt(s[9],OUTFITS.length-1)&&smallInt(s[10],3)&&smallInt(s[11],8)&&(s[11]!==8||(Math.abs(s[0]-16)<=6&&Math.abs(s[2]-988)<=5))&&smallInt(s[12],1)&&
  smallInt(s[13],palette.length-1)&&smallInt(s[14],1)&&smallInt(s[15],palette.length-1)&&smallInt(s[16],patterns.length-1)&&smallInt(s[20],8)&&
  smallInt(s[24],1)&&smallInt(s[25],6)&&s[26]>=0
}
// One state message from one peer. Peers vanish on leave or after 12 s of silence.
function acceptPeer(id0,d,now=performance.now(),rk){
 if(!d||typeof d!=='object')return;
 const s=d.s,name=d.n;
 if(typeof name!=='string'||!NAME_RE.test(name)||!validState(s))return;
 if(peerBanned(name,d.u))return;
 if(d.u===UID)return;const id=rk?peerKey(rk,d):id0;
 let p=peers.get(id);const isNew=!p;
 if(!p){
  if(peers.size>=MAX_PEERS)return;
  p={pos:new V3(s[0],s[1],s[2]),yaw:s[6],pitch:s[7],lean:s[8],ping:0,chat:[]};peers.set(id,p);
  if(!greeted.has(id)){greeted.add(id);sysMsg(name+' joined the mountain');sfx.chime?.(1)}
  p.name=name
 }
 if(rk)(p.routes||(p.routes=new Set)).add(rk);
 // A late duplicate must not undo an outfit change, destroy an avatar or keep
 // an old position alive. A new route still counts even when its frame is old.
 if(Number.isFinite(d.t)){
  if(p.lastT!=null&&d.t<=p.lastT)return;
  p.lastT=d.t
 }
 Crew.read(p,d.lf,now);LiftScene.read(p,d.la);
 if(d.mark)SnowBreak.receive(p,s,d.mark,now);
 const changed=p.name!==name||p.s?.[10]!==s[10]||p.s?.[9]!==s[9];
 if(p.name!==name)sysMsg(p.name+' is now called '+name);
 p.name=name;const type=[name,s[11]===8,s[9],s[10],s[13],s[15],s[16],s[25]].join('/');
 if(p.type!==type)freeRider(p);
 let at=now;
 if(Number.isFinite(d.t)){const off=now-d.t;if(p.off==null||off<p.off)p.off=off;else p.off+=Math.min(off-p.off,(now-(p.rx||now))*.002);at=d.t+p.off;p.jit=lerp(p.jit??25,clamp(now-at,0,220),.06)}
 p.rx=now;if(!p.buf)p.buf=[];const B=p.buf;if(B.length&&at<=B[B.length-1].t)at=B[B.length-1].t+1;
 if(p.pos.distanceToSquared(tv1.set(s[0],s[1],s[2]))>55*55||p.s&&(p.s[11]===8)!==(s[11]===8)){p.pos.copy(tv1);p.yaw=s[6];p.pitch=s[7];B.length=0}
 B.push({t:at,s});while(B.length>40||B.length>2&&B[0].t<now-3000)B.shift();
 p.type=type;p.s=s;p.at=now;p.expiry=now+12000;
 // roster() reads equipment and balance immediately, including when Z is open.
 if(isNew||changed)liveLabel()
}
function packet(){
 const moving=!(waiting||paused||mapOn()||picker||done||helpOn()||spec);
 const v=moving?P.v:ZERO_LIVE,air=P.mode==='air';
 return [P.p.x,P.p.y,P.p.z,v.x,v.y,v.z,wrapA(P.yaw+(P.sw&&!gear.board?PI:0)+(air?P.spin:0)),air?wrapA(P.flip+P.pitch):0,clamp(P.edge,-1,1),OUTFITS.indexOf(OUT),+gear.board,Lodge.inside()?8:air?1:P.mode==='lift'?(P.lift.kind==='tow'?6:P.lift.kind==='cabin'?7:3):P.mode==='grind'?4:P.mode==='crash'?5:0,+P.sw,gear.trim,+moving,
 gear.base,gear.style,...[P.tuck,P.charge,P.brake].map(v=>Math.round(clamp(v,0,1)*100)),Lodge.inside()?Lodge.emote():air?P.grab+1:0,
 ...[P.latA,P.spinV,P.flipV].map(v=>Math.round(clamp(v,-40,40))+40),+(P.brakeSide>0),/* 1: skis without poles */+(!gear.board&&!hasPoles(gear)),wallet()].map(n=>Math.round(n*100)/100)
}
const ZERO_LIVE=new V3();
async function loadLib(urls){
 for(const url of urls){try{const lib=await import(url);if(lib.joinRoom)return lib}catch{}}
 return null
}
// One session id per page load: the same person reached over two signalling ways counts once.
const UID=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>(b%36).toString(36)).join(''),UID_RE=/^[a-z0-9]{6,20}$/;
const alias=new Map();
function peerKey(rk,d){if(d&&typeof d.u==='string'&&UID_RE.test(d.u)){alias.set(rk,d.u);return d.u}return alias.get(rk)||rk}
// A stale direct route can throw synchronously while a relay is still usable.
async function routeSend(action,d,options){try{await action.send(d,options)}catch{}}
async function routeLeave(r){try{await r.leave()}catch{}}
async function routePing(r,id,p){
 try{const ms=await r.ping(id);if(Number.isFinite(ms))p.ping=Math.max(1,Math.round(ms))}catch{}
}
function livePeerCount(){
 let n=0;
 if(room)for(const {r} of room.list)try{n+=Object.keys(r.getPeers()||{}).length}catch{}
 return n
}
// The shared room starts synchronously, even if external libraries never load.
function connect(){
 if(OFFLINE||room||connecting||!riderName||naming||banActive())return;
 connecting=true;
 const epoch=netEpoch,R={list:[]};room=R;
 function attach(r,ri){
   const st=r.makeAction('st'),ch=r.makeAction('chat'),x={r,st,ch,ri};
   st.onMessage((d,{peerId})=>{if(room===R)acceptPeer(peerId,d,performance.now(),ri+':'+peerId)});
   ch.onMessage((d,{peerId})=>{if(room===R)gotChat(ri+':'+peerId,d)});
   // Newcomers get our state right away, so they see us without waiting for the next tick.
   r.onPeerJoin(({peerId})=>{if(room!==R||!riderName)return;let d;try{d=statePacket()}catch{return}routeSend(st,d,{target:peerId})});
   r.onPeerLeave(({peerId})=>{if(room===R)dropRoute(ri+':'+peerId)});
   R.list.push(x)
 }
 try{
  const server=mountainLink({app:NET_APP,room:ROOM,
   identity:()=>({n:riderName,u:UID,v:NET_VERSION}),
   status:mode=>{
    if(room!==R)return;
    serverMode=mode;srvUp=mode==='ws'||mode==='https';
    if(srvUp){failures=0;nextSync=0}
    if(mode==='retry')failures++;
    liveLabel()
   },
   radio:Band.sync,system:m=>{if(room===R)netSys(m)}
  });
  attach(server,0);
  sendState=(d,target,ri)=>{for(const x of R.list)if(!target||x.ri===ri)routeSend(x.st,d,target?{target}:undefined)};
  sendChat=t=>{for(const x of R.list)routeSend(x.ch,t)};
  nextSync=0;
  NET_WAYS.forEach((way,ri)=>{
   if(!way.urls)return;
   loadLib(way.urls).then(lib=>{
    if(!lib||room!==R||netEpoch!==epoch)return;
    const direct=lib.joinRoom({appId:NET_APP,rtcConfig:NET_RTC,...way.cfg},ROOM);
    try{attach(direct,ri)}catch(err){routeLeave(direct);throw err}
   }).catch(()=>{}) // A direct route failure never tears down the room.
  })
 }catch{
  if(room===R){failures++;rejoinMountain(Math.min(15000,1000*2**Math.min(4,failures)))}
 }finally{connecting=false;liveLabel()}
}
const statePacket=()=>({s:packet(),mark:SnowBreak.outgoing(),lf:Crew.field(),la:LiftScene.field(),n:riderName,t:Math.round(performance.now()),u:UID});
// One way to a peer closed: the peer only leaves once no way to it is left.
function dropRoute(rk){
 const id=alias.get(rk)||rk;alias.delete(rk);const p=peers.get(id);if(!p)return;
 p.routes?.delete(rk);if(p.routes&&p.routes.size)return;
 greeted.delete(id);sysMsg(p.name+' left the mountain');removePeer(id,p);liveLabel()
}
// Called every frame: connect lazily (only after a name was chosen) and send our state.
function netTick(now){
 if(OFFLINE||naming||!riderName)return;
 if(!room){if(!connecting&&now>=retryAt&&!banActive())connect();return}
 if(now>=pingAt&&peers.size){
  pingAt=now+3000;
  for(const p of peers.values())for(const k of p.routes||[]){
   const i=k.indexOf(':'),x=room.list.find(y=>y.ri===+k.slice(0,i));
   if(x){routePing(x.r,k.slice(i+1),p);break}
  }
 }
 if(now<nextSync)return;
 // Alone on the mountain: one message every 10 s is enough for the server to know name, Steez and place (admin page).
 if(!peers.size&&!livePeerCount()){nextSync=now+1000;if(!srvUp||now<aloneAt)return;aloneAt=now+10000;sendState(statePacket());return}
 const d=statePacket(),s=d.s;sendState(d);
 nextSync=now+(s[14]?(mapOn()?250:66):700)
}
function leaveMountain(){
 netEpoch++;netOK=srvUp=false;serverMode='connecting';
 const r=room;room=null;sendState=sendChat=null;aloneAt=0;
 if(r)for(const x of r.list)routeLeave(x.r);
 alias.clear();
 for(const [id,p] of peers)removePeer(id,p);
 greeted.clear();liveLabel()
}

addEventListener('pagehide',()=>{if(room)leaveMountain()});
addEventListener('pageshow',()=>{nextSync=0;retryAt=0});
function rejoinMountain(ms){leaveMountain();retryAt=performance.now()+ms}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)nextSync=0});
// While the tab is hidden the frame loop sleeps, so a slow heartbeat keeps us on the others' mountain.
setInterval(()=>{if(document.hidden&&room&&riderName&&sendState&&(peers.size||livePeerCount()))sendState(statePacket())},1000);

// ---- Chat --------------------------------------------------------------------------------------
let chatOpen=false,myChat=[];
function cleanText(t){return typeof t==='string'?t.replace(/[\u0000-\u001f\u007f​-‏‪-‮]/g,'').trim().slice(0,120):''}
function chatLine(name,text,cls){
 const box=$('chatlog'),row=document.createElement('div');if(cls)row.className=cls;
 if(name){row.translate=false; // what riders write stays as it is
  const b=document.createElement('b');b.textContent=name+': ';row.appendChild(b)}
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
 if(myChat.length>=5){toast('Not so fast, wait a moment');return}myChat.push(now);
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
 const f=1-Math.exp(-dt*18),viewer=spec&&peers.get(spec.id)?.pos||P.p,onLift=s=>s[11]===3||s[11]===6||s[11]===7;LiftScene.cars.length=0;
 for(const [id,p] of peers)try{
  if(now>p.expiry){
   for(const rk of p.routes||[])alias.delete(rk);
   greeted.delete(id);removePeer(id,p);liveLabel();continue
  }
  // Play the snapshots back a little in the past (delay follows the measured jitter) and interpolate between
  // two real states; only past the newest one extrapolate briefly with its velocity.
  const want=clamp(55+2.2*(p.jit??25),70,320);p.delay=p.delay==null?want:p.delay+clamp(want-p.delay,-dt*100,dt*100);
  const B=p.buf||[],rt=now-p.delay;let s=p.s,k=-1,yawT=s[6],pitchT=s[7];
  for(let j=B.length-2;j>=0;j--)if(B[j].t<=rt){k=j;break}
  // On and off a lift the place jumps from the lane to the vehicle and back: up to that moment the friend is shown as before.
  if(k>=0&&onLift(B[k].s)!==onLift(B[k+1].s)){s=B[k].s;const A=s,t=clamp((rt-B[k].t)*.001,0,.4);tv1.set(A[0]+A[3]*t,A[1]+A[4]*t,A[2]+A[5]*t);yawT=A[6];pitchT=A[7]}
  else if(k>=0&&B[k+1].t>rt){if(onLift(s)!==onLift(B[k].s))s=B[k].s;const A=B[k].s,C=B[k+1].s,u=clamp((rt-B[k].t)/Math.max(1,B[k+1].t-B[k].t),0,1);
   tv1.set(lerp(A[0],C[0],u),lerp(A[1],C[1],u),lerp(A[2],C[2],u));yawT=A[6]+wrapA(C[6]-A[6])*u;pitchT=A[7]+wrapA(C[7]-A[7])*u}
  else if(B.length&&rt<B[0].t){const A=B[0].s;tv1.set(A[0],A[1],A[2]);yawT=A[6];pitchT=A[7]}
  else{const N=B.length?B[B.length-1]:{t:p.at,s},A=N.s,t=clamp((rt-N.t)*.001,0,.6);tv1.set(A[0]+A[3]*t,A[1]+A[4]*t-(A[11]===1?.5*G*t*t:0),A[2]+A[5]*t);yawT=A[6];pitchT=A[7]}
  const g=1-Math.exp(-dt*26);if(p.pos.distanceToSquared(tv1)>30*30)p.pos.copy(tv1);else if(p.shown&&onLift(p.shown)!==onLift(s)){p.pos.copy(tv1);p.yaw=yawT;p.pitch=pitchT}else p.pos.lerp(tv1,g);
  p.yaw+=wrapA(yawT-p.yaw)*g;p.pitch+=wrapA(pitchT-p.pitch)*g;p.lean=lerp(p.lean,s[8],f);const before=p.shown;p.shown=s;
  const near=p.pos.distanceTo(P.p),dist=spec?p.pos.distanceTo(viewer):near;Hitbox.level(p.pos);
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
  // Friends in one chair or cabin: one vehicle, and everybody sits on their own place in it.
  const ride=onLift(s)?Crew.other(id,p):null,lead=ride&&ride.lead;if(lead)p.pos.copy(lead==='me'?P.p:peers.get(lead).pos);if(lead==='me')p.yaw=Math.atan2(P.lift.dx,P.lift.dz);
  // Getting on, sitting, getting off: the same scene as for the own rider, from the place of the vehicle on its line (js/liftscene.js).
  const act=LiftScene.friend(p,s,now);LiftScene.calling(id,p,now,dt);if(before)LiftScene.after(p,before,s);
  bootsRider(p.model.actor,!!p.feet||s[10]===3);
  // A friend only disappears while the camera is right inside them (since 1.8.62 riders are solid, see hitbox.js).
  root.visible=lead==='me'||Math.hypot(p.pos.x-cam.position.x,p.pos.z-cam.position.z)>.42||cam.position.y>p.pos.y+2.1||cam.position.y<p.pos.y-.3;
  const range=p.pos.distanceTo(cam.position);
  marker.visible=range<220;
  const w=clamp(range*2*Math.tan(cam.fov*PI/360)*158/innerHeight,.72,68);
  marker.scale.set(w,w*.203,1);marker.position.y=2.15+w*.115;root.position.copy(p.pos);
  // Friends stand on the street and sink into powder just like the player, also when they fall.
  const down=s[11]===5;
  if(!s[11]||s[11]===6||down){
   if(near<140){const px=p.pos.x,pz=p.pos.z,k=1-Math.exp(-8*dt);p.deep=lerp(p.deep||0,s[11]===6?0:Powder.depth(px,pz),k);p.sink=lerp(p.sink||0,down?.2*p.deep:Powder.goal(s[10],p.deep,Math.hypot(s[3],s[5]),.5*Math.abs(p.lean||0)),k);p.rise=lerp(p.rise||0,Powder.road(px,pz,p.yaw,s[10]===3?0:.75),1-Math.exp(-30*dt))}else p.deep=p.sink=p.rise=0;
  }
  if(!s[11]||s[11]===6){
   root.position.y=hAt(p.pos.x,p.pos.z)+p.rise-p.sink;
   normalAt(p.pos.x,p.pos.z,tv4);if(s[10]===3){root.quaternion.setFromAxisAngle(UPV,p.yaw);footSlope(p.model.actor.AN,tv4,p.yaw,dt)}else groundQuat(p.yaw,tv4,root.quaternion);if(s[10]&&s[10]!==3)root.quaternion.multiply(tq1.setFromAxisAngle(UPV,p.model.actor.AN.brakeYaw))
  }else if(down){
   // Thrown through the air nobody sinks in, and between two messages nobody slips under the ground.
   const g=hAt(p.pos.x,p.pos.z),y=Math.max(g,p.pos.y),low=1-clamp((y-g)/.5,0,1),B=p.model.actor.P;B.rise=p.rise*low;B.sink=p.sink*low;root.position.y=y+B.rise-B.sink;
   groundQuat(p.yaw,normalAt(p.pos.x,p.pos.z,tv4),root.quaternion);if(s[10]===3)root.quaternion.slerp(tq1.setFromAxisAngle(UPV,p.yaw),sstep(.55,.95,Tumble.up(a.BONES)))}
  else root.quaternion.setFromAxisAngle(UPV,p.yaw);
  if(act&&act.kind!=='tow'){body.rotation.set(0,act.yaw,0);body.position.set(act.x,act.y+spinner.position.y,act.z)}
  else{body.rotation.set(p.pitch,0,0,'YXZ');body.position.set(0,spinner.position.y,0)}
  const kind=s[11]===7?'cabin':s[11]===6?'tow':s[11]===3?'chair':'';
  if(kind!==p.model.transport){
   if(p.model.vehicle)root.remove(p.model.vehicle);
   p.model.transport=kind;p.model.vehicle=null;
   if(kind){
    const vehicle=fleet[kind].player.clone();
    vehicle.visible=true;vehicle.position.set(0,0,0);vehicle.quaternion.identity();root.add(vehicle);p.model.vehicle=vehicle
   }
  }
  if(kind){
   const v=p.model.vehicle;v.visible=!lead&&(kind!=='tow'||!!act);
   if(!lead)LiftScene.cars.push({kind,x:p.pos.x,z:p.pos.z,yaw:p.yaw});
   if(act&&kind==='tow')LiftScene.towRide(v,act,root.position,root.quaternion,s[10],root);else if(act)LiftScene.dress(v,act)
  }
  if(kind==='cabin')marker.position.y+=.76;
  const a=p.model.actor;
  a.SK.pole.forEach(o=>o.visible=hasPoles(a.gear)&&!s[10]&&!p.feet);
  a.P.v.set(s[3],s[4],s[5]);a.P.back=s[3]*Math.sin(p.yaw)+s[5]*Math.cos(p.yaw)<-.2;
  Object.assign(a.P,{snowPause:Math.max(0,((p.pauseUntil||0)-now)*.001),mode:['ski','air','air','lift','grind','crash','lift','lift'][s[11]],lift:kind?{kind}:null,sw:!!s[12],idleT:1,
   edge:p.lean,steer:p.lean,gSlide:p.lean,brakeSide:s[24]?1:-1,tuck:s[17]/100,charge:s[18]/100,
   brake:s[19]/100,grab:s[20]-1,latA:s[21]-40,spinV:s[22]-40,flipV:s[23]-40});
  if(s[10]===2)sledTurn(p.model.bars,p.model.skids,a.AN.bar||0);
  if(s[10]===2)animateTrack(p.model.tread,s[11]?0:a.P.v.length(),now);
  if(s[10]===2){const glow=p.model.finishes.get(sledModel.glowMat);if(glow)glow.opacity=lerp(.05,.5,Gloss.dark())}
  a.act=act;a.feet=!act&&!!p.feet&&s[10]!==3;
  if(range<70||now>=(p.model.poseTime||0)){
   poseSkier(Math.min(dt+(p.model.poseDebt||0),.08),a);p.model.poseDebt=0;
   p.model.poseTime=now+(range>140?70:38)
  }else p.model.poseDebt=(p.model.poseDebt||0)+dt;
  a.P.deep=p.deep||0;a.P.yaw=p.yaw;
  if((!s[11]||s[11]===6)&&near<160)trackStep('p'+id,Math.hypot(s[3],s[5])*dt,p.pos.x,p.pos.z,p.yaw,p.feet?3:s[10],s[19]/100,a.AN.brakeYaw,a.AN.phi,near<45&&p.sink>.025,range<70?a.SK.ski:null,root);else trackReset('p'+id);
  if(!s[11]&&s[10]<3&&!p.feet&&near<45&&p.sink>.025){root.updateMatrixWorld(true);Powder.press('p'+id,s[10],a.SK.ski,a.deck,p.model.tread)}
  // Friends close by throw up snow as well.
  if(!s[11]&&near<70&&s[10]!==3&&!p.feet)rideSpray('p'+id,p.pos,a.P.v,p.yaw,a.AN.phi,s[19]/100,0,a.P.brakeSide,p.deep||0,s[10],dt,near<30?.7:.35)
 }catch(err){console.warn('Live rider removed',err);removePeer(id,p);liveLabel()}
 Hitbox.level(P.p);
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
 e.textContent=adminCountText+', '+(left>0?Math.floor(left/3600)?Math.floor(left/3600)+':'+String(Math.floor(left/60)%60).padStart(2,'0')+':'+String(left%60).padStart(2,'0'):Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'NOW!')
}
setInterval(tickCountdown,500);
function applyAdminWorld(w){
 adminWorld=w||null;if(!adminWorld)return;
 tod=clamp(adminWorld.tod|0,0,TOD.length-1);setSnowing(adminWorld.snow)
}
function netSys(m){
 switch(m.kind){
  case 'radio':break; // The transport already applied the server clock, including latency.
  case 'cooldown':toast(LANG==='de'?'Songwechsel alle 15 Sekunden':'Wait 15 seconds between songs');break;
  case 'state':adminBans=m.bans||adminBans;adminMuted=!!m.muted;setFrozen(!!m.frozen,true);applyAdminWorld(m.world);showAnnounce(m.announce);showCountdown(m.countdown);dropBanned();break;
  case 'bans':adminBans=m.bans||adminBans;dropBanned();break;
  case 'announce':showAnnounce(m.announce);break;
  case 'countdown':showCountdown(m.countdown);break;
  case 'world':{const was=!!adminWorld;applyAdminWorld(m.world);if(m.world)toast('Admin: '+TOD[tod].name+(snowing?', Snowfall':''));else if(was)toast('Weather is yours again');break}
  case 'teleport':if(started&&Number.isFinite(m.x)&&Number.isFinite(m.z)){closePicker?.();teleport(m.x,m.z,P.yaw);stand(zoneInfo()?.name||'Open terrain');toast('Teleported by the admin')}break;
  case 'whisper':chatLine('Admin',String(m.text||''),'sys');say('Admin',String(m.text||'').replace(/[<>&]/g,''),'admin');sfx.chime?.(2);break;
  case 'freeze':setFrozen(!!m.on);break;
  case 'muted':adminMuted=!!m.on;toast(m.on?'You are muted in chat':'You can chat again');break;
  case 'kick':adminOut('Kicked off the mountain by the admin'+(m.reason?': '+String(m.reason):'')+'. You can rejoin in one minute.',60000);break;
  case 'banned':{const u=m.until||Date.now()+3650*864e5;store.set(banKey(),u);
   adminOut('You are banned'+(m.until?' until '+new Date(m.until).toLocaleString('en-US'):'')+(m.reason?': '+String(m.reason):''),Math.min(2**31-1,u-Date.now()));break}
  case 'gone':acctPost('check',{name:riderName});break; // The server confirms the deletion with 'wipe'.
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
