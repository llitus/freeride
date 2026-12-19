// Freeride · Tunnels (since 1.8.16): the four ice galleries of the Kristallpass and the rock tunnel of the Kupferkar.
// Both are thick shells around the same ellipse the riders bump into (tunnelWalls in physics.js): nothing solid reaches inside it.
// Placement and colliders are unchanged, and nothing here draws from rnd().
const TUNNELS=[];
const Tunnels=(()=>{
 const FINE=!MOBILE;
 // A point of the run: i = index (fractions allowed), la = metres to the side, out = metres along the run.
 function frame(p,s0){return (i,la,y,out=0)=>{
  const n=clamp(Math.floor(s0+i),0,p.n-1),t=s0+i-n,x=lerp(p.X[n],p.X[n+1],t),z=lerp(p.Z[n],p.Z[n+1],t),a=lerp(p.DX[n],p.DX[n+1],t),b=lerp(p.DZ[n],p.DZ[n+1],t),l=Math.hypot(a,b)||1;
  return [x-b/l*la+a/l*out,y,z+a/l*la+b/l*out]}}
 // Ellipse A={R,H,Y0} sampled at even steps along its length: [cos, sin, metres from the first foot].
 function arc(A,J){
  const T0=[],n=600;let len=0,px=A.R,py=0;for(let k=0;k<=n;k++){const a=PI*k/n,x=A.R*Math.cos(a),y=A.H*Math.sin(a);len+=Math.hypot(x-px,y-py);T0.push(len);px=x;py=y}
  const out=[];let k=0;for(let j=0;j<=J;j++){const want=len*j/J;while(k<n&&T0[k]<want)k++;const a=PI*k/n;out.push([Math.cos(a),Math.sin(a),want])}
  out[0][1]=out[J][1]=0;return out
 }
 // Shell of a tunnel: inner skin, outer skin and a rounded rim at both ends. inner/outer(i,j,c,s) give the extra thickness
 // [sideways, up] beyond the ellipse. Every corner carries uv = metres along and around, and aIn = 1 on the inside.
 function shell({p,s0,count,A,J,sub,inner,outer,rim=.7}){
  const at=frame(p,s0),prof=arc(A,J),P=[],UV=[],IN=[],I=[],rows=count*sub;
  const ground=(i)=>{const [x,,z]=at(i,0,0);return gridH(x,z)};
  // j=-1 and J+1 are the feet below the snow.
  const point=(i,j,off,out=0)=>{const k=clamp(j,0,J),[c,s]=prof[k],[w,h]=off(i,k,c,s),g=ground(i),la=(A.R+w)*c;let y=g+A.Y0+(A.H+h)*s;
   if(j<0||j>J){const [x,,z]=at(i,la,0,out);y=Math.min(gridH(x,z),g+A.Y0)-2.5}return at(i,la,y,out)};
  const grid=(R,C,f,inside,toward)=>{
   const b=P.length/3;for(let r=0;r<=R;r++)for(let c=0;c<=C;c++){const [q,u,v]=f(r,c);P.push(...q);UV.push(u,v);IN.push(inside)}
   const v=k=>new V3(P[3*k],P[3*k+1],P[3*k+2]),m=b+(R>>1)*(C+1)+(C>>1),n=v(m+1).sub(v(m)).cross(v(m+C+1).sub(v(m))),flip=n.dot(toward(v(m),R>>1))<0;
   for(let r=0;r<R;r++)for(let c=0;c<C;c++){const a=b+r*(C+1)+c,d=a+1,e=a+C+1,g=e+1;flip?I.push(a,e,d,d,e,g):I.push(a,d,e,d,g,e)}
  };
  const metres=j=>j<0?-A.Y0:j>J?prof[J][2]+A.Y0:prof[j][2],axis=r=>{const q=at(r/sub,0,ground(r/sub)+A.Y0);return new V3(...q)};
  grid(rows,J+2,(r,c)=>[point(r/sub,c-1,inner),r/sub*p.ds,metres(c-1)],1,(v,r)=>axis(r).sub(v));
  grid(rows,J+2,(r,c)=>[point(r/sub,c-1,outer),r/sub*p.ds,metres(c-1)],0,(v,r)=>v.sub(axis(r)));
  for(const [i,dir] of [[0,-1],[count,1]]){
   // From the inner to the outer edge in six steps, bulging out of the hill.
   const N=6;grid(N,J+2,(r,c)=>{const t=r/N,b=Math.sin(PI*t)**.6*rim*(1+.45*noise(c*.55+i,t*3.1)),mix=(...a)=>{const u=inner(...a),v=outer(...a);return [lerp(u[0],v[0],t),lerp(u[1],v[1],t)]};
    return [point(i,c-1,mix,dir*(r&&r<N?b:0)),i*p.ds+dir*t*3,metres(c-1)]},0,()=>{const a=new V3(...at(i,0,0)),b=new V3(...at(i,0,0,dir));return b.sub(a)})
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('aIn',new T.Float32BufferAttribute(IN,1));
  g.setIndex(I);g.computeVertexNormals();return g
 }
 // Real shadows reach far enough only from level High on. Below that a tunnel casts none, or the edge of the shadow would travel
 // along the floor with the rider; a dark sheet over the snow stands in for it.
 const shells=[],shades=[];let real=true;
 const shadeMat=new T.MeshBasicMaterial({color:lin('#16304a'),vertexColors:true,transparent:true,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 function shadows(level){const on=level>1;real=on;shadeMat.opacity=level?.78:.46;floorMat.color.setScalar(level?1:.4);for(const m of shells)m.castShadow=on;for(const m of shades)m.visible=!on}
 function put(g,mat){const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;shells.push(m);scene.add(m);return m}
 function paint(g,f){const a=g.attributes.position,c=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const q=f(a.getX(i),a.getY(i),a.getZ(i),i);c[3*i]=q.r;c[3*i+1]=q.g;c[3*i+2]=q.b}g.setAttribute('color',new T.BufferAttribute(c,3))}
 // Light of the lamps on the snow floor, as a thin sheet that only adds light.
 const floorMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});
 function floor(p,s0,count,R,light){
  const at=frame(p,s0),P=[],C=[],I=[],W=FINE?44:20,sub=FINE?3:2,rows=count*sub;
  for(let r=0;r<=rows;r++)for(let j=0;j<=W;j++){const la=(j/W*2-1)*(R+.3),[x,,z]=at(r/sub,la,0),c=light(r/sub,la);P.push(x,hAt(x,z)+.07+.12*Math.min(2,Math.abs(hAt(x+.5,z)-hAt(x-.5,z))+Math.abs(hAt(x,z+.5)-hAt(x,z-.5))),z);C.push(c.r,c.g,c.b);
   if(r&&j){const k=P.length/3-1;I.push(k-W-2,k-W-1,k,k-W-2,k,k-1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);
  const up=new V3(P[3]-P[0],P[4]-P[1],P[5]-P[2]).cross(new V3(P[3*W+3]-P[0],P[3*W+4]-P[1],P[3*W+5]-P[2]));if(up.y<0)for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];
  g.setIndex(I);const m=new T.Mesh(g,floorMat);m.renderOrder=2;scene.add(m);
  const d=g.clone(),n=C.length/3,q=new Float32Array(n*4).fill(1);for(let k=0;k<n;k++){const r=k/(W+1)|0;q[4*k+3]=sstep(0,1.5*sub,Math.min(r,rows-r))}d.setAttribute('color',new T.BufferAttribute(q,4));
  const s=new T.Mesh(d,shadeMat);s.renderOrder=1;s.visible=!real;shades.push(s);scene.add(s)
 }
 const box=(p,s0,count)=>{let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(let i=0;i<=count;i++){const n=s0+i;x0=Math.min(x0,p.X[n]);x1=Math.max(x1,p.X[n]);z0=Math.min(z0,p.Z[n]);z1=Math.max(z1,p.Z[n])}return [x0-40,x1+40,z0-40,z1+40]};
 // ---------- ice ----------
 const RING=7; // a light ring every seven points of the run
 const uRing={value:21};
 // Old glacier ice: deep blue with pale veins and cracks. Daylight seeps through, the rings colour it from inside, snow lies on top.
 const iceMat=()=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.3});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{noiseTex:{value:NOISETEX},uBounce:Houses.U.uBounce,uRing});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aIn;attribute vec2 aPos;varying vec2 vIce;varying float vIn,vUp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIce=aPos;vIn=aIn;vUp=normal.y;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vIce;varying float vIn,vUp;uniform vec3 uBounce;uniform float uRing;vec3 iceBump=vec3(0.),iceGlow=vec3(0.);float iceSnow=0.;\n'+GLSL_NOISE)
    .replace('#include <color_fragment>',`
 {vec2 q=vIce;float near=1.-smoothstep(30.,110.,length(vViewPosition)),n1=vn2(q*.21+3.),n2=vn2(q*.83+7.),n3=vn2(q*vec2(2.7,1.2)+3.);
  float warp=vn2(q*1.3)*.22,c1=abs(vn2(q*.33+warp)-.5),c2=abs(vn2(q*.95+warp*2.+19.)-.5);
  float crack=(1.-smoothstep(.0,.028,c1))*.75+(1.-smoothstep(.0,.03,c2))*.4*near,cloud=smoothstep(.55,.85,n3*.6+n1*.5);
  vec3 ice=mix(vec3(.014,.075,.14),vec3(.1,.36,.48),n1*.55+n2*.45);
  ice=mix(ice,vec3(.5,.75,.86),clamp(crack*.7+cloud*.3,0.,1.));
  iceSnow=smoothstep(.12,.5,vUp+(n2-.5)*.5)*(1.-vIn);
  float d=abs(mod(q.x+uRing*.5,uRing)-uRing*.5),lit=(.5*exp(-d*.55)+.1*exp(-d*.12))*vIn;
  iceGlow=vColor*lit*(.35+.5*n2+.9*crack+.5*cloud)+uBounce*vec3(.05,.21,.3)*(.25+.75*n1+.6*crack)*mix(.35,.5,vIn)*(1.-iceSnow);
  iceBump=(vec3(n2,vn2(q.yx*1.07+5.),vn2(q*1.7+11.))-.5)*(1.-iceSnow*.8);
  diffuseColor.rgb=mix(ice,vec3(.8,.87,.95),iceSnow);}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.9,iceSnow);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+mat3(viewMatrix)*iceBump*.75);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n {float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=iceGlow*(1.+1.4*f);}')};
  m.customProgramCacheKey=()=>'tunnel-ice';return m};
 function ice(){
  const p=PISTES[16],mat=iceMat(),lights=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),clear=Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.14}),{coat:1});
  const sections=[[.045,123,0x60fbff],[.255,109,0x59ffb3],[.493,135,0xbf92ff],[.766,101,0xffb451]];
  const parts={links:[],plates:[],metal:new T.MeshStandardMaterial({color:lin('#9aa4ae'),metalness:.55,roughness:.38})};
  uRing.value=RING*p.ds;const cone=new T.ConeGeometry(1,1,FINE?7:4,1,true);
  sections.forEach(([u,length,color],sec)=>{
   const count=Math.floor(length/3),s0=Math.round(u*p.n),glow=lin(color),at=frame(p,s0),A=ARCH;
   // Banners hang between the light rings (every 7th arch) and keep clear of the portals.
   for(let i=10;i<count-6;i+=12)hangBanner(p,s0+i,(bannerMat.n=(bannerMat.n??-1)+1)%sponsors.length,parts);// one running count over all tunnels, so every sponsor hangs somewhere
   TUNNELS.push({p,s0,count,bb:box(p,s0,count)});
   const n=(i,j,k)=>noise(i*k+sec*17,j*.27*k+sec*5);
   const g=shell({p,s0,count,A,J:FINE?44:18,sub:FINE?3:1,rim:.9,inner:(i,j)=>{const d=.12+.55*Math.max(0,n(i,j,.6)+.3);return [d,d]},
    outer:(i,j,c,s)=>{const d=1.9+1.1*n(i+40,j,.45)+.45*n(i,j+60,1.3);return [d,d+.8*s]}});
   g.setAttribute('aPos',g.attributes.uv);g.deleteAttribute('uv');paint(g,()=>glow);put(g,mat);
   // Light rings: a flat band a little inside the wall.
   const v=[],c=[],ids=[],K=FINE?40:16;
   for(let i=0;i<=count;i++){
    const ground=(()=>{const [x,,z]=at(i,0,0);return gridH(x,z)})();
    if(i%RING===0||i===count){const start=v.length/3;
     for(let j=0;j<=K;j++){const a=PI*j/K,r=(A.R-.3)*Math.cos(a),y=ground+(j===0||j===K?-3:A.Y0)+(A.H-.3)*Math.sin(a);
      for(const t of [-.2,.2]){v.push(...at(i,r,y,t));c.push(glow.r*1.6,glow.g*1.6,glow.b*1.6)}
      const k=start+2*j;if(j)ids.push(k-2,k-1,k,k,k-1,k+1)}}
    for(const s of [1,-1]){const [x,,z]=at(i,s*(A.R-.15),0);addCol(x,z,1.65,ground+(A.Y0-6.5)+10)}
   }
   const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(v,3));lg.setAttribute('color',new T.Float32BufferAttribute(c,3));lg.setIndex(ids);scene.add(new T.Mesh(lg,lights));
   // Icicles along the upper edge of both portals.
   const ic=[],M=FINE?120:40;
   for(const [i,dir] of [[0,-1],[count,1]])for(let k=0;k<M;k++){const hash=t=>{const r=Math.sin(t*127.1+sec*31.7+i)*43758.5453;return r-Math.floor(r)},a=PI*(.16+.68*(k+hash(k))/M),q=hash(k+.5),h=.35+2.3*q*q*q,[x,,z]=at(i,0,0),pt=at(i,(A.R+.35)*Math.cos(a),gridH(x,z)+A.Y0+(A.H+.45)*Math.sin(a)-h/2,dir*(.2+.5*Math.abs(Math.sin(k*5.3))));
    ic.push([cone,'#bfe2f2',M4(...pt,.05+.055*h,h,.05+.055*h,k,PI)])}
   const im=new T.Mesh(mergeGeos(ic),clear);scene.add(im);
   floor(p,s0,count,A.R,(i,la)=>{const m=i%RING,d=Math.min(m,RING-m)*p.ds,e=Math.min(i,count-i),k=(.17*Math.exp(-d*.3)+.035)*(.45+.55*(la/A.R)**2)*sstep(0,2,e);return glow.clone().multiplyScalar(k)})
  });
  for(const [list,geo] of [[parts.links,bannerGeos().link],[parts.plates,bannerGeos().plate]]){
   const mesh=new T.InstancedMesh(geo,parts.metal,list.length);localBatch(mesh,list,MOBILE?120:245)
  }
 }
 // ---------- rock ----------
 // Granite like the cliffs, lit by the lamps inside (aLamp).
 const rockTunnelMat=(pale=1)=>{const m=FINE?rockMat():new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),base=m.onBeforeCompile;
  m.onBeforeCompile=s=>{base&&base(s);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aLamp;varying float vLamp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLamp=aLamp;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLamp;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.66,.33)*vLamp;');
   if(pale>1)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','diffuseColor.rgb=min(diffuseColor.rgb*'+pale.toFixed(2)+',vec3(.86,.9,.95));\n#include <roughnessmap_fragment>')};
  m.customProgramCacheKey=()=>'tunnel-rock'+pale;return m};
 // A 70 m rock tunnel on the Kupferkar where the run traverses below a steep flank. The mantle dives into the slope on the
 // mountain side and drops as a cliff on the valley side; cut stones frame both portals, steel ribs carry the lamps.
 function rock(){
  const p=PISTES.find(q=>q.name==='Kupferkar');if(!p||!p.X)return;
  const A={R:21,H:8,Y0:3},s0=Math.round(144/p.ds),count=Math.round(70/p.ds),at=frame(p,s0),ground=i=>{const [x,,z]=at(i,0,0);return gridH(x,z)};
  const m=(i,j,k)=>noise(i*p.ds*k+31,j*k*1.1+9),mat=rockTunnelMat(),lampAt=[];
  for(let i=4;i<count-2;i+=Math.round(10/p.ds))lampAt.push(i);
  const lampPos=lampAt.flatMap(i=>[3,13].map(j=>{const a=PI*j/16;return new V3(...at(i,(A.R-.75)*Math.cos(a),ground(i)+A.Y0+(A.H-.75)*Math.sin(a)))}));
  const lamps=g=>{const a=g.attributes.position,k=g.attributes.aIn,o=new Float32Array(a.count);for(let i=0;i<a.count;i++){if(k&&!k.getX(i))continue;let s=0;for(const q of lampPos){const d=(a.getX(i)-q.x)**2+(a.getY(i)-q.y)**2+(a.getZ(i)-q.z)**2;s+=1/(1+d*.16)}o[i]=Math.min(2.2,s*2.1)}g.setAttribute('aLamp',new T.BufferAttribute(o,1))};
  const g=shell({p,s0,count,A,J:FINE?52:20,sub:Math.max(1,Math.round(p.ds/(FINE?1.1:2.6))),rim:1.6,
   inner:(i,j)=>{const d=.25+.75*Math.max(0,m(i,j,.22)+.25)+.3*Math.max(0,m(i+50,j,.7));return [d,d]},
   outer:(i,j,c,s)=>{const d=1.8*m(i+90,j,.11)+1.1*m(i,j+70,.3)+.5*m(i,j,.8),w=c<0?13:5;return [w+d,5+d+1.5*s*m(i,0,.09)]}});
  lamps(g);const stone=lin('#948d84');paint(g,()=>stone);g.deleteAttribute('uv');put(g,mat);
  // Cut stones around both openings, keystone on top.
  const S=[],N=33,prof=arc({R:A.R+.8,H:A.H+.8},2*N),len=prof[2*N][2]/N;
  for(const [i,dir] of [[0,-1],[count,1]]){
   const d=at(i,0,0,1),o=at(i,0,0),yaw=Math.atan2(d[0]-o[0],d[2]-o[2]),y0=ground(i)+A.Y0;
   for(let k=0;k<N;k++){const [c,s]=prof[2*k+1],a=prof[2*k],b=prof[2*k+2],key=k===N>>1,tilt=Math.atan2((b[1]-a[1])*(A.H+.8),(b[0]-a[0])*(A.R+.8)),r=.5+.5*Math.sin(k*7.3+i);
    S.push([Forms.block(len*.975,key?2.2:1.5+.16*r,2.2,.09,1),'#948d84',M4(...at(i,(A.R+.8)*c,y0+(A.H+.8)*s+(key?.2:0),dir*(1.95+.14*r+(key?.25:0))),1,1,1).multiply(new T.Matrix4().makeRotationY(yaw)).multiply(new T.Matrix4().makeRotationZ(-tilt))])}
   for(const s of [1,-1])for(let q=0;q<4;q++)S.push([Forms.block(1.66+.1*(q%2),1.14,2,.07,1),'#948d84',M4(...at(i,s*(A.R+.8),y0-.6-q*1.16,dir*1.95),1,1,1,yaw)])
  }
  const sg=mergeGeos(S);lamps(sg);sg.attributes.aLamp.array.forEach((v,i,a)=>a[i]=v*.5);put(sg,rockTunnelMat(1.9));
  // Steel ribs just inside the rock, one at every pair of lamps.
  const V=[],I=[],K=FINE?36:16;
  for(const i of lampAt){const g0=ground(i);
   for(let j=-1;j<=K+1;j++){const a=PI*clamp(j,0,K)/K,c=Math.cos(a),s=Math.sin(a),b=V.length/3;
    for(const [r,o] of [[.02,-.16],[.02,.16],[.36,.16],[.36,-.16]])V.push(...at(i,(A.R+.3-r)*c,j<0||j>K?g0-2.5:g0+A.Y0+(A.H+.3-r)*s,o));
    if(j>=0)for(let q=0;q<4;q++){const e=(q+1)%4;I.push(b-4+q,b+q,b-4+e,b-4+e,b+q,b+e)}}}
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(V,3));rg.setIndex(I);const flat=rg.toNonIndexed();flat.computeVertexNormals();
  const ribs=new T.Mesh(flat,new T.MeshStandardMaterial({color:lin('#5b646e'),roughness:.55,metalness:.3,side:T.DoubleSide,emissive:lin('#4a2f14'),emissiveIntensity:.35}));scene.add(ribs);
  // Lamps in dark housings.
  const list=lampAt.flatMap(i=>[3,13].map(j=>{const a=PI*j/16,q=new V3(...at(i,(A.R-.55)*Math.cos(a),ground(i)+A.Y0+(A.H-.55)*Math.sin(a))),d=at(i,0,0,1),o=at(i,0,0);
   return new T.Matrix4().compose(q,new T.Quaternion().setFromEuler(new T.Euler(0,Math.atan2(d[0]-o[0],d[2]-o[2]),Math.cos(a)>0?-.9:.9,'YXZ')),new V3(1,1,1))}));
  const lm=new T.InstancedMesh(new T.BoxGeometry(.42,.1,1.7).translate(0,-.1,0),new T.MeshBasicMaterial({color:lin('#ffcf85').multiplyScalar(1.5),toneMapped:false}),list.length),hs=new T.InstancedMesh(new T.BoxGeometry(.56,.2,1.9).translate(0,.05,0),MAT_STEEL,list.length);
  list.forEach((q,i)=>{lm.setMatrixAt(i,q);hs.setMatrixAt(i,q)});lm.frustumCulled=hs.frustumCulled=false;scene.add(lm,hs);
  floor(p,s0,count,A.R,(i,la)=>{const [x,,z]=at(i,la,0),y=hAt(x,z);let s=0;for(const q of lampPos)s+=1/(1+((x-q.x)**2+(y-q.y)**2+(z-q.z)**2)*.07);s*=1-sstep(.4,1.6,y-ground(i));return lin('#ffb35c').multiplyScalar(Math.min(.42,s*.2)*sstep(0,2,Math.min(i,count-i)))});
  // Sign above the upper portal, facing the riders coming down.
  {const face=textTex(['ROCK TUNNEL','Kupferkar · lights on'],'#2b2f36','#ffd27a'),d=at(0,0,0,1),o=at(0,0,0),yaw=Math.atan2(o[0]-d[0],o[2]-d[2]),q=at(0,0,ground(0)+A.Y0+A.H+3.5,-3.3),G=new T.Group(),sgn=new T.Mesh(new T.PlaneGeometry(10,2.6),new T.MeshStandardMaterial({map:face,emissiveMap:face,emissive:lin('#ffffff'),emissiveIntensity:.45,roughness:.7}));
   const B=new T.BoxGeometry(),f=[[B,'#5b3a24',M4(0,0,-.12,10.5,3.1,.18)]];for(const s of [1,-1])f.push([B,'#6b452b',M4(0,s*1.42,.02,10.6,.26,.2)],[B,'#6b452b',M4(s*5.13,0,.02,.26,3.1,.2)],[B,'#3a3f47',M4(s*3.2,-1.9,-.3,.22,1.4,.22)]);
   const frameMesh=new T.Mesh(mergeGeos(f),timberMat);frameMesh.castShadow=true;G.add(frameMesh,sgn);G.position.set(...q);G.rotation.y=yaw;scene.add(G)}
  // The rock mantle is solid from outside: a row of colliders along both flanks.
  for(let i=0;i<=count;i+=Math.max(1,Math.round(3.5/p.ds))){const g1=ground(i);for(const la of [A.R+4,-(A.R+4)]){const q=at(i,la,0);addCol(q[0],q[2],2.6,g1+A.Y0+A.H+6)}}
  TUNNELS.push({p,s0,count,A,bb:box(p,s0,count)})
 }
 return {ice,rock,shadows}
})();
