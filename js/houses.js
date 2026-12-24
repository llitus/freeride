// Freeride · Houses (since 1.8.14): how walls, windows and snowy roofs look, the chalets themselves, and the light that lamps
// throw on the snow at night. Village and lift stations use the same materials. Footprints and colliders are those of 1.4.2.
const Houses=(()=>{
 const U={uBounce:{value:new T.Color()},uLampL:{value:0},uWin:{value:.12},skyTop:skyU.top,skyHor:skyU.hor,noiseTex:{value:NOISETEX}};
 const B=new T.BoxGeometry();
 // ---------- materials ----------
 // Sunlit snow throws a lot of light back: walls and the undersides of roofs get it from below. Boards have their own tone, grooves
 // and grain; plaster and concrete are slightly uneven. station: the lamps above both lanes light the station from inside.
 function surface(m,{station=false,wood=true}={}){
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 hPos,hNor;').replace('#include <begin_vertex>','#include <begin_vertex>\nhPos=position;hNor=normal;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 hPos,hNor;uniform vec3 uBounce;uniform float uLampL;float hGroove=0.;\n'+GLSL_NOISE)
    .replace('#include <color_fragment>',`#include <color_fragment>
 ${wood?`{
  float near=1.-smoothstep(14.,75.,length(vViewPosition)),isWood=smoothstep(.018,.07,diffuseColor.r-diffuseColor.b),light=smoothstep(.2,.34,diffuseColor.b);
  if(near>0.){
   vec3 an=abs(hNor);float a=an.x>an.z?hPos.z:hPos.x,b=an.y>.6?hPos.z:hPos.y,row=floor(b*4.6),f=fract(b*4.6);
   float tone=vn2(vec2(row*7.3+.5,floor(a*.31+row*.37)*3.1+.5)),grain=vn2(vec2(a*2.1+row*13.,b*46.))*.6+vn2(vec2(a*7.+row*5.,b*110.))*.4;
   float cut=(1.-smoothstep(.0,.075,f))*isWood*(1.-light);hGroove=cut*near;
   float board=(.8+.3*tone+.26*(grain-.5))*(1.-.5*cut);
   float wall=.93+.1*vn2(hPos.xy*1.3+hPos.z)+.05*vn2(vec2(a,hPos.y)*17.);
   diffuseColor.rgb*=mix(1.,mix(wall,board,isWood*(1.-light)),near);
  }
 }`:''}`)
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n vec3 upV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);normal=normalize(normal-upV*hGroove*.55);')
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*uBounce*(.5-.5*dot(normal,upV));
 ${station?`{vec3 n=normalize(hNor);if(!gl_FrontFacing)n=-n;float L=0.;
  for(int i=0;i<2;i++){vec3 c=vec3(i==0?3.5:-3.5,3.7,clamp(hPos.z,1.,9.))-hPos;float q=dot(c,c);L+=(.25+.75*max(dot(n,c)/sqrt(q+.01),0.))/(1.+q*.085);}
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.86,.66)*L*uLampL;}`:''}`)
  };
  m.customProgramCacheKey=()=>'house'+station+wood;return m
 }
 const mat=surface(new T.MeshStandardMaterial({vertexColors:true,roughness:.84})),
  matStation=surface(new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),{station:true});
 // Windows: by day they mirror sky and snow with curtains behind the glass, in the evening most rooms are lit, each a little different.
 WINMAT.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aWin;varying vec4 vWin;varying vec3 wNor,wPos;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvWin=aWin;wNor=normalize(mat3(modelMatrix)*normal);wPos=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vWin;varying vec3 wNor,wPos;uniform vec3 skyTop,skyHor,uBounce;uniform float uWin;\n'+GLSL_NOISE)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 if(vWin.w>.5){
  vec2 q=vWin.xy;float s=vWin.z,on=vWin.w>2.5?0.:vWin.w>1.5?1.:step(fract(s*7.31),.7);
  float drop=.16+.12*fract(s*5.7)+.07*q.y*q.y,side=min(q.x,1.-q.x),curtain=(1.-smoothstep(drop-.03,drop,side))*step(vWin.w,2.5),fold=.72+.28*sin(q.x*70.+s*40.);
  vec2 l=(q-vec2(.3+.4*fract(s*3.3),.82))*vec2(1.3,1.1);
  vec3 tint=mix(vec3(1.,.43,.13),vec3(1.,.6,.27),fract(s*11.7));
  float room=.3+.95*exp(-dot(l,l)*4.2);room*=mix(1.,.62*fold,curtain);room*=.6+.4*smoothstep(0.,.16,q.y);
  diffuseColor.rgb=mix(vec3(.018,.021,.026),vec3(.5,.46,.39)*fold,curtain*.8);
  totalEmissiveRadiance=tint*room*uWin*mix(.015,.5,on)+diffuseColor.rgb*uBounce*.35;
  vec3 V=normalize(wPos-cameraPosition),N=normalize(wNor+.02*(vec3(vn2(wPos.xy*2.3+wPos.z),vn2(wPos.zy*1.9),vn2(wPos.yx*2.1))-.5)),R=reflect(V,N);
  float f=.1+.9*pow(1.-abs(dot(V,N)),5.);
  totalEmissiveRadiance+=mix(skyHor*.75,mix(skyHor,skyTop,sqrt(max(R.y,0.))),smoothstep(-.06,.05,R.y))*f;
 }`)};
 // Windows of one building as one mesh. Every pane knows where a point lies on it, and a number that makes its room different.
 // Parts: [geometry, colour, matrix, mode]; mode 1 = lit by chance, 2 = always, 3 = never. Small things are plain lamps (0).
 const v0=new V3(),v1=new V3(),v2=new V3(),pv=new V3();
 function panes(parts,seed=0){
  const g=mergeGeos(parts),A=new Float32Array(g.attributes.position.count*4);let o=0;
  parts.forEach(([geo,,m,mode=1],n)=>{
   geo.boundingBox||geo.computeBoundingBox();const b=geo.boundingBox,size=b.getSize(new V3());(m||new T.Matrix4()).extractBasis(v0,v1,v2);
   // Thinnest side is the glass; of the other two the steeper one is the height.
   const axes=[[v0,'x'],[v1,'y'],[v2,'z']].map(([a,c])=>({c,l:a.length()*size[c],up:Math.abs(a.y)/(a.length()||1)})).sort((a,b)=>a.l-b.l),[,s1,s2]=axes,tall=s1.up>s2.up?s1:s2,flat=tall===s1?s2:s1,ax=flat.c,ay=tall.c,k=mode!==3&&(flat.l<.5||tall.l<.55)?0:mode;
   const r=Math.abs(Math.sin((n+1)*12.9898+seed*78.233)*43758.5453)%1,src=geo.index?geo.toNonIndexed():geo,p=src.attributes.position;
   for(let i=0;i<p.count;i++,o+=4){pv.fromBufferAttribute(p,i);A[o]=(pv[ax]-b.min[ax])/(size[ax]||1);A[o+1]=(pv[ay]-b.min[ay])/(size[ay]||1);A[o+2]=r;A[o+3]=k}
  });
  g.setAttribute('aWin',new T.BufferAttribute(A,4));return new T.Mesh(g,WINMAT)
 }
 // ---------- roofs ----------
 // One thick quilt of snow over both slopes, rounded at the edges, a little uneven. w: eave to eave, rise: height of the ridge.
 function snowCap(w,d,rise,th=.4,seed=0){
  const cuts=(half,n)=>{const e=[0,.05,.16,.36],o=e.map(a=>a-half);for(let i=1;i<n;i++)o.push(lerp(.36-half,half-.36,i/n));return o.concat(e.map(a=>half-a).reverse())};
  const X=cuts(w/2,MOBILE?6:10),Z=cuts(d/2,MOBILE?4:9),P=[],I=[],q=Z.length;
  for(const x of X)for(const z of Z){
   const e=Math.min(w/2-Math.abs(x),d/2-Math.abs(z)),r=Math.sqrt(Math.max(0,1-(1-Math.min(e/.36,1))**2)),n=noise(x*.7+seed*31,z*.6+seed*17),m=noise(z*1.1+seed*9,seed*5+x*.1);
   const out=1+.016*m*(Math.abs(x)>w/2-.4?1:0),s=Math.abs(x)/(w/2);
   P.push(x*out,rise*(1-Math.sqrt(s*s+.0012))-.03+th*r*(1+.28*n),z*(1+.008*n))}
  for(let i=0;i<X.length-1;i++)for(let j=0;j<q-1;j++){const a=i*q+j,b=a+1,c=a+q;I.push(a,b,c,b,c+1,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g
 }
 // A row of icicles below an eave: a and b are the ends of the line.
 function icicles(list,a,b,seed=0,step=.26){
  const l=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.floor(l/(MOBILE?step*2.5:step));
  for(let i=0;i<n;i++){const k=noise(i*.37+seed*13,seed*7),h=.1+.62*Math.max(0,k+.12)*(.5+.5*Math.abs(Math.sin(i*2.4+seed)));if(h<.14)continue;
   const t=(i+.5+.3*Math.sin(i*5.1))/n;list.push([CONE,'#d4e6f4',M4(lerp(a[0],b[0],t),lerp(a[1],b[1],t)-h/2,lerp(a[2],b[2],t),.045,h,.045,0,PI)])}
 }
 const CONE=new T.ConeGeometry(1,1,5,1,true);
 // Roof of a whole building: gable in the colour of the wall, boards, barge boards, rafter ends and the snow. Ridge along local z
 // (turn: PI/2 for x). w,d: size with overhang, wall: width of the house below.
 function roof(parts,fine,y,w,d,rise,{turn=0,wall=w-1.6,deep=d-1.4,col='#8a5a35',wood='#5b3a24',seed=0,th=.4}={}){
  const R=new T.Matrix4().makeRotationY(turn),at=(...m)=>R.clone().multiply(M4(...m));R.setPosition(0,y,0);
  const off=rise*(1-wall/w),len=Math.hypot(w/2,rise),ang=Math.atan2(rise,w/2);
  parts.push([roofGeo(wall,deep,rise-off),col,at(0,off,0)],[B,col,at(0,off/2,0,wall,off+.02,deep)]);
  for(const s of [-1,1]){
   parts.push([B,wood,at(s*w/4,rise/2-.07,0,len+.04,.14,d,0,0,-s*ang)]);
   for(const e of [-1,1]){parts.push([B,wood,at(s*w/4,rise/2-.16,e*(d/2-.06),len+.1,.34,.1,0,0,-s*ang)]);
    for(const t of [.36,.8])fine.push([B,wood,at(s*w/2*t,rise*(1-t)-.3,e*(deep/2+(d-deep)/4),.2,.24,(d-deep)/2+.1)])}
   for(let z=-d/2+.5;z<d/2-.3;z+=.95)fine.push([B,wood,at(s*(wall/2+(w-wall)/4),off/2-.24+rise*.0,z,(w-wall)/2+.12,.16,.13,0,0,-s*ang)]);
  }
  for(const e of [-1,1])fine.push([B,wood,at(0,rise-.36,e*(deep/2+(d-deep)/4),.24,.28,(d-deep)/2+.1)]);
  parts.push([snowCap(w+.14,d+.12,rise,th,seed),'#f3f8fd',R.clone()]);
  for(const s of [-1,1]){const c=[],v=[s*(w/2-.02),-.08,0];icicles(c,[v[0],v[1],-d/2+.2],[v[0],v[1],d/2-.2],seed+s*3);for(const q of c)fine.push([q[0],q[1],R.clone().multiply(q[2])])}
 }
 const archGeo=(w,h)=>{const s=new T.Shape(),r=w/2,y=h/2-r;s.moveTo(-r,-h/2);s.lineTo(r,-h/2);s.lineTo(r,y);s.absarc(0,y,r,0,PI,false);s.lineTo(-r,-h/2);return new T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:false,curveSegments:8})};
 // ---------- walls ----------
 // One wall seen from outside: u runs along it, y up, n away from it. side: 0 +z, 1 -z, 2 +x, 3 -x; half: distance from the middle.
 function facade(out,side,half){
  const a=[0,PI,PI/2,-PI/2][side],c=Math.cos(a),s=Math.sin(a),m=(u,y,n,sx,sy,sz,rz=0)=>M4(u*c+(half+n)*s,y,-u*s+(half+n)*c,sx,sy,sz,a,0,rz);
  const F={m,
   box(u,y,n,sx,sy,sz,col,rz=0){out.parts.push([B,col,m(u,y,n,sx,sy,sz,rz)])},
   bit(u,y,n,sx,sy,sz,col,rz=0){out.fine.push([B,col,m(u,y,n,sx,sy,sz,rz)])},
   glass(u,y,n,w,h,mode=1){out.glass.push([B,'#fff2dc',m(u,y,n,w,h,.04),mode])},
   // Frame, glass set back, bars, sill with snow and, if there is room, shutters.
   window(u,y,w,h,{frame='#f0e9dc',shut=null,sill='#7b5232',bars=1,mode=1,snow=true}={}){
    F.box(u,y,.02,w+.2,h+.2,.08,frame);F.glass(u,y,.05,w,h,mode);
    F.bit(u,y,.085,.05,h,.05,frame);for(let i=1;i<=bars;i++)F.bit(u,y-h/2+h*i/(bars+1)+(bars===1?.12:0),.085,w,.045,.05,frame);
    for(const s of [-1,1])F.bit(u+s*(w/2+.06),y,.09,.1,h+.2,.1,frame);F.bit(u,y+h/2+.06,.09,w+.24,.1,.12,frame);
    F.bit(u,y-h/2-.1,.13,w+.34,.08,.26,sill);if(snow)F.bit(u,y-h/2-.02,.15,w+.26,.09,.2,'#f5fbff');
    if(shut)for(const s of [-1,1]){const b=w*.42;F.box(u+s*(w/2+.14+b/2),y,.05,b,h+.14,.06,shut);for(const e of [-.3,.3])F.bit(u+s*(w/2+.14+b/2),y+e*h,.09,b-.06,.07,.03,shut)}
   },
   // Round-headed window of the church: y is the middle of its height.
   arch(u,y,w,h,{frame='#c9b28a',mode=1,bars=2}={}){
    out.parts.push([archGeo(w+.34,h+.34),frame,m(u,y,.0,1,1,1)]);out.glass.push([archGeo(w,h),'#fff2dc',m(u,y,.06,1,1,1),mode]);
    F.bit(u,y,.12,.05,h,.04,frame);for(let i=1;i<=bars;i++)F.bit(u,y-h/2+i*(h-w/2)/(bars+.2),.12,w,.05,.04,frame);F.bit(u,y-h/2-.2,.16,w+.5,.12,.32,frame)
   },
   door(u,y,w,h,{col='#6b3f24',frame='#4b2b1b',glass=true}={}){
    F.box(u,y+h/2,.03,w+.3,h+.16,.1,frame);F.box(u,y+h/2,.07,w,h,.08,col);
    for(let i=-1;i<2;i++)F.bit(u+i*w*.3,y+h*.28,.12,w*.2,h*.36,.03,frame);
    if(glass){F.glass(u,y+h*.74,.1,w*.62,h*.3,2);F.bit(u,y+h*.74,.13,.04,h*.3,.03,frame)}
    F.bit(u+w*.38,y+h*.46,.15,.05,.2,.08,'#c9b27a')
   },
   // Wall lantern beside a door.
   lantern(u,y){F.bit(u,y+.2,.14,.07,.07,.28,'#23282c');F.bit(u,y+.24,.27,.26,.06,.26,'#23282c');F.bit(u,y-.2,.27,.2,.04,.2,'#23282c');out.glass.push([B,'#fff2dc',m(u,y+.01,.27,.17,.36,.17),0])},
   // Balcony with carved boards, snow on the rail.
   balcony(u,y,w,deep,{wood='#7a4c2c',dark='#4b2b1b'}={}){
    F.box(u,y-.1,deep/2,w,.2,deep,dark);F.box(u,y+1.02,deep-.07,w+.1,.11,.17,wood);F.bit(u,y+1.12,deep-.07,w+.06,.12,.2,'#f5fbff');F.box(u,y+.16,deep-.07,w,.1,.1,wood);
    const n=Math.round(w/(MOBILE?.5:.24));for(let i=0;i<n;i++)F.bit(u+(i+.5-n/2)*w/n,y+.58,deep-.07,w/n*.66,.8,.05,i%2?wood:dark);
    for(const s of [-1,1]){F.box(u+s*(w/2-.04),y+1.02,deep/2,.09,.1,deep,wood);F.box(u+s*(w/2-.05),y+.5,deep-.07,.13,1.1,.13,dark);
     const k=Math.max(2,Math.round(deep/.26));for(let i=0;i<k;i++)F.bit(u+s*(w/2-.04),y+.55,(i+.5)*deep/k,.05,.8,deep/k*.62,wood);
     out.fine.push([B,dark,m(u+s*(w/2-.4),y-.55,deep*.42,.13,.13,deep*1.05).multiply(new T.Matrix4().makeRotationX(-.0))])}
   }
  };return F
 }
 // ---------- stairs ----------
 // A solid landing in front of a door and as many steps as the ground needs (since 1.8.21). put(x,y,z,sx,sy,sz,col,rx) adds a box,
 // ground(u,v) is the local height, dir the side the door looks to (+1: local +z). Every stone reaches into the snow.
 function stairs(put,ground,u,top,v0,width,{dir=1,deep=1.15,col='#9a948b',step=.19,tread=.32}={}){
  const low=(v,half)=>Math.min(ground(u-width/2,v-half),ground(u+width/2,v-half),ground(u-width/2,v+half),ground(u+width/2,v+half));
  const slab=(v,len,y,c)=>{const b=Math.min(low(v,len/2),y)-.35;put(u,(y+b)/2,v,width,y-b,len,c)};
  slab(v0+dir*deep/2,deep,top,col);let v=v0+dir*deep,y=top,n=0;
  // On ground that falls away the steps get higher, so the stairs always catch up with the snow.
  {const a=ground(u,v),fall=(a-ground(u,v+dir*2))/2;step=clamp(fall*tread+(top-a)/9,step,.32)}
  while(n<18&&y-step*1.15>ground(u,v+dir*tread)){y-=step;slab(v+dir*tread/2,tread+.02,y,n%2?'#a39d94':col);put(u,y+.012,v+dir*(tread-.05),width+.06,.05,.1,'#c9ced2');v+=dir*tread;n++}
  steps={u,v:[v0+dir*deep/2,v0+dir*(deep+n*tread/2)],hw:width/2,hd:[deep/2,n*tread/2],top:[top,(top+y)/2]};
  // Hand rails from the fourth step on.
  if(n>3)for(const s of [-1,1]){const x=u+s*(width/2-.08),len=Math.hypot(n*tread,n*step),vm=v0+dir*(deep+n*tread/2);
   put(x,(top+y)/2+.95,vm,.08,.09,len+.2,'#4b2d1c',dir*Math.atan2(step,tread));
   for(const [pv,py] of [[v0+dir*(deep-.1),top],[v-dir*.16,y]])put(x,py+.47,pv,.1,1.02,.1,'#4b2d1c')}
  return n
 }
 // Hitboxes for the stairs built last: x, z, yaw and y as the building has them.
 let steps=null;
 function solidStairs(x,z,yaw,y){const s=steps;if(s)lateSolid(()=>s.v.forEach((v,i)=>{if(s.hd[i]>.1)addRect(...spin(x,z,yaw,s.u,v),s.hw,s.hd[i],yaw,y+s.top[i],.06)}))}
 // ---------- chalets ----------
 const STYLE=[ // ground floor, upper floor, gable, shutters, window frames
  {low:'#e9e1d2',up:'#8f5a33',gable:'#7d4c2a',shut:'#3f6b55',frame:'#f3ede2'},
  {low:'#7a4b2b',up:'#86532f',gable:'#744526',shut:'#8c2f2b',frame:'#efe6d6'},
  {low:'#efe9dd',up:'#a87443',gable:'#8f5f36',shut:'#2f5a73',frame:'#faf6ee'},
  {low:'#8d857b',up:'#7c6653',gable:'#6d5846',shut:'#5a3a26',frame:'#e8dfcf'},
  {low:'#dcd0ba',up:'#6f4527',gable:'#5f3a20',shut:'#b5532c',frame:'#f3ede2'}];
 const FINE=MOBILE?110:260,spots=[];
 const near=(g,range)=>detailRanges.push([g,range]);
 // Adds walls, glass and small parts of one building to the scene; the small parts only show close by.
 function raise(out,x,y,z,ry,seed=0,shade=true){
  const g=new T.Group(),f=new T.Group(),shell=new T.Mesh(mergeGeos(out.parts),out.mat||mat);shell.castShadow=shell.receiveShadow=true;g.add(shell);
  if(out.glass.length)g.add(panes(out.glass,seed));if(out.lights?.length)g.add(new T.Mesh(mergeGeos(out.lights),VIL.glow));
  if(out.fine.length){const m=new T.Mesh(mergeGeos(out.fine),out.mat||mat);m.receiveShadow=true;m.castShadow=shade&&!MOBILE;f.add(m)}
  for(const o of [g,f]){o.position.set(x,y,z);o.rotation.y=ry;scene.add(o)}
  near(f,FINE);return g
 }
 const chimneys=[]; // [x, z, height] of every chimney top, for the smoke in the Zirbental
 function chalet(x,z,w,d,hh,rot,big){
  const [lo,hi]=vilGround(x,z,w+.4,d+.4,rot),[,front]=vilGround(...spin(x,z,rot,0,d/2+.9),w*.8,1.4,rot),gh=Math.max(hi-1.43,Math.min(hi,front)-.82),seed=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1,S=STYLE[Math.floor(seed*STYLE.length)],out={parts:[],fine:[],glass:[]};
  const {parts,fine}=out,two=hh>=4.5,split=1+(two?hh*.5:hh*.42),rise=w*.42,W=w+1.7,dark='#4b2d1c';
  const box=(px,py,pz,a,b,c,col)=>parts.push([B,col,M4(px,py,pz,a,b,c)]),bit=(px,py,pz,a,b,c,col)=>fine.push([B,col,M4(px,py,pz,a,b,c)]);
  // Plinth of field stones, ground floor, timber above it.
  const ph=hi-lo+.85;box(0,1-ph/2,0,w+.4,ph,d+.4,'#8b867f');box(0,1.03,0,w+.5,.1,d+.5,'#a09a92');
  box(0,(1+split)/2,0,w-.06,split-1,d-.06,S.low);box(0,(split+1+hh)/2,0,w,1+hh-split,d,S.up);
  for(const s of [-1,1]){box(0,split,s*(d/2+.03),w+.1,.2,.12,dark);box(s*(w/2+.03),split,0,.12,.2,d+.1,dark)}
  for(const a of [-1,1])for(const b of [-1,1]){box(a*(w/2-.04),(split+1+hh)/2,b*(d/2-.04),.24,1+hh-split,.24,dark);
   // Log ends at the corners of the timber floor.
   for(let y=split+.35;y<hh+.9;y+=.42){bit(a*(w/2+.12),y,b*(d/2-.04),.16,.22,.2,S.gable);bit(a*(w/2-.04),y+.21,b*(d/2+.12),.2,.2,.16,S.gable)}
   if(S.low[1]>'c')for(let y=1.2,i=0;y<split-.25;y+=.44,i++)bit(a*(w/2-.12-(i%2)*.05),y+.05,b*(d/2-.12-(1-i%2)*.05),.4+(i%2)*.1,.38,.4+(1-i%2)*.1,'#a59d92')}
  roof(parts,fine,1+hh,W,d+1.8,rise,{wall:w,deep:d,col:S.gable,seed});
  const c=Math.cos(rot),s=Math.sin(rot),ground=(u,v)=>hAt(x+u*c+v*s,z-u*s+v*c)-gh;
  // Windows on all four sides; on the front door, lantern and balcony.
  const low=1+(split-1)*.53,up=two?split+(1+hh-split)*.5:0,wh=Math.min(1.25,(split-1)*.56),uh=Math.min(1.3,(1+hh-split)*.54);
  const nw=Math.max(2,Math.floor(w/2.7)),nd=Math.max(1,Math.floor(d/2.9)),balc=two&&(big||seed*7%1>.35),gate=seed*13%1>.5?0:nw-1;
  for(const side of [0,1]){
   const F=facade(out,side,d/2);
   for(let i=0;i<nw;i++){const u=(i+.5)*w/nw-w/2;
    if(side===0&&i===gate){F.door(u,1.02,1.05,Math.min(2.15,split-1.2));F.lantern(u+.95,2.45);
     stairs((a,b,c,e,f,g,col,rx=0)=>parts.push([B,col,M4(a,b,c,e,f,g,0,rx)]),ground,u,1.02,d/2,2.7);solidStairs(x,z,rot,gh)}
    else F.window(u,low,1.02,wh,{shut:S.shut,frame:S.frame});
    if(two)F.window(u,up,balc&&side===0?1.1:1,balc&&side===0?uh+.25:uh,{shut:balc&&side===0?null:S.shut,frame:S.frame,snow:!(balc&&side===0)})}
   // Loft window in the gable between crossed braces.
   const gy=1+hh+rise*.34;F.window(0,gy,w*.15,w*.14,{frame:S.frame,sill:dark,bars:0});
   for(const s of [-1,1])F.bit(s*w*.2,1+hh+rise*.26,.06,.14,rise*.62,.1,dark,-s*.5);
   F.box(0,1+hh+.02,.05,w+.1,.2,.14,dark);
   if(balc&&side===0)F.balcony(0,split+.1,w-.3,big?1.7:1.15,{wood:S.up,dark});
   if(big)for(let i=0;i<24;i++){const t=i/23;out.glass.push([B,'#ffb642',F.m((t-.5)*w,hh+.9-.33*Math.sin(t*PI*3)**2,.95,.12,.145,.12),0])}
  }
  for(const side of [2,3]){const F=facade(out,side,w/2);
   for(let i=0;i<nd;i++){const u=(i+.5)*d/nd-d/2;F.window(u,low,.95,wh,{shut:S.shut,frame:S.frame});if(two)F.window(u,up,.95,uh,{frame:S.frame,shut:S.shut})}
  }
  // Firewood under the eaves, on two beams on the ground and under its own little roof on posts; on the side where the ground is flatter.
  const pile=[1,-1].map(q=>{const h=[-1.4,-.7,0,.7,1.4].flatMap(e=>[.1,.75].map(o=>ground(q*(w/2+o),-d*.18+e)));return {q,lo:Math.min(...h),dh:Math.max(...h)-Math.min(...h)}}).sort((a,b)=>a.dh-b.dh)[0];
  if(seed*5%1>.4&&pile.dh<.5){const u=pile.q*(w/2+.46),v=-d*.18,y0=pile.lo+.1,n=MOBILE?5:9;
   for(const e of [-1,1]){box(u+e*.2,y0-.12,v,.12,.3,2.6,dark);for(const o of [-1,1])box(u+o*.27,y0+.5,v+e*1.28,.09,1.75,.09,dark)}
   for(let r=0;r<5;r++)for(let i=0;i<n;i++)fine.push([LOG,['#c99a62','#b98850','#d6ab76'][(i+r*2)%3],M4(u,y0+.15+r*.235,v+(i+(r%2)*.5-n/2)*1.95/n*1.25,.12,.42,.12,0,0,PI/2)]);
   lateSolid(()=>addRect(...spin(x,z,rot,u,v),.37,1.4,rot,gh+y0+1.5,.06));
   box(u,y0+1.38,v,.74,.07,2.8,dark);box(u,y0+1.47,v,.72,.13,2.76,'#f5fbff')}
  if(seed*9%1>.5){const u=(gate+.5)*w/nw-w/2-.82;for(let i=0;i<4;i++)fine.push([B,['#e8542c','#2f80d0','#f2c530','#f4f6f8'][(i+Math.floor(seed*40))%4],M4(u-(i>>1)*.22-(i%2)*.1,1.9,d/2+.16,.085,1.75,.03,0,-.08)])}
  // Chimney of field stone with a slate cap.
  const cx=w*.22,cz=d*.2,cy=1+hh+rise*.45;box(cx,cy+.75,cz,.78,2.6,.78,'#8b857d');for(let i=0;i<5;i++)bit(cx,cy+.2+i*.4,cz,.83,.05,.83,'#736d66');
  for(const a of [-1,1])for(const b of [-1,1])bit(cx+a*.3,cy+2.15,cz+b*.3,.12,.24,.12,'#736d66');box(cx,cy+2.3,cz,1.05,.09,1.05,'#50555a');box(cx,cy+2.42,cz,.98,.17,.98,'#f5fbff');
  if(ZT)chimneys.push([...spin(x,z,rot,cx,cz),gh+cy+2.5]);
  const g=raise(out,x,gh,z,rot,seed);near(g,MOBILE?1160:1820);
  {const u=(gate+.5)*w/nw-w/2+.6,v=d/2+1.1;spots.push([x+u*c+v*s,z-u*s+v*c,3.4,.75])}
  addRect(x,z,(w+.4)/2,(d+.4)/2,rot,gh+1+hh+w*.42,.2);return g // collider = stone base under the walls (since 1.7.26)
 }
 const LOG=new T.CylinderGeometry(1,1,1,MOBILE?5:7);
 // ---------- light on the snow ----------
 // Warm pools below lamps: [x, z, radius, strength]. Drawn additively on the ground, only when it is dark.
 const poolMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-6}),pools=[];
 function buildPools(){
  const TILE=220,tiles=new Map(),R=[0,.16,.34,.55,.78,1],N=MOBILE?9:14;
  for(const s of spots){const k=Math.floor(s[0]/TILE)+','+Math.floor(s[1]/TILE);(tiles.get(k)||tiles.set(k,[]).get(k)).push(s)}
  for(const list of tiles.values()){
   const P=[],C=[],I=[];
   for(const [x,z,r,k] of list){const b=P.length/3;
    R.forEach((q,i)=>{for(let j=0;j<N;j++){const a=j/N*TAU,px=x+Math.cos(a)*q*r,pz=z+Math.sin(a)*q*r,e=roadInfo(px,pz).e,f=k*(1-q*q)**2/(1+3*q*q);
     P.push(px,hAt(px,pz)+.1+.3*sstep(.05,.62,e)*(1-sstep(.7,1.5,e)),pz);C.push(f,f*.5,f*.15);
     if(i<R.length-1){const u=b+i*N+j,v=b+i*N+(j+1)%N;I.push(u,v,u+N,v,v+N,u+N)}}})}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);vilUp(g);
   const m=new T.Mesh(g,poolMat);m.renderOrder=1;m.visible=false;pools.push(m);scene.add(m)
  }
  light()
 }
 // Called by applyTOD: how much light the snow throws back, how bright lamps and windows are.
 function light(){
  const win=TOD[tod].win,dark=sstep(.8,3,win);
  U.uBounce.value.copy(sun.color).multiplyScalar(sun.intensity*Math.max(0,sunDir.y)*.8);U.uWin.value=win;U.uLampL.value=lerp(.35,1.15,dark);
  poolMat.color.setScalar(.42*dark);for(const m of pools)m.visible=dark>.02
 }
 return {B,mat,matStation,surface,panes,snowCap,icicles,roof,facade,raise,stairs,solidStairs,chalet,chimneys,spots,buildPools,light,U}
})();
const chalet=Houses.chalet;
