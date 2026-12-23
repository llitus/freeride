// Bilder aus dem Spiel, nur auf localhost. Vorher tools/receive.cjs starten, der Tab muss vorn liegen:
//   await eval('('+(await (await fetch('/tools/photos.js')).text()).trim().replace(/;$/,'')+')')();
//   await sheet('name',[eye(x,z,Höhe,Zielx,Zielz,Zielhöhe), …])   mehrere freie Blicke auf einem Bogen
//   await ride(0,'Panorama')                                    Blick beim Fahren (0 Ski, 1 Snowboard, 2 Mobil)
async()=>{
 for(let i=0;i<900&&(typeof readyToPlay==='undefined'||!readyToPlay);i++)await new Promise(r=>setTimeout(r,40));
 const raf=()=>new Promise(r=>requestAnimationFrame(r));
 globalThis.settle=async n=>{for(let i=0;i<n;i++)await raf()};
 await DEV.start();setWeather(0);
 globalThis.simN=(keys,sec)=>{keys.forEach(k=>K[k]=1);for(let i=0;i<sec*60;i++){time+=1/60;simulate(1/60);placeRig(1/60);poseSkier(1/60)}keys.forEach(k=>K[k]=0)};
 globalThis.put=async(board,kit,keys,sec,tod0,run='Panorama')=>{paused=false;applyGear({...gear,board});OUT=OUTFITS.find(o=>o.name===kit)||OUT;repaint();showEquipment();tod=tod0;applyTOD();DEV.piste(run);await settle(3);simN(keys,sec);paused=true;await settle(12)};
 const shoot=(pos,look,up,fov)=>{const c0=[cam.position.clone(),cam.quaternion.clone(),cam.fov,cam.up.clone()];cam.position.copy(pos);cam.up.copy(up);cam.lookAt(look);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  sky.position.copy(cam.position);refreshMarkers(cam.position);decorLOD(cam.position);terrainLOD(cam.position);treeLOD(cam.position);rockLOD(cam.position);const cm=camMode;camMode=0;for(let i=0;i<3;i++)Look.frame(drawWorld);camMode=cm;
  cam.position.copy(c0[0]);cam.quaternion.copy(c0[1]);cam.fov=c0[2];cam.up.copy(c0[3]);cam.updateProjectionMatrix()};
 globalThis.view=(r,u,f,look=.9,fov=32,lf=0,lr=0)=>{trkFrame(0);const b=P.p,q=new T.Quaternion();rig.updateMatrixWorld(true);rig.getWorldQuaternion(q);const at=(x,y,z)=>new V3(x,y,z).applyQuaternion(q).add(b);rig.visible=true;SK.head.children.forEach(c=>{if(c.isMesh)c.visible=kitOn(c)});Look.wideShadow(P.p);shoot(at(r,u,f),at(lr,look,lf),new V3(0,1,0).applyQuaternion(q),fov)};
 // free place in the world: from, height, to, height
 globalThis.eye=(x,z,up,tx,tz,tup,t=0,fov=60)=>async()=>{if(tod!==t){tod=t;applyTOD()}teleport(x,z,0);paused=false;await settle(3);paused=true;await settle(6);rig.visible=false;const l=new V3(tx,hAt(tx,tz)+tup,tz);sun.position.copy(l).addScaledVector(sunDir,300);sun.target.position.copy(l);sun.target.updateMatrixWorld();Look.wideShadow(l);shoot(new V3(x,hAt(x,z)+up,z),l,new V3(0,1,0),fov);rig.visible=true};
 globalThis.fp=async(b,k=['KeyW'],t=0,kit='Ember',run='Panorama')=>{camMode=3;await put(b,kit,k,2.5,t,run);paused=false;await settle(2);paused=true;await settle(1);rig.visible=false;updateCam(.016);Look.frame(drawWorld);camMode=0;rig.visible=true};
 // what the player sees while riding
 globalThis.ride=async(b,run,k=['KeyW'],sec=4,t=0,kit='Cobalt')=>{camMode=0;await put(b,kit,k,sec,t,run);paused=false;await settle(3);paused=true;for(let i=0;i<90;i++)updateCam(.016);sky.position.copy(cam.position);decorLOD(cam.position);terrainLOD(cam.position);treeLOD(cam.position);rockLOD(cam.position);for(let i=0;i<3;i++)Look.frame(drawWorld)};
 globalThis.post=(name,c)=>fetch('http://localhost:8767/'+name+'.jpg',{method:'POST',body:c.toDataURL('image/jpeg',.92)});
 globalThis.sheet=async(name,list,cols=2,w=1000,h=562)=>{const c=document.createElement('canvas');c.width=w*cols;c.height=h*Math.ceil(list.length/cols);const x=c.getContext('2d');let i=0;for(const f of list){await f();const g=$('gl'),r=w/h,gw=Math.min(g.width,g.height*r),gh=gw/r;x.drawImage(g,(g.width-gw)/2,(g.height-gh)/2,gw,gh,i%cols*w,Math.floor(i/cols)*h,w,h);i++}await post(name,c)};
 globalThis.info=()=>JSON.stringify({err:DEV.errors,gl:renderer.getContext().getError(),bad:renderer.info.programs.filter(p=>p.diagnostics&&!p.diagnostics.runnable).length});
 globalThis.live=async(keys,sec)=>{paused=false;keys.forEach(k=>K[k]=1);const t=performance.now();while(performance.now()-t<sec*1000)await raf();keys.forEach(k=>K[k]=0);paused=true;await raf()};
 // rider held in the air in a trick pose: grab -1..3, spin and flip speed, seconds
 globalThis.airPose=(grab,spinV=0,flipV=0,sec=.8,dt=1/60)=>{paused=true;P.mode='air';P.ollie=true;P.airT=.5;P.maxAlt=3;P.toGround=9;P.grab=grab;P.spinV=spinV;P.flipV=flipV;P.flip=P.pitch=P.spin=0;for(let i=0;i<sec/dt;i++){placeRig(dt);poseSkier(dt)}rig.updateMatrixWorld(true)};
 // body vertices inside a ski or the board: [count, deepest]
 const V=new V3(),M=new T.Matrix4();
 globalThis.pierce=()=>{rig.updateMatrixWorld(true);const planks=gear.board===1?[deck]:SK.ski,boxes=planks.map(g=>{const b=new T.Box3(),inv=new T.Matrix4().copy(g.matrixWorld).invert();g.traverse(o=>{if(o.isMesh&&!o.userData.boot&&!(o.parent&&o.parent.userData.boot)){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(M.multiplyMatrices(inv,o.matrixWorld)))}});return [b,inv]});
  const out={};rig.traverse(o=>{if(!o.isSkinnedMesh||!o.visible)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i+=2){V.fromBufferAttribute(a,i);o.boneTransform(i,V);V.applyMatrix4(o.matrixWorld);const w=V.clone();boxes.forEach(([b,inv],k)=>{V.copy(w).applyMatrix4(inv);if(Math.abs(V.z)>.2&&Math.abs(V.x)<.05&&V.z>b.min.z&&V.z<b.max.z&&V.y>-.03&&V.y<.035){const key=(o.name||o.material.name||'mesh')+k;out[key]=(out[key]||0)+1}})}});return JSON.stringify(out)};
 return 1}