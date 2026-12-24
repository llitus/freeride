// Freeride · HUD, map, minimap, pickers, building and rider name
const say=(t,s,cls)=>{$('trick').innerHTML='<div class="t '+(cls||'')+'">'+t+'</div>'+(s?'<div class="s">'+s+'</div>':'');trickT=2.4};let trickT=0,toastT=0;
const toast=t=>{const e=$('toast');e.textContent=t;e.style.opacity=1;toastT=2.6};

function regionName(x,z){const h=hAt(x,z);if(ZT)return Zirbe.region(x,z,h);
 // New areas beyond the old core.
 if(Math.max(Math.abs(x),Math.abs(z))>1250){
  if(x<-1250&&z>-1150)return h>560?'Gamsspitze':z>500?'Westtal':'Gamskar';
  if(z<-1150&&x<0)return h>650?'Weißgrat':x>-1000&&z>-1750?'Weißbach-Becken':'Gletscherhang';
  if(x>1250&&z<850)return h>620?'Hochkogel':z>-100&&x<2050?'Kogeltal':x>2350&&z>-200?'Kogelkopf':'Ostflanke';
  if(x>1100&&z>=850)return h>240?'Sonnleiten':'Sonnleiten-Tal';
  if(z<-1250)return 'Nordbogen';
  return 'Hinterland'}
 if(z>800)return 'Village';if(h>470)return 'High Ridge';if(z<-420)return x<-150?'North-West Bowl':x>330?'North-East Face':'North Face';if(x<-620)return 'West Face';if(x<-110)return 'South-West Valley';if(x>640)return 'East Spur';if(x>260)return 'East Valley';return 'Central Spur'}
function zoneInfo(){const v=vIdx(P.p.x,P.p.z),z=ZONE[v];if(!ZT&&featH(P.p.x,P.p.z)>.05&&z===3)return PISTES[3];return z>=0?PISTES[z]:null}
let hudT=0;
function updateHUD(dt){
 trickT-=dt;if(trickT<=0)$('trick').innerHTML='';toastT-=dt;if(toastT<=0)$('toast').style.opacity=0;
 const sp=P.v.length()*3.6;$('spd').textContent=Math.round(sp);$('vig').style.opacity=clamp((sp-65)/115,0,.45);
 $('charge').style.opacity=P.charge>.02?1:0;$('charge').firstChild.style.width=P.charge*100+'%';
 if(P.charge>.02){const q=P.pre,t=[q.s?(q.s>0?'◀ Spin':'Spin ▶'):'',q.f?(q.f>0?'Frontflip':'Backflip'):'',q.g>=0?['Mute','Tail','Safety','Japan'][q.g]+' grab':''].filter(Boolean).join(', ');$('chl').textContent=t;$('chl').style.opacity=t?1:0}else $('chl').style.opacity=0;
 $('combo').textContent=[P.combo>1&&P.comboT>0?'COMBO ×'+P.combo:'',liftBonus>0?'LIFT ×2':''].filter(Boolean).join(', ');
 if(P.run)$('tTime').textContent=fmtT(P.run.t);
 hudT-=dt;if(hudT>0)return;hudT=.15;
 const z=P.mode==='lift'?null:zoneInfo();const zi=$('zone');zi.firstChild.style.background=P.mode==='lift'?'#c4142a':z?z.col:'#ffffff';zi.lastChild.textContent=P.mode==='lift'?P.lift.name:z?(z.key==='powder'?z.name+', off-piste':z.name):regionName(P.p.x,P.p.z);
 $('sAlt').textContent=(Math.round(P.p.y+1460)).toLocaleString('en-US')+' m';$('sScore').textContent=P.score.toLocaleString('en-US');$('sAir').textContent=P.lastAir>.2?P.lastAir.toFixed(2)+' s':'–';
 const fin=!touchOn&&!race&&P.mode!=='lift'&&P.toFin||'';$('sFin').textContent=fin;$('sFin').hidden=$('sFinT').hidden=!fin;drawMini()}

// Map coordinates stay 800 units wide; the base images are drawn sharper (MR pixels) because the world grew.
const MW=800,MR=MOBILE?1280:2048,mapBase=document.createElement('canvas'),miniBase=document.createElement('canvas');mapBase.width=mapBase.height=miniBase.width=miniBase.height=MR;const MS=2*WORLD/MW,mp=(x,z)=>[(x+WORLD)/MS,(z+WORLD)/MS];let PINS=[];
let PIN_ORDER=[];
// Pin whose row in the trail map list stands for pin i: both lines of the Hochkogelbahn share one row.
const listPin=i=>{const L=LIFTDATA[i-PISTES.length];return L&&L.twin?PISTES.length+LIFTDATA.indexOf(L.mate):i};
const mmc=$('mm').getContext('2d');
function drawMini(){const k=2.64*WORLD/1720,[px,py]=mp(P.p.x,P.p.z),W=312;mmc.save();mmc.clearRect(0,0,W,W);mmc.beginPath();mmc.arc(W/2,W/2,W/2,0,TAU);mmc.clip();mmc.fillStyle='#dfe8f3';mmc.fillRect(0,0,W,W);mmc.translate(W/2,W/2);mmc.rotate(PI+cs.yaw);mmc.translate(-px*k,-py*k);mmc.drawImage(miniBase,0,0,MW*k,MW*k);paintPeers(mmc,k,1);mmc.restore();edgePeers(px,py,k,W);
 mmc.fillStyle='#ff3b30';mmc.strokeStyle='#fff';mmc.lineWidth=3;mmc.beginPath();mmc.moveTo(W/2,W/2-16);mmc.lineTo(W/2+11,W/2+13);mmc.lineTo(W/2,W/2+6);mmc.lineTo(W/2-11,W/2+13);mmc.closePath();mmc.fill();mmc.stroke()}
let mapHov=null;
function mapOn(){return $('map').classList.contains('on')}
let cursor=null;
let draft=4,zoom=1,mapCenter=null,mapView=null;
let picker='',row=0,kitDraft=null;
// The same strip on top of every menu (since 1.8.41): the key that opens a menu from the slope also leads there from any other menu.
const MENUS=[['KeyM','Map'],['KeyG','Mode'],['KeyI','Gear'],['KeyO','Outfits'],['KeyL','Boards'],['KeyZ','Riders'],['KeyN','Settings'],['KeyH','Help']];
const menuBar=now=>Lodge.inside()?'':'<nav class="mnav">'+MENUS.map(([k,t])=>'<button type="button" data-action="'+k+'"'+(k===now?' class="on" aria-current="page"':'')+'><kbd>'+k.slice(3)+'</kbd><span>'+t+'</span></button>').join('')+'</nav>';
function menuGo(c,now){
 if(c===now||Lodge.inside()||!MENUS.some(m=>m[0]===c))return false;
 if(picker){keepGear();closePicker()}closeHelp();closeBuild();if(wardrobe)dress(false);if(mapOn())closeMap();if(c==='KeyO')leaveFinish();
 uiKey(c);return true
}
// What the gear menu shows is what you ride: leaving it by any key keeps the choice.
function keepGear(){if(picker==='gear'&&(Object.keys(gear).some(k=>gear[k]!==kitDraft[k])||OUTFITS[kitDraft.outfit]!==OUT))applyGear(kitDraft)}
const choices=[4,0,1,2,3];
function drawPicker(){
 const isMode=picker==='mode';
 const page=isMode?'Game mode':'Gear',details=isMode?touchOn&&choices[row]===4?'Ride through a start gate for timing or explore the mountain your own way.':modes[choices[row]][1]:gearHint();
 const body=isMode?choices.map((m,i)=>'<div class="pickrow '+(row===i?'on':'')+'" data-row="'+i+'"><strong>'+(i+1)+'</strong><b>'+modes[m][0]+'</b><em>'+(m===mode?'Active':'')+'</em></div>').join(''):gearPreview();
 $('pickcard').innerHTML=menuBar(isMode?'KeyG':'KeyI')+'<h2>'+page+'</h2>'+body+'<p>'+details+'</p><footer><span>W S select, '+(isMode?'1–5 pick':'A D change')+'</span><b>F '+(isMode?mode!==choices[row]?'Restart':'Apply':'Done')+'</b>'+(isMode?'<span>G back</span>':'<span>O all outfits</span>')+'</footer>'+touchFoot(isMode?[['Escape','Back'],['KeyF',mode!==choices[row]?'Start':'Apply',1]]:[['KeyO','All outfits'],['KeyF','Done',1]])
}
function openPicker(which){
 releaseAll();$('help').classList.remove('on');picker=which;row=which==='mode'?choices.indexOf(mode):0;
 kitDraft={...gear,outfit:OUTFITS.indexOf(OUT)};$('picker').hidden=false;$('picker').classList.toggle('side',which==='settings');if(which==='settings')Settings.open();else drawPicker()
}
function closePicker(){picker='';$('picker').hidden=true;$('picker').classList.remove('side');releaseAll()}
function pickKey(c){
 if(menuGo(c,{mode:'KeyG',gear:'KeyI',settings:'KeyN',crew:'KeyZ'}[picker]))return;
 if(picker==='crew'){crewKey(c);return}
 if(picker==='settings'){Settings.key(c);return}
 const m=picker==='mode',n=m?choices.length:5;
 if(c==='Escape'||c===(m?'KeyG':'KeyI')){keepGear();closePicker();return}
 if(c==='KeyF'||c==='Enter'||c==='Space'){
  closePicker();
  if(m){const next=choices[row];store.set('preferredMode',next);if(next!==mode||done){mode=next;go()}}
  else applyGear(kitDraft);
  return
 }
 if(c==='KeyW'||c==='ArrowUp')row=(row+n-1)%n;
 if(c==='KeyS'||c==='ArrowDown')row=(row+1)%n;
 if(m&&/^Digit[1-5]$/.test(c))row=Number(c.slice(-1))-1;
 if(!m&&/^Digit[1-9]$/.test(c)){row=4;kitDraft.outfit=Number(c.slice(-1))-1}
 const dir=['KeyA','ArrowLeft'].includes(c)?-1:['KeyD','ArrowRight'].includes(c)?1:0;
 if(dir){if(m)row=(row+n+dir)%n;else cycleGear(dir)}
 drawPicker()
}
function markPin(scroll=true){
 const a=cursor||PINS[pin];
 const at=cursor?-1:listPin(pin);let b=null;
 for(const r of $('pins').querySelectorAll('button')){const on=+r.dataset.i===at;r.classList.toggle('active',on);if(on)b=r}
 if(scroll&&b){const box=$('maplist'),rect=b.getBoundingClientRect(),outer=box.getBoundingClientRect();if(rect.bottom+40>outer.bottom)box.scrollTop+=rect.bottom+40-outer.bottom;else if(rect.top-40<outer.top)box.scrollTop-=outer.top-rect.top+40}
 drawMapHint();drawMap([a.x,a.z]);
 const p=cursor?null:PISTES[pin],rec=p?records[p.key+'_'+draft]:null;
 $('mi').textContent=(a.n||'Free spot')+', '+(p?((p.L+(p.h0||0))/1000).toFixed(2)+' km, ↓ '+Math.round(p.G[0]-p.G[p.n])+' m':'Altitude '+Math.round(hAt(a.x,a.z)+1460)+' m')+(p?', '+diffName(p)+', '+p.label:'');
 $('tip').textContent=(p?touchOn?modes[draft][0]:'W S run, I J K L free, '+modes[draft][0]+' (G)':'Lifts and free spots start in free ride.')+(rec==null?'':', Record '+(draft===2?rec+' pts':fmtT(rec)));
 $('fly').innerHTML=(a.lift?'Take lift':'Start here')+' <small>F</small>'
}
function openMap(){
 if(!started)return;
 $('help').classList.remove('on');releaseAll();cursor=null;pin=sel;draft=store.get('preferredMode',mode);zoom=1;mapCenter=null;
 $('map').classList.add('on');markPin(false);mapOpened()
}
function closeMap(){$('map').classList.remove('on');if(typeof toggleMapSheet==='function')toggleMapSheet(false);cursor=null;releaseAll()}
function travel(a,i){
 if(!a)return;
 if(PISTES[i])store.set('preferredMode',draft);mode=PISTES[i]?draft:4;if(PISTES[i])sel=i;
 go();
 if(i<0||i>=PISTES.length){
  if(a.lodge){teleport(a.x,a.z,0);stand(a.n);return}
  if(a.lift){const l=LIFTDATA[i-PISTES.length];teleport(l.load.x,l.load.z,Math.atan2(l.dx,l.dz));boardLift(l);waiting=false;$('ready').style.display='none'}
  else{const q=freeSpot(a.x,a.z,a.yaw,1);teleport(q.x,q.z,a.yaw);stand(a.n||'Open terrain')}
 }
}
function mapKey(c){
 if(typeof mapSheetOn==='function'&&mapSheetOn()){if(['Escape','KeyM','KeyB'].includes(c))toggleMapSheet(false);else mapSheetKey(c);return}
 if(c==='KeyB'){toggleMapSheet(true);return}
 if(['KeyG','KeyO','KeyN','KeyH'].includes(c)&&menuGo(c,'KeyM'))return;
 if(['KeyM','Escape'].includes(c)){closeMap();return}
 if(['KeyF','Enter','Space'].includes(c)){travel(cursor||PINS[pin],cursor?-1:pin);return}
 if(c==='KeyZ'){mapToggleZoom();return}
 if(['Equal','NumpadAdd','BracketRight'].includes(c)){zoomMap(1.4);return}if(['Minus','NumpadSubtract','Slash'].includes(c)){zoomMap(1/1.4);return}
 const delta={KeyI:[0,-1],KeyK:[0,1],KeyJ:[-1,0],KeyL:[1,0]}[c];
 if(delta){const a=cursor||PINS[pin];cursor={x:clamp(a.x+delta[0]*24,-WORLD+20,WORLD-20),z:clamp(a.z+delta[1]*24,-WORLD+20,WORLD-20)};markPin();return}
 if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(c)){const n=PIN_ORDER.length,at=Math.max(0,PIN_ORDER.indexOf(listPin(pin)));focusPin(PIN_ORDER[(at+(['ArrowDown','KeyS'].includes(c)?1:-1)+n)%n])}
}
const BUILT=[];
function buildObj(t,x,z,dx,dz){let o={t,x,z,dx,dz};
 if(t==='k1'||t==='k2'){const p=t==='k1'?[2.4,9.5,9,14,5]:[3.6,13.5,14,20,6];const f=regFeat(mkJump(x,z,dx,dz,...p));buildOverlay(f);o.f=f}
 else if(t==='bx'||t==='rl'){o.r=mkRail(t==='bx'?'box':'rail',x,z,dx,dz,t==='bx'?10:12,t==='bx'?.45:.85)}
 else if(t==='tr'){const F=Firs.make(),g=new T.Mesh(F.near[0],F.mat);g.customDepthMaterial=F.depth;const h=hAt(x,z);g.position.set(x,h-.15,z);g.scale.setScalar(1.1);g.castShadow=true;scene.add(g);o.m=g;o.c=addCol(x,z,.55,h+7)}
 BUILT.push(o);return o}
function build(t){if(t==='z'){const o=BUILT.pop();if(!o)return;if(o.f)unregFeat(o.f);if(o.r)removeRail(o.r);if(o.m){scene.remove(o.m);remCol(o.c)}toast('Removed');return}
 if(P.mode!=='ski'){toast('Stand on the snow to build');return}const fx=Math.sin(P.yaw),fz=Math.cos(P.yaw),d=t[0]==='k'?22:t==='tr'?9:12;
 const x=P.p.x+fx*d,z=P.p.z+fz*d;
 if(t[0]==='k'){
  const long=t==='k2'?34:23;
  for(let u=-14;u<=long;u+=2)for(let v=-6;v<=6;v+=3){
   const a=x+fx*u+fz*v,b=z+fz*u-fx*v;
   if(Math.abs(a)>WORLD-5||Math.abs(b)>WORLD-5||Math.abs(featH(a,b))>.08||solidNear(a,b,1.3)||streetAt(a,b)){
    toast(LANG==='de'?'Mehr Platz für die Schanze nötig':'Find clear snow for this jump');return
   }
  }
 }
 buildObj(t,x,z,fx,fz);toast({k1:'Medium kicker',k2:'Big kicker',bx:'Box',rl:'Rail',tr:'Tree'}[t]+' placed')}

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
function resumePlay(){paused=autoPause=false;$('pause').style.display='none';if(AC.ctx&&AC.ctx.state==='suspended')AC.ctx.resume()}
function returnToSnow(){
 releaseAll();
 if(race){raceBack();return}
 if(P.mode==='lift'){disembark(P.lift);return}
 let best=Infinity,target;
 for(const p of PISTES)for(let i=0;i<=p.n;i++){
  const d=(P.p.x-p.X[i])**2+(P.p.z-p.Z[i])**2;
  if(d<best){best=d;target=pisteAt(p,clamp(sOfI(p,i)-5,startS(p),p.L-45))}
 }
 const start=P.start;teleport(target.x,target.z,Math.atan2(target.dx,target.dz));P.start=start;stand(zoneInfo()?.name)
}
// A display name is required on each visit. Nothing is transmitted before confirmation.
let riderName='',naming=true,crewPage=0,guestHint=0;
function askName(){
 pwClose();
 releaseAll();naming=true;$('identity').hidden=false;
 const field=$('riderName');field.value=riderName||(typeof savedRider==='string'?savedRider:'');
 $('nameError').textContent='';field.focus?.();field.select?.();$('riderPass').value='';acctConfirm='';$('loginLabel').textContent='Hit the slopes';acctShow()
}
function submitName(){
 if(pwMode){pwSave();return}
 const field=$('riderName'),name=field.value.trim();
 if(!/^[A-Za-z0-9ÄÖÜäöüß_-]{1,16}$/.test(name)){
  $('nameError').textContent='Use 1–16 characters: letters, numbers, _ and -.';return
 }
 acctSubmit(name,$('riderPass').value)
}
function enterAs(name){
 const known=!!store.get('alpinNick9','');
 SnowBreak.reset();resetView();
 const field=$('riderName');acctOn=false;
 if(riderName.toLowerCase()!==name.toLowerCase()){
  if(room)leaveMountain();
  Lodge.reset()
 }
 const switched=selectProfile(name);
 riderName=name;steez=clamp(Math.round(Number(store.get(steezKey(),OFFLINE?100000:0))||0),0,2147483647);store.set('alpinNick9',name);naming=false;
 setSpent(Number(store.get(spentKey(),0))||0);
 if(switched){
  const restore=(obj,key)=>{for(const k of Object.keys(obj))delete obj[k];Object.assign(obj,scoresFor(key))};
  restore(BEST,'fs3d_best');restore(records,'alpine_records');hill.best=store.get('adlerPB',0);
  lbMe=null;lbSteezSent=0;
  const g=safeGear(store.get('alpinGear7',{})),kit=savedKit();
  if(OUT!==kit){OUT=kit;repaint()}
  if(Object.keys(g).some(k=>gear[k]!==g[k]))applyGear({...g,outfit:OUTFITS.indexOf(OUT)})
 }
 // Not unlocked with the Steez known so far: wear the first one, but keep the saved choice, the account may bring the Steez.
 if(kitLocked(OUT)){OUT=OUTFITS[0];repaint()}
 field.blur?.();$('identity').hidden=true;$('riderPass').blur?.();releaseAll();nextSync=0;if(!room)retryAt=0;liveLabel();
 clearTimeout(guestHint);if(!OFFLINE)guestHint=setTimeout(()=>{if(!acctOn&&!naming&&!race&&steez>0)toast('Progress only on this device, add a password in the settings (N)')},9000)
 News.greet(known)
}
function roster(){
 const sorted=Array.from(peers.values()).sort((a,b)=>a.name.localeCompare(b.name,'de'));
 const size=innerHeight<560?3:innerHeight<740?6:9,pages=Math.max(1,Math.ceil(sorted.length/size));
 crewPage=clamp(crewPage,0,pages-1);
 const rows=sorted.slice(crewPage*size,crewPage*size+size);crewRows=rows;
 const own='<div class="crew me"><b>'+riderName+', You</b><span>'+wallet().toLocaleString(LANG)+' Steez, '+SPORTS[gear.board]+'</span></div>';
 const names=rows.map((p,i)=>'<div class="crew" data-n="'+i+'"><b>'+(i<9?'<kbd>'+(i+1)+'</kbd>':'')+p.name+'</b><span>'+p.s[26].toLocaleString('en-US')+' Steez, '+SPORTS[p.s[10]]+', '+Math.round(p.pos.distanceTo(P.p))+' m'+(p.ping?', '+p.ping+' ms':'')+'</span></div>').join('');
 const info=OFFLINE?'Offline':connectionText()+', '+(NET_APP.includes('lokal-test')?'Test':'Live')+' / '+ROOM+' '+MAPID.slice(1)+', '+NET_VERSION;
 const retry=OFFLINE?'':'<button type="button" class="netRetry" data-retry>'+(touchOn?'':'R ')+(LANG==='de'?'Neu verbinden':'Reconnect')+'</button>';
 $('pickcard').innerHTML=menuBar('KeyZ')+'<h2>On the mountain ('+(sorted.length+1)+')</h2>'+own+names+
 '<p>'+(OFFLINE?'Offline':!netOK?connectionText():!sorted.length?'You are alone on the mountain right now. Everyone who opens the game lands here automatically.':(pages>1?(touchOn?'Page ':'W S page, ')+(crewPage+1)+' / '+pages+', ':'')+(touchOn?'Tap a rider to teleport':'Click a rider to teleport'))+'</p><div class="netinfo"><small>'+info+'</small>'+retry+'</div><footer><span>C change name'+(acctOn||OFFLINE?'':', P add a password')+', T chat</span><b>1–9 teleport</b><span>Z back</span></footer>'+touchFoot([['KeyZ','Back'],...(pages>1?[['KeyW','‹'],['KeyS','›']]:[]),['KeyC','Change name'],...(acctOn||OFFLINE?[]:[['KeyP','Add a password']]),['KeyY','Watch'],['KeyT','Chat',1]])
}
let crewRows=[];
function crewKey(c){
 if(c==='KeyR'&&!OFFLINE&&!banActive()&&room){rejoinMountain(0);return}
 if(c==='KeyZ'||c==='Escape'||c==='Enter'){closePicker();return}
 if(c==='KeyC'){closePicker();askName();return}
 if(c==='KeyP'&&!acctOn&&!OFFLINE){closePicker();acctProtect();return}
 if(c==='KeyT'){closePicker();openChat();return}
 if(c==='KeyY'){closePicker();spectate();return}
 if(/^Digit[1-9]$/.test(c)){beamTo(crewRows[Number(c.slice(-1))-1]);return}
 if(c==='KeyS'||c==='ArrowDown')crewPage++;
 if(c==='KeyW'||c==='ArrowUp')crewPage--;
 roster()
}

