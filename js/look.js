// Freeride · Picture quality (since 1.8.9): levels Low to Ultra and everything that happens between the 3D scene and
// the screen. From Medium on, the world is drawn into a bright-light picture (HDR, 4 samples per pixel) with its depth.
// Then follow contact shade in corners (AO), valley haze, sun rays, glow, speed blur, colours and sharpening.
// Low draws straight to the screen, exactly as before 1.8.9.
//
// How materials take part: with a negative toneMappingExposure they hand on their light without tone mapping
// (see the patched chunks below), so no material has to be compiled twice.
{
 const C=T.ShaderChunk;
 C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace('vec3 ACESFilmicToneMapping( vec3 color ) {','vec3 ACESFilmicToneMapping( vec3 color ) {\n\tif(toneMappingExposure<0.)return color*-toneMappingExposure;');
 // Signs, flags and lamps (toneMapped:false) keep their own colours on both ways.
 C.tonemapping_fragment='#if defined( TONE_MAPPING )\n#ifdef KEEP_COLOR\nif(toneMappingExposure<0.)gl_FragColor.rgb*=1.+.6*gl_FragColor.rgb*gl_FragColor.rgb;\n#else\ngl_FragColor.rgb=toneMapping(gl_FragColor.rgb);\n#endif\n#endif';
 const set=T.Material.prototype.setValues;
 T.Material.prototype.setValues=function(v){set.call(this,v);if(this.toneMapped===false){this.toneMapped=true;this.defines={...this.defines,KEEP_COLOR:''}}};
 // Three shadow maps for the one sun: a sharp one around the rider, a wide one for woods and houses further away, and
 // one of the whole valley that only holds the mountains.
 const L=C.lights_fragment_begin,a=L.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),b=L.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
 if(a>0&&b>a)C.lights_fragment_begin=L.slice(0,a)+`#if defined( RE_Direct ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
 {
  DirectionalLight directionalLight=directionalLights[0];getDirectionalDirectLightIrradiance(directionalLight,geometry,directLight);
  if(directLight.visible&&receiveShadow){
   vec2 e0=abs(vDirectionalShadowCoord[0].xy-.5)*2.,e1=abs(vDirectionalShadowCoord[1].xy-.5)*2.;
   float edge=smoothstep(.82,.98,max(e0.x,e0.y)),rim=smoothstep(.8,.98,max(e1.x,e1.y)),near=1.,wide=1.;
   if(edge<1.)near=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
   if(edge>0.&&rim<1.)wide=mix(getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]),1.,rim);
   float hill=getShadow(directionalShadowMap[2],directionalLightShadows[2].shadowMapSize,directionalLightShadows[2].shadowBias,directionalLightShadows[2].shadowRadius,vDirectionalShadowCoord[2]);
   directLight.color*=min(mix(near,wide,edge),hill);
  }
  #ifdef TRK_RELIEF
  directLight.color*=trkLit;
  #endif
  RE_Direct(directLight,geometry,material,reflectedLight);
 }
#else
`+L.slice(a,b)+'\n#endif\n'+L.slice(b);
}

const Look=(()=>{
 const NAMES=['Low','Medium','High','Ultra'];
 const gl=renderer.getContext?.(),able=!!(renderer.capabilities?.isWebGL2&&gl?.getExtension('EXT_color_buffer_float')&&T.WebGLMultisampleRenderTarget);
 // ---------- which level ----------
 function guess(){
  if(!able||MOBILE)return 0;
  const saved=store.get('fs3d_gfxauto',null);if(saved&&saved.l>=0&&saved.l<3&&Date.now()-saved.t<3*864e5)return saved.l;
  const x=gl.getExtension('WEBGL_debug_renderer_info'),n=x?String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)):'';
  return /SwiftShader|llvmpipe|Microsoft Basic/i.test(n)?0:/Intel|Iris|UHD Graphics|Radeon\(TM\) Graphics|Vega \d\b/i.test(n)?1:2
 }
 let choice=clamp(Math.round(Number(store.get('fs3d_gfx',-1))),-1,3);if(!Number.isFinite(choice)||!able)choice=-1;
 let auto=guess(),level=choice<0?auto:choice;

 // ---------- wide shadows ----------
 const far=new T.DirectionalLight(0,0),FAR=230;far.visible=false;far.shadow.autoUpdate=false;
 {const s=far.shadow.camera;s.left=s.bottom=-FAR;s.right=s.top=FAR;s.near=1;s.far=1500;s.updateProjectionMatrix()}
 far.shadow.bias=-.0007;far.shadow.normalBias=.34;scene.add(far,far.target);
 // The mountains themselves: a coarse copy of the terrain, kept a little below the real ground so slopes never shade
 // themselves, drawn once per time of day into a shadow map of the whole valley.
 const hill=new T.DirectionalLight(0,0);hill.visible=false;hill.shadow.autoUpdate=false;hill.shadow.bias=-.0012;hill.shadow.radius=2.2;scene.add(hill,hill.target);
 let relief=null,hillSun=new V3();
 function mountains(){
  if(!relief){
   const R=5200,N=416,c=2*R/N,pos=new Float32Array((N+1)**2*3),ix=new Uint32Array(N*N*6);let k=0;
   for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=-R+i*c,z=-R+j*c,f=(a,b)=>Math.abs(a)<WORLD&&Math.abs(b)<WORLD?gridH(a,b):rawH(a,b);
    let m=1e9;for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]])m=Math.min(m,f(x+a*c,z+b*c));pos.set([x,m-3,z],(j*(N+1)+i)*3)}
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;ix.set([a,a+N+1,a+1,a+1,a+N+1,a+N+2],k);k+=6}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(ix,1));
   relief=new T.Scene();const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));m.castShadow=true;m.frustumCulled=false;relief.add(m)
  }
  hillSun.copy(sunDir);const s=hill.shadow.camera,up=Math.abs(sunDir.y),half=4300*up+900;
  s.left=-4300;s.right=4300;s.bottom=-half;s.top=half;s.near=10;s.far=13000;s.updateProjectionMatrix();
  hill.position.copy(sunDir).multiplyScalar(6500).add(hill.target.position.set(0,300,0));
  // Rendered in a scene of its own, then the light goes back to the mountain with its finished map.
  relief.add(hill,hill.target);hill.shadow.needsUpdate=true;const old=renderer.getRenderTarget(),tiny=new T.WebGLRenderTarget(1,1);
  try{renderer.setRenderTarget(tiny);renderer.render(relief,eye)}finally{renderer.setRenderTarget(old);tiny.dispose();scene.add(hill,hill.target)}
 }
 const at=new V3(1e9,0,0),lastSun=new V3(),sx=new V3(),sy=new V3(),mid=new V3();let age=0;
 function wideShadow(p){
  if(!far.visible)return;
  if(hillSun.distanceToSquared(sunDir)>1e-7||!hill.shadow.map)mountains();
  // Redrawn only after some metres or when the sun has moved: the woods stand still.
  if(++age<90&&at.distanceToSquared(p)<196&&lastSun.distanceToSquared(sunDir)<1e-6)return;
  age=0;at.copy(p);lastSun.copy(sunDir);
  sx.set(0,1,0).cross(sunDir).normalize();sy.crossVectors(sunDir,sx);const cell=2*FAR/far.shadow.mapSize.x;
  mid.copy(p);for(const ax of [sx,sy]){const v=p.dot(ax);mid.addScaledVector(ax,Math.floor(v/cell)*cell-v)}
  far.target.position.copy(mid);far.position.copy(mid).addScaledVector(sunDir,700);far.updateMatrixWorld();far.target.updateMatrixWorld();far.shadow.needsUpdate=true
 }

 // ---------- passes ----------
 const VERT='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
 const LIB=`varying vec2 v;uniform vec2 px;
vec3 toLin(vec3 c){c=max(c,0.);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 toSrgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c));}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}`;
 const DEPTH=`uniform sampler2D tDepth;uniform vec2 pk,nf;
float viewZ(float d){return nf.x*nf.y/(nf.y-(nf.y-nf.x)*d);}
vec3 vpos(vec2 uv){float z=viewZ(texture2D(tDepth,uv).r);return vec3((uv*2.-1.)*pk*z,-z);}`;
 const tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const quad=new T.Mesh(tri),stage=new T.Scene(),eye=new T.Camera();quad.frustumCulled=false;stage.add(quad);
 const pass=(frag,uniforms,extra={})=>new T.ShaderMaterial({vertexShader:VERT,fragmentShader:LIB+frag,uniforms:{px:{value:new T.Vector2()},...uniforms},depthTest:false,depthWrite:false,...extra});
 const tex=()=>({value:null}),num=(n=0)=>({value:n}),vec=()=>({value:new V3()}),U={tDepth:tex(),pk:{value:new T.Vector2()},nf:{value:new T.Vector2()}};
 const M={
  // Light that is brighter than white snow, at half size. Single glaring pixels are calmed down (Karis).
  bright:pass(`uniform sampler2D tCol;
vec3 tap(vec2 o){vec3 c=toLin(texture2D(tCol,v+o*px).rgb);float l=lum(c);if(!(l>=0.&&l<1e4))return vec3(0.);c=min(c,vec3(24.));float k=smoothstep(.82,1.9,l);return c*k/(1.+.35*l);}
void main(){gl_FragColor=vec4((tap(vec2(-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.)))*.25,1.);}`,{tCol:tex()}),
  down:pass(`uniform sampler2D tCol;
void main(){vec3 c=texture2D(tCol,v).rgb*.25;
 for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);c+=texture2D(tCol,v+o*px).rgb*.125+texture2D(tCol,v+o*px*2.).rgb*.0625;}
 gl_FragColor=vec4(c,1.);}`,{tCol:tex()}),
  up:pass(`uniform sampler2D tCol;
void main(){vec3 c=texture2D(tCol,v).rgb*4.;
 c+=(texture2D(tCol,v+vec2(px.x,0.)).rgb+texture2D(tCol,v-vec2(px.x,0.)).rgb+texture2D(tCol,v+vec2(0.,px.y)).rgb+texture2D(tCol,v-vec2(0.,px.y)).rgb)*2.;
 c+=texture2D(tCol,v+px).rgb+texture2D(tCol,v-px).rgb+texture2D(tCol,v+vec2(px.x,-px.y)).rgb+texture2D(tCol,v+vec2(-px.x,px.y)).rgb;
 gl_FragColor=vec4(c/16.*.85,1.);}`,{tCol:tex()},{blending:T.AdditiveBlending,transparent:true}),
  // Shade where surfaces meet: under trees, at walls, around boots and rocks. Keeps the distance for the blur.
  ao:pass(DEPTH+`uniform float rad,ph;
void main(){float d=texture2D(tDepth,v).r;if(d>=.999999||d<.01){gl_FragColor=vec4(1.,9999.,0.,1.);return;}
 vec3 p=vpos(v);float z=-p.z,fade=1.-smoothstep(70.,190.,z);if(fade<=0.){gl_FragColor=vec4(1.,z,0.,1.);return;}
 vec3 l=p-vpos(v-vec2(px.x,0.)),r=vpos(v+vec2(px.x,0.))-p,b=p-vpos(v-vec2(0.,px.y)),t=vpos(v+vec2(0.,px.y))-p;
 vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
 float R=rad*(1.+z*.012),pr=clamp(R*ph/z,3.,70.),rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,occ=0.;
 for(int i=0;i<SAMPLES;i++){float f=(float(i)+.5)/float(SAMPLES),an=float(i)*2.39996+rot;
  vec3 w=vpos(v+vec2(cos(an),sin(an))*sqrt(f)*pr*px)-p;float q=dot(w,w),h=dot(w,n)-.012-.0016*z,k=max(R*R-q,0.)/(R*R);occ+=k*k*k*max(h,0.)/(sqrt(q)+.02);}
 gl_FragColor=vec4(mix(1.,max(0.,1.-occ*2.1/float(SAMPLES)),fade),z,0.,1.);}`,{...U,rad:num(.95),ph:num()},{defines:{SAMPLES:10}}),
  aoBlur:pass(`uniform sampler2D tCol;
void main(){vec2 c=texture2D(tCol,v).rg;float s=0.,w=0.;
 for(int x=0;x<4;x++)for(int y=0;y<4;y++){vec2 q=texture2D(tCol,v+(vec2(float(x),float(y))-1.5)*px).rg;float k=1./(.02+abs(q.g-c.g)/(.02*c.g+.05));s+=q.r*k;w+=k;}
 gl_FragColor=vec4(s/w,c.g,0.,1.);}`,{tCol:tex()}),
  // Bright sky around the sun, smeared away from it: trees and ridges cut shafts out of it.
  rays:pass(`uniform sampler2D tCol,tDepth;uniform vec2 sun;uniform float asp;
void main(){vec2 d=(sun-v)*.92/28.,p=v;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.,w=1.;p+=d*j;
 for(int i=0;i<28;i++){if(texture2DLodEXT(tDepth,p,0.).r>=.999999){vec2 q=(p-sun)*vec2(asp,1.);s+=w*min(lum(toLin(texture2DLodEXT(tCol,p,0.).rgb)),1.6)*exp(-dot(q,q)*3.2);}w*=.955;p+=d;}
 gl_FragColor=vec4(vec3(s/28.),1.);}`,{tCol:tex(),tDepth:U.tDepth,sun:{value:new T.Vector2()},asp:num(1)}),
  final:pass(DEPTH+`uniform sampler2D tCol,tBloom,tAO,tRays;uniform mat4 camW;uniform vec3 sunDir,sunCol,hazeCol,camP,tint;
uniform float bloom,ao,rays,haze,speed,sharp,night,seed,asp,mist,mistY,mistT;uniform vec3 mistLit,mistDark;uniform sampler2D tNoise;
float nz(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2DLodEXT(tNoise,(mod(i,256.)+f+.5)/256.,0.).r;}
vec3 aces(vec3 c){const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
 c=A*(c/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
void main(){
 vec3 e=texture2D(tCol,v).rgb;
 // Sharpen a little, limited to what the neighbours show, so no bright seams appear.
 if(sharp>0.){vec3 a=texture2D(tCol,v+vec2(px.x,0.)).rgb,b=texture2D(tCol,v-vec2(px.x,0.)).rgb,c=texture2D(tCol,v+vec2(0.,px.y)).rgb,d=texture2D(tCol,v-vec2(0.,px.y)).rgb;
  e=clamp(e+(e*4.-a-b-c-d)*sharp,min(e,min(min(a,b),min(c,d))),max(e,max(max(a,b),max(c,d))));}
 vec3 col=toLin(e);
 // Fast: the edges of the picture stream past, the rider in the middle stays sharp.
 vec2 q=v-.5;float rim=speed*smoothstep(.4,.95,length(q*vec2(min(asp,1.5),1.)));
 if(rim>.01){vec3 s=col;for(int i=1;i<7;i++)s+=toLin(texture2DLodEXT(tCol,v-q*rim*.0042*float(i),0.).rgb);col=s/7.;}
 float d=texture2D(tDepth,v).r;bool air=d>=.999999;
 if(ao>0.&&!air){float k=mix(1.,texture2D(tAO,v).r,ao);k=mix(k,1.,smoothstep(.9,2.2,lum(col))*.35);col*=mix(vec3(k),vec3(1.),vec3(.0,.05,.13)*(1.-k));}
 if(haze>0.&&!air&&d>.01){
  // Cold air lies in the valley: thicker low down, warm towards the sun.
  vec3 p=vpos(v),w=(camW*vec4(p,0.)).xyz;float len=length(w),H=120.,y0=camP.y-60.,dy=w.y/H;
  float m=len*exp(-max(y0,0.)/H)*(abs(dy)>.001?(1.-exp(-clamp(dy,-8.,8.)))/dy:1.);
  float f=1.-exp(-haze*(m+len*.06)),s=max(dot(w/max(len,.001),sunDir),0.);
  col=mix(col,hazeCol+sunCol*(.06*pow(s,3.)+.3*pow(s,14.)),min(f,.72));
 }
 if(mist>0.&&d>.01){
  // A sea of fog: the ray walks through it below a slowly rolling top. From above it shines in the sun, inside it is dim.
  vec3 w=(camW*vec4(vpos(v),0.)).xyz;float len=length(w);vec3 r=w/len;float cap=mistY+42.,t0=camP.y>cap?(r.y<-.0005?(cap-camP.y)/r.y:1e9):0.,t1=min(len,t0+1900.);if(r.y>.0005)t1=min(t1,(cap-camP.y)/r.y);
  if(t1>t0){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),see=1.,last=t0,s=max(dot(r,sunDir),0.);vec3 sum=vec3(0.);
   for(int i=0;i<14;i++){float k=(float(i)+j)/14.,t=t0+(t1-t0)*k*k,k1=(float(i)+1.)/14.,next=t0+(t1-t0)*k1*k1,dt=next-last;last=next;vec3 p=camP+r*t;vec2 g=p.xz*.0042+mistT*vec2(.016,.011);
    float top=mistY+62.*(nz(g)-.5)+30.*(nz(g*2.7+mistT*.02)-.5)+12.*(nz(g*7.1)-.5),under=top-p.y,a=1.-exp(-dt*.0085*mist*smoothstep(0.,34.,under));
    sum+=see*a*mix(mistDark,mistLit+sunCol*.5*pow(s,10.),exp(-max(under,0.)/26.));see*=1.-a;if(see<.01)break;}
   col=col*see+sum;}
 }
 if(rays>0.)col+=sunCol*texture2D(tRays,v).r*rays;
 if(bloom>0.)col+=texture2D(tBloom,v).rgb*bloom;
 // Shadows lean blue, light leans warm, a touch more contrast and colour.
 float l=lum(col);col=mix(vec3(l),col,mix(.9,1.08,smoothstep(.02,.5,l)));col*=mix(tint,vec3(1.015,1.,.985),smoothstep(.04,.75,l));
 vec3 c=toSrgb(aces(max(col,0.)));c=mix(c,c*c*(3.-2.*c),mix(.26,.08,night));
 c*=1.-.1*smoothstep(.5,1.1,length(q*vec2(min(asp,1.6)*.82,1.)));
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+seed,vec2(.06711056,.00583715))))-.5)/255.;
 gl_FragColor=vec4(c,1.);}`,{...U,tCol:tex(),tBloom:tex(),tAO:tex(),tRays:tex(),camW:{value:new T.Matrix4()},camP:vec(),sunDir:vec(),sunCol:vec(),hazeCol:vec(),tint:{value:new V3(.975,.99,1.03)},bloom:num(),ao:num(),rays:num(),haze:num(),speed:num(),sharp:num(),night:num(),seed:num(),asp:num(1),mist:num(),mistY:num(),mistT:num(),mistLit:vec(),mistDark:vec(),tNoise:tex()})
 };

 // ---------- pictures the passes work on ----------
 let rt=null,mips=[],aoA=null,aoB=null,ray=null,W=0,H=0,made=-1,broken=false;const size=new T.Vector2();
 const drop=()=>{for(const t of [rt,...mips,aoA,aoB,ray])if(t){t.depthTexture?.dispose();t.dispose()}rt=aoA=aoB=ray=null;mips=[];W=H=0};
 const flat=(w,h,smooth=true)=>new T.WebGLRenderTarget(Math.max(1,w),Math.max(1,h),{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:smooth?T.LinearFilter:T.NearestFilter,magFilter:smooth?T.LinearFilter:T.NearestFilter,depthBuffer:false,generateMipmaps:false});
 function targets(){
  renderer.getDrawingBufferSize(size);if(rt&&size.x===W&&size.y===H&&made===level)return true;
  drop();W=size.x;H=size.y;made=level;
  rt=new T.WebGLMultisampleRenderTarget(W,H,{type:T.HalfFloatType,format:T.RGBAFormat,encoding:T.sRGBEncoding,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
  rt.samples=MOBILE?2:4;rt.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);
  for(let i=0,w=W>>1,h=H>>1;i<6&&Math.min(w,h)>7;i++,w>>=1,h>>=1)mips.push(flat(w,h));
  if(level>1){aoA=flat(W>>1,H>>1,false);aoB=flat(W>>1,H>>1);ray=flat(W>>2,H>>2)}
  renderer.setRenderTarget(rt);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;renderer.setRenderTarget(null);
  if(!ok){drop();broken=true;apply()}return ok
 }
 function run(m,to,w,h,set){m.uniforms.px.value.set(1/w,1/h);for(const k in set)m.uniforms[k].value=set[k];quad.material=m;renderer.setRenderTarget(to);renderer.render(stage,eye)}

 // Fog is mixed in after tone mapping (three r128). Here it has to be turned back into light first, so it looks the same.
 const A1=new T.Matrix3().set(.59719,.35458,.04823,.07600,.90834,.01566,.02840,.13383,.83777).invert(),B1=new T.Matrix3().set(1.60475,-.53108,-.07367,-.10208,1.10813,-.00605,-.00327,-.07276,1.07602).invert();
 const untone=(c,out)=>{const f=x=>{x=clamp(x,0,1);return Math.min(.93,x<=.04045?x/12.92:((x+.055)/1.055)**2.4)};out.set(f(c.r),f(c.g),f(c.b)).applyMatrix3(B1);
  for(const k of ['x','y','z']){const y=clamp(out[k],0,.96),a=1-.983729*y,b=.0245786-.432951*y,d=-(.000090537+.238081*y);out[k]=(-b+Math.sqrt(b*b-4*a*d))/(2*a)}
  out.applyMatrix3(A1).multiplyScalar(.6);out.x=Math.max(0,out.x);out.y=Math.max(0,out.y);out.z=Math.max(0,out.z);return out};
 const enc=x=>x<=.0031308?x*12.92:1.055*x**.41666-.055,fogKeep=new T.Color(),fogLight=new V3(),sunAt=new V3();

 // rays, haze, glow and exposure for day, golden hour, night and sunset. By day the old picture burnt the snow out to plain white.
 const AIR=[{rays:.3,haze:.00013,bloom:.07,ex:.6},{rays:.6,haze:.0003,bloom:.11,ex:.82},{rays:.1,haze:.0002,bloom:.18,ex:1.4},{rays:.6,haze:.00032,bloom:.13,ex:.9}];
 const on=()=>able&&!broken&&level>0;
 // draw() renders the world (and in first person the skis and hands) into the current target.
 function frame(draw){
  if(!on()||!targets()){draw();return}
  const ex=renderer.toneMappingExposure,f=scene.fog.color,now=AIR[tod]||AIR[0],wet=lerp(1,.25,WX.snow)*(1-.85*WX.storm);
  fogKeep.copy(f);untone(f,fogLight);renderer.toneMappingExposure=-ex*now.ex;fogLight.multiplyScalar(Math.sqrt(now.ex));{const l=.2126*fogLight.x+.7152*fogLight.y+.0722*fogLight.z,k=now.ex<.7?.5:.3;fogLight.x+=(l-fogLight.x)*k;fogLight.y+=(l-fogLight.y)*k;fogLight.z+=(l-fogLight.z)*k}f.setRGB(enc(fogLight.x),enc(fogLight.y),enc(fogLight.z));
  renderer.setRenderTarget(rt);try{draw()}finally{renderer.toneMappingExposure=ex;f.copy(fogKeep);renderer.setRenderTarget(null)}
  const col=rt.texture,F=M.final.uniforms,P0=cam.projectionMatrix.elements,high=level>1;
  U.tDepth.value=rt.depthTexture;U.pk.value.set(1/P0[0],1/P0[5]);U.nf.value.set(cam.near,cam.far);
  try{
   run(M.bright,mips[0],W,H,{tCol:col});
   for(let i=1;i<mips.length;i++)run(M.down,mips[i],mips[i-1].width,mips[i-1].height,{tCol:mips[i-1].texture});
   renderer.autoClear=false;for(let i=mips.length-1;i>0;i--)run(M.up,mips[i-1],mips[i].width,mips[i].height,{tCol:mips[i].texture});renderer.autoClear=true;
   if(high){
    run(M.ao,aoA,aoA.width,aoA.height,{ph:P0[5]*.5*aoA.height});run(M.aoBlur,aoB,aoB.width,aoB.height,{tCol:aoA.texture})
   }
   // Sun rays only while the sun is in front and not far outside the picture.
   sunAt.copy(cam.position).addScaledVector(sunDir,900).applyMatrix4(cam.matrixWorldInverse);let shine=0;
   if(high&&sunAt.z<0){sunAt.applyMatrix4(cam.projectionMatrix);shine=(1-sstep(1,1.9,Math.max(Math.abs(sunAt.x),Math.abs(sunAt.y))))*now.rays*wet;
    if(shine>.002){M.rays.uniforms.sun.value.set(sunAt.x*.5+.5,sunAt.y*.5+.5);run(M.rays,ray,ray.width,ray.height,{tCol:col,asp:W/H})}else shine=0}
   F.camW.value.copy(cam.matrixWorld);F.camP.value.copy(cam.position);F.sunDir.value.copy(sunDir);
   F.sunCol.value.set(sun.color.r,sun.color.g,sun.color.b).multiplyScalar(TOD[tod].night>.5?.12:1);
   F.hazeCol.value.copy(fogLight);
   if(WX.mist>0){const k=ex*now.ex,h=hemi.intensity*k;F.mistDark.value.set(hemi.color.r,hemi.color.g,hemi.color.b).multiplyScalar(h*.8);F.mistLit.value.set(sun.color.r,sun.color.g,sun.color.b).multiplyScalar(sun.intensity*k*.4).addScaledVector(F.mistDark.value,1.05);F.tNoise.value=NOISETEX;F.mistT.value=skyU.uT.value*.4;F.mistY.value=WX.top}
   const kmh=started&&!paused&&P.mode!=='lift'&&camMode!==2?P.v.length()*3.6:0;
   run(M.final,null,W,H,{tCol:col,tBloom:mips[0].texture,tAO:high?aoB.texture:null,tRays:high?ray.texture:null,bloom:now.bloom,ao:high?.82:0,rays:shine,haze:now.haze*(1+.6*WX.snow),mist:WX.mist,
    speed:high?sstep(70,150,kmh):0,sharp:perf.pr<.95?.22:.13,night:TOD[tod].night>.5?1:0,seed:(age*7.13)%64,asp:W/H})
  }finally{renderer.autoClear=true;renderer.setRenderTarget(null)}
 }

 // ---------- switching ----------
 function apply(){
  if(!able||broken)level=0;
  const wide=level>1;far.visible=far.castShadow=hill.visible=hill.castShadow=wide;at.x=1e9;hill.shadow.mapSize.set(4096,4096);
  const near=MOBILE?1024:level>2?4096:2048,outer=level>2?4096:2048;
  for(const [l,n] of [[sun,near],[far,outer]])if(l.shadow.mapSize.x!==n){l.shadow.mapSize.set(n,n);l.shadow.map?.dispose();l.shadow.map=null}
  if(typeof Surface!=='undefined')Surface.use(level>0);
  if(typeof Tunnels!=='undefined')Tunnels.shadows(level);
  M.ao.defines.SAMPLES=level>2?18:10;M.ao.needsUpdate=true;if(!level)drop();
  if(typeof resizeView==='function'&&typeof perf!=='undefined')resizeView()
 }
 // choice −1 = automatic, else a fixed level.
 function pick(c){if(!able||broken){toast('This device only supports Low');return}choice=c;store.set('fs3d_gfx',c);if(c<0){store.set('fs3d_gfxauto',null);auto=guess()}level=c<0?auto:c;apply();perf.t0=performance.now()-3000;perf.check=null;perf.flat=false}
 // Automatic only: one level down when frames get slow, kept for a few days. force: back up again, it did not help.
 function autoLevel(l){auto=level=clamp(l,0,3);store.set('fs3d_gfxauto',{l:level,t:Date.now()});apply()}
 return {NAMES,able,frame,wideShadow,pick,autoLevel,apply,get on(){return on()},get level(){return level},get choice(){return choice},get label(){return choice<0?'Auto · '+NAMES[level]:NAMES[level]},AIR,M}
})();
