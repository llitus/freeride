// Freeride · Trail map (M): a painted relief like a printed trail map, with runs in difficulty colours,
// lifts, numbers and names drawn live on top so they stay sharp at every zoom. Smooth zoom with wheel, pinch,
// double tap and buttons; a sharper relief patch is painted for the visible area once the view settles.
const MV={z:1,cx:MW/2,cy:MW/2,tz:1,tcx:MW/2,tcy:MW/2,cw:0,ch:0,dpr:1,raf:0,hover:null,hide:{},patch:null,patchT:0,scr:[],lscr:[],badges:[],alt:false};
const MAPX={paths:[],bb:[0,MW,0,MW]},ZMAX=18;
const diffCol=p=>p.diff==='gelb'?'#e2b100':DIFF[p.diff]?DIFF[p.diff][0]:p.col;

// ---------- painted relief ----------
function paintRelief(im,W,H,x0,z0,x1,z1){
 const d=im.data,sx=(x1-x0)/W,sz=(z1-z0)/H,e=Math.max(sx,sz,1.6),Lx=-.55,Ly=.72,Lz=-.42,ll=Math.hypot(Lx,Ly,Lz);
 for(let py=0;py<H;py++){const z=z0+(py+.5)*sz;for(let px=0;px<W;px++){const x=x0+(px+.5)*sx;
  const h=bil(HG,x,z),hx=bil(HG,x+e,z),hz=bil(HG,x,z+e),gx=(hx-bil(HG,x-e,z))/(2*e),gz=(hz-bil(HG,x,z-e))/(2*e),l=Math.hypot(gx,1,gz),sh=(-gx*Lx+Ly-gz*Lz)/(l*ll),sl=Math.hypot(gx,gz);
  const t=sstep(.12,1,sh),v=vIdx(x,z),hn=Math.sin(x*.21+z*.37)*Math.sin(x*.07-z*.13);
  // Snow: cool blue in the shade, warm white in the light, a touch brighter up high.
  let r=lerp(126,255,t),g=lerp(152,251,t),b=lerp(196,244,t);const hi=sstep(150,900,h)*.12;r+=(255-r)*hi;g+=(255-g)*hi;b+=(255-b)*hi;
  const rk=sstep(.78,1.1,sl+.14*hn);if(rk>0){r=lerp(r,lerp(84,190,t),rk);g=lerp(g,lerp(78,180,t),rk);b=lerp(b,lerp(78,168,t),rk)}
  const fd=sstep(.2,.7,DENS[v]||0)*.42;if(fd>0){r=lerp(r,lerp(46,128,t),fd);g=lerp(g,lerp(78,156,t),fd);b=lerp(b,lerp(66,134,t),fd)}
  // Contours every 50 m, stronger every 250 m.
  let c=1;if(Math.floor(h/50)!==Math.floor(hx/50)||Math.floor(h/50)!==Math.floor(hz/50))c=Math.floor(h/250)!==Math.floor(hx/250)||Math.floor(h/250)!==Math.floor(hz/250)?.84:.93;
  const bd=sstep(WORLD-320,WORLD-20,Math.max(Math.abs(x),Math.abs(z)));
  const o=(py*W+px)*4;d[o]=lerp(r*c,228,bd);d[o+1]=lerp(g*c,236,bd);d[o+2]=lerp(b*c,246,bd);d[o+3]=255}}
}
function paintTrees(cx,x0,z0,x1,z1,W){const k=W/(x1-x0),r=Math.max(.75,1.9*k);
 cx.fillStyle='rgba(28,60,46,.78)';cx.beginPath();let batch=0;for(const t of TREES){if(t.x<x0||t.x>x1||t.z<z0||t.z>z1)continue;const a=(t.x-x0)*k,b=(t.z-z0)*k;cx.moveTo(a+r,b);cx.arc(a,b,r,0,TAU);if(++batch%256===0){cx.fill();cx.beginPath()}}cx.fill();
 if(r>1.6){cx.fillStyle='rgba(150,190,160,.45)';cx.beginPath();for(const t of TREES){if(t.x<x0||t.x>x1||t.z<z0||t.z>z1)continue;const a=(t.x-x0)*k-r*.3,b=(t.z-z0)*k-r*.3;cx.moveTo(a+r*.4,b);cx.arc(a,b,r*.4,0,TAU);if(++batch%256===0){cx.fill();cx.beginPath()}}cx.fill()}}

// Second map (since 1.8.48): narrow ways between the runs, streets, houses and lake of the village. Only drawn, never picked:
// they are in none of the lists. at(x,z) = place on the canvas, k = pixels per metre.
function paintPlan(c,at,k){
 if(!ZT)return;const line=(n,f)=>{c.beginPath();for(let i=0;i<n;i++)c.lineTo(...at(...f(i)))};c.lineJoin=c.lineCap='round';c.setLineDash([]);
 const L=Zirbe.LAKE;c.beginPath();for(let i=0;i<72;i++){const a=i/72*TAU,s=Math.sin(a),o=Math.cos(a);let r=30;for(let j=0;j<9;j++)r-=Zirbe.shore(L.x+o*r,L.z+s*r);c.lineTo(...at(L.x+o*r,L.z+s*r))}c.closePath();c.fillStyle='#a9d3e6';c.fill();c.lineWidth=Math.max(.8,1.2*k);c.strokeStyle='#7fb2cb';c.stroke();
 const R=VIL.plan.roads,wide=r=>Math.max(r.w>4?1.5:.9,r.w*k);
 for(const [grow,col] of [[1.4,'#8f9db0'],[0,'#dfe3ea']])for(const r of R){line(r.S.length,i=>r.S[i]);c.lineWidth=wide(r)+grow;c.strokeStyle=col;c.stroke()}
 c.fillStyle='#ab8d7b';const box=(x,z,w,d,ry)=>{const C=Math.cos(ry),S=Math.sin(ry),g=Math.max(1,3.2/(k*Math.max(w,d)));c.beginPath();for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const a=u*w*g/2,b=v*d*g/2;c.lineTo(...at(x+a*C+b*S,z-a*S+b*C))}c.closePath();c.fill()};
 for(const h of VIL.plan.homes)box(h.x,h.z,h.w,h.d,h.rot);for(const [x,z,w,d] of VBIG)box(x,z,w*2,d*2,0);
 for(const [w,col] of [[Math.max(3.4,9*k+1.6),'rgba(255,255,255,.75)'],[Math.max(1.5,9*k*.55),'#7f9fc4']])for(const p of Zirbe.LINKS){line(p.n+1,i=>[p.X[i],p.Z[i]]);c.lineWidth=Math.min(w,col[0]==='#'?6:9);c.strokeStyle=col;c.stroke()}
}

function genMap(){
 const bx=mapBase.getContext('2d'),im=bx.createImageData(MR,MR);paintRelief(im,MR,MR,-WORLD,-WORLD,WORLD,WORLD);bx.putImageData(im,0,0);paintTrees(bx,-WORLD,-WORLD,WORLD,WORLD,MR);
 // Minimap: the same relief with runs and lifts baked in.
 const mb=miniBase.getContext('2d');mb.drawImage(mapBase,0,0);mb.setTransform(MR/MW,0,0,MR/MW,0,0);mb.lineJoin=mb.lineCap='round';paintPlan(mb,mp,1/MS);
 for(const p of PISTES){mb.beginPath();for(let i=0;i<=p.n;i+=2)mb.lineTo(...mp(p.X[i],p.Z[i]));mb.lineWidth=6.5;mb.strokeStyle='#ffffffe0';mb.stroke();mb.lineWidth=4;mb.strokeStyle=diffCol(p);mb.setLineDash(p.diff==='gelb'?[6,4]:[]);mb.stroke();mb.setLineDash([])}
 mb.lineWidth=1.6;mb.strokeStyle='#1b1e24';LIFTDATA.forEach(L=>{mb.beginPath();mb.moveTo(...mp(L.ax,L.az));mb.lineTo(...mp(L.bx,L.bz));mb.stroke()});mb.setTransform(1,0,0,1,0,0);
 // Run outlines in map units, sampled every ~6 m, with running length for label placement.
 let X0=1e9,X1=-1e9,Y0=1e9,Y1=-1e9;
 MAPX.paths=PISTES.map(p=>{const st=Math.max(1,Math.round(6/p.ds)),pts=[];for(let i=0;i<=p.n;i+=st)pts.push(mp(p.X[i],p.Z[i]));if(p.n%st)pts.push(mp(p.X[p.n],p.Z[p.n]));
  const cum=[0],bb=[1e9,-1e9,1e9,-1e9];pts.forEach((q,k)=>{if(k)cum.push(cum[k-1]+Math.hypot(q[0]-pts[k-1][0],q[1]-pts[k-1][1]));bb[0]=Math.min(bb[0],q[0]);bb[1]=Math.max(bb[1],q[0]);bb[2]=Math.min(bb[2],q[1]);bb[3]=Math.max(bb[3],q[1])});
  X0=Math.min(X0,bb[0]);X1=Math.max(X1,bb[1]);Y0=Math.min(Y0,bb[2]);Y1=Math.max(Y1,bb[3]);return{pts,cum,bb}});
 LIFTDATA.forEach(L=>{for(const [a,b] of [mp(L.ax,L.az),mp(L.bx,L.bz)]){X0=Math.min(X0,a);X1=Math.max(X1,a);Y0=Math.min(Y0,b);Y1=Math.max(Y1,b)}});
 if(ZT)Y1=Math.max(Y1,mp(0,1110)[1]); // village and lake belong on the plan
 const m=140/MS;MAPX.bb=[Math.max(0,X0-m),Math.min(MW,X1+m),Math.max(0,Y0-m),Math.min(MW,Y1+m)];
 PINS=[...PISTES.map(p=>{const a=pisteAt(p,10-(p.h0||0));return{n:p.name,col:diffCol(p),x:a.x,z:a.z,yaw:Math.atan2(a.dx,a.dz)}}),...LIFTDATA.map(L=>({n:L.name+(L.to?' → '+L.to:'')+', '+liftType(L),col:L.kind==='tow'?'#207878':L.kind==='cabin'?'#bc3f14':'#c4142a',x:L.ax+L.dx*4-L.px*12,z:L.az+L.dz*4-L.pz*12,lift:1})),{n:'Village',col:'#7a4e2d',x:0,z:880,village:true},{n:'Après-Ski, Gipfelstube',col:'#be712d',x:16,z:974,yaw:0,lodge:true}];
 // List order: green → blue → red → purple → black, then ungroomed and parks, then lifts.
 PIN_ORDER=[...PISTES.map((p,i)=>i).sort((a,b)=>DIFFORDER.indexOf(PISTES[a].diff)-DIFFORDER.indexOf(PISTES[b].diff)||a-b),...PINS.map((p,i)=>i).slice(PISTES.length).filter(i=>!LIFTDATA[i-PISTES.length]?.twin)];
 PIN_ORDER.forEach((i,n)=>PINS[i].number=n+1);
 // Both lines of the Hochkogelbahn are one lift with one number.
 LIFTDATA.forEach((L,i)=>{if(L.twin)PINS[PISTES.length+i].number=PINS[PISTES.length+LIFTDATA.indexOf(L.mate)].number});
 let last='';
 $('pins').innerHTML=PIN_ORDER.map(i=>{const p=PINS[i],grp=i<PISTES.length?PISTES[i].diff:'lift';let head='';
  if(grp!==last){last=grp;head='<h4>'+(grp==='lift'?'LIFTS &amp; VILLAGE':'<span class="dot" style="background:'+DIFF[grp][0]+'"></span>'+DIFF[grp][1].toUpperCase()+', '+DIFF[grp][2].toUpperCase())+'</h4>'}
  const pi=PISTES[i],L=LIFTDATA[i-PISTES.length],meta=pi?(pi.L/1000).toFixed(1)+' km':L?liftType(L):'';
  return head+'<button data-i="'+i+'" data-d="'+grp+'"><i style="background:'+p.col+(grp==='gelb'?';color:#1a1404':'')+'">'+p.number+'</i><span>'+(L?L.name:p.n)+'</span><em>'+meta+'</em></button>'}).join('');
 // Legend doubles as a filter.
 const used=DIFFORDER.filter(d=>PISTES.some(p=>p.diff===d));
 $('legend').innerHTML=used.map(d=>'<button data-d="'+d+'"><i style="background:'+DIFF[d][0]+'"></i>'+DIFF[d][1]+'<small>'+DIFF[d][2]+'</small></button>').join('')+'<button data-d="lift"><i class="lift"></i>Lifts</button>'
}

// ---------- view ----------
function mapSize(){const r=$('mc').getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),w=Math.max(60,Math.round(r.width)),h=Math.max(60,Math.round(r.height));
 if(w!==MV.cw||h!==MV.ch||dpr!==MV.dpr){MV.cw=w;MV.ch=h;MV.dpr=dpr;$('mc').width=w*dpr;$('mc').height=h*dpr}}
const fitS=()=>{const b=MAPX.bb;return Math.min(MV.cw/(b[1]-b[0]),MV.ch/(b[3]-b[2]))*.98};
function clampView(z,cx,cy){const s=fitS()*z,hw=MV.cw/2/s,hh=MV.ch/2/s,b=MAPX.bb,mx=(b[0]+b[1])/2,my=(b[2]+b[3])/2;
 return[b[1]-b[0]<2*hw?mx:clamp(cx,b[0]+hw,b[1]-hw),b[3]-b[2]<2*hh?my:clamp(cy,b[2]+hh,b[3]-hh)]}
function setView(z,cx,cy,now){MV.tz=clamp(z,1,ZMAX);[MV.tcx,MV.tcy]=clampView(MV.tz,cx,cy);if(now){MV.z=MV.tz;MV.cx=MV.tcx;MV.cy=MV.tcy}kickMap()}
function kickMap(){if(!MV.raf)MV.raf=requestAnimationFrame(mapFrame)}
function mapFrame(){MV.raf=0;if(!mapOn())return;mapSize();const k=.24,lz=Math.log(MV.z),tz=Math.log(MV.tz);
 MV.z=Math.exp(lz+(tz-lz)*k);MV.cx+=(MV.tcx-MV.cx)*k;MV.cy+=(MV.tcy-MV.cy)*k;
 const s=fitS()*MV.z,done=Math.abs(tz-Math.log(MV.z))<.002&&Math.hypot(MV.tcx-MV.cx,MV.tcy-MV.cy)*s<.4;
 if(done){MV.z=MV.tz;MV.cx=MV.tcx;MV.cy=MV.tcy}renderMap();if(!done)kickMap();else schedulePatch()}
function drawMap(){if(cursor){const s=fitS()*MV.tz,[x,y]=mp(cursor.x,cursor.z);if(Math.abs(x-MV.tcx)*s>MV.cw*.42||Math.abs(y-MV.tcy)*s>MV.ch*.42||MV.tz<2.5)setView(Math.max(MV.tz,3),x,y)}kickMap()}
function zoomAt(sx,sy,f){const s=fitS()*MV.z,mx=(sx-MV.cw/2)/s+MV.cx,my=(sy-MV.ch/2)/s+MV.cy,z=clamp(MV.tz*f,1,ZMAX),s2=fitS()*z;setView(z,mx-(sx-MV.cw/2)/s2,my-(sy-MV.ch/2)/s2)}
function zoomMap(f){zoomAt(MV.cw/2,MV.ch/2,f)}
function fitBox(b,maxZ){const w=Math.max(b[1]-b[0],30),h=Math.max(b[3]-b[2],30),z=clamp(Math.min(MV.cw/(w*1.5),MV.ch/(h*1.5))/fitS(),1.4,maxZ||7);setView(z,(b[0]+b[1])/2,(b[2]+b[3])/2)}
function pinBox(i){if(PISTES[i])return MAPX.paths[i].bb;const L=LIFTDATA[i-PISTES.length];if(L){const[a,b]=mp(L.ax,L.az),[c,d]=mp(L.bx,L.bz);return[Math.min(a,c),Math.max(a,c),Math.min(b,d),Math.max(b,d)]}const p=PINS[i],[x,y]=mp(p.x,p.z);return[x-20,x+20,y-20,y+20]}
function focusPin(i){pin=i;cursor=null;fitBox(pinBox(i));markPin()}
function mapToggleZoom(){if(MV.tz>1.3){const b=MAPX.bb;setView(1,(b[0]+b[1])/2,(b[2]+b[3])/2)}else fitBox(pinBox(pin));drawMapHint()}
function drawMapHint(){$('zoom').textContent=(MV.tz>1.3?'Overview':'Zoom')+(touchOn?'':' (Z)')}
function mapOpened(){requestAnimationFrame(()=>{mapSize();const b=MAPX.bb;setView(1,(b[0]+b[1])/2,(b[2]+b[3])/2,true);drawMapHint()})}
addEventListener('resize',()=>{if(mapOn()){mapSize();setView(MV.tz,MV.tcx,MV.tcy)}});

// A sharper relief for the visible area, painted once the view has settled.
function schedulePatch(){clearTimeout(MV.patchT);MV.patchT=setTimeout(buildPatch,140)}
function buildPatch(){if(!mapOn())return;const s=fitS()*MV.z,pxm=s/MS*MV.dpr;if(pxm<.55)return;
 const hw=MV.cw/2/s*1.15,hh=MV.ch/2/s*1.15,x0=(MV.cx-hw)*MS-WORLD,x1=(MV.cx+hw)*MS-WORLD,z0=(MV.cy-hh)*MS-WORLD,z1=(MV.cy+hh)*MS-WORLD,P0=MV.patch;
 if(P0&&P0.x0<=x0&&P0.x1>=x1&&P0.z0<=z0&&P0.z1>=z1&&P0.k>=pxm*.8)return;
 let W=Math.round((x1-x0)*pxm),H=Math.round((z1-z0)*pxm);const cap=MOBILE?320e3:820e3;if(W*H>cap){const f=Math.sqrt(cap/(W*H));W=Math.round(W*f);H=Math.round(H*f)}
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),im=cx.createImageData(W,H);paintRelief(im,W,H,x0,z0,x1,z1);cx.putImageData(im,0,0);paintTrees(cx,x0,z0,x1,z1,W);
 MV.patch={cv,x0,x1,z0,z1,k:W/(x1-x0)};kickMap()}

// ---------- drawing ----------
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function halo(c,t,x,y,col,font){c.font=font;c.lineJoin='round';c.lineWidth=3.5;c.strokeStyle='rgba(255,255,255,.92)';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y)}
function renderMap(){
 const cv=$('mc'),c=cv.getContext('2d'),{cw,ch,dpr}=MV,s=fitS()*MV.z,cx=MV.cx,cy=MV.cy,pxm=s/MS;zoom=MV.z;mapView={scale:s,ox:cx,oy:cy};
 const X=m=>(m-cx)*s+cw/2,Y=m=>(m-cy)*s+ch/2,vis=b=>X(b[1])>-40&&X(b[0])<cw+40&&Y(b[3])>-40&&Y(b[2])<ch+40;
 c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#e4ecf5';c.fillRect(0,0,cw,ch);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.save();c.translate(cw/2,ch/2);c.scale(s,s);c.translate(-cx,-cy);c.drawImage(mapBase,0,0,MW,MW);
 const pt=MV.patch;if(pt)c.drawImage(pt.cv,(pt.x0+WORLD)/MS,(pt.z0+WORLD)/MS,(pt.x1-pt.x0)/MS,(pt.z1-pt.z0)/MS);c.restore();
 c.lineJoin='round';c.lineCap='round';
 const sel=!cursor&&PISTES[pin]?pin:-1,hov=MV.hover&&MV.hover.i<PISTES.length?MV.hover.i:-1,selL=!cursor&&pin>=PISTES.length&&pin<PISTES.length+LIFTDATA.length?pin-PISTES.length:-1;
 const W=p=>clamp(2*p.w*pxm*.5,2.3,14);
 // Screen polylines, reused for hit testing.
 MV.scr=PISTES.map((p,i)=>{if(MV.hide[p.diff]&&i!==sel||!vis(MAPX.paths[i].bb))return null;return MAPX.paths[i].pts.map(q=>[X(q[0]),Y(q[1])])});
 const trace=q=>{c.beginPath();c.moveTo(q[0][0],q[0][1]);for(let k=1;k<q.length;k++)c.lineTo(q[k][0],q[k][1])};
 const order=PISTES.map((p,i)=>i).filter(i=>MV.scr[i]&&i!==sel&&i!==hov);
 const runs=(list0,glow)=>{const list=list0.filter(i=>MV.scr[i]);for(const i of list){const p=PISTES[i],w=W(p);trace(MV.scr[i]);c.setLineDash([]);c.lineWidth=w+(glow?9:3.2);c.strokeStyle=glow||'rgba(255,255,255,.95)';c.stroke();if(glow){c.lineWidth=w+3.2;c.strokeStyle='#fff';c.stroke()}}
  for(const i of list){const p=PISTES[i],w=W(p);trace(MV.scr[i]);c.lineWidth=w;c.strokeStyle=diffCol(p);c.setLineDash(p.diff==='gelb'?[w*1.7,w*1.25]:[]);c.stroke()}c.setLineDash([])};
 paintPlan(c,(x,z)=>{const q=mp(x,z);return [X(q[0]),Y(q[1])]},pxm);
 runs(order);
 // Tunnels: the run is drawn dashed in grey where it goes through the rock or ice.
 for(const T0 of TUNNELS){const i=PISTES.indexOf(T0.p);if(i<0||!MV.scr[i])continue;const p=T0.p,q=[];for(let k=0;k<=T0.count;k+=Math.max(1,Math.round(4/p.ds))){const [a,b]=mp(p.X[T0.s0+k],p.Z[T0.s0+k]);q.push([X(a),Y(b)])}
  const w=W(p);trace(q);c.lineWidth=w+5;c.strokeStyle='#4b5059';c.stroke();c.lineWidth=w;c.strokeStyle='#fff';c.stroke();c.setLineDash([w*1.2,w*.9]);c.strokeStyle=diffCol(p);c.stroke();c.setLineDash([])}
 // Suspension bridge: brown deck with cross ticks.
 for(const B of BRIDGES){const [a,b]=mp(B.P0[0],B.P0[1]),[e,f]=mp(B.P0[0]+B.ux*B.L,B.P0[1]+B.uz*B.L),q=[[X(a),Y(b)],[X(e),Y(f)]],w=clamp(4.4*pxm,2.5,9);
  trace(q);c.lineWidth=w+4;c.strokeStyle='#fff';c.stroke();c.lineWidth=w;c.strokeStyle='#7a4e2d';c.stroke();
  if(pxm>.3){const n=Math.max(2,Math.round(Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])/9)),nx=-(q[1][1]-q[0][1]),ny=q[1][0]-q[0][0],nl=Math.hypot(nx,ny);c.lineWidth=1.2;c.strokeStyle='#3d2714';c.beginPath();for(let k=0;k<=n;k++){const x=lerp(q[0][0],q[1][0],k/n),y=lerp(q[0][1],q[1][1],k/n);c.moveTo(x-nx/nl*w*.9,y-ny/nl*w*.9);c.lineTo(x+nx/nl*w*.9,y+ny/nl*w*.9)}c.stroke()}}
 // Lifts.
 MV.lscr=LIFTDATA.map((L,li)=>{if(MV.hide.lift&&li!==selL)return null;const [a,b]=mp(L.ax,L.az),[e,f]=mp(L.bx,L.bz);return[X(a),Y(b),X(e),Y(f)]});
 LIFTDATA.forEach((L,li)=>{const q=MV.lscr[li];if(!q)return;const col=L.kind==='cabin'?'#c4142a':'#1b1e24',w=L.kind==='cabin'?3:L.kind==='tow'?1.8:2.3;
  c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(q[2],q[3]);c.lineWidth=w+(li===selL?8:3);c.strokeStyle=li===selL?'#ffce21':'rgba(255,255,255,.9)';c.stroke();
  c.lineWidth=w;c.strokeStyle=col;c.setLineDash(L.kind==='tow'?[7,4]:[]);c.stroke();c.setLineDash([]);
  if(L.kind==='cabin'&&pxm>.25){const dx=q[2]-q[0],dy=q[3]-q[1],l=Math.hypot(dx,dy),n=Math.floor(l/26);c.fillStyle=col;for(let k=1;k<n;k++){const x=q[0]+dx*k/n,y=q[1]+dy*k/n;c.fillRect(x-2,y-2,4,4)}}
  const ang=Math.atan2(q[3]-q[1],q[2]-q[0]);for(const [x,y,big] of [[q[0],q[1],1],[q[2],q[3],0]]){c.save();c.translate(x,y);c.rotate(ang);c.fillStyle=col;c.strokeStyle='#fff';c.lineWidth=1.5;const sz=big?7:5;c.fillRect(-sz,-sz*.7,sz*2,sz*1.4);c.strokeRect(-sz,-sz*.7,sz*2,sz*1.4);c.restore()}});
 if(sel>=0)runs([sel],'#ffce21');if(hov>=0&&hov!==sel)runs([hov],'rgba(255,206,33,.55)');
 // Direction chevrons on the runs when zoomed in.
 if(pxm>.32){c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1.6;for(let i=0;i<PISTES.length;i++){const q=MV.scr[i];if(!q||PISTES[i].diff==='gelb')continue;const w=W(PISTES[i]);if(w<5)continue;let acc=60;
  for(let k=1;k<q.length;k++){const dx=q[k][0]-q[k-1][0],dy=q[k][1]-q[k-1][1],l=Math.hypot(dx,dy);acc+=l;if(acc<150||l<.01)continue;acc=0;const ux=dx/l,uy=dy/l,a=w*.32;
   c.beginPath();c.moveTo(q[k][0]-ux*a-uy*a,q[k][1]-uy*a+ux*a);c.lineTo(q[k][0],q[k][1]);c.lineTo(q[k][0]-ux*a+uy*a,q[k][1]-uy*a-ux*a);c.stroke()}}}
 // ---- labels with collision avoidance ----
 const placed=[[cw-62,6,cw-6,62],[6,ch-40,190,ch-6]],free=r=>r[0]>2&&r[1]>2&&r[2]<cw-2&&r[3]<ch-2&&!placed.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]),draw=[];MV.badges=[];
 const [plx,ply]=mp(P.p.x,P.p.z);placed.push([X(plx)-14,Y(ply)-14,X(plx)+14,Y(ply)+14]);
 const big=pxm>.26,nameOn=pxm>.2,bfont='bold '+(big?12:11)+'px Arial',nfont='bold '+(big?13:12)+'px Arial';
 const along=(q,cum,f)=>{const L=cum[cum.length-1]*f;let k=1;while(k<cum.length-1&&cum[k]<L)k++;const t=(L-cum[k-1])/Math.max(1e-6,cum[k]-cum[k-1]);return[lerp(q[k-1][0],q[k][0],t),lerp(q[k-1][1],q[k][1],t)]};
 const piste=(i,force)=>{const q=MV.scr[i];if(!q)return;const p=PISTES[i],num=String(PINS[i].number),act=i===sel||i===hov;c.font=bfont;const bw=Math.max(act?24:19,c.measureText(num).width+10),bh=act?22:big?19:17;
  for(const f of [.42,.3,.56,.2,.68,.12,.8,.9]){const [x,y]=along(q,MAPX.paths[i].cum,f),r=[x-bw/2,y-bh/2,x+bw/2,y+bh/2];if(!free(r)&&!(force&&f===.9))continue;placed.push(r);
   const item={t:'b',r,num,p,act};draw.push(item);MV.badges.push({r,i});
   if(nameOn||act){c.font=nfont;const tw=c.measureText(p.name).width;for(const side of [1,-1]){const nr=side>0?[r[2]+3,y-8,r[2]+5+tw,y+8]:[r[0]-5-tw,y-8,r[0]-3,y+8];if(free(nr)){placed.push(nr);draw.push({t:'n',x:side>0?nr[0]+1:nr[0]+1,y,txt:p.name,col:p.diff==='gelb'?'#6b5300':p.diff==='schwarz'?'#15171c':diffCol(p)});MV.badges.push({r:nr,i});break}}}
   return}};
 if(sel>=0)piste(sel,1);if(hov>=0&&hov!==sel)piste(hov,1);
 for(const i of PIN_ORDER)if(i<PISTES.length&&i!==sel&&i!==hov)piste(i,0);
 // Lift numbers near the valley station, names along the line when there is room.
 LIFTDATA.forEach((L,li)=>{const q=MV.lscr[li];if(!q)return;const i=PISTES.length+li,num=String(PINS[i].number),dx=q[2]-q[0],dy=q[3]-q[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;
  const x=q[0]+ux*Math.min(26,l*.2)-uy*12,y=q[1]+uy*Math.min(26,l*.2)+ux*12;c.font=bfont;const bw=c.measureText(num).width+10,bh=big?18:16,r=[x-bw/2,y-bh/2,x+bw/2,y+bh/2];
  if(free(r)||li===selL){placed.push(r);draw.push({t:'l',r,num,act:li===selL,cab:L.kind==='cabin'});MV.badges.push({r,i})}
  if(pxm>.14||li===selL){c.font='bold 11px Arial';const tw=c.measureText(L.name).width;if(l>tw+70){let a=Math.atan2(dy,dx);if(a>PI/2||a<-PI/2)a+=PI;const mx=(q[0]+q[2])/2-uy*9,my=(q[1]+q[3])/2+ux*9,hb=Math.abs(Math.cos(a))*tw/2+8,vb=Math.abs(Math.sin(a))*tw/2+8;
   const nr=[mx-hb,my-vb,mx+hb,my+vb];if(free(nr)){placed.push(nr);draw.push({t:'ln',x:mx,y:my,a,txt:L.name})}}}});
 // Places.
 const poi=(wx,wz,name,kind,min)=>{if(pxm<min)return;const txt=trS(name);const[a,b]=mp(wx,wz),x=X(a),y=Y(b);c.font='bold 12px Arial';const tw=c.measureText(txt).width,r=[x-9,y-9,x+14+tw,y+9];if(!free(r))return;placed.push(r);draw.push({t:'poi',x,y,txt,kind})};
 poi(16,988,'Gipfelstube','house',.04);poi(0,880,'Village','house',0);if(ZT)for(const q of Zirbe.PLACES)poi(...q);for(const B of BRIDGES)poi(B.P0[0]+B.ux*B.L/2-B.px*14,B.P0[1]+B.uz*B.L/2-B.pz*14,'Suspension bridge','bridge',.12);
 for(const T0 of TUNNELS){const n=T0.s0+Math.round(T0.count/2);poi(T0.p.X[n],T0.p.Z[n],T0.A?'Rock tunnel':'Tunnel','tunnel',.22)}
 for(const it of draw){
  if(it.t==='b'){const [x0,y0,x1,y1]=it.r;rrect(c,x0,y0,x1-x0,y1-y0,4);c.fillStyle=diffCol(it.p);c.fill();c.lineWidth=it.act?3:1.6;c.strokeStyle=it.act?'#ffce21':'#fff';c.stroke();
   c.fillStyle=it.p.diff==='gelb'?'#1a1404':'#fff';c.font=bfont;c.textAlign='center';c.textBaseline='middle';c.fillText(it.num,(x0+x1)/2,(y0+y1)/2+.5)}
  else if(it.t==='l'){const [x0,y0,x1,y1]=it.r;rrect(c,x0,y0,x1-x0,y1-y0,8);c.fillStyle=it.cab?'#c4142a':'#1b1e24';c.fill();c.lineWidth=it.act?3:1.5;c.strokeStyle=it.act?'#ffce21':'#fff';c.stroke();c.fillStyle='#fff';c.font=bfont;c.textAlign='center';c.textBaseline='middle';c.fillText(it.num,(x0+x1)/2,(y0+y1)/2+.5)}
  else if(it.t==='n'){c.textAlign='left';c.textBaseline='middle';halo(c,it.txt,it.x,it.y,it.col,nfont)}
  else if(it.t==='ln'){c.save();c.translate(it.x,it.y);c.rotate(it.a);c.textAlign='center';c.textBaseline='middle';halo(c,it.txt,0,0,'#1b1e24','bold 11px Arial');c.restore()}
  else if(it.t==='poi'){const {x,y}=it;c.fillStyle='#fff';c.strokeStyle='#081b32';c.lineWidth=1.5;c.beginPath();c.arc(x,y,8,0,TAU);c.fill();c.stroke();c.fillStyle='#081b32';c.strokeStyle='#081b32';c.lineWidth=1.6;
   if(it.kind==='house'){c.beginPath();c.moveTo(x-4.5,y);c.lineTo(x,y-4.5);c.lineTo(x+4.5,y);c.lineTo(x+3.2,y);c.lineTo(x+3.2,y+4);c.lineTo(x-3.2,y+4);c.lineTo(x-3.2,y);c.closePath();c.fill()}
   else if(it.kind==='bridge'){c.beginPath();c.moveTo(x-5,y+2);c.quadraticCurveTo(x,y-5,x+5,y+2);c.moveTo(x-5,y+3);c.lineTo(x+5,y+3);c.stroke()}
   else if(it.kind==='peak'){c.beginPath();c.moveTo(x-5,y+3.5);c.lineTo(x,y-4.5);c.lineTo(x+5,y+3.5);c.closePath();c.fill()}
   else if(it.kind==='lake'){c.beginPath();for(const d of [-2.2,1.8]){c.moveTo(x-5,y+d);c.quadraticCurveTo(x-2.5,y+d-3,x,y+d);c.quadraticCurveTo(x+2.5,y+d+3,x+5,y+d)}c.stroke()}
   else{c.beginPath();c.arc(x,y+3,4.5,PI,0);c.lineTo(x+4.5,y+3);c.stroke()}
   c.textAlign='left';c.textBaseline='middle';halo(c,it.txt,x+12,y,'#081b32','bold 12px Arial')}}
 // Riders, player, free cursor.
 c.save();c.translate(cw/2,ch/2);c.scale(s,s);c.translate(-cx,-cy);paintPeers(c,1,s);c.restore();
 c.save();c.translate(X(plx),Y(ply));c.rotate(PI-P.yaw);c.fillStyle='#ff3b30';c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.moveTo(0,-12);c.lineTo(8,9);c.lineTo(0,5);c.lineTo(-8,9);c.closePath();c.fill();c.stroke();c.restore();
 if(cursor){const [a,b]=mp(cursor.x,cursor.z);c.beginPath();c.arc(X(a),Y(b),11,0,TAU);c.strokeStyle='#152c47';c.lineWidth=6;c.stroke();c.strokeStyle='#ffce21';c.lineWidth=3;c.stroke()}
 // Compass and scale bar.
 {const x=cw-34,y=34;c.fillStyle='rgba(255,255,255,.88)';c.strokeStyle='#081b3244';c.lineWidth=1;c.beginPath();c.arc(x,y,22,0,TAU);c.fill();c.stroke();
  c.fillStyle='#c4142a';c.beginPath();c.moveTo(x,y-16);c.lineTo(x+6,y);c.lineTo(x-6,y);c.closePath();c.fill();c.fillStyle='#081b32';c.beginPath();c.moveTo(x,y+16);c.lineTo(x+6,y);c.lineTo(x-6,y);c.closePath();c.fill();
  c.fillStyle='#fff';c.font='bold 10px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('N',x,y-5)}
 {const want=120/pxm,nice=[25,50,100,200,250,500,1000,2000].filter(v=>v<=want).pop()||25,w=nice*pxm,x=14,y=ch-16;c.fillStyle='rgba(255,255,255,.85)';rrect(c,x-6,y-20,w+60,28,6);c.fill();
  c.fillStyle='#081b32';c.fillRect(x,y-4,w,4);c.fillRect(x,y-9,2,9);c.fillRect(x+w-2,y-9,2,9);c.font='bold 11px Arial';c.textAlign='left';c.textBaseline='middle';c.fillText(nice>=1000?nice/1000+' km':nice+' m',x+w+8,y-3)}
}

// ---------- picking and pointer ----------
function segD(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1):0;return Math.hypot(px-ax-dx*t,py-ay-dy*t)}
function mapPick(x,y){for(const b of MV.badges){const r=b.r;if(x>=r[0]-2&&x<=r[2]+2&&y>=r[1]-2&&y<=r[3]+2)return b.i}
 let best=-1,bd=99;const pxm=fitS()*MV.z/MS;
 MV.scr.forEach((q,i)=>{if(!q)return;const w=clamp(2*PISTES[i].w*pxm*.5,2.3,14)/2+7;for(let k=1;k<q.length;k++){const d=segD(x,y,q[k-1][0],q[k-1][1],q[k][0],q[k][1]);if(d<w&&(best<0||d<bd)){bd=d;best=i}}});
 MV.lscr.forEach((q,li)=>{if(!q)return;const d=segD(x,y,q[0],q[1],q[2],q[3]);if(d<8&&(best<0||d<bd)){bd=d;best=PISTES.length+li}});
 // Village and Gipfelstube lie close together: the nearer symbol wins.
 const s=fitS()*MV.z,away=(wx,wz)=>{const [a,b]=mp(wx,wz);return Math.hypot((a-MV.cx)*s+MV.cw/2-x,(b-MV.cy)*s+MV.ch/2-y)};
 const dv=away(0,880),dh=away(16,988);if(Math.min(dv,dh)<12)best=PINS.findIndex(p=>dh<dv?p.lodge:p.village);return best}
function mapTip(i,x,y){const t=$('mtip');if(i<0){t.style.display='none';return}const p=PISTES[i],L=LIFTDATA[i-PISTES.length];
 t.innerHTML='<b style="background:'+PINS[i].col+'">'+PINS[i].number+'</b>'+(p?p.name+', '+diffName(p)+', '+((p.L+(p.h0||0))/1000).toFixed(2)+' km, ↓ '+Math.round(p.G[0]-p.G[p.n])+' m':L?PINS[i].n:PINS[i].n);
 t.style.display='block';const w=t.offsetWidth;t.style.left=Math.min(x,MV.cw-w-24)+'px';t.style.top=(y>MV.ch-60?y-48:y)+'px'}
{
 const mc=$('mc'),pts=new Map();let drag=null,pinch=0,moved=false,lastTap=0;
 const loc=e=>{const r=mc.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 mc.addEventListener('wheel',e=>{e.preventDefault();const [x,y]=loc(e);zoomAt(x,y,clamp(Math.pow(1.0022,-e.deltaY*(e.deltaMode?30:1)),.6,1.7))},{passive:false});
 mc.addEventListener('pointerdown',e=>{e.preventDefault();try{mc.setPointerCapture(e.pointerId)}catch{}pts.set(e.pointerId,loc(e));
  if(pts.size===1){drag={p:loc(e),cx:MV.cx,cy:MV.cy};moved=false;mc.style.setProperty('cursor','grabbing','important')}
  else if(pts.size===2){const [a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);moved=true}});
 mc.addEventListener('pointermove',e=>{const p=loc(e);
  if(!pts.has(e.pointerId)){if(e.pointerType==='mouse'){const i=mapPick(...p),h=i>=0&&i<PISTES.length+LIFTDATA.length?{i}:null;if((h&&h.i)!==(MV.hover&&MV.hover.i)){MV.hover=h;kickMap()}mapTip(i,...p);mc.style.setProperty('cursor',i>=0?'pointer':'grab','important')}return}
  pts.set(e.pointerId,p);
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,d/pinch);pinch=d;return}
  if(!drag)return;const dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];if(Math.hypot(dx,dy)>5)moved=true;
  if(moved){const s=fitS()*MV.z;mapTip(-1);setView(MV.tz,drag.cx-dx/s,drag.cy-dy/s,true)}});
 const up=e=>{if(!pts.has(e.pointerId))return;const p=loc(e);pts.delete(e.pointerId);mc.style.setProperty('cursor','grab','important');
  if(!pts.size&&drag&&!moved){const now=performance.now();if(now-lastTap<320){zoomAt(p[0],p[1],2.2);lastTap=0}else{lastTap=now;const i=mapPick(...p);if(i>=0)focusPin(i)}}
  if(pts.size<2)pinch=0;if(!pts.size)drag=null};
 mc.addEventListener('pointerup',up);mc.addEventListener('pointercancel',up);
 mc.addEventListener('pointerleave',()=>{if(MV.hover){MV.hover=null;kickMap()}mapTip(-1)});
 $('legend').addEventListener('click',e=>{const b=e.target.closest('button[data-d]');if(!b)return;const d=b.dataset.d;MV.hide[d]=!MV.hide[d];b.classList.toggle('off',!!MV.hide[d]);
  document.querySelectorAll('#pins button[data-d="'+d+'"]').forEach(x=>x.classList.toggle('dim',!!MV.hide[d]));kickMap()});
 $('listT').addEventListener('click',()=>{MV.alt=!MV.alt;$('mapgrid').classList.toggle('alt',MV.alt);$('listT').classList.toggle('on',MV.alt);setTimeout(()=>{mapSize();setView(MV.tz,MV.tcx,MV.tcy)},30)});
}
