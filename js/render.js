// Freeride · Renderer, lights, sky, stars and snow materials
function createRenderer(){
 const canvas=$('gl');
 try{return new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
 catch(first){
  try{return new T.WebGLRenderer({canvas,antialias:false})}
  catch(err){
   $('lmsg').textContent='WebGL unavailable · Hardwarebeschleunigung im Browser prüfen und neu laden.';
   throw err
  }
 }
}
const renderer=createRenderer(),viewAspect=()=>Math.max(1,innerWidth)/Math.max(1,innerHeight);
function screenLimit(){return Math.min(devicePixelRatio||1,MOBILE?1.5:1.75,Math.sqrt((MOBILE?3400000:7200000)/Math.max(1,innerWidth*innerHeight)))}
renderer.setPixelRatio(Math.min(screenLimit(),MOBILE?1.25:1.6));renderer.setSize(Math.max(1,innerWidth),Math.max(1,innerHeight));
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,viewAspect(),.1,12000);
scene.fog=new T.FogExp2(0xcfe0f2,.00016);
const hemi=new T.HemisphereLight(0xbdd6ff,0xf4f7ff,.8);scene.add(hemi);
const sun=new T.DirectionalLight(0xfff1dc,2.6);sun.castShadow=true;sun.shadow.mapSize.set(MOBILE?1024:2048,MOBILE?1024:2048);
{const s=sun.shadow.camera;s.left=s.bottom=-36;s.right=s.top=36;s.near=1;s.far=700;s.updateProjectionMatrix()}
sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
const SPARK={value:1};

const skyU={top:{value:new T.Color()},hor:{value:new T.Color()},sunDir:{value:new V3(0,1,0)},sunCol:{value:new T.Color()},night:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(10000,32,16),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vDir;void main(){vec4 w=modelMatrix*vec4(position,1.);vDir=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform vec3 top,hor,sunCol,sunDir;uniform float night;varying vec3 vDir;
float cloudHash(vec2 q){vec3 p=fract(vec3(q.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float cloudField(vec2 p){
 vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(cloudHash(a),cloudHash(a+vec2(1.,0.)),u.x),mix(cloudHash(a+vec2(0.,1.)),cloudHash(a+1.),u.x),u.y);
}
void main(){vec3 d=normalize(vDir);float h=d.y;vec3 c=mix(hor,top,pow(clamp(h,0.,1.),.42));c=mix(c,hor*.82,clamp(-h*5.,0.,1.));
float s=max(dot(d,sunDir),0.);
 float twilight=(1.-smoothstep(.2,.48,sunDir.y))*(1.-night);
 float belt=exp(-abs(h-.04)*6.)*twilight;
 c=mix(c,vec3(.69,.78,.96),.23*belt*(1.-s));
 c+=vec3(.34,.112,.032)*belt*pow(s,4.);
if(h>.018){
 vec2 p=d.xz/(h+.08)*vec2(2.6,4.4);
 mat2 turn=mat2(1.73,1.12,-1.12,1.73);
 float n=.54*cloudField(p)+.255*cloudField(turn*p)+.14*cloudField(turn*turn*p)+.065*cloudField(turn*turn*turn*p);
 float wisps=cloudField(p*vec2(.65,3.8)+n*1.6);
 float density=smoothstep(.48,.73,n*.9+.1*wisps)*smoothstep(.018,.19,h);
 vec3 light=mix(hor*.77,sunCol*1.35,.27+pow(s,5.)*.65);
 c=mix(c,light*(.91+.14*wisps),density*(.62-.46*night));
 c+=sunCol*pow(s,13.)*.24*(1.-night);
}
c+=sunCol*(pow(s,6.)*.22+pow(s,60.)*.35)*(1.-night*.75);c+=sunCol*smoothstep(.99955,.9998,s)*mix(9.,1.6,night);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`}));
sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
const stars=(()=>{const n=1600,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=rnd()*TAU,y=.05+rnd()*.95,r=Math.sqrt(1-y*y);p.set([Math.cos(a)*r*9000,y*9000,Math.sin(a)*r*9000],i*3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.Points(g,new T.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:.85}));m.visible=false;m.frustumCulled=false;scene.add(m);return m})();

// edge: the terrain passes aEdge, the signed distance to groomed snow. The groomed edge is then drawn per pixel,
// as a soft, slightly ragged line, independent of the grid. Other snow meshes use the groom weight in aCord.z.

// Value noise from a small random picture: one lookup instead of four hashes per sample, which the many layers of
// snow need (vn2 in the shaders). Repeats every 256 steps.
const NOISETEX=(()=>{
 const a=new Uint8Array(256*256*4);let s=90211;
 for(let i=0;i<a.length;i++){s=Math.imul(s^s>>>15,2246822519)+i|0;a[i]=(s^s>>>13)>>>8&255}
 const t=new T.DataTexture(a,256,256,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
})();
const GLSL_NOISE='uniform sampler2D noiseTex;\nfloat vn2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(noiseTex,(mod(i,256.)+f+.5)/256.).r;}';
function snowMat(offset,edge){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0});
 if(offset){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-6}
 if(edge)m.defines={USE_EDGE:''};
 m.onBeforeCompile=s=>{s.uniforms.sparkle=SPARK;s.uniforms.noiseTex={value:NOISETEX};s.uniforms.groomCol={value:C_GROOM};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aCord;varying vec3 vCord;varying vec3 vWp;\n#ifdef USE_EDGE\nattribute float aEdge;varying float vEdge;\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\nvCord=aCord;vWp=(modelMatrix*vec4(position,1.)).xyz;\n#ifdef USE_EDGE\nvEdge=aEdge;\n#endif');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float sparkle;uniform vec3 groomCol;varying vec3 vCord;varying vec3 vWp;
#ifdef USE_EDGE
varying float vEdge;
#endif
${GLSL_NOISE}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
float cdist=length(vViewPosition);
#ifdef USE_EDGE
// The groomer's edge is never a line: long tongues of drifted snow reach in, crumbs lie on both sides and the
// corduroy thins out metres before the colour does.
float edgeA=vEdge+(vn2(vWp.xz*.085)-.5)*4.2+(vn2(vWp.xz*.31+7.)-.5)*2.6+(vn2(vWp.xz*1.3)-.5)*1.1;
float crumb=vn2(vWp.xz*4.7)*.6+vn2(vWp.xz*11.)*.4-.5;
float wide=1.-smoothstep(-4.4,4.6,edgeA+crumb*.9);
diffuseColor.rgb=mix(diffuseColor.rgb,groomCol,wide);
float gr=1.-smoothstep(-5.2,-.2,edgeA+crumb*1.6);
float heap=exp(-.16*(edgeA-1.2)*(edgeA-1.2));
diffuseColor.rgb*=1.+heap*crumb*.05;
#else
float gr=vCord.z;
#endif
vec2 slopeUV=vWp.xz+vWp.y*vec2(.24,-.36);
// Bare rock in the slope. The grid colours only say how much of it there is; outline and tones are drawn per pixel.
// The pattern is laid on from three sides and blended by the slope's direction, so it is never stretched into stripes.
float bare=1.-smoothstep(.2,.78,diffuseColor.b),rockA=0.,rockH=0.;
if(bare>.02){
 vec3 wn=abs(normalize(vNormal*mat3(viewMatrix)));wn=wn*wn*wn*wn;wn/=wn.x+wn.y+wn.z;
 #define RK3(f,o) (wn.y*vn2(vWp.xz*(f)+(o))+wn.x*vn2(vWp.zy*(f)+(o)+31.)+wn.z*vn2(vWp.xy*(f)+(o)+67.))
 // Detail smaller than a pixel would only flicker: it fades out with distance and the big forms take over.
 float f1=smoothstep(450.,1500.,cdist),f2=smoothstep(260.,900.,cdist),f3=smoothstep(70.,260.,cdist),f4=smoothstep(25.,90.,cdist);
 float r0=RK3(.041,2.),r1=mix(RK3(.17,0.),r0,f1*.9),r2=mix(RK3(.61,9.),r0,f2),r3=f3<1.?mix(RK3(2.3,4.),.5,f3):.5,r4=f4<1.?mix(RK3(7.1,13.),.5,f4):.5;
 // Bent bedding planes fracture along the slope rather than circling noise cells.
 float az=vWp.x*.81-vWp.z*.59;
 float bed=vWp.y+.18*az+.07*vWp.z+1.8*r1+.36*r2+.085*r3;
 float strata=vn2(vec2(bed*1.65,az*.095+r0));
 float fissure=(1.-smoothstep(.015,.085,abs(strata-.29)))*smoothstep(.4,.8,r1)*(1.-f3);
 float slab=r1*.35+r2*.28+r3*.14+r4*.065+strata*.165;
 float ledge=smoothstep(.47,.86,wn.y+.18*(r1-.5));
 rockA=smoothstep(.22-.13*f1,.65+.12*f1,bare+(slab-.5)*.88-.16*ledge);
 rockH=.34*r2+.12*r3+.05*r4+.115*strata-.055*fissure;
 vec3 stone=mix(vec3(.105,.1,.096),vec3(.215,.205,.19),smoothstep(.22,.78,r1*.4+r2*.3+r0*.3));
 stone*=.66+.4*r3+.28*r4;
 stone*=mix(.78,1.13,strata)*(1.-.47*fissure);
 vec3 snowy=mix(vec3(.8,.87,.95),diffuseColor.rgb/max(.001,diffuseColor.b)*.9,.25);
 diffuseColor.rgb=mix(mix(diffuseColor.rgb,snowy,smoothstep(0.,.3,bare)),stone,rockA);
}
float nz=vn2(slopeUV*.23)*.45+vn2(slopeUV*1.7)*.35+vn2(slopeUV*6.1)*.2;
float drift=vn2(slopeUV*vec2(.052,.37)+nz*.75);
#ifdef USE_EDGE
float powder=1.-wide;
#else
float powder=1.-gr;
#endif
float blueShade=powder*(.15*drift+.075*nz);
 float dune=vn2(vec2(slopeUV.x*.115,slopeUV.y*.42)+vec2(drift,nz)*.55);
 vec3 snowLight=mix(vec3(.84,.923,1.),vec3(1.05,1.05,1.),smoothstep(.18,.83,dune*.65+drift*.35));
 diffuseColor.rgb*=mix(vec3(1.),snowLight,powder*(1.-rockA));
// Wind drifts and blue shade belong to the snow, not to bare rock.
diffuseColor.rgb*=mix(mix(vec3(.79,.875,1.),vec3(1.),.38+blueShade*2.7)*(.935+.1*nz),vec3(1.),rockA);
vec2 stripeDir=normalize(vec2(-vCord.y,vCord.x)+vec2(.0001));
float laneCoord=dot(vWp.xz,stripeDir);
 float cs=sin(laneCoord*7.5);
 float cord=laneCoord*66.;
 float resolved=1.-smoothstep(1.1,3.4,fwidth(cord));
 float ribs=pow(.5+.5*cos(cord),3.)*resolved;
 diffuseColor.rgb*=1.-gr*(.084*ribs+.021*vn2(slopeUV*8.6))*(1.-rockA);
diffuseColor.rgb*=1.-gr*.03*cs*smoothstep(2.,7.,cdist)*(1.-smoothstep(14.,45.,cdist));`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
float closeSnow=(1.-smoothstep(6.,34.,cdist))*(1.-rockA);
if(rockA>.05&&cdist<420.){
 // Relief of the rock from the height of the pattern (screen-space slope of rockH)
 vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);
 vec3 gr3=sign(dt)*(dFdx(rockH)*R1+dFdy(rockH)*R2);
 normal=normalize(mix(normal,normalize(abs(dt)*normal-gr3*.6),rockA*(1.-smoothstep(160.,420.,cdist))));
}
if(closeSnow>.001){
 float ripple=vn2(slopeUV*vec2(3.2,12.))-0.5;
 float grain=vn2(vWp.xz*34.)-.5;
 float groove=sin(cord)*resolved;
 vec2 bump=mix(vec2(ripple*.102+(dune-.5)*.058,grain*.062),stripeDir*groove*.109+vec2(grain*.038),gr);
#ifdef USE_EDGE
 bump+=heap*.16*vec2(vn2(vWp.xz*3.1)-.5,vn2(vWp.xz*3.1+19.)-.5);
#endif
 normal=normalize(normal+mat3(viewMatrix)*vec3(bump.x,0.,bump.y)*closeSnow);
}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
vec2 sc=mod(floor(vWp.xz*22.),997.)+vec2(17.,31.);
float spk=fract(sin(dot(sc,vec2(12.9898,78.233)))*43758.5453);
// A crystal is a small round glint inside its cell, not the whole square.
vec2 gq=fract(vWp.xz*22.)-.5-.5*(vec2(fract(spk*7919.),fract(spk*3571.))-.5);float glint=1.-smoothstep(.1,.24+min(.5,fwidth(vWp.x)*11.),length(gq));
totalEmissiveRadiance+=vec3(glint*step(.991,spk)*(1.-rockA)*(.45+.55*pow(abs(dot(normal,normalize(vViewPosition))),2.))*smoothstep(1.5,4.,cdist)*(1.-smoothstep(5.,24.,cdist))*1.4*sparkle);`)};
 return m}
const TERRMAT=snowMat(false,true),OVMAT=snowMat(true);

const C_SNOW=lin('#f7fbff'),C_SNOW2=lin('#c9daef'),C_GROOM=lin('#f3f8ff'),C_ROCK=lin('#6e6a66'),C_ROCK2=lin('#45413e'),C_FOREST=lin('#d3deec'),C_ICE=lin('#dfe9f5');
// soft: coarser grid cells further out, so the rock pattern uses broader noise instead of streaks.
function tcolor(arr,o,x,z,h,ny,gr,dn,soft){const n1=noise(x*.045,z*.045),n2=soft?noise(x*.043+5,z*.043-3):noise(x*.19+5,z*.19-3),t=.5+.5*n2;
 const rock=sstep(.31,.47,1-ny+n1*.1)*(1-.35*sstep(.2,.7,soft?noise(x*.027-9,z*.027+4):noise(x*.11-9,z*.11+4)));
 let r=lerp(C_SNOW.r,C_SNOW2.r,.25+.35*n1),g=lerp(C_SNOW.g,C_SNOW2.g,.25+.35*n1),b=lerp(C_SNOW.b,C_SNOW2.b,.25+.35*n1);
 r=lerp(r,C_GROOM.r,gr);g=lerp(g,C_GROOM.g,gr);b=lerp(b,C_GROOM.b,gr);
 r=lerp(r,C_FOREST.r,dn*.55);g=lerp(g,C_FOREST.g,dn*.55);b=lerp(b,C_FOREST.b,dn*.55);
 const k=rock*(1-sstep(.62,.9,n2+ny*.3)*.25);r=lerp(r,lerp(C_ROCK.r,C_ROCK2.r,t),k);g=lerp(g,lerp(C_ROCK.g,C_ROCK2.g,t),k);b=lerp(b,lerp(C_ROCK.b,C_ROCK2.b,t),k);
 arr[o]=r;arr[o+1]=g;arr[o+2]=b}
function forestDensity(x,z,h){const n=fbm(x*.0055+11,z*.0055-4,3),R=Math.max(Math.abs(x),Math.abs(z));
 if(R<=OW)return sstep(-.14,.16,n)*(1-sstep(300,390,h))*(1-sstep(.18,.42,noise(x*.0032-7,z*.0032+3)))*(1-sstep(1160,1230,R));
 // New valleys lie higher, so the tree line climbs; the woods start with a ragged edge beyond the old border.
 return sstep(-.18,.14,n)*(1-sstep(430,540,h))*(1-sstep(.2,.45,noise(x*.0032-7,z*.0032+3)))*sstep(0,1,(R-OW-40+110*noise(x*.0041+2,z*.0041-6))/300)}

