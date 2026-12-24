// Freeride · Terrain mesh, pistes, horizon ring, jumps, pipe, rails, rocks and trees
function genBase(){for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++)HB[iz*NV+ix]=rawH(axis[ix],axis[iz])}
function contourRoute(pi,k){
 const pts=pi.pts.map(([x,z])=>new V3(x,0,z));
 if(k<15||pi.natural||pi.ext)return pts; // New runs come pre-planned along the terrain.
 const height=k>=24?rawH:(x,z)=>bil(HB,x,z);
 // Choose a line within each bend, balancing downhill grade and cross-slope excavation.
 const rows=pts.map((p,i)=>{
  const t=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
  const candidates=i===0||i===pts.length-1||k===20&&i<5?[0]:[-32,-24,-16,-8,0,8,16,24,32];
  return candidates.map(d=>{
   const q=new V3(p.x+d*t.z,0,p.z-d*t.x),h=height(q.x,q.z);
   const cross=height(q.x+t.z*13,q.z-t.x*13)-height(q.x-t.z*13,q.z+t.x*13);
   return {q,h,cost:0,local:.009*d*d+.04*cross*cross,prev:null}
  })
 });
 for(let i=1;i<rows.length;i++)for(const a of rows[i]){
  a.cost=Infinity;
  for(const b of rows[i-1]){
   const len=a.q.distanceTo(b.q),grade=(b.h-a.h)/len;
   let cost=b.cost+a.local+1800*Math.max(0,.15-grade)**2+350*Math.max(0,grade-.7)**2;
   let last=b.h;
   for(let j=1;j<=6;j++){
    const y=height(lerp(b.q.x,a.q.x,j/6),lerp(b.q.z,a.q.z,j/6));
    cost+=.9*Math.max(0,y-last+.5)**2;last=y
   }
   if(cost<a.cost){a.cost=cost;a.prev=b}
  }
 }
 const path=[];for(let a=rows[rows.length-1][0];a;a=a.prev)path.unshift(a.q);
 return path
}
// Even out a run's grade between lo and hi, keeping its total drop and average height.
function evenGrade(pi,lo,hi){
 const n=pi.n,ds=pi.ds,G=pi.G,g=[];for(let i=0;i<n;i++)g.push((G[i]-G[i+1])/ds);
 const tot=g.reduce((a,b)=>a+b,0);let a=-1,b=1;
 for(let k=0;k<50;k++){const c=(a+b)/2,s=g.reduce((s,x)=>s+clamp(x+c,lo,hi),0);if(s>tot)b=c;else a=c}
 const c=(a+b)/2,H=new Float32Array(n+1);H[0]=G[0];for(let i=0;i<n;i++)H[i+1]=H[i]-clamp(g[i]+c,lo,hi)*ds;
 if(pi.anchor){
  // Meet the untouched slope at both ends, so the run starts and finishes flush with the terrain.
  const a=bil(HB,pi.X[0],pi.Z[0])-H[0],b=bil(HB,pi.X[n],pi.Z[n])-H[n];for(let i=0;i<=n;i++)G[i]=H[i]+a+(b-a)*i/n
 }else{let m=0;for(let i=0;i<=n;i++)m+=G[i]-H[i];m/=n+1;for(let i=0;i<=n;i++)G[i]=H[i]+m}
 smoothArr(G,6)
}
// What a run adds to its even bed: the walls of the pipe, the berms of the Skicross, gentle waves on the Skyline Park.
// u: metres along the stored line, d: metres from it.
function bedShape(pi,u,v,d){return ZT?0:pi.k===13?2.8*Math.pow(d/pi.w,2)*sstep(34,90,u)*(1-sstep(pi.L-90,pi.L-30,u)):pi.skicross?sxBank(pi,u,v):pi.k===19?1.8*noise(axis[v%NV]*.037,axis[Math.floor(v/NV)]*.037)*sstep(55,110,u):0}
const SNOWBANK=new Uint8Array(NN);
// Bank width per side of a run: the deeper the run cuts into the slope, the wider and softer its bank.
// The new top part of a run: a smooth line from the lift down into the old start, its height from the ground below,
// smoothed, ending exactly at the old run and never rising on the way down.
// join (since 1.8.33): the new part meets the run J metres below its old start; the run then begins with the new part,
// the old top stays in the ground as it was. Old sample k lies at new index k+i0 (i0 = m-J may be negative), pi.old keeps the old line.
function addHead(pi){
 const ds=pi.ds,n0=pi.n,J=Math.round((pi.join||0)/ds),j=Math.min(n0,J+Math.round(20/ds)),ctl=[...pi.head.map(([x,z])=>new V3(x,0,z)),new V3(pi.X[J],0,pi.Z[J]),new V3(pi.X[j],0,pi.Z[j])];
 const c=new T.CatmullRomCurve3(ctl,false,'centripetal'),tEnd=(ctl.length-2)/(ctl.length-1),F=[],acc=[0];
 for(let i=0;i<=800;i++)F.push(c.getPoint(tEnd*i/800));for(let i=1;i<F.length;i++)acc.push(acc[i-1]+F[i].distanceTo(F[i-1]));
 const len=acc[acc.length-1],m=Math.max(2,Math.round(len/ds)),n=n0-J+m,X=new Float32Array(n+1),Z=new Float32Array(n+1),G=new Float32Array(n+1),DX=new Float32Array(n+1),DZ=new Float32Array(n+1);
 for(let i=0,q=0;i<m;i++){const s=len*i/m;while(q<acc.length-2&&acc[q+1]<s)q++;const f=clamp((s-acc[q])/(acc[q+1]-acc[q]||1),0,1);X[i]=lerp(F[q].x,F[q+1].x,f);Z[i]=lerp(F[q].z,F[q+1].z,f)}
 X.set(pi.X.subarray(J),m);Z.set(pi.Z.subarray(J),m);G.set(pi.G.subarray(J),m);
 // The ground below: the old snow surface (it holds the cuts of runs the new part shares), towards the old start the natural
 // slope, because the old start was cut into it. The new part leaves the lift platform at its height and sinks evenly into
 // the cut of the old start over its last metres, so the wall behind the old start becomes part of a steady slope.
 const H=new Float32Array(m+1),hl=m*ds;for(let i=0;i<=m;i++){const x=X[Math.min(i,m)],z=Z[Math.min(i,m)];H[i]=lerp(bil(HGO||HB,x,z),bil(HB,x,z),sstep(.45,.85,i/m))}
 smoothArr(H,5);smoothArr(H,5);const e0=(pi.y0??H[0])-H[0],eE=pi.G[J]-H[m],L0=Math.min(30,hl*.3),LE=Math.min(90,hl*.65);
 for(let i=0;i<=m;i++){const s=i*ds;H[i]+=e0*(1-sstep(0,L0,s))+eE*clamp((s-(hl-LE))/LE,0,1)}
 // From a platform cut into a saddle the run must not climb first: it is cut down to leave the platform downhill.
 if(pi.own&&pi.y0!=null)for(let i=1;i<=m;i++)H[i]=Math.min(H[i],H[i-1]-ds*.02);
 const pools=[];for(let i=0;i<=m;i++){pools.push({sum:H[i]+i*ds*.04,n:1,end:i===m});while(pools.length>1){const a=pools[pools.length-2],b=pools[pools.length-1];if(a.sum/a.n>=b.sum/b.n)break;
  // the last sample is fixed to the old run: a pool holding it keeps its height
  if(b.end){const y=b.sum/b.n;a.end=true;a.sum=y*(a.n+b.n);a.n+=b.n}else{a.sum+=b.sum;a.n+=b.n}pools.pop()}}
 {let i=0;for(const a of pools)for(let l=0;l<a.n;l++,i++)H[i]=a.sum/a.n-i*ds*.04}
 smoothArr(H.subarray(0,m+1),3);H[m]=pi.G[J];
 // like (since 1.8.35): runs that leave the lift together have one surface there. The first metres take the other run's height,
 // from the fork on this run sinks from that height into its own line.
 const q=pi.like?Math.round(pi.like[1]/ds):0;
 if(q){const o=PISTES.find(r=>r.name===pi.like[0]);for(let i=0;i<=q;i++)H[i]=pisteG(o,i*ds-o.h0);
  const e=H[q]-H[q+1]-ds*.2,LQ=Math.min(70,(m-q)*ds*.7);for(let i=q+1;i<m;i++)H[i]+=e*(1-sstep(0,LQ,(i-q)*ds));
  for(let i=q+1;i<m;i++)H[i]=Math.max(pi.G[J]+(m-i)*ds*.03,Math.min(H[i],H[i-1]-ds*.03))}
 // No stretch of the new part steeper than the steepest old runs (or cap): where it would be, it leans towards an even slope.
 {const w=Math.max(1,Math.round(15/ds)),bot=H[m],F=H.slice(),steep=()=>{let s=0;for(let i=0;i+w<=m;i++)s=Math.max(s,(H[i]-H[i+w])/(w*ds));return s};
  // With cap (since 1.8.35) only the steep stretches spread out along the run, the rest keeps to the ground.
  if(pi.cap)for(let it=0;it<3000;it++){let any=false;for(let i=q+1;i<m;i++){const a=Math.max(0,i-w),b=Math.min(m,i+w);if((H[a]-H[b])/((b-a)*ds)>pi.cap){H[i]=(H[i-1]+H[i+1])/2;any=true}}if(!any)break}
  for(let k=.1;k<=1.001&&steep()>(pi.cap||1.02);k+=.1)for(let i=q+1;i<=m;i++)H[i]=lerp(F[i],H[q]+(bot-H[q])*(i-q)/(m-q),k)}
 G.set(H.subarray(0,m));
 {let mx=0,cut=0,fill=0;const w=Math.max(1,Math.round(15/ds));for(let i=0;i+w<=m+w&&i+w<=n;i++)mx=Math.max(mx,(G[i]-G[i+w])/(w*ds));for(let i=0;i<m;i++){const d=G[i]-bil(HGO||HB,X[i],Z[i]);cut=Math.min(cut,d);fill=Math.max(fill,d)}pi.headInfo={len:m*ds,mx,cut,fill}}
 for(let i=0;i<=n;i++){const a=Math.max(0,i-1),b=Math.min(n,i+1),dx=X[b]-X[a],dz=Z[b]-Z[a],l=Math.hypot(dx,dz)||1;DX[i]=dx/l;DZ[i]=dz/l}
 pi.old={X:pi.X,Z:pi.Z,G:pi.G,DX:pi.DX,DZ:pi.DZ,n:n0};
 Object.assign(pi,{n,X,Z,G,DX,DZ,i0:m-J,h0:(m-J)*ds,hl:m*ds})}
function bankWidths(pi){const n=pi.n,BL=new Float32Array(n+1),BR=new Float32Array(n+1);
 for(let i=0;i<=n;i++)for(const [sd,B] of [[1,BL],[-1,BR]]){const o=sd*(pi.w+18),x=pi.X[i]-pi.DZ[i]*o,z=pi.Z[i]+pi.DX[i]*o;B[i]=clamp(20+1.15*Math.abs(bil(HB,x,z)-pi.G[i]),26,BANKMAX)}
 smoothArr(BL,12);smoothArr(BR,12);pi.BL=BL;pi.BR=BR}
const BANKMAX=56,smoother=t=>t<=0?0:t>=1?1:t*t*t*(t*(t*6-15)+10);
function genPistes(){
 const tmpD=new Float32Array(NN),tmpS=new Float32Array(NN),SUMW=new Float32Array(NN),SUMWG=new Float32Array(NN),MAXW=new Float32Array(NN);
 // Bank surface: every run offers its own soft bank, the nearest run (relative to its bank width) dominates.
 const SE=new Float32Array(NN),SED=new Float32Array(NN),TMIN=new Float32Array(NN).fill(9),bankAdd=(v,t,w,g)=>{const e=Math.exp(-9*Math.max(0,t));SE[v]+=e;SED[v]+=e*w*(g-HB[v]);if(t<TMIN[v])TMIN[v]=t};
 const blend=(sw,sg,mx,out)=>{for(let v=0;v<NN;v++){const b=1-mx[v];out[v]=sw[v]>0?(HB[v]*b+sg[v])/(b+sw[v]):HB[v]}};
 const scan=(pi,R,step)=>{for(let i=0;i<pi.n;i+=step){const j=Math.min(pi.n,i+step),ax=pi.X[i],az=pi.Z[i],bx=pi.X[j],bz=pi.Z[j],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;
  const x0=Math.max(0,Math.floor(gxOf(Math.min(ax,bx)-R))),x1=Math.min(N,Math.ceil(gxOf(Math.max(ax,bx)+R))),z0=Math.max(0,Math.floor(gxOf(Math.min(az,bz)-R))),z1=Math.min(N,Math.ceil(gxOf(Math.max(az,bz)+R)));
  for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){const v=iz*NV+ix,x=axis[ix],z=axis[iz],t=clamp(((x-ax)*dx+(z-az)*dz)/l2,0,1),ex=x-ax-dx*t,ez=z-az-dz*t,d=Math.sqrt(ex*ex+ez*ez);
   if(d<tmpD[v]){tmpD[v]=d;tmpS[v]=(i+t*(j-i))*pi.ds}}}};
 (ZT?[...PISTES,...Zirbe.LINKS]:PISTES).forEach((pi,k)=>{
  // Before the first new run: keep the old snow surface, old trees, rocks and houses decide their places on it.
  if(pi.ext&&!EDGE0){EDGE0=EDGE.slice();HGO=new Float32Array(NN);blend(SUMW,SUMWG,MAXW,HGO)}
  const c=new T.CatmullRomCurve3(contourRoute(pi,k),false,'centripetal');if(pi.high)c.arcLengthDivisions=1400;const L=c.getLength(),n=Math.max(8,Math.round(L/3)),sp=c.getSpacedPoints(n);
  Object.assign(pi,{k,L,n,ds:L/n,X:new Float32Array(n+1),Z:new Float32Array(n+1),DX:new Float32Array(n+1),DZ:new Float32Array(n+1),G:new Float32Array(n+1)});
  for(let i=0;i<=n;i++){pi.X[i]=sp[i].x;pi.Z[i]=sp[i].z}
  if(!ZT)keepApart(pi);
  for(let i=0;i<=n;i++){const a=Math.max(0,i-1),b=Math.min(n,i+1),dx=pi.X[b]-pi.X[a],dz=pi.Z[b]-pi.Z[a],l=Math.hypot(dx,dz)||1;pi.DX[i]=dx/l;pi.DZ[i]=dz/l;pi.G[i]=bil(HB,pi.X[i],pi.Z[i])}
  // Natural runs keep their slope: they hold the neighbours' banks off with a bank of untouched ground.
  if(pi.natural){tmpD.fill(1e9);scan(pi,pi.w+31,1);for(let v=0;v<NN;v++){const d=tmpD[v];if(d<1e8){const t=(d-pi.w)/30;if(t<1)bankAdd(v,t,1-smoother(t),HB[v])}}return}
  if(pi.groom){
   smoothArr(pi.G,7);smoothArr(pi.G,7);
   // Pool short uphill ripples symmetrically, keeping the original elevation of the massif.
   const pools=[];
   for(let j=0;j<=n;j++){
    pools.push({sum:pi.G[j]+j*pi.ds*.055,n:1});
    while(pools.length>1){
     const a=pools[pools.length-2],b=pools[pools.length-1];if(a.sum/a.n>=b.sum/b.n)break;
     a.sum+=b.sum;a.n+=b.n;pools.pop()
    }
   }
   let j=0;for(const a of pools)for(let l=0;l<a.n;l++){pi.G[j]=a.sum/a.n-j*pi.ds*.055;j++}
   smoothArr(pi.G,4);
   if(pi.grade)evenGrade(pi,...pi.grade)
  }
  bed(pi,k)});
 // Exact distances near the run (they decide edges, zones and the run's own surface), a coarser pass for the wide bank.
 // uMax (metres along the stored line) limits it to the new top part of a lengthened run.
 function bed(pi,k,uMax=Infinity){
  // A new top part leaves the lift platforms alone, so the stations keep their height, and it outweighs the flat start
  // area of the old run it covers (K), so its even slope holds there; with own (since 1.8.33) it outweighs every run it passes.
  const onPad=v=>uMax<Infinity&&Stations.near(axis[v%NV],axis[(v/NV)|0],6),wAt=u=>pi.hw&&pi.hl?lerp(pi.hw,pi.w,sstep(pi.hl-40,pi.hl,u)):pi.w;
  tmpD.fill(1e9);const bw=pi.bank||23,soft=pi.groom&&(ZT||pi.k!==13&&pi.k!==19)&&!pi.bank;scan(pi,pi.w+bw+1,1);
  for(let v=0;v<NN;v++){const d=tmpD[v];if(d>=1e8)continue;const u=tmpS[v];if(u>uMax||onPad(v))continue;const pw=wAt(u);
   {const ed=d-pw;if(bw>23&&d<pw+bw)SNOWBANK[v]=1;
    if(ed<3&&ed<EDGE[v]&&!pi.link)ZONE[v]=k;if(ed<EDGE[v])EDGE[v]=ed;if(pi.groom&&(ZT||pi.k!==19)&&ed<GEDGE[v])GEDGE[v]=ed;
    if(pi.groom){const w=(1-sstep(pw,pw+bw,d))*(pi.ext&&!pi.full?extCarve(v):1),g=pisteG(pi,u-(pi.h0||0))+bedShape(pi,u,v,d);const K=uMax<Infinity?1+(pi.own?39*(1-sstep(pw*.6,pw+(pi.hw?9:3),d)):4)*(1-sstep(pi.hl,pi.hl+10,u)):1;SUMW[v]+=w*K;SUMWG[v]+=w*K*g;if(w>MAXW[v])MAXW[v]=w;
     if(!soft)bankAdd(v,(d-pi.w)/bw,w,g);
     // Groomed snow ends in a soft, slightly ragged line instead of following the grid.
     const ix=v%NV,iz=(v/NV)|0,cs=.75*(axis[Math.min(N,ix+1)]-axis[ix]),jit=1.4*noise(axis[ix]*.09+3,axis[iz]*.09-5),gw=pi.k===19?0:1-sstep(pw-2-cs,pw+1.5+cs,d+jit);
     if(gw>GROOM[v]){GROOM[v]=gw;const ii=Math.min(pi.n,Math.round(u/pi.ds));CORD[v*3]=pi.DX[ii];CORD[v*3+1]=pi.DZ[ii];CORD[v*3+2]=gw}}}}
  // The wide bank: a coarser pass only lowers the distances found above, so they stay true near the run.
  if(soft){bankWidths(pi);scan(pi,pi.w+BANKMAX+1,4);for(let v=0;v<NN;v++){const d=tmpD[v];if(d>=1e8||tmpS[v]>uMax||onPad(v))continue;const u=tmpS[v],i=Math.min(pi.n,Math.round(u/pi.ds)),x=axis[v%NV],z=axis[(v/NV)|0],o=-(x-pi.X[i])*pi.DZ[i]+(z-pi.Z[i])*pi.DX[i],B=o>0?pi.BL[i]:pi.BR[i];
    const t=(d-wAt(u))/B;if(t>=1)continue;bankAdd(v,t,(1-smoother(t))*(pi.ext&&!pi.full?extCarve(v):1),pisteG(pi,u-(pi.h0||0)))}}}
 if(!HGO){EDGE0=EDGE.slice();HGO=new Float32Array(NN);blend(SUMW,SUMWG,MAXW,HGO)}
 // Old surface: the old relaxation around the old runs, then its slopes.
 {const fr=[],an=new Float32Array(NN);for(let j=1;j<N;j++)for(let i=1;i<N;i++){const v=j*NV+i,e=EDGE0[v];if(e<=0||e>29)continue;fr.push(v);an[v]=.015+.24*sstep(2,27,e)}
  for(let pass=0;pass<16;pass++)for(const v of fr){const avg=.25*(HGO[v-1]+HGO[v+1]+HGO[v-NV]+HGO[v+NV]);HGO[v]+=1.45*(avg+(HB[v]-avg)*an[v]-HGO[v])}
  TGXO=new Float32Array(NN);TGZO=new Float32Array(NN);
  for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){const v=iz*NV+ix,xa=Math.max(0,ix-1),xb=Math.min(N,ix+1),za=Math.max(0,iz-1),zb=Math.min(N,iz+1);
   TGXO[v]=(HGO[iz*NV+xb]-HGO[iz*NV+xa])/(axis[xb]-axis[xa]);TGZO[v]=(HGO[zb*NV+ix]-HGO[za*NV+ix])/(axis[zb]-axis[za])}}
 // Runs lengthened up to a lift (since 1.8.32) get their new top part only now: the old run, its jumps, tunnels and the woods
 // stay exactly where they were. s=0 stays the old start, the new part lies before it (pisteAt with s<0, startS).
 // The new part follows the old snow surface (HGO), which already holds the cuts of the old runs.
 for(const later of [false,true])for(const pi of PISTES)if(pi.head&&!!pi.like===later){addHead(pi);bed(pi,pi.k,pi.hl+10)}
 // Run beds keep their exact surface; everything beside them follows the soft banks.
 blend(SUMW,SUMWG,MAXW,HG);const BK=new Float32Array(NN);for(let v=0;v<NN;v++)BK[v]=SE[v]>0?HB[v]+SED[v]/SE[v]:HB[v];
 for(let v=0;v<NN;v++)if(EDGE[v]>0)HG[v]=BK[v];
 // Relax the banks into one continuous snow surface, without grid steps.
 const free=new Uint32Array(NN),anchor=new Float32Array(NN);
 let count=0;
 for(let j=1;j<N;j++)for(let i=1;i<N;i++){
  const v=j*NV+i,e=EDGE[v],t=TMIN[v];if(e<=0||(e>29&&t>1.3))continue;
  free[count++]=v;anchor[v]=.03+.3*Math.min(sstep(3,BANKMAX,e),sstep(.05,1.3,t));
 }
 for(let pass=0;pass<16;pass++){
  for(let i=0;i<count;i++){
   const v=free[i],avg=.25*(HG[v-1]+HG[v+1]+HG[v-NV]+HG[v+NV]);
   HG[v]+=1.45*(avg+(BK[v]-avg)*anchor[v]-HG[v])
  }
 }
 if(!ZT)easeSeams();
 // Since 1.8.40 all of this is only the old ground: woods, rocks and side kickers draw their places from it (PREH, G0).
 // The ground of the game is shaped anew from the untouched mountain, for all runs, stations and huts together (relief.js).
 PREH=HG.slice();Stations.levels();
 for(const p of PISTES)if(!p.groom||p.natural)for(let i=0;i<=p.n;i++)p.G[i]=bil(HB,p.X[i],p.Z[i]);
 for(let v=0;v<NN;v++)HG[v]=lerp(HB[v],PREH[v],Relief.valley(axis[v%NV],axis[(v/NV)|0]));
 if(!ZT){easeSeams();mendGround();lowerNose()}
 Relief.pads=[...Stations.pads(),...HUTS.map(([x,z,w,d])=>{const r=Math.hypot(w,d)/2+3;return {x,z,r,free:true,dist:(a,b)=>Math.max(0,Math.hypot(a-x,b-z)-r)}})];
 Relief.runs();Relief.ground(HG.slice());
 Stations.terraces();if(ZT)Zirbe.carve();
 for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){const v=iz*NV+ix,xa=Math.max(0,ix-1),xb=Math.min(N,ix+1),za=Math.max(0,iz-1),zb=Math.min(N,iz+1);
  TGX[v]=(HG[iz*NV+xb]-HG[iz*NV+xa])/(axis[xb]-axis[xa]);TGZ[v]=(HG[zb*NV+ix]-HG[za*NV+ix])/(axis[zb]-axis[za])}}

// Where the grid changes its cell size (±960, ±1240) the surface could keep straight steps: ease them out across the seam.
function easeSeams(){
 for(const b of [-1240,-960,960,1240]){const W=48,cols=[];for(let i=1;i<N;i++){const d=Math.abs(axis[i]-b);if(d<W)cols.push([i,.9*(1-sstep(0,W,d))])}
  for(let pass=0;pass<40;pass++)for(const [i,w] of cols){const dl=axis[i]-axis[i-1],dr=axis[i+1]-axis[i];
   for(let j=0;j<=N;j++){const vx=j*NV+i,vz=i*NV+j;
    HG[vx]+=w*((HG[vx-1]*dr+HG[vx+1]*dl)/(dl+dr)-HG[vx]);HG[vz]+=w*((HG[vz-NV]*dr+HG[vz+NV]*dl)/(dl+dr)-HG[vz])}}}
}
// Snapshot of the old run edges: old trees and rocks are placed as before, new runs only clear them afterwards.
// EDGE0 holds the edges before any new run; new runs only reshape the snow outside the old box.
let EDGE_OLD=null,EDGE0=null,HGO=null,TGXO=null,TGZO=null;
// GEDGE: signed distance to the edge of groomed snow (negative inside). The shader draws the groomed edge from it.
const GEDGE=new Float32Array(NN).fill(1e9);
// Inside the old box, new runs may only shape the empty outer band far away from every old run.
function extCarve(v){const x=axis[v%NV],z=axis[(v/NV)|0],R=Math.max(Math.abs(x),Math.abs(z));return Math.max(sstep(OW+15,OW+120,R),EDGE0?sstep(1250,1330,R)*sstep(90,170,EDGE0[v]):0)}
// The nose of the ridge at the top of the Gamskarbahn (since 1.8.36): it used to stand 45 m above the starts of its three runs.
// From the shelf of the station the ground now rises evenly (.6) until it meets the ridge; the runs keep their surface.
function lowerNose(){
 const A=[-2354,-402],B=[-2366,-350],y0=764,ex=B[0]-A[0],ez=B[1]-A[1],l2=ex*ex+ez*ez;
 for(let j=Math.floor(gxOf(-560));j<=gxOf(-290);j++)for(let i=Math.floor(gxOf(-2520));i<=gxOf(-2230);i++){
  const v=j*NV+i,x=axis[i],z=axis[j],t=clamp(((x-A[0])*ex+(z-A[1])*ez)/l2,0,1),d=Math.hypot(x-A[0]-ex*t,z-A[1]-ez*t);
  // Broad waves and a rest of the old shape keep the slope from looking like a cut plane; near the shelf it stays even.
  const wild=sstep(18,55,d),over=HG[v]-(y0+.58*Math.max(0,d-16)+wild*(16*fbm(x*.013+2,z*.013-4,3)+3*noise(x*.06,z*.06))),w=(1-sstep(85,140,d))*(1-sstep(-385,-312,z+.25*(x+2400)));
  if(over>0&&w>0)HG[v]-=w*(1-.16*wild)*over*over/(over+4)}
}
// Smooth joints (1.8.20). Older map versions left steps where a ridge begins, straight diagonals towards the corners
// and needle-sharp rock. Creases are found by their curvature and eased out over a width that fits their size.
// PREH keeps the old ground: woods and rocks draw their places from it, so they stay where they were.
let PREH=null;
function mendGround(){
 const i0=Math.ceil(gxOf(-960)),i1=Math.floor(gxOf(1040)),j0=Math.floor(gxOf(-2150)),j1=Math.ceil(gxOf(-1000));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const v=j*NV+i,x=axis[i],z=axis[j],k=sstep(5,62,EDGE[v]);
  if(k<=0||Math.hypot(x-ARC.x,z-ARC.z)>ARC.R+530)continue;
  const R=Math.max(Math.abs(x),Math.abs(z)),d=arcLand(x,z)-baseH(x,z);let hold=1;for(const st of Stations.list)hold=Math.min(hold,sstep(70,150,Math.hypot(x-st.x,z-st.z)));HG[v]+=d*k*hold*(1-sstep(OW,OW+230,R))}
 const reach=new Float32Array(NN),soft=new Float32Array(NN);
 for(let j=2;j<N-1;j++)for(let i=2;i<N-1;i++){const v=j*NV+i,h=HG[v],cell=Math.max(axis[i+1]-axis[i],axis[j+1]-axis[j]);
  const c=Math.max(Math.abs(HG[v-1]+HG[v+1]-2*h),Math.abs(HG[v-NV]+HG[v+NV]-2*h),.7*Math.abs(HG[v-NV-1]+HG[v+NV+1]-2*h),.7*Math.abs(HG[v-NV+1]+HG[v+NV-1]-2*h))/Math.max(cell,3.3);
  if(c<.16)continue;
  // High rock stays rugged and only loses its needles; down on the snow a crease is eased out wide.
  const snow=1-sstep(400,520,h);const by=sstep(12,40,EDGE[v]);const sharp=sstep(.45,.85,c);reach[v]=lerp(9+11*sharp,18+34*sstep(.25,.8,c),snow*by);soft[v]=lerp(.45+.5*sharp,1,snow)*sstep(.16,.3,c)}
 // Spread every find over its reach: there and back across the grid.
 const pass=(v,o,d)=>{const r=reach[v+o]-d;if(r>reach[v]){reach[v]=r;soft[v]=soft[v+o]}};
 for(let j=1;j<N;j++)for(let i=1;i<N;i++){const v=j*NV+i,a=axis[i]-axis[i-1],b=axis[j]-axis[j-1],d=Math.hypot(a,b);pass(v,-1,a);pass(v,-NV,b);pass(v,-NV-1,d);pass(v,-NV+1,d)}
 for(let j=N-1;j>0;j--)for(let i=N-1;i>0;i--){const v=j*NV+i,a=axis[i+1]-axis[i],b=axis[j+1]-axis[j],d=Math.hypot(a,b);pass(v,1,a);pass(v,NV,b);pass(v,NV+1,d);pass(v,NV-1,d)}
 const list=[];for(let j=1;j<N;j++)for(let i=1;i<N;i++){const v=j*NV+i,w=Math.min(1,reach[v]/24)*soft[v];if(w>.02){list.push(v);reach[v]=w}}
 const at=Uint32Array.from(list),wide=at.filter(v=>reach[v]>.6);
 for(let p=0;p<70;p++)for(const v of p<9?at:wide)HG[v]+=1.2*(p<9?reach[v]:(reach[v]-.6)/.4)*(.25*(HG[v-1]+HG[v+1]+HG[v-NV]+HG[v+NV])-HG[v])
}
function markNaturalRuns(){
 const list=PISTES.filter(p=>p.natural);
 const mark=(p,E,all)=>{
  for(let j=0;j<=p.n;j++){
   const x=p.X[j],z=p.Z[j],r=p.w+4;
   if(all)p.G[j]=gridH(x,z);
   for(let iz=Math.floor(gxOf(z-r));iz<=Math.ceil(gxOf(z+r));iz++)
   for(let ix=Math.floor(gxOf(x-r));ix<=Math.ceil(gxOf(x+r));ix++){
    const v=iz*NV+ix,d=Math.hypot(axis[ix]-x,axis[iz]-z)-p.w;
    if(d>3||E[v]<=d)continue;
    E[v]=d;if(!all)continue;if(d<GEDGE[v])GEDGE[v]=d;
    ZONE[v]=p.k;
    const w=1-sstep(-2,1,d);
    if(w>GROOM[v]){GROOM[v]=w;CORD.set([p.DX[j],p.DZ[j],w],3*v)}
   }
  }
 };
 for(const p of list.filter(p=>!p.ext)){mark(p,EDGE,true);if(EDGE0)mark(p,EDGE0,false)}
 EDGE_OLD=EDGE0||EDGE.slice();EDGE0=null;
 for(const p of list.filter(p=>p.ext))mark(p,EDGE,true)
}
let terrain;
function genTerrainMesh(){
 const pos=new Float32Array(NN*3),nor=new Float32Array(NN*3);
 for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){const v=iz*NV+ix,x=axis[ix],z=axis[iz],h=HG[v],l=Math.hypot(TGX[v],1,TGZ[v]),ny=1/l;
  pos[v*3]=x;pos[v*3+1]=h;pos[v*3+2]=z;nor[v*3]=-TGX[v]/l;nor[v*3+1]=ny;nor[v*3+2]=-TGZ[v]/l;
  // Groomed snow is drawn per pixel by the shader from GEDGE; next to a run the snow never turns to rock.
  const dn=EDGE[v]>4?forestDensity(x,z,h):0;DENS[v]=dn;tcolor(TCOL,v*3,x,z,h,SNOWBANK[v]?Math.max(ny,.95):lerp(Math.max(ny,.95),ny,sstep(6,34,EDGE[v])),0,dn,Math.max(Math.abs(x),Math.abs(z))>OW);
  // Broad occlusion at bowls and forest edges survives the mobile shadow fallback.
  let shelter=0;
  for(let off=4;off<=32;off*=2){
   if(ix<off||iz<off||ix+off>N||iz+off>N)continue;
   const lap=HG[v-off]+HG[v+off]+HG[v-off*NV]+HG[v+off*NV]-4*h;
   shelter+=clamp(lap/(off*CELL*4),0,.42)
  }
  const shade=Math.min(.39,shelter*.26+dn*.115);
  TCOL[v*3]*=1-shade;TCOL[v*3+1]*=1-shade*.79;TCOL[v*3+2]*=1-shade*.48
 }
  // The perimeter always uses every height sample. Triangular fans stitch
  // coarse interior cells to the full border without hanging walls or gaps.
  const CH=8,CS=N/CH,CV=CS+1,SB=CV*CV;terrain=new T.Group();scene.add(terrain);
  const LODS=[1,2,4].map(st=>{
   const a=[];
   for(let iz=0;iz<CS;iz+=st)for(let ix=0;ix<CS;ix+=st){
    const p=iz*CV+ix,b=p+st,c=p+st*CV,d=c+st;
    if(st===1||ix>0&&iz>0&&ix+st<CS&&iz+st<CS){a.push(p,c,b,b,c,d);continue}
    const mid=p+(CV+1)*st/2;
    const edge=(start,step,fine)=>{
     if(fine)for(let i=0;i<st;i++)a.push(start+i*step,start+(i+1)*step,mid);
     else a.push(start,start+step*st,mid)
    };
    edge(p,CV,!ix);edge(c,1,iz+st===CS);edge(d,-CV,ix+st===CS);edge(b,-1,!iz)
   }
   return new T.BufferAttribute(new Uint16Array(a),1)
  });
  for(let cz=0;cz<CH;cz++)for(let cx=0;cx<CH;cx++){const NVC=SB,P3=new Float32Array(NVC*3),N3=new Float32Array(NVC*3),C3=new Float32Array(NVC*3),A3=new Float32Array(NVC*3),E1=new Float32Array(NVC);
  for(let j=0;j<CV;j++)for(let i=0;i<CV;i++){const sv=(cz*CS+j)*NV+cx*CS+i,s=sv*3,d=(j*CV+i)*3;E1[j*CV+i]=Math.min(GEDGE[sv],40);for(let k=0;k<3;k++){P3[d+k]=pos[s+k];N3[d+k]=nor[s+k];C3[d+k]=TCOL[s+k];A3[d+k]=CORD[s+k]}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P3,3));g.setAttribute('normal',new T.BufferAttribute(N3,3));g.setAttribute('color',new T.BufferAttribute(C3,3));g.setAttribute('aCord',new T.BufferAttribute(A3,3));g.setAttribute('aEdge',new T.BufferAttribute(E1,1));g.setIndex(LODS[0]);g.computeBoundingSphere();
   const m=new T.Mesh(g,TERRMAT);m.receiveShadow=true;terrain.add(m);
   m.userData={x0:axis[cx*CS],x1:axis[cx*CS+CS],z0:axis[cz*CS],z1:axis[cz*CS+CS],lod:0}}
  terrain.userData.lods=LODS}
// Coarser index lists for distant chunks; the chunk under the camera always stays at full detail.
const LOD_D=MOBILE?[330,825]:[510,1230];
function terrainLOD(p){if(!terrain)return;const L=terrain.userData.lods;
 for(const m of terrain.children){const u=m.userData,dx=Math.max(u.x0-p.x,0,p.x-u.x1),dz=Math.max(u.z0-p.z,0,p.z-u.z1),d=Math.hypot(dx,dz),
  l=d>LOD_D[1]+(u.lod===2?-60:60)?2:d>LOD_D[0]+(u.lod>=1?-60:60)?1:0;if(l!==u.lod){u.lod=l;m.geometry.setIndex(L[l])}}}

function genRing(){
 const P=MOBILE?720:1024,K=MOBILE?74:80,R0=WORLD,R1=11500,pos=[],col=[],cor=[],idx=[];const tmp=[0,0,0];
 for(let k=0;k<=K;k++){const R=R0*Math.pow(R1/R0,k/K);
  for(let i=0;i<P;i++){const u=i/P*4,sd=Math.floor(u),f=u-sd;let x,z;
   if(sd===0){x=-R+2*R*f;z=-R}else if(sd===1){x=R;z=-R+2*R*f}else if(sd===2){x=R-2*R*f;z=R}else{x=-R;z=R-2*R*f}
   const h=k===0?gridH(x,z):lerp(gridH(x,z),rawH(x,z),sstep(0,3,k));pos.push(x,h,z);cor.push(0,0,0)}}
 for(let k=0;k<K;k++)for(let i=0;i<P;i++){const a=k*P+i,b=k*P+(i+1)%P,c=a+P,d=b+P;idx.push(a,b,c,b,d,c)}
 // Match the irregular border grid to the first coarse ring by triangulating a strip.
 // First ring samples coincide with the old boundary only at corners, so replace those faces.
 idx.splice(0,6*P);
 for(let side=0;side<4;side++){
  const offset=pos.length/3,steps=P/4;
  for(let i=0;i<=N;i++){
   const v=axis[i],w=axis[N-i],x=[v,WORLD,w,-WORLD][side],z=[-WORLD,v,WORLD,w][side];
   pos.push(x,gridH(x,z),z);cor.push(0,0,0)
  }
  let j=0;
  for(let i=0;i<N;i++){
   const u=(axis[i+1]+WORLD)/(2*WORLD),k=offset+i;
   const node=n=>P+(side*steps+n)%P;
   while(j<steps&&((j+1)/steps<=u||i===N-1)){idx.push(k,node(j+1),node(j));j++}
   idx.push(k,k+1,node(j))
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const nm=g.attributes.normal;let up=0;for(let i=0;i<nm.count;i++)up+=nm.getY(i);if(up<0){for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}g.setIndex(idx);g.computeVertexNormals()}
 const cc=new Float32Array(pos.length);
 for(let i=0;i<pos.length/3;i++){
  const j=i*3,x=pos[j],z=pos[j+2],h=pos[j+1],ny=nm.getY(i),r=Math.hypot(x,z);
  tcolor(cc,j,x,z,h,ny,0,0,true);
  const damp=sstep(OW,WORLD,Math.max(Math.abs(x),Math.abs(z)));
  const cliff=damp*sstep(.155,.43,1-ny+.075*noise(x*.011,z*.011)+.06*nm.getX(i));
  const stone=.14+.055*noise(x*.008+h*.02,z*.008)+.031*Math.sin(h*.12+x*.022);
  const mist=.29*sstep(3700,8600,r)+.13*damp*(1-sstep(140,650,h));
  const woods=ZT?damp*Zirbe.grove(x,z,h)*.8:damp*(1-sstep(165,398,h))*sstep(.04,.32,fbm(x*.004,z*.004,3))*.67;
  for(let c=0;c<3;c++){
   const snow=cc[j+c]*(1-woods*(1-c*.115));
   cc[j+c]=lerp(lerp(snow,stone*(.87+c*.13),cliff),.48+c*.155,mist)
  }
 }
 g.setAttribute('color',new T.BufferAttribute(cc,3));g.setAttribute('aCord',new T.Float32BufferAttribute(cor,3));
 const m=new T.Mesh(g,snowMat(false));m.frustumCulled=false;scene.add(m);
 const tn=MOBILE?ZT?3000:1500:ZT?10500:4000,ftg=ZT?Zirbe.farTree():new T.ConeGeometry(4,16,6);if(!ZT){ftg.translate(0,8,0);paintFlat(ftg,'#1f3a2c')}
 // The old world drew its distant forest from the shared random stream; replay those draws so
 // every later placement (jumps, trees, rocks, chalets) lands exactly where it always did.
 if(!ZT){let c=0;for(let i=0;i<tn*8&&c<tn;i++){const a=rnd()*TAU,r=1000+rnd()*2600,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<OW+10&&Math.abs(z)<OW+10)continue;const h=baseH(x,z);if(h>330||fbm(x*.004,z*.004,2)<-.05)continue;
  const e=.35,sl=Math.hypot(baseH(x+e*20,z)-baseH(x-e*20,z),baseH(x,z+e*20)-baseH(x,z-e*20))/(e*40);if(sl>.7)continue;rnd();rnd();c++}}
 const far=new T.InstancedMesh(ftg,new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),tn);let c=0;
 withSeed(424242,()=>{for(let i=0;i<tn*8&&c<tn;i++){const a=rnd()*TAU,r=WORLD+60+rnd()*3200,x=Math.cos(a)*r,z=Math.sin(a)*r;const near=ZT?1700:WORLD+40;if(Math.abs(x)<near&&Math.abs(z)<near)continue;const h=rawH(x,z);if(ZT?rnd()>Zirbe.grove(x,z,h):h>480||fbm(x*.004,z*.004,2)<-.05)continue;
  const e=.35,sl=Math.hypot(rawH(x+e*20,z)-rawH(x-e*20,z),rawH(x,z+e*20)-rawH(x,z-e*20))/(e*40);if(sl>(ZT?.95:.7))continue;const s=(.7+rnd()*.8)*(ZT?1+.8*sstep(WORLD,3600,r):1);
  if(ZT){// A whole clump of trees, sheared so that it follows the slope.
   const w=rnd()*TAU,g=s*(.85+rnd()*.3),gx=(rawH(x+9,z)-rawH(x-9,z))/18,gz=(rawH(x,z+9)-rawH(x,z-9))/18,C=Math.cos(w)*g,S=Math.sin(w)*g;
   far.setMatrixAt(c,new T.Matrix4().makeBasis(new V3(C,gx*C-gz*S,-S),new V3(0,g*(.85+rnd()*.35),0),new V3(S,gx*S+gz*C,C)).setPosition(x,h-1.5,z));const b=.82+rnd()*.3;far.setColorAt(c++,new T.Color(b,b,b));continue}
  far.setMatrixAt(c,new T.Matrix4().compose(new V3(x,h-1,z),new T.Quaternion(),new V3(s,s*(0.8+rnd()*.5),s)));far.setColorAt(c++,new T.Color(1,1,1))}});
 far.count=c;far.frustumCulled=false;if(c)scene.add(far);if(ZT)Zirbe.rim()}

function paintFlat(g,hex){const c=lin(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function mergeGeos(parts){let pc=0;const gs=parts.map(([g,col,m])=>{const n=g.index?g.toNonIndexed():g.clone();if(m)n.applyMatrix4(m);pc+=n.attributes.position.count;return[n,col]});
 const P=new Float32Array(pc*3),Nm=new Float32Array(pc*3),C=new Float32Array(pc*3);let o=0;
 for(const[g,col]of gs){const n=g.attributes.position.count;P.set(g.attributes.position.array,o*3);Nm.set(g.attributes.normal.array,o*3);
  if(typeof col==='function'){for(let i=0;i<n;i++){const c=lin(col(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i),g.attributes.normal.getY(i)));C[(o+i)*3]=c.r;C[(o+i)*3+1]=c.g;C[(o+i)*3+2]=c.b}}
  else{const c=lin(col);for(let i=0;i<n;i++){C[(o+i)*3]=c.r;C[(o+i)*3+1]=c.g;C[(o+i)*3+2]=c.b}}o+=n}
 const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(P,3));r.setAttribute('normal',new T.BufferAttribute(Nm,3));r.setAttribute('color',new T.BufferAttribute(C,3));r.computeBoundingSphere();return r}
const M4=(x,y,z,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0)=>new T.Matrix4().compose(new V3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V3(sx,sy,sz));

function orientFeat(kind,cx,cz,dx,dz,a0,a1,hw,fn,res){const cs=[[a0,-hw],[a0,hw],[a1,-hw],[a1,hw]].map(([a,l])=>[cx+dx*a-dz*l,cz+dz*a+dx*l]);
 return{kind,cx,cz,dx,dz,a0,a1,hw,fn,res,bb:[Math.min(...cs.map(c=>c[0])),Math.max(...cs.map(c=>c[0])),Math.min(...cs.map(c=>c[1])),Math.max(...cs.map(c=>c[1]))]}}
function mkJump(cx,cz,dx,dz,kh,l,gap,land,hw){
 const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;
 const lip=Math.min(1.7,.64*kh+.17),table=kh*.59,end=land>0?gap+land:Math.max(2.4,kh*2.35);
 const fn=(x,z)=>{
  const rx=x-cx,rz=z-cz,al=rx*dx+rz*dz;
  if(al<=-l||al>=end)return 0;
  const la=Math.abs(rz*dx-rx*dz),ww=hw+.5*sstep(0,lip,al);
  if(la>=ww+1.6)return 0;
  let h;
  if(al<0){const t=(al+l)/l;h=kh*t*t}
  else if(!land)h=kh*(1-sstep(0,end,al));
  else h=lerp(kh,table,sstep(0,lip,al))*(1-sstep(gap,end,al));
  return h*(1-sstep(ww,ww+1.6,la))
 };
 const f=orientFeat('jump',cx,cz,dx,dz,-l-1,end+1,hw+2.8,fn,.38);
 f.kh=kh;f.l=l;f.gap=land>0?gap:0;f.resA=.27;return f
}
function mkRoller(cx,cz,dx,dz,kh,L,hw){const fn=(x,z)=>{const rx=x-cx,rz=z-cz,al=rx*dx+rz*dz;if(Math.abs(al)>L/2)return 0;const la=Math.abs(rz*dx-rx*dz);if(la>hw+5)return 0;return kh*.5*(1+Math.cos(TAU*al/L))*(la<hw?1:1-sstep(hw,hw+5,la))};
 return orientFeat('roller',cx,cz,dx,dz,-L/2-1,L/2+1,hw+6,fn,1)}
function mkPillow(cx,cz,kh,R){const fn=(x,z)=>{const r2=((x-cx)**2+(z-cz)**2)/(R*R);if(r2>=1)return 0;const q=1-r2;return kh*q*q};const f=orientFeat('pillow',cx,cz,1,0,-R-1,R+1,R+1,fn,.8);f.shape=[kh,R];return f}
// A drift shaped by the wind (1.8.20): long across the slope, gentle uphill, a little steeper below, with a ragged outline.
function mkDrift(cx,cz,kh,R){const y=downhillYaw(cx,cz)+.5*noise(cx*.05,cz*.05),dx=Math.sin(y),dz=Math.cos(y),A=R*1.7,B=R*2.5,
 fn=(x,z)=>{const rx=x-cx,rz=z-cz,al=rx*dx+rz*dz,la=rz*dx-rx*dz,a=al/(al<0?A*1.3:A),b=la/B,r2=(a*a+b*b)*(1+.3*noise(x*.13+cx,z*.13));if(r2>=1)return 0;const q=1-r2;return kh*q*q*(1.5-.5*q)};
 return orientFeat('pillow',cx,cz,dx,dz,-A*1.6,A*1.3,B*1.2,fn,1)}
// A long swell in the run (1.8.20): the crest runs slightly askew, one side stays flatter, the edges fade into the piste.
function mkSwell(cx,cz,dx,dz,kh,L,hw,skew,lean){const up=L*.56,down=L*.44,fn=(x,z)=>{const rx=x-cx,rz=z-cz,la=rz*dx-rx*dz,a=Math.abs(la);if(a>hw)return 0;
  const al=rx*dx+rz*dz+skew*la+2.4*noise(la*.07+cx,cz),t=al<0?1+al/up:1-al/down;if(t<=0)return 0;return kh*t*t*(3-2*t)*(1-sstep(hw-Math.min(8,hw*.55),hw,a))*(.74+.26*lean*la/hw)},m=Math.abs(skew)*hw+3;
 return orientFeat('roller',cx,cz,dx,dz,-up-m,down+m,hw+.5,fn,1)}
function mkCliff(cx,cz,dx,dz,kh,hw){const fn=(x,z)=>{const rx=x-cx,rz=z-cz,al=rx*dx+rz*dz;if(al<-44||al>1.5)return 0;const la=Math.abs(rz*dx-rx*dz);if(la>hw+7)return 0;
  const h=al<0?kh*sstep(-44,-1.5,al):kh*(1-sstep(0,1.5,al));return h*(la<hw?1:1-sstep(hw,hw+7,la))};
 const f=orientFeat('cliff',cx,cz,dx,dz,-45,2.5,hw+8,fn,.7);f.kh=kh;return f}
function mkLip(cx,cz,dx,dz,kh,L,hw){const L2=L*.7,fn=(x,z)=>{const rx=x-cx,rz=z-cz,la=rz*dx-rx*dz,al=rx*dx+rz*dz+la*la*.012;if(al<-L||al>L2)return 0;const a=Math.abs(la);if(a>hw+6)return 0;
  let h;if(al<0){const s=(al+L)/L;h=kh*s*s}else{const s=1-al/L2;h=kh*s*s}return a<hw?h:h*(1-sstep(hw,hw+6,a))};
 return orientFeat('lip',cx,cz,dx,dz,-L-1,L2+1,hw+7,fn,.7)}
// Halfpipe: flat bottom, circular transitions that end near vertical, a flat deck on top.
const PIPE={F:4.2,R:6.4,deck:5.5,fade:6};let HALFPIPE=null;
function pipeProfile(d){
 const {F,R,deck,fade}=PIPE;if(d<=F)return 0;const q=d-F,qc=R*.996;
 if(q<qc)return R-Math.sqrt(R*R-q*q);
 if(q<R){const hc=R-Math.sqrt(R*R-qc*qc);return hc+(R-hc)*(q-qc)/(R-qc)}
 const e=q-R;return e<deck?R:R*(1-sstep(deck,deck+fade,e))
}
function mkPipe(cx,cz,dx,dz,L){
 const W=PIPE.F+PIPE.R+PIPE.deck+PIPE.fade;
 const fn=(x,z)=>{const rx=x-cx,rz=z-cz,al=rx*dx+rz*dz;if(al<0||al>L)return 0;const la=Math.abs(rz*dx-rx*dz);if(la>W)return 0;return pipeProfile(la)*sstep(0,26,al)*(1-sstep(L-26,L,al))};
 const f=orientFeat('pipe',cx,cz,dx,dz,-1,L+1,W+1,fn,MOBILE?.4:.28);f.resA=MOBILE?1.6:1.1;f.L=L;return f
}
// Position inside the pipe, or null: al along the pipe, la sideways (signed).
function pipeLocal(x,z){
 const f=HALFPIPE;if(!f)return null;const rx=x-f.cx,rz=z-f.cz,al=rx*f.dx+rz*f.dz;
 if(al<22||al>f.L-22)return null;const la=rz*f.dx-rx*f.dz;return Math.abs(la)<PIPE.F+PIPE.R+1.2?{al,la}:null
}
function mkMoguls(cx,cz,dx,dz,L,hw,A,free=false){const fn=(x,z)=>{const rx=x-cx,rz=z-cz,al=rx*dx+rz*dz;if(Math.abs(al)>L)return 0;const la=rz*dx-rx*dz;if(Math.abs(la)>hw)return 0;
  const env=sstep(-L,-L+12,al)*(1-sstep(L-12,L,al))*(1-sstep(hw-4,hw,Math.abs(la)));return A*env*(free?.5+.5*Math.sin(al*.8+1.5*noise(al*.06,la*.09+cx))*Math.sin(la*.95+al*.3+1.5*noise(al*.07+9,la*.08)):.5+.5*Math.sin(al*.92)*Math.sin(la*1.05+al*.33))};
 const f=orientFeat('moguls',cx,cz,dx,dz,-L-1,L+1,hw+1,fn,.75);f.shape=[L,hw,A];return f}

const C_LIP=lin('#3a7bd5'),C_ROCKF=lin('#4a4541');
function buildOverlay(f){
 const na=Math.ceil((f.a1-f.a0)/(f.resA||f.res))+1,nl=Math.ceil(2*f.hw/f.res)+1,cnt=na*nl,pos=new Float32Array(cnt*3),nor=new Float32Array(cnt*3),col=new Float32Array(cnt*3),cor=new Float32Array(cnt*3),e=.2;
 for(let i=0;i<na;i++)for(let j=0;j<nl;j++){const peak=f.kh?Math.round(-f.a0*(na-1)/(f.a1-f.a0)):0;
  const al=peak>0?(i<=peak?f.a0*(1-i/peak):f.a1*(i-peak)/(na-1-peak)):f.a0+(f.a1-f.a0)*i/(na-1),la=-f.hw+2*f.hw*j/(nl-1),x=f.cx+f.dx*al-f.dz*la,z=f.cz+f.dz*al+f.dx*la,v=i*nl+j;
  const fh=featH(x,z);pos[v*3]=x;pos[v*3+1]=gridH(x,z)+fh+.012;pos[v*3+2]=z;
  const gx=bil(TGX,x,z)+(featH(x+e,z)-featH(x-e,z))/(2*e),gz=bil(TGZ,x,z)+(featH(x,z+e)-featH(x,z-e))/(2*e),l=Math.hypot(gx,1,gz);
  nor[v*3]=-gx/l;nor[v*3+1]=1/l;nor[v*3+2]=-gz/l;
  let r=bil(TCOL,x,z,3,0),g=bil(TCOL,x,z,3,1),b=bil(TCOL,x,z,3,2);
  if(f.kind==='jump'&&al>-.24&&al<.05&&Math.abs(la)<f.hw-2.65&&fh>.2){r=C_LIP.r;g=C_LIP.g;b=C_LIP.b}
  // Bigger jumps: blue lines sprayed along both edges of the run-up, at the lip and where the landing begins.
  else if(f.kind==='jump'&&f.kh>=1.2&&f.l&&fh>.12){const a=Math.abs(la),w=f.hw-2.8,k=Math.max(sstep(w-1.15,w-.8,a)*(1-sstep(w-.35,w,a))*sstep(-f.l*.8,-f.l*.6,al)*(1-sstep(0,.3,al)),a<w-.4&&f.gap?1-sstep(.22,.5,Math.abs(al-f.gap)):0,a<w?sstep(-.85,-.5,al)*(1-sstep(0,.2,al)):0)*(.8+.2*noise(x*2.1,z*2.1));
   r=lerp(r,C_LIP.r,k);g=lerp(g,C_LIP.g,k);b=lerp(b,C_LIP.b,k)}
  if(f.kind==='pipe'){const d=Math.abs(la)-PIPE.F-PIPE.R;if(d>-.12&&d<.45&&fh>1){r=C_LIP.r;g=C_LIP.g;b=C_LIP.b}else if(d<0&&fh>.05){const k=.06*sstep(0,PIPE.R,fh);r*=1-k;g*=1-k*.6}}
  if(f.kind==='cliff'){const k=sstep(1.1,2.2,Math.hypot(gx,gz))*sstep(.5,1.2,fh);r=lerp(r,C_ROCKF.r,k);g=lerp(g,C_ROCKF.g,k);b=lerp(b,C_ROCKF.b,k)}
  col[v*3]=r;col[v*3+1]=g;col[v*3+2]=b;const vi=vIdx(x,z);cor[v*3]=CORD[vi*3];cor[v*3+1]=CORD[vi*3+1];cor[v*3+2]=CORD[vi*3+2]}
 const idx=new Uint32Array((na-1)*(nl-1)*6);let o=0;
 for(let i=0;i<na-1;i++)for(let j=0;j<nl-1;j++){const a=i*nl+j,b=a+1,c=a+nl,d=c+1;idx[o++]=a;idx[o++]=b;idx[o++]=c;idx[o++]=b;idx[o++]=d;idx[o++]=c}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('aCord',new T.BufferAttribute(cor,3));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
 const m=new T.Mesh(g,OVMAT);m.receiveShadow=true;m.castShadow=f.kind==='jump'||f.kind==='cliff';scene.add(m);f.mesh=m;return m}

const RAILS=[],MAT_RAIL=new T.MeshStandardMaterial({color:lin('#c7ced6'),roughness:.28,metalness:.35}),MAT_BOXTOP=new T.MeshStandardMaterial({color:lin('#eef1f4'),roughness:.4}),MAT_BOXSIDE=new T.MeshStandardMaterial({color:lin('#ff8a1f'),roughness:.55}),MAT_POST=new T.MeshStandardMaterial({color:lin('#3a3f47'),roughness:.6});
// Printed side panels of the boxes.
let boxSideMat=null;
function boxSide(){
 if(boxSideMat)return boxSideMat;const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#ff8a1f';x.fillRect(0,0,512,128);x.fillStyle='#16222f';x.fillRect(0,104,512,24);
 for(let i=0;i<3;i++){x.beginPath();x.moveTo(20+i*30,14);x.lineTo(38+i*30,14);x.lineTo(66+i*30,52);x.lineTo(38+i*30,90);x.lineTo(20+i*30,90);x.lineTo(48+i*30,52);x.fillStyle=i===2?'#ffffff':'#16222f';x.fill()}
 x.fillStyle='#ffffff';x.font='italic 800 78px "Barlow Condensed",Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('FREERIDE',320,56);
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=T.RepeatWrapping;t.anisotropy=4;return boxSideMat=new T.MeshStandardMaterial({map:t,roughness:.5})}
function mkRail(kind,cx,cz,dx,dz,len,top){
 const ay=hAt(cx,cz)+top,bx=cx+dx*len,bz=cz+dz*len,by=hAt(bx,bz)+top,a=new V3(cx,ay,cz),b=new V3(bx,by,bz),dir=b.clone().sub(a),L=dir.length();dir.normalize();
 const ramp=regFeat(mkJump(cx-dx*.15,cz-dz*.15,dx,dz,top*.97,top>.6?4.6:3.4,0,0,kind==='box'?.95:.75));buildOverlay(ramp);
 const grp=new T.Group(),side=new V3().crossVectors(UPV,dir).normalize(),up=new V3().crossVectors(dir,side).normalize();
 tm4.makeBasis(side,up,dir);const q=new T.Quaternion().setFromRotationMatrix(tm4);
 if(kind==='box'){const hgt=top+.45,g=new T.BoxGeometry(.86,hgt,L);g.translate(0,-hgt/2,0);const uv=g.attributes.uv,n=Math.max(1,Math.round(L/3.4));for(let i=0;i<8;i++)uv.setX(i,uv.getX(i)*n);
  const m=new T.Mesh(g,[boxSide(),boxSide(),MAT_BOXTOP,MAT_BOXSIDE,MAT_BOXSIDE,MAT_BOXSIDE]);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.copy(q);m.castShadow=m.receiveShadow=true;grp.add(m);
  // Steel edges along the sliding surface.
  const e=new T.Mesh(mergeGeos([1,-1].map(s=>[new T.CylinderGeometry(.03,.03,L+.02,8).rotateX(PI/2),'#ffffff',M4(s*.425,-.012,0)])),MAT_RAIL);e.position.copy(m.position);e.quaternion.copy(q);grp.add(e)}
 else{const g=new T.CylinderGeometry(.045,.045,L,10);g.rotateX(PI/2);const m=new T.Mesh(g,MAT_RAIL);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.copy(q);m.castShadow=true;grp.add(m);
  const np=Math.max(2,Math.round(L/3.2));for(let i=0;i<=np;i++){const p=a.clone().lerp(b,i/np),gh=hAt(p.x,p.z),hh=p.y-gh+.3,pg=new T.Mesh(new T.CylinderGeometry(.04,.04,hh,8),MAT_POST);pg.position.set(p.x,gh-.3+hh/2,p.z);pg.castShadow=true;grp.add(pg)}}
 scene.add(grp);const r={kind,a,b,dir,len:L,hw:kind==='box'?.43:.07,mesh:grp,ramp,mid:a.clone().lerp(b,.5)};RAILS.push(r);return r}
function removeRail(r){scene.remove(r.mesh);unregFeat(r.ramp);RAILS.splice(RAILS.indexOf(r),1)}

const COLB=new Map(),CBS=12,ckey=(i,j)=>(i+500)*2000+(j+500);
function addCol(x,z,r,top){const k=ckey(Math.floor(x/CBS),Math.floor(z/CBS));let a=COLB.get(k);if(!a)COLB.set(k,a=[]);const o={x,z,r,top};a.push(o);return o}
function remCol(o){for(const k of colCells(o)){const a=COLB.get(k);if(a){const i=a.indexOf(o);if(i>=0)a.splice(i,1)}}}
// Rounded rectangle collider for houses, stations and long rocks: centre x,z, half sizes hw/hd along the object's own
// x and z axes, turned by yaw like rotation.y, corner radius rr. It sits in every grid cell it touches; r is its outer radius.
function addRect(x,z,hw,hd,yaw,top,rr=.25){rr=Math.min(rr,hw,hd);const o={x,z,r:Math.hypot(hw,hd),top,rect:{hw,hd,rr,c:Math.cos(yaw),s:Math.sin(yaw)}};
 for(const k of colCells(o)){let a=COLB.get(k);if(!a)COLB.set(k,a=[]);a.push(o)}return o}
function colCells(o){const n=o.rect||o.poly?Math.ceil(o.r/CBS):0,i0=Math.floor(o.x/CBS),j0=Math.floor(o.z/CBS),out=[];
 for(let i=i0-n;i<=i0+n;i++)for(let j=j0-n;j<=j0+n;j++)out.push(ckey(i,j));return out}
// Hitboxes that came later than the things they belong to (since 1.8.62: stairs, wood piles, tower bases, ...). They are set at the very
// end of loading: trees, rocks and decoration look for free places with solidNear, and everything has to stay where it is.
const LATE=[],lateSolid=f=>LATE.push(f);
// Distance from (px,pz) to a collider's outline (negative inside) and the outward direction there: [d,nx,nz].
function colDist(o,px,pz){const dx=px-o.x,dz=pz-o.z;
 if(o.poly)return polyDist(o.poly,px,pz);
 if(!o.rect){const d=Math.hypot(dx,dz);return [d-o.r,d?dx/d:1,d?dz/d:0]}
 const R=o.rect,lx=dx*R.c-dz*R.s,lz=dx*R.s+dz*R.c,ix=R.hw-R.rr,iz=R.hd-R.rr,ex=lx-clamp(lx,-ix,ix),ez=lz-clamp(lz,-iz,iz),e=Math.hypot(ex,ez);
 let d,ux,uz;
 if(e>1e-6){d=e-R.rr;ux=ex/e;uz=ez/e}
 else if(ix-Math.abs(lx)<iz-Math.abs(lz)){d=Math.abs(lx)-ix-R.rr;ux=Math.sign(lx)||1;uz=0}
 else{d=Math.abs(lz)-iz-R.rr;ux=0;uz=Math.sign(lz)||1}
 return [d,ux*R.c+uz*R.s,-ux*R.s+uz*R.c]}
// Convex outline collider (rocks): poly = [[x,z],...] counter-clockwise. Same answer as colDist.
function polyDist(P,px,pz){let inside=true,best=1e9,cx=0,cz=0,ox=0,oz=0;
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ex=b[0]-a[0],ez=b[1]-a[1],l2=ex*ex+ez*ez||1e-9;
  if(ex*(pz-a[1])-ez*(px-a[0])<0)inside=false;
  const t=clamp(((px-a[0])*ex+(pz-a[1])*ez)/l2,0,1),qx=a[0]+ex*t,qz=a[1]+ez*t,d=Math.hypot(px-qx,pz-qz);
  if(d<best){best=d;cx=qx;cz=qz;const l=Math.sqrt(l2);ox=ez/l;oz=-ex/l}}
 if(inside)return [-best,ox,oz];return [best,(px-cx)/(best||1),(pz-cz)/(best||1)]}
// Collider that follows a rock's real shape: its exact outline between the snow and 1.8 m above it (the height of a
// rider), as a convex polygon. Returns null if nothing sticks out of the snow.
function rockCol(geo,m){const shell=geo.userData.col,p=shell?new T.BufferAttribute(shell.p,3):geo.attributes.position,ix=shell?new T.BufferAttribute(shell.ix,1):geo.index,n=ix?ix.count:p.count,V=[],e=m.elements,g=hAt(e[12],e[14]),y0=g+.05,y1=g+1.8,pts=[];let top=-1e9;
 for(let i=0;i<p.count;i++){const v=new V3().fromBufferAttribute(p,i).applyMatrix4(m);V.push(v);top=Math.max(top,v.y);if(v.y>=y0&&v.y<=y1)pts.push([v.x,v.z])}
 if(top<g+.25)return null;
 for(let f=0;f<n;f+=3)for(let k=0;k<3;k++){const a=V[ix?ix.getX(f+k):f+k],b=V[ix?ix.getX(f+(k+1)%3):f+(k+1)%3];
  for(const yp of [y0,y1])if((a.y-yp)*(b.y-yp)<0){const t=(yp-a.y)/(b.y-a.y);pts.push([a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t])}}
 if(pts.length<3)return null;
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],hi=[];
 for(const q of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}
 for(let i=pts.length-1;i>=0;i--){const q=pts[i];while(hi.length>1&&cr(hi[hi.length-2],hi[hi.length-1],q)<=0)hi.pop();hi.push(q)}
 const poly=lo.slice(0,-1).concat(hi.slice(0,-1));if(poly.length<3)return null;
 let x=0,z=0;for(const q of poly){x+=q[0];z+=q[1]}x/=poly.length;z/=poly.length;let r=0;for(const q of poly)r=Math.max(r,Math.hypot(q[0]-x,q[1]-z));
 const o={x,z,r,top,poly}; if(location.hostname==="localhost")o.dbg=[geo,m.clone()];// shape for tests on localhost
 for(const k of colCells(o)){let a=COLB.get(k);if(!a)COLB.set(k,a=[]);a.push(o)}return o}

// Rock surface (desktop): granite drawn per pixel in world space, so every boulder gets grain, darker bands,
// thin cracks, lichen patches and snow on its upward faces, however large it is.
function rockMat(){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,TEXU);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRockW;varying vec3 vRockN;').replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  vRockW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vRockN=mat3(modelMatrix)*mat3(instanceMatrix)*normal;
  #else
  vRockW=(modelMatrix*vec4(transformed,1.)).xyz;vRockN=mat3(modelMatrix)*normal;
  #endif`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vRockW;varying vec3 vRockN;
  ${GLSL_SURF}
  float rockH(vec3 p){
   p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);
   return fract((p.x+p.y)*p.z);
  }
  float rockN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(mix(rockH(i),rockH(i+vec3(1,0,0)),f.x),mix(rockH(i+vec3(0,1,0)),rockH(i+vec3(1,1,0)),f.x),f.y),
              mix(mix(rockH(i+vec3(0,0,1)),rockH(i+vec3(1,0,1)),f.x),mix(rockH(i+vec3(0,1,1)),rockH(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace('#include <color_fragment>',`#include <color_fragment>
  vec3 stoneNor=vec3(0.);bool photo=false;
  #if __VERSION__ >= 300
  photo=texOn>.5;
  if(photo){
   vec3 fn=normalize(vRockN),pw=fn*fn,dx=dFdx(vRockW),dy=dFdy(vRockW),nA=vec3(0.),nB=vec3(0.);pw*=pw;pw/=pw.x+pw.y+pw.z;
   float far=length(vViewPosition),nearR=1.-smoothstep(25.,90.,far),n1=rockN(vRockW*.45);
   vec4 mB=rockSide(vRockW,dx,dy,pw,.16,nB),mA=vec4(.5);if(nearR>0.)mA=rockSide(vRockW+3.7,dx,dy,pw,.61,nA);
   float tone=mB.r*.62+mix(.5,mA.r,nearR)*.38,hi=mB.a*.7+mix(.5,mA.a,nearR)*.3;
   vec3 rock=mix(vec3(.115,.12,.13),vec3(.205,.195,.18),n1)*(.2+1.65*tone)*(.7+.6*hi);
   // Snow rests on ledges and in hollows of the upward faces.
   float sn=smoothstep(.5,.68,fn.y+(.5-hi)*.75+(n1-.5)*.25+(nB.y+nA.y*nearR)*.45);
   diffuseColor.rgb=mix(rock,vec3(.8,.86,.95)*(.9+.14*hi),sn);
   stoneNor=(nB*1.5+nA*nearR*1.1)*(1.-.85*sn);
  }
  #endif
  if(!photo){
   vec3 fn=normalize(vRockN);
   float detail=1.-smoothstep(24.,85.,length(vViewPosition));
   float n1=rockN(vRockW*.45),n2=rockN(vRockW*1.6+3.1),n3=.5,n4=.5;
   if(detail>0.){n3=mix(.5,rockN(vRockW*6.5),detail);n4=mix(.5,rockN(vRockW*19.),detail);}
   float hz=vRockW.y+.27*vRockW.x-.14*vRockW.z+.21*n2+.065*n3;
   float bed=rockN(vec3(vRockW.x*.63,hz*5.4,vRockW.z*.42));
   float vein=smoothstep(.68,.77,bed)*smoothstep(.33,.75,n2);
   float shard=rockN(vec3(vRockW.x*2.7+.17*n3,hz*.97,vRockW.z*1.92));
   float crack=(1.-smoothstep(.006,.036,abs(shard-.37)))*smoothstep(.36,.68,bed);
   vec3 rock=mix(vec3(.068,.073,.085),vec3(.305,.288,.253),n1*.54+n2*.32+bed*.14);
   rock*=.65+.32*bed+.225*n3+.145*n4;
   rock=mix(rock,vec3(.58,.55,.49),vein*detail*.28);
   rock*=mix(vec3(.83,.9,1.),vec3(1.07,1.,.89),smoothstep(.24,.76,n1));
   rock*=1.-.64*crack*detail;
   float li=smoothstep(.7,.78,rockN(vRockW*2.2+11.)*.7+n4*.3)*smoothstep(-.3,.2,fn.y);
   rock=mix(rock,vec3(.13,.135,.1)*(.85+.3*n4),li*.5);
   float sn=smoothstep(.48,.8,fn.y+(n2-.5)*.32+(n3-.5)*.12+(bed-.5)*.14-.075*fn.x);
   vec3 snowC=vec3(.8,.86,.95)*(.93+.07*n3);
   float dampStone=smoothstep(.22,.62,fn.y)*(1.-sn);
   rock*=1.-.22*dampStone;
   diffuseColor.rgb=mix(rock,snowC,sn);
  }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float nearRock=1.-smoothstep(12.,60.,length(vViewPosition));
   if(photo)normal=normalize(normal+mat3(viewMatrix)*stoneNor*1.6);
   else if(nearRock>0.){
    vec3 chips=vec3(rockN(vRockW*5.7),rockN(vRockW*7.4),rockN(vRockW*8.6))-.5;
    float snowFade=1.-smoothstep(.44,.77,(normal*mat3(viewMatrix)).y);
    normal=normalize(normal+mat3(viewMatrix)*chips*nearRock*mix(.038,.37,snowFade));
   }`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n  roughnessFactor=mix(roughnessFactor,.75,smoothstep(.5,.72,normalize(vRockN).y));')};
 return m}
// Rocks since 1.8.3: a block split out of the mountain. Random fracture planes carve the body, ledges step out of its
// sides, small noise breaks the edges. Faces that belong together are shaded smoothly, real edges stay sharp.
// userData.col keeps the plain shell (shared corners) for the collider.
function rockGeo(seed,detail=MOBILE?1:6){
 const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,h=k=>{const s=Math.sin(seed*91.7+k*47.3)*43758.5453;return s-Math.floor(s)};
 const planes=[];
 for(let k=0;k<15;k++){const y=1-2*(k+.5)/15,a=k*2.39996+h(k)*1.1,r=Math.sqrt(1-y*y);planes.push([new V3(Math.cos(a)*r,y+.35*(h(k+20)-.5),Math.sin(a)*r).normalize(),.74+.3*h(k+40)])}
 const v=new V3(),ids=new Map(),col={p:[],ix:[]};
 for(let i=0;i<p.count;i++){
  v.set(p.getX(i),p.getY(i),p.getZ(i)).normalize();const key=(v.x*500|0)+','+(v.y*500|0)+','+(v.z*500|0);let id=ids.get(key);
  if(id==null){
   // Soft minimum over the fracture planes: flat faces that meet in slightly worn edges.
   let sum=0;for(const [d,o] of planes){const c=v.dot(d);if(c>.12)sum+=Math.exp(-26*Math.min(3,o/c))}
   let n=-Math.log(sum+1e-30)/26;n=Math.min(n,1.35);
   n+=.15*noise(v.x*1.5+seed,v.z*1.5+v.y*1.1)+.1*noise(v.x*3.3+seed,v.y*3.9-v.z*2.6)+.045*noise(v.x*8+seed,v.z*8+v.y*7);
   // Ledges: the block is stacked from a few thick beds of different reach.
   const bed=v.y*n*2.6+.5*noise(v.x*.9+seed,v.z*.9),f=bed-Math.floor(bed);
   n*=1+.1*(h(60+Math.floor(bed)+9)-.5)*2*sstep(0,.16,f)*(1-sstep(.84,1,f));
   v.multiplyScalar(n);v.y*=.82;if(v.y<-.42)v.y=-.42+(v.y+.42)*.25;
   id=col.p.length/3;ids.set(key,id);col.p.push(v.x,v.y,v.z)
  }
  col.ix.push(id);p.setXYZ(i,col.p[id*3],col.p[id*3+1],col.p[id*3+2])
 }
 g.computeVertexNormals();
 // Smooth across gentle bends only.
 const N0=g.attributes.normal.array.slice(),at=col.p.map(()=>null);
 col.ix.forEach((id,i)=>(at[id]??=[]).push(i));
 for(let i=0;i<p.count;i++){let x=0,y=0,z=0;for(const j of at[col.ix[i]]){const d=N0[i*3]*N0[j*3]+N0[i*3+1]*N0[j*3+1]+N0[i*3+2]*N0[j*3+2];if(d>.83){x+=N0[j*3];y+=N0[j*3+1];z+=N0[j*3+2]}}
  const l=Math.hypot(x,y,z)||1;g.attributes.normal.setXYZ(i,x/l,y/l,z/l)}
 const lo=new T.Color('#57524b'),mid=new T.Color('#7b756c'),hi=new T.Color('#a19a8f'),lichen=new T.Color('#8a8456'),
  rust=new T.Color('#6b5444'),snow=new T.Color('#eef3fa'),dust=new T.Color('#c4cfdb'),c=new T.Color();
 const out=mergeGeos([[g,(x,y,z,ny)=>{
  const grain=noise(x*2.4+seed,z*2.4+y*1.9),patch=noise(x*3.1-seed,z*3.1+y*2);
  const cover=ny-.22*noise(x*4+seed*3,z*4)-(y<.1?.25:0);
  if(cover>.74)return snow;
  if(cover>.64)return dust;
  c.copy(mid).lerp(grain>0?hi:lo,Math.min(1,Math.abs(grain)*1.6));
  if(patch>.42&&ny>-.2)c.lerp(lichen,.4);else if(patch<-.5)c.lerp(rust,.3);
  return c.lerp(lo,clamp(-y*.6,0,.35))}]]);
 out.userData.col={p:new Float32Array(col.p),ix:new Uint16Array(col.ix)};return out
}

let TREES=[],WOODS=null;
// Denser woods (since 1.8.12), planted last, when every run, lift, house and road stands: the old trees keep their places and
// get neighbours in loose groups, plus young firs that are too small to stop anybody.
function growWoods(){
 const L=WOODS,base=[];WOODS=null;L.forEach((l,k)=>l.forEach(t=>base.push(t.m.elements[12],t.m.elements[14],k)));
 const MAXB=MOBILE?2200:ZT?21000:16000,MAXY=MOBILE?1500:10000,q=new T.Quaternion(),n=base.length/3;let big=0,young=0;
 const free=(x,z,e,m)=>{if(Math.max(Math.abs(x),Math.abs(z))>WORLD-14)return false;const v=vIdx(x,z);
  return !(EDGE[v]<e||HG[v]<1||Math.hypot(TGX[v],TGZ[v])>.85||featH(x,z)>.01||nearLift(x,z,9)||roadInfo(x,z).e<3||!snowHere(x,z)||solidNear(x,z,m)||ZT&&Zirbe.keepOff.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]))};
 const put=(x,z,k,s,c,sink)=>L[k].push({m:new T.Matrix4().compose(new V3(x,hAt(x,z)-sink,z),q.setFromEuler(te.set((rnd()-.5)*.07,rnd()*TAU,(rnd()-.5)*.07)).clone(),new V3(s,s*(.85+rnd()*.35),s)),c});
 withSeed(40417,()=>{for(let round=0;round<9;round++)for(let i=0;i<n;i++){
  // Thick groves with open snow between them instead of an even scatter.
  const o=((i*7919)%n)*3,x0=base[o],z0=base[o+1],thick=noise(x0*.011+3,z0*.011)+.3*noise(x0*.05,z0*.05);
  if(thick<.06+round*.035)continue;
  if(big<MAXB&&rnd()<.8){const a=rnd()*TAU,d=2.6+rnd()*(4+round*1.3),x=x0+Math.sin(a)*d,z=z0+Math.cos(a)*d,s=.55+rnd()*rnd()*1.05;
   if(free(x,z,8,2.1)){put(x,z,rnd()<.55?0:1,s,.84+rnd()*.18,.15);TREES.push(addCol(x,z,.38*s+.15,hAt(x,z)+6*s));big++}}
  if(young<MAXY&&rnd()<.55){const a=rnd()*TAU,d=1.4+rnd()*6,x=x0+Math.sin(a)*d,z=z0+Math.cos(a)*d,s=.13+rnd()*rnd()*.2;
   if(free(x,z,3,.5)){put(x,z,rnd()<.7?0:1,s,.92+rnd()*.14,.06);young++}}
 }});
 // No tree may stick through a tunnel (the fourth one moved down the run in 1.8.18) or block the way into a lift.
 const inside=(x,z)=>TUNNELS.some(t=>tunnelHere(t,{x,z})&&Math.abs(TUN.la)<(t.A||ARCH).R+5)||Stations.wayIn(x,z);
 if(!ZT)Zirbe.gardens(L,MOBILE?45:95);
 L.forEach((l,k)=>{L[k]=l.filter(t=>!inside(t.m.elements[12],t.m.elements[14]))});
 TREES=TREES.filter(o=>!inside(o.x,o.z)||(remCol(o),false));
 Firs.plant(L)
}
const treeMeshes=[],TREE_TILES=[];
// Old placements are judged against the old world (old run edges, old jumps, old lifts), so they
// draw exactly the same random numbers as before. Anything new only removes them afterwards.
const ghostH=(x,z)=>{const a=GBIN.get(bkey(Math.floor(x/FBS),Math.floor(z/FBS)));let h=0;if(a)for(const f of a)h+=f.fn(x,z);return h};
const featHOld=(x,z)=>{const a=FBIN.get(bkey(Math.floor(x/FBS),Math.floor(z/FBS)));let h=ghostH(x,z);if(!a)return h;for(let i=0;i<a.length;i++)if(!a[i].ext)h+=a[i].fn(x,z);return h};
const densOld=v=>EDGE_OLD[v]===EDGE[v]&&OH()[v]===HG[v]?DENS[v]:EDGE_OLD[v]>4?forestDensity(axis[v%NV],axis[Math.floor(v/NV)],OH()[v]):0;
// Old placements read the old snow surface (identical wherever the new runs did not reshape it).
const OH=()=>HGO||HG,OSL=v=>HGO?Math.hypot(TGXO[v],TGZO[v]):Math.hypot(TGX[v],TGZ[v]);
function genTrees(){
 const NT=MOBILE?2400:7000,NTX=MOBILE?2600:9000;
 const L=[[],[]],mtx=new T.Matrix4(),q=new T.Quaternion();
 for(let i=0,made=0;i<NT*16&&made<NT;i++){const x=(rnd()*2-1)*(OW-12),z=(rnd()*2-1)*(OW-12),v=vIdx(x,z),E=EDGE_OLD[v];
  const glade=ZONE[v]===4&&E>-22;let d=densOld(v);if(glade)d=Math.max(d,.35*(1-sstep(330,420,OH()[v])));
  if(E<(glade?-24:4)&&!glade)continue;if(glade&&E<-24)continue;if(rnd()>d*.9)continue;
  const h=HG[v],sl=OSL(v);if(sl>.85||featHOld(x,z)>.01)continue;if(nearLift(x,z,9,true)||(z>845&&Math.abs(x)<420))continue;
  const k=rnd()<.62?0:1,s=.65+rnd()*.9;q.setFromEuler(te.set((rnd()-.5)*.06,rnd()*TAU,(rnd()-.5)*.06));
  const m=new T.Matrix4().compose(new V3(x,h-.15,z),q.clone(),new V3(s,s*(.85+rnd()*.35),s)),c=.88+rnd()*.14;made++;
  if(EDGE[v]<EDGE_OLD[v]&&EDGE[v]<4||featH(x,z)>.01||nearLift(x,z,9))continue;
  L[k].push({x,z,m,c});TREES.push(addCol(x,z,.38*s+.15,h+6*s))}
 // Woods of the new massifs: their own random stream, a higher tree line and no trees on runs.
 withSeed(91731,()=>{for(let i=0,n=0;i<NTX*24&&n<NTX;i++){const x=(rnd()*2-1)*(WORLD-12),z=(rnd()*2-1)*(WORLD-12);if(Math.max(Math.abs(x),Math.abs(z))<OW)continue;
  const v=vIdx(x,z),was=Stations.oldGround(v);if(EDGE[v]<4||rnd()>(was?forestDensity(x,z,was.h):DENS[v])*.9)continue;const h=HG[v],sl=was?was.sl:Math.hypot(TGX[v],TGZ[v]);if(sl>.85||featH(x,z)+ghostH(x,z)>.01||nearLift(x,z,9,false,true))continue;
  const k=rnd()<.6?0:1,s=.7+rnd()*.95;q.setFromEuler(te.set((rnd()-.5)*.06,rnd()*TAU,(rnd()-.5)*.06));
  if(nearLift(x,z,9)){rnd();rnd();n++;continue}
  L[k].push({x,z,m:new T.Matrix4().compose(new V3(x,h-.15,z),q.clone(),new V3(s,s*(.85+rnd()*.35),s)),c:.86+rnd()*.16});TREES.push(addCol(x,z,.38*s+.15,h+6*s));n++}});
 for(const p of [PISTES[6],PISTES[10]]){
  const trees=p.k===6,geo=trees?null:rockGeo(42),list=[];
  for(let s=55,i=0;s<p.L-60;s+=trees?9:34,i++){
   const a=pisteAt(p,s);
   for(const sign of [-1,1]){
    const island=trees?i%8===3:i%4===1;
    const d=sign*(island&&sign===(Math.floor(i/(trees?8:4))%2?1:-1)?4:trees?13+3*Math.sin(i*4+sign):12);
    const x=a.x-a.dz*d,z=a.z+a.dx*d,y=hAt(x,z),scale=trees?1+.25*Math.cos(i):1.8;
    if(featH(x,z)>.2)continue;
    const M=new T.Matrix4().compose(new V3(x,y-.15,z),new T.Quaternion().setFromAxisAngle(UPV,i),new V3(scale,scale,scale));list.push(M);
    if(trees)TREES.push(addCol(x,z,.66,y+7));else rockCol(geo,M);
   }
  }
  if(!list.length)continue;
  if(trees){for(const m of list)L[0].push({m,c:1});continue}
  const m=new T.InstancedMesh(geo,MOBILE?new T.MeshLambertMaterial({vertexColors:true}):rockMat(),list.length);list.forEach((a,i)=>{m.setMatrixAt(i,a);m.setColorAt(i,new T.Color(1,1,1))});m.frustumCulled=false;m.castShadow=true;scene.add(m)
 }
 mountainWoods(L);WOODS=L;
 const rmat=MOBILE?new T.MeshLambertMaterial({vertexColors:true}):rockMat(),RN=MOBILE?320:800,RNX=MOBILE?280:760;
 const SEEDS=MOBILE?[1,7]:[1,7,4,12],rocks=SEEDS.map(s=>rockGeo(s)).map(g=>{const m=new T.InstancedMesh(g,rmat,RN+RNX);m.castShadow=!MOBILE;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m});
 // rc counts as the old world did (it steers the old random draws); put is where rocks really go.
 const rc=[0,0],put=[0,0],used=SEEDS.map(()=>0);let turn=0;
 // Every second rock of a kind comes from the second pair of shapes.
 const drop=(k,m)=>{const j=SEEDS.length>2&&turn++%2?k+2:k;put[k]++;rocks[j].setMatrixAt(used[j]++,m);rockCol(rocks[j].geometry,m)};
 const clear=(x,z,e,r,was)=>!(EDGE[vIdx(x,z)]<e||featH(x,z)+(was?ghostH(x,z):0)>.01||nearLift(x,z,r,false,was));
 // Short bands of exposed, snow-capped strata follow the contour on high shoulders.
 for(let i=0;i<480;i++){
  const x=1130*Math.sin(i*53.47),z=-358+355*Math.cos(i*13.97),v=vIdx(x,z);
  if(OH()[v]<394||EDGE_OLD[v]<24||OSL(v)<.43)continue;
  const yaw=HGO?Math.atan2(TGXO[v],TGZO[v]):Math.atan2(TGX[v],TGZ[v]),k=i%2;
  for(let j=-2;j<=2;j++){
   const X=x+Math.cos(yaw)*j*8,Z=z-Math.sin(yaw)*j*8,o=vIdx(X,Z);
   if(EDGE_OLD[o]<21||nearLift(X,Z,21,true)||rc[k]>RN*.29)continue;
   const h=gridH(X,Z),r=7+4*Math.cos(j*.88+i*.3);rc[k]++;if(EDGE[o]<21||nearLift(X,Z,21))continue;
   // Each block of the band is turned, tilted and sized a little differently, so a row never looks stamped.
   const u=Math.sin(i*7.3+j*41.9),w=Math.sin(i*3.1+j*17.7);
   q.setFromEuler(te.set(.14+.12*w,yaw+(j&1?PI:0)+.45*u,-.13+.16*u,'YXZ'));
   mtx.compose(tv1.set(X,h-r*(.4+.1*w),Z),q,tv2.set(8.2+2.2*w,r*(1.5+.3*u),6.6+1.5*u));
   drop((k+(j&1))%2,mtx)
  }
 }
 for(let i=0;i<40000&&rc[0]+rc[1]<RN*2;i++){const x=(rnd()*2-1)*(OW-8),z=(rnd()*2-1)*(OW-8),v=vIdx(x,z),sl=OSL(v),hh=OH()[v];
  if(EDGE_OLD[v]<6||featHOld(x,z)>.01||nearLift(x,z,8,true))continue;const high=hh>430&&rnd()<.25;if(!(sl>.62||high||rnd()<.04))continue;const k=rnd()<.5?0:1;if(rc[k]>=RN)continue;
  const s=sl>.62||high?1.2+rnd()*rnd()*7:.6+rnd()*1.6,h=HG[v];q.setFromEuler(te.set(rnd()*.5,rnd()*TAU,rnd()*.5));mtx.compose(tv1.set(x,h-s*.35,z),q,tv2.set(s*(1+rnd()*.6),s*(.6+rnd()*.5),s*(1+rnd()*.6)));rc[k]++;
  if(clear(x,z,14,10))drop(k,mtx)}
 // Rocks of the new massifs: steep faces, high shoulders and a few boulders in the woods.
 withSeed(55117,()=>{for(let i=0,n=0;i<60000&&n<RNX*2;i++){const x=(rnd()*2-1)*(WORLD-8),z=(rnd()*2-1)*(WORLD-8);if(Math.max(Math.abs(x),Math.abs(z))<OW)continue;
  const v=vIdx(x,z),was=Stations.oldGround(v),sl=was?was.sl:Math.hypot(TGX[v],TGZ[v]),hh=was?was.h:HG[v];if(!clear(x,z,14,10,true))continue;const high=hh>600&&rnd()<.25;if(!(sl>.62||high||rnd()<.03))continue;
  const k=rnd()<.5?0:1;if(put[k]>=RN+RNX)continue;const s=sl>.62||high?1.4+rnd()*rnd()*8:.6+rnd()*1.6;
  q.setFromEuler(te.set(rnd()*.5,rnd()*TAU,rnd()*.5));mtx.compose(tv1.set(x,hh-s*.35,z),q,tv2.set(s*(1+rnd()*.6),s*(.6+rnd()*.5),s*(1+rnd()*.6)));if(!nearLift(x,z,10)){mtx.elements[13]+=HG[v]-hh;drop(k,mtx)}n++}});
 rocks.forEach((m,k)=>tileRocks(m,used[k],SEEDS[k]));EDGE_OLD=HGO=TGXO=TGZO=PREH=null}
// Rock batches use tight world-space bounds in r128. Share the vertex and
// instance buffers, swapping only the geometry when a tile moves out of range.
const rockTiles=[],ROCK_TILE=ZT?210:630,ROCK_NEAR=ZT?MOBILE?170:240:MOBILE?290:400;
function tileRocks(src,count,seed){
 scene.remove(src);
 const groups=new Map(),farGeo=rockGeo(seed,MOBILE?0:1),farMat=new T.MeshLambertMaterial({vertexColors:true});
 for(let i=0;i<count;i++){
  const m=new T.Matrix4();src.getMatrixAt(i,m);
  const a=m.elements,key=Math.floor(a[12]/ROCK_TILE)+','+Math.floor(a[14]/ROCK_TILE);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(m)
 }
 src.geometry.computeBoundingSphere();
 for(const group of groups.values()){
  const bounds=new T.Box3(),box=new T.Box3();
  for(const m of group)bounds.union(src.geometry.boundingSphere.clone().applyMatrix4(m).getBoundingBox(box));
  const sphere=bounds.getBoundingSphere(new T.Sphere());
  const share=g=>{const a=new T.BufferGeometry();for(const k in g.attributes)a.setAttribute(k,g.attributes[k]);
   a.boundingSphere=sphere;return a};
  const near=share(src.geometry),far=share(farGeo),mesh=new T.InstancedMesh(near,src.material,group.length);
  group.forEach((m,i)=>mesh.setMatrixAt(i,m));
  mesh.frustumCulled=true;mesh.receiveShadow=mesh.castShadow=!MOBILE;
  scene.add(mesh);rockTiles.push({bounds,mesh,near,far,mat:src.material,farMat,distant:false})
 }
}
function rockLOD(p){
 for(const t of rockTiles){
  const far=t.bounds.distanceToPoint(p)>ROCK_NEAR+(t.distant?-36:36);
  if(far===t.distant)continue;
  t.distant=far;t.mesh.geometry=far?t.far:t.near;t.mesh.material=far?t.farMat:t.mat;
  t.mesh.castShadow=t.mesh.receiveShadow=!far&&!MOBILE
 }
}
// Distant tree tiles swap to pictures of the same trees (js/trees.js).
const TREE_FAR=MOBILE?380:620,TREE_NEAR=MOBILE?90:ZT?95:140;
function treeLOD(p){for(const t of TREE_TILES){const dx=Math.max(t.x0-p.x,0,p.x-t.x1),dz=Math.max(t.z0-p.z,0,p.z-t.z1),f=Math.hypot(dx,dz)>TREE_NEAR+(t.f?-30:30);if(f!==t.f){t.f=f;t.near.visible=!f;t.far.visible=f}}
 for(const f of EXTF){const v=Math.hypot(f.cx-p.x,f.cz-p.z)<TREE_FAR;if(f.mesh.visible!==v)f.mesh.visible=v}}

// Start and finish gates: where no other run is close, so gates of runs sharing a station do not overlap.
function gateS(p,s,dir){return (dir>0?p._start:p._fin)??s}
const finS=p=>p._fin??(p._fin=gateS(p,p.L-26,-1));
// Runs never run on top of each other: where a run follows an earlier one too closely, it is pushed sideways,
// smoothly and only there. A real crossing (the other run changes sides) stays a crossing. Near either run's
// start or end (stations, junctions) nothing moves. RUNHASH holds the earlier runs' centre lines.
const RUNHASH=new Map(),RH=40,KEEP_GAP=8,KEEP_END=120,CROSSINGS=[];
function keepApart(pi){
 const n=pi.n,ds=pi.ds,X=pi.X,Z=pi.Z,off=new Float32Array(n+1),dir=new Int8Array(n+1),dirId=[];
 const nearest=(x,z)=>{let best=null,bd=1e9;const cx=Math.floor(x/RH),cz=Math.floor(z/RH);
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const l=RUNHASH.get((cx+a)+'|'+(cz+b));if(l)for(const p of l){const d=Math.hypot(p.x-x,p.z-z)-p.w;if(d<bd){bd=d;best=p}}}return best&&{p:best,d:bd}};
 const nrm=i=>{const a=Math.max(0,i-1),b=Math.min(n,i+1),tx=X[b]-X[a],tz=Z[b]-Z[a],tl=Math.hypot(tx,tz)||1;return [-tz/tl,tx/tl]};
 // Conflict stretches, one direction each: the side the other run is left on at both ends, or none for a short crossing.
 const hit=new Array(n+1).fill(null);
 for(let i=0;i<=n;i++){const s=i*ds;if(s<KEEP_END||s>pi.L-KEEP_END)continue;const q=nearest(X[i],Z[i]);if(!q||q.p.end||q.d>=pi.w+KEEP_GAP)continue;
  const [nx,nz]=nrm(i);hit[i]={id:q.p.id,side:Math.sign((X[i]-q.p.x)*nx+(Z[i]-q.p.z)*nz)||1}}
 for(let i=0;i<=n;){if(!hit[i]){i++;continue}let j=i;while(j<n&&hit[j+1]&&hit[j+1].id===hit[i].id)j++;
  const pad=Math.round(30/ds),a=Math.max(0,i-pad),b=Math.min(n,j+pad),side=p=>{const q=nearest(X[p],Z[p]);if(!q||q.p.id!==hit[i].id)return hit[i].side;const [nx,nz]=nrm(p);return Math.sign((X[p]-q.p.x)*nx+(Z[p]-q.p.z)*nz)||1};
  // A long, flat crossing becomes a short one: the run keeps to the side it leaves on for the whole stretch.
  const sa=side(a),sb=side(b),long=(j-i)*ds>60;if(sa===sb||long)for(let k=i;k<=j;k++){dir[k]=sb;dirId[k]=hit[i].id}else CROSSINGS.push([pi.name,hit[i].id,Math.round(X[i]),Math.round(Z[i])]);i=j+1}
 for(let pass=0;pass<8;pass++){
  const push=new Float32Array(n+1);let any=false;
  for(let i=0;i<=n;i++){if(!dir[i])continue;const [nx,nz]=nrm(i),q=nearest(X[i]+nx*off[i],Z[i]+nz*off[i]);if(!q)continue;
   // Pushed into a third run: step back, so a run squeezed between two ends up in the middle.
   const need=pi.w+KEEP_GAP-q.d;if(need<=.5)continue;push[i]=Math.min(need,12)*dir[i]*(q.p.id===dirId[i]?1:-.5);any=true}
  if(!any)break;
  // Spread each push over ±90 m so the run bends gently, then fade it out towards start and end.
  const R=Math.round(90/ds),sm=new Float32Array(n+1);
  for(let i=0;i<=n;i++)if(push[i])for(let j=Math.max(0,i-R);j<=Math.min(n,i+R);j++){const w=smoother(1-Math.abs(j-i)/R)*push[i];if(Math.abs(w)>Math.abs(sm[j]))sm[j]=w}
  for(let i=0;i<=n;i++){const s=i*ds;off[i]+=sm[i]*sstep(KEEP_END*.5,KEEP_END,Math.min(s,pi.L-s))}
 }
 const N2=[];for(let i=0;i<=n;i++)N2.push(nrm(i));
 for(let i=0;i<=n;i++){X[i]+=N2[i][0]*off[i];Z[i]+=N2[i][1]*off[i]}
 for(let i=0;i<=n;i+=2){const s=i*ds,k=Math.floor(X[i]/RH)+'|'+Math.floor(Z[i]/RH);if(!RUNHASH.has(k))RUNHASH.set(k,[]);RUNHASH.get(k).push({x:X[i],z:Z[i],w:pi.w,id:pi.name,end:s<KEEP_END||s>pi.L-KEEP_END})}
}
// Skicross banking: the outside of every turn rises with the curvature, so the turns ride like real berms.
function sxBank(pi,u,v){
 if(!pi.CURV){const n=pi.n,C=new Float32Array(n+1),K=Math.max(2,Math.round(9/pi.ds));
  for(let i=0;i<=n;i++){const a=Math.max(0,i-K),b=Math.min(n,i+K);let d=Math.atan2(pi.DX[b],pi.DZ[b])-Math.atan2(pi.DX[a],pi.DZ[a]);d=((d+PI)%TAU+TAU)%TAU-PI;
   C[i]=clamp(d/((b-a)*pi.ds)*18,-.55,.55)*sstep(20,50,i*pi.ds)*(1-sstep(pi.L-60,pi.L-25,i*pi.ds))}
  smoothArr(C,4);pi.CURV=C}
 const i=Math.min(pi.n,Math.max(0,Math.round(u/pi.ds))),x=axis[v%NV],z=axis[(v/NV)|0],o=-(x-pi.X[i])*pi.DZ[i]+(z-pi.Z[i])*pi.DX[i];
 return o*pi.CURV[i]*(1-sstep(pi.w-1,pi.w+6,Math.abs(o)))}
