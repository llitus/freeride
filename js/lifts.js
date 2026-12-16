// Freeride · Lifts, stations, chalets and chairs
const LIFTDATA=[];
// oldOnly and was: tree and rock placement keeps asking about the lines as they stood before 1.8.6.
function nearLift(x,z,r,oldOnly,was){
 for(const L of LIFTDATA){
  if(oldOnly&&L.ext)continue;const A=was&&L.was||L;
  const t=clamp(((x-A.ax)*A.dx+(z-A.az)*A.dz)/A.len,0,1),ex=x-A.ax-A.dx*A.len*t,ez=z-A.az-A.dz*A.len*t;if(ex*ex+ez*ez<(r+5)*(r+5))return true
 }
 return !oldOnly&&!was&&Stations.near(x,z,Math.min(r,4))
}
// Riders sit on the side -p of the line. left mirrors a lift, so its stations open to the other side.
function prepLifts(){
 const line=(ax,az,bx,bz)=>{const len=Math.hypot(bx-ax,bz-az);return {ax,az,bx,bz,len,dx:(bx-ax)/len,dz:(bz-az)/len}};
 LIFTS.forEach(l=>{const q=line(...l.a,...l.b),f=l.left?-1:1;LIFTDATA.push({name:l.name,key:l.key,to:l.to,twin:!!l.twin,kind:l.kind||"chair",ext:!!l.ext,...q,px:f*q.dz,pz:-f*q.dx,was:l.was?line(...l.was):null})});
 Stations.prepare()
}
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
const detailRanges=[];
function decorLOD(p){
 for(const [object,max] of detailRanges){
  const pos=object.position;
  object.visible=(pos.x-p.x)**2+(pos.z-p.z)**2<(max+(object.visible?25:0))**2
 }
}
function chalet(x,z,w,d,hh,rot,big){const g=new T.Group(),[lo,hi]=vilGround(x,z,w+.4,d+.4,rot),gh=hi-.78;
 const base=new T.Mesh(new T.BoxGeometry(w+.4,hi-lo+.85,d+.4),MAT_STONE);base.position.y=1-(hi-lo+.85)/2;g.add(base);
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
 // Timber courses, guttering and corner joinery follow the actual plinth.
 for(const s of [-1,1]){
  const face=s*(d*.5+.035);
  for(const a of [-1,1]){
   const u=a*(w*.5-.09);
   beam(u,1+hh/2,face,.2,hh,.19);
   beam(u,1.05,face,.27,.15,.25,honey)
  }
  for(let y=1.3;y<hh+1;y+=.32)beam(0,y,face,w,.025,.024,'#693a25');
  beam(s*(w/2+.78),hh+.95,0,.15,.14,d+1.68,'#454e52');
  beam(s*(w/2+.15),hh*.5+.56,d*.4,.11,hh+.91,.11,'#545963')
 }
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
 g.position.set(x,gh,z);g.rotation.y=rot;detailRanges.push([g,MOBILE?1160:1820]);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(g);addRect(x,z,(w+.4)/2,(d+.4)/2,rot,gh+1+hh+w*.42,.2);return g}// collider = stone base under the walls (since 1.7.26)

const fleet={};
const liftType=L=>L.kind==='tow'?'T-bar':L.kind==='cabin'?'Gondola':'Chairlift';
// Vehicles since 1.8.3. Everything hangs from the cable: the origin is where the rider sits (chair, cabin) or stands (T-bar).
// rings: [height, half width, half depth, roundness] from bottom to top; a closed shell with softly rounded corners.
function shellGeo(rings,seg=28,caps=true){
 const P=[],at=([y,a,b,e],i)=>{const t=i/seg*TAU,c=Math.cos(t),s=Math.sin(t),k=2/e;return [Math.sign(c)*Math.abs(c)**k*a,y,Math.sign(s)*Math.abs(s)**k*b]};
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<seg;i++){const p=at(rings[r],i),q=at(rings[r],i+1),u=at(rings[r+1],i),v=at(rings[r+1],i+1);P.push(...p,...u,...q,...q,...u,...v)}
 if(caps)for(const [r,up] of [[rings[0],0],[rings.at(-1),1]])for(let i=0;i<seg;i++){const p=at(r,i),q=at(r,i+1),m=[0,r[0],0];P.push(...(up?[...p,...m,...q]:[...p,...q,...m]))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.computeVertexNormals();return g
}
// A round bar from a to b.
function rod(a,b,r,color,sides=8){
 const u=new V3(...a),v=new V3(...b),d=v.clone().sub(u),l=d.length();
 return [new T.CylinderGeometry(r,r,l,sides),color,new T.Matrix4().compose(u.add(v).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(UPV,d.normalize()),new V3(1,1,1))]
}
const rods=(pts,r,color,sides)=>pts.slice(1).map((p,i)=>rod(pts[i],p,r,color,sides));
// Detachable grip on the cable: two jaws, spring housing and guide wheel.
const gripParts=(y,c='#8b959d')=>[[new T.BoxGeometry(.2,.17,.52),'#2c343b',M4(0,y+.02,0)],[new T.BoxGeometry(.13,.2,.2),c,M4(0,y-.13,0)],[new T.CylinderGeometry(.085,.085,.06,12),'#d8dde1',M4(.14,y+.05,.17,1,1,1,0,0,PI/2)],[new T.CylinderGeometry(.06,.06,.34,10),'#c9a227',M4(0,y+.02,-.08,1,1,1,0,PI/2)]];
function chairParts(){
 const B=new T.BoxGeometry(),frame='#39434b',metal='#9aa4ab',pad='#b3202c',dark='#7d141e',o=gripParts(2.5);
 // Bent hanger: from the grip behind the riders' backs down to the bail above the seat.
 o.push(...rods([[0,2.42,0],[0,2.2,-.05],[0,1.82,-.3],[0,1.36,-.42],[0,1.2,-.42]],.045,frame,10));
 o.push(...rods([[-1.02,-.05,-.26],[-1.04,.75,-.36],[-.92,1.12,-.42],[.92,1.12,-.42],[1.04,.75,-.36],[1.02,-.05,-.26]],.036,frame,8));
 o.push(rod([-1.02,-.06,-.26],[1.02,-.06,-.26],.035,frame),rod([-1.02,-.06,.38],[1.02,-.06,.38],.03,frame));
 for(const s of [-1,1])o.push(rod([s*1.02,-.06,-.26],[s*1.02,-.06,.38],.032,frame),...rods([[s*1.03,.42,-.31],[s*1.03,.4,.12],[s*1.02,.2,.24]],.026,frame,6),[B,'#20262b',M4(s*1.03,.425,-.08,.07,.045,.36)]);
 for(let i=-1;i<2;i++){
  const x=i*.645;
  o.push([shellGeo([[-.035,.27,.26,5],[.015,.3,.29,5],[.06,.295,.285,5],[.078,.25,.24,4]],16),pad,M4(x,0,.08)]);
  o.push([shellGeo([[-.03,.27,.3,5],[.02,.3,.335,5],[.06,.29,.325,5],[.075,.24,.28,4]],16),pad,M4(x,.42,-.24,1,1,1,0,PI/2-.14)]);
  o.push([B,dark,M4(x,.42,-.162,.36,.018,.008,0,-.14)],[B,'#2a3238',M4(x,-.05,.08,.5,.03,.5)])
 }
 // Safety bar with footrests, closed in front of the riders.
 o.push(...rods([[-.98,.92,-.34],[-.98,.62,.34],[-.9,.5,.5],[.9,.5,.5],[.98,.62,.34],[.98,.92,-.34]],.024,metal,8));
 for(const x of [-.645,0,.645])o.push(rod([x,.5,.5],[x,-.42,.5],.02,metal,6),rod([x-.24,-.45,.53],[x+.24,-.45,.53],.026,'#252b30',6));
 o.push([B,'#f4d13d',M4(0,.5,.5,.22,.07,.07)]);
 return o
}
const chairFar=()=>{const B=new T.BoxGeometry();return [[B,'#39434b',M4(0,1.85,-.2,.09,1.4,.09,0,.2)],[B,'#2c343b',M4(0,2.5,0,.2,.2,.5)],[B,'#b3202c',M4(0,.02,.08,1.95,.12,.6)],[B,'#b3202c',M4(0,.42,-.24,1.95,.62,.1,0,-.14)],[B,'#39434b',M4(0,1.12,-.42,1.95,.08,.08)],[B,'#39434b',M4(-1.02,.55,-.34,.07,1.15,.07)],[B,'#39434b',M4(1.02,.55,-.34,.07,1.15,.07)],[B,'#9aa4ab',M4(0,.5,.5,1.9,.05,.05)]]};
function cabinParts(){
 const B=new T.BoxGeometry(),dark='#1d2830',red='#c0262f',cream='#f2ead8',steel='#8d979e',o=gripParts(3.32);
 // Body: floor pan, bulging red lower shell with a cream stripe, dark window frames and a rounded roof.
 o.push([shellGeo([[-.2,.8,.72,4],[-.1,1.1,1.02,5],[0,1.18,1.1,5]]),dark]);
 o.push([shellGeo([[0,1.18,1.1,5],[.28,1.27,1.19,5],[.56,1.3,1.22,5]],28,false),red],[shellGeo([[.56,1.3,1.22,5],[.66,1.3,1.22,5]],28,false),cream],[shellGeo([[.66,1.3,1.22,5],[.8,1.285,1.205,5]],28,false),red]);
 o.push([shellGeo([[.8,1.3,1.22,5],[.86,1.3,1.22,5]],28,false),dark],[shellGeo([[1.98,1.2,1.12,5],[2.06,1.2,1.12,5]]),dark]);
 o.push([shellGeo([[2.06,1.21,1.13,5],[2.16,1.23,1.15,5],[2.27,1.15,1.07,4.5],[2.36,.9,.84,4],[2.4,.5,.46,3]]),red],[shellGeo([[2.37,.93,.87,4],[2.44,.86,.8,4],[2.47,.5,.46,3]]),'#f5f9fc']);
 for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]])o.push(rod([x*1.16,.8,z*1.08],[x*1.07,2.02,z*1],.055,dark,8));
 for(const s of [-1,1]){
  // Double doors on both sides: seams, handles, rubber lips.
  o.push(rod([s*1.315,.05,0],[s*1.31,.8,0],.018,dark,6),rod([s*1.3,.8,0],[s*1.2,2,0],.03,dark,6));
  for(const z of [-.62,.62])o.push(rod([s*1.29,.08,z],[s*1.3,.8,z],.014,dark,6),rod([s*1.295,.8,z],[s*1.195,2,z],.024,dark,6));
  o.push([B,steel,M4(s*1.325,.98,.1,.03,.22,.05)],[B,steel,M4(s*1.325,.98,-.1,.03,.22,.05)]);
  // Ski racks outside with a few skis.
  o.push([B,steel,M4(s*1.4,.34,-.86,.16,.06,.34)],[B,steel,M4(s*1.36,1.12,-.86,.12,.05,.34)]);
  [['#f4d13d',-.97],['#2f7fd0',-.89],['#f3f6f8',-.81],['#31b27a',-.74]].forEach(([c,z],i)=>{if((i+(s>0))%2)o.push([B,c,M4(s*1.41,1.16,z,.025,1.72,.05,0,0,s*.05)])});
  // Two facing benches. The floor is at y=0, seat surface at 0.49.
  o.push([B,dark,M4(0,.29,s*.81,1.94,.26,.38)],
   [B,'#40535d',M4(0,.44,s*.78,2.12,.10,.53)],
   [B,'#374652',M4(0,.72,s*1.019,2.1,.5,.093,0,s*.12)],
   [B,red,M4(0,.919,s*.994,2.07,.045,.10)]);
  for(const x of [-.7,0,.7]){
   o.push([B,'#24323d',M4(x,.496,s*.78,.673,.026,.495)],
    [B,'#233341',M4(x,.715,s*.967,.673,.35,.052,0,s*.12)])
  }
  o.push(rod([s*.91,1.85,-.89],[s*.91,1.85,.89],.027,steel))
 }
 o.push([B,'#303a3e',M4(0,.008,0,2.14,.02,1.87)]);
 for(let j=-5;j<=5;j++)o.push([B,'#485258',M4(0,.02,j*.09,2.14,.009,.023)]);
 // Inner liner without a solid lid at windowsill level.
 const liner=shellGeo([[0,1.12,1.04,5],[.8,1.23,1.145,5],[.86,1.23,1.145,5]],28,false);
 liner.scale(-1,1,1);liner.computeVertexNormals();o.push([liner,'#49525b']);
 // Bright ceiling with a light strip, seen from inside
 o.push([B,'#e6e2d8',M4(0,1.972,0,2.02,.014,1.86)],[B,'#fffaf0',M4(0,1.958,0,1.3,.016,.12)]);
 for(const s of [-1,1])o.push([new T.SphereGeometry(.055,8,6),s>0?'#fff3c9':'#e2372f',M4(0,2.2,s*1.16)]);
 // Suspension: frame on the roof, damper and the bent arm up to the grip.
 o.push([B,dark,M4(0,2.46,0,.5,.1,.9)],...rods([[-.2,2.48,.36],[-.12,2.78,.1],[.12,2.78,.1],[.2,2.48,.36]],.03,steel,6),...rods([[-.2,2.48,-.36],[-.12,2.78,-.1],[.12,2.78,-.1],[.2,2.48,-.36]],.03,steel,6),[B,dark,M4(0,2.79,0,.34,.1,.34)],...rods([[0,2.8,0],[.0,3.02,0],[0,3.22,0]],.06,steel,10));
 return o
}
const cabinFar=()=>{const B=new T.BoxGeometry();return [[shellGeo([[-.15,.95,.9,4],[0,1.2,1.12,5],[.8,1.3,1.22,5]],12),'#c0262f'],[shellGeo([[.8,1.27,1.19,5],[2,1.17,1.09,5]],12,false),'#2f4450'],[shellGeo([[2,1.22,1.14,5],[2.2,1.2,1.12,5],[2.42,.8,.75,4]],12),'#d9dfe3'],[B,'#8d979e',M4(0,2.85,0,.12,.9,.12)],[B,'#2c343b',M4(0,3.32,0,.2,.2,.5)]]};
function towParts(){
 const o=[],wood='#b9793d',steel='#7d878e';
 // Wooden T with rounded, worn ends, steel collar, yellow stop and a handle.
 o.push([new T.CylinderGeometry(.04,.052,.36,10),wood,M4(.3,.8,-.24,1,1,1,0,0,PI/2)],[new T.CylinderGeometry(.052,.04,.36,10),wood,M4(-.3,.8,-.24,1,1,1,0,0,PI/2)],[new T.CylinderGeometry(.052,.052,.3,10),wood,M4(0,.8,-.24,1,1,1,0,0,PI/2)]);
 for(const s of [-1,1])o.push([new T.SphereGeometry(.043,8,6),'#8a5526',M4(s*.48,.8,-.24)]);
 o.push([new T.CylinderGeometry(.06,.06,.11,10),steel,M4(0,.8,-.24,1,1,1,0,0,PI/2)]);
 o.push(...rods([[.44,.8,-.24],[.58,.87,-.23],[.59,1.09,.51],[.48,1.29,.78],[0,1.43,.83]],.029,steel,10),
  rod([.33,1.33,.79],[.13,1.39,.82],.046,'#f1ae37'),
  [new T.TorusGeometry(.065,.015,6,12),'#c42932',M4(0,1.47,.83,1,1,1,PI/2)]);
 return o
}
// Spring drum that rolls the T-bar's rope in, hanging right below the cable.
const reelParts=()=>[...gripParts(0),[new T.CylinderGeometry(.27,.27,.2,18),'#14635d',M4(0,-.42,0,1,1,1,0,0,PI/2)],[new T.CylinderGeometry(.3,.3,.035,18),'#0f4a46',M4(.11,-.42,0,1,1,1,0,0,PI/2)],[new T.CylinderGeometry(.3,.3,.035,18),'#0f4a46',M4(-.11,-.42,0,1,1,1,0,0,PI/2)],[new T.CylinderGeometry(.07,.07,.28,10),'#c9d0d5',M4(0,-.42,0,1,1,1,0,0,PI/2)],[new T.BoxGeometry(.1,.34,.1),'#59646c',M4(0,-.17,0)]];
function makeFleet(){
 const glass=new T.MeshStandardMaterial({color:0x8fb6c6,roughness:.12,metalness:.55,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide});
 const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.2});
 const rope=new T.CylinderGeometry(.021,.017,1,6).translate(0,.5,0);
 // far: cheaper shapes beyond FLEET_NEAR.
 const parts={chair:[[mergeGeos(chairParts()),enamel]],cabin:[[mergeGeos(cabinParts()),enamel],[shellGeo([[.84,1.285,1.205,5],[1.5,1.25,1.17,5],[2,1.19,1.11,5]],28,false),glass]],tow:[[mergeGeos(towParts()),enamel],[rope,MAT_STEEL],[mergeGeos(reelParts()),enamel]]},
  distant={chair:mergeGeos(chairFar()),cabin:mergeGeos(cabinFar()),tow:null};
 for(const [kind,pieces] of Object.entries(parts)){
  let total=0;
  for(const R of liftTracks)if(R.kind===kind)total+=R.count;
  const player=new T.Group();scene.add(player);player.visible=false;
  const mk=(geo,mat)=>{const im=new T.InstancedMesh(geo,mat,total);im.castShadow=mat===enamel;im.frustumCulled=false;scene.add(im);return im};
  const batches=pieces.map(([geo,mat])=>{const local=new T.Mesh(geo,mat);local.castShadow=mat===enamel;player.add(local);return mk(geo,mat)});
  const far=distant[kind]?mk(distant[kind],enamel):null;if(far)far.castShadow=false;
  fleet[kind]={player,batches,far,count:0,farCount:0}
 }
}
const FLEET_NEAR=MOBILE?90:190;
function towAnchor(sport,q){
 // Behind the hips on skis and above the rear of the saddle on a snowmobile.
 return (sport===2?tv1.set(0,.98,-.65):tv1.set(0,.8,-.28)).applyQuaternion(q)
}
function towStem(model,height){
 const line=model.children[1];line.position.set(0,1.42,.83);line.scale.y=Math.max(.15,height-.69-1.42);
 const reel=model.children[2];reel.position.set(0,height,.83)
}
function rideHeight(L,s,x,z){return L.kind==='tow'?hAt(x,z):cableY(L,s)-(L.kind==='cabin'?3.32:2.5)}

function cableY(L,s){const t=L.towers;let i=0;while(i<t.length-2&&t[i+1].s<s)i++;const a=t[i],b=t[i+1],f=clamp((s-a.s)/(b.s-a.s),0,1);
 // The cable sags between the pylons, hardly at all next to a station.
 return lerp(a.y,b.y,f)-(b.s-a.s)*(a.st||b.st?.002:.0115)*4*f*(1-f)}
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
// One pylon, added to the list of parts of its lift: concrete foot with a bright crash pad, tapered tube with flanges,
// crossbeam with sheave trains that follow the cable's slope, ladder, railed platform, number plate and snow on top.
function pylon(list,place,H,slope,kind,no){
 const tube='#8f9aa1',dark='#434e56',o=[],B=new T.BoxGeometry(),r0=.3+H*.009,r1=.23,pad=['#e23b3f','#2a6fd0','#f2b632'][no%3];
 o.push([new T.CylinderGeometry(.85,1,.9,MOBILE?8:14),'#a4a6a4',M4(0,-.1,0)],[new T.CylinderGeometry(r1,r0,H+.1,MOBILE?8:14),tube,M4(0,H/2,0)]);
 for(const f of H>16?[.34,.67]:[.5])o.push([new T.CylinderGeometry(lerp(r0,r1,f)+.1,lerp(r0,r1,f)+.1,.09,12),dark,M4(0,H*f,0)]);
 o.push([new T.CylinderGeometry(r0+.2,r0+.22,1.75,12),pad,M4(0,1.2,0)],[new T.CylinderGeometry(r0+.225,r0+.225,.2,12),'#f7f4ea',M4(0,1.45,0)]);
 // Crossbeam above the cable, boxed and tapered toward the ends
 const ay=H+.62;
 o.push([B,dark,M4(0,ay,0,2.6,.42,.4)],[B,dark,M4(1.95,ay+.04,0,1.7,.3,.32)],[B,dark,M4(-1.95,ay+.04,0,1.7,.3,.32)],[B,tube,M4(0,H+.2,0,.62,.7,.62)]);
 o.push([B,'#f3f8fc',M4(0,ay+.27,0,2.5,.13,.36)]);
 const n=MOBILE?2:4,pitch=.62;
 for(const s of [-1,1]){
  const c=Math.cos(slope),q=Math.sin(slope),put=(u,v)=>[s*2.5,H+u*q+v*c,u*c-v*q];
  // Hanger plate and rocker beam, wheels below the cable carry it. Pressed-down look is kept simple: one row of wheels.
  const [hx,hy,hz]=put(0,.34);o.push([B,tube,M4(hx-s*.17,hy,hz,.07,.6,.34)]);
  const [bx,by,bz]=put(0,-.2);o.push([B,dark,M4(bx-s*.12,by,bz,.07,.16,pitch*n-.1,0,-slope)]);
  for(let i=0;i<n;i++){const [x,y,z]=put((i-(n-1)/2)*pitch,-.2);o.push([new T.CylinderGeometry(.19,.19,.1,MOBILE?8:14),'#20262b',M4(x,y,z,1,1,1,0,0,PI/2)],[new T.CylinderGeometry(.1,.1,.115,8),'#c5ccd1',M4(x,y,z,1,1,1,0,0,PI/2)])}
  if(!MOBILE){
   // Maintenance walkway beside the wheels
   const [wx,wy,wz]=put(0,-.62),L2=pitch*n+.5;o.push([B,'#6c7880',M4(wx+s*.48,wy,wz,.5,.05,L2,0,-slope)]);
   for(const e of [-1,1]){const [px,py,pz]=put(e*L2/2,-.62);o.push(rod([px+s*.72,py,pz],[px+s*.72,py+.95,pz],.02,'#d9a928',5))}
   for(const h of [.5,.95]){const a=put(-L2/2,-.62),b=put(L2/2,-.62);o.push(rod([a[0]+s*.72,a[1]+h,a[2]],[b[0]+s*.72,b[1]+h,b[2]],.017,'#d9a928',5))}
   o.push(rod([s*2.9,H-.4,0],[s*2.35,ay-.1,0],.035,dark,6))
  }
 }
 if(!MOBILE){
  const at=y=>lerp(r0,r1,y/H)+.17;
  for(const s of [-.17,.17])o.push(rod([s,2.3,-at(2.3)],[s,H+.3,-at(H)],.018,'#c9d0d4',5));
  for(let y=2.5;y<H+.2;y+=.6)o.push([B,'#c9d0d4',M4(0,y,-at(y),.34,.03,.03)]);
  o.push([B,'#f7f4ea',M4(0,3.3,at(3.3)-.06,.62,.46,.04)],[B,kind==='cabin'?'#a53417':kind==='tow'?'#14635d':'#c4142a',M4(0,3.3,at(3.3)-.035,.52,.36,.02)]);
  // Number as bars: simple tally marks read from a passing chair
  for(let i=0;i<Math.min(5,(no-1)%5+1);i++)o.push([B,'#ffffff',M4(-.18+i*.09,3.3,at(3.3)-.02,.035,.22,.012)])
 }
 for(const p of o)list.push([p[0],p[1],p[2]?place.clone().multiply(p[2]):place])
}
// Three-sided rope along points: enough to look round at this thickness.
function ropeGeo(P3,r){
 const S=5,V=[],N=[],ix=[],t=new V3(),a=new V3(),b=new V3();
 P3.forEach((p,i)=>{t.subVectors(P3[Math.min(P3.length-1,i+1)],P3[Math.max(0,i-1)]).normalize();a.crossVectors(t,UPV).normalize();b.crossVectors(a,t);
  for(let k=0;k<S;k++){const c=Math.cos(k/S*TAU),s=Math.sin(k/S*TAU),x=a.x*c+b.x*s,y=a.y*c+b.y*s,z=a.z*c+b.z*s;N.push(x,y,z);V.push(p.x+x*r,p.y+y*r,p.z+z*r);
   if(i){const q=(i-1)*S+k,w=(i-1)*S+(k+1)%S;ix.push(q,w,q+S,w,w+S,q+S)}}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(ix);return g
}
const LIFT_SPEED={tow:4.1,cabin:8.1,chair:5.7};
// Vehicles and riders slow down inside the stations, like on a detachable lift.
const liftPace=(L,s)=>L.kind==='tow'?1:lerp(.3,1,sstep(7,27,L.curve?0:Math.min(s,L.len-s)));
// Pylon heights: level through both stations, then up over a first mast and on with enough air below.
function setTowers(L){
 const R=Stations.REACH,H=Stations.H[L.kind],ya=L.lower.y+H,yb=L.upper.y+H,at=s=>[L.ax+L.dx*s,L.az+L.dz*s];
 const list=[],tow=L.kind==='tow',air=L.kind==='cabin'?8.7:tow?4.5:6.8;
 // Pylons stand about every 62 m, but never on a run: every step takes the free spot closest to its wish.
 const spots=[];for(let s=18;s<=L.len-18;s+=2){const [x,z]=at(s);if(EDGE[vIdx(x,z)]>2.4&&!solidNear(x,z,1.2))spots.push(s)}
 const add=s=>{const [x,z]=at(s);list.push({s,y:hAt(x,z)+(s<32||s>L.len-32?(tow?7:9):12)})},pick=(want,lo,hi)=>{let b=null;for(const s of spots)if(s>=lo&&s<=hi&&(b==null||Math.abs(s-want)<Math.abs(b-want)))b=s;return b};
 let last=pick(22,20,60)??0;if(last)add(last);
 const end=pick(L.len-21,Math.max(last+40,L.len-64),L.len-18)??L.len;
 for(;;){const s=pick(last+62,last+34,end-30);if(s==null||s<=last)break;if(end-last<80)break;add(s);last=s}
 if(end<L.len)add(end);
 const t=L.towers=[{s:0,y:ya,st:1},{s:R,y:ya,st:1},...list,{s:L.len-R,y:yb,st:1},{s:L.len,y:yb,st:1}];
 // Ground below both edges of the lane, sampled once.
 const need=[];for(let s=R+3;s<L.len-R-3;s+=1.5){const [x,z]=at(s);let g=-1e9;for(const o of [-4,-2,2,4])g=Math.max(g,hAt(x+L.px*o,z+L.pz*o));
  // Next to a station the cable may be lower: it climbs out of the platform.
  need.push([s,g+Math.min(air,H+.25+(EDGE[vIdx(x,z)]<3?.21:.1)*(Math.min(s,L.len-s)-R))])}
 for(let pass=0;pass<14;pass++){let worst=0;
  for(const [s,y] of need){const d=y-cableY(L,s);if(d<=.02)continue;worst=Math.max(worst,d);
   let i=1;while(i<t.length-2&&t[i+1].s<s)i++;const a=t[i],b=t[i+1],f=(s-a.s)/(b.s-a.s);
   // Raise the nearer pylon; where the slope bulges between two, both share it.
   if(a.st&&b.st)continue;const k=d/(f*f+(1-f)*(1-f));if(a.st)b.y+=d/Math.max(f,.45);else if(b.st)a.y+=d/Math.max(1-f,.45);else{a.y+=k*(1-f);b.y+=k*f}}
  if(worst<.03)break}
}
// The way back as a line of its own, and the glide through the shared valley station.
function linkLifts(){
 for(const L of LIFTDATA){
  if(!L.mate)continue;
  L.down={...L,ax:L.bx,az:L.bz,bx:L.ax,bz:L.az,dx:-L.dx,dz:-L.dz,px:-L.px,pz:-L.pz,lower:L.upper,upper:L.lower,towers:L.towers.map(t=>({...t,s:L.len-t.s})).reverse()};L.down.down=L.down
 }
 for(const L of LIFTDATA){const M=L.mate;if(!M)continue;
  const path=Stations.curve({x:M.ax+M.px*2.5,z:M.az+M.pz*2.5,dx:-M.dx,dz:-M.dz},{x:L.ax-L.px*2.5,z:L.az-L.pz*2.5,dx:L.dx,dz:L.dz}),y=Stations.hub.y+Stations.H.cabin;
  L.link=path;L.arrive={name:L.name,kind:L.kind,speed:LIFT_SPEED.cabin,curve:path,len:path.len,next:L,to:L.to,ax:L.ax,az:L.az,bx:L.ax,bz:L.az,dx:L.dx,dz:L.dz,px:L.px,pz:L.pz,towers:[{s:0,y,st:1},{s:path.len,y,st:1}]};
 }
 for(const L of LIFTDATA)if(L.mate)L.down.next=L.mate.arrive
}
// One closed loop per cable, sampled in equal time steps: every vehicle just looks up where it is now.
const liftTracks=[],TRACK_DT=.12;
function buildTrack(parts,kind){
 const speed=LIFT_SPEED[kind],X=[],Z=[],Y=[],W=[];let t=0,next=0;
 for(const [len,at,pace] of parts){const n=Math.ceil(len/.25),ds=len/n;
  for(let i=0;i<n;i++){const s=(i+.5)*ds;if(t>=next){const p=at(s);X.push(p[0]);Z.push(p[1]);Y.push(p[2]);W.push(p[3]);next+=TRACK_DT}t+=ds/(speed*pace(s))}}
 const period=X.length*TRACK_DT;
 return {kind,period,X:Float32Array.from(X),Z:Float32Array.from(Z),Y:Float32Array.from(Y),W:Float32Array.from(W),count:Math.max(2,Math.floor(period/((kind==='cabin'?82:kind==='tow'?31:36)/speed)))}
}
function layTracks(){
 const lane=L=>[L.len,s=>[L.ax+L.dx*s-L.px*2.5,L.az+L.dz*s-L.pz*2.5,cableY(L,s),Math.atan2(L.dx,L.dz)],s=>liftPace(L,s)],slow=()=>.3;
 // Half circle round the wheel at the far end of a lane.
 const turn=(L,top)=>{const k=top?1:-1,x=top?L.bx:L.ax,z=top?L.bz:L.az,y=(top?L.upper:L.lower).y+Stations.H[L.kind];return [PI*2.5,s=>{const a=s/2.5,c=-Math.cos(a)*k,q=Math.sin(a)*k;
  // from side -p (top) round the end to side +p, and back at the bottom
  return [x+L.px*2.5*c+L.dx*2.5*q,z+L.pz*2.5*c+L.dz*2.5*q,y,Math.atan2((L.dx*Math.cos(a)+L.px*Math.sin(a))*k,(L.dz*Math.cos(a)+L.pz*Math.sin(a))*k)]},L.kind==='tow'?()=>1:slow]};
 const back=L=>({...L,ax:L.bx,az:L.bz,dx:-L.dx,dz:-L.dz,px:-L.px,pz:-L.pz,towers:L.towers.map(t=>({...t,s:L.len-t.s})).reverse()});
 const glide=A=>[A.len,s=>{const p=A.curve.at(s);return [p.x,p.z,A.towers[0].y,Math.atan2(p.dx,p.dz)]},slow];
 for(const L of LIFTDATA){
  if(L.twin)continue;const M=L.mate;
  liftTracks.push(buildTrack(M?[lane(L),turn(L,true),lane(L.down),glide(M.arrive),lane(M),turn(M,true),lane(M.down),glide(L.arrive)]:[lane(L),turn(L,true),lane(back(L)),turn(L,false)],L.kind))
 }
}
function genLifts(){
 for(const L of LIFTDATA){L.speed=LIFT_SPEED[L.kind];setTowers(L)}
 linkLifts();layTracks();makeFleet();
 const lineMat=new T.LineBasicMaterial({color:0x22262c}),pylonMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35}),cableMat=new T.MeshStandardMaterial({color:lin('#2b3036'),roughness:.45,metalness:.5});
 LIFTDATA.forEach(L=>{const towers=L.towers;
  const steel=[],yaw=Math.atan2(L.dx,L.dz);let no=0;
  towers.forEach((t,ti)=>{if(t.st)return;const x=L.ax+L.dx*t.s,z=L.az+L.dz*t.s,gh=hAt(x,z);
   const slope=ti&&ti<towers.length-1?Math.atan2(towers[ti+1].y-towers[ti-1].y,towers[ti+1].s-towers[ti-1].s):0;
   pylon(steel,new T.Matrix4().compose(new V3(x,gh,z),new T.Quaternion().setFromAxisAngle(UPV,yaw),new V3(1,1,1)),t.y-gh,slope,L.kind,++no);addCol(x,z,.5,t.y)});
  if(steel.length){const m=new T.Mesh(mergeGeos(steel),pylonMat);m.castShadow=!MOBILE;m.receiveShadow=true;scene.add(m)}
  // Cables: a real rope up close, plus a hairline that keeps it visible from far away.
  for(const sd of[-1,1]){const pts=[];for(const t of towers){if(pts.length){const a=towers[towers.indexOf(t)-1],n=Math.max(2,Math.round((t.s-a.s)/9));for(let i=1;i<n;i++)pts.push(lerp(a.s,t.s,i/n))}pts.push(t.s)}
   const P3=pts.map(s=>new V3(L.ax+L.dx*s+L.px*sd*2.5,cableY(L,s),L.az+L.dz*s+L.pz*sd*2.5));
   scene.add(new T.Line(new T.BufferGeometry().setFromPoints(P3),lineMat),new T.Mesh(ropeGeo(P3,.032),cableMat))}
  if(L.link)scene.add(new T.Mesh(ropeGeo(L.link.pts.filter((p,i)=>i%2===0).map(p=>new V3(p.x,L.arrive.towers[0].y,p.z)),.032),cableMat));
  L.load={x:L.ax+L.dx*4-L.px*8,z:L.az+L.dz*4-L.pz*8}});
 Stations.build()
}
function updateChairs(t){
 const m=new T.Matrix4(),q=new T.Quaternion(),cx=cam.position.x,cz=cam.position.z,riding=P.mode==='lift';
 for(const f of Object.values(fleet))f.count=f.farCount=0;
 for(const R of liftTracks){
  const f=fleet[R.kind],n=R.X.length,tow=R.kind==='tow',reach=(MOBILE?850:1550)**2;
  for(let c=0;c<R.count;c++){
   const at=((t/R.period+c/R.count)%1)*n,i=Math.min(n-1,at|0),j=(i+1)%n,k=at-i;
   const x=lerp(R.X[i],R.X[j],k),z=lerp(R.Z[i],R.Z[j],k),far=(x-cx)**2+(z-cz)**2;
   if(far>reach||tow&&far>(MOBILE?210:390)**2)continue;
   if(riding&&P.lift.kind===R.kind&&(x-P.p.x)**2+(z-P.p.z)**2<(tow?16:30))continue;
   const top=lerp(R.Y[i],R.Y[j],k),yw=R.W[i]+wrapA(R.W[j]-R.W[i])*k;
   const y=tow?Math.max(hAt(x,z)+1.2,top-4.1):top-(R.kind==='cabin'?3.32:2.5);
   q.setFromAxisAngle(UPV,yw);m.compose(tv1.set(x,y,z),q,tv2.set(1,1,1));
   if(f.far&&far>FLEET_NEAR**2){f.far.setMatrixAt(f.farCount++,m);continue}
   f.batches[0].setMatrixAt(f.count,m);
   if(tow){const X=x+.83*Math.sin(yw),Z=z+.83*Math.cos(yw);m.compose(tv1.set(X,top,Z),q,tv2.set(1,1,1));f.batches[2].setMatrixAt(f.count,m);m.compose(tv1.set(X,y+1.42,Z),q,tv2.set(1,Math.max(.15,top-.69-y-1.42),1))}
   if(f.batches[1])f.batches[1].setMatrixAt(f.count,m);f.count++
  }
 }
 for(const f of Object.values(fleet)){for(const im of f.batches){im.count=f.count;im.instanceMatrix.needsUpdate=true}if(f.far){f.far.count=f.farCount;f.far.instanceMatrix.needsUpdate=true}}
}
