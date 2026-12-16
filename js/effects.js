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
// Snowfall (since 1.8.7): flakes fall from the sky all around the camera. Three depths: big soft flakes close by, a dense
// curtain in the middle and fine specks far out. All of it moves in the vertex shader, wrapped around the camera.
const SNF=MOBILE?8000:24000,snowU={uScale:partU.uScale,uPx:{value:1},uOff:{value:new V3()},uT:{value:0},uCam:{value:new V3()},uCol:{value:lin('#ffffff')},uNear:{value:.9}};
const snowfall=(()=>{
 const p=new Float32Array(SNF*3),k=new Float32Array(SNF*4),r=n=>{const x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)};
 for(let i=0;i<SNF;i++){
  const layer=i%10<3?0:i%10<7?1:2,R=[16,40,115][layer];
  for(let j=0;j<3;j++)p[i*3+j]=r(i*3+j+1)*R;
  k[i*4]=R;k[i*4+1]=[.046,.1,.24][layer]*(.65+.9*r(i+.31)**2);k[i*4+2]=.75+.6*r(i+.57);k[i*4+3]=r(i+.83)*TAU
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('aFl',new T.BufferAttribute(k,4));
 const m=new T.Points(g,new T.ShaderMaterial({uniforms:snowU,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`attribute vec4 aFl;uniform float uScale,uPx,uT,uNear;uniform vec3 uOff,uCam;varying float vA;varying float vR;
  void main(){
   float R=aFl.x;vec3 q=position+uOff*aFl.z;
   // Every flake sways in its own little circles on the way down.
   q.xz+=vec2(sin(uT*1.3*aFl.z+aFl.w),cos(uT*1.1*aFl.z+aFl.w*1.7))*(.22+R*.006);
   vec3 d=mod(q-uCam+R*.5,R)-R*.5;
   vec4 mv=viewMatrix*vec4(uCam+d,1.);gl_Position=projectionMatrix*mv;
   float z=max(.1,-mv.z),px=aFl.y*uScale*uPx/z;gl_PointSize=clamp(px,1.9*uPx,30.*uPx);
   vA=min(1.,.45+px/(1.9*uPx))*smoothstep(uNear*.5,uNear*1.6,z)*(1.-smoothstep(.36*R,.5*R,length(d)))*.95;vR=step(6.*uPx,px);
  }`,
  fragmentShader:`uniform vec3 uCol;varying float vA;varying float vR;
  void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*(1.+vR*.1*sin(atan(c.y,c.x)*6.)),a=(1.-smoothstep(.2,.5,r))*vA;if(a<.02)discard;gl_FragColor=vec4(uCol,a);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  }`}));
 m.frustumCulled=false;m.visible=false;m.renderOrder=3;scene.add(m);return m
})();
function setSnowing(on){snowing=!!on;snowfall.visible=snowing;applyTOD()}
function updateSnowfall(dt){
 // No flakes inside the ice and rock tunnels.
 snowfall.visible=snowing&&!P.tun?.inside;if(!snowfall.visible)return;
 const gust=1+.7*noise(time*.21,17);snowU.uT.value=time%6000;
 snowU.uOff.value.x+=dt*(1.1*gust+.4*noise(time*.5,5));snowU.uOff.value.y-=dt*(1.75+.25*noise(time*.4,9));snowU.uOff.value.z+=dt*.55*gust;
 snowU.uNear.value=P.mode==='lift'&&P.lift?.kind==='cabin'?2.2:.9
}
snowfall.onBeforeRender=(r,_s,c)=>{snowU.uPx.value=r.getPixelRatio();snowU.uCam.value.setFromMatrixPosition(c.matrixWorld)};
// Snow tracks (since 1.7.36). Every kind of track has its own drawn groove: two crisp ski grooves, a smooth
// snowboard carve, the lug pattern of a snowmobile track between its two runners, and deep, crumbly trenches
// in powder. A normal map lets low sun catch the edges. Old tracks fade out at the end of their buffer, they
// slowly fill in while it snows, and other riders leave tracks too.
const TRK_DEF={ski:{n:3200,len:2.4,k:5},board:{n:1800,len:3,k:5},sled:{n:1400,len:1.05,k:6},deepski:{n:2500,len:1.75,k:6.5},deep:{n:2000,len:1.7,k:5},deepsled:{n:1000,len:1.2,k:5.5},scrape:{n:1500,len:1.6,k:3.4},foot:{n:900,len:.46,k:4.2}};
let trkSnowClock=0;const trPrev={},trAcc={},trDeep={},trWay={};
// Overall strength of all tracks (1 = as before 1.8.2, .48 up to 1.8.6).
const TRK_ALPHA=.74;
function trkProfile(kind,x,v){
 const ax=Math.abs(x),bump=(a,b,t)=>t<a||t>b?0:Math.sin((t-a)/(b-a)*PI),
  loop=(f,r,o)=>noise(x*f+o+Math.cos(v*TAU)*r,Math.sin(v*TAU)*r+o*1.7);
 if(kind==='ski')return ax<.5?-(1-(ax/.5)**2)+.05*Math.sin(x*70):.24*bump(.5,.86,ax);
 if(kind==='deepski'){
  const side=ax+.061*loop(3,1.9,11);
  return side<.63?-1.08*(1-(side/.63)**4)+.053*loop(6,2,4):.46*bump(.63,1,side)*(.64+.55*loop(3,2,3))
 }
 // Sideways skis or a braking board: a smooth scraped band with fine chatter and the snow pushed up on one side (x>0).
 if(kind==='scrape'){
  if(x>.62)return .62*bump(.62,1,x)*(.55+.6*loop(5,2.2,9));
  return -.34*sstep(-1,-.8,x)*(1-sstep(.5,.66,x))+.075*Math.sin(v*TAU*11)*(1-x*x)+.05*Math.sin(x*31)+.05*loop(6,2,2)
 }
 // Boot prints, left and right in turn: heel, ball of the foot and a little lug pattern.
 if(kind==='foot'){
  // Single 32 cm sole. The tread at the toe is wider than at the heel.
  const y=(.5-v)*.46/.16,u=x*.106/.061;
  const e=Math.min(Math.hypot(u*(y>0?.96:1.08),(y-.38)/.62),Math.hypot(u*1.14,(y+.6)/.4));
  return e<1?-.92+.28*sstep(.45,.65,Math.cos(y*26+Math.abs(u)*2.8)):.24*bump(1,1.44,e)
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
  const sh=Math.min(1,d);im.data[o]=255*Math.min(1,1-.38*sh+.05*lip);im.data[o+1]=255*Math.min(1,1-.28*sh+.05*lip);im.data[o+2]=255*Math.min(1,1-.11*sh+.03*lip);im.data[o+3]=255*(1-sstep(edge,1,ax))*(kind==='foot'?sstep(.02,.22,Math.abs(v)):1);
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
 const {map,nm}=trkTextures(kind,d.k*(kind.startsWith('deep')||kind==='foot'?1.02:.78)),u={uHead:{value:0},uN:{value:n},uSnow:{value:0}},str=A(1,'aStr');
 const m=new T.MeshStandardMaterial({map,normalMap:nm,color:0xf3f7ff,roughness:.92,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aSeq;attribute float aSnow;attribute float aStr;uniform float uHead,uN,uSnow;varying float vTrkA;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvTrkA='+TRK_ALPHA.toFixed(2)+'*aStr*(1.-smoothstep(.72,1.,(uHead-aSeq)/uN))*(1.-smoothstep(0.,150.,uSnow-aSnow));');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vTrkA;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vTrkA;')};
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=1;scene.add(mesh);
 trLayers[kind]={n,len:d.len,g,pos,nor,uv,seq,snw,str,u,head:0,lo:Infinity,hi:-1}}
// One segment of a lane (one groove) from its last point to (x,z), w metres wide.
// str: how clearly it shows (0..1). lead: how far the left end runs ahead of the right one, in metres. flip: mirrored.
// The sprite surface follows the same terrain triangles as the skis.
function snowHere(x,z){
 if(Math.abs(x)>WORLD||Math.abs(z)>WORLD||!Number.isFinite(x+z))return false;
 if(z>825&&z<1180&&Math.abs(x)<470&&streetAt(x,z))return false;
 for(const b of BRIDGES){
  const u=(x-b.P0[0])*b.ux+(z-b.P0[1])*b.uz;
  if(u>=0&&u<=b.L&&Math.abs((x-b.P0[0])*b.px+(z-b.P0[1])*b.pz)<=b.hw)return false
 }
 if(bil(TCOL,x,z,3,2)<.68&&bil(GEDGE,x,z)>-.6)return false;
 return !solidNear(x,z,.045)
}
function trkSeg(lane,kind,x,z,w,str=1,lead=0,flip=false){
 const L=trLayers[kind];let pv=trPrev[lane];if(!pv){trPrev[lane]={x,z,kind,v:0,l:null,r:null,w,str:kind==='foot'?str:0,lead,flip};return}
 // A new kind of track starts where the last one ended and fades in.
 if(pv.kind!==kind||pv.flip!==flip){
  // Cross-fade the two materials over the same section instead of leaving a gap.
  if(pv.str>0&&pv.kind)trkSeg(lane,pv.kind,x,z,pv.w,0,pv.lead,pv.flip);
  pv={...pv,kind,v:0,l:null,r:null,str:0,lead,flip};trPrev[lane]=pv
 }
 const dx=x-pv.x,dz=z-pv.z,l=Math.hypot(dx,dz);if(l<.05)return;if(l>5.5){trPrev[lane]={x,z,kind,v:0,l:null,r:null,w,str:0,lead,flip};return}
 // Split long frames over crests so a track never bridges across a hollow.
 if(!snowHere(x,z)||!snowHere(pv.x+dx*.5,pv.z+dz*.5)){delete trPrev[lane];return}
 if(l>1.18){trPrev[lane]=pv;trkSeg(lane,kind,pv.x+dx*.5,pv.z+dz*.5,(w+pv.w)/2,(str+pv.str)/2,(lead+pv.lead)/2,flip);trkSeg(lane,kind,x,z,w,str,lead,flip);return}
 if(w>.45&&(!snowHere(x+dz/l*w*.45,z-dx/l*w*.45)||!snowHere(x-dz/l*w*.45,z+dx/l*w*.45))){delete trPrev[lane];return}
 const nx=-dz/l*.5,nz=dx/l*.5,px=nx*w,pz=nz*w,qx=nx*pv.w,qz=nz*pv.w,i=L.head%L.n,a=i*4,
  pl=pv.l||[pv.x-qx,hAt(pv.x-qx,pv.z-qz)+.03,pv.z-qz],pr=pv.r||[pv.x+qx,hAt(pv.x+qx,pv.z+qz)+.03,pv.z+qz],
  cl=[x-px,hAt(x-px,z-pz)+.03,z-pz],cr=[x+px,hAt(x+px,z+pz)+.03,z+pz],v0=pv.v,v1=v0+l/L.len;
 L.pos.array.set([...pl,...pr,...cl,...cr],a*3);normalAt(x,z,tv4);for(let k=0;k<4;k++)L.nor.array.set([tv4.x,tv4.y,tv4.z],(a+k)*3);
 const s0=pv.lead/L.len*.5,s1=lead/L.len*.5,u0=+flip,u1=1-u0;
 L.uv.array.set([u0,v0-s0,u1,v0+s0,u0,v1-s1,u1,v1+s1],a*2);L.str.array.set([pv.str,pv.str,str,str],a);L.seq.array.fill(L.head,a,a+4);L.snw.array.fill(trkSnowClock,a,a+4);
 L.head++;L.lo=Math.min(L.lo,i);L.hi=Math.max(L.hi,i);
 trPrev[lane]={x,z,kind,v:v1%64,l:cl,r:cr,w,str,lead,flip};if(v1>=64){trPrev[lane].l=null;trPrev[lane].r=null}}
// A rider's tracks: call with the distance covered since the last call. board: 0 ski, 1 snowboard, 2 snowmobile, 3 boots.
// The shape follows the stance: where the skis point (yaw + brakeYaw) against where the rider really moves decides
// between two clean grooves and one wide scraped band; lean (edge angle) presses the outer ski in and lifts the inner one.
function trackStep(key,dist,x,z,yaw,board,skid,brakeYaw,lean=0){
 if(board===3)return;
 const a=(trAcc[key]||0)+dist;if(a<.42){trAcc[key]=a;return}trAcc[key]=0;
 if(!snowHere(x,z)){trackReset(key);return}
 const gr=clamp(groomAt(x,z),0,1),powder=sstep(.04,.96,1-gr);
 const deep=trDeep[key]=trDeep[key]?gr<.6:gr<.4,soft=.78+.22*powder;
 const fade=Math.min(1,(trWay[key]?.fade||0)+a/1.6);
 const alpha=(board===2?.42+.6*powder:.6+.48*powder)*fade*clamp(.83+Math.abs(lean)*.26+Math.abs(skid)*.28+.09*Math.min(1,a),.7,1.35);
 const way=trWay[key],mx=way?x-way.x:0,mz=way?z-way.z:0,ml=Math.hypot(mx,mz),head=yaw+(board===2?0:brakeYaw);
 let turn=way&&ml>.05&&ml<6?wrapA(head-Math.atan2(mx,mz)):way?.turn||0;
 // Skis leave the same track forwards and backwards.
 if(turn>PI/2)turn-=PI;else if(turn<-PI/2)turn+=PI;
 turn=way?lerp(way.turn,turn,.55):turn;trWay[key]={x,z,turn,fade};
 const side=Math.abs(Math.sin(turn)),flat=Math.cos(turn),bank=Math.min(1,Math.abs(lean)),ux=Math.cos(head-turn),uz=-Math.sin(head-turn),scrape=side>(trPrev[key+'C']?.kind==='scrape'?.15:.21);
 const swap=(to,off)=>{for(const s of off){const o=trPrev[key+s];if(o&&!trPrev[key+to])trPrev[key+to]={...o,x:to==='C'?way?.x??x:o.x,z:to==='C'?way?.z??z:o.z,v:0,l:null,r:null,str:0};delete trPrev[key+s]}};
 if(board===2){
  // The snowmobile's track digs in wider when the tail slides.
  swap('C',['L','R']);trkSeg(key+'C',deep?'deepsled':'sled',x,z,1.28+powder*.2+side*.65,alpha*1.14);return
 }
 const len=board===1?1.5:1.62,lead=clamp((turn<0?-1:1)*(.3+len*side)*flat/Math.max(.2,side),-1.5,1.5);
 if(scrape||board===1){
  swap('C',['L','R']);
  if(deep)trkSeg(key+'C','deep',x,z,(board===1?.66-.14*bank:.6)*soft+side*1.15,soft*alpha);
  else if(scrape)trkSeg(key+'C','scrape',x,z,.22+len*side,alpha*(.84+.24*side),lead,turn<0);
  else{
   // A flat board leaves a broad, faint band, a board on its edge a narrow, sharp line under that edge.
   const off=Math.sign(lean)*.11*bank;trkSeg(key+'C','board',x+ux*off,z+uz*off,.33-.17*bank,alpha*(.85+.3*bank))
  }
  return
 }
 const gap=(.125+.019*powder)*flat;
 if(trPrev[key+'C']&&way){for(const [s,o] of [['L',1],['R',-1]])trPrev[key+s]={x:way.x+ux*o*gap,z:way.z+uz*o*gap,kind:'',v:0,l:null,r:null,w:.17,str:0,lead:0,flip:false};delete trPrev[key+'C']}
 for(const [s,o] of [['L',1],['R',-1]]){
  const outer=lean?Math.sign(lean)!==o:true,press=outer?bank:-bank;
  if(deep)trkSeg(key+s,'deepski',x+ux*o*gap,z+uz*o*gap,(.3+.07*press)*soft+side*.5,soft*alpha);
  else trkSeg(key+s,'ski',x+ux*o*gap,z+uz*o*gap,.17-.03*bank+side*.6,alpha*clamp(.95+.3*press,.6,1.25))
 }
}
function trackReset(key){for(const s of['L','R','C'])delete trPrev[key+s];delete trWay[key];delete trAcc[key];delete trDeep[key]}
// Each frame: upload the segments written since the last frame, advance the fade and the snow clock.
function trkFrame(dt){if(snowing)trkSnowClock+=dt;
 for(const L of Object.values(trLayers)){L.u.uHead.value=L.head;L.u.uSnow.value=trkSnowClock;
  if(L.hi>=0){for(const [b,s] of [[L.pos,3],[L.nor,3],[L.uv,2],[L.seq,1],[L.snw,1],[L.str,1]]){b.updateRange.offset=L.lo*4*s;b.updateRange.count=(L.hi-L.lo+1)*4*s;b.needsUpdate=true}
   L.g.setDrawRange(0,Math.min(L.head,L.n)*6);L.lo=Infinity;L.hi=-1}}}

