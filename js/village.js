// Freeride · Village update (1.7.28): main street, lanes, village square with Christmas market,
// church, hotel, ski rental, inn and new chalets south of the old houses. The old houses stay where they were.
// Everything coloured is merged into a few meshes; window glow uses WINMAT so it follows the time of day.
const VIL={glow:new T.MeshBasicMaterial({vertexColors:true}),sq:[40,1000],signs:[]};

// Triangles must face up, whichever way a street was drawn.
function vilUp(g){g.computeVertexNormals();if(g.attributes.normal.getY(g.attributes.normal.count>>1)<0){const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}g.index.needsUpdate=true;g.computeVertexNormals()}return g}
// One street as a ribbon on the snow: snow edges, packed snow and two darker wheel tracks.
const streetLines=[];
function streetAt(x,z){
 if((x-VIL.sq[0])**2+(z-VIL.sq[1])**2<=18.5**2)return true;
 for(const {a,b,w} of streetLines){
  const u=b[0]-a[0],v=b[1]-a[1],t=clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v),0,1);
  if((x-a[0]-t*u)**2+(z-a[1]-t*v)**2<(w*.51)**2)return true
 }
 return false
}
function vilRoad(pts,w){
 for(let i=1;i<pts.length;i++)streetLines.push({a:pts[i-1],b:pts[i],w});
 const S=[];for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(L/.82));
  for(let k=0;k<(i===pts.length-2?n+1:n);k++){const t=k/n;S.push([ax+(bx-ax)*t,az+(bz-az)*t])}}
 const edge=[[0,'#a8b1b8'],[.076,'#949ba0'],[.092,'#737d83'],[.128,'#606770'],[.155,'#969fa7'],
  [.254,'#a0a9af'],[.29,'#697079'],[.326,'#747f89'],[.365,'#aab4bd'],[.41,'#bac2c8'],
  [.441,'#e1e9ef'],[.477,'#f1f6fa'],[.52,'#d7e3ed']];
 const cols=[...edge.slice(1).reverse().map(([o,c])=>[-o,c]),...edge];
 const P=[],C=[],I=[],nc=cols.length;
 for(let i=0;i<S.length;i++){const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;
  for(const [o,c] of cols){const x=S[i][0]+nx*o*w,z=S[i][1]+nz*o*w,cc=lin(c);const v=Math.abs(o),drift=noise(x*.23,z*.23),rim=sstep(.395,.475,v)*(1-sstep(.475,.525,v));
   const bank=(.21+drift*.12)*rim,shade=1+.09*noise(x*1.1,z*1.1)+.15*drift;
   P.push(x,hAt(x,z)+.039+bank+.01*(1-v*2),z);C.push(cc.r*shade,cc.g*shade,cc.b*shade)}
  if(i)for(let j=0;j<nc-1;j++){const a0=(i-1)*nc+j,b0=i*nc+j;I.push(a0,a0+1,b0,a0+1,b0+1,b0)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);vilUp(g);
 const m=new T.Mesh(g,VIL.road);m.receiveShadow=true;scene.add(m);return S}

// Round village square, cobbled in a ring pattern under a thin layer of snow.
function vilSquare(cx,cz,R){
 const P=[],C=[],I=[],rings=9,seg=48;
 for(let r=0;r<=rings;r++)for(let s=0;s<seg;s++){const a=s/seg*TAU,rr=R*r/rings,x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;P.push(x,hAt(x,z)+.061,z);
  const c=lin(r===rings?'#eef3f8':r%2?'#8f857a':'#a59b8f');C.push(c.r,c.g,c.b)}
 for(let r=0;r<rings;r++)for(let s=0;s<seg;s++){const a=r*seg+s,b=r*seg+(s+1)%seg,c=a+seg,d=b+seg;I.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);vilUp(g);
 const m=new T.Mesh(g,VIL.road);m.receiveShadow=true;scene.add(m)}

// Ground under a footprint: lowest and highest point, so plinths reach into the slope.
function vilGround(x,z,w,d,ry){let lo=1e9,hi=-1e9;const c=Math.cos(ry),s=Math.sin(ry);
 for(const u of [-.5,-.25,0,.25,.5])for(const v of [-.5,-.25,0,.25,.5]){const px=x+u*w*c+v*d*s,pz=z-u*w*s+v*d*c,h=hAt(px,pz);lo=Math.min(lo,h);hi=Math.max(hi,h)}return[lo,hi]}

// A building is drawn in local space: parts (timber colours), lamps (window glow) and lights (coloured, always lit).
function vilBuild(x,z,w,d,ry,draw,top){
 const [lo,hi]=vilGround(x,z,w,d,ry),parts=[],lamps=[],lights=[],B=new T.BoxGeometry(1,1,1);
 const box=(px,py,pz,sx,sy,sz,col,r=0)=>parts.push([B,col,M4(px,py,pz,sx,sy,sz,r)]);
 const win=(px,py,pz,sx,sy,sz,r=0)=>lamps.push([B,'#fff2dc',M4(px,py,pz,sx,sy,sz,r)]);
 const lit=(px,py,pz,s,col)=>lights.push([B,col,M4(px,py,pz,s,s,s)]);
 const h0=hi-lo+1.2;box(0,(h0-1)/2,0,w+.5,h0+1,d+.5,'#8f8a84');draw({box,win,lit,parts,h0,B});
 const g=new T.Group();g.add(new T.Mesh(mergeGeos(parts),timberMat));if(lamps.length)g.add(new T.Mesh(mergeGeos(lamps),WINMAT));if(lights.length)g.add(new T.Mesh(mergeGeos(lights),VIL.glow));
 g.position.set(x,lo,z);g.rotation.y=ry;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(g);
 addRect(x,z,(w+.5)/2,(d+.5)/2,ry,lo+h0+top,.2);return g}

// Snowy gable roof, ridge along local z; a dark eave board underneath shows the edge.
function vilRoof(parts,y,w,d,h,rot=0,col='#f2f6fb'){
 parts.push([roofGeo(w,d,h),col,M4(0,y,0,1,1,1,rot)]);
 parts.push([new T.BoxGeometry(1,1,1),'#4b2b21',M4(0,y-.12,0,rot?d:w,.25,rot?w:d,0)])}

// A sign: text painted on a canvas, lit a little at night through its own material.
function vilSign(text,w,h,bg,fg){
 const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const x=c.getContext('2d');
 x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.strokeStyle=fg;x.lineWidth=10;x.strokeRect(10,10,c.width-20,c.height-20);
 x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';let fs=c.height*.62;x.font='800 '+fs+'px Barlow Condensed, Arial Narrow, sans-serif';
 while(x.measureText(text).width>c.width*.86&&fs>8){fs-=2;x.font='800 '+fs+'px Barlow Condensed, Arial Narrow, sans-serif'}x.fillText(text,c.width/2,c.height/2+fs*.04);
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;t.generateMipmaps=false;t.minFilter=T.LinearFilter;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.15,roughness:.6}));VIL.signs.push(m.material);return m}

// ── Buildings ────────────────────────────────────────────────────────────────
function vilChurch(x,z,ry){
 return vilBuild(x,z,10,18,ry,({box,win,lit,parts,h0})=>{
  const H=8;box(0,h0+H/2,0,10,H,18,'#efe9de');vilRoof(parts,h0+H,11.4,19,5,0,'#f4f8fc');
  for(const s of [-1,1])for(let i=0;i<4;i++){win(s*5.04,h0+4.4,-6+i*4,.1,3.2,1.2);box(s*5.06,h0+6.1,-6+i*4,.12,.5,1.5,'#c9b28a')}
  // tower at the front (local -z): white shaft, clock, green onion dome with a golden cross
  const tz=-11.3;box(0,h0+11,tz,4.6,22,4.6,'#f3ede2');box(0,h0+22.2,tz,5,.5,5,'#4b2b21');
  for(const [a,b,r] of [[0,-2.33,0],[0,2.33,0],[-2.33,0,PI/2],[2.33,0,PI/2]]){box(a,h0+17,tz+b,2.2,2.2,.12,'#fbfbf7',r);box(a*1.03,h0+17.35,tz+b*1.03,.12,.9,.05,'#202020',r);box(a*1.03,h0+17,tz+b*1.03,.7,.12,.05,'#202020',r);
   win(a*1.01,h0+20.4,tz+b*1.01,r?.1:1,1.6,r?1:.1)}
  parts.push([new T.SphereGeometry(2.4,18,12),'#3f6b56',M4(0,h0+24.6,tz,1,1.25,1)]);
  parts.push([new T.ConeGeometry(.9,3.4,12),'#3f6b56',M4(0,h0+28.2,tz)]);
  box(0,h0+31,tz,.18,2.2,.18,'#d9b44a');box(0,h0+31.4,tz,1.1,.18,.18,'#d9b44a');
  box(0,h0+1.7,tz-2.35,1.8,3.4,.2,'#4b2b21');lit(0,h0+3.8,tz-2.45,.25,'#ffd27a')
 },20)}

function vilHotel(x,z,ry){
 const w=26,d=13;const g=vilBuild(x,z,w,d,ry,({box,win,lit,parts,h0})=>{
  box(0,h0+1.8,0,w,3.6,d,'#ece4d4');box(0,h0+3.6+3.4,0,w,6.8,d,'#8a5a35');
  vilRoof(parts,h0+10.4,d+2.2,w+2.2,4.6,PI/2);
  for(const s of [-1,1]){const f=s*d/2;
   for(let i=0;i<9;i++){const a=-w/2+(i+.5)*w/9;win(a,h0+1.9,f+s*.05,1.3,1.6,.1);for(const y of [5.1,8.4]){win(a,h0+y,f+s*.05,1.2,1.6,.1);box(a-.8,h0+y,f+s*.08,.3,1.7,.08,'#2f5a4a');box(a+.8,h0+y,f+s*.08,.3,1.7,.08,'#2f5a4a')}}
   for(const y of [3.9,7.2]){box(0,h0+y,f+s*.9,w-.6,.2,1.8,'#5c3a22');box(0,h0+y+.6,f+s*1.75,w-.6,.9,.1,'#a25c32');box(0,h0+y+1.08,f+s*1.75,w-.5,.12,.2,'#f5fbff')}}
  for(const s of [-1,1])for(let j=0;j<3;j++)win(s*w/2+s*.05,h0+(j?2+j*3.3:1.9),0,.1,1.5,1.2);
  box(0,h0+3.9,-d/2-1.6,6,.3,3.2,'#4b2b21');for(const s of [-1,1])box(s*2.8,h0+1.9,-d/2-3,.25,3.8,.25,'#4b2b21');
  box(0,h0+1.5,-d/2-.05,2.4,3,.1,'#3a2416');for(let i=0;i<20;i++){const t=i/19;lit((t-.5)*(w-1),h0+3.45-.25*Math.sin(t*PI*4),-d/2-.25,.14,['#ffb642','#ff5a5a','#7ad1ff','#b6ff7a'][i%4])}
 },8);
 const [lo,hi]=vilGround(x,z,w,d,ry),s=vilSign('HOTEL SUMMIT',9,1.6,'#13233a','#f5d58a'),hold=new T.Group();hold.add(s);
 hold.position.set(x,lo,z);hold.rotation.y=ry;s.position.set(0,hi-lo+1.2+4.65,-d/2-1.8);s.rotation.y=PI;scene.add(hold);return g}

function vilShop(x,z,ry){
 const w=13,d=9,g=vilBuild(x,z,w,d,ry,({box,win,lit,parts,h0})=>{
  box(0,h0+2.4,0,w,4.8,d,'#d9cbb4');vilRoof(parts,h0+4.8,w+1.6,d+1.6,3.2);
  win(-2.6,h0+1.9,-d/2-.05,5.4,2.6,.1);win(3.6,h0+1.9,-d/2-.05,3,2.6,.1);box(1.3,h0+1.5,-d/2-.06,1.6,3,.1,'#2a3a4a');
  // ski rack outside, skis in bright colours
  box(0,h0+.9,-d/2-1.6,8,.12,.12,'#3a2416');for(let i=0;i<14;i++)box(-3.6+i*.55,h0+1.1,-d/2-1.45,.12,2,.05,['#ff6b1a','#2f80ff','#ffd23a','#e84393','#20c997'][i%5],0);
  for(const s of [-1,1])win(s*w/2+s*.05,h0+2.2,0,.1,1.6,2)
 },4);
 const [lo,hi]=vilGround(x,z,w,d,ry),s=vilSign('SKI RENTAL',7,1.3,'#ff6b1a','#ffffff'),hold=new T.Group();hold.add(s);
 hold.position.set(x,lo,z);hold.rotation.y=ry;s.position.set(0,hi-lo+1.2+4.2,-d/2-.12);s.rotation.y=PI;scene.add(hold);return g}

// Market stall: wooden booth, glowing counter, striped roof in its own colour.
function vilStall(parts,lamps,lights,x,y,z,ry,col){
 const B=new T.BoxGeometry(1,1,1),W=M4(x,y,z,1,1,1,ry),L=(u,h,v,sx=1,sy=1,sz=1,rx=0)=>W.clone().multiply(M4(u,h,v,sx,sy,sz,0,rx));
 const box=(u,h,v,sx,sy,sz,cl,rx=0)=>parts.push([B,cl,L(u,h,v,sx,sy,sz,rx)]);
 box(0,1,0,3.2,2,2.2,'#7a4e2d');box(0,1.15,-1.15,3.2,.12,.5,'#a25c32');
 for(const u of [-1.5,1.5])for(const v of [-1,1])box(u,1.9,v,.14,1.8,.14,'#5c3a22');
 for(let i=0;i<6;i++){box(-1.5+(i+.5)*.533,3.05,-.62,.533,.12,1.5,i%2?'#ffffff':col,.5);box(-1.5+(i+.5)*.533,3.05,.62,.533,.12,1.5,i%2?'#ffffff':col,-.5)}
 lamps.push([B,'#fff2dc',L(0,1.45,-1.12,2.6,.5,.06)]);
 for(let i=0;i<9;i++)lights.push([B,['#ffb642','#ff5a5a','#7ad1ff'][i%3],L(-1.6+i*.4,2.75-.15*Math.sin(i/8*PI*2),-1.4,.11,.11,.11)]);
 addRect(x,z,1.7,1.25,ry,y+3.4,.2)}

// The square: Christmas tree in the middle, stalls in a ring, benches and lamps.
function vilMarket(cx,cz){
 const parts=[],lamps=[],lights=[],B=new T.BoxGeometry(1,1,1),y0=hAt(cx,cz);
 for(let i=0;i<5;i++){const r=3.6-i*.62,h=2.6;parts.push([new T.ConeGeometry(r,h,14),'#1f4a32',M4(cx,y0+1.6+i*1.55+h/2,cz)])}
 parts.push([B,'#4b2b21',M4(cx,y0+.8,cz,.6,1.6,.6)]);parts.push([new T.OctahedronGeometry(.55),'#ffd23a',M4(cx,y0+10.5,cz)]);
 for(let i=0;i<70;i++){const t=i/70,a=i*2.4,r=3.4*(1-t*.9)+.05,h=1.9+t*7.6;lights.push([B,['#ffd23a','#ff5a5a','#7ad1ff','#ffffff','#ff9de2'][i%5],M4(cx+Math.cos(a)*r,y0+h,cz+Math.sin(a)*r,.16,.16,.16)])}
 lights.push([new T.OctahedronGeometry(.4),'#fff3a0',M4(cx,y0+10.5,cz)]);
 addCol(cx,cz,2.4,y0+11);
 const cols=['#d63a3a','#2f80ff','#1f9d55','#d63a3a','#f0a020','#8e44ad'];
 [-30,10,50,130,170,210].forEach((deg,i)=>{const a=deg*PI/180,x=cx+Math.cos(a)*13.5,z=cz+Math.sin(a)*13.5;vilStall(parts,lamps,lights,x,hAt(x,z),z,Math.atan2(x-cx,z-cz),cols[i])});
 for(const deg of [-60,30,150,240]){const a=deg*PI/180,x=cx+Math.cos(a)*8,z=cz+Math.sin(a)*8,y=hAt(x,z),ry=Math.atan2(x-cx,z-cz);
  parts.push([B,'#5c3a22',M4(x,y+.45,z,1.8,.1,.5,ry)],[B,'#5c3a22',M4(x+Math.sin(ry)*.22,y+.75,z+Math.cos(ry)*.22,1.8,.45,.08,ry)],[B,'#2b2f33',M4(x,y+.2,z,1.6,.4,.3,ry)])}
 const m=new T.Group();m.add(new T.Mesh(mergeGeos(parts),timberMat),new T.Mesh(mergeGeos(lamps),WINMAT),new T.Mesh(mergeGeos(lights),VIL.glow));m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(m)}

// Street lamps: dark iron post, arm and a warm lantern; every lamp is also a slim collider.
function vilLamps(list){
 const parts=[],lamps=[],B=new T.BoxGeometry(1,1,1);
 for(const [x,z,ry] of list){const y=hAt(x,z),c=Math.cos(ry),s=Math.sin(ry);
  parts.push([B,'#2b2f33',M4(x,y+2.1,z,.16,4.2,.16)],[B,'#2b2f33',M4(x+s*.45,y+4.15,z+c*.45,.1,.1,.9,ry)],[B,'#2b2f33',M4(x+s*.85,y+3.95,z+c*.85,.42,.08,.42,ry)]);
  lamps.push([B,'#fff2dc',M4(x+s*.85,y+3.7,z+c*.85,.32,.42,.32,ry)]);addCol(x,z,.22,y+4.3)}
 const g=new T.Group();g.add(new T.Mesh(mergeGeos(parts),timberMat),new T.Mesh(mergeGeos(lamps),WINMAT));g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g)}

// Lamps along a street every `step` metres, alternating sides, the lantern reaching over the road.
function vilLampRow(S,w,step,out){let acc=0,side=1;
 for(let i=1;i<S.length;i++){acc+=Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]);if(acc<step)continue;acc=0;
  const dx=S[i][0]-S[i-1][0],dz=S[i][1]-S[i-1][1],l=Math.hypot(dx,dz)||1,nx=-dz/l*side,nz=dx/l*side;
  out.push([S[i][0]+nx*(w/2+.9),S[i][1]+nz*(w/2+.9),Math.atan2(-nx,-nz)]);side=-side}}

function genVillage(){
 VIL.road=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 VIL.road.onBeforeCompile=shader=>{
  shader.uniforms.noiseTex={value:NOISETEX};
  shader.vertexShader='varying vec3 streetCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstreetCoord=position;');
  shader.fragmentShader='varying vec3 streetCoord;\n'+shader.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL_NOISE).replace('#include <color_fragment>',`#include <color_fragment>
  vec2 p=streetCoord.xz;
  float grain=vn2(p*21.);
  float snow=smoothstep(.57,.84,vn2(p*.75)*.58+vn2(p*4.)*.29+grain*.13);
  diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.28*grain),vec3(.76,.83,.94),snow*.61);
  `)
 };
 const [cx,cz]=VIL.sq,lampList=[];
 const main=vilRoad([[-440,956],[-300,961],[-150,964],[0,967],[150,965],[300,960],[445,951]],8);vilLampRow(main,8,26,lampList);
 for(const lx of [-140,110,345]){const S=vilRoad([[lx,964],[lx+3,920],[lx-2,880],[lx,846]],5);vilLampRow(S,5,30,lampList)}
 const south=vilRoad([[cx,1018],[cx+5,1060],[cx+18,1110],[cx+40,1160]],7);vilLampRow(south,7,26,lampList);
 vilRoad([[cx,967],[cx,982]],7);vilSquare(cx,cz,18.5);
 for(const deg of [-110,-70,70,110]){const a=deg*PI/180;lampList.push([cx+Math.cos(a)*19.5,cz+Math.sin(a)*19.5,Math.atan2(-Math.cos(a),-Math.sin(a))])}
 vilMarket(cx,cz);vilLamps(lampList);
 vilChurch(-42,1008,0);vilHotel(126,1001,0);vilShop(-112,987,0);
 chalet(208,988,14,10,6,0,true);
 // new chalets: a dense core around the square and along the road south, gables to the street
 [[-232,987,9.6,7.4,5.4,0],[-178,986,8.2,7.6,5,PI/2],[-6,990,9,7.6,5.2,PI/2],[86,989,9.4,7.4,5.6,0],[170,988,8.6,8,5,PI/2],[268,984,8.8,7.8,5.4,PI/2],
  [10,1042,8.8,7.6,5.4,.08],[72,1050,9.4,7.8,5.8,.15],[12,1078,8.2,7.2,5,.12],[82,1092,9,7.6,5.2,.35],[-40,1050,9.8,8,5.6,0],[-30,1090,8.4,7.4,5,PI/2],[132,1060,9.2,7.6,5.4,.3],[-90,1030,8.6,7.2,5.2,PI/2],[180,1035,9,7.8,5.6,0]].forEach(c=>chalet(...c,false))}
