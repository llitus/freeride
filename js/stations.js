// Freeride · Lift stations since 1.8.6: every chairlift and gondola station is its own design, open at the side.
// Local frame of a station: origin at the end of the line, u points along the line toward the other end,
// v points to the open side, where riders get on (valley) or off (top). y = 0 is the snow of the levelled terrace.
// Riders always sit on the lane at v = +2.5, the empty one at v = -2.5 belongs to the way back.
const Stations={
 list:[],       // one entry per station: {L,top,x,z,ux,uz,vx,vz,y,H,spec,...}
 boards:[],     // lanes where riders get on: {L,x,z,ux,uz,vx,vz,u0,u1}
 before:new Map(), // grid vertex → [height, slope x, slope z, steepness] before the terraces were cut
 H:{chair:3,cabin:3.57,tow:4.9},  // cable height above the platform: seats and cabin floors sit right at the snow
 REACH:10.5     // the rail of a station is level up to here
};
(()=>{
const S=Stations,B=new T.BoxGeometry(),EPS=1e-6;
const STEEL='#59646c',DARK='#2b343b',SNOW='#f4f8fc',AMBER='#ffb535',CONC='#a3a29d';
// ---------- sites ----------
const frame=(x,z,ux,uz,vx,vz)=>({x,z,ux,uz,vx,vz,yaw:Math.atan2(ux,uz),hand:Math.sign(uz*vx-ux*vz)||1});
const toWorld=(s,v,u)=>[s.x+s.ux*u+s.vx*v,s.z+s.uz*u+s.vz*v];
const toLocal=(s,x,z)=>[(x-s.x)*s.vx+(z-s.z)*s.vz,(x-s.x)*s.ux+(z-s.z)*s.uz];
S.toWorld=toWorld;S.toLocal=toLocal;
S.prepare=()=>{
 S.list.length=S.boards.length=0;
 LIFTDATA.forEach(L=>{
  const D=DESIGN[L.key]||DESIGN[L.name];
  for(const top of [false,true]){
   const k=top?-1:1,f=frame(top?L.bx:L.ax,top?L.bz:L.az,L.dx*k,L.dz*k,-L.px,-L.pz),spec=D[top?1:0];
   const st={...f,L,top,spec,H:S.H[L.kind]};L[top?'upper':'lower']=st;
   if(spec.shared)continue;
   S.list.push(st)
  }
 });
 // Two lines that start side by side share one station between their ends: the valley station of the Hochkogelbahn,
 // the middle station of the Nordbahn. The twin line is the second one of the same name.
 S.hubs=[];
 for(const b of LIFTDATA.filter(L=>L.twin)){
  const a=LIFTDATA.find(L=>L!==b&&L.name===b.name);a.mate=b;b.mate=a;
  let ux=a.dx+b.dx,uz=a.dz+b.dz;const l=Math.hypot(ux,uz);ux/=l;uz/=l;
  const x=(a.ax+b.ax)/2,z=(a.az+b.az)/2,vx=b.ax-a.ax,vz=b.az-a.az,q=Math.hypot(vx,vz);
  const hub={...frame(x,z,ux,uz,vx/q,vz/q),L:a,top:false,spec:HUBS[a.key],H:S.H[a.kind],hub:[a,b]};
  S.list.push(hub);S.hubs.push(hub);a.lower.hub=b.lower.hub=hub
 }
 for(const st of S.list)st.pad=padOf(st)
};
// Footprint that has to be level: lanes, platform and every annex.
function padOf(st){
 const sp=st.spec,p=(sp.pad||(st.L.kind==='tow'?[-5,7,-4,8]:[-6.5,12.5,-6,13])).slice();
 for(const a of sp.annex||[]){p[0]=Math.min(p[0],a.v0-1);p[1]=Math.max(p[1],a.v1+1);p[2]=Math.min(p[2],a.u0-1);p[3]=Math.max(p[3],a.u1+1)}
 return p
}
// Distance outside a station's pad (0 inside).
const padDist=(st,x,z)=>{const [v,u]=toLocal(st,x,z),p=st.pad;return Math.hypot(Math.max(p[0]-v,0,v-p[1]),Math.max(p[2]-u,0,u-p[3]))};
// The way in to a boarding gate, 16 m out from the open side: no tree may stand there.
S.wayIn=(x,z)=>S.boards.some(b=>{const dx=x-b.x,dz=z-b.z,u=dx*b.ux+dz*b.uz,v=dx*b.vx+dz*b.vz;return v>0&&v<28&&u>Math.min(b.u0,b.u1)-3&&u<Math.max(b.u0,b.u1)+3});
S.near=(x,z,r)=>{for(const st of S.list)if(Math.abs(x-st.x)<60&&Math.abs(z-st.z)<60&&padDist(st,x,z)<r)return true;return false};
// Heights of the platforms, from the old ground (PREH), so lifts keep theirs whatever happens around them.
S.levels=()=>{
 for(const st of S.list){
  const p=st.pad,hs=[];
  for(let v=p[0];v<=p[1]+.01;v+=(p[1]-p[0])/6)for(let u=p[2];u<=p[3]+.01;u+=(p[3]-p[2])/6)hs.push(bil(PREH,...toWorld(st,v,u)));
  hs.sort((a,b)=>a-b);
  // Slightly below the middle, so the station is cut into the slope instead of standing on a heap.
  st.y=st.spec.y??hs[Math.floor(hs.length*(st.spec.sit??.45))]+(st.spec.lift||0)
 }
 for(const h of S.hubs)for(const L of h.hub)L.lower.y=h.y
};
// The platforms as level places for relief.js: runs and slopes lead up to them.
S.pads=()=>S.list.map(st=>({x:st.x,z:st.z,y:st.y,r:Math.hypot(Math.max(-st.pad[0],st.pad[1]),Math.max(-st.pad[2],st.pad[3])),dist:(x,z)=>Math.max(0,padDist(st,x,z)-cellAt(st.x,st.z))}));
// The pads become exactly level. Since 1.8.40 the slopes around them come from relief.js, which knows the pads (S.pads);
// until then embankments of their own ended in walls. Called by genPistes last, so mesh, physics, trees and tracks all agree.
S.terraces=()=>{
 const R=62;
 for(const st of S.list){
  const i0=Math.floor(gxOf(st.x-R)),i1=Math.ceil(gxOf(st.x+R)),j0=Math.floor(gxOf(st.z-R)),j1=Math.ceil(gxOf(st.z+R)),cell=cellAt(st.x,st.z);
  for(let j=Math.max(1,j0);j<=Math.min(N-1,j1);j++)for(let i=Math.max(1,i0);i<=Math.min(N-1,i1);i++){
   const v=j*NV+i,raw=padDist(st,axis[i],axis[j]),d=Math.max(0,raw-cell);if(d>5)continue;
   // Between two stations the nearer one shapes the ground.
   if(S.list.some(o=>o!==st&&Math.abs(o.x-st.x)<150&&Math.abs(o.z-st.z)<150&&padDist(o,axis[i],axis[j])<raw))continue;
   const h=HG[v],y=lerp(st.y,h,sstep(0,5,d));if(Math.abs(y-h)>1e-3){S.before.set(v,PREH[v]);HG[v]=y}
  }
 }
};
const cellAt=(x,z)=>1.5*Math.max(axis[Math.min(N,(gxOf(x)|0)+1)]-axis[gxOf(x)|0],axis[Math.min(N,(gxOf(z)|0)+1)]-axis[gxOf(z)|0]);
// Height and steepness of a vertex as they were before the terraces (tree and rock placement draws from a fixed stream).
S.oldGround=v=>{const h=q=>S.before.get(q)??(PREH||HG)[q];
 if(![v,v-1,v+1,v-NV,v+NV].some(q=>Math.abs(h(q)-HG[q])>1e-3))return null;
 const i=v%NV,j=(v/NV)|0;return {h:h(v),sl:Math.hypot((h(v+1)-h(v-1))/(axis[i+1]-axis[i-1]),(h(v+NV)-h(v-NV))/(axis[j+1]-axis[j-1]))}};

// ---------- building kit ----------
const metalMat=Houses.surface(new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.38}),{station:true,wood:false}),
 glassMat=new T.MeshStandardMaterial({color:lin('#9fc6d6'),roughness:.07,metalness:.55,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide});
function kit(st){
 const bins={solid:[],metal:[],glass:[],pane:[],warm:[],glow:[]};
 const k={st,bins,
  add(geo,c,m,bin='solid'){bins[bin].push([geo,c,m])},
  box(v,y,u,w,h,d,c,{ry=0,rx=0,rz=0,bin='solid'}={}){bins[bin].push([B,c,M4(v,y,u,w,h,d,ry,rx,rz)])},
  cyl(v,y,u,r0,r1,h,c,{seg=14,bin='metal',rx=0,rz=0,ry=0}={}){bins[bin].push([new T.CylinderGeometry(r1,r0,h,MOBILE?Math.min(seg,10):seg),c,M4(v,y,u,1,1,1,ry,rx,rz)])},
  rod(a,b,r,c,bin='metal',seg=8){bins[bin].push(rod(a,b,r,c,MOBILE?5:seg))},
  // Rectangular beam from a to b, w wide and h high.
  beam(a,b,w,h,c,bin='solid'){
   const p=new V3(...a),q=new V3(...b),z=q.clone().sub(p),l=z.length();z.normalize();
   const x=Math.abs(z.y)>.98?new V3(1,0,0):new V3().crossVectors(UPV,z).normalize(),y=new V3().crossVectors(z,x);
   bins[bin].push([B,c,new T.Matrix4().makeBasis(x.multiplyScalar(w),y.multiplyScalar(h),z.multiplyScalar(l)).setPosition(p.add(q).multiplyScalar(.5))])
  },
  // A thick roof skin over a patch of the plan. map(p,q) → [v,u], fn(v,u) → height of the underside.
  sheet({map,fn,np=1,nq=1,th=.3,top='#dfe4e8',under='#39434b',edge,bin='solid',flat=false}){
   const P=[],I=[],at=(i,j)=>map(i/np,j/nq),w=nq+1;
   for(const up of [1,0]){const geo=new T.BufferGeometry(),pos=[],idx=[];
    for(let i=0;i<=np;i++)for(let j=0;j<=nq;j++){const [v,u]=at(i,j);pos.push(v,fn(v,u)+(up?th:0),u)}
    for(let i=0;i<np;i++)for(let j=0;j<nq;j++){const a=i*w+j,b=a+1,c=a+w,d=c+1;up?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d)}
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);
    const g=flat?geo.toNonIndexed():geo;g.computeVertexNormals();bins[bin].push([g,up?top:under])}
   const ring=[];for(let j=0;j<=nq;j++)ring.push(at(0,j));for(let i=1;i<=np;i++)ring.push(at(i,nq));for(let j=nq-1;j>=0;j--)ring.push(at(np,j));for(let i=np-1;i>0;i--)ring.push(at(i,0));
   ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])<EPS)return;const y=fn(...a),Y=fn(...b);P.push([a[0],y,a[1]],[b[0],Y,b[1]],[a[0],y+th,a[1]],[b[0],Y,b[1]],[b[0],Y+th,b[1]],[a[0],y+th,a[1]])});
   const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(P.flat(),3));e.computeVertexNormals();bins[bin].push([e,edge||top])
  },
  rect:(v0,v1,u0,u1)=>(p,q)=>[lerp(v0,v1,p),lerp(u0,u1,q)],
  // Round or rectangular column down into the ground, solid for riders.
  post(v,u,y,{r=.24,c=STEEL,bin='metal',square=false,base=true}={}){
   if(square)k.box(v,(y-5)/2,u,r*2,y+5,r*2,c);else k.cyl(v,(y-5)/2,u,r,r*.9,y+5,c,{bin});
   if(base){k.cyl(v,.12,u,r+.22,r+.16,.5,CONC,{bin:'solid',seg:10})}
   k.solid(v,u,r+.08,y)
  },
  // Pair of leaning columns from one foot.
  vee(v,u,tips,{r=.2,c=STEEL,foot=.34}={}){
   for(const t of tips)k.rod([v,-1.2,u],t,r,c,'metal',10);
   k.cyl(v,-.6,u,foot+.28,foot+.12,1.7,CONC,{bin:'solid'});k.solid(v,u,foot+.16,6)
  },
  solid(v,u,r,y){const [x,z]=toWorld(st,v,u);addCol(x,z,r,st.y+y)},
  wall(v,u,w,d,y,turn=0){const [x,z]=toWorld(st,v,u);addRect(x,z,w/2,d/2,st.yaw+turn*st.hand,st.y+y,.06)},
  sign(lines,v,y,u,w,h,face,[bg,fg]){S.sign(k,lines,v,y,u,w,h,face,bg,fg)}
 };
 return k
}
// Text board. face: 'v' looks to the open side, 'u' along the line, '-u' away from it, '-v' to the closed side.
S.sign=(k,lines,v,y,u,w,h,face,bg,fg)=>{
 const a={v:PI/2,u:0,'-u':PI,'-v':-PI/2}[face];
 const n=[Math.sin(a),Math.cos(a)];
 k.box(v-n[0]*.07,y,u-n[1]*.07,w+.16,h+.16,.12,DARK,{ry:a});
 (k.signs??=[]).push({lines,v:v+n[0]*.02,y,u:u+n[1]*.02,w,h,a,bg,fg})
};
// Everything of one kit becomes a handful of meshes. Frames of the other hand are mirrored.
function finish(k,range){
 for(const [v,u,r,q] of k.lit||[])Houses.spots.push([...toWorld(k.st,v,u),r,q]);
 const st=k.st,g=new T.Group(),flip=st.hand<0;
 const mats={solid:Houses.matStation,metal:metalMat,glass:glassMat,win:WINMAT,glow:VIL.glow},{pane,warm,...bins}=k.bins;
 // All windows in one mesh: lit rooms and dark ones.
 bins.win=[...warm.map(p=>[p[0],p[1],p[2],2]),...pane.map(p=>[p[0],p[1],p[2],3])];
 for(const [bin,list] of Object.entries(bins)){
  if(!list.length)continue;
  const geo=bin==='win'?Houses.panes(list,st.x*.017).geometry:mergeGeos(list);
  if(flip){const p=geo.attributes.position.array,n=geo.attributes.normal.array,c=geo.attributes.color.array,w=geo.attributes.aWin?.array;
   for(let i=0;i<p.length;i+=3){p[i]*=-1;n[i]*=-1}
   for(let t=0;t<p.length;t+=9)for(const a of [p,n,c])for(let q=0;q<3;q++){const s=a[t+3+q];a[t+3+q]=a[t+6+q];a[t+6+q]=s}
   if(w)for(let i=0;i<w.length;i+=12)for(let q=0;q<4;q++){const s=w[i+4+q];w[i+4+q]=w[i+8+q];w[i+8+q]=s}
   geo.computeBoundingSphere()}
  const m=new T.Mesh(geo,mats[bin]);m.castShadow=bin==='solid'||bin==='metal';m.receiveShadow=bin!=='glow'&&bin!=='glass';if(bin==='glass')m.renderOrder=2;g.add(m)
 }
 for(const b of k.boards||[]){const m=new T.Mesh(new T.PlaneGeometry(b.w,b.h),trailBoard());m.position.set(flip?-b.v:b.v,b.y,b.u);m.rotation.y=flip?-b.a:b.a;m.receiveShadow=true;g.add(m)}
 for(const s of k.signs||[]){
  const m=new T.Mesh(new T.PlaneGeometry(s.w,s.h),new T.MeshBasicMaterial({map:textTex(s.lines,s.bg,s.fg,512,Math.round(512*s.h/s.w)),toneMapped:false}));
  m.position.set(flip?-s.v:s.v,s.y,s.u);m.rotation.y=flip?-s.a:s.a;g.add(m)
 }
 g.position.set(st.x,st.y,st.z);g.rotation.y=st.yaw;g.userData.station=st;scene.add(g);detailRanges.push([g,range||(MOBILE?1250:2100)]);st.group=g;return g
}

// ---------- what stands around a station ----------
// The trail map every valley station shows: the real runs and lifts, painted once.
let boardMat=null;
function trailBoard(){
 if(boardMat)return boardMat;
 const W=1024,H=720,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const runs=PISTES.filter(p=>p.X),x0=Math.min(...runs.map(p=>Math.min(...p.X)))-90,x1=Math.max(...runs.map(p=>Math.max(...p.X)))+90,z0=Math.min(...runs.map(p=>Math.min(...p.Z)))-90,z1=Math.max(...runs.map(p=>Math.max(...p.Z)))+90;
 const at=(x,z)=>[20+(x-x0)/(x1-x0)*(W-40),104+(z-z0)/(z1-z0)*(H-124)],n=96,m=64;
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const x=lerp(x0,x1,i/n),z=lerp(z0,z1,j/m),s=clamp(.5+(hAt(x+22,z+22)-hAt(x-22,z-22))/60,0,1),h=clamp(hAt(x,z)/900,0,1),[a,b]=at(x,z);
  g.fillStyle='rgb('+[lerp(150,238,s)+h*14,lerp(178,244,s)+h*10,lerp(214,252,s)].map(q=>Math.min(255,Math.round(q))).join()+')';g.fillRect(a,b,(W-40)/n+1.5,(H-124)/m+1.5)}
 g.lineCap=g.lineJoin='round';
 for(const wide of [1,0])for(const p of runs){g.beginPath();for(let i=0;i<p.X.length;i+=6){const [a,b]=at(p.X[i],p.Z[i]);i?g.lineTo(a,b):g.moveTo(a,b)}g.strokeStyle=wide?'#ffffff':DIFF[p.diff]?.[0]||'#2a78ff';g.lineWidth=wide?9:5;g.stroke()}
 for(const L of LIFTDATA){const [a,b]=at(L.ax,L.az),[q,r]=at(L.bx,L.bz);g.strokeStyle='#20272c';g.lineWidth=3;g.beginPath();g.moveTo(a,b);g.lineTo(q,r);g.stroke();g.fillStyle='#20272c';for(const [u,v] of [[a,b],[q,r]]){g.beginPath();g.arc(u,v,6,0,TAU);g.fill()}}
 g.fillStyle='#13233a';g.fillRect(0,0,W,84);g.fillStyle='#fff';g.font='800 italic 58px "Barlow Condensed",Barlow,Arial,sans-serif';g.textBaseline='middle';g.textAlign='left';g.fillText('FREERIDE',30,44);g.textAlign='right';g.font='600 38px "Barlow Condensed",Barlow,Arial,sans-serif';g.fillText('TRAIL MAP',W-30,44);
 g.strokeStyle='#13233a';g.lineWidth=14;g.strokeRect(7,7,W-14,H-14);
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;
 return boardMat=new T.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.1,roughness:.5})
}
// Puts something beside the entrance: the first place free of posts and trees and off the groomed runs.
function beside(k,size,list,draw){
 for(const [v,u] of list){let ok=true;for(let i=-2;i<=2&&ok;i++){const [x,z]=toWorld(k.st,v,u+i*size/4);ok=!solidNear(x,z,.75)&&groomAt(x,z)<.25&&Math.abs(hAt(x,z)-k.st.y)<.7}if(ok){draw(k,v,u);(S.extras??=[]).push([draw.name,k.st,v,u]);return true}}
 return false
}
// Big map on two posts under a small snowy roof, with a lamp. Faces the open side.
function mapBoard(k,v,u){
 const w=3.3,h=2.32,y=1.95;
 for(const s of [-1,1]){k.box(v-.1,.9,u+s*(w/2+.12),.16,5,.16,'#6b4327');k.solid(v-.1,u+s*(w/2+.12),.16,3.2)}
 k.box(v-.08,y,u,.1,h+.16,w+.16,'#4b2d1c');(k.boards??=[]).push({v:v+.0,y,u,w,h,a:PI/2});
 k.box(v+.12,y+h/2+.22,u,.8,.1,w+.7,'#6b4327');k.box(v+.12,y+h/2+.34,u,.76,.16,w+.62,SNOW);k.box(v+.4,y+h/2+.13,u,.1,.06,w*.7,'#ffe6b0',{bin:'glow'});
 (k.lit??=[]).push([v+1.6,u,3.4,.7])
}
// Rack with skis and boards leaning in it, and a bench with snow on the backrest.
function skiRack(k,v,u){
 const c=['#e8542c','#2f80d0','#f2c530','#31b27a','#e9edf0','#8e44ad'];
 for(const s of [-1,1])k.box(v,.5,u+s*1.5,.5,1.4,.1,'#6b4327');k.box(v-.12,1.02,u,.1,.1,3.1,'#6b4327');k.box(v+.14,.35,u,.1,.1,3.1,'#6b4327');k.box(v-.12,1.1,u,.12,.07,3,SNOW);
 for(let i=0;i<9;i++){if((i*7+Math.round(k.st.x))%5===0)continue;const z=u-1.3+i*.325,b=i%4===3;k.box(v-.02,.92,z,b?.05:.04,b?1.5:1.78,b?.27:.085,c[(i*5+Math.round(k.st.z))%6*1||0]||c[0],{rz:.12});if(!b)k.box(v+.03,.92,z+.1,.04,1.78,.085,c[(i*5+Math.round(Math.abs(k.st.z)))%6],{rz:.12})}
 k.wall(v,u,.6,3.2,1.5)
}
function bench(k,v,u){
 for(const s of [-1,1])k.box(v,.1,u+s*.75,.5,.85,.1,'#39434b');for(let i=0;i<3;i++)k.box(v-.17+i*.17,.52,u,.14,.06,2,'#a86d3a');for(const y of [.78,.95])k.box(v-.27,y,u,.05,.12,2,'#a86d3a');k.box(v-.27,1.04,u,.09,.07,1.96,SNOW);k.wall(v,u,.6,2,.9)
}
// ---------- the lift machine ----------
// Level rail with tyres above both lanes, turning wheel at the end, drive unit, columns in the middle.
function machine(k,{post='twin',body='#39505c',rail='#8d979e',cap=null,wheel=true}={}){
 const st=k.st,H=st.H,u1=S.REACH+.4,y=H+.36;
 for(const s of [-1,1]){
  k.box(s*2.5,y,u1/2,.3,.3,u1,rail,{bin:'metal'});
  k.box(s*2.5+s*.42,y+.34,u1/2,.1,.16,u1,body,{bin:'metal'});
  for(let u=.6;u<u1;u+=MOBILE?1.6:.82)k.cyl(s*2.5+s*.2,y+.36,u,.21,.21,.15,'#1d2226',{rz:PI/2,seg:10});
  k.beam([s*2.5,y,u1],[s*2.5,y+.5,u1+1],.34,.12,body,'metal')
 }
 if(wheel)k.add(new T.TorusGeometry(2.5,.16,6,MOBILE?10:20,PI),rail,M4(0,y,0,1,1,1,0,-PI/2),'metal');
 k.box(0,y+.5,u1/2-.6,.75,.5,u1+1,DARK,{bin:'metal'});
 for(const u of [.6,4,7.4,u1-.2])k.box(0,y+.34,u,5.5,.2,.26,DARK,{bin:'metal'});
 k.box(0,y+1.15,3.1,1.9,.8,3.2,body,{bin:'metal'});k.cyl(0,y+1.65,2.3,.42,.42,.3,'#c9d0d5',{});k.cyl(0,y+1.15,5.2,.3,.3,1.1,'#c9a227',{rx:PI/2});
 if(post==='single'){k.cyl(0,(H+.4-5)/2,4.1,.62,.5,H+5.4,STEEL);k.cyl(0,.1,4.1,1.05,.95,.7,CONC,{bin:'solid'});k.beam([0,H-1.3,4.1],[0,y+.2,.9],.4,.34,STEEL,'metal');k.beam([0,H-1.3,4.1],[0,y+.2,8.6],.4,.34,STEEL,'metal');k.solid(0,4.1,.8,H)}
 else if(post==='vee'){k.vee(0,5.2,[[0,y,1.6],[0,y,9]],{r:.26,c:STEEL,foot:.4})}
 else if(post==='fin'){k.box(0,(H+.4-5)/2,4.6,.5,H+5.4,3.4,CONC);k.wall(0,4.6,.55,3.5,H)}
 else for(const u of [3,8.8]){k.cyl(0,(H+.4-5)/2,u,.36,.32,H+5.4,STEEL);k.cyl(0,.1,u,.66,.6,.6,CONC,{bin:'solid'});k.solid(0,u,.45,H)}
 // Rubber mat with a yellow line where the seats come round.
 mat(k.st,1.25,-2,10);k.box(2.5,.012,4,2.5,.03,12,'#333b41');k.box(3.86,.02,4,.14,.03,12,'#f2c230');
 if(wheel){const w=new T.Mesh(LIFT_WHEEL,MAT_STEEL),[x,z]=toWorld(st,0,0);w.position.set(x,st.y+H,z);w.castShadow=true;scene.add(w);detailRanges.push([w,MOBILE?500:900]);
  liftWheels.push({wheel:w,x,z,dir:(st.L.kind==='tow'?1.1:1.7)*(st.top?1:-1)*st.hand})}
}
// The rubber mats lie on the snow: whoever stands on one stands that much higher (since 1.8.63, Powder.road). hw: half its width.
S.mats=[];
const mat=(st,hw,u0,u1)=>S.mats.push({st,hw,u0,u1});
S.matAt=(x,z)=>{for(const {st,hw,u0,u1} of S.mats){const a=x-st.x,b=z-st.z;if(a>16||a<-16||b>16||b<-16)continue;const u=a*st.ux+b*st.uz;if(u>u0&&u<u1&&Math.abs(a*st.vx+b*st.vz-2.5)<hw)return Math.max(0,st.y+.027-hAt(x,z))}return 0};
// Railing along the closed side, so nobody skis into the returning chairs.
function railing(k,v,u0,u1,c='#d9a928'){
 const n=Math.max(1,Math.round((u1-u0)/2.2));
 for(let i=0;i<=n;i++)k.cyl(v,.45,lerp(u0,u1,i/n),.045,.045,1.5,c,{seg:6});
 for(const y of [.6,1.12])k.rod([v,y,u0],[v,y,u1],.035,c,'metal',6);
 k.wall(v,(u0+u1)/2,.12,u1-u0,1.2)
}
// Illuminated pillar beside the entrance, arrow pointing in.
function totem(k,v,u,label,c){
 k.box(v,1.55,u,.5,3.5,.34,DARK);k.box(v+.26,1.55,u,.03,3.1,.1,'#62ffb6',{bin:'glow'});k.solid(v,u,.34,3.3);
 k.box(v,3.36,u,.62,.16,.46,c)
}

// ---------- annex buildings ----------
// walls: corr (corrugated steel), slat (timber strips), panel (large sheets), conc, stone, glass, box (container)
// win: ribbon, tall, slits, full, port (round), none. roof: flat, mono (rises to the open side), curve, deck, none
function annex(k,{v0,v1,u0,u1,h=4,y0=0,walls='corr',c='#4a5258',c2,win='ribbon',roof='flat',rc='#39434b',over=.5,snow=true,lit=.35,hit=true,door=true}){
 const cv=(v0+v1)/2,cu=(u0+u1)/2,w=v1-v0,d=u1-u0,deep=y0>0?0:6;c2=c2||c;
 const inset=walls==='glass'?.06:0;
 if(walls!=='glass')k.box(cv,y0+(h-deep)/2,cu,w,h+deep,d,c);
 else{k.box(cv,y0+.12-deep/2,cu,w,.35+deep,d,CONC);k.box(cv,y0+h/2,cu,w-.08,h-.3,d-.08,'#ffffff',{bin:'glass'});k.box(cv,y0+h*.5,cu,w*.4,h-.2,d*.4,c2);k.box(cv,y0+h-.16,cu,w-.3,.06,d-.3,'#ffe9bd',{bin:'glow'})}
 if(hit&&!(y0>3))k.wall(cv,cu,w,d,y0+h+.3);
 const faces=[[v0,u1,v1,u1,0,1],[v1,u0,v0,u0,0,-1],[v1,u1,v1,u0,1,0],[v0,u0,v0,u1,-1,0]];
 faces.forEach(([a,b,e,f,nv,nu],fi)=>{
  const L=Math.hypot(e-a,f-b),ev=(e-a)/L,eu=(f-b)/L,ry=Math.atan2(-eu,ev);
  const put=(t,y,ww,hh,dd,col,bin='solid',out=0)=>k.box(a+ev*t+nv*(dd/2+out),y0+y,b+eu*t+nu*(dd/2+out),ww,hh,dd,col,{ry,bin});
  if(walls==='corr')for(let t=.22;t<L;t+=MOBILE?1.1:.44)put(t,(h-1)/2,.2,h+1,.07,c2);
  if(walls==='slat')for(let y=.2;y<h;y+=MOBILE?.9:.36)put(L/2,y,L+.1,.22,.08,(Math.round(y*10)%3)?c:c2);
  if(walls==='panel'){const n=Math.max(1,Math.round(L/2.4));for(let i=0;i<n;i++)for(const [y,q] of [[h*.24,h*.46],[h*.74,h*.48]])put((i+.5)*L/n,y,L/n-.09,q,.07,i%3?c:c2)}
  if(walls==='stone'){for(let y=.1,r=0;y<h;y+=.62,r++)for(let t=r%2*.6+.35;t<L-.2;t+=1.25){const s=.5+.5*Math.sin(t*13.7+y*7.1+fi);put(t,y+.25,1.08+.12*s,.52,.06+.1*s,s>.62?c2:c)}}
  if(walls==='conc'){for(let t=2.4;t<L-.6;t+=2.4)put(t,h/2,.05,h,.02,'#77787a');put(L/2,h*.5,L,.05,.02,'#77787a')}
  if(walls==='glass'){const n=Math.max(2,Math.round(L/1.7));for(let i=0;i<=n;i++)put(i*L/n,h/2,.1,h,.1,c,'metal',-.08);for(const y of [.28,h*.5,h-.14])put(L/2,y,L,.12,.12,c,'metal',-.08)}
  if(walls==='box'){for(const y of [.1,h-.1])put(L/2,y,L+.1,.2,.1,c2);for(const t of [.1,L-.1])put(t,h/2,.2,h,.1,c2);for(let t=.5;t<L-.3;t+=.42)put(t,h/2,.2,h-.4,.05,c)}
  const pane=(t,y,ww,hh,i)=>{const warm=((i*7+fi*3+Math.round(k.st.x))%10)/10<lit;put(t,y,ww,hh,.05,warm?'#ffffff':i%2?'#2c4654':'#35505e',warm?'warm':'pane',walls==='slat'||walls==='corr'||walls==='panel'?.05:.02)};
  if(win==='ribbon'){const n=Math.max(1,Math.round((L-.8)/1.5)),q=(L-.8)/n;put(L/2,h*.7,L-.5,h*.27+.24,.06,'#1d252b');for(let i=0;i<n;i++)pane(.4+q*(i+.5),h*.7,q-.1,h*.27,i)}
  if(win==='tall'){const n=Math.max(1,Math.round(L/2.3)),q=L/n;for(let i=0;i<n;i++){put(q*(i+.5),h*.53,1.16,h*.74+.16,.06,'#1d252b');pane(q*(i+.5),h*.53,1,h*.74,i)}}
  if(win==='slits'){const n=Math.max(2,Math.round(L/1.3)),q=L/n;for(let i=0;i<n;i++)pane(q*(i+.5),h*.62,.2,h*.5,i)}
  if(win==='full'){const n=Math.max(1,Math.round(L/1.9)),q=(L-.3)/n;for(let i=0;i<n;i++){pane(.15+q*(i+.5),h*.28,q-.12,h*.42,i);pane(.15+q*(i+.5),h*.73,q-.12,h*.42,i+3)}}
  if(win==='port'){const n=Math.max(1,Math.round(L/2.2)),q=L/n;for(let i=0;i<n;i++)k.bins[(i+fi)%3?'pane':'warm'].push([new T.CylinderGeometry(.62,.62,.12,16),(i+fi)%3?'#35505e':'#ffffff',M4(a+ev*q*(i+.5)+nv*.07,y0+h*.58,b+eu*q*(i+.5)+nu*.07,1,1,1,ry,PI/2)]),k.add(new T.TorusGeometry(.66,.08,6,16),c2,M4(a+ev*q*(i+.5)+nv*.1,y0+h*.58,b+eu*q*(i+.5)+nu*.1,1,1,1,ry))}
  if(door&&!y0&&fi===2&&L>2.6&&win!=='full'&&walls!=='glass'){put(L*.2+.4,1.05,1.1,2.2,.1,'#222b31','solid',.04);put(L*.2+.8,1.05,.06,.3,.06,'#c9d0d5','metal',.13)}
 });
 const R=k.rect(v0-over,v1+over,u0-over,u1+over),top=y0+h;
 if(roof==='flat'){k.sheet({map:R,fn:()=>top,th:.32,top:rc,under:DARK,edge:rc});if(snow)k.sheet({map:k.rect(v0-over+.12,v1+over-.12,u0-over+.12,u1+over-.12),fn:()=>top+.32,th:.34,top:SNOW,under:SNOW});const e=v1+over-.03;Houses.icicles(k.bins.solid,[e,top+.02,u0-over+.2],[e,top+.02,u1+over-.2],u0+v0*.3,.3)}
 if(roof==='mono'){const fn=v=>top+.1+(v-v0+over)*.16;k.sheet({map:R,fn,th:.28,top:rc,under:DARK,edge:rc});for(const u of [u0+.1,u1-.1])k.beam([v0,top+.05,u],[v1,top+(v1-v0)*.08,u],.16,(v1-v0)*.16,c2);if(snow)k.sheet({map:k.rect(v0-over+.2,v1+over-.2,u0-over+.2,u1+over-.2),fn:v=>fn(v)+.28,th:.2,top:SNOW,under:SNOW})}
 if(roof==='curve'){const fn=(v)=>top+(w*.2)*Math.sin(PI*clamp((v-v0+over)/(w+2*over),0,1));k.sheet({map:R,fn,np:12,th:.24,top:rc,under:DARK,edge:rc});for(const u of [u0+.06,u1-.06])for(let i=0;i<10;i++){const v=lerp(v0,v1,(i+.5)/10);k.box(v,top+(fn(v)-top)/2,u,w/10,fn(v)-top,.12,c2)}if(snow)k.sheet({map:k.rect(v0+w*.12,v1-w*.12,u0-over+.2,u1+over-.2),fn:v=>fn(v)+.24,np:8,th:.16,top:SNOW,under:SNOW})}
 if(roof==='deck'){k.sheet({map:R,fn:()=>top,th:.3,top:'#8a5a36',under:DARK,edge:rc});const r=[[v0-.2,u0-.2],[v1+.2,u0-.2],[v1+.2,u1+.2],[v0-.2,u1+.2]];r.forEach((p,i)=>{const q=r[(i+1)%4];for(const y of [.55,1.05])k.rod([p[0],top+.3+y,p[1]],[q[0],top+.3+y,q[1]],.035,'#c9d0d5','metal',6);k.box((p[0]+q[0])/2,top+.82,(p[1]+q[1])/2,Math.abs(p[0]-q[0])||.04,.8,Math.abs(p[1]-q[1])||.04,'#fff',{bin:'glass'})})}
}
// Glazed booth for the lift attendant.
function booth(k,v,u,c='#39505c',h=2.6){
 k.box(v,-1.1,u,2.1,3.9,2.1,c);k.box(v,1.62,u,2.16,1.15,2.16,'#31505f',{bin:'pane'});
 for(const a of [-1,1])for(const b of [-1,1])k.box(v+a*1.05,1.4,u+b*1.05,.12,h,.12,DARK);
 k.box(v,h+.12,u,2.7,.22,2.7,DARK);k.box(v,h+.3,u,2.5,.16,2.5,SNOW);k.wall(v,u,2.2,2.2,h+.3)
}

// ---------- roofs ----------
// Each returns the height function of its underside, so columns and signs can meet it.
const R={
 // Huge tapered slab that rises toward the line, edges faced with light panels (after the Zugspitze cable car).
 wing(k,{v0=-9,v1=10,u0=-9,u1=13,h=6.6,up=.26,side=0,th=1.15,narrow=.2,top='#8f999f',under='#2a3238',edge='#b9c1c6',snow=true}){
  const fn=(v,u)=>h+(u-u0)*up+v*side,map=(p,q)=>{const u=lerp(u0,u1,q),m=(v0+v1)/2,s=1-narrow*(1-q);return [m+(lerp(v0,v1,p)-m)*s,u]};
  k.sheet({map,fn,th,top,under,edge});
  // Panel joints along the fascia and a grid of lamps below.
  for(let i=1;i<12;i++)for(const q of [0,1]){const [v,u]=map(i/12,q);k.box(v,fn(v,u)+th/2,u+(q?.03:-.03),.06,th,.06,DARK)}
  for(let i=1;i<10;i++)for(const p of [0,1]){const [v,u]=map(p,i/10);k.box(v+(p?.03:-.03),fn(v,u)+th/2,u,.06,th,.06,DARK)}
  for(let i=1;i<5;i++)for(let j=1;j<5;j++){const [v,u]=map(i/5,j/5);k.box(v,fn(v,u)-.03,u,.34,.06,.34,'#ffe6b0',{bin:'glow'})}
  for(let i=1;i<6;i++){const a=map(i/6,.02),b=map(i/6,.98);k.beam([a[0],fn(...a)-.16,a[1]],[b[0],fn(...b)-.16,b[1]],.2,.34,'#454f56','metal')}
  if(snow)k.sheet({map:(p,q)=>map(lerp(.04,.96,p),lerp(.03,.8,q)),fn:(v,u)=>fn(v,u)+th,th:.22,top:SNOW,under:SNOW});
  return fn
 },
 // Long ribbed hood over the machine, low at the closed side and open at the other (second reference photo).
 hood(k,{u0=-5,u1=12.5,w=5,h,c='#39424a',rib='#59646c',band='#d7dde1'}){
  const H=h??k.st.H+1.1,fn=v=>H+1.9*Math.sqrt(Math.max(0,1-(v/w)**2));
  k.sheet({map:k.rect(-w,w,u0,u1),fn,np:16,nq:1,th:.16,top:c,under:'#242b30',edge:band});
  for(let u=u0;u<=u1+.01;u+=(u1-u0)/14)for(let i=0;i<10;i++){const a=lerp(-w,w,i/10),b=lerp(-w,w,(i+1)/10);k.beam([a,fn(a)+.18,u],[b,fn(b)+.18,u],.12,.1,rib,'metal')}
  for(let i=0;i<9;i++){const v=lerp(-w,w,(i+.5)/9);k.box(v,(H-.1+fn(v))/2,u0+.12,w*2/9+.02,fn(v)-H+.2,.14,c)}
  k.sheet({map:k.rect(-w*.62,w*.62,u0+.3,u1-.5),fn:v=>fn(v)+.2,np:8,th:.16,top:SNOW,under:SNOW});
  return fn
 },
 // Glazed vault on round arches.
 vault(k,{v0=-6.5,v1=8,u0=-7,u1=12,spring=2.4,rise=5.4,c='#eef1f3',ribs=7,glass=true,skin='#cfd6da',cover=.5}){
  const m=(v0+v1)/2,r=(v1-v0)/2,fn=v=>spring+rise*Math.sqrt(Math.max(0,1-((v-m)/r)**2));
  for(let i=0;i<ribs;i++){const u=lerp(u0,u1,i/(ribs-1));let last=null;for(let a=0;a<=16;a++){const t=PI*a/16,p=[m-r*Math.cos(t),spring+rise*Math.sin(t),u];if(last)k.beam(last,p,.2,.34,c,'metal');last=p}
   for(const s of [v0,v1]){if(s>0&&u>-2&&u<9.5)continue;k.beam([s,-3,u],[s,spring,u],.24,.34,c,'metal');k.solid(s,u,.3,5)}}
  // On the open side a deep beam carries the arches over the entrance.
  k.beam([v1,spring+.1,u0],[v1,spring+.1,u1],.4,.5,c,'metal');
  for(const t of [.22,.5,.78]){const v=m-r*Math.cos(PI*t);k.beam([v,fn(v),u0],[v,fn(v),u1],.12,.16,c,'metal')}
  const cut=lerp(v0,v1,cover);
  k.sheet({map:k.rect(v0+.02,cut,u0,u1),fn:v=>fn(v)+.2,np:10,th:.12,top:skin,under:'#51606a',edge:skin});
  k.sheet({map:k.rect(cut,v1-.02,u0,u1),fn:v=>fn(v)+.2,np:10,th:.05,top:'#ffffff',under:'#ffffff',bin:glass?'glass':'solid'});
  return fn
 },
 // Two planes that meet in a valley, carried by branching columns.
 butterfly(k,{v0=-8.5,v1=10.5,u0=-6,u1=12.5,h=5.8,tilt=.34,m=-.5,th=.42,top='#e8ecef',under='#b7793f',edge='#4b555c',sway=0}){
  const fn=(v,u)=>h+Math.abs(v-m)*tilt+(u-u0)*sway;
  for(const [a,b] of [[v0,m],[m,v1]]){k.sheet({map:k.rect(a,b,u0,u1),fn,np:1,nq:1,th,top,under,edge});
   for(let u=u0+.7;u<u1;u+=1.5)k.beam([a,fn(a,u)-.13,u],[b,fn(b,u)-.13,u],.14,.26,'#9a6230')}
  k.sheet({map:k.rect(m-3,m+3,u0+.3,u1-.3),fn:(v,u)=>fn(v,u)+th,np:2,th:.2,top:SNOW,under:SNOW});
  return fn
 },
 // Single pitch on glulam beams.
 shed(k,{v0=-8,v1=10.5,u0=-7,u1=12.5,h=5.6,rise=.2,along=0,th=.36,top='#4a555d',under='#a86d3a',edge='#8d979e',beams=6,beam='#9a6230',snow=.8}){
  const fn=(v,u)=>h+(v-v0)*rise+(u-u0)*along;
  k.sheet({map:k.rect(v0,v1,u0,u1),fn,th,top,under,edge});
  for(let i=0;i<beams;i++){const u=lerp(u0+.6,u1-.6,i/(beams-1));k.beam([v0+.2,fn(v0,u)-.32,u],[v1-.2,fn(v1,u)-.32,u],.26,.62,beam)}
  if(snow)k.sheet({map:k.rect(v0+.3,lerp(v0,v1,snow),u0+.3,u1-.3),fn:(v,u)=>fn(v,u)+th,th:.24,top:SNOW,under:SNOW});
  return fn
 },
 // Row of steep north lights.
 saw(k,{v0=-7.5,v1=9.5,u0=-7,u1=12.5,h=5.7,n=4,rise=1.7,top='#7d3b34',under='#3a4248',edge='#d7dde1'}){
  const d=(u1-u0)/n,fn=(v,u)=>h+rise*(clamp((u-u0)/d,0,n-1e-4)%1);
  for(let i=0;i<n;i++){const a=u0+i*d,b=a+d;
   k.sheet({map:k.rect(v0,v1,a,b),fn:(v,u)=>h+rise*(u-a)/d,th:.24,top,under,edge});
   k.box((v0+v1)/2,h+rise/2,b-.04,v1-v0-.2,rise-.1,.06,'#5f8797',{bin:'pane'});
   for(let j=0;j<=6;j++)k.box(lerp(v0+.1,v1-.1,j/6),h+rise/2,b,.12,rise,.14,edge);
   k.sheet({map:k.rect(v0+.2,v1-.2,a+.2,b-d*.35),fn:(v,u)=>h+.24+rise*(u-a)/d,th:.2,top:SNOW,under:SNOW})}
  k.box(v1,h-.2,(u0+u1)/2,.35,.5,u1-u0,edge);k.box(v0,h-.2,(u0+u1)/2,.35,.5,u1-u0,edge);
  return fn
 },
 // Folded plates. pts: rows of heights over a v × u grid.
 fold(k,{vs,us,hs,top='#c7824f',under='#4b5a64',edge,th=.22,glass=false,flat=true}){
  const pick=(a,x)=>{let i=0;while(i<a.length-2&&x>a[i+1])i++;return [i,clamp((x-a[i])/(a[i+1]-a[i]),0,1)]};
  const fn=(v,u)=>{const [i,p]=pick(vs,v),[j,q]=pick(us,u),a=hs[i][j],b=hs[i][j+1],c=hs[i+1][j],d=hs[i+1][j+1];
   return p+q<1?a+(c-a)*p+(b-a)*q:d+(b-d)*(1-p)+(c-d)*(1-q)};
  const np=vs.length-1,nq=us.length-1;
  k.sheet({map:(p,q)=>[vs[Math.round(p*np)],us[Math.round(q*nq)]],fn,np,nq,th,top:typeof top==='string'?top:top,under,edge,flat,bin:glass?'glass':'metal'});
  for(let i=0;i<=np;i++)for(let j=0;j<=nq;j++){const a=[vs[i],hs[i][j]+th*.5,us[j]];
   if(i<np)k.rod(a,[vs[i+1],hs[i+1][j]+th*.5,us[j]],.1,edge||DARK,'metal',5);if(j<nq)k.rod(a,[vs[i],hs[i][j+1]+th*.5,us[j+1]],.1,edge||DARK,'metal',5);
   if(i<np&&j<nq)k.rod([vs[i+1],hs[i+1][j]+th*.5,us[j]],[vs[i],hs[i][j+1]+th*.5,us[j+1]],.07,edge||DARK,'metal',5)}
  return fn
 },
 // Round or oval disc with a bright ring.
 disc(k,{v=1,u=2.5,rv=10.5,ru=11,h=6.1,dome=1.1,th=.5,top='#f1f3f4',under='#dfe3e5',edge='#c43b2e',tilt=0}){
  const fn=(a,b)=>h+dome*Math.max(0,1-((a-v)/rv)**2-((b-u)/ru)**2)+(b-u)*tilt,
  polar=(r0,r1)=>(p,q)=>{const r=lerp(r0,r1,p),t=q*TAU;return [v+Math.cos(t)*r*rv,u+Math.sin(t)*r*ru]};
  const seg=MOBILE?22:40;
  k.sheet({map:polar(.001,1),fn,np:4,nq:seg,th,top,under,edge});
  let last=null;for(let i=0;i<=seg;i++){const t=i/seg*TAU,p=[v+Math.cos(t)*rv*1.004,fn(v+Math.cos(t)*rv,u+Math.sin(t)*ru)+th/2,u+Math.sin(t)*ru*1.004];if(last){k.beam(last,p,.14,th+.16,edge,'metal')}last=p}
  last=null;for(let i=0;i<=seg;i++){const t=i/seg*TAU,a=v+Math.cos(t)*rv*.62,b=u+Math.sin(t)*ru*.62,p=[a,fn(a,b)-.06,b];if(last)k.beam(last,p,.2,.06,'#fff0c8','glow');last=p}
  k.sheet({map:polar(.001,.8),fn:(a,b)=>fn(a,b)+th,np:3,nq:seg,th:.2,top:SNOW,under:SNOW});
  return fn
 },
 // Rolling wave.
 wave(k,{v0=-8,v1=10.5,u0=-7,u1=13,h=6.1,a=.9,n=1.35,phase=0,lean=.05,th=.32,top='#1f8a86',under='#a86d3a',edge='#e9eef1',across=false}){
  const fn=(v,u)=>h+(across?v:u)*lean+a*Math.sin((across?(v-v0)/(v1-v0):(u-u0)/(u1-u0))*n*TAU+phase);
  k.sheet({map:k.rect(v0,v1,u0,u1),fn,np:across?24:1,nq:across?1:24,th,top,under,edge});
  if(across)for(let i=0;i<5;i++){const u=lerp(u0+.8,u1-.8,i/4);for(let j=0;j<18;j++){const p=lerp(v0,v1,j/18),q=lerp(v0,v1,(j+1)/18);k.beam([p,fn(p,u)-.16,u],[q,fn(q,u)-.16,u],.2,.34,'#9a6230')}}
  else for(const v of [v0+.5,-4.6,0,4.8,v1-.5])for(let j=0;j<18;j++){const p=lerp(u0,u1,j/18),q=lerp(u0,u1,(j+1)/18);k.beam([v,fn(v,p)-.16,p],[v,fn(v,q)-.16,q],.2,.34,'#9a6230')}
  return fn
 },
 // Row of black portal frames with glass between them.
 portals(k,{v0=-6.5,v1=9.5,u0=-7,u1=12.5,h=6,n=7,c='#20272c',lean=0,peak=0,glass=.55}){
  const fn=(v,u)=>h+peak*(1-Math.abs((v-(v0+v1)/2)/((v1-v0)/2)))+(u-u0)*lean;
  for(let i=0;i<n;i++){const u=lerp(u0,u1,i/(n-1)),m=(v0+v1)/2,free=u>-1.5&&u<9.5;
   k.beam([v0,-4,u],[v0,fn(v0,u)+.2,u],.34,.5,c);k.solid(v0,u,.34,6);
   if(!free){k.beam([v1,-4,u],[v1,fn(v1,u)+.2,u],.34,.5,c);k.solid(v1,u,.34,6)}
   k.beam([v0,fn(v0,u),u],[m,fn(m,u),u],.34,.5,c);k.beam([m,fn(m,u),u],[v1,fn(v1,u),u],.34,.5,c)}
  for(const v of [v0,v1])k.beam([v,fn(v,u0),u0],[v,fn(v,u1),u1],.3,.42,c);
  const m=(v0+v1)/2;
  k.sheet({map:k.rect(v0,v1,u0,u1),fn:(v,u)=>fn(v,u)+.28,np:2,th:.06,top:'#fff',under:'#fff',bin:'glass'});
  if(glass)k.sheet({map:k.rect(v0,lerp(v0,v1,glass),u0,u1),fn:(v,u)=>fn(v,u)+.36,np:2,th:.2,top:SNOW,under:'#4a555c'});
  k.box(v0,h/2,(u0+u1)/2,.06,h-.4,u1-u0,'#fff',{bin:'glass'});k.wall(v0,(u0+u1)/2,.3,u1-u0,4);
  return fn
 },
 // Stretched membrane: high points at the masts, low corners tied down.
 sail(k,{v0=-8.5,v1=11,u0=-7.5,u1=13,h=4.9,rise=4.2,c='#fbfbf8',masts=[[0,-3.6],[0,12]],mc='#c43b2e'}){
  const fn=(v,u)=>{let y=0;for(const [a,b] of masts)y=Math.max(y,Math.exp(-Math.hypot((v-a)/5.2,(u-b)/6.2)));const c=Math.abs((v-(v0+v1)/2)/((v1-v0)/2))*Math.abs((u-(u0+u1)/2)/((u1-u0)/2));return h+rise*y-1.1*c**3};
  const map=(p,q)=>{const a=p*2-1,b=q*2-1,m=(v0+v1)/2,n=(u0+u1)/2;return [m+(v1-v0)/2*a*(1-.16*(1-b*b)),n+(u1-u0)/2*b*(1-.1*(1-a*a))]};
  k.sheet({map,fn,np:18,nq:18,th:.07,top:c,under:'#e9e6dc',edge:c});
  for(const [v,u] of masts){const y=fn(v,u);k.cyl(v,y/2-1.5,u,.24,.16,y+4.6,mc);k.solid(v,u,.36,6);k.cyl(v,y+.5,u,.5,.1,.7,mc)}
  for(const [p,q] of [[0,0],[0,1],[1,0],[1,1]]){const [v,u]=map(p,q),o=p?1.8:-1.8,e=q?1.8:-1.8;k.rod([v,fn(v,u),u],[v+o,-.4,u+e],.04,'#c9d0d5','metal',5);k.cyl(v+o,0,u+e,.3,.24,.7,CONC,{bin:'solid'});k.solid(v+o,u+e,.3,1)}
  return fn
 },
 // Quarter sphere, open to the line and to the side.
 shell(k,{v=0,u=1.5,r=10.5,h=8.4,top='#e7e1d3',rib='#8a5a36',under='#b98350'}){
  const fn=(a,b)=>{const d=((a-v)/r)**2+((b-u)/(r*1.12))**2;return Math.max(.2,h*Math.sqrt(Math.max(0,1-d)))};
  const a0=PI*.52,a1=PI*1.5,map=(p,q)=>{const t=lerp(a0,a1,q),e=Math.sin(p*PI/2);return [v+Math.cos(t)*r*e,u+Math.sin(t)*r*1.12*e]};
  k.sheet({map,fn,np:9,nq:22,th:.2,top,under,edge:rib});
  for(let i=0;i<=8;i++){let last=null;for(let j=0;j<=9;j++){const [a,b]=map(j/9,i/8),y=fn(a,b),q=[a,y+.22,b];if(last)k.beam(last,q,.2,.24,rib);last=q}}
  k.sheet({map:(p,q)=>map(lerp(.02,.6,p),lerp(.06,.94,q)),fn:(a,b)=>fn(a,b)+.2,np:6,nq:20,th:.18,top:SNOW,under:SNOW});
  for(let i=0;i<9;i++){const [a,b]=map(1,(i+.5)/9);if(a<-3.6||b<-5)k.solid(a,b,1.2,3)}
  lateSolid(()=>{
   for(let i=0;i<9;i++){const [a,b]=map(1,(i+.5)/9),[x,z]=toWorld(k.st,a,b);for(const o of [...(COLB.get(ckey(Math.floor(x/CBS),Math.floor(z/CBS)))||[])])if(o.r===1.2&&Math.hypot(o.x-x,o.z-z)<.01)remCol(o)}
   for(let i=0;i<24;i++){const [a,b]=map(1,i/24),[c,d]=map(1,(i+1)/24),p=toWorld(k.st,a,b),q=toWorld(k.st,c,d);addRect((p[0]+q[0])/2,(p[1]+q[1])/2,.22,Math.hypot(q[0]-p[0],q[1]-p[1])/2+.05,Math.atan2(q[0]-p[0],q[1]-p[1]),k.st.y+3,.1)}});
  return fn
 },
 // Timber lamellas with gaps of sky between them.
 pergola(k,{v0=-7.5,v1=10.5,u0=-6.5,u1=12.5,h=5.6,rise=.1,gap=.82,c='#b0733d',c2='#8a5529',twist=0}){
  const fn=(v,u)=>h+(v-v0)*rise;
  for(let u=u0;u<=u1;u+=MOBILE?1.64:gap){const t=twist*(u-u0);k.beam([v0+Math.abs(t)*.2,fn(v0)+.3+t*.05,u],[v1-Math.abs(t)*.2,fn(v1)+.3+t*.09,u],.12,.52,Math.round(u*10)%2?c:c2)}
  for(const v of [v0+1,-4.6,4.8,v1-1])k.beam([v,fn(v)-.05,u0-.3],[v,fn(v)-.05,u1+.3],.26,.44,c2);
  k.sheet({map:k.rect(v0+.4,3.8,u0+.2,u1-.2),fn:v=>fn(v)+.6,th:.05,top:'#fff',under:'#fff',bin:'glass'});
  return fn
 },
 // Fan of fins from one point, like the rays of a low sun.
 fan(k,{v=-7,u=-6,r=20,a0=.02,a1=1.5,n=11,h=5.2,rise=.17,c='#f0b323',under='#5a3b22'}){
  const fn=(a,b)=>h+Math.hypot(a-v,b-u)*rise,map=(p,q)=>{const t=lerp(a0,a1,q),e=r*lerp(.05,1,p)*(1+.05*(Math.floor(q*n)%2));return [v+Math.sin(t)*e,u+Math.cos(t)*e]};
  k.sheet({map,fn,np:1,nq:n*2,th:.24,top:'#f6e6bd',under,edge:c});
  for(let i=0;i<=n;i++){const a=map(0,i/n),b=map(1.0,i/n);k.beam([a[0],fn(...a)+.34,a[1]],[b[0],fn(...b)+.34,b[1]],.2,.7,c)}
  return fn
 },
 // Steel lattice girders with a skin hung below.
 truss(k,{v0=-6.5,v1=9.5,u0=-7,u1=13,h=5.9,d=1.5,c='#d9dee2',skin='#2f3c45',lean=0}){
  const fn=(v,u)=>h+(u-u0)*lean,n=8;
  for(const v of [v0,(v0+v1)/2,v1]){k.rod([v,fn(v,u0)+.3,u0],[v,fn(v,u1)+.3,u1],.13,c);k.rod([v,fn(v,u0)+d,u0],[v,fn(v,u1)+d,u1],.13,c);
   for(let i=0;i<n;i++){const a=lerp(u0,u1,i/n),b=lerp(u0,u1,(i+1)/n),m=(a+b)/2;k.rod([v,fn(v,a)+.3,a],[v,fn(v,m)+d,m],.07,c);k.rod([v,fn(v,m)+d,m],[v,fn(v,b)+.3,b],.07,c)}}
  for(let i=0;i<=n;i+=2){const u=lerp(u0,u1,i/n);k.rod([v0,fn(v0,u)+d,u],[v1,fn(v1,u)+d,u],.1,c)}
  k.sheet({map:k.rect(v0-.4,v1+.4,u0,u1),fn,th:.16,top:'#7c878e',under:skin,edge:c});
  for(let i=1;i<6;i++)k.box((v0+v1)/2,fn(0,lerp(u0,u1,i/6))-.03,lerp(u0,u1,i/6),v1-v0-3,.05,.16,'#fff2cf',{bin:'glow'});
  return fn
 },
 // Level slab under a thick quilt of snow.
 slab(k,{v0=-8.5,v1=10,u0=-8,u1=12,h=5.2,th=.6,c='#8f8d87',under='#5b4632',snow=.75,tip=0}){
  const fn=(v,u)=>h+Math.max(0,u)*tip;
  k.sheet({map:k.rect(v0,v1,u0,u1),fn,nq:8,th,top:c,under,edge:c});
  k.sheet({map:(p,q)=>{const a=p*2-1,b=q*2-1;return [lerp(v0+.3,v1-.3,p),lerp(u0+.3,u1-.3,q)]},fn:(v,u)=>fn(v,u)+th,np:1,nq:8,th:snow,top:SNOW,under:SNOW});
  return fn
 }
};

// ---------- 33 designs ----------
// Each entry is [valley, top]. roof(k) returns its height function f, legs are columns that meet it.
const legs=(k,f,list,o={})=>{for(const [v,u] of list)k.post(v,u,f(v,u)+.05,o)};
const tree=(k,f,v,u,o={})=>{const y=k.st.H+.4,w=o.w||2.4;k.post(v,u,2.6,{r:.3,c:o.c||'#8a5529',bin:'solid'});for(const [a,b] of [[-w,-w],[-w,w],[w,-w],[w,w]])k.rod([v,2.4,u],[v+a,f(v+a,u+b)-.05,u+b],.14,o.c||'#8a5529','solid')};
const DESIGN={
 'Summit Express':[{ // the dark station of the second photo
   sign:['#1d262c','#ffffff'],annex:[{v0:-15.5,v1:-5.6,u0:-9,u1:6.5,h:4.6,walls:'corr',c:'#4b5359',c2:'#5b646b',win:'ribbon',roof:'mono',rc:'#39424a'}],
   build(k){R.hood(k,{u0:-6,u1:13,w:5.2});machine(k,{post:'single',body:'#5b6770'});k.post(-4.75,-4.6,4.2,{r:.2});k.post(4.75,-4.6,4.2,{r:.2});k.post(-4.75,11.4,4.2,{r:.2});booth(k,6.8,-4.4,'#4b5359')}},
  { // great wing on V columns
   sign:['#b3202c','#ffffff'],annex:[{v0:-8,v1:7,u0:-13,u1:-5.2,h:4,walls:'glass',c:'#2a3238',win:'none',roof:'none',c2:'#3c474e'}],
   build(k){const f=R.wing(k,{v0:-9,v1:10.5,u0:-14.5,u1:13.5,h:5.1,up:.17,side:.02});machine(k);k.vee(-6.2,3,[[-7.4,f(-7.4,-1)+.3,-1],[-7.2,f(-7.2,9)+.3,9]]);k.vee(9.6,-3.4,[[8.6,f(8.6,-7)+.3,-7],[9.2,f(9.2,1.5)+.3,1.5]])}}],
 'Peak Three Lift':[{ // timber butterfly on trees
   sign:['#234b3c','#fff3d6'],annex:[{v0:-7.6,v1:5.6,u0:-12,u1:-5.4,h:4.3,walls:'conc',c:'#a5a49f',win:'tall',roof:'none',door:false}],
   build(k){const f=R.butterfly(k,{v0:-8.8,v1:10.8,u0:-13,u1:12.5,h:5.5,tilt:.22,m:-5.2});machine(k,{body:'#234b3c'});tree(k,f,-6.4,1.5);tree(k,f,-6.4,9.4);tree(k,f,9.2,-3.6);tree(k,f,9.4,11.2,{w:1.3})}},
  { // copper crystal
   sign:['#3a2a21','#ffd9b0'],annex:[{v0:-11.5,v1:-5.6,u0:-6,u1:5,h:3.7,walls:'stone',c:'#8c8780',c2:'#75716b',win:'slits',roof:'flat',rc:'#7c4a2b'}],
   build(k){const f=R.fold(k,{vs:[-5.2,-1.2,3.5,8.6],us:[-6.5,-1.2,4.2,9,13],hs:[[4.2,5.5,4.6,6,5],[6.4,8.2,6.6,8.6,6.4],[5.8,7.3,8.8,7,8.2],[5,6.1,5.5,6.9,6]],top:(x,y,z,n)=>n>.93?'#d8935c':n>.86?'#c27a47':'#a9663a',under:'#5a3a28',edge:'#3a2a21'});machine(k,{post:'vee',body:'#7c4a2b'});legs(k,f,[[-4.9,-5.6],[-4.9,11.8],[7.8,-5.4],[8,12]],{r:.2,c:'#3a2a21'})}}],
 Westgondel:[{ // white vaulted hall
   sign:['#a53417','#ffffff'],annex:[{v0:-14.5,v1:-7.2,u0:-7,u1:9,h:3.9,walls:'panel',c:'#a53417',c2:'#8e2a12',win:'ribbon',roof:'flat',rc:'#e9eef1'}],
   build(k){R.vault(k,{v0:-6.6,v1:9.4,u0:-8,u1:12.5,spring:3,rise:5.2,ribs:8,cover:.42});machine(k,{post:'fin',body:'#a53417'});booth(k,6.2,-5.4,'#a53417')}},
  { // floating disc
   sign:['#f4f6f7','#a53417'],annex:[{v0:-4,v1:4.6,u0:-12.4,u1:-5.8,h:3.8,walls:'glass',c:'#eef1f3',c2:'#c9b393',roof:'none',win:'none'}],
   build(k){const f=R.disc(k,{v:1,u:.8,rv:11,ru:14,h:5.9,dome:1.2});machine(k,{post:'single',body:'#e1e5e8'});for(const [v,u] of [[-6.4,-2],[-6.2,8.2],[9.4,-4.4],[8.8,11]])k.vee(v,u,[[v-1.2,f(v-1.2,u-1),u-1],[v+.6,f(v+.6,u+1.4),u+1.4]],{r:.13,c:'#f4f6f7',foot:.24})}}],
 Kesselbahn:[{ // saw-tooth works
   sign:['#7d3b34','#fff3d6'],annex:[{v0:-13.5,v1:-6,u0:-5,u1:8.5,h:3.6,walls:'corr',c:'#8c4139',c2:'#a1524a',win:'tall',roof:'mono',rc:'#59312c'}],
   build(k){const f=R.saw(k,{v0:-5.4,v1:9.8,u0:-7.5,u1:12.5,h:5.3});machine(k,{body:'#7d3b34'});legs(k,()=>5.2,[[-5,-7],[-5,-1.6],[-5,11.9],[9.4,-7],[9.4,11.9]],{r:.17,c:'#d7dde1',square:true});booth(k,6.4,-5.2,'#7d3b34')}},
  { // bunker dug into the shoulder
   sign:['#4f4c47','#f6ead0'],sit:.5,annex:[{v0:-9.8,v1:6,u0:-13,u1:-5,h:4.2,walls:'stone',c:'#8f8a82',c2:'#79746c',win:'slits',roof:'none',door:false},{v0:-9.8,v1:-5.6,u0:-5,u1:7,h:4.2,walls:'stone',c:'#8f8a82',c2:'#79746c',win:'port',roof:'none',door:false}],
   build(k){R.slab(k,{v0:-10.4,v1:9.4,u0:-13.6,u1:12,h:5.3,c:'#8f8d87'});machine(k,{post:'fin',body:'#6b675f'});k.box(-1.9,4.75,-9,15.6,1.1,7.8,'#79746c');k.box(-7.7,4.75,1,4,1.1,11.8,'#79746c');k.post(8.6,-5,5.3,{r:.35,c:'#8f8a82',square:true});k.post(8.6,11,5.3,{r:.35,c:'#8f8a82',square:true});k.post(-5,11,5.3,{r:.35,c:'#8f8a82',square:true})}}],
 Ostbahn:[{ // tall lean-to of glulam
   sign:['#17444f','#ffefc6'],annex:[{v0:-13.4,v1:-5.8,u0:-8,u1:7.5,h:3.8,walls:'slat',c:'#a86d3a',c2:'#7f4d27',win:'full',roof:'none'}],
   build(k){const f=R.shed(k,{v0:-14.4,v1:10.2,u0:-9,u1:12.5,h:4.1,rise:.13,beams:7,snow:.72});machine(k,{body:'#17444f'});legs(k,f,[[9.3,-7.4],[9.3,-3.8],[9.3,11.6],[-5.2,11.6]],{r:.17,c:'#8a5529',bin:'solid',square:true});for(const u of [-7.4,-3.8,11.6])k.beam([9.3,3,u],[6.2,f(6.2,u)-.6,u],.18,.22,'#8a5529')}},
  { // round hut beside a bare machine
   // since 1.8.40 12 m lower and the Ostgrat station 9 m higher: 41 m of height between two neighbours 60 m apart was a cliff
   sign:['#f4d13d','#17232b'],pad:[-12.5,12,-7,13],y:672,
   build(k){R.hood(k,{u0:-4.6,u1:11.5,w:4.5,c:'#d9a928',rib:'#b98b16',band:'#fff3c9'});machine(k,{post:'single',body:'#d9a928'});
    k.cyl(-8.4,-.8,1,3.4,3.4,8,'#5b6770',{seg:28,bin:'solid'});k.cyl(-8.4,2.5,1,3.46,3.46,1.1,'#33505f',{seg:28,bin:'pane'});for(let i=0;i<14;i++){const t=i/14*TAU;k.box(-8.4+Math.cos(t)*3.48,2.5,1+Math.sin(t)*3.48,.1,1.2,.1,DARK,{ry:-t})}
    k.cyl(-8.4,3.45,1,4.1,4.1,.35,'#d9a928',{seg:28});k.cyl(-8.4,3.95,1,3.9,.5,.8,SNOW,{seg:28,bin:'solid'});k.solid(-8.4,1,3.5,4)}}],
 Nordgratbahn:[{ // black portal frames
   sign:['#20272c','#ffcf5a'],annex:[{v0:-5.6,v1:6,u0:-13.5,u1:-6.4,h:3.7,walls:'panel',c:'#20272c',c2:'#2f383e',win:'full',roof:'flat',rc:'#20272c',lit:.7}],
   build(k){R.portals(k,{v0:-5.6,v1:9.6,u0:-5.6,u1:12.5,h:5.6,n:7});machine(k,{post:'vee',body:'#c9a227'})}},
  { // glass prow against the wind
   sign:['#ffffff','#20272c'],annex:[{v0:-9.4,v1:-5.4,u0:-5,u1:6,h:3.2,walls:'conc',c:'#9c9b96',win:'ribbon',roof:'flat',rc:'#59646c'}],
   build(k){const a=[-5,-9.6],t=[0,9.6,-4.6];for(const [p,q] of [[[-5,-.5,-6],[8.6,-.5,-6]],[[-5,-.5,-6],[-5,-.5,12]]])k.beam(p,q,.5,1.4,CONC);
    const f=R.fold(k,{vs:[-5,.6,9],us:[-6.4,2.4,12.6],hs:[[4.3,6.6,5.2],[9.8,8.2,6.2],[5.6,7,5.6]],top:'#e9eef1',under:'#52606a',edge:'#20272c',th:.18});
    k.sheet({map:(p,q)=>[lerp(-5,9,p),-6.4-.01*q],fn:()=>0,th:.02});k.box(2,2.2,-6.4,13.6,4.2,.08,'#fff',{bin:'glass'});for(let i=0;i<=8;i++)k.box(lerp(-5,9,i/8),2.3,-6.4,.12,4.6,.16,'#20272c');k.wall(2,-6.4,14,.3,4);
    machine(k,{body:'#59646c'});legs(k,f,[[-5,12],[8.6,12]],{r:.18,c:'#20272c'})}}],
 'Park Express':[{ // turquoise wave
   sign:['#f25a2b','#ffffff'],annex:[{v0:-13.6,v1:-6.2,u0:-7,u1:8,h:3.7,walls:'panel',c:'#1f8a86',c2:'#f2b632',win:'port',roof:'curve',rc:'#17615e'}],
   build(k){const f=R.wave(k,{v0:-5.6,v1:10.4,u0:-7.5,u1:13.5,h:5.9,a:.75});machine(k,{post:'vee',body:'#f25a2b'});legs(k,f,[[-5.1,-6.6],[-5.1,12.6],[9.8,-6.6],[9.8,12.6]],{r:.2,c:'#f25a2b'});booth(k,6.6,-5,'#f2b632')}},
  { // painted containers
   sign:['#17232b','#5dffb0'],annex:[{v0:-11.4,v1:-5.4,u0:-4,u1:-1.4,h:2.7,walls:'box',c:'#c43b2e',c2:'#a02c21',win:'none',roof:'none'},{v0:-11.4,v1:-5.4,u0:-1.2,u1:5,h:2.7,walls:'box',c:'#2a6fd0',c2:'#1d55a6',win:'tall',roof:'deck',rc:'#1d55a6'},{v0:-10.4,v1:-4.8,u0:-4.2,u1:-1.2,y0:2.75,h:2.7,walls:'box',c:'#f2b632',c2:'#c98f15',win:'full',roof:'flat',rc:'#c98f15',door:false}],
   build(k){const f=R.truss(k,{v0:-4.6,v1:8.6,u0:-5,u1:12.5,h:5.7,d:1.2,c:'#f25a2b'});machine(k,{post:'single',body:'#2a6fd0'});legs(k,f,[[-4.6,11.6],[8.4,-4.4],[8.4,11.8]],{r:.2,c:'#f25a2b'});k.post(-4.5,-4.7,5.8,{r:.2,c:'#f25a2b'})}}],
 Steinbockbahn:[{ // raw concrete with a timber ceiling
   sign:['#a3a29d','#20272c'],annex:[{v0:-8.4,v1:6.6,u0:-15,u1:-6.6,h:4.4,walls:'conc',c:'#a9a7a1',win:'full',roof:'none',door:false,lit:.6}],
   build(k){const f=R.slab(k,{v0:-9.2,v1:10.6,u0:-15.8,u1:13.5,h:6,th:.95,c:'#a9a7a1',under:'#a86d3a',snow:.3});machine(k,{post:'fin',body:'#59646c'});k.box(-.9,5.2,-10.8,15,1.7,8.4,'#a9a7a1');for(let u=-6;u<13.4;u+=.7)k.box(.7,5.96,u,19.2,.1,.2,'#8a5529');for(const u of [-4.2,11.6]){k.box(-7.2,1,u,.6,10,2.6,'#a9a7a1');k.wall(-7.2,u,.6,2.6,6)}k.box(9.4,1,-5.4,2,10,.6,'#a9a7a1');k.wall(9.4,-5.4,2,.6,6)}},
  { // timber shell
   sign:['#8a5529','#fff3d6'],pad:[-12,12,-11,13],y:672,
   build(k){R.shell(k,{v:.6,u:1.5,r:11,h:8.6});machine(k,{post:'single',body:'#8a5529'});k.box(-6.4,1.2,-3.6,3,2.4,3,'#a86d3a');k.box(-6.4,1.7,-2.06,2.4,1,.06,'#fff',{bin:'warm'})}}],
 Bogenbahn:[{ // wide low arch
   sign:['#22405c','#ffffff'],annex:[{v0:-12.6,v1:-6.4,u0:-5,u1:9,h:2.8,walls:'stone',c:'#8d8a84',c2:'#716e69',win:'ribbon',roof:'none',door:false}],
   build(k){R.vault(k,{v0:-13.4,v1:10.2,u0:-6.5,u1:12,spring:2.9,rise:4.6,c:'#9a6230',ribs:9,cover:.7,skin:'#22405c',glass:true});machine(k,{body:'#22405c'})}},
  { // white sail
   sign:['#c43b2e','#ffffff'],annex:[{v0:-11,v1:-5.2,u0:-1.5,u1:7.5,h:2.9,walls:'slat',c:'#c9925c',c2:'#a86d3a',win:'tall',roof:'flat',rc:'#f4f6f7'}],
   build(k){R.sail(k,{v0:-8,v1:10.6,u0:-7.5,u1:13.5,h:4.7,masts:[[0,-4.9],[0,11.9]]});machine(k,{post:'single',body:'#c43b2e'})}}],
 Gamskarbahn:[{ // stacked terraces
   sign:['#6b4a2c','#fff3d6'],annex:[{v0:-14,v1:-5.8,u0:-9,u1:9,h:3.3,walls:'stone',c:'#938e86',c2:'#7b766f',win:'full',roof:'deck',rc:'#6b4a2c',lit:.5},{v0:-13,v1:-7.4,u0:-7.6,u1:3.4,y0:3.62,h:3,walls:'slat',c:'#a86d3a',c2:'#8a5529',win:'full',roof:'flat',rc:'#6b4a2c',lit:.6,door:false}],
   build(k){const f=R.shed(k,{v0:-5.2,v1:10.2,u0:-7.5,u1:12.5,h:6.1,rise:-.02,along:.04,top:'#6b4a2c',beams:8,snow:.94});machine(k,{post:'vee',body:'#6b4a2c'});legs(k,f,[[-4.9,-6.8],[-4.9,11.8],[9.4,-6.8],[9.4,11.8]],{r:.2,c:'#6b4a2c',square:true,bin:'solid'})}},
  { // lookout tower with a cantilever
   y:764,sign:['#e9eef1','#39434b'],annex:[{v0:-10.4,v1:-5.6,u0:-6.5,u1:-1.7,h:13,walls:'conc',c:'#b3b1ab',win:'slits',roof:'none',door:false},{v0:-11.2,v1:-4.8,u0:-7.3,u1:-.9,y0:13,h:2.6,walls:'glass',c:'#39434b',c2:'#8a5529',win:'none',roof:'flat',rc:'#39434b'}],
   build(k){const f=R.wing(k,{v0:-6.5,v1:9.8,u0:-5.5,u1:13.5,h:5.5,up:.11,th:.6,narrow:-.12,top:'#4a555d',edge:'#e9eef1'});machine(k,{post:'single',body:'#39434b'});for(const u of [1,9])k.rod([-5.8,11.5,-4],[4.5,f(4.5,u)+.6,u],.06,'#c9d0d5');legs(k,f,[[8.6,-4.6],[-5.4,11.6]],{r:.2})}}],
 Gletscherbahn:[{ // block of ice
   sign:['#0f5d7a','#e9fbff'],annex:[{v0:-13.5,v1:-5.6,u0:-8,u1:8,h:6,walls:'glass',c:'#d7ecf4',c2:'#7fb4c9',win:'none',roof:'flat',rc:'#d7ecf4'}],
   build(k){const f=R.portals(k,{v0:-5.2,v1:9.8,u0:-7.5,u1:12.5,h:6.2,n:5,c:'#d7ecf4',glass:.45});for(let i=0;i<4;i++){const a=-8+i*4;k.rod([-13.6,0,a],[-13.6,6,a+4],.1,'#5fa3bd');k.rod([-13.6,6,a],[-13.6,0,a+4],.1,'#5fa3bd')}for(let i=0;i<4;i++){const a=lerp(-7.5,12.5,i/4),b=lerp(-7.5,12.5,(i+1)/4);k.rod([-5.2,f(-5.2,a)+.5,a],[9.8,f(9.8,b)+.5,b],.09,'#5fa3bd')}machine(k,{post:'fin',body:'#0f5d7a'})}},
  { // white shard on the ridge
   sign:['#ffffff','#0f5d7a'],annex:[{v0:-11.4,v1:-5.4,u0:-5,u1:7,h:3,walls:'panel',c:'#dfe7eb',c2:'#c9d6dc',win:'ribbon',roof:'flat',rc:'#0f5d7a'}],
   build(k){const f=R.fold(k,{vs:[-5,-1,4,9.4],us:[-7,-2,5,13],hs:[[3.2,5,7.4,5.4],[4.6,10.6,7.2,6.4],[4.8,7.4,9.4,6.2],[3.6,5.6,6.2,5.6]],top:(x,y,z,n)=>n>.9?'#ffffff':n>.78?'#dcebf2':'#b3d3e1',under:'#4b7386',edge:'#8fc1d4'});machine(k,{body:'#0f5d7a'});legs(k,f,[[-4.8,-6.6],[-4.8,12.4],[9,-6.6],[9,12.4]],{r:.19,c:'#8fc1d4'})}}],
 Bachlift:[{ // small green hood, hut on stilts
   sign:['#2f6b3f','#ffffff'],annex:[{v0:-10.6,v1:-5.8,u0:-1,u1:4.6,y0:.7,h:2.6,walls:'slat',c:'#b98350',c2:'#8a5529',win:'ribbon',roof:'mono',rc:'#2f6b3f'}],
   build(k){R.hood(k,{u0:-4.4,u1:11.5,w:4.1,c:'#2f6b3f',rib:'#3f8452',band:'#f4f6f7'});machine(k,{post:'single',body:'#2f6b3f'});for(const v of [-10.2,-6.2])for(const u of [-.6,4.2])k.post(v,u,.8,{r:.16,c:'#8a5529',bin:'solid'});k.wall(-8.2,1.8,5,5.8,3.5);k.box(-5.4,.2,-.2,1,.4,1.2,'#8a5529')}},
  { // open gantry
   sign:['#f4f6f7','#2f6b3f'],annex:[{v0:-8.8,v1:-5.6,u0:1,u1:4.4,h:2.7,walls:'panel',c:'#2f6b3f',c2:'#3f8452',win:'ribbon',roof:'flat',rc:'#f4f6f7'}],
   build(k){machine(k,{body:'#2f6b3f'});for(const u of [-3.6,11.2]){for(const v of [-5,5.4])k.post(v,u,5.6,{r:.17,c:'#f4f6f7',square:true});k.beam([-5.4,5.6,u],[5.8,5.6,u],.34,.42,'#f4f6f7','metal')}for(const v of [-5,5.4])k.beam([v,5.6,-3.6],[v,5.6,11.2],.26,.34,'#f4f6f7','metal');for(let i=0;i<5;i++){const a=lerp(-3.6,11.2,i/5),b=lerp(-3.6,11.2,(i+1)/5);k.rod([-5,5.6,i%2?b:a],[5.4,5.6,i%2?a:b],.06,'#f4f6f7')}}}],
 kogelA:[{shared:true},{ // glass lookout on a steel truss above Ostwand
   sign:['#17232b','#ffffff'],pad:[-9.5,12.5,-12,13],both:true,annex:[{v0:-5,v1:6,u0:-13,u1:-6,h:3.6,walls:'conc',c:'#9c9b96',win:'ribbon',roof:'none',door:false},{v0:-6.2,v1:7.4,u0:-14,u1:-4.6,y0:3.6,h:3.4,walls:'glass',c:'#20272c',c2:'#8a5529',win:'none',roof:'flat',rc:'#20272c',over:.8}],
   build(k){const f=R.truss(k,{v0:-7.4,v1:8.6,u0:-4.4,u1:13,h:6.2,d:1.3,c:'#8d979e',lean:.04});machine(k,{post:'vee',body:'#b3202c'});legs(k,f,[[-7.2,-3.8],[8.4,-3.8],[-7.2,12.4],[8.4,12.4]],{r:.2})}}],
 // The Nordbahn (since 1.8.33): both ends get on and off on both sides, the middle station is in HUBS.
 nordA:[{shared:true},{ // dark slab on leaning posts, in the saddle
   sign:['#14635d','#ffffff'],pad:[-9.5,12.5,-14,13],y:444,both:true,down:['RIDE BACK','TO THE MIDDLE STATION AND THE VALLEY'],annex:[{v0:-5,v1:5.4,u0:-13.4,u1:-7,h:3.4,walls:'stone',c:'#7e7a73',c2:'#9b968d',win:'ribbon',roof:'none',door:false}],
   build(k){const f=R.slab(k,{v0:-8.8,v1:8.8,u0:-6.2,u1:12.2,h:5,th:.4,c:'#1d3b38',under:'#c9d0d5',snow:.55,tip:.07});machine(k,{post:'vee',body:'#14635d'});for(const v of [-8,8])for(const u of [-5.4,11.4])k.vee(v,u,[[v*.9,f(v*.9,u-1),u-1],[v*.95,f(v*.95,u+.6),u+.6]],{r:.13,c:'#59646c',foot:.22})}}],
 nordB:[{shared:true},{ // teal hood over the old valley station of the T-bar
   sign:['#14635d','#ffffff'],pad:[-9.5,12.5,-14,13],both:true,valley:true,label:'VALLEY STATION, CHAIRLIFT',down:['GET ON HERE','UP TO THE MIDDLE STATION AND THE TOP'],annex:[{v0:-4.6,v1:4.6,u0:-13,u1:-7.2,h:3,walls:'slat',c:'#b98350',c2:'#8a5529',win:'ribbon',roof:'mono',rc:'#14635d'}],
   build(k){R.hood(k,{u0:-4.4,u1:11.5,w:4.1,c:'#14635d',rib:'#1f7f76',band:'#f4f6f7'});machine(k,{post:'single',body:'#14635d'})}}],
 kogelB:[{shared:true},{ // rusty gull wing above Ostgrat
   sign:['#8a4a24','#fff3d6'],both:true,y:652,annex:[{v0:-5.4,v1:5.4,u0:-12.4,u1:-6,h:3.6,walls:'stone',c:'#8d8a84',c2:'#75716b',win:'full',roof:'none',door:false,lit:.6}],
   build(k){const f=R.wave(k,{v0:-10.4,v1:10.4,u0:-13,u1:12.8,h:6,a:.95,n:2,phase:-PI/2,lean:0,top:'#9a5328',under:'#3c2a20',edge:'#b4632f',across:true});machine(k,{post:'single',body:'#8a4a24'});for(const s of [-1,1])for(const u of [-3.6,11])k.vee(s*7.4,u,[[s*5.6,f(s*5.6,u),u-.8],[s*9.4,f(s*9.4,u),u+.8]],{r:.15,c:'#8a4a24',foot:.26})}}],
 Kogellift:[{ // timber lamellas
   sign:['#3b5a3a','#fff3d6'],annex:[{v0:-11.8,v1:-5.8,u0:-6,u1:6,h:3.2,walls:'slat',c:'#b0733d',c2:'#8a5529',win:'slits',roof:'none'}],
   build(k){const f=R.pergola(k,{v0:-12.4,v1:10.4,u0:-7,u1:12.4,h:4.1,rise:.085});machine(k,{body:'#3b5a3a'});legs(k,f,[[9.4,-6.4],[9.4,11.8],[-5.1,11.8],[-5.1,-6.4],[-11.4,11.8]],{r:.18,c:'#8a5529',bin:'solid',square:true})}},
  { // gabions and round windows
   sign:['#fff3d6','#3b5a3a'],annex:[{v0:-9.6,v1:-5.4,u0:-5.5,u1:8,h:3.8,walls:'stone',c:'#7e7a73',c2:'#9b968d',win:'port',roof:'none',door:false}],
   build(k){const f=R.slab(k,{v0:-10.2,v1:8.8,u0:-6.2,u1:12.2,h:5,th:.4,c:'#4b555c',under:'#b0733d',snow:.55,tip:.07});machine(k,{post:'vee',body:'#59646c'});k.box(-7.5,4.4,1.2,3.6,1.2,12.8,'#59646c');for(const u of [-5.4,11.4])k.vee(8,u,[[7.2,f(7.2,u-1),u-1],[7.6,f(7.6,u+.6),u+.6]],{r:.13,c:'#59646c',foot:.22})}}],
 Sonnleitenbahn:[{ // sun fan
   sign:['#f0b323','#3a2a12'],annex:[{v0:-13,v1:-6,u0:-9.5,u1:4,h:3.6,walls:'panel',c:'#f6e6bd',c2:'#f0b323',win:'tall',roof:'flat',rc:'#b9821a'}],
   build(k){const f=R.fan(k,{v:-6.4,u:-7.4,r:21,a0:-.02,a1:1.45,h:4.4,rise:.16,n:12});machine(k,{post:'single',body:'#f0b323'});legs(k,f,[[-5.4,-5.4],[-5.6,9.8],[9,-4.8]],{r:.22,c:'#8a5529',bin:'solid'});k.post(6.6,12.2,f(6.6,12.2),{r:.22,c:'#8a5529',bin:'solid'})}},
  { // tilted solar roof
   sign:['#17324f','#ffe39a'],annex:[{v0:-11,v1:-5.4,u0:-5,u1:7,h:2.9,walls:'slat',c:'#c9925c',c2:'#b0733d',win:'full',roof:'none'}],
   build(k){const f=R.shed(k,{v0:-11.8,v1:9,u0:-6.5,u1:12.5,h:3.5,rise:.17,top:'#1b3a63',under:'#c9925c',edge:'#c9d0d5',beams:5,snow:0});for(let i=0;i<8;i++)for(let j=0;j<7;j++){const v=lerp(-10.6,7.8,i/7),u=lerp(-5.2,11.2,j/6);k.box(v,f(v,u)+.42,u,2.4,.06,2.5,(i+j)%2?'#16355c':'#1d4373',{rz:Math.atan(.17),bin:'metal'})}machine(k,{body:'#17324f'});legs(k,f,[[8.2,-5.6],[8.2,11.6],[-4.9,11.6]],{r:.17,c:'#8a5529',bin:'solid',square:true})}}],
 // Surface lifts keep their slim look: a drive mast, a hut and a marked loading point at the side.
 'Parkbügel':[{tow:1,sign:['#b03a78','#ffffff']},{tow:1,sign:['#b03a78','#ffffff']}],
 'Skicross-Lift':[{tow:2,sign:['#d2691e','#ffffff']},{tow:2,sign:['#d2691e','#ffffff']}],
 // The Zirbental (since 1.8.46): one family of stone, dark larch and copper.
 Zirbenbahn:[{ // timber hall on trees, stone base with tall windows
   sign:['#5a2f1b','#ffe7c2'],annex:[{v0:-13.6,v1:-6,u0:-8,u1:9,h:3.9,walls:'stone',c:'#8f8a82',c2:'#77726a',win:'tall',roof:'none',door:false,lit:.6}],
   build(k){const f=R.butterfly(k,{v0:-14.4,v1:10.8,u0:-9,u1:12.6,h:4.6,tilt:.15,m:-6.4,top:'#6b3f24',under:'#a86d3a',edge:'#5a2f1b'});machine(k,{post:'vee',body:'#7a3f22'});tree(k,f,9.2,-4.4);tree(k,f,9.4,11.4,{w:1.3});legs(k,f,[[-5.2,11.6],[-13.8,-8.4],[-13.8,11.8]],{r:.2,c:'#8a5529',square:true,bin:'solid'})}},
  { // copper wing over a stone room, below the summit cross
   sign:['#5a2f1b','#ffe7c2'],annex:[{v0:-11,v1:-5.6,u0:-6,u1:7,h:3.5,walls:'stone',c:'#87827a',c2:'#6f6a63',win:'ribbon',roof:'none',door:false,lit:.6}],
   build(k){const f=R.wing(k,{v0:-11.6,v1:9.8,u0:-7,u1:13.4,h:4.2,up:.12,th:.5,narrow:-.06,top:'#a9663a',under:'#5a3a28',edge:'#c27a47'});machine(k,{post:'single',body:'#7a3f22'});k.vee(9,-4.2,[[8,f(8,-6)+.2,-6],[8.4,f(8.4,1)+.2,1]],{c:'#8a5529'});k.post(8.8,12,f(8.8,12),{r:.2,c:'#8a5529',bin:'solid'})}}],
 Kesselgratbahn:[{ // small shingled hood, hut of logs beside it
   sign:['#2c4434','#fff0cf'],annex:[{v0:-11.6,v1:-6,u0:-3,u1:5,h:2.9,walls:'slat',c:'#7a4f2e',c2:'#5e3b21',win:'ribbon',roof:'mono',rc:'#2c4434',lit:.6}],
   build(k){R.hood(k,{u0:-4.6,u1:11.6,w:4.6,c:'#5b3b25',rib:'#7a5233',band:'#e6d2ae'});machine(k,{post:'single',body:'#2c4434'})}},
  { // stone windbreak with a thick quilt of snow
   sign:['#2c4434','#fff0cf'],sit:.5,annex:[{v0:-9.8,v1:-5.6,u0:-6,u1:8,h:3.7,walls:'stone',c:'#837e77',c2:'#6d6861',win:'port',roof:'none',door:false,lit:.5}],
   build(k){const f=R.slab(k,{v0:-10.2,v1:9,u0:-6.6,u1:12.2,h:4.9,th:.45,c:'#5b4632',under:'#a86d3a',snow:.6,tip:.05});machine(k,{post:'vee',body:'#2c4434'});k.box(-7.7,4.3,1,3.8,1.2,13.6,'#6d6861');for(const u of [-5.6,11.4])k.vee(8.2,u,[[7.4,f(7.4,u-1),u-1],[7.8,f(7.8,u+.6),u+.6]],{r:.14,c:'#8a5529',foot:.24})}}],
 Almbahn:[{ // light lean-to of glulam with a shop window
   sign:['#c2631f','#fff6e0'],annex:[{v0:-12.8,v1:-5.8,u0:-7.4,u1:7,h:3.5,walls:'slat',c:'#b0733d',c2:'#8f5a2e',win:'full',roof:'none',lit:.6}],
   build(k){const f=R.shed(k,{v0:-13.6,v1:10.2,u0:-8.4,u1:12.5,h:3.9,rise:.12,beams:7,snow:.74,top:'#6b4327',edge:'#c2631f'});machine(k,{body:'#c2631f'});legs(k,f,[[9.3,-6.8],[9.3,-3.6],[9.3,11.6],[-5.2,11.6]],{r:.17,c:'#8a5529',bin:'solid',square:true})}},
  { // round shell of larch, open to the sun
   sign:['#c2631f','#fff6e0'],pad:[-12,12,-11,13],
   build(k){R.shell(k,{v:.6,u:1.5,r:11,h:8.2,top:'#8a5a36',rib:'#5e3b21'});machine(k,{post:'single',body:'#c2631f'});k.box(-6.4,1.2,-3.6,3,2.4,3,'#a86d3a');k.box(-6.4,1.7,-2.06,2.4,1,.06,'#fff',{bin:'warm'})}}],
 Fichtenlift:[{tow:0,sign:['#2f6b3f','#ffffff']},{tow:0,sign:['#2f6b3f','#ffffff']}]
};

// ---------- stations two lines share ----------
// Frame: u points uphill between the two lines, v = -q at the end of the first line (a) and +q at the twin (b).
// title: board under the roof; lane(L): board above the loading lane of each line, in its colour from cols.
const HUB={sign:['#12222c','#ffffff'],pad:[-19,20,-18,13],sit:.5,title:['Hochkogelbahn','VALLEY STATION, GONDOLA'],cols:['#b3202c','#8a4a24'],
 lane:L=>[L.to.toUpperCase()+'  '+runNo(L.to),'GONDOLA TO THE START OF RUN '+runNo(L.to)],annex:[
 {v0:-13,v1:9,u0:-18.2,u1:-11.6,h:3.2,walls:'conc',c:'#a9a7a1',win:'full',roof:'none',lit:.5},
 {v0:-12,v1:8,u0:-17.4,u1:-11.9,y0:3.2,h:2.5,walls:'glass',c:'#20272c',c2:'#8a5529',win:'none',roof:'none'},
 {v0:-21,v1:-14.4,u0:-12,u1:-3.2,h:3.1,walls:'slat',c:'#a86d3a',c2:'#7f4d27',win:'ribbon',roof:'flat',rc:'#20272c'}]};
// Middle station of the Nordbahn on the old top: the same plan in its teal, stone below instead of concrete.
const NHUB={sign:['#14635d','#ffffff'],pad:[-19,20,-18,13],sit:.5,title:['Nordbahn','MIDDLE STATION, CHAIRLIFT'],cols:['#14635d','#2f6b3f'],
 lane:L=>L.key==='nordA'?['TOP STATION','CHAIRLIFT TO RUNS '+['Polarstern','Adlerschanze'].map(runNo).join(' AND ')]:['VALLEY STATION','CHAIRLIFT DOWN TO THE VALLEY'],annex:[
 {v0:-13,v1:9,u0:-18.2,u1:-11.6,h:3.2,walls:'stone',c:'#8d8a84',c2:'#75716b',win:'full',roof:'none',lit:.5},
 {v0:-12,v1:8,u0:-17.4,u1:-11.9,y0:3.2,h:2.5,walls:'glass',c:'#20272c',c2:'#14635d',win:'none',roof:'none'},
 {v0:-21,v1:-14.4,u0:-12,u1:-3.2,h:3.1,walls:'slat',c:'#b98350',c2:'#8a5529',win:'ribbon',roof:'flat',rc:'#14635d'}]};
const HUBS={kogelA:HUB,nordA:NHUB};

// ---------- surface lifts ----------
function tow(k){
 const st=k.st,H=st.H,c=st.spec.sign[0],i=st.spec.tow;
 // One leaning mast carries the wheel.
 k.cyl(0,-.4,-1.6,.8,.7,1.4,CONC,{bin:'solid'});k.beam([0,-1,-1.8],[0,H+.75,0],.42,.5,'#e6eaed','metal');k.beam([0,-1,4.4],[0,H+.75,.4],.26,.3,'#e6eaed','metal');k.box(0,H+.72,.1,1.3,.6,1.7,c,{bin:'metal'});
 k.solid(0,-1.6,.5,H);k.solid(0,4.2,.3,2.2);
 const w=new T.Mesh(LIFT_WHEEL,MAT_STEEL),[x,z]=toWorld(st,0,0);w.position.set(x,st.y+H,z);w.castShadow=true;scene.add(w);detailRanges.push([w,MOBILE?500:900]);liftWheels.push({wheel:w,x,z,dir:1.1*(st.top?1:-1)*st.hand});
 if(st.top){k.sign([st.L.name,'TOP STATION'],0,H+1.75,.2,3.4,.8,'v',st.spec.sign);return}
 // Hut on the closed side, a different one for every lift.
 if(i===0){k.box(-5.6,.2,1.4,2.6,4.4,3,'#a86d3a');k.sheet({map:k.rect(-7.4,-3.9,-.6,3.4),fn:v=>2.5+(v+7.4)*.22,th:.22,top:SNOW,under:'#8a5529',edge:c});k.box(-4.27,1.5,1.4,.06,.9,1.7,'#fff',{bin:'warm'});k.wall(-5.6,1.4,2.7,3.1,3)}
 if(i===1){k.cyl(-5.6,.2,1.4,1.6,1.6,4.6,c,{seg:18,bin:'solid'});k.cyl(-5.6,1.6,1.4,1.64,1.64,.9,'#33505f',{seg:18,bin:'pane'});k.cyl(-5.6,2.75,1.4,2.1,.2,1,SNOW,{seg:18,bin:'solid'});k.solid(-5.6,1.4,1.7,3)}
 if(i===2){k.box(-5.6,.1,1.4,2.4,4.6,2.4,'#39434b');k.box(-5.6,1.6,1.4,2.46,1,2.46,'#33505f',{bin:'pane'});k.box(-5.6,2.6,1.4,3.2,.2,3.2,c);k.wall(-5.6,1.4,2.5,2.5,3)}
 // The loading point: gate arch at the side, mat and lane lines.
 mat(st,.75,-1.1,7.9);k.box(2.5,.012,3.4,1.5,.03,9,'#333b41');for(const u of [-.6,7])k.box(5.4,.014,u,5.4,.03,.16,c);
 for(const u of [-.9,7.3]){k.cyl(7.2,1.2,u,.12,.1,5,c,{});k.solid(7.2,u,.2,3.6)}
 k.beam([7.2,3.6,-.9],[7.2,3.6,7.3],.16,.2,c,'metal');
 k.sign([st.L.name,'GET ON HERE'],7.34,3.05,3.2,5.2,.95,'v',st.spec.sign);
 totem(k,7.2,-2,'',c)
}

// ---------- everything else every station has ----------
function dress(k){
 const st=k.st,{L,top,spec,H}=st,c=spec.sign,f=k.roofY||(()=>99);
 const under=H+1.6;
 // Name boards under the roof edge: to the open side and along the line.
 const label=spec.label||(top?'TOP STATION '+Math.round(st.y+1460).toLocaleString('en-US')+' M':'VALLEY STATION, '+liftType(L).toUpperCase());
 k.sign([L.name,label],4.6,under,4.2,6.4,1.15,'v',c);k.beam([4.5,under+.7,1.4],[2.6,H+.8,1.4],.1,.1,DARK,'metal');k.beam([4.5,under+.7,7],[2.6,H+.8,7],.1,.1,DARK,'metal');
 k.sign([L.name,label],0,H+1.75,S.REACH+1.6,5,.95,'u',c);k.beam([0,H+.9,S.REACH],[0,H+1.7,S.REACH+1.5],.2,.2,DARK,'metal');
 if(spec.both)k.sign(spec.down||['RIDE DOWN',L.to==='Ostgrat'?'TO THE VALLEY AND ON TO THE '+L.mate.to.toUpperCase():'TO THE VALLEY STATION'],-4.6,under,4.2,6.4,1.15,'-v',c);
 else railing(k,-4.7,-3.6,S.REACH);
 // Entrance of a valley station: lit pillars and lane lines that lead in from the side.
 if(!top||spec.both){const s=top?-1:1;for(const u of [-1.2,8.2]){k.box(s*7.2,.014,u,6.2,.03,.18,'#f2c230')}if(!top){totem(k,10.6,-1.9,'',c[0]);totem(k,10.6,9,'',c[0])}}
 // Light on the snow below the lamps, and around the valley stations map, skis and a bench.
 (k.lit??=[]).push([3.4,2.4,6.2,.75],[3.4,7.4,6.2,.75],[-3.4,5,5.5,.5]);
 if(!top||spec.valley){beside(k,3.8,[[11.9,12.3],[12.4,13.5],[11.9,-5],[9.4,13]],mapBoard);beside(k,3.4,[[11.9,-5.4],[8.4,-5.2],[12.2,16.6],[8,14.6]],skiRack);beside(k,2.4,[[8.3,-8.6],[12,-8.8],[11.8,16.4],[7.6,17.4]],bench)}
 // Lamps above both lanes.
 for(const s of [-1,1])for(const u of [1.5,5,8.5])k.box(s*3.9,H+.5,u,.16,.1,1.1,'#fff2cf',{bin:'glow'})
}
// Running arrows on the snow from the open side to the lane.
const lead=(st,u=3.6,from=15.5,step=2.3)=>{for(let i=0;i<5;i++){const [x,z]=toWorld(st,from-i*step,u);liftArrows.push([x,z,Math.atan2(-st.vx,-st.vz),5-i])}};
const gate=(L,st,u0,u1)=>S.boards.push({L,x:st.x,z:st.z,ux:st.ux,uz:st.uz,vx:st.vx,vz:st.vz,u0,u1,tow:L.kind==='tow'});

S.build=()=>{
 for(const st of S.list){
  const k=kit(st);
  if(st.hub){buildHub(k,st);finish(k);continue}
  if(st.L.kind==='tow'){tow(k);if(!st.top){gate(st.L,st,-.5,8);lead(st,3.2,12.5,2)}finish(k,MOBILE?900:1500);continue}
  for(const a of st.spec.annex||[])annex(k,a);
  st.spec.build(k);dress(k);finish(k);
  if(!st.top){gate(st.L,st,-1.5,S.REACH);lead(st)}
  // Down again from the ends of a shared line (Hochkogelbahn, Nordbahn): the lane on the other side.
  if(st.spec.both){const d={...st,vx:-st.vx,vz:-st.vz};gate(st.L.down,d,-1.5,S.REACH);lead(d,3.6,14,2)}
 }
};

// The two lines meet in one building. Vehicles glide through from one line to the other.
S.curve=(from,to)=>{ // from, to: {x,z,dx,dz}: leave one lane, join the other
 const d=Math.hypot(to.x-from.x,to.z-from.z),h=d*(.42+.5*Math.max(0,.5-.5*(from.dx*to.dx+from.dz*to.dz)-.35)),p=[[from.x,from.z],[from.x+from.dx*h,from.z+from.dz*h],[to.x-to.dx*h,to.z-to.dz*h],[to.x,to.z]];
 const pts=[];let len=0;
 for(let i=0;i<=60;i++){const t=i/60,a=(1-t)**3,b=3*t*(1-t)**2,c=3*t*t*(1-t),e=t**3,x=a*p[0][0]+b*p[1][0]+c*p[2][0]+e*p[3][0],z=a*p[0][1]+b*p[1][1]+c*p[2][1]+e*p[3][1];if(i)len+=Math.hypot(x-pts[i-1].x,z-pts[i-1].z);pts.push({x,z,s:len})}
 pts.forEach((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(60,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z);q.dx=(b.x-a.x)/l;q.dz=(b.z-a.z)/l});
 return {pts,len,at(s){let i=1;while(i<60&&pts[i].s<s)i++;const a=pts[i-1],b=pts[i],f=clamp((s-a.s)/(b.s-a.s),0,1),dx=lerp(a.dx,b.dx,f),dz=lerp(a.dz,b.dz,f),l=Math.hypot(dx,dz);return {x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f),dx:dx/l,dz:dz/l}}}
};
function buildHub(k,st){
 const [a,b]=st.hub,H=st.H,y=H+.36,sp=st.spec,c=sp.sign;
 const loc=(x,z)=>toLocal(st,x,z),A=loc(a.ax,a.az),Bp=loc(b.ax,b.az);
 // Rails: the straight ends of both lines and the two curves that join them.
 for(const L of [a,b]){
  for(const s of [-1,1]){const p=u=>loc(L.ax+L.dx*u+L.px*s*2.5,L.az+L.dz*u+L.pz*s*2.5),q=p(0),r=p(S.REACH+.4),e=p(S.REACH+1.5);
   k.beam([q[0],y,q[1]],[r[0],y,r[1]],.3,.3,'#8d979e','metal');k.beam([r[0],y,r[1]],[e[0],y+.5,e[1]],.34,.12,'#b3202c','metal');
   for(let u=.6;u<S.REACH;u+=MOBILE?1.8:.9){const t=p(u);k.cyl(t[0],y+.36,t[1],.21,.21,.16,'#1d2226',{seg:10,rz:PI/2,ry:0})}}
  const m=u=>loc(L.ax+L.dx*u,L.az+L.dz*u),p=m(.5),q=m(S.REACH+.6);k.beam([p[0],y+.5,p[1]],[q[0],y+.5,q[1]],.75,.5,DARK,'metal');
  for(const u of [1,5,9.6]){const g=m(u),r=loc(L.ax+L.dx*u+L.px*2.8,L.az+L.dz*u+L.pz*2.8),l=loc(L.ax+L.dx*u-L.px*2.8,L.az+L.dz*u-L.pz*2.8);k.beam([r[0],y+.34,r[1]],[l[0],y+.34,l[1]],.26,.2,DARK,'metal');if(u>1){k.cyl(g[0],(H-4.6)/2,g[1],.36,.32,H+5.4,STEEL);k.solid(g[0],g[1],.46,H)}}
 }
 for(const cv of [a.link,b.link]){let last=null;cv.pts.forEach((p,i)=>{if(i%3)return;const q=loc(p.x,p.z);if(last)k.beam([last[0],y,last[1]],[q[0],y,q[1]],.3,.3,'#8d979e','metal');if(i%6===0&&i&&i<60){k.box(q[0],y+.62,q[1],.24,.9,.24,DARK,{bin:'metal'})}last=q})}
 // Great wing above everything, after the cable car at the Zugspitze.
 const f=R.wing(k,{v0:-17.5,v1:19.5,u0:-17,u1:12.5,h:6.1,up:.2,side:-.02,th:1.5,narrow:.3,top:'#8f999f',edge:'#c3cace'});
 k.roofY=f;
 const V=(v,u,tips)=>k.vee(v,u,tips.map(([p,q])=>[p,f(p,q)+.4,q]),{r:.34,c:'#c9d0d4',foot:.5});
 V(0,-6.2,[[-3.4,-9.6],[3.6,-2]]);V(.6,7.6,[[-4,10.8],[5.2,10.8]]);V(16.5,-9,[[13.6,-12.4],[15.2,-4.6]]);V(20,4.5,[[17,1.4],[18.4,10]]);V(-17,1.5,[[-14.6,-3.4],[-16.2,8]]);
 for(const q of sp.annex)annex(k,q);
 k.sign(sp.title,1,f(1,12.5)+.75,12.62,11,1.3,'u',c);
 // One loading lane per peak, each with its own board, lights and arrows.
 for(const [L,col] of [[a,sp.cols[0]],[b,sp.cols[1]]]){
  const d=L.lower;d.y=st.y;const q=kit(d);
  q.sign(sp.lane(L),4.7,H+1.75,4,7.2,1.3,'v',[col,'#ffffff']);
  for(const u of [1.4,6.8])q.beam([4.6,H+2.2,u],[2.6,H+.8,u],.1,.1,DARK,'metal');
  mat(d,1.25,-2,10);q.box(2.5,.012,4,2.5,.03,12,'#333b41');q.box(3.86,.02,4,.14,.03,12,'#f2c230');
  for(const u of [-1.2,8.2])q.box(6.6,.014,u,5,.03,.18,'#f2c230');
  for(const u of [1.5,5,8.5])q.box(3.9,H+.5,u,.16,.1,1.1,'#fff2cf',{bin:'glow'});
  if(L===b){totem(q,10.6,-1.9,'',col);railing(q,-4.7,2.5,S.REACH)}else railing(q,-4.7,-1,S.REACH);
  (q.lit??=[]).push([3.4,2.4,6.2,.75],[3.4,7.4,6.2,.75]);finish(q);gate(L,d,-1.5,S.REACH);lead(d,3.6,L===a?11:15.5,L===a?1.5:2.3)
 }
}
// Number of a run on the trail map (same order as PIN_ORDER).
const runNo=name=>PISTES.map((p,i)=>i).sort((a,b)=>DIFFORDER.indexOf(PISTES[a].diff)-DIFFORDER.indexOf(PISTES[b].diff)||a-b).findIndex(i=>PISTES[i].name===name)+1;
S.designs=DESIGN
})();
