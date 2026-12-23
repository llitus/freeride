// Freeride · Test helpers, loaded only on localhost (see index.html). Never part of the real game.
// Everything sits on one global object DEV, so no other global names are taken.
const DEV={
 errors:[],
 sleep:ms=>new Promise(r=>setTimeout(r,ms)),
 // Wait until loading has finished (the name dialog or the game shows).
 async ready(maxMs=60000){
  const t0=performance.now();
  // main.js hides #load as its very last loading step (naming is already true while loading).
  while(performance.now()-t0<maxMs){if($('load').style.display==='none')return true;await DEV.sleep(200)}
  throw Error('Spiel nicht geladen: ist das Browserfenster sichtbar?')
 },
 // Load, set a name, start riding. online:false keeps tests off the network.
 async start({name='Tester',online=false}={}){
  await DEV.ready();lbPublish=async()=>false; // test rides never reach the world leaderboards
  if(naming){if(!online)enterAs(name);else{$('riderName').value=name;submitName();while(acctBusy)await DEV.sleep(25)}}
  if(!online){leaveMountain();retryAt=Infinity}
  else if(!room&&!connecting)connect();
  // A hidden tab has no frame loop: keep the network ticking anyway.
  if(online&&!DEV._tick)DEV._tick=setInterval(()=>{if(document.hidden)netTick(performance.now())},150);
  waiting=false;paused=false;return true
 },
 // Start on a piste by name (or PISTES index) in a mode (default 4 = free riding).
 piste(which,m=4){
  const i=typeof which==='number'?which:PISTES.findIndex(p=>p.name===which);
  if(i<0)throw Error('Piste nicht gefunden: '+which);
  // sel indexes the race order, so look for the slot that shows this piste.
  sel=0;for(let k=0;k<PISTES.length;k++){sel=k;if(current()===PISTES[i])break}
  if(current()!==PISTES[i])throw Error("Piste nicht in der Auswahl: "+PISTES[i].name);mode=m;go();waiting=false;paused=false;return PISTES[i].name
 },
 at(x,z,yaw=0){teleport(x,z,yaw);stand();waiting=false;paused=false;return [x,hAt(x,z)]},
 // Ride for sec seconds of game time with held keys. Returns crashes, top speed, distance and where it ended.
 ride(sec,{keys=['KeyW'],dt=1/60,steer=null}={}){
  const crashes=[],start=P.p.clone();let vmax=0,dist=0,last=P.p.clone(),wasCrash=P.mode==='crash';
  keys.forEach(k=>K[k]=true);
  const realCrash=crash;let why='';crash=r=>{why=r;realCrash(r)};
  try{
   for(let t=0;t<sec;t+=dt){
    if(steer)steer(t,P);
    if(!adminFrozen)simulate(dt);
    const isCrash=P.mode==='crash';if(isCrash&&!wasCrash)crashes.push({t:+t.toFixed(1),x:Math.round(P.p.x),z:Math.round(P.p.z),why});wasCrash=isCrash;
    vmax=Math.max(vmax,P.v.length());dist+=P.p.distanceTo(last);last.copy(P.p)
   }
  }finally{keys.forEach(k=>K[k]=false);crash=realCrash}
  return {crashes,kmhMax:Math.round(vmax*3.6),dist:Math.round(dist),straight:Math.round(P.p.distanceTo(start)),end:[Math.round(P.p.x),Math.round(P.p.z)],mode:P.mode,zone:zoneInfo()?.name||''}
 },
 // A fake second rider standing (or moving) at x,z, fed through the real network code.
 fakePeer(name='Bot',x=P.p.x+6,z=P.p.z+6,vx=0,vz=0,id='dev-'+name){
  const s=packet().slice();s[0]=x;s[2]=z;s[1]=hAt(x,z);s[3]=vx;s[4]=0;s[5]=vz;s[11]=0;s[14]=1;
  acceptPeer(id,{s,n:name,t:Math.round(performance.now()),u:('dev'+name.toLowerCase()).replace(/[^a-z0-9]/g,'').padEnd(6,'0').slice(0,20)},performance.now(),'9:'+id);
  return peers.size
 },
 state(){return {mode:P.mode,kmh:Math.round(P.v.length()*3.6),pos:[Math.round(P.p.x),Math.round(P.p.y),Math.round(P.p.z)],board:['Ski','Snowboard','Schneemobil','Zu Fuß'][gear.board],race:!!race,run:!!P.run,peers:peers.size,zone:zoneInfo()?.name||'',errors:DEV.errors.length}}
};
addEventListener('error',e=>DEV.errors.push((e.message||'')+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));
addEventListener('unhandledrejection',e=>DEV.errors.push('Promise: '+(e.reason?.message||e.reason)));
