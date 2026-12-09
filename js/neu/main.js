// Freeride Summit · Adaptive resolution, frame loop and loading
let last=performance.now();
// Adaptive resolution: render sharper while the device keeps up, lower it smoothly when frames get slow.
const PR_MAX=Math.min(devicePixelRatio,MOBILE?1.5:1.75),PR_MIN=Math.min(devicePixelRatio,MOBILE?.6:.75);
const perf={pr:Math.min(devicePixelRatio,MOBILE?1.25:1.6),cap:PR_MAX,acc:0,n:0,good:0,t0:performance.now(),shadows:true};
renderer.setPixelRatio(perf.pr);
function perfTick(ms,now){
 if(ms>250||document.hidden||now-perf.t0<6000)return;perf.acc+=ms;perf.n++;if(perf.n<40)return;
 const avg=perf.acc/perf.n;perf.acc=perf.n=0;
 // If a lower resolution did not make frames faster, the limit is elsewhere (a capped display): undo it.
 if(perf.check){const c=perf.check;perf.check=null;if(avg>c.avg*.9){perf.pr=perf.cap=c.pr;perf.flat=true;renderer.setPixelRatio(perf.pr);return}}
 if(avg>26.5){perf.good=0;
  if(perf.pr>PR_MIN+.01&&!perf.flat){perf.check={pr:perf.pr,avg};perf.pr=Math.max(PR_MIN,perf.pr*.86);perf.cap=perf.pr;renderer.setPixelRatio(perf.pr)}
  else if(perf.shadows&&avg>40){perf.shadows=false;renderer.shadowMap.enabled=false;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}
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
 if(updBusy||!VERSION||!started||document.hidden)return;updBusy=true;updAt=performance.now();
 try{
  const r=await fetch('./?update='+Date.now(),{cache:'no-store'});if(!r.ok)return;
  const m=(await r.text()).match(/<meta name="version" content="([^"]+)"|Version (\d+\.\d+\.\d+)/),v=m&&(m[1]||m[2]);
  if(v&&v!==VERSION&&v!==updSeen){
   updSeen=v;const box=$('chatlog'),row=document.createElement('div');row.className='sys upd';
   row.textContent='Update '+v+' ist da · Seite neu laden'+(touchOn?'':' (F5)')+', um es zu bekommen';box.appendChild(row);
   while(box.children.length>7)box.firstChild.remove();toast('Neue Version '+v+' · Seite neu laden')
  }
 }catch(e){}finally{updBusy=false}
}
setInterval(checkUpdate,60000);
addEventListener('visibilitychange',()=>{if(!document.hidden&&performance.now()-updAt>15000)checkUpdate()});
function frame(now){requestAnimationFrame(frame);if(touchOn)tuiSync();let dt=Math.min(.085,(now-last)/1000);
 perfTick(now-last,now);last=now;if(started&&!naming)liveFrame(now,dt);if(picker||wardrobe||mapOn()){audioUpdate();return}
 if(naming||paused||helpOn())dt=0;time+=dt;
 if(started&&dt>0&&!spec&&!DBG.freeze)simulate(dt);
 if(dt>0){updateChairs(time);updateParticles(dt);updateSnowfall(dt)}
 placeRig(Math.max(dt,1e-4));poseSkier(Math.max(dt,1e-4));rig.visible=camMode!==3||!!spec;showEquipment();
{const fp=camMode===3&&started&&!spec;SK.head.children.forEach(c=>{if(c.isMesh)c.visible=!fp})}
 rig.updateMatrixWorld(true);updateCam(Math.max(dt,1e-4));
 const fp=spec&&peers.get(spec.id)?peers.get(spec.id).pos:started?P.p:cs.look;sun.position.copy(fp).addScaledVector(sunDir,300);sun.target.position.copy(fp);sky.position.copy(cam.position);stars.position.copy(cam.position);
 if(started){updateHUD(dt);contactShade()}audioUpdate();
 terrainLOD(cam.position);treeLOD(cam.position);renderer.render(scene,cam);renderSkis();for(const k in KP)delete KP[k];for(const k in KR)delete KR[k]}

/*TEST*/const tick=()=>new Promise(r=>setTimeout(r,20)),setLoad=(f,m)=>{$('lbar').style.width=f*100+'%';$('lmsg').textContent=m};
(async()=>{
 setLoad(.06,'Berge entstehen');await tick();genBase();
 setLoad(.32,'Pisten präparieren');await tick();prepLifts();genPistes();markNaturalRuns();
 setLoad(.48,'Schnee verteilen');await tick();genTerrainMesh();genRing();
 setLoad(.62,'Schanzen und Rails setzen');await tick();genFeatures();genExtFeatures();
 setLoad(.74,'Wald pflanzen');await tick();genTrees();
 setLoad(.86,'Lifte und Dorf aufbauen');await tick();genLifts();genPisteDressing();iceGalleries();
 // Village around RESORT.village: houses only where no run, lift or jump is; huts at the top of the big lifts.
 withSeed(7311,()=>{const [vx,vz]=RESORT.village;for(let i=0,n=0;i<400&&n<34;i++){const a=rnd()*TAU,r=40+rnd()*300,x=vx+Math.cos(a)*r,z=vz+Math.sin(a)*r*.7;
  if(LIFTDATA.some(L=>Math.hypot(x-L.ax,z-L.az)<34)||EDGE[vIdx(x,z)]<12||featH(x,z)>.01||Math.hypot(TGX[vIdx(x,z)],TGZ[vIdx(x,z)])>.25)continue;
  chalet(x,z,7+rnd()*4,6+rnd()*3,4+rnd()*2,Math.atan2(vx-x,vz-z)+(rnd()-.5)*.3,false);n++}});
 for(const L of LIFTDATA.filter(L=>L.kind==='cabin'||L.name==='Summit Express')){const dx=L.bx-L.ax,dz=L.bz-L.az,d=Math.hypot(dx,dz);
  for(const s of [1,-1]){const x=L.bx+dx/d*24-dz/d*30*s,z=L.bz+dz/d*24+dx/d*30*s;if(EDGE[vIdx(x,z)]>10&&featH(x,z)<.01){chalet(x,z,14,10,6,Math.atan2(dx,dz),true);break}}}
 store.get('fs3d_build',[]).forEach(b=>{try{buildObj(b[0],b[1],b[2],b[3],b[4],false)}catch(e){}});
 setLoad(.95,'Pistenkarte zeichnen');await tick();genMap();setKit(OUTFITS.indexOf(OUT));applyTOD();
 sel=Math.floor(Math.random()*PISTES.length);go();captureNeutral();
 setLoad(1,'Bereit');$('load').style.display='none';askName();requestAnimationFrame(frame)})();
