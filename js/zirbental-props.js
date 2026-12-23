// Freeride · Zirbental, the small things (since 1.8.46): plants beside the runs, gnomes on the forest trail, the old silver mine,
// lake, alp, ski jump, gardens, animals, people, balloons. Two ways to build: KIND = many equal things (instanced, shown near the
// rider only), at(x,z,turn) = one single thing (all of them are merged into tiles of 120 m). Nothing here takes numbers from rnd().
Object.assign(Zirbe,(()=>{
 const B=new T.BoxGeometry(),lod=(a,b)=>MOBILE?b:a,GEO=new Map(),keep=(k,f)=>GEO.get(k)||GEO.set(k,f()).get(k);
 const cylG=(a,b,n)=>keep('c'+[a,b,n],()=>new T.CylinderGeometry(a,b,1,n)),ballG=n=>keep('b'+n,()=>new T.SphereGeometry(1,n,Math.max(4,Math.round(n*.65)))),coneG=n=>keep('k'+n,()=>new T.ConeGeometry(1,1,n).translate(0,.5,0));
 const WOOD='#7a5133',DARK='#4b3120',PALE='#a9855c',SNOW='#eef4fb',IRON='#2b3036',tau=TAU;
 const pick=(a,k)=>a[((k%a.length)+a.length)%a.length|0];

 // ---------- single things ----------
 const TILE=120,tiles=new Map(),tile=(x,z)=>{const i=Math.floor(x/TILE),j=Math.floor(z/TILE),k=i+','+j;let t=tiles.get(k);if(!t){const X=(i+.5)*TILE,Z=(j+.5)*TILE;tiles.set(k,t={x:X,y:gridH(X,Z),z:Z,parts:[],paint:[],glass:[],lights:[]})}return t};
 // A place on the snow with its own axes: u to the right, h up, v to the front. Everything pushed here ends up in the tile.
 function at(x,z,ry=0,{y=hAt(x,z),s=1,rx=0,rz=0}={}){
  const t=tile(x,z),W=M4(x-t.x,y-t.y,z-t.z,s,s,s,ry,rx,rz),q={x,y,z,ry,list:'parts'};
  q.add=(g,c,m,list=q.list)=>{t[list].push([g,c,W.clone().multiply(m)]);return q};
  q.box=(u,h,v,a,b,c,col,r=0,p=0,k=0)=>q.add(B,col,M4(u,h,v,a,b,c,r,p,k));
  q.cyl=(u,h,v,r,len,col,{r2=r,n=lod(9,6),turn=0,p=0,k=0}={})=>q.add(cylG(+(r2/r).toFixed(2),1,n),col,M4(u,h,v,r,len,r,turn,p,k));
  q.ball=(u,h,v,a,b,c,col,n=lod(10,6),r=0,p=0,k=0)=>q.add(ballG(n),col,M4(u,h,v,a,b,c,r,p,k));
  q.cone=(u,h,v,r,len,col,{n=lod(9,6),turn=0,p=0,k=0}={})=>q.add(coneG(n),col,M4(u,h,v,r,len,r,turn,p,k));
  q.rod=(a,b,r,col,n=lod(6,4))=>{const [g,,m]=rod(a,b,r,col,n);return q.add(g,col,m)};
  q.glass=(u,h,v,a,b,c,mode=0,r=0)=>{t.glass.push([B,'#fff2dc',W.clone().multiply(M4(u,h,v,a,b,c,r)),mode]);return q};
  q.lit=(u,h,v,r,col)=>q.add(ballG(6),col,M4(u,h,v,r,r,r),'lights');
  q.ground=(u,v)=>hAt(...spin(x,z,ry,u,v))-y;q.at=(u,v)=>spin(x,z,ry,u,v);
  q.col=(u,v,r,h)=>{addCol(...q.at(u,v),r,y+h);return q};q.rect=(u,v,hw,hd,h,r=0)=>{addRect(...q.at(u,v),hw,hd,ry+r,y+h);return q};
  q.spot=(u,v,r,k)=>{Houses.spots.push([...q.at(u,v),r,k]);return q};return q
 }
 function flush(){
  const paint=Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.08}),{coat:.45});
  for(const t of tiles.values()){const g=new T.Group();g.position.set(t.x,t.y,t.z);
   if(t.parts.length)g.add(new T.Mesh(mergeGeos(t.parts),Houses.mat));if(t.paint.length)g.add(new T.Mesh(mergeGeos(t.paint),paint));if(t.glass.length)g.add(Houses.panes(t.glass,t.x*.01));
   for(const m of g.children){m.castShadow=!MOBILE;m.receiveShadow=true}if(t.lights.length)g.add(new T.Mesh(mergeGeos(t.lights),VIL.glow));
   scene.add(g);detailRanges.push([g,MOBILE?330:620])}
  tiles.clear()
 }
 const board=(x,z,ry,h,w,hh,lines,bg,fg,{y=hAt(x,z),both=true,range=260}={})=>{const tex=textTex(lines,bg,fg,512,Math.round(512*hh/w)),m=new T.Mesh(new T.PlaneGeometry(w,hh),new T.MeshStandardMaterial({map:tex,roughness:.75}));
  const g=new T.Group();g.add(m);m.position.z=.045;if(both){const b=m.clone();b.rotation.y=PI;b.position.z=-.045;g.add(b)}g.position.set(x,y+h,z);g.rotation.y=ry;scene.add(g);detailRanges.push([g,range])};

 // ---------- places ----------
 const slope=(x,z)=>{const v=vIdx(x,z);return Math.hypot(TGX[v],TGZ[v])};
 const ok=(x,z,{edge=2,road=.6,r=.6,lift=4,steep=.7}={})=>EDGE[vIdx(x,z)]>edge&&slope(x,z)<steep&&featH(x,z)<.02&&roadInfo(x,z).e>road&&Math.hypot(x-VIL.sq[0],z-VIL.sq[1])>19.5+r&&!nearLift(x,z,lift)&&!Stations.wayIn(x,z)&&!solidNear(x,z,r)&&Zirbe.shore(x,z)>r+.5;
 // Nearest free place around a wanted one, or null.
 function near(x,z,o={},reach=26){for(let d=0;d<=reach;d+=2){const n=d?Math.ceil(d*1.6):1;for(let i=0;i<n;i++){const a=i/n*tau+d,X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;if(ok(X,Z,o)&&(!o.flat||[[-1,0],[1,0],[0,1],[0,-1]].every(([p,q])=>Math.abs(hAt(X+p*o.r,Z+q*o.r)-hAt(X,Z))<o.flat)))return [X,Z]}}return null}
 const towards=(x,z,X,Z)=>Math.atan2(X-x,Z-z);

 // ---------- many equal things ----------
 const wind=Firs.W.wT,plantMat=()=>{const m=MOBILE?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95});
  m.onBeforeCompile=s=>{s.uniforms.wT=wind;s.vertexShader='uniform float wT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  {vec3 o=instanceMatrix[3].xyz;float g=.5+.5*sin(dot(o.xz,vec2(.045,.031))-wT*.9),k=position.y*position.y*(.05+.09*g);transformed.x+=k*sin(wT*2.3+o.x*3.+o.z);transformed.z+=k*cos(wT*1.9+o.z*3.);}
  #endif`)};return m};
 const tuft=(list,n,h,spread,cols,seed,wide=.022)=>{const P=[];for(let i=0;i<n;i++){const a=i*2.4+seed,r=spread*Math.sqrt((i+.5)/n)*.5,b=a+Math.sin(i*7.1+seed)*.7,l=h*(.6+.4*Math.abs(Math.sin(i*3.7+seed))),x=Math.cos(a)*r,z=Math.sin(a)*r,dx=Math.cos(b),dz=Math.sin(b),w=wide*(.8+.4*Math.sin(i)),px=-dz*w,pz=dx*w,m=[x+dx*l*.2,l*.6,z+dz*l*.2],e=[x+dx*l*.55,l*(.92-.2*Math.abs(Math.sin(i*5))),z+dz*l*.55];
   P.push(x-px,-.05,z-pz,x+px,-.05,z+pz,m[0]+px*.7,m[1],m[2]+pz*.7,x-px,-.05,z-pz,m[0]+px*.7,m[1],m[2]+pz*.7,m[0]-px*.7,m[1],m[2]-pz*.7,m[0]-px*.7,m[1],m[2]-pz*.7,m[0]+px*.7,m[1],m[2]+pz*.7,...e)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();list.push([g,(x,y,z)=>y<.05?'#d9dfe2':cols[Math.abs(Math.floor(x*31+z*17))%cols.length],null])};
 // Bare branches: one stem splits into thinner ones. tips collects the ends (berries, snow).
 const twigs=(list,n,h,col,seed,tips)=>{for(let i=0;i<n;i++){const a=i*2.4+seed,t=.35+.3*Math.abs(Math.sin(i*4.3+seed)),l=h*(.7+.35*Math.abs(Math.cos(i*2.9+seed))),m=[Math.cos(a)*l*t*.45,l*.55,Math.sin(a)*l*t*.45],e=[Math.cos(a+.3)*l*t,l,Math.sin(a+.3)*l*t];
   list.push(rod([0,-.1,0],m,.016,col,3),rod(m,e,.01,col,3));for(const d of [-1,1]){const f=[m[0]+Math.cos(a+d)*l*.24,m[1]+l*.26,m[2]+Math.sin(a+d)*l*.24];list.push(rod(m,f,.008,col,3));tips.push(f)}tips.push(e)}};
 const needles=(x,y,z,ny)=>ny>.42+.3*noise(x*6,z*6+y*3)?SNOW:pick(['#1f4232','#28503b','#18382a'],Math.floor((x+y*2+z)*9));
 const heap=(x,y,z,ny)=>ny>.55?SNOW:'#cfdbe6';
 const KIND={
  // Dwarf mountain pine: long branches that lie on the snow and turn up at the end.
  latsche:{range:lod(180,100),firs:1},
  grass:{range:lod(95,45),plant:1,geo(){const L=[];tuft(L,lod(22,9),.62,.7,['#b89a5c','#c9ad70','#9c8049','#d3bb84'],.4);return L}},
  stalks:{range:lod(110,50),plant:1,geo(){const L=[];tuft(L,lod(9,5),.5,.6,['#a58a55','#bda36c'],2,.018);for(let i=0;i<4;i++){const a=i*1.9,h=.75+.13*i,x=Math.cos(a)*.22,z=Math.sin(a)*.22;L.push(rod([x*.4,-.05,z*.4],[x,h,z],.011,'#8d6f45',3));for(let j=0;j<6;j++){const b=j/6*tau;L.push([coneG(3),'#7a5a38',M4(x,h,z,.025,.12,.025,b,1.1)])}L.push([ballG(5),SNOW,M4(x,h+.05,z,.055,.03,.055)])}return L}},
  shrub:{range:lod(150,70),plant:1,geo(){const L=[],t=[];twigs(L,lod(9,5),1.25,'#5d4032',.7,t);t.forEach((p,i)=>{if(i%3===0)L.push([ballG(5),SNOW,M4(p[0],p[1]-.02,p[2],.07,.03,.07)])});return L}},
  hips:{range:lod(150,70),plant:1,geo(){const L=[],t=[];twigs(L,lod(10,5),1.15,'#6b3a2e',2.2,t);t.forEach((p,i)=>{L.push([ballG(5),'#c5261f',M4(p[0],p[1]-.05,p[2],.038,.05,.038)]);if(i%4===0)L.push([ballG(5),SNOW,M4(p[0],p[1]+.02,p[2],.06,.03,.06)])});return L}},
  heather:{range:lod(100,45),plant:1,geo(){const L=[];for(let i=0;i<lod(26,12);i++){const a=i*2.4,r=.34*Math.sqrt(i/26),h=.2+.12*Math.abs(Math.sin(i*5));L.push([coneG(4),pick(['#7b3f63','#94507a','#55402f','#6a5a3a'],i),M4(Math.cos(a)*r,-.02,Math.sin(a)*r,.035,h,.035,0,Math.sin(a)*.35,-Math.cos(a)*.35)])}return L}},
  stump:{range:lod(150,70),shade:1,r:.42,h:.6,geo(){const L=[[cylG(.82,1,lod(11,7)),(x,y,z,ny)=>ny>.6?'#c9a676':'#5b4332',M4(0,.2,0,.42,.7,.42)]];for(let i=0;i<5;i++){const a=i*1.26;L.push([coneG(5),'#4f392a',M4(Math.cos(a)*.36,.02,Math.sin(a)*.36,.13,.42,.13,0,Math.sin(a)*1.15,-Math.cos(a)*1.15)])}L.push([ballG(lod(9,6)),SNOW,M4(.04,.55,.02,.4,.15,.37)]);return L}},
  log:{range:lod(180,80),shade:1,geo(){const L=[[cylG(.8,1,lod(9,6)),(x,y,z,ny)=>ny>.45?SNOW:'#5e4634',M4(0,.22,0,.27,4.6,.27,0,0,PI/2)],[cylG(1,1,lod(9,6)),'#c7a474',M4(-2.31,.22,0,.255,.02,.255,0,0,PI/2)]];for(let i=0;i<5;i++)L.push(rod([-1.5+i*.75,.3,0],[-1.3+i*.75,.75+.2*Math.sin(i*3),.35*Math.sin(i*2.2)],.03,'#5e4634',4));return L}},
  cairn:{range:lod(200,90),shade:1,r:.4,h:1.1,geo(){const L=[];let y=0;[.46,.4,.33,.25,.17,.1].forEach((r,i)=>{L.push([ballG(lod(7,5)),(a,b,c,ny)=>ny>.75?SNOW:pick(['#7d776e','#928b80','#6b665f'],i),M4(.05*Math.sin(i*4),y+r*.42,.05*Math.cos(i*3),r,r*.5,r*.88,i*1.3)]);y+=r*.78});return L}},
  // Steel snow bridges against avalanches, high under the crest.
  barrier:{range:lod(520,300),shade:1,geo(){const L=[];for(const u of [-1.7,1.7]){L.push(rod([u,-.6,.5],[u,3.3,-.9],.09,'#5f574f',5),rod([u,-.4,1.9],[u,2.1,-.45],.07,'#5f574f',5))}for(let i=0;i<6;i++){const t=i/5;L.push([B,(x,y,z,ny)=>ny>.7?SNOW:'#6d5a49',M4(0,.35+2.85*t,.18-1.02*t,4.1,.2,.11,0,.34)])}return L}},
  icicle:{range:lod(300,130),geo(){const L=[];for(let i=0;i<lod(17,9);i++){const u=(i/16-.5)*3.4,l=1.4+2.6*Math.abs(Math.sin(i*2.7));L.push([cylG(.25,1,6),pick(['#bfe0ee','#d6edf6','#a7d2e6'],i),M4(u,1.9-l/2+.5*Math.sin(i),.22*Math.sin(i*5),.2+.11*Math.abs(Math.sin(i*1.7)),l,.2,0,PI)])}return L},mat:()=>Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.18}),{coat:.8})},
  reed:{range:lod(130,60),plant:1,geo(){const L=[];tuft(L,lod(16,7),1.35,.8,['#b59a63','#c8ae78','#a08650'],1.1,.02);for(let i=0;i<5;i++){const a=i*1.7,x=Math.cos(a)*.25,z=Math.sin(a)*.25;L.push(rod([x*.6,-.05,z*.6],[x,1.45,z],.012,'#a58c58',3),[cylG(1,1,6),'#5b3b24',M4(x,1.45,z,.035,.24,.035)])}return L}},
  // Snow the plough has pushed aside, and the poles that show it the way.
  pile:{range:lod(300,130),geo(){const L=[];for(let i=0;i<lod(9,6);i++){const a=i/8-.5;L.push([ballG(lod(9,6)),(x,y,z,ny)=>ny>.35?SNOW:'#d3dee9',M4(.28*Math.sin(i*2.7),.1,a*4.2,.62+.2*Math.sin(i*4),.42+.2*Math.abs(Math.sin(i*1.9))*(1-Math.abs(a)),.62+.14*Math.cos(i*3),i)])}return L}},
  pole:{range:lod(260,110),shade:1,geo:()=>[rod([0,-.2,0],[0,2.1,0],.035,'#e8752a',6),...[.6,1.15,1.7].map(h=>[cylG(1,1,6),'#20262c',M4(0,h,0,.038,.2,.038)]),[ballG(6),SNOW,M4(0,2.1,0,.06,.05,.06)]]},
  // Splash of colour marking the edge of the children's slope and the park.
  lance:{range:lod(420,200),shade:1,r:.3,h:9,geo:()=>[[cylG(1,1,8),'#e9edf1',M4(0,1,0,.09,2.4,.09)],rod([0,2,0],[0,8.6,1.5],.05,'#d9dee3',6),[cylG(1,1,10),'#2f6fc4',M4(0,8.7,1.52,.13,.34,.13,0,.22)],[B,'#ffcb3d',M4(0,1.2,.16,.42,.6,.24)],[ballG(8),SNOW,M4(0,.05,0,.8,.28,.8)],rod([.1,.9,.1],[1,.02,.5],.035,'#30363d',4)]},
  fan:{range:lod(420,200),shade:1,r:.7,h:2.6,geo(){const t=M4(0,2.15,0,1,1,1,0,-.32),L=[[cylG(.88,1,lod(20,10)),'#e6b422',t.clone().multiply(M4(0,0,0,.56,1.25,.56,0,PI/2))],[cylG(1,1,lod(20,10)),'#20262c',t.clone().multiply(M4(0,0,.64,.5,.05,.5,0,PI/2))],[cylG(1,1,lod(20,10)),'#dfe4e8',t.clone().multiply(M4(0,0,.6,.62,.14,.62,0,PI/2))],[B,'#2f363d',M4(0,1.15,0,.16,1.5,.16)],[B,'#2f6fc4',M4(.42,1.05,-.2,.34,.8,.5)]];
    for(const a of [.6,2.7,4.75])L.push(rod([0,.75,0],[Math.sin(a)*1.05,.05,Math.cos(a)*1.05],.05,'#2f363d',5));for(let i=0;i<8;i++){const a=i/8*tau;L.push([B,'#9fb0bd',t.clone().multiply(M4(Math.cos(a)*.24,Math.sin(a)*.24,.6,.4,.1,.03,0,.4,a))])}L.push([ballG(8),SNOW,M4(0,2.75,-.1,.4,.1,.5)]);return L}}
 };
 for(let k=0;k<4;k++)KIND['gnome'+k]={range:lod(190,90),shade:1,r:.3,h:1,geo:()=>gnome(k)};
 // A carved gnome, 0.95 m high: round belly, beard, red nose and a tall bent hat.
 function gnome(k){const hat=['#c0281f','#2f6db3','#2f7d46','#d08a1d'][k],coat=['#3f6b4c','#8c3b2a','#3d5a86','#6b4a7c'][k],n=lod(12,7),L=[],trim='#efe6d3',skin='#e2ad88';
  L.push([ballG(n),coat,M4(0,.3,0,.23,.27,.2)],[cylG(1,1,n),'#3a2a1e',M4(0,.24,0,.225,.045,.2)],[B,'#d9b44a',M4(0,.24,.2,.07,.06,.02)]);
  for(const s of [-1,1])L.push([ballG(7),'#3b2a1f',M4(s*.09,.05,.06,.075,.06,.13)],[ballG(7),coat,M4(s*.24,.36,.05,.065,.15,.075,0,-.5,s*.5)],[ballG(6),trim,M4(s*.28,.27,.13,.05,.05,.05)],[ballG(5),'#1b1b1b',M4(s*.055,.59,.128,.013,.016,.01)],[ballG(6),skin,M4(s*.135,.565,0,.03,.045,.025)]);
  L.push([ballG(n),skin,M4(0,.56,0,.135,.13,.125)],[ballG(7),'#d2694f',M4(0,.55,.135,.034,.032,.034)]);for(const [u,h,l] of [[0,.55,.3],[-.07,.55,.24],[.07,.55,.24]])L.push([coneG(6),trim,M4(u,h,.1,.085,l,.05,0,PI+.12)]);for(const s of [-1,1])L.push([ballG(6),trim,M4(s*.045,.515,.135,.05,.02,.02,0,0,s*.4)]);
  L.push([cylG(1,1,n),trim,M4(0,.645,0,.155,.05,.145)]);let y=.66,x=0,z=0;[[.145,.15],[.1,.13],[.06,.12]].forEach(([r,l],i)=>{L.push([cylG(.68,1,n),(a,b,c,ny)=>ny>.6?SNOW:hat,M4(x,y+l/2,z,r,l+.02,r,0,-.12*i*(k%2?1:-1),.2*i)]);x-=.028*i;y+=l;z-=.012*i*(k%2?1:-1)});L.push([ballG(6),trim,M4(x-.03,y+.01,z,.035,.035,.035)]);
  if(k===0)L.push(rod([.3,.02,.14],[.3,.95,.14],.014,WOOD,5),[B,'#d9a441',M4(.3,.86,.2,.09,.12,.09)],[coneG(4),IRON,M4(.3,.92,.2,.08,.06,.08)]);if(k===1)L.push(rod([-.32,.02,.16],[-.26,.8,.1],.014,WOOD,5),[B,'#9aa4ad',M4(-.325,.02,.165,.15,.2,.025)]);
  if(k===2)L.push([ballG(8),'#a7793f',M4(.02,.36,-.24,.15,.19,.12)]);if(k===3)for(const s of [-1,1])L.push([B,'#e8542c',M4(s*.09,.012,.12,.05,.02,.85)]);return L}
 const PLACED=new Map();
 function put(kind,x,z,{ry=0,s=1,sink=.03,lean=0}={}){const K=KIND[kind],y=hAt(x,z)-sink;
  let e=te.set(0,ry,0);const m=new T.Matrix4().compose(new V3(x,y,z),new T.Quaternion().setFromEuler(e),new V3(s,s,s));
  if(lean){const n=normalAt(x,z,new V3(),1),q=new T.Quaternion().setFromUnitVectors(UPV,new V3(0,1,0).lerp(n,lean).normalize());m.compose(new V3(x,y,z),q.multiply(new T.Quaternion().setFromEuler(te.set(0,ry,0))),new V3(s,s,s))}
  (PLACED.get(kind)||PLACED.set(kind,[]).get(kind)).push(m);if(K.r)addCol(x,z,K.r*s,y+K.h*s)}
 function show(){let plant=null;for(const [kind,list] of PLACED){const K=KIND[kind];if(K.firs){const S=Firs.make(),m=new T.InstancedMesh(S.bush,S.bushMat,list.length);m.castShadow=!MOBILE;m.receiveShadow=true;m.customDepthMaterial=S.depth;localBatch(m,list,K.range);continue}const g=mergeGeos(K.geo()),m=new T.InstancedMesh(g,K.mat?K.mat():K.plant?plant||(plant=plantMat()):Houses.mat,list.length);m.castShadow=!!K.shade&&!MOBILE;m.receiveShadow=true;localBatch(m,list,K.range)}Zirbe.counts=[...PLACED].map(([k,l])=>k+' '+l.length).join(', ');PLACED.clear()}

 // ---------- plants beside the runs ----------
 function plants(){
  withSeed(70707,()=>{
   const kindAt=(x,z,h)=>{const r=rnd(),n=noise(x*.021,z*.021);if(h>335)return r<.42?'latsche':r<.7?'heather':r<.93?'grass':'cairn';if(h>190)return n>.12?(r<.55?'latsche':'heather'):r<.5?'grass':r<.74?'stalks':r<.95?'shrub':'hips';return n>.2?(r<.74?'shrub':'hips'):r<.52?'grass':r<.91?'stalks':'hips'};
   const pit=[];{const q=Zirbe.run('Silberstollen'),M=Zirbe.MINE;for(let s=M.from-3;s<=M.from+M.len+3;s+=6)pit.push(Zirbe.spot(q,s))}
   const free=(x,z,e)=>{const v=vIdx(x,z);return !pit.some(a=>(a.x-x)**2+(a.z-z)**2<650)&&EDGE[v]>e&&HG[v]>1&&slope(x,z)<.95&&featH(x,z)<.02&&roadInfo(x,z).e>1&&Zirbe.shore(x,z)>1&&!solidNear(x,z,.15)&&!Stations.near(x,z,2)&&Math.hypot(x-VIL.sq[0],z-VIL.sq[1])>21};
   const drop=(k,x,z)=>put(k,x,z,{ry:rnd()*tau,s:(k==='latsche'?.85+rnd()*.75:.75+rnd()*.6),sink:.05+(k==='grass'||k==='stalks'?.1*rnd():0),lean:k==='latsche'?.7:.25});
   // In bunches along both edges, thinner further out.
   for(const p of PISTES){const w=p.groom?p.w:p.w*.4;for(let s=12;s<p.L-6;s+=lod(2.1,5.5))for(const d of [-1,1]){if(noise(s*.05+p.k*9,d*5)+.35*rnd()<.02)continue;const a=Zirbe.spot(p,s+rnd()*2,d*(w+.9+rnd()*rnd()*(p.groom?9:24)));if(!free(a.x,a.z,p.groom?.7:-26))continue;
     if(!p.groom){let on=false;for(const q of PISTES)if(q.groom&&GEDGE[vIdx(a.x,a.z)]<1){on=true;break}if(on||Math.abs((a.z-Zirbe.spot(p,s).z)*a.dx-(a.x-Zirbe.spot(p,s).x)*a.dz-Zirbe.lane(s))<5)continue}
     drop(kindAt(a.x,a.z,hAt(a.x,a.z)),a.x,a.z)}}
   // Meadows: round the alp, on the valley floor and on the open shoulders.
   for(let i=0;i<lod(5200,1300);i++){const x=(rnd()*2-1)*980,z=-760+rnd()*1960,n=noise(x*.03+4,z*.03);if(n<.1||DENS[vIdx(x,z)]>.55||!free(x,z,2))continue;drop(kindAt(x,z,hAt(x,z)),x,z)}
   // Stumps and fallen trunks inside the woods.
   for(let i=0,n=0;i<2600&&n<lod(120,40);i++){const x=(rnd()*2-1)*900,z=-300+rnd()*1080;if(DENS[vIdx(x,z)]<.4||!ok(x,z,{edge:3.5,r:1,lift:6,steep:.5}))continue;const k=rnd()<.62?'stump':'log';put(k,x,z,{ry:Math.atan2(TGX[vIdx(x,z)],TGZ[vIdx(x,z)])+PI/2*(k==='log')+rnd()*.5,s:.8+rnd()*.5,sink:.08,lean:k==='log'?1:0});if(k==='log')addCol(x,z,.6,hAt(x,z)+.5);n++}
   // Reeds round the lake, open at the pier and the boathouse.
   for(let i=0;i<lod(420,140);i++){const a=rnd()*tau;if(Math.abs(Math.sin((a-4.1)/2))<.34||noise(a*3,4)<-.12)continue;const [x,z]=shoreAt(a,-1.4+rnd()*3);if(roadInfo(x,z).e>.8)put('reed',x,z,{ry:rnd()*tau,s:.75+rnd()*.5,sink:.05})}
  })
 }
 // Point at `off` metres from the shore of the lake in direction a (0 = east, a quarter turn = south).
 function shoreAt(a,off=0){const L=Zirbe.LAKE;let lo=5,hi=160;for(let i=0;i<24;i++){const m=(lo+hi)/2;if(Zirbe.shore(L.x+Math.cos(a)*m,L.z+Math.sin(a)*m)<off)lo=m;else hi=m}return [L.x+Math.cos(a)*lo,L.z+Math.sin(a)*lo]}

 // ---------- people and animals ----------
 const COAT=['#d63a3a','#2f80ff','#f0a020','#1f9d55','#8e44ad','#e8542c','#20a4a8','#e84393'],PANT=['#22303d','#3b3f46','#5a4632','#2c4a63'];
 // pose: stand, wave, cheer, sit, skate. q comes from at(); k picks the colours.
 function person(q,u,v,k=0,{pose='stand',ry=0,s=1,h=0,skis=0}={}){
  const L=[],c=pick(COAT,k*3+1),p=pick(PANT,k),hat=pick(COAT,k*5+4),skin=pick(['#e8b795','#c98f69','#f0c5a5','#8d5a3b'],k*7),n=lod(9,6),sit=pose==='sit',hip=sit?.48:.86,limb=(a,b,r,col)=>L.push(rod(a,b,r,col,n),[ballG(6),col,M4(...b,r,r,r)]);
  for(const d of [-1,1]){const x=d*.1;if(sit){limb([x,hip,0],[x*1.15,hip,.42],.085,p);limb([x*1.15,hip,.42],[x*1.15,.08,.46],.07,p);L.push([B,'#2a211b',M4(x*1.15,.05,.52,.11,.1,.28)])}
   else if(pose==='skate'){limb([x,hip,0],[x*1.6,.45,.12*d+.08],.085,p);limb([x*1.6,.45,.12*d+.08],[x*1.8,.12,-.22*d],.066,p);L.push([B,'#20262c',M4(x*1.8,.1,-.22*d+.05,.1,.13,.26)],[B,'#cfd8df',M4(x*1.8,.02,-.22*d+.05,.02,.05,.32)])}
   else{limb([x,hip,0],[x*1.2,.45,.02],.085,p);limb([x*1.2,.45,.02],[x*1.25,.1,0],.07,p);L.push([B,'#2a211b',M4(x*1.25,.06,.05,.12,.12,.29)])}
   const sh=[d*.2,hip+.53,0];if(pose==='cheer'||pose==='wave'&&d>0){limb(sh,[d*.36,hip+.7,.05],.06,c);limb([d*.36,hip+.7,.05],[d*.3,hip+1.02,.08],.05,c);L.push([ballG(6),hat,M4(d*.3,hip+1.08,.08,.06,.07,.06)])}
   else{limb(sh,[d*.27,hip+.27,.05],.06,c);limb([d*.27,hip+.27,.05],[d*.2,hip+.1+.1*sit,.24],.05,c);L.push([ballG(6),hat,M4(d*.19,hip+.1+.1*sit,.29,.055,.055,.065)])}}
  if(skis)for(const d of [-1,1])L.push([B,pick(COAT,k*7+2),M4(d*.125,.02,.12,.09,.03,1.62)],[B,pick(COAT,k*7+2),M4(d*.125,.07,.98,.09,.025,.2,0,-.5)],rod([d*.36,.02,.32],[d*.2,1.02,.3],.013,'#c9ced3',4),[cylG(1,1,6),'#20262c',M4(d*.35,.1,.32,.05,.02,.05)]);
  L.push([ballG(n),c,M4(0,hip+.32,0,.215,.35,.16)],[ballG(n),c,M4(0,hip+.05,0,.19,.15,.155)],[cylG(1,1,n),hat,M4(0,hip+.65,0,.095,.1,.095)],[ballG(lod(11,7)),skin,M4(0,hip+.8,.01,.108,.135,.12)],[ballG(n),hat,M4(0,hip+.87,-.01,.12,.1,.13)],[ballG(6),'#f4efe4',M4(0,hip+1,-.01,.045,.045,.045)],[ballG(5),skin,M4(0,hip+.785,.125,.02,.025,.022)]);
  for(const d of [-1,1])L.push([ballG(5),'#23282c',M4(d*.042,hip+.815,.112,.013,.015,.01)]);
  if(!q)return L;const W=M4(u,h||q.ground(u,v),v,s,s,s,ry);for(const [g,col,m] of L)q.add(g,col,W.clone().multiply(m));return q}
 // Four-legged animals from one plan: deer, chamois, horse, fox.
 function beast(x,z,ry,kind,{s=1,eat=false,rx=0,up=0}={}){
  const D={deer:['#8a6242','#b48c66','#efe3d2',1],stag:['#7a5438','#a37a56','#efe3d2',1.15],chamois:['#5a4433','#6f5743','#e9dcc8',.8],horse:['#b06a34','#c17a3f','#f2e3c6',1.5],fox:['#c4622a','#d8793a','#f4ece0',.42],carved:['#8f5c33','#b07a45','#c9965c',1.15]}[kind],q=at(x,z,ry,{s:s*D[3],y:hAt(x,z)-.03+up,rx}),[a,b,c]=D,n=lod(12,7),leg=kind==='horse'?.85:.78,big=kind==='horse'?1.2:1,fox=kind==='fox';
  const two=(X,Y,Z,ny)=>ny<-.45?c:ny>.72?b:a;
  q.ball(0,leg+.17,0,.2*big,.24*big,.52,two,n).ball(0,leg+.2,.36,.18*big,.24*big,.24,two,n).ball(0,leg+.19,-.36,.19*big,.23*big,.22,two,n);
  for(const d of [-1,1])for(const e of [-1,1]){const k=[d*.11,leg*.5,e*.4+.03*d];q.rod([d*.11,leg+.1,e*.38],k,.055*big,a).rod(k,[d*.11,.06,e*.4],.032*big,a).box(d*.11,.04,e*.41,.07,.08,.09,'#241c16')}
  const H=eat?[0,.25,1.02]:[0,leg+.78,.66],N=[0,leg+.25,.46];q.rod(N,H,.085*big,a,n);q.ball(H[0],H[1]+.02,H[2]+.06,.085*big,.095*big,.13,a,n).ball(H[0],H[1]-.03,H[2]+.2,.05*big,.052*big,.12,kind==='chamois'?c:b,n).ball(H[0],H[1]-.02,H[2]+.31,.026,.024,.02,'#1b1512',6);
  for(const d of [-1,1]){q.cone(d*.07,H[1]+.07,H[2]-.01,.04,fox?.2:.17,a,{n:5,k:-d*(fox?.2:.85)});q.ball(d*.075,H[1]+.035,H[2]+.1,.014,.017,.014,'#120d0a',5);
   if(kind==='stag'||kind==='carved'){const o=[d*.05,H[1]+.1,H[2]],m=[d*.24,H[1]+.42,H[2]-.12],t=[d*.3,H[1]+.8,H[2]];q.rod(o,m,.018,'#d2b88f',5).rod(m,t,.014,'#d2b88f',5).rod(m,[d*.13,H[1]+.62,H[2]+.12],.011,'#d2b88f',4).rod(o,[d*.12,H[1]+.3,H[2]+.2],.011,'#d2b88f',4)}
   if(kind==='chamois'){q.rod([d*.035,H[1]+.09,H[2]],[d*.05,H[1]+.3,H[2]],.014,'#1f1a16',5).rod([d*.05,H[1]+.3,H[2]],[d*.055,H[1]+.31,H[2]-.08],.01,'#1f1a16',4);q.box(d*.055,H[1]-.01,H[2]+.14,.03,.045,.22,'#2a1f18')}}
  if(fox)q.ball(0,leg+.02,-.82,.11,.11,.36,(X,Y,Z)=>'#d8793a',n).ball(0,leg-.05,-1.14,.07,.07,.12,c,n);else if(kind==='horse'){q.rod([0,leg+.3,-.52],[0,leg-.35,-.68],.05,c);for(let i=0;i<6;i++){const t=i/5;q.box(0,lerp(N[1]+.2,H[1]+.12,t),lerp(N[2]-.07,H[2]-.07,t),.05,.16,.1,c)}}else q.ball(0,leg+.2,-.56,.05,.09,.05,c,6);
  if(!fox)addCol(x,z,.45*D[3],hAt(x,z)+1.4*D[3]);return q}

 // ---------- huts, fences, furniture ----------
 // Split-rail fence along points; it follows the ground and leaves out runs, streets and lift ways.
 function fence(P,{rails=2,h=1,step=2.6,col=PALE}={}){const S=[];for(let i=0;i<P.length-1;i++){const [a,b]=[P[i],P[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let k=0;k<n;k++)S.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)])}S.push(P.at(-1));
  let last=null;for(const [x,z] of S){if(!ok(x,z,{edge:1.6,road:.7,r:.3,lift:1,steep:1.2})){last=null;continue}
   const q=at(x,z),y=q.y;q.cyl(0,h*.45,0,.055,h*1.3,col,{n:6}).ball(0,h*1.1,0,.085,.05,.085,SNOW,6);addCol(x,z,.12,y+h);
   if(last)for(let i=0;i<rails;i++){const e=h*(.95-i*.42);q.rod([last[0]-x,last[2]-y+e,last[1]-z],[0,e+.04,0],.04,col,5);if(!i)q.rod([last[0]-x,last[2]-y+e+.045,last[1]-z],[0,e+.085,0],.034,SNOW,4)}last=[x,z,y]}}
 function bench(x,z,ry,{s=1}={}){const q=at(x,z,ry,{s});for(const u of [-.7,.7])q.cyl(u,.2,0,.12,.5,DARK,{n:7});q.box(0,.47,0,1.9,.09,.44,PALE).box(0,.86,-.26,1.9,.34,.07,PALE,0,-.18).box(0,.53,.02,1.8,.05,.36,SNOW);for(const u of [-.75,.75])q.box(u,.66,-.22,.08,.5,.07,DARK,0,-.18);q.rect(0,0,.95,.3,.7);return q}
 function hayhut(x,z,ry,k=0){const q=at(x,z,ry),w=5,d=4.2,low=Math.min(...[-1,1].flatMap(a=>[-1,1].map(b=>q.ground(a*w/2,b*d/2)))),n=lod(9,5);
  for(const a of [-1,1])for(const b of [-1,1])q.box(a*(w/2-.3),low/2+.05,b*(d/2-.3),.6,Math.max(.5,.7-low),.6,'#87817a');
  for(let i=0;i<n;i++){const y=.5+i*2.3/n+.13,h=2.3/n*.93,c=pick(['#6d4a30','#7a5538','#614129'],i+k);for(const b of [-1,1])q.box(0,y,b*(d/2-.12),w+.5,h,.2,c);for(const a of [-1,1])q.box(a*(w/2-.12),y+h*.4,0,.2,h,d+.5,c)}
  q.box(0,1.6,0,w-.4,2.1,d-.4,'#2c2018').box(.2,1.35,d/2+.02,1.3,1.7,.1,'#523622').box(-.45,1.35,d/2+.09,.08,.5,.05,IRON);const L=[];Houses.roof(L,L,2.75,w+1.6,d+1.7,1.6,{wall:w,deep:d,col:'#6d4a30',seed:k,th:.5});for(const [g,c,m] of L)q.add(g,c,m||M4(0,0,0));
  if(k%2)for(let i=0;i<4;i++)q.ball(1.75+.28*(i%2),.5+.25*(i>>1),d/2+.62,.32,.26,.36,'#c3a45c',7);q.rect(0,0,w/2+.2,d/2+.2,4);return q}
 function shrine(x,z,ry){const q=at(x,z,ry);q.box(0,.3,0,1,.9,.9,'#8f8981').box(0,1.5,0,.78,1.7,.7,'#efe8db').box(0,1.62,.33,.46,.8,.12,'#24486b').box(0,1.55,.4,.09,.5,.05,'#d9b44a').box(0,1.68,.4,.3,.08,.05,'#d9b44a').box(0,1.15,.42,.5,.06,.2,'#a59c8e').box(-.17,1.25,.44,.06,.12,.06,'#c0281f').lit(-.17,1.35,.44,.035,'#ffc46a');for(const s of [-1,1])q.box(s*.3,2.52,0,.86,.1,1.05,'#5b3a24',0,0,-s*.72).box(s*.3,2.62,0,.8,.13,1,SNOW,0,0,-s*.72);q.rect(0,0,.5,.45,2.8).spot(0,.8,2.4,.5);return q}
 function hunter(x,z,ry){const q=at(x,z,ry),H=4.4;for(const a of [-1,1])for(const b of [-1,1])q.rod([a*1.15,q.ground(a*1.15,b*1.05)-.2,b*1.05],[a*.75,H,b*.65],.09,'#6d4a30',6);q.rod([-1,1.4,1],[.9,3,.75],.05,WOOD).rod([1,1.4,1],[-.9,3,.75],.05,WOOD).box(0,H,0,1.9,.14,1.7,WOOD).box(0,H+.55,.8,1.9,1,.08,WOOD).box(0,H+.55,-.8,1.9,1,.08,WOOD);for(const a of [-1,1])q.box(a*.92,H+.55,0,.08,1,1.6,WOOD).box(a*.88,H+1.35,.75,.1,.9,.1,DARK).box(a*.88,H+1.35,-.75,.1,.9,.1,DARK);
  q.box(0,H+1.95,0,2.5,.1,2.3,DARK,0,.12).box(0,H+2.07,0,2.4,.16,2.2,SNOW,0,.12);for(const u of [-.25,.25])q.rod([u,q.ground(u,-2)-.1,-2],[u,H,-.85],.045,PALE,5);for(let i=0;i<9;i++)q.box(0,.35+i*.47,-1.92+i*.12,.6,.06,.07,PALE);for(const a of [-1,1])for(const b of [-1,1])q.col(a*1.1,b*1,.2,4);return q}
 function logs(x,z,ry,n=4,len=4){const q=at(x,z,ry),r=.24;for(let j=0;j<n;j++)for(let i=0;i<n-j;i++){const u=(i-(n-j-1)/2)*r*2.05,h=r+j*r*1.78;q.cyl(u,h,.1*Math.sin(i*5+j),r,len,(X,Y,Z,ny)=>ny>.5?SNOW:'#6a4c36',{n:lod(9,6),p:PI/2});for(const e of [-1,1])q.cyl(u,h,e*(len/2+.004)+.1*Math.sin(i*5+j),r*.93,.02,'#d1ad7c',{n:lod(9,6),p:PI/2})}for(const u of [-1,1])q.rod([u*n*r*1.06,-.1,1],[u*n*r*1.06,.75,1],.05,DARK);q.rect(0,0,n*r,len/2,n*r*1.8);return q}
 function snowman(x,z,ry,k=0){const q=at(x,z,ry,{s:.85+.25*(k%3)/2}),c=pick(COAT,k*3+2);q.ball(0,.42,0,.5,.47,.5,'#f3f8fd',14).ball(0,1.08,0,.37,.35,.37,'#f6fafe',12).ball(0,1.58,.01,.26,.25,.26,'#f8fbfe',12).cone(0,1.57,.24,.045,.32,'#ec7a1c',{n:7,p:PI/2});for(const s of [-1,1])q.ball(s*.09,1.66,.23,.028,.03,.02,'#15181b',5).rod([s*.32,1.15,0],[s*.85,1.45,.1],.022,'#5b4030',4).rod([s*.72,1.38,.07],[s*.82,1.62,.02],.014,'#5b4030',3);for(let i=0;i<3;i++)q.ball(0,.92+i*.16,.345-.02*Math.abs(i-1),.03,.03,.02,'#1b1e22',5);
  if(k%3===0)q.cyl(0,1.82,0,.3,.04,'#23272c').cyl(0,2.02,0,.19,.4,'#23272c').cyl(0,1.9,0,.195,.07,c);else if(k%3===1)q.ball(0,1.72,0,.265,.17,.265,c,10).ball(0,1.92,0,.07,.07,.07,'#fff',6);else q.cyl(0,1.86,0,.2,.26,'#8d97a0',{r2:.16});q.cyl(0,1.35,0,.27,.1,c,{r2:.25}).box(.16,1.16,.33,.12,.38,.04,c,0,-.1);q.col(0,0,.42,1.8);return q}
 function sledge(x,z,ry,{rz=0,y}={}){const q=at(x,z,ry,{rz,y:y??hAt(x,z)});for(const s of [-1,1])q.rod([s*.2,.03,-.5],[s*.2,.03,.38],.02,'#b0763a',5).rod([s*.2,.03,.38],[s*.19,.24,.56],.02,'#b0763a',5).rod([s*.17,.05,-.3],[s*.15,.24,-.3],.016,'#b0763a',4).rod([s*.17,.05,.25],[s*.15,.24,.25],.016,'#b0763a',4);for(let i=0;i<4;i++)q.box(-.135+i*.09,.26,-.02,.07,.025,.95,'#d49a55');return q}
 function lantern(x,z,ry,{h=2.3,k=.8}={}){const q=at(x,z,ry);q.cyl(0,h/2-.1,0,.065,h+.2,WOOD,{n:7}).rod([0,h-.15,0],[0,h,.42],.035,WOOD).rod([0,h-.6,.03],[0,h-.12,.3],.025,WOOD).ball(0,h+.03,.2,.07,.05,.28,SNOW,6);q.cone(0,h-.17,.42,.17,.14,IRON,{n:6}).box(0,h-.44,.42,.2,.03,.2,IRON).glass(0,h-.3,.42,.15,.25,.15,0);for(const a of [-1,1])for(const b of [-1,1])q.box(a*.08,h-.3,.42+b*.08,.015,.26,.015,IRON);q.col(0,0,.12,h).spot(0,.6,4.6,k);return q}
 // Yellow hiking signs on a post: [text, turn] from top to bottom.
 function guide(x,z,list){const q=at(x,z);q.cyl(0,1.45,0,.055,3.1,'#c9ced3',{n:8}).ball(0,3.02,0,.1,.06,.1,SNOW,6);q.col(0,0,.12,3);list.forEach(([t,ry],i)=>board(x+Math.cos(ry)*.55,z-Math.sin(ry)*.55,ry,2.72-i*.36,1.25,.3,[t],'#f5c518','#15181b',{range:lod(140,70)}));return q}
 // Garden fire: basket with logs; the flames move in live().
 const FIRES=[];function fire(x,z){const q=at(x,z);for(let i=0;i<8;i++){const a=i/8*tau;q.rod([Math.cos(a)*.3,.35,Math.sin(a)*.3],[Math.cos(a)*.42,.85,Math.sin(a)*.42],.018,IRON,4)}q.cyl(0,.32,0,.34,.06,IRON).cyl(0,.85,0,.43,.03,IRON,{n:12});for(const a of [0,1.1,2.2])q.rod([Math.cos(a)*.3,.42,Math.sin(a)*.3],[-Math.cos(a)*.26,.72,-Math.sin(a)*.26],.055,'#3a271b',5);for(const a of [0,2.1,4.2])q.rod([Math.cos(a)*.3,.32,Math.sin(a)*.3],[Math.cos(a)*.38,0,Math.sin(a)*.38],.02,IRON,4);q.col(0,0,.45,1).spot(0,0,5,1);
  const g=new T.Group();[[.2,.75,'#ff7a1a'],[.13,.55,'#ffb52e'],[.07,.36,'#fff0a8']].forEach(([r,h,c],i)=>{const m=new T.Mesh(new T.ConeGeometry(r,h,7).translate(0,h/2,0),new T.MeshBasicMaterial({color:lin(c),toneMapped:false}));m.position.set(.05*Math.sin(i*4),.5,.05*Math.cos(i*4));g.add(m)});g.position.set(x,q.y,z);scene.add(g);detailRanges.push([g,lod(260,120)]);FIRES.push(g);return q}
 function flag(x,z,cols,h=7){const q=at(x,z);q.cyl(0,h/2,0,.05,h+.4,'#e8edf1',{r2:.035,n:8}).ball(0,h+.22,0,.08,.08,.08,'#d9b44a',7);q.col(0,0,.14,h);const n=lod(12,6),P=[],C=[];cols.forEach((c,j)=>{const e=lin(c);for(let i=0;i<n;i++){const w=k=>.13*(k/n)*2*Math.sin(k/n*7+x),X=k=>k/n*1.7,y0=h-.1-j*1/cols.length,y1=y0-1/cols.length,d=k=>-.16*(k/n)**2;for(const [k,y] of [[i,y0],[i,y1],[i+1,y0],[i+1,y0],[i,y1],[i+1,y1]]){P.push(X(k),y+d(k),w(k));C.push(e.r,e.g,e.b)}}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();const m=new T.Mesh(g,flagMat());m.position.set(x,q.y,z);m.rotation.y=-.6;m.castShadow=!MOBILE;scene.add(m);detailRanges.push([m,lod(420,200)]);return q}
 let fm=null;const flagMat=()=>fm||(fm=Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8})));
 // Snow groomer, about 9 m long with blade and tiller.
 function groomer(x,z,ry,col='#c5261f'){const q=at(x,z,ry);q.list='paint';for(const s of [-1,1]){q.box(s*1.62,.62,0,1.15,.95,4.6,'#1c2126');for(let i=0;i<lod(17,9);i++)q.box(s*1.62,.62+.52*0,-2.3+i*4.6/lod(16,8),1.3,1.12,.09,'#3a4148');for(let i=0;i<5;i++)q.cyl(s*1.62,.5,-1.75+i*.88,.36,1.2,'#565f68',{k:PI/2,n:lod(14,8)})}
  q.box(0,1.05,-.2,2.2,.8,4.6,col).box(0,1.7,-1.35,2.7,.7,2.2,col).box(0,2.12,-1.35,2.5,.16,2.05,'#22282e').box(0,2.05,.7,2.3,1.45,1.75,'#1d2a36').box(0,2.9,.6,2.42,.18,2.05,col).box(0,3.02,.6,2.2,.1,1.8,SNOW);for(const s of [-1,1])q.box(s*1.14,2.05,.7,.09,1.5,.12,col).box(s*1.14,2.05,1.55,.1,1.5,.1,col).box(s*1.35,2.2,1.65,.16,.42,.09,'#22282e').cyl(s*.8,1.35,2.18,.16,.1,'#fff3cf',{p:PI/2});
  q.box(0,3.12,.95,1.7,.14,.18,'#f0a020').lit(-.6,3.13,1.06,.07,'#ffb642').lit(.6,3.13,1.06,.07,'#ffb642');q.box(0,.72,3.15,4.9,1.05,.14,'#dfa91f',0,.18).box(0,.22,3.28,5,.1,.22,'#8f99a3');for(const s of [-1,1])q.box(s*2.62,.72,3.4,.12,1,.75,'#dfa91f',-s*.5).rod([s*.7,.8,1.9],[s*1.1,.75,3.1],.09,'#30363d');
  q.box(0,.85,-2.7,.4,.3,1.2,'#30363d').cyl(0,.4,-3.35,.32,4.7,'#30363d',{k:PI/2,n:lod(14,8)}).box(0,.72,-3.4,4.8,.12,.8,col).box(0,.12,-3.95,4.8,.05,.7,'#20262b');q.rect(0,0,2.5,3.7,3);return q}
 function car(x,z,ry,k=0){const q=at(x,z,ry),c=pick(['#8d2b26','#2f5d8c','#d8dce0','#39424a','#5a7a4c','#c79a2a'],k);q.list='paint';q.box(0,.62,0,1.75,.55,4,c).box(0,1.12,-.25,1.55,.56,2.1,'#1d2a36').box(0,1.42,-.25,1.5,.1,1.95,c);for(const a of [-1,1])for(const b of [-1.25,1.25])q.cyl(a*.82,.34,b,.34,.22,'#181b1e',{k:PI/2,n:lod(14,8)}).cyl(a*.92,.34,b,.19,.05,'#b9c2c9',{k:PI/2});for(const a of [-1,1])q.box(a*.62,.7,2.01,.34,.16,.04,'#f4f0d8').box(a*.62,.72,-2.01,.3,.16,.04,'#b81f1f');q.list='parts';
  // Parked for a while: a thick cap of snow on roof, bonnet and boot.
  q.ball(0,1.42,-.25,.82,.3,1.08,SNOW,12).ball(0,.88,1.35,.84,.17,.62,SNOW,10).ball(0,.88,-1.65,.82,.16,.36,SNOW,10);q.rect(0,0,.95,2.1,1.5);return q}

 // ---------- the places, one after the other ----------
 function mine(){
  const p=Zirbe.run('Silberstollen'),M=Zirbe.MINE,a0=M.from,a1=M.from+M.len,yaw=a=>Math.atan2(a.dx,a.dz),sp=(s,o)=>Zirbe.spot(p,s,o);
  // Rails run along the left wall from the tip outside through the whole mine.
  {const O=14.1;for(let s=a0-26;s<a1+16;s+=1.3){const a=sp(s,O),b=sp(s+1.3,O);if(solidNear(a.x,a.z,.2)&&(s<a0-4||s>a1+4))continue;const q=at(a.x,a.z,yaw(a)),dy=hAt(b.x,b.z)-q.y;q.box(0,.05,0,1.15,.1,.2,DARK);for(const u of [-.36,.36])q.rod([u,.15,0],[u,.15+dy,1.34],.035,'#6b5b50',4)}}
  const cart=(s,o,full)=>{const a=sp(s,o),q=at(a.x,a.z,yaw(a));q.box(0,.42,0,.8,.1,1.2,IRON).box(0,.8,0,.78,.66,1.15,'#5b4636').box(0,1.12,0,.86,.07,1.24,'#7c6a5c');for(const u of [-1,1]){for(const v of [-.36,.36])q.cyl(u*.38,.28,v,.17,.08,'#3a3f45',{k:PI/2});q.box(u*.41,.8,0,.03,.6,.08,IRON)}if(full)for(let i=0;i<12;i++)q.ball(-.24+.16*(i%4),1.14+.09*(i%3),-.4+.38*(i%3)+.05*Math.sin(i),.13,.11,.13,i%4===1?'#c9d6e2':'#6d6860',5);q.rect(0,0,.45,.65,1.3);return q};
  cart(a0+34,14.1,1);cart(a0+37,14.1,1);cart(a0-15,14.1,0);cart(a1+9,14.1,1);
  // Silver and crystals in the rock, timber, tools and barrels along both walls.
  for(let i=0;i<9;i++){const s=a0+7+i*8,d=i%2?1:-1,a=sp(s,d*16.4),q=at(a.x,a.z,yaw(a)+d*-PI/2);for(let k=0;k<lod(7,4);k++){const h=.35+.75*Math.abs(Math.sin(k*2.3+i));q.add(coneG(5),pick(['#8fd8ff','#c9a6ff','#7fb6ff'],i),M4((k-3)*.2,.05+.05*(k%2),.1*Math.sin(k*4),.11,h,.11,k,.25*Math.sin(k*3),.3*Math.sin(k*5+i)),'lights')}q.ball(0,.1,0,.9,.22,.45,'#6d6860',7)}
  for(const [s,o] of [[a0+3,-15.6],[a0+22,-15.8],[a0+52,-15.7],[a1-6,15.4]]){const a=sp(s,o),q=at(a.x,a.z,yaw(a)+PI/2);for(let i=0;i<3;i++)q.cyl(-.5+i*.62,.45,0,.29,.9,'#7a5133',{n:10}).cyl(-.5+i*.62,.65,0,.3,.05,IRON,{n:10}).cyl(-.5+i*.62,.25,0,.3,.05,IRON,{n:10});q.rod([1.2,0,.1],[1.45,1.1,-.25],.03,PALE).box(1.45,1.1,-.25,.62,.07,.06,'#7e8790',.3).rect(.1,0,.95,.4,1)}
  // Outside: tip, shed and the old winding tower with its wheel.
  {const a=sp(a0-14,25),n=near(a.x,a.z,{edge:5,r:3.6,lift:8,steep:.6},24);if(n){const ry=towards(n[0],n[1],sp(a0-14,0).x,sp(a0-14,0).z),q=at(n[0],n[1],ry),H=10.5;for(const u of [-1,1])for(const v of [-1,1])q.rod([u*2.1,q.ground(u*2.1,v*2.1)-.4,v*2.1],[u*.9,H,v*.9],.19,'#5f4330',7).col(u*2,v*2,.3,8);
    for(let i=0;i<4;i++){const h=1.6+i*2.3,w=2.1-1.2*h/H;for(const v of [-1,1])q.box(0,h,v*w,w*2+.3,.17,.15,WOOD).box(v*w,h,0,.15,.17,w*2+.3,WOOD);if(i<3){const w2=2.1-1.2*(h+2.3)/H;for(const v of [-1,1])q.rod([-w,h,v*w],[w2,h+2.3,v*w2],.06,WOOD).rod([v*w,h,w],[v*w2,h+2.3,-w2],.06,WOOD)}}
    q.box(0,H,0,3.2,.2,3.2,WOOD).box(0,H+2.7,0,3.6,.12,3.4,DARK).box(0,H+2.86,0,3.5,.2,3.3,SNOW);for(const u of [-1,1])for(const v of [-1,1])q.box(u*1.4,H+1.35,v*1.4,.16,2.7,.16,DARK);
    q.add(new T.TorusGeometry(1,.08,6,lod(28,14)),IRON,M4(0,H+1.35,0,1,1,1,PI/2));for(let i=0;i<4;i++)q.rod([0,H+1.35+Math.cos(i*PI/4),Math.sin(i*PI/4)],[0,H+1.35-Math.cos(i*PI/4),-Math.sin(i*PI/4)],.035,IRON,4);q.rod([0,H+1.3,1],[0,.4,1],.025,'#20262b',4)}}
  {const a=sp(a0-34,-26),n=near(a.x,a.z,{edge:4,r:4,lift:8,steep:.55},22);if(n)hayhut(n[0],n[1],towards(n[0],n[1],sp(a0-34,0).x,sp(a0-34,0).z),4)}
  {const a=sp(a0-20,19.6);if(ok(a.x,a.z,{edge:1.5,r:.4})){guide(a.x,a.z,[['Silver mine',yaw(a)+PI/2],['Village',yaw(a)+PI/2]])}}
 }
 function gnomeTrail(){
  const p=Zirbe.run('Wichtelweg'),yaw=a=>Math.atan2(a.dx,a.dz),face=(x,z,s)=>{const a=Zirbe.spot(p,s-3);return towards(x,z,a.x,a.z)};let k=0;
  // Groups at the edge, in turn left and right, every group a little scene.
  for(let s=34,i=0;s<p.L-40;s+=33,i++){const d=i%2?1:-1,n=1+(i*7%3);for(let j=0;j<n;j++){const a=Zirbe.spot(p,s+j*1.15,d*(p.w+2+.55*((j*2+i)%3)));if(!ok(a.x,a.z,{edge:1.3,r:.45,lift:3}))continue;put('gnome'+(k++%4),a.x,a.z,{ry:face(a.x,a.z,s)+.5*Math.sin(k*2.1),s:.95+.35*Math.abs(Math.sin(k*1.7)),sink:.05})}
   if(i%3===1){const a=Zirbe.spot(p,s-2.6,d*(p.w+2.4));if(ok(a.x,a.z,{edge:1.2,r:.5}))toadstool(a.x,a.z,i)}
   const l=Zirbe.spot(p,s+15,-d*(p.w+1.7));if(ok(l.x,l.z,{edge:1,r:.3}))lantern(l.x,l.z,towards(l.x,l.z,...Object.values(Zirbe.spot(p,s+15)).slice(0,2)))}
  // Gnome village between trail and brook: houses in tree stumps and mushrooms, lit windows, a tiny well.
  const cx=-262,cz=356;[[0,0,0],[-6,5,1],[5.5,7,2],[-3,-8,3],[7,-4,4],[-9,-3,0]].forEach(([x,z,q],i)=>{const n=near(cx+x,cz+z,{edge:3,r:1.7,lift:4},6);if(n)mushroomHouse(n[0],n[1],towards(n[0],n[1],-236,346)+.3*Math.sin(i*3),q)});
  for(let i=0;i<9;i++){const a=i*2.4,r=3.4+i*.8,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(ok(x,z,{edge:2,r:.5}))put('gnome'+(k++%4),x,z,{ry:a*3,s:.9+.3*Math.abs(Math.sin(i)),sink:.05})}
  {const n=near(cx+1,cz+3.5,{edge:3,r:1},5);if(n){const q=at(n[0],n[1]);q.cyl(0,.25,0,.5,.7,'#8b857c',{n:11}).cyl(0,.61,0,.36,.03,'#23333f',{n:11});for(const u of [-.45,.45])q.box(u,.95,0,.07,1.1,.07,DARK);for(const s of [-1,1])q.box(0,1.62,s*.25,1.25,.06,.62,WOOD,0,s*.7).box(0,1.69,s*.25,1.2,.09,.58,SNOW,0,s*.7);q.rod([-.45,1.25,0],[.45,1.25,0],.04,PALE).col(0,0,.55,1.2)}}
  // Carved gate at the top.
  const a=Zirbe.spot(p,52),ry=yaw(a),w=p.w+1.2,q=at(a.x,a.z,ry);for(const s of [-1,1]){const g=q.ground(s*w,0);q.cyl(s*w,g+2.6,0,.26,5.6,(x,y,z,ny)=>Math.sin(y*5)>.6?'#8f6440':'#6b4629',{n:10}).cone(s*w,g+5.3,0,.42,1.5,'#c0281f').ball(s*w,g+6.85,0,.14,.14,.14,'#f4efe4').cyl(s*w,g+5.32,0,.44,.16,'#f4efe4').ball(s*w,g+4.8,.22,.1,.1,.1,'#d2694f').cone(s*w,g+4.75,.2,.2,1.1,'#efe6d3',{p:PI});for(const e of [-1,1])q.ball(s*w+e*.1,g+5.02,.24,.035,.045,.03,'#16181b',5);q.col(s*w,0,.36,6)}
  const gl=q.ground(-w,0),gr=q.ground(w,0),top=Math.max(gl,gr)+4.55;q.rod([-w,top,0],[w,top,0],.17,'#7a5133',9).rod([-w,top+.15,0],[w,top+.15,0],.13,SNOW,6);board(a.x,a.z,ry+PI,top-.62,5.4,.95,['Home of the gnomes'],'#5c3a22','#f3e2c4',{range:lod(420,200)});
  for(const u of [-2.3,2.3])q.rod([u,top,0],[u,top-.2,0],.03,IRON)
 }
 function toadstool(x,z,k){const q=at(x,z);[[0,0,.75],[.42,.25,.45],[-.3,.35,.34]].forEach(([u,v,h],i)=>{q.cyl(u,h/2,v,h*.16,h,'#efe5d2',{r2:h*.12}).add(keep('cap',()=>new T.SphereGeometry(1,lod(16,9),lod(7,5),0,TAU,0,PI/2)),(X,Y,Z,ny)=>'#c0281f',M4(u,h*.86,v,h*.52,h*.42,h*.52));for(let j=0;j<7;j++){const a=j*2.4,e=.35+.4*(j%3)/2;q.ball(u+Math.cos(a)*h*.5*Math.sin(e*1.5),h*.86+h*.42*Math.cos(e*1.5),v+Math.sin(a)*h*.5*Math.sin(e*1.5),h*.06,h*.05,h*.06,'#fbf7ee',5)}});q.col(0,0,.35,.9);return q}
 function mushroomHouse(x,z,ry,k){const q=at(x,z,ry),cap=['#c0281f','#b5651d','#c0281f','#7a4a8c','#2f7d46'][k%5],s=1+.18*(k%3);
  if(k%5===1||k%5===4){q.cyl(0,.75*s,0,.95*s,1.9*s,(X,Y,Z,ny)=>ny>.6?'#c9a676':Math.sin(Math.atan2(X-q.x,Z-q.z)*9+Y)>.3?'#5d4433':'#6d5140',{r2:.8*s,n:lod(16,9)});for(let i=0;i<6;i++){const a=i*1.05+.5;q.cone(Math.cos(a)*.85*s,-.05,Math.sin(a)*.85*s,.24,.9,'#5d4433',{p:Math.sin(a)*1.1,k:-Math.cos(a)*1.1})}const n=lod(14,8);q.cone(0,1.6*s,0,1.35*s,1.25*s,cap,{n}).cyl(0,1.6*s,0,1.35*s,.05,'#3f2c1f',{n}).cone(0,1.96*s,0,1.02*s,.97*s,SNOW,{n});for(let i=0;i<n;i++){const a=(i+.5)/n*tau,e=.97+.07*Math.sin(i*5+k);q.ball(Math.sin(a)*e*s,1.97*s,Math.cos(a)*e*s,.27*s,.08*s,.2*s,SNOW,7,a,.75)}}
  else{q.cyl(0,.7*s,0,.72*s,1.6*s,'#efe5d2',{r2:.62*s,n:lod(16,9)}).add(keep('cap',()=>new T.SphereGeometry(1,16,7,0,TAU,0,PI/2)),(X,Y,Z,ny)=>ny>.82?SNOW:cap,M4(0,1.4*s,0,1.45*s,1.05*s,1.45*s)).cyl(0,1.4*s,0,1.44*s,.05,'#e9d9bd',{n:16});for(let j=0;j<9;j++){const a=j*.7,e=.95;q.ball(Math.cos(a)*1.45*s*Math.sin(e+.2*(j%2)),1.4*s+1.05*s*Math.cos(e+.2*(j%2)),Math.sin(a)*1.45*s*Math.sin(e+.2*(j%2)),.13,.1,.13,'#fbf7ee',6)}}
  const r=(k%5===1||k%5===4?.9:.7)*s;q.box(0,.48,r,.56,.96,.1,'#6b3f24').cyl(0,.94,r,.28,.1,'#6b3f24',{p:PI/2}).ball(.17,.5,r+.07,.03,.03,.03,'#d9b44a',5).box(0,.04,r+.3,.7,.08,.5,'#8b857c');for(const d of [-1,1]){const a=d*.95,X=Math.sin(a)*r,Z=Math.cos(a)*r;q.box(X,.95*s,Z,.36,.36,.08,'#5b3a24',a).glass(X*1.03,.95*s,Z*1.03,.26,.26,.08,0,a)}
  q.rod([.5*s,1.8*s,-.3],[.5*s,2.75*s,-.3],.12,'#8b857c',7).ball(.5*s,2.78*s,-.3,.17,.08,.17,SNOW,6);q.col(0,0,1.05*s,2.4*s).spot(0,r+.9,2.6,.7);return q}

 function lake(){
  const L=Zirbe.LAKE,y=L.y-.24,S=lod(1024,512),c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),W=190,px=m=>m*S/W;
  // Ice, painted from above: dark clear ice, cracks, blown snow and the swept rink with its lines.
  {const im=x.createImageData(S,S),D=im.data;for(let j=0,k=0;j<S;j++)for(let i=0;i<S;i++,k+=4){const u=i*W/S,v=j*W/S,a=u*.83+v*.56,b=v*.83-u*.56,deep=noise(u*.045,v*.045+7),fine=noise(u*.6,v*.6),blown=sstep(.12,.5,noise(a*.035,b*.13)+.35*noise(a*.12,b*.5)+.16*noise(u*1.1,v*1.1)),c=1+.13*deep+.035*fine;D[k]=lerp(118*c,238,blown*.86);D[k+1]=lerp(162*c,245,blown*.86);D[k+2]=lerp(184*c,251,blown*.86);D[k+3]=255}x.putImageData(im,0,0)}
  withSeed(9091,()=>{
   x.strokeStyle='#e8f4fa';for(let i=0;i<46;i++){x.globalAlpha=.25+rnd()*.45;x.lineWidth=px(.03+rnd()*.1);let X=rnd()*S,Y=rnd()*S,a=rnd()*TAU;x.beginPath();x.moveTo(X,Y);for(let k=0;k<9;k++){a+=(rnd()-.5)*.9;X+=Math.cos(a)*px(5);Y+=Math.sin(a)*px(5);x.lineTo(X,Y)}x.stroke()}
   x.globalAlpha=1;x.save();x.translate(S/2+px(6),S/2);const rw=px(46),rh=px(24),R=px(7);const rr=()=>{x.beginPath();x.moveTo(-rw/2+R,-rh/2);x.arcTo(rw/2,-rh/2,rw/2,rh/2,R);x.arcTo(rw/2,rh/2,-rw/2,rh/2,R);x.arcTo(-rw/2,rh/2,-rw/2,-rh/2,R);x.arcTo(-rw/2,-rh/2,rw/2,-rh/2,R);x.closePath()};rr();x.fillStyle='#a5c8d8';x.fill();x.lineWidth=px(1.1);x.strokeStyle='#f4f9fd';x.stroke();x.clip();
   x.lineWidth=px(.28);x.strokeStyle='#c43a3a';x.beginPath();x.moveTo(0,-rh);x.lineTo(0,rh);x.stroke();x.beginPath();x.arc(0,0,px(3.6),0,TAU);x.stroke();x.strokeStyle='#2f62b5';for(const d of [-1,1]){x.beginPath();x.moveTo(d*px(7.5),-rh);x.lineTo(d*px(7.5),rh);x.stroke()}
   x.strokeStyle='#eaf5fb';x.lineWidth=px(.05);for(let i=0;i<150;i++){x.globalAlpha=.25+rnd()*.35;x.beginPath();x.arc((rnd()-.5)*rw,(rnd()-.5)*rh,px(2+rnd()*8),rnd()*TAU,rnd()*TAU);x.stroke()}x.restore()});x.globalAlpha=1;
  const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=8;const n=lod(72,36),P=[],U=[],C=[],I=[],R=[0,.4,.75,.93,1];
  R.forEach((q,j)=>{for(let i=0;i<=n;i++){const a=i/n*TAU,[ex,ez]=shoreAt(a,.9),X=lerp(L.x,ex,q),Z=lerp(L.z,ez,q),w=j===4?1.15:1;P.push(X-L.x,j===4?.02:0,Z-L.z);U.push(.5+(X-L.x)/W,.5-(Z-L.z)/W);C.push(w,w,w);if(j&&i<n){const b=j*(n+1)+i,e=b-n-1;I.push(e,b+1,b,e,e+1,b+1)}}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);vilUp(g);
  const ice=new T.Mesh(g,Gloss.finish(new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.24,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),{coat:.55}));ice.position.set(L.x,y,L.z);ice.receiveShadow=true;scene.add(ice);
  // Goals, snow bank round the rink, benches and lanterns.
  for(const d of [-1,1]){const q=at(L.x+6+d*20,L.z,-d*PI/2,{y});q.list='paint';for(const u of [-.92,.92])q.cyl(u,.62,0,.04,1.24,'#c5261f').rod([u,.03,0],[u,.03,-.8],.03,'#c5261f').rod([u,1.22,0],[u,.03,-.8],.02,'#eef2f5');q.rod([-.92,1.24,0],[.92,1.24,0],.04,'#c5261f').rod([-.92,.03,-.8],[.92,.03,-.8],.03,'#c5261f');for(let i=1;i<9;i++)q.rod([-.92+i*.204,1.22,0],[-.92+i*.204,.03,-.8],.008,'#eef2f5',3);for(let i=1;i<5;i++)q.rod([-.92,1.22-i*.24,-.16*i],[.92,1.22-i*.24,-.16*i],.008,'#eef2f5',3);q.col(-.92,-.3,.2,1.2).col(.92,-.3,.2,1.2)}
  for(const [u,v] of [[-22,-15],[8,-15.5],[34,-14],[-20,15],[10,15.5],[34,14]])lantern(L.x+u,L.z+v,v<0?0:PI,{h:2.7,k:1});
  for(const u of [-8,-2,17,23])bench(L.x+u,L.z-14.4,0);
  // Pier with ladder, boathouse on the bank, two boats that wait for summer.
  {const a=-1.25,[x0,z0]=shoreAt(a,4),[x1,z1]=shoreAt(a,-15),ry=towards(x0,z0,x1,z1),len=Math.hypot(x1-x0,z1-z0),q=at(x0,z0,ry,{y:y+.75});for(let i=0;i<len/.32;i++)q.box(0,0,i*.32,2,.07,.27,pick([PALE,'#9a764f','#b38f66'],i));for(let v=1;v<len;v+=3.2)for(const u of [-.95,.95])q.cyl(u,-.2,v,.1,1.9,DARK,{n:7}).ball(u,.78,v,.13,.08,.13,SNOW,6).col(u,v,.16,.8);for(const u of [-.95,.95])q.rod([u,.6,1],[u,.6,len-.4],.03,PALE);q.box(0,.06,1.4,1.7,.05,2.2,SNOW)}
  {const [x0,z0]=shoreAt(-2.55,7),ry=towards(x0,z0,L.x,L.z),q=at(x0,z0,ry),w=6,d=8;for(const s of [-1,1])q.box(s*(w/2-.1),1.7,0,.2,3.4,d,'#7a4a33');q.box(0,1.7,-d/2+.1,w,3.4,.2,'#7a4a33').box(0,2.9,d/2-.1,w,1,.2,'#7a4a33').box(-w/2+.5,1.4,d/2-.1,1,2.8,.2,'#7a4a33').box(w/2-.5,1.4,d/2-.1,1,2.8,.2,'#7a4a33').box(0,.05,0,w+.5,.7,d+.4,'#8a857d').box(0,.42,0,w-.4,.04,d-.4,'#3a2a20');for(const s of [-1,1])q.box(s*2.05,1.45,d/2+.75,.1,2.6,1.6,'#efe6d6',s*.5);
   for(let i=0;i<lod(14,7);i++)for(const s of [-1,1])q.box(s*(w/2+.02),1.7,-d/2+.3+i*(d-.5)/lod(13,6),.05,3.4,.06,'#62392a');const G=[];Houses.roof(G,G,3.4,w+1.5,d+1.5,2.2,{wall:w,deep:d,col:'#7a4a33',seed:3});for(const [g2,c2,m] of G)q.add(g2,c2,m||M4(0,0,0));q.glass(-w/2-.02,2,0,.06,1,1.2,0).glass(w/2+.02,2,0,.06,1,1.2,0).rect(0,0,w/2,d/2,6).spot(0,d/2+2,4,.7);board(...q.at(0,d/2+.03),ry,3.15,3,.55,['BOATHOUSE'],'#efe6d6','#3a2a20',{y:q.y,both:false});
   const boat=(u,v,r,c)=>{const [X,Z]=q.at(u,v),b=at(X,Z,ry+r);b.ball(0,.12,0,.72,.52,2,(a,e,f,ny)=>ny>.55?SNOW:c,14).box(0,.6,0,.07,.12,3.3,DARK).rect(0,0,.7,1.8,.7)};boat(-5.2,1,.25,'#2f6db3');boat(-7.2,.2,.1,'#b5382c')}
  // Ice fishing: hole, stool, rod and a little tent.
  {const q=at(L.x-52,L.z+16,1,{y});q.cyl(0,.03,0,.42,.05,'#16303f',{n:14}).ball(.75,.1,.1,.3,.16,.26,SNOW).cyl(0,.25,1.2,.22,.5,'#c5861f',{n:9});person(q,0,1.25,5,{pose:'sit',ry:PI,h:.02});q.rod([.2,.75,.85],[.05,.55,0],.012,PALE,4).col(0,1.25,.4,1.2);const t=at(L.x-57,L.z+21,2.2,{y});t.cone(0,0,0,1.7,2.3,'#e8542c',{n:4,turn:PI/4}).box(0,.75,1.02,.75,1.4,.05,'#3a1c12',0,-.42).col(0,0,1.4,2)}
  guide(...shoreAt(-1.62,8.5),[['Zirbensee',0],['Boathouse',PI]]);
  // Skaters: moved in live().
  const col=[0,3,5,8,10];col.slice(0,lod(5,3)).forEach((k,i)=>{const m=new T.Mesh(mergeGeos(person(null,0,0,k,{pose:'skate'})),Houses.mat);m.castShadow=!MOBILE;m.scale.setScalar(i===3?.72:1);scene.add(m);SKATE.push({m,r:[8.5,6,9.5,7,4.5][i],w:[.5,-.42,.36,.62,.8][i],f:i*1.7,e:[1.9,2.3,1.8,1.6,1.2][i]})})
 }
 const SKATE=[];
 function brook(){
  // Dark water between shelves of ice; opaque, it lies in the bed cut by carve().
  const P=[],C=[],I=[],col=(a)=>lin(a),W=col('#2f5a68'),E=col('#dcecf4'),F=col('#8fb9c8');
  for(const b of Zirbe.BROOK){const S=Zirbe.smooth(b,1.2),base=P.length/3;S.forEach(([x,z],i)=>{const a=S[Math.max(0,i-1)],q=S[Math.min(S.length-1,i+1)],l=Math.hypot(q[0]-a[0],q[1]-a[1])||1,nx=-(q[1]-a[1])/l,nz=(q[0]-a[0])/l,y=gridH(x,z)+.34,w=1.15+.45*noise(i*.13,4),o=noise(i*.09,8);
    for(const [d,k] of [[-w-.8,0],[-w*.62,1],[0,2],[w*.62,1],[w+.8,0]]){P.push(x+nx*d,y+(k?0:.07),z+nz*d);const c=k===0?E:k===1?(o>.1?F:W):(o>.38?F:noise(i*.7,d)>.35?F:W);C.push(c.r,c.g,c.b)}if(i)for(let j=0;j<4;j++){const r=base+i*5+j,s=r-5;I.push(s,r,s+1,s+1,r,r+1)}})}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);vilUp(g);const m=new T.Mesh(g,Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.16,side:T.DoubleSide}),{coat:.75}));m.receiveShadow=true;scene.add(m);
  // Footbridges: one to the gnome village, one where the lake path crosses.
  for(const [x,z,ry] of [[-297,304,1.35],[-247,408,1.5],[-262,556,1]]){const q=at(x,z,ry,{y:Math.max(...[-3.6,3.6].map(v=>hAt(...spin(x,z,ry,0,v))))+.12}),n=lod(22,12);for(let i=0;i<n;i++){const t=i/(n-1)-.5;q.box(0,.55*(1-4*t*t),t*8,1.7,.08,8/n*.9,pick([PALE,'#96724b'],i),0,t*.55)}for(const u of [-.85,.85])for(let i=0;i<5;i++){const t=i/4-.5,h=.55*(1-4*t*t);q.box(u,h+.45,t*7.6,.08,1,.08,DARK);if(i){const s=(i-1)/4-.5,e=.55*(1-4*s*s);q.rod([u,e+.92,s*7.6],[u,h+.92,t*7.6],.035,WOOD).rod([u,e+.97,s*7.6],[u,h+.97,t*7.6],.03,SNOW)}}q.rect(-.85,0,.1,3.9,1.4).rect(.85,0,.1,3.9,1.4)}
 }
 function alp(){
  const [hx,hz,w,d,,rot]=Zirbe.LODGES[0],h=at(hx,hz,rot),front=d/2;
  // Sun terrace: boards from the door to where the slope falls away, there on a wall of field stones with a railing.
  const top=.14,W=17.4,v0=front+.75,v1=front+9.4,edge=front+5.2,deep=1.2-Math.min(...[-1,-.5,0,.5,1].map(a=>h.ground(a*W/2,v1)));
  for(let i=0;i<29;i++)h.box(-W/2+(i+.5)*W/29,top-.05,(v0+v1)/2,W/29*.93,.1,v1-v0,pick([PALE,'#9a764f','#b38f66','#a27d55'],i*3));
  h.box(0,-deep/2,(edge+v1)/2,W-.3,deep,v1-edge-.3,'#8b857c');for(let r=0;r*.52<deep;r++)for(let i=0;i<lod(17,9);i++){const w=W/lod(17,9),u=-W/2+(i+.5+.5*(r%2)-.25)*w;h.box(u,-.42-r*.52,v1-.1,w*.94,.47,.22,pick(['#8b857c','#99928a','#7c766e','#a29b91'],i*5+r*3))}
  h.box(0,-.02,v1+.02,W+.1,.24,.16,DARK);for(const s of [-1,1])h.box(s*W/2,-.02,(edge+v1)/2,.16,.24,v1-edge,DARK);
  for(let i=0;i<=8;i++)h.box(-W/2+i*W/8,top+.5,v1-.08,.13,1.05,.13,DARK).ball(-W/2+i*W/8,top+1.06,v1-.08,.11,.06,.11,SNOW,6);for(const e of [.36,.68,1])h.rod([-W/2,top+e,v1-.08],[W/2,top+e,v1-.08],.045,WOOD,6);for(const s of [-1,1]){for(const v of [edge,(edge+v1)/2])h.box(s*W/2,top+.5,v,.13,1.05,.13,DARK);for(const e of [.36,.68,1])h.rod([s*W/2,top+e,edge],[s*W/2,top+e,v1-.08],.045,WOOD,6)}
  for(let i=0;i<8;i++){const u=-W/2+(i+.5)*W/8;h.box(u,top+.78,v1+.12,1.5,.2,.24,'#5b3a24');for(let j=0;j<5;j++)h.ball(u-.6+j*.3,top+.93,v1+.12,.17,.12,.14,j%2?'#2b5b43':pick(['#c5261f','#e8edf1'],i+j),6)}
  board(...h.at(0,v1+.14),rot,-1.25,5.6,.95,['ZIRBENALM'],'#5b3a24','#f3e2c4',{y:h.y,both:false,range:lod(500,240)});h.rect(0,(edge+v1)/2+.3,W/2,(v1-edge)/2-.3,1.2);
  // Tables with parasols, deckchairs in the sun, guests, skis in the racks.
  [[-6.4,front+7.3],[-2.1,front+7.1],[2.2,front+7.3],[6.4,front+7.1]].forEach(([u,v],i)=>{const [x,z]=h.at(u,v),q=at(x,z,rot+.12*Math.sin(i*4),{y:h.y+top});q.box(0,.76,0,2,.08,.85,PALE).box(0,.82,.02,1.9,.02,.75,'#c9a676');for(const s of [-1,1]){q.box(0,.46,s*.8,2,.07,.32,PALE);for(const e of [-.75,.75])q.box(e,.23,s*.8,.08,.5,.28,DARK).box(e,.4,s*.2,.08,.8,.08,DARK)}
   q.cyl(0,1.35,0,.035,2.7,'#e9edf1');const n=lod(16,8);for(let k=0;k<n;k++){const a=k/n*tau,b=(k+1)/n*tau,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,.5,0,Math.sin(a)*1.6,0,Math.cos(a)*1.6,Math.sin(b)*1.6,0,Math.cos(b)*1.6,0,.5,0,Math.sin(b)*1.6,0,Math.cos(b)*1.6,Math.sin(a)*1.6,0,Math.cos(a)*1.6],3));g.computeVertexNormals();q.add(g,k>>1&1?'#c5261f':'#f7f1e4',M4(0,2.3,0))}
   for(let k=0;k<3;k++)q.cyl(-.6+k*.55,.9,.15*(k%2?1:-1),.05,.14,pick(['#e9b64a','#8a4a2c','#f2e6cf'],k+i));if(i<4){person(q,-.45,.8,i*3+1,{pose:'sit',ry:PI,h:.001});person(q,.5,-.8,i*5+2,{pose:'sit',h:.001})}});
  for(let i=0;i<5;i++){const [x,z]=h.at(i<2?-7.6+i*1.5:3.2+i*1.45,front+2.5),q=at(x,z,rot,{y:h.y+top}),c=pick(['#2f6db3','#c5261f','#e0a21e'],i);for(const s of [-1,1])q.rod([s*.32,.1,.7],[s*.32,1.05,-.6],.03,PALE).rod([s*.32,.1,-.5],[s*.32,.6,.35],.03,PALE);q.box(0,.35,.3,.56,.03,.85,c,0,.12).box(0,.72,-.32,.56,.03,.85,c,0,.95);if(i%2)person(q,0,.05,i*7,{pose:'sit',h:-.08});q.col(0,0,.5,.8)}
  for(const [u,v] of [[9.5,front+2.5],[-10,front+2.5]]){const [x,z]=h.at(u,v);if(ok(x,z,{edge:3,r:1.2}))rack(x,z,rot)}
  {const [x,z]=h.at(10,front+9);if(ok(x,z,{edge:2,r:.5}))flag(x,z,['#c5261f','#f7f7f7','#c5261f'],8)}
  {const [x,z]=h.at(-10.5,front+8);if(ok(x,z,{edge:2,r:1}))fire(x,z)}
  // Trough made from a trunk, with a spout and ice.
  {const n=near(...h.at(11,-2),{edge:4,r:1.6},12);if(n){const q=at(n[0],n[1],rot+.6);q.cyl(0,.4,0,.42,3,(X,Y,Z,ny)=>ny>.6?'#a7cfe0':'#6d4a30',{k:PI/2,n:12}).box(0,.75,0,2.6,.06,.5,'#b9dceb').cyl(-1.5,.9,0,.12,1.9,'#6d4a30').rod([-1.5,1.35,0],[-.95,1.25,0],.05,PALE).add(cylG(.2,1,6),'#d6edf6',M4(-.97,1,0,.07,.5,.07,0,PI)).ball(-1.5,1.88,0,.17,.09,.17,SNOW);for(const u of [-1,1])q.box(u,.08,0,.3,.3,.9,DARK);q.rect(0,0,1.6,.5,1)}}
  fence([[446,92],[462,86],[478,82],[494,80],[512,72],[526,60],[536,44]],{rails:3});fence([[456,20],[446,34],[440,52],[438,70]],{rails:3});
  for(const [x,z,k] of [[456,56,1],[474,8,3]]){const n=near(x,z,{edge:4,r:3.2,lift:7},14);if(n)hayhut(n[0],n[1],2.4+k,k)}
  {const n=near(530,20,{edge:3,r:2},14);if(n)logs(n[0],n[1],.4,4,3.4)}
  {const n=near(478,44,{edge:3,r:1},12);if(n)snowman(n[0],n[1],rot,3)}
  {const n=near(470,-14,{edge:2,r:.6},14);if(n)guide(n[0],n[1],[['Zirbenalm',-.4],['Village',2.6],['Falkenschanze',2.9]])}
  // Kesselhütte
  {const [x,z,,dd,,r]=Zirbe.LODGES[1],k=at(x,z,r);for(const [u,v,f] of [[-4,dd/2+5,()=>0],[4,dd/2+4.5,()=>1]]){const [X,Z]=k.at(u,v);if(!ok(X,Z,{edge:2,r:1.2,lift:4}))continue;if(f())rack(X,Z,r);else bench(X,Z,r)}const n=near(...k.at(-9,1),{edge:2.5,r:1.4,lift:4},10);if(n)logs(n[0],n[1],r,4,3)}
 }
 function rack(x,z,ry,n=7){const q=at(x,z,ry);for(const u of [-1.3,1.3])q.box(u,.55,0,.1,1.3,.1,DARK).box(u,.06,0,.12,.12,1,DARK);for(const h of [.55,1.05])q.box(0,h,0,2.9,.08,.08,WOOD);for(let i=0;i<n;i++){const c=pick(COAT,i*3+Math.round(x));for(const e of [0,.1])q.box(-1.15+i*.37+e,.9,.13,.08,1.75,.03,c,0,-.1);q.rod([-1+i*.37,.05,.35],[-1+i*.37,1.2,.12],.012,'#c9ced3',4)}q.rect(0,.05,1.45,.35,1.5);return q}
 function jump(){
  const side=(u,d)=>[hill.x+u,hill.z+d];
  // Judges' tower: five boxes above each other, one for every judge.
  {const n=near(...side(30,84),{edge:4,r:4,lift:7,steep:.9},22);if(n){const ry=towards(n[0],n[1],...side(0,92)),q=at(n[0],n[1],ry),low=Math.min(...[-1,1].flatMap(a=>[-1,1].map(b=>q.ground(a*2.6,b*2))));q.box(0,low/2+.4,0,5.4,1.6-low,4.2,'#87817a');for(let i=0;i<5;i++){const h=1.2+i*2.15,o=.35*i;q.box(0,h+1,o/2,5,2.05,3.9+o,i%2?'#7a5133':'#86603d').box(0,h+2.06,o/2,5.2,.12,4.1+o,DARK).glass(0,h+1.15,3.9/2+o+.02,4.3,1.15,.06,i<3?0:1);for(const u of [-2.2,-.75,.75,2.2])q.box(u,h+1.15,3.9/2+o+.05,.12,1.3,.08,'#efe6d6')}
    q.box(0,12.15,.9,5.9,.2,6.4,DARK).box(0,12.35,.9,5.7,.26,6.2,SNOW).rect(0,.4,2.6,2.6,13);board(...q.at(0,3.8),ry,11.55,4.6,.7,['FALKENSCHANZE · K 120'],'#c5261f','#ffffff',{y:q.y,both:false,range:lod(700,350)})}}
  // Trainers' stand beside the take-off.
  {const x=hill.x-17,z=hill.z-4;if(EDGE[vIdx(x,z)]>-2){const q=at(x,z,PI/2);for(let i=0;i<3;i++)q.box(0,.8+i*.7,-i*1.3,5,.12,1.25,PALE).box(0,.35+i*.7,-i*1.3-.5,5,.9,.1,WOOD);for(const u of [-2.4,2.4])for(let i=0;i<3;i++)q.rod([u,q.ground(u,-i*1.3)-.3,-i*1.3],[u,1.7+i*.7,-i*1.3],.07,DARK);q.box(0,1.75,.6,5,.08,.08,WOOD);for(let i=0;i<4;i++)person(q,-1.7+i*1.1,-1.3*(i%3),i*5+1,{h:.86+.7*(i%3),pose:i===2?'wave':'stand'});q.rect(0,-1.2,2.6,2.1,3)}}
  // Stands at the outrun with the fans.
  for(const s of [-1,1])for(let j=0;j<2;j++){const x=hill.x+s*30,z=hill.z+236+j*13,n=near(x,z,{edge:3,r:3.4,lift:7},16);if(!n)continue;const q=at(n[0],n[1],-s*PI/2),low=Math.min(q.ground(-4,-3.4),q.ground(4,-3.4),0);for(let i=0;i<5;i++)q.box(0,.45+i*.45,-i*.8,9,.09,.75,PALE).box(0,.25+i*.45,-i*.8-.36,9,.36,.06,WOOD).box(0,.51+i*.45,-i*.8-.2,8.8,.05,.3,SNOW);for(const u of [-4.3,0,4.3])q.rod([u,low-.2,-3.4],[u,2.5,-3.4],.08,DARK).rod([u,low-.2,-1.4],[u,1.2,-1.4],.07,DARK);q.box(0,3,-3.6,9,.08,.08,WOOD);for(const u of [-4.4,-1.5,1.5,4.4])q.box(u,2.7,-3.6,.08,.8,.08,WOOD);
   for(let i=0;i<lod(9,4);i++)person(q,-3.9+i*.97+.2*Math.sin(i*9),-((i*7)%5)*.8+.05,i*3+j*5+s,{h:.5+((i*7)%5)*.45,pose:['cheer','stand','wave','cheer'][(i+j)%4]});q.rect(0,-1.6,4.6,2.1,2.6)}
  for(const s of [-1,1])for(let i=0;i<5;i++){const x=hill.x+s*25,z=hill.z+206+i*12;if(ok(x,z,{edge:1,r:.4,lift:5}))flag(x,z,pick([['#c5261f','#f7f7f7'],['#2f6db3','#f0c22e'],['#1f7d46','#f7f7f7','#c5261f'],['#20262c','#e0a21e']],i+(s>0)),6)}
 }
 function park(){
  const p=Zirbe.run('Zirbenpark'),a=Zirbe.spot(p,36),ry=Math.atan2(a.dx,a.dz),w=p.w+1.4,q=at(a.x,a.z,ry);
  // Gate of two leaning trunks with a painted beam.
  for(const s of [-1,1]){const g=q.ground(s*w,0);q.rod([s*w,g-.4,0],[s*(w-1.2),g+8.4,0],.34,'#6b4629',10).rod([s*(w-2.6),g+7.2,0],[s*(w-.35),g+4.2,0],.15,WOOD).col(s*w,0,.5,7)}const top=Math.max(q.ground(-w,0),q.ground(w,0))+7.3;q.rod([-w+.4,top,0],[w-.4,top,0],.26,'#6b4629',10).rod([-w+.4,top+.24,0],[w-.4,top+.24,0],.2,SNOW,7);board(a.x,a.z,ry+PI,top-1.05,8.6,1.5,['ZIRBENPARK'],'#e84393','#ffffff',{range:lod(600,280)});for(const u of [-4,4])q.rod([u,top,0],[u,top-.35,0],.04,IRON);
  // Lounge half way down: pallets, beanbags, fire, music hut.
  const b=Zirbe.spot(p,205,-p.w-9),n=near(b.x,b.z,{edge:3,r:4,lift:6},20);if(n){const r=towards(n[0],n[1],...Object.values(Zirbe.spot(p,205)).slice(0,2)),h=at(n[0],n[1],r);h.box(0,1.35,-3,4.2,2.7,2.4,'#2c3a48').box(0,1.75,-1.76,3,1.05,.08,'#16202a').box(0,1.15,-1.5,3.4,.09,.7,PALE).box(0,2.8,-2.9,4.8,.14,3.1,'#e84393',0,.05).box(0,2.95,-2.9,4.6,.18,2.9,SNOW,0,.05);for(const s of [-1,1]){h.box(s*2.7,1.05,-2.1,1,2,.9,'#15181b');for(const y of [.55,1.35])h.cyl(s*2.7,y,-1.64,.33,.06,'#3a4148',{p:PI/2,n:14}).cyl(s*2.7,y,-1.6,.13,.06,'#e84393',{p:PI/2,n:10})}h.rect(0,-2.9,2.2,1.3,3);person(h,0,-2.2,4,{pose:'cheer',h:.3});
   for(let i=0;i<4;i++){const u=-3+i*1.9,v=1.6+.6*Math.sin(i*4),c=pick(COAT,i*3+2);h.ball(u,.28,v,.52,.34,.5,c,10).ball(u,.55,v-.28,.46,.4,.26,c,10);if(i%2===0)person(h,u,v,i*5+6,{pose:'sit',ry:PI,h:.05,s:.95});h.col(u,v,.5,.8)}const [fx,fz]=h.at(3.9,.6);if(ok(fx,fz,{edge:2,r:.6}))fire(fx,fz)}
  for(let s=70,i=0;s<p.L-40;s+=62,i++)for(const d of [-1,1]){const f=Zirbe.spot(p,s,d*(p.w+2.6));if(ok(f.x,f.z,{edge:1.2,r:.3,lift:4}))flag(f.x,f.z,pick([['#e84393'],['#20a4a8'],['#f0c22e']],i+(d>0)),4.2)}
  // Children's slope on the Almwiese: rainbow arches and painted animals beside the little waves.
  const m=Zirbe.run('Almwiese');[1652,1681,1710].forEach((s,i)=>{const e=Zirbe.spot(m,s,-m.w-4.2),r=Math.atan2(e.dx,e.dz),k=at(e.x,e.z,r,{y:hAt(e.x,e.z)});k.list='paint';const cols=['#d63a3a','#f0a020','#f2d22e','#1f9d55','#2f80ff'],N=lod(16,9);cols.forEach((c,j)=>{for(let t=0;t<N;t++){const A=t/N*PI,Z=(t+1)/N*PI,R=2.9-j*.17;k.rod([Math.cos(A)*R,Math.sin(A)*R*.95+.2,0],[Math.cos(Z)*R,Math.sin(Z)*R*.95+.2,0],.1,c,6)}});for(const d of [-1,1])k.box(d*2.55,.05,0,.95,.6,.5,'#f4f7fa').col(d*2.75,0,.35,2.6)});
  for(const [s,o,c,e] of [[1640,-27.5,'#f0a020',0],[1668,-27.5,'#3a4148',1],[1696,-27.5,'#8a5a34',0]]){const z=Zirbe.spot(m,s,o),k=at(z.x,z.z,Math.atan2(-z.dx,-z.dz));k.list='paint';k.ball(0,.6,0,.45,.62,.38,c,12).ball(0,.55,.16,.32,.45,.28,'#f7f3ea',12).ball(0,1.35,.02,.36,.34,.33,c,12);for(const d of [-1,1])k.ball(d*.13,1.42,.3,.05,.06,.03,'#15181b',6).ball(d*.27,1.66,0,.12,e?.08:.14,.07,c,8).ball(d*.46,.75,.08,.12,.32,.14,c,8).ball(d*.2,.1,.2,.17,.12,.26,'#f0a020',8);k.cone(0,1.28,.3,.09,.2,'#f0a020',{p:PI/2}).col(0,0,.45,1.6)}
 }
 function village(){
  let k=0;const homes=VIL.plan.homes;
  // Every house gets its own things: garden fence at the back, bench, sledges, firs with lights, snowmen, wood.
  homes.forEach((h,i)=>{const q=at(h.x,h.z,h.rot),r=j=>{const s=Math.sin(i*12.99+j*78.2)*43758.5;return s-Math.floor(s)},w=h.w/2,d=h.d/2,free=(u,v,o)=>{const [x,z]=q.at(u,v);return ok(x,z,{edge:3,road:.9,r:.4,lift:3,...o})&&[x,z]};
   if(r(1)<.62){const b=3.6+r(2)*2.2;fence([[-w-.9,-d+1],[-w-.9,-d-b],[0,-d-b],[w+.9,-d-b],[w+.9,-d+1]].map(([u,v])=>q.at(u,v)),{rails:2,h:.85,col:pick([PALE,'#efe9dd','#8a6a48'],i)})}
   {const s=r(3)<.5?-1:1,p=free(s*(w+1),d*.2,{r:.5});if(p&&r(4)<.55){bench(p[0],p[1],h.rot+s*PI/2)}}
   {const p=free((r(5)-.5)*w*1.5,-d-2.4,{r:.7});if(p&&r(6)<.42)snowman(p[0],p[1],h.rot+PI+.6*(r(7)-.5),i)}
   {const p=free(-w-2.2-r(8),d-.2,{r:1.1});if(p&&r(9)<.6)litFir(p[0],p[1],2.3+1.5*r(10),i)}
   {const p=free(w+1.6,-d*.6,{r:.5});if(p&&r(11)<.45){sledge(p[0],p[1],h.rot+r(12)*2);if(r(13)<.5)sledge(p[0]+.7,p[1]+.3,h.rot+1+r(14))}}
   {const p=free(w+2.4,d+.4,{r:.3,road:.4});if(p&&r(15)<.6){const b=at(p[0],p[1],h.rot);b.box(0,.55,0,.07,1.1,.07,DARK).box(0,1.2,0,.26,.3,.4,pick(['#c5261f','#2f6db3','#d9a520'],i)).box(0,1.38,0,.3,.07,.44,SNOW).col(0,0,.15,1.3)}}
   {const p=free(-w-1.3,-d-1.6,{r:1.3});if(p&&r(16)<.3)logs(p[0],p[1],h.rot+PI/2,3,2.2)}
   for(let j=0;j<5;j++){const p=free((r(20+j)*2-1)*(w+2),-d-1.2-r(30+j)*3.4,{r:.3});if(p)put(pick(['shrub','hips','stalks','latsche'],Math.floor(r(40+j)*4)),p[0],p[1],{ry:r(50+j)*6,s:.6+.4*r(60+j)})}});
  // Maypole with wreath and guild signs, village fountain, sleigh with two horses.
  {const n=near(74,985,{edge:4,road:1,r:1.5},22);if(n){const q=at(n[0],n[1]),H=17;q.cyl(0,H/2,0,.19,H,(X,Y,Z)=>Math.sin(Math.atan2(X-q.x,Z-q.z)+Y*2.2)>0?'#f4f1ea':'#2f6db3',{r2:.11,n:lod(14,8)}).cyl(0,.35,0,.6,.9,'#8b857c',{n:10});for(const [h,R] of [[12.6,1.35],[9.6,1.75]]){q.add(new T.TorusGeometry(1,.13,6,lod(26,14)),needles,M4(0,h,0,R,R,R,0,PI/2));for(let i=0;i<4;i++){const a=i*PI/2;q.rod([0,h+1,0],[Math.cos(a)*R,h,Math.sin(a)*R],.02,IRON,3).box(Math.cos(a)*R,h-.45,Math.sin(a)*R,.34,.6,.05,pick(['#c5261f','#f0c22e','#1f7d46','#f4f1ea'],i),-a)}}for(let i=0;i<4;i++){const h=5+i*1.1,s=i%2?1:-1;q.box(s*.75,h,0,1.2,.75,.06,pick(['#c5261f','#f0c22e','#2f6db3','#1f7d46'],i)).box(s*.75,h,.04,.8,.4,.03,'#f7f1e4').rod([0,h+.42,0],[s*1.35,h+.42,0],.03,IRON)}q.add(coneG(9),needles,M4(0,H-.4,0,.9,2.4,.9)).col(0,0,.6,16)}}
  {const n=near(2,984,{edge:4,road:1,r:2},18);if(n){const q=at(n[0],n[1]);q.cyl(0,.35,0,1.55,.9,'#a59c8e',{n:8}).cyl(0,.76,0,1.35,.08,'#b9dceb',{n:8}).cyl(0,1.2,0,.3,1.9,'#8b857c',{n:8}).ball(0,2.35,0,.36,.36,.36,'#a59c8e').ball(0,2.62,0,.3,.13,.3,SNOW);for(let i=0;i<4;i++){const a=i*PI/2;q.rod([Math.cos(a)*.3,1.8,Math.sin(a)*.3],[Math.cos(a)*.65,1.72,Math.sin(a)*.65],.04,IRON).add(cylG(.15,1,6),'#d6edf6',M4(Math.cos(a)*.64,1.3,Math.sin(a)*.64,.07,.8,.07,0,PI))}for(let i=0;i<8;i++){const a=(i+.5)/8*tau;q.ball(Math.cos(a)*1.42,.84,Math.sin(a)*1.42,.36,.1,.24,SNOW,8,-a)}q.col(0,0,1.6,2.5)}}
  {const n=near(96,957,{edge:4,road:.6,r:2.6},20);if(n){const ry=1.62,q=at(n[0],n[1],ry);for(const s of [-1,1])q.rod([s*.55,.06,-1.3],[s*.55,.06,1],.045,'#6b3420').rod([s*.55,.06,1],[s*.5,.75,1.6],.045,'#6b3420').rod([s*.5,.1,-.8],[s*.42,.5,-.8],.035,IRON).rod([s*.5,.1,.6],[s*.42,.5,.6],.035,IRON);q.box(0,.62,-.1,1.05,.16,2.1,'#a32a22').box(0,1.05,-1.1,1.05,.95,.14,'#a32a22',0,-.18).box(0,.95,.85,1.05,.55,.1,'#a32a22',0,.3).box(0,.85,-.65,.95,.2,.6,'#d9c08a').box(0,.98,-.35,1,.12,.8,'#7a4a33');person(q,-.25,-.55,2,{pose:'sit',h:.42});person(q,.27,-.55,7,{pose:'sit',h:.42});for(const s of [-1,1]){q.rod([s*.18,.6,1],[s*.4,.95,2.6],.03,PALE);beast(...q.at(s*.62,3.4),ry,'horse')}q.rect(0,0,.7,1.6,1.4)}}
  // Garlands with stars across the main street.
  {const S=vilLine(Zirbe.ROADS[0][0]);for(const f of [.2,.33,.5,.66,.8]){const i=Math.round(S.length*f),a=S[i-2],b=S[i+2],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,p=S[i],E=[-1,1].map(s=>[p[0]+nx*s*5.4,p[1]+nz*s*5.4]);if(E.some(e=>roadInfo(...e).e<.5||solidNear(e[0],e[1],.4)))continue;const q=at(p[0],p[1]),h=s=>hAt(...E[s])-q.y+6.4;
    E.forEach((e,s)=>{q.cyl(e[0]-p[0],h(s)/2-.1,e[1]-p[1],.07,h(s)+.2,IRON,{n:7});addCol(e[0],e[1],.2,q.y+6)});const n=lod(22,12);let last=null;for(let j=0;j<=n;j++){const t=j/n,c=[lerp(E[0][0],E[1][0],t)-p[0],lerp(h(0),h(1),t)-1.15*4*t*(1-t),lerp(E[0][1],E[1][1],t)-p[1]];if(last)q.rod(last,c,.05,'#234a33',5);last=c;q.lit(c[0],c[1]-.12,c[2],.06,j%2?'#ffd27a':'#fff1c9')}
    for(let j=0;j<5;j++){const A=j/5*tau,t=[0,h(0)*.5+h(1)*.5-1.75,0];q.add(B,'#ffdf7a',M4(t[0]+nx*Math.sin(A)*.22,t[1]+Math.cos(A)*.22,t[2]+nz*Math.sin(A)*.22,.13,.42,.05,Math.atan2(-nz,nx),0,-A),'lights')}}}
  // Bus stop with the village bus, cars under snow, town signs.
  {const n=near(214,952,{edge:4,road:.4,r:1.4},14);if(n){const q=at(n[0],n[1],PI+.18);q.box(0,1.2,-.8,3.2,2.4,.1,WOOD).box(-1.55,1.2,-.1,.1,2.4,1.4,WOOD).box(1.55,1.2,-.1,.1,2.4,1.4,WOOD).box(0,2.45,0,3.7,.12,2.2,DARK).box(0,2.6,0,3.6,.2,2.1,SNOW).box(0,.5,-.5,2.8,.08,.45,PALE);person(q,-.7,-.45,9,{pose:'sit',h:.05});person(q,.6,.1,4);q.rect(0,-.6,1.7,.5,2.5);board(...q.at(0,1.02),q.ry,2.34,2.4,.4,['BUS · ZIRBENTAL'],'#1f7d46','#ffffff',{y:q.y,both:false})}}
  {const n=near(70,1172,{edge:4,road:.5,r:3},20);if(n){const q=at(n[0],n[1],1.4);q.list='paint';q.box(0,1.75,0,2.4,2.5,8,'#e0a21e').box(0,2.1,.1,2.46,1,7.4,'#1d2a36').box(0,.9,0,2.46,.35,8.05,'#f7f3ea').box(0,2.05,4,2.1,1.2,.06,'#1d2a36').box(0,3.08,0,2.3,.16,7.8,SNOW);for(const s of [-1,1]){for(const v of [-2.5,2.5])q.cyl(s*1.1,.45,v,.45,.3,'#181b1e',{k:PI/2,n:16});for(let i=0;i<5;i++)q.box(s*1.23,2.1,-3+i*1.5,.05,1.05,.12,'#e0a21e');q.box(s*.85,1,4.03,.36,.22,.05,'#fff3cf')}q.rect(0,0,1.25,4,3)}}
  for(const [x,z,r] of [[92,1150,.3],[97,1163,1.9],[62,1150,2.9],[150,1026,.2],[107,984,1.6],[-130,1018,1.5],[262,942,1.4],[-176,1012,.1],[330,886,1.2]]){const n=near(x,z,{edge:4,road:.5,r:2.2},16);if(n)car(n[0],n[1],r,k++)}
  for(const [x,z,ry] of [[-206,1006,-PI/2+.2],[336,918,PI/2+.5]]){const n=near(x,z,{edge:3,road:.6,r:.8},14);if(n){const q=at(n[0],n[1],ry);for(const u of [-1.5,1.5])q.box(u,1.1,0,.16,2.6,.16,DARK).col(u,0,.2,2.4);for(const s of [-1,1])q.box(s*.9,2.62,0,1.95,.09,.6,WOOD,0,0,-s*.18).box(s*.9,2.71,0,1.9,.11,.55,SNOW,0,0,-s*.18);board(n[0],n[1],ry,1.65,2.9,1.1,['ZIRBENTAL','Grüß Gott'],'#f7f3ea','#1f5a3a')}}
  // People on their way, talking at the square, a snowball fight.
  const folk=[[30,979,.4],[31.6,980.4,3.6],[52,983,1],[-20,972,1.4],[110,979,2],[112,980.5,5],[-100,977,.3],[8,1016,2.4],[70,1016,4],[150,974,1.2],[-60,981,3],[186,945,.6],[60,1064,2],[232,960,4.4]];for(const [x,z,r] of folk){const n=near(x,z,{edge:2,road:-9,r:.6},6);if(!n)continue;const q=at(n[0],n[1],r,{y:hAt(n[0],n[1])+Powder.road(n[0],n[1],0)});person(q,0,0,k++*3+1,{pose:k%5===0?'wave':'stand',h:.001,s:k%4===1?.72:1});q.col(0,0,.3,1.7)}
  for(const [x,z,s] of [[-150,1072,1],[214,1040,1],[30,1078,1]]){const n=near(x,z,{edge:3,road:1.5,r:2.4},18);if(!n)continue;const q=at(n[0],n[1],x);for(let i=0;i<7;i++)q.ball(-1.4+i*.47,.3+.08*Math.sin(i*3),.25*Math.sin(i/6*PI),.33,.38,.28,'#e6eef6',7);person(q,-.4,-.7,k++*2,{pose:'cheer',s:.68});person(q,.8,2.9,k++*2,{pose:'wave',s:.7,ry:PI});q.rect(0,0,1.6,.4,.7)}
  // Boundary fences of the meadows and hay huts around the village.
  fence([[-232,1010],[-236,1030],[-232,1052],[-222,1074],[-206,1092]],{rails:3});fence([[-30,896],[-44,892],[-60,888],[-80,890]],{});fence([[250,1000],[262,1016],[266,1036],[258,1058]],{rails:3});fence([[380,890],[396,904],[402,924],[396,946]],{rails:3});
  [[-470,905],[-530,960],[520,905],[590,965],[430,1010],[-150,870],[130,866],[300,1060],[-430,1120],[620,870]].forEach(([x,z],i)=>{const n=near(x,z,{edge:5,road:3,r:3.6,lift:7,steep:.35},26);if(n)hayhut(n[0],n[1],i*1.3,i)});
  {const n=near(-46,888,{edge:3,road:1,r:1},16);if(n)shrine(n[0],n[1],2.6)}{const n=near(352,944,{edge:3,road:1,r:1},16);if(n)shrine(n[0],n[1],-2.2)}
  // Along the streets: marker poles for the snow plough and what it left at the side, never where two ways meet.
  for(const [pts,w] of Zirbe.ROADS){if(w<5||w>10)continue;const S=vilLine(pts);let far=0,n=0;for(let i=1;i<S.length-1;i++){far+=Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]);if(far<4.4)continue;far=0;n++;const a=S[i-1],b=S[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
   for(const d of [-1,1]){const f=Math.abs(Math.sin(n*12.9+d*4.1+w)*43758.5)%1,pole=n%6===(d>0?0:3),o=w/2+(pole?.75:1.55+.7*f),x=S[i][0]+nx*o*d,z=S[i][1]+nz*o*d;if(!pole&&f<.42||!ok(x,z,{edge:1.5,road:pole?.45:1.15,r:.7,lift:4}))continue;roadInfo(x,z);if(roadNear.filter(q=>q.e<6).length>1)continue;
    if(pole)put('pole',x,z,{ry:f*6});else put('pile',x,z,{ry:Math.atan2(b[0]-a[0],b[1]-a[1])+(f-.5)*.3,s:.7+.55*f,lean:.8})}}}
  // Groomers at the garage, and what stands at the lifts.
  for(const [x,z,ry,c] of [[268,838,-.7,'#c5261f'],[285,842,-.5,'#d9dee3'],[30,-742,1.7,'#c5261f']]){const n=near(x,z,{edge:3,road:1,r:4.2,lift:7,steep:.5,flat:1.6},28);if(n)groomer(n[0],n[1],ry,c)}
  for(const L of LIFTDATA)for(const [x,z] of [[L.ax,L.az],[L.bx,L.bz]]){for(const [d,f] of [[24,'rack'],[29,'bench']]){const a=Math.atan2(L.px,L.pz)+(f==='rack'?.5:-.4),n=near(x+Math.sin(a)*d,z+Math.cos(a)*d,{edge:2.5,road:1,r:1.7,lift:5,steep:.45},16);if(n)f==='rack'?rack(n[0],n[1],a+PI):bench(n[0],n[1],a)}}
 }
 // Small fir with a chain of lights.
 function litFir(x,z,h,k){const q=at(x,z);q.cyl(0,.15,0,.08,.6,DARK);for(let i=0;i<5;i++){const t=i/5,r=h*.3*(1-t*.78),y=h*(.12+t*.7),n=lod(11,7);q.cone(0,y,0,r,h*.36,i%2?'#1f4a37':'#245340',{n,turn:i}).cone(0,y+h*.137,0,r*.66,h*.232,SNOW,{n,turn:i})}for(let i=0;i<lod(26,12);i++){const t=i/26,a=i*1.25+k;q.lit(Math.cos(a)*h*.29*(1-t*.86),h*(.2+t*.78),Math.sin(a)*h*.29*(1-t*.86),.045,pick(['#ffd98a','#fff1c9','#ffc46a'],i))}q.lit(0,h*1.19,0,.09,'#ffdf7a').col(0,0,.35,h).spot(0,0,h*.8,.4);return q}
 function heights(){
  // Summit cross on the highest point of the Zirbenkogel, with bench and book.
  let bx=-60,bz=-830,by=-1;for(let x=-110;x<=-10;x+=3)for(let z=-870;z<=-790;z+=3){const h=gridH(x,z);if(h>by){by=h;bx=x;bz=z}}
  Zirbe.summit=[bx,bz];{const q=at(bx,bz,.25);q.box(0,2.9,0,.3,6.4,.3,'#7a5133').box(0,4.5,0,2.9,.28,.28,'#7a5133').box(0,3.55,0,1.7,.2,.24,'#7a5133').box(0,6.14,0,.4,.1,.4,SNOW).box(0,4.67,0,2.85,.08,.28,SNOW);for(let i=0;i<14;i++){const a=i*2.4,r=.45+.5*Math.sqrt(i/14);q.ball(Math.cos(a)*r,.15+.2*(1-r),Math.sin(a)*r,.33,.26,.3,pick(['#7d776e','#928b80','#6b665f'],i),6)}for(const a of [.8,2.9,5])q.rod([0,4.2,0],[Math.cos(a)*3.4,q.ground(Math.cos(a)*3.4,Math.sin(a)*3.4),Math.sin(a)*3.4],.02,IRON,4);q.box(.02,1.5,.22,.36,.28,.16,'#59616b').col(0,0,.9,6);const n=near(bx+6,bz+4,{edge:1,r:1.2,steep:.9},10);if(n)bench(n[0],n[1],.3)}
  // Avalanche barriers in rows below the crest.
  let n=0;for(let r=0;r<5;r++)for(let x=-470;x<=-110;x+=4.35){const z=-712-r*13-.12*Math.abs(x+290)+4*noise(x*.05,r*7),v=vIdx(x,z),s=slope(x,z);if(noise(x*.016+r*2.7,r*4)<-.05||s<.5||s>1.15||EDGE[v]<11||nearLift(x,z,12)||solidNear(x,z,1.6)||HG[v]<380)continue;const e=Math.atan2(hAt(x-7,z)-hAt(x+7,z),hAt(x,z-7)-hAt(x,z+7));if(Math.max(...[-1.8,1.8].map(u=>Math.abs(hAt(x+Math.cos(e)*u,z-Math.sin(e)*u)-hAt(x,z))))>.75)continue;put('barrier',x,z,{ry:e,sink:.15});addRect(x,z,2.05,.7,e,hAt(x,z)+3);n++}
  // Weather mast with cups and dish, windsock of the paragliders.
  {const [x,z]=[Zirbe.LX,Zirbe.LZ],q=at(...(near(x,z,{edge:3,r:1.5,steep:.9},20)||[x,z]));q.cyl(0,4.5,0,.09,9.4,'#c9ced3').box(0,1.4,.2,.6,.8,.35,'#e9edf1').box(0,7.2,.15,1.1,.7,.05,'#23405e',0,-.7);for(const h of [8.4,9.1])q.rod([-.7,h,0],[.7,h,0],.03,'#c9ced3');for(const a of [0,2.1,4.2])q.ball(.7+Math.cos(a)*.2,9.2,Math.sin(a)*.2,.07,.07,.07,IRON,6).rod([0,6,0],[Math.cos(a)*4,q.ground(Math.cos(a)*4,Math.sin(a)*4),Math.sin(a)*4],.015,IRON,3);q.col(0,0,.25,9);
   const w=near(q.x+14,q.z+4,{edge:3,r:.6,steep:.9},14);if(w){const s=at(w[0],w[1],.95);s.cyl(0,2.4,0,.05,5,'#e9edf1');for(let i=0;i<5;i++)s.cyl(0,4.7-.06*i*i,.3+i*.42,.3-.04*i,.42,i%2?'#f7f7f7':'#e8542c',{p:PI/2+.1*i,r2:.27-.04*i,n:10});s.col(0,0,.15,4.8)}}
  // Frozen falls on the rock steps beside Teufelsrinne and Hexenkessel.
  for(const [name,list] of [['Teufelsrinne',[[128,1],[255,-1],[392,1]]],['Hexenkessel',[[250,-1],[430,1]]]]){const p=Zirbe.run(name);for(const [s,d] of list)for(let i=-2;i<=2;i++){const a=Zirbe.spot(p,s+i*3,d*(p.w+8+.6*Math.sin(i*3)));if(EDGE[vIdx(a.x,a.z)]<5)continue;put('icicle',a.x,a.z,{ry:Math.atan2(-a.dz*-d,a.dx*-d),s:.8+.35*Math.abs(Math.sin(i*2+s)),sink:.4})}}
  // Snow guns along the lower runs, orange nets at the black run.
  for(const [name,list] of [['Hirschsprung',[760,980,1200,1420]],['Sonnseite',[1500,1740,1980,2140]],['Silberstollen',[960,1160,1340]],['Almwiese',[1080,1560,1790]],['Zirbenpark',[130,330]]])list.forEach((s,i)=>{const p=Zirbe.run(name),d=i%2?1:-1,a=Zirbe.spot(p,s,d*(p.w+3.2));if(!ok(a.x,a.z,{edge:1.8,r:.8,lift:5}))return;const k=i%2?'lance':'fan',ry=towards(a.x,a.z,...Object.values(Zirbe.spot(p,s+16)).slice(0,2));put(k,a.x,a.z,{ry});if(k==='fan')GUNS.push([a.x+Math.sin(ry)*.8,hAt(a.x,a.z)+2.5,a.z+Math.cos(ry)*.8,Math.sin(ry),Math.cos(ry)])});
  // Animals: deer at the feeding rack, chamois high up, a fox, hunters' stands.
  {const f=near(-402,560,{edge:12,r:3,lift:10,steep:.45},60);if(f){const q=at(f[0],f[1],.6);for(const u of [-1.5,1.5])q.box(u,.9,0,.14,2,.14,DARK);for(const s of [-1,1]){for(let i=0;i<9;i++)q.rod([-1.4+i*.35,.55,0],[-1.4+i*.35,1.3,s*.45],.022,PALE,4);q.box(0,2,s*.55,3.8,.08,1.25,WOOD,0,s*.5).box(0,2.1,s*.55,3.7,.13,1.2,SNOW,0,s*.5)}q.ball(0,1.05,0,1.35,.36,.3,'#b99a4e',9).rect(0,0,1.6,.5,2);
     [[-2.6,2.6,'deer',1],[-.4,1.7,'deer',1],[1.4,2.6,'stag',0],[3.6,.8,'deer',0],[-3.8,-1.8,'deer',0],[1.2,-2.2,'deer',1]].forEach(([u,v,kind,eat],i)=>{const [x,z]=q.at(u,v);if(EDGE[vIdx(x,z)]>5)beast(x,z,towards(x,z,f[0],f[1])+(eat?0:1.4*Math.sin(i*5)),kind,{eat:!!eat,s:i===4?.8:1})})}}
  for(const [x,z] of [[-440,-520],[230,-610],[-690,-360]]){for(let i=0;i<4;i++){const c=near(x+i*5*Math.sin(i*3),z+i*4,{edge:9,r:1,lift:8,steep:1},16);if(c)beast(c[0],c[1],i*1.9+x,'chamois',{eat:i%3===1,s:i===3?.75:1})}}
  for(const [x,z] of [[-338,430],[150,560],[640,300]]){const c=near(x,z,{edge:4,r:.6,lift:5},24);if(c)beast(c[0],c[1],x,'fox')}
  for(const [x,z,X,Z] of [[-430,640,-402,560],[620,-20,560,60],[120,300,80,400],[-905,240,-800,200]]){const c=near(x,z,{edge:7,r:2.2,lift:8,steep:.6},30);if(c)hunter(c[0],c[1],towards(c[0],c[1],X,Z))}
  for(const [x,z] of [[-168,560],[-460,300],[130,120],[640,520],[300,730],[-560,470],[-70,640]]){const c=near(x,z,{edge:3,r:2.4,lift:7,steep:.4},26);if(c)logs(c[0],c[1],x,5,4.4)}
  // Benches with a view.
  for(const [name,s,d] of [['Hirschsprung',420,1],['Sonnseite',470,1],['Sonnseite',1010,-1],['Silberstollen',620,1],['Almwiese',350,-1],['Almwiese',1230,1],['Wichtelweg',300,-1]]){const p=Zirbe.run(name),a=Zirbe.spot(p,s,d*(p.w+3)),c=near(a.x,a.z,{edge:1.6,r:1.1,lift:5,steep:.75},9);if(c)bench(c[0],c[1],Math.atan2(TGX[vIdx(...c)],TGZ[vIdx(...c)])+PI)}
  // Signs where ways part.
  for(const [name,s,d,l] of [['Sonnseite',40,1,[['Sonnseite',PI/2],['Zirbenkogel',-PI/2]]],['Zauberwald',26,1,[['Zauberwald',-2],['Silver mine',.6]]],['Wichtelweg',22,-1,[['Gnome trail',.4],['Kesselhütte',PI]]],['Almwiese',600,-1,[['Zirbenalm',0]]],['Zirbenpark',4,1,[['Zirbenpark',-PI/2]]]]){const p=Zirbe.run(name),a=Zirbe.spot(p,s,d*((p.groom?p.w:p.w*.5)+2)),c=near(a.x,a.z,{edge:p.groom?1.2:-20,r:.4,lift:4},8);if(c)guide(c[0],c[1],l)}
 }
 const GUNS=[];

 // ---------- one landmark per run (since 1.8.47) ----------
 const yawOf=a=>Math.atan2(a.dx,a.dz),downhill=(x,z)=>Math.atan2(-TGX[vIdx(x,z)],-TGZ[vIdx(x,z)]);
 function sights(){
  // Free place near the wanted one and the direction towards the riders coming down.
  const place=(k,o={},reach=12)=>{const [p,s,,a]=Zirbe.sight(k),n=near(a.x,a.z,{edge:2.2,r:1.6,lift:6,steep:.95,...o},reach);if(!n)return null;const b=Zirbe.spot(p,Math.max(4,s-34));return [n[0],n[1],towards(n[0],n[1],b.x,b.z)]};
  const stones=(q,n,r)=>{for(let i=0;i<n;i++){const a=i/n*tau,u=Math.cos(a)*r,v=Math.sin(a)*r;q.ball(u,q.ground(u,v)+.1,v,.42+.12*Math.sin(i*3),.3,.38,pick(['#7d776e','#928b80','#6b665f'],i),7,i)}};
  // Hirschsprung: a leaping stag, carved from one trunk, on a cairn.
  {const n=place('stag');if(n){const [x,z,r]=n,ry=r+PI/2-.35,q=at(x,z,ry);q.cyl(0,.75,0,.24,2.3,'#6d4a30',{r2:.17,n:9});stones(q,9,.75);stones(q,6,.35);q.ball(0,.42,0,.55,.35,.5,SNOW,9).col(0,0,.9,4);beast(x,z,ry,'carved',{s:2.05,rx:-.34,up:.95})}}
  // Sonnseite: a wooden sun that is a sundial, further down a deck with telescope and deckchairs.
  {const n=place('sun');if(n){const q=at(...n),R=1.35,H=3.3,Y='#f0b32e',O='#e2861f';for(const u of [-.75,.75])q.rod([u,q.ground(u,-.15)-.4,-.15],[u*.8,H,-.12],.12,DARK,8).col(u,-.15,.25,3);
   q.cyl(0,H,0,R,.16,Y,{p:PI/2,n:lod(28,16)}).cyl(0,H,.09,R*.82,.05,'#ffd45c',{p:PI/2,n:lod(28,16)});for(let i=0;i<12;i++){const a=i/12*tau,l=i%2?.55:.95;q.box(Math.sin(a)*(R+l*.5+.05),H+Math.cos(a)*(R+l*.5+.05),0,i%2?.2:.3,l,.12,i%2?O:Y,0,0,-a).box(Math.sin(a)*R*.7,H+Math.cos(a)*R*.7,.13,.06,i%3?.12:.22,.03,'#6b3f24',0,0,-a)}
   for(const s of [-1,1])q.ball(s*.4,H+.25,.14,.12,.15,.05,'#4b2d1c',8).ball(s*.62,H-.15,.12,.2,.14,.04,'#ef9a3a',8);for(let i=0;i<7;i++){const a=(i-3)*.28;q.ball(Math.sin(a)*.62,H+.12-Math.cos(a)*.62,.14,.07,.06,.04,'#4b2d1c',6)}q.rod([0,H,.1],[0,H+.5,.75],.035,IRON,6).cone(0,H,.1,.09,.2,IRON,{p:PI/2,n:6});
   for(let i=0;i<7;i++){const a=(i-3)*.42;q.ball(Math.sin(a)*R,H+Math.cos(a)*R,-.02,.3,.1,.16,SNOW,7,0,0,-a)}}}
  {const n=place('deck',{r:3.2,edge:3.2},14);if(n){const ry=downhill(n[0],n[1]),q=at(n[0],n[1],ry),w=6.4,d=4.4,top=Math.max(...[-1,1].flatMap(a=>[-1,0,1].map(b=>q.ground(a*w/2,b*d/2))))+.12;for(let i=0;i<15;i++)q.box(-w/2+(i+.5)*w/15,top,0,w/15*.92,.09,d,pick([PALE,'#9a764f','#b38f66'],i));for(const a of [-1,0,1])for(const b of [-1,1])q.rod([a*(w/2-.2),q.ground(a*(w/2-.2),b*(d/2-.2))-.4,b*(d/2-.2)],[a*(w/2-.2),top,b*(d/2-.2)],.1,DARK,7);
   for(const h of [.5,1])q.rod([-w/2,top+h,d/2],[w/2,top+h,d/2],.045,WOOD).rod([-w/2,top+h,-d/2+1.6],[-w/2,top+h,d/2],.045,WOOD).rod([w/2,top+h,-d/2+1.6],[w/2,top+h,d/2],.045,WOOD);for(const u of [-1,-.33,.33,1])q.box(u*w/2,top+.52,d/2,.1,1.08,.1,DARK);for(const u of [-1,1])q.box(u*w/2,top+.52,-d/2+1.6,.1,1.08,.1,DARK);
   q.cyl(1.7,top+.6,1.5,.07,1.2,IRON).cyl(1.7,top+1.35,1.6,.12,.75,'#2f6db3',{p:PI/2-.12,n:10}).cyl(1.7,top+1.3,2.02,.15,.12,IRON,{p:PI/2-.12,n:10}).box(-1.2,top+.95,2,2.2,.06,.7,'#efe6d6',0,.6).box(-1.2,top+.5,1.95,.1,1,.1,DARK);
   for(const u of [-2,-.6]){for(const s of [-1,1])q.rod([u+s*.32,top+.1,.6],[u+s*.32,top+1,-.7],.03,PALE);q.box(u,top+.36,.2,.56,.03,.85,'#c5261f',0,.12).box(u,top+.74,-.4,.56,.03,.85,'#c5261f',0,.95)}person(q,-2,-.1,11,{pose:'sit',h:top-.08});person(q,1.7,.9,4,{h:top+.05});q.rect(0,0,w/2,d/2,top+1.2)}}
  // Hexenkessel: the witch stirs her brew above a fire; brooms show the way.
  {const n=place('witch');if(n){const q=at(...n),G='#6dff4a',K='#1d2126';q.ball(0,1.2,0,1.15,1,1.15,K,lod(18,10)).cyl(0,1.92,0,1.05,.2,'#30363d',{n:lod(20,12)}).cyl(0,2.03,0,.9,.03,'#2f8f1f',{n:lod(18,10)});for(let i=0;i<3;i++){const a=i*2.1+.4;q.rod([Math.sin(a)*.7,.6,Math.cos(a)*.7],[Math.sin(a)*1.05,q.ground(Math.sin(a)*1.05,Math.cos(a)*1.05)-.15,Math.cos(a)*1.05],.1,K)}
   for(let i=0;i<9;i++){const a=i*2.4,r=.75*Math.sqrt((i+.5)/9);q.lit(Math.cos(a)*r,2.05,Math.sin(a)*r,.09+.07*Math.abs(Math.sin(i*3)),G)}for(let i=0;i<7;i++){const a=i*.9;q.rod([Math.cos(a)*1.1,.1,Math.sin(a)*1.1],[-Math.cos(a)*.1,.36,-Math.sin(a)*.1],.1,'#3a271b',6).lit(Math.cos(a)*.45,.22,Math.sin(a)*.45,.13,i%2?'#ff7a1a':'#ffb52e')}q.col(0,0,1.25,2.2).spot(0,1.2,4.5,1);
   const u=-1.75,v=-.35,h=q.ground(u,v),R='#4a2a63';q.cone(u,h-.05,v,.62,1.75,R,{n:12}).ball(u,h+1.55,v,.17,.19,.17,'#9fbf74',10).cone(u,h+1.52,v+.14,.05,.24,'#8fae66',{p:PI/2+.3,n:6}).cyl(u,h+1.7,v,.42,.04,'#20162b',{n:14}).cone(u,h+1.7,v,.23,.72,'#20162b',{n:12,p:-.16}).cyl(u,h+1.77,v,.24,.07,'#d98a1d',{n:12});for(const s of [-1,1])q.ball(u+s*.06,h+1.6,v+.15,.022,.022,.015,'#15181b',5).ball(u+s*.16,h+1.45,v-.02,.06,.22,.08,'#b9b2a6',6);
   q.rod([u+.15,h+1.15,v+.1],[u+.85,h+1.75,v+.3],.075,R).rod([u+.95,h+1.15,v+.32],[u+1.55,h+2.6,v+.36],.035,PALE).ball(u+.88,h+1.78,v+.32,.07,.07,.07,'#9fbf74',6).col(u,v,.5,2);
   const w=at(...q.at(2.2,.2),n[2]);w.rod([0,-.2,0],[.12,2.2,0],.07,DARK);board(...q.at(2.3,.24),n[2]+.1,1.75,1.7,.5,['Hexenkessel'],'#3a271b','#8dff6a',{y:w.y})}}
  {const p=Zirbe.run('Hexenkessel');for(let s=170,i=0;s<p.L-120;s+=74,i++){const d=i%2?1:-1,a=Zirbe.spot(p,s,d*(p.w+2));if(!ok(a.x,a.z,{edge:1.2,r:.4,lift:5,steep:1}))continue;const q=at(a.x,a.z,yawOf(a),{rz:.16*Math.sin(i*3)});q.rod([0,-.3,0],[0,1.5,0],.03,PALE).cyl(0,1.55,0,.075,.12,'#a3202a',{n:8});for(let j=0;j<lod(11,6);j++){const b=j*2.4,r=.17*Math.sqrt(j/11);q.rod([Math.cos(b)*r*.35,1.5,Math.sin(b)*r*.35],[Math.cos(b)*r*1.5,2.25,Math.sin(b)*r*1.5],.02,pick(['#b98b45','#9c7336'],j),3)}q.ball(0,2.24,0,.2,.07,.2,SNOW,7)}}
  // Teufelsrinne: carved masks left and right of the way in, as they are worn on Krampus night.
  {const [p,s]=Zirbe.sight('devil');for(const d of [-1,1]){const a=Zirbe.spot(p,s,d*(p.w+2.8)),n=near(a.x,a.z,{edge:1.8,r:.9,lift:2.5,steep:1.1},9);if(!n)continue;const b=Zirbe.spot(p,4),q=at(n[0],n[1],towards(n[0],n[1],b.x,b.z),{s:1.45}),H=2.75;q.cyl(0,.9,-.12,.2,2.6,DARK,{n:8}).ball(0,H,0,.62,.8,.42,'#a3201c',lod(16,10)).ball(0,H-.62,.12,.4,.3,.34,'#8a1916',10).ball(0,H-.42,.34,.42,.13,.12,'#1c0b0a',10).ball(0,H-.02,.44,.13,.24,.17,'#b82a22',8);
    for(const e of [-1,1]){q.ball(e*.24,H+.18,.36,.13,.09,.08,'#f5e6b8',8).lit(e*.24,H+.18,.43,.045,'#ffd23a').box(e*.25,H+.33,.4,.32,.08,.1,'#2a100d',0,0,e*.45);q.rod([e*.32,H+.55,.05],[e*.7,H+1.05,-.05],.13,'#d8cbb0',8).rod([e*.7,H+1.05,-.05],[e*.78,H+1.55,.12],.09,'#c9b994',8).cone(e*.78,H+1.52,.12,.08,.4,'#8a7a5c',{n:7,p:.5});for(let i=0;i<2;i++)q.cone(e*(.1+i*.15),H-.34,.42,.045,.2-.05*i,'#f3ead2',{n:5,p:PI});q.ball(e*.62,H,-.08,.16,.3,.1,'#7a1512',7)}
    for(let i=0;i<lod(16,9);i++){const t=(i/15-.5)*2.6;q.cone(Math.sin(t)*.62,H-.45-.25*Math.cos(t),-.14,.13,.75+.2*Math.sin(i*4),pick(['#2b1c14','#3a271b'],i),{n:5,p:PI,k:Math.sin(t)*.25})}q.ball(0,H+.76,-.05,.4,.12,.28,SNOW,9).ball(0,0,-.1,.5,.18,.5,SNOW,9).col(0,-.1,.4,4)}}
  // Zauberwald: arches of bent birch full of tiny lights over the clear line, glowing mushrooms and carved owls beside it.
  {const p=Zirbe.run('Zauberwald');for(const s of [215,520,850,1180,1470]){const a=Zirbe.spot(p,s,Zirbe.lane(s)),b=Zirbe.spot(p,s+6,Zirbe.lane(s+6)),ry=towards(a.x,a.z,b.x,b.z),q=at(a.x,a.z,ry),W=4.9,feet=[-W,W].map(u=>q.at(u,0));if(feet.some(f=>solidNear(f[0],f[1],.5)||nearLift(f[0],f[1],6)||featH(f[0],f[1])>.05))continue;const n=lod(18,11),l=q.ground(-W,0),r=q.ground(W,0),pt=(t,o)=>{const c=Math.cos(PI*(1-t)),e=Math.sin(PI*t);return [c*(W+o*.5),lerp(l,r,t)-.3+(5.6+o)*Math.pow(e,.72),.22*Math.sin(t*9+o*20)]};
    for(const o of [0,.16])for(let i=0;i<n;i++)q.rod(pt(i/n,o),pt((i+1)/n,o),.13-.07*Math.sin(PI*i/n),i%3?'#6b4a32':'#59402d',7);
    // Fir twigs wound around it, snow on top.
    for(let i=1;i<n*3-1;i++){const t=i/(n*3),e=pt(t,.08),a=i*2.4,l=.34+.12*Math.sin(i*5);q.rod([e[0],e[1],e[2]],[e[0]+Math.cos(a)*l,e[1]-.16+.1*Math.sin(a*3),e[2]+Math.sin(a)*l],.06,pick(['#1f4a37','#2b5b43','#17382a'],i),4)}
    for(let i=3;i<n-3;i++){const a=pt(i/n,.3),b=pt((i+1)/n,.3);q.rod(a,b,.11,SNOW,6)}
    for(let i=1;i<n*2;i++){const e=pt(i/(n*2),.1);q.lit(e[0],e[1]-.2-.12*(i%2),e[2]+.2*(i%3-1),.07,pick(['#ffe9a8','#a8f0ff','#ffc7f0'],i))}for(const u of [-W,W])q.col(u,0,.28,2.6).spot(u*.75,0,3.4,.5)}
   for(let s=95,i=0;s<p.L-90;s+=lod(38,76),i++){const d=i%2?1:-1,a=Zirbe.spot(p,s,Zirbe.lane(s)+d*(5.6+1.4*Math.abs(Math.sin(i*4))));if(solidNear(a.x,a.z,.7)||nearLift(a.x,a.z,4)||featH(a.x,a.z)>.05)continue;const q=at(a.x,a.z,i);for(let j=0;j<5;j++){const b=j*2.4,r=.16*j,u=Math.cos(b)*r,v=Math.sin(b)*r,h=.42-.055*j;q.cyl(u,h/2,v,.035,h,'#dfe9f2',{n:5}).add(keep('cap',()=>new T.SphereGeometry(1,lod(16,9),lod(7,5),0,TAU,0,PI/2)),pick(['#38d6c8','#5aa8ff','#8a7bff'],i),M4(u,h,v,.13,.1,.13),'lights')}q.spot(0,0,1.7,.35)}
   for(let s=150,i=0;s<p.L-120;s+=205,i++){const d=i%2?-1:1,a=Zirbe.spot(p,s,Zirbe.lane(s)+d*7),n=near(a.x,a.z,{edge:-40,r:.7,lift:5,steep:.9},4);if(!n)continue;const b=Zirbe.spot(p,s-14,Zirbe.lane(s-14)),q=at(n[0],n[1],towards(n[0],n[1],b.x,b.z));q.cyl(0,.45,0,.34,1.2,'#5d4433',{r2:.28,n:10}).ball(0,1.06,0,.33,.07,.33,SNOW,9).ball(0,1.55,0,.3,.46,.27,'#8a6242',10).ball(0,1.5,.12,.22,.34,.18,'#c9a676',9).ball(0,2.02,.02,.27,.22,.24,'#7a5438',10).cone(0,1.99,.23,.045,.13,'#d9a520',{n:5,p:PI/2+.6});for(const e of [-1,1])q.ball(e*.11,2.05,.21,.095,.095,.04,'#efe0c2',8).lit(e*.11,2.05,.25,.035,'#ffcf4a').cone(e*.17,2.14,.02,.06,.2,'#6b4629',{n:5,k:-e*.3}).ball(e*.29,1.52,-.02,.08,.36,.17,'#6b4629',7);q.ball(0,2.22,-.02,.17,.05,.15,SNOW,7).col(0,0,.4,2.2)}}
  // Ski school beside the green run: teacher, a row of children, cones and a banner between two poles.
  {const n=place('school',{r:3,edge:3},14);if(n){const q=at(...n);person(q,0,2.3,8,{pose:'wave',ry:PI,skis:1,s:1});for(let i=0;i<5;i++)person(q,-2.4+i*1.2,-.5-.25*(i%2),i*3+2,{pose:i===3?'cheer':'stand',skis:1,s:.62+.05*(i%3)});for(let i=0;i<6;i++){const u=-3.6+i*1.45,v=4+.5*(i%2),g=q.ground(u,v);q.cone(u,g,v,.17,.5,i%2?'#e8542c':'#2f80ff',{n:9}).cyl(u,g+.02,v,.24,.04,'#20262c',{n:8}).cyl(u,g+.26,v,.1,.07,'#f7f7f7',{r2:.075,n:9})}
   for(const u of [-3.4,3.4])q.cyl(u,q.ground(u,-2)+1.3,-2,.06,3,'#e9edf1').col(u,-2,.15,2.8);board(...q.at(0,-2),n[2],2.35,6.6,.8,['SKI SCHOOL · ZIRBENTAL'],'#c5261f','#ffffff');q.rect(0,-.6,3.1,.6,1.3).col(0,2.3,.4,1.8)}}
  // Skiers who stop for the view, always at the edge.
  [['Hirschsprung',395,-1,2],['Hirschsprung',830,1,3],['Hirschsprung',1240,1,2],['Sonnseite',210,1,3],['Sonnseite',760,1,2],['Sonnseite',1420,-1,2],['Sonnseite',1900,1,3],['Hexenkessel',330,1,2],['Hexenkessel',690,-1,2],['Teufelsrinne',215,-1,2],['Silberstollen',235,1,2],['Silberstollen',790,-1,3],['Silberstollen',1230,1,2],['Almwiese',330,1,2],['Almwiese',790,-1,3],['Almwiese',1300,1,2],['Wichtelweg',415,1,2],['Zirbenpark',90,1,3],['Zirbenpark',285,1,2],['Falkenschanze',90,1,2]].forEach(([name,s,d,c],i)=>{if(MOBILE&&i%2)return;const p=Zirbe.run(name);for(let j=0;j<c;j++){const a=Zirbe.spot(p,s+j*1.7,d*(p.w+1.9+.7*(j%2)));if(!ok(a.x,a.z,{edge:1.1,r:.6,lift:4,steep:.95}))continue;const q=at(a.x,a.z,yawOf(a)+PI/2*-d+(j-c/2)*.5+(i%3-1)*.4);person(q,0,0,i*5+j*3+1,{pose:(i+j)%4===0?'wave':'stand',skis:1});q.col(0,0,.32,1.7)}})
 }
 // Outrun of the ski jump: boards on both sides, camera stands and a scoreboard that shows the rider's own jumps.
 let score=null;
 function outrun(){
  const p=Zirbe.run('Falkenschanze');let s0=0;while(s0<p.L&&Zirbe.spot(p,s0).z<hill.z)s0++;
  const quads=Sponsors.LIST.map(()=>[[],[],[]]);let k=0;
  for(const d of [-1,1])for(let s=s0+196;s<s0+352;s+=4.4){const o=d*(p.w+1.5),a=Zirbe.spot(p,s,o),b=Zirbe.spot(p,s+4.1,o),m=Zirbe.spot(p,s+2.05,o);if(![a,b,m].every(e=>ok(e.x,e.z,{edge:.6,r:.5,lift:5,steep:1})))continue;const q=at(m.x,m.z,towards(a.x,a.z,b.x,b.z)),y=[a,b].map(e=>hAt(e.x,e.z)-q.y),V=[a,b].map(e=>[e.x-m.x,e.z-m.z]);
   q.rod([0,-.1,0],[0,1.1,0],.05,IRON);const [P,N,U]=quads[k++%quads.length],nx=-a.dz*-d,nz=a.dx*-d;
   for(const f of [1,-1]){const e=.03*f,c=(i,h)=>[m.x+V[i][0]+nx*e,q.y+y[i]+h,m.z+V[i][1]+nz*e],L=(b.x-a.x)*nz-(b.z-a.z)*nx>0===f>0?0:1,A=c(L,.02),D=c(1-L,.02),E=c(L,1.05),F=c(1-L,1.05);P.push(...A,...D,...F,...A,...F,...E);for(let i=0;i<6;i++)N.push(nx*f,0,nz*f);U.push(0,0,1,0,1,1,0,0,1,1,0,1)}
   q.rod([V[0][0]*0,y[0]+1.07,-2.05],[0,y[1]+1.07,2.05],.05,SNOW,5);addRect(m.x,m.z,.12,2.05,q.ry,q.y+1.1)}
  quads.forEach(([P,N,U],i)=>{if(!P.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));const src=Sponsors.mat(i),m=new T.Mesh(g,new T.MeshStandardMaterial({map:src.map,roughness:.6}));m.receiveShadow=true;m.castShadow=!MOBILE;scene.add(m)});
  // Scoreboard on two legs, turned towards the riders.
  {const a=Zirbe.sight('board')[3],n=near(a.x,a.z,{edge:6,r:3.2,lift:8,steep:.7},16);if(n){const b=Zirbe.spot(p,s0+225),q=at(n[0],n[1],towards(n[0],n[1],b.x,b.z));for(const u of [-2.9,2.9])q.box(u,2,-.25,.3,5.2,.3,IRON).rod([u,3.4,-.3],[u,q.ground(u,-2.2)-.2,-2.2],.09,IRON).col(u,-.25,.35,6);q.box(0,5,-.12,8.4,4.3,.3,'#15181b').box(0,7.25,-.1,8.7,.22,.7,SNOW);
    const c=document.createElement('canvas');c.width=1024;c.height=512;const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;const m=new T.Mesh(new T.PlaneGeometry(8,4),new T.MeshBasicMaterial({map:tex,toneMapped:false}));const [mx,mz]=q.at(0,.05);m.position.set(mx,q.y+5,mz);m.rotation.y=q.ry;scene.add(m);detailRanges.push([m,lod(700,350)]);score={c,tex,m,was:''}}}
  // Camera stands.
  for(const [s,d] of [[s0+186,1],[s0+262,-1]]){const a=Zirbe.spot(p,s,d*(p.w+6)),n=near(a.x,a.z,{edge:3,r:1.5,lift:6,steep:.9},10);if(!n)continue;const b=Zirbe.spot(p,s-70),q=at(n[0],n[1],towards(n[0],n[1],b.x,b.z)),H=3;for(const u of [-1,1])for(const v of [-1,1])q.rod([u,q.ground(u,v)-.3,v],[u,H,v],.05,'#9aa4ad').rod([u,H,v],[u,H+1,v],.035,'#9aa4ad');for(const h of [.9,1.9])for(const u of [-1,1])q.rod([u,h,-1],[u,h+1,1],.03,'#9aa4ad').rod([-1,h,u],[1,h+1,u],.03,'#9aa4ad');q.box(0,H,0,2.2,.1,2.2,PALE);for(const u of [-1,1])q.rod([u,H+1,-1],[u,H+1,1],.035,'#9aa4ad').rod([-1,H+1,u],[1,H+1,u],.035,'#9aa4ad');
   person(q,.1,-.35,s,{h:H+.05});q.rod([0,H+.05,.35],[0,H+1.3,.35],.04,IRON).box(0,H+1.5,.4,.26,.32,.7,'#20262c').cyl(0,H+1.5,.86,.11,.26,'#30363d',{p:PI/2,n:10}).box(-.16,H+1.72,.3,.06,.16,.26,'#c5261f').rect(0,0,1.1,1.1,4)}
 }
 function showScore(){
  const last=hill.last||0,best=hill.best||0,key=last+'/'+best;if(score.was===key)return;score.was=key;const x=score.c.getContext('2d'),F='"Barlow Condensed","Arial Narrow",Arial,sans-serif',put=(t,X,Y,s,c,al='left')=>{x.font='800 '+s+'px '+F;x.textAlign=al;x.textBaseline='alphabetic';x.fillStyle=c;x.fillText(t,X,Y)},m=v=>v?v.toFixed(1)+' m':'– – –';
  x.fillStyle='#07111d';x.fillRect(0,0,1024,512);x.fillStyle='#c5261f';x.fillRect(0,0,1024,112);put('FALKENSCHANZE',40,84,84,'#ffffff');put('K 120',984,84,84,'#ffffff','right');put('LAST JUMP',40,250,66,'#8fb4d6');put(m(last),984,262,128,'#ffd23f','right');put('YOUR BEST',40,430,66,'#8fb4d6');put(m(best),984,442,128,'#7fe0ff','right');x.fillStyle='#1c3148';x.fillRect(40,316,944,5);score.tex.needsUpdate=true
 }
 // Smoke over the chimneys: soft discs that always face the camera, all in one mesh.
 let fumes=null;
 function smoke(){
  const list=Houses.chimneys.filter((c,i)=>i%lod(4,3)!==1),N=lod(10,6),g=new T.InstancedBufferGeometry(),A=[],c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(255,255,255,.8)');r.addColorStop(.5,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=r;q.fillRect(0,0,64,64);
  list.forEach(([x,z,y],i)=>{for(let j=0;j<N;j++)A.push(x,y,z,j/N+i*.37)});const b=new T.PlaneGeometry(1,1);g.setIndex(b.index);g.setAttribute('position',b.attributes.position);g.setAttribute('normal',b.attributes.normal);g.setAttribute('uv',b.attributes.uv);g.setAttribute('aSmoke',new T.InstancedBufferAttribute(new Float32Array(A),4));g.instanceCount=A.length/4;
  const T0={value:0},mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,color:0xe3e8ee});
  mat.onBeforeCompile=s=>{s.uniforms.uT=T0;s.vertexShader='attribute vec4 aSmoke;uniform float uT;varying float vS;\n'+s.vertexShader.replace('#include <project_vertex>',`float u=fract(uT*.055+aSmoke.w),w=aSmoke.w*6.283;vS=min(1.,u*6.)*(1.-u)*(1.-u);
   vec3 c=aSmoke.xyz+vec3(u*u*7.+.35*u*sin(uT*.6+w),u*8.5,.5*u*cos(uT*.45+w)+u*u*2.);vec4 mvPosition=viewMatrix*vec4(c,1.);float sp=w*3.+u*1.2;mvPosition.xy+=mat2(cos(sp),-sin(sp),sin(sp),cos(sp))*position.xy*(.7+u*4.6);gl_Position=projectionMatrix*mvPosition;`);
   s.fragmentShader='varying float vS;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vS*.62;')};
  const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=3;scene.add(m);fumes={m,T0}
 }
 // ---------- in the air ----------
 const AIR=[];
 function sky(){
  const balloon=(cols,x,y,z,s)=>{const parts=[],n=lod(28,16),prof=[[.35,-1],[.9,-.55],[2.2,.7],[3.6,2.6],[4.3,4.8],[4.25,6.6],[3.5,8.4],[2.1,9.6],[.05,10.1]];for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,P=[],pt=(q,t)=>[Math.sin(t)*q[0],q[1],Math.cos(t)*q[0]];for(let j=0;j<prof.length-1;j++)P.push(...pt(prof[j],a),...pt(prof[j],b),...pt(prof[j+1],b),...pt(prof[j],a),...pt(prof[j+1],b),...pt(prof[j+1],a));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();parts.push([g,(X,Y)=>Y>4.4&&Y<6.2?cols[2]:cols[Math.floor(i/2)%2],null])}
   for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]])parts.push(rod([u*.5,-3,v*.5],[u*.32,-1,v*.32],.025,IRON,4));parts.push([B,'#8a5a34',M4(0,-3.5,0,1.15,1,1.15)],[B,'#5b3a24',M4(0,-2.98,0,1.25,.1,1.25)]);for(const [g,c,m] of person(null,0,0,Math.round(x),{pose:'wave'}))parts.push([g,c,M4(-.2,-3.75,.1,.9,.9,.9).multiply(m)]);
   const g=new T.Group(),m=new T.Mesh(mergeGeos(parts),Gloss.finish(new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}))),f=new T.Mesh(new T.ConeGeometry(.16,1,7),new T.MeshBasicMaterial({color:lin('#ffb347'),toneMapped:false}));f.position.y=-1.4;g.add(m,f);g.scale.setScalar(s);g.position.set(x,y,z);scene.add(g);AIR.push({kind:'balloon',g,f,x,y,z})};
  balloon(['#d63a3a','#f7f1e4','#f0c22e'],150,235,560,1.5);balloon(['#2f6db3','#f7f1e4','#e8542c'],-520,330,420,1.35);if(!MOBILE)balloon(['#1f7d46','#f0c22e','#f7f1e4'],760,300,760,1.25);
  // Paragliders circle over the east crest.
  for(const [c,r,w,f] of [['#e84393',120,.055,0],['#20a4a8',165,-.042,2]]){const L=[],n=11;for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.17;L.push([B,i%3?c:'#f7f7f7',M4(Math.sin(a)*6,Math.cos(a)*6-.2,0,1.03,.16,2.1,0,0,-a)]);if(i%2===0)L.push(rod([Math.sin(a)*6,Math.cos(a)*6-.25,0],[.2*Math.sign(a),.75,0],.012,'#dfe5ea',3))}for(const [g,cc,m] of person(null,0,0,r|0,{pose:'sit'}))L.push([g,cc,M4(0,-.6,0).multiply(m)]);const g=new T.Mesh(mergeGeos(L),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}));scene.add(g);AIR.push({kind:'glider',g,r,w,f})}
  // Alpine choughs over the summit and the church tower.
  const N=lod(12,6),wing=mergeGeos([[new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,.16,0,0,-.14,.36,.02,-.1,0,0,.16,.36,.02,-.1,.34,.02,.14,.34,.02,.14,.36,.02,-.1,.72,0,-.16],3)).setAttribute('normal',new T.Float32BufferAttribute(Array(27).fill(0).map((_,i)=>i%3===1?1:0),3)),'#15171b',null]]),body=mergeGeos([[ballG(7),'#15171b',M4(0,0,0,.07,.065,.2)],[coneG(4),'#15171b',M4(0,0,-.17,.09,.2,.02,0,-PI/2)],[coneG(5),'#f0b52a',M4(0,0,.18,.022,.08,.022,0,PI/2)]]),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}),im=[new T.InstancedMesh(body,mat,N),new T.InstancedMesh(wing,mat,N),new T.InstancedMesh(wing,mat,N)];for(const m of im){m.frustumCulled=false;scene.add(m)}AIR.push({kind:'birds',im,N})
 }
 // Called once per frame while the game runs.
 let gunT=0;const bm=new T.Matrix4(),bq=new T.Matrix4();
 function live(dt){
  const L=Zirbe.LAKE,p=P.p;
  if(Math.hypot(p.x-L.x,p.z-L.z)<lod(420,220))for(const s of SKATE){const a=time*s.w+s.f,x=L.x+6+Math.cos(a)*s.r*s.e,z=L.z+Math.sin(a)*s.r,dx=-Math.sin(a)*s.r*s.e*s.w,dz=Math.cos(a)*s.r*s.w,sway=Math.sin(time*3.1+s.f);s.m.position.set(x+.12*sway*dz/s.r,L.y-.22,z);s.m.rotation.set(.12,Math.atan2(dx,dz)+.12*sway,-.1*Math.sign(s.w)+.07*sway,'YXZ');s.m.visible=true}else for(const s of SKATE)s.m.visible=false;
  FIRES.forEach((g,i)=>{if(!g.visible)return;g.children.forEach((m,j)=>{const f=.82+.25*Math.sin(time*(9+j*3)+i*2+j)+.12*Math.sin(time*23+j*5);m.scale.set(1.05-.1*f,f,1.05-.1*f);m.rotation.set(.08*Math.sin(time*7+j),0,.1*Math.sin(time*6+i+j))})});
  for(const o of AIR){
   if(o.kind==='balloon'){const t=time*.012+o.x;o.g.position.set(o.x+60*Math.sin(t),o.y+7*Math.sin(t*2.3),o.z+45*Math.cos(t*.8));o.g.rotation.y=t*.8;const b=Math.sin(time*.45+o.x)>.55;o.f.visible=b;if(b)o.f.scale.setScalar(.85+.25*Math.sin(time*31))}
   else if(o.kind==='glider'){const t=time*o.w+o.f;o.g.position.set(430+Math.cos(t)*o.r,560+18*Math.sin(t*1.7),-600+Math.sin(t)*o.r*.7);o.g.rotation.set(0,Math.atan2(-Math.sin(t)*Math.sign(o.w),Math.cos(t)*.7*Math.sign(o.w)),.32*Math.sign(o.w),'YXZ')}
   else{const S=Zirbe.summit;for(let i=0;i<o.N;i++){const top=i%3,cx=top?S[0]:-57,cz=top?S[1]+20:1006,cy=top?by0(S)+16:hAt(-57,1006)+33,w=(.3+.05*(i%4))*(i%2?1:-1),t=time*w+i*1.9,r=12+3*(i%5),x=cx+Math.cos(t)*r+4*Math.sin(t*2.3),z=cz+Math.sin(t)*r,y=cy+3*Math.sin(t*1.7+i)+(i%4),flap=Math.sin(time*(1.1+.1*i)+i)>.2?Math.sin(time*13+i)*.7:.18;bm.compose(tv1.set(x,y,z),tq1.setFromEuler(te.set(0,Math.atan2(-Math.sin(t)*Math.sign(w),Math.cos(t)*Math.sign(w)),-.35*Math.sign(w),'YXZ')),tv2.set(1.25,1.25,1.25));o.im[0].setMatrixAt(i,bm);o.im[1].setMatrixAt(i,bq.copy(bm).multiply(tm4.makeRotationZ(flap)));o.im[2].setMatrixAt(i,bq.copy(bm).multiply(tm4.makeRotationZ(-flap)).multiply(MIR))}for(const m of o.im)m.instanceMatrix.needsUpdate=true}}
  if(fumes){fumes.T0.value=time;fumes.m.visible=p.z>380&&!WX.storm;fumes.m.material.color.setScalar(lerp(.86,.2,TOD[tod].night))}
  if(score&&score.m.visible)showScore();
  // Snow guns near the rider throw a long plume over the run.
  if((gunT-=dt)<0){gunT=lod(.05,.14);for(const g of GUNS){const d=Math.hypot(g[0]-p.x,g[2]-p.z);if(d>120)continue;emit(g[0],g[1],g[2],g[3]*9,3.4,g[4]*9,1.6,.7+Math.random()*.8,1.7,1,.17)}}
 }
 const MIR=new T.Matrix4().makeScale(-1,1,1);let topH=0;const by0=S=>topH||(topH=hAt(S[0],S[1]));
 function props(){mine();gnomeTrail();brook();lake();alp();jump();outrun();park();village();heights();sights();plants();smoke();sky();flush();show()}
 return {props,live}
})());
