// Messhilfe für Pisten und Lifte, nur im Browser auf localhost (das Spiel lädt sie nicht):
//   await DEV.start(); paused=true; (0,eval)(await (await fetch('/tools/measure.js')).text());
//   measure('Peak Three Lift',['Donnergrat','Falkengrat'])   Steigung, Seitenkanten, Tore, Hindernisse, Sesselhöhe
//   testRides('Peak Three Lift',['Donnergrat'])              gelenkte Probefahrt von der Bergstation, meldet Stürze
//   await mapShot('name',590,-340,190)                       Karte mit Hangneigung (Mitte x, z, halbe Breite) an tools/receive.cjs
// Grenzen aus dem Test „lengthened runs“: MAX höchstens 1.05, up höchstens 0.4, blocked leer.
globalThis.mapShot=async(name,cx,cz,R,px=900,marks=[],lines=[])=>{const c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d'),im=g.createImageData(px,px),s=2*R/px;
for(let j=0;j<px;j++)for(let i=0;i<px;i++){const x=cx-R+i*s,z=cz-R+j*s,h=hAt(x,z),hx=hAt(x+4,z)-hAt(x-4,z),hz=hAt(x,z+4)-hAt(x,z-4),sl=Math.hypot(hx,hz)/8,ang=Math.atan(sl)*57.3;
let sh=clamp(.85+(-hx+hz*.6)/8*.5,.6,1.1);let r,gg,b;
if(ang<12){r=245;gg=248;b=255}else if(ang<20){r=190;gg=225;b=255}else if(ang<27){r=255;gg=235;b=150}else if(ang<35){r=255;gg=175;b=120}else{r=230;gg=120;b=220}
const ct=(h%10)<s*Math.max(1,sl)*1.1?((h%50)<s*Math.max(1,sl)*1.1*1.2?.45:.75):1;const k=(j*px+i)*4;im.data[k]=r*sh*ct;im.data[k+1]=gg*sh*ct;im.data[k+2]=b*sh*ct;im.data[k+3]=255}
g.putImageData(im,0,0);const P2=(x,z)=>[(x-cx+R)/s,(z-cz+R)/s];
PISTES.forEach((q,i)=>{g.lineWidth=Math.max(1.5,2*q.w/s);g.globalAlpha=.25;g.strokeStyle='#336';g.beginPath();for(let t=0;t<=q.n;t+=2){const [a,b]=P2(q.X[t],q.Z[t]);t?g.lineTo(a,b):g.moveTo(a,b)}g.stroke();g.globalAlpha=1;
 g.lineWidth=2;g.strokeStyle=q.diff==='pink'?'#c0e':q.diff==='schwarz'?'#000':q.diff==='rot'?'#d00':q.diff==='blau'?'#03d':q.diff==='gruen'?'#090':q.diff==='lila'?'#70a':'#a60';g.beginPath();for(let t=0;t<=q.n;t+=2){const [a,b]=P2(q.X[t],q.Z[t]);t?g.lineTo(a,b):g.moveTo(a,b)}g.stroke();
 for(let t=0;t<=q.n;t+=Math.round(120/q.ds)){const [a,b]=P2(q.X[t],q.Z[t]);if(a>0&&a<px&&b>0&&b<px){g.fillStyle='#000';g.font='bold 13px sans-serif';g.fillText(PINS[i].number+(t?'':'▶'),a+4,b-4)}}});
g.lineWidth=3;g.setLineDash([7,5]);LIFTDATA.forEach((L,i)=>{const [a,b]=P2(L.ax,L.az),[cc,d]=P2(L.bx,L.bz);g.strokeStyle='#222';g.beginPath();g.moveTo(a,b);g.lineTo(cc,d);g.stroke();g.fillStyle='#000';g.font='bold 15px sans-serif';g.fillText('L'+PINS[PISTES.length+i].number,(a*.3+cc*.7)+6,(b*.3+d*.7));
 try{const e=liftExit(L),[ex,ey]=P2(e.x,e.z);g.fillStyle='#0c0';g.fillRect(ex-4,ey-4,8,8)}catch(_){}});g.setLineDash([]);
for(const pts of lines){g.strokeStyle='#0aa';g.lineWidth=3;g.beginPath();pts.forEach(([x,z],k)=>{const [a,b]=P2(x,z);k?g.lineTo(a,b):g.moveTo(a,b)});g.stroke()}
for(const [x,z,t] of marks){const [a,b]=P2(x,z);g.fillStyle='#0ff';g.fillRect(a-4,b-4,8,8);g.fillStyle='#000';g.font='bold 13px sans-serif';g.fillText(t,a+6,b+4)}
g.fillStyle='#000';g.font='12px sans-serif';for(let v=Math.ceil((cx-R)/50)*50;v<cx+R;v+=50){const [a]=P2(v,0);g.fillRect(a,0,1,v%100?4:8);if(!(v%100))g.fillText(v,a+2,20)}for(let v=Math.ceil((cz-R)/50)*50;v<cz+R;v+=50){const [,b]=P2(0,v);g.fillRect(0,b,v%100?4:8,1);if(!(v%100))g.fillText(v,10,b+4)}
await fetch('http://localhost:8767/'+name+'.png',{method:'POST',body:c.toDataURL('image/png')});return 'ok'};
globalThis.meas=names=>{const o=['errs '+DEV.errors.length+' '+DEV.errors.slice(0,2).join(';')];for(const n of names){const p=PISTES.find(q=>q.name===n);const I=p.headInfo,h=s=>{const q=pisteAt(p,s);return hAt(q.x,q.z)};let mx=0,up=0,dev=0;for(let s=-p.h0;s<(p.join||0)+15;s+=3){mx=Math.max(mx,(h(s)-h(s+15))/15);up=Math.max(up,h(s+3)-h(s));dev=Math.max(dev,Math.abs(h(s)-pisteG(p,s)))}
const r=[];for(let s=-p.h0;s<(p.join||0)+20;s+=12){const q=pisteAt(p,s);r.push(Math.round(s+p.h0)+':'+Math.round(h(s))+'/'+Math.round(pisteG(p,s))+(HGO?'~'+Math.round(bil(HGO,q.x,q.z)):'')+'('+((h(s)-h(s+15))/15).toFixed(2)+')')}
o.push(n+' hl'+Math.round(p.hl)+' MAX '+mx.toFixed(2)+' up '+up.toFixed(2)+' dev '+dev.toFixed(1)+' cut '+I.cut.toFixed(1)+' fill '+I.fill.toFixed(1)+' _start '+Math.round(p._start)+' startS '+Math.round(startS(p))+' | '+r.join(' '))}return o.join('\n')};
globalThis.measure=(lift,names)=>{const o=[meas(names)],L=LIFTDATA.find(l=>l.name===lift),e=liftExit(L);
 o.push('exit '+[e.x,e.z,hAt(e.x,e.z)].map(Math.round)+' upper '+Math.round(L.upper.y)+' lower '+Math.round(L.lower.y));
 for(const n of names){const p=PISTES.find(q=>q.name===n),g=pisteAt(p,p._start),r=[];
  // steepest side slope within 40 m, every 15 m along the new part
  for(let u=10;u<p.hl;u+=15){const a=pisteAt(p,u-p.h0),h=d=>hAt(a.x-a.dz*d,a.z+a.dx*d);let m=0,at=0;for(let d=-40;d<40;d++){const q=Math.abs(h(d+3)-h(d))/3;if(q>m){m=q;at=d}}r.push(u+':'+m.toFixed(1)+'@'+at)}
  o.push(n+' key '+p.key+' gate '+[g.x,g.z].map(Math.round)+' side '+r.join(' '))}
 const bad=[];for(const p of PISTES.filter(p=>p.head))for(let s=-p.h0+3;s<(p.join||0);s+=3){const q=pisteAt(p,s);if(solidNear(q.x,q.z,1.2))bad.push(p.name+' '+[q.x,q.z].map(Math.round))}
 o.push('blocked '+bad.join(' | '));
 const r=[];for(let s=20;s<L.len-14;s+=20){const x=L.ax+L.dx*s,z=L.az+L.dz*s;r.push(Math.round(s)+':'+(rideHeight(L,s,x,z)-hAt(x,z)).toFixed(0))}
 o.push('chairs over the ground '+r.join(' '));return o.join('\n')};
globalThis.testRides=(lift,names)=>names.map(n=>{const e=liftExit(LIFTDATA.find(l=>l.name===lift)),p=PISTES.find(q=>q.name===n),a=pisteAt(p,-p.h0+4);applyGear({...gear,board:0});DEV.at(e.x,e.z,Math.atan2(a.x-e.x,a.z-e.z));let s=-p.h0,done=0;const end=(p.join||0)+30;
 const r=DEV.ride(45,{keys:[],steer:t=>{if(s>end){done=done||t;P.v.set(0,0,0);return}
  for(let k=0;k<12;k++){const q=pisteAt(p,s+2);if((P.p.x-q.x)*q.dx+(P.p.z-q.z)*q.dz>0)s+=2;else break}
  const v=P.v.length(),g=pisteAt(p,s+5+v*.6);let d=Math.atan2(g.x-P.p.x,g.z-P.p.z)-P.yaw;d=((d+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;const air=P.mode==='air';
  K.KeyA=!air&&d>.04?1:0;K.KeyD=!air&&d<-.04?1:0;K.KeyS=!air&&v>12?1:0;K.KeyW=!air&&v<9?1:0}});K.KeyS=K.KeyW=K.KeyA=K.KeyD=0;return n+' '+Math.round(s)+'/'+end+' in '+done.toFixed(0)+' s crashes '+JSON.stringify(r.crashes)}).join('\n');
