// Freeride · Adaptive resolution, frame loop and loading
let last=performance.now();
// Adaptive resolution: render sharper while the device keeps up, lower it smoothly when frames get slow.
let PR_MAX=screenLimit(),PR_MIN=Math.min(PR_MAX,MOBILE?.6:.75);
const perf={pr:Math.min(PR_MAX,MOBILE?1.25:1.6),cap:PR_MAX,acc:0,n:0,good:0,t0:performance.now(),shadows:true};
renderer.setPixelRatio(perf.pr);
let gpuLost=false,readyToPlay=false;
let viewW=innerWidth,viewH=innerHeight;
function resizeView(force=false){
 if(gpuLost||innerWidth<1||innerHeight<1)return;
 PR_MAX=screenLimit();PR_MIN=Math.min(PR_MAX,MOBILE?.6:.75);
 perf.check=null;perf.cap=PR_MAX;perf.pr=clamp(perf.pr,PR_MIN,PR_MAX);
 if(force||renderer.getPixelRatio?.()!==perf.pr)renderer.setPixelRatio(perf.pr);
 if(force||viewW!==innerWidth||viewH!==innerHeight){
  viewW=innerWidth;viewH=innerHeight;renderer.setSize(viewW,viewH)
 }
 cam.aspect=viewAspect();cam.updateProjectionMatrix()
}
function resetView(force=false){
 last=performance.now();camSnap=fpSnap=true;camShake=0;cs.yaw=cs.sl=0;cs.triOK=false;
 cs.look.copy(P.p);cs.tri.copy(P.p);cam.position.copy(P.p);cam.quaternion.identity();cam.fov=62;cam.zoom=1;
 if(!gpuLost){renderer.setRenderTarget(null);renderer.autoClear=true;resizeView(force)}
}
function recoverState(){
 if(!Number.isFinite(P.p.lengthSq()+P.v.lengthSq()+P.n.lengthSq()+P.yaw+P.pitch+P.latA+P.edge)){
  for(const a of [P,AN])for(const k of Object.keys(a))if(typeof a[k]==='number'&&!Number.isFinite(a[k]))a[k]=0;
  go();resetView();return
 }
 if(!Number.isFinite(cam.position.lengthSq()+cam.quaternion.lengthSq()+cam.fov+cam.aspect+cs.look.lengthSq()+cs.yaw)||cam.aspect<=0)resetView()
}
function lostView(e){
 e.preventDefault();gpuLost=true;releaseAll();
 $('load').style.display='flex';$('load').style.zIndex='10000';
 $('lmsg').textContent=LANG==='de'?'Grafik wird wiederhergestellt. Falls nötig, Seite neu laden.':'Restoring graphics. Reload if necessary.'
}
function restoredView(){
 gpuLost=false;perf.pr=Math.min(1,perf.pr);perf.t0=performance.now();perf.n=perf.acc=0;
 renderer.shadowMap.enabled=perf.shadows;renderer.shadowMap.type=T.PCFSoftShadowMap;
 resetView(true);applyTOD();if(readyToPlay)$('load').style.display='none'
}
$('gl').addEventListener('webglcontextlost',lostView);
$('gl').addEventListener('webglcontextrestored',restoredView);
addEventListener('pageshow',()=>{if(readyToPlay)resetView()});
document.addEventListener('visibilitychange',()=>{if(readyToPlay&&!document.hidden)resetView()});
function perfTick(ms,now){
 if(ms>250||document.hidden||now-perf.t0<6000)return;perf.acc+=ms;perf.n++;if(perf.n<40)return;
 const avg=perf.acc/perf.n;perf.acc=perf.n=0;
 // If a lower resolution did not make frames faster, the limit is elsewhere (a capped display): undo it.
 if(perf.check){const c=perf.check;perf.check=null;
  if(c.level!==undefined){if(avg>c.avg*.9){perf.levels=true;Look.autoLevel(c.level);perf.t0=now-3000}return}
  if(avg>c.avg*.9){perf.pr=perf.cap=c.pr;perf.flat=true;renderer.setPixelRatio(perf.pr);return}}
 if(avg>26.5){perf.good=0;
  // Automatic picture quality: drop the costly effects first, the rest only when a lower resolution was not enough.
  const l=Look.level;
  if(Look.choice<0&&l>0&&!perf.levels&&(l>1||perf.pr<=PR_MIN+.01||perf.flat)){Look.autoLevel(l-1);perf.check={level:l,avg};perf.t0=now-2500}
  else if(perf.pr>PR_MIN+.01&&!perf.flat){perf.check={pr:perf.pr,avg};perf.pr=Math.max(PR_MIN,perf.pr*.86);perf.cap=perf.pr;renderer.setPixelRatio(perf.pr)}
  else if(perf.shadows&&avg>40){perf.shadows=false;renderer.shadowMap.enabled=false;const mats=new Set();scene.traverse(o=>{if(o.material)mats.add(o.material)});for(const m of mats)m.needsUpdate=true}
 }else if(avg<18.5){
  // After a slowdown, wait about half a minute of smooth frames before trying a sharper image again.
  if(++perf.good>=(perf.pr>=perf.cap-.01?40:4)){perf.good=0;perf.cap=Math.min(PR_MAX,Math.max(perf.cap,perf.pr/.86));if(perf.pr<perf.cap-.01){perf.pr=Math.min(perf.cap,perf.pr/.86);renderer.setPixelRatio(perf.pr)}}
 }else perf.good=0
}
// Test hook for local development only (never active on the real site).
const DBG={freeze:false};
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname))window.__fs={DBG,perf,P,AN,K,SK,rig,cam,cs,peers,LIFTDATA,PISTES,get pipe(){return HALFPIPE},hAt,lbPublish,lbFetch,get camMode(){return camMode},set camMode(v){camMode=v}};
// Update notice: every minute (and when the tab comes back) ask the server for the current page.
// If its version differs from the one running here, say so once in the chat.
const VERSION=document.querySelector('meta[name="version"]')?.content||'';
let updSeen='',updBusy=false,updAt=0;
async function checkUpdate(){
 if(OFFLINE||updBusy||!VERSION||!started||document.hidden)return;updBusy=true;updAt=performance.now();
 try{
  const r=await fetch('./?update='+Date.now(),{cache:'no-store'});if(!r.ok)return;
  const html=await r.text(),m=html.match(/<meta name="version" content="([^"]+)"|Version (\d+\.\d+\.\d+)/),v=m&&(m[1]||m[2]);
  if(v&&v!==VERSION&&v!==updSeen){
   updSeen=v;const box=$('chatlog'),row=document.createElement('div');row.className='sys upd';
   row.textContent='Update '+v+' is out · reload the page'+(touchOn?'':' (F5)')+' to get it';box.appendChild(row);
   const what=html.match(/<meta name="news" content="([^"]{1,120})"/);if(what){const r2=document.createElement('div');r2.className='sys upd';r2.textContent=what[1].replace(/&amp;/g,'&');box.appendChild(r2)}
   while(box.children.length>7)box.firstChild.remove();toast('New version '+v+' · reload the page')
  }
 }catch(e){}finally{updBusy=false}
}
setInterval(checkUpdate,60000);
addEventListener('visibilitychange',()=>{if(!document.hidden&&performance.now()-updAt>15000)checkUpdate()});
// A browser can interrupt Web Audio during login or while changing devices.
// Audio failures must never interrupt the world render after updating the HUD.
let retryAudioAt=0;
function frameSound(now){
 if(now<retryAudioAt)return;
 try{audioUpdate()}catch(error){retryAudioAt=now+4000;console.warn('Audio interrupted',error)}
}
const drawWorld=()=>{renderer.render(scene,cam);renderSkis()};
function frame(now){requestAnimationFrame(frame);
 if(gpuLost||innerWidth<1||innerHeight<1){last=now;return}
 recoverState();if(touchOn)tuiSync();let dt=clamp((now-last)/1000,0,.085);
 perfTick(now-last,now);last=now;if(started&&!naming)liveFrame(now,dt);const still=dt;if((picker&&picker!=='settings')||wardrobe||mapOn()){frameSound(now);return}
 if(naming||paused||helpOn()||picker)dt=0;time+=dt;
 if(started&&dt>0&&!spec&&!DBG.freeze&&!adminFrozen){simulate(dt);recoverState()}
 SnowBreak.tick();
 if(Lodge.inside()){
  Lodge.render(dt);News.tick(dt);frameSound(now);
  if((toastT-=dt)<=0)$('toast').style.opacity=0;
  for(const k in KP)delete KP[k];for(const k in KR)delete KR[k];return
 }
 if(dt>0){updateChairs(LiftClock.frame(dt));liftLights(time,dt);Apres.smoke();updateParticles(dt);updateWeather(dt);updateSnowfall(dt);Firs.wind(dt);trkFrame(dt)}
 placeRig(Math.max(dt,1e-4));poseSkier(Math.max(dt,1e-4));rig.visible=camMode!==3||!!spec;showEquipment();
{const fp=camMode===3&&started&&!spec;SK.head.children.forEach(c=>{if(c.isMesh)c.visible=!fp&&kitOn(c)})}
 rig.updateMatrixWorld(true);if(picker){updateWeather(still);updateSnowfall(still)}updateCam(picker?Math.max(still,1e-4):Math.max(dt,1e-4));Lodge.sway();
 const fp=spec&&peers.get(spec.id)?peers.get(spec.id).pos:started?P.p:cs.look;sun.position.copy(fp).addScaledVector(sunDir,300);sun.target.position.copy(fp);sky.position.copy(cam.position);
 if(started){updateHUD(dt);contactShade()}
 refreshMarkers(cam.position);decorLOD(cam.position);terrainLOD(cam.position);treeLOD(cam.position);rockLOD(cam.position);Look.wideShadow(fp);Look.frame(drawWorld);News.tick(dt);Lodge.haze(dt);frameSound(now);for(const k in KP)delete KP[k];for(const k in KR)delete KR[k]}

/*TEST*/const tick=()=>new Promise(r=>setTimeout(r,20)),setLoad=(f,m)=>{$('lbar').style.width=f*100+'%';$('lmsg').textContent=m};
(async()=>{
 setLoad(.06,'Raising mountains');await tick();genBase();
 setLoad(.32,'Grooming runs');await tick();prepLifts();genPistes();markNaturalRuns();
 setLoad(.48,'Spreading snow');await tick();genTerrainMesh();genRing();
 // Each stage starts from the random state it had in 1.4.2, so a finer grid cannot shift jumps, woods or lifts elsewhere.
 setLoad(.62,'Placing jumps and rails');await tick();RS=2087332476;genFeatures();genExtFeatures();genSideKickers();genSkicross();genWaldpark();genSwells();
 setLoad(.74,'Planting forests');await tick();RS=1562121003;genTrees();
 setLoad(.86,'Building lifts and village');await tick();RS=240103754;genLifts();buildArrows();genPisteDressing();Tunnels.glacier();bendSigns();Tunnels.rock();haengebruecke();layTowRuts();
 // The village exactly as in 1.4.2: x, z, width, depth, height, turn, big.
 [[-287.488,915.822,8.606,7.342,5.422,1.626],[382.584,873.405,7.61,7.416,5.645,1.344],[-184.665,929.001,9.447,7.225,4.177,1.398],[-93.986,932.777,7.971,8.765,5.178,1.574],[-206.795,934.695,9.98,7.86,4.055,1.782],[308.089,870.249,7.968,7.863,4.645,0.158],[-325.313,870.421,9.396,7.076,5.946,1.702],[228.195,906.263,7.731,6.395,4.714,1.427],[-362.006,879.221,8.488,7.208,5.075,1.324],[258.152,931.499,8.811,6.872,5.344,1.482],[-309.047,921.674,8.657,6.872,5.796,-.2],[3.788,870.265,7.094,7.252,4.606,.072],[187.419,930.934,9.69,6.07,5.422,1.42],[62.844,918.489,9.951,6.617,4.794,1.801],[-333.619,906.373,9.292,8.216,5.182,1.399],[-340.821,884.931,9.04,6.551,5.753,1.766],[297.429,872.287,9.143,8.944,5.864,-.058],[-239.857,893.588,7.336,7.35,5.551,1.479],[-40.49,924.67,10.164,8.301,5.488,-.085],[158.42,914.725,10.857,8.784,5.867,.011],[29.337,923.47,9.608,6.701,4.274,1.646],[291.221,913.326,7.708,8.704,4.497,.076]].forEach(c=>chalet(...c,false));
 chalet(70,-215,16,11,6,.3,true);chalet(-400,-30,12,9,5,.6,true);genVillage();Lodge.outside();Houses.buildPools();growWoods();
 // Built objects belong to this page session only. Ignore legacy saved builds.
 setLoad(.95,'Drawing the trail map');await tick();RS=977741435;genMap();setKit(OUTFITS.indexOf(OUT));applyTOD();Look.apply();
 sel=Math.floor(Math.random()*PISTES.length);go();captureNeutral();
 readyToPlay=true;setLoad(1,'Ready');if(!gpuLost)$('load').style.display='none';askName();requestAnimationFrame(frame)})();
