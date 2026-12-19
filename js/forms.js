// Freeride · Forms and finish for rider and gear (since 1.8.15).
// Forms builds smooth bodies from cross sections (boots, packs, hoods) and lays panels, pockets and lettering on them.
// Gloss gives paint, metal and glass the sky, the mountains and the snow to mirror, and lights everything from the snow below.
const Gloss=(()=>{
 // uEnv: how much of the outside world is mirrored (0 = indoors). uStudio: 1 = neutral light for the photos in the menus.
 const U={uBounce:Houses.U.uBounce,skyTop:skyU.top,skyHor:skyU.hor,glSun:skyU.sunDir,glSunC:skyU.sunCol,uEnv:{value:1},uStudio:{value:0}};
 const head=`
uniform vec3 uBounce,skyTop,skyHor,glSun,glSunC;uniform float uEnv,uStudio;
vec3 glSnow(){return mix(uBounce*uEnv,vec3(.16,.17,.19),uStudio);}
vec3 glossEnv(vec3 R,float ro){
 vec3 hor=mix(skyHor*uEnv,vec3(.6,.64,.7),uStudio),top=mix(skyTop*uEnv,vec3(.2,.27,.38),uStudio);
 float ridge=(.07+.05*sin(R.x*5.+.6)+.03*sin(R.z*11.+R.x*4.))*(1.-uStudio),b=.015+ro*.75;
 vec3 sky=mix(hor,top,sqrt(clamp(R.y,0.,1.)));
 vec3 hills=mix(hor*.42+glSnow()*.12,sky,smoothstep(ridge-b,ridge+b,R.y));
 return mix(glSnow()*.8,hills,smoothstep(-b-.02,b-.01,R.y));
}`;
 // Light from the sunlit snow: strongest on everything that faces down.
 const below=`{vec3 glN=inverseTransformDirection(normal,viewMatrix);reflectedLight.indirectDiffuse+=material.diffuseColor*glSnow()*(.5-.5*glN.y);}`;
 // coat: clear varnish over the colour. film: two colours of a mirrored lens, seen straight on and at a flat angle.
 function finish(m,{coat=0,film=null}={}){
  const f=c=>{const q=lin(c);return 'vec3('+[q.r,q.g,q.b].map(x=>x.toFixed(4)).join()+')'};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>'+head)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 ${below}
 {vec3 glV=normalize(vViewPosition);float nv=clamp(abs(dot(glV,normal)),0.,1.),fr=pow(1.-nv,5.),ro=material.specularRoughness;
  vec3 R=inverseTransformDirection(reflect(-glV,normal),viewMatrix);
  ${film?`reflectedLight.indirectSpecular+=glossEnv(R,.02)*mix(${f(film[1])},${f(film[0])},smoothstep(.15,.85,nv))*1.15+fr*glossEnv(R,.02)*.5;`
   :`reflectedLight.indirectSpecular+=glossEnv(R,ro)*(material.specularColor+(max(vec3(1.-ro),material.specularColor)-material.specularColor)*fr)*(1.-.55*ro);`}
  ${coat?`reflectedLight.indirectSpecular+=glossEnv(R,.03)*(.075+.925*fr)*${coat.toFixed(2)};
  // The sun itself as a small sharp spot in the varnish, only where it shines.
  {float lit=dot(reflectedLight.directDiffuse,vec3(1.))/(dot(material.diffuseColor,vec3(1.))+.02),q=max(dot(R,glSun),0.);reflectedLight.directSpecular+=glSunC*uEnv*(1.-uStudio)*smoothstep(.02,.3,lit)*(1.8*pow(q,900.)+.16*pow(q,60.))*${coat.toFixed(2)};}`:''}}`)};
  const key='gloss'+coat+(film||'');m.customProgramCacheKey=()=>key;return m
 }
 // A copy of a material keeps its finish (clone() alone forgets it).
 function copy(m){const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;return c}
 function studio(fn){const a=U.uStudio.value;U.uStudio.value=1;try{return fn()}finally{U.uStudio.value=a}}
 function indoors(fn){const a=U.uEnv.value;U.uEnv.value=.12;try{return fn()}finally{U.uEnv.value=a}}
 // 0 by day, 1 at night.
 const dark=()=>skyU.night.value;
 return {U,head,below,finish,copy,studio,indoors,dark}
})();
const Forms=(()=>{
 const N=MOBILE?14:26,STEP=MOBILE?.06:.028;
 const geo=(P,I,uv)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();return g};
 // Rings [place, half width, half height, centre, squareness] along an axis. 'z': lies, angle 0 is the top; 'y': stands, angle 0 is
 // the front. The angle always runs towards +x.
 function loft(rings,{axis='z',n=N,step=STEP}={}){
  const o={n,step,axis,s0:rings[0][0],s1:rings[rings.length-1][0]},val=(j,i)=>rings[i][j]??(j===4?2:0),L=rings.length;
  const tan=(j,i)=>i&&i<L-1?(val(j,i+1)-val(j,i-1))/(rings[i+1][0]-rings[i-1][0]):0;
  o.ring=s=>{let i=0;while(i<L-2&&rings[i+1][0]<s)i++;const a=rings[i][0],d=rings[i+1][0]-a,t=clamp((s-a)/d,0,1),t2=t*t,t3=t2*t;
   return [1,2,3,4].map(j=>(2*t3-3*t2+1)*val(j,i)+(t3-2*t2+t)*d*tan(j,i)+(3*t2-2*t3)*val(j,i+1)+(t3-t2)*d*tan(j,i+1))};
  o.at=(s,a,off=0)=>{let [w,h,c,e]=o.ring(s);w=Math.max(w,.001);h=Math.max(h,.001);const sa=Math.sin(a),ca=Math.cos(a),p=2/e,x=Math.sign(sa)*Math.abs(sa)**p*w,y=Math.sign(ca)*Math.abs(ca)**p*h;
   const nx=Math.sign(sa)*Math.abs(x/w)**(e-1)/w,ny=Math.sign(ca)*Math.abs(y/h)**(e-1)/h,l=Math.hypot(nx,ny)||1,X=x+nx/l*off,Y=y+ny/l*off+c;
   return axis==='z'?[X,Y,s]:[X,s,Y]};
  const places=()=>{const S=[];for(let i=0;i<L-1;i++){const a=rings[i][0],d=rings[i+1][0]-a,k=Math.max(1,Math.round(d/step));for(let q=0;q<k;q++)S.push(a+d*q/k)}S.push(o.s1);return S};
  const tri=(I,p,q,c,d)=>axis==='z'?I.push(p,c,q,q,c,d):I.push(p,q,c,q,d,c);
  o.skin=()=>{const P=[],I=[],S=places();for(const s of S)for(let i=0;i<n;i++)P.push(...o.at(s,i/n*TAU));
   for(let r=0;r<S.length-1;r++)for(let i=0;i<n;i++){const p=r*n+i,q=r*n+(i+1)%n;tri(I,p,q,p+n,q+n)}
   for(const [r,s] of [[0,o.s0],[S.length-1,o.s1]]){const c=o.ring(s)[2],m=P.length/3;P.push(...(axis==='z'?[0,c,s]:[0,s,c]));for(let i=0;i<n;i++){const p=r*n+i,q=r*n+(i+1)%n;(r===0)===(axis==='z')?I.push(m,p,q):I.push(m,q,p)}}
   return geo(P,I)};
  // A raised panel between two places and two angles (numbers or functions of the place), h high, edges folded down to the body.
  o.patch=(s0,s1,a0,a1,h)=>{const P=[],I=[],f=typeof a0==='function'?a0:()=>a0,g=typeof a1==='function'?a1:()=>a1,k=Math.max(2,Math.round((s1-s0)/step)),m=Math.max(2,Math.round(Math.abs(g((s0+s1)/2)-f((s0+s1)/2))/(TAU/n)));
   const S=[s0,...Array.from({length:k+1},(_,i)=>lerp(s0,s1,i/k)),s1],A=[0,...Array.from({length:m+1},(_,i)=>i/m),1],C=A.length;
   S.forEach((s,r)=>A.forEach((t,i)=>P.push(...o.at(s,lerp(f(s),g(s),t),r&&r<S.length-1&&i&&i<C-1?h:-.003))));
   for(let r=0;r<S.length-1;r++)for(let i=0;i<C-1;i++){const p=r*C+i;tri(I,p,p+1,p+C,p+C+1)}return geo(P,I)};
  o.band=(s0,s1,h)=>o.patch(s0,s1,0,TAU,h);
  // Lettering: reads along the axis. dir 1: forwards, -1: backwards.
  o.decal=(s0,s1,a0,a1,h,dir=1)=>{const P=[],I=[],uv=[],k=18,m=5;for(let r=0;r<=k;r++)for(let i=0;i<=m;i++){P.push(...o.at(lerp(s0,s1,r/k),lerp(a0,a1,i/m),h));uv.push(dir>0?r/k:1-r/k,dir>0?i/m:1-i/m)}
   for(let r=0;r<k;r++)for(let i=0;i<m;i++){const p=r*(m+1)+i;a1>a0?tri(I,p,p+1,p+m+1,p+m+2):tri(I,p+1,p,p+m+2,p+m+1)}return geo(P,I,uv)};
  return o
 }
 // Side profile [z,y] (or [z,y,cz,cy] for a curve), w wide, with rounded edges.
 function slab(pts,w,bev=.006){const s=new T.Shape();pts.forEach(([z,y,cz,cy],i)=>!i?s.moveTo(z,y):cz===undefined?s.lineTo(z,y):s.quadraticCurveTo(cz,cy,z,y));
  const d=Math.max(.002,w-2*bev),g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:2,curveSegments:8});g.translate(0,0,-d/2);g.rotateY(-PI/2);return g}
 // Box with round edges.
 function block(w,h,d,r=.006,q=2){const g=new T.BoxGeometry(w,h,d,2*q+1,2*q+1,2*q+1),p=g.attributes.position,c=[w/2-r,h/2-r,d/2-r],H=[w/2,h/2,d/2];
  for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)].map((x,j)=>{const k=Math.round((x/H[j]+1)/2*(2*q+1));return k<=q?-c[j]-r*Math.cos(k/q*PI/2)*(k<q?1:0):c[j]+r*Math.cos((2*q+1-k)/q*PI/2)*(k>q+1?1:0)});
   const b=v.map((x,j)=>clamp(x,-c[j],c[j])),e=v.map((x,j)=>x-b[j]),l=Math.hypot(...e)||1;p.setXYZ(i,...b.map((x,j)=>x+e[j]/l*r))}
  g.computeVertexNormals();return g}
 const tube=(pts,r,seg=16,sides=8,closed=false)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V3(...p)),closed),seg,r,sides,closed);
 const ball=(x,y,z,rx,ry,rz,n=14)=>new T.SphereGeometry(1,n,Math.ceil(n*.7)).scale(rx,ry,rz).translate(x,y,z);
 // Free surface: f(u,v) gives a point for u, v from 0 to 1. Seen from outside, u runs to the right and v up. wrap: closed in u.
 function grid(nu,nv,f,wrap=false){const P=[],I=[],C=wrap?nu:nu+1;for(let r=0;r<=nv;r++)for(let i=0;i<C;i++)P.push(...f(i/nu,r/nv));
  for(let r=0;r<nv;r++)for(let i=0;i<nu;i++){const p=r*C+i,q=r*C+(i+1)%C;I.push(p,q,p+C,q,q+C,p+C)}return geo(P,I)}
 // Several pieces as one mesh, each with its own colour key. Keys: outfit part, '#colour', '@base' or '@trim' of the gear, or a function.
 function solid(list,mat){
  const P=[],Nn=[],I=[],K=[];
  for(const [g0,key,m] of list){const g=m?g0.clone().applyMatrix4(m):g0,b=P.length/3,p=g.attributes.position,n=g.attributes.normal;
   for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));Nn.push(n.getX(i),n.getY(i),n.getZ(i));K.push(key)}
   if(g.index)for(const i of g.index.array)I.push(b+i);else for(let i=0;i<p.count;i++)I.push(b+i)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setIndex(I);
  return part(g,(x,y,z,kit,e,i)=>{const k=K[i],c=typeof k==='function'?k(x,y,z,kit,e):k;return c==='@base'?palette[e.base][1]:c==='@trim'?palette[e.trim][1]:c},mat)
 }
 // Plain pieces (no colours of their own) as one geometry with uv, for lettering.
 function join(list){const P=[],Nn=[],uv=[],I=[];for(const g of list){const b=P.length/3;P.push(...g.attributes.position.array);Nn.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);for(const i of g.index.array)I.push(b+i)}
  const g=geo(P,I,uv);g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));return g}
 // "FREERIDE" in white with a dark edge: reads on every colour.
 const decalMat=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=160;const x=c.getContext('2d');x.font='italic 800 150px "Barlow Condensed",Arial Narrow,Arial';x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
  const w=x.measureText('FREERIDE').width,k=940/w;x.translate(512,86);x.scale(k,1);x.lineWidth=12;x.strokeStyle='#0d131c';x.strokeText('FREERIDE',0,0);x.fillStyle='#ffffff';x.fillText('FREERIDE',0,0);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;
  return Gloss.finish(new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.35,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))})();
 return {loft,grid,slab,block,tube,ball,solid,join,geo,decalMat}
})();
