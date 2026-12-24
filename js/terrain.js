// Freeride · Mountain shape, height grid, feature registry, piste and lift definitions
// The old world inside ±1720 m: unchanged, so every existing run, jump and tree stays where it was.
// Ridges only count inside their own box. Near its edge a ridge fades out over RFADE metres, and so does the extra
// height the smooth merge adds; otherwise the ground jumps by metres along the straight box edge (since 1.7.27).
const RFADE=120;
function ridgeMix(m,mw,best,bw,k){if(m<=0)return [best,bw];const hi=Math.max(m,best);return [hi+Math.min(bw,mw)*(smax(m,best,k)-hi),Math.max(mw,bw)]}
function baseH(x,z){const h=baseLand(x,z);
 // The Nordbogen: a horseshoe of three peaks around a bowl that opens south to the valley.
 return z< -1060?lerp(h,arcH(x,z),arcW(x,z)):h}
function baseLand(x,z){
 const fl=floorH(x,z);let m=0,mw=0;
 for(let r=0;r<RIDGES.length;r++){const R=RIDGES[r],iw=2.2/R.w;let best=0,bw=0;
  for(let i=0;i<R.s.length;i++){const s=R.s[i];if(x<s[7]||x>s[8]||z<s[9]||z>s[10])continue;const ew=sstep(0,RFADE,Math.min(x-s[7],s[8]-x,z-s[9],s[10]-z));let t=((x-s[0])*s[3]+(z-s[1])*s[4])*s[6];t=t<0?0:t>1?1:t;
   const ex=x-s[0]-s[3]*t,ez=z-s[1]-s[4]*t,u=Math.sqrt(ex*ex+ez*ez)*iw,rel=s[2]+s[5]*t-fl;if(rel<=0)continue;const c=rel*(1+u)*Math.exp(-u)*ew;if(c>best){best=c;bw=ew}}
  if(best>0)[m,mw]=ridgeMix(m,mw,best,bw,70)}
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

// The Nordbogen as it stands since 1.8.20: three horns with arêtes and scree instead of the boxy towers of arcH,
// and a ragged, gentle way down to the valley. genPistes only computed with the old shape, so runs and lifts keep their place.
const HORNS=[[-.86,545,182,235,.4],[.36,560,196,225,1.9],[1.05,550,168,230,3.1],[-1.47,520,52,170,.9],[1.52,520,48,170,2.2]].map(([a,r,h,w,t])=>[ARC.x+Math.sin(a)*r,ARC.z-Math.cos(a)*r,h,w,t]);
function hornH(x,z){
 const wx=x+42*fbm(x*.0052+9,z*.0052-4,3),wz=z+42*fbm(x*.0052-7,z*.0052+11,3);let m=0;
 for(const [cx,cz,h,w,t] of HORNS){const dx=wx-cx,dz=wz-cz,d=Math.hypot(dx,dz);if(d>w*1.5)continue;
  const a=Math.atan2(dz,dx),u=d/(w*(1+.3*Math.cos(3*a+t)*sstep(0,60,d)+.12*Math.cos(5*a-t)*sstep(0,60,d)));if(u<1)m=smax(m,h*Math.pow(1-u,1.45)*(1-.12*Math.exp(-d*d/900)),Math.max(.01,Math.min(30,m)))}
 return m}
function arcLand(x,z){
 const dx=x-ARC.x,dz=z-ARC.z,r=Math.hypot(dx,dz),th=Math.atan2(dx,-dz),base=415+10*Math.sin(th*5.1)+12*noise(x*.005,z*.005),peak=hornH(x,z),rock=sstep(4,70,peak);
 let t;if(r<ARC.R){const s=clamp((ARC.R-r)/ARC.in,0,1),floor=floorH(x,z)+4+fbm(x*.004,z*.004,3)*8;t=floor+(base-floor)*Math.pow(1-s,1.5)}
 else{const e=r-ARC.R;t=base-e*e*.5/(e+45)-e*e*.001}
 t+=peak+(ridged(x*.0072+5,z*.0072-2,3)-.5)*58*rock+fbm(x*.021,z*.021,2)*7*rock+fbm(x*.008+3,z*.008,3)*(4+6*rock);
 const edge=1105+70*noise(x*.0043+2,3.7)+26*noise(x*.013,8.1),w=sstep(edge-75,edge+105,-z)*(1-sstep(ARC.R+110,ARC.R+470,r+50*noise(x*.004,z*.004+6)))*(1-sstep(1.7,2.15,Math.abs(th)));
 return lerp(baseLand(x,z),t,w)}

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
 for(const [cx,cz,peak,w,d] of ZT?Zirbe.PEAKS:spires){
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
const OW=ZT?1190:1720,XR=[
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
 const fl=extFloor(x,z),wx=x+130*fbm(x*.0013+4.1,z*.0013-2.7,3),wz=z+130*fbm(x*.0013-6.3,z*.0013+8.8,3);let m=0,mw=0;
 for(let r=0;r<XR.length;r++){const S=XR[r].s;let best=0,bw=0;
  for(let i=0;i<S.length;i++){const s=S[i];if(wx<s[7]||wx>s[8]||wz<s[9]||wz>s[10])continue;const ew=sstep(0,RFADE,Math.min(wx-s[7],s[8]-wx,wz-s[9],s[10]-wz));let t=((wx-s[0])*s[3]+(wz-s[1])*s[4])*s[6];t=t<0?0:t>1?1:t;
   const ex=wx-s[0]-s[3]*t,ez=wz-s[1]-s[4]*t,u=Math.sqrt(ex*ex+ez*ez)*2.2/(s[11]+s[12]*t),rel=s[2]+s[5]*t-fl;if(rel<=0)continue;const c=rel*(1+u)*Math.exp(-u)*ew;if(c>best){best=c;bw=ew}}
  if(best>0)[m,mw]=ridgeMix(m,mw,best,bw,90)}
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
function rawH(x,z){if(ZT)return Zirbe.land(x,z);const R=Math.max(Math.abs(x),Math.abs(z));if(R<=OW)return baseH(x,z);
 const q=borderOf(x,z),fade=800+260*lerp(noise(q.s*.0021+3.3,.5),noise((q.s-PER)*.0021+3.3,.5),sstep(PER-400,PER,q.s)),// border length wraps at the NW corner: no jump there (1.7.27)
 Rr=Math.pow(x**4+z**4,.25)+40*noise(x*.003+1.7,z*.003-4.1),far=sstep(WORLD-350,WORLD+900,Rr);
 let h=extH(x,z)+seamAt(q.s)*(1-sstep(0,fade,q.d));const w=sstep(0,230,q.d);
 if(w<1)h=lerp(baseH(x,z),h,w);
 return far>0?lerp(h,alpineHorizon(x,z),far):h}

// Keep the old grid exact inside 1720 m; a graded band (cells growing outward) carries the new range to ±3000 m.
// Grid: the old core keeps its cells (±960 m, then ±1240 m); from there to CORE the cells stay as fine as in the
// core, so the outer areas get no steps or hard corners. Only the last band up to WORLD grows coarser.
// N is a multiple of 32, so every terrain chunk divides evenly into its detail levels.
// The Zirbental has one even grid instead (since 1.8.46): 2.2 m cells, 3.6 m on phones.
const WORLD=ZT?1250:3000,CORE=2640,INNER=MOBILE?384:576,OLD=MOBILE?72:96,BAND=MOBILE?24:36,FC=MOBILE?5.4:3.4,EXT=(()=>{const e=Math.round((CORE-1240)/FC),n=INNER+2*(BAND+OLD+e);return e+((32-n%32)%32)/2})(),
 RIM=BAND+OLD+EXT,N=ZT?MOBILE?704:1152:INNER+2*RIM,CELL=ZT?2*WORLD/N:1920/INNER,OUTCELL=280/OLD,FAR=(CORE-1240)/EXT,NV=N+1,NN=NV*NV;
const BDL=(2*(WORLD-CORE)/BAND-2*FAR)/(BAND-1),bandD=j=>FAR*j+BDL*j*(j-1)/2;
function bandG(d){let j=Math.floor((-(FAR-BDL/2)+Math.sqrt((FAR-BDL/2)**2+2*BDL*d))/BDL);j=clamp(j,0,BAND-1);if(j<BAND-1&&bandD(j+1)<=d)j++;else if(j>0&&bandD(j)>d)j--;return j+(d-bandD(j))/(FAR+BDL*j)}
const gxOf=ZT?x=>(x+WORLD)/CELL:x=>x<-CORE?BAND-bandG(-CORE-x):x>CORE?N-BAND+bandG(x-CORE):x<-1240?BAND+(x+CORE)/FAR:x>1240?N-BAND-(CORE-x)/FAR:x<-960?RIM+(x+960)/OUTCELL:x>960?N-RIM+(x-960)/OUTCELL:RIM+(x+960)/CELL;
const axis=Float64Array.from({length:NV},(_,i)=>ZT?i*CELL-WORLD:i<BAND?-CORE-bandD(BAND-i):i>N-BAND?CORE+bandD(i-N+BAND):i<BAND+EXT?-CORE+(i-BAND)*FAR:i>N-BAND-EXT?CORE-(N-BAND-i)*FAR:i<RIM?-1240+(i-BAND-EXT)*OUTCELL:i>N-RIM?1240-(N-BAND-EXT-i)*OUTCELL:(i-RIM)*CELL-960);
const HB=new Float32Array(NN),HG=new Float32Array(NN),TGX=new Float32Array(NN),TGZ=new Float32Array(NN),GROOM=new Float32Array(NN),ZONE=new Int8Array(NN).fill(-1),EDGE=new Float32Array(NN).fill(1e9),CORD=new Float32Array(NN*3),TCOL=new Float32Array(NN*3),DENS=new Float32Array(NN);
function gridH(x,z){let gx=gxOf(x),gz=gxOf(z);gx=clamp(gx,0,N-1e-4);gz=clamp(gz,0,N-1e-4);const ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*NV+ix,ha=HG[i],hb=HG[i+1],hc=HG[i+NV],hd=HG[i+NV+1];
 return fx+fz<=1?ha+(hb-ha)*fx+(hc-ha)*fz:hd+(hc-hd)*(1-fx)+(hb-hd)*(1-fz)}
function bil(A,x,z,st=1,o=0){let gx=gxOf(x),gz=gxOf(z);gx=clamp(gx,0,N-1e-4);gz=clamp(gz,0,N-1e-4);const ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*NV+ix;
 return lerp(lerp(A[i*st+o],A[(i+1)*st+o],fx),lerp(A[(i+NV)*st+o],A[(i+NV+1)*st+o],fx),fz)}
const vIdx=(x,z)=>clamp(Math.round(gxOf(z)),0,N)*NV+clamp(Math.round(gxOf(x)),0,N);

const FEATS=[],FBIN=new Map(),FBS=24,bkey=(i,j)=>(i+200)*1000+(j+200);
const GBIN=new Map(); // features taken away in 1.8.20: woods and rocks still keep their distance, so nothing else moved
function regFeat(f,FBIN_=FBIN,LIST=FEATS){f.bins=[];const i0=Math.floor(f.bb[0]/FBS),i1=Math.floor(f.bb[1]/FBS),j0=Math.floor(f.bb[2]/FBS),j1=Math.floor(f.bb[3]/FBS);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=bkey(i,j);let a=FBIN_.get(k);if(!a)FBIN_.set(k,a=[]);a.push(f);f.bins.push(k)}LIST.push(f);return f}
function unregFeat(f){for(const k of f.bins){const a=FBIN.get(k),i=a.indexOf(f);if(i>=0)a.splice(i,1)}const i=FEATS.indexOf(f);if(i>=0)FEATS.splice(i,1);if(f.mesh){scene.remove(f.mesh);f.mesh.geometry.dispose()}}
function featH(x,z){const a=FBIN.get(bkey(Math.floor(x/FBS),Math.floor(z/FBS)));if(!a)return 0;let h=0,ramp=0;
 for(let i=0;i<a.length;i++){
  const f=a[i],y=f.fn(x,z);
  if(f.kh)ramp=Math.max(ramp,y);else h+=y
 }
 return h+ramp}
const hAt=(x,z)=>gridH(x,z)+featH(x,z);
function normalAt(x,z,out,e=.35){const hx=hAt(x+e,z)-hAt(x-e,z),hz=hAt(x,z+e)-hAt(x,z-e);return out.set(-hx,2*e,-hz).normalize()}
const groomAt=(x,z)=>bil(GROOM,x,z);
function downhillYaw(x,z){const gx=hAt(x+1.5,z)-hAt(x-1.5,z),gz=hAt(x,z+1.5)-hAt(x,z-1.5);return Math.atan2(-gx,-gz)}

const PISTES=[
 {key:'blue',name:'Panorama',label:'Blue piste, south-west valley',col:'#2a78ff',w:22,groom:1,timed:1,pts:[[-70,-215],[-160,-175],[-250,-115],[-300,-20],[-260,80],[-330,180],[-400,280],[-340,400],[-250,500],[-300,620],[-200,720],[-110,800]]},
 {key:'red',name:'Ridge Run',label:'Red piste, east valley',col:'#e5383b',w:16,groom:1,timed:1,pts:[[500,-300],[460,-200],[500,-90],[430,20],[470,130],[400,240],[440,360],[370,470],[400,580],[320,690],[230,790]]},
 {key:'black',name:'North Couloir',label:'Black piste, north face',col:'#15171c',w:13,groom:1,timed:1,pts:[[20,-295],[60,-380],[40,-460],[100,-540],[80,-630],[140,-720],[150,-810]]},
 {key:'park',name:'Snowpark',label:'Snowpark',col:'#ff9f1c',w:30,groom:1,timed:0,pts:[[180,250],[205,380],[215,510],[195,640],[165,770]]},
 {key:'powder',name:'West Face',label:'Freeride route',col:'#ffd23f',w:30,groom:0,timed:1,pts:[[-600,-345],[-680,-300],[-760,-210],[-800,-90],[-760,40],[-820,160],[-790,290],[-850,410],[-800,540],[-850,690]]}];
PISTES[3].timed=PISTES[3].park=1;PISTES[3].pace=16;PISTES[4].pace=12;
[
 ['Falkensturz','Black, steep face and long rollers','#22293b',15,[[-85,-306],[-113,-417],[-183,-519],[-180,-620],[-241,-746],[-280,-878]]],
 ['Tannenrausch','Forest, narrow gaps and tree islands','#08785f',16,[[-554,-235],[-522,-87],[-565,60],[-533,220],[-602,380],[-569,510],[-623,656],[-576,800]]],
 ['Flugschule','Big Air: 10 m mega kicker, second in line','#da491b',25,[[22,-120],[38,64],[64,245],[72,425],[45,600],[32,760]]],
 ['Eisbrecher','Black, mogul fields and steep berms','#26354c',14,[[509,-404],[458,-515],[386,-606],[404,-700],[345,-790],[322,-892]]],
 ['Donnergrat','Speed, long straight run over rollers','#be1942',21,[[628,-255],[666,-92],[731,116],[742,284],[805,473],[810,618],[859,800]]],
 ['Wolfszahn','Black, rock islands and cliff drops','#201c34',15,[[-560,-445],[-506,-558],[-440,-651],[-461,-755],[-410,-890]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,groom:1,timed:1,key:'extra'+i}));
['Blue, wide turns and gentle rollers','Red, rollers and side kickers','Black, steep mogul run','Park, rails, boxes and kickers','Freeride, powder and rock steps'].forEach((s,i)=>PISTES[i].label=s);
[
 ['Gletscherpipe','Halfpipe: round walls up to vertical','#773ec4',22,[[676,-394],[723,-509],[771,-625],[818,-740],[866,-856]]],
 ['Adlerklamm','Black, steep couloir with three rock steps','#191c2b',14,[[-736,-462],[-796,-555],[-820,-658],[-873,-759],[-846,-892]]],
 ['Wellenritt','Ski cross: double rollers and steep berms','#d33b39',19,[[-87,-61],[-117,80],[-81,201],[-125,330],[-101,458],[-155,565],[-122,670]]],
 ['Polarstern','Slopestyle: boxes, rails and two jump lines','#b54e08',23,[[268,-379],[260,-487],[238,-602],[253,-729],[228,-881]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,groom:1,timed:1,key:'line'+i}));
// Continuous west bowl, east ridge, north switchbacks and village runout.
// The waypoints are corridors. The snowfield determines the exact route and gradient.
[
 ['Spiralgrat','Felsgassen, Wellen, Spitzkehren','#5237af',18,[[-1002,-382],[-923,-254],[-962,-175],[-1062,-104],[-1050,-4],[-931,87],[-907,180],[-1015,285],[-1015,384],[-927,477],[-921,597],[-980,755]]],
 ['Kristallpass','Four ice tunnels on the east ridge','#007499',26,[[962,-308],[906,-175],[982,-47],[924,68],[967,181],[914,333],[1013,467],[961,590],[974,767]]],
 ['Skyline Park','Jump lines on the west slope','#c14913',26,[[-1090,-308],[-1135,-143],[-1110,49],[-1152,201],[-1092,372],[-1122,558],[-1043,711],[-887,815]]],
 ['Drachenrücken','North ridge, rocky spine and moguls','#a42249',19,[[-940,-480],[-952,-635],[-809,-713],[-685,-664],[-587,-779],[-589,-912],[-446,-984],[-301,-936],[-182,-1034],[4,-1020]]],
 ['Wildbruch','East flank, powder and drops','#276a39',24,[[1062,-294],[1140,-167],[1093,-14],[1162,119],[1080,225],[1141,348],[1102,482],[1151,607],[1078,767],[971,848]]],
 ['Adlerschanze','K 120, release Space at the lip','#ce2937',19,[[299,-264],[299,-155],[299,-65],[299,95],[299,206],[328,335],[281,461],[317,598],[242,743]]],
 ['Steinbock','Tight north-east traverse, short turns','#383552',15,[[1000,-436],[1071,-567],[950,-644],[961,-788],[809,-820],[705,-947],[552,-920],[454,-1043],[273,-1069],[121,-967]]],
 ['Lärchenweg','Forest switchbacks on the sunny slope','#16816c',14,[[-488,-286],[-383,-183],[-443,-72],[-370,59],[-473,172],[-478,289],[-425,407],[-495,532],[-446,694],[-278,804]]],
 ['Falkengrat','Steep gully, double edge','#ad3048',15,[[588,-274],[553,-112],[621,23],[561,158],[637,254],[579,385],[625,527],[511,641],[534,777],[372,848]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,key:'massiv'+i,groom:1,timed:1,high:true}));
[
 ['Schattengrat','Rock gully, double drop in the north-west','#623397',14,[[-461,-369],[-386,-475],[-326,-541],[-369,-664],[-286,-746],[-354,-853],[-235,-963],[-98,-1026]]],
 ['Silberwald','Forest slalom, staggered bumps','#117165',15,[[-657,-259],[-615,-139],[-701,-8],[-654,118],[-708,224],[-647,357],[-701,477],[-657,599],[-757,768]]],
 ['Sonnenbogen','Wide carving line, rollers and jump gates','#216bcb',19,[[150,-233],[206,-94],[153,39],[192,144],[129,253],[137,398],[143,541],[98,659],[166,811]]],
 ['Nordstern','Steep face, staggered kickers and moguls','#b83258',14,[[155,-317],[113,-432],[189,-538],[139,-659],[198,-752],[186,-851],[104,-929],[3,-987]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,key:'summit7_'+i,groom:1,timed:1,high:true}));
PISTES.push(
 {name:'Abendrot',key:'abendrot',natural:true,high:true,timed:1,groom:1,w:15,col:'#b83258',label:'West flank, steep start and wide arcs',pts:[[-840,-260],[-885,-165],[-852,-83],[-879,17],[-848,106],[-882,188],[-900,270],[-954,352],[-1020,460],[-1033,548],[-985,638],[-977,733]]},
 {name:'Morgenlicht',key:'morgenlicht',natural:true,high:true,timed:1,groom:1,w:17,col:'#1974ba',label:'East flank, S-turns along the forest',pts:[[750,-260],[733,-169],[781,-82],[811,7],[855,89],[827,176],[862,277],[826,364],[871,457],[913,547],[881,645],[914,739]]}
);
PISTES.push(
 {name:'Mondbogen',key:'arcWest2',high:true,timed:1,groom:1,w:17,grade:[.1,.28],bank:28,anchor:1,col:'#7337a7',label:'Nordbogen: long west traverse below the west peak',pts:[[-8,-1590],[-60,-1570],[-102,-1534],[-131,-1487],[-149,-1433],[-157,-1378],[-173,-1325],[-215,-1300],[-251,-1266],[-263,-1212],[-250,-1162],[-200,-1170],[-150,-1195],[-108,-1180],[-100,-1148]]},
 {name:'Sichelgrat',key:'arcIce2',high:true,timed:1,groom:1,w:13,grade:[.28,.5],bank:28,anchor:1,col:'#1c344f',label:'Nordbogen: steep fall line through the middle',pts:[[-12,-1593],[-34,-1542],[-27,-1487],[-12,-1433],[7,-1381],[30,-1340],[19,-1284],[21,-1228],[30,-1173],[64,-1145],[84,-1150]]},
 {name:'Kupferkar',key:'arcEast2',high:true,timed:1,groom:1,w:19,grade:[.14,.36],bank:28,anchor:1,col:'#cd4936',label:'Nordbogen: wide turns around the east peak',pts:[[8,-1590],[50,-1553],[85,-1500],[124,-1460],[160,-1420],[205,-1395],[245,-1360],[262,-1320],[265,-1283],[277,-1235],[305,-1205],[322,-1170],[304,-1140],[270,-1105],[225,-1096],[180,-1112],[165,-1138]]}
);
// Difficulty colours: green, blue, red, purple, black. Yellow = ungroomed, pink = snowpark.
const DIFF={gruen:['#1fae4b','Green','easy'],blau:['#2a78ff','Blue','intermediate'],rot:['#e5383b','Red','difficult'],lila:['#8e44d6','Purple','very difficult'],schwarz:['#15171c','Black','expert'],gelb:['#f2c514','Yellow','ungroomed'],pink:['#ff4fa3','Pink','snow park']};
const DIFFORDER=Object.keys(DIFF);
const RATING={Panorama:'gruen','Lärchenweg':'gruen',Sonnenbogen:'gruen',
 Wellenritt:'blau',Kristallpass:'blau',Silberwald:'blau',Morgenlicht:'blau',Mondbogen:'blau',Kupferkar:'blau',
 'Ridge Run':'rot',Tannenrausch:'rot',Donnergrat:'rot',Steinbock:'rot',Nordstern:'rot',Abendrot:'rot',Sichelgrat:'rot',
 Spiralgrat:'lila','Drachenrücken':'lila',Schattengrat:'lila',
 'North Couloir':'schwarz',Falkensturz:'schwarz',Eisbrecher:'schwarz',Wolfszahn:'schwarz',Adlerklamm:'schwarz',Falkengrat:'schwarz',
 'West Face':'gelb',Wildbruch:'gelb',
 Snowpark:'pink',Flugschule:'pink',Gletscherpipe:'pink',Polarstern:'pink','Skyline Park':'pink',Adlerschanze:'pink'};
PISTES.find(p=>p.name==='Adlerschanze').jump=390;
// New areas beyond the old ±1720 m box, each with its own character:
// West (Gamskar) long traverses and powder, north-west (Weißgrat) glacier bowls and couloirs,
// east (Hochkogel) big red and black lines plus a forest run, south-east (Sonnleiten) gentle sunny valleys.
// Routes come from a grade-limited path search over the terrain. Valley connectors link every area to the old core.
[
 ['Murmeltier','Long west traverse from the Kesselgrat','blau',20,0,[[-1040,-440],[-1097,-480],[-1098,-540],[-1137,-584],[-1221,-602],[-1293,-615],[-1360,-628],[-1419,-602],[-1482,-600],[-1557,-633],[-1620,-630],[-1657,-573],[-1680,-507],[-1702,-440],[-1737,-383],[-1737,-324],[-1707,-260],[-1678,-189],[-1640,-140],[-1580,-77],[-1540,-17],[-1502,58],[-1482,127],[-1480,193],[-1480,260],[-1487,325],[-1503,387],[-1512,460],[-1518,538],[-1529,607],[-1560,678],[-1602,738],[-1653,780],[-1702,820],[-1760,860]]],
 ['Westtal','Valley run from the Gamskar to the Kesselbahn','rot',18,0,[[-2300,-380],[-2227,-378],[-2142,-403],[-2096,-448],[-2042,-507],[-1998,-572],[-1947,-634],[-1918,-690],[-1853,-696],[-1801,-639],[-1782,-555],[-1744,-480],[-1680,-417],[-1640,-357],[-1600,-282],[-1560,-215],[-1520,-155],[-1480,-95],[-1440,-33],[-1402,38],[-1382,107],[-1378,180],[-1364,260],[-1340,338],[-1313,407],[-1287,478],[-1258,545],[-1220,607],[-1180,671],[-1140,727],[-1097,777],[-1037,802],[-1000,800]]],
 ['Gamskar','Powder in the west cirque','gelb',30,0,[[-2290,-330],[-2257,-247],[-2243,-172],[-2232,-103],[-2230,-32],[-2230,37],[-2230,101],[-2230,186],[-2230,250],[-2230,310],[-2230,372],[-2230,441],[-2230,523],[-2227,605],[-2205,663],[-2150,710],[-2092,750],[-2028,810],[-1974,843],[-1910,870],[-1845,887],[-1783,881],[-1750,870]]],
 ['Gamsrinne','Steep gully below the Gamsspitze','schwarz',13,0,[[-2380,-300],[-2360,-222],[-2331,-160],[-2282,-107],[-2240,-51],[-2202,18],[-2173,87],[-2149,151],[-2131,209],[-2100,280],[-2069,360],[-2051,440],[-2019,520],[-1973,591],[-1922,649],[-1880,711],[-1840,760],[-1780,829],[-1760,860]]],
 ['Hochtalweg','High trail from the Gamskar to the Weißgrat','blau',16,0,[[-2330,-430],[-2277,-471],[-2243,-525],[-2219,-585],[-2210,-670],[-2217,-732],[-2228,-810],[-2230,-888],[-2228,-957],[-2217,-1023],[-2217,-1092],[-2225,-1162],[-2190,-1228],[-2150,-1270],[-2087,-1306],[-2027,-1332],[-1950,-1321],[-1877,-1297],[-1815,-1279],[-1755,-1284],[-1690,-1299],[-1630,-1330],[-1567,-1363],[-1492,-1383],[-1432,-1390],[-1347,-1408],[-1272,-1414],[-1203,-1410],[-1130,-1410],[-1050,-1412],[-977,-1421],[-915,-1417],[-850,-1405],[-795,-1365],[-770,-1290]]],
 ['Weißgrat-Couloir','Steep couloir off the glacier crest','schwarz',12,0,[[-1350,-2400],[-1279,-2384],[-1223,-2342],[-1165,-2300],[-1112,-2255],[-1081,-2180],[-1078,-2105],[-1030,-2060],[-977,-2011],[-933,-1942],[-910,-1873],[-888,-1800],[-859,-1729],[-843,-1640],[-823,-1573],[-792,-1500],[-772,-1427],[-770,-1367],[-770,-1280]]],
 ['Gletscherweg','Wide arcs below the Weißgrat','blau',22,0,[[-1184,-2412],[-1128,-2446],[-1070,-2468],[-1012,-2490],[-962,-2527],[-914,-2564],[-844,-2554],[-792,-2502],[-723,-2510],[-672,-2565],[-590,-2588],[-532,-2616],[-490,-2662],[-445,-2703],[-393,-2672],[-352,-2603],[-310,-2526],[-279,-2457],[-271,-2397],[-292,-2308],[-323,-2239],[-337,-2150],[-370,-2092],[-437,-2030],[-488,-1990],[-550,-1930],[-597,-1890],[-648,-1850],[-710,-1790],[-750,-1741],[-783,-1672],[-801,-1603],[-796,-1537],[-783,-1470],[-772,-1403],[-770,-1330],[-770,-1290]]],
 ['Firnhang','Open steep face with rollers','lila',18,0,[[-1450,-2440],[-1485,-2382],[-1548,-2331],[-1610,-2260],[-1659,-2203],[-1714,-2178],[-1747,-2131],[-1722,-2058],[-1707,-1997],[-1721,-1922],[-1720,-1853],[-1687,-1782],[-1630,-1722],[-1572,-1673],[-1530,-1622],[-1490,-1571],[-1441,-1509],[-1370,-1461],[-1290,-1429],[-1219,-1420],[-1134,-1420],[-1068,-1420],[-990,-1418],[-917,-1404],[-850,-1375],[-792,-1317],[-770,-1280]]],
 ['Weißbach','Link from the Adlerklamm into the basin','gruen',12,1,[[-846,-890],[-846,-977],[-853,-1050],[-859,-1121],[-808,-1192],[-766,-1250]]],
 ['Ostgrat','From the east peak across to the Kogeltal','rot',16,0,[[1062,-372],[1141,-411],[1198,-459],[1274,-443],[1342,-437],[1414,-432],[1453,-484],[1488,-551],[1554,-520],[1594,-460],[1627,-404],[1657,-338],[1701,-269],[1752,-211],[1792,-140],[1812,-62],[1814,5],[1816,67],[1827,133],[1834,195],[1832,255],[1812,313],[1794,340]]],
 ['Hochkogel','Big east descent in wide turns','rot',20,0,[[2448,-990],[2459,-940],[2469,-889],[2527,-820],[2571,-771],[2604,-709],[2653,-660],[2680,-640],[2681,-577],[2666,-508],[2659,-439],[2630,-381],[2590,-317],[2557,-255],[2528,-191],[2468,-155],[2385,-182],[2330,-150],[2252,-127],[2186,-90],[2130,-50],[2070,-10],[2012,30],[1963,70],[1912,119],[1870,190],[1830,263],[1790,330]]],
 ['Ostwand','Straight fall line off the Hochkogel','schwarz',14,0,[[2390,-1060],[2359,-987],[2350,-920],[2350,-853],[2350,-787],[2352,-725],[2363,-665],[2360,-598],[2330,-520],[2290,-442],[2250,-380],[2210,-317],[2170,-240],[2130,-160],[2090,-80],[2050,-7],[2010,60],[1970,127],[1930,191],[1890,240],[1830,300],[1790,340]]],
 ['Kogelwald','Narrow forest lane at the Kogelkopf','blau',13,0,[[2590,170],[2550,99],[2510,48],[2470,-10],[2430,-74],[2388,-127],[2319,-161],[2257,-145],[2210,-70],[2188,3],[2150,72],[2103,134],[2045,172],[1992,212],[1943,263],[1892,312],[1850,363],[1830,390]]],
 ['Ostbach','Valley trail back to the Ostbahn','gruen',14,0,[[1590,523],[1550,570],[1490,630],[1423,690],[1363,730],[1299,777],[1250,828],[1201,868],[1137,885],[1068,877],[1030,870]]],
 ['Kogeltal','Valley trail to Sonnleiten','gruen',16,0,[[1790,330],[1750,388],[1701,430],[1639,472],[1590,523],[1550,577],[1512,635],[1483,697],[1459,768],[1451,835],[1470,918],[1477,977],[1470,1057],[1468,1123],[1457,1192],[1450,1268],[1450,1328],[1450,1350]]],
 ['Sonnleiten','Wide sunny slope down to the Ostbahn','gruen',24,0,[[2200,1960],[2220,1898],[2237,1820],[2231,1740],[2200,1667],[2169,1607],[2160,1531],[2160,1462],[2151,1393],[2129,1320],[2120,1242],[2118,1173],[2098,1102],[2063,1033],[2040,960],[2018,880],[1980,800],[1940,723],[1891,663],[1822,632],[1762,643],[1711,678],[1640,705],[1562,725],[1493,747],[1420,780],[1340,820],[1267,860],[1198,891],[1127,898],[1067,887],[1040,880]]],
 ['Fuchsweg','Narrow turns through the south slope','rot',11,0,[[2190,1950],[2194,1870],[2167,1813],[2110,1782],[2037,1750],[1963,1785],[1875,1769],[1817,1730],[1770,1690],[1728,1643],[1677,1583],[1630,1512],[1590,1453],[1528,1390],[1477,1359],[1450,1350]]]
].forEach(([name,label,diff,w,nat,pts],i)=>{RATING[name]=diff;const p={name,label,w,pts,key:'ext'+i,col:'#fff',groom:1,timed:1,high:true,ext:true};if(nat)p.natural=true;PISTES.push(p)});
// Skicross next to the village: banked turns, whoops and tabletops down the forest slope south of the parks, own tow back up.
PISTES.push({name:'Skicross',label:'Skicross: steep berms, rollers and jumps',key:'skicross',w:12,col:'#fff',groom:1,timed:1,high:true,ext:true,full:1,skicross:1,
 pts:[[-772,884],[-800,925],[-850,975],[-800,1040],[-865,1100],[-815,1165],[-880,1222],[-858,1262],[-832,1283]]});RATING.Skicross='pink';
// Waldpark: natural park line through the dense forest below the Sonnleitenbahn top, rejoins the Fuchsweg.
PISTES.push({name:'Waldpark',label:'Nature park: wooden rails, boxes and kickers between the trees',key:'waldpark',w:10,col:'#fff',groom:1,high:true,ext:true,full:1,waldpark:1,grade:[.1,.26],
 pts:[[2175,1995],[2165,2045],[2140,2100],[2110,2145],[2065,2180],[2015,2200],[1970,2190],[1935,2158],[1910,2112],[1885,2068],[1866,2020],[1855,1965],[1849,1905],[1845,1840],[1840,1752]]});RATING.Waldpark='pink';
PISTES.forEach(p=>{p.diff=RATING[p.name]||'rot';p.col=DIFF[p.diff][0];if(p.diff==='gelb')p.groom=0;p.label=p.label.replace(/^(Blau|Rot|Schwarz|Park|Freeride), /,'')});
const diffName=p=>DIFF[p.diff][1]+', '+DIFF[p.diff][2];
const LIFTS=[{name:'Summit Express',a:[-150,840],b:[-40,-205]},{name:'Nordbahn',key:'nordA',to:'Top station',thru:1,ends:['middle station','top station'],a:[50.7,-298.9],b:[285,-335],was:[150,-870,45,-305]},{name:'Peak Three Lift',a:[270,840],b:[650,-354],was:[270,840,505,-290]},{name:'Westgondel',kind:'cabin',a:[-780,800],b:[-590,-330]},{name:'Parkbügel',kind:'tow',a:[110,830],b:[180,230]}];

LIFTS.push({name:'Kesselbahn',a:[-858,855],b:[-1020,-429]},{name:'Ostbahn',a:[1019,876],b:[1014,-383]},{name:'Nordgratbahn',a:[-18,-1054],b:[-984,-484],was:[15,-1070,-984,-484]},{name:'Park Express',a:[-989,797],b:[-1110,-350]},{name:'Steinbockbahn',kind:'cabin',a:[145,-1010],b:[944,-380],was:[145,-1010,1048,-442]});
LIFTS.push({name:'Bogenbahn',kind:'cabin',a:[54,-1146],b:[-12,-1622],was:[99,-1110,-12,-1622]});
// Lifts of the new areas. Each valley station collects the runs of its area. Since 1.8.26 every top station stands above the runs
// it serves, so nobody has to climb to a start: before moving one, check it with the test "every lift leads down to its runs".
LIFTS.push({name:'Gamskarbahn',kind:'cabin',ext:1,a:[-1735,880],b:[-2350,-376],was:[-1735,880,-2325,-375]},{name:'Gletscherbahn',kind:'cabin',ext:1,a:[-800,-1310],b:[-1420,-2458],was:[-800,-1310,-1310,-2415]},{name:'Bachlift',ext:1,a:[-735,-1235],b:[-1022,-480],was:[-735,-1235,-665,-985]},{name:'Hochkogelbahn',key:'kogelA',to:'Ostwand',kind:'cabin',ext:1,a:[1812,363],b:[2518,-1080],was:[1805,345,2405,-1045]},{name:'Hochkogelbahn',key:'kogelB',to:'Ostgrat',twin:1,thru:1,kind:'cabin',ext:1,a:[1795.3,366],b:[1069,-408],was:[1776,362,1090,-385]},{name:'Kogellift',ext:1,a:[1865,410],b:[2585,160]},{name:'Sonnleitenbahn',ext:1,a:[1470,1365],b:[2190,1965]},{name:'Skicross-Lift',kind:'tow',ext:1,a:[-790,1292],b:[-742,892]});
// Lift 54 since 1.8.33: the Nordbügel became a chairlift with three stations. Up the old line to the old top, now the
// middle station, and on down to the top station in the saddle between Polarstern and Adlerschanze. Like the Hochkogelbahn
// both lines start in the shared station and chairs ride on through it (thru); the twin runs from there to the valley,
// so its "top" is the valley station.
LIFTS.push({name:'Nordbahn',key:'nordB',to:'Valley station',twin:1,thru:1,ext:1,ends:['middle station','valley station'],a:[39.3,-311.1],b:[150,-870],was:[150,-870,45,-305]});
// Riders get on and off at the right-hand side of the line; at these lifts at the left, where their runs meet the stations.
for(const l of LIFTS)if(['Summit Express','Peak Three Lift','Westgondel','Kesselbahn','Nordgratbahn','Park Express','Steinbockbahn','Hochkogelbahn','Nordbahn','Kogellift','Sonnleitenbahn','Skicross-Lift','Gamskarbahn'].includes(l.name))l.left=1;
Object.assign(PISTES.find(p=>p.name==='Gletscherpipe'),{grade:[.22,.58],bank:46});
// Runs whose first metres lead through a lift station start behind it: metres along the run (default 9).
for(const [n,s] of [['Kogelwald',30],['Ostgrat',50],['Kogeltal',52]])PISTES.find(p=>p.name===n).from=s;
// Runs lengthened up to a lift (since 1.8.32): the new top part, from the lift down to the old start (addHead in world.js).
// pts: points from the lift exit down to the old start; hw: half width of the new part where it must pass between lift towers;
// y0: height of the lift platform; from: metres from the lift to the start, where the first metres are shared with another run;
// join: metres below the old start where the new part meets the run (its old top stays in the ground); keep: the race still
// starts at the old start (ski jump: the inrun stays as it is), the new part only leads there; own: its surface wins over
// every run it passes or shares; cap: steepest grade over 15 m the new part may have (default 1.02);
// like: [run, metres]: leaves the lift together with that run and has exactly its height for so many metres.
const HEADS={
 Wellenritt:{pts:[[-66,-205],[-100,-200],[-135,-182],[-150,-145],[-138,-105],[-112,-74]],y0:576,from:95},
 // Straight down onto the run (1.8.56): until 1.8.55 it swung west, crossed the slope and turned off at a right angle.
 Flugschule:{pts:[[-30,-182],[-23,-158],[-11,-126],[4,-92],[18,-58]],hw:14,y0:578,join:90,key:'h2',steep:.76},
 Kristallpass:{pts:[[1026,-372],[1027,-352],[1002,-345],[978,-334]],hw:11,y0:684},
 // Nordbahn (1.8.33): four runs from the top station in the saddle, Falkensturz from the middle station on the old top.
 // Nordstern shares the first metres with Polarstern and turns off above its first kicker, so its start gate is below.
 Polarstern:{pts:[[281,-350],[276,-363]],y0:444,own:1},
 Adlerschanze:{pts:[[296,-322],[298,-300],[299,-282]],y0:444,keep:1,own:1},
 Sonnenbogen:{pts:[[274,-322],[268,-300],[263,-276],[259,-250],[252,-224],[246,-198],[234,-170],[226,-142],[216,-114]],y0:444,join:160,hw:6,own:1},
 Nordstern:{pts:[[281,-350],[276,-363],[268,-380],[266,-400],[264,-418],[250,-434],[232,-452],[215,-475],[201,-503],[189,-527]],y0:444,join:250,hw:8,own:1,from:100},
 Falkensturz:{pts:[[22,-322],[-2,-334],[-26,-348],[-50,-364],[-74,-380],[-94,-398]],y0:608,join:110,own:1},
 // Peak Three Lift (1.8.38): the top station stands on the knoll beside the Gletscherpipe (until 1.8.37 it stood 35 m lower at the
 // start of the Ridge Run). The pipe begins 45 m
 // north of it across the flat top, Eisbrecher and Ridge Run leave
 // to the west, Falkengrat and Donnergrat to the south.
 Donnergrat:{pts:[[635,-350],[626,-337],[623,-318],[625,-300],[628,-280]],hw:10,y0:584,own:1,cap:.7,key:'h2'},
 Falkengrat:{pts:[[635,-350],[630,-336],[621,-311],[605,-290]],hw:11,y0:584,own:1,cap:.8,key:'h2',from:40,like:['Donnergrat',18]},
 'Ridge Run':{pts:[[638,-352],[618,-354],[596,-344],[574,-328],[552,-312],[530,-298],[508,-284]],hw:11,y0:584,join:30,own:1,cap:.6,from:60,like:['Eisbrecher',24]},
 Eisbrecher:{pts:[[638,-352],[618,-356],[596,-364],[572,-376],[545,-388]],y0:584,own:1,cap:.6,key:'h2'},
 // Westgondel (1.8.35): Silberwald west, Tannenrausch down the ridge beside the lift; Schattengrat and Lärchenweg pass under
 // the gondola south of the station and traverse into the bowl in the east. The start gates stand where the ways part.
 Silberwald:{pts:[[-602,-318],[-614,-298],[-638,-282],[-652,-268]],y0:523,own:1,cap:.65,from:35,like:['Lärchenweg',12]},
 Tannenrausch:{pts:[[-602,-318],[-607,-302],[-608,-282],[-610,-260],[-613,-240],[-608,-218],[-594,-204],[-575,-190],[-556,-174]],y0:523,join:100,own:1,cap:.75,from:60,like:['Lärchenweg',30]},
 Schattengrat:{pts:[[-602,-318],[-607,-302],[-606,-285],[-597,-272],[-582,-278],[-566,-292],[-546,-306],[-522,-322],[-498,-338],[-478,-352]],y0:523,own:1,cap:.6,from:165,like:['Lärchenweg',176]},
 Lärchenweg:{pts:[[-602,-318],[-607,-302],[-606,-285],[-597,-272],[-582,-278],[-566,-292],[-546,-306],[-522,-322],[-500,-334],[-480,-332],[-466,-315],[-460,-292]],y0:523,join:40,own:1,cap:.5,from:165},
 Abendrot:{pts:[[-605,-328],[-631,-331],[-656,-318],[-683,-305],[-716,-289],[-750,-275],[-785,-260],[-815,-243],[-845,-221],[-868,-192]],hw:8,y0:523,join:120,own:1,cap:.5,from:120},
 Wolfszahn:{pts:[[-601,-332],[-602,-343],[-593,-351],[-577,-351],[-563,-349],[-549,-353],[-536,-363],[-523,-383],[-508,-406],[-499,-430],[-503,-458],[-513,-485]],hw:6,y0:523,join:80,own:1,cap:.8,from:40},
 // Gamskarbahn (1.8.36): the top station moved down onto a shelf in the lowered nose (lowerNose in world.js); Gamsrinne leaves
 // it to the south, Westtal and Hochtalweg go round its north end together.
 Gamsrinne:{pts:[[-2360,-370],[-2368,-350],[-2376,-328],[-2380,-308]],hw:9,y0:764,join:30,own:1,cap:.6},
 Westtal:{pts:[[-2364,-368],[-2369,-381],[-2366,-394],[-2355,-402],[-2340,-404],[-2322,-396],[-2302,-386],[-2282,-380]],hw:9,y0:764,join:40,own:1,cap:.65,from:60,like:['Hochtalweg',45]},
 Hochtalweg:{pts:[[-2364,-368],[-2369,-381],[-2366,-394],[-2355,-402],[-2340,-407],[-2326,-418],[-2312,-435]],hw:9,y0:764,join:40,own:1,cap:.26,from:62}};
// A longer run is a new race: its best times start again under a new key.
for(const n in HEADS){const p=PISTES.find(p=>p.name===n),h=HEADS[n];p.head=h.pts;if(h.keep)p.keep=1;else p.key+=h.key||'h';if(h.hw)p.hw=h.hw;if(h.y0)p.y0=h.y0;if(h.from)p.from=h.from;if(h.join)p.join=h.join;if(h.own)p.own=1;if(h.steep)p.steep=h.steep;if(h.cap)p.cap=h.cap;if(h.like)p.like=h.like}
// Since 1.8.40 (relief.js) these runs fall much more evenly and take a clearly different time: new best times.
for(const n of ['Adlerklamm','Wildbruch','Gamskar','Drachenrücken','Wolfszahn','Ostgrat','Spiralgrat'])PISTES.find(p=>p.name===n).key+='r';
const startS=p=>(p.from||9)-(p.keep?0:p.h0||0);
// Fully groomed into the terrain, also where they run close to the old area (they used to keep its bumps).
for(const n of ['Murmeltier','Ostgrat'])PISTES.find(p=>p.name===n).full=1;
function smoothArr(a,r){const b=Float32Array.from(a),n=a.length;for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.max(0,i-r);j<=Math.min(n-1,i+r);j++){s+=b[j];c++}a[i]=s/c}}
function monotone(a,d){for(let i=1;i<a.length;i++)if(a[i]>a[i-1]-d)a[i]=a[i-1]-d}
// s counts from the old start of a run; a top part added later (addHead) lies at s<0, i0 samples long.
const sOfI=(p,i)=>(i-(p.i0||0))*p.ds;
function pisteG(pi,s){const f=clamp(s/pi.ds+(pi.i0||0),0,pi.n),i=Math.min(pi.n-1,f|0);return lerp(pi.G[i],pi.G[i+1],f-i)}
function pisteAt(pi,s){const i=clamp(Math.round(s/pi.ds)+(pi.i0||0),0,pi.n);return{x:pi.X[i],z:pi.Z[i],dx:pi.DX[i],dz:pi.DZ[i]}}

