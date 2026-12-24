// Freeride · Zirbental, what stands on the map (since 1.8.46): the loading steps of the second map, its jumps, park, woods and
// rocks. Shape and plan: zirbental.js. Plants, animals, huts and everything else that is only there to be looked at: zirbental-props.js.
Object.assign(Zirbe,(()=>{
 // Tables of the old map that other files read. They are emptied and filled with the places of this one.
 function tables(){
  const fill=(list,now)=>list.splice(0,list.length,...now);
  fill(HUTS,Zirbe.LODGES);fill(VHOMES,Zirbe.HOMES);VBIG[2]=[-112,1004,8,6];
  fill(GOALS,[
   {runs:['Almwiese','Falkenschanze','Sonnseite'],x:336,z:786,yaw:-8,span:31},
   {runs:['Westgrat','Zauberwald','Bachweg'],x:-134,z:787,yaw:74,span:33},
   {runs:['Hexenkessel','Teufelsrinne'],x:-307,z:92,yaw:2,span:26}]);
  for(const n in SWELLS)delete SWELLS[n];
  Object.assign(SWELLS,{Hirschsprung:3,Sonnseite:4,Almwiese:2});
  hill.x=300;hill.z=-84
 }
 const run=name=>PISTES.find(p=>p.name===name);
 // Place on a run: s metres from the start, o metres to the side (positive = left when looking down).
 // Between two points of the line it interpolates (pisteAt jumps from point to point).
 const spot=(p,s,o=0)=>{const q=clamp(s/p.ds+(p.i0||0),0,p.n),i=Math.min(p.n-1,Math.floor(q)),t=q-i,m=k=>lerp(p[k][i],p[k][i+1],t);let dx=m('DX'),dz=m('DZ');const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;return {x:m('X')-dz*o,z:m('Z')+dx*o,dx,dz}};
 // The clear line through the Zauberwald: it swings from side to side, a second one runs opposite. Trees keep off both.
 const lane=s=>13*Math.sin(s*.0175)+4*Math.sin(s*.047+1);
 const inWood=(p,x,z)=>{let b=1e9,k=0;for(let i=0;i<=p.n;i+=2){const d=(p.X[i]-x)**2+(p.Z[i]-z)**2;if(d<b){b=d;k=i}}return {s:k*p.ds,o:(z-p.Z[k])*p.DX[k]-(x-p.X[k])*p.DZ[k],d:Math.sqrt(b)}};

 // ---------- jumps, park, moguls, drifts ----------
 function features(){
  const all=[],put=f=>{regFeat(f);all.push(f);return f},ext=f=>{f.ext=true;return put(f)};
  buildHill(put);
  const at=(n,s,o)=>spot(run(n),s,o),
   jump=(n,s,o,kh,l,gap,land,hw)=>{const a=at(n,s,o);return ext(mkJump(a.x,a.z,a.dx,a.dz,kh,l,gap,land,hw))},
   side=(n,s,sd,kh)=>{const p=run(n),a=spot(p,s,sd*(p.w-3.2)),g=sd*-.22,c=Math.cos(g),q=Math.sin(g);ext(mkLip(a.x,a.z,a.dx*c-a.dz*q,a.dz*c+a.dx*q,kh,10,4.2))},
   moguls=(n,s,o,L,hw,A)=>{const a=at(n,s,o);ext(mkMoguls(a.x,a.z,a.dx,a.dz,L,hw,A,true))},
   roll=(n,s,o,kh,L,hw)=>{const a=at(n,s,o);ext(mkRoller(a.x,a.z,a.dx,a.dz,kh,L,hw))};
  // Red and blue runs: hits at the outer edge, the middle always stays free.
  side('Hirschsprung',300,1,1.5);side('Hirschsprung',640,-1,1.7);side('Hirschsprung',985,1,1.6);side('Hirschsprung',1290,-1,1.5);
  side('Sonnseite',900,1,1.4);side('Sonnseite',1330,-1,1.5);side('Sonnseite',1760,1,1.4);side('Westgrat',300,-1,1.3);side('Westgrat',860,1,1.4);side('Westgrat',1080,-1,1.3);
  // Children's waves beside the green run, three gentle humps on the Bachweg.
  for(const s of [1660,1674,1688,1702])roll('Almwiese',s,-10.5,.55,13,4);
  for(const s of [150,330,520])roll('Bachweg',s,0,.45,14,7);
  // Teufelsrinne: moguls on alternate sides with a smooth lane beside them. Hexenkessel: one field and one drop, both on one side.
  moguls('Teufelsrinne',150,3.4,40,7.6,.5);moguls('Teufelsrinne',300,-3.4,42,7.6,.52);moguls('Teufelsrinne',455,3.4,36,7.6,.48);
  moguls('Hexenkessel',560,-7,34,7.5,.46);{const a=at('Hexenkessel',300,9);ext(mkCliff(a.x,a.z,a.dx,a.dz,2.2,3.6))}
  // Zauberwald: wind drifts, pillows on buried stones and two drops, all beside the clear line.
  withSeed(8811,()=>{const p=run('Zauberwald');
   for(let s=120,i=0;s<p.L-160;s+=44+rnd()*22,i++){const sd=lane(s)>0?-1:1,a=spot(p,s,sd*(8+rnd()*13));if(featH(a.x,a.z)>.05)continue;
    ext(i%3===0?mkPillow(a.x,a.z,.9+rnd()*.8,3.4+rnd()*2):mkDrift(a.x,a.z,.8+rnd()*.7,4+rnd()*2.4))}
   for(const [s,sd,kh] of [[262,1,2.6],[590,-1,3.2],[930,1,2.4]]){const a=spot(p,s,sd*17);if(featH(a.x,a.z)<.3)ext(mkCliff(a.x,a.z,a.dx,a.dz,kh,4.5))}});
  // Zirbenpark: from the easy row at the top to the big table in the middle of the last third. Three lines side by side.
  {const n='Zirbenpark',box=(s,o,l,t=.45)=>{const a=at(n,s,o);mkRail('box',a.x,a.z,a.dx,a.dz,l,t)},rail=(s,o,l,t=.8)=>{const a=at(n,s,o);mkRail('rail',a.x,a.z,a.dx,a.dz,l,t)},PJ={s:[1.4,6.5,5,9,3.6],m:[2,9,7.5,13,4.4],l:[2.7,12,10,18,5]},
    j=(s,o,k)=>jump(n,s,o,...PJ[k]);
   box(40,-7,9);rail(42,7,9,.6);
   j(96,-11,'s');j(96,-1.6,'m');j(96,9.8,'l');
   box(168,-8,10);rail(170,0,12);box(168,8,8,.6);
   j(236,-10.6,'l');j(236,.4,'m');j(236,10.6,'s');
   rail(304,-8,13,.9);box(306,1,11);roll(n,306,10.5,.9,10,4);roll(n,318,10.5,.9,10,4);
   {const a=at(n,376,0);ext(mkJump(a.x,a.z,a.dx,a.dz,3,14,11.5,20,6))}j(376,-12.6,'s');
   box(446,-6,12);rail(446,6,12)}
  // Natural lips on open slopes away from the runs.
  withSeed(4477,()=>{const free=(x,z,r)=>EDGE[vIdx(x,z)]>r&&!nearLift(x,z,r)&&Zirbe.shore(x,z)>60&&z<780;
   for(let i=0,n=0;i<900&&n<(MOBILE?8:14);i++){const x=(rnd()*2-1)*900,z=-820+rnd()*1500;if(!free(x,z,20))continue;const s=normalAt(x,z,new V3()).y;if(s<.82||s>.97)continue;
    const y=downhillYaw(x,z);ext(mkLip(x,z,Math.sin(y),Math.cos(y),1.3+rnd()*1.1,11+rnd()*5,5+rnd()*4));n++}});
  all.forEach(buildOverlay);EXTF.push(...all.filter(f=>f.ext&&f.mesh));
  genSwells()
 }

 // ---------- woods ----------
 // Kind 0 is the stone pine that gives the valley its name (round crown, only on this map), kind 1 the slender spruce.
 const keepOff=[];// [x, z, radius]: places that must stay open (huts, viewpoints)
 // One landmark per run (since 1.8.47): run, metres from the start, side, metres beside the edge, free radius. Built by sights() in zirbental-props.js.
 const SIGHTS={stag:['Hirschsprung',244,-1,8,15],sun:['Sonnseite',688,-1,8,15],deck:['Sonnseite',1130,1,9,15],witch:['Hexenkessel',128,1,7,13],devil:['Teufelsrinne',30,0,2.8,9],board:['Falkenschanze',716,1,14,14],school:['Almwiese',1470,-1,9,15]};
 const sight=k=>{const [n,s,d,o]=SIGHTS[k],p=run(n);return [p,s,d,spot(p,s,d*(p.w+o))]};
 function woods(){
  const L=[[],[]],q=new T.Quaternion(),seen=new Map(),cell=(x,z)=>Math.floor(x/5)*8192+Math.floor(z/5);
  const alone=(x,z,r)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=seen.get(cell(x+i*5,z+j*5));if(a)for(const t of a)if((t[0]-x)**2+(t[1]-z)**2<r*r)return false}return true};
  const add=(x,z,k,s,c,sink=.15)=>{const h=hAt(x,z),m=new T.Matrix4().compose(new V3(x,h-sink,z),q.setFromEuler(te.set((rnd()-.5)*.06,rnd()*TAU,(rnd()-.5)*.06)).clone(),new V3(s,s*(.85+rnd()*.35),s));
   L[k].push({x,z,m,c});TREES.push(addCol(x,z,.38*s+.15,h+6*s));const key=cell(x,z);(seen.get(key)||seen.set(key,[]).get(key)).push([x,z])};
  for(const h of HUTS)keepOff.push([h[0],h[1],27]);for(const k in SIGHTS)if(SIGHTS[k][2]){const a=sight(k)[3];keepOff.push([a.x,a.z,SIGHTS[k][4]])}keepOff.push([-60,-826,26],[LX,LZ,26]);
  const open=(x,z)=>keepOff.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2])||z>845&&z<1172&&Math.abs(x)<430||Zirbe.shore(x,z)<14;
  withSeed(20461,()=>{
   const N=MOBILE?2900:12500;
   for(let i=0,n=0;i<N*30&&n<N;i++){const x=(rnd()*2-1)*(WORLD-14),z=(rnd()*2-1)*(WORLD-14),v=vIdx(x,z);
    if(EDGE[v]<4||rnd()>DENS[v]*.92||Math.hypot(TGX[v],TGZ[v])>.86||featH(x,z)>.01||nearLift(x,z,9)||open(x,z)||!alone(x,z,2.1))continue;
    // High up almost only stone pines, further down mostly spruce.
    const up=sstep(150,330,HG[v]),k=rnd()<.24+.6*up?0:1;add(x,z,k,(.68+rnd()*.85)*(1-.25*sstep(300,420,HG[v]))*(1+.42*sstep(12,45,EDGE[v])),.86+rnd()*.16);n++}
   // Inside the Zauberwald: old single trees and small groups, never on the two lanes.
   const p=run('Zauberwald');for(let i=0,n=0;i<5200&&n<(MOBILE?210:430);i++){const s=70+rnd()*(p.L-210),o=(rnd()*2-1)*(p.w+3),a=spot(p,s,o),l=lane(s);
    if(Math.abs(o-l)<5.4||Math.abs(o+l*.8)<4.2||featH(a.x,a.z)>.02||nearLift(a.x,a.z,8)||noise(a.x*.03,a.z*.03)<-.28||!alone(a.x,a.z,4.4)||EDGE[vIdx(a.x,a.z)]>2)continue;
    let other=false;for(const r of PISTES)if(r!==p&&r.groom&&inWood(r,a.x,a.z).d<r.w+4){other=true;break}if(other)continue;
    add(a.x,a.z,rnd()<.6?0:1,.8+rnd()*.95,.88+rnd()*.14);n++}
   // A loose row along the edges of the lower runs, so they read as cuts through the forest.
   for(const r of PISTES){if(!r.groom||r.park||r.jump)continue;for(let s=40;s<r.L-70;s+=5)for(const d of [-1,1]){const a=spot(r,s+rnd()*4,d*(r.w+4.6+rnd()*5)),v=vIdx(a.x,a.z);
    if(HG[v]>360||EDGE[v]<4||DENS[v]<.2||rnd()<.35||featH(a.x,a.z)>.01||nearLift(a.x,a.z,9)||open(a.x,a.z)||!alone(a.x,a.z,2.8)||Math.hypot(TGX[v],TGZ[v])>.86)continue;add(a.x,a.z,rnd()<.4?0:1,.75+rnd()*.7,.88+rnd()*.14)}}
  });
  WOODS=L
 }
 // Trees of the hills outside the map: two snowy tiers instead of a plain cone.
 // Seven of them in a clump about 34 m wide; a single tree would look like a dot from the runs.
 function farTree(){// Five sides and no more: ConeGeometry adds a second, empty triangle per side.
  const cone=(q,h)=>{const g=new T.BufferGeometry(),V=[],N=[];for(let i=0;i<5;i++){const a=i/5*TAU,b=(i+1)/5*TAU,m=(a+b)/2,k=q/h;for(const [t,y] of [[a,0],[b,0],[m,h]]){V.push(y?0:Math.sin(t)*q,y,y?0:Math.cos(t)*q);N.push(Math.sin(t),k,Math.cos(t))}}g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));return g};
  const P=[],r=k=>{const v=Math.sin(k*127.1+3.7)*43758.5453;return v-Math.floor(v)};for(let i=0;i<7;i++){const a=i*2.4,d=i?5.5+3.6*Math.sqrt(i)+2*r(i):0,x=Math.cos(a)*d,z=Math.sin(a)*d,s=.85+.55*r(i+20);
   for(const [y,q,h] of i%3?[[0,3.1,11.4]]:[[0,3.3,8],[5,2.2,6.6]])P.push([cone(q,h),(X,Y,Z)=>{const t=(Y/s-y)/h;return t>.6?r(X*3+Z)>.35?'#dbe5ee':'#7f97a0':r(X*7+Z*3+Y)>.72?'#8ba0aa':'#1d382f'},M4(x,y*s,z,s,s,s,i*.9+y)])}return mergeGeos(P)}
 // The first 450 m behind the border can be seen well from the village: single trees there, the same pictures as on the map.
 function rim(){
  const N=MOBILE?2500:13000,S=Firs.make(),L=[[],[]],q=new T.Quaternion();
  withSeed(90210,()=>{for(let i=0,n=0;i<N*6&&n<N;i++){const x=(rnd()*2-1)*1720,z=(rnd()*2-1)*1720,m=Math.max(Math.abs(x),Math.abs(z));if(m<WORLD+5||m>1715)continue;const h=rawH(x,z);if(rnd()>Zirbe.grove(x,z,h)||Math.hypot(rawH(x+7,z)-rawH(x-7,z),rawH(x,z+7)-rawH(x,z-7))/14>.95)continue;
   const s=.95+rnd()*.95;L[rnd()<.24+.6*sstep(150,330,h)?0:1].push([new T.Matrix4().compose(new V3(x,h-.6,z),q.setFromAxisAngle(UPV,rnd()*TAU).clone(),new V3(s,s*(.85+rnd()*.35),s)),.86+rnd()*.16]);n++}});
  const c=new T.Color();L.forEach((l,k)=>{if(!l.length)return;const m=new T.InstancedMesh(S.far[k].geo,S.far[k].mat,l.length);l.forEach(([M,b],i)=>{m.setMatrixAt(i,M);m.setColorAt(i,c.setRGB(b,b,b))});m.frustumCulled=false;m.receiveShadow=true;scene.add(m)})
 }
 // Firs and stone pines between the houses and along the lake, planted last so they leave room for everything else.
 // The old village gets fewer, handed over by growWoods as L: its old trees keep their places (since 1.8.63).
 function gardens(L=WOODS,max=MOBILE?110:230){withSeed(55221,()=>{const q=new T.Quaternion(),homes=VIL.plan.homes;for(let i=0,n=0;i<9000&&n<max;i++){const x=(rnd()*2-1)*470,z=838+rnd()*350,v=vIdx(x,z);
  if(noise(x*.035+9,z*.035)<.02-.25*(z>1090)||EDGE[v]<7||ZT&&Zirbe.shore(x,z)<5||roadInfo(x,z).e<3.4||Math.hypot(x-VIL.sq[0],z-VIL.sq[1])<27||nearLift(x,z,13)||Stations.wayIn(x,z)||Stations.near(x,z,6)||solidNear(x,z,3)||homes.some(h=>Math.hypot(x-h.x,z-h.z)<h.w/2+4.5))continue;
  const s=.62+rnd()*.7,k=rnd()<.3?0:1,h=hAt(x,z);L[k].push({x,z,m:new T.Matrix4().compose(new V3(x,h-.15,z),q.setFromEuler(te.set((rnd()-.5)*.05,rnd()*TAU,(rnd()-.5)*.05)).clone(),new V3(s,s*(.9+rnd()*.3),s)),c:.88+rnd()*.14});TREES.push(addCol(x,z,.38*s+.15,h+6*s));n++}})}
 // Lookout of the paragliders and the weather station on the east crest.
 const LX=420,LZ=-742;

 // ---------- rocks ----------
 function rocks(){
  const mat=MOBILE?new T.MeshLambertMaterial({vertexColors:true}):rockMat(),MAX=MOBILE?520:1500,SEEDS=MOBILE?[1,7]:[1,7,4,12],sets=SEEDS.map(s=>{const m=new T.InstancedMesh(rockGeo(s),mat,MAX);m.castShadow=!MOBILE;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m}),used=SEEDS.map(()=>0),q=new T.Quaternion();let turn=0;
  const drop=(x,z,sx,sy,sz,sink,e)=>{const k=turn++%SEEDS.length;if(used[k]>=MAX)return;const m=new T.Matrix4().compose(new V3(x,gridH(x,z)-sink,z),q.setFromEuler(e),new V3(sx,sy,sz));sets[k].setMatrixAt(used[k]++,m);rockCol(sets[k].geometry,m)};
  const clear=(x,z,e,r)=>EDGE[vIdx(x,z)]>e&&featH(x,z)<.01&&!nearLift(x,z,r)&&!Stations.wayIn(x,z)&&!keepOff.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]);
  withSeed(31337,()=>{
   // Bands of broken strata along the high faces: rows of blocks that follow the contour.
   for(let i=0,n=0;i<4000&&n<(MOBILE?22:70);i++){const x=(rnd()*2-1)*1050,z=-1100+rnd()*900,v=vIdx(x,z),sl=Math.hypot(TGX[v],TGZ[v]);if(HG[v]<330||sl<.55||!clear(x,z,20,20))continue;n++;
    const yaw=Math.atan2(TGX[v],TGZ[v]);for(let j=-2;j<=2;j++){const X=x+Math.cos(yaw)*j*8,Z=z-Math.sin(yaw)*j*8;if(!clear(X,Z,18,18)||rnd()<.15)continue;const r=5+3.5*rnd();drop(X,Z,7+3*rnd(),r*(1.2+.5*rnd()),5.5+2*rnd(),r*.4,te.set(.14*rnd(),yaw+(j&1?PI:0)+.5*(rnd()-.5),.2*(rnd()-.5),'YXZ'))}}
   // Single blocks: many where it is steep, few in the woods and beside the brook.
   for(let i=0,n=0;i<60000&&n<MAX*SEEDS.length*.55;i++){const x=(rnd()*2-1)*(WORLD-10),z=(rnd()*2-1)*(WORLD-10),v=vIdx(x,z),sl=Math.hypot(TGX[v],TGZ[v]),steep=sl>.6||HG[v]>440&&rnd()<.25;
    if(!(steep||rnd()<.025)||z>800&&Math.abs(x)<520||!clear(x,z,steep?12:7,10))continue;const s=steep?1.2+rnd()*rnd()*6:.5+rnd()*1.7;drop(x,z,s*(1+rnd()*.6),s*(.6+rnd()*.5),s*(1+rnd()*.6),s*.35,te.set(rnd()*.5,rnd()*TAU,rnd()*.5));n++}
   // Zauberwald: mossy boulders between the trees. Teufelsrinne: rock walls left and right.
   {const p=run('Zauberwald');for(let i=0,n=0;i<900&&n<34;i++){const s=90+rnd()*(p.L-280),o=(rnd()*2-1)*(p.w-2),l=lane(s),a=spot(p,s,o);if(Math.abs(o-l)<7||Math.abs(o+l*.8)<5.5||featH(a.x,a.z)>.02||nearLift(a.x,a.z,9)||solidNear(a.x,a.z,3)||EDGE[vIdx(a.x,a.z)]>1)continue;
     let near=false;for(const r of PISTES)if(r!==p&&r.groom&&inWood(r,a.x,a.z).d<r.w+6){near=true;break}if(near)continue;const r=1.1+rnd()*1.7;drop(a.x,a.z,r*1.3,r,r*1.1,r*.3,te.set(rnd()*.3,rnd()*TAU,rnd()*.3));n++}}
   {const p=run('Teufelsrinne');for(let s=70;s<p.L-150;s+=9)for(const d of [-1,1]){if(noise(s*.03,d*7)<-.25)continue;const a=spot(p,s,d*(p.w+7.5+3*rnd()));if(EDGE[vIdx(a.x,a.z)]<5||nearLift(a.x,a.z,12))continue;const r=2.6+2.6*rnd();drop(a.x,a.z,r*1.5,r*1.5,r*1.2,r*.45,te.set(.2*rnd(),Math.atan2(a.dx,a.dz)+PI/2+.5*(rnd()-.5),.2*rnd(),'YXZ'))}}
   // Rounded stones along the brook.
   for(const B of Zirbe.BROOK)for(const [x,z] of Zirbe.smooth(B,MOBILE?5:2.4))for(const d of [-1,1]){if(rnd()<.35)continue;const X=x+d*(2.6+rnd()*1.8),Z=z+(rnd()-.5)*2.4,s=.3+rnd()*rnd()*1;if(EDGE[vIdx(X,Z)]<2||roadInfo(X,Z).e<1)continue;drop(X,Z,s*1.4,s*.8,s*1.2,s*.3,te.set(rnd()*.3,rnd()*TAU,rnd()*.3))}
  });
  sets.forEach((m,k)=>tileRocks(m,used[k],SEEDS[k]));EDGE_OLD=HGO=TGXO=TGZO=PREH=null
 }

 // ---------- all steps in order ----------
 async function build(){
  tables();
  setLoad(.06,'Raising mountains');await tick();genBase();
  setLoad(.3,'Grooming runs');await tick();prepLifts();genPistes();markNaturalRuns();
  setLoad(.42,'Spreading snow');await tick();genTerrainMesh();genRing();
  setLoad(.52,'Building jumps');await tick();RS=184601;features();
  setLoad(.58,'Planting stone pines');await tick();woods();rocks();
  setLoad(.7,'Building lifts and village');await tick();RS=184602;genLifts();buildArrows();genPisteDressing();Tunnels.rock(Zirbe.TUNNEL);bendSigns();layTowRuts();
  for(const h of HUTS)chalet(...h);genVillage();
  setLoad(.82,'Decorating the valley');await tick();Zirbe.props();gardens();
  Powder.drawFirst(rig);Lodge.outside();Houses.buildPools();growWoods()
 }
 return {build,gardens,farTree,rim,spot,lane,run,inWood,keepOff,sight,LX,LZ}
})());
