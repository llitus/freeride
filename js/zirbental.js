// Freeride · Zirbental (since 1.8.46): the second map. Small (2.5 km across) and full of detail, built from nothing.
// This file holds its shape and its plan: mountain, runs, lifts, woods and place names. What stands on it is in zirbental-build.js.
// ZT (core.js) says that this map is loaded. The old map never touches any of this; both share all other code.
//
// The mountain is drawn like a map: ridges and streams are lines with heights, in between a smooth surface is stretched
// (sum of cones over the points of those lines). So every run lies in a hollow or on a spur made for it. x = east, z = south, metres.
const Zirbe=(()=>{
 const RIDGE=[
  // main crest with the Zirbenkogel in the middle
  [[-1250,-560,330],[-1000,-600,392],[-800,-650,458],[-620,-690,500],[-480,-760,536],[-300,-800,520],[-60,-830,592],[150,-795,548],[330,-750,514],[520,-690,478],[720,-630,450],[960,-560,398],[1250,-500,330]],
  // west spur: the lift stands at its head, the Westgrat runs down its back
  [[-480,-760,536],[-560,-600,492],[-615,-450,446],[-640,-300,388],[-640,-150,330],[-615,0,280],[-590,150,232],[-560,300,180],[-530,450,132],[-500,600,92],[-470,700,70]],
  // middle spur: Hirschsprung
  [[-60,-830,592],[-45,-735,556],[-20,-600,484],[20,-460,412],[40,-320,352],[55,-180,298],[70,-40,250],[80,100,206],[85,240,164],[75,380,124],[60,520,90],[35,660,62],[0,770,44]],
  // east spur: Sonnseite outside, Almwiese inside
  [[520,-690,478],[545,-560,448],[540,-430,418],[520,-350,398],[555,-220,352],[580,-80,304],[590,60,258],[595,200,212],[590,340,166],[570,480,124],[530,620,84],[470,740,52]]
 ];
 const STREAM=[
  // west bowl: Hexenkessel down to the middle lift, then the brook of the Bachweg
  [[-250,-730,508],[-290,-620,430],[-320,-480,344],[-330,-340,270],[-325,-200,212],[-315,-60,168],[-305,70,140],[-300,170,130],[-290,280,110],[-285,400,88],[-280,530,68],[-265,660,57],[-250,770,46]],
  // east valley: the ski jump lies in it, its heights follow the old Adlerschanze
  [[250,-700,470],[285,-560,420],[300,-420,384],[300,-290,366],[300,-230,340],[300,-180,318],[300,-130,293],[300,-84,277],[300,-50,252],[300,-15,230],[300,25,204],[300,60,184],[300,95,169],[300,140,152],[300,200,137],[300,285,119],[305,400,99],[310,550,76],[310,690,55],[315,800,40]],
  // little valley between middle spur and ski jump: Zirbenpark
  [[190,-250,318],[190,-100,262],[190,50,205],[188,170,152],[188,260,126],[186,380,104],[182,520,79],[178,660,56],[175,790,40]],
  // outside the west spur: Zauberwald
  [[-760,-420,390],[-790,-250,322],[-800,-60,262],[-800,130,210],[-790,300,165],[-750,470,122],[-670,610,92],[-560,700,76],[-446,745,64],[-330,778,53],[-190,798,44]],
  // outside the east spur
  [[700,-450,392],[740,-260,320],[745,-60,262],[740,130,214],[725,300,166],[690,460,124],[630,620,84],[560,740,56]]
 ];
 const SPOT=[
  // the alp: a shelf under the east spur
  [450,40,262],[500,30,264],[420,80,248],[480,100,244],[400,-120,308],[430,-250,352],[430,250,176],[440,420,128],[420,600,84],
  // valley floor with the village, falling gently to the south
  [-600,860,50],[-420,870,40],[-200,852,38],[-40,845,37],[120,850,37],[330,846,37],[480,860,40],[650,870,46],
  [-600,960,36],[-400,960,23],[-200,960,25],[40,960,26],[250,950,28],[450,950,34],[700,960,44],
  [-600,1060,32],[-420,1040,18],[-300,1040,18],[-160,1050,20],[40,1050,21],[250,1050,23],[450,1060,32],
  [-420,1130,22],[-220,1130,18],[40,1130,17],[230,1140,22],[420,1150,40],[-600,1160,40],
  // the wooded slope across the valley, open where the road leaves
  [-500,1230,66],[-280,1240,52],[-120,1240,28],[30,1245,14],[170,1240,36],[360,1240,72],[600,1240,96],
  // edges
  [-1000,-350,330],[-1000,-100,268],[-1010,200,205],[-980,480,150],[-930,740,104],[-900,980,72],[-920,1200,104],[-1250,-250,300],[-1250,150,250],[-1250,600,190],[-1250,1000,150],
  [980,-340,330],[980,-80,272],[960,200,214],[930,470,160],[900,720,112],[900,960,86],[930,1200,130],[1250,-200,310],[1250,200,270],[1250,650,200],[1250,1050,170],
  // behind the crest
  [-1000,-900,300],[-600,-980,350],[-200,-1050,380],[200,-1030,360],[600,-930,330],[1000,-850,300],[-900,-1250,240],[-300,-1250,260],[300,-1250,260],[900,-1250,240]
 ];
 // Peaks around the map: [x, z, height, half width, half depth].
 const PEAKS=[[-120,-2180,1240,1180,900],[-1560,-1760,1120,1130,1000],[-2350,-260,980,1020,1230],[1620,-1680,1330,1180,1060],[2420,120,1080,1080,1250],[-2050,1950,800,1100,1000],[2080,1980,900,1080,1050],
  [-1330,-3260,1500,1590,1400],[1590,-3410,1700,1950,1500],[3550,-1290,1450,1630,1660],[-3710,-1190,1250,1590,1330],[-3805,1180,1005,1490,1270],[3710,1750,1120,1580,1500],[210,4960,1290,2070,1790],[-1730,3740,891,1480,1350],[1840,3850,935,1470,1440],
  [-3290,4400,1510,2200,1950],[4500,3830,1780,2250,1850],[4910,-2800,1860,2520,2410],[-4720,-3940,1980,2370,2810],[-340,-5260,1900,2970,2170]];
 const STEP=105,SOFT=52,R=1760,GRID=16,M=Math.round(2*R/GRID)+1;let map=null;
 function stretch(){
  const X=[],Z=[],H=[],put=(x,z,h)=>{for(let i=0;i<X.length;i++)if(Math.hypot(X[i]-x,Z[i]-z)<34)return;X.push(x);Z.push(z);H.push(h)};
  for(const L of [...RIDGE,...STREAM])for(let i=0;i<L.length;i++){put(...L[i]);if(i+1<L.length){const a=L[i],b=L[i+1],n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/STEP);for(let k=1;k<n;k++)put(...[0,1,2].map(j=>lerp(a[j],b[j],k/n)))}}
  for(const s of SPOT)put(...s);
  // Outside the plan the surface follows the far mountains, so both meet without a step.
  for(let i=0;i<32;i++){const a=i/32*TAU,q=1660/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a))),x=Math.sin(a)*q,z=Math.cos(a)*q;put(x,z,alpineHorizon(x,z))}
  // Heights = sum of cones with rounded tips; the weights come from a plain linear system.
  const n=X.length,A=[],k=(i,x,z)=>Math.sqrt((X[i]-x)**2+(Z[i]-z)**2+SOFT*SOFT);
  for(let i=0;i<n;i++){const r=new Float64Array(n+2);for(let j=0;j<n;j++)r[j]=k(j,X[i],Z[i]);r[i]-=2.2;r[n]=1;r[n+1]=H[i];A.push(r)}
  {const r=new Float64Array(n+2).fill(1);r[n]=r[n+1]=0;A.push(r)}
  for(let c=0;c<=n;c++){let p=c;for(let r=c+1;r<=n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];
   for(let r=c+1;r<=n;r++){const f=A[r][c]/A[c][c];if(f)for(let j=c;j<=n+1;j++)A[r][j]-=f*A[c][j]}}
  const W=new Float64Array(n+1);for(let r=n;r>=0;r--){let s=A[r][n+1];for(let j=r+1;j<=n;j++)s-=A[r][j]*W[j];W[r]=s/A[r][r]}
  map=new Float32Array(M*M);for(let j=0;j<M;j++)for(let i=0;i<M;i++){const x=i*GRID-R,z=j*GRID-R;let s=W[n];for(let q=0;q<n;q++)s+=W[q]*k(q,x,z);map[j*M+i]=s}
 }
 const cubic=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
 function plan(x,z){if(!map)stretch();const a=clamp((x+R)/GRID,1,M-3),b=clamp((z+R)/GRID,1,M-3),i=a|0,j=b|0,u=a-i,v=b-j,q=r=>{const o=(j+r)*M+i;return cubic(map[o-1],map[o],map[o+1],map[o+2],u)};return cubic(q(-1),q(0),q(1),q(2),v)}
 // Frozen lake west of the village: an oval with a wavy shore. shore() is the distance to it in metres, negative on the ice.
 const LAKE={x:-318,z:1046,a:78,b:50,y:17.2};
 function shore(x,z){const dx=x-LAKE.x,dz=z-LAKE.z,t=Math.atan2(dz/LAKE.b,dx/LAKE.a),k=1+.07*Math.sin(t*2+.6)+.05*Math.sin(t*3+2)+.025*Math.sin(t*5);return (Math.hypot(dx/LAKE.a,dz/LAKE.b)/k-1)*(LAKE.a*LAKE.b)/Math.hypot(LAKE.b*Math.cos(t),LAKE.a*Math.sin(t))}
 function land(x,z){
  const far=Math.max(Math.abs(x),Math.abs(z)),w=sstep(1290,1700,far+60*noise(x*.002+3,z*.002));let h=w<1?plan(x,z):0;
  if(w<1){
   // Small shape on top of the plan: rolling snow, buttresses and gullies in the high faces; hardly any in the valley.
   const up=sstep(48,150,h),crag=sstep(330,520,h)+.8*sstep(-880,-1000,z);
   h+=up*(5.5*fbm(x*.0085+4,z*.0085-9,3)+1.2*noise(x*.045,z*.045))+crag*(30*(ridged(x*.0062+2,z*.0062+7,4)-.62)-9*Math.abs(noise(x*.017,z*.017)))+.5*(1-up)*noise(x*.02,z*.02);
   const s=shore(x,z);if(s<46)h=lerp(LAKE.y-(s<0?.25*sstep(0,-6,s):0)+Math.max(0,s)*.05,h,sstep(0,46,s))
  }
  return w>0?lerp(h,alpineHorizon(x,z),w):h
 }
 // ---------- runs and lifts ----------
 // s: width is half the run; key keeps best times apart; pace: speed of the avalanche; woods: close calls with trees count.
 const run=(name,diff,key,w,pts,o)=>({name,key,w,pts,groom:diff==='gelb'?0:1,timed:1,high:true,diff,col:DIFF[diff][0],label:'',...o});
 const RUNS=()=>[
  run('Hirschsprung','rot','z-hirsch',17,[[-26,-716],[-2,-690],[8,-650],[-12,-590],[12,-520],[44,-455],[22,-380],[14,-310],[56,-240],[84,-170],[58,-95],[38,-20],[74,60],[104,140],[84,225],[50,300],[56,385],[86,460],[66,545],[24,620],[14,690],[-8,745],[-34,800]],{label:'From the summit down the middle spur · long swings and rollers'}),
  run('Sonnseite','blau','z-sonn',18,[[-26,-722],[20,-734],[80,-744],[150,-742],[230,-722],[310,-706],[390,-694],[470,-668],[545,-628],[606,-566],[640,-490],[660,-400],[706,-310],[720,-215],[676,-125],[660,-35],[712,60],[728,160],[688,255],[650,345],[676,440],[668,530],[604,605],[552,676],[478,714],[404,734],[362,766],[337,802]],{steep:.36,grade:[.07,.35],label:'Along the sunny crest and down the east flank · the longest run'}),
  run('Hexenkessel','lila','z-kessel',16,[[-30,-714],[-56,-702],[-94,-692],[-140,-680],[-196,-650],[-246,-600],[-262,-535],[-300,-480],[-352,-425],[-352,-355],[-302,-295],[-292,-225],[-332,-160],[-336,-90],[-306,-25],[-300,40],[-302,104]],{label:'Through the witches’ bowl · steep, wide turns below the crest'}),
  run('Teufelsrinne','schwarz','z-teufel',12,[[-590,-398],[-566,-384],[-530,-366],[-492,-330],[-472,-282],[-446,-236],[-404,-198],[-392,-146],[-400,-92],[-372,-40],[-338,10],[-318,60],[-312,106]],{label:'Moguls and rock walls · steep all the way'}),
  run('Westgrat','blau','z-stollen',15,[[-616,-386],[-634,-352],[-652,-306],[-640,-250],[-606,-196],[-604,-136],[-640,-82],[-652,-24],[-620,34],[-580,84],[-560,142],[-572,206],[-590,268],[-560,330],[-514,378],[-500,440],[-514,505],[-486,572],[-430,628],[-366,676],[-300,722],[-230,756],[-160,778],[-104,796]],{steep:.36,grade:[.08,.34],label:'Down the west spur and through the rock tunnel'}),
  run('Zauberwald','gelb','z-zauber',30,[[-636,-398],[-664,-376],[-706,-334],[-752,-274],[-792,-200],[-812,-110],[-786,-20],[-770,70],[-806,160],[-820,250],[-786,340],[-742,420],[-724,500],[-676,576],[-606,640],[-530,692],[-446,736],[-356,768],[-262,790],[-180,800],[-116,806]],{woods:1,pace:14,label:'Powder between old stone pines · find your own line'}),
  run('Bachweg','gruen','z-wichtel',10,[[-268,206],[-262,240],[-270,282],[-246,326],[-216,374],[-220,428],[-250,476],[-250,530],[-214,578],[-190,630],[-196,682],[-172,730],[-128,768],[-84,794]],{label:'Gentle forest run along the brook'}),
  run('Almwiese','gruen','z-alm',18,[[474,-304],[500,-270],[546,-242],[578,-206],[560,-166],[502,-144],[440,-128],[400,-96],[405,-56],[452,-34],[520,-22],[572,10],[573,56],[522,88],[456,100],[406,130],[400,170],[440,202],[508,216],[568,244],[582,290],[542,326],[472,340],[416,366],[404,406],[440,442],[504,460],[544,496],[534,540],[480,566],[426,594],[410,634],[420,682],[396,726],[358,766],[336,802]],{steep:.3,grade:[.09,.27],label:'Wide and sunny past the Zirbenalm · made for the first turns'}),
  run('Zirbenpark','pink','z-park',17,[[190,262],[190,330],[188,420],[185,520],[182,620],[179,700],[176,782]],{park:1,pace:16,label:'Snow park · boxes, rails and kickers in three sizes'}),
  run('Falkenschanze','pink','z-schanze',19,[[470,-302],[456,-277],[418,-264],[372,-270],[334,-282],[308,-276],[300,-252],[300,-200],[300,-140],[300,-80],[300,-10],[300,60],[300,130],[300,210],[302,290],[312,370],[322,450],[318,530],[308,610],[308,690],[318,750],[330,802]],{jump:300,label:'K 120 ski jump · straight in, long landing, easy way out'})
 ];
 // Narrow ways from one run to another (since 1.8.48). They are no runs of their own: no name, times, gates or place in the lists.
 // But their heights are solved together with those of the runs (relief.js) and their snow is groomed, so nothing has an edge where they
 // meet. Both ends lie well inside the bed of a run. w: half width.
 const link=(from,to,w,pts,o)=>({name:from+' → '+to,from,to,w,pts,groom:1,link:true,diff:'blau',steep:.36,...o});
 const LINKS=[
  link('Hexenkessel','Bachweg',9,[[-304,78],[-300,104],[-287,132],[-275,160],[-270,186],[-267,212],[-263,236]]),
  link('Sonnseite','Almwiese',5,[[676,-118],[661,-88],[645,-62],[624,-40],[602,-18],[585,8],[575,34],[569,56]]),
  link('Almwiese','Sonnseite',5,[[568,243],[584,268],[599,294],[614,322],[632,350],[649,378],[662,404],[671,430]]),
  link('Hirschsprung','Zirbenpark',5,[[72,246],[64,268],[69,288],[88,302],[114,310],[142,315],[168,321],[182,332],[187,345]])
 ];
 const LIFT=()=>[
  {name:'Zirbenbahn',kind:'cabin',a:[-46,846],b:[-44,-742]},
  {name:'Kesselgratbahn',a:[-300,170],b:[-606,-412],left:1},
  {name:'Almbahn',a:[330,848],b:[440,-322]},
  {name:'Fichtenlift',kind:'tow',a:[226,806],b:[226,250],left:1}
 ];
 // ---------- woods and names ----------
 // How thick the forest stands, 0 to 1: closed on the flanks, thinner towards the tree line at 400 m, clear in the village.
 function forest(x,z,h){
  const n=fbm(x*.0062+21,z*.0062-14,3),top=1-sstep(330,430,h+34*noise(x*.009,z*.009));
  if(top<=0)return 0;let d=sstep(-.2,.12,n);
  d=Math.max(d,sstep(1165,1205,z)*sstep(-.4,-.1,n)*sstep(46,80,Math.abs(x-20)));   // across the valley
  // Closed groves with clearings between them instead of an even scatter; up high more clearings than trees.
  d*=sstep(-.07,.07,fbm(x*.0125-5,z*.0125+9,2)+.03-.3*sstep(220,400,h));
  // The two runs through the woods keep theirs, with small glades.
  d=Math.max(d,(1-sstep(-600,-520,x))*sstep(-330,-240,z)*sstep(-.45,-.1,n)); // Zauberwald
  d=Math.max(d,(1-sstep(150,190,Math.abs(x+215)))*sstep(240,300,z)*(1-sstep(740,790,z))*.95*sstep(-.32,-.12,noise(x*.017,z*.017)));     // Bachweg
  // Towards the edge the woods go over into those of the hills around.
  {const R=Math.max(Math.abs(x),Math.abs(z));if(R>980)d=lerp(d,grove(x,z,h),sstep(980,1190,R))}
  d*=1-(1-sstep(75,120,Math.hypot(x-462,(z-62)*1.1)))*.97;                                       // meadow of the alp
  const vil=sstep(800,850,z)*(1-sstep(1130,1175,z))*(1-sstep(440,560,Math.abs(x-20)));
  return d*top*(1-.98*vil)
 }
 // Woods of the hills outside the map (since 1.8.47): dark closed forest with ragged edges and lanes swept clear by avalanches.
 function grove(x,z,h){
  const line=1-sstep(300,430,h+90*noise(x*.0045+2,z*.0045)+30*noise(x*.02,z*.02));if(line<=0)return 0;
  const n=fbm(x*.0021+3,z*.0021-7,3)+.22*noise(x*.011,z*.011)+.1*noise(x*.034,z*.034);
  return sstep(-.05,.05,n+.13-.3*sstep(150,400,h))*line
 }
 function region(x,z,h){
  if(shore(x,z)<6)return 'Zirbensee';
  if(z>822&&Math.abs(x)<520)return 'Village';
  if(z>840)return 'Valley floor';
  if(h>470)return Math.hypot(x+60,z+830)<130?'Zirbenkogel':'Main crest';
  if(x<-660)return 'Zauberwald';if(x<-420)return 'West spur';if(x<-110)return z<120?'Hexenkessel':'Brook woods';
  if(x<130)return 'Middle spur';if(x<390)return z<200?'Falcon valley':'East valley';if(x<640)return Math.hypot(x-462,z-62)<120?'Zirbenalm':'Alm slope';return 'Sunny flank'
 }
 // ---------- small shapes cut into the finished ground (called by genPistes) ----------
 // The tunnel runs through the west spur: TUNNEL is where, carve heaps the mountain up over it. BROOK is the bed of the stream.
 const TUNNEL={run:'Westgrat',from:428,len:78,A:{R:17.5,H:7.6,Y0:2.6},text:['ROCK TUNNEL','Westgrat · lights on']};
 const BROOK=[[[-314,236],[-293,262],[-298,300],[-276,338],[-246,384],[-248,428],[-277,476],[-277,532],[-244,584],[-218,634],[-222,668]],[[-330,846],[-343,880],[-334,918],[-322,952],[-319,966]]];
 const smooth=(P,step)=>{const c=new T.CatmullRomCurve3(P.map(([x,z])=>new V3(x,0,z)),false,'centripetal');return c.getSpacedPoints(Math.round(c.getLength()/step)).map(v=>[v.x,v.z])};
 function around(x0,x1,z0,z1,f){for(let j=Math.floor(gxOf(z0));j<=gxOf(z1);j++)for(let i=Math.floor(gxOf(x0));i<=gxOf(x1);i++)f(j*NV+i,axis[i],axis[j])}
 function carve(){
  const p=PISTES.find(q=>q.name===TUNNEL.run),s0=Math.round(TUNNEL.from/p.ds),n=Math.round(TUNNEL.len/p.ds),R=TUNNEL.A.R;let a=1e9,b=-1e9,c=1e9,d=-1e9;
  for(let i=s0;i<=s0+n;i++){a=Math.min(a,p.X[i]);b=Math.max(b,p.X[i]);c=Math.min(c,p.Z[i]);d=Math.max(d,p.Z[i])}
  around(a-70,b+70,c-70,d+70,(v,x,z)=>{let best=1e9,k=0;for(let i=s0-4;i<=s0+n+4;i++){const e=(p.X[i]-x)**2+(p.Z[i]-z)**2;if(e<best){best=e;k=i}}
   const o=Math.abs((z-p.Z[k])*p.DX[k]-(x-p.X[k])*p.DZ[k]),u=(k-s0)*p.ds+(x-p.X[k])*p.DX[k]+(z-p.Z[k])*p.DZ[k],e=Math.min(u,n*p.ds-u);if(e<=0)return;
   // Level floor from wall to wall, so the snow meets the rock in a clean line.
   if(o>9&&o<R+4.4){const t=clamp(s0+u/p.ds,0,p.n-1),i=t|0;HG[v]=lerp(HG[v],lerp(p.G[i],p.G[i+1],t-i),sstep(9,14,o)*sstep(0,12,e)*(1-sstep(R+2.4,R+4.4,o)))}
   if(o<R+2.4)return;
   const want=p.G[k]+(10.6+1.5*noise(x*.06,z*.06))*sstep(R+2.4,R+9,o)-.62*Math.max(0,o-R-11);if(want>HG[v])HG[v]+=(want-HG[v])*sstep(0,13,e)});
  for(const B of BROOK){const S=smooth(B,2);around(-370,-190,B[0][1]-8,B.at(-1)[1]+8,(v,x,z)=>{let q=1e9,k=0;for(let i=0;i<S.length;i++){const e=Math.hypot(S[i][0]-x,S[i][1]-z);if(e<q){q=e;k=i}}
   if(q<6)HG[v]-=1.25*(1-sstep(1.2,5,q))*sstep(0,6,Math.min(k,S.length-1-k))})}
  around(LAKE.x-100,LAKE.x+100,LAKE.z-75,LAKE.z+75,(v,x,z)=>{const s=shore(x,z);if(s<3)HG[v]=lerp(LAKE.y-.3,HG[v],sstep(0,3,s))})
 }
 // Streets of the village: points, width, metres between lamps.
 const ROADS=[
  [[[-222,1000],[-190,996],[-140,985],[-70,974],[0,967],[40,968],[110,972],[180,966],[250,952],[308,938],[350,918]],8,26],
  [[[350,918],[361,896],[360,872]],6,24],[[[0,967],[3,945],[-4,920],[-12,896],[-17,870]],6,24],[[[180,966],[184,934],[187,900],[192,868],[200,836]],5,28],
  [[[40,1014],[42,1034],[47,1056],[49,1078],[55,1104],[69,1132],[80,1158]],6.5,28],[[[40,967],[40,986]],7],[[[79.5,1157],[80,1159]],16],
  // west: the lake path to the boathouse, and the lane behind the shop
  [[[-220,1000],[-240,986],[-268,975],[-300,973],[-334,977],[-366,988],[-388,1003]],3,30],
  [[[-160,990],[-168,962],[-158,936],[-136,918],[-108,910],[-80,911],[-52,917],[-28,924],[-4,921]],3,34],
  [[[-108,910],[-104,930],[-108,952],[-116,981]],3],
  [[[-190,996],[-193,1020],[-180,1042],[-156,1052],[-130,1048],[-108,1040],[-84,1034],[-66,1031]],3,36],
  // round the church, like in every old village
  [[[24,1003],[7,1005],[-10,1010],[-23,1022],[-39,1030],[-57,1031],[-72,1025],[-82,1010],[-84,992],[-82,977]],3.4,32],
  // east
  [[[4,932],[26,918],[54,908],[84,906],[108,914],[120,936],[118,971]],3,34],
  [[[112,922],[134,912],[160,908],[186,906]],3,36],
  [[[250,952],[250,928],[262,906],[286,894],[314,892],[340,902],[352,914]],3,34],
  [[[56,1003],[74,1008],[92,1015],[110,1020],[128,1020],[145,1015],[156,1002],[160,985],[160,968]],3.4,32],
  [[[145,1015],[165,1022],[188,1022],[210,1012],[228,996],[238,976],[236,956]],3,36],
  // south
  [[[-23,1021],[-17,1038],[-14,1055],[-12,1070],[-9,1088],[2,1098],[19,1101],[37,1099],[54,1101]],3,34],
  [[[110,1020],[107,1036],[110,1053],[105,1068],[93,1077],[76,1078],[61,1080],[49,1077]],3,34]
 ];
 // House places wanted (the plan finds the best spot beside the nearest lane): x, z, width, depth, height, big.
 const HOMES=[[-176,975,9.4,7.4,5.4],[-150,942,8.6,7.2,5.2],[-126,902,9,7.6,5.4],[-90,926,8.4,7.2,4.8],[-62,900,9.4,7.8,5.6],[-28,908,8.2,7,4.8],[-96,946,8.8,7.4,5.4],[-206,1014,9.6,7.8,5.6],[-168,1036,8.8,7.2,5],[-140,1064,9.4,7.6,5.5],[-112,1026,8.6,7.2,5.2],[-92,1048,9,7.4,4.8],[-56,1046,8.8,7.4,5.4],
  [22,934,8.4,7,5],[44,894,9.4,7.6,5.6],[72,920,8.8,7.2,5.4],[98,896,9,7.4,4.8],[134,934,8.6,7.2,5.3],[148,896,9.2,7.6,5.6],[170,922,8.4,7,5],[236,934,9,7.4,5.4],[272,920,8.8,7.2,5],[290,878,9.4,7.8,5.6],[322,912,8.8,7.2,5.2],[220,980,9.6,7.8,5.6],[204,1026,9,7.4,5.2],[176,1008,8.8,7.2,5.4],[176,1038,9.4,7.6,5],
  [80,1034,9.2,7.6,5.4],[124,1048,8.6,7.2,5.2],[92,1094,9,7.6,5.6],[72,1060,8.8,7.2,4.8],[24,1050,9.2,7.6,5.4],[-32,1064,8.8,7.4,5.2],[6,1078,9,7.4,5],[-24,1096,9.4,7.8,5.6],[18,1120,8.8,7.2,5.2],[88,1122,9.2,7.6,5.4],[-196,972,8.8,7.2,5]];
 // Mountain huts: the Zirbenalm inside the loop of the Almwiese, the Kesselhütte beside the middle lift.
 const LODGES=[[496,34,16,11,6,0,true],[-246,182,12,9,5,PI*1.25,true]];
 // Names on the trail map: x, z, name, symbol, smallest scale.
 const PLACES=[[496,34,'Zirbenalm','house',.1],[-246,182,'Kesselhütte','house',.2],[-318,1046,'Zirbensee','lake',.2],[-60,-830,'Zirbenkogel','peak',.2]];
 if(ZT){
  PISTES.splice(0,PISTES.length,...RUNS());LIFTS.splice(0,LIFTS.length,...LIFT());
  for(const p of PISTES)RATING[p.name]=p.diff
 }
 return {LINKS,land,forest,grove,region,shore,carve,smooth,LAKE,PEAKS,TUNNEL,BROOK,ROADS,HOMES,LODGES,PLACES}
})();
