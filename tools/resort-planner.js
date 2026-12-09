// Freeride Summit · Resort planner (offline tool, runs in tools/resort-planner.html).
// It lays out lifts and runs on the landform (landH) and prints js/neu/resort-data.js.
// Rules every run follows:
//  - a gradient band for its difficulty, never uphill
//  - little side slope, so the run needs only shallow cuts and soft banks
//  - no rock (slopes steeper than ~40°)
//  - a clear gap to every other run, except where runs meet at a lift station
// To add or move a run: edit LIFTPLAN / RUNPLAN, open the tool, run planResort(), and copy the output into resort-data.js.
const PL={S:12,E:2640};
const PLN=Math.round(2*PL.E/PL.S)+1,PH=new Float32Array(PLN*PLN),PU=new Float32Array(PLN*PLN);
const pIdx=(x,z)=>clamp(Math.round((z+PL.E)/PL.S),0,PLN-1)*PLN+clamp(Math.round((x+PL.E)/PL.S),0,PLN-1);
const pX=i=>-PL.E+(i%PLN)*PL.S,pZ=i=>-PL.E+Math.floor(i/PLN)*PL.S;
function planGrid(){for(let j=0;j<PLN;j++)for(let i=0;i<PLN;i++){const x=-PL.E+i*PL.S,z=-PL.E+j*PL.S;PH[j*PLN+i]=landH(x,z);PU[j*PLN+i]=landShape(x,z).u}}
const slopeAt=k=>{const i=k%PLN,j=(k/PLN)|0,a=PH[j*PLN+Math.max(0,i-1)],b=PH[j*PLN+Math.min(PLN-1,i+1)],c=PH[Math.max(0,j-1)*PLN+i],d=PH[Math.min(PLN-1,j+1)*PLN+i];return [(b-a)/(2*PL.S),(d-c)/(2*PL.S)]};
// A point on the basin wall: march from the spine (side W/E at height z, or N at an angle from the head) until the shape reaches u.
function wallPt(side,pos,u){let x0,z0,dx,dz;if(side==='N'){x0=spineX(LAND.spineN);z0=LAND.spineN;const a=pos*PI/180;dx=Math.sin(a);dz=-Math.cos(a)}else{x0=spineX(pos);z0=pos;dx=side==='W'?-1:1;dz=0}
 for(let s=0;s<3200;s+=6){const x=x0+dx*s,z=z0+dz*s;if(landShape(x,z).u>=u)return [Math.round(x),Math.round(z)]}return [Math.round(x0+dx*3000),Math.round(z0+dz*3000)]}
// Lifts: [name, kind, area name, side, position, u of the valley station, u of the top station]. Side V = basin floor: [x,z] bottom and top.
const LIFTPLAN=[
 ['Summit Express','chair','Talboden','V',[[40,1980],[spineX(-150),-150]]],
 ['Nordbügel','tow','Nordkessel','N',0,.12,.42],
 ['Parkbügel','tow','Parkgelände','V',[[420,2020],[560,1380]]],
 ['Park Express','chair','Parkgelände','V',[[-430,2030],[-620,1330]]],
 ['Bachlift','chair','Westbach','W',1780,.16,.52],
 ['Sonnleitenbahn','chair','Sonnleiten','E',1780,.14,.55],
 ['Kesselbahn','chair','Kesselhang','W',1150,.3,.8],
 ['Ostbahn','chair','Ostflanke','E',1150,.3,.8],
 ['Westgondel','cabin','Westwand','W',420,.3,.8],
 ['Hochkogelbahn','cabin','Hochkogel','E',420,.3,.8],
 ['Gamskarbahn','cabin','Gamskar','W',-330,.3,.8],
 ['Steinbockbahn','cabin','Steinbockgrat','E',-330,.3,.8],
 ['Peak Three Lift','chair','Weißgrat','W',-760,.3,.8],
 ['Kogellift','chair','Kogelkopf','E',-760,.3,.8],
 ['Gletscherbahn','cabin','Gletscherkar','N',-35,.32,.8],
 ['Nordgratbahn','chair','Nordgrat','N',0,.45,.82],
 ['Bogenbahn','cabin','Nordbogen','N',35,.32,.8]];
// Runs: lift whose top they start at, and where they end (a lift's valley station or the village).
const RUNPLAN={
 'Summit Express':['Panorama','Sonnenbogen','Lärchenweg','Weißbach'],
 'Nordbügel':['Mondbogen'],'Parkbügel':['Snowpark','Polarstern','Flugschule'],'Park Express':['Skyline Park','Sonnleiten>Dorf'],
 'Bachlift':['Gletscherpipe','Kogeltal>Dorf','Silberwald'],'Sonnleitenbahn':['Adlerschanze','Ostbach>Dorf','Wellenritt'],
 'Kesselbahn':['Tannenrausch','Murmeltier','Fuchsweg'],'Ostbahn':['Donnergrat','Kristallpass','Morgenlicht'],
 'Westgondel':['West Face','Wolfszahn','Westtal','Hochtalweg'],'Hochkogelbahn':['Hochkogel','Ostwand','Kogelwald','Wildbruch'],
 'Gamskarbahn':['Gamskar','Gamsrinne','Falkensturz'],'Steinbockbahn':['Steinbock','Eisbrecher','Falkengrat'],
 'Peak Three Lift':['Ridge Run','Abendrot','Spiralgrat'],'Kogellift':['Ostgrat','Nordstern','Drachenrücken'],
 'Gletscherbahn':['Weißgrat-Couloir','Gletscherweg','Firnhang'],'Nordgratbahn':['North Couloir>Nordbügel','Sichelgrat>Nordbügel','Schattengrat'],
 'Bogenbahn':['Adlerklamm','Kupferkar']};
const VILLAGE=[0,2150];
const GRADE={gruen:[.07,.15],blau:[.13,.24],rot:[.21,.34],lila:[.27,.4],schwarz:[.34,.62],gelb:[.28,.6],pink:[.08,.2]};
const STRAIGHT={Gletscherpipe:[520,.3],Adlerschanze:[420,.36]};
// Separation field: for every cell the distance to the nearest planned run edge.
let OCC=null;
function markRun(pts,w,skip){for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],r=w+70,dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;
 for(let z=Math.min(az,bz)-r;z<=Math.max(az,bz)+r;z+=PL.S)for(let x=Math.min(ax,bx)-r;x<=Math.max(ax,bx)+r;x+=PL.S){const t=clamp(((x-ax)*dx+(z-az)*dz)/l2,0,1),d=Math.hypot(x-ax-dx*t,z-az-dz*t)-w;
  if(skip.some(([sx,sz])=>Math.hypot(x-sx,z-sz)<110))continue;const k=pIdx(x,z);if(d<OCC[k])OCC[k]=d}}}
// Least-cost route on the 12 m grid with 16 directions.
const DIRS=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[1,2],[-1,2],[-2,1],[-2,-1],[-1,-2],[1,-2],[2,-1]];
function route(a,b,band,w,junctions){const [lo,hi]=band,m=700,x0=Math.max(-PL.E,Math.min(a[0],b[0])-m),x1=Math.min(PL.E,Math.max(a[0],b[0])+m),z0=Math.max(-PL.E,Math.min(a[1],b[1])-m),z1=Math.min(PL.E,Math.max(a[1],b[1])+m);
 const i0=Math.round((x0+PL.E)/PL.S),i1=Math.round((x1+PL.E)/PL.S),j0=Math.round((z0+PL.E)/PL.S),j1=Math.round((z1+PL.E)/PL.S);
 const dist=new Map(),prev=new Map(),heap=[],push=(k,c)=>{heap.push([c,k]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},
  pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let s=i;if(a<heap.length&&heap[a][0]<heap[s][0])s=a;if(b<heap.length&&heap[b][0]<heap[s][0])s=b;if(s===i)break;[heap[s],heap[i]]=[heap[i],heap[s]];i=s}}return t};
 const sk=pIdx(...a),ek=pIdx(...b);dist.set(sk,0);push(sk,0);
 while(heap.length){const [c,k]=pop();if(k===ek)break;if(c>dist.get(k))continue;const i=k%PLN,j=(k/PLN)|0;
  for(const [di,dj] of DIRS){const ni=i+di,nj=j+dj;if(ni<i0||ni>i1||nj<j0||nj>j1)continue;const nk=nj*PLN+ni,L=Math.hypot(di,dj)*PL.S,g=(PH[k]-PH[nk])/L;
   const [gx,gz]=slopeAt(nk),s=Math.hypot(gx,gz),cross=Math.sqrt(Math.max(0,s*s-g*g));
   let cost=g<lo?((lo-g)/.035)**2:g>hi?((g-hi)/.035)**2:0;if(g<-.005)cost+=60;
   cost+=(cross/.22)**2*1.4+(s>.78?40*(s-.78)/.1:0);
   const nx=pX(nk),nz=pZ(nk),jn=junctions.some(([sx,sz])=>Math.hypot(nx-sx,nz-sz)<110);
   if(!jn&&OCC[nk]<w+40)cost+=250*(1-OCC[nk]/(w+40)+.3);
   const nc=c+L*(1+cost);if(nc<(dist.get(nk)??1e18)){dist.set(nk,nc);prev.set(nk,k);push(nk,nc)}}}
 const path=[];for(let k=ek;k!==undefined;k=prev.get(k))path.push([pX(k),pZ(k)]);path.reverse();if(path.length<2||Math.hypot(path[0][0]-a[0],path[0][1]-a[1])>20)return null;return path}
// Waypoints: every ~60 m, then two rounds of corner cutting.
function simplify(path){let p=path.filter((_,i)=>i%5===0||i===path.length-1);for(let r=0;r<2;r++){const q=[p[0]];for(let i=0;i<p.length-1;i++){const [a,b]=[p[i],p[i+1]];if(i>0)q.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]]);if(i<p.length-2)q.push([.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]])}q.push(p[p.length-1]);p=q}
 return p.map(([x,z])=>[Math.round(x),Math.round(z)])}
function liftPoints(L){const [name,kind,area,side,pos,u0,u1]=L;return side==='V'?pos.map(([x,z])=>[Math.round(x),Math.round(z)]):[wallPt(side,pos,u0),wallPt(side,pos,u1)]}
function straightRun(top,len,grade){let [x,z]=top;const pts=[[x,z]];for(let s=0;s<len;s+=30){let [gx,gz]=[0,0];for(let k=0;k<5;k++){const [a,b]=slopeAt(pIdx(x+k*4,z+k*4));gx+=a;gz+=b}const l=Math.hypot(gx,gz)||1;x-=gx/l*30;z-=gz/l*30;pts.push([x,z])}
 // Straighten: a line from first to last point.
 const [ex,ez]=pts[pts.length-1];return [0,.2,.4,.6,.8,1].map(t=>[Math.round(lerp(top[0],ex,t)),Math.round(lerp(top[1],ez,t))])}
function planResort(diffOf,widthOf){planGrid();OCC=new Float32Array(PLN*PLN).fill(1e9);
 const lifts=LIFTPLAN.map(L=>{const [a,b]=liftPoints(L);return {name:L[0],kind:L[1],area:L[2],a,b}}),byName=Object.fromEntries(lifts.map(l=>[l.name,l]));
 const routes={},report=[],jobs=[];
 for(const [lift,runs] of Object.entries(RUNPLAN))for(const r of runs){const [name,to]=r.split('>');jobs.push({name,lift:byName[lift],to:to==='Dorf'?VILLAGE:to?byName[to].a:byName[lift].a})}
 // Steep and straight runs first: they have the fewest choices.
 const rank=d=>({schwarz:0,gelb:1,lila:2,rot:3,blau:4,pink:5,gruen:6})[d]??3;jobs.sort((p,q)=>(STRAIGHT[q.name]?1:0)-(STRAIGHT[p.name]?1:0)||rank(diffOf(p.name))-rank(diffOf(q.name)));
 for(const j of jobs){const d=diffOf(j.name),w=widthOf(j.name),top=j.lift.b;let pts;
  if(STRAIGHT[j.name])pts=straightRun(top,...STRAIGHT[j.name]);
  else{const path=route(top,j.to,GRADE[d]||GRADE.rot,w,[top,j.to,...lifts.map(l=>l.a)]);if(!path){report.push(j.name+': kein Weg');continue}pts=simplify(path)}
  routes[j.name]=pts;markRun(pts,w,[top,j.to]);report.push(j.name)}
 return {lifts,routes,village:VILLAGE,report}}
// Overlap check: pairs of runs whose edges come closer than 12 m away from shared stations.
function overlaps(R,widthOf){const out=[],names=Object.keys(R.routes),dense=n=>{const p=R.routes[n],q=[];for(let i=0;i<p.length-1;i++)for(let t=0;t<1;t+=.2)q.push([lerp(p[i][0],p[i+1][0],t),lerp(p[i][1],p[i+1][1],t)]);return q};
 const D=Object.fromEntries(names.map(n=>[n,dense(n)])),st=R.lifts.flatMap(l=>[l.a,l.b]).concat([R.village]);
 for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){let worst=1e9;const wi=widthOf(names[i]),wj=widthOf(names[j]);
  for(const a of D[names[i]]){if(st.some(s=>Math.hypot(a[0]-s[0],a[1]-s[1])<130))continue;for(const b of D[names[j]]){const g=Math.hypot(a[0]-b[0],a[1]-b[1])-wi-wj;if(g<worst)worst=g}}
  if(worst<12)out.push(names[i]+' / '+names[j]+' '+Math.round(worst))}return out}
// Output for js/neu/resort-data.js.
function resortData(R){const r=Object.fromEntries(Object.entries(R.routes).map(([k,v])=>[k,v]));
 return '// Generated by tools/resort-planner.js (planResort). Edit the plan there, not here.\nconst RESORT='+JSON.stringify({village:R.village,lifts:R.lifts,routes:r})+';\n'}
