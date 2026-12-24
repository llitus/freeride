// Nur auf localhost, im Browser: Bilderbogen eines Sturzes, um die Bewegung zu prüfen (js/tumble.js).
//   await fetch('/tools/fallsheet.js').then(r=>r.text()).then(t=>(0,eval)(t)); await fallSheet({run:'Panorama',s:400,sp:20})
globalThis.fallSheet=async({run,s=300,sp=20,board=0,cam:c=[4.5,2.2,4.5],every=.12,count=20,prep=null,peer=false,fov=34,own=false,start=0}={})=>{
 paused=true;await DEV.sleep(150);const p=PISTES.find(q=>q.name===run),a=pisteAt(p,s);applyGear({...gear,board});DEV.at(a.x,a.z,Math.atan2(a.dx,a.dz));paused=true;P.v.set(a.dx,0,a.dz).projectOnPlane(normalAt(a.x,a.z,new V3())).setLength(sp);
 const src=renderer.domElement,cols=3,W=400,H=Math.round(W*.62),rows=Math.ceil(count/cols);let o=document.getElementById('sheet');o?.remove();o=document.createElement('canvas');o.id='sheet';o.width=cols*W;o.height=rows*H;o.style.cssText='position:fixed;left:0;top:0;width:100%;z-index:999;background:#fff';document.body.appendChild(o);const g=o.getContext('2d');
 if(!own)DBG.cam=new V3(...c);DBG.fov=fov;DBG.ly=.5;const dt=1/60,log=[];
 const tick=()=>{simulate(dt);time+=dt;updateParticles(dt);trkFrame(dt);placeRig(dt);poseSkier(dt);rig.visible=camMode!==3;showEquipment();rig.updateMatrixWorld(true);updateCam(dt)};
 for(let i=0;i<10;i++)tick();if(prep)prep();else crash('Test');
 let next=start,n=0,t=0;while(n<count){tick();t+=dt;if(t>=next){next+=every;sun.position.copy(P.p).addScaledVector(sunDir,300);sun.target.position.copy(P.p);sky.position.copy(cam.position);refreshMarkers(cam.position);decorLOD(cam.position);terrainLOD(cam.position);treeLOD(cam.position);Look.frame(drawWorld);
  const w=src.width,h=src.height,cw=Math.min(w,h*W/H),ch=cw*H/W;g.drawImage(src,(w-cw)/2,(h-ch)/2,cw,ch,n%cols*W,(n/cols|0)*H,W,H);g.fillStyle='#d00';g.font='bold 15px Arial';g.fillText(t.toFixed(2)+' '+P.mode+' '+P.v.length().toFixed(0),n%cols*W+5,(n/cols|0)*H+16);n++}}
 DBG.cam=null;return JSON.stringify(DEV.errors)
};
