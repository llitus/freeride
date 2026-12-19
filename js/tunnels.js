// Freeride · Tunnels (since 1.8.16): the four tunnels of the Kristallpass and the rock tunnel of the Kupferkar.
// All are thick shells around the same ellipse the riders bump into (tunnelWalls in physics.js): nothing solid reaches inside it.
// Nothing here draws from rnd().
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
 function shell({p,s0,count,A,J,sub,inner,outer,rim=.7,skins='ior'}){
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
  if(skins.includes('i'))grid(rows,J+2,(r,c)=>[point(r/sub,c-1,inner),r/sub*p.ds,metres(c-1)],1,(v,r)=>axis(r).sub(v));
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
 // ---------- the four tunnels of the Kristallpass ----------
 // Outside they still lie in old glacier ice: deep blue with pale veins and cracks, snow on top. Inside (since 1.8.18) each is
 // a modern road tunnel: a lining of concrete segments, enamelled panels along the wall, lines of light and a ceiling of its own.
 const iceMat=()=>{const m=new T.MeshStandardMaterial({roughness:.3});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{noiseTex:{value:NOISETEX},uBounce:Houses.U.uBounce});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aPos;varying vec2 vIce;varying float vUp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIce=aPos;vUp=normal.y;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vIce;varying float vUp;uniform vec3 uBounce;vec3 iceBump=vec3(0.),iceGlow=vec3(0.);float iceSnow=0.;\n'+GLSL_NOISE)
    .replace('#include <color_fragment>',`
 {vec2 q=vIce;float near=1.-smoothstep(30.,110.,length(vViewPosition)),n1=vn2(q*.21+3.),n2=vn2(q*.83+7.),n3=vn2(q*vec2(2.7,1.2)+3.);
  float warp=vn2(q*1.3)*.22,c1=abs(vn2(q*.33+warp)-.5),c2=abs(vn2(q*.95+warp*2.+19.)-.5);
  float crack=(1.-smoothstep(.0,.028,c1))*.75+(1.-smoothstep(.0,.03,c2))*.4*near,cloud=smoothstep(.55,.85,n3*.6+n1*.5);
  vec3 ice=mix(vec3(.014,.075,.14),vec3(.1,.36,.48),n1*.55+n2*.45);
  ice=mix(ice,vec3(.5,.75,.86),clamp(crack*.7+cloud*.3,0.,1.));
  iceSnow=smoothstep(.12,.5,vUp+(n2-.5)*.5);
  iceGlow=uBounce*vec3(.05,.21,.3)*(.25+.75*n1+.6*crack)*.35*(1.-iceSnow);
  iceBump=(vec3(n2,vn2(q.yx*1.07+5.),vn2(q*1.7+11.))-.5)*(1.-iceSnow*.8);
  diffuseColor.rgb=mix(ice,vec3(.8,.87,.95),iceSnow);}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.9,iceSnow);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+mat3(viewMatrix)*iceBump*.75);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n {float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=iceGlow*(1.+1.4*f);}')};
  m.customProgramCacheKey=()=>'tunnel-ice';return m};
 const LINE=20,PANEL=4.35; // the ceiling lights run 20 m up the arch, the wall panels end 4.35 m above the snow
 // Daylight only reaches in through the portals; the lamps are part of the surface, so they cost nothing.
 const INDOOR='#include <lights_fragment_end>\n reflectedLight.directDiffuse*=inDay;reflectedLight.directSpecular*=inDay;reflectedLight.indirectDiffuse*=mix(.16,1.,inDay);reflectedLight.indirectSpecular*=mix(.25,1.,inDay);';
 // uv = metres along and around, aFloor = metres above the snow at the foot of the wall.
 const liningMat=(look,L,len)=>{const m=new T.MeshStandardMaterial({roughness:.86});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{noiseTex:{value:NOISETEX},uArc:{value:new T.Vector2(len,L)},uAccent:{value:lin(look.accent)},uPanel:{value:lin(look.panel)},uSlat:{value:lin(look.slat)},uRoof:{value:look.roof}});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aPos;attribute float aFloor;varying vec2 vWl;varying float vFl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWl=aPos;vFl=aFloor;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWl;varying float vFl;uniform vec2 uArc;uniform vec3 uAccent,uPanel,uSlat;uniform float uRoof;float inDay=0.,inRough=.86;vec3 inGlow=vec3(0.),inBump=vec3(0.);\n'+GLSL_NOISE)
    .replace('#include <color_fragment>',`
 {float u=vWl.x,v=vWl.y,w=min(v,uArc.y-v),h=vFl,dist=length(vViewPosition),px=dist*.0011,near=1.-smoothstep(22.,80.,dist);
  inDay=exp(-max(0.,min(u,uArc.x-u))/9.);
  float n1=vn2(vWl*.31),n2=vn2(vWl*1.7+4.),n3=vn2(vWl*vec2(6.,9.)+9.);
  // Precast concrete: rings 2.25 m wide, their segments staggered, with bolt pockets along the joints.
  vec2 seg=vec2(2.25,4.8),g=vec2(u/seg.x,v/seg.y);g.y+=.5*mod(floor(g.x),2.);vec2 cell=floor(g),f=fract(g),e=min(f,1.-f)*seg;
  float joint=1.-smoothstep(.012+px*.4,.03+px,min(e.x,e.y)),tone=vn2(cell*1.7+.5);
  vec3 col=mix(vec3(.4,.4,.39),vec3(.55,.55,.53),tone*.55+n1*.45)*(.9+.2*n3*near);
  col*=1.-.16*smoothstep(.55,.9,vn2(vec2(u*.9,v*.12)+21.));
  vec2 b=abs(abs(f-.5)*seg-vec2(.86,1.55));float bolt=(1.-smoothstep(.0,.03,max(b.x-.06,b.y-.11)))*near;
  col*=1.-.55*joint;col*=1.-.6*bolt;
  // Ceiling: slats running with the road, a dark gap between them and a trim at the edge.
  float roof=uArc.y*.5-w;if(roof<uRoof){float t=fract(v/.34),gap=smoothstep(.0,.06,t)*(1.-smoothstep(.66,.74,t));float plank=vn2(vec2(floor(v/.34)*3.1,floor(u/4.5+floor(v/.34)*.37)*2.3));
   vec3 slat=uSlat*(.78+.44*plank)*(.88+.24*vn2(vec2(u*.6,v*9.)));col=mix(vec3(.012),slat,mix(.62,gap,near));inRough=.55;if(uRoof-roof<.22)col=vec3(.07,.075,.085);joint=0.;}
  // Enamelled panels along the wall, a plinth below, a coloured band and a line of light on top.
  float line=0.;
  if(h<${PANEL.toFixed(2)}){vec2 p=vec2(u/3.,(h-.42)/1.31),pf=fract(p),pe=min(pf,1.-pf)*vec2(3.,1.31);float pj=1.-smoothstep(.008+px*.4,.022+px,min(pe.x,pe.y));
   col=uPanel*(.93+.1*vn2(floor(p)*2.3+.5))*(1.-.6*pj);inRough=.26;joint=pj;col*=1.-.18*smoothstep(1.2,.3,h)*(.5+.8*n2);
   if(h<.42){col=vec3(.045,.05,.058);inRough=.7;}}
  else if(h<${(PANEL+.3).toFixed(2)}){col=uAccent;inRough=.35;}
  else if(h<${(PANEL+.42).toFixed(2)}){col=vec3(.9);line=1.;}
  // Light of the strip washes up the concrete and down the panels, the ceiling lines light everything else.
  float d1=(h-${(PANEL+.4).toFixed(2)})/(h<${PANEL.toFixed(2)}?2.3:1.5),d2=(w-${LINE.toFixed(1)})/4.2;
  float lit=.34+.6/(1.+d1*d1)+.85/(1.+d2*d2);lit*=.93+.07*cos(6.2832*u/3.);
  inGlow=col*lit*vec3(1.,.985,.95)+line*vec3(2.4,2.3,2.1);
  inBump=(vec3(n3,vn2(vWl.yx*vec2(8.,5.)),n2)-.5)*(h<${(PANEL+.42).toFixed(2)}?.02:.22)*near;
  diffuseColor.rgb=col;}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=inRough;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+mat3(viewMatrix)*inBump);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=inGlow;')
    .replace('#include <lights_fragment_end>',INDOOR)};
  m.customProgramCacheKey=()=>'tunnel-lining';return m};
 // Steel parts and painted fittings under the same light.
 const fitMat=(map=null)=>{const m=new T.MeshStandardMaterial({vertexColors:!map,map,roughness:.5,metalness:.1});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nfloat inDay=.1;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*(.5+.16*(inverseTransformDirection(normal,viewMatrix)).y);').replace('#include <lights_fragment_end>',INDOOR)};
  m.customProgramCacheKey=()=>'tunnel-fit'+!!map;return m};
 const GALLERIES=[ // where along the run, length, and the look of each
  {at:.045,len:123,accent:'#12a5cf',panel:'#dfe5e6',slat:'#9a6a3f',roof:8.2,art:'ridge'},
  {at:.255,len:109,accent:'#1f9d63',panel:'#d3dcd5',slat:'#3d464c',roof:10.5,art:'forest'},
  {at:.493,len:135,accent:'#6f58c9',panel:'#e2e0e8',slat:'#a7afb6',roof:6.4,art:'stars'},
  // Moved 105 m down the run in 1.8.18: the Ostbahn used to cross right through it.
  {at:.8532,len:101,accent:'#ef8220',panel:'#e8e2d8',slat:'#8f5638',roof:9.2,art:'contour'}];
 // Mural behind each entrance: the number, the name and a motif of its own.
 function mural(k,look,len,alt){
  const c=document.createElement('canvas'),W=MOBILE?1024:2048,H=W/8;c.width=W;c.height=H;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;
  const draw=()=>{x.setTransform(W/2048,0,0,W/2048,0,0);x.clearRect(0,0,2048,256);x.fillStyle=x.strokeStyle=look.accent;x.lineWidth=3;x.globalAlpha=.9;
   const r=i=>{const q=Math.sin(i*91.7+k*13)*43758.5453;return q-Math.floor(q)};
   if(look.art==='ridge')for(let q=0;q<4;q++){x.globalAlpha=.16+.2*q;x.beginPath();x.moveTo(700,256);for(let a=700;a<=2048;a+=28)x.lineTo(a,90+q*38-58*Math.abs(noise(a*.006+q*7,q*3.3))*2-12*r(a+q));x.lineTo(2048,256);x.fill()}
   if(look.art==='forest')for(let q=0;q<64;q++){const a=700+q*21+10*r(q),h=70+130*r(q+7);x.globalAlpha=.25+.6*r(q+31);x.beginPath();for(let j=0;j<4;j++){const y=256-h*(1-j*.24),w=h*(.1+.075*j);x.moveTo(a,y-h*.06);x.lineTo(a+w,y+h*.24);x.lineTo(a-w,y+h*.24)}x.fill()}
   if(look.art==='stars'){const P=[];for(let q=0;q<46;q++){P.push([720+1300*r(q),18+220*r(q+60),2+6*r(q+120)**2])}P.forEach(([a,b,s],i)=>{x.globalAlpha=.9;x.beginPath();x.arc(a,b,s,0,TAU);x.fill();const o=P.slice(i+1).sort((m,n)=>Math.hypot(m[0]-a,m[1]-b)-Math.hypot(n[0]-a,n[1]-b))[0];if(o&&i%3){x.globalAlpha=.4;x.beginPath();x.moveTo(a,b);x.lineTo(o[0],o[1]);x.stroke()}})}
   if(look.art==='contour')for(let q=0;q<17;q++){x.globalAlpha=q%4?.4:.9;x.lineWidth=q%4?2.5:5;x.beginPath();for(let a=700;a<=2048;a+=12){const y=-70+q*25+74*noise(a*.0035+3,q*.05)+26*noise(a*.011,q*.09+5);a===700?x.moveTo(a,y):x.lineTo(a,y)}x.stroke()}
   x.globalAlpha=1;x.textAlign='left';x.textBaseline='alphabetic';x.font='800 270px "Barlow Condensed",Arial,sans-serif';x.fillText(k+1,24,226);const n=x.measureText(k+1).width;
   x.fillStyle='#1f272e';x.font='700 98px "Barlow Condensed",Arial,sans-serif';x.fillText('Kristallpass',54+n,124,440);x.font='500 42px Barlow,Arial,sans-serif';x.fillText('Tunnel '+(k+1)+' of 4, '+len+' m',56+n,182,440);x.fillText(alt+' m above sea level',56+n,230,440);t.needsUpdate=true};
  draw();try{Promise.all(['700 60px "Barlow Condensed"','800 60px "Barlow Condensed"','500 40px Barlow'].map(f=>document.fonts?.load?.(f))).then(draw).catch(()=>{})}catch(e){}
  return t
 }
 // Green signs with the way to both portals, and the emergency call boxes.
 function signs(rows){
  const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;
  const draw=()=>rows.forEach(([a,b],i)=>{const y=i*64;x.fillStyle='#067a45';x.fillRect(0,y,512,64);x.strokeStyle=x.fillStyle='#f4fff8';x.lineWidth=5;
   // Running figure in the middle, arrows and metres to either side.
   x.beginPath();x.arc(262,y+13,6,0,TAU);x.fill();x.beginPath();x.moveTo(258,y+22);x.lineTo(252,y+38);x.lineTo(264,y+47);x.lineTo(258,y+59);x.moveTo(252,y+38);x.lineTo(240,y+46);x.lineTo(230,y+45);x.moveTo(242,y+31);x.lineTo(250,y+23);x.lineTo(261,y+24);x.lineTo(270,y+32);x.stroke();
   for(const d of [-1,1]){const m=256+d*215;x.beginPath();x.moveTo(m+d*24,y+32);x.lineTo(m-d*4,y+12);x.lineTo(m-d*4,y+24);x.lineTo(m-d*30,y+24);x.lineTo(m-d*30,y+40);x.lineTo(m-d*4,y+40);x.lineTo(m-d*4,y+52);x.fill()}
   x.font='700 44px "Barlow Condensed",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(a+' m',126,y+34);x.fillText(b+' m',386,y+34)});
  const sos=()=>{x.fillStyle='#e8590c';x.fillRect(0,832,512,192);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='800 150px "Barlow Condensed",Arial,sans-serif';x.fillText('SOS',256,936);t.needsUpdate=true};
  draw();sos();return t
 }
 // A ring that follows the arch at run point i: from r0 to r1 metres inside the wall line, from o0 to o1 along the run.
 function hoop(V,I,at,g0,A,i,r0,r1,o0,o1){const K=FINE?44:18;
  for(let j=-1;j<=K+1;j++){const a=PI*clamp(j,0,K)/K,c=Math.cos(a),s=Math.sin(a),b=V.length/3;
   for(const [r,o] of [[r0,o0],[r0,o1],[r1,o1],[r1,o0]])V.push(...at(i,(A.R-r)*c,j<0||j>K?g0-5:g0+A.Y0+(A.H-r)*s,o));
   if(j>=0)for(let q=0;q<4;q++){const e=(q+1)%4;I.push(b-4+q,b+q,b-4+e,b-4+e,b+q,b+e)}}}
 function hoops(V,I,color){const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(V,3));rg.setIndex(I);const g=rg.toNonIndexed();g.computeVertexNormals();const c=lin(color);paint(g,()=>c);return g}
 function glacier(){
  const p=PISTES[16],mat=iceMat(),A=ARCH,fit=fitMat(),lamps=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),B=new T.BoxGeometry();fit.side=T.DoubleSide;
  const L=arc(A,400)[400][2],fine=arc(A,400),rows=[];let ad=0;const signList=[];
  GALLERIES.forEach((look,sec)=>{
   const count=Math.floor(look.len/3),s0=Math.round(look.at*p.n),at=frame(p,s0),len=count*p.ds;
   TUNNELS.push({p,s0,count,bb:box(p,s0,count)});
   const n=(i,j,k)=>noise(i*k+sec*17,j*.27*k+sec*5),ground=i=>{const [x,,z]=at(i,0,0);return gridH(x,z)};
   const g=shell({p,s0,count,A,J:FINE?44:18,sub:FINE?3:1,rim:.9,skins:'or',inner:()=>[.5,.5],
    outer:(i,j,c,s)=>{const d=1.9+1.1*n(i+40,j,.45)+.45*n(i,j+60,1.3);return [d,d+.8*s]}});
   g.setAttribute('aPos',g.attributes.uv);g.deleteAttribute('uv');put(g,mat);
   // Snow at the foot of both walls, smoothed along the run: panels and signs follow it.
   const foot={};for(const s of [1,-1])foot[s]=Array.from({length:count+1},(_,i)=>{let h=0;for(let q=-2;q<=2;q++){const [x,,z]=at(clamp(i+q,0,count),s*(A.R-.8),0);h+=hAt(x,z)/5}return h});
   const floorY=(i,s)=>{const a=clamp(Math.floor(i),0,count-1);return lerp(foot[s][a],foot[s][a+1],clamp(i-a,0,1))};
   // Inner lining.
   {const J=FINE?48:20,sub=FINE?3:1,prof=arc(A,J),C=J+3,P=[],U=[],F=[],I=[],R=count*sub;
    for(let r=0;r<=R;r++)for(let c=0;c<C;c++){const i=r/sub,j=clamp(c-1,0,J),[q,s]=prof[j],g0=ground(i),side=q>=0?1:-1,low=c===0||c===C-1,y=low?Math.min(g0+A.Y0,floorY(i,side))-2.5:g0+A.Y0+(A.H+.12)*s;
     P.push(...at(i,(A.R+.12)*q,y));U.push(i*p.ds,low?(c?L:0)+(c?1:-1)*(g0+A.Y0-y):prof[j][2]);F.push(y-floorY(i,side));
     if(r&&c){const k=P.length/3-1;I.push(k-C-1,k-C,k,k-C-1,k,k-1)}}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('aPos',new T.Float32BufferAttribute(U,2));G.setAttribute('aFloor',new T.Float32BufferAttribute(F,1));G.setAttribute('aIn',new T.Float32BufferAttribute(new Float32Array(F.length).fill(1),1));G.setIndex(I);G.computeVertexNormals();
    // The skin has to face the road.
    const m=(C>>1)+C*(R>>1);if(G.attributes.normal.getY(m)>0){for(let q=0;q<I.length;q+=3)[I[q],I[q+1]]=[I[q+1],I[q]];G.setIndex(I);G.computeVertexNormals()}
    put(G,liningMat(look,L,len))}
   // A place on the wall: h metres above the snow, or w metres up the arch; z points to the road, y up the wall.
   const basis=(i,q,nl,nu,s)=>{const D=new V3(...q(Math.min(count,i+.5))).sub(new V3(...q(Math.max(0,i-.5)))).normalize(),Z=new V3(D.z*s*nl,-nu,-D.x*s*nl);Z.addScaledVector(D,-Z.dot(D)).normalize();const X=D.clone();let Y=new V3().crossVectors(Z,X);if(Y.y<0){X.negate();Y.negate()}const M=new T.Matrix4().makeBasis(X,Y,Z).setPosition(...q(i));M.span=new V3(...q(Math.min(count,i+.5))).distanceTo(new V3(...q(Math.max(0,i-.5))))*1.03;return M};
   const up=(i,s,h)=>clamp((floorY(i,s)+h-ground(i)-A.Y0)/A.H,0,.98),wallAt=(i,s,h)=>{const q=up(i,s,h);return basis(i,k=>at(k,s*A.R*Math.sqrt(1-up(k,s,h)**2),floorY(k,s)+h),Math.sqrt(1-q*q)/A.R,q/A.H,s)};
   const archAt=(i,s,w)=>{const [c,q]=fine[Math.round(w/L*400)];return basis(i,k=>at(k,s*A.R*c,ground(k)+A.Y0+A.H*q),c/A.R,q/A.H,s)};
   const steel=[],light=[],add=(M,c,x,y,z,a,b,d)=>steel.push([B,c,M.clone().multiply(M4(x,y,z,a,b,d))]);
   for(let i=0;i<count;i++)for(const s of [1,-1]){
    // Lamp in its housing, cable tray above, guard rail in front of the panels.
    const M=archAt(i+.5,s,LINE);add(M,'#59636c',0,0,.12,2.8,.62,.2);light.push([B,'#fff4e0',M.clone().multiply(M4(0,0,.26,2.62,.44,.16))]);
    const q=archAt(i+.5,s,LINE+1.5);add(q,'#4d565e',0,0,.16,q.span,.42,.07);if(i%2)add(q,'#20262c',0,0,.06,.1,.5,.2);
    const r=wallAt(i+.5,s,.95);add(r,'#c3cbd2',0,.1,.3,r.span,.13,.06);add(r,'#9ba5ae',0,-.06,.27,r.span,.12,.05);if(i%2)add(r,'#59636c',-1.4,-.2,.16,.12,.75,.24)
   }
   // Dark steel collar with a line of light at both portals.
   {const V=[],I=[],V2=[],I2=[];for(const [i,d] of [[0,-1],[count,1]]){hoop(V,I,at,ground(i),A,i,-.9,.1,d*1.5,-d*.9);hoop(V2,I2,at,ground(i),A,i,.06,.14,-d*.35,-d*.6)}
    const c=new T.Mesh(hoops(V,I,'#39424a'),fit);c.castShadow=false;scene.add(c);const acc=lin(look.accent).multiplyScalar(1.3);const lg=hoops(V2,I2,'#ffffff');paint(lg,()=>acc);scene.add(new T.Mesh(lg,lamps))}
   // Jet fans in pairs below the crown.
   const tube=new T.CylinderGeometry(.62,.62,3.1,FINE?20:10,1,true).rotateX(PI/2),lip=new T.CylinderGeometry(.74,.64,.4,FINE?20:10,1,true).rotateX(PI/2),hub=new T.CylinderGeometry(.6,.6,.02,FINE?20:10).rotateX(PI/2);
   const square=i=>{const d=at(i,0,0,1),o=at(i,0,0);return Math.atan2(d[0]-o[0],d[2]-o[2])};
   for(let i=4;i<count-2;i+=12)for(const s of [1,-1]){const M=archAt(i,s,L/2-1.7).multiply(M4(0,0,1.25,1,1,1,PI/2));steel.push([tube,'#b9c2c9',M],[hub,'#14181c',M.clone().multiply(M4(0,0,.9))],[hub,'#14181c',M.clone().multiply(M4(0,0,-.9))]);for(const d of [1,-1])steel.push([lip,'#8b959d',M.clone().multiply(M4(0,0,d*1.7,1,1,d))]);for(const d of [1,-1])steel.push([B,'#4d565e',M.clone().multiply(M4(-.9,0,d*1,.7,.1,.14))])}
   // Light boxes across the road, readable from both sides, and large ones on the walls between them.
   const print=(k,M,w,h)=>{const m=new T.Mesh(Sponsors.face(w,h),Sponsors.mat(k));m.applyMatrix4(M);scene.add(m)};
   for(let i=10;i<count-5;i+=12){const M=M4(...at(i,0,ground(i)+13.1),1,1,1,square(i)+PI),k=ad++%Sponsors.LIST.length;
    steel.push(...Sponsors.frame(M,13.2,3.3,.4,true));for(const s of [1,-1])for(const u of [5.6,2])steel.push([B,'#59636c',M.clone().multiply(M4(s*u,2.6+(u<3?.5:0),0,.07,2+(u<3?1:0),.07))]);
    print(k,M.clone().multiply(M4(0,0,.212)),13.2,3.3);print(k,M.clone().multiply(M4(0,0,-.212,1,1,1,PI)),13.2,3.3)}
   for(let i=16,s=1;i<count-4;i+=6,s=-s){const M=wallAt(i,s,2.85).multiply(M4(0,0,.3)),k=(ad+i)%Sponsors.LIST.length;steel.push(...Sponsors.frame(M,9.2,2.3,.26));print(k,M.clone().multiply(M4(0,0,.15)),9.2,2.3)}
   // Escape signs every 24 m, emergency call boxes in between.
   for(let i=13,s=-1;i<count-3;i+=8,s=-s){const M=wallAt(i,s,3.55).multiply(M4(0,0,.14)),a=Math.round(i*p.ds),b=Math.round(len-a),x=M.elements,d=at(i,0,0,1),o=at(i,0,0),along=x[0]*(d[0]-o[0])+x[2]*(d[2]-o[2])>0;
    if(rows.length<13){signList.push([M,rows.length]);rows.push(along?[a,b]:[b,a])}const q=wallAt(i+1.1,s,1.75).multiply(M4(0,0,.16));steel.push([B,'#c74a08',q.clone().multiply(M4(0,0,0,.82,1.25,.3))]);signList.push([q.clone().multiply(M4(0,.2,.16)),-1])}
   const sm=new T.Mesh(mergeGeos(steel),fit);scene.add(sm);scene.add(new T.Mesh(mergeGeos(light),lamps));
   // Murals on both walls behind the upper portal, and behind the lower one.
   const art=fitMat(mural(sec,look,Math.round(len),(Math.round((ground(count/2)+1460)/10)*10).toLocaleString('en-US')));art.transparent=true;art.polygonOffset=true;art.polygonOffsetFactor=-2;art.polygonOffsetUnits=-2;art.side=T.DoubleSide;
   for(const s of [1,-1]){const P=[],U=[],I=[],i0=1.2,i1=i0+25.6/p.ds,nx=FINE?24:10,ny=3;
    for(let a=0;a<=nx;a++)for(let b=0;b<=ny;b++){const i=lerp(i0,i1,a/nx),M=wallAt(i,s,lerp(1.05,4.25,b/ny)),e=M.elements,d=at(i,0,0,1),o=at(i,0,0),along=e[0]*(d[0]-o[0])+e[2]*(d[2]-o[2])>0;P.push(e[12]+e[8]*.03,e[13]+e[9]*.03,e[14]+e[10]*.03);U.push(along?a/nx:1-a/nx,b/ny);if(a&&b){const k=P.length/3-1,w=ny+1;I.push(k-w-1,k-w,k,k-w-1,k,k-1)}}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();scene.add(new T.Mesh(G,art))}
   const acc=lin(look.accent);
   floor(p,s0,count,A.R,(i,la)=>{const e=Math.min(i,count-i),k=sstep(0,5,e),w=sstep(.55,1,Math.abs(la)/A.R);return new T.Color(.15+.06*acc.r*w,.147+.06*acc.g*w,.138+.06*acc.b*w).multiplyScalar(k*(.85+.35*w))})
  });
  const tex=signs(rows),sm=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  for(const [M,k] of signList){const g=k<0?new T.PlaneGeometry(.74,.46):new T.PlaneGeometry(2.6,.33),uv=g.attributes.uv,y0=k<0?0:1-(k+1)/16,y1=k<0?.1875:1-k/16;for(let i=0;i<4;i++)uv.setY(i,uv.getY(i)?y1:y0);g.applyMatrix4(M);const m=new T.Mesh(g,sm);signBatches&&scene.add(m)}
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
 return {glacier,rock,shadows}
})();
