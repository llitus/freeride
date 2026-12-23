// Freeride · Relief (since 1.8.40): one shape for the whole ski area.
// Until 1.8.39 every run was cut into the mountain on its own. Where runs were lengthened up to the lifts they cut each other,
// and only a narrow strip beside a run took up the difference: walls, trenches and steps. Now
//  1. runs() finds the heights of all runs together: no steeper than their colour allows, never uphill, level with each other
//     where they meet, no higher above a neighbour or a lift station than a rideable slope can take up;
//  2. ground() lets the mountain follow: the difference between run and mountain fades out over a few hundred metres,
//     and no slope is steeper than snow or rock would hold.
// Lines, widths, stations, trees and jumps keep their places (the old ground stays in PREH for them). Nothing here draws from rnd().
const Relief=(()=>{
 // Steepest grade along a run over a few metres, by colour. A run that falls more than that on average gets an even slope instead.
 const CAP={gruen:.42,blau:.5,rot:.62,lila:.74,schwarz:.9,gelb:.74,pink:.6},LOW=ZT?.04:.025;
 const capOf=p=>Math.max(p.steep||CAP[p.diff],1.28*(p.G0[0]-p.G0[p.n])/(p.n*p.ds));
 const widthAt=(p,i)=>p.hw&&p.hl?lerp(p.hw,p.w,sstep(p.hl-40,p.hl,i*p.ds)):p.w;
 // On the inside of a tight bend the even bed ends before the centre of the bend: the two arms of a hairpin differ in height,
 // the slope between them belongs to the mountain. p.IN: half width on either side, at most .8 of the largest circle that touches
 // the line there without reaching another part of it.
 const inside=p=>{const n=p.n,R=Math.round(75/p.ds),A=[new Float32Array(n+1).fill(99),new Float32Array(n+1).fill(99)];
  for(let i=0;i<=n;i++)for(let j=Math.max(0,i-R);j<=Math.min(n,i+R);j++){if(Math.abs(i-j)<3)continue;const x=p.X[j]-p.X[i],z=p.Z[j]-p.Z[i],o=z*p.DX[i]-x*p.DZ[i],S=A[o>0?0:1],r=Math.max(4,.8*(x*x+z*z)/(2*Math.abs(o)+1e-3));if(r<S[i])S[i]=r}
  for(const S of A){const c=S.slice();for(let i=0;i<=n;i++)for(let j=Math.max(0,i-2);j<=Math.min(n,i+2);j++)S[i]=Math.min(S[i],c[j]);smoothArr(S,2)}
  return A};
 // Level places: {x,z,r,y,dist(x,z) = metres outside it}. Lift stations keep their height y, mountain huts (free) take that of the slope.
 let pads=[];
 // The village and the valley floor below the runs were fine: there the ground stays as it was (1 = keep).
 const valley=(x,z)=>ZT||z<830||z>1650?0:sstep(830,905,z)*(1-sstep(1500,1650,z))*(1-sstep(920,1020,Math.abs(x)));
 const info={};
 // On the second map also the narrow ways between the runs (Zirbe.LINKS): one mountain, one solution.
 const WAYS=ZT?[...PISTES,...Zirbe.LINKS]:PISTES;
 function runs(){
  for(const p of WAYS){if(!p.groom||p.natural){smoothArr(p.G,5);smoothArr(p.G,5)}p.G0=p.G.slice()}
  info.caps=WAYS.map(capOf);
  // First with a point every 36 m, then finer: so a change at one end of a long run reaches the other end quickly.
  for(const [step,turns] of [[36,900],[18,500],[9,400]])settle(step,turns)
 }
 function settle(step,turns){
  // A: first point of each run in one long list, K: its number of steps, DS: their length.
  const A=[],K=WAYS.map(p=>Math.max(4,Math.round(p.n*p.ds/step))),DS=WAYS.map((p,r)=>p.n*p.ds/K[r]),caps=info.caps;
  let M=0;WAYS.forEach((p,r)=>{A.push(M);M+=K[r]+1});
  const X=new Float32Array(M),Z=new Float32Array(M),W=new Float32Array(M),H=new Float64Array(M),R=new Uint8Array(M),PIN=[];
  WAYS.forEach((p,r)=>{for(let q=0;q<=K[r];q++){const k=A[r]+q,i=Math.round(q*p.n/K[r]);X[k]=p.X[i];Z[k]=p.Z[i];W[k]=widthAt(p,i);H[k]=p.G[i];R[k]=r;if(valley(X[k],Z[k])>.5)PIN.push(k,p.G0[i])}});
  // Neighbours: for every point the nearest place on every other run (and on the same run after a hairpin) that is close:
  // between the points J and J+1 at F. Their heights may differ by D.
  const HS=60,hash=new Map(),I=[],J=[],F=[],D=[],best=new Map();
  for(let k=0;k<M;k++){const q=Math.floor(X[k]/HS)*4096+Math.floor(Z[k]/HS);let a=hash.get(q);if(!a)hash.set(q,a=[]);a.push(k)}
  for(let k=0;k<M;k++){best.clear();const cx=Math.floor(X[k]/HS),cz=Math.floor(Z[k]/HS);
   for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(const o of hash.get((cx+a)*4096+cz+b)||[]){
    if(o===k)continue;const d=Math.hypot(X[o]-X[k],Z[o]-Z[k]);let id=R[o];if(id===R[k]){if(Math.abs(o-k)*DS[id]<3*d+50)continue;id=-1}
    const was=best.get(id);if(was===undefined||d<was[1])best.set(id,[o,d])}
   for(const [o,d0] of best.values()){let d=d0,j=o,f=0;
    for(const s of [o-1,o]){if(s<0||s+1>=M||R[s]!==R[s+1]||R[s]!==R[o])continue;const x=X[s+1]-X[s],z=Z[s+1]-Z[s],t=clamp(((X[k]-X[s])*x+(Z[k]-Z[s])*z)/(x*x+z*z||1),0,1),e=Math.hypot(X[s]+x*t-X[k],Z[s]+z*t-Z[k]);if(e<d){d=e;j=s;f=t}}
    if(j+1>=M||R[j+1]!==R[j]){j--;f=1}
    const e=d-W[k]-W[o];if(e<70){I.push(k);J.push(j);F.push(f);D.push(.16*d+.62*Math.max(0,e))}}}
  // Points close to a level place.
  const PI_=[],PY=[],PD=[];for(let k=0;k<M;k++)for(const p of pads){if(p.free)continue;const e=p.dist(X[k],Z[k]);if(e<60){PI_.push(k);PY.push(p.y);PD.push(.05+.5*Math.max(0,e-2-.55*W[k]))}}
  const along=()=>WAYS.forEach((p,r)=>{const a=A[r],b=a+K[r],hi=caps[r]*DS[r],lo=LOW*DS[r];
   for(let k=a;k<b;k++){const g=H[k]-H[k+1],c=g>hi?(g-hi)/2:g<lo?(g-lo)/2:0;if(c){H[k]-=c;H[k+1]+=c}}
   for(let k=b-1;k>=a;k--){const g=H[k]-H[k+1],c=g>hi?(g-hi)/2:g<lo?(g-lo)/2:0;if(c){H[k]-=c;H[k+1]+=c}}});
  const meet=()=>{for(let q=0;q<I.length;q++){const a=I[q],b=J[q],f=F[q],d=H[a]-H[b]*(1-f)-H[b+1]*f,m=D[q],o=d>m?d-m:d<-m?d+m:0;if(!o)continue;
   const c=.6*o/(1+f*f+(1-f)*(1-f));H[a]-=c;H[b]+=c*(1-f);H[b+1]+=c*f}};
  // No sudden change of slope from one point to the next.
  const bend=()=>WAYS.forEach((p,r)=>{const a=A[r],b=a+K[r],m=Math.min(.3,.0145*DS[r])*DS[r];
   for(let k=a+1;k<b;k++){const c=H[k-1]+H[k+1]-2*H[k],e=c>m?c-m:c<-m?c+m:0;if(e){H[k]+=e*.25;H[k-1]-=e*.125;H[k+1]-=e*.125}}});
  const fixed=()=>{for(let q=0;q<PI_.length;q++){const k=PI_[q];H[k]=clamp(H[k],PY[q]-PD[q],PY[q]+PD[q])}for(let q=0;q<PIN.length;q+=2)H[PIN[q]]=PIN[q+1]};
  for(let it=0;it<turns;it++){along();meet();bend();fixed()}
  // Only the change is carried over to the run, so its own shape between two points is kept until the last, finest step.
  const last=step<10;WAYS.forEach((p,r)=>{const old=p.G.slice();for(let i=0;i<=p.n;i++){const t=i*K[r]/p.n,q=Math.min(K[r]-1,t|0),k=A[r]+q,at=j=>old[Math.round(j*p.n/K[r])];
    p.G[i]=last?lerp(H[k],H[k+1],t-q):old[i]+lerp(H[k]-at(q),H[k+1]-at(q+1),t-q)}if(last){smoothArr(p.G,2);smoothArr(p.G,2)}});
  info.left=()=>{const o=[];for(let q=0;q<I.length;q++){const a=I[q],b=J[q],f=F[q],e=Math.abs(H[a]-H[b]*(1-f)-H[b+1]*f)-D[q];if(e>.7)o.push([+e.toFixed(1),WAYS[R[a]].name,Math.round((a-A[R[a]])*DS[R[a]]-(WAYS[R[a]].h0||0)),WAYS[R[b]].name,Math.round((b-A[R[b]])*DS[R[b]]-(WAYS[R[b]].h0||0)),+D[q].toFixed(1)])}return o.sort((x,y)=>y[0]-x[0])}
 }
 // The new surface from the natural mountain (land) and the heights found by runs().
 function ground(land){
  const D=new Float32Array(NN).fill(1e9),S=new Float32Array(NN),B=new Uint8Array(NN),SW=new Float32Array(NN),SG=new Float32Array(NN),CV=new Float32Array(NN),RD=new Float32Array(NN).fill(1e4),HIT=new Int32Array(NN),WILD=new Float32Array(NN),RUNS=new Uint8Array(NN),KEEP=new Uint8Array(NN),CORE=new Float32Array(NN);
  const box=(x0,x1,z0,z1)=>[Math.max(0,Math.floor(gxOf(x0))),Math.min(N,Math.ceil(gxOf(x1))),Math.max(0,Math.floor(gxOf(z0))),Math.min(N,Math.ceil(gxOf(z1)))];
  WAYS.forEach(p=>{
   const R=p.w+14,IN=inside(p);let hits=0;
   for(let i=0;i<p.n;i++){const ax=p.X[i],az=p.Z[i],dx=p.X[i+1]-ax,dz=p.Z[i+1]-az,l2=dx*dx+dz*dz||1,[x0,x1,z0,z1]=box(Math.min(ax,ax+dx)-R,Math.max(ax,ax+dx)+R,Math.min(az,az+dz)-R,Math.max(az,az+dz)+R);
    for(let j=z0;j<=z1;j++){const z=axis[j]-az;for(let k=x0;k<=x1;k++){const v=j*NV+k,x=axis[k]-ax,t=clamp((x*dx+z*dz)/l2,0,1),ex=x-dx*t,ez=z-dz*t,d=ex*ex+ez*ez;if(d<D[v]){if(D[v]>1e8)HIT[hits++]=v;D[v]=d;S[v]=i+t;B[v]=ez*dx-ex*dz>0?0:1}}}}
   const L=new Float32Array(p.n+1);for(let i=0;i<=p.n;i++)L[i]=bil(land,p.X[i],p.Z[i]);smoothArr(L,4);
   for(let h=0;h<hits;h++){const v=HIT[h],d=Math.sqrt(D[v]),i=S[v],a=Math.min(p.n-1,i|0),f=i-a,q=IN[B[v]],w=Math.min(widthAt(p,i),lerp(q[a],q[a+1],f)),e=d-w;D[v]=1e9;if(e<RD[v])RD[v]=e;
    const c=1-sstep(-3,9,e);if(c<=0)continue;
    const wild=p.groom?0:.3*clamp(land[v]-lerp(L[a],L[a+1],f),-7,7);
    SW[v]+=c;SG[v]+=c*(lerp(p.G[a],p.G[a+1],f)+bedShape(p,(i-(p.i0||0))*p.ds,v,d));WILD[v]+=c*wild;RUNS[v]++;CORE[v]=Math.max(CORE[v],1-sstep(.2,.55,d/w));if(!ZT&&(p.k===13||p.k===19)||p.skicross)KEEP[v]=1;if(c>CV[v])CV[v]=c}});
  for(let v=0;v<NN;v++)if(SW[v]>0)SG[v]=(SG[v]+(RUNS[v]<2?WILD[v]:0))/SW[v];
  // Stations and huts hold the ground too.
  const level=p=>{const R=p.r+14,[x0,x1,z0,z1]=box(p.x-R,p.x+R,p.z-R,p.z+R);for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const v=j*NV+i,e=p.dist(axis[i],axis[j]),c=1-sstep(0,6,e);if(e<RD[v])RD[v]=e;if(e<1)KEEP[v]=1;if(c<=0)continue;const m=Math.max(c,CV[v]);SG[v]=CV[v]>0?lerp(SG[v],p.y,c):p.y;CV[v]=m}};
  for(const p of pads)if(!p.free)level(p);
  spread(RD);
  // The shift of the mountain: known on runs and stations, in between an even membrane that fades out with LAM metres.
  const C=12,E=2820,K=Math.round(2*E/C)+1,F=new Float32Array(K*K),FW=new Float32Array(K*K),LAM=105;
  for(let j=0;j<NV;j++)for(let i=0;i<NV;i++){const v=j*NV+i;if(CV[v]<.5)continue;const a=Math.round((axis[i]+E)/C),b=Math.round((axis[j]+E)/C);if(a<0||b<0||a>=K||b>=K)continue;F[b*K+a]+=SG[v]-land[v];FW[b*K+a]++}
  const free=[];for(let j=1;j<K-1;j++)for(let i=1;i<K-1;i++){const q=j*K+i;if(FW[q])F[q]/=FW[q];else free.push(q)}
  const s=1/(4+C*C/(LAM*LAM));for(let it=0;it<90;it++)for(const q of free)F[q]+=1.75*((F[q-1]+F[q+1]+F[q-K]+F[q+K])*s-F[q]);
  const T_=new Float32Array(NN),near=[];
  for(let j=0;j<NV;j++)for(let i=0;i<NV;i++){const v=j*NV+i;if(CV[v]>=.5){T_[v]=SG[v]-land[v];continue}
   const a=(axis[i]+E)/C,b=(axis[j]+E)/C;if(a<=0||b<=0||a>=K-1||b>=K-1)continue;const x=a|0,y=b|0,q=y*K+x,fx=a-x,fy=b-y;
   T_[v]=lerp(lerp(F[q],F[q+1],fx),lerp(F[q+K],F[q+K+1],fx),fy);if(RD[v]<45&&i>0&&j>0&&i<N&&j<N)near.push(v)}
  for(let it=0;it<14;it++)for(const v of near)T_[v]+=1.3*(.25*(T_[v-1]+T_[v+1]+T_[v-NV]+T_[v+NV])-T_[v]);
  for(let v=0;v<NN;v++)if(CV[v]<.5&&T_[v])T_[v]*=1-valley(axis[v%NV],axis[(v/NV)|0]);
  for(const p of pads)if(p.free){p.y=bil(land,p.x,p.z)+bil(T_,p.x,p.z);level(p)}
  spread(RD);
  for(let v=0;v<NN;v++)HG[v]=lerp(land[v]+T_[v],SG[v],CV[v]);
  // No slope steeper than it could be: gentle beside the runs, bolder further away, real faces only high up in the rock.
  const lim=new Float32Array(NN);for(let v=0;v<NN;v++)lim[v]=RD[v]>(ZT?70:150)&&land[v]>(ZT?430:560)?1.75:lerp(lerp(.82,1.12,sstep(6,55,RD[v])),1.75,sstep(60,150,RD[v])*sstep(380,560,land[v]));
  ease(lim,CV);
  // The shoulder of a run is round: a sharp edge that crosses the grid at an angle would show teeth. Pipe, park waves and Skicross keep their shape.
  const rim=[],soft=[]; // further out where the grid is coarse (phones)
  for(let j=2;j<N-1;j++)for(let i=2;i<N-1;i++){const v=j*NV+i,rim0=Math.min(0,Math.max(3.4,axis[i+1]-axis[i],axis[j+1]-axis[j])*1.5-10),w=sstep(rim0,rim0+3.5,RD[v])*(1-sstep(5,11,RD[v]))*(1-CORE[v]);if(w>0&&!KEEP[v]){rim.push(v);soft.push(w)}}
  for(let it=0;it<7;it++)for(let q=0;q<rim.length;q++){const v=rim[q];HG[v]+=soft[q]*.8*((HG[v-1]+HG[v+1]+HG[v-NV]+HG[v+NV])/6+(HG[v-NV-1]+HG[v-NV+1]+HG[v+NV-1]+HG[v+NV+1])/12-HG[v])}
  Object.assign(info,{RD,CV,lim})
 }
 // Distances spread over the grid: one sweep there, one back.
 function spread(A){
  for(let j=1;j<N;j++){const b=axis[j]-axis[j-1];for(let i=1;i<N;i++){const v=j*NV+i,a=axis[i]-axis[i-1],c=Math.sqrt(a*a+b*b);A[v]=Math.min(A[v],A[v-1]+a,A[v-NV]+b,A[v-NV-1]+c,A[v-NV+1]+c)}}
  for(let j=N-1;j>0;j--){const b=axis[j+1]-axis[j];for(let i=N-1;i>0;i--){const v=j*NV+i,a=axis[i+1]-axis[i],c=Math.sqrt(a*a+b*b);A[v]=Math.min(A[v],A[v+1]+a,A[v+NV]+b,A[v+NV+1]+c,A[v+NV-1]+c)}}
 }
 // Hulls that keep to the slope lim*f: U the highest below all points of U, L the lowest above all points of L.
 function hull(U,L,lim,f,passes){
  const at=(v,o,d)=>{const m=d*f*(lim[v]+lim[o]),u=U[o]+m,l=L[o]-m;if(u<U[v])U[v]=u;if(l>L[v])L[v]=l};f*=.5;
  for(let k=0;k<passes;k++){
   for(let j=1;j<N;j++){const b=axis[j]-axis[j-1];for(let i=1;i<N;i++){const v=j*NV+i,a=axis[i]-axis[i-1],c=Math.sqrt(a*a+b*b);at(v,v-1,a);at(v,v-NV,b);at(v,v-NV-1,c);at(v,v-NV+1,c)}}
   for(let j=N-1;j>0;j--){const b=axis[j+1]-axis[j];for(let i=N-1;i>0;i--){const v=j*NV+i,a=axis[i+1]-axis[i],c=Math.sqrt(a*a+b*b);at(v,v+1,a);at(v,v+NV,b);at(v,v+NV+1,c);at(v,v+NV-1,c)}}}
 }
 // The surface halfway between both hulls keeps to the slope limit; run beds and stations (hold=1) stay, the slope starts at their edge.
 // Where two of them are too far apart in height for that, the slope between them gets steeper, but it always meets both.
 function ease(lim,hold){
  const U=HG.slice(),L=HG.slice(),bed=(f)=>{const a=new Float32Array(NN).fill(1e6),b=new Float32Array(NN).fill(-1e6);for(let v=0;v<NN;v++)if(hold[v]>.9)a[v]=b[v]=HG[v];hull(a,b,lim,f,1);return [a,b]};
  hull(U,L,lim,1,2);const [UB,LB]=bed(1),[UC,LC]=bed(1.7),ch=[];
  for(let j=1;j<N;j++)for(let i=1;i<N;i++){const v=j*NV+i;if(hold[v]>.9)continue;let h=(U[v]+L[v])/2;h=UB[v]>=LB[v]?clamp(h,LB[v],UB[v]):(UB[v]+LB[v])/2;h=UC[v]>=LC[v]?clamp(h,LC[v],UC[v]):(UC[v]+LC[v])/2;if(Math.abs(h-HG[v])>.02)ch.push(v);HG[v]=h}
  // round off the edges the limit leaves behind
  for(let it=0;it<8;it++)for(const v of ch)HG[v]+=(1-hold[v])*.9*(.25*(HG[v-1]+HG[v+1]+HG[v-NV]+HG[v+NV])-HG[v]);
  info.changed=ch.length
 }
 return {runs,ground,ease,info,valley,set pads(p){pads=p},get pads(){return pads},capOf}
})();
