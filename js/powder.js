// Freeride · What is under the skis (since 1.8.19): how deep the powder lies, where bare rock shows, how high the road is.
// Powder.frame runs once per simulated frame and sets P.deep (0–1, how much powder), P.stone (0–1, bare rock) and P.rise
// (metres the street or its snowbank stands above the terrain). P.sink is how far the rider has sunk in, in metres.
const Powder=(()=>{
 const D=NOISETEX.image.data,cell=(i,j)=>D[(((j%256+256)%256)*256+(i%256+256)%256)*4]/255;
 // The same noise the snow shader reads, so rock is felt where it is seen.
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(cell(i,j),cell(i+1,j),u),lerp(cell(i,j+1),cell(i+1,j+1),u),v)};
 const N=new V3(),DEEP=[.34,.3,.2,.2];
 function stone(x,z){
  const gr=clamp(groomAt(x,z),0,1);if(gr>.9||Math.abs(x)>WORLD-8||Math.abs(z)>WORLD-8)return 0;
  const bare=1-sstep(.2,.78,bil(TCOL,x,z,3,2)),ny=normalAt(x,z,N,2).y,y=hAt(x,z);
  if(TEXU.texOn.value<.5)return sstep(.34,.6,bare-.16*sstep(.47,.86,ny))*(1-gr);
  const form=vn(x*.013+y*.021,z*.013+y*.021)*.6+vn(x*.047-y*.03,z*.047-y*.03)*.4,rocky=Math.max(bare,sstep(.17,.4,1-ny+(form-.5)*.34)*.66*(1-gr));
  if(rocky<.3)return 0;
  const b1=vn(x*.021+y*.013,z*.021+y*.013),b2=vn(z*.017-y*.019+40,x*.017-y*.019+40),X=x+(b2-.5)*17,Y=y+(b1-.5)*27.2,Z=z+(b1-.5)*17;
  const gully=sstep(.56,.78,vn(X*.052,Z*.052)*.65+vn(x*.15,z*.15)*.35),shelf=sstep(.55,.76,vn(Y*.085+b2*2,X*.008+Z*.011)*.7+.15);
  return sstep(.36,.5,rocky*.9-.22*sstep(.62,.95,ny)-(.5*gully+.46*shelf)*sstep(.12,.5,ny))*(1-gr)
 }
 // Where powder may lie at all (since 1.8.23): 0 on and beside runs, at lifts, stations, huts and in the village, 1 out in open
 // terrain. Right beside a run the snow is merely not groomed. A 10 m map of the distance to anything that belongs to the resort.
 const GRID=10,M=Math.ceil(2*WORLD/GRID)+1,FAR=60;let map=null;
 function survey(){
  map=new Float32Array(M*M).fill(FAR);
  // Everything within r metres counts as resort ground, distances are measured from there.
  const stamp=(x,z,r)=>{const i0=(x+WORLD)/GRID,j0=(z+WORLD)/GRID,q=(r+FAR)/GRID;
   for(let j=Math.max(0,Math.ceil(j0-q));j<=Math.min(M-1,j0+q);j++)for(let i=Math.max(0,Math.ceil(i0-q));i<=Math.min(M-1,i0+q);i++){const d=Math.hypot(i-i0,j-j0)*GRID-r,k=j*M+i;if(d<map[k])map[k]=d}};
  for(const p of PISTES)if(p.groom)for(let i=0;i<=p.n;i+=3)stamp(p.X[i],p.Z[i],p.w);
  for(const L of LIFTDATA){for(let s=0;s<L.len;s+=9)stamp(L.ax+L.dx*s,L.az+L.dz*s,5);stamp(L.ax,L.az,38);stamp(L.bx,L.bz,38)}
  // The whole village, with the meadows between its houses.
  for(let x=-420;x<=450;x+=30)for(let z=865;z<=1135;z+=30)stamp(x,z,26);
  for(const h of HUTS)stamp(h[0],h[1],24);
  stamp(hill.x,hill.z,40)
 }
 const wild=(x,z)=>{if(!map)survey();const a=clamp((x+WORLD)/GRID,0,M-1.001),b=clamp((z+WORLD)/GRID,0,M-1.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*M+i;
  return sstep(12,40,lerp(lerp(map[k],map[k+1],u),lerp(map[k+M],map[k+M+1],u),v))};
 // 0 on a run or on rock, 1 in the deepest powder. Steep faces hold less, hollows and woods more.
 const depth=(x,z,s=stone(x,z))=>{const pw=(1-clamp(groomAt(x,z),0,1))*wild(x,z);return pw<.02||streetAt(x,z)?0:pw*(1-s)*(.8+.3*noise(x*.037+9,z*.037-4))*(1-.4*sstep(.28,.52,1-normalAt(x,z,N,2).y))};
 // Resting depth for a board type at a speed: skis float up as they get faster and press in deeper in a turn.
 const goal=(board,deep,sp,press=0)=>Math.min(.46,(DEEP[board]||0)*deep*(1-(board===3?0:.62*sstep(3,17,sp)))*(1+press));
 // Height of the drawn street (or of the mat in a lift station) above the terrain, along a ski of length 2r.
 const C={c:.72,y:new Map()};
 function roadAt(x,z){
  const i=Math.floor(x/C.c),j=Math.floor(z/C.c),k=i*8192+j,a=C.y.get(k),b=C.y.get(k+1),c=C.y.get(k+8192),d=C.y.get(k+8193);
  if(a===undefined||b===undefined||c===undefined||d===undefined)return 0;
  const u=x/C.c-i,v=z/C.c-j;return Math.max(0,(u+v<1?a+(c-a)*u+(b-a)*v:d+(b-d)*(1-u)+(c-d)*(1-v))-hAt(x,z))
 }
 function road(x,z,yaw,r=0){
  const m=Math.max(Stations.matAt(x,z),r?Stations.matAt(x+Math.sin(yaw)*r,z+Math.cos(yaw)*r):0);if(m)return m+.012;
  if(!C.y.size||z<800||z>1200||Math.abs(x)>500)return 0;
  let h=roadAt(x,z);if(r){const X=Math.sin(yaw)*r,Z=Math.cos(yaw)*r;h=Math.max(h,roadAt(x+X,z+Z),roadAt(x-X,z-Z),.8*roadAt(x+X*.5,z+Z*.5),.8*roadAt(x-X*.5,z-Z*.5))}
  return h&&h+.012
 }
 function frame(dt){
  const on=P.mode==='ski'||P.mode==='air'||P.mode==='crash',x=P.p.x,z=P.p.z;
  P.stone=on?damp(P.stone||0,stone(x,z),18,dt):0;P.deep=on?damp(P.deep||0,depth(x,z,P.stone),14,dt):0;
  const want=on&&P.mode!=='air'?road(x,z,P.yaw,isFoot()?0:gear.board===1?.65:.8):0;P.rise=want>(P.rise||0)?lerp(P.rise||0,want,1-Math.exp(-45*dt)):damp(P.rise||0,want,16,dt);
  if(P.mode==='crash'||P.mode==='ski'&&isFoot())P.sink=damp(P.sink||0,P.mode==='crash'?.2*P.deep:goal(3,P.deep,0),10,dt);else if(P.mode!=='ski')P.sink=damp(P.sink||0,0,9,dt);
  if(P.mode!=='ski'||isFoot())P.sinkV=0
 }
 // Soft suspension while riding: it gives way under pressure, carries again and swings a little from turn to turn.
 function ride(h,sp,turned){
  if(turned&&sp>5)P.sinkV-=1.05*P.deep*Math.min(1,sp/15);
  const press=.75*Math.min(1,Math.abs(P.latA)/15)+.35*P.brake+.3*P.charge;
  // In an old track the rider stands on its floor. Looked up just ahead of the tips, where the own soles have not pressed yet.
  const fw=P.v.x*Math.sin(P.yaw)+P.v.z*Math.cos(P.yaw)<-.2?-1.35:1.35;P.rut=damp(P.rut||0,dug(P.p.x+Math.sin(P.yaw)*fw,P.p.z+Math.cos(P.yaw)*fw),9,h);
  P.sinkV+=((Math.max(goal(gear.board,P.deep,sp,press),Math.min(.46,P.rut)-.02)-P.sink)*58-P.sinkV*7.5)*h;P.sink+=P.sinkV*h;
  if(P.sink<0){P.sink=0;P.sinkV=Math.max(0,P.sinkV)}else if(P.sink>.55){P.sink=.55;P.sinkV=Math.min(0,P.sinkV)}
 }
 // ---------- tracks pressed into deep snow (since 1.8.30) ----------
 // Skis, board and snowmobile really dent the snow: every step presses their outline into a fine grid, and it stays. So the hole
 // the rider stands in and the track behind is one and the same trench. Crossing tracks simply share the deeper value.
 // dig: metres pressed down, rim: metres of snow pushed up beside it. Chunks keep both for a long way back; a limited number of
 // meshes (slots) shows the chunks near the camera. Far away the flat tracks from effects.js take over.
 // Draw order keeps the mountain out of a trench without cutting it: first trench and rider, then a lid that only writes
 // depth, then the mountain.
 const C0=MOBILE?.09:.05,NC=MOBILE?31:58,W=NC+3,NV1=NC+1,SIZE=C0*NC,KEEP=MOBILE?160:420,SLOTS=MOBILE?34:170,SEE=MOBILE?34:80;
 const chunks=new Map(),slots=[],free=[],last=new Map(),sunH={x:0,z:0,tan:1,key:''};let tick=0,fillT=0;
 const skin=snowMat(false,false,true),lidMat=new T.MeshBasicMaterial({colorWrite:false});
 // Over the trench the lid is pulled towards the eye, so it surely covers the mountain. Towards the edges the pull fades out:
 // a sudden step there would be taken for a corner and get a dark line from the corner shade (AO in look.js).
 lidMat.onBeforeCompile=s=>{s.vertexShader='attribute float aPull;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nfloat eye=max(.5,length(mvPosition.xyz));mvPosition.xyz*=1.-aPull*min(.3,(.04+.011*eye)/eye);gl_Position=projectionMatrix*mvPosition;')};
 const ckey=(x,z)=>(x+4096)*8192+z+4096;
 function chunk(x,z){const k=ckey(x,z);let c=chunks.get(k);if(!c){c={k,x,z,dig:new Float32Array(W*W),rim:new Float32Array(W*W),clock:trkSnowClock,fill:1,slot:null,stale:true,hot:0,r:null};chunks.set(k,c)}return c}
 // Presses one outline into the snow. s: place and height of the sole, heading, slope along it, half width, length to the front and
 // back, push: which side the snow goes to (−1..1).
 function stamp(s){
  // How deep the sole lies below the surface at its tail, middle and tip.
  const below=t=>hAt(s.x+s.dx*t,s.z+s.dz*t)-(s.y+s.up*t)+.02,a=below(-s.heel),b=below(0),c=below(s.nose),most=Math.max(a,b,c);if(most<.02)return;
  const out=s.w+C0*1.3+.28*most+.3,ex=Math.abs(s.dz)*out,ez=Math.abs(s.dx)*out,f=s.nose+.12,g=s.heel+.22,xs=[s.x+s.dx*f,s.x-s.dx*g],zs=[s.z+s.dz*f,s.z-s.dz*g];
  const i0=Math.floor((Math.min(...xs)-ex)/C0),i1=Math.ceil((Math.max(...xs)+ex)/C0),j0=Math.floor((Math.min(...zs)-ez)/C0),j1=Math.ceil((Math.max(...zs)+ez)/C0);
  for(let cz=Math.floor((j0-1)/NC);cz<=Math.floor((j1+1)/NC);cz++)for(let cx=Math.floor((i0-1)/NC);cx<=Math.floor((i1+1)/NC);cx++){
   let q=chunks.get(ckey(cx,cz));const u0=Math.max(-1,i0-cx*NC),u1=Math.min(NC+1,i1-cx*NC),v0=Math.max(-1,j0-cz*NC),v1=Math.min(NC+1,j1-cz*NC);
   let m0=99,m1=-9,n0=99,n1=-9;
   for(let j=v0;j<=v1;j++)for(let i=u0;i<=u1;i++){
    const X=(cx*NC+i)*C0,Z=(cz*NC+j)*C0,rx=X-s.x,rz=Z-s.z,t=rx*s.dx+rz*s.dz;if(t>f||t<-g)continue;
    const d=rx*s.dz-rz*s.dx;let e=Math.abs(d);if(e>out)continue;
    const deep=(t>0?lerp(b,c,Math.min(1,t/s.nose)):lerp(b,a,Math.min(1,-t/s.heel)))*(t>0?1-sstep(s.nose-.06,f,t):1-sstep(s.heel-.04,g,-t));if(deep<.012)continue;
    // The edge crumbles a little, deep walls lean back like real loose snow.
    if(e>s.w*.7)e+=.022*noise(X*2.7,Z*2.7)+.014*noise(X*8.3,Z*8.3);
    const wall=C0*1.3+.28*deep,dig=deep*(1-sstep(s.w-.02,s.w-.02+wall,e)),side=1+s.push*Math.sign(d),o=(e-s.w-wall*.9-.03)/(C0*1.1+.16*deep),rim=deep*.27*side*Math.exp(-o*o);
    if(dig<.003&&rim<.003)continue;
    if(!q)q=chunk(cx,cz);const k=(j+1)*W+i+1;let hit=false;
    // New snow that fell into an old track is pressed down again.
    if(q.fill<1){for(let w=0;w<W*W;w++){q.dig[w]*=q.fill;q.rim[w]*=q.fill}q.fill=1;q.stale=true}
    if(dig>q.dig[k]+.001){q.dig[k]=dig;hit=true}if(rim>q.rim[k]+.001){q.rim[k]=rim;hit=true}
    if(hit){if(i<m0)m0=i;if(i>m1)m1=i;if(j<n0)n0=j;if(j>n1)n1=j}}
   if(m1<m0)continue;q.clock=trkSnowClock;q.hot=tick;const r=q.r;q.r=r?[Math.min(r[0],m0),Math.max(r[1],m1),Math.min(r[2],n0),Math.max(r[3],n1)]:[m0,m1,n0,n1]
  }
 }
 // A fallen body (since 1.8.61): limbs as capsules [from, to, radius]. It dents the snow where it really lies, also while it rolls.
 function body(key,limbs){
  const old=last.get(key),go=old&&tick-old.tick<3&&old.now.length===limbs.length,now=limbs.map(([a,b,r])=>[a.x,a.y-r,a.z,b.x,b.y-r,b.z,r]);last.set(key,{now,tick});
  now.forEach((s,i)=>{
   const p=go?old.now[i]:s,m=Math.max(Math.hypot(s[0]-p[0],s[2]-p[2]),Math.hypot(s[3]-p[3],s[5]-p[5])),n=m<3?clamp(Math.ceil(m/.14),1,5):1;if(go&&m<.006&&Math.abs(s[1]-p[1])<.006)return;
   for(let k=1;k<=n;k++){const q=j=>lerp(p[j],s[j],k/n),x0=q(0),y0=q(1),z0=q(2),x1=q(3),y1=q(4),z1=q(5),l=Math.hypot(x1-x0,z1-z0),h=Math.max(.05,l/2);
    if(Math.min(y0-hAt(x0,z0),y1-hAt(x1,z1))>-.015)continue;
    stamp({x:(x0+x1)/2,y:l<.1?Math.min(y0,y1):(y0+y1)/2,z:(z0+z1)/2,dx:l<.1?1:(x1-x0)/l,dz:l<.1?0:(z1-z0)/l,up:l<.1?0:(y1-y0)/l,w:s[6],nose:h,heel:h,push:0})}})
 }
 // Soles of a rider: [object, x, y, z in it, half width, front, back].
 const soles=(board,skis,deck,tread)=>board===1?[[deck,0,0,0,.15,.74,.74]]:board===2?[[tread,0,-.95,-.75,.25,.75,.8],[tread,.52,-.95,1.25,.05,.75,.75],[tread,-.52,-.95,1.25,.05,.75,.75]]:skis.map(o=>[o,0,0,0,.06,.94,.84]);
 const at=new V3(),ax=new V3(),Q=new T.Quaternion();
 // Called once per frame for every rider in deep snow, with the world matrices of the model up to date.
 function press(key,board,skis,deck,tread){
  const now=[],old=last.get(key);
  for(const [o,x,y,z,w,nose,heel] of soles(board,skis,deck,tread)){
   o.localToWorld(at.set(x,y,z));ax.set(0,0,1).applyQuaternion(o.getWorldQuaternion(Q));const l=Math.hypot(ax.x,ax.z);if(l<.5)continue;
   now.push({x:at.x,y:at.y,z:at.z,dx:ax.x/l,dz:ax.z/l,up:ax.y/l,w,nose,heel,push:0})}
  last.set(key,{now,tick,board});
  const go=old&&old.board===board&&tick-old.tick<3&&old.now.length===now.length;
  now.forEach((s,i)=>{
   const p=go&&old.now[i];let n=1,mx=0,mz=0,turn=0;
   if(p){mx=s.x-p.x;mz=s.z-p.z;const m=Math.hypot(mx,mz);turn=Math.atan2(p.dx*s.dz-p.dz*s.dx,p.dx*s.dx+p.dz*s.dz);
    if(m<.004&&Math.abs(turn)<.004&&Math.abs(s.y-p.y)<.006)return;
    const across=mx*s.dz-mz*s.dx;s.push=m>.01?clamp(across/m*1.5,-.9,.9):p.push;
    if(m<4&&Math.abs(turn)<1.2)n=Math.min(14,Math.max(1,Math.ceil(Math.abs(across)/.07),Math.ceil(Math.abs(turn)*s.nose/.08),Math.ceil(m/.6)))}
   for(let k=1;k<=n;k++){if(k===n){stamp(s);break}
    const f=k/n,dx=lerp(p.dx,s.dx,f),dz=lerp(p.dz,s.dz,f),l=Math.hypot(dx,dz)||1;stamp({...s,x:p.x+mx*f,y:lerp(p.y,s.y,f),z:p.z+mz*f,dx:dx/l,dz:dz/l,up:lerp(p.up,s.up,f)})}})
 }
 // Height of the snow against the untouched surface at a grid point, without the crumbs.
 const shape=(c,k)=>{const d=c.dig[k]*c.fill;return c.rim[k]*c.fill*(1-sstep(.01,.16,d))-d};
 const shapeAt=(i,j)=>{const x=Math.floor(i/NC),z=Math.floor(j/NC),c=chunks.get(ckey(x,z));return c?shape(c,(j-z*NC+1)*W+i-x*NC+1):0};
 // How deep a track lies here already, in metres.
 const dug=(x,z)=>{const i=Math.round(x/C0),j=Math.round(z/C0),a=Math.floor(i/NC),b=Math.floor(j/NC),c=chunks.get(ckey(a,b));return c?c.dig[(j-b*NC+1)*W+i-a*NC+1]*c.fill:0};
 function newSlot(){
  const n=NV1*NV1,buf=(g,name,size=3)=>{const a=new T.BufferAttribute(new Float32Array(n*size),size);a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a},I=new T.BufferAttribute(new Uint16Array(NC*NC*6),1);I.setUsage(T.DynamicDrawUsage);
  const g=new T.BufferGeometry(),l=new T.BufferGeometry(),s={c:null,pos:buf(g,'position'),nor:buf(g,'normal'),col:buf(g,'color'),cord:buf(g,'aCord'),top:buf(l,'position'),pull:buf(l,'aPull',1),I,cells:0,mask:new Uint16Array(NC*NC),
   has:new Uint8Array(W*W),base:new Float32Array(n*3),crumb:new Float32Array(W*W),h:new Float32Array(W*W),rows:null};
  g.setIndex(I);l.setIndex(I);g.boundingSphere=new T.Sphere(new V3(),SIZE);l.boundingSphere=g.boundingSphere;
  s.pit=new T.Mesh(g,skin);s.lid=new T.Mesh(l,lidMat);s.pit.receiveShadow=true;s.pit.renderOrder=-6;s.lid.renderOrder=-4;s.pit.visible=s.lid.visible=false;
  // Rows written but not yet on the graphics card: a chunk out of sight keeps collecting them.
  s.lid.onAfterRender=()=>{s.rows=null};scene.add(s.pit,s.lid);slots.push(s);return s
 }
 function take(c,s){if(s.c)s.c.slot=null;s.c=c;c.slot=s;c.stale=true;s.mask.fill(0);s.has.fill(0);s.cells=0;s.rows=null}
 function drop(s){if(s.c)s.c.slot=null;s.c=null;s.pit.visible=s.lid.visible=false;free.push(s)}
 const N2=new V3();
 // Brings the mesh of a chunk up to date inside the rectangle r (grid points −1..NC+1).
 function mesh(c,r){
  const s=c.slot,{h,has,crumb,base}=s,ox=c.x*NC,oz=c.z*NC,P0=s.pos.array,N0=s.nor.array,K0=s.col.array,D0=s.cord.array,L0=s.top.array;
  for(let j=Math.max(-1,r[2]-1);j<=Math.min(NC+1,r[3]+1);j++)for(let i=Math.max(-1,r[0]-1);i<=Math.min(NC+1,r[1]+1);i++){
   const k=(j+1)*W+i+1,dig=c.dig[k],rim=c.rim[k];if(dig<.002&&rim<.002){h[k]=0;continue}
   if(!(has[k]&1)){has[k]|=1;const X=(ox+i)*C0,Z=(oz+j)*C0;crumb[k]=.62*noise(X*3.1,Z*3.1)+.5*noise(X*7.7+9,Z*7.7)}
   h[k]=shape(c,k)+(rim*c.fill*(1-sstep(.01,.16,dig))*.8+Math.min(.012,dig*.1))*crumb[k]}
  // The low sun reaches further than one cell: everything on its far side is looked at again.
  const far=Math.ceil(.5/C0),i0=clamp(r[0]-2-(sunH.x>0?far:0),0,NC),i1=clamp(r[1]+2+(sunH.x<0?far:0),0,NC),j0=clamp(r[2]-2-(sunH.z>0?far:0),0,NC),j1=clamp(r[3]+2+(sunH.z<0?far:0),0,NC),ring=MOBILE?2:3;
  const hh=(i,j)=>i<-1||j<-1||i>NC+1||j>NC+1?shapeAt(ox+i,oz+j):h[(j+1)*W+i+1];
  const on=k=>c.dig[k]>.002||c.rim[k]>.002;let more=false;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const k=(j+1)*W+i+1;if(!(on(k)||on(k-1)||on(k+1)||on(k-W)||on(k+W)||on(k-W-1)||on(k-W+1)||on(k+W-1)||on(k+W+1)))continue;
   const v=(j*NV1+i)*3,X=(ox+i)*C0,Z=(oz+j)*C0;
   if(!(has[k]&2)){has[k]|=2;normalAt(X,Z,N2);base[v]=hAt(X,Z);base[v+1]=-N2.x/N2.y;base[v+2]=-N2.z/N2.y;for(let q=0;q<3;q++)K0[v+q]=Math.max(.74,bil(TCOL,X,Z,3,q))}
   const y=h[k],gx=base[v+1]+(2*(h[k+1]-h[k-1])+h[k+W+1]-h[k+W-1]+h[k-W+1]-h[k-W-1])/(8*C0),gz=base[v+2]+(2*(h[k+W]-h[k-W])+h[k+W+1]-h[k-W+1]+h[k+W-1]-h[k-W-1])/(8*C0),l=1/Math.hypot(gx,1,gz);
   P0[v]=L0[v]=X;P0[v+2]=L0[v+2]=Z;P0[v+1]=base[v]+y;L0[v+1]=base[v]+Math.max(0,y);s.pull.array[v/3]=sstep(.001,.03,(c.dig[k]+c.rim[k])*c.fill);N0[v]=-gx*l;N0[v+1]=l;N0[v+2]=-gz*l;
   let dark=0;const rise=base[v+1]*sunH.x+base[v+2]*sunH.z-sunH.tan;
   for(let q=1;q<=6;q++){const m=q*.085,U=i+sunH.x*m/C0,V=j+sunH.z*m/C0,I=Math.floor(U),J=Math.floor(V),u=U-I,w=V-J,a=lerp(lerp(hh(I,J),hh(I+1,J),u),lerp(hh(I,J+1),hh(I+1,J+1),u),w)-y+rise*m;if(a>dark)dark=a}
   const open=(hh(i+ring,j)+hh(i-ring,j)+hh(i,j+ring)+hh(i,j-ring))/4-y;
   D0[v]=sstep(0,.07,dark);D0[v+1]=Math.min(1,c.rim[k]*c.fill*14);D0[v+2]=clamp(open/.2,0,1)*.7+clamp(-y/.4,0,1)*.3}
  for(let j=Math.max(0,r[2]-1);j<=Math.min(NC-1,r[3]);j++)for(let i=Math.max(0,r[0]-1);i<=Math.min(NC-1,r[1]);i++){
   const m=j*NC+i,k=(j+1)*W+i+1;if(!(on(k)||on(k+1)||on(k+W)||on(k+W+1)))continue;
   if(!s.mask[m])s.mask[m]=++s.cells;const a=j*NV1+i,b=a+1,d=a+NV1,e=d+1,q=(s.mask[m]-1)*6;s.I.array.set(Math.abs(h[k]-h[k+W+1])<Math.abs(h[k+1]-h[k+W])?[a,d,e,a,e,b]:[a,d,b,b,d,e],q);more=true}
  if(more){s.I.needsUpdate=true;s.pit.geometry.setDrawRange(0,s.cells*6);s.lid.geometry.setDrawRange(0,s.cells*6)}
  s.rows=s.rows?[Math.min(s.rows[0],j0),Math.max(s.rows[1],j1)]:[j0,j1];
  for(const a of [s.pos,s.nor,s.col,s.cord,s.top,s.pull]){a.updateRange.offset=s.rows[0]*NV1*a.itemSize;a.updateRange.count=(s.rows[1]-s.rows[0]+1)*NV1*a.itemSize;a.needsUpdate=true}
  s.pit.geometry.boundingSphere.center.set((ox+NC/2)*C0,hAt((ox+NC/2)*C0,(oz+NC/2)*C0),(oz+NC/2)*C0);s.pit.visible=s.lid.visible=s.cells>0
 }
 const ALL=[-1,NC+1,-1,NC+1],todo=[];
 // After all riders are posed: press the player's own soles, then show what lies near the camera.
 function pitFrame(){
  if(P.mode==='ski'&&!Tumble.on(BONES)&&!isFoot()&&P.sink>.025)press('me',gear.board,SK.ski,deck,sledModel.tread);
  const l=Math.hypot(sunDir.x,sunDir.z)||1,key=sunDir.x.toFixed(3)+sunDir.z.toFixed(3);if(key!==sunH.key){sunH.x=sunDir.x/l;sunH.z=sunDir.z/l;sunH.tan=Math.max(.05,sunDir.y/l);sunH.key=key;for(const c of chunks.values())c.stale=true}
  // Falling snow slowly fills the tracks again.
  if(Math.abs(trkSnowClock-fillT)>2){fillT=trkSnowClock;for(const c of chunks.values()){const f=1-sstep(0,150,trkSnowClock-c.clock);if(f<=.02){if(c.slot)drop(c.slot);chunks.delete(c.k)}else if(f<c.fill-.01){c.fill=f;c.stale=true}}}
  todo.length=0;
  for(const c of chunks.values()){c.d=Math.hypot((c.x+.5)*SIZE-cam.position.x,(c.z+.5)*SIZE-cam.position.z);
   if(c.slot&&c.d>SEE+4)drop(c.slot);else if(c.d<SEE&&(!c.slot||c.stale))todo.push(c);else if(c.slot&&c.r){mesh(c,c.r);c.r=null}}
  if(todo.length){todo.sort((a,b)=>(b.hot===tick)-(a.hot===tick)||a.d-b.d);let n=0;
   for(const c of todo){if(c.hot!==tick&&++n>2)break;
    if(!c.slot){let s=free.pop();if(!s&&slots.length<SLOTS)s=newSlot();if(!s){s=slots.reduce((a,b)=>b.c.d>a.c.d?b:a);if(s.c.d<=c.d)break}take(c,s)}
    mesh(c,ALL);c.stale=false;c.r=null}}
  if(chunks.size>KEEP)for(const c of chunks.values()){if(c.slot)continue;chunks.delete(c.k);if(chunks.size<=KEEP)break}
  tick++
 }
 const drawFirst=o=>o.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.renderOrder=-5});
 return {stone,depth,wild,goal,road,frame,ride,streets:C,press,body,forget:key=>last.delete(key),dug,pitFrame,drawFirst,chunks,slots,SEE}
})();
