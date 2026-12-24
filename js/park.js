// Freeride · Gates, forests, piste dressing, ski jump and feature placement
const GATES=[],signBatches=[];
function localBatch(mesh,transforms,range){
 mesh.frustumCulled=false;scene.add(mesh);
 signBatches.push({mesh,transforms,limit:range*range})
}
function mountainWoods(L){
 for(const p of PISTES.slice(15)){
  if(p.waldpark){waldWoods(p,L);continue}
  if(p.k===20||p.ext)continue; // Keep the entire ski jump clear; new areas grow their own woods.
  const list=[];
  // j counts samples of the line as it was (p.old), so a top part added later moves none of these trees.
  const O=p.old||p;
  for(let j=0;j<O.n;j+=MOBILE?7:4){
   const s=j*p.ds;
   if(s<p.L*.35&&p.k!==17||Math.sin(j*.017)<-.35)continue;
   for(const d of [-1,1]){
    const off=d*(p.k===19?18+12*Math.sin(j*3+d):p.w+1+7*Math.sin(j*3+d)),x=O.X[j]-O.DZ[j]*off,z=O.Z[j]+O.DX[j]*off,y=hAt(x,z),size=1.25+.5*Math.cos(j*1.432);
    if(EDGE[vIdx(x,z)]<-1&&(p.k!==19||ZONE[vIdx(x,z)]!==19))continue;
    const M=new T.Matrix4().compose(new V3(x,y-.5,z),new T.Quaternion().setFromAxisAngle(UPV,j),new V3(size,size,size));
    list.push(M);TREES.push(addCol(x,z,size*.48,y+7*size))
   }
  }
  for(const m of list)L[1].push({m,c:1})
 }
}
// Tunnel arch (see tunnels.js): half width 27 m, crown 15 m above a 3.5 m high wall line.
const ARCH={R:27,H:15,Y0:3.5};
// Chevron signs ahead of bends.
function bendSigns(){
 // The sign faces downhill traffic. Mounting hardware stays behind the reflective face.
 const frames=[],faces=[[],[]],box=new T.BoxGeometry(),shaft=new T.CylinderGeometry(.065,.078,3.04,10);
 const outline=new T.Shape();
 outline.moveTo(-1.72,-.9);outline.lineTo(1.72,-.9);outline.quadraticCurveTo(1.9,-.9,1.9,-.72);
 outline.lineTo(1.9,.72);outline.quadraticCurveTo(1.9,.9,1.72,.9);outline.lineTo(-1.72,.9);
 outline.quadraticCurveTo(-1.9,.9,-1.9,.72);outline.lineTo(-1.9,-.72);outline.quadraticCurveTo(-1.9,-.9,-1.72,-.9);
 const backing=new T.ExtrudeGeometry(outline,{depth:.085,bevelEnabled:false,curveSegments:4});
 const support=mergeGeos([[backing,'#9babb3',M4(0,0,.012)],...[1,-1].flatMap(s=>[
  [box,'#708190',M4(0,s*.54,.122,3.19,.084,.085)],[box,'#d7e1e9',M4(0,s*.54,.2,.26,.12,.19)]]),
  [shaft,'#9aaab0',M4(0,-1.27,.2)],[box,'#ffb22f',M4(0,-1.9,.2,.165,.31,.16)]]);
 const batch=(geo,mat,list)=>{
  if(!list.length)return;
  const obj=new T.InstancedMesh(geo,mat,list.length);
  localBatch(obj,list,MOBILE?475:780)
 };
 for(const r of PISTES){
  if(r.natural)continue;
  for(let s=42;s<r.L-50;s+=!ZT&&r.k===15?38:56){
   const a=pisteAt(r,s),lateral=t=>(t.x-a.x)*a.dz-(t.z-a.z)*a.dx;
   const bend=lateral(pisteAt(r,s+42)),side=Math.sign(bend);
   if(Math.abs(bend)<2.4||side*lateral(pisteAt(r,s+23))<.32)continue;
   const d=side*(r.w+1.6),x=a.x-a.dz*d,z=a.z+a.dx*d,y=hAt(x,z);
   if(ZT&&(s>finS(r)-105||EDGE[vIdx(x,z)]<.8))continue;
   if(solidNear(x,z,1)||featH(x,z)>.1||TUNNELS.some(t=>tunnelHere(t,{x,z})))continue;
   const mat=M4(x,y+2.46,z,1,1,1,Math.atan2(a.dx,a.dz));
   frames.push(mat);faces[side>0?1:0].push(mat);addCol(x+.2*a.dx,z+.2*a.dz,.09,y+2.8)
  }
 }
 batch(support,timberMat,frames);
 faces.forEach((list,i)=>{
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const q=c.getContext('2d');q.scale(1,256/244);q.fillStyle='#132839';q.strokeStyle='#e7eae0';q.lineWidth=6;
  q.beginPath();q.roundRect(5,5,502,234,22);q.fill();q.stroke();
  if(i){q.translate(512,0);q.scale(-1,1)}
  for(const x of [72,266]){
   q.beginPath();q.moveTo(x,36);for(const [u,v] of [[74,36],[163,122],[74,208],[0,208],[88,122]])q.lineTo(x+u,v);
   q.closePath();q.fillStyle='#ffbe30';q.fill()
  }
  for(const x of [24,488])for(const y of [26,218]){q.beginPath();q.arc(x,y,5,0,TAU);q.fillStyle='#b9ccce';q.fill()}
  const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
  batch(new T.PlaneGeometry(3.8,1.8).rotateY(PI),new T.MeshBasicMaterial({map:tex,alphaTest:.5,toneMapped:false}),list)
 })
}
// A horizontal strip proportioned for the actual gate width, so the lettering
// keeps its aspect ratio even on the widest groomed runs.
function gateCloth(p,finish,span,runs=[p]){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 const h=128,w=Math.round(h*span/1.48);
 c.width=(MOBILE?512:1024)*(span>16?2:1);c.height=h;ctx.scale(c.width/w,1);
 ctx.fillStyle='#132437';ctx.fillRect(0,0,w,h);
 // A shared gate carries the colours of all its runs side by side.
 runs.forEach((r,i)=>{ctx.fillStyle=r.col;ctx.fillRect(w*i/runs.length,5,w/runs.length+1,118)});
 const swoop=(x,dir,color)=>{
  ctx.fillStyle=color;ctx.beginPath();
  for(const [a,b] of [[0,0],[44,0],[88,64],[44,128],[0,128],[45,64]])ctx.lineTo(x+a*dir,b);
  ctx.closePath();ctx.fill()
 };
 if(finish)for(const sx of [0,w-128])for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  ctx.fillStyle=(i+j)%2?'#f7f8fb':'#132437';ctx.fillRect(sx+i*32,j*32,32,32)
 }
 ctx.save();ctx.translate(w/2,0);
 const panel=Math.min(w*.32,runs.length>2?620:runs.length>1?470:370);
 ctx.fillStyle='#132437';ctx.fillRect(-panel,0,2*panel,h);
 for(const dir of [-1,1]){
  for(let j=0;j<3;j++)swoop(dir*(panel+110+63*j),-dir,j===0?'#ffe098':'#f7f8fb');
  ctx.fillStyle='#ffe098';ctx.fillRect(dir*panel-4,9,8,h-18);
 }
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#fff';ctx.font='italic 800 70px "Barlow Condensed",Arial,sans-serif';
 ctx.fillText(finish?'FINISH':'START',0,42,panel*1.6);
 ctx.font='bold 33px Arial,sans-serif';ctx.fillStyle='#ffe098';ctx.fillText(runs.map(r=>r.name.toUpperCase()).join(', '),0,101,panel*1.77);ctx.restore();
 const shade=ctx.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,'#0006');shade.addColorStop(.21,'#fff1');shade.addColorStop(.88,'#10172211');shade.addColorStop(1,'#0005');
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;return tex
}
// Centre points of all runs in a coarse grid: is a gate post standing in the way of another run?
let runGrid=null;
function onOtherRun(p,x,z){
 if(!runGrid){runGrid=new Map();for(const r of PISTES)for(let s=0;s<r.L;s+=5){const a=pisteAt(r,s),key=Math.floor(a.x/30)+','+Math.floor(a.z/30);if(!runGrid.has(key))runGrid.set(key,[]);runGrid.get(key).push([a.x,a.z,r])}}
 const i=Math.floor(x/30),j=Math.floor(z/30);
 for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const [a,b,r] of runGrid.get(u+','+v)||[])if(r!==p&&(a-x)**2+(b-z)**2<(r.w*.6)**2)return true;
 return false
}
function siteGate(p,k){
 const nominal=k?p.L-26:startS(p)+13;
 let bestScore=Infinity,best;
 for(let shift=0;shift<=Math.min(125,p.L*.29);shift+=2){
  const s=nominal+(k?-shift:shift),g=pisteAt(p,s);
  // A gate spans the whole run, so nobody can pass beside it. Narrower ones only where there is no room.
  const maxSpan=p.key==='powder'?14:(s<(p.join||0)&&p.hw?p.hw:p.w)+1;
  for(const width of [...new Set([maxSpan,Math.min(13.5,maxSpan),Math.min(13.5,maxSpan)*.8,Math.min(7,maxSpan*.67)])]){
   const gap=GATES.reduce((r,a)=>Math.min(r,Math.hypot(a.x-g.x,a.z-g.z)-a.span-width),Infinity);
   if(gap<3)continue;
   const feet=[-width,0,width].map(d=>[g.x-g.dz*d,g.z+g.dx*d]);
   const heights=feet.map(([x,z])=>hAt(x,z));
   const rise=Math.max(...heights)-Math.min(...heights);
   const narrow=Math.min(12,maxSpan-width);
   if(shift+narrow*2>=bestScore)continue;
   const hits=feet.some(([x,z])=>solidNear(x,z,1.3));
   const atLift=feet.some(([x,z])=>Stations.near(x,z,5))||LIFTDATA.some(l=>Math.min(Math.hypot(l.ax-g.x,l.az-g.z),Math.hypot(l.bx-g.x,l.bz-g.z))<width+9);
   const cross=feet.reduce((n,[x,z],i)=>n+(i!==1&&onOtherRun(p,x,z)?14:0),0);
   const score=shift+narrow*2+cross+Math.min(100,rise*2.7)+(hits?400:0)+(atLift?220:0)+Math.abs(featH(g.x,g.z))*60;
   if(score<bestScore){bestScore=score;best={...g,p,k,s,span:width,w:k?p.w+2:width-.25,top:Math.max(...heights)+5.05}}
  }
  if(bestScore<=shift+2)break
 }
 if(!best)throw Error('Missing gate '+p.name);
 if(k)p._fin=best.s;else p._start=best.s;
 GATES.push(best);return best
}
let refreshMarkers=()=>{};
// Runs that end at the same lift share one wide finish gate (since 1.8.26): place, heading in degrees and half width.
// Every run keeps its own entry in GATES and its own times; _aim is the spot where its line passes the gate.
const GOALS=[
 {runs:['Ridge Run','Adlerschanze','Snowpark','Sonnenbogen'],x:184,z:815,yaw:0,span:34},
 {runs:['Gletscherweg','Hochtalweg','Weißgrat-Couloir','Firnhang'],x:-784,z:-1339,yaw:23,span:30},
 {runs:['Hochkogel','Ostgrat','Ostwand'],x:1819,z:301,yaw:-32,span:23},
 {runs:['Gamskar','Gamsrinne'],x:-1780,z:859,yaw:70,span:32},
 {runs:['Abendrot','Spiralgrat'],x:-974,z:722,yaw:-11,span:22},
 {runs:['Ostbach','Sonnleiten'],x:1062,z:882,yaw:-101,span:26},
 {runs:['Drachenrücken','Schattengrat'],x:-104,z:-1030,yaw:98,span:21}
];
function siteGoal(G){
 const dx=Math.sin(G.yaw*PI/180),dz=Math.cos(G.yaw*PI/180),along=(x,z)=>(x-G.x)*dx+(z-G.z)*dz,list=G.runs.map(n=>PISTES.find(p=>p.name===n));
 const top=Math.max(...[-1,-.5,0,.5,1].map(d=>hAt(G.x-dz*d*G.span,G.z+dx*d*G.span)))+5.05;G.gates=[];
 for(const p of list){
  // Where the run passes the gate: on its line, or straight on where the line ends just before it.
  let s=Math.max(startS(p)+60,p.L-150);while(s<p.L){const a=pisteAt(p,s);if(along(a.x,a.z)>=0)break;s+=1}
  const a=pisteAt(p,Math.min(s,p.L)),gap=Math.max(0,-along(a.x,a.z)/Math.max(.3,a.dx*dx+a.dz*dz)),x=a.x+a.dx*gap,z=a.z+a.dz*gap;
  const lat=clamp(-(x-G.x)*dz+(z-G.z)*dx,-G.span+5,G.span-5);
  p._fin=Math.min(s,p.L)+gap;p._aim={x:G.x-dz*lat,z:G.z+dx*lat};
  p._goal={x:G.x,z:G.z,dx,dz,p,k:1,s:p._fin,span:G.span,w:G.span+7,top,goal:G};GATES.push(p._goal);G.gates.push(p._goal)
 }
 return G.gates[0]
}
// Bamboo poles with small flags mark the edge of every bigger take-off.
function kickerFlags(){
 const cloth=s=>{const g=new T.PlaneGeometry(.62,.42,6,1),q=g.attributes.position;for(let i=0;i<q.count;i++){const t=q.getX(i)/.62+.5;q.setXYZ(i,.02+t*.62,q.getY(i)-.06*t,.06*t*Math.sin(t*6))}if(s<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]]}g.computeVertexNormals();return g};
 const geo=mergeGeos([[new T.CylinderGeometry(.018,.026,2.3,6),'#c9a766',M4(0,.95,0)],[cloth(1),'#ff7a1a',M4(0,1.84,0)],[cloth(-1),'#ff7a1a',M4(0,1.84,0)]]),list=[];
 for(const f of FEATS)if(f.kind==='jump'&&f.kh>=1.2&&f.l)for(const s of [1,-1]){const la=s*(f.hw-.75),x=f.cx-f.dx*.4-f.dz*la,z=f.cz-f.dz*.4+f.dx*la;list.push(M4(x,hAt(x,z),z,1,1,1,Math.atan2(f.dx,f.dz)+s*.35))}
 if(list.length)localBatch(new T.InstancedMesh(geo,gateFlagMat(),list.length),list,MOBILE?180:420)
}
const gateFlagMat=()=>Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));
function genPisteDressing(){
 kickerFlags();
 const pole=new T.CylinderGeometry(.072,.048,2.12,6);pole.translate(0,1.06,0);paintFlat(pole,'#ffffff');let tot=0;PISTES.forEach(p=>tot+=Math.ceil(p.L/36)*2+2);
 const im=new T.InstancedMesh(pole,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}),tot);im.frustumCulled=false;im.castShadow=true;let c=0;const mtx=new T.Matrix4();
 PISTES.forEach(p=>{const col=new T.Color(p.diff==='gelb'?'#ff8a00':p.col).convertSRGBToLinear();for(let s=30;s<p.L-20;s+=36){const a=pisteAt(p,s);for(const sd of[1,-1]){const ww=p.diff==='gelb'?p.w*.45:p.w+1.5,x=a.x-a.dz*ww*sd,z=a.z+a.dx*ww*sd;if(featH(x,z)>.05||ZT&&EDGE[vIdx(x,z)]<.4)continue;mtx.makeTranslation(x,hAt(x,z)-.15,z);im.setMatrixAt(c,mtx);im.setColorAt(c++,col)}}});
 im.count=c;scene.add(im);
 const cap=mergeGeos([[new T.CylinderGeometry(.08,.08,.105,8),'#fcf8de',M4(0,1.79,0)],
  [new T.CylinderGeometry(.08,.08,.055,8),'#f2f6ff',M4(0,1.59,0)],
  [new T.CylinderGeometry(.062,.077,.09,8),'#2d3742',M4(0,2.088,0)],
  [new T.CylinderGeometry(.085,.091,.31,8),'#40464b',M4(0,.25,0)]]);
 const reflectors=new T.InstancedMesh(cap,timberMat,c);
 reflectors.frustumCulled=false;scene.add(reflectors);
 // Retain full detail near the rider without submitting the entire valley for each shadow pass.
 const points=im.instanceMatrix.array.slice(0,c*16),colors=im.instanceColor.array.slice(0,c*3);
 const tint=new T.Color(),origin=new V3(Infinity,0,0);
 refreshMarkers=p=>{
  if(origin.distanceToSquared(p)<625)return;origin.copy(p);
  for(const {mesh,transforms,limit} of signBatches){
   let n=0;
   for(const m of transforms){
    const e=m.elements;
    if((e[12]-p.x)**2+(e[14]-p.z)**2<=limit)mesh.setMatrixAt(n++,m)
   }
   mesh.count=n;mesh.instanceMatrix.needsUpdate=true
  }
  let count=0,rings=0;
  for(let i=0;i<c;i++){
   const j=16*i,d=(points[j+12]-p.x)**2+(points[j+14]-p.z)**2;
   if(d>(MOBILE?525:850)**2)continue;
   mtx.fromArray(points,j);im.setMatrixAt(count,mtx);im.setColorAt(count++,tint.fromArray(colors,3*i));
   if(d<(MOBILE?105:185)**2)reflectors.setMatrixAt(rings++,mtx)
  }
  im.count=count;reflectors.count=rings;
  im.instanceMatrix.needsUpdate=im.instanceColor.needsUpdate=reflectors.instanceMatrix.needsUpdate=true
 };
 const gateMat=Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.1})),mound=new T.SphereGeometry(1,14,6,0,TAU,0,PI/2),plate=new T.BoxGeometry(1.5,.3,1.5),mast=new T.CylinderGeometry(.025,.035,2.3,6);
 const pad=new T.CylinderGeometry(.37,.4,1,MOBILE?12:20),ring=new T.CylinderGeometry(.397,.397,.085,14);
 const build=(g,k,col,map)=>{
  const ww=g.span,top=g.top,parts=[];
  const yaw=Math.atan2(g.dx,g.dz)+PI;
  for(const sd of [1,-1]){
   const x=g.x-g.dz*ww*sd,z=g.z+g.dx*ww*sd,foot=hAt(x,z)-.23,H=top-foot;
   parts.push([pad,col,M4(sd*ww,-H/2,0,1,H,1)],[ring,'#263448',M4(sd*ww,0,0)]);
   for(const y of [-.25,-1.45,-H+1,-H+1.25])parts.push([ring,'#fff7dd',M4(sd*ww,y,0)]);
   // Cap, weight plate under drifted snow, and a pennant on top.
   parts.push([ring,'#263448',M4(sd*ww,.1,0,1.05,2.6,1.05)],[plate,'#39434d',M4(sd*ww,-H+.28,0)],[mound,'#eef4fb',M4(sd*(ww+.25),-H+.12,.15,1.35,.5,1.2)],[mast,"#e8edf1",M4(sd*ww,1.3,0)]);
   {const fl=new T.PlaneGeometry(1.15,.62,8,1),q=fl.attributes.position;for(let i=0;i<q.count;i++){const t=q.getX(i)/1.15+.5;q.setXYZ(i,.03+t*1.15,q.getY(i)*(1-.85*t)-.12*t,.09*t*Math.sin(t*7+sd))}fl.computeVertexNormals();
    const bk=fl.clone(),ix=bk.index.array;for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];bk.computeVertexNormals();for(const f of [fl,bk])parts.push([f,k?'#f4f6f8':'#ffcb3d',M4(sd*ww,2.1,0)])}
   addCol(x,z,.405,top)
  }
  const cloth=new T.PlaneGeometry(ww*2-.9,1.48,40,4),a=cloth.attributes.position;
  // Laced to the truss along the top, the lower edge hangs and billows a little.
  for(let i=0;i<a.count;i++){const u=a.getX(i)/ww,low=.5-a.getY(i)/1.48;a.setY(i,a.getY(i)-.1*low*(1-u*u));a.setZ(i,(.05+.09*low)*Math.sin(u*17+k)+.12*low*low)}
  cloth.computeVertexNormals();
  // Aluminium truss between the posts: three chords with a zigzag on each side.
  {const n=Math.max(4,Math.round(ww*2/1.5)),C=[[.14,-.2],[.14,.2],[.5,0]],X=j=>(j/n*2-1)*ww;
   for(const [y,z] of C)parts.push(rod([-ww,y,z],[ww,y,z],.038,'#c3ccd4',6));
   for(let j=0;j<n;j++){const m=(X(j)+X(j+1))/2;for(const z of [-.2,.2])parts.push(rod([X(j),.14,z],[m,.5,0],.02,'#aeb8c1',4),rod([m,.5,0],[X(j+1),.14,z],.02,'#aeb8c1',4));
    parts.push(rod([X(j),.14,-.2],[X(j+1),.14,.2],.018,'#aeb8c1',4));if(Math.abs(m)<ww-.6)parts.push(rod([m,.14,-.2],[m,-.06,0],.012,'#f2f4f6',4),rod([m,.14,.2],[m,-.06,0],.012,'#f2f4f6',4))}}
  const ban=new T.Mesh(cloth,Gloss.finish(new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.78})));
  ban.castShadow=true;const stands=new T.Mesh(mergeGeos(parts),gateMat);stands.castShadow=true;
  stands.position.set(g.x,top,g.z);stands.rotation.y=yaw;ban.position.y=-.8;stands.add(ban);scene.add(stands);detailRanges.push([stands,MOBILE?850:1320])
 };
 for(const G of GOALS){const g=siteGoal(G);build(g,1,'#d9262f',gateCloth(g.p,1,g.span*2,G.gates.map(a=>a.p)))}
 for(const p of PISTES)for(const k of [0,1]){if(k&&p._goal)continue;const g=siteGate(p,k);build(g,k,p.col,gateCloth(p,k,g.span*2))}
}

// The approach, take-off table and landing all share the terrain height sampler.
const hill={x:299,z:-65,active:false,best:store.get('adlerPB',0),last:0};
function buildHill(add){
 const {x,z}=hill;
 const ramp=orientFeat('jump',x,z,0,1,-57,2,10,(xx,zz)=>{
  const d=zz-z;if(d< -56||d>.1)return 0;
  const u=(d+56)/56;
  return 10.1*u*u*u*(1-sstep(5.6,9,Math.abs(xx-x)))
 },.32);
 add(ramp);
 const steel=new T.MeshStandardMaterial({color:0x233d57,roughness:.52});
 const red=new T.MeshBasicMaterial({color:0xef3344,toneMapped:false}),blue=new T.MeshBasicMaterial({color:0x1265b8,toneMapped:false});
 const pieces=new Map();
 function beam(a,b,w,h,mat){
  const center=a.clone().lerp(b,.5),q=new T.Quaternion().setFromUnitVectors(new V3(0,0,1),b.clone().sub(a).normalize());
  if(!pieces.has(mat))pieces.set(mat,[]);
  pieces.get(mat).push(new T.Matrix4().compose(center,q,new V3(w,h,a.distanceTo(b)+.03)))
 }
 function point(dx,d,h){return new V3(x+dx,hAt(x+dx,z+d)+h,z+d)}
 for(const side of [-1,1]){
  for(let d=-168;d<0;d+=3){
   const l=side*5.45;
   beam(point(l,d,.44),point(l,d+3,.44),.35,.96,d< -30?steel:red);
   beam(point(l,d,.97),point(l,d+3,.97),.38,.13,blue);
   for(const u of [.31,4.7])beam(point(side*u,d,.04),point(side*u,d+3,.04),u<1?.095:.18,.06,blue);
   if(d%6===0&&d>=-48)beam(point(l,d,.2),new V3(x+l,gridH(x+l,z+d)-.6,z+d),.55,.55,steel)
  }
  for(let d=40;d<=180;d+=5){
   const mat=d===120?red:blue,wide=d%20===0;
   beam(point(side*16,d,.1),point(side*(wide?9:13),d,.1),wide?.55:.24,.15,mat);
   if(wide){
    const flag=new T.Mesh(new T.PlaneGeometry(5.4,2.4),new T.MeshBasicMaterial({map:textTex([d===120?'K 120':d+' m'],d===120?'#e32239':'#103854','#ffffff',320,140),side:T.DoubleSide,toneMapped:false}));
    flag.position.copy(point(side*16,d,1.58));flag.rotation.y=PI;scene.add(flag);
    beam(point(side*16,d,0),point(side*16,d,1.4),.15,.15,steel)
   }
  }
 }
 for(const d of [100,120,140])for(let i=-14;i<14;i++)beam(point(i,d,.07),point(i+1,d,.07),.46,.12,d===120?red:blue);
 for(const [mat,items] of pieces){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,items.length);
  items.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.frustumCulled=false;scene.add(mesh)
 }
}
// Fewer, calmer bumps (1.8.20). Every old bump is still worked out, because woods, rocks and all later random draws depend
// on it. Then it is replaced: rollers by the long swells of genSwells, round pillows by wide drifts with room between
// them, mogul fields by narrower ones that leave a smooth lane. Returns what really goes onto the snow, or null.
const DRIFTS=[],MOGULS=new Map(),MOGUL_THIN=['Eisbrecher','Drachenrücken','Steinbock','Ostwand'];
function calmBump(f){
 const p=PISTES[ZONE[vIdx(f.cx,f.cz)]],own=p&&(p.park||['Snowpark','Skyline Park','Wellenritt','Polarstern'].includes(p.name));
 if(own||!['roller','pillow','moguls'].includes(f.kind))return f;
 regFeat(f,GBIN,[]);let g=null;
 if(f.kind==='pillow'){const [kh,R]=f.shape,far=p?62:34;if(DRIFTS.some(d=>Math.hypot(d[0]-f.cx,d[1]-f.cz)<far))return null;DRIFTS.push([f.cx,f.cz]);g=mkDrift(f.cx,f.cz,kh*.72,R)}
 if(f.kind==='moguls'){const n=MOGULS.get(p)||0;MOGULS.set(p,n+1);if(p&&MOGUL_THIN.includes(p.name)&&n%2)return null;
  const [L,hw,A]=f.shape,w=hw*.64,o=(n%4<2?1:-1)*(hw-w-.5);g=mkMoguls(f.cx-f.dz*o,f.cz+f.dx*o,f.dx,f.dz,Math.min(L,46),w,A*.92,true)}
 if(g){g.ext=true;regFeat(g)}return g}
// Long swells, placed by the land itself: on straight, moderately steep sections, where the slope already rolls over,
// far from each other and from every kicker, so there is always time to set up for the next one.
const SWELLS={Panorama:2,'Ridge Run':2,Falkensturz:2,Tannenrausch:2,Donnergrat:3,Spiralgrat:1,Falkengrat:2,Silberwald:3,Murmeltier:2,Westtal:2,Hochtalweg:2,Gletscherweg:2,Firnhang:1,Hochkogel:1,Kogelwald:2,Sonnleiten:3};
function genSwells(){
 for(const [name,count] of Object.entries(SWELLS)){const p=PISTES.find(q=>q.name===name);if(!p||!p.X)continue;
  const w=Math.max(2,Math.round(24/p.ds)),hd=i=>Math.atan2(p.DX[i],p.DZ[i]),cand=[],used=[],gap=Math.max(130,p.L/(count+1)*.6);
  for(let i=w*3;i<p.n-w*3;i++){const s=sOfI(p,i);if(s<Math.max(100,p.join||0)||s>p.L-120)continue;
   let turn=0;for(let j=i-w;j<i+w;j++){let d=hd(j+1)-hd(j);d=((d+PI)%TAU+TAU)%TAU-PI;turn+=Math.abs(d)}
   const before=(p.G0[i-w]-p.G0[i])/(w*p.ds),after=(p.G0[i]-p.G0[i+w])/(w*p.ds);if(turn>.75||after<.07||after>.55||before<.03)continue;
   let clear=true;for(let d=-48;d<=60&&clear;d+=4){const a=pisteAt(p,s+d);for(const o of [-.8,-.4,0,.4,.8])if(featH(a.x-a.dz*o*p.w,a.z+a.dx*o*p.w)>.04)clear=false}
   if(clear)cand.push({i,s,v:(after-before)*3-turn*.8-Math.abs(after-.24)+.12*noise(s*.02,p.k*3.7)})}
  cand.sort((a,b)=>b.v-a.v);
  for(const c of cand){if(used.length>=count)break;if(used.some(u=>Math.abs(u-c.s)<gap))continue;used.push(c.s);
   const q=noise(c.s*.013,p.k*1.9),r=noise(p.k*2.3+5,c.s*.017),sd=used.length%2?1:-1;
   const f=mkSwell(p.X[c.i],p.Z[c.i],p.DX[c.i],p.DZ[c.i],1.15+.35*q,42+9*r,p.w-.5,sd*(.16+.14*r),sd);f.ext=true;regFeat(f);buildOverlay(f);if(f.mesh)EXTF.push(f)}
  p.swells=used}
}
function genFeatures(){
 const add=(f,off)=>{if(off){regFeat(f,GBIN,[]);return null}const g=calmBump(f);if(g===f)regFeat(f);return g},all=[];
 buildHill(f=>all.push(add(f)));
 {const pp=PISTES.find(p=>p.name==='Gletscherpipe');if(pp){const a=pisteAt(pp,100),b=pisteAt(pp,pp.L-60),dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);HALFPIPE=add(mkPipe(a.x,a.z,dx/L,dz/L,L));all.push(HALFPIPE)}}
 const red=PISTES[1],blk=PISTES[2],blu=PISTES[0],park=PISTES[3],pow=PISTES[4];
 const crests=[.15,.36,.58,.8].map(u=>u*red.L);
 for(const s of crests){
  const a=pisteAt(red,s);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,1.5,18,red.w)))
 }
 // Give every take-off a clear run-in, including where the piste curves across a roller.
 for(let s=90,i=0;s<red.L-80;s+=105,i++){
  const sd=i%2?1:-1,o=red.w-2.5,ang=sd*-.22;
  const site=[0,5,-5,10,-10,15,-15,20,-20,25,-25].map(d=>s+d).find(t=>crests.every(r=>Math.abs(t-r)>22));
  const a=pisteAt(red,site??s),dx=a.dx*Math.cos(ang)-a.dz*Math.sin(ang),dz=a.dz*Math.cos(ang)+a.dx*Math.sin(ang);
  all.push(add(mkJump(a.x-a.dz*o*sd,a.z+a.dx*o*sd,dx,dz,1.15,5.5,0,0,2.2),i%3>0))
 }
 [[.32,70,.6],[.74,55,.55]].forEach(([u,L,A])=>{const a=pisteAt(blk,u*blk.L);all.push(add(mkMoguls(a.x,a.z,a.dx,a.dz,L,blk.w,A)))});
 [.53].forEach(u=>{const a=pisteAt(blk,u*blk.L);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,2.4,22,blk.w)))});
 [.2,.45,.7,.88].forEach(u=>{const a=pisteAt(blu,u*blu.L);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,.9,24,blu.w)))});
 [[.2,16,4],[.42,-18,6.5],[.64,14,3.5],[.86,-16,5]].forEach(([u,o,kh])=>{const a=pisteAt(pow,u*pow.L);all.push(add(mkCliff(a.x-a.dz*o,a.z+a.dx*o,a.dx,a.dz,kh,7)))});
 for(let i=0;i<24;i++){const s=150+rnd()*(pow.L-220),a=pisteAt(pow,s),o=(rnd()*2-1)*24,x=a.x-a.dz*o,z=a.z+a.dx*o;all.push(add(mkPillow(x,z,1.2+rnd()*1.6,3.5+rnd()*3)))}
 const free=(x,z,r)=>EDGE[vIdx(x,z)]>r&&!nearLift(x,z,r)&&Math.abs(x)<WORLD-40&&Math.abs(z)<WORLD-40;
 [[-330,-560],[-250,-700],[-420,-640],[300,-560],[380,-690],[260,-760],[-480,120],[-150,260],[-540,420],[620,150],[640,420],[560,620],[-600,640],[-120,40],[330,-80],[-380,-260],[720,-520],[-700,-560]].forEach(([x,z],i)=>{
  if(!free(x,z,20))return;const y=downhillYaw(x,z),dx=Math.sin(y),dz=Math.cos(y);all.push(add(i%3===2?mkCliff(x,z,dx,dz,3+rnd()*3.5,8+rnd()*6):mkLip(x,z,dx,dz,1.6+rnd()*1.4,12+rnd()*6,6+rnd()*6)))});
 [[-300,-640,16],[340,-640,12],[600,300,8],[-620,300,8]].forEach(([cx,cz,n])=>{for(let i=0;i<n;i++){const x=cx+(rnd()-.5)*140,z=cz+(rnd()-.5)*140;if(free(x,z,8))all.push(add(mkPillow(x,z,1.1+rnd()*1.7,3.5+rnd()*3.5)))}});
 for(const p of PISTES.slice(5)){
  if(p.natural)continue;
  // Features above the place where a new top part joins (p.join) stay on the old line, exactly where they were.
  const at=s=>{const u=s*p.L,O=p.old;if(O&&u<p.join){const k=Math.round(u/p.ds);return{x:O.X[k],z:O.Z[k],dx:O.DX[k],dz:O.DZ[k]}}return pisteAt(p,u)};
  if(p.k===24)for(const u of [.31,.59]){const a=at(u);all.push(add(mkCliff(a.x,a.z,a.dx,a.dz,3.8,7)))}
  if(p.k===25)for(const [i,u] of [.16,.29,.43,.58,.7,.86].entries()){
   const a=at(u),o=i%2?7:-7;all.push(add(mkRoller(a.x-a.dz*o,a.z+a.dx*o,a.dx,a.dz,1.9,19,6)))
  }
  if(p.k===26)for(const u of [.21,.48,.73]){const a=at(u);all.push(add(mkJump(a.x,a.z,a.dx,a.dz,2.4,16,10,19,7)))}
  if(p.k===27)for(const [i,u] of [.17,.36,.53,.78].entries()){
   const a=at(u);all.push(add(i%2?mkMoguls(a.x,a.z,a.dx,a.dz,40,12,.56):mkJump(a.x-6*a.dz,a.z+6*a.dx,a.dx,a.dz,2.6,15,12,18,5)))
  }
  if(p.k===21)for(const u of [.23,.62,.78]){
   const a=at(u);all.push(add(mkMoguls(a.x,a.z,a.dx,a.dz,34,11,.49)))
  }
  if(p.k===23)for(const [i,u] of [.22,.44,.47,.74].entries()){
   const a=at(u);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,i===1?2.3:1.55,21,13)))
  }
  if(p.k===17){
   for(let i=0,s=130;s<p.L-150;i++,s+=205){
    const a=pisteAt(p,s),side=i%2?1:-1;
    if(i%4===1||i%4===3){
     for(const off of [-11,11])mkRail(off*side>0?'box':'rail',a.x-off*a.dz,a.z+off*a.dx,a.dx,a.dz,14+i%6,.7);
     all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,1.2,21,4)))
    }else if(i%4===0){
     for(const off of [-14,14]){all.push(add(mkJump(a.x-off*a.dz,a.z+off*a.dx,a.dx,a.dz,off*side>0?3.7:2.1,17,13,22,6)))}
    }else{all.push(add(mkJump(a.x,a.z,a.dx,a.dz,3.1+i%3*.45,19,16,25,10)))}
   }
  }
  if(p.k===18)for(const u of [.12,.37,.56,.7,.9]){
   const a=at(u);all.push(add(mkMoguls(a.x,a.z,a.dx,a.dz,66,16,.52)))
  }
  if(p.k===15){
   const stone=MOBILE?new T.MeshStandardMaterial({vertexColors:true,roughness:.94}):rockMat();
   // Keep the gates clear. The central outcrops offer two lines, the pairs alternate.
   for(const [i,[s,off]] of [[249,0],[411,-5],[526,5],[852,0],[1078,5],[1186,-5]].entries()){
    if(s>p.L-100)continue;
    const a=pisteAt(p,s);
    for(const delta of [0,off?Math.sign(off)*5:2.6]){
     const l=off+delta,x=a.x-a.dz*l,z=a.z+a.dx*l,y=hAt(x,z),r=delta?2.45:3.35;
     const rock=new T.Mesh(rockGeo(i+13+delta),stone);
     rock.scale.set(r,r*1.35,r);rock.position.set(x,y+.12,z);rock.castShadow=true;scene.add(rock);rock.updateMatrix();
     rockCol(rock.geometry,rock.matrix)
    }
   }
   for(const [s,l] of [[615,8],[962,-8]]){
    const a=pisteAt(p,s);all.push(add(mkJump(a.x-a.dz*l,a.z+a.dx*l,a.dx,a.dz,2.6,14,9,16,5.5)))
   }
   for(const s of [709,735,761]){
    const a=pisteAt(p,s);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,1.35,20,16)))
   }
  }
  if(p.k===12)for(const [i,u] of [.26,.53,.79].entries()){
   const a=at(u),l=i%2?4:-4;all.push(add(mkCliff(a.x-a.dz*l,a.z+a.dx*l,a.dx,a.dz,2.6+i,5)))}
  if(p.k===13)for(const [i,u] of [.14,.195,.39,.44,.62,.675,.82,.88].entries()){
   const a=at(u);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,i%2?1.1:1.9,23,16)))}
  if(p.k===14){
   for(const [i,u] of [.13,.52,.84].entries()){
    const a=at(u);mkRail(i===1?'rail':'box',a.x,a.z,a.dx,a.dz,11+i,.56)}
   for(const u of [.3,.68])for(const side of [-1,1]){
    const a=at(u),l=side*10;all.push(add(mkJump(a.x-a.dz*l,a.z+a.dx*l,a.dx,a.dz,side<0?1.85:3.35,14,10,18,4.5)))}
  }
  if(p.k===19)for(let s=150,i=0;s<p.L-120;s+=106,i++){
   const a=pisteAt(p,s),o=Math.sin(i*3.74)*19,x=a.x-a.dz*o,z=a.z+a.dx*o;
   all.push(add(i%4===0?mkCliff(x,z,a.dx,a.dz,4.5,8):mkPillow(x,z,2+i%3,7)))}
  if(p.k===7)for(const [i,u] of [.14,.37,.6,.82].entries()){
   const a=at(u);all.push(add(mkJump(a.x,a.z,a.dx,a.dz,i===1?10:2.3+i*.48,i===1?31:14+i*2,12,20,i===1?15:8)))}
  if(p.k===5||p.k===9||p.k===6)for(const u of (p.k===5?[.19,.26,.61,.68]:p.k===6?[.22,.52,.82]:[.14,.33,.5,.69,.84])){
   const a=at(u);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,p.k===5?1.8:1.1,25,p.w-2)))}
  if(p.k===8)for(const u of [.24,.56,.81]){const a=at(u);all.push(add(mkMoguls(a.x,a.z,a.dx,a.dz,43,13,.53)))}
  if(p.k===10)for(const u of [.27,.63]){const a=at(u);all.push(add(mkCliff(a.x,a.z,a.dx,a.dz,3.6,6)))}
 }
 const PJ={s:[1.6,7,6,9,4],m:[2.4,9.5,9,14,5],l:[3.4,13,13,20,6],xl:[4.6,16,18,26,7]};
 const items=[[34,'box',0,9,.45],[78,'rail',-7,12,.85],[78,'box',7,10,.45],[126,'j',-7,'s'],[126,'j',7,'m'],[182,'rail',0,16,.9],[232,'j',0,'l'],[296,'box',-8,11,.45],[296,'rail',8,13,.85],[360,'j',0,'xl'],[440,'j',-7,'m'],[440,'j',8,'s'],[505,'rail',0,14,.9],[560,'box',0,10,.45]];
 const ovs=[];all.forEach(f=>f&&ovs.push(f));const pk=Math.min(1,(park.L-40)/600);
 items.forEach(([s0,t,o,a,b])=>{const s=s0*pk,c=pisteAt(park,s),x=c.x-c.dz*o,z=c.z+c.dx*o;if(t==='j'){const p=PJ[a];ovs.push(add(mkJump(x,z,c.dx,c.dz,p[0],p[1],p[2],p[3],p[4])))}else mkRail(t,x,z,c.dx,c.dz,a,b)});
 ovs.forEach(buildOverlay)}



const EXTF=[]; // New features hide their detail mesh in the distance (see treeLOD).
// Natural kickers, side hits, rollers, moguls, drops and pillows for the new areas.
// They draw from their own random stream, so every old placement stays where it was.
function genExtFeatures(){
 withSeed(60613,()=>{
  const all=[],add=f=>{f.ext=true;const g=calmBump(f);if(g===f)regFeat(f);if(g)all.push(g)};
  const out=(x,z)=>Math.max(Math.abs(x),Math.abs(z))>OW+40;
  const at=(p,u,o=0)=>{const a=pisteAt(p,u*p.L);return {x:a.x-a.dz*o,z:a.z+a.dx*o,dx:a.dx,dz:a.dz}};
  const side=(p,u,sd,kh)=>{const a=at(p,u,sd*(p.w-3));if(!out(a.x,a.z))return;const ang=sd*-.25,dx=a.dx*Math.cos(ang)-a.dz*Math.sin(ang),dz=a.dz*Math.cos(ang)+a.dx*Math.sin(ang);add(mkLip(a.x,a.z,dx,dz,kh,10,4.5))};
  const roll=(p,u,kh,L)=>{const a=at(p,u);if(out(a.x,a.z))add(mkRoller(a.x,a.z,a.dx,a.dz,kh,L,p.w-1))};
  const jump=(p,u,kh,o=0)=>{const a=at(p,u,o);if(out(a.x,a.z))add(mkJump(a.x,a.z,a.dx,a.dz,kh,kh*5.5,kh*3.8,kh*7,6))};
  const mog=(p,u,L)=>{const a=at(p,u);if(out(a.x,a.z))add(mkMoguls(a.x,a.z,a.dx,a.dz,L,p.w-1,.52))};
  const cliff=(p,u,kh,o=0)=>{const a=at(p,u,o);if(out(a.x,a.z))add(mkCliff(a.x,a.z,a.dx,a.dz,kh,6))};
  const pillow=(x,z,kh,r)=>{if(out(x,z))add(mkPillow(x,z,kh,r))};
  const P={};PISTES.forEach(p=>{if(p.ext)P[p.name]=p});
  // West: long blue cruiser with side hits, red valley run, powder bowl, steep gully.
  {const p=P['Murmeltier'];[.3,.55,.8].forEach(u=>roll(p,u,1.2,22));side(p,.42,1,1.6);side(p,.67,-1,1.6)}
  {const p=P['Westtal'];[.35,.6].forEach(u=>roll(p,u,1.4,20));side(p,.5,-1,1.8);side(p,.75,1,1.8)}
  {const p=P['Gamskar'];[[.25,16,4],[.5,-18,6],[.72,14,3.5]].forEach(([u,o,kh])=>cliff(p,u,kh,o));
   for(let i=0;i<22;i++){const a=at(p,.08+rnd()*.84,(rnd()*2-1)*24);pillow(a.x,a.z,1.2+rnd()*1.6,3.5+rnd()*3)}}
  {const p=P['Gamsrinne'];mog(p,.3,50);cliff(p,.5,3.5);mog(p,.7,45)}
  {const p=P['Hochtalweg'];[.2,.45,.7].forEach(u=>roll(p,u,1,24))}
  // North-west: couloir drops, wide glacier bends, steep open face.
  {const p=P['Weißgrat-Couloir'];cliff(p,.22,4);mog(p,.4,40);cliff(p,.55,3)}
  {const p=P['Gletscherweg'];[.15,.35,.55].forEach(u=>roll(p,u,1.3,24));side(p,.25,1,1.5);side(p,.45,-1,1.5);side(p,.65,1,1.5);jump(p,.75,2.2)}
  {const p=P['Firnhang'];mog(p,.2,40);jump(p,.4,2.6);mog(p,.6,40)}
  // East: red freeway with kickers, black mogul wall, narrow forest run.
  {const p=P['Ostgrat'];side(p,.8,1,1.6);side(p,.9,-1,1.6)}
  {const p=P['Hochkogel'];jump(p,.25,2.4);jump(p,.5,3);roll(p,.7,1.6,24);side(p,.38,-1,1.7);side(p,.62,1,1.7);side(p,.85,-1,1.7)}
  {const p=P['Ostwand'];mog(p,.2,45);cliff(p,.33,3,-6);mog(p,.45,50);mog(p,.7,40)}
  {const p=P['Kogelwald'];[.25,.5,.75].forEach(u=>roll(p,u,.9,18));side(p,.38,1,1.3);side(p,.62,-1,1.3)}
  // South-east: gentle rollers on the sunny slope, side hits on the narrow Fuchsweg.
  {const p=P['Sonnleiten'];[.08,.16,.24,.32].forEach(u=>roll(p,u,.8,26))}
  {const p=P['Fuchsweg'];[.15,.3,.45,.6,.75].forEach((u,i)=>side(p,u,i%2?1:-1,1.4))}
  // Off-piste: pillow fields and natural lips on open slopes.
  const free=(x,z,r)=>out(x,z)&&EDGE[vIdx(x,z)]>r&&!nearLift(x,z,r)&&Math.max(Math.abs(x),Math.abs(z))<WORLD-80;
  [[-2050,200],[-1520,-2080],[2560,-480],[2380,1380],[-2500,-1500]].forEach(([cx,cz])=>{for(let i=0;i<12;i++){const x=cx+(rnd()-.5)*180,z=cz+(rnd()-.5)*180;if(free(x,z,8))pillow(x,z,1.1+rnd()*1.7,3.5+rnd()*3.5)}});
  for(let i=0,n=0;i<300&&n<16;i++){const x=(rnd()*2-1)*(WORLD-100),z=(rnd()*2-1)*(WORLD-100);if(!free(x,z,25))continue;const s=normalAt(x,z,new V3()).y;if(s<.8||s>.97)continue;
   const y=downhillYaw(x,z);add(mkLip(x,z,Math.sin(y),Math.cos(y),1.6+rnd()*1.4,12+rnd()*6,6+rnd()*6));n++}
  all.forEach(buildOverlay);EXTF.push(...all.filter(f=>f.mesh))
 })
}
// Optional side kickers on runs that had no features: one per run (two on the long ones), placed where a turn
// opens into a straighter, steady section, on the outside edge of the run so the other half stays a clear bypass.
const SIDEKICK={Kristallpass:1,Mondbogen:1,Sichelgrat:1,Kupferkar:1,Murmeltier:2,Westtal:2};
function genSideKickers(){
 for(const [name,count] of Object.entries(SIDEKICK)){const p=PISTES.find(q=>q.name===name);if(!p||!p.X)continue;
  const hd=i=>Math.atan2(p.DX[i],p.DZ[i]),turn=(a,b)=>{let t=0;for(let i=a;i<b;i++){let d=hd(i+1)-hd(i);d=((d+PI)%TAU+TAU)%TAU-PI;t+=d}return t};
  const w=Math.round(40/p.ds),cand=[];
  for(let i=w+5;i<p.n-3*w;i+=2){const s=sOfI(p,i);if(s<120||s>p.L-140)continue;
   const tin=turn(i-w,i),tout=Math.abs(turn(i,i+w)),grade=(p.G0[i]-p.G0[Math.min(p.n,i+w)])/(w*p.ds);
   if(Math.abs(tin)>.45&&tout<.18&&grade>.08&&grade<.4)cand.push({i,s,side:tin>0?1:-1,score:Math.abs(tin)-tout})}
  cand.sort((a,b)=>b.score-a.score);const used=[];
  for(const c of cand){if(used.length>=count)break;if(used.some(u=>Math.abs(u.s-c.s)<p.L/(count+1)*.6))continue;
   const j=Math.min(p.n,c.i+Math.round(14/p.ds)),hw=3.2,o=c.side*(p.w-hw-1.8),x=p.X[j]-p.DZ[j]*o,z=p.Z[j]+p.DX[j]*o;
   if(featH(x,z)>.05||featH(x+p.DX[j]*20,z+p.DZ[j]*20)>.05||nearLift(x,z,12))continue;
   const f=regFeat(mkJump(x,z,p.DX[j],p.DZ[j],2.1,10,5,15,hw))||FEATS[FEATS.length-1];buildOverlay(f);if(f.mesh)EXTF.push(f);used.push(c)}
  p.kickers=used.length}
}
// Skicross: on every straight between the berms a whoop section or a full-width tabletop, plus a start hut with four gates.
function genSkicross(){
 const p=PISTES.find(q=>q.skicross);if(!p||!p.X)return;
 const put=f=>{regFeat(f);buildOverlay(f);if(f.mesh)EXTF.push(f)},hw=p.w-1.5;
 // Features sit at the inflections between two berms: whoops at the start, then alternating tabletops and whoops.
 const spots=[30];for(let i=1;i<p.n;i++){const s=i*p.ds;if(s<60||s>p.L-60)continue;if(Math.sign(p.CURV[i])!==Math.sign(p.CURV[i-1])&&s-spots[spots.length-1]>45)spots.push(s)}
 spots.forEach((s,k)=>{
  if(k%2===0){for(let r=-1;r<=1;r++){const b=pisteAt(p,s+r*9);put(mkRoller(b.x,b.z,b.dx,b.dz,1.1,9,hw))}}
  else{const a=pisteAt(p,s-8);put(mkJump(a.x,a.z,a.dx,a.dz,1.7,8,4,12,hw))}});
 p.sxSpots=spots;
 // Start hut and gates across the top of the course.
 const st=pisteAt(p,6),g=new T.Group(),wood=new T.MeshStandardMaterial({color:lin('#7a4e2d'),roughness:.8}),roof=new T.MeshStandardMaterial({color:lin('#c63a2b'),roughness:.6}),
  bar=new T.MeshStandardMaterial({color:lin('#f2f4f7'),metalness:.4,roughness:.3}),flag=[lin('#e5383b'),lin('#2a78ff'),lin('#1fae4b'),lin('#ffd23f')];
 const box=(w,h,l,m,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,l),m);b.position.set(x,y,z);b.castShadow=true;g.add(b)};
 box(2*p.w+2,.5,4,wood,0,.25,-3);box(2*p.w+2,.35,5,roof,0,3.6,-3.2);for(const x of [-p.w-.6,p.w+.6])box(.4,3.4,.4,wood,x,1.7,-1);
 for(let i=0;i<4;i++){const x=(i-1.5)*p.w*.45;box(.12,1.1,.12,bar,x-1.3,.55,0);box(.12,1.1,.12,bar,x+1.3,.55,0);box(2.6,.1,.1,bar,x,.85,0);
  box(1.2,.7,.05,new T.MeshStandardMaterial({color:flag[i],roughness:.6}),x,2.6,-1)}
 g.position.set(st.x,hAt(st.x,st.z),st.z);g.rotation.y=Math.atan2(st.dx,st.dz);scene.add(g);
 // Two posts carry the roof, and everybody rides over the wooden deck instead of through it.
 lateSolid(()=>{const y=g.position.y,on=(u,v)=>spin(st.x,st.z,g.rotation.y,u,v);for(const u of [-p.w-.6,p.w+.6])addRect(...on(u,-1),.2,.2,g.rotation.y,y+3.4,.04);
  Hitbox.deck({P0:on(0,-5),P1:on(0,-1),hw:p.w+1,top:()=>y+.5,thick:.5})})
}
// Waldpark: two lines of wooden boxes, log rails, natural kickers and rollers between the trees, with a wooden entrance arch.
function genWaldpark(){
 const p=PISTES.find(q=>q.waldpark);if(!p||!p.X)return;
 const put=f=>{regFeat(f);buildOverlay(f);if(f.mesh)EXTF.push(f)};
 const WT=new T.MeshStandardMaterial({color:lin('#b08155'),roughness:.7});
 const K=p.L/600,at=(s,o)=>{const a=pisteAt(p,s*K);return {x:a.x-a.dz*o,z:a.z+a.dx*o,dx:a.dx,dz:a.dz}};
 const box=(s,o,len)=>{const a=at(s,o),r=mkRail('box',a.x,a.z,a.dx,a.dz,len,.5);r.mesh.children[0].material=[MAT_WOOD,MAT_WOOD,WT,MAT_WOOD,MAT_WOOD,MAT_WOOD]};
 const log=(s,o,len)=>{const a=at(s,o),r=mkRail('rail',a.x,a.z,a.dx,a.dz,len,.6),c=r.mesh.children;
  const g=new T.CylinderGeometry(.21,.24,r.len,10);g.rotateX(PI/2);c[0].geometry=g;c[0].material=MAT_WOOD2;c[0].position.y-=.21;
  for(let i=1;i<c.length;i++){c[i].material=MAT_WOOD;c[i].scale.set(2.5,1,2.5)}};
 const kick=(s,o,h,hw)=>{const a=at(s,o);put(mkJump(a.x,a.z,a.dx,a.dz,h,6,0,0,hw))};
 const roll=(s,o,hw)=>{const a=at(s,o);put(mkRoller(a.x,a.z,a.dx,a.dz,.8,8,hw))};
 const L=-4.6,R=4.6;
 box(55,L,8);kick(58,R,1.1,2.4);
 log(105,R,10);roll(108,L,3);
 roll(150,L,3);roll(150,R,3);
 kick(195,L,1.3,2.4);box(192,R,9);
 log(245,L,12);kick(248,R,1.2,2.4);
 roll(290,0,8);roll(302,0,8);
 box(340,L,10);log(338,R,9);
 kick(390,0,1.6,4.5);
 log(440,L,11);box(442,R,8);
 roll(490,0,8);
 // Entrance arch with sign.
 const a=at(14,0),yaw=Math.atan2(a.dx,a.dz),g=new T.Group(),y=hAt(a.x,a.z),hw=p.w+1;
 for(const d of [-1,1]){const post=new T.Mesh(new T.CylinderGeometry(.28,.34,9.6,12),MAT_WOOD2);post.position.set(d*hw,4.6,0);post.castShadow=true;g.add(post);
  const wx=a.x+Math.cos(yaw)*d*hw,wz=a.z-Math.sin(yaw)*d*hw;addCol(wx,wz,.5,hAt(wx,wz)+9)}
 {const P=[],B=new T.BoxGeometry();for(const y of [7.1,9.1])P.push(rod([-hw-.9,y,0],[hw+.9,y,0],.21,'#6d4629',12));
  for(const d of [-1,1]){P.push(rod([d*hw,5.6,0],[d*(hw-2.1),7.1,0],.13,'#5c3a22',8));for(let q=0;q<5;q++){const x=d*(3.9+q*(hw-4.4)/4.4);P.push(rod([x,7.1,0],[x+d*(hw-4.4)/4.4*.8,9.1,0],.08,'#7a4e2d',6))}}
  P.push([B,'#4a2f1c',M4(0,8.1,0,7,2.3,.16)]);
  const seg=MOBILE?10:26,sn=new T.CylinderGeometry(1,1,1,8,seg,false,-PI/2,PI),q=sn.attributes.position;for(let i=0;i<q.count;i++){const u=q.getY(i),m=1+.35*noise(u*23,3)+.2*noise(u*61,9);q.setXYZ(i,q.getX(i)*(Math.abs(u)>.49?.6:1),u,q.getZ(i)*m)}
  sn.rotateZ(PI/2);sn.rotateX(-PI/2);sn.computeVertexNormals();P.push([sn,'#eef4fb',M4(0,9.22,0,hw*2+1.7,.24,.27)]);
  const arch=new T.Mesh(mergeGeos(P),timberMat);arch.castShadow=true;g.add(arch)}
 const sign=new T.Mesh(new T.PlaneGeometry(6,1.9),new T.MeshStandardMaterial({map:textTex(['WALDPARK','Holz, Kicker, Wellen'],'#5c3a22','#f3e2c4'),roughness:.8}));sign.position.set(0,8.1,-.1);sign.rotation.y=PI;g.add(sign);{const back=sign.clone();back.rotation.y=0;back.position.z=.1;g.add(back)}
 g.position.set(a.x,y-.3,a.z);g.rotation.y=yaw;scene.add(g)}
// Waldpark woods: two to three rows of firs hugging both edges, and small islands in the middle that split the park into two lines.
function waldWoods(p,L){
 const list=[],add=(x,z,size)=>{const y=hAt(x,z);list.push(new T.Matrix4().compose(new V3(x,y-.4,z),new T.Quaternion().setFromAxisAngle(UPV,x*7.1+z),new V3(size,size*(.9+.25*Math.sin(x*3.3)),size)));TREES.push(addCol(x,z,size*.48,y+7*size))};
 for(let s=6;s<p.L-30;s+=3.4)for(const d of [-1,1])for(let r=0;r<3;r++){const j=Math.sin(s*1.71+d*2.3+r*4.1),i=Math.round(s/p.ds),o=d*(p.w+2.2+r*5.5+2*j);
  if(r===2&&Math.sin(s*.37+d)<-.2)continue;const x=p.X[i]-p.DZ[i]*o,z=p.Z[i]+p.DX[i]*o;if(EDGE[vIdx(x,z)]<1.5||nearLift(x,z,9))continue;add(x+j,z-j,1.05+.4*Math.cos(s*.9+r))}
 for(const s0 of [128,172,222,268,365,415,465]){const s=s0*p.L/600,a=pisteAt(p,s);add(a.x,a.z,1.15);const b=pisteAt(p,s+3.5);add(b.x+.6,b.z-.4,.85)}
 for(const m of list)L[1].push({m,c:1})}
// Hängebrücke: a 112 m suspension bridge across the gorge from the Lärchenweg to the Panorama.
// The deck is a feature, so riders ride on it like on snow; off the side they drop into the gorge.
const BRIDGES=[];
function haengebruecke(){
 const P0=[-394,-118],P1=[-283,-105],L=Math.hypot(P1[0]-P0[0],P1[1]-P0[1]),ux=(P1[0]-P0[0])/L,uz=(P1[1]-P0[1])/L,px=-uz,pz=ux;
 const h0=gridH(...P0),h1=gridH(...P1),hw=2.2,sag=2,deck=u=>lerp(h0,h1,u)-sag*Math.sin(PI*clamp(u,0,1));
 const fn=(x,z)=>{const rx=x-P0[0],rz=z-P0[1],al=rx*ux+rz*uz;if(al<0||al>L)return 0;const la=rx*px+rz*pz;if(Math.abs(la)>hw)return 0;return Math.max(0,deck(al/L)-gridH(x,z))};
 const f={kind:'bridge',fn,bb:[Math.min(P0[0],P1[0])-4,Math.max(P0[0],P1[0])+4,Math.min(P0[1],P1[1])-4,Math.max(P0[1],P1[1])+4]};regFeat(f);
 const yaw=Math.atan2(ux,uz),at=(al,la,y)=>new V3(P0[0]+ux*al+px*la,y,P0[1]+uz*al+pz*la),m4=new T.Matrix4();
 // Everything that does not move is drawn as two meshes: timber and steel. Coordinates are relative to the middle of the bridge.
 const mid=at(L/2,0,h0),W=[],M=[],rel=v=>[v.x-mid.x,v.y-mid.y,v.z-mid.z],seg=(a,b,r,col,list,n=6)=>list.push(rod(rel(a),rel(b),r,col,n));
 const wood=Object.assign(new T.MeshStandardMaterial({color:lin('#8d6f53'),roughness:.9}),{onBeforeCompile:MAT_WOOD.onBeforeCompile}),steel=Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.45}));
 // Weathered planks with small gaps, each a little different, on two stringers and cross beams.
 const np=Math.floor(L/.62),planks=new T.InstancedMesh(new T.BoxGeometry(hw*2+.5,.13,.55),wood,np),tone=new T.Color();
 for(let i=0;i<np;i++){const al=(i+.5)*L/np,u=al/L,sl=(deck(u+.005)-deck(u-.005))/(.01*L),r=Math.sin(i*12.9898)*43758.5453,k=r-Math.floor(r);
  m4.compose(at(al,.05*(k-.5),deck(u)-.075-.02*k),new T.Quaternion().setFromEuler(new T.Euler(-Math.atan(sl),yaw+.012*(k-.5),0,'YXZ')),new V3(1+.03*k,1,1));planks.setMatrixAt(i,m4);planks.setColorAt(i,tone.setRGB(.72+.5*k,.72+.46*k,.74+.42*k))}
 planks.castShadow=planks.receiveShadow=true;planks.frustumCulled=false;scene.add(planks);
 for(const s of [-1,1])for(let i=0;i<40;i++)seg(at(i/40*L,s*(hw-.35),deck(i/40)-.3),at((i+1)/40*L,s*(hw-.35),deck((i+1)/40)-.3),.13,'#4b3828',W);
 for(let al=0;al<=L;al+=2.4)seg(at(al,-(hw+.75),deck(al/L)-.27),at(al,hw+.75,deck(al/L)-.27),.09,'#6a513b',W);
 // Snow stays along both edges of the deck.
 {const P=[],I=[],n=MOBILE?60:180;for(const s of [-1,1]){const b=P.length/3;for(let i=0;i<=n;i++){const al=i/n*L,w=.42+.3*noise(i*.21,s*4)+.16*noise(i*.8,s*9),y=deck(al/L);
   for(const [d,h] of [[hw+.27,-.1],[hw+.25,.02],[hw+.1,.1],[hw+.22-w*.6,.07],[hw+.22-w,-.02]])P.push(...rel(at(al,s*d,y+h)));
   if(i)for(let q=0;q<4;q++){const c=b+i*5+q,e=c-5;s>0?I.push(e,e+1,c,c,e+1,c+1):I.push(e,c,e+1,c,c+1,e+1)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  if(g.attributes.normal.getY(2)<0){for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];g.setIndex(I);g.computeVertexNormals()}
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:lin('#eef4fb'),roughness:.9}));m.position.copy(mid);m.receiveShadow=true;scene.add(m)}
 // Towers: a portal frame at each end, riders pass between the legs. Stone feet, iron bands, snow on the crossbeam.
 const TH=11,B=new T.BoxGeometry(),cap=new T.SphereGeometry(1,12,6,0,TAU,0,PI/2),tower=(al,g)=>{for(const s of [-1,1]){const b=at(al,s*(hw+.9),g-1),t=at(al,s*(hw+.6),g+TH);seg(b,t,.28,'#5f4733',W,14);const c=at(al,s*(hw+.9),0);addCol(c.x,c.z,.6,g+TH);
   for(const y of [.9,5,9.6]){const q=b.clone().lerp(t,(y+1)/(TH+1));seg(q,q.clone().add(new V3(0,.22,0)),.3,'#2c3238',M,14)}
   const f=rel(at(al,s*(hw+.9),g+.05));W.push([B,'#8a8580',M4(f[0],f[1],f[2],1.15,.9,1.15,yaw)],[cap,'#eef4fb',M4(f[0],f[1]+.42,f[2],.85,.28,.85)]);const h=rel(t);W.push([cap,'#eef4fb',M4(h[0],h[1],h[2],.36,.3,.36)])}
  const x0=at(al,-(hw+1.1),g+TH-.6),x1=at(al,hw+1.1,g+TH-.6);seg(x0,x1,.24,'#5f4733',W,12);const c=rel(x0.clone().add(x1).multiplyScalar(.5));W.push([cap,'#eef4fb',M4(c[0],c[1]+.2,c[2],hw+1.05,.2,.25,yaw)]);
  seg(at(al,-(hw+.75),g+4.5),at(al,hw+.75,g+TH-1.2),.12,'#6a513b',W,8);seg(at(al,hw+.75,g+4.5),at(al,-(hw+.75),g+TH-1.2),.12,'#6a513b',W,8)};
 tower(-2,h0);tower(L+2,h1);
 // Main cables sag to just above the hand rails; hangers every 2.4 m; back stays to ground anchors.
 const F=[],cols=['#e3402d','#f2c230','#2f8fd8','#3fae5a','#f4f4f4'];
 for(const s of [-1,1]){const top0=h0+TH,top1=h1+TH,cab=u=>lerp(top0,top1,u)-(lerp(top0,top1,.5)-deck(.5)-2.1)*4*u*(1-u),on=u=>at(-2+u*(L+4),s*(hw+.6),cab(u));
  for(let i=0;i<48;i++)seg(on(i/48),on((i+1)/48),.07,'#3b4148',M,8);
  for(let al=1.2;al<L;al+=2.4){const u=(al+2)/(L+4),cy=cab(u);if(cy-deck(al/L)<.6)continue;seg(at(al,s*(hw+.6),deck(al/L)-.2),at(al,s*(hw+.6),cy),.025,'#59616b',M,5)}
  // Two ropes along the posts and a net of thin cords between them.
  const post=(al,y)=>at(al,s*(hw+.55),deck(al/L)+y);
  for(let i=0;i<40;i++)for(const [y,r] of [[1.15,.045],[.62,.025]])seg(post(i/40*L,y),post((i+1)/40*L,y),r,'#b59a6a',W,6);
  for(let al=0;al<=L;al+=2.4){seg(post(al,-.2),post(al,1.2),.055,'#6a513b',W,7);if(!MOBILE&&al+2.4<=L){seg(post(al,0),post(al+1.2,1.12),.011,'#c9b58c',W,3);seg(post(al+1.2,1.12),post(al+2.4,0),.011,'#c9b58c',W,3);seg(post(al,1.12),post(al+1.2,0),.011,'#c9b58c',W,3);seg(post(al+1.2,0),post(al+2.4,1.12),.011,'#c9b58c',W,3)}}
  for(const [al,g,dir] of [[-2,h0,-1],[L+2,h1,1]]){const a=at(al+dir*9,s*(hw+2.5),0);a.y=gridH(a.x,a.z)-.3;seg(at(al,s*(hw+.6),g+TH),a,.07,'#3b4148',M,8);
   const q=rel(a);W.push([B,'#8a8580',M4(q[0],q[1],q[2],1.4,.8,1.4,yaw)],[cap,'#eef4fb',M4(q[0],q[1]+.36,q[2],.95,.3,.95)])}
  // Small pennants close together along the cable, each turned a little by the wind.
  const n=MOBILE?60:130;for(let i=4;i<n-3;i++){const p=on(i/n),fl=new T.PlaneGeometry(.34,.4,1,3),q=fl.attributes.position;for(let k=0;k<q.count;k++){const t=.5-q.getY(k)/.4;q.setZ(k,.16*t*Math.sin(i*1.7+t*2.4)+.1*t)}fl.computeVertexNormals();
   const r=rel(p);F.push([fl,cols[i%5],M4(r[0],r[1]-.24,r[2],1,1,1,yaw+PI/2+.25*Math.sin(i*2.3))])}}
 for(const [list,mat] of [[W,Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.9}))],[M,steel],[F,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9})]]){const m=new T.Mesh(mergeGeos(list),mat);m.position.copy(mid);m.castShadow=true;scene.add(m)}
 // Sign at the Lärchenweg end.
 {const sg=new T.Mesh(new T.PlaneGeometry(4.6,1.4),new T.MeshStandardMaterial({map:textTex(['SUSPENSION BRIDGE','to Panorama, 112 m'],'#5c3a22','#f3e2c4'),roughness:.8}));const p=at(-2,0,h0+TH-1.9);sg.position.copy(p).addScaledVector(new V3(ux,0,uz),-.35);sg.rotation.y=yaw+PI;scene.add(sg)}
 BRIDGES.push({P0,L,ux,uz,px,pz,hw,deck});
 // Whoever comes from below passes under the bridge or stops at its side, nobody is lifted onto it.
 lateSolid(()=>Hitbox.deck({P0,P1,hw,top:al=>deck(al/L),thick:.5,f}))}
