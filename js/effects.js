// Freeride · Snow particles, snowfall and ski tracks
// Two kinds of flying snow (since 1.8.11): grains, small and heavy, that fly in an arc and drop back into the snow, and
// powder, soft clouds that slow down at once, grow, drift with the wind and are lit by the sun from one side.
const PMAX=MOBILE?1400:3200,ppos=new Float32Array(PMAX*3),pvel=new Float32Array(PMAX*3),plife=new Float32Array(PMAX),pttl=new Float32Array(PMAX),psz=new Float32Array(PMAX),palp=new Float32Array(PMAX),pkind=new Float32Array(PMAX*2),pmax=new Float32Array(PMAX);let pHead=0,pTick=0;
const partU={uScale:{value:500},uPx:{value:1},uCol:{value:lin('#f4f8ff')},uLit:{value:new T.Color(1,1,1)},uShade:{value:new T.Color(.6,.72,.9)},uSun:{value:new V3(0,1,0)},uOpen:{value:1},noiseTex:{value:NOISETEX}};
const PSHADER={vertexShader:`attribute float aSize;attribute float aAlpha;attribute vec2 aKind;uniform float uScale,uPx;varying float vA;varying vec2 vK;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float z=max(.1,-mv.z),px=aSize*uScale*uPx/z;gl_PointSize=clamp(px,1.5*uPx,900.);gl_Position=projectionMatrix*mv;
  // Close to the lens a cloud thins out, so it never blinds the rider.
  vA=aAlpha*min(1.,px/(1.5*uPx))*mix(smoothstep(.25,.9,z),smoothstep(.9,4.2,z),aKind.x);vK=aKind;}`,
 fragmentShader:`uniform vec3 uCol,uLit,uShade,uSun;uniform float uOpen;uniform sampler2D noiseTex;varying float vA;varying vec2 vK;
 void main(){
  vec2 c=gl_PointCoord-.5;float r=length(c),a;vec3 col=uCol*mix(uShade,uLit,uOpen);
  if(vK.x<.5)a=1.-smoothstep(.18,.5,r);
  else{
   // Billows from two layers of noise, turned differently for every cloud.
   float s=sin(vK.y*40.),k=cos(vK.y*40.);vec2 q=mat2(k,s,-s,k)*c;
   float n=texture2D(noiseTex,(q*5.+vK.y*91.)/256.*2.).r*.6+texture2D(noiseTex,(q*13.+vK.y*57.)/256.*2.).g*.4;
   a=1.-smoothstep(.08,.5,r+(n-.5)*.5);a*=a*(.3+1.2*n);
   vec3 nn=normalize(vec3(c.x*2.,-c.y*2.,.55)+(n-.5)*.5);
   // Thin snow dust lets light through: against the sun it glows instead of going dark.
   float back=max(0.,-uSun.z);
   col=uCol*mix(uShade,uLit*(1.+.25*back),uOpen*(.42+.58*smoothstep(-.6,.75,dot(nn,uSun)+back*.75)));
  }
  a*=vA;if(a<.004)discard;gl_FragColor=vec4(col,a);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
 }`};
const pgeo=new T.BufferGeometry();pgeo.setAttribute('position',new T.BufferAttribute(ppos,3));pgeo.setAttribute('aSize',new T.BufferAttribute(psz,1));pgeo.setAttribute('aAlpha',new T.BufferAttribute(palp,1));pgeo.setAttribute('aKind',new T.BufferAttribute(pkind,2));
const parts=new T.Points(pgeo,new T.ShaderMaterial({uniforms:partU,...PSHADER,transparent:true,depthWrite:false}));parts.frustumCulled=false;parts.renderOrder=2;scene.add(parts);
parts.onBeforeRender=(r,_s,c)=>{partU.uPx.value=r.getPixelRatio();partU.uSun.value.copy(sunDir).transformDirection(c.matrixWorldInverse)};
// soft 0: a grain, 1: a cloud of powder. thick: how dense it starts.
function emit(x,y,z,vx,vy,vz,spr,size,ttl,soft=0,thick=.8){const i=pHead++%PMAX;ppos[i*3]=x;ppos[i*3+1]=y;ppos[i*3+2]=z;pvel[i*3]=vx+(rnd()-.5)*spr;pvel[i*3+1]=vy+rnd()*spr*.6;pvel[i*3+2]=vz+(rnd()-.5)*spr;pttl[i]=plife[i]=ttl*(.6+rnd()*.6);psz[i]=size*(.6+rnd()*.8);pkind[i*2]=soft;pkind[i*2+1]=rnd();pmax[i]=thick}
function burst(n,p,v,spr,size){for(let i=0;i<n;i++){const soft=size>1.5||i%3===0?1:0;
 emit(p.x+(rnd()-.5)*.8,p.y+.15,p.z+(rnd()-.5)*.8,v.x*.25,(soft?.5:1.5)+v.y*.1,v.z*.25,spr,soft?size*(size>1.5?1:2.1):size*.1,soft?1.7:1.1,soft,soft?.42:.9)}}
// Landing: a ring of powder pushed out to all sides, higher and thicker the harder it was and the deeper the snow.
function landPuff(p,v,hard,powder){const n=Math.round((MOBILE?5:11)*clamp(hard/6,.3,2)*(.45+powder));
 for(let i=0;i<n;i++){const a=i/n*TAU+rnd(),s=1+hard*.28*(.5+rnd());emit(p.x+Math.sin(a)*.35,p.y+.1,p.z+Math.cos(a)*.35,v.x*.45+Math.sin(a)*s,.4+rnd()*(.35+hard*.1),v.z*.45+Math.cos(a)*s,.5,.7+powder*.8,1.3+powder,1,.24+.3*powder)}}
// Snow a rider throws up. phi: lean, skid and brake 0–1, powder 0 (groomed) to 1 (deep), far: thinner for others.
const sprayAcc={};
function rideSpray(key,p,v,yaw,phi,skid,brake,brakeSide,powder,board,dt,thin=1){
 const sp=Math.hypot(v.x,v.z);if(sp<3||!snowHere(p.x,p.z)||Powder.stone(p.x,p.z)>.55){sprayAcc[key]=null;return}
 const acc=sprayAcc[key]||={g:0,m:0},fx=Math.sin(yaw),fz=Math.cos(yaw),lean=Math.min(1,Math.abs(phi)*1.25),dig=Math.min(1.6,skid*1.25+brake*1.5+lean*(.32+.3*powder)),k=(MOBILE?.45:1)*thin;
 // The spray leaves on the outside of the turn; braking throws it ahead of the skis.
 const out=-Math.sign(phi||brakeSide||1),lx=fz*out,lz=-fx*out,push=sp*(.1+.17*Math.min(1,dig));
 acc.g+=dt*k*sp*(dig*10+powder*(6+5*dig));acc.m+=dt*k*sp*(dig*1.7+powder*(3.4+2*dig)+.05);
 const len=board===1||skid>.3?1.3:.9;
 for(;acc.g>=1;acc.g--){const o=(rnd()-.5)*len,w=(rnd()<.5?1:-1)*.12;
  emit(p.x+fx*o+lx*w,p.y+.05,p.z+fz*o+lz*w,v.x*.5+lx*push*(1+rnd()*.5),(.5+rnd()*1.7+powder*1.2)*Math.min(1.3,sp*.085)*(.6+dig*.6),v.z*.5+lz*push*(1+rnd()*.5),1+powder,.035+rnd()*.045,.8+powder*.3,0,.95)}
 for(;acc.m>=1;acc.m--){const o=(rnd()-.5)*len-.35,w=(rnd()<.5?1:-1)*.14;
  emit(p.x+fx*o+lx*w,p.y+.1+powder*.08,p.z+fz*o+lz*w,v.x*(.34+.14*dig)+lx*push*.8,(.25+rnd()*.5+powder*(.7+rnd()*(.6+1.5*dig)))*Math.min(1.2,sp*.07),v.z*(.34+.14*dig)+lz*push*.8,.7+powder*.5,.42+dig*.3+powder*(.5+.3*dig),.75+powder*.75+dig*.2,1,Math.min(.5,.14+dig*.1+powder*.28))}
}
// Is the rider in the shade of a mountain? Then the powder turns blue instead of shining white.
let openT=0;
function updateParticles(dt){
 if((openT-=dt)<=0){openT=.22;let lit=1;for(let s=12;s<900&&lit;s*=1.45)if(hAt(P.p.x+sunDir.x*s,P.p.z+sunDir.z*s)>P.p.y+1.5+sunDir.y*s)lit=0;partU.uOpen.goal=lit}
 partU.uOpen.value=damp(partU.uOpen.value,partU.uOpen.goal??1,5,dt);pTick++;
 const heavy=Math.exp(-.7*dt),light=Math.exp(-2.7*dt),wx=.7+.5*noise(time*.23,4)+7.5*WX.storm*WX.gust,wz=.35+.4*noise(time*.19,12)+5.2*WX.storm*WX.gust;let live=0;
 for(let i=0;i<PMAX;i++){
  if(plife[i]<=0){palp[i]=0;continue}live=1;plife[i]-=dt;const k=i*3,soft=pkind[i*2]>.5,dr=soft?light:heavy,q=Math.max(0,plife[i]/pttl[i]);
  if(soft){pvel[k]=wx+(pvel[k]-wx)*dr;pvel[k+2]=wz+(pvel[k+2]-wz)*dr;pvel[k+1]=-.22+(pvel[k+1]+.22)*dr;psz[i]*=1+dt*(.45+1.5*q);palp[i]=pmax[i]*Math.min(1,(1-q)*9)*q*(2-q)*.9}
  else{pvel[k]*=dr;pvel[k+2]*=dr;pvel[k+1]-=8.2*dt;palp[i]=pmax[i]*Math.min(1,q*3);if(pvel[k+1]<0&&(i+pTick)%4===0&&ppos[k+1]<hAt(ppos[k],ppos[k+2]))plife[i]=0}
  ppos[k]+=pvel[k]*dt;ppos[k+1]+=pvel[k+1]*dt;ppos[k+2]+=pvel[k+2]*dt
 }
 parts.visible=!!live;if(live)for(const n of ['position','aSize','aAlpha','aKind'])pgeo.attributes[n].needsUpdate=true
}
// Snowfall (since 1.8.7): flakes fall from the sky all around the camera. Three depths: big soft flakes close by, a dense
// curtain in the middle and fine specks far out. All of it moves in the vertex shader, wrapped around the camera.
const SNF=MOBILE?8000:24000,snowU={uScale:partU.uScale,uPx:{value:1},uOff:{value:new V3()},uT:{value:0},uCam:{value:new V3()},uCol:{value:lin('#ffffff')},uNear:{value:.9},uWind:{value:new V3()},uCamV:{value:new V3()},uAmt:{value:0}};
const snowfall=(()=>{
 const p=new Float32Array(SNF*3),k=new Float32Array(SNF*4),r=n=>{const x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)};
 for(let i=0;i<SNF;i++){
  const layer=i%10<3?0:i%10<7?1:2,R=[16,40,115][layer];
  for(let j=0;j<3;j++)p[i*3+j]=r(i*3+j+1)*R;
  k[i*4]=R;k[i*4+1]=[.046,.1,.24][layer]*(.65+.9*r(i+.31)**2);k[i*4+2]=.75+.6*r(i+.57);k[i*4+3]=r(i+.83)*TAU
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('aFl',new T.BufferAttribute(k,4));
 const m=new T.Points(g,new T.ShaderMaterial({uniforms:snowU,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`attribute vec4 aFl;uniform float uScale,uPx,uT,uNear,uAmt;uniform vec3 uOff,uCam,uWind,uCamV;varying float vA;varying float vR;varying vec3 vQ;
  void main(){
   float R=aFl.x;vec3 q=position+uOff*aFl.z;
   // Every flake sways in its own little circles on the way down.
   q.xz+=vec2(sin(uT*1.3*aFl.z+aFl.w),cos(uT*1.1*aFl.z+aFl.w*1.7))*(.22+R*.006);
   vec3 d=mod(q-uCam+R*.5,R)-R*.5;
   vec4 mv=viewMatrix*vec4(uCam+d,1.);gl_Position=projectionMatrix*mv;
   float z=max(.1,-mv.z),px=aFl.y*uScale*uPx/z;float size=clamp(px,1.9*uPx,30.*uPx);
   // While the shutter is open a flake draws a line: from the wind and from the ride through it.
   vec4 mo=viewMatrix*vec4(uCam+d-(uWind*aFl.z-uCamV)*.0085,1.);vec2 e=(mv.xy/z-mo.xy/max(.1,-mo.z))*uScale*uPx;float el=length(e),len=min(el,64.*uPx);
   size*=mix(1.,.62,len/(size+len));gl_PointSize=size+len;vQ=vec3(el>.5?e/el:vec2(1.,0.),size/(size+len));
   vA=min(1.,.45+px/(1.9*uPx))*smoothstep(uNear*.5,uNear*1.6,z)*(1.-smoothstep(.36*R,.5*R,length(d)))*.95*uAmt*mix(.45,1.,sqrt(vQ.z));vR=step(6.*uPx,px);
  }`,
  fragmentShader:`uniform vec3 uCol;varying float vA;varying float vR;varying vec3 vQ;
  void main(){vec2 c=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y);c=vec2(dot(c,vQ.xy),dot(c,vec2(-vQ.y,vQ.x)));float tail=mix(1.-smoothstep(.12,.5,abs(c.x)),1.,vQ.z);c.x=sign(c.x)*max(abs(c.x)-.5+.5*vQ.z,0.);c/=vQ.z;float r=length(c)*(1.+vR*.1*sin(atan(c.y,c.x)*6.)),a=(1.-smoothstep(mix(.05,.2,vQ.z),.5,r))*vA*tail;if(a<.02)discard;gl_FragColor=vec4(uCol,a);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  }`}));
 m.frustumCulled=false;m.visible=false;m.renderOrder=3;scene.add(m);return m
})();
function setSnowing(on){setWeather(on?1:0)}
const flakeCam=new V3();
function updateSnowfall(dt){
 // No flakes inside the ice and rock tunnels.
 snowfall.visible=WX.snow>.02&&!P.tun?.inside;if(!snowfall.visible)return;snowU.uAmt.value=WX.snow;
 const gust=1+.7*noise(time*.21,17);snowU.uT.value=time%6000;
 const st=WX.storm*WX.gust;snowU.uWind.value.set(1.1*gust+.4*noise(time*.5,5)+10.5*st,-1.75-.25*noise(time*.4,9)-1.4*st,.55*gust+7.3*st);snowU.uOff.value.addScaledVector(snowU.uWind.value,dt);
 if(dt>0){tv1.copy(cam.position).sub(flakeCam).divideScalar(dt);if(tv1.lengthSq()>3600)tv1.set(0,0,0);snowU.uCamV.value.lerp(tv1,.35);flakeCam.copy(cam.position)}
 snowU.uNear.value=P.mode==='lift'&&P.lift?.kind==='cabin'?2.2:.9
}
snowfall.onBeforeRender=(r,_s,c)=>{snowU.uPx.value=r.getPixelRatio();snowU.uCam.value.setFromMatrixPosition(c.matrixWorld)};
// Snow tracks (since 1.7.36). Every kind of track has its own drawn groove: two crisp ski grooves, a smooth
// snowboard carve, the lug pattern of a snowmobile track between its two runners, and deep, crumbly trenches
// in powder. A normal map lets low sun catch the edges. Old tracks fade out at the end of their buffer, they
// slowly fill in while it snows, and other riders leave tracks too.
const TRK_DEF={ski:{n:3200,len:2.4,k:5},board:{n:1800,len:3,k:5},sled:{n:1400,len:1.05,k:6},deepski:{n:2500,len:1.75,k:6.5},deep:{n:2000,len:1.7,k:5},deepsled:{n:1000,len:1.2,k:5.5},scrape:{n:1500,len:1.6,k:3.4},plow:{n:1100,len:2.1,k:5.5},foot:{n:900,len:.46,k:4.2},slide:{n:700,len:3.4,k:4.2},tow:{n:3600,len:3.1,k:4.4,fixed:1}};
let trkSnowClock=0;// trkCut: the snow itself is dented here (js/powder.js), so the flat track only shows from far away.
let trkCut=0;const trPrev={},trAcc={},trDeep={},trWay={};
// How deep each kind is cut, in metres. From graphics level Medium on the grooves are traced as real relief: the view
// reaches down into them, the near wall hides the bottom and the rim throws its shadow inside.
const TRK_DEPTH={ski:.05,board:.05,sled:.075,deepski:.21,deep:.24,deepsled:.22,scrape:.04,plow:.2,foot:.09,slide:.085,tow:.07};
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
 // Braking in deep snow (since 1.8.23): one wide area swept down to firm snow, what lay there is piled up as a wall on the side it was pushed to (x>0).
 if(kind==='plow'){
  const s=x+.05*loop(3,1.7,5),floor=-.86*sstep(-.97,-.78,s)*(1-sstep(.36,.56,s)),wall=s>.44?.5*bump(.44,1,Math.min(1,s))*(.7+.6*loop(4,2.4,8)):0;
  return floor+wall+(s<.45?.05*Math.sin(s*23+loop(3,1,2)*3)+.075*loop(6,2.2,3):.05*loop(9,2.6,1))+(s<-.86?.12*bump(-1,-.84,s):0)
 }
 // Boot prints, left and right in turn: heel, ball of the foot and a little lug pattern.
 if(kind==='foot'){
  // Single 32 cm sole. The tread at the toe is wider than at the heel.
  const y=(.5-v)*.46/.16,u=x*.106/.061;
  const e=Math.min(Math.hypot(u*(y>0?.96:1.08),(y-.38)/.62),Math.hypot(u*1.14,(y+.6)/.4));
  return e<1?-.92+.28*sstep(.45,.65,Math.cos(y*26+Math.abs(u)*2.8)):.24*bump(1,1.44,e)
 }
 // A fallen rider (since 1.8.61): a wide trough wiped out by the body, uneven, with drag marks of arms and legs and loose snow on both sides.
 if(kind==='slide'){
  const s=x+.09*loop(2.2,1.3,6),r=Math.abs(s),floor=-.62*(1-sstep(.5,.76,r))*(.78+.34*loop(2.6,1.8,3));
  const drag=(c,w,o)=>{const t=Math.abs(s-c-.13*loop(0,1.1,o))/w;return t<1?-.3*(1-t*t)*clamp(.5+1.1*loop(0,1.7,o+5),0,1):0};
  return floor+drag(-.3,.1,1)+drag(.08,.07,8)+drag(.36,.09,14)+.085*loop(7,2.4,2)+(r>.6?.5*bump(.6,1,Math.min(1,r))*clamp(.5+.95*loop(5,3,s>0?4:12),.08,1.3):0)
 }
 // Under a T-bar: a shallow, packed trough with the grooves of many pairs of skis in it.
 if(kind==='tow'){
  const w=.02*Math.sin(v*TAU),gr=(c,r,d)=>{const t=Math.abs(x-c-w)/r;return t<1?-d*(1-t*t):0};
  return -.2*(1-ax**4)+gr(-.24,.075,.62)+gr(.2,.075,.66)+gr(-.4,.06,.3)+gr(.37,.06,.34)+gr(.03,.05,.2)+.2*bump(.72,.97,ax)*(.6+.5*loop(4,1.6,6))+.03*loop(7,2,2)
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
 const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},cm=mk(),xm=cm.getContext('2d'),im=xm.createImageData(W,H),inn=xm.createImageData(W,H);
 const edge=kind.startsWith('deep')||kind==='plow'?.9:.84;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const o=(j*W+i)*4,v=at(i,j),ax=Math.abs((i+.5)/W*2-1),d=Math.max(0,-v),lip=Math.max(0,v);
  // Albedo: slightly blue and darker deep in the groove, a little brighter on the thrown-up lips; alpha fades at the rim.
  const sh=Math.min(1,d);im.data[o]=255*Math.min(1,1-.38*sh+.05*lip);im.data[o+1]=255*Math.min(1,1-.28*sh+.05*lip);im.data[o+2]=255*Math.min(1,1-.11*sh+.03*lip);im.data[o+3]=255*(1-sstep(edge,1,ax))*(kind==='foot'?sstep(.02,.22,Math.abs(v)):1);
  let nx=-(at(i+1,j)-at(i-1,j))*k,ny=(at(i,j+1)-at(i,j-1))*k*.5,nz=1;const l=Math.hypot(nx,ny,nz);
  inn.data[o]=(nx/l*.5+.5)*255;inn.data[o+1]=(ny/l*.5+.5)*255;inn.data[o+2]=(nz/l*.5+.5)*255;
  // Alpha carries the height for the relief, −1.1 to .5.
  inn.data[o+3]=255*clamp((v+1.1)/1.6,0,1)}
 xm.putImageData(im,0,0);
 const flip=new Uint8Array(W*H*4);for(let j=0;j<H;j++)flip.set(inn.data.subarray(j*W*4,(j+1)*W*4),(H-1-j)*W*4);
 const map=new T.CanvasTexture(cm),nm=new T.DataTexture(flip,W,H,T.RGBAFormat);nm.magFilter=T.LinearFilter;nm.minFilter=T.LinearMipmapLinearFilter;nm.generateMipmaps=true;nm.needsUpdate=true;
 for(const t of[map,nm]){t.wrapS=T.ClampToEdgeWrapping;t.wrapT=T.RepeatWrapping;t.anisotropy=4}map.encoding=T.sRGBEncoding;return {map,nm}}
const TRK_GLSL=`vec2 tUv=vUv;float trkLit=1.;
#if __VERSION__ >= 300
#define TRKTEX(t) textureGrad(t,tUv,tDx,tDy)
#define TRKH(p) (textureGrad(normalMap,p,tDx,tDy).a*1.6-1.1)
vec2 tDx=dFdx(vUv),tDy=dFdy(vUv);float tFar=length(vViewPosition);
if(uDeep>0.&&tFar<46.){
 {
  // How far the picture slides along the snow per metre of depth, seen from the eye and from the sun.
  // The direction runs on smoothly from piece to piece, so the shadows have no steps.
  vec3 N=normalize(vNormal),gU=vTrkU,gV=vTrkV,V=normalize(vViewPosition);float vn=dot(V,N);
  vec3 Vt=(V-N*vn)/max(vn,.2);vec2 vs=vec2(dot(gU,Vt),dot(gV,Vt));
  float D=uDeep*(1.-smoothstep(24.,46.,tFar))*min(1.,.35+vTrkA),st=.16,ray=.5,h=0.;
  for(int i=0;i<11;i++){h=TRKH(vUv+vs*D*ray);if(h>=ray)break;ray-=st;}
  float over=max(h-ray,0.),under=max(ray+st-TRKH(vUv+vs*D*(ray+st)),0.);ray+=st*over/max(.001,over+under);
  tUv=vUv+vs*D*ray;
  #if NUM_DIR_LIGHTS > 0
  vec3 Ls=directionalLights[0].direction;float ln=dot(Ls,N);
  if(ln>.02){vec3 Lt=(Ls-N*ln)/max(ln,.14);vec2 ls=vec2(dot(gU,Lt),dot(gV,Lt));float sh=0.;
   for(int i=1;i<7;i++){float up=(.5-ray)*float(i)/6.;sh=max(sh,TRKH(tUv+ls*D*up)-ray-up);}
   trkLit=1.-smoothstep(.02,.24,sh);}
  #endif
 }
}
#else
#define TRKTEX(t) texture2D(t,tUv)
#endif
vec4 texelColor=mapTexelToLinear(TRKTEX(map));
// With real shadows in the groove the painted ones step back.
if(uDeep>0.)texelColor.rgb=mix(texelColor.rgb,vec3(.93,.96,1.),.45*(1.-smoothstep(20.,46.,length(vViewPosition))));
#if NUM_DIR_LIGHT_SHADOWS != 3
texelColor.rgb*=mix(vec3(.62,.74,.92),vec3(1.),trkLit);
#endif
diffuseColor*=texelColor;diffuseColor.a*=vTrkA*(1.-stoneMask(cameraPosition-vViewPosition*mat3(viewMatrix),normalize(vNormal*mat3(viewMatrix)),vTrkS.y,vTrkS.z));
if(diffuseColor.a<.004)discard;`;
const trLayers={};
for(const [kind,d] of Object.entries(TRK_DEF)){
 const n=MOBILE&&!d.fixed?d.n>>1:d.n,g=new T.BufferGeometry(),idx=new Uint32Array(n*6);for(let i=0;i<n;i++){const a=i*4;idx.set([a,a+1,a+2,a+1,a+3,a+2],i*6)}
 const A=(s,k)=>{const b=new T.BufferAttribute(new Float32Array(n*4*s),s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);return b};
 const pos=A(3,'position'),nor=A(3,'normal'),uv=A(2,'uv'),seq=A(1,'aSeq'),snw=A(1,'aSnow'),dir=A(3,'aDir'),bare=A(3,'aBare'),lamp=A(4,'aLamp');g.setIndex(new T.BufferAttribute(idx,1));g.setDrawRange(0,0);
 const {map,nm}=trkTextures(kind,d.k*(kind.startsWith('deep')||kind==='foot'||kind==='plow'||kind==='slide'?1.02:.78)),u={uHead:{value:0},uN:{value:d.fixed?1e7:n},uSnow:{value:0},uDeep:{value:0},noiseTex:{value:NOISETEX},tunShade:TUNSHADE,...TEXU},str=A(1,'aStr');
 const m=new T.MeshStandardMaterial({map,normalMap:nm,color:0xf3f7ff,roughness:.92,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
 m.defines={...m.defines,TRK_RELIEF:''};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aSeq;attribute float aSnow;attribute float aStr;attribute vec3 aDir;attribute vec3 aBare;attribute vec4 aLamp;varying vec4 vLamp;uniform float uHead,uN,uSnow,uDeep;varying vec3 vTrkS;varying vec3 vTrkU,vTrkV;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvLamp=aLamp;vTrkU=normalMatrix*vec3(-aDir.y,0.,aDir.x)*aDir.z;vTrkV=normalMatrix*vec3(aDir.x,0.,aDir.y)*'+(1/d.len).toFixed(4)+';\nvTrkS.yz=aBare.xy;vTrkS.x='+TRK_ALPHA.toFixed(2)+'*aStr*(1.-smoothstep(.72,1.,(uHead-aSeq)/uN))*(1.-smoothstep(0.,150.,uSnow-aSnow));\nif(uDeep>0.)vTrkS.x=min(.97,vTrkS.x*1.22);\nif(aBare.z>0.)vTrkS.x*=mix(1.,smoothstep('+(Powder.SEE*.7).toFixed(1)+','+(Powder.SEE*.92).toFixed(1)+',length((modelViewMatrix*vec4(position,1.)).xyz)),aBare.z);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTrkS;varying vec3 vTrkU,vTrkV;varying vec4 vLamp;uniform float uDeep,tunShade;\n#define vTrkA vTrkS.x\n'+GLSL_NOISE+'\n'+GLSL_SURF+'\n'+GLSL_STONE).replace('#include <map_fragment>',TRK_GLSL).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+GLSL_LAMP).replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace(/texture2D\( normalMap, vUv \)/g,'TRKTEX(normalMap)'))};
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=1;scene.add(mesh);
 trLayers[kind]={kind,n,len:d.len,g,pos,nor,uv,seq,snw,str,dir,bare,lamp,u,head:0,lo:Infinity,hi:-1}}
// One segment of a lane (one groove) from its last point to (x,z), w metres wide.
// str: how clearly it shows (0..1). lead: how far the left end runs ahead of the right one, in metres. flip: mirrored.
// The sprite surface follows the same terrain triangles as the skis.
function snowHere(x,z,rock=true){
 if(Math.abs(x)>WORLD||Math.abs(z)>WORLD||!Number.isFinite(x+z))return false;
 if(z>825&&z<1180&&Math.abs(x)<470&&streetAt(x,z))return false;
 if(ZT&&Zirbe.shore(x,z)<-1.5)return false;
 for(const b of BRIDGES){
  const u=(x-b.P0[0])*b.ux+(z-b.P0[1])*b.uz;
  if(u>=0&&u<=b.L&&Math.abs((x-b.P0[0])*b.px+(z-b.P0[1])*b.pz)<=b.hw)return false
 }
 if(rock&&bil(TCOL,x,z,3,2)<.68&&bil(GEDGE,x,z)>-.6)return false;
 return !solidNear(x,z,.045)
}
// Where tracks can be drawn. Bare rock is cut out per pixel by the shader, with the same pattern the ground is drawn with.
const trkHere=(x,z)=>snowHere(x,z,false),trkY=(x,z)=>hAt(x,z)+Powder.road(x,z,0)+.03;
function trkSeg(lane,kind,x,z,w,str=1,lead=0,flip=false){
 const L=trLayers[kind];let pv=trPrev[lane];if(!pv){trPrev[lane]={x,z,kind,v:0,l:null,r:null,w,str:kind==='foot'?str:0,lead,flip};return}
 // A new kind of track starts where the last one ended and fades in.
 if(pv.kind!==kind||pv.flip!==flip){
  // Cross-fade the two materials over the same section instead of leaving a gap.
  if(pv.str>0&&pv.kind)trkSeg(lane,pv.kind,x,z,pv.w,0,pv.lead,pv.flip);
  pv={...pv,kind,v:0,l:null,r:null,d:null,str:0,lead,flip};trPrev[lane]=pv
 }
 const dx=x-pv.x,dz=z-pv.z,l=Math.hypot(dx,dz);if(l<.05)return;if(l>5.5){trPrev[lane]={x,z,kind,v:0,l:null,r:null,w,str:0,lead,flip};return}
 // Split long frames over crests so a track never bridges across a hollow.
 if(!trkHere(x,z)||!trkHere(pv.x+dx*.5,pv.z+dz*.5)){delete trPrev[lane];return}
 if(l>1.18){trPrev[lane]=pv;trkSeg(lane,kind,pv.x+dx*.5,pv.z+dz*.5,(w+pv.w)/2,(str+pv.str)/2,(lead+pv.lead)/2,flip);trkSeg(lane,kind,x,z,w,str,lead,flip);return}
 if(w>.45&&(!trkHere(x+dz/l*w*.45,z-dx/l*w*.45)||!trkHere(x-dz/l*w*.45,z+dx/l*w*.45))){delete trPrev[lane];return}
 const nx=-dz/l*.5,nz=dx/l*.5,px=nx*w,pz=nz*w,qx=nx*pv.w,qz=nz*pv.w,i=L.head%L.n,a=i*4,
  pl=pv.l||[pv.x-qx,trkY(pv.x-qx,pv.z-qz),pv.z-qz],pr=pv.r||[pv.x+qx,trkY(pv.x+qx,pv.z+qz),pv.z+qz],
  cl=[x-px,trkY(x-px,z-pz),z-pz],cr=[x+px,trkY(x+px,z+pz),z+pz],v0=pv.v,v1=v0+l/L.len;
 L.pos.array.set([...pl,...pr,...cl,...cr],a*3);normalAt(x,z,tv4);
 // Both ends carry their own normal: light and shadow run on smoothly from one piece to the next.
 const n1=[tv4.x,tv4.y,tv4.z],n0=pv.n||(normalAt(pv.x,pv.z,tv4),[tv4.x,tv4.y,tv4.z]);L.nor.array.set([...n0,...n0,...n1,...n1],a*3);
 const side=flip?-1:1,d1=[dx/l,dz/l,side/Math.max(.05,w)],d0=pv.d||d1;L.dir.array.set([...d0,...d0,...d1,...d1],a*3);
 const s0=pv.lead/L.len*.5,s1=lead/L.len*.5,u0=+flip,u1=1-u0;
 L.uv.array.set([u0,v0-s0,u1,v0+s0,u0,v1-s1,u1,v1+s1],a*2);L.str.array.set([pv.str,pv.str,str,str],a);L.seq.array.fill(L.head,a,a+4);L.snw.array.fill(trkSnowClock,a,a+4);
 const b1=[bil(TCOL,x,z,3,2),clamp(groomAt(x,z),0,1),kind==='foot'||kind==='tow'?0:trkCut],b0=pv.b||b1;L.bare.array.set([...b0,...b0,...b1,...b1],a*3);
 const g1=[...Tunnels.lampAt(x,z)],g0=pv.g||g1;L.lamp.array.set([...g0,...g0,...g1,...g1],a*4);
 L.head++;L.lo=Math.min(L.lo,i);L.hi=Math.max(L.hi,i);
 trPrev[lane]={x,z,kind,v:v1%64,l:cl,r:cr,n:n1,d:d1,b:b1,g:g1,w,str,lead,flip};if(v1>=64){trPrev[lane].l=null;trPrev[lane].r=null}}
// A rider's tracks: call with the distance covered since the last call. board: 0 ski, 1 snowboard, 2 snowmobile, 3 boots.
// The shape follows the stance: where the skis point (yaw + brakeYaw) against where the rider really moves decides
// between two clean grooves and one wide scraped band; lean (edge angle) presses the outer ski in and lifts the inner one.
const laneV=new V3();
// Where the skis really point. In a turn they follow the way while the rider already looks into the bend.
const skiHead=skis=>{let a=0,b=0;for(const o of skis){o.getWorldPosition(laneV);a+=o.matrixWorld.elements[8];b+=o.matrixWorld.elements[10]}return Math.atan2(a,b)};
// Where the two skis really are, measured across the way from the middle of the rider: the tracks lie under the skis.
// A ski on its edge touches the snow with the lower edge only, so the track moves there.
const skiLanes=(skis,root,ux,uz)=>{
 const [a,b]=skis?skis.map(o=>{o.getWorldPosition(laneV);const m=o.matrixWorld.elements,e=-.045*clamp(m[1]*2.5,-1,1);return (laneV.x+m[0]*e-root.position.x)*ux+(laneV.z+m[2]*e-root.position.z)*uz}):[.124,-.124],m=(a+b)/2,h=clamp((a-b)/2,.075,.3);
 return Math.abs(m)<.5?[m+h,m-h]:[.124,-.124]};
function trackStep(key,dist,x,z,yaw,board,skid,brakeYaw,lean=0,cut=false,skis=null,root=null){
 if(board===3)return;trkCut=0;
 const a=(trAcc[key]||0)+dist;if(a<.36){trAcc[key]=a;return}trAcc[key]=0;
 // The track reaches a little ahead of the bindings, so its open end stays hidden below the rider.
 {const w=trAcc[key+'P'];trAcc[key+'P']={x,z};if(w){const l=Math.hypot(x-w.x,z-w.z);if(l>.05&&l<6){x+=(x-w.x)/l*.32;z+=(z-w.z)/l*.32}}}
 if(!trkHere(x,z)||streetAt(x,z)){trackReset(key);return}
 const gr=clamp(groomAt(x,z),0,1),powder=sstep(.04,.96,1-gr);
 trkCut=+cut;
 const snow=gr>.6?0:Powder.depth(x,z),deep=trDeep[key]=snow>(trDeep[key]?.2:.32),soft=.78+.22*powder;
 const fade=Math.min(1,(trWay[key]?.fade||0)+a/1.6);
 const alpha=(board===2?.42+.6*powder:.6+.48*powder)*fade*clamp(.83+Math.abs(lean)*.26+Math.abs(skid)*.28+.09*Math.min(1,a),.7,1.35);
 const way=trWay[key],mx=way?x-way.x:0,mz=way?z-way.z:0,ml=Math.hypot(mx,mz),head=!board&&skis?skiHead(skis):yaw+(board===2?0:brakeYaw);
 let turn=way&&ml>.05&&ml<6?wrapA(head-Math.atan2(mx,mz)):way?.turn||0;
 // Skis leave the same track forwards and backwards.
 if(turn>PI/2)turn-=PI;else if(turn<-PI/2)turn+=PI;
 turn=way?lerp(way.turn,turn,.55):turn;trWay[key]={x,z,turn,fade};
 const side=Math.abs(Math.sin(turn)),flat=Math.cos(turn),bank=Math.min(1,Math.abs(lean)),ux=Math.cos(head-turn),uz=-Math.sin(head-turn),scrape=side>(trPrev[key+'C']?.kind==='scrape'?.15:.21);
 const swap=(to,off)=>{for(const s of off){const o=trPrev[key+s];if(o&&!trPrev[key+to])trPrev[key+to]={...o,x:to==='C'?way?.x??x:o.x,z:to==='C'?way?.z??z:o.z,v:0,l:null,r:null,n:null,d:null,str:0};delete trPrev[key+s]}};
 if(board===2){
  // The snowmobile's track digs in wider when the tail slides.
  swap('C',['L','R']);trkSeg(key+'C',deep?'deepsled':'sled',x,z,1.28+powder*.2+side*.65,alpha*1.14);return
 }
 const len=board===1?1.5:1.62,lead=clamp((turn<0?-1:1)*(.3+len*side)*flat/Math.max(.2,side),-1.5,1.5);
 // Turned across the way in deep snow, everything under the rider pushes as one.
 const plow=deep&&side>(trPrev[key+'C']?.kind==='plow'?.3:.42);
 if(board===1){
  swap('C',['L','R']);
  if(deep&&plow)trkSeg(key+'C','plow',x,z,.6+1.35*side,Math.min(1,soft*alpha*1.1),lead,turn<0);
  else if(deep)trkSeg(key+'C','deep',x,z,(.66-.14*bank)*soft+side*1.15,soft*alpha);
  else if(scrape)trkSeg(key+'C','scrape',x,z,.22+len*side,alpha*(.84+.24*side),lead,turn<0);
  else{
   // A flat board leaves a broad, faint band, a board on its edge a narrow, sharp line under that edge.
   const off=Math.sign(lean)*.11*bank;trkSeg(key+'C','board',x+ux*off,z+uz*off,.33-.17*bank,alpha*(.85+.3*bank))
  }
  return
 }
 if(plow){swap('C',['L','R']);trkSeg(key+'C','plow',x,z,.75+1.45*side,Math.min(1,soft*alpha*1.1),lead,turn<0);return}
 // Braking, both skis sweep the same snow: one wide band (since 1.8.55), wider the further sideways they stand.
 if(!deep&&side>(trPrev[key+'C']?.kind==='scrape'?.3:.42)){swap('C',['L','R']);trkSeg(key+'C','scrape',x,z,.62+1.75*Math.max(0,side-.42),alpha*(.84+.24*side),lead,turn<0);return}
 // Two skis leave two tracks, each right under its ski. A band gets wider the further sideways the ski slides. Far across the
 // way the two move apart just enough to leave a clean ridge between them, and stay within the length of the skis.
 const lanes=skiLanes(skis,root,ux,uz),mid=(lanes[0]+lanes[1])/2,gap=Math.max(lanes[0]-lanes[1],deep?0:.13+.45*side);lanes[0]=mid+gap/2;lanes[1]=mid-gap/2;
 const smear=side>((trPrev[key+'L']||trPrev[key+'R'])?.kind==='scrape'?.15:.21);
 if(trPrev[key+'C']&&way){for(const [s,o] of [['L',lanes[0]],['R',lanes[1]]])trPrev[key+s]={x:way.x+ux*o,z:way.z+uz*o,kind:'',v:0,l:null,r:null,w:.17,str:0,lead:0,flip:false};delete trPrev[key+'C']}
 for(const [s,o] of [['L',1],['R',-1]]){
  const outer=lean?Math.sign(lean)!==o:true,press=outer?bank:-bank,e=lanes[o>0?0:1],X=x+ux*e,Z=z+uz*e,most=gap*.94;
  if(deep)trkSeg(key+s,'deepski',X,Z,Math.min(most,(.25+.04*press)*soft+side*.46),soft*alpha);
  else if(smear){const w=Math.min(most,.1+.45*side);trkSeg(key+s,'scrape',X,Z,w,alpha*(.84+.24*side)*clamp(.95+.25*press,.6,1.2),clamp((turn<0?-1:1)*w*flat/Math.max(.2,side),-1,1),turn<0)}
  else trkSeg(key+s,'ski',X,Z,Math.min(most,.145-.025*bank+side*.3),alpha*clamp(.95+.3*press,.6,1.25))
 }
}
// The body of a fallen rider. pts: joints that touch the snow, [x, z, radius]; the band is as wide as the body lies across its way.
const fallWay={};
function fallTrack(key,x,z,vx,vz,pts,cut){
 const w=fallWay[key]||(fallWay[key]={x,z,on:false,w:.5,o:0,way:0}),l=Math.hypot(vx,vz),dist=Math.hypot(x-w.x,z-w.z);
 if(!pts.length||l<.35){fallEnd(key,vx,vz);return}
 if(w.on&&dist<.24)return;w.x=x;w.z=z;
 const ux=-vz/l,uz=vx/l;let lo=9,hi=-9;for(const [px,pz,r] of pts){const d=(px-x)*ux+(pz-z)*uz;lo=Math.min(lo,d-r);hi=Math.max(hi,d+r)}
 // The rim lies outside the body. Arms and legs swing fast, the edge of the trough follows them more slowly.
 const f=w.on?.42:1,wide=clamp((hi-lo)*1.24,.5,1.9);w.w=lerp(w.w,wide,f);w.o=lerp(w.o,clamp((lo+hi)/2,-.8,.8),f);if(w.on)w.way+=dist;w.ux=vx/l;w.uz=vz/l;
 trkCut=+!!cut;trkSeg(key+'C','slide',x+ux*w.o,z+uz*w.o,w.w*(.55+.45*sstep(0,.8,w.way)),clamp(.95+.25*Math.min(1,l/12),0,1.2)*sstep(0,.7,w.way));w.on=true
}
// The body leaves the snow or comes to rest: the trough runs out instead of ending in a straight edge.
function fallEnd(key){const w=fallWay[key],o=trPrev[key+'C'];if(w?.on&&o&&o.str>0){trkCut=0;const {x,z,w:wide,str}=o;for(const f of [.3,.6,1])trkSeg(key+'C','slide',x+w.ux*.95*f,z+w.uz*.95*f,wide*(1-.5*f),str*(1-f))}delete trPrev[key+'C'];delete fallWay[key]}
function trackReset(key){for(const s of['L','R','C'])delete trPrev[key+s];delete trWay[key];delete trAcc[key];delete trAcc[key+'P'];delete trDeep[key]}
// Each frame: upload the segments written since the last frame, advance the fade and the snow clock.
function trkFrame(dt){if(snowing)trkSnowClock+=dt;
 for(const L of Object.values(trLayers)){L.u.uHead.value=L.head;L.u.uSnow.value=L.kind==='tow'?0:trkSnowClock;L.u.uDeep.value=Look.level>0?TRK_DEPTH[L.kind]:0;
  if(L.hi>=0){for(const [b,s] of [[L.pos,3],[L.nor,3],[L.uv,2],[L.seq,1],[L.snw,1],[L.str,1],[L.dir,3],[L.bare,3],[L.lamp,4]]){b.updateRange.offset=L.lo*4*s;b.updateRange.count=(L.hi-L.lo+1)*4*s;b.needsUpdate=true}
   L.g.setDrawRange(0,Math.min(L.head,L.n)*6);L.lo=Infinity;L.hi=-1}}}

