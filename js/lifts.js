// Freeride · Lifts, stations, chalets and chairs
const LIFTDATA=[];
function nearLift(x,z,r,oldOnly){for(const L of LIFTDATA){if(oldOnly&&L.ext)continue;const t=clamp(((x-L.ax)*L.dx+(z-L.az)*L.dz)/L.len,0,1),ex=x-L.ax-L.dx*L.len*t,ez=z-L.az-L.dz*L.len*t;if(ex*ex+ez*ez<(r+5)*(r+5))return true}return false}
function prepLifts(){LIFTS.forEach(l=>{const ax=l.a[0],az=l.a[1],bx=l.b[0],bz=l.b[1],len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len;LIFTDATA.push({name:l.name,kind:l.kind||"chair",ext:!!l.ext,ax,az,bx,bz,len,dx,dz,px:dz,pz:-dx})})}
const textTex=(lines,bg,fg,w=512,h=160)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';
 lines.forEach((t,i)=>{x.font=(i?'600 ':'800 italic ')+(i?h*.2:h*.42)+'px "Barlow Condensed",Barlow,Arial,sans-serif';x.fillText(t,w/2,lines.length>1?h*(i?.78:.38):h/2,w*.93)});const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;tx.generateMipmaps=false;tx.minFilter=T.LinearFilter;return tx};
const MAT_WOOD=new T.MeshStandardMaterial({color:lin('#7a4e2d'),roughness:.8}),MAT_WOOD2=new T.MeshStandardMaterial({color:lin('#5c3a22'),roughness:.85}),MAT_ROOF=new T.MeshStandardMaterial({color:lin('#f2f6fb'),roughness:.8}),MAT_STEEL=new T.MeshStandardMaterial({color:lin('#59616b'),roughness:.5,metalness:.4}),MAT_STONE=new T.MeshStandardMaterial({color:lin('#8a8580'),roughness:.9});
const WINMAT=new T.MeshStandardMaterial({color:lin('#2a2016'),emissive:lin('#ffb24d'),emissiveIntensity:.15,roughness:.4});
function roofGeo(w,d,h){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(0,h);s.lineTo(w/2,0);s.lineTo(-w/2,0);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g}
const timberMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
// Cut timber grain follows local boards on cabins and the interior counter.
if(!MOBILE)for(const mat of [timberMat,MAT_WOOD,MAT_WOOD2])mat.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 plank; varying float horizontalBoard;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\nplank=position; horizontalBoard=abs(normal.y);');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 plank; varying float horizontalBoard;')
  .replace('#include <color_fragment>',`#include <color_fragment>
  float lumber=(1.-smoothstep(10.,48.,length(vViewPosition)))*smoothstep(.018,.09,diffuseColor.r-diffuseColor.b);

  if(lumber>0.){
   float a=plank.x+plank.z;
   float b=horizontalBoard>.6?plank.z:plank.y;
   float grain=b*69.+1.4*sin(a*2.5+b*4.)+.39*sin(a*6.9-b*7.2);
   diffuseColor.rgb*=1.+lumber*(.073*sin(grain)+.04*sin(grain*2.17)-.16*(1.-smoothstep(.015,.07,fract(b*3.5))));
  }`)
};
function chalet(x,z,w,d,hh,rot,big){const g=new T.Group(),gh=Math.min(hAt(x-w/2,z-d/2),hAt(x+w/2,z+d/2),hAt(x,z));
 const base=new T.Mesh(new T.BoxGeometry(w+.4,3,d+.4),MAT_STONE);base.position.y=-.5;g.add(base);
 const walls=new T.Mesh(new T.BoxGeometry(w,hh,d),MAT_WOOD);walls.position.y=1+hh/2;g.add(walls);
 const roof=new T.Mesh(roofGeo(w+1.6,d+1.4,w*.42),MAT_WOOD2);
 for(const s of [-1,1]){
  const run=w*.5+.85,rise=w*.42;
  const cap=new T.Mesh(new T.BoxGeometry(Math.hypot(run,rise)+.15,.24,d+1.82),MAT_ROOF);
  cap.rotation.z=-s*Math.atan2(rise,run);cap.position.set(s*run*.5,1.14+hh+rise*.5,0);g.add(cap)
 }
 roof.position.y=1+hh;g.add(roof);
 const ch=new T.Mesh(new T.BoxGeometry(.8,2.2,.8),MAT_STONE);ch.position.set(w*.22,1+hh+w*.3,d*.2);g.add(ch);
 const box=new T.BoxGeometry(1,1,1),details=[],lamps=[],wood='#4b2b21',honey='#a25c32',snow='#f5fbff';
 const beam=(x,y,z,a,b,c,color=wood)=>details.push([box,color,M4(x,y,z,a,b,c)]);
 // Structural truss and a recessed loft window below the snowy gable.
 for(const side of [-1,1]){
  const face=side*(d/2+.73),y=1+hh;
  beam(0,y+w*.16,face,w*.27,w*.22,.12);
  lamps.push([box,'#fff2dc',M4(0,y+w*.16,face+side*.07,w*.23,w*.175,.032)]);
  beam(0,y+w*.16,face+side*.1,.093,w*.2,.04);
  beam(0,y+w*.16,face+side*.1,w*.24,.08,.04);
  for(const s of [-1,1])details.push([box,wood,M4(w*.273*s,y+w*.21,face,w*.714,.23,.21,0,0,-s*.64)])
 }
 const nw=Math.max(2,Math.floor(w/2.4));
 for(const side of [-1,1]){
  const face=side*d*.5,mid=1+hh*.55;
  for(let i=0;i<nw;i++){
   const a=-w/2+(i+.5)*w/nw;
   beam(a,mid,face+side*.04,1.31,1.5,.12);
   lamps.push([box,'#fff2dc',M4(a,mid,face+side*.115,1.05,1.24,.035)]);
   beam(a,mid,face+side*.15,.055,1.32,.05);
   beam(a,mid+.08,face+side*.15,1.12,.06,.05);
   beam(a,mid-.75,face+side*.13,1.56,.14,.36,honey);
   beam(a,mid-.65,face+side*.21,1.49,.07,.22,snow);
   for(const v of [-1,1])beam(a+v*.85,mid,face+side*.075,.32,1.38,.13,'#295051')
  }
  for(const a of [-1,1])beam(a*(w*.5-.08),1+hh/2,face,.24,hh,.28);
  beam(0,hh+.89,face,w+.45,.24,.34);
  beam(side*(w*.5+.58),hh+1,0,.24,.33,d+1.3);
  beam(side*(w*.5+.58),hh+1.19,0,.42,.14,d+1.44,snow);
  if(big)for(let i=0;i<24;i++){
   const t=i/23;lamps.push([box,'#ffb642',M4((t-.5)*w,hh+.86-.33*Math.sin(t*PI*3),face+side*.26,.12,.145,.12)])
  }
 }
 if(big){
  const y=1+hh*.45;
  beam(0,y,d/2+1,w+.6,.3,2);
  beam(0,y+1.06,d/2+1.93,w+.65,.12,.19,honey);
  beam(0,y+1.17,d/2+1.93,w+.64,.115,.22,snow);
  for(let a=-w/2;a<=w/2;a+=.39)beam(a,y+.57,d/2+1.93,.15,.93,.12)
 }
 beam(w*.22,2.1+hh+w*.3,d*.2,1.02,.16,1.02,snow);
 g.add(new T.Mesh(mergeGeos(details),timberMat),new T.Mesh(mergeGeos(lamps),WINMAT));
 g.position.set(x,gh,z);g.rotation.y=rot;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(g);addRect(x,z,(w+.4)/2,(d+.4)/2,rot,gh+1+hh+w*.42,.2);return g}// collider = stone base under the walls (since 1.7.26)

const fleet={};
const liftType=L=>L.kind==='tow'?'T-bar':L.kind==='cabin'?'Gondola':'Chairlift';
function makeFleet(chairG){
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,12),dark='#1a2b3c',red='#c42932',ice='#f5ecd7';
 const cabin=[[box,dark,M4(0,-.1,0,2.64,.18,2.4)],[box,red,M4(0,2.22,0,2.72,.21,2.5)],
 [box,ice,M4(0,2.35,0,2.65,.065,2.44)],[cyl,dark,M4(0,2.83,0,.074,1,.074)],
 [box,dark,M4(0,3.32,0,.28,.16,.68)]],windows=[];
 for(let i=0;i<4;i++){
  const angle=i*PI/2,sx=Math.sin(angle),sz=Math.cos(angle),radius=i%2?1.26:1.13,width=i%2?2.36:2.62;
  for(const [y,h,color,d] of [[.33,.68,red,.09],[.67,.08,ice,.11],[.76,.11,dark,.11],[2.075,.11,dark,.11]]){
   cabin.push([box,color,M4(radius*sx,y,radius*sz,width,h,d,angle)])
  }
  cabin.push([box,dark,M4(1.25*(i<2?1:-1),1.42,1.12*(i===0||i===3?1:-1),.115,1.44,.115)]);
  windows.push([new T.PlaneGeometry(width,1.32),'#8ddaf9',M4(radius*sx,1.43,radius*sz,1,1,1,angle)])
 }
 for(const sign of [-1,1])cabin.push([box,dark,M4(sign*1.04,.43,0,.4,.16,2.09)]);
 const tow=mergeGeos([[cyl,red,M4(0,.82,-.24,.052,1.05,.052,0,0,PI/2)],[cyl,dark,M4(0,1.12,.08,.033,.88,.033,0,.81)],[box,'#fed347',M4(0,1.42,.4,.115,.16,.115)]]);
 const glass=new T.MeshStandardMaterial({color:0x79c4e3,roughness:.2,metalness:.24,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});
 const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.14});
 const parts={chair:[[chairG,enamel]],cabin:[[mergeGeos(cabin),enamel],[mergeGeos(windows),glass]],tow:[[tow,enamel],[new T.CylinderGeometry(.021,.017,1,6).translate(0,.5,0),MAT_STEEL]]};
 for(const [kind,pieces] of Object.entries(parts)){
  let total=0;
  for(const L of LIFTDATA)if(L.kind===kind){
   L.speed=kind==='tow'?4.1:kind==='cabin'?8.1:5.7;
   L.nch=Math.floor(2*L.len/(kind==='cabin'?82:kind==='tow'?31:36));total+=L.nch
  }
  const player=new T.Group();scene.add(player);player.visible=false;
  const batches=pieces.map(([geo,mat])=>{
   const local=new T.Mesh(geo,mat),im=new T.InstancedMesh(geo,mat,total);
   local.castShadow=im.castShadow=mat===enamel;player.add(local);im.frustumCulled=false;scene.add(im);return im
  });
  fleet[kind]={player,batches,count:0}
 }
}
function towStem(model,height){
 const line=model.children[1];line.position.set(0,1.42,.4);line.scale.y=Math.max(.15,height-1.42)
}
function rideHeight(L,s,x,z){return L.kind==='tow'?hAt(x,z):cableY(L,s)-(L.kind==='cabin'?3.32:2.5)}

function cableY(L,s){const t=L.towers;let i=0;while(i<t.length-2&&t[i+1].s<s)i++;const a=t[i],b=t[i+1],f=clamp((s-a.s)/(b.s-a.s),0,1);return lerp(a.y,b.y,f)}
// Turning wheels and running arrows on the snow that lead into every valley station.
const LIFT_WHEEL=mergeGeos([[new T.TorusGeometry(2.5,.13,8,36),'#59646c',M4(0,0,0,1,1,1,0,PI/2)],[new T.TorusGeometry(.42,.12,8,18),'#59646c',M4(0,0,0,1,1,1,0,PI/2)],...[0,1,2,3].map(i=>[new T.BoxGeometry(4.9,.1,.16),'#59646c',M4(0,0,0,1,1,1,i*PI/4)])]);
const liftWheels=[],liftArrows=[];let arrowMesh=null;
const ARROW_A=lin('#ffb020'),ARROW_B=lin('#5dffb0'),arrowCol=new T.Color();
function buildArrows(){
 const bar=new T.BoxGeometry(1.9,.05,.5),geo=mergeGeos([[bar,'#ffffff',M4(.62,0,-.5,1,1,1,.72)],[bar,'#ffffff',M4(-.62,0,-.5,1,1,1,-.72)]]);
 arrowMesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.92,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),liftArrows.length);
 const m=new T.Matrix4(),q=new T.Quaternion(),n=new V3(),p=new V3();
 liftArrows.forEach(([x,z,yaw],i)=>{groundQuat(yaw,normalAt(x,z,n),q);m.compose(p.set(x,hAt(x,z)+.09,z),q,one);arrowMesh.setMatrixAt(i,m);arrowMesh.setColorAt(i,ARROW_A)});
 arrowMesh.frustumCulled=false;scene.add(arrowMesh)
}
function liftLights(t,dt){
 for(const w of liftWheels)if((w.x-cam.position.x)**2+(w.z-cam.position.z)**2<9e4)w.wheel.rotation.y+=dt*w.dir;
 if(!arrowMesh)return;
 liftArrows.forEach(([,,,k],i)=>{const u=((t*1.5+k/6)%1+1)%1,b=Math.max(0,1-u*2.4);arrowMesh.setColorAt(i,arrowCol.copy(ARROW_A).multiplyScalar(.72).lerp(ARROW_B,b))});
 arrowMesh.instanceColor.needsUpdate=true
}
// Local +Z points uphill, toward incoming riders. Leave a 6.4 m opening between
// the two pillars. The walls and colliders share dimensions, even on steep slopes.
function garage(L,g){
 const {ax:x,az:z,dx,dz,px,pz}=L,yaw=Math.atan2(dx,dz);
 const ground=(u,v)=>hAt(x+dx*u+px*v,z+dz*u+pz*v);
 const heights=[],entry=[];
 for(const u of [-6.5,0,3.8,5.4,6.5])for(const v of [-4,0,4]){
  const y=ground(u,v);heights.push(y);if(u>0)entry.push(y)
 }
 const low=Math.min(...heights)-.9,top=Math.max(Math.max(...entry)+4.96,Math.max(...heights)+1.4),h=top-low;
 const parts=[],lights=[],B=new T.BoxGeometry();
 const box=(x,y,z,w,h,d,c)=>parts.push([B,c,M4(x,y,z,w,h,d)]);
 const panel='#283844',steel='#3e4c54',timber='#965332',amber='#ffb535';
 const rect=(v,u,w,d)=>addRect(x+dx*u+px*v,z+dz*u+pz*v,w/2,d/2,yaw,top+2.7,.1);
 box(0,h/2,-3.15,9,h,6.7,panel);rect(0,-3.15,9,6.7);
 for(const side of [-1,1]){
  const v=side*3.85;
  box(v,h/2,3.35,1.3,h,6.3,steel);rect(v,3.35,1.3,6.3);
  for(let j=0;j<12;j++)box(side*4.52,h/2,-6+j*1.08,.08,h,1,timber);
  for(let j=0;j<6;j++)box(v,h-1.6-j*.72,6.52,1.22,.7,.08,j%2?panel:amber);
  lights.push([B,'#68ffbc',M4(side*3.15,h-2.85,6.41,.09,2.95,.11)]);
  for(const u of [1.5,3.5,5.5])lights.push([B,'#fff2bf',M4(side*2,h-.42,u,.21,.08,1.5)])
 }
 box(0,h-.19,0,10,.38,14,steel);box(0,h-.75,6.32,9,1.5,.4,panel);
 box(0,h-1.51,6.55,9,.085,.12,amber);
 for(let i=0;i<20;i++)box(i*.31-2.95,h-2.8,.24,.25,5.4,.15,'#142633');
 parts.push([roofGeo(10.3,14.4,2.55),'#563624',M4(0,h,0)]);
 for(const s of [-1,1]){
  const tilt=-s*.46;
  parts.push([B,'#f4f9ff',M4(s*2.6,h+1.35,0,6.03,.22,14.98,0,0,tilt)]);
  parts.push([B,panel,M4(s*2.58,h+1.16,7.23,5.9,.18,.18,0,0,tilt)]);
  for(let j=0;j<5;j++)box(s*(.38+j*.66),h+.66,7.25,.57,1.16-j*.17,.08,panel);
  for(let j=0;j<2;j++)lights.push([B,'#75ffc0',M4(s*.28,h+.48+j*.46,7.32,.74,.12,.08,0,0,-s*.55)]);
 }
 const shell=new T.Mesh(mergeGeos(parts),timberMat),lighting=new T.Mesh(mergeGeos(lights),VIL.glow);
 shell.castShadow=shell.receiveShadow=true;
 const sign=new T.Mesh(new T.PlaneGeometry(6.6,1.3),new T.MeshBasicMaterial({map:textTex([L.name,liftType(L)],'#174442','#ffefc6',640,146),toneMapped:false}));
 sign.position.set(0,h-.75,6.56);g.add(shell,lighting,sign);
 // Bull wheel on a steel arm above the entrance, right where the two cables turn.
 const wy=cableY(L,9.8)-low,wheel=new T.Mesh(LIFT_WHEEL,MAT_STEEL);wheel.position.set(0,wy,9.8);wheel.castShadow=true;g.add(wheel);
 const arm=new T.Mesh(mergeGeos([[B,steel,M4(0,wy+.32,8,.5,.34,5.4)],[B,steel,M4(0,wy+.1,9.8,.34,.6,.34)],[B,amber,M4(0,wy+.32,10.74,.56,.4,.1)],...[-1,1].map(s=>[B,steel,M4(s*.9,wy-.55,6.9,.2,2.2,.2,0,0,s*.75)])]),timberMat);
 arm.castShadow=true;g.add(arm);liftWheels.push({wheel,x,z,dir:L.kind==='tow'?1.1:1.7});
 for(let i=0;i<6;i++)liftArrows.push([x+dx*(8.6+i*2.9),z+dz*(8.6+i*2.9),yaw+PI,i]);
 g.position.set(x,low,z);g.rotation.y=yaw;scene.add(g)
}
function genLifts(){
 const chairG=mergeGeos([[new T.CylinderGeometry(.035,.035,2.4,6),'#2b2f36',M4(0,1.25,0)],[new T.BoxGeometry(1.9,.1,.6),'#c4142a',M4(0,0,.12)],[new T.BoxGeometry(1.9,.62,.08),'#c4142a',M4(0,.33,-.16,1,1,1,0,-.12)],[new T.BoxGeometry(1.9,.05,.05),'#2b2f36',M4(0,.55,.6)],[new T.BoxGeometry(.05,.62,.05),'#2b2f36',M4(.95,.25,.32,1,1,1,0,.5)],[new T.BoxGeometry(.05,.62,.05),'#2b2f36',M4(-.95,.25,.32,1,1,1,0,.5)],[new T.BoxGeometry(1.4,.05,.3),'#2b2f36',M4(0,-.5,.55)]]);
 makeFleet(chairG);
 const lineMat=new T.LineBasicMaterial({color:0x22262c});
 LIFTDATA.forEach(L=>{
  const towers=[{s:0,y:hAt(L.ax,L.az)+6.5,st:1}];for(let s=55;s<L.len-40;s+=62){let ok=s;for(const o of[0,8,-8,16,-16,24]){const x=L.ax+L.dx*(s+o),z=L.az+L.dz*(s+o);if(EDGE[vIdx(x,z)]>3){ok=s+o;break}ok=null}if(ok!=null){const x=L.ax+L.dx*ok,z=L.az+L.dz*ok;towers.push({s:ok,y:hAt(x,z)+12})}}
  towers.push({s:L.len,y:hAt(L.bx,L.bz)+6.5,st:1});L.towers=towers;
  for(let it=0;it<6;it++)for(let i=0;i<towers.length-1;i++){const a=towers[i],b=towers[i+1];for(let s=a.s+6;s<b.s;s+=6){const x=L.ax+L.dx*s,z=L.az+L.dz*s,cl=cableY(L,s)-hAt(x,z);if(cl<7){const add=7-cl;if(!a.st)a.y+=add;if(!b.st)b.y+=add;if(a.st&&b.st)break}}}
  // Check both cabin edges, including the offset between the cable and tower line.
  if(L.kind==='cabin'){
   for(let i=1;i<towers.length;i++){
    const a=towers[i-1],b=towers[i];let extra=0;
    for(let d=Math.max(8,a.s);d<=Math.min(L.len-8,b.s);d+=1.5){
     for(const side of [-4,-2,2,4]){
      const x=L.ax+d*L.dx+side*L.px,z=L.az+d*L.dz+side*L.pz;
      extra=Math.max(extra,hAt(x,z)+8.7-cableY(L,d))
     }
    }
    a.y+=extra;b.y+=extra
   }
  }
  towers.forEach(t=>{const x=L.ax+L.dx*t.s,z=L.az+L.dz*t.s,gh=hAt(x,z);if(t.st)return;const hh=t.y-gh+.4,c=new T.Mesh(new T.CylinderGeometry(.32,.48,hh,10),MAT_STEEL);c.position.set(x,gh+hh/2-.4,z);c.castShadow=true;scene.add(c);
   const arm=new T.Mesh(new T.BoxGeometry(6.2,.35,.35),MAT_STEEL);arm.position.set(x,t.y+.2,z);arm.rotation.y=Math.atan2(L.dx,L.dz);arm.castShadow=true;scene.add(arm);addCol(x,z,.5,t.y)});
  for(const sd of[-1,1]){const pts=towers.map(t=>new V3(L.ax+L.dx*t.s+L.px*sd*2.5,t.y,L.az+L.dz*t.s+L.pz*sd*2.5));scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),lineMat))}
  [[L.ax,L.az,1],[L.bx,L.bz,-1]].forEach(([x,z,dirS],k)=>{const g=new T.Group(),gh=Math.min(hAt(x,z),hAt(x+L.dx*6,z+L.dz*6),hAt(x-L.dx*6,z-L.dz*6));
   if(!k){garage(L,g);return}
   const hall=new T.Mesh(new T.BoxGeometry(9,5.5,13),MAT_WOOD);hall.position.y=2.2;g.add(hall);const rf=new T.Mesh(roofGeo(10.5,14.5,3),MAT_ROOF);rf.position.y=4.95;g.add(rf);
   const wh=new T.Mesh(new T.TorusGeometry(2.5,.16,8,28),MAT_STEEL);wh.rotation.x=PI/2;wh.position.set(0,cableY(L,k?L.len-7.5:7.5)-gh-.1,dirS*7.5);g.add(wh);
   const sg=new T.Mesh(new T.PlaneGeometry(6,1.6),new T.MeshBasicMaterial({map:textTex([L.name,liftType(L)],L.kind==='tow'?'#14635d':L.kind==='cabin'?'#a53417':'#c4142a','#fff',640,170),toneMapped:false}));sg.position.set(0,4.2,dirS*6.52);if(dirS<0)sg.rotation.y=PI;g.add(sg);
   g.position.set(x,gh,z);g.rotation.y=Math.atan2(L.dx,L.dz);g.traverse(o=>{if(o.isMesh&&o.material!==sg.material){o.castShadow=true;o.receiveShadow=true}});scene.add(g);addRect(x,z,4.5,6.5,Math.atan2(L.dx,L.dz),gh+8,.3)});
  L.load={x:L.ax+L.dx*12,z:L.az+L.dz*12}})}
function updateChairs(t){
 const m=new T.Matrix4(),q=new T.Quaternion();
 for(const f of Object.values(fleet))f.count=0;
 for(const L of LIFTDATA){
  const f=fleet[L.kind],yaw=Math.atan2(L.dx,L.dz);
  for(let c=0;c<L.nch;c++){
   let u=(t*L.speed+c*2*L.len/L.nch)%(2*L.len),sd=-1,yw=yaw;
   if(u>L.len){u=2*L.len-u;sd=1;yw+=PI}
   if(u<8||u>L.len-8||P.mode==='lift'&&P.lift===L&&sd===-1&&Math.abs(u-P.liftS)<9)continue;
   const x=L.ax+L.dx*u+L.px*sd*2.5,z=L.az+L.dz*u+L.pz*sd*2.5,top=cableY(L,u);
   if((x-cam.position.x)**2+(z-cam.position.z)**2>(MOBILE?850:1550)**2)continue;
   const y=L.kind==='tow'?Math.max(hAt(x,z)+1.2,top-4.1):rideHeight(L,u,x,z);
   q.setFromAxisAngle(UPV,yw);m.compose(tv1.set(x,y,z),q,tv2.set(1,1,1));f.batches[0].setMatrixAt(f.count,m);
   if(L.kind==='tow')m.compose(tv1.set(x+.4*Math.sin(yw),y+1.42,z+.4*Math.cos(yw)),q,tv2.set(1,Math.max(.15,top-y-1.42),1));
   if(f.batches[1])f.batches[1].setMatrixAt(f.count,m);f.count++
  }
 }
 for(const f of Object.values(fleet))for(const im of f.batches){im.count=f.count;im.instanceMatrix.needsUpdate=true}
}
