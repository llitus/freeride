// Kameramann und Regie im Spiel. tools/film.cjs lädt diese Datei in das laufende Spiel (nie Teil der echten Seite).
// Ablauf je Einstellung: Orte finden → Weg legen → Hindernisse messen und ausweichen → Blick glätten → Bild für Bild rendern
// und als H.264 in eine MP4 schreiben. Nichts läuft in Echtzeit: Jedes Bild darf dauern, der Film ruckelt trotzdem nie.
// Aufbau eines Auftrags: tools/film.md.
globalThis.Film=(()=>{
const RAD=PI/180,H0=(x,z)=>hAt(x,z),sleep=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0)});
// Bleibt erhalten, wenn diese Datei nachgeladen wird: die Filmuhr und was am Spiel umgestellt ist.
const ST=globalThis.FILMST||(globalThis.FILMST={clock:0,ready:false,real:performance.now.bind(performance),far:null}),realNow=ST.real,log=(...a)=>console.log('[film]',...a);
let W=1920,H=1080,SS=1.5,FPS=60;

// ---------- Studio: Hauptschleife aus, höchste Bildstufe, alles weiter weg noch im Detail ----------
const NOTES=[];
function patch(name,list){
 let src=globalThis[name].toString();
 for(const [a,b] of list){const t=src.replace(a,b);if(t===src)NOTES.push(name+': '+a+' nicht gefunden');src=t}
 globalThis[name]=(0,eval)('('+src+')')
}
async function enter(){
 if(ST.ready){if(!SOLIDTREES)plantIndex();return}await DEV.start();setWeather(0);
 frame=()=>{};for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r));
 if(Look.level!==3)Look.pick(3);for(let i=0;i<200&&!Surface.ready;i++)await new Promise(r=>setTimeout(r,50));
 if(!Surface.ready)NOTES.push('Fels- und Schneefotos nicht geladen');
 patch('updateChairs',[[/FLEET_NEAR/g,'520'],['1550','5200'],['390','1200']]);
 patch('treeLOD',[[/TREE_NEAR/g,ZT?'230':'330'],[/TREE_FAR/g,'1500']]);patch('rockLOD',[[/ROCK_NEAR/g,'900']]);patch('terrainLOD',[[/LOD_D\[1\]/g,'2600'],[/LOD_D\[0\]/g,'1150']]);
 for(const d of detailRanges)d[1]*=2.4;
 ST.clock=realNow();performance.now=()=>ST.clock;camMode=2;ST.ready=true;paused=waiting=false;
 for(const s of [sun]){s.shadow.mapSize.set(8192,8192);s.shadow.map?.dispose();s.shadow.map=null}
 const FAR=ST.far=scene.children.find(o=>o.isDirectionalLight&&o!==sun&&o.shadow.camera.right===230);if(!FAR)NOTES.push('weites Schattenlicht nicht gefunden');
 else{FAR.shadow.mapSize.set(8192,8192);FAR.shadow.map?.dispose();FAR.shadow.map=null}
 hideAll();solidLayer();plantIndex()
}
function format(w,h,ss){W=w;H=h;SS=ss;screenLimit=()=>ss;PR_MAX=ss;perf.pr=perf.cap=ss;renderer.setPixelRatio(ss);renderer.setSize(w,h,false);viewW=w;viewH=h;cam.aspect=w/h;cam.updateProjectionMatrix()}

// ---------- Orte ----------
const norm=s=>String(s).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9.,%/ -]/g,' ').replace(/\s+/g,' ').trim();
const near2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let BOOK=null;
function book(){
 if(BOOK)return BOOK;const B=BOOK=[];
 PISTES.forEach((p,i)=>B.push({kind:'piste',name:p.name,no:PINS[i].number,p}));
 const by=new Map();LIFTDATA.forEach((L,i)=>{const n=PINS[PISTES.length+i].number;if(!by.has(n))by.set(n,[]);by.get(n).push(L)});
 for(const [no,lines] of by){
  const st={},put=(k,x,z,s)=>{if(st[k])k+=' '+(Object.keys(st).filter(q=>q.startsWith(k)).length+1);st[k]={x,z,y:s.y}};
  const seen=[],add=(k,x,z,s)=>{if(seen.some(q=>near2(q,{x,z})<45))return;seen.push({x,z});put(k,x,z,s)};
  for(const L of lines){const e=L.ends?.map(t=>/middle/.test(t)?'mid':/top/.test(t)?'top':'valley')||['valley','top'];add(e[0],L.ax,L.az,L.lower);add(e[1],L.bx,L.bz,L.upper)}
  B.push({kind:'lift',name:lines[0].name,no,lines,st,type:liftType(lines[0])})
 }
 const spot=(name,x,z,size,alias='',up=4)=>B.push({kind:'ort',name,alias,x,z,size,up});
 spot('Gipfelstube',16,974,16,'apres ski huette lodge gipfelstube');spot('Village',0,880,40,'dorf dorfplatz village marktplatz');
 HUTS.forEach((h,i)=>spot(ZT?['Zirbenalm','Kesselhütte'][i]||'Hütte '+(i+1):'Berghütte '+(i+1),h[0],h[1],Math.max(h[2],h[3]),'huette almhuette'));
 if(typeof VBIG!=='undefined'&&VIL.sq)spot('Dorfplatz',VIL.sq[0],VIL.sq[1],24,'marktplatz weihnachtsmarkt platz');
 BRIDGES.forEach((b,i)=>spot('Hängebrücke'+(i?' '+(i+1):''),b.P0[0]+b.ux*b.L/2,b.P0[1]+b.uz*b.L/2,b.L/2,'bruecke suspension bridge'));
 TUNNELS.forEach((t,i)=>{const n=t.s0+Math.round(t.count/2);spot('Tunnel '+(i+1)+' ('+t.p.name+')',t.p.X[n],t.p.Z[n],20,'tunnel '+(t.A?'felstunnel':'gletschertunnel'))});
 if(HALFPIPE)spot('Halfpipe',HALFPIPE.cx,HALFPIPE.cz,60,'pipe');
 if(ZT)for(const [x,z,n,k] of Zirbe.PLACES)if(k==='lake'||k==='peak')spot(n,x,z,k==='lake'?60:30,k==='lake'?'see zugefrorener see lake':'gipfel berg');
 if(!ZT)HORNS.slice(0,3).forEach(([x,z],i)=>spot('Nordbogen Gipfel '+(i+1),x,z,40,'nordbogen horn'));
 // Höchster Punkt im Gebiet und die Mitte aller Pisten, für Rundblicke.
 let top=[-1e9],mx=0,mz=0,n=0;for(let x=-WORLD+300;x<WORLD-300;x+=40)for(let z=-WORLD+300;z<WORLD-300;z+=40){const h=gridH(x,z);if(h>top[0])top=[h,x,z]}
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of PISTES)for(let i=0;i<=p.n;i+=8){mx+=p.X[i];mz+=p.Z[i];n++;x0=Math.min(x0,p.X[i]);x1=Math.max(x1,p.X[i]);z0=Math.min(z0,p.Z[i]);z1=Math.max(z1,p.Z[i])}
 spot('Höchster Gipfel',top[1],top[2],60,'gipfel summit hoechster berg');spot('Skigebiet',mx/n,mz/n,Math.max(x1-x0,z1-z0)/2,'gesamt ganzes gebiet resort mitte');
 return B
}
const PART=[['top',/\b(bergstation|gipfelstation|top station|top|oben)\b/],['mid',/\b(mittelstation|middle station|mitte)\b/],['valley',/\b(talstation|valley station|valley|unten)\b/],['start',/\b(start|anfang|beginn)\b/],['end',/\b(ziel|ende|finish|auslauf)\b/]];
function lookup(q){
 let s=norm(q),part=null,frac=null,m=null;
 s=s.replace(/(\d+(?:[.,]\d+)?)\s*%/,(_,a)=>{frac=parseFloat(a.replace(',','.'))/100;return ' '}).replace(/\b(?:bei |at )?(\d+) ?m\b/,(_,a)=>{m=+a;return ' '});
 for(const [k,r] of PART)if(r.test(s)){part=k;s=s.replace(r,' ');break}
 const kind=/\b(lift|bahn|gondel|sessellift)\b/.test(s)?'lift':/\b(piste|run|abfahrt|strecke)\b/.test(s)?'piste':null;
 s=s.replace(/\b(lift|bahn|gondel|sessellift|piste|run|abfahrt|strecke|von|vom|der|die|das|des|am|im|zur|zum|nr)\b\.?/g,' ').replace(/\s+/g,' ').trim();
 const B=book(),no=/^\d+$/.test(s)?+s:null;let hit;
 if(no!=null)hit=B.find(b=>b.no===no);
 else{const name=b=>norm(b.name),pool=kind?B.filter(b=>b.kind===kind):B;
  for(const set of [pool,B])hit=hit||set.find(b=>name(b)===s)||set.find(b=>name(b).startsWith(s)&&s)||set.find(b=>s&&name(b).includes(s))||set.find(b=>s&&b.alias&&b.alias.includes(s))||set.find(b=>s.length>4&&s.includes(name(b)))}
 if(!hit){const d=(a,b)=>{const r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=r[0];r[0]=i;for(let j=1;j<=b.length;j++){const t=r[j];r[j]=Math.min(r[j]+1,r[j-1]+1,p+(a[i-1]!==b[j-1]));p=t}}return r[b.length]};
  const near=B.map(b=>[d(s,norm(b.name)),b]).sort((a,b)=>a[0]-b[0]);if(near[0][0]<=2)hit=near[0][1];else throw Error('Ort nicht gefunden: „'+q+'“. Ähnlich: '+near.slice(0,4).map(n=>n[1].name).join(', '))}
 return {hit,part,frac,m}
}
// Ort als Punkt: {x,z,y Boden, up Zielhöhe über Boden, size, name}. Erlaubt sind Name, Nummer, [x,z], [x,z,Höhe] und {at,h}.
function place(q){
 if(Array.isArray(q))return {x:q[0],z:q[1],y:H0(q[0],q[1]),h:q[2],up:3,size:0,name:q.map(Math.round).join('/')};
 if(q&&typeof q==='object')return {...place(q.at),h:q.h??undefined};
 const {hit,part,frac,m}=lookup(q),mk=(x,z,up,size,extra)=>({x,z,y:H0(x,z),up,size,name:hit.name+(part?' '+part:''),hit,...extra});
 if(hit.kind==='piste'){const p=hit.p,s0=p._start??6,s1=p._fin??p.L-20,s=m??(frac!=null?lerp(s0,s1,frac):part==='start'||part==='top'?s0:part==='end'||part==='valley'?s1:lerp(s0,s1,.5)),a=pisteAt(p,s);return mk(a.x,a.z,2,8,{s,dx:a.dx,dz:a.dz})}
 if(hit.kind==='lift'){if(frac!=null){const l=lane(hit),i=Math.round(clamp(frac,0,1)*(l.length-1));return mk(l[i][0],l[i][2],8,8)}
  const k=part==='mid'&&hit.st.mid?'mid':part==='valley'||part==='end'?'valley':part==='top'||part==='start'?'top':hit.st.top?'top':'valley',a=hit.st[k]||Object.values(hit.st)[0];return mk(a.x,a.z,6,16,{station:1})}
 return mk(hit.x,hit.z,hit.up,hit.size,{solid:1})
}
// Mittellinie eines Lifts über alle Teilstrecken, von „from“ nach „to“ (Stationsnamen), alle 2 m [x, Seilhöhe, z].
function lane(hit,from='valley',to='top'){
 const L=hit.lines,out=[],seg=(A,rev)=>{const n=Math.ceil(A.len/2);for(let i=0;i<=n;i++){const s=A.len*(rev?n-i:i)/n;out.push([A.ax+A.dx*s,cableY(A,s),A.az+A.dz*s,A])}};
 if(L.length===1)seg(L[0],from==='top');
 else{const at=k=>hit.st[k]||Object.values(hit.st)[0],end=(A,q)=>Math.hypot(A.ax-q.x,A.az-q.z)<46?'a':Math.hypot(A.bx-q.x,A.bz-q.z)<46?'b':0,F=at(from),G=at(to);
  const one=L.find(A=>end(A,F)&&end(A,G));if(one)seg(one,end(one,F)==='b');
  else{const A=L.find(q=>end(q,F)),B=L.find(q=>q!==A&&end(q,G));if(!A||!B)throw Error('Strecke unbekannt: '+from+' → '+to);seg(A,end(A,F)==='b');seg(B,end(B,G)==='a')}}
 return out
}
function find(q){const {hit}=lookup(q),a=place(q),o={name:hit.name,art:hit.kind,nummer:hit.no,ort:[Math.round(a.x),Math.round(a.z)],hoehe:Math.round(a.y+1460)};
 if(hit.p)Object.assign(o,{laenge:Math.round(hit.p.L),farbe:hit.p.diff,breite:hit.p.w*2,park:hit.p.diff==='pink',start:Math.round(hit.p._start??0),ziel:Math.round(hit.p._fin??hit.p.L)});
 if(hit.lines)Object.assign(o,{typ:hit.type,laenge:hit.lines.map(l=>Math.round(l.len)),stationen:Object.fromEntries(Object.entries(hit.st).map(([k,s])=>[k,[s.x,s.z,s.y+1460].map(Math.round)]))});
 return o}
const list=()=>book().map(b=>(b.no?b.no+' ':'')+b.name+' ('+(b.kind==='piste'?DIFF[b.p.diff][2]+', '+Math.round(b.p.L)+' m':b.kind==='lift'?b.type+', '+b.lines.map(l=>Math.round(l.len)).join('+')+' m':'Ort')+')').join('\n');

// ---------- Hindernisse ----------
// Bäume aus den gezeichneten Instanzen selbst (auch Jungtannen ohne Hitbox), als Kegel in einem Raster.
const TC=8,TG=new Map(),tk=(i,j)=>i*100003+j;let SOLIDTREES=null;
function plantIndex(){
 const seen=new Map();
 for(const t of TREE_TILES){const im=t.near,g=im.geometry;let b=seen.get(g.attributes.position);if(!b){b=new T.Box3().setFromBufferAttribute(g.attributes.position);seen.set(g.attributes.position,b)}
  const a=im.instanceMatrix.array;for(let i=0;i<im.count;i++){const o=i*16,sx=Math.hypot(a[o],a[o+1],a[o+2]),sy=Math.hypot(a[o+4],a[o+5],a[o+6]),x=a[o+12],y=a[o+13],z=a[o+14],T0={x,y,z,r:Math.min(b.max.x,b.max.z)*sx,h:b.max.y*sy},k=tk(Math.floor(x/TC),Math.floor(z/TC));(TG.get(k)||TG.set(k,[]).get(k)).push(T0)}}
 SOLIDTREES=new Set(TREES)
}
const best={d:0,x:0,y:0,z:0},hit=(d,x,y,z)=>{if(d<best.d){best.d=d;best.x=x;best.y=y;best.z=z}};
// Abstand zum nächsten Hindernis (rechnerisch): Boden, Bäume, Häuser und Masten, fahrende Sessel und Gondeln.
function clear(x,y,z,R=12){
 best.d=R;best.x=best.z=0;best.y=1;
 const g=H0(x,z);if(y-g<R*3){const n=normalAt(x,z,cn);hit((y-g)*n.y,n.x,n.y,n.z);
  for(const r of [3,7,12])if(r<R*1.3)for(let k=0;k<8;k++){const a=k*PI/4+r,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r,Y=H0(X,Z);if(Y<y-R)continue;const d=Math.hypot(r,y-Y)*(Y>y?-0+1:1);hit(d,(x-X)/d,(y-Y)/d,(z-Z)/d)}}
 const i0=Math.floor(x/TC),j0=Math.floor(z/TC),q=Math.ceil((R+3)/TC);
 for(let i=i0-q;i<=i0+q;i++)for(let j=j0-q;j<=j0+q;j++){const a=TG.get(tk(i,j));if(a)for(const t of a){
  const dx=x-t.x,dz=z-t.z,rho=Math.hypot(dx,dz)||1e-6;if(rho>R+t.r||y>t.y+t.h+R)continue;
  // Kegelmantel als Strecke von (r, unten) nach (0, Spitze)
  const u=clamp((-(rho-t.r)*t.r+(y-t.y)*t.h)/(t.r*t.r+t.h*t.h),0,1),pr=t.r*(1-u),py=t.y+t.h*u,ex=rho-pr,ey=y-py,inside=rho<t.r*(1-(y-t.y)/t.h)&&y<t.y+t.h,e=Math.hypot(ex,ey)||1e-6,s=inside?-1:1;
  const nx=inside?t.h:ex/e,ny=inside?t.r:ey/e,l=Math.hypot(nx,ny);hit(e*s,dx/rho*nx/l,ny/l,dz/rho*nx/l)}}
 const c0=Math.floor(x/CBS),c1=Math.floor(z/CBS);
 for(let i=c0-1;i<=c0+1;i++)for(let j=c1-1;j<=c1+1;j++){const a=COLB.get(ckey(i,j));if(a)for(const o of a){
  if(SOLIDTREES.has(o))continue;const [d,nx,nz]=colDist(o,x,z),up=y-(o.top??H0(o.x,o.z)+6);
  if(d>R||up>R)continue;if(d>0&&up>0){const e=Math.hypot(d,up);hit(e,nx*d/e,up/e,nz*d/e)}else if(d>0)hit(d,nx,0,nz);else if(up>0)hit(up,0,1,0);else if(-up<-d)hit(up,0,1,0);else hit(d,nx,0,nz)}}
 for(const L of LIFTDATA){const rx=x-L.ax,rz=z-L.az,s=rx*L.dx+rz*L.dz;if(s<-R||s>L.len+R)continue;const v=rx*L.px+rz*L.pz;if(Math.abs(v)>R+4.5)continue;
  const c=cableY(L,clamp(s,0,L.len)),lo=L.kind==='tow'?c-9:c-6.2,ex=Math.max(0,Math.abs(v)-4.2),ey=y>c+.7?y-c-.7:y<lo?y-lo:0,e=Math.hypot(ex,ey),sv=Math.sign(v)||1;
  if(e>1e-6)hit(e,L.px*sv*ex/e,ey/e,L.pz*sv*ex/e);else{const side=4.2-Math.abs(v),up=c+.7-y;if(up<side)hit(-up,0,1,0);else hit(-side,L.px*sv,0,L.pz*sv)}}
 return best
}
const cn=new V3();
// Dasselbe aus dem Bild: sechs kleine Tiefenbilder in alle Richtungen zeigen alles, was wirklich gezeichnet wird (auch
// Dächer, Brücken, Tore, Tunnel, Schilder). Die Wahrheit für die letzte Prüfung.
const PQ=36,LAY=7;let rtP=null,pc=null,PM=null,pb=null;
function solidLayer(){const mats=o=>Array.isArray(o.material)?o.material:[o.material];scene.traverse(o=>{if(!o.isMesh||o.isSprite||o===sky)return;for(let p=o;p;p=p.parent)if(p===rig)return;for(const f of Object.values(fleet))if(f.batches.includes(o)||f.far===o||o.parent===f.player)return;
  if(mats(o).every(m=>!m||m.transparent&&(m.depthWrite===false||m.opacity<.99)||m.visible===false))return;o.layers.enable(LAY)})}
const FACE=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];
function probe(x,y,z){
 if(!rtP){rtP=new T.WebGLRenderTarget(PQ*6,PQ,{type:T.FloatType,format:T.RGBAFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter});pc=new T.PerspectiveCamera(90,1,.05,46);pc.layers.set(LAY);pb=new Float32Array(PQ*6*PQ*4);
  PM=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 w;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvec4 m=modelMatrix*p;w=m.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*m;}',fragmentShader:'varying vec3 w;void main(){gl_FragColor=vec4(w,1.);}'})}
 const keep=[scene.overrideMaterial,renderer.shadowMap.autoUpdate,renderer.autoClear,renderer.getClearAlpha()],col=renderer.getClearColor(new T.Color());
 scene.overrideMaterial=PM;renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0,0);renderer.autoClear=false;renderer.setRenderTarget(rtP);renderer.clear();
 pc.position.set(x,y,z);
 for(let i=0;i<6;i++){const f=FACE[i];pc.up.set(0,f[1]?0:1,f[1]?1:0);pc.lookAt(x+f[0],y+f[1],z+f[2]);pc.updateMatrixWorld();rtP.viewport.set(i*PQ,0,PQ,PQ);rtP.scissor.set(i*PQ,0,PQ,PQ);renderer.setRenderTarget(rtP);renderer.render(scene,pc)}
 renderer.readRenderTargetPixels(rtP,0,0,PQ*6,PQ,pb);renderer.setRenderTarget(null);scene.overrideMaterial=keep[0];renderer.shadowMap.autoUpdate=keep[1];renderer.autoClear=keep[2];renderer.setClearColor(col,keep[3]);
 let m=1e9,k=-1;for(let i=0;i<pb.length;i+=4)if(pb[i+3]>.5){const d=pb[i]**2+pb[i+1]**2+pb[i+2]**2;if(d<m){m=d;k=i}}
 if(k<0)return {d:46,x:0,y:1,z:0};m=Math.sqrt(m)||1e-6;return {d:m,x:-pb[k]/m,y:-pb[k+1]/m,z:-pb[k+2]/m}
}
function lodAt(p){decorLOD(p);terrainLOD(p);treeLOD(p);rockLOD(p)}
// Freie Sicht von a nach b? Anteil der Strecke, die frei ist (1 = ganz frei). Boden, Bäume und Häuser zählen.
function sight(a,b,end=2.5){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz);if(l<end+1)return 1;
 for(let s=.8;s<l-end;s+=l>200?4:1.2){const k=s/l,x=a.x+dx*k,y=a.y+dy*k,z=a.z+dz*k;if(y<H0(x,z)+.15)return s/l;
  if(l<260&&y<H0(x,z)+24){const c=clear(x,y,z,.6);if(c.d<0)return s/l}}
 return 1
}

// ---------- Rechnen mit Kurven ----------
function gauss(A,sig){ // glättet ein Float64Array, Ränder gespiegelt an ihrem Wert (kein Einzug am Anfang und Ende)
 if(sig<.3)return A;const n=A.length,r=Math.min(n-1,Math.ceil(sig*3)),K=[];let s=0;for(let i=-r;i<=r;i++){const k=Math.exp(-.5*(i/sig)**2);K.push(k);s+=k}
 const O=new Float64Array(n);for(let i=0;i<n;i++){let v=0;for(let j=-r;j<=r;j++){const q=i+j;v+=K[j+r]*(q<0?2*A[0]-A[Math.min(n-1,-q)]:q>=n?2*A[n-1]-A[Math.max(0,2*n-2-q)]:A[q])}O[i]=v/s}return O
}
const F=n=>new Float64Array(n);
// Weg aus Stützpunkten [x,z,h] → gleichmäßig alle „step“ Meter: X, Z und Wunschhöhe HH über Boden.
function route(pts,step=2){
 if(pts.length<2)throw Error('Eine Fahrt braucht mindestens zwei Orte');
 const c=new T.CatmullRomCurve3(pts.map(p=>new V3(p[0],p[2]||0,p[1])),false,'centripetal');c.arcLengthDivisions=Math.max(400,pts.length*60);
 const L=c.getLength(),n=Math.max(8,Math.round(L/step)),o={n:n+1,X:F(n+1),Z:F(n+1),HH:F(n+1),L};
 for(let i=0;i<=n;i++){const p=c.getPointAt(i/n);o.X[i]=p.x;o.Z[i]=p.z;o.HH[i]=p.y}return o
}
// Flughöhe: folgt der großen Form des Geländes, nicht jedem Buckel, und liegt nie unter der Wunschhöhe.
function altitude(R,step=2,soft=45){
 const n=R.n,G=F(n);for(let i=0;i<n;i++){let g=-1e9;for(const [a,b] of [[0,0],[7,0],[-7,0],[0,7],[0,-7]])g=Math.max(g,H0(R.X[i]+a,R.Z[i]+b));G[i]=g+R.HH[i]}
 let Y=gauss(G,soft/step);for(let k=0;k<30;k++){let bad=0;const U=F(n);for(let i=0;i<n;i++){U[i]=Math.max(0,G[i]-R.HH[i]*.3-Y[i]);bad=Math.max(bad,U[i])}if(bad<.2)break;const S=gauss(U,soft*.6/step);for(let i=0;i<n;i++)Y[i]+=S[i]*1.35+bad*.01}
 return Y
}
// Zeitplan: gleichmäßige Fahrt mit weichem Anfang und Ende, in Bodennähe ruhiger als hoch oben. ease 0…1 (1 = aus dem Stand).
function timing(R,Y,frames,ease=[1,1],ramp=.16,grip=5.5){
 const n=R.n,S=F(n),C=F(n);for(let i=1;i<n;i++)S[i]=S[i-1]+Math.hypot(R.X[i]-R.X[i-1],Y[i]-Y[i-1],R.Z[i]-R.Z[i-1]);
 const low=F(n);let mid=0;for(let i=0;i<n;i++){low[i]=Math.max(2,Y[i]-H0(R.X[i],R.Z[i]));mid+=low[i]/n}
 let V=F(n);for(let i=0;i<n;i++)V[i]=clamp(Math.sqrt(low[i]/mid),.62,1.45);V=gauss(V,n*.06);
 // Kurven nur so schnell, dass die Seitenkraft klein bleibt. Was dort an Zeit draufgeht, holt die Gerade auf.
 {const q=Math.max(2,Math.round(8/(S[n-1]/(n-1)))),cap=F(n);for(let i=0;i<n;i++){const a=Math.max(0,i-q),b=Math.min(n-1,i+q),d1=[R.X[i]-R.X[a],R.Z[i]-R.Z[a]],d2=[R.X[b]-R.X[i],R.Z[b]-R.Z[i]],l=Math.hypot(...d1)+Math.hypot(...d2),k=l>1?Math.abs(wrapA(Math.atan2(...d2)-Math.atan2(...d1)))/(l/2):0;cap[i]=Math.sqrt(grip/Math.max(k,1e-5))}
  for(let it=0;it<6;it++){let T1=0;for(let i=1;i<n;i++)T1+=(S[i]-S[i-1])*2/(V[i]+V[i-1]);const v=T1/(frames/FPS*.86);for(let i=0;i<n;i++)V[i]=Math.max(.42,Math.min(V[i],cap[i]/v))}
  // Bremsen und Anfahren über eine ruhige Strecke verteilen: die langsamste Stelle in der Nähe zählt mit.
  const M=F(n),w=Math.max(2,Math.round(n*.035));for(let i=0;i<n;i++){let m=9;for(let j=Math.max(0,i-w);j<=Math.min(n-1,i+w);j++)m=Math.min(m,V[j]);M[i]=m}V=gauss(M,w*.8)}
 for(let i=1;i<n;i++)C[i]=C[i-1]+(S[i]-S[i-1])*2/(V[i]+V[i-1]);
 const w=F(frames),U=F(frames);let sum=0;for(let i=0;i<frames;i++){const t=i/(frames-1);w[i]=lerp(1-ease[0],1,sstep(0,ramp,t))*lerp(1-ease[1],1,sstep(0,ramp,1-t))+.004}
 for(let i=1;i<frames;i++){sum+=(w[i]+w[i-1])/2;U[i]=sum}
 const out={X:F(frames),Y:F(frames),Z:F(frames),u:F(frames)};let j=1;for(let i=0;i<frames;i++){const c=U[i]/sum*C[n-1];while(j<n-1&&C[j]<c)j++;const k=clamp((c-C[j-1])/Math.max(1e-9,C[j]-C[j-1]),0,1);out.X[i]=lerp(R.X[j-1],R.X[j],k);out.Y[i]=lerp(Y[j-1],Y[j],k);out.Z[i]=lerp(R.Z[j-1],R.Z[j],k);out.u[i]=(j-1+k)/(n-1)}
 // Kleine Knicke zwischen den Stützstellen verschwinden.
 for(const k of ['X','Y','Z'])out[k]=gauss(out[k],FPS*.12);out.len=S[n-1];return out
}
// Ausweichen: alle Stellen mit zu wenig Platz werden weich zur Seite oder nach oben geschoben, bis alles frei ist.
async function dodge(A,gap,rep,{up=.25,look=true}={}){
 const n=A.X.length,D={X:F(n),Y:F(n),Z:F(n)},at=i=>[A.X[i]+D.X[i],A.Y[i]+D.Y[i],A.Z[i]+D.Z[i]],step=Math.max(1,Math.round(FPS/15));
 // Schieben mit begrenzter Beschleunigung (m/s²): großer Umweg = langer Anlauf.
 const push=list=>{const w=F(n),B=[F(n),F(n),F(n)];for(const [i,x,y,z] of list){const a=Math.hypot(x,y,z),sig=clamp(Math.sqrt(a/1.6),.55,3.2)*FPS,r=Math.ceil(sig*3.2);
   for(let j=Math.max(0,i-r);j<=Math.min(n-1,i+r);j++){const k=Math.exp(-.5*((j-i)/sig)**2);w[j]+=k;B[0][j]+=k*x;B[1][j]+=k*y;B[2][j]+=k*z}}
  ['X','Y','Z'].forEach((c,q)=>{const O=F(n);for(let j=0;j<n;j++)O[j]=B[q][j]/Math.max(1,w[j]);const S=gauss(O,FPS*.22);for(let j=0;j<n;j++)D[c][j]+=S[j]})};
 let left=0;
 const calc=()=>{for(let pass=0;pass<40;pass++){const list=[];for(let i=0;i<n;i+=step){const [x,y,z]=at(i),c=clear(x,y,z,gap+3);if(c.d<gap){const m=(gap-c.d)*1.12+.05,u=up+(pass>14?.6:0),v=[c.x,c.y+u,c.z],l=Math.hypot(...v)||1;list.push([i,v[0]/l*m,v[1]/l*m,v[2]/l*m])}}left=list.length;if(!left)return;push(list)}};
 calc();rep.umweg=0;
 if(look){
  // Prüfung am echten Bild, so eng, dass zwischen zwei Messpunkten nichts Platz hat.
  let last=null;const spots=[];for(let i=0;i<n;i++){const p=at(i);if(!last||Math.hypot(p[0]-last[0],p[1]-last[1],p[2]-last[2])>Math.max(1.4,gap*.8)||i===n-1){spots.push(i);last=p}}
  let min=1e9,where=0,todo=spots;const lod=[],ready=(x,y,z)=>{if(!lod.length||Math.hypot(x-lod[0],z-lod[2])>20){lod[0]=x;lod[1]=y;lod[2]=z;lodAt(tv4.set(x,y,z))}};
  for(let round=0;round<7&&todo.length;round++){const list=[];for(const i of todo){const [x,y,z]=at(i);ready(x,y,z);const c=probe(x,y,z);if(c.d<gap*.8){const m=(gap-c.d)*1.2+.1,u=up+round*.25,v=[c.x,c.y+u,c.z],l=Math.hypot(...v)||1;list.push([i,v[0]/l*m,v[1]/l*m,v[2]/l*m])}if((i&31)===0)await sleep()}
   if(!list.length)break;push(list);calc();const r=FPS*2.5;todo=spots.filter(i=>list.some(q=>Math.abs(q[0]-i)<r))}
  for(const i of spots){const [x,y,z]=at(i);ready(x,y,z);const c=probe(x,y,z);if(c.d<min){min=c.d;where=i}}
  rep.abstand=+min.toFixed(1);rep.engste=+(where/FPS).toFixed(1)
 }
 for(let i=0;i<n;i++)rep.umweg=Math.max(rep.umweg,Math.hypot(D.X[i],D.Y[i],D.Z[i]));rep.umweg=+rep.umweg.toFixed(1);
 for(const c of ['X','Y','Z'])for(let i=0;i<n;i++)A[c][i]+=D[c][i];
 return A
}

// ---------- Blick ----------
// Blickziele: 'ahead' (voraus), 'left', 'right', 'back', 'down', ein Ort oder [{at:0…1, to:Ziel}, …] mit weichem Übergang.
function gaze(A,look,o={}){
 const n=A.X.length,keys=(Array.isArray(look)&&typeof look[0]==='object'&&!Array.isArray(look[0])&&'to' in look[0]?look:[{at:0,to:look}]).map(k=>({...k,to:k.to??'ahead'})),lead=Math.round(FPS*(o.lead??2.2)),DX=F(n),DY=F(n),DZ=F(n);
 const HX=gauss(A.X,FPS*.5),HZ=gauss(A.Z,FPS*.5),dirs=keys.map(k=>{
  const t=k.to,rel={ahead:0,left:90,right:-90,back:180,down:0}[t],P0=rel==null?place(t):null,up=k.up??(P0?P0.h??P0.up:0);
  return i=>{
   if(P0){const dx=P0.x-A.X[i],dy=P0.y+up-A.Y[i],dz=P0.z-A.Z[i],l=Math.hypot(dx,dy,dz)||1;return [dx/l,dy/l,dz/l]}
   const j=Math.min(n-1,i+lead),e=Math.max(0,j-lead);let hx=HX[j]-HX[e],hz=HZ[j]-HZ[e];const l=Math.hypot(hx,hz)||1;hx/=l;hz/=l;
   const a=rel*RAD+(k.turn||0)*RAD,x=hx*Math.cos(a)+hz*Math.sin(a),z=hz*Math.cos(a)-hx*Math.sin(a);
   // Neigung: ein Stück voraus auf den Boden unter dem Weg, Horizont bleibt im oberen Drittel.
   const high=A.Y[i]-H0(A.X[i],A.Z[i]),far=clamp(high*5,45,420),gy=H0(clamp(A.X[i]+x*far,-WORLD,WORLD),clamp(A.Z[i]+z*far,-WORLD,WORLD))+high*.3,rise=Math.atan2(A.Y[j]-A.Y[e],Math.max(4,l)),p=t==='down'?-1.2:clamp(Math.max(Math.atan2(gy-A.Y[i],far),t==='ahead'?rise-.16:-9),-.62,.5)+(k.tilt||0)*RAD;
   return [x*Math.cos(p),Math.sin(p),z*Math.cos(p)]}});
 for(let i=0;i<n;i++){const u=i/(n-1);let v=dirs[0](i);for(let k=1;k<keys.length;k++){const w=keys[k].over??.3,m=sstep(keys[k].at-w/2,keys[k].at+w/2,u);if(m<=0)continue;const b=dirs[k](i);
   // Schwenk über den Winkel, nicht durch die Mitte, damit er bei großen Drehungen gleichmäßig bleibt.
   const ya=Math.atan2(v[0],v[2]),yb=Math.atan2(b[0],b[2]),pa=Math.asin(clamp(v[1],-1,1)),pb2=Math.asin(clamp(b[1],-1,1)),y=ya+wrapA(yb-ya)*m,p=lerp(pa,pb2,m);v=[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)]}
  DX[i]=v[0];DY[i]=v[1];DZ[i]=v[2]}
 return {DX,DY,DZ}
}
// Glättet den Blick, bis die Drehung ruhig genug ist (Grad je Sekunde), dazu leichte Schräglage in Kurven.
function steady(A,G0,rep,{max=26,sig=.55,bank=.3}={}){
 const n=A.X.length,yaw=F(n),pit=F(n);for(let i=0;i<n;i++){const y=Math.atan2(G0.DX[i],G0.DZ[i]);yaw[i]=i?yaw[i-1]+wrapA(y-yaw[i-1]):y;pit[i]=Math.asin(clamp(G0.DY[i]/Math.hypot(G0.DX[i],G0.DY[i],G0.DZ[i]),-1,1))}
 let Yw,Pt,rate;for(let s=sig;;s*=1.35){Yw=gauss(yaw,s*FPS);Pt=gauss(pit,s*FPS);rate=0;for(let i=1;i<n;i++)rate=Math.max(rate,Math.hypot((Yw[i]-Yw[i-1])*Math.cos(Pt[i]),Pt[i]-Pt[i-1])*FPS/RAD);if(rate<=max||s>3)break}
 rep.drehung=Math.round(rate);const Rl=F(n);if(bank)for(let i=1;i<n;i++){const v=Math.hypot(A.X[i]-A.X[i-1],A.Z[i]-A.Z[i-1])*FPS;Rl[i]=clamp((Yw[i]-Yw[i-1])*FPS*v/G*bank,-.09,.09)}
 A.yaw=Yw;A.pitch=Pt;A.roll=gauss(Rl,FPS*.7);return A
}
function measure(A,rep){const n=A.X.length;let v0=1e9,v1=0,acc=0,low=1e9;const V=[];for(let i=1;i<n;i++)V.push([A.X[i]-A.X[i-1],A.Y[i]-A.Y[i-1],A.Z[i]-A.Z[i-1]].map(q=>q*FPS));
 V.forEach((v,i)=>{const s=Math.hypot(...v);v0=Math.min(v0,s);v1=Math.max(v1,s);if(i)acc=Math.max(acc,Math.hypot(...v.map((q,k)=>q-V[i-1][k]))*FPS)});for(let i=0;i<n;i+=5)low=Math.min(low,A.Y[i]-H0(A.X[i],A.Z[i]));
 Object.assign(rep,{tempo:[+v0.toFixed(1),+v1.toFixed(1)],ruck:+acc.toFixed(1),tiefste:+low.toFixed(1)})}

// ---------- Fahrer ----------
const RKEYS=['KeyA','KeyD','KeyS','KeyW','Space','KeyF','KeyQ'];
const letGo=()=>{for(const k of RKEYS)K[k]=0;for(const k in KP)delete KP[k];for(const k in KR)delete KR[k];stick.on=false;stick.x=stick.y=0};
// Fahrweise: folgt der Piste in Schwüngen. carve = Breite der Schwünge in Metern, wave = Länge eines Schwungpaars.
// Tricks in der Luft: drehen (Grad), Salto (+ vorwärts, - rückwärts), Grab. Reicht die Flugzeit nicht, wird der Trick kleiner.
const TRICKS={grab:{grab:1},spin:{spin:180},'360':{spin:360},'540':{spin:540},'720':{spin:720},'1080':{spin:1080},backflip:{flip:-1},frontflip:{flip:1},double:{flip:-2},triple:{flip:-3},cork:{flip:-1,spin:360},rodeo:{flip:1,spin:360}};
function flight(){let {x,y,z}=P.p,{x:a,y:b,z:c}=P.v,t=0;for(;t<9;t+=.03){b-=G*.03;x+=a*.03;y+=b*.03;z+=c*.03;if(y<=H0(x,z))break}return t}
function airKeys(r,st){
 if(!st.on){st.on=true;const T0=flight(),list=[].concat(r.trick||[]);st.t=T0;st.k=null;if(T0>.55&&list.length){const n=list[st.n++%list.length],k=typeof n==='object'?n:TRICKS[n];if(!k)throw Error('Trick unbekannt: '+n+'. Es gibt '+Object.keys(TRICKS).join(', '));const room=T0-.62,q=Math.min(Math.abs(k.spin||0)/180,Math.max(0,Math.floor(room*7/PI)+(room>.1?1:0))),f=Math.min(Math.abs(k.flip||0),Math.max(0,Math.floor((T0-.3)*5.4/TAU)));st.k={spin:q*PI*Math.sign(k.spin||1),flip:f*TAU*Math.sign(k.flip||1),grab:k.grab||T0>1.5&&!f}}}
 const k=st.k;if(!k)return;if(k.spin&&Math.abs(P.spin)<Math.abs(k.spin)-.75)K[k.spin>0?'KeyA':'KeyD']=1;if(k.flip&&Math.abs(P.flip)<Math.abs(k.flip)-1)K[k.flip>0?'KeyW':'KeyS']=1;if(k.grab&&P.airT>.3&&P.toGround>.55)K.KeyF=1
}
function pilot(r){
 const p=r.p;r.carve??=p.jump?.3:3.2; // Schanzen gerade anfahren, sonst landet der Fahrer neben der Bahn
 const off=s=>(r.off||0)+Math.min(r.carve,p.w*.55)*Math.sin((s-(r.phase||0))/(r.wave??46)*TAU)*sstep(0,25,s-r.from);let s=r.from;const st={n:0,on:false,k:null};
 const spot=q=>{const f=q/p.ds+(p.i0||0),i=clamp(Math.floor(f),0,p.n-1),k=clamp(f-i,0,1),x=lerp(p.X[i],p.X[i+1],k),z=lerp(p.Z[i],p.Z[i+1],k),dx=p.DX[i],dz=p.DZ[i],o=ZT&&p.diff==='gelb'?Zirbe.lane(q):off(q);return {x:x-dz*o,z:z+dx*o,dx,dz}};
 return {spot,get s(){return s},step(){
  for(let k=0;k<20;k++){const q=pisteAt(p,s+1);if((P.p.x-q.x)*q.dx+(P.p.z-q.z)*q.dz>0)s+=1;else break}
  const v=P.v.length(),a=spot(s+5+v*.62),d=wrapA(Math.atan2(a.x-P.p.x,a.z-P.p.z)-P.yaw-(P.sw&&!gear.board?0:0)),air=P.mode==='air',top=r.top??15;
  for(const k of RKEYS)K[k]=0;stick.on=true;stickSharp=10;stick.x=stick.y=0;
  if(air){stick.on=false;airKeys(r,st)}
  else{st.on=false;stick.x=-clamp(d*2.3,-1,1);if(v>top){K.KeyS=1;stick.y=clamp(.42+(v-top)*.16,.42,.9)}else if(v<Math.min(top-2,9))K.KeyW=1}
 }}
}
function setRider(r){applyGear({...gear,board:r.board??0,poles:r.poles??1});const o=OUTFITS.find(q=>norm(q.name)===norm(r.kit||'Cobalt'));if(o)OUT=o;repaint();showEquipment()}
function drop(r){letGo();const pl=pilot(r),a=pl.spot(r.from),b=pl.spot(r.from+4);teleport(a.x,a.z,Math.atan2(b.x-a.x,b.z-a.z));P.v.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).projectOnPlane(normalAt(a.x,a.z,P.n)).setLength(r.speed??7);waiting=paused=done=false;P.tuck=P.brake=0;P.idleT=1;Object.assign(AN,{cr:.2,crV:0,phi:0,ctr:0,wob:0,land:0});return pl}
// Generalprobe: fährt die Strecke einmal ohne Bild und merkt sich jede 1/60 s. Bei einem Sturz neuer Versuch, etwas ruhiger.
function rehearse(r,steps,R=60){
 const real=crash,log1=[];
 for(let go=0;go<9;go++){
  setRider(r);RS=r.seed=90001+go*77;const pl=drop(r),T0=[];let why='';r.t0=time;r.c0=ST.clock;crash=q=>{why=why||q;real(q)};
  try{for(let i=0;i<steps&&!why;i++){pl.step();time+=1/R;ST.clock+=1000/R;simulate(1/R);T0.push({x:P.p.x,y:P.p.y,z:P.p.z,vx:P.v.x,vy:P.v.y,vz:P.v.z,yaw:P.yaw,mode:P.mode,s:pl.s,pk:i%(R/30)?null:packet()});if(pl.s>r.p.L-8)why='Ziel erreicht'}}
  finally{crash=real;letGo();time=r.t0;ST.clock=r.c0}
  if(!why)return T0;log1.push(why+' bei '+Math.round(pl.s)+' m');
  if(why==='Ziel erreicht'){r.from=Math.max((r.p._start??6)+2,r.from-120);continue}
  r.top=(r.top??15)*.9;r.carve=(r.carve??3.2)*.85;r.phase=(r.phase||0)+13
 }
 throw Error('Fahrer kommt auf '+r.p.name+' nicht sauber durch: '+log1.join(', '))
}
// Erkundung: fährt eine Piste einmal ganz ab und meldet, wo wie weit gesprungen wird und wie lange die Fahrt dauert.
function scout(q,top=15,board=0){
 const p=lookup(q).hit.p;if(!p)throw Error(q+' ist keine Piste');const r={p,from:(p._start??6)+4,top,board},real=crash,t0=time,c0=ST.clock,jumps=[];let why='',J=null,T1=0,vm=0;setRider(r);RS=90001;const pl=drop(r);crash=w=>{why=why||w;real(w)};
 try{for(let i=0;i<60*240&&!why&&pl.s<p.L-12;i++){pl.step();time+=1/60;ST.clock+=1000/60;simulate(1/60);T1+=1/60;vm=Math.max(vm,P.v.length());if(P.mode==='air'){J=J||{bei:Math.round(pl.s),nach:+T1.toFixed(1),t:T1,x:P.p.x,z:P.p.z,hoch:0};J.hoch=Math.max(J.hoch,P.p.y-H0(P.p.x,P.p.z))}else if(J){if(T1-J.t>.35)jumps.push({bei:J.bei,nach:J.nach,sek:+(T1-J.t).toFixed(1),weite:Math.round(Math.hypot(P.p.x-J.x,P.p.z-J.z)),hoch:+J.hoch.toFixed(1)});J=null}}}
 finally{crash=real;letGo();time=t0;ST.clock=c0}
 return {piste:p.name,laenge:Math.round(p.L),sekunden:Math.round(T1),kmh:Math.round(vm*3.6),spruenge:jumps,...(why?{sturz:why+' bei '+Math.round(pl.s)+' m'}:{})}
}
// Kamerastandpunkte rund um den Fahrer: Winkel (0 = vor ihm, 90 = links, 180 = hinter ihm), Abstand, Höhe, Blickvorlauf.
const VIEWS={side:[84,6.3,1.6,1.4],left:[84,6.3,1.6,1.4],right:[-84,6.3,1.6,1.4],behind:[180,8,2.9,4],front:[14,9,2,-1],drone:[168,17,11,5],low:[118,4.6,.75,1.5],quarter:[42,8,2.1,.6],high:[95,15,8,2]};

// ---------- Einstellungen planen ----------
const mist=[];
function sunSide(az){const s=Math.atan2(sunDir.x,-sunDir.z);return Math.cos(az*RAD-s)}
// Anteil der gezeigten Orte in der Sonne (Prozent) zu einer Tageszeit. Nachts und bei Schneefall ohne Bedeutung.
function shine(pts,t){const d=TOD[t],e=d.el*RAD,a=d.az*RAD,dx=Math.cos(e)*Math.sin(a),dy=Math.sin(e),dz=Math.cos(e)*Math.cos(a);let lit=0;for(const [x,z] of pts){const y=H0(x,z)+1.2;let ok=1;for(let s=12;s<3200&&ok;s*=1.12){const X=x+dx*s,Z=z+dz*s;if(Math.abs(X)>WORLD||Math.abs(Z)>WORLD)break;if(H0(X,Z)>y+dy*s)ok=0}lit+=ok}return Math.round(lit/Math.max(1,pts.length)*100)}
function scene0(sh){
 const {type}=sh,along=(p,a,b,n=12)=>[...Array(n).keys()].map(i=>{const q=pisteAt(p,lerp(a,b,i/(n-1)));return [q.x,q.z]});
 const need={follow:'run',run:'run',lift:'lift',fly:'via',orbit:'at',pano:'at'}[type];if(!need)throw Error('Art unbekannt: '+type+'. Es gibt fly, run, lift, follow, orbit, pano');if(sh[need]==null)throw Error('„'+type+'“ braucht „'+need+'“');
 if(type==='follow'||type==='run'){const p=lookup(sh.run).hit.p;if(!p)throw Error(sh.run+' ist keine Piste');const a=sh.from??(p._start??6);return along(p,a,type==='follow'?Math.min(p.L,a+(sh.pre??3)*12+(sh.sec??10)*14):sh.to??p.L-20)}
 if(type==='lift'){const {hit}=lookup(sh.lift);if(!hit.lines)throw Error(sh.lift+' ist kein Lift');const C=lane(hit);return C.filter((_,i)=>i%30===0).map(c=>[c[0],c[2]])}
 if(type==='fly'){const v=sh.via.map(place),o=[];for(let i=1;i<v.length;i++)for(let k=0;k<=6;k++)o.push([lerp(v[i-1].x,v[i].x,k/6),lerp(v[i-1].z,v[i].z,k/6)]);return o}
 const c=place(sh.at);if(type==='pano'||c.size>400)return LANDMARKS().filter((_,i)=>i%5===0);return [...Array(9).keys()].map(i=>[c.x+(i%3-1)*(c.size||8)*1.1,c.z+(Math.floor(i/3)-1)*(c.size||8)*1.1])
}
async function plan(sh,k,total){
 const rep={art:sh.type},sec=sh.sec,ease=sh.ease??[k===0?.9:.25,k===total-1?.9:.25];let A,frames,shot={sh,rep,fov:sh.fov};
 if(sh.type==='fly'||sh.type==='run'||sh.type==='lift'){
  let R,Y,gap=sh.gap,last=null;
  if(sh.type==='fly'){
   const via=sh.via.map(place),h=i=>via[i].h??(Array.isArray(sh.h)?sh.h[Math.min(i,sh.h.length-1)]:sh.h)??(via[i].station||via[i].solid?22:30);last=via.at(-1);
   const pts=via.map((v,i)=>[v.x,v.z,h(i)]);
   // Vor einem Gebäude am Ende anhalten statt hineinzufliegen, am Anfang neben ihm starten.
   const back=(a,b,d)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return l>d*1.5?[lerp(a[0],b[0],d/l),lerp(a[1],b[1],d/l),a[2]]:a};
   if(last.solid||last.station)pts[pts.length-1]=back(pts.at(-1),pts.at(-2),sh.stop??Math.max(last.size+30,pts.at(-1)[2]*1.7));
   if(via[0].solid)pts[0]=back(pts[0],pts[1],via[0].size+12);
   // Ab einer Station: ein Stück dahinter beginnen, dann liegt sie im ersten Bild und die Kamera fliegt über sie hinweg.
   if(via[0].station){const [a,b]=pts,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=sh.back??46;pts.unshift([a[0]-(b[0]-a[0])/l*d,a[1]-(b[1]-a[1])/l*d,a[2]*.8])}
   // Nur zwei Orte: ein leichter Bogen wirkt lebendiger als eine Gerade.
   if(via.length===2){const a=pts.at(-2),b=pts.at(-1),l=Math.hypot(b[0]-a[0],b[1]-a[1]),q=(sh.arc??.09)*l;let best=null;for(const s of [1,-1]){const m=[(a[0]+b[0])/2-(b[1]-a[1])/l*q*s,(a[1]+b[1])/2+(b[0]-a[0])/l*q*s];let c=0;for(let t=.1;t<1;t+=.1){const x=lerp(lerp(a[0],m[0],t),lerp(m[0],b[0],t),t),z=lerp(lerp(a[1],m[1],t),lerp(m[1],b[1],t),t);c+=Math.max(0,H0(x,z)-lerp(H0(a[0],a[1]),H0(b[0],b[1]),t))}if(!best||c<best[0])best=[c,m]}pts.splice(pts.length-1,0,[...best[1],(a[2]+b[2])/2])}
   R=route(pts);Y=altitude(R,2,sh.soft??55);gap=gap??4
  }else if(sh.type==='run'){
   const {hit}=lookup(sh.run),p=hit.p;if(!p)throw Error(sh.run+' ist keine Piste');const s0=sh.from??(p._start??6)+4,s1=sh.to??(p._fin??p.L-20)-4,n=Math.max(4,Math.round(Math.abs(s1-s0)/14)),pts=[];for(let i=0;i<=n;i++){const a=pisteAt(p,lerp(s0,s1,i/n)),o=(sh.off??0);pts.push([a.x-a.dz*o,a.z+a.dx*o,sh.h??8])}
   R=route(pts);
   // Je schneller der Flug, desto weiter die Bögen: enge Kurven der Piste werden dann überflogen statt nachgefahren.
   const fast=sec?R.L/sec:12,wide=clamp(fast*.55,8,14);if(sh.h==null&&fast>12)for(let i=0;i<R.n;i++)R.HH[i]+=Math.min(12,(fast-12)*.4);R.X=gauss(R.X,wide);R.Z=gauss(R.Z,wide);Y=altitude(R,2,sh.soft??26);gap=gap??2.6;rep.piste=p.name
  }else{
   const {hit}=lookup(sh.lift);if(!hit.lines)throw Error(sh.lift+' ist kein Lift');const C=lane(hit,sh.from??'top',sh.to??((sh.from??'top')==='top'?'valley':'top'));
   // Anfang: hinter und über der Station, sie liegt dann im Bild und die Fahrt führt an ihr vorbei. Ende: vor der Station, Blick auf sie.
   const part=sh.part?.map(v=>clamp(v,0,1));if(part){const a=Math.round(part[0]*(C.length-1)),b=Math.round(part[1]*(C.length-1));if(b-a<12)throw Error('„part“ braucht zwei Anteile, zum Beispiel [0.3,0.5]');C.splice(b+1);C.splice(0,a)}
   const [a0,,a2]=C[0],e0=C.at(-1),q0=C[Math.min(12,C.length-1)],l0=Math.hypot(q0[0]-a0,q0[2]-a2)||1,back=part&&part[0]>0?0:sh.back??34,shy=part&&part[1]<1?0:sh.stop??38;last={x:e0[0],z:e0[2],station:shy>0};
   const lead=[];for(let d=back;d>0;d-=2)lead.push([a0-(q0[0]-a0)/l0*d,C[0][1]+10*sstep(-10,back,d),a2-(q0[2]-a2)/l0*d,C[0][3]]);if(back)for(let i=0;i<C.length&&i<14;i++)C[i][1]+=5*(1-sstep(0,14,i));C.unshift(...lead);if(shy){C.length-=Math.min(Math.round(shy/2),C.length>>1);for(let i=0;i<22&&i<C.length;i++)C[C.length-1-i][1]+=4*(1-sstep(0,22,i))}
   const n=C.length,mk=side=>{const o={n,X:F(n),Z:F(n),HH:F(n)},Yc=F(n);for(let i=0;i<n;i++){const L=C[i][3],a=C[Math.max(0,i-1)],b=C[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[2]-a[2])||1;o.X[i]=C[i][0]-(b[2]-a[2])/l*side;o.Z[i]=C[i][2]+(b[0]-a[0])/l*side;Yc[i]=C[i][1]+(sh.up??2.5)}
    const soft=hit.lines.length>1?26:14;o.X=gauss(o.X,soft);o.Z=gauss(o.Z,soft);o.Yc=gauss(Yc,soft);let c=0;for(let i=0;i<n;i+=3){const e=clear(o.X[i],o.Yc[i],o.Z[i],10).d;c+=Math.max(0,8-e)}return [c,o]};
   const d=sh.off??11,both=sh.side==='left'?[mk(d)]:sh.side==='right'?[mk(-d)]:[mk(d),mk(-d)].sort((a,b)=>a[0]-b[0]);R=both[0][1];Y=R.Yc;gap=gap??3.4;rep.lift=hit.name
  }
  let len=0;for(let i=1;i<R.n;i++)len+=Math.hypot(R.X[i]-R.X[i-1],Y[i]-Y[i-1],R.Z[i]-R.Z[i-1]);let mid=0;for(let i=0;i<R.n;i++)mid+=(Y[i]-H0(R.X[i],R.Z[i]))/R.n;
  const v=sh.speed??clamp(7+.42*mid,8,38);frames=Math.round((sec??clamp(len/v,5,sh.type==='lift'?90:60))*FPS);A=timing(R,Y,frames,ease,clamp(2.4*FPS/frames,.12,.42));await dodge(A,gap,rep,{up:sh.type==='run'?.1:.3});rep.strecke=Math.round(len);
  const solid=last&&(last.solid||last.station),look=sh.look??(sh.type==='lift'&&last.station?[{at:0,to:'ahead'},{at:.9,to:[last.x,last.z,7],over:.18}]:solid?[{at:0,to:'ahead'},{at:.62,to:sh.via.at(-1),over:.5}]:'ahead');
  steady(A,gaze(A,look),rep,{max:sh.turnMax??24,sig:sh.type==='run'?.7:.8});shot.ground=mid;shot.reach=Math.max(40,mid*4)
 }else if(sh.type==='orbit'){
  const c=place(sh.at),rr=[].concat(sh.radius??Math.max(38,c.size*1.9)),hh=[].concat(sh.h??Math.max(12,rr[0]*.32)),turn=sh.turn??60;frames=Math.round((sec??clamp(Math.abs(turn)*RAD*rr[0]/8,7,24))*FPS);const up=sh.up??c.h??c.up,aim={x:c.x,y:c.y+up,z:c.z};
  const mk=az=>{const o={X:F(frames),Y:F(frames),Z:F(frames)};let s=0,U=F(frames);for(let i=0;i<frames;i++){const t=i/(frames-1),r=clamp(2.6*FPS/frames,.16,.48);s+=lerp(1-ease[0],1,sstep(0,r,t))*lerp(1-ease[1],1,sstep(0,r,1-t))+.01;U[i]=s}
   for(let i=0;i<frames;i++){const t=(U[i]-U[0])/(U[frames-1]-U[0]),a=(az+turn*(t-.5))*RAD,r=lerp(rr[0],rr.at(-1),t);o.X[i]=c.x+Math.sin(a)*r;o.Z[i]=c.z-Math.cos(a)*r;o.Y[i]=c.y+lerp(hh[0],hh.at(-1),t)}
   // Über Kuppen hinwegheben, weich.
   const N=F(frames);for(let i=0;i<frames;i++)N[i]=Math.max(0,H0(clamp(o.X[i],-WORLD,WORLD),clamp(o.Z[i],-WORLD,WORLD))+Math.min(hh[0],9)-o.Y[i]);const G=gauss(N,frames*.12);let m=0;for(let i=0;i<frames;i++)m=Math.max(m,N[i]-G[i]);for(let i=0;i<frames;i++)o.Y[i]+=G[i]+m*(G[i]>.01||m>.01?1:0);o.lift=m+Math.max(...G);return o};
  let az=sh.az;
  if(az==null){let top=null;for(let a=0;a<360;a+=20){const o=mk(a);let s=0;for(let q=0;q<=6;q++){const i=Math.round(q/6*(frames-1));s+=sight({x:o.X[i],y:o.Y[i],z:o.Z[i]},aim,Math.max(4,c.size*.8))}
     // Licht von schräg vorn auf das Motiv, möglichst wenig Umweg nach oben, freie Sicht zuerst.
     let sc=s/7*3+.6*(1-Math.abs(sunSide(a)-.45))-o.lift*.02;
     // Beim ganzen Gebiet zählt, wie viele Pisten und Lifte man von dort wirklich sieht.
     if(rr[0]>500){const i=frames>>1,e={x:o.X[i],y:o.Y[i],z:o.Z[i]},M=LANDMARKS().filter((_,j)=>j%4===0);let v=0;for(const [x,z] of M)v+=sight(e,{x,y:H0(x,z)+5,z},14)>=1;sc+=4*v/M.length}if(!top||sc>top[0])top=[sc,a]}az=top[1]}
  rep.richtung=az;rep.ort=c.name;A=mk(az);await dodge(A,sh.gap??3.5,rep,{up:.35});steady(A,gaze(A,[{at:0,to:[c.x,c.z,up]}]),rep,{max:sh.turnMax??30,sig:.35,bank:0});
  let free=0;for(let q=0;q<=10;q++){const i=Math.round(q/10*(frames-1));free+=sight({x:A.X[i],y:A.Y[i],z:A.Z[i]},aim,Math.max(4,c.size*.8))>.97}rep.sicht=Math.round(free/11*100);shot.ground=hh[0];shot.reach=Math.min(...rr)
 }else if(sh.type==='pano'){
  const c=place(sh.at),h=sh.h??c.h??18,turn=sh.turn??55;frames=Math.round((sec??14)*FPS);A={X:F(frames),Y:F(frames),Z:F(frames)};let y0=-1e9;for(let r=0;r<=14;r+=7)for(let a=0;a<6;a++)y0=Math.max(y0,H0(c.x+Math.sin(a)*r,c.z+Math.cos(a)*r));
  // Ein Schwenk auf der Stelle wirkt leblos: Die Kamera zieht dabei ganz langsam zur Seite.
  let to=sh.to;if(typeof to==='string'){const q=place(to);to=Math.atan2(q.x-c.x,-(q.z-c.z))/RAD}if(to==null){const eye={x:c.x,y:y0+h,z:c.z},seen=LANDMARKS().map(([x,z])=>[Math.atan2(x-c.x,-(z-c.z))/RAD,sight(eye,{x,y:H0(x,z)+6,z},12)>=1?1:0,Math.hypot(x-c.x,z-c.z)]).filter(q=>q[1]&&q[2]>60);let top=null;for(let a=0;a<360;a+=10){let v=0;for(const [az,,d] of seen)if(Math.abs(wrapA((az-a)*RAD))<(turn/2+22)*RAD)v+=clamp(700/d,.25,1);v+=seen.length*.12*(1-Math.abs(sunSide(a+180)-.35));if(!top||v>top[0])top=[v,a]}to=top[1];rep.sichtbar=seen.length}
  const t0=(to-turn/2)*RAD,drift=sh.drift??Math.min(26,6+h*.4),mx=Math.cos(to*RAD),mz=Math.sin(to*RAD);let s=0;const U=F(frames);for(let i=0;i<frames;i++){const t=i/(frames-1);s+=sstep(0,.2,t)*sstep(0,.2,1-t)+.02;U[i]=s}
  const G={DX:F(frames),DY:F(frames),DZ:F(frames)},tilt=(sh.tilt??-7)*RAD;for(let i=0;i<frames;i++){const t=(U[i]-U[0])/(U[frames-1]-U[0]),a=t0+turn*RAD*t;A.X[i]=c.x+mx*drift*(t-.5);A.Z[i]=c.z+mz*drift*(t-.5);A.Y[i]=y0+h+(sh.rise??h*.12)*t;G.DX[i]=Math.sin(a)*Math.cos(tilt);G.DY[i]=Math.sin(tilt);G.DZ[i]=-Math.cos(a)*Math.cos(tilt)}
  await dodge(A,sh.gap??4,rep,{up:.8});steady(A,G,rep,{max:20,sig:.4,bank:0});rep.richtung=to;rep.ort=c.name;shot.ground=h;shot.reach=sh.reach??900
 }else if(sh.type==='follow'){
  const {hit}=lookup(sh.run),p=hit.p;if(!p)throw Error(sh.run+' ist keine Piste');frames=Math.round((sec??10)*FPS);const R=sh.slow?240:60,per=R/FPS;let pre=Math.round((sh.pre??3)*60)*R/60;const s0=sh.from??(p._start??6)+10,ride=(o,i)=>({p,from:s0,board:0,kit:['Cobalt','Ember','Moss','Glacier'][i%4],top:15,...o});
  const lead=ride({board:sh.board??0,kit:sh.kit||'Cobalt',top:sh.top??15,carve:sh.carve,wave:sh.wave,trick:sh.trick},0);
  shot.rider=lead;shot.R=R;const TR=shot.track=rehearse(lead,sh.jump?(sh.within??15)*R:pre+frames*per+R/30,R);
  // Zeitlupe: In jedem längeren Flug läuft die Zeit langsamer, mit weichem Übergang kurz nach dem Absprung und vor der Landung.
  const pace=F(TR.length).fill(1);if(sh.slow)for(let i=0;i<TR.length;i++)if(TR[i].mode==='air'){let e=i;while(e<TR.length&&TR[e].mode==='air')e++;if(e-i>R*.55)for(let k=i+Math.round(R*.1);k<e-R*.16;k++)pace[k]=sh.slow;i=e}
  const PC=sh.slow?gauss(pace,R*.07):pace;
  // jump: der wievielte Sprung ab „from“. Schnitt kurz vor dem Absprung (lead) bis kurz nach der Landung (tail).
  if(sh.jump){const J=[];for(let i=1;i<TR.length;i++)if(TR[i].mode==='air'&&TR[i-1].mode!=='air'){let e=i;while(e<TR.length&&TR[e].mode==='air')e++;if(e-i>R*.55&&e<TR.length)J.push([i,e]);i=e}const j=J[sh.jump-1];if(!j)throw Error('Sprung '+sh.jump+' nicht gefunden, ab '+Math.round(s0)+' m gibt es '+J.length);
   pre=Math.max(R/60,Math.round((j[0]-(sh.lead??.8)*R)/(R/60))*R/60);const end=Math.min(TR.length-2,j[1]+(sh.tail??.6)*R);let n=0;for(let at=pre;at<end;n++)at+=Math.max(1,PC[Math.round(at)]*per);frames=n;rep.flug=+((j[1]-j[0])/R).toFixed(1)}
  shot.pre=pre;const S=shot.S=new Int32Array(frames);let at=pre;for(let i=0;i<frames;i++){S[i]=Math.round(at);at+=Math.max(1,PC[Math.min(TR.length-1,Math.round(at))]*per)}
  shot.mates=(sh.riders||[]).slice(0,5).map((o,i)=>{const q=ride({off:(i%2?-1:1)*Math.min(4,p.w*.4),...o,top:lead.top*(o.top?o.top/15:1)},i+1);q.from=Math.max((p._start??6)+2,s0+(o.gap??(/behind|drone/.test(Array.isArray(sh.view)?sh.view[0].view:sh.view||'side')?1:-1)*(i%2?10:17)*(1+(i>>1)*.8)));return {r:q,track:rehearse(q,pre+frames*per+R/30,R)}});
  const Q=[...S].map(i=>TR[i]),pull=(k,sig=0)=>{const i0=sig?Math.max(0,pre-R):0,a=gauss(F(TR.length-i0).map((_,i)=>TR[i+i0][k]),sig*R),o=F(frames);for(let i=0;i<frames;i++)o[i]=a[S[i]-i0];return o},X=pull('x'),Yr=pull('y'),Z=pull('z'),sx=pull('x',.45),sz=pull('z',.45),sy=pull('y',.4),hx=pull('vx',1.1),hz=pull('vz',1.1);
  const keys=(Array.isArray(sh.view)?sh.view:[{at:0,view:sh.view||'side'}]).map(k=>{const v=VIEWS[k.view];if(!v)throw Error('Blickwinkel unbekannt: '+k.view+'. Es gibt '+Object.keys(VIEWS).join(', '));return {at:k.at??0,over:k.over??.35,v:[k.angle??v[0],k.dist??sh.dist??v[1],k.h??sh.h??v[2],k.lead??v[3]*(H>W?1-.8*Math.abs(Math.sin((k.angle??v[0])*RAD)):1)],free:!['left','right'].includes(k.view)&&k.angle==null}});
  const mk=sg=>{const o={X:F(frames),Y:F(frames),Z:F(frames)},AX=F(frames),AY=F(frames),AZ=F(frames);for(let i=0;i<frames;i++){const u=i/(frames-1);let v=[...keys[0].v];if(keys[0].free)v[0]*=sg;for(let k=1;k<keys.length;k++){const w=keys[k].over,m=sstep(keys[k].at-w/2,keys[k].at+w/2,u),b=[...keys[k].v];if(keys[k].free)b[0]*=sg;if(b[0]-v[0]>180)b[0]-=360;if(v[0]-b[0]>180)b[0]+=360;v=v.map((q,j)=>lerp(q,b[j],m))}
    const l=Math.hypot(hx[i],hz[i])||1,fx=hx[i]/l,fz=hz[i]/l,a=v[0]*RAD,dx=fx*Math.cos(a)+fz*Math.sin(a),dz=fz*Math.cos(a)-fx*Math.sin(a);
    // Hinter oder vor dem Fahrer zählt die Neigung des Hangs mit, sonst taucht die Kamera im Steilen unter.
    const cx=sx[i]+dx*v[1],cz=sz[i]+dz*v[1],g=H0(cx,cz);o.X[i]=cx;o.Z[i]=cz;o.Y[i]=Math.max(lerp(sy[i],Math.max(g,sy[i]-3),Math.abs(Math.cos(a))*.85)+v[2],g+Math.min(v[2],1.1));AX[i]=lerp(X[i],sx[i],.6)+fx*v[3];AY[i]=lerp(Yr[i],sy[i],.6)+.95;AZ[i]=lerp(Z[i],sz[i],.6)+fz*v[3]}
   const sm=sh.slow?.35:1;o.Y=gauss(o.Y,FPS*.45*sm);o.X=gauss(o.X,FPS*.25*sm);o.Z=gauss(o.Z,FPS*.25*sm);o.aim=[AX,AY,AZ];
   let c=0;for(let i=0;i<frames;i+=Math.round(FPS/5)){const e={x:o.X[i],y:o.Y[i],z:o.Z[i]},h={x:X[i],y:Yr[i]+1,z:Z[i]};c+=1-sight(e,h,1.2)+Math.max(0,1.2-clear(e.x,e.y,e.z,4).d)*.6;const az=Math.atan2(e.x-h.x,-(e.z-h.z))/RAD;c-=.12*sunSide(az)}o.cost=c;return o};
  // Feste Kamera am Rand (stand: Meter auf der Piste): schwenkt mit und zoomt so, dass der Fahrer immer gleich groß bleibt.
  if(sh.stand!=null){const tries=sh.off!=null?[[sh.off,sh.h??2.4]]:[1,-1].flatMap(sg=>[5,11,18].flatMap(e=>[2.4,5.5].map(h=>[sg*(p.w+e),sh.h??h]))),o=tries.map(([d,h])=>{const q=pisteAt(p,sh.stand),x=q.x-q.dz*d,z=q.z+q.dx*d,y=H0(x,z)+h,o={X:F(frames).fill(x),Y:F(frames).fill(y),Z:F(frames).fill(z)};let c=Math.abs(d)*.02+h*.05+Math.max(0,3-clear(x,y,z,4).d);for(let i=0;i<frames;i+=6)c+=(1-sight({x,y,z},{x:X[i],y:Yr[i]+1,z:Z[i]},1.2))*2;
   // Schilder und Netze haben keine Hitbox: dafür das echte Bild rundum, aus Richtung jedes zehnten Fahrerbilds.
   lodAt(tv4.set(x,y,z));probe(x,y,z);for(let i=0;i<frames;i+=10){const vx=X[i]-x,vy=Yr[i]+1-y,vz=Z[i]-z,l=Math.hypot(vx,vy,vz);let hid=0;for(let q=0;q<pb.length;q+=4)if(pb[q+3]>.5){const e=Math.hypot(pb[q],pb[q+1],pb[q+2]);if(e<l-1.5&&(pb[q]*vx+pb[q+1]*vy+pb[q+2]*vz)/(e*l)>.9985){hid=1;break}}c+=hid}
   o.cost=c;o.aim=[gauss(X,FPS*.12),gauss(Yr,FPS*.12).map(v=>v+1),gauss(Z,FPS*.12)];return o}).sort((a,b)=>a.cost-b.cost)[0];A=o;
   const fv=F(frames);for(let i=0;i<frames;i++)fv[i]=clamp(2*Math.atan((sh.size??(H>W?4.6:5.5))/Math.max(4,Math.hypot(X[i]-A.X[0],Yr[i]-A.Y[0],Z[i]-A.Z[0])))/RAD,H>W?4.5:9,58);shot.fovs=gauss(fv,FPS*.35)}
  else A=[1,-1].map(mk).sort((a,b)=>a.cost-b.cost)[0];const aim=A.aim;await dodge(A,sh.gap??1.3,rep,{up:.45});
  const G={DX:F(frames),DY:F(frames),DZ:F(frames)};for(let i=0;i<frames;i++){G.DX[i]=aim[0][i]-A.X[i];G.DY[i]=aim[1][i]-A.Y[i];G.DZ[i]=aim[2][i]-A.Z[i]}// So ruhig wie möglich, aber der Fahrer bleibt im Bild: Reicht das Tempo des Schwenks nicht, darf er schneller werden.
  let free,m,edge;const room=Math.min(26,Math.atan(Math.tan(22*RAD)*(H>W?.9:W/H))/RAD*.62);
  for(const max of sh.stand!=null?[sh.turnMax??120]:[sh.turnMax??55,90,140,220]){steady(A,G,rep,sh.stand!=null?{max,sig:.1,bank:0}:{max,sig:max>55?.1:.16,bank:.12});
  free=m=edge=0;for(let i=0;i<frames;i+=Math.round(FPS/12)){const e={x:A.X[i],y:A.Y[i],z:A.Z[i]};free+=sight(e,{x:X[i],y:Yr[i]+1,z:Z[i]},1)>.98;m++;const dx=X[i]-e.x,dy=Yr[i]+1-e.y,dz=Z[i]-e.z,a=Math.abs(wrapA(Math.atan2(dx,dz)-A.yaw[i])),b=Math.abs(Math.atan2(dy,Math.hypot(dx,dz))-A.pitch[i]);edge=Math.max(edge,a/RAD,b/RAD)}if(edge<room)break}
  // Kommt ein Mitfahrer dem Objektiv zu nah?
  let close=99;for(const mt of shot.mates)for(let i=0;i<frames;i+=6){const q=mt.track[S[i]];if(q)close=Math.min(close,Math.hypot(q.x-A.X[i],q.y+1-A.Y[i],q.z-A.Z[i]))}if(shot.mates.length)rep.mitfahrer=+close.toFixed(1);
  Object.assign(rep,{piste:p.name,sicht:Math.round(free/m*100),versatz:Math.round(edge),kmh:Math.round(Math.max(...Q.map(q=>Math.hypot(q.vx,q.vy,q.vz)))*3.6),luft:+(Q.filter(q=>q.mode==='air').length/FPS).toFixed(1)});shot.ground=4;shot.tight=1;shot.reach=50;if(sh.slow)rep.zeitlupe=sh.slow;const air0=Q.findIndex(q=>q.mode==='air');if(air0>=0)rep.absprung=+(air0/FPS).toFixed(1)
 }else throw Error('Art der Einstellung unbekannt: '+sh.type+'. Es gibt fly, run, lift, follow, orbit, pano');
 measure(A,rep);rep.sek=+(frames/FPS).toFixed(1);await clutter(A,rep,shot);
 // Aus großer Entfernung dünnt der Dunst aus, sonst verschwindet das Gebiet im Weiß.
 shot.haze=sh.haze??clamp(420/shot.reach,.3,1);const far=Math.max(1,shot.reach/60);
 // Hinweise für die nächste Runde: Was ein Kameramann noch einmal drehen würde.
 const rat=[],T9=rep.tempo[1];if(sh.type!=='follow'&&T9>Math.max(16,8+shot.ground*1.1))rat.push('zu schnell für die Höhe, besser '+Math.ceil(rep.sek*T9/Math.max(16,8+shot.ground*1.1))+' s oder kürzere Strecke');if(rep.ruck>(sh.slow?110:shot.tight?26:11*far))rat.push('unruhig, mehr Zeit oder weniger Kurven');if(rep.drehung>(shot.fovs?125:shot.tight?60:30))rat.push('dreht zu schnell');if(rep.abstand<(shot.tight?.8:1.8))rat.push('sehr nah an einem Hindernis bei '+rep.engste+' s');if(rep.sicht!=null&&rep.sicht<85)rat.push('Motiv zeitweise verdeckt');if(rep.mitfahrer<3.4)rat.push('Mitfahrer dicht vor der Kamera, „gap“ oder „off“ ändern');if(rep.versatz>(H>W?19:28))rat.push('Fahrer weit am Bildrand');if(rep.vorn>(shot.tight?14:22))rat.push('etwas steht groß im Vordergrund bei '+rep.vornBei+' s');if(rat.length)rep.rat=rat;return Object.assign(shot,{A,frames})
}
// Wie viel vom Bild verdeckt etwas ganz Nahes (Dach, Ast, Mast)? Anteil in Prozent an der schlimmsten Stelle, Boden zählt nicht.
async function clutter(A,rep,shot){
 const n=A.X.length,near=shot.tight?3.2:clamp(shot.reach*.14,7,16);rep.vorn=0;
 for(let i=0;i<n;i+=Math.max(6,Math.round(FPS*.4))){const x=A.X[i],y=A.Y[i],z=A.Z[i];lodAt(tv4.set(x,y,z));probe(x,y,z);const c=Math.cos(A.pitch[i]),vx=Math.sin(A.yaw[i])*c,vy=Math.sin(A.pitch[i]),vz=Math.cos(A.yaw[i])*c;let all=0,bad=0;
  for(let q=0;q<pb.length;q+=4){const f=FACE[Math.floor(q/4%(PQ*6)/PQ)];if(f[0]*vx+f[1]*vy+f[2]*vz<.05)continue;if(pb[q+3]<.5)continue;const d=Math.hypot(pb[q],pb[q+1],pb[q+2]);if((pb[q]*vx+pb[q+1]*vy+pb[q+2]*vz)/d<.84)continue;all++;if(d<near&&y+pb[q+1]>H0(x+pb[q],z+pb[q+2])+.6)bad++}
  const all0=PQ*PQ*.5,v=Math.round(bad/Math.max(all,all0)*100);if(v>rep.vorn){rep.vorn=v;rep.vornBei=+(i/FPS).toFixed(1)}if(i%5===0)await sleep()}
 if(!rep.vorn)delete rep.vornBei
}
let LM=null;const LANDMARKS=()=>LM||(LM=PISTES.flatMap(p=>[.2,.5,.8].map(f=>{const a=pisteAt(p,p.L*f);return [a.x,a.z]})).concat(LIFTDATA.map(l=>[l.bx,l.bz]),[[0,880]]));

// ---------- Ein Bild ----------
function hideAll(){rig.visible=false;footprint.visible=false}
const LV=new V3(),LU=new V3(),LS=new V3();
function snap(p,half,res,out){LS.set(0,1,0).cross(sunDir).normalize();LU.crossVectors(sunDir,LS);const c=2*half/res;out.copy(p);for(const a of [LS,LU]){const v=p.dot(a);out.addScaledVector(a,Math.round(v/c)*c-v)}return out}
function lights(focus,half){
 const s=sun.shadow.camera,m=sun.shadow.mapSize.x;if(s.right!==half){s.left=s.bottom=-half;s.right=s.top=half;s.far=1400;s.updateProjectionMatrix();sun.shadow.normalBias=Math.max(.03,4*half/m)}
 snap(focus,half,m,LV);sun.target.position.copy(LV);sun.position.copy(LV).addScaledVector(sunDir,600);sun.updateMatrixWorld();sun.target.updateMatrixWorld();
 Look.wideShadow(focus);const FAR=ST.far;
 if(FAR){const R=640,q=FAR.shadow.camera,k=FAR.shadow.mapSize.x;if(q.right!==R){q.left=q.bottom=-R;q.right=q.top=R;q.far=3600;q.updateProjectionMatrix();FAR.shadow.normalBias=.45}snap(focus,R,k,LV);FAR.target.position.copy(LV);FAR.position.copy(LV).addScaledVector(sunDir,1700);FAR.updateMatrixWorld();FAR.target.updateMatrixWorld();FAR.shadow.needsUpdate=true}
}
const fovOf=(f,i,n)=>{const v=Array.isArray(f)?lerp(f[0],f.at(-1),sstep(0,1,i/(n-1))):f??44,diag=Math.tan(v*RAD/2)*Math.hypot(1,16/9);return 2*Math.atan(diag/Math.hypot(1,W/H)*(H>W?.82:1))/RAD};
function aimCam(shot,i){
 const A=shot.A;cam.position.set(A.X[i],A.Y[i],A.Z[i]);cam.up.set(0,1,0);cam.quaternion.setFromEuler(te.set(A.pitch[i],A.yaw[i]+PI,-A.roll[i],'YXZ'));cam.fov=fovOf(shot.fovs?shot.fovs[i]:shot.fov,i,shot.frames);cam.zoom=1;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);partU.uScale.value=H*.5/Math.tan(cam.fov*RAD/2)
}
// Welt um dt weiter. Der Fahrer wiederholt genau die Fahrt aus der Generalprobe (Schritte „step“ bis „last“ zu 1/R s).
function live(dt,shot,step,last){
 const T0=shot&&shot.track,n=T0?last-step+1:Math.max(1,Math.round(dt*60));if(T0)dt=n/shot.R;
 for(let k=0;k<n;k++){const h=dt/n;time+=h;ST.clock+=h*1000;
  if(T0&&step+k<T0.length){const q=T0[step+k];shot.pl.step();simulate(h);if(P.mode==='crash'){shot.bad='Sturz bei der Aufnahme';P.mode='ski'}
   shot.off=Math.max(shot.off||0,Math.hypot(P.p.x-q.x,P.p.y-q.y,P.p.z-q.z));P.p.set(q.x,q.y,q.z);P.v.set(q.vx,q.vy,q.vz);P.yaw=q.yaw}
  if(shot)for(const m of shot.mates||[]){const q=m.track[step+k];if(q&&q.pk)acceptPeer(m.id,{s:q.pk,n:m.name,t:Math.round(ST.clock),u:m.id},ST.clock,'9:'+m.id)}
 }
 letGo();updateChairs(LiftClock.frame(dt));liftLights(time,dt);Apres.smoke();if(ZT)Zirbe.live(dt);updateParticles(dt);updateWeather(dt);updateSnowfall(dt);Firs.wind(dt);trkFrame(dt);
 if(T0){placeRig(dt);poseSkier(dt);rig.visible=true;showEquipment();SK.head.children.forEach(c=>{if(c.isMesh)c.visible=kitOn(c)});rig.updateMatrixWorld(true);contactShade();if(shot.mates?.length){liveFrame(ST.clock,dt);for(const p of peers.values())if(p.model)p.model.marker.visible=false}}else hideAll();
 Powder.pitFrame()
}
const FV=new V3();
function draw(shot,i){
 aimCam(shot,i);const p=cam.position;sky.position.copy(p);refreshMarkers(p);lodAt(p);
 const half=shot.tight?40:clamp(34+shot.ground*1.25,44,170);cam.getWorldDirection(FV);const l=Math.hypot(FV.x,FV.z)||1,q=shot.track?null:half*.72;
 if(shot.track)FV.copy(P.p);else{FV.set(p.x+FV.x/l*q,0,p.z+FV.z/l*q);FV.y=H0(FV.x,FV.z)}
 lights(FV,half);globalThis.FILMHAZE=shot.haze;const fog=scene.fog.density;scene.fog.density*=shot.haze;try{Look.frame(drawWorld)}finally{scene.fog.density=fog}
}
function begin(shot){
 for(const id of [...peers.keys()])removePeer(id,peers.get(id));clearTracks(shot);aimCam(shot,0);camSnap=true;
 if(shot.track){setRider(shot.rider);RS=shot.rider.seed;shot.pl=drop(shot.rider);(shot.mates||[]).forEach((m,i)=>{m.id='film'+i+'000000';m.name='Rider'+i});const c=shot.R/60;for(let i=0;i<shot.pre;i+=c)live(0,shot,i,i+c-1)}
 else{teleport(cam.position.x,cam.position.z,0);hideAll();for(let i=0;i<40;i++)live(1/30)}
 aimCam(shot,0)
}
function clearTracks(){trackReset('me')}

// ---------- MP4 ----------
const u8=(...a)=>new Uint8Array(a),be=(v,n=4)=>{const o=new Uint8Array(n);for(let i=n-1;i>=0;i--){o[i]=v%256;v=Math.floor(v/256)}return o},txt=s=>new TextEncoder().encode(s),cat=(...p)=>{p=p.flat(9);const o=new Uint8Array(p.reduce((a,b)=>a+b.length,0));let k=0;for(const b of p){o.set(b,k);k+=b.length}return o},box=(t,...p)=>{const b=cat(...p);return cat(be(b.length+8),txt(t),b)},full=(t,v,f,...p)=>box(t,u8(v),be(f,3),...p);
// Der Encoder schreibt immer vollen Wertebereich in die Datei. Die Bilder kommen schon mit 16 bis 235 an (siehe push), hier
// werden nur die Angaben im Kopf (SPS) angepasst: normaler Bereich, BT.709 und eine ehrliche Stufe für Größe und Bildrate.
function tagSPS(sps,level){
 const raw=[];for(let i=0;i<sps.length;i++){if(i>1&&sps[i]===3&&!sps[i-1]&&!sps[i-2])continue;raw.push(sps[i])}raw[3]=level;
 const bits=raw.flatMap(b=>[7,6,5,4,3,2,1,0].map(k=>b>>k&1));let p=8;const u=n=>{let v=0;while(n--)v=v*2+bits[p++];return v},ue=()=>{let z=0;while(!bits[p++])if(++z>32)throw Error('SPS');return 2**z-1+u(z)},set=(n,v)=>{for(let k=n-1;k>=0;k--)bits[p++]=v>>k&1};
 const prof=u(8);u(16);ue();if([100,110,122,244].includes(prof)){if(ue()===3)u(1);ue();ue();u(1);if(u(1))throw Error('SPS Skalierung')}ue();const poc=ue();if(poc===0)ue();else if(poc===1)throw Error('SPS POC');ue();u(1);ue();ue();if(!u(1))u(1);u(1);if(u(1))for(let i=0;i<4;i++)ue();
 if(!u(1))throw Error('SPS ohne VUI');if(u(1)&&u(8)===255)u(32);if(u(1))u(1);if(!u(1))throw Error('SPS ohne Farbangabe');u(3);set(1,0);if(u(1)){set(8,1);set(8,1);set(8,1)}
 const out=[];let z=0;for(let i=0;i<bits.length;i+=8){const b=bits.slice(i,i+8).reduce((a,v)=>a*2+v,0);if(z>=2&&b<=3){out.push(3);z=0}out.push(b);z=b?0:z+1}return new Uint8Array(out)
}
function standard(cfg){
 const d=new Uint8Array(cfg.description),n=d[6]<<8|d[7],rate=Math.ceil(W/16)*Math.ceil(H/16)*FPS,level=rate<=245760?40:rate<=522240?42:rate<=983040?51:52,s=tagSPS(d.slice(8,8+n),level),o=new Uint8Array(d.length-n+s.length);o.set(d.slice(0,6));o[3]=level;o[6]=s.length>>8;o[7]=s.length&255;o.set(s,8);o.set(d.slice(8+n),8+s.length);
 return {...cfg,description:o,colorSpace:{fullRange:false,matrix:'bt709',primaries:'bt709',transfer:'bt709'}}
}
function mp4(C,cfg,fps){
 const scale=fps*1000,dt=1000,n=C.length,dur=n*dt,mat=cat([65536,0,0,0,65536,0,0,0,1073741824].map(v=>be(v))),cs=cfg.colorSpace||{},id={bt709:1,'iec61966-2-1':13,smpte170m:6,bt470bg:5,rgb:0},col=k=>be(id[cs[k]]??1,2);
 const desc=new Uint8Array(cfg.description),avc1=box('avc1',new Uint8Array(6),be(1,2),new Uint8Array(16),be(W,2),be(H,2),be(0x480000),be(0x480000),be(0),be(1,2),new Uint8Array(32),be(24,2),be(65535,2),box('avcC',desc),box('colr',txt('nclx'),col('primaries'),col('transfer'),col('matrix'),u8(cs.fullRange?128:0)));
 const ftyp=box('ftyp',txt('isom'),be(512),txt('isomiso2avc1mp41')),sizes=C.map(c=>c.data.length),keys=C.flatMap((c,i)=>c.key?[i+1]:[]);
 const build=off=>box('moov',full('mvhd',0,0,be(0),be(0),be(scale),be(dur),be(65536),be(256,2),new Uint8Array(10),mat,new Uint8Array(24),be(2)),box('trak',full('tkhd',0,3,be(0),be(0),be(1),be(0),be(dur),new Uint8Array(16),mat,be(W*65536),be(H*65536)),
  box('mdia',full('mdhd',0,0,be(0),be(0),be(scale),be(dur),be(0x55c4,2),be(0,2)),full('hdlr',0,0,be(0),txt('vide'),new Uint8Array(12),txt('Video\0')),box('minf',full('vmhd',0,1,new Uint8Array(8)),box('dinf',full('dref',0,0,be(1),full('url ',0,1))),
   box('stbl',full('stsd',0,0,be(1),avc1),full('stts',0,0,be(1),be(n),be(dt)),full('stss',0,0,be(keys.length),...keys.map(k=>be(k))),full('stsc',0,0,be(1),be(1),be(n),be(1)),full('stsz',0,0,be(0),be(n),...sizes.map(s=>be(s))),full('stco',0,0,be(1),be(off)))))));
 const head=ftyp.length+build(0).length,len=sizes.reduce((a,b)=>a+b,0);if(len>4e9)throw Error('Film zu groß');
 return new Blob([ftyp,build(head+8),be(len+8),txt('mdat'),...C.map(c=>c.data)],{type:'video/mp4'})
}

// ---------- Drehen ----------
const FORMATS={youtube:[1920,1080],'4k':[3840,2160],'1440p':[2560,1440],tiktok:[1080,1920],reels:[1080,1920],shorts:[1080,1920],instagram:[1080,1350],quadrat:[1080,1080],square:[1080,1080]};
const TIMES={tag:0,day:0,sonne:0,gold:1,golden:1,abendsonne:1,nacht:2,night:2,mond:2,abendrot:3,sunset:3,sonnenuntergang:3},WET={klar:0,clear:0,schnee:1,schneefall:1,snow:1,sturm:2,storm:2,nebel:3,fog:3};
function sizeOf(o){const f=Array.isArray(o.format)?o.format:FORMATS[norm(o.format||'youtube')];if(!f)throw Error('Format unbekannt: '+o.format+'. Es gibt '+Object.keys(FORMATS).join(', '));return f}
function air(o,sh){const t=sh.tod??o.tod??'gold',w=sh.weather??o.weather??'klar',T1=t==='auto'?0:TIMES[norm(t)],W1=WET[norm(w)];if(T1==null)throw Error('Tageszeit unbekannt: '+t);if(W1==null)throw Error('Wetter unbekannt: '+w);if(tod!==T1){tod=T1;applyTOD()}if(weather!==W1){setWeather(W1);for(let i=0;i<120;i++)updateWeather(.08)}}
async function prepare(o){await enter();const [w,h]=sizeOf(o);FPS=o.fps===30?30:60;
 if(innerWidth!==w||innerHeight!==h)throw Error('Fenstergröße passt nicht: '+innerWidth+'×'+innerHeight);
 format(w,h,o.sharp??(w*h>4e6?1:w*h>3e6?1.25:1.6));const shots=[];
 // Ohne Vorgabe: goldenes Abendlicht, außer die gezeigten Hänge liegen dann im Schatten und mittags nicht.
 const spots=o.shots.map((sh,k)=>{try{return scene0(sh)}catch(e){throw Error('Einstellung '+(k+1)+': '+e.message)}});if((o.tod??'auto')==='auto'){const all=spots.flat(),g=shine(all,1),d=shine(all,0);o.tod=g>=45||g>=d*.75?'gold':'tag';log('Licht: Abend '+g+' %, Tag '+d+' % in der Sonne, genommen: '+o.tod)}for(let k=0;k<o.shots.length;k++){const t=realNow();air(o,o.shots[k]);let s;try{s=await plan(o.shots[k],k,o.shots.length)}catch(e){throw Error('Einstellung '+(k+1)+': '+e.message)}s.rep.plan=+((realNow()-t)/1000).toFixed(1);if(tod!==2&&!snowing){s.rep.sonne=shine(spots[k],tod);const q=tod===0?1:0,b=shine(spots[k],q);if(s.rep.sonne<40&&b>s.rep.sonne+25)(s.rep.rat=s.rep.rat||[]).push('liegt im Schatten, mit tod „'+(q?'gold':'tag')+'“ '+b+' % Sonne')}shots.push(s);log('geplant',k+1,JSON.stringify(s.rep));await sleep()}ST.last=shots;return shots}
const out={c:null,x:null,s:null,sx:null};
function canvases(){if(!out.c||out.c.width!==W||out.c.height!==H){out.c=new OffscreenCanvas(W,H);out.x=out.c.getContext('2d',{alpha:false});out.v=new OffscreenCanvas(W,H);out.vx=out.v.getContext('2d',{alpha:false});out.s=new OffscreenCanvas(48,27);out.sx=out.s.getContext('2d',{willReadFrequently:true})}out.x.imageSmoothingEnabled=true;out.x.imageSmoothingQuality='high'}
// Kontaktbogen: Einzelbilder mit Zeit, dazu die Karte mit dem Weg der Kamera.
function sheetMaker(cells,shots,cols){const tall=H>W,tw=tall?300:560,th=Math.round(tw*H/W),c=new OffscreenCanvas(tw*cols,th*Math.ceil((cells+1)/cols)),x=c.getContext('2d');let i=0;x.fillStyle='#111';x.fillRect(0,0,c.width,c.height);
 const cell=()=>[i%cols*tw,Math.floor(i++/cols)*th],tag=(X,Y,t)=>{x.font='bold 17px sans-serif';x.fillStyle='#000a';x.fillRect(X,Y,x.measureText(t).width+14,25);x.fillStyle='#fff';x.fillText(t,X+7,Y+18)};
 return {add(src,t){const [X,Y]=cell();x.imageSmoothingQuality='high';x.drawImage(src,X,Y,tw,th);tag(X,Y,t)},async done(){const [X,Y]=cell();let a=1e9,b=-1e9,e=1e9,f=-1e9;for(const s of shots)for(let j=0;j<s.frames;j+=20){const [u,v]=mp(s.A.X[j],s.A.Z[j]);a=Math.min(a,u);b=Math.max(b,u);e=Math.min(e,v);f=Math.max(f,v)}
   const k=Math.max((b-a)*1.25/tw,(f-e)*1.25/th,.11),u0=(a+b)/2-tw*k/2,v0=(e+f)/2-th*k/2,q=MR/MW;x.save();x.beginPath();x.rect(X,Y,tw,th);x.clip();x.drawImage(miniBase,u0*q,v0*q,tw*k*q,th*k*q,X,Y,tw,th);
   shots.forEach((s,n)=>{const at=j=>{const [u,v]=mp(s.A.X[j],s.A.Z[j]);return [X+(u-u0)/k,Y+(v-v0)/k]};x.strokeStyle='#ff2d87';x.lineWidth=3;x.beginPath();for(let j=0;j<s.frames;j+=6)x.lineTo(...at(j));x.stroke();for(let j=0;j<s.frames;j+=Math.max(30,s.frames>>3)){const [u,v]=at(j);x.beginPath();x.moveTo(u,v);x.lineTo(u+Math.sin(s.A.yaw[j])*20,v+Math.cos(s.A.yaw[j])*20);x.lineWidth=2;x.strokeStyle='#103';x.stroke()}const [u,v]=at(0);x.fillStyle='#ff2d87';x.beginPath();x.arc(u,v,6,0,TAU);x.fill();x.fillStyle='#000';x.font='bold 15px sans-serif';x.fillText(n+1,u+8,v-6)});x.restore();tag(X,Y,'Weg der Kamera');
   return c.convertToBlob({type:'image/jpeg',quality:.88})}}}
const send=async(name,blob)=>{const r=await fetch('/film-save?name='+encodeURIComponent(name),{method:'POST',body:blob});if(!r.ok)throw Error('Speichern: '+r.status);return (await r.json()).path};
// Probebilder: dieselbe Planung, aber nur wenige Bilder je Einstellung.
async function stills(o){
 const shots=await prepare(o),per=o.stills??Math.max(3,Math.min(7,Math.round(14/shots.length)));canvases();const S=sheetMaker(shots.length*per,shots,H>W?6:4);
 for(let k=0;k<shots.length;k++){const s=shots[k];air(o,o.shots[k]);begin(s);const want=new Set([...Array(per).keys()].map(i=>Math.round((per===1?.5:i/(per-1))*(s.frames-1))));let last=-99;
  for(let i=0;i<s.frames;i++){const hot=want.has(i);if(s.track)live(0,s,i?s.S[i-1]+1:s.pre,s.S[i]);else if(hot){aimCam(s,i);for(let j=0;j<6;j++)live(1/30)}
   if(hot){draw(s,i);draw(s,i);out.x.drawImage($('gl'),0,0,W,H);S.add(out.c,(k+1)+', '+(i/FPS).toFixed(1)+' s');await sleep()}}
  if(s.track)s.rep.wiederholung=+(s.off||0).toFixed(2)}
 return {bogen:await send(o.name+'-probe.jpg',await S.done()),einstellungen:shots.map(s=>s.rep),hinweise:[...new Set(NOTES)],fehler:DEV.errors.splice(0)}
}
async function shoot(o){
 const t0=realNow(),shots=await prepare(o);canvases();const total=shots.reduce((a,s)=>a+s.frames,0),mix=Math.round((o.blend??(shots.length>1?.4:0))*FPS),fade=Math.round((o.fade??.5)*FPS);
 const C=[],err=[];let cfg=null;const enc=new VideoEncoder({output:(c,m)=>{const d=new Uint8Array(c.byteLength);c.copyTo(d);C.push({data:d,key:c.type==='key'});if(m?.decoderConfig?.description)cfg=m.decoderConfig},error:e=>err.push(e)});
 const conf={codec:'avc1.640034',width:W,height:H,framerate:FPS,bitrate:Math.round((o.mbit??W*H*FPS/1920/1080/60*32)*1e6),bitrateMode:'variable',latencyMode:'quality',hardwareAcceleration:'prefer-hardware',avc:{format:'avc'}};enc.configure(conf);
 const outLen=total-mix*(shots.length-1),per=Math.max(3,Math.min(8,Math.round(16/shots.length))),S=sheetMaker(shots.length*per,shots,H>W?6:4),L0=[];let n=0,held=[],prev=null,busy=realNow(),said=0;
 const push=async()=>{
  const g=out.sx;g.drawImage(out.c,0,0,48,27);const d=g.getImageData(0,0,48,27).data;let m=0,df=0;const Y=new Float32Array(48*27);for(let i=0;i<Y.length;i++){Y[i]=d[i*4]*.21+d[i*4+1]*.72+d[i*4+2]*.07;m+=Y[i]/Y.length}let v=0;for(const y of Y)v+=(y-m)**2/Y.length;if(prev)for(let i=0;i<Y.length;i++)df+=Math.abs(Y[i]-prev[i])/Y.length;prev=Y;L0.push([m,Math.sqrt(v),df]);
  const vx=out.vx;vx.globalAlpha=1;vx.fillStyle='#717171';vx.fillRect(0,0,W,H);vx.globalAlpha=219/255;vx.drawImage(out.c,0,0);
  const f=new VideoFrame(out.v,{timestamp:Math.round(n*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(f,{keyFrame:n%FPS===0});f.close();n++;while(enc.encodeQueueSize>8)await sleep();if(err.length)throw err[0];
  if(realNow()-said>8000){said=realNow();log('Bild '+n+' von '+outLen+', '+(n/(said-busy)*1000).toFixed(0)+' Bilder/s')}};
 for(let k=0;k<shots.length;k++){const s=shots[k],end=k===shots.length-1;air(o,o.shots[k]);begin(s);const want=new Set([...Array(per).keys()].map(i=>Math.round(i/(per-1)*(s.frames-1)))),keep=[];s.at=n;
  for(let i=0;i<s.frames;i++){
   aimCam(s,i);if(s.track)live(0,s,i?s.S[i-1]+1:s.pre,s.S[i]);else live(1/FPS,s);draw(s,i);out.x.globalAlpha=1;out.x.drawImage($('gl'),0,0,W,H);if(want.has(i))S.add(out.c,(k+1)+', '+(n/FPS).toFixed(1)+' s');
   // Weicher Übergang: die letzten Bilder der vorigen Einstellung blenden in die neue.
   if(i<held.length){out.x.globalAlpha=1-sstep(0,1,(i+1)/(held.length+1));out.x.drawImage(held[i],0,0);out.x.globalAlpha=1;held[i].close()}
   if(!end&&i>=s.frames-mix){keep.push(await createImageBitmap(out.c));continue}
   const dark=Math.max(k===0?1-sstep(0,fade,i+1):0,end?sstep(s.frames-1-fade,s.frames-1,i):0);if(dark>0&&fade){out.x.globalAlpha=dark;out.x.fillStyle='#000';out.x.fillRect(0,0,W,H);out.x.globalAlpha=1}
   await push()}
  held=keep;if(s.track)s.rep.wiederholung=+(s.off||0).toFixed(2);if(s.bad)s.rep.problem=s.bad}
 await enc.flush();enc.close();if(err.length)throw err[0];cfg=standard(cfg);
 const blob=mp4(C,cfg,FPS),pfad=await send(o.name+'.mp4',blob),bogen=await send(o.name+'-bogen.jpg',await S.done()),check=await verify(blob,n,L0);
 // Auffälligkeiten: Sprünge zwischen zwei Bildern und leere Bilder. Blenden zählen nicht mit.
 const D=L0.map(l=>l[2]),sprung=[],leer=[];for(let i=2;i<D.length-1;i++){const a=D.slice(Math.max(1,i-20),i),b=D.slice(i+1,i+21),m=[...a,...b].sort((x,y)=>x-y)[(a.length+b.length)>>1]||0;if(D[i]>Math.max(1.6,m*3.2)&&!shots.some(s=>s.at&&Math.abs(i-s.at)<2))sprung.push(+(i/FPS).toFixed(2))}
 for(let i=fade;i<L0.length-fade;i++)if(L0[i][1]<3.5)leer.push(+(i/FPS).toFixed(1));
 return {film:pfad,bogen,groesse:W+'×'+H,fps:FPS,sek:+(n/FPS).toFixed(1),mb:+(blob.size/1e6).toFixed(1),farbe:cfg.colorSpace,pruefung:{datei:check,spruenge:sprung.slice(0,12),leereBilder:[...new Set(leer)].slice(0,8)},einstellungen:shots.map(s=>({ab:+(s.at/FPS).toFixed(1),...s.rep})),hinweise:[...new Set(NOTES)],fehler:DEV.errors.splice(0),dauer:Math.round((realNow()-t0)/1000)}
}
// Die fertige Datei noch einmal öffnen: abspielbar, richtige Länge und Größe?
async function verify(blob,n,L0){const v=document.createElement('video');v.muted=true;v.src=URL.createObjectURL(blob);try{await new Promise((a,b)=>{v.onloadeddata=a;v.onerror=()=>b(Error(v.error?.message||'nicht lesbar'));setTimeout(()=>b(Error('Zeit abgelaufen')),15000)});
  if(v.videoWidth!==W||v.videoHeight!==H||Math.abs(v.duration-n/FPS)>.05)return 'abweichend: '+v.videoWidth+'×'+v.videoHeight+', '+v.duration+' s';
  v.currentTime=v.duration*.5;await new Promise((a,b)=>{v.onseeked=a;setTimeout(()=>b(Error('Springen geht nicht')),15000)});
  // Helligkeit im fertigen Film gegen das Original: Stimmen Wertebereich und Farbangabe?
  const g=out.sx;let m=0;for(let k=0;k<25&&m<1;k++){await new Promise(r=>setTimeout(r,120));g.drawImage(v,0,0,48,27);const d=g.getImageData(0,0,48,27).data;m=0;for(let i=0;i<d.length;i+=4)m+=(d[i]*.21+d[i+1]*.72+d[i+2]*.07)/(48*27)}const want=L0[clamp(Math.floor(v.currentTime*FPS+.01),0,L0.length-1)][0];if(Math.abs(m-want)>3)return 'Farben weichen ab: '+m.toFixed(0)+' statt '+want.toFixed(0);return 'in Ordnung'}catch(e){return 'Fehler: '+e.message}finally{URL.revokeObjectURL(v.src)}}
return {enter,scout:async(...a)=>{await enter();return scout(...a)},find:async q=>{await enter();return find(q)},list:async()=>{await enter();return list()},stills,shoot,sizeOf,place,clear,probe,sight,get notes(){return NOTES}}
})();
