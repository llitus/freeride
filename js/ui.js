// Freeride Summit · HUD, map, minimap, pickers, building and rider name
const say=(t,s,cls)=>{$('trick').innerHTML='<div class="t '+(cls||'')+'">'+t+'</div>'+(s?'<div class="s">'+s+'</div>':'');trickT=2.4};let trickT=0,toastT=0;
const toast=t=>{const e=$('toast');e.textContent=t;e.style.opacity=1;toastT=2.6};

function regionName(x,z){const h=hAt(x,z);
 // New areas beyond the old core.
 if(Math.max(Math.abs(x),Math.abs(z))>1250){
  if(x<-1250&&z>-1150)return h>560?'Gamsspitze':z>500?'Westtal':'Gamskar';
  if(z<-1150&&x<0)return h>650?'Weißgrat':x>-1000&&z>-1750?'Weißbach-Becken':'Gletscherhang';
  if(x>1250&&z<850)return h>620?'Hochkogel':z>-100&&x<2050?'Kogeltal':x>2350&&z>-200?'Kogelkopf':'Ostflanke';
  if(x>1100&&z>=850)return h>240?'Sonnleiten':'Sonnleiten-Tal';
  if(z<-1250)return 'Nordbogen';
  return 'Hinterland'}
 if(z>800)return 'Village';if(h>470)return 'High Ridge';if(z<-420)return x<-150?'North-West Bowl':x>330?'North-East Face':'North Face';if(x<-620)return 'West Face';if(x<-110)return 'South-West Valley';if(x>640)return 'East Spur';if(x>260)return 'East Valley';return 'Central Spur'}
function zoneInfo(){const v=vIdx(P.p.x,P.p.z),z=ZONE[v];if(featH(P.p.x,P.p.z)>.05&&z===3)return PISTES[3];return z>=0?PISTES[z]:null}
let hudT=0;
function updateHUD(dt){
 trickT-=dt;if(trickT<=0)$('trick').innerHTML='';toastT-=dt;if(toastT<=0)$('toast').style.opacity=0;
 const sp=P.v.length()*3.6;$('spd').textContent=Math.round(sp);$('spdbar').firstChild.style.width=clamp(sp/130*100,0,100)+'%';$('vig').style.opacity=clamp((sp-65)/115,0,.45);
 $('charge').style.opacity=P.charge>.02?1:0;$('charge').firstChild.style.width=P.charge*100+'%';
 if(P.charge>.02){const q=P.pre,t=[q.s?(q.s>0?'◀ Spin':'Spin ▶'):'',q.f?(q.f>0?'Frontflip':'Backflip'):'',q.g>=0?['Mute','Tail','Safety','Japan'][q.g]+' grab':''].filter(Boolean).join(' · ');$('chl').textContent=t;$('chl').style.opacity=t?1:0}else $('chl').style.opacity=0;
 $('combo').textContent=[P.combo>1&&P.comboT>0?'COMBO ×'+P.combo:'',liftBonus>0?'LIFT ×2':''].filter(Boolean).join(' · ');
 if(P.run)$('tTime').textContent=fmtT(P.run.t);
 hudT-=dt;if(hudT>0)return;hudT=.15;
 const z=P.mode==='lift'?null:zoneInfo();const zi=$('zone');zi.firstChild.style.background=P.mode==='lift'?'#c4142a':z?z.col:'#ffffff';zi.lastChild.textContent=P.mode==='lift'?P.lift.name:z?(z.key==='powder'?z.name+' · off-piste':z.name):regionName(P.p.x,P.p.z);
 $('sAlt').textContent=(Math.round(P.p.y+1460)).toLocaleString('de-DE')+' m';$('sScore').textContent=P.score.toLocaleString('de-DE');$('sAir').textContent=P.lastAir>.2?P.lastAir.toFixed(2)+' s':'–';drawMini()}

// Map coordinates stay 800 units wide; the base images are drawn sharper (MR pixels) because the world grew.
const MW=800,MR=MOBILE?1200:1600,mapBase=document.createElement('canvas'),miniBase=document.createElement('canvas');mapBase.width=mapBase.height=miniBase.width=miniBase.height=MR;const MS=2*WORLD/MW,mp=(x,z)=>[(x+WORLD)/MS,(z+WORLD)/MS];let PINS=[];
function genMap(){const PCOLS=PISTES.map(p=>new T.Color(p.col));const bx=mapBase.getContext('2d'),im=bx.createImageData(MR,MR),Ld=new V3(-.6,.7,-.4).normalize(),RS=2*WORLD/MR;
 for(let py=0;py<MR;py++)for(let px=0;px<MR;px++){const x=-WORLD+(px+.5)*RS,z=-WORLD+(py+.5)*RS,v=vIdx(x,z),h=bil(HG,x,z),gx=(bil(HG,x+RS,z)-bil(HG,x-RS,z))/(2*RS),gz=(bil(HG,x,z+RS)-bil(HG,x,z-RS))/(2*RS),l=Math.hypot(gx,1,gz),sh=clamp(.55+.75*((-gx*Ld.x+Ld.y-gz*Ld.z)/l),.45,1.25);
  let r=236,g=242,b=252;const sl=1-1/l;if(sl>.28){r=150;g=145;b=140}if(DENS[v]>.3){r=lerp(r,95,.45);g=lerp(g,128,.45);b=lerp(b,112,.45)}
  const zn=ZONE[v];if(zn>=0&&EDGE[v]<0){const c=PCOLS[zn];const a=PISTES[zn].groom?.62:.3;r=lerp(r,c.r*255,a);g=lerp(g,c.g*255,a);b=lerp(b,c.b*255,a)}
  const h2=bil(HG,x+RS,z),h3=bil(HG,x,z+RS);let c=1;if(Math.floor(h/25)!==Math.floor(h2/25)||Math.floor(h/25)!==Math.floor(h3/25))c=.93;const o=(py*MR+px)*4;im.data[o]=r*sh*c;im.data[o+1]=g*sh*c;im.data[o+2]=b*sh*c;im.data[o+3]=255}
 bx.putImageData(im,0,0);bx.setTransform(MR/MW,0,0,MR/MW,0,0);
 bx.fillStyle='rgba(30,60,45,.55)';TREES.forEach((t,i)=>{if(i%3)return;const[a,b]=mp(t.x,t.z);bx.fillRect(a-.8,b-.8,1.6,1.6)});
 bx.lineJoin='round';bx.lineCap='round';
 for(const p of PISTES){bx.beginPath();for(let i=0;i<=p.n;i++)bx.lineTo(...mp(p.X[i],p.Z[i]));bx.lineWidth=8;bx.strokeStyle='#ffffffdc';bx.stroke();bx.lineWidth=5;bx.strokeStyle=p.col;bx.stroke()}
 miniBase.getContext('2d').drawImage(mapBase,0,0);
 bx.setLineDash([7,5]);bx.lineWidth=1.6;bx.strokeStyle='#1a1d2299';LIFTDATA.forEach(L=>{const[a,b]=mp(L.ax,L.az),[c,d]=mp(L.bx,L.bz);bx.beginPath();bx.moveTo(a,b);bx.lineTo(c,d);bx.stroke()});bx.setLineDash([]);
 PINS=[...PISTES.map(p=>{const a=pisteAt(p,10);return{n:p.name,col:p.col,x:a.x,z:a.z,yaw:Math.atan2(a.dx,a.dz)}}),...LIFTDATA.map(L=>({n:L.name+' · '+liftType(L),col:L.kind==='tow'?'#207878':L.kind==='cabin'?'#bc3f14':'#c4142a',x:L.ax+L.dx*4-L.px*12,z:L.az+L.dz*4-L.pz*12,lift:1})),{n:'Village',col:'#7a4e2d',x:0,z:880}];
 // List order: green → blue → red → purple → black, then ungroomed and parks, then lifts.
 PIN_ORDER=[...PISTES.map((p,i)=>i).sort((a,b)=>DIFFORDER.indexOf(PISTES[a].diff)-DIFFORDER.indexOf(PISTES[b].diff)||a-b),...PINS.map((p,i)=>i).slice(PISTES.length)];
 PIN_ORDER.forEach((i,n)=>PINS[i].number=n+1);
 let last='';
 $('pins').innerHTML=PIN_ORDER.map(i=>{const p=PINS[i],grp=i<PISTES.length?PISTES[i].diff:'lift';let head='';
  if(grp!==last){last=grp;head='<h4>'+(grp==='lift'?'LIFTE &amp; DORF':'<span class="dot" style="background:'+DIFF[grp][0]+'"></span>'+DIFF[grp][1].toUpperCase()+' · '+DIFF[grp][2].toUpperCase())+'</h4>'}
  return head+'<button data-i="'+i+'"><i style="background:'+p.col+(grp==='gelb'?';color:#1a1404':'')+'">'+p.number+'</i>'+p.n+'</button>'}).join('')}
let PIN_ORDER=[];
function drawMap(hov){
 const c=$('mc').getContext('2d'),scale=zoom;
 // Zoom in around the selected run, lift or cursor, without leaving the map.
 const f=cursor||PINS[pin]||{x:0,z:0},hv=MW/2/scale,[fx,fy]=mapCenter||mp(f.x,f.z);mapView={scale,ox:clamp(fx,hv,MW-hv),oy:clamp(fy,hv,MW-hv)};
 c.save();c.translate(MW/2,MW/2);c.scale(scale,scale);c.translate(-clamp(fx,hv,MW-hv),-clamp(fy,hv,MW-hv));c.drawImage(mapBase,0,0,MW,MW);
 if(!cursor&&PISTES[pin]){
  const route=PISTES[pin];c.beginPath();for(let i=0;i<=route.n;i++)c.lineTo(...mp(route.X[i],route.Z[i]));c.lineWidth=8/scale;c.strokeStyle='#11283b';c.stroke();c.lineWidth=4/scale;c.strokeStyle='#ffce21';c.stroke()
 }
 const dot=i=>{
  const p=PINS[i],[a,b]=mp(p.x,p.z),active=!cursor&&pin===i,small=i>=PISTES.length&&!active;
  c.fillStyle=p.col;c.strokeStyle=active?'#ffce21':'#fff';c.lineWidth=(active?4:1.7)/scale;c.beginPath();c.arc(a,b,(small?5:active?15:12)/scale,0,TAU);c.fill();c.stroke();
  if(!small){c.fillStyle='#fff';c.font='bold '+14/scale+'px Arial';c.textAlign='center';c.fillText(p.number,a,b+5/scale)}
 };
 PINS.forEach((p,i)=>{if(i!==pin)dot(i)});dot(pin);paintPeers(c,1,scale);
 const [a,b]=mp(P.p.x,P.p.z);c.save();c.translate(a,b);c.scale(1/scale,1/scale);c.rotate(PI-P.yaw);c.fillStyle='#ff3b30';c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.moveTo(0,-12);c.lineTo(8,9);c.lineTo(0,5);c.lineTo(-8,9);c.closePath();c.fill();c.stroke();c.restore();
 if(cursor){const [x,z]=mp(cursor.x,cursor.z);c.beginPath();c.arc(x,z,11/scale,0,TAU);c.strokeStyle='#152c47';c.lineWidth=6/scale;c.stroke();c.strokeStyle='#ffce21';c.lineWidth=3/scale;c.stroke()}
 c.restore()
}
const mmc=$('mm').getContext('2d');
function drawMini(){const k=2.64*WORLD/1720,[px,py]=mp(P.p.x,P.p.z),W=312;mmc.save();mmc.clearRect(0,0,W,W);mmc.beginPath();mmc.arc(W/2,W/2,W/2,0,TAU);mmc.clip();mmc.fillStyle='#dfe8f3';mmc.fillRect(0,0,W,W);mmc.translate(W/2,W/2);mmc.rotate(PI+cs.yaw);mmc.translate(-px*k,-py*k);mmc.drawImage(miniBase,0,0,MW*k,MW*k);paintPeers(mmc,k,1);mmc.restore();edgePeers(px,py,k,W);
 mmc.fillStyle='#ff3b30';mmc.strokeStyle='#fff';mmc.lineWidth=3;mmc.beginPath();mmc.moveTo(W/2,W/2-16);mmc.lineTo(W/2+11,W/2+13);mmc.lineTo(W/2,W/2+6);mmc.lineTo(W/2-11,W/2+13);mmc.closePath();mmc.fill();mmc.stroke()}
let mapHov=null;
function mapOn(){return $('map').classList.contains('on')}
let cursor=null;
let draft=4,zoom=1,mapCenter=null,mapView=null;
function zoomMap(f){zoom=clamp(zoom*f,1,5);if(zoom===1)mapCenter=null;markPin(false)}
let picker='',row=0,kitDraft=null;
const choices=[4,0,1,2,3];
function drawPicker(){
 if(picker==='sound'){drawSound();return}
 const isMode=picker==='mode';
 const page=isMode?'Spielmodus':'Ausrüstung',details=isMode?modes[choices[row]][1]:gearHint();
 const body=isMode?choices.map((m,i)=>'<div class="pickrow '+(row===i?'on':'')+'"><strong>'+(i+1)+'</strong><b>'+modes[m][0]+'</b><em>'+(m===mode?'Aktiv':'')+'</em></div>').join(''):gearPreview();
 $('pickcard').innerHTML='<small>FREERIDE　/　'+(isMode?current().name.toUpperCase():'WERKSTATT')+'</small><h2>'+page+'</h2>'+body+'<p>'+details+'</p><footer><span>W S wählen · '+(isMode?'1–5 wählen':'A D ändern')+'</span><b>F '+(isMode&&mode!==choices[row]?'Neustart':'Übernehmen')+'</b><span>'+(isMode?'G':'I')+' zurück</span></footer>'
}
function openPicker(which){
 releaseAll();$('help').classList.remove('on');picker=which;row=which==='mode'?choices.indexOf(mode):0;
 kitDraft={...gear,outfit:OUTFITS.indexOf(OUT)};$('picker').hidden=false;drawPicker()
}
function closePicker(){picker='';$('picker').hidden=true;releaseAll()}
function pickKey(c){
 if(picker==='crew'){crewKey(c);return}
 if(picker==='sound'){soundKey(c);return}
 const m=picker==='mode',n=m?choices.length:6;
 if(c==='Escape'||c===(m?'KeyG':'KeyI')){closePicker();return}
 if(c==='KeyM'){closePicker();openMap();return}
 if(c==='KeyG'||c==='KeyI'){openPicker(c==='KeyG'?'mode':'gear');return}
 if(c==='KeyU'){openPicker('sound');return}
 if(!m&&c==='KeyO'&&!done){closePicker();dress(true,false);return}
 if(c==='KeyF'||c==='Enter'||c==='Space'){
  closePicker();
  if(m){const next=choices[row];store.set('preferredMode',next);if(next!==mode||done){mode=next;go()}}
  else applyGear(kitDraft);
  return
 }
 if(c==='KeyW'||c==='ArrowUp')row=(row+n-1)%n;
 if(c==='KeyS'||c==='ArrowDown')row=(row+1)%n;
 if(m&&/^Digit[1-5]$/.test(c))row=Number(c.slice(-1))-1;
 if(!m&&/^Digit[1-9]$/.test(c)){row=5;kitDraft.outfit=Number(c.slice(-1))-1}
 const dir=['KeyA','ArrowLeft'].includes(c)?-1:['KeyD','ArrowRight'].includes(c)?1:0;
 if(dir){if(m)row=(row+n+dir)%n;else cycleGear(dir)}
 drawPicker()
}
function drawMapHint(){
 $('zoom').textContent=zoom>1?'Gesamt · Z':'Zoom · Z'
}
function markPin(scroll=true){
 const a=cursor||PINS[pin];
 const all=Array.from($('pins').querySelectorAll('button')).sort((a,b)=>+a.dataset.i-b.dataset.i);
 all.forEach((b,i)=>b.classList.toggle('active',!cursor&&i===pin));
 if(scroll&&!cursor){const b=all[pin],box=$('maplist'),rect=b.getBoundingClientRect(),outer=box.getBoundingClientRect();if(rect.bottom>outer.bottom)box.scrollTop+=rect.bottom-outer.bottom+3;else if(rect.top<outer.top)box.scrollTop-=outer.top-rect.top+3}
 drawMapHint();drawMap([a.x,a.z]);
 const p=cursor?null:PISTES[pin],rec=p?records[p.key+'_'+draft]:null;
 $('mi').textContent=(a.n||'Freier Punkt')+'  ·  '+(p?(p.L/1000).toFixed(2).replace('.',',')+' km  ·  ↓ '+Math.round(p.G[0]-p.G[p.n])+' m':'Höhe '+Math.round(hAt(a.x,a.z)+1460)+' m')+(p?' · '+diffName(p)+' · '+p.label:'');
 $('tip').textContent=(p?'W S Piste · I J K L frei · '+modes[draft][0]+' (G)':'Lifte und freie Punkte starten im freien Fahren.')+(rec==null?'':' · Rekord '+(draft===2?rec+' Pkt.':fmtT(rec)));
 $('fly').innerHTML=(a.lift?'Lift nehmen':'Hier starten')+' <small>F</small>'
}
function openMap(){
 if(!started)return;
 $('help').classList.remove('on');releaseAll();cursor=null;pin=sel;draft=store.get('preferredMode',mode);zoom=1;mapCenter=null;
 $('map').classList.add('on');markPin()
}
function closeMap(){$('map').classList.remove('on');cursor=null;releaseAll()}
function focusPin(i){
 pin=i;cursor=null;mapCenter=null;
 markPin()
}
function travel(a,i){
 if(!a)return;
 if(PISTES[i])store.set('preferredMode',draft);mode=PISTES[i]?draft:4;if(PISTES[i])sel=i;
 go();
 if(i<0||i>=PISTES.length){
  if(a.lift){const l=LIFTDATA[i-PISTES.length];teleport(l.load.x,l.load.z,Math.atan2(l.dx,l.dz));checkLifts();waiting=false;$('ready').style.display='none'}
  else{const q=freeSpot(a.x,a.z,a.yaw,1);teleport(q.x,q.z,a.yaw);stand(a.n||'Freies Gelände')}
 }
}
function mapKey(c){
 if(c==='KeyG'){closeMap();openPicker('mode');return}
 if(['KeyM','Escape'].includes(c)){closeMap();return}
 if(['KeyF','Enter','Space'].includes(c)){travel(cursor||PINS[pin],cursor?-1:pin);return}
 if(c==='KeyZ'){zoom=zoom>1?1:2.4;mapCenter=null;markPin(false);return}
 if(['Equal','NumpadAdd','BracketRight'].includes(c)){zoomMap(1.4);return}if(['Minus','NumpadSubtract','Slash'].includes(c)){zoomMap(1/1.4);return}
 const delta={KeyI:[0,-1],KeyK:[0,1],KeyJ:[-1,0],KeyL:[1,0]}[c];
 if(delta){const a=cursor||PINS[pin];cursor={x:clamp(a.x+delta[0]*24,-WORLD+20,WORLD-20),z:clamp(a.z+delta[1]*24,-WORLD+20,WORLD-20)};markPin();return}
 if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(c)){const n=PIN_ORDER.length,at=Math.max(0,PIN_ORDER.indexOf(pin));focusPin(PIN_ORDER[(at+(['ArrowDown','KeyS'].includes(c)?1:-1)+n)%n])}
}
const BUILT=[];
function buildObj(t,x,z,dx,dz,save=true){let o={t,x,z,dx,dz};
 if(t==='k1'||t==='k2'){const p=t==='k1'?[2.4,9.5,9,14,5]:[3.6,13.5,14,20,6];const f=regFeat(mkJump(x,z,dx,dz,...p));buildOverlay(f);o.f=f}
 else if(t==='bx'||t==='rl'){o.r=mkRail(t==='bx'?'box':'rail',x,z,dx,dz,t==='bx'?10:12,t==='bx'?.45:.85)}
 else if(t==='tr'){const g=new T.Mesh(treeMeshes[0].geometry,treeMeshes[0].material);const h=hAt(x,z);g.position.set(x,h-.15,z);g.scale.setScalar(1.1);g.castShadow=true;scene.add(g);o.m=g;o.c=addCol(x,z,.55,h+7)}
 BUILT.push(o);if(save)store.set('fs3d_build',BUILT.map(b=>[b.t,b.x,b.z,b.dx,b.dz]));return o}
function build(t){if(t==='z'){const o=BUILT.pop();if(!o)return;if(o.f)unregFeat(o.f);if(o.r)removeRail(o.r);if(o.m){scene.remove(o.m);remCol(o.c)}store.set('fs3d_build',BUILT.map(b=>[b.t,b.x,b.z,b.dx,b.dz]));toast('Entfernt');return}
 if(P.mode!=='ski'){toast('Zum Bauen auf den Schnee stellen');return}const fx=Math.sin(P.yaw),fz=Math.cos(P.yaw),d=t[0]==='k'?22:t==='tr'?9:12;buildObj(t,P.p.x+fx*d,P.p.z+fz*d,fx,fz);toast({k1:'Mittlerer Kicker',k2:'Großer Kicker',bx:'Box',rl:'Rail',tr:'Baum'}[t]+' platziert')}

const BK={Digit1:'k1',Digit2:'k2',Digit3:'bx',Digit4:'rl',Digit5:'tr',KeyZ:'z'};
const actions={KeyJ:'Space'},heldTouches=new Map();
function releaseAll(){
 for(const dict of [K,KP,KR])for(const c in dict)delete dict[c];
 heldTouches.clear();document.querySelectorAll('#touch b').forEach(b=>b.classList.remove('held'));
 P.charge=0
}
function launch(speed){
 Object.assign(P,{steer:0,edge:0,tuck:0,brake:0,skidT:0,skid:0,pushT:0,latA:0,combo:0,comboT:0,impact:0,lateC:0});
 P.v.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).projectOnPlane(P.n).setLength(speed);
 cs.triOK=false;camSnap=true;camShake=0;hudT=0
}
function resumePlay(){paused=false;$('pause').style.display='none';if(AC.ctx&&AC.ctx.state==='suspended')AC.ctx.resume()}
function returnToSnow(){
 releaseAll();
 if(race){raceBack();return}
 if(P.mode==='lift'){const l=P.lift;teleport(l.bx-l.px*12,l.bz-l.pz*12);stand(l.name);return}
 let best=Infinity,target;
 for(const p of PISTES)for(let i=0;i<=p.n;i++){
  const d=(P.p.x-p.X[i])**2+(P.p.z-p.Z[i])**2;
  if(d<best){best=d;target=pisteAt(p,clamp(i*p.ds-5,9,p.L-45))}
 }
 const start=P.start;teleport(target.x,target.z,Math.atan2(target.dx,target.dz));P.start=start;stand(zoneInfo()?.name)
}
// A display name is required on each visit. Nothing is transmitted before confirmation.
let riderName='',naming=true,crewPage=0;
function askName(){
 releaseAll();naming=true;$('identity').hidden=false;
 const field=$('riderName');field.value=riderName||store.get('alpinNick9','');
 $('nameError').textContent='';field.focus?.();field.select?.()
}
function submitName(){
 const field=$('riderName'),name=field.value.trim();
 if(!/^[A-Za-z0-9ÄÖÜäöüß_-]{1,16}$/.test(name)){
  $('nameError').textContent='Bitte 1–16 Zeichen eingeben. Erlaubt sind Buchstaben, Zahlen, _ und -.';return
 }
 riderName=name;steez=clamp(Math.round(Number(store.get(steezKey(),0))||0),0,2147483647);store.set('alpinNick9',name);naming=false;
 field.blur?.();$('identity').hidden=true;releaseAll();nextSync=0;liveLabel()
}
function roster(){
 const sorted=Array.from(peers.values()).sort((a,b)=>a.name.localeCompare(b.name,'de'));
 const size=innerHeight<560?3:innerHeight<740?6:9,pages=Math.max(1,Math.ceil(sorted.length/size));
 crewPage=clamp(crewPage,0,pages-1);
 const rows=sorted.slice(crewPage*size,crewPage*size+size);crewRows=rows;
 const own='<div class="crew me"><b>'+riderName+' · Du</b><span>'+steez.toLocaleString('de-DE')+' Steez · '+['Ski','Snowboard','Schneemobil'][gear.board]+'</span></div>';
 const names=rows.map((p,i)=>'<div class="crew" data-n="'+i+'"><b>'+(i<9?'<kbd>'+(i+1)+'</kbd>':'')+p.name+'</b><span>'+p.s[26].toLocaleString('de-DE')+' Steez · '+(p.s[10]?'Snowboard':'Ski')+' · '+Math.round(p.pos.distanceTo(P.p))+' m'+(p.ping?' · '+p.ping+' ms':'')+'</span></div>').join('');
 $('pickcard').innerHTML='<small>FREERIDE　/　LIVE</small><h2>Am Berg · '+(sorted.length+1)+'</h2>'+own+names+
 '<p>'+(!netOK?(failures?'Keine Verbindung · neuer Versuch läuft …':'Verbindung zum Berg wird aufgebaut …'):!sorted.length?'Gerade bist du allein am Berg. Alle, die das Spiel öffnen, landen automatisch hier.':(pages>1?'W S blättern · '+(crewPage+1)+' / '+pages+' · ':'')+'1–9 zu einem Fahrer beamen · Y zuschauen')+'</p><footer><span>N Name ändern · T Chat</span><b>1–9 beamen</b><span>Z zurück</span></footer>'
}
let crewRows=[];
function crewKey(c){
 if(c==='KeyZ'||c==='Escape'||c==='Enter'){closePicker();return}
 if(c==='KeyM'){closePicker();openMap();return}
 if(c==='KeyN'){closePicker();askName();return}
 if(c==='KeyT'){closePicker();openChat();return}
 if(c==='KeyY'){closePicker();spectate();return}
 if(/^Digit[1-9]$/.test(c)){beamTo(crewRows[Number(c.slice(-1))-1]);return}
 if(c==='KeyS'||c==='ArrowDown')crewPage++;
 if(c==='KeyW'||c==='ArrowUp')crewPage--;
 roster()
}

