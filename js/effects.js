// Freeride · Snow particles, snowfall and ski tracks
const PMAX=1600,ppos=new Float32Array(PMAX*3),pvel=new Float32Array(PMAX*3),plife=new Float32Array(PMAX),pttl=new Float32Array(PMAX),psz=new Float32Array(PMAX),palp=new Float32Array(PMAX);let pHead=0;
const PSHADER={vertexShader:'attribute float aSize;attribute float aAlpha;uniform float uScale;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*uScale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;vA=aAlpha;}',
 fragmentShader:'uniform vec3 uCol;varying float vA;void main(){vec2 c=gl_PointCoord-.5;float a=(1.-smoothstep(.12,.5,length(c)))*vA;if(a<.01)discard;gl_FragColor=vec4(uCol,a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'};
const partU={uScale:{value:500},uCol:{value:lin('#f4f8ff')}};
const pgeo=new T.BufferGeometry();pgeo.setAttribute('position',new T.BufferAttribute(ppos,3));pgeo.setAttribute('aSize',new T.BufferAttribute(psz,1));pgeo.setAttribute('aAlpha',new T.BufferAttribute(palp,1));
const parts=new T.Points(pgeo,new T.ShaderMaterial({uniforms:partU,...PSHADER,transparent:true,depthWrite:false}));parts.frustumCulled=false;scene.add(parts);
function emit(x,y,z,vx,vy,vz,spr,size,ttl){const i=pHead++%PMAX;ppos[i*3]=x;ppos[i*3+1]=y;ppos[i*3+2]=z;pvel[i*3]=vx+(rnd()-.5)*spr;pvel[i*3+1]=vy+rnd()*spr*.6;pvel[i*3+2]=vz+(rnd()-.5)*spr;pttl[i]=plife[i]=ttl*(.6+rnd()*.6);psz[i]=size*(.6+rnd()*.8)}
function burst(n,p,v,spr,size){for(let i=0;i<n;i++)emit(p.x+(rnd()-.5)*.8,p.y+.15,p.z+(rnd()-.5)*.8,v.x*.25,1.5+v.y*.1,v.z*.25,spr,size,1.2)}
function updateParticles(dt){const dr=Math.exp(-1.6*dt);for(let i=0;i<PMAX;i++){if(plife[i]<=0){palp[i]=0;continue}plife[i]-=dt;const k=i*3;pvel[k+1]-=5.5*dt;pvel[k]*=dr;pvel[k+2]*=dr;ppos[k]+=pvel[k]*dt;ppos[k+1]+=pvel[k+1]*dt;ppos[k+2]+=pvel[k+2]*dt;const t=plife[i]/pttl[i];palp[i]=Math.max(0,t)*.7;psz[i]*=1+dt*.7}
 pgeo.attributes.position.needsUpdate=pgeo.attributes.aSize.needsUpdate=pgeo.attributes.aAlpha.needsUpdate=true}
const SNF=MOBILE?2500:6000,sfp=new Float32Array(SNF*3),sfs=new Float32Array(SNF).fill(.07),sfa=new Float32Array(SNF).fill(.8);for(let i=0;i<SNF;i++){sfp[i*3]=(rnd()-.5)*140;sfp[i*3+1]=rnd()*70;sfp[i*3+2]=(rnd()-.5)*140}
const sfg=new T.BufferGeometry();sfg.setAttribute('position',new T.BufferAttribute(sfp,3));sfg.setAttribute('aSize',new T.BufferAttribute(sfs,1));sfg.setAttribute('aAlpha',new T.BufferAttribute(sfa,1));
const snowfall=new T.Points(sfg,new T.ShaderMaterial({uniforms:{uScale:partU.uScale,uCol:{value:lin('#ffffff')}},...PSHADER,transparent:true,depthWrite:false}));snowfall.frustumCulled=false;snowfall.visible=false;scene.add(snowfall);
let sfOrigin=new V3();
function updateSnowfall(dt){if(!snowfall.visible)return;const c=cam.position;for(let i=0;i<SNF;i++){const k=i*3;sfp[k+1]-=(1.3+(i%7)*.12)*dt;sfp[k]+=Math.sin(time*.7+i)*.35*dt+.6*dt;let x=sfp[k]-c.x,y=sfp[k+1]-c.y,z=sfp[k+2]-c.z;
 if(x>70)sfp[k]-=140;if(x<-70)sfp[k]+=140;if(z>70)sfp[k+2]-=140;if(z<-70)sfp[k+2]+=140;if(y<-25)sfp[k+1]+=60;if(y>35)sfp[k+1]-=60}sfg.attributes.position.needsUpdate=true}
// Snow tracks (since 1.7.36). Every kind of track has its own drawn groove: two crisp ski grooves, a smooth
// snowboard carve, the lug pattern of a snowmobile track between its two runners, and deep, crumbly trenches
// in powder. A normal map lets low sun catch the edges. Old tracks fade out at the end of their buffer, they
// slowly fill in while it snows, and other riders leave tracks too.
const TRK_DEF={ski:{n:3200,len:2.4,k:5},board:{n:1800,len:3,k:5},sled:{n:1400,len:1.05,k:6},deepski:{n:2500,len:1.75,k:6.5},deep:{n:2000,len:1.7,k:5},deepsled:{n:1000,len:1.2,k:5.5}};
let trkSnowClock=0;const trPrev={},trAcc={},trDeep={};
function trkProfile(kind,x,v){
 const ax=Math.abs(x),bump=(a,b,t)=>t<a||t>b?0:Math.sin((t-a)/(b-a)*PI),
  loop=(f,r,o)=>noise(x*f+o+Math.cos(v*TAU)*r,Math.sin(v*TAU)*r+o*1.7);
 if(kind==='ski')return ax<.5?-(1-(ax/.5)**2)+.05*Math.sin(x*70):.24*bump(.5,.86,ax);
 if(kind==='deepski'){
  const side=ax+.061*loop(3,1.9,11);
  return side<.63?-1.08*(1-(side/.63)**4)+.053*loop(6,2,4):.46*bump(.63,1,side)*(.64+.55*loop(3,2,3))
 }
 if(kind==='board')return ax<.76?-.8*(1-(ax/.76)**2)+.035*Math.sin(x*46)+.03*loop(3,1.2,5):.2*bump(.76,.95,ax);
 if(kind==='sled'){
  if(ax<.42){const t=(v*9)%1,bar=sstep(0,.07,t)*(1-sstep(.4,.48,t));return -.8+.5*bar-.12*(ax/.42)**4}
  const s=Math.abs(ax-.79);if(s<.06)return -.65*(1-s/.06);return .14*bump(.42,.55,ax)+.1*bump(.86,.97,ax)}
 const lug=kind==='deepsled'&&ax<.5?.18*sstep(0,.1,(v*8)%1)*(1-sstep(.45,.55,(v*8)%1)):0;
 if(ax<.8)return -Math.pow(1-(ax/.8)**2,.6)*(.9+.1*loop(2,.8,1))+.035*loop(4,1.2,3)+lug;
 return .42*bump(.8,1,ax)*Math.max(.15,.6+.8*loop(7,2.5,9))}
function trkTextures(kind,k){
 const W=64,H=128,h=new Float32Array(W*H),at=(i,j)=>h[((j+H)%H)*W+Math.min(W-1,Math.max(0,i))];
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)h[j*W+i]=trkProfile(kind,(i+.5)/W*2-1,(j+.5)/H);
 const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},cm=mk(),cn=mk(),xm=cm.getContext('2d'),xn=cn.getContext('2d'),im=xm.createImageData(W,H),inn=xn.createImageData(W,H);
 const edge=kind.startsWith('deep')?.9:.84;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const o=(j*W+i)*4,v=at(i,j),ax=Math.abs((i+.5)/W*2-1),d=Math.max(0,-v),lip=Math.max(0,v);
  // Albedo: slightly blue and darker deep in the groove, a little brighter on the thrown-up lips; alpha fades at the rim.
  const sh=Math.min(1,d);im.data[o]=255*Math.min(1,1-.3*sh+.05*lip);im.data[o+1]=255*Math.min(1,1-.22*sh+.05*lip);im.data[o+2]=255*Math.min(1,1-.08*sh+.03*lip);im.data[o+3]=255*(1-sstep(edge,1,ax));
  let nx=-(at(i+1,j)-at(i-1,j))*k,ny=(at(i,j+1)-at(i,j-1))*k*.5,nz=1;const l=Math.hypot(nx,ny,nz);
  inn.data[o]=(nx/l*.5+.5)*255;inn.data[o+1]=(ny/l*.5+.5)*255;inn.data[o+2]=(nz/l*.5+.5)*255;inn.data[o+3]=255}
 xm.putImageData(im,0,0);xn.putImageData(inn,0,0);
 const map=new T.CanvasTexture(cm),nm=new T.CanvasTexture(cn);
 for(const t of[map,nm]){t.wrapS=T.ClampToEdgeWrapping;t.wrapT=T.RepeatWrapping;t.anisotropy=4}map.encoding=T.sRGBEncoding;return {map,nm}}
const trLayers={};
for(const [kind,d] of Object.entries(TRK_DEF)){
 const n=MOBILE?d.n>>1:d.n,g=new T.BufferGeometry(),idx=new Uint32Array(n*6);for(let i=0;i<n;i++){const a=i*4;idx.set([a,a+1,a+2,a+1,a+3,a+2],i*6)}
 const A=(s,k)=>{const b=new T.BufferAttribute(new Float32Array(n*4*s),s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);return b};
 const pos=A(3,'position'),nor=A(3,'normal'),uv=A(2,'uv'),seq=A(1,'aSeq'),snw=A(1,'aSnow');g.setIndex(new T.BufferAttribute(idx,1));g.setDrawRange(0,0);
 const {map,nm}=trkTextures(kind,d.k),u={uHead:{value:0},uN:{value:n},uSnow:{value:0}};
 const m=new T.MeshStandardMaterial({map,normalMap:nm,color:0xf3f7ff,roughness:.92,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aSeq;attribute float aSnow;uniform float uHead,uN,uSnow;varying float vTrkA;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvTrkA=(1.-smoothstep(.72,1.,(uHead-aSeq)/uN))*(1.-smoothstep(0.,150.,uSnow-aSnow));');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vTrkA;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vTrkA;')};
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=1;scene.add(mesh);
 trLayers[kind]={n,len:d.len,g,pos,nor,uv,seq,snw,u,head:0,lo:Infinity,hi:-1}}
// One segment of a lane (one groove) from its last point to (x,z), w metres wide.
function trkSeg(lane,kind,x,z,w){
 const L=trLayers[kind],pv=trPrev[lane];if(!pv||pv.kind!==kind){trPrev[lane]={x,z,kind,v:0,l:null,r:null};return}
 const dx=x-pv.x,dz=z-pv.z,l=Math.hypot(dx,dz);if(l<.05)return;if(l>5.5){trPrev[lane]={x,z,kind,v:0,l:null,r:null};return}
 // Split long frames over crests so a track never bridges across a hollow.
 if(l>1.18){trkSeg(lane,kind,pv.x+dx*.5,pv.z+dz*.5,w);trkSeg(lane,kind,x,z,w);return}
 const px=-dz/l*w*.5,pz=dx/l*w*.5,i=L.head%L.n,a=i*4,
  pl=pv.l||[pv.x-px,hAt(pv.x-px,pv.z-pz)+.03,pv.z-pz],pr=pv.r||[pv.x+px,hAt(pv.x+px,pv.z+pz)+.03,pv.z+pz],
  cl=[x-px,hAt(x-px,z-pz)+.03,z-pz],cr=[x+px,hAt(x+px,z+pz)+.03,z+pz],v0=pv.v,v1=v0+l/L.len;
 L.pos.array.set([...pl,...pr,...cl,...cr],a*3);normalAt(x,z,tv4);for(let k=0;k<4;k++)L.nor.array.set([tv4.x,tv4.y,tv4.z],(a+k)*3);
 L.uv.array.set([0,v0,1,v0,0,v1,1,v1],a*2);L.seq.array.fill(L.head,a,a+4);L.snw.array.fill(trkSnowClock,a,a+4);
 L.head++;L.lo=Math.min(L.lo,i);L.hi=Math.max(L.hi,i);
 trPrev[lane]={x,z,kind,v:v1%64,l:cl,r:cr};if(v1>=64){trPrev[lane].l=null;trPrev[lane].r=null}}
// A rider's tracks: call with the distance covered since the last call. board: 0 ski, 1 snowboard, 2 snowmobile.
function trackStep(key,dist,x,z,yaw,board,skid,brakeYaw){
 const a=(trAcc[key]||0)+dist;if(a<.42){trAcc[key]=a;return}trAcc[key]=0;
 const gr=groomAt(x,z),deep=trDeep[key]=trDeep[key]?gr<.65:gr<.35,lx=Math.cos(yaw),lz=-Math.sin(yaw);
 if(board===2){trkSeg(key+'C',deep?'deepsled':'sled',x,z,deep?1.45:1.3);delete trPrev[key+'L'];delete trPrev[key+'R'];return}
 if(board===1){trkSeg(key+'C',deep?'deep':'board',x,z,(deep?.78:.32)+skid*.2+Math.abs(Math.sin(brakeYaw))*.7);delete trPrev[key+'L'];delete trPrev[key+'R'];return}
 delete trPrev[key+'C'];
 const w=deep?.315+skid*.185:.17+skid*.28,offset=deep?.154:.13;
 trkSeg(key+'L',deep?'deepski':'ski',x+lx*offset,z+lz*offset,w);
 trkSeg(key+'R',deep?'deepski':'ski',x-lx*offset,z-lz*offset,w)
}
function trackReset(key){for(const s of['L','R','C'])delete trPrev[key+s];delete trAcc[key];delete trDeep[key]}
// Each frame: upload the segments written since the last frame, advance the fade and the snow clock.
function trkFrame(dt){if(snowing)trkSnowClock+=dt;
 for(const L of Object.values(trLayers)){L.u.uHead.value=L.head;L.u.uSnow.value=trkSnowClock;
  if(L.hi>=0){for(const [b,s] of [[L.pos,3],[L.nor,3],[L.uv,2],[L.seq,1],[L.snw,1]]){b.updateRange.offset=L.lo*4*s;b.updateRange.count=(L.hi-L.lo+1)*4*s;b.needsUpdate=true}
   L.g.setDrawRange(0,Math.min(L.head,L.n)*6);L.lo=Infinity;L.hi=-1}}}

