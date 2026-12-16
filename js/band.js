// Gipfelstube radio. Start times are server milliseconds, independent of entry,
// mute, buffering or the number of people inside. No audio downloads on the slopes.
const Band=(()=>{
 const SONGS=[
  {name:'Heute gehört die Nacht uns',file:'nacht',seconds:207.6,bpm:140},
  {name:'Herz im Höhenflug',file:'hoehenflug',seconds:228,bpm:152},
  {name:'Tanz mit mir',file:'tanz',seconds:213.24,bpm:128}
 ];
 const loop=SONGS.reduce((n,s)=>n+s.seconds,0);
 let delay=0,origin=0,server=false,player,bus,filter,current=-1,lastCheck=0,stopAt=0,retry=0,blocked=false;
 const now=()=>Date.now()+delay;
 function at(ms=now()){
  let t=((ms-origin)/1000%loop+loop)%loop;
  for(let i=0;i<SONGS.length;i++){
   const song=SONGS[i];
   if(t<song.seconds)return {i,song,t};
   t-=song.seconds
  }
  return {i:0,song:SONGS[0],t:0}
 }
 function sync(m,lag=0){
  if(!Number.isFinite(m?.now)||!Number.isFinite(m.origin))return;
  const delta=m.now+Math.min(800,lag/2)-Date.now();
  if(!server||Math.abs(delay-delta)>400)delay=delta;
  else delay=lerp(delay,delta,.1);
  server=true;
  if(origin!==m.origin){origin=m.origin;lastCheck=0;if(Lodge.inside())title()}
 }
 function title(){toast('♪  '+at().song.name)}
 function skip(){
  if(!OFFLINE){
   if(server&&srvUp&&room?.list[0])room.list[0].r.nextSong(statePacket());
   else toast(LANG==='de'?'Songwechsel braucht den aktuellen Server':'Song changes require the updated server');
   return
  }
  const {i}=at();origin=now()-SONGS.slice(0,(i+1)%3).reduce((n,s)=>n+s.seconds*1000,0);title()
 }
 function play(){
  if(!player||stopAt||document.hidden)return;
  retry=performance.now()+2000;
  player.play()?.catch(e=>{if(e.name==='NotAllowedError')blocked=true})
 }
 function retryGesture(){if(blocked&&player&&!stopAt){blocked=false;play()}}
 addEventListener('keydown',retryGesture);addEventListener('pointerdown',retryGesture);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)player?.pause();
  lastCheck=retry=0
 });
 function align(){
  if(!player||player.readyState<1||!Number.isFinite(player.duration)||player.duration<=0)return;
  const p=at();if(current!==p.i)return;
  const diff=p.t-player.currentTime;
  if(Math.abs(diff)>.28&&!player.seeking){
   player.currentTime=Math.min(p.t,Math.max(0,player.duration-.03))
  }
  player.playbackRate=Math.abs(diff)>.05&&Math.abs(diff)<.28?1+clamp(diff*.12,-.025,.025):1
 }
 function audio(){
  const c=AC.ctx;
  if(!c||!AC.master||typeof Audio==='undefined'||typeof c.createMediaElementSource!=='function')return;
  const inn=Lodge.inside(),d=inn?0:Math.hypot(P.p.x-16,P.p.z-983);
  const far=clamp((d-10)/120,0,1),v=(!started||paused||naming||document.hidden||!vol)?0:inn?.84:.68*(1-far)**1.7;
  if(!player){
   if(!v)return;
   if(OFFLINE&&!window.LODGE_AUDIO)return;
   player=new Audio();player.preload='auto';
   bus=c.createGain();bus.gain.value=0;filter=c.createBiquadFilter();filter.type='lowpass';
   c.createMediaElementSource(player).connect(filter);filter.connect(bus);bus.connect(AC.master);
   player.addEventListener('loadedmetadata',align);
   player.addEventListener('playing',align);
   player.addEventListener('ended',()=>{lastCheck=0})
  }
  const t=c.currentTime,ms=performance.now();
  if(bus.target!==v){bus.target=v;bus.gain.setTargetAtTime(v,t,.18)}
  if(!v){
   if(!stopAt)stopAt=ms+950;
   if(ms>=stopAt&&!player.paused)player.pause();
   return
  }
  if(stopAt){stopAt=lastCheck=retry=0}
  const hz=inn?19000:lerp(3600,340,Math.sqrt(far));
  if(filter.hz!==hz){filter.hz=hz;filter.frequency.setTargetAtTime(hz,t,.14)}
  if(ms<lastCheck)return;
  lastCheck=ms+250;
  const {song,i}=at();
  if(current!==i||player.error&&ms>=retry){
   if(inn&&current!==-1&&current!==i)title();
   current=i;player.src=window.LODGE_AUDIO?.[song.file]||'music/'+song.file+'.mp3';
   retry=0;blocked=false
  }
  align();
  if(player.paused&&!blocked&&ms>=retry)play()
 }
 return {SONGS,audio,title,skip,sync,at,beat(){const p=at();return p.t*p.song.bpm/60}}
})();
