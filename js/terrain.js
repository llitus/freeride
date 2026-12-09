// Freeride Summit · Mountain shape, height grid, feature registry, piste and lift definitions
// The old world inside ±1720 m: unchanged, so every existing run, jump and tree stays where it was.
function baseH(x,z){
 const fl=floorH(x,z);let m=0;
 for(let r=0;r<RIDGES.length;r++){const R=RIDGES[r],iw=2.2/R.w;let best=0;
  for(let i=0;i<R.s.length;i++){const s=R.s[i];if(x<s[7]||x>s[8]||z<s[9]||z>s[10])continue;let t=((x-s[0])*s[3]+(z-s[1])*s[4])*s[6];t=t<0?0:t>1?1:t;
   const ex=x-s[0]-s[3]*t,ez=z-s[1]-s[4]*t,u=Math.sqrt(ex*ex+ez*ez)*iw,rel=s[2]+s[5]*t-fl;if(rel<=0)continue;const c=rel*(1+u)*Math.exp(-u);if(c>best)best=c}
  if(best>0)m=m>0?smax(m,best,70):best}
 let h=fl+m;
 const hi=sstep(260,560,h);
 h+=hi*(ridged(x*.0026+3.1,z*.0026-1.7,4)-.45)*80;
 h+=fbm(x*.0021,z*.0021,3)*40+fbm(x*.009+7,z*.009,3)*7+noise(x*.03-4,z*.03+9)*1.6;
 const tm=sstep(.12,.42,noise(x*.0035+20,z*.0035-11))*.45;
 if(tm>0){const t=h/26,f=Math.floor(t);h=lerp(h,(f+sstep(.3,.72,t-f))*26,tm)}
 const radius=Math.max(Math.abs(x),Math.abs(z));
 if(radius>1240){
  const mix=sstep(1240,2050,radius);
  h=lerp(h,alpineHorizon(x,z),mix)
 }
 // The Nordbogen: a horseshoe of three peaks around a bowl that opens south to the valley.
 if(z< -1060)h=lerp(h,arcH(x,z),arcW(x,z));
 return h}
const ARC={x:40,z:-1120,R:500,in:480};
function arcW(x,z){const dx=x-ARC.x,dz=z-ARC.z,r=Math.hypot(dx,dz),th=Math.atan2(dx,-dz);
 return sstep(1060,1150,-z)*(1-sstep(ARC.R+150,ARC.R+420,r))*(1-sstep(1.75,2.05,Math.abs(th)))}
// Three rocky peaks stand on the rim; the bowl inside is an even funnel for the runs.
function arcPeaks(th){
 const g=(c,w,a)=>a*Math.exp(-(((th-c)/w)**2));
 return g(-.86,.2,175)+g(.36,.17,190)+g(1.05,.2,160)+g(-1.5,.25,40)+g(1.55,.25,35)
}
function arcH(x,z){
 const dx=x-ARC.x,dz=z-ARC.z,r=Math.hypot(dx,dz),th=Math.atan2(dx,-dz),base=415+10*Math.sin(th*5.1)+12*noise(x*.005,z*.005),peak=arcPeaks(th);
 const floor=floorH(x,z)+4+fbm(x*.004,z*.004,3)*8;
 let t,rock;
 if(r<ARC.R){const s=clamp((ARC.R-r)/ARC.in,0,1);t=floor+(base-floor)*Math.pow(1-s,1.5)+peak*Math.pow(1-s,4.5);rock=sstep(.35,.85,Math.pow(1-s,4.5)*peak/60)}
 else{const e=r-ARC.R;t=base+peak*Math.exp(-e/160)-e*.5-e*e*.001;rock=sstep(.35,.85,peak/60)}
 const ribs=ridged(x*.0068+5,z*.0068-2,4)-.45,gully=Math.abs(noise(x*.012+2,z*.012-7));
 return t+(ribs*95-gully*28)*rock+(ridged(x*.0031,z*.0031,3)-.45)*40*rock+fbm(x*.008+3,z*.008,3)*(4+10*rock)
}

// Outlying massifs have broad asymmetric shoulders and independent saddles.
// The river valley to the south stays open between the nearer spurs.
const spires=[
 [-3010,-690,1150,1590,1130],[-3120,580,905,1290,1070],[-2540,1650,645,1290,900],
 [-2130,-2040,920,1160,1620],[-1330,-3060,1370,1590,1680],[100,-2690,816,1340,1300],
 [1590,-3310,1610,1950,1660],[2850,-1890,1030,1330,1560],[3150,-520,1350,1470,1800],
 [2530,1140,770,1090,1310],[3210,2150,1020,1580,1500],[-1730,3140,791,1480,1350],
 [1440,3650,835,1470,1440],[210,4960,1190,2070,1790],[-3290,4400,1510,2200,1950],
 [-4670,2190,1560,1960,2650],[4500,3630,1780,2250,1850],[4910,-2800,1860,2520,2410],
 [-4720,-3940,1980,2370,2810],[-340,-5260,1900,2970,2170]
];
function alpineHorizon(x,z){
 const wx=x+fbm(x*.00068+14,z*.00068,3)*240,wz=z+fbm(x*.00063,z*.00063+27,3)*224;
 let mass=0;
 for(const [cx,cz,peak,w,d] of spires){
  const u=(wx-cx)/w,v=(wz-cz)/d;
  if(Math.abs(u)>1.65||Math.abs(v)>1.65)continue;
  const r=Math.sqrt(u*u+v*v);
  const relief=peak*Math.pow(Math.max(0,1-r*.78),1.42);
  mass=smax(mass,relief,38)
 }
 const valley=42+36*fbm(x*.0014,z*.0014,3);
 const angle=Math.atan2(wx,wz),range=Math.hypot(x,z);
 const distant=sstep(4350,6700,range)*(850+420*Math.sin(angle*7)+260*Math.cos(angle*13));
 const base=Math.max(mass,distant),rough=sstep(25,930,base);
 const ribs=ridged(wx*.00125,wz*.00125,4)-.63;
 const gullies=Math.abs(noise(wx*.0042+12,wz*.0042));
 return valley+base+(32+rough*188)*ribs-rough*78*gullies+fbm(wx*.006,wz*.006,3)*(16+rough*37)
}

// ── The wider range ──────────────────────────────────────────────────────────
// Four new massifs grow around the old valley, each with its own character:
//  Gamskar (west): a broad massif with open powder bowls under the Gamsspitze.
//  Weißgrat (north-west): the highest summit, steep faces and a glacier bowl.
//  Hochkogel (east): a sharp peak with forested spurs and the rounder Kogelkopf.
//  Sonnleiten (south-east): a low wooded dome for long, easy cruising.
// The north-east valley and the low hills in the south-west stay free for later.
// Ridges: [x,z,height,width] polylines. Width grows with relief, so the flanks stay rideable and only the summits turn to rock.
const OW=1720,XR=[
 {p:[[-2760,-1060,815,380],[-2600,-740,770,400],[-2520,-420,935,460],[-2560,-20,790,420],[-2700,430,610,400],[-2610,900,420,380],[-2700,1350,260,360]]},
 {p:[[-2520,-420,935,420],[-2200,-560,700,330],[-1880,-580,470,300],[-1480,-545,489,300]]},
 {p:[[-2520,-420,935,360],[-2260,-90,690,330],[-2080,260,470,310],[-2000,640,250,300],[-2080,980,110,300]]},
 {p:[[-2520,-420,935,380],[-2930,-300,720,380],[-3400,-260,600,420]]},
 {p:[[-2760,-1060,815,360],[-2500,-1380,700,330],[-2280,-1650,540,300],[-1980,-1800,560,300]]},
 {p:[[-1980,-1800,560,300],[-1740,-2100,780,330],[-1380,-2560,1105,420],[-920,-2760,880,400],[-450,-2980,700,420],[150,-3220,640,450]]},
 {p:[[-1380,-2560,1105,380],[-1260,-2180,840,330],[-1080,-1920,610,300],[-760,-1800,420,280]]},
 {p:[[1480,-470,490,300],[1800,-640,450,300],[2110,-870,610,360],[2480,-1180,885,430],[2780,-1330,760,420],[3250,-1440,650,450]]},
 {p:[[2480,-1180,885,380],[2360,-1640,700,350],[2120,-2040,540,330],[1820,-2360,440,330]]},
 {p:[[2480,-1180,885,400],[2600,-660,700,360],[2620,-160,560,340],[2760,250,625,380],[2680,700,430,360],[2500,1120,300,360]]},
 {p:[[2110,-870,610,320],[2060,-450,450,300],[2080,10,290,290],[1960,420,150,280]]},
 {p:[[2500,1120,300,420],[2100,1900,455,520],[1440,2160,225,450],[900,2440,130,420]]},
 {p:[[2100,1900,455,480],[2260,2640,300,460],[2520,3220,240,460]]},
 {p:[[760,-2560,520,380],[1150,-2740,470,360]]},
 {p:[[-2700,1350,260,380],[-2010,2230,285,420],[-1240,2740,230,420],[-600,3170,200,420]]}
];
const extFloor=(x,z)=>25+.085*clamp(900-z,-500,3900)+.000016*x*x+fbm(x*.0011+3,z*.0011-8,3)*45;
XR.forEach(r=>{r.p.forEach(q=>{q[3]=Math.max(q[3],1.3*(q[2]-extFloor(q[0],q[1])))});r.s=[];
 for(let i=0;i<r.p.length-1;i++){const[a,b,c,w0]=r.p[i],[d,e,f,w1]=r.p[i+1],dx=d-a,dz=e-b,l2=dx*dx+dz*dz,wm=Math.max(w0,w1)*3.2;r.s.push([a,b,c,dx,dz,f-c,1/l2,Math.min(a,d)-wm,Math.max(a,d)+wm,Math.min(b,e)-wm,Math.max(b,e)+wm,w0,w1-w0])}});
function extH(x,z){
 const fl=extFloor(x,z),wx=x+130*fbm(x*.0013+4.1,z*.0013-2.7,3),wz=z+130*fbm(x*.0013-6.3,z*.0013+8.8,3);let m=0;
 for(let r=0;r<XR.length;r++){const S=XR[r].s;let best=0;
  for(let i=0;i<S.length;i++){const s=S[i];if(wx<s[7]||wx>s[8]||wz<s[9]||wz>s[10])continue;let t=((wx-s[0])*s[3]+(wz-s[1])*s[4])*s[6];t=t<0?0:t>1?1:t;
   const ex=wx-s[0]-s[3]*t,ez=wz-s[1]-s[4]*t,u=Math.sqrt(ex*ex+ez*ez)*2.2/(s[11]+s[12]*t),rel=s[2]+s[5]*t-fl;if(rel<=0)continue;const c=rel*(1+u)*Math.exp(-u);if(c>best)best=c}
  if(best>0)m=m>0?smax(m,best,90):best}
 // Foothills: the mass rises gradually away from the old border.
 m*=lerp(.62,1,sstep(0,1300,Math.hypot(Math.max(0,Math.abs(x)-OW),Math.max(0,Math.abs(z)-OW))));
 let h=fl+m;
 h+=sstep(430,840,h)*(ridged(x*.0031+7.3,z*.0031+2.2,4)-.45)*120;
 return h+fbm(x*.0024+5,z*.0024-9,3)*36+fbm(x*.01-3,z*.01+4,3)*8+noise(x*.033,z*.033)*1.5}
// Seam: the smoothed height difference along the old border is carried outward and fades.
const PER=8*OW;let SEAM=null;
function borderOf(x,z){const px=clamp(x,-OW,OW),pz=clamp(z,-OW,OW);let s;if(pz<=-OW)s=px+OW;else if(px>=OW)s=3*OW+pz;else if(pz>=OW)s=5*OW-px;else s=7*OW-pz;return{s,d:Math.hypot(x-px,z-pz)}}
function borderPt(s){s=((s%PER)+PER)%PER;const q=Math.floor(s/(2*OW)),f=s-q*2*OW;return q===0?[f-OW,-OW]:q===1?[OW,f-OW]:q===2?[OW-f,OW]:[-OW,OW-f]}
function seamAt(s){
 if(!SEAM){const n=PER/10,raw=new Float32Array(n);for(let i=0;i<n;i++){const [x,z]=borderPt(i*10);raw[i]=baseH(x,z)-extH(x,z)}
  SEAM=new Float32Array(n);for(let i=0;i<n;i++){let a=0,c=0;for(let j=-12;j<=12;j++){const w=13-Math.abs(j);a+=raw[(i+j+n)%n]*w;c+=w}SEAM[i]=a/c}}
 const n=SEAM.length,f=s/10,i=Math.floor(f);return lerp(SEAM[(i%n+n)%n],SEAM[((i+1)%n+n)%n],f-i)}
function rawH(x,z){const R=Math.max(Math.abs(x),Math.abs(z));if(R<=OW)return baseH(x,z);
 const q=borderOf(x,z),fade=800+260*noise(q.s*.0021+3.3,.5),far=sstep(WORLD-150,WORLD+900,R);
 let h=extH(x,z)+seamAt(q.s)*(1-sstep(0,fade,q.d));const w=sstep(0,230,q.d);
 if(w<1)h=lerp(baseH(x,z),h,w);
 return far>0?lerp(h,alpineHorizon(x,z),far):h}

// Keep the old grid exact inside 1720 m; a graded band (cells growing outward) carries the new range to ±3000 m.
// Grid: the old core keeps its cells (±960 m, then ±1240 m); from there to CORE the cells stay as fine as in the
// core, so the outer areas get no steps or hard corners. Only the last band up to WORLD grows coarser.
// N is a multiple of 32, so every terrain chunk divides evenly into its detail levels.
const WORLD=3000,CORE=2640,INNER=MOBILE?384:576,OLD=MOBILE?72:96,BAND=MOBILE?24:36,FC=MOBILE?5.4:3.4,EXT=(()=>{const e=Math.round((CORE-1240)/FC),n=INNER+2*(BAND+OLD+e);return e+((32-n%32)%32)/2})(),
 RIM=BAND+OLD+EXT,N=INNER+2*RIM,CELL=1920/INNER,OUTCELL=280/OLD,FAR=(CORE-1240)/EXT,NV=N+1,NN=NV*NV;
const BDL=(2*(WORLD-CORE)/BAND-2*FAR)/(BAND-1),bandD=j=>FAR*j+BDL*j*(j-1)/2;
function bandG(d){let j=Math.floor((-(FAR-BDL/2)+Math.sqrt((FAR-BDL/2)**2+2*BDL*d))/BDL);j=clamp(j,0,BAND-1);if(j<BAND-1&&bandD(j+1)<=d)j++;else if(j>0&&bandD(j)>d)j--;return j+(d-bandD(j))/(FAR+BDL*j)}
const gxOf=x=>x<-CORE?BAND-bandG(-CORE-x):x>CORE?N-BAND+bandG(x-CORE):x<-1240?BAND+(x+CORE)/FAR:x>1240?N-BAND-(CORE-x)/FAR:x<-960?RIM+(x+960)/OUTCELL:x>960?N-RIM+(x-960)/OUTCELL:RIM+(x+960)/CELL;
const axis=Float64Array.from({length:NV},(_,i)=>i<BAND?-CORE-bandD(BAND-i):i>N-BAND?CORE+bandD(i-N+BAND):i<BAND+EXT?-CORE+(i-BAND)*FAR:i>N-BAND-EXT?CORE-(N-BAND-i)*FAR:i<RIM?-1240+(i-BAND-EXT)*OUTCELL:i>N-RIM?1240-(N-BAND-EXT-i)*OUTCELL:(i-RIM)*CELL-960);
const HB=new Float32Array(NN),HG=new Float32Array(NN),TGX=new Float32Array(NN),TGZ=new Float32Array(NN),GROOM=new Float32Array(NN),ZONE=new Int8Array(NN).fill(-1),EDGE=new Float32Array(NN).fill(1e9),CORD=new Float32Array(NN*3),TCOL=new Float32Array(NN*3),DENS=new Float32Array(NN);
function gridH(x,z){let gx=gxOf(x),gz=gxOf(z);gx=clamp(gx,0,N-1e-4);gz=clamp(gz,0,N-1e-4);const ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*NV+ix,ha=HG[i],hb=HG[i+1],hc=HG[i+NV],hd=HG[i+NV+1];
 return fx+fz<=1?ha+(hb-ha)*fx+(hc-ha)*fz:hd+(hc-hd)*(1-fx)+(hb-hd)*(1-fz)}
function bil(A,x,z,st=1,o=0){let gx=gxOf(x),gz=gxOf(z);gx=clamp(gx,0,N-1e-4);gz=clamp(gz,0,N-1e-4);const ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*NV+ix;
 return lerp(lerp(A[i*st+o],A[(i+1)*st+o],fx),lerp(A[(i+NV)*st+o],A[(i+NV+1)*st+o],fx),fz)}
const vIdx=(x,z)=>clamp(Math.round(gxOf(z)),0,N)*NV+clamp(Math.round(gxOf(x)),0,N);

const FEATS=[],FBIN=new Map(),FBS=24,bkey=(i,j)=>(i+200)*1000+(j+200);
function regFeat(f){f.bins=[];const i0=Math.floor(f.bb[0]/FBS),i1=Math.floor(f.bb[1]/FBS),j0=Math.floor(f.bb[2]/FBS),j1=Math.floor(f.bb[3]/FBS);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=bkey(i,j);let a=FBIN.get(k);if(!a)FBIN.set(k,a=[]);a.push(f);f.bins.push(k)}FEATS.push(f);return f}
function unregFeat(f){for(const k of f.bins){const a=FBIN.get(k),i=a.indexOf(f);if(i>=0)a.splice(i,1)}const i=FEATS.indexOf(f);if(i>=0)FEATS.splice(i,1);if(f.mesh){scene.remove(f.mesh);f.mesh.geometry.dispose()}}
function featH(x,z){const a=FBIN.get(bkey(Math.floor(x/FBS),Math.floor(z/FBS)));if(!a)return 0;let h=0;for(let i=0;i<a.length;i++)h+=a[i].fn(x,z);return h}
const hAt=(x,z)=>gridH(x,z)+featH(x,z);
function normalAt(x,z,out,e=.35){const hx=hAt(x+e,z)-hAt(x-e,z),hz=hAt(x,z+e)-hAt(x,z-e);return out.set(-hx,2*e,-hz).normalize()}
const groomAt=(x,z)=>bil(GROOM,x,z);
function downhillYaw(x,z){const gx=hAt(x+1.5,z)-hAt(x-1.5,z),gz=hAt(x,z+1.5)-hAt(x,z-1.5);return Math.atan2(-gx,-gz)}

const PISTES=[
 {key:'blue',name:'Panorama',label:'Blue piste · south-west valley',col:'#2a78ff',w:22,groom:1,timed:1,pts:[[-70,-215],[-160,-175],[-250,-115],[-300,-20],[-260,80],[-330,180],[-400,280],[-340,400],[-250,500],[-300,620],[-200,720],[-110,800]]},
 {key:'red',name:'Ridge Run',label:'Red piste · east valley',col:'#e5383b',w:16,groom:1,timed:1,pts:[[500,-300],[460,-200],[500,-90],[430,20],[470,130],[400,240],[440,360],[370,470],[400,580],[320,690],[230,790]]},
 {key:'black',name:'North Couloir',label:'Black piste · north face',col:'#15171c',w:13,groom:1,timed:1,pts:[[20,-295],[60,-380],[40,-460],[100,-540],[80,-630],[140,-720],[150,-810]]},
 {key:'park',name:'Snowpark',label:'Snowpark',col:'#ff9f1c',w:30,groom:1,timed:0,pts:[[180,250],[205,380],[215,510],[195,640],[165,770]]},
 {key:'powder',name:'West Face',label:'Freeride route',col:'#ffd23f',w:30,groom:0,timed:1,pts:[[-600,-345],[-680,-300],[-760,-210],[-800,-90],[-760,40],[-820,160],[-790,290],[-850,410],[-800,540],[-850,690]]}];
PISTES[3].timed=1;
[
 ['Falkensturz','Schwarz · Steilhang und Doppelwellen','#22293b',15,[[-85,-306],[-113,-417],[-183,-519],[-180,-620],[-241,-746],[-280,-878]]],
 ['Tannenrausch','Wald · Engstellen und Bauminseln','#08785f',16,[[-554,-235],[-522,-87],[-565,60],[-533,220],[-602,380],[-569,510],[-623,656],[-576,800]]],
 ['Flugschule','Big Air · 10-m-Megarampe an zweiter Stelle','#da491b',25,[[22,-120],[38,64],[64,245],[72,425],[45,600],[32,760]]],
 ['Eisbrecher','Schwarz · Buckelfelder und Steilkurven','#26354c',14,[[509,-404],[458,-515],[386,-606],[404,-700],[345,-790],[322,-892]]],
 ['Donnergrat','Speed · Lange Schussfahrt mit Bodenwellen','#be1942',21,[[628,-255],[666,-92],[731,116],[742,284],[805,473],[810,618],[859,800]]],
 ['Wolfszahn','Schwarz · Felsinseln und Klippensprünge','#201c34',15,[[-560,-445],[-506,-558],[-440,-651],[-461,-755],[-410,-890]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,groom:1,timed:1,key:'extra'+i}));
['Blau · Weite Kurven und sanfte Wellen','Rot · Wellen und seitliche Kicker','Schwarz · Steile Buckelpiste','Park · Rails, Boxen und Kicker','Freeride · Tiefschnee und Felsstufen'].forEach((s,i)=>PISTES[i].label=s);
[
 ['Gletscherpipe','Halfpipe · runde Wände bis in die Senkrechte','#773ec4',22,[[676,-394],[723,-509],[771,-625],[818,-740],[866,-856]]],
 ['Adlerklamm','Schwarz · Steilrinne mit drei Felsstufen','#191c2b',14,[[-736,-462],[-796,-555],[-820,-658],[-873,-759],[-846,-892]]],
 ['Wellenritt','Ski-Cross · Wellenpaare und Steilkurven','#d33b39',19,[[-87,-61],[-117,80],[-81,201],[-125,330],[-101,458],[-155,565],[-122,670]]],
 ['Polarstern','Slopestyle · Boxen, Rails und zwei Sprunglinien','#b54e08',23,[[268,-379],[260,-487],[238,-602],[253,-729],[228,-881]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,groom:1,timed:1,key:'line'+i}));
// Continuous west bowl, east ridge, north switchbacks and village runout.
// The waypoints are corridors. The snowfield determines the exact route and gradient.
[
 ['Spiralgrat','Felsgassen · Wellen · Spitzkehren','#5237af',18,[[-1002,-382],[-923,-254],[-962,-175],[-1062,-104],[-1050,-4],[-931,87],[-907,180],[-1015,285],[-1015,384],[-927,477],[-921,597],[-980,755]]],
 ['Kristallpass','Vier Eistunnel am Ostgrat','#007499',26,[[962,-308],[906,-175],[982,-47],[924,68],[967,181],[914,333],[1013,467],[961,590],[974,767]]],
 ['Skyline Park','Sprunglinien am Westhang','#c14913',26,[[-1090,-308],[-1135,-143],[-1110,49],[-1152,201],[-1092,372],[-1122,558],[-1043,711],[-887,815]]],
 ['Drachenrücken','Nordgrat · Felsrücken und Buckel','#a42249',19,[[-940,-480],[-952,-635],[-809,-713],[-685,-664],[-587,-779],[-589,-912],[-446,-984],[-301,-936],[-182,-1034],[4,-1020]]],
 ['Wildbruch','Ostflanke · Tiefschnee und Drops','#276a39',24,[[1062,-294],[1140,-167],[1093,-14],[1162,119],[1080,225],[1141,348],[1102,482],[1151,607],[1078,767],[971,848]]],
 ['Adlerschanze','K 120 · Leertaste an der Kante lösen','#ce2937',19,[[299,-264],[299,-155],[299,-65],[299,95],[299,206],[328,335],[281,461],[317,598],[242,743]]],
 ['Steinbock','Enge Nordost-Traverse · kurze Schwünge','#383552',15,[[1000,-436],[1071,-567],[950,-644],[961,-788],[809,-820],[705,-947],[552,-920],[454,-1043],[273,-1069],[121,-967]]],
 ['Lärchenweg','Waldkehren am Sonnenhang','#16816c',14,[[-488,-286],[-383,-183],[-443,-72],[-370,59],[-473,172],[-478,289],[-425,407],[-495,532],[-446,694],[-278,804]]],
 ['Falkengrat','Steile Rinne · Doppelkante','#ad3048',15,[[588,-274],[553,-112],[621,23],[561,158],[637,254],[579,385],[625,527],[511,641],[534,777],[372,848]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,key:'massiv'+i,groom:1,timed:1,high:true}));
[
 ['Schattengrat','Felsrinne · Doppeldrop im Nordwesten','#623397',14,[[-461,-369],[-386,-475],[-326,-541],[-369,-664],[-286,-746],[-354,-853],[-235,-963],[-98,-1026]]],
 ['Silberwald','Waldslalom · versetzte Kuppen','#117165',15,[[-657,-259],[-615,-139],[-701,-8],[-654,118],[-708,224],[-647,357],[-701,477],[-657,599],[-757,768]]],
 ['Sonnenbogen','Breite Carvinglinie · Wellen und Sprungtore','#216bcb',19,[[150,-233],[206,-94],[153,39],[192,144],[129,253],[137,398],[143,541],[98,659],[166,811]]],
 ['Nordstern','Steilhang · versetzte Kicker und Buckel','#b83258',14,[[155,-317],[113,-432],[189,-538],[139,-659],[198,-752],[186,-851],[104,-929],[3,-987]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,key:'summit7_'+i,groom:1,timed:1,high:true}));
PISTES.push(
 {name:'Abendrot',key:'abendrot',natural:true,high:true,timed:1,groom:1,w:15,col:'#b83258',label:'Westflanke · Steilstart und weite Bögen',pts:[[-840,-260],[-885,-165],[-852,-83],[-879,17],[-848,106],[-882,188],[-900,270],[-954,352],[-1020,460],[-1033,548],[-985,638],[-977,733]]},
 {name:'Morgenlicht',key:'morgenlicht',natural:true,high:true,timed:1,groom:1,w:17,col:'#1974ba',label:'Ostflanke · S-Kurven am Waldrand',pts:[[750,-260],[733,-169],[781,-82],[811,7],[855,89],[827,176],[862,277],[826,364],[871,457],[913,547],[881,645],[914,739]]}
);
PISTES.push(
 {name:'Mondbogen',key:'arcWest2',high:true,timed:1,groom:1,w:17,grade:[.1,.28],bank:28,anchor:1,col:'#7337a7',label:'Nordbogen · lange Westtraverse unter dem Westgipfel',pts:[[-8,-1590],[-60,-1570],[-102,-1534],[-131,-1487],[-149,-1433],[-157,-1378],[-173,-1325],[-215,-1300],[-251,-1266],[-263,-1212],[-250,-1162],[-200,-1170],[-150,-1195],[-108,-1180],[-100,-1148]]},
 {name:'Sichelgrat',key:'arcIce2',high:true,timed:1,groom:1,w:13,grade:[.28,.5],bank:28,anchor:1,col:'#1c344f',label:'Nordbogen · steile Falllinie durch die Mitte',pts:[[-12,-1593],[-34,-1542],[-27,-1487],[-12,-1433],[7,-1381],[30,-1340],[19,-1284],[21,-1228],[30,-1173],[64,-1145],[84,-1150]]},
 {name:'Kupferkar',key:'arcEast2',high:true,timed:1,groom:1,w:19,grade:[.14,.36],bank:28,anchor:1,col:'#cd4936',label:'Nordbogen · weite Kurven um den Ostgipfel',pts:[[8,-1590],[50,-1553],[85,-1500],[124,-1460],[160,-1420],[205,-1395],[245,-1360],[262,-1320],[265,-1283],[277,-1235],[305,-1205],[322,-1170],[304,-1140],[270,-1105],[225,-1096],[180,-1112],[165,-1138]]}
);
// Difficulty colours: green, blue, red, purple, black. Yellow = ungroomed, pink = snowpark.
const DIFF={gruen:['#1fae4b','Grün','leicht'],blau:['#2a78ff','Blau','mittel'],rot:['#e5383b','Rot','schwer'],lila:['#8e44d6','Lila','sehr schwer'],schwarz:['#15171c','Schwarz','Experten'],gelb:['#f2c514','Gelb','ungespurt'],pink:['#ff4fa3','Pink','Snowpark']};
const DIFFORDER=Object.keys(DIFF);
const RATING={Panorama:'gruen','Lärchenweg':'gruen',Sonnenbogen:'gruen',
 Wellenritt:'blau',Kristallpass:'blau',Silberwald:'blau',Morgenlicht:'blau',Mondbogen:'blau',Kupferkar:'blau',
 'Ridge Run':'rot',Tannenrausch:'rot',Donnergrat:'rot',Steinbock:'rot',Nordstern:'rot',Abendrot:'rot',Sichelgrat:'rot',
 Spiralgrat:'lila','Drachenrücken':'lila',Schattengrat:'lila',
 'North Couloir':'schwarz',Falkensturz:'schwarz',Eisbrecher:'schwarz',Wolfszahn:'schwarz',Adlerklamm:'schwarz',Falkengrat:'schwarz',
 'West Face':'gelb',Wildbruch:'gelb',
 Snowpark:'pink',Flugschule:'pink',Gletscherpipe:'pink',Polarstern:'pink','Skyline Park':'pink',Adlerschanze:'pink'};
// New areas beyond the old ±1720 m box, each with its own character:
// West (Gamskar) long traverses and powder, north-west (Weißgrat) glacier bowls and couloirs,
// east (Hochkogel) big red and black lines plus a forest run, south-east (Sonnleiten) gentle sunny valleys.
// Routes come from a grade-limited path search over the terrain. Valley connectors link every area to the old core.
[
 ['Murmeltier','Lange Westtraverse vom Kesselgrat','blau',20,0,[[-1040,-440],[-1097,-480],[-1098,-540],[-1137,-584],[-1221,-602],[-1293,-615],[-1360,-628],[-1419,-602],[-1482,-600],[-1557,-633],[-1620,-630],[-1657,-573],[-1680,-507],[-1702,-440],[-1737,-383],[-1737,-324],[-1707,-260],[-1678,-189],[-1640,-140],[-1580,-77],[-1540,-17],[-1502,58],[-1482,127],[-1480,193],[-1480,260],[-1487,325],[-1503,387],[-1512,460],[-1518,538],[-1529,607],[-1560,678],[-1602,738],[-1653,780],[-1702,820],[-1760,860]]],
 ['Westtal','Talabfahrt vom Gamskar zur Kesselbahn','rot',18,0,[[-2300,-380],[-2227,-378],[-2142,-403],[-2096,-448],[-2042,-507],[-1998,-572],[-1947,-634],[-1918,-690],[-1853,-696],[-1801,-639],[-1782,-555],[-1744,-480],[-1680,-417],[-1640,-357],[-1600,-282],[-1560,-215],[-1520,-155],[-1480,-95],[-1440,-33],[-1402,38],[-1382,107],[-1378,180],[-1364,260],[-1340,338],[-1313,407],[-1287,478],[-1258,545],[-1220,607],[-1180,671],[-1140,727],[-1097,777],[-1037,802],[-1000,800]]],
 ['Gamskar','Tiefschnee im Westkar','gelb',30,0,[[-2290,-330],[-2257,-247],[-2243,-172],[-2232,-103],[-2230,-32],[-2230,37],[-2230,101],[-2230,186],[-2230,250],[-2230,310],[-2230,372],[-2230,441],[-2230,523],[-2227,605],[-2205,663],[-2150,710],[-2092,750],[-2028,810],[-1974,843],[-1910,870],[-1845,887],[-1783,881],[-1750,870]]],
 ['Gamsrinne','Steile Rinne unter der Gamsspitze','schwarz',13,0,[[-2380,-300],[-2360,-222],[-2331,-160],[-2282,-107],[-2240,-51],[-2202,18],[-2173,87],[-2149,151],[-2131,209],[-2100,280],[-2069,360],[-2051,440],[-2019,520],[-1973,591],[-1922,649],[-1880,711],[-1840,760],[-1780,829],[-1760,860]]],
 ['Hochtalweg','Höhenweg vom Gamskar zum Weißgrat','blau',16,0,[[-2330,-430],[-2277,-471],[-2243,-525],[-2219,-585],[-2210,-670],[-2217,-732],[-2228,-810],[-2230,-888],[-2228,-957],[-2217,-1023],[-2217,-1092],[-2225,-1162],[-2190,-1228],[-2150,-1270],[-2087,-1306],[-2027,-1332],[-1950,-1321],[-1877,-1297],[-1815,-1279],[-1755,-1284],[-1690,-1299],[-1630,-1330],[-1567,-1363],[-1492,-1383],[-1432,-1390],[-1347,-1408],[-1272,-1414],[-1203,-1410],[-1130,-1410],[-1050,-1412],[-977,-1421],[-915,-1417],[-850,-1405],[-795,-1365],[-770,-1290]]],
 ['Weißgrat-Couloir','Steilrinne vom Gletscherkamm','schwarz',12,0,[[-1350,-2400],[-1279,-2384],[-1223,-2342],[-1165,-2300],[-1112,-2255],[-1081,-2180],[-1078,-2105],[-1030,-2060],[-977,-2011],[-933,-1942],[-910,-1873],[-888,-1800],[-859,-1729],[-843,-1640],[-823,-1573],[-792,-1500],[-772,-1427],[-770,-1367],[-770,-1280]]],
 ['Gletscherweg','Weite Bögen unter dem Weißgrat','blau',22,0,[[-1184,-2412],[-1128,-2446],[-1070,-2468],[-1012,-2490],[-962,-2527],[-914,-2564],[-844,-2554],[-792,-2502],[-723,-2510],[-672,-2565],[-590,-2588],[-532,-2616],[-490,-2662],[-445,-2703],[-393,-2672],[-352,-2603],[-310,-2526],[-279,-2457],[-271,-2397],[-292,-2308],[-323,-2239],[-337,-2150],[-370,-2092],[-437,-2030],[-488,-1990],[-550,-1930],[-597,-1890],[-648,-1850],[-710,-1790],[-750,-1741],[-783,-1672],[-801,-1603],[-796,-1537],[-783,-1470],[-772,-1403],[-770,-1330],[-770,-1290]]],
 ['Firnhang','Offener Steilhang mit Wellen','lila',18,0,[[-1450,-2440],[-1485,-2382],[-1548,-2331],[-1610,-2260],[-1659,-2203],[-1714,-2178],[-1747,-2131],[-1722,-2058],[-1707,-1997],[-1721,-1922],[-1720,-1853],[-1687,-1782],[-1630,-1722],[-1572,-1673],[-1530,-1622],[-1490,-1571],[-1441,-1509],[-1370,-1461],[-1290,-1429],[-1219,-1420],[-1134,-1420],[-1068,-1420],[-990,-1418],[-917,-1404],[-850,-1375],[-792,-1317],[-770,-1280]]],
 ['Weißbach','Verbindung von der Adlerklamm ins Becken','gruen',12,1,[[-846,-890],[-846,-977],[-853,-1050],[-859,-1121],[-808,-1192],[-766,-1250]]],
 ['Ostgrat','Vom Ostgipfel hinüber ins Kogeltal','rot',16,0,[[1062,-372],[1141,-411],[1198,-459],[1274,-443],[1342,-437],[1414,-432],[1453,-484],[1488,-551],[1554,-520],[1594,-460],[1627,-404],[1657,-338],[1701,-269],[1752,-211],[1792,-140],[1812,-62],[1814,5],[1816,67],[1827,133],[1834,195],[1832,255],[1812,313],[1794,340]]],
 ['Hochkogel','Große Ostabfahrt in weiten Kurven','rot',20,0,[[2448,-990],[2459,-940],[2469,-889],[2527,-820],[2571,-771],[2604,-709],[2653,-660],[2680,-640],[2681,-577],[2666,-508],[2659,-439],[2630,-381],[2590,-317],[2557,-255],[2528,-191],[2468,-155],[2385,-182],[2330,-150],[2252,-127],[2186,-90],[2130,-50],[2070,-10],[2012,30],[1963,70],[1912,119],[1870,190],[1830,263],[1790,330]]],
 ['Ostwand','Direkte Falllinie vom Hochkogel','schwarz',14,0,[[2390,-1060],[2359,-987],[2350,-920],[2350,-853],[2350,-787],[2352,-725],[2363,-665],[2360,-598],[2330,-520],[2290,-442],[2250,-380],[2210,-317],[2170,-240],[2130,-160],[2090,-80],[2050,-7],[2010,60],[1970,127],[1930,191],[1890,240],[1830,300],[1790,340]]],
 ['Kogelwald','Enge Waldschneise am Kogelkopf','blau',13,0,[[2590,170],[2550,99],[2510,48],[2470,-10],[2430,-74],[2388,-127],[2319,-161],[2257,-145],[2210,-70],[2188,3],[2150,72],[2103,134],[2045,172],[1992,212],[1943,263],[1892,312],[1850,363],[1830,390]]],
 ['Ostbach','Talweg zurück zur Ostbahn','gruen',14,0,[[1590,523],[1550,570],[1490,630],[1423,690],[1363,730],[1299,777],[1250,828],[1201,868],[1137,885],[1068,877],[1030,870]]],
 ['Kogeltal','Talweg nach Sonnleiten','gruen',16,0,[[1790,330],[1750,388],[1701,430],[1639,472],[1590,523],[1550,577],[1512,635],[1483,697],[1459,768],[1451,835],[1470,918],[1477,977],[1470,1057],[1468,1123],[1457,1192],[1450,1268],[1450,1328],[1450,1350]]],
 ['Sonnleiten','Breiter Sonnenhang bis zur Ostbahn','gruen',24,0,[[2200,1960],[2220,1898],[2237,1820],[2231,1740],[2200,1667],[2169,1607],[2160,1531],[2160,1462],[2151,1393],[2129,1320],[2120,1242],[2118,1173],[2098,1102],[2063,1033],[2040,960],[2018,880],[1980,800],[1940,723],[1891,663],[1822,632],[1762,643],[1711,678],[1640,705],[1562,725],[1493,747],[1420,780],[1340,820],[1267,860],[1198,891],[1127,898],[1067,887],[1040,880]]],
 ['Fuchsweg','Schmale Kurven durch den Südhang','rot',11,0,[[2190,1950],[2194,1870],[2167,1813],[2110,1782],[2037,1750],[1963,1785],[1875,1769],[1817,1730],[1770,1690],[1728,1643],[1677,1583],[1630,1512],[1590,1453],[1528,1390],[1477,1359],[1450,1350]]]
].forEach(([name,label,diff,w,nat,pts],i)=>{RATING[name]=diff;const p={name,label,w,pts,key:'ext'+i,col:'#fff',groom:1,timed:1,high:true,ext:true};if(nat)p.natural=true;PISTES.push(p)});
// Runs of 1.6.0 in the formerly empty corners (north-east basin, north-west summit, south-west hills).
// Routed along the terrain with a fixed minimum distance to every older run. Each has its own character;
// NEWRUN_INFO gives the label and the surprise on it (built in park.js, genNewRunFeatures).
const NEWRUN_INFO={Sturmgrat:'Direkte Falllinie mit Felsstufen',Polarlicht:'Eisgrotten unter dem Ostgrat',Zirbenpfad:'Enge Schneise durch den Zirbenwald',
 Felsentor:'Durch zwei Felstore am Nordwestgipfel',Wolkenhang:'Tiefschnee mit Pillows am Gipfel',Gipfelschlange:'Weite Schleife um den Nordwestgipfel',
 Hasenweg:'Sanfte Wellen durch den Südwald',Kurvenkönig:'Enge Steilkurven zum Anbremsen'};
[
 ["Sturmgrat","schwarz",12,[[2420,-1680],[2401,-1676],[2358,-1667],[2311,-1657],[2270,-1647],[2228,-1634],[2184,-1615],[2141,-1591],[2100,-1562],[2064,-1542],[2033,-1534],[1999,-1534],[1960,-1542],[1922,-1547],[1886,-1544],[1844,-1529],[1791,-1502],[1753,-1476],[1738,-1455],[1731,-1442],[1730,-1440]]],
 ["Polarlicht","rot",16,[[2400,-1730],[2398,-1720],[2393,-1700],[2383,-1677],[2368,-1652],[2355,-1627],[2345,-1602],[2338,-1580],[2333,-1560],[2320,-1542],[2300,-1527],[2283,-1507],[2268,-1482],[2253,-1460],[2238,-1440],[2228,-1420],[2223,-1400],[2215,-1380],[2205,-1360],[2198,-1340],[2193,-1320],[2193,-1312],[2198,-1317],[2200,-1327],[2200,-1342],[2195,-1360],[2185,-1380],[2180,-1397],[2180,-1412],[2178,-1430],[2173,-1450],[2165,-1465],[2155,-1475],[2143,-1477],[2128,-1472],[2113,-1460],[2098,-1440],[2083,-1420],[2068,-1400],[2055,-1385],[2045,-1375],[2033,-1377],[2018,-1392],[2000,-1407],[1980,-1422],[1963,-1435],[1948,-1445],[1933,-1447],[1918,-1442],[1903,-1440],[1888,-1440],[1873,-1432],[1858,-1417],[1843,-1410],[1828,-1410],[1813,-1407],[1798,-1402],[1780,-1405],[1760,-1415],[1745,-1422],[1735,-1427],[1730,-1430]]],
 ["Zirbenpfad","blau",14,[[2380,-1760],[2371,-1775],[2349,-1810],[2333,-1854],[2330,-1902],[2330,-1949],[2330,-1990],[2321,-2030],[2299,-2070],[2268,-2099],[2230,-2112],[2184,-2124],[2131,-2139],[2078,-2152],[2028,-2162],[1981,-2172],[1940,-2182],[1902,-2185],[1866,-2177],[1831,-2173],[1796,-2176],[1756,-2168],[1708,-2142],[1659,-2111],[1614,-2076],[1569,-2039],[1524,-2000],[1494,-1958],[1484,-1914],[1477,-1869],[1468,-1824],[1473,-1777],[1498,-1727],[1526,-1681],[1551,-1640],[1578,-1602],[1608,-1566],[1638,-1533],[1668,-1502],[1686,-1484],[1690,-1480],[1690,-1480],[1690,-1480]]],
 ["Felsentor","lila",14,[[-2030,-2420],[-2049,-2416],[-2092,-2407],[-2141,-2403],[-2186,-2406],[-2222,-2396],[-2245,-2366],[-2259,-2327],[-2266,-2284],[-2256,-2241],[-2226,-2200],[-2210,-2162],[-2219,-2126],[-2249,-2093],[-2299,-2062],[-2352,-2032],[-2402,-2002],[-2436,-1984],[-2446,-1980],[-2449,-1980],[-2450,-1980]]],
 ["Wolkenhang","gelb",26,[[-2120,-2440],[-2137,-2453],[-2176,-2484],[-2223,-2498],[-2272,-2485],[-2313,-2459],[-2341,-2426],[-2368,-2391],[-2397,-2356],[-2420,-2321],[-2432,-2286],[-2450,-2247],[-2477,-2204],[-2502,-2159],[-2519,-2114],[-2526,-2074],[-2524,-2042],[-2515,-2018],[-2501,-2001],[-2492,-1992],[-2490,-1990]]],
 ["Gipfelschlange","blau",16,[[-2010,-2430],[-1999,-2417],[-1972,-2386],[-1948,-2355],[-1931,-2329],[-1918,-2296],[-1907,-2254],[-1901,-2218],[-1900,-2195],[-1907,-2177],[-1925,-2161],[-1945,-2152],[-1965,-2150],[-1981,-2142],[-1992,-2125],[-2016,-2105],[-2056,-2085],[-2097,-2061],[-2134,-2032],[-2165,-2004],[-2191,-1979],[-2220,-1961],[-2254,-1954],[-2289,-1949],[-2324,-1944],[-2359,-1942],[-2394,-1946],[-2419,-1947],[-2432,-1944],[-2439,-1941],[-2440,-1940]]],
 ["Hasenweg","gruen",16,[[-2240,1970],[-2231,1987],[-2209,2026],[-2184,2073],[-2159,2123],[-2134,2174],[-2109,2229],[-2078,2274],[-2040,2308],[-2004,2341],[-1972,2380],[-1931,2413],[-1875,2435],[-1824,2459],[-1786,2488],[-1747,2497],[-1704,2479],[-1677,2450],[-1676,2416],[-1679,2383],[-1680,2353],[-1672,2328],[-1655,2311],[-1633,2300],[-1609,2294],[-1582,2283],[-1552,2265],[-1526,2239],[-1505,2206],[-1481,2184],[-1452,2180],[-1432,2167],[-1424,2136],[-1421,2114],[-1420,2110],[-1420,2110],[-1420,2110]]],
 ["Kurvenkönig","rot",10,[[-2260,1930],[-2260,1911],[-2260,1868],[-2247,1825],[-2216,1793],[-2183,1774],[-2152,1770],[-2115,1766],[-2067,1758],[-2027,1757],[-1999,1769],[-1974,1795],[-1949,1836],[-1931,1864],[-1924,1870],[-1904,1866],[-1864,1858],[-1824,1849],[-1792,1844],[-1761,1831],[-1726,1809],[-1714,1780],[-1731,1746],[-1739,1730],[-1725,1739],[-1703,1765],[-1679,1806],[-1672,1849],[-1691,1890],[-1694,1917],[-1666,1926],[-1627,1918],[-1584,1893],[-1548,1878],[-1525,1883],[-1511,1904],[-1504,1940],[-1491,1984],[-1469,2033],[-1449,2066],[-1437,2076],[-1431,2079],[-1430,2080]]],
].forEach(([name,diff,w,pts],i)=>{RATING[name]=diff;const p={name,label:NEWRUN_INFO[name],w,pts,key:'new'+i,col:'#fff',groom:1,timed:1,high:true,ext:true,fresh:true,minGrade:.03};if(diff==='gelb')p.natural=true;PISTES.push(p)});
PISTES.forEach(p=>{p.diff=RATING[p.name]||'rot';p.col=DIFF[p.diff][0];if(p.diff==='gelb')p.groom=0;p.label=p.label.replace(/^(Blau|Rot|Schwarz|Park|Freeride) · /,'')});
const diffName=p=>DIFF[p.diff][1]+' · '+DIFF[p.diff][2];
const LIFTS=[{name:'Summit Express',a:[-150,840],b:[-40,-205]},{name:'Nordbügel',kind:'tow',a:[150,-870],b:[45,-305]},{name:'Peak Three Lift',a:[270,840],b:[505,-290]},{name:'Westgondel',kind:'cabin',a:[-780,800],b:[-590,-330]},{name:'Parkbügel',kind:'tow',a:[110,830],b:[180,230]}];

LIFTS.push({name:'Kesselbahn',a:[-989,797],b:[-1020,-429]},{name:'Ostbahn',a:[1019,876],b:[1014,-383]},{name:'Nordgratbahn',a:[15,-1070],b:[-984,-484]},{name:'Park Express',a:[-858,855],b:[-1110,-350]},{name:'Steinbockbahn',kind:'cabin',a:[145,-1010],b:[1048,-442]});
LIFTS.push({name:'Bogenbahn',kind:'cabin',a:[99,-1110],b:[-12,-1622]});
// Lifts of the new areas. Each valley station collects the runs of its area.
LIFTS.push({name:'Gamskarbahn',kind:'cabin',ext:1,a:[-1735,880],b:[-2325,-375]},{name:'Gletscherbahn',kind:'cabin',ext:1,a:[-800,-1310],b:[-1310,-2415]},{name:'Bachlift',ext:1,a:[-735,-1235],b:[-665,-985]},{name:'Hochkogelbahn',kind:'cabin',ext:1,a:[1805,345],b:[2405,-1045]},{name:'Kogellift',ext:1,a:[1865,410],b:[2585,160]},{name:'Sonnleitenbahn',ext:1,a:[1470,1365],b:[2190,1965]});
LIFTS.push({name:'Nordostbahn',kind:'cabin',ext:1,a:[1700,-1450],b:[2400,-1710]},{name:'Wolkenbahn',ext:1,a:[-2480,-1960],b:[-2060,-2440]},{name:'Hügellift',kind:'tow',ext:1,a:[-1410,2110],b:[-2250,1950]});
Object.assign(PISTES.find(p=>p.name==='Gletscherpipe'),{grade:[.22,.58],bank:46});
function smoothArr(a,r){const b=Float32Array.from(a),n=a.length;for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.max(0,i-r);j<=Math.min(n-1,i+r);j++){s+=b[j];c++}a[i]=s/c}}
function monotone(a,d){for(let i=1;i<a.length;i++)if(a[i]>a[i-1]-d)a[i]=a[i-1]-d}
function pisteG(pi,s){const f=clamp(s/pi.ds,0,pi.n),i=Math.min(pi.n-1,f|0);return lerp(pi.G[i],pi.G[i+1],f-i)}
function pisteAt(pi,s){const i=clamp(Math.round(s/pi.ds),0,pi.n);return{x:pi.X[i],z:pi.Z[i],dx:pi.DX[i],dz:pi.DZ[i]}}

