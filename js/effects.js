// Freeride Summit · Snow particles, snowfall and ski tracks
const PMAX=1600,ppos=new Float32Array(PMAX*3),pvel=new Float32Array(PMAX*3),plife=new Float32Array(PMAX),pttl=new Float32Array(PMAX),psz=new Float32Array(PMAX),palp=new Float32Array(PMAX);let pHead=0;
const PSHADER={vertexShader:'attribute float aSize;attribute float aAlpha;uniform float uScale;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*uScale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;vA=aAlpha;}',
 fragmentShader:'uniform vec3 uCol;varying float vA;void main(){vec2 c=gl_PointCoord-.5;float a=smoothstep(.5,.12,length(c))*vA;if(a<.01)discard;gl_FragColor=vec4(uCol,a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'};
const partU={uScale:{value:500},uCol:{value:lin('#f4f8ff')}};
const pgeo=new T.BufferGeometry();pgeo.setAttribute('position',new T.BufferAttribute(ppos,3));pgeo.setAttribute('aSize',new T.BufferAttribute(psz,1));pgeo.setAttribute('aAlpha',new T.BufferAttribute(palp,1));
const parts=new T.Points(pgeo,new T.ShaderMaterial({uniforms:partU,...PSHADER,transparent:true,depthWrite:false}));parts.frustumCulled=false;scene.add(parts);
function emit(x,y,z,vx,vy,vz,spr,size,ttl){const i=pHead++%PMAX;ppos[i*3]=x;ppos[i*3+1]=y;ppos[i*3+2]=z;pvel[i*3]=vx+(rnd()-.5)*spr;pvel[i*3+1]=vy+rnd()*spr*.6;pvel[i*3+2]=vz+(rnd()-.5)*spr;pttl[i]=plife[i]=ttl*(.6+rnd()*.6);psz[i]=size*(.6+rnd()*.8)}
function burst(n,p,v,spr,size){for(let i=0;i<n;i++)emit(p.x+(rnd()-.5)*.8,p.y+.15,p.z+(rnd()-.5)*.8,v.x*.25,1.5+v.y*.1,v.z*.25,spr,size,1.2)}
function updateParticles(dt){for(let i=0;i<PMAX;i++){if(plife[i]<=0){palp[i]=0;continue}plife[i]-=dt;const k=i*3;pvel[k+1]-=5.5*dt;const dr=Math.exp(-1.6*dt);pvel[k]*=dr;pvel[k+2]*=dr;ppos[k]+=pvel[k]*dt;ppos[k+1]+=pvel[k+1]*dt;ppos[k+2]+=pvel[k+2]*dt;const t=plife[i]/pttl[i];palp[i]=Math.max(0,t)*.7;psz[i]*=1+dt*.7}
 pgeo.attributes.position.needsUpdate=pgeo.attributes.aSize.needsUpdate=pgeo.attributes.aAlpha.needsUpdate=true}
const SNF=MOBILE?2500:6000,sfp=new Float32Array(SNF*3),sfs=new Float32Array(SNF).fill(.07),sfa=new Float32Array(SNF).fill(.8);for(let i=0;i<SNF;i++){sfp[i*3]=(rnd()-.5)*140;sfp[i*3+1]=rnd()*70;sfp[i*3+2]=(rnd()-.5)*140}
const sfg=new T.BufferGeometry();sfg.setAttribute('position',new T.BufferAttribute(sfp,3));sfg.setAttribute('aSize',new T.BufferAttribute(sfs,1));sfg.setAttribute('aAlpha',new T.BufferAttribute(sfa,1));
const snowfall=new T.Points(sfg,new T.ShaderMaterial({uniforms:{uScale:partU.uScale,uCol:{value:lin('#ffffff')}},...PSHADER,transparent:true,depthWrite:false}));snowfall.frustumCulled=false;snowfall.visible=false;scene.add(snowfall);
let sfOrigin=new V3();
function updateSnowfall(dt){if(!snowfall.visible)return;const c=cam.position;for(let i=0;i<SNF;i++){const k=i*3;sfp[k+1]-=(1.3+(i%7)*.12)*dt;sfp[k]+=Math.sin(time*.7+i)*.35*dt+.6*dt;let x=sfp[k]-c.x,y=sfp[k+1]-c.y,z=sfp[k+2]-c.z;
 if(x>70)sfp[k]-=140;if(x<-70)sfp[k]+=140;if(z>70)sfp[k+2]-=140;if(z<-70)sfp[k+2]+=140;if(y<-25)sfp[k+1]+=60;if(y>35)sfp[k+1]-=60}sfg.attributes.position.needsUpdate=true}

const TRK=MOBILE?1400:2600,trp=new Float32Array(TRK*4*3),trn=new Float32Array(TRK*4*3),trc=new Float32Array(TRK*4*3),tri=new Uint32Array(TRK*6);
for(let i=0;i<TRK;i++){const a=i*4;tri.set([a,a+2,a+1,a+1,a+2,a+3],i*6)}
const trg=new T.BufferGeometry();trg.setAttribute('position',new T.BufferAttribute(trp,3));trg.setAttribute('normal',new T.BufferAttribute(trn,3));trg.setAttribute('color',new T.BufferAttribute(trc,3));trg.setIndex(new T.BufferAttribute(tri,1));
const tracks=new T.Mesh(trg,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));tracks.frustumCulled=false;tracks.receiveShadow=true;scene.add(tracks);
let trHead=0;const trPrev=[null,null],C_TRK=lin('#c6d4e6'),C_TRKP=lin('#a9bdd8'),C_TRKS=lin('#dbe5f1');
function addTrack(si,x,z,w,col){const y=hAt(x,z)+.02,pv=trPrev[si];trPrev[si]={x,y,z};if(!pv)return;const dx=x-pv.x,dz=z-pv.z,l=Math.hypot(dx,dz);if(l<.05||l>3)return;const px=-dz/l*w*.5,pz=dx/l*w*.5,i=trHead++%TRK,a=i*12;
 trp.set([pv.x-px,pv.y,pv.z-pz,pv.x+px,pv.y,pv.z+pz,x-px,y,z-pz,x+px,y,z+pz],a);normalAt(x,z,tv4);for(let k=0;k<4;k++){trn.set([tv4.x,tv4.y,tv4.z],a+k*3);trc.set([col.r,col.g,col.b],a+k*3)}
 trg.attributes.position.needsUpdate=trg.attributes.normal.needsUpdate=trg.attributes.color.needsUpdate=true}

