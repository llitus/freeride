// Freeride · Firs (since 1.8.1): drooping branches with painted needles and snow on top, and in the distance
// a picture of exactly that tree on crossed planes. genTrees in js/world.js decides where they stand.
const Firs=(()=>{
 // ---------- Painted branches: two fronds side by side, an opaque white strip on the right for trunk and snow ----------
 function paintBranches(){
  const S=MOBILE?256:512,c=document.createElement('canvas');c.width=S*2;c.height=S;
  const x=c.getContext('2d'),k=S/512;x.scale(k,k);x.lineCap='round';
  const line=(x0,y0,x1,y1,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);x.stroke()};
  const green=['#16322a','#1c3f32','#22493a','#2a5544','#0f2720'],fresh=['#20453a','#2a5845','#34664f','#183a2e','#112b23'];
  withSeed(5501,()=>{
   for(let f=0;f<2;f++){
    const ox=f*490+12,mid=ox+233,cols=f?fresh:green,twigs=[];
    // The branch runs upwards in the picture: wood at the bottom, tip at the top.
    line(mid,512,mid,60,9,'#3d2c20');
    for(let i=0;i<19;i++)for(const s of [-1,1]){
     const t=(i+.5+(rnd()-.5)*.95)/19,y=505-t*470,len=(32+195*Math.pow(Math.sin(PI*Math.min(1,.16+t*.86)),.75))*(.66+rnd()*.46),rise=len*(.34+t*.5+rnd()*.22);
     twigs.push({y,s,len:Math.min(len,226),rise,t})
    }
    twigs.push({y:100,s:0,len:0,rise:90,t:1});
    // Needles: dark ones underneath, lighter ones on top.
    for(let pass=0;pass<2;pass++)for(const w of twigs){
     const x1=mid+w.s*w.len,y1=Math.max(8,w.y-w.rise);line(mid,w.y,x1,y1,3.4,'#3a2d22');
     const n=Math.round(Math.hypot(w.len,w.rise)/(pass?4.2:3.2));
     for(let j=0;j<n;j++){
      const u=(j+rnd())/n,px=lerp(mid,x1,u),py=lerp(w.y,y1,u),dir=Math.atan2(y1-w.y,x1-mid),L=(pass?21:27)*(1-.45*u)*(.75+rnd()*.5);
      for(const d of [-1,1]){const a=dir+d*(.62+rnd()*.4);line(px,py,px+Math.cos(a)*L,py+Math.sin(a)*L,pass?2.5:4.2,cols[pass?1+Math.floor(rnd()*3):(rnd()<.5?0:4)])}
     }
    }
   }
  });
  // Everything right of the fronds is plain white: vertex colours alone paint trunk, core and snow.
  x.clearRect(982,0,42,512);x.fillStyle='#fff';x.fillRect(986,0,38,512);
  // Snow, pixel by pixel: connected drifts with grainy edges, shaded blue on the side away from the tip.
  const im=x.getImageData(0,0,c.width,c.height),d=im.data,W=c.width;
  const drift=(u,v)=>noise(u*.013,v*.02)*.75+noise(u*.047+9,v*.06)*.45+noise(u*.17,v*.17+5)*.2;
  for(let j=0;j<c.height;j++)for(let i=0;i<W;i++){
   const o=(j*W+i)*4,u=i/k,v=j/k;if(u>980)break;
   if(d[o+3]<8){d[o]=74;d[o+1]=104;d[o+2]=100;d[o+3]=0;continue}
   const q=drift(u,v)+(u<490?.13:-.12),a=sstep(-.02,.22,q);if(a<=0)continue;
   const lit=clamp(.62+(q-drift(u,v-7)-(u<490?.13:-.12))*-2.2+q*.35,0,1);
   d[o]=lerp(d[o],lerp(146,252,lit),a);d[o+1]=lerp(d[o+1],lerp(172,253,lit),a);d[o+2]=lerp(d[o+2],lerp(204,255,lit),a)
  }
  return dataTex(d,c.width,c.height,true)
 }
 function dataTex(d,w,h,flip){
  const a=new Uint8Array(w*h*4);for(let y=0;y<h;y++)a.set(d.subarray(y*w*4,(y+1)*w*4),(flip?h-1-y:y)*w*4);
  const t=new T.DataTexture(a,w,h,T.RGBAFormat);t.encoding=T.sRGBEncoding;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.anisotropy=MOBILE?2:8;t.needsUpdate=true;return t
 }
 // ---------- Two trees: 0 broad fir, 1 tall slender spruce ----------
 const SHAPE=[{H:6.9,R:1.95,n:MOBILE?8:10,y0:.6,pw:.82,seed:71},{H:8.1,R:1.72,n:MOBILE?9:12,y0:.75,pw:.95,seed:113}];
 const WHITE=[.981,.5];
 function geo(kind){
  const {H,R,n,y0,pw,seed}=SHAPE[kind],P0=[],N0=[],U0=[],C0=[];
  const tri=(a,b,c)=>{for(const v of [a,b,c]){P0.push(...v.p);N0.push(...v.n);U0.push(...v.u);C0.push(v.c[0],v.c[1],v.c[2])}};
  const V=(p,n,u,c)=>({p,n,u,c:typeof c==='number'?[c,c,c]:c});
  const rgb=h=>{const q=lin(h);return [q.r,q.g,q.b]};
  // Turned solids around the trunk axis.
  const turn=(y1,r1,y2,r2,seg,c1,c2,up)=>{for(let i=0;i<seg;i++){const q=[i,i+1].map(j=>j/seg*TAU);
   const at=(a,y,r,c)=>{const l=Math.hypot(1,up);return V([Math.sin(a)*r,y,Math.cos(a)*r],[Math.sin(a)/l,up/l,Math.cos(a)/l],WHITE,c)};
   const a=at(q[0],y1,r1,c1),b=at(q[1],y1,r1,c1),c=at(q[0],y2,r2,c2),d=at(q[1],y2,r2,c2);tri(a,b,d);tri(a,d,c)}};
  withSeed(seed,()=>{
   turn(-.3,.2,H*.55,.1,6,rgb('#3b2b21'),rgb('#2b2019'),0);
   turn(y0+.1,R*.3,H*.84,.02,6,rgb('#0a2018'),rgb('#0c261c'),.4);
   // A little snow cone where the trunk meets the ground.
   turn(.02,1.05,.42,.2,8,rgb('#e9f2fb'),rgb('#f7fbff'),1.4);
   for(let i=0;i<n;i++){
    const t=i/(n-1),y=y0+(H-1.25-y0)*Math.pow(t,.92),reach=(R*Math.pow(1-t,pw)+.34),count=t<.45?7:t<.8?6:5,two=t<.55;
    for(let j=0;j<count;j++){
     const a=i*2.4+(j+(rnd()-.5)*.55)/count*TAU,r=reach*(.84+rnd()*.3),fall=.58+.14*t+rnd()*.2,w=r*(.43+.05*rnd())+.07,u0=rnd()<.3?.4902:.0117;
     const sa=Math.sin(a),ca=Math.cos(a),yy=y+(rnd()-.5)*(H/n)*.75;
     // d: along the branch, s: across. The spine stays high, both sides hang a little.
     const at=(d,s)=>{const dd=d*r,h=yy+.1-fall*dd-(two?.1*d*d*r:0)-Math.abs(s)*w*.3,c=.5+.5*Math.min(1,d*1.25);
      let nx=sa*.62+ca*s*.3,ny=.8,nz=ca*.62-sa*s*.3;const l=Math.hypot(nx,ny,nz);
      return V([sa*dd+ca*s*w,h,ca*dd-sa*s*w],[nx/l,ny/l,nz/l],[u0+(s*.5+.5)*.4551,.004+d*.992],c*(.94+.12*t))};
     const ds=two?[.04,.55,1]:[.04,1];
     for(let q=0;q<ds.length-1;q++)for(const s of [-1,0]){const A=at(ds[q],s),B=at(ds[q],s+1),C=at(ds[q+1],s),D=at(ds[q+1],s+1);tri(A,D,B);tri(A,C,D)}
    }
   }
   // The leader at the very top, seen from all sides.
   for(let i=0;i<4;i++){const a=i*PI/2+.4,ca=Math.cos(a),sa=Math.sin(a),at=(s,v)=>V([ca*s*(.36-.27*v),H-1.2+v*1.15,-sa*s*(.36-.27*v)],[sa*.5,.86,ca*.5],[.0117+(s*.5+.5)*.4551,.004+v*.992],.95);
    const A=at(-1,0),B=at(1,0),C=at(-1,1),D=at(1,1);tri(A,B,D);tri(A,D,C)}
  });
  // Every triangle must face the way its normals point, because undersides are painted dark green.
  for(let i=0;i<P0.length;i+=9){
   const e=[P0[i+3]-P0[i],P0[i+4]-P0[i+1],P0[i+5]-P0[i+2]],f=[P0[i+6]-P0[i],P0[i+7]-P0[i+1],P0[i+8]-P0[i+2]];
   const g=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];
   if(g[0]*N0[i]+g[1]*N0[i+1]+g[2]*N0[i+2]>=0)continue;
   const j=i/3;for(const [arr,m] of [[P0,3],[N0,3],[C0,3],[U0,2]])for(let q=0;q<m;q++){const A=(j+1)*m+q,B=(j+2)*m+q,v=arr[A];arr[A]=arr[B];arr[B]=v}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P0,3));g.setAttribute('normal',new T.Float32BufferAttribute(N0,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(U0,2));g.setAttribute('color',new T.Float32BufferAttribute(C0,3));g.computeBoundingSphere();return g
 }
 const soft=o=>MOBILE?new T.MeshLambertMaterial(o):new T.MeshStandardMaterial({...o,roughness:.88});
 // Seen from below a branch shows needles, not the snow lying on it.
 // Needle edges: instead of on or off, every pixel covers as many of its samples as the branch does (since 1.8.9).
 const smooth=!MOBILE&&!!renderer.capabilities?.isWebGL2;
 const under=(m,edge)=>{if(edge&&smooth)m.alphaToCoverage=true;m.onBeforeCompile=s=>{if(m.alphaToCoverage)s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a=clamp((diffuseColor.a-ALPHATEST)/max(fwidth(diffuseColor.a),.0001)+.5,0.,1.);if(diffuseColor.a<=0.)discard;\n if(!gl_FrontFacing)diffuseColor.rgb=vec3(.016,.05,.035)+diffuseColor.rgb*.05;');else s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n if(!gl_FrontFacing)diffuseColor.rgb=vec3(.016,.05,.035)+diffuseColor.rgb*.05;')};return m};
 // ---------- Distant trees: the near tree photographed once from the side ----------
 function photo(g,tex,kind){
  const {H,R}=SHAPE[kind],W=MOBILE?64:128,hh=W*2,half=R*1.3,top=H+.25;
  const sc=new T.Scene(),cam=new T.OrthographicCamera(-half,half,top,0,.1,30),rt=new T.WebGLRenderTarget(W,hh,{encoding:T.sRGBEncoding}),px=new Uint8Array(W*hh*4);
  const m=under(new T.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.4,side:T.DoubleSide,toneMapped:false}));
  sc.add(new T.Mesh(g,m));cam.position.set(0,1.4,12);cam.position.y=2.2;cam.lookAt(0,0,0);cam.updateMatrixWorld();
  const old=renderer.getRenderTarget(),bg=renderer.getClearColor(new T.Color()),al=renderer.getClearAlpha();
  try{renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(sc,cam);renderer.readRenderTargetPixels(rt,0,0,W,hh,px)}
  finally{renderer.setRenderTarget(old);renderer.setClearColor(bg,al);rt.dispose();m.dispose()}
  let r=0,gr=0,b=0,n=0;for(let i=0;i<px.length;i+=4)if(px[i+3]>127){r+=px[i];gr+=px[i+1];b+=px[i+2];n++}
  for(let i=0;i<px.length;i+=4)if(px[i+3]<=127){px[i]=r/n;px[i+1]=gr/n;px[i+2]=b/n;px[i+3]=0}else px[i+3]=255;
  const map=dataTex(px,W,hh,false);map.anisotropy=1;
  const P0=[],N0=[],U0=[],I0=[];
  for(let i=0;i<4;i++){const a=i*PI/2,ca=Math.cos(a),sa=Math.sin(a),o=i*4;
   for(const [s,v] of [[-1,0],[1,0],[-1,1],[1,1]]){P0.push(ca*s*half,v*top,-sa*s*half);N0.push(sa*.55,.83,ca*.55);U0.push(s*.5+.5,v)}
   I0.push(o,o+1,o+3,o,o+3,o+2)}
  const f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(P0,3));f.setAttribute('normal',new T.Float32BufferAttribute(N0,3));f.setAttribute('uv',new T.Float32BufferAttribute(U0,2));f.setIndex(I0);
  return {geo:f,mat:soft({map,alphaTest:.3,color:0xd8dee2})}
 }
 let set=null;
 function make(){
  if(set)return set;
  const tex=paintBranches(),near=[geo(0),geo(1)],mat=under(soft({map:tex,vertexColors:true,alphaTest:.42,side:T.DoubleSide}),true);
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.42,side:T.DoubleSide});
  return set={near,mat,depth,far:near.map((g,k)=>photo(g,tex,k))}
 }
 // Tiles of 400 m: close tiles show the full trees, distant tiles the pictures in the same place.
 // list[k]: {m: matrix, c: brightness} of every tree of kind k.
 function plant(list){
  const S=make(),TS=400,tint=new T.Color();
  list.forEach((all,k)=>{
   const tiles=new Map();
   for(const t of all){const e=t.m.elements,i=Math.floor((e[12]+WORLD)/TS),j=Math.floor((e[14]+WORLD)/TS),key=i+','+j;if(!tiles.has(key))tiles.set(key,{i,j,a:[]});tiles.get(key).a.push(t)}
   for(const {i,j,a} of tiles.values()){
    const x0=-WORLD+i*TS,z0=-WORLD+j*TS;let lo=1e9,hi=-1e9;for(const t of a){const y=t.m.elements[13];lo=Math.min(lo,y);hi=Math.max(hi,y)}
    const sphere=new T.Sphere(new V3(x0+TS/2,(lo+hi)/2+6,z0+TS/2),Math.hypot(TS*.71,(hi-lo)/2+14));
    const mk=(g0,mat,shadow)=>{const g=new T.BufferGeometry();for(const n in g0.attributes)g.setAttribute(n,g0.attributes[n]);if(g0.index)g.setIndex(g0.index);g.boundingSphere=sphere;
     const m=new T.InstancedMesh(g,mat,a.length);
     a.forEach((t,q)=>{m.setMatrixAt(q,t.m);const e=t.m.elements,h=noise(e[12]*.021,e[14]*.021)*.05,v=t.c||1;m.setColorAt(q,tint.setRGB(v*(1+h),v,v*(1-h)))});
     m.frustumCulled=true;m.castShadow=shadow;m.receiveShadow=true;if(shadow)m.customDepthMaterial=S.depth;scene.add(m);return m};
    const near=mk(S.near[k],S.mat,!MOBILE),far=mk(S.far[k].geo,S.far[k].mat,false);far.visible=false;
    if(!treeMeshes[k])treeMeshes[k]=near;
    TREE_TILES.push({near,far,x0,z0,x1:x0+TS,z1:z0+TS,f:false})
   }
  })
 }
 return {make,plant}
})();
