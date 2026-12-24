// Freeride · Village update (1.7.28): main street, side streets and a net of narrow paths, village square with Christmas market,
// church, hotel, ski rental and chalets. Since 1.8.24 streets and houses follow one plan (vilPlan) and the houses adapt to the natural ground.
// Everything coloured is merged into a few meshes; window glow uses WINMAT so it follows the time of day.
const VIL={glow:new T.MeshBasicMaterial({vertexColors:true}),sq:[40,1000],signs:[],streets:[]};

// Triangles must face up, whichever way a street was drawn.
function vilUp(g){g.computeVertexNormals();if(g.attributes.normal.getY(g.attributes.normal.count>>1)<0){const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}g.index.needsUpdate=true;g.computeVertexNormals()}return g}
// One street or path of the village net: bends are rounded with a spline. kind 0 = asphalt street, 1 = narrow path.
// vilSurface() draws them all together as one surface, so snow banks only lie where no other street runs (since 1.8.7).
const streetLines=[],streetBins=new Map(),SBIN=16,SREACH=7;
function vilLine(ctrl){
 const S=[],at=i=>ctrl[clamp(i,0,ctrl.length-1)];
 for(let i=0;i<ctrl.length-1;i++){
  const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],n=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/1.8));
  for(let k=0;k<n+(i===ctrl.length-2);k++){const t=k/n;
   S.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))}}
 return S
}
function vilRoad(S,w,kind=0){
 const id=VIL.streets.length;VIL.streets.push({S,w,kind});
 for(let i=1;i<S.length;i++){
  const a=S[i-1],b=S[i],seg={a,b,w,id,kind},r=w/2+SREACH;streetLines.push(seg);
  for(let p=Math.floor((Math.min(a[0],b[0])-r)/SBIN);p<=Math.floor((Math.max(a[0],b[0])+r)/SBIN);p++)
   for(let q=Math.floor((Math.min(a[1],b[1])-r)/SBIN);q<=Math.floor((Math.max(a[1],b[1])+r)/SBIN);q++){
    const key=p*4096+q,l=streetBins.get(key);l?l.push(seg):streetBins.set(key,[seg])}
 }
}
// ── Plan ─────────────────────────────────────────────────────────────────────
// The grown village since 1.8.24: the old net of main street, lift streets and winding paths, the old houses in their old corners.
// The mountain comes first: no ground is moved for a house. Each one looks along the paths near its old place for the spot where
// it fits the slope best, turns its door to that path and lets the uphill side sink into the snow a little (Houses.chalet).
// The two huts on the mountain stand on the flattest spot beside their old place, door towards the level side (since 1.8.21).
const HUTS=[[-6,-256,16,11,6,PI*1.75,true],[-332,-68,12,9,5,PI*1.5,true]];
// Old place, width, depth, height, big: the houses of 1.4.2, then those around the square and along the road south.
const VHOMES=[[-287,916,8.6,7.3,5.4],[383,873,7.6,7.4,5.6],[-185,929,9.4,7.2,4.6],[-94,933,8,8.4,5.2],[-207,935,9.9,7.8,4.6],[308,870,8,7.8,4.7],[-325,870,9.4,7.1,5.9],[228,906,7.8,6.4,4.7],[-362,879,8.5,7.2,5.1],[258,931.5,8.8,6.9,5.4],[-309,922,8.7,6.9,5.8],[4,870,7.2,7.2,4.6],[187,931,9.6,6.2,5.4],[63,918.5,9.9,6.7,4.8],[-334,906,9.3,8.2,5.2],[-341,885,9,6.6,5.8],[297,872,9.1,8.6,5.8],[-240,894,7.4,7.4,5.5],[-40,925,10.1,8.2,5.5],[158,915,10.4,8.6,5.8],[29,923.5,9.6,6.7,4.5],[291,913,7.8,8.4,4.5],
 [208,988,14,10,6,true],[-232,987,9.6,7.4,5.4],[-178,986,8.2,7.6,5],[-6,990,9,7.6,5.2],[86,989,9.4,7.4,5.6],[170,988,8.6,8,5],[268,984,8.8,7.8,5.4],[10,1042,8.8,7.6,5.4],[72,1050,9.4,7.8,5.8],[12,1078,8.2,7.2,5],[82,1092,9,7.6,5.2],[-40,1050,9.8,8,5.6],[-30,1090,8.4,7.4,5],[132,1060,9.2,7.6,5.4],[-90,1030,8.6,7.2,5.2],[180,1035,9,7.8,5.6],
 // Neighbours since 1.8.24, so every corner of the village is a small group along its path.
 [402,908,8.4,7.2,5.3],[368,906,9.1,7.4,5.6],[-74,907,8.6,7.2,5.2],[-112,904,9.2,7.6,5.4],[211,933,8.2,7.2,5.1],[24,872,8.8,7.2,5.4],[-260,915,9,7.4,5.5],[-58,924,8.4,7,4.8],[226,1016,9.2,7.6,5.5],[-208,992,8.8,7.4,5.2],[-162,1018,9.4,7.6,5.6],[88,950,8.6,7.2,5.2],[244,1010,8.4,7.4,5.4],[30,1066,9,7.4,5.5],[-72,1046,8.8,7.2,5.3],[118,1086,8.6,7.2,5.2],[150,1082,9.2,7.6,5.6],[160,1038,8.6,7.2,5.4],[-28,948,9.2,7.6,5.6],[152,946,9,7.4,5.4],[66,1094,8.4,7.2,5.2],[-18,1076,8.8,7.4,5.4],[106,980,8.4,7,5.2],[264,1000,8.8,7.4,5.5]];
// Houses that were built as one block: x, z, half width, half depth. Church (along the slope, tower and door to the square), hotel, ski rental, summit lodge.
const VBIG=[[-40,1006,17,6.5],[126,1001,14.5,8.5],[-112,987,8,6],[16,988,8,7]];
function vilPlan(){
 if(VIL.plan)return VIL.plan;
 const roads=[],homes=[],road=(pts,w,lamp=0)=>roads.push({S:vilLine(pts),w,lamp});
 if(ZT)for(const r of Zirbe.ROADS)road(...r);else{
 // Main street and the streets to the lifts and to the south.
 road([[-413,954],[-385,952],[-315,957],[-245,964],[-165,962],[-90,966],[-20,964],[40,968],[110,964],[180,961],[250,964],[320,958],[385,953],[445,956]],8,26);
 road([[-139,963],[-136,942],[-132,920],[-136,898],[-143,876],[-141,856]],5,30);
 road([[110,964],[114,942],[113,920],[107,898],[109,874],[107,848]],5,30);
 road([[344,956],[349,936],[347,914],[339,892],[342,868],[353,848]],5,30);
 road([[40,1014],[42,1034],[47,1056],[49,1078],[55,1104],[69,1132],[80,1158]],6.5,28);
 road([[40,967],[40,986]],7);road([[79.5,1157],[80,1159]],16);
 // West: a loop around the five old houses, linked by a path behind the houses to the lift street.
 road([[-300,957],[-297,936],[-298,915],[-306,899],[-321,893],[-337,895.6],[-351,896],[-364,893],[-375,902],[-378,921],[-372,940],[-366,954]],3,34);
 road([[-320,893],[-316,884],[-318,876.5]],2.6);
 road([[-299,908],[-284,900],[-266,903],[-246,904],[-228,905],[-211,898],[-194,898],[-175,905],[-156,908],[-134,908]],3,34);
 road([[-228,963],[-223,945],[-221,925],[-228,905]],3);
 road([[-194,898],[-196,915],[-195,932],[-196,948],[-200,963]],3,40);
 // Middle north: past the old houses to the Parkbügel street.
 road([[-133,914],[-118,916],[-100,921],[-80,918],[-60,911],[-41,912],[-25,918],[-13,930],[-9,947],[-15,965]],3,34);
 road([[-40,912],[-29,897],[-14,885],[3,878],[21,884],[37,894],[46,908],[47,926],[45,946],[49,967]],3,34);
 road([[46,907],[62,905],[80,908],[96,912],[113,914]],3);
 // East: behind the houses, down to the Peak Three Lift and round the last house.
 road([[113,922],[130,927],[148,926],[165,924],[177,917],[193,914],[210,918],[228,918],[245,915],[262,917],[276,922],[289,923.5],[305,921],[326,917],[347,915]],3,36);
 road([[208,962],[209,945],[205,930],[210,918]],3);
 road([[284,961],[277,945],[274,931],[276,922],[271,906],[276,891],[288,883],[304,881.5],[322,884],[340,893]],3,36);
 road([[275,893],[268,878],[258,868]],3);
 road([[343,903],[357,899],[369,889],[383,882.5],[396,886],[404,900],[404,918],[398,936],[396,954]],3,36);
 // South-west: church, shop and the houses in the second row.
 road([[24,1003],[7,1005],[-10,1010],[-23,1022],[-39,1030],[-57,1031],[-72,1025],[-79,1011],[-76,995],[-71,981],[-74,966]],3.4,32);
 road([[-38,966],[-42,978],[-38,989],[-26,998],[-12,1008]],3);
 road([[-23,1021],[-17,1038],[-14,1055],[-12,1070],[-9,1088],[2,1098],[19,1101],[37,1099],[54,1101]],3,34);
 road([[-12,1070],[-26,1074],[-44,1071],[-57,1060],[-61,1046],[-57,1031]],3);
 road([[-79,1011],[-98,1007],[-124,1003],[-150,1006],[-178,1001],[-205,1004],[-232,999],[-249,991],[-256,977],[-252,963]],3,36);
 road([[-150,1006],[-146,985],[-151,963]],3);
 // South-east: behind the hotel, with a side path down to the southern street.
 road([[56,1003],[74,1008],[92,1015],[110,1020],[128,1020],[145,1015],[153,1001],[152,983],[157,963]],3.4,32);
 road([[146,1015],[161,1021],[179,1024],[197,1021],[215,1011],[232,1003],[246,996],[253,982],[250,964]],3,36);
 road([[111,1020],[107,1036],[110,1053],[105,1068],[93,1077],[76,1078],[61,1080],[49,1077]],3,34);
 road([[107,1065],[120,1073],[136,1073],[153,1066],[164,1051],[165,1036],[161,1021]],3);
 }
 // Distance to the nearest street edge, for every street.
 const way=(x,z)=>{let e=Math.hypot(x-VIL.sq[0],z-VIL.sq[1])-19.5;for(const r of roads)for(let i=0;i<r.S.length;i+=2){const p=r.S[i],d=Math.hypot(x-p[0],z-p[1])-r.w/2;if(d<e)e=d}return e};
 for(const [ox,oz,w,d,h,big] of VHOMES){
  const k=homes.length,R=Math.hypot(w,d)/2;let best=null;
  for(const r of roads)for(let i=1;i<r.S.length-1;i+=2){
   const p=r.S[i];if(Math.hypot(p[0]-ox,p[1]-oz)>32)continue;
   const a=r.S[Math.max(0,i-3)],q=r.S[Math.min(r.S.length-1,i+3)],l=Math.hypot(q[0]-a[0],q[1]-a[1])||1,nx=-(q[1]-a[1])/l,nz=(q[0]-a[0])/l;
   for(const s of [-1,1]){
    const back=r.w/2+(r.w<4?2.9:4.3)+.8*noise(k*1.7,3.1)+d/2,x=p[0]+nx*s*back,z=p[1]+nz*s*back,off=Math.hypot(x-ox,z-oz);if(off>26||best&&off>best.cost)continue;
    if(homes.some(o=>Math.hypot(o.x-x,o.z-z)<R+Math.hypot(o.w,o.d)/2+3.2)||VBIG.some(o=>Math.abs(x-o[0])<o[2]+R+1.5&&Math.abs(z-o[1])<o[3]+R+1.5))continue;
    const rot=Math.atan2(-nx*s,-nz*s)+.09*noise(k*2.3,8.8),c=Math.cos(rot),n=Math.sin(rot);let ok=EDGE[vIdx(x,z)]>20&&!Stations.near(x,z,R+3);
    for(const u of [-.5,0,.5])for(const v of [-.5,.5])if(ok&&way(x+u*(w+1.6)*c+v*(d+1.6)*n,z-u*(w+1.6)*n+v*(d+1.6)*c)<.9)ok=false;
    if(!ok)continue;
    const [lo,hi]=vilGround(x,z,w,d,rot),cost=off+Math.max(0,hi-lo-.6)*12;if(!best||cost<best.cost)best={x,z,w,d,h,rot,big:!!big,cost,fall:hi-lo}}}
  if(best)homes.push(best)}
 return VIL.plan={roads,homes}
}
// Everything about the asphalt at one point: e = metres to its edge (negative on it), lat = place across the street (0 middle, 1 edge),
// ruts = how clearly wheel tracks show (none at crossings), path = share of narrow path.
const roadHit={e:9,lat:0,ruts:0,path:0},roadNear=[];
function roadInfo(x,z){
 const R=roadHit;R.e=9;R.lat=R.ruts=R.path=0;roadNear.length=0;
 const l=streetBins.get(Math.floor(x/SBIN)*4096+Math.floor(z/SBIN));
 if(l)for(const s of l){
  const {a,b}=s,u=b[0]-a[0],v=b[1]-a[1],t=clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1),0,1),d=Math.hypot(x-a[0]-t*u,z-a[1]-t*v),e=d-s.w/2;
  let o;for(const q of roadNear)if(q.id===s.id){o=q;break}
  if(!o)roadNear.push({id:s.id,e,d,w:s.w,kind:s.kind});else if(e<o.e){o.e=e;o.d=d}
 }
 const sq=Math.hypot(x-VIL.sq[0],z-VIL.sq[1])-18.5;if(sq<SREACH)roadNear.push({id:-1,e:sq,d:0,w:37,kind:0});
 if(!roadNear.length)return R;
 // Smooth union: where two streets meet, the corner between them gets a round curve instead of a sharp one.
 let e=9,first=null,second=9,sw=0,sp=0;
 for(const q of roadNear){const h=Math.max(0,4.6-Math.abs(e-q.e))/4.6;e=Math.min(e,q.e)-h*h*1.15*(e<9?1:0);
  if(!first||q.e<first.e){if(first)second=Math.min(second,first.e);first=q}else second=Math.min(second,q.e);
  const g=Math.exp(-1.3*q.e);sw+=g;sp+=g*q.kind}
 R.e=e;R.lat=Math.min(1.5,first.d/(first.w/2));R.path=sp/sw;R.ruts=first.id<0||first.kind?0:sstep(1.2,4.5,second-first.e);
 return R
}
const streetAt=(x,z)=>roadInfo(x,z).e<.02;
function vilSurface(){
 const H=Powder.streets,c=H.c=MOBILE?1:.72,TILE=96,tiles=new Map(),seen=new Set();
 for(const s of streetLines){const r=s.w/2+2.2;
  for(let i=Math.floor((Math.min(s.a[0],s.b[0])-r)/c);i<=(Math.max(s.a[0],s.b[0])+r)/c;i++)for(let j=Math.floor((Math.min(s.a[1],s.b[1])-r)/c);j<=(Math.max(s.a[1],s.b[1])+r)/c;j++)seen.add(i*8192+j)}
 {const [x,z]=VIL.sq,r=21;for(let i=Math.floor((x-r)/c);i<=(x+r)/c;i++)for(let j=Math.floor((z-r)/c);j<=(z+r)/c;j++)seen.add(i*8192+j)}
 const E=new Map(),val=(i,j)=>{const k=i*8192+j;let v=E.get(k);if(!v){const x=i*c,z=j*c,q=roadInfo(x,z);E.set(k,v=[x,z,q.e,q.lat,q.ruts,q.path])}return v};
 for(const k of seen){
  const i=Math.floor(k/8192),j=k-i*8192,q=[val(i,j),val(i,j+1),val(i+1,j),val(i+1,j+1)];
  if(Math.min(q[0][2],q[1][2],q[2][2],q[3][2])>1.6)continue;
  const tk=Math.floor(i*c/TILE)+','+Math.floor(j*c/TILE);let t=tiles.get(tk);if(!t)tiles.set(tk,t={P:[],A:[],I:[],M:new Map()});
  const id=q.map((v,n)=>{const key=(i+(n>>1))*8192+j+(n&1);let m=t.M.get(key);
   if(m==null){m=t.P.length/3;t.M.set(key,m);const [x,z,e]=v,soft=noise(x*.31,z*.31),bank=(.2+.13*soft)*sstep(.05,.62,e)*(1-sstep(.7,1.5,e));
    const y=hAt(x,z)+.05-.02*sstep(0,1.4,e)+bank;t.P.push(x,y,z);H.y.set((i+(n>>1))*8192+j+(n&1),y);t.A.push(v[2],v[3],v[4],v[5])}return m});
  t.I.push(id[0],id[1],id[2],id[2],id[1],id[3])
 }
 let tris=0;
 for(const t of tiles.values()){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(t.P,3));g.setAttribute('road',new T.Float32BufferAttribute(t.A,4));g.setIndex(t.I);vilUp(g);tris+=t.I.length/3;
  const m=new T.Mesh(g,VIL.road);m.receiveShadow=true;m.renderOrder=-1;scene.add(m)}
 VIL.tris=tris
}

// Ground under a footprint: lowest and highest point, so plinths reach into the slope.
function vilGround(x,z,w,d,ry){let lo=1e9,hi=-1e9;const c=Math.cos(ry),s=Math.sin(ry);
 for(const u of [-.5,-.25,0,.25,.5])for(const v of [-.5,-.25,0,.25,.5]){const px=x+u*w*c+v*d*s,pz=z-u*w*s+v*d*c,h=hAt(px,pz);lo=Math.min(lo,h);hi=Math.max(hi,h)}return[lo,hi]}

// A building is drawn in local space: parts (timber colours), lamps (window glow) and lights (coloured, always lit).
const VPLINTH=.8; // height of the ground floor above the highest ground
function vilBuild(x,z,w,d,ry,draw,top){
 const [lo,hi]=vilGround(x,z,w,d,ry),out={parts:[],fine:[],glass:[],lights:[]},{parts,lights}=out,lamps=out.glass,B=Houses.B,
  ground=(u,v)=>hAt(...spin(x,z,ry,u,v))-lo,stairs=(u,top,v0,w,o)=>{Houses.stairs((a,b,c,p,q,r,col,rx=0)=>parts.push([B,col,M4(a,b,c,p,q,r,0,rx)]),ground,u,top,v0,w,{dir:-1,...o}),Houses.solidStairs(x,z,ry,lo)};
 const box=(px,py,pz,sx,sy,sz,col,r=0)=>parts.push([B,col,M4(px,py,pz,sx,sy,sz,r)]);
 const win=(px,py,pz,sx,sy,sz,r=0)=>lamps.push([B,'#fff2dc',M4(px,py,pz,sx,sy,sz,r),2]);
 const lit=(px,py,pz,s,col)=>lights.push([B,col,M4(px,py,pz,s,s,s)]);
 const h0=hi-lo+VPLINTH;box(0,(h0-1)/2,0,w+.5,h0+1,d+.5,'#8f8a84');draw({box,win,lit,parts,h0,B,out,ground,stairs,wall:(side,half)=>Houses.facade(out,side,half)});
 const g=Houses.raise(out,x,lo,z,ry,x*.013+z*.007);
 addRect(x,z,(w+.5)/2,(d+.5)/2,ry,lo+h0+top,.2);return g}

// Snowy gable roof, ridge along local z; a dark eave board underneath shows the edge.
function vilRoof(parts,y,w,d,h,rot=0,col='#f2f6fb'){
 parts.push([roofGeo(w,d,h),col,M4(0,y,0,1,1,1,rot)]);
 parts.push([new T.BoxGeometry(1,1,1),'#4b2b21',M4(0,y-.12,0,rot?d:w,.25,rot?w:d,0)])}

// A sign: text painted on a canvas, lit a little at night through its own material.
function vilSign(text,w,h,bg,fg){
 const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const x=c.getContext('2d');
 x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.strokeStyle=fg;x.lineWidth=10;x.strokeRect(10,10,c.width-20,c.height-20);
 x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';let fs=c.height*.62;x.font='800 '+fs+'px Barlow Condensed, Arial Narrow, sans-serif';
 while(x.measureText(text).width>c.width*.86&&fs>8){fs-=2;x.font='800 '+fs+'px Barlow Condensed, Arial Narrow, sans-serif'}x.fillText(text,c.width/2,c.height/2+fs*.04);
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;t.generateMipmaps=false;t.minFilter=T.LinearFilter;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.15,roughness:.6}));VIL.signs.push(m.material);return m}

// ── Buildings ────────────────────────────────────────────────────────────────
const spin=(x,z,ry,u,v)=>[x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry)];
// Snow lies on everything that faces up, except where the wind took it.
const snowOn=(col,k=.55)=>(x,y,z,ny)=>ny>k+.25*noise(x*1.7+y,z*1.7)?'#eef5fc':col;
function vilChurch(x,z,ry){
 const g=vilBuild(x,z,10,18,ry,({box,lit,parts,h0,out,wall,ground,stairs})=>{
  const H=8,white='#efe8db',stone='#b9ad98',tz=-11.3,fine=out.fine,bit=(a,b,c,p,q,r,col)=>fine.push([Houses.B,col,M4(a,b,c,p,q,r)]);
  box(0,h0+H/2,0,10,H,18,white);box(0,h0+.45,0,10.2,.9,18.2,'#a59c8e');box(0,h0+H-.15,0,10.3,.35,18.3,stone);
  Houses.roof(parts,fine,h0+H,11.6,19.4,5.2,{wall:10,deep:18,col:white,seed:3,th:.46});
  for(const side of [2,3]){const F=wall(side,5);for(let i=0;i<4;i++)F.arch(-6+i*4,h0+4.5,1.2,3.6,{frame:stone});
   for(let i=0;i<5;i++){F.box(-8+i*4,h0+1.2,.25,.8,9.6,.5,white);F.box(-8+i*4,h0+6.1,.22,.84,.16,.5,'#f5fbff')}}
  {const F=wall(0,9);F.arch(0,h0+5,1.6,4,{frame:stone});F.arch(0,h0+10,.9,1.6,{frame:stone,bars:1})}
  // Tower at the front (local -z): plinth, cornices, corner stones, clocks, bell windows and a copper onion with a golden cross.
  {const b=Math.min(0,ground(-2.5,tz-2.5),ground(2.5,tz-2.5))-.6;box(0,(h0+b)/2,tz,5.1,h0-b,5.1,'#8f8a84')}
  box(0,h0+11,tz,4.6,22,4.6,'#f3ede2');box(0,h0+.6,tz,4.9,1.2,4.9,'#a59c8e');
  for(const y of [8.6,14.6,22.1]){box(0,h0+y,tz,5,.3,5,stone);box(0,h0+y+.2,tz,4.9,.1,4.9,'#f5fbff')}
  for(const a of [-1,1])for(const b of [-1,1])for(let i=0;i<30;i++)bit(a*(2.32-(i%2)*.1),h0+1.6+i*.7,tz+b*(2.32-(1-i%2)*.1),.5+(i%2)*.2,.6,.5+(1-i%2)*.2,'#d5cab6');
  const T4=[[0,0],[1,PI],[2,PI/2],[3,-PI/2]];
  for(const [side,a] of T4){
   const at=(u,y,n,m)=>M4(u*Math.cos(a)+(2.3+n)*Math.sin(a),h0+y,tz-u*Math.sin(a)+(2.3+n)*Math.cos(a),1,1,1,a).multiply(m),put=(geo,col,u,y,n,m,list=parts)=>list.push([geo,col,at(u,y,n,m)]);
   const disc=(r,h)=>new T.CylinderGeometry(r,r,h,MOBILE?16:28),face=M4(0,0,0,1,1,1,0,PI/2);
   put(disc(1.32,.12),'#2d3338',0,17.2,.04,face);put(disc(1.18,.14),'#fbf8ee',0,17.2,.06,face);
   for(let i=0;i<12;i++){const t=i/12*TAU;put(Houses.B,'#23282c',Math.sin(t)*.98,17.2+Math.cos(t)*.98,.14,M4(0,0,0,.07,i%3?.16:.26,.03,0,0,-t),fine)}
   put(Houses.B,'#23282c',.24,17.42,.16,M4(0,0,0,.1,.72,.04,0,0,-.85));put(Houses.B,'#23282c',-.12,17.7,.17,M4(0,0,0,.07,1.05,.04,0,0,.24));
   const F=wall(side,2.3),q=F.m;// bell window: a dark round arch with slats
   out.glass.push([new T.BoxGeometry(),'#fff2dc',at(0,20.2,.02,M4(0,0,0,1.2,1.9,.04)),2]);for(let i=0;i<6;i++)put(Houses.B,'#4d3524',0,19.45+i*.31,.09,M4(0,0,0,1.24,.06,.2,0,.5),fine);
   for(const s of [-1,1])put(Houses.B,stone,s*.72,20.2,.05,M4(0,0,0,.22,2.2,.16));put(Houses.B,stone,0,21.35,.05,M4(0,0,0,1.8,.24,.18))
  }
  const onion=new T.LatheGeometry([[2.75,0],[2.6,.25],[2.2,.5],[2.25,.9],[2.55,1.6],[2.6,2.3],[2.3,3.2],[1.6,4.1],[.9,4.8],[.45,5.6],[.2,6.8],[.1,8]].map(p=>new T.Vector2(p[0],p[1])),MOBILE?12:22);
  parts.push([onion,snowOn('#4c8069',.6),M4(0,h0+22.3,tz)],[new T.SphereGeometry(.26,10,8),'#d9b44a',M4(0,h0+30.4,tz)]);
  box(0,h0+31.6,tz,.14,2.2,.14,'#d9b44a');box(0,h0+32,tz,1.1,.14,.14,'#d9b44a');
  // Portal with steps and two lanterns.
  const F={box:(u,y,n,a,b,c,col)=>box(-u,h0+y,tz-2.3-n,a,b,c,col)};
  F.box(0,1.75,.06,2.5,3.5,.2,stone);F.box(0,3.6,.25,2.9,.22,.7,'#5b3a24');F.box(0,3.78,.25,2.8,.16,.66,'#f5fbff');for(const s of [-1,1]){F.box(s*.5,1.5,.16,.96,3,.12,'#6b3f24');for(const y of [.8,1.6,2.4])F.box(s*.5,y,.24,.7,.5,.04,'#4b2b1b');F.box(s*1.75,2.5,.2,.2,.36,.2,'#23282c');lit(s*1.75,h0+2.5,tz-2.64,.16,'#ffd27a')}
  stairs(0,h0+.02,tz-2.3,3.6,{deep:1.7,col:'#a59c8e'})
 },20);addRect(...spin(x,z,ry,0,-11.3),2.5,2.5,ry,hAt(x,z)+30,.2);
 Houses.spots.push([...spin(x,z,ry,0,-15.2),5,.9]);return g}

function vilHotel(x,z,ry){
 const w=26,d=13;const g=vilBuild(x,z,w,d,ry,({box,lit,parts,h0,out,wall,stairs})=>{
  const plaster='#ece4d4',wood='#8f5a33',dark='#4b2d1c',shut='#2f5a4a',fr='#f6f0e4';
  box(0,h0+1.8,0,w,3.6,d,plaster);box(0,h0+.35,0,w+.2,.7,d+.2,'#9a948b');box(0,h0+3.6+3.4,0,w,6.8,d,wood);
  Houses.roof(parts,out.fine,h0+10.4,d+2.8,w+2.4,4.8,{turn:PI/2,wall:d,deep:w,col:'#7d4c2a',seed:5,th:.5});
  for(const side of [0,1]){const F=wall(side,d/2);
   for(let i=0;i<9;i++){const a=-w/2+(i+.5)*w/9;if(side===0||i!==4)F.window(a,h0+1.95,1.35,1.6,{frame:fr,shut:null});for(const y of [5.2,8.5])F.window(a,h0+y,1.15,1.85,{frame:fr,shut:i%2?shut:null,snow:false})}
   for(const y of [4,7.3])F.balcony(0,h0+y,w-.5,1.7,{wood:'#9a6238',dark});F.box(0,h0+3.6,.06,w+.1,.24,.16,dark);
   for(let i=0;i<=9;i+=3)F.box(-w/2+i*w/9+(i?-.12:.12)*(i===9||!i),h0+7,.06,.26,6.8,.16,dark)}
  for(const side of [2,3]){const F=wall(side,w/2);for(let j=0;j<3;j++)for(const u of [-4,0,4])F.window(u,h0+(j?2+j*3.3:1.95),1.15,1.6,{frame:fr,shut});
   F.window(0,h0+12.1,1.6,1.5,{frame:fr,shut});F.box(0,h0+3.6,.06,d+.1,.24,.16,dark);for(const s of [-1,1])F.bit(s*2.9,h0+12,.06,.16,4.2,.1,dark,-s*.6)}
  // Porch with posts, glazed double door, stairs, lanterns and a string of coloured lights.
  const P=wall(1,d/2);P.box(0,h0+3.9,1.6,6.2,.3,3.4,dark);P.box(0,h0+4.16,1.6,6.1,.28,3.3,'#f3f8fd');for(const s of [-1,1]){P.box(s*2.8,h0+1.9,3,.28,3.8,.28,dark);P.bit(s*2.35,h0+3.35,3,.14,1.1,.14,dark,s*.8);P.lantern(s*1.95,h0+2.4);P.box(s*.62,h0+1.45,.08,1.18,2.9,.12,'#5b3520');P.glass(s*.62,h0+1.7,.16,.86,1.9,2);P.bit(s*.12,h0+1.4,.22,.06,.5,.08,'#d9b44a')}
  stairs(0,h0+.02,-d/2,6.4,{deep:3.4,tread:.34});
  for(let i=0;i<40;i++){const t=i/39;lit((t-.5)*(w-1),h0+3.3-.25*Math.abs(Math.sin(t*PI*6)),-d/2-1.85,.11,['#ffb642','#ff5a5a','#7ad1ff','#b6ff7a'][i%4])}
  for(const u of [-8,6])box(u,h0+13.6,2.4,1,3,1,'#8b857d'),box(u,h0+15.15,2.4,1.25,.1,1.25,'#50555a'),box(u,h0+15.3,2.4,1.16,.2,1.16,'#f5fbff')
 },8);
 const [lo,hi]=vilGround(x,z,w,d,ry),s=vilSign(ZT?'HOTEL ZIRBE':'HOTEL SUMMIT',9,1.6,'#13233a','#f5d58a'),hold=new T.Group();hold.add(s);
 hold.position.set(x,lo,z);hold.rotation.y=ry;s.position.set(0,hi-lo+VPLINTH+5.2,-d/2-3.36);s.scale.setScalar(.72);s.rotation.y=PI;scene.add(hold);
 Houses.spots.push([...spin(x,z,ry,0,-d/2-3),7,1],[...spin(x,z,ry,-8,-d/2-2),5,.45],[...spin(x,z,ry,8,-d/2-2),5,.45]);return g}

function vilShop(x,z,ry){
 const w=13,d=9,g=vilBuild(x,z,w,d,ry,({box,parts,h0,out,wall,ground,stairs})=>{
  const dark='#4b2d1c';box(0,h0+2.4,0,w,4.8,d,'#d9cbb4');box(0,h0+.3,0,w+.2,.6,d+.2,'#9a948b');box(0,h0+4.1,0,w+.06,1.5,d+.06,'#8f5a33');
  Houses.roof(parts,out.fine,h0+4.8,w+1.8,d+2.2,3.5,{wall:w,deep:d,col:'#7d4c2a',seed:8});
  const F=wall(1,d/2);// shown from outside: u runs the other way round
  F.window(2.6,h0+1.95,5.2,2.5,{frame:'#2a3a4a',mode:2,bars:0});F.window(-3.6,h0+1.95,2.9,2.5,{frame:'#2a3a4a',mode:2,bars:0});F.door(-1.2,h0+.05,1.25,2.6,{col:'#2a3a4a',frame:'#1d2a36'});
  for(let i=0;i<5;i++){F.bit(.7+i*.95,h0+1.75,.1,.1,1.9,.05,['#ff6b1a','#2f80ff','#ffd23a','#e84393','#20c997'][i]);F.bit(.85+i*.95,h0+1.75,.1,.1,1.9,.05,['#ff6b1a','#2f80ff','#ffd23a','#e84393','#20c997'][i])}
  F.box(0,h0+3.35,.75,w,.12,1.5,'#ff6b1a');F.box(0,h0+3.46,.75,w-.1,.14,1.45,'#f5fbff');F.lantern(-2.15,h0+2.4);
  for(const s of [0,2,3]){const G=wall(s,s?w/2:d/2);for(const u of s?[-2.6,0,2.6]:[-4,0,4])G.window(u,h0+2.1,1.2,1.5,{frame:'#f3ede2',shut:'#3d5a73'})}
  F.window(0,h0+6,1.5,1.2,{frame:'#f3ede2'});
  // Ski rack on the snow beside the stairs, skis in bright colours.
  const rz=-d/2-2.3,ry0=x=>Math.min(ground(x,rz-.3),ground(x,rz+.3));
  for(const x of [-5.4,-3,-.6]){const y=ry0(x);box(x,y+.55,rz,.12,1.7,.12,dark);box(x,y+.06,rz,.14,.14,1.1,dark)}
  {const a=ry0(-5.4),b=ry0(-.6),l=Math.hypot(4.8,b-a);for(const h of [.55,1.28])parts.push([Houses.B,dark,M4(-3,(a+b)/2+h,rz,l+.2,.1,.1,0,0,Math.atan2(b-a,4.8))])}
  for(let i=0;i<9;i++){const x=-5.1+i*.52;for(const e of [0,.11])parts.push([Houses.B,['#ff6b1a','#2f80ff','#ffd23a','#e84393','#20c997'][i%5],M4(x+e,ry0(x)+.9,rz-.16,.085,1.85,.035,0,.08)])}
  stairs(1.2,h0+.05,-d/2,2.4)
 },4);
 const [lo,hi]=vilGround(x,z,w,d,ry),s=vilSign('SKI RENTAL',7,1.3,'#ff6b1a','#ffffff'),hold=new T.Group();hold.add(s);
 hold.position.set(x,lo,z);hold.rotation.y=ry;s.position.set(0,hi-lo+VPLINTH+4.2,-d/2-.16);s.rotation.y=PI;scene.add(hold);
 Houses.spots.push([...spin(x,z,ry,-2.6,-d/2-2),5.5,.9],[...spin(x,z,ry,3.4,-d/2-2),4.5,.8]);return g}

// Market stall: wooden booth, glowing counter, striped roof in its own colour.
function vilStall(parts,lamps,lights,x,y,z,ry,col,no=0){
 const B=Houses.B,W=M4(x,y,z,1,1,1,ry),L=(u,h,v,sx=1,sy=1,sz=1,rx=0)=>W.clone().multiply(M4(u,h,v,sx,sy,sz,0,rx));
 const box=(u,h,v,sx,sy,sz,cl,rx=0)=>parts.push([B,cl,L(u,h,v,sx,sy,sz,rx)]);
 box(0,.2,0,3.2,1.6,2.2,'#8f5a33');box(0,1.7,.95,3.2,1.6,.14,'#7a4b2b');for(const u of [-1.55,1.55])box(u,1.7,.35,.1,1.6,1.2,'#7a4b2b');box(0,1.06,-1.1,3.4,.1,.6,'#b57a45');
 for(const u of [-1.5,1.5])for(const v of [-1,1])box(u,1.2,v,.14,3,.14,'#5c3a22');
 // Gable roof since 1.8.21: ridge along the counter, striped cloth falling to the front and the back, so snow and water run off outside.
 const tilt=.5,half=1.62,eave=half*Math.cos(tilt),drop=half*Math.sin(tilt),top=3.48,turned=(h,s=1)=>L(0,h,0).multiply(M4(0,0,0,s,1,s,PI/2));
 for(const u of [-1.5,1.5])parts.push([roofGeo(2.4,.1,1.2*Math.tan(tilt)),'#6b4327',L(u,2.75,0).multiply(M4(0,0,0,1,1,1,PI/2))]);
 box(0,top-.14,0,3.2,.1,.1,'#5c3a22');for(const s of [-1,1])box(0,2.72,s*1.02,3.2,.1,.1,'#5c3a22');
 for(let i=0;i<8;i++)for(const s of [-1,1]){const u=-1.75+(i+.5)*.4375,cl=i%2?'#f6f1e6':col;box(u,top-drop/2,s*eave/2,.4375,.05,half,cl,s*tilt);box(u,top-drop-.12,s*(eave-.02),.4375,.26,.04,cl)}
 parts.push([Houses.snowCap(2*eave-.5,3.3,(eave-.25)*Math.tan(tilt),.17,no),'#f5fafe',turned(top-(eave-.25)*Math.tan(tilt)+.02)]);
 // Goods: mugs and gingerbread stand on the counter; the bauble stalls have trays of glass balls and more of them hanging from the beam.
 const balls=VIL.balls,ball=(u,h,w,r,c)=>{balls.push([new T.SphereGeometry(r,MOBILE?8:14,MOBILE?6:10),c,L(u,h,w)],[new T.CylinderGeometry(r*.3,r*.34,r*.36,8),'#d9b44a',L(u,h+r*1.08,w)])},tint=['#c8202c','#d9a520','#1f6fd0','#1f8f4d','#e9edf2','#8e2f9c'];
 if(no%3===2){
  for(const u of [-1,0,1]){box(u,1.14,-1.1,.94,.07,.54,'#7a4b2b');for(const s of [-1,1])box(u,1.2,-1.1+s*.26,.94,.1,.03,'#5c3a22');for(let i=0;i<4;i++)for(let j=0;j<2;j++)ball(u-.33+i*.22,1.28,-1.22+j*.23,.1,tint[(i+j*2+u+7)%6])}
  for(let i=0;i<8;i++){const u=-1.3+i*.371,h=2.12-(i%3)*.12;parts.push(rodL(L,u,h+.12,2.68,-.98));ball(u,h,-.98,.115,tint[(i*5+1)%6])}
 }else for(let i=0;i<9;i++){const c=[['#c43b2e','#f2e6cf','#2f5a4a'],['#a5622d','#8a4a20','#f2e6cf']][no%3][i%3],u=-1.3+i*.325;
  if(no%3===0){parts.push([new T.CylinderGeometry(.075,.065,.17,10),c,L(u,1.195,-1.1)]);box(u+.09,1.2,-1.1,.04,.1,.025,c)}else{parts.push([new T.CylinderGeometry(.13,.13,.04,12),c,L(u,1.13,-1.1)],[new T.CylinderGeometry(.1,.1,.035,12),'#f2e6cf',L(u,1.165,-1.1)])}}
 // Shelf along the back wall.
 box(0,1.62,.76,3,.05,.3,'#5c3a22');for(let i=0;i<9;i++)box(-1.3+i*.325,1.76+(i%2)*.04,.76,.2,.23+(i%2)*.08,.14,[['#c43b2e','#f2e6cf','#2f5a4a'],['#a5622d','#8a4a20','#f2e6cf'],['#d9b44a','#c43b2e','#2f80d0']][no%3][i%3]);
 lamps.push([B,'#fff2dc',L(0,2.5,0,1.8,.08,.5),0]);
 for(let i=0;i<13;i++)lights.push([VIL.bulb,['#ffb642','#ff5a5a','#7ad1ff'][i%3],L(-1.6+i*.267,2.5-.1*Math.abs(Math.sin(i/12*PI*3)),-1.46,.1,.12,.1)]);
 Houses.spots.push([x-Math.sin(ry)*1.9,z-Math.cos(ry)*1.9,3.8,1]);
 addRect(x,z,1.7,1.25,ry,y+3.5,.2)}
const rodL=(L,u,a,b,w)=>[Houses.B,'#2b2f33',L(u,(a+b)/2,w,.012,b-a,.012)];

// Christmas fir: tiers of drooping branches with snow on their tips.
function vilFir(parts,x,y,z,h,r0){
 const N=MOBILE?9:14,n=MOBILE?18:30,tips=[],dark=['#1d4630','#23523a','#1a3f2b'];
 for(let t=0;t<N;t++){const f=t/(N-1),r=r0*(1-f*.93)+.12,top=y+h*(.17+.83*f)+.5*(1-f),P=[];
  for(let j=0;j<n;j++){const a=(j+t*.5)/n*TAU,b=(j+1+t*.5)/n*TAU,len=q=>r*(.86+.2*Math.abs(Math.sin(q*7.7+t*3.1))+.1*Math.sin(q*3+t)),m=(a+b)/2,ra=len(a)*.8,rb=len(b)*.8,rm=len(m)*1.06,dr=.42*r+.18;
   const p=(q,d,k)=>[x+Math.cos(q)*d,top-dr*k,z+Math.sin(q)*d],c=[x,top+.25,z],A=p(a,ra,.8),Bq=p(b,rb,.8),M=p(m,rm,1.12);tips.push([M,t,j]);P.push(...c,...M,...A,...c,...Bq,...M,...c,...A,...M,...c,...M,...Bq)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();
  parts.push([g,(px,py,pz,ny)=>{const d=Math.hypot(px-x,pz-z)/r;return ny>.1&&d>.55&&noise(px*2.3+t,pz*2.3)>-.12?'#e6eff7':dark[t%3]},null])}
 parts.push([new T.CylinderGeometry(.22,.34,h*.3,9),'#4b2b21',M4(x,y+h*.12,z)]);return tips}

// The square: Christmas tree in the middle, stalls in a ring, benches and lamps.
function vilMarket(cx,cz){
 const parts=[],lamps=[],lights=[],B=new T.BoxGeometry(1,1,1),y0=hAt(cx,cz);
 VIL.balls=[];const bulb=VIL.bulb=new T.IcosahedronGeometry(.5,1);
 const tips=vilFir(parts,cx,y0+.35,cz,10,3.7);parts.push([new T.CylinderGeometry(1.5,1.75,1,14),'#8b867f',M4(cx,y0-.03,cz)],[new T.CylinderGeometry(1.4,1.48,.14,14),'#f3f8fd',M4(cx,y0+.53,cz)]);
 // Glass baubles hang from the tips of the branches on a little golden cap, warm candles sit on other tips (since 1.8.21).
 const tint=['#c8202c','#d9a520','#c8202c','#e9edf2','#1f6fd0','#d9a520'];
 tips.forEach(([p,t,j],i)=>{const k=(j*7+t*4)%(MOBILE?5:6);
  if(k===0||k===3){const r=.2-.006*t,q=tint[(j+t*2)%6];VIL.balls.push([new T.SphereGeometry(r,MOBILE?9:16,MOBILE?7:12),q,M4(p[0],p[1]-r*1.35,p[2])],[new T.CylinderGeometry(r*.28,r*.32,r*.4,8),'#d9b44a',M4(p[0],p[1]-r*.28,p[2])])}
  else if(k===1||(k===4&&t%2))lights.push([bulb,['#ffd98a','#fff1c9'][i%2],M4(p[0],p[1]+.07,p[2],.1,.15,.1)])});
 {const s=new T.Shape();for(let i=0;i<10;i++){const a=i/10*TAU,r=i%2?.3:.72;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}lights.push([new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false}),'#ffdf7a',M4(cx,y0+10.9,cz,1,1,1,.7)])}
 // Strings of bulbs from the tree out to the lamps round the square, high above everybody's head.
 for(const deg of [-110,-70,70,110,0,180]){const a=deg*PI/180,ex=cx+Math.cos(a)*19.5,ez=cz+Math.sin(a)*19.5,ey=hAt(ex,ez)+(deg%180?4.4:5.6),n=MOBILE?14:30;
  if(!(deg%180)){parts.push([new T.CylinderGeometry(.06,.09,5.8,8),'#23282c',M4(ex,ey-2.8,ez)]);addCol(ex,ez,.2,ey)}
  let last=null;for(let i=0;i<=n;i++){const t=i/n,p=[lerp(cx+Math.cos(a)*.7,ex,t),lerp(y0+8.6,ey,t)-2.1*Math.sin(t*PI)*(1-.3*t),lerp(cz+Math.sin(a)*.7,ez,t)];if(last)parts.push(rod(last,p,.012,'#23282c',3));last=p;if(i&&i<n)lights.push([bulb,'#ffcf7a',M4(p[0],p[1]-.09,p[2],.11,.15,.11)])}}
 Houses.spots.push([cx,cz,9,.9]);
 addCol(cx,cz,2.4,y0+11);
 const cols=['#d63a3a','#2f80ff','#1f9d55','#d63a3a','#f0a020','#8e44ad'];
 [-30,10,50,130,170,210].forEach((deg,i)=>{const a=deg*PI/180,x=cx+Math.cos(a)*13.5,z=cz+Math.sin(a)*13.5;vilStall(parts,lamps,lights,x,hAt(x,z)+.05,z,Math.atan2(x-cx,z-cz),cols[i],i)});
 for(const deg of [-60,30,150,240]){const a=deg*PI/180,x=cx+Math.cos(a)*8,z=cz+Math.sin(a)*8,y=hAt(x,z),ry=Math.atan2(x-cx,z-cz);
  parts.push([B,'#5c3a22',M4(x,y+.45,z,1.8,.1,.5,ry)],[B,'#5c3a22',M4(x+Math.sin(ry)*.22,y+.75,z+Math.cos(ry)*.22,1.8,.45,.08,ry)],...[-.7,.7].map(u=>[B,'#2b2f33',M4(x+Math.cos(ry)*u,y+.1,z-Math.sin(ry)*u,.1,.64,.42,ry)]))}
 const glass=Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.3}),{coat:.6}),gems=new T.Mesh(mergeGeos(VIL.balls),glass);gems.castShadow=true;scene.add(gems);VIL.gems=gems;
 const m=new T.Group();m.add(new T.Mesh(mergeGeos(parts),Houses.mat),Houses.panes(lamps),new T.Mesh(mergeGeos(lights),VIL.glow));m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(m)}

// Street lamps: dark iron post, arm and a warm lantern; every lamp is also a slim collider.
function vilLamps(list){
 const parts=[],lamps=[],B=new T.BoxGeometry(1,1,1);
 for(const [x,z,ry] of list){const y=hAt(x,z),c=Math.cos(ry),s=Math.sin(ry);
  const iron='#262b30',X=x+s*.9,Z=z+c*.9;
  parts.push([new T.CylinderGeometry(.06,.09,4.2,8),iron,M4(x,y+2.1,z)],[new T.CylinderGeometry(.15,.19,.9,8),iron,M4(x,y+.4,z)],[new T.CylinderGeometry(.11,.11,.08,8),iron,M4(x,y+3.1,z)]);
  let last=[x,y+3.9,z];for(const [o,h] of [[.12,4.2],[.36,4.4],[.66,4.4],[.9,4.22]]){const p=[x+s*o,y+h,z+c*o];parts.push(rod(last,p,.035,iron,5));last=p}
  parts.push([new T.CylinderGeometry(.06,.3,.2,6),iron,M4(X,y+4.12,Z)],[new T.CylinderGeometry(.05,.27,.13,6),'#f3f8fd',M4(X,y+4.24,Z)],[new T.CylinderGeometry(.12,.08,.07,6),iron,M4(X,y+3.58,Z)]);
  lamps.push([new T.CylinderGeometry(.21,.13,.4,6),'#fff2dc',M4(X,y+3.82,Z),0]);addCol(x,z,.22,y+4.3);Houses.spots.push([X,Z,7,1])}
 const g=new T.Group();g.add(new T.Mesh(mergeGeos(parts),Houses.mat),Houses.panes(lamps));g.children[0].castShadow=true;scene.add(g)}

// Lamps along a street every `step` metres, alternating sides, the lantern reaching over the road.
function vilLampRow(S,w,step,out){let acc=0,side=1;
 for(let i=1;i<S.length;i++){acc+=Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]);if(acc<step)continue;acc=0;
  const dx=S[i][0]-S[i-1][0],dz=S[i][1]-S[i-1][1],l=Math.hypot(dx,dz)||1,nx=-dz/l*side,nz=dx/l*side;
  out.push([S[i][0]+nx*(w/2+.9),S[i][1]+nz*(w/2+.9),Math.atan2(-nx,-nz)]);side=-side}}

function genVillage(){
 VIL.road=new T.MeshStandardMaterial({color:0xffffff,roughness:.95,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 VIL.road.onBeforeCompile=shader=>{
  shader.uniforms.noiseTex={value:NOISETEX};
  shader.vertexShader='attribute vec4 road;varying vec4 vRoad;varying vec3 streetCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstreetCoord=position;vRoad=road;');
  shader.fragmentShader='varying vec4 vRoad;varying vec3 streetCoord;\n'+shader.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL_NOISE).replace('#include <color_fragment>',`#include <color_fragment>
  vec2 p=streetCoord.xz;
  float grain=vn2(p*21.),patches=vn2(p*.75)*.58+vn2(p*4.)*.29+grain*.13,close=1.-smoothstep(25.,90.,length(vViewPosition));
  float edge=vRoad.x+(vn2(p*.9)-.5)*.5+(vn2(p*5.)-.5)*.22,path=vRoad.w;
  // Streets: dark asphalt with paler wheel ruts. Paths: lighter, gritted and with more snow left on them.
  vec3 asphalt=mix(vec3(.155,.168,.186),vec3(.25,.245,.235),path)*(.8+.34*grain);
  float rut=1.-smoothstep(.05,.13,min(abs(vRoad.y-.27),abs(vRoad.y-.64)));
  asphalt=mix(asphalt,asphalt*.72,rut*vRoad.z);
  float snow=smoothstep(mix(.6,.52,path),.84,patches)*(1.-.75*rut*vRoad.z)*.66;
  vec2 c=p-vec2(${VIL.sq[0].toFixed(1)},${VIL.sq[1].toFixed(1)});float r=length(c);
  if(r<19.5){
   // Cobbles in rings around the tree.
   float ring=floor(r/.62),n=max(6.,floor(ring*6.28318)),s=fract(atan(c.y,c.x)/6.28318*n+ring*.37),v=fract(r/.62);
   float joint=max(smoothstep(.38,.5,abs(v-.5)),smoothstep(.38,.5,abs(s-.5)))*close,tone=vn2(vec2(ring*3.7,floor(atan(c.y,c.x)/6.28318*n+ring*.37)*1.9));
   vec3 cobble=mix(vec3(.3,.265,.23),vec3(.4,.36,.32),mix(.5,tone,close))*(1.-.45*joint)*(.86+.24*grain);
   float in1=1.-smoothstep(18.,18.5,r+(grain-.5)*.3);asphalt=mix(asphalt,cobble,in1);snow=mix(snow,smoothstep(.62,.86,patches)*.5,in1);}
  // Towards the edge the plough left a thin, broken layer of snow that runs into the bank.
  snow=max(snow,smoothstep(-.75,.02,edge)*(.55+.45*smoothstep(-.3,.05,edge)));
  diffuseColor.rgb=mix(asphalt,vec3(.8,.86,.95)*(.94+.1*grain),snow);
  diffuseColor.a*=1.-smoothstep(.55,1.45,vRoad.x+(vn2(p*1.7)-.5)*.3);
  `)
 };
 const [cx,cz]=VIL.sq,lampList=[],{roads,homes}=vilPlan();
 for(const r of roads){vilRoad(r.S,r.w,r.w<4?1:0);if(r.lamp)vilLampRow(r.S,r.w,r.lamp,lampList)}
 vilSurface();
 for(const deg of [-110,-70,70,110]){const a=deg*PI/180;lampList.push([cx+Math.cos(a)*19.5,cz+Math.sin(a)*19.5,Math.atan2(-Math.cos(a),-Math.sin(a))])}
 vilMarket(cx,cz);
 vilChurch(-46,1006,-PI/2);vilHotel(126,1001,0);vilShop(-112,ZT?1004:987,0);
 for(const h of homes)chalet(h.x,h.z,h.w,h.d,h.h,h.rot,h.big);
 // Lamps last: only where no other street, house or tree is in the way.
 vilLamps(lampList.filter(([x,z])=>roadInfo(x,z).e>.35&&!solidNear(x,z,.7)))}
