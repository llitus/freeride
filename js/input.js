// Freeride Summit · Key map, help, sound, spectator, keyboard and touch controls
// ---- Keys: only letters, digits, Space and Shift --------------------------------------------------
const KEYMAP=[
 ['Fahren',[['W','Gas geben · losfahren'],['S','Bremsen'],['A D','Lenken'],['Leertaste','Halten lädt den Sprung, loslassen springt'],['X','Zurück zur Piste'],['R','Neustart'],['P','Pause']]],
 ['In der Luft',[['A D','Drehen'],['W S','Flip vor · zurück'],['Leertaste','Mute Grab'],['Q','Tail Grab'],['F','Safety Grab'],['Shift','Japan Grab'],['','Grabs gehen mit jedem Spin und Flip. Vor der Landung loslassen.']]],
 ['Menüs',[['M','Karte · Pisten und Lifte'],['G','Spielmodus'],['I','Ausrüstung und Outfit'],['L','Bestenlisten · A D Strecke · W S Modus'],['B','Bauen · 1–5 setzen · Z zurück'],['V','Kamera'],['K','Tageszeit'],['N','Schnee'],['U','Lautstärke']]],
 ['Live',[['T','Chat'],['Z','Spielerliste · 1–9 beamen'],['Y','Zuschauen · nochmal Y nächster Fahrer'],['E','Diese Übersicht'],['H','Hilfe']]]
];
const HELPTEXT=[
 ['Lifte','Fahr einfach in das Haus der Talstation. Leertaste spult die Fahrt vor.'],
 ['Rennen','Fahr durch ein Starttor oder wähle auf der Karte (M) eine Piste und mit G den Modus. Im Ziel siehst du die weltweite Bestenliste dieser Strecke, L zeigt alle Listen.'],
 ['Sprünge','Leertaste halten und an der Kante loslassen. In der Luft mit A D drehen, mit W S flippen und mit Leertaste, Q, F oder Shift greifen.'],
 ['Rails','A D für Boardslides, Leertaste zum Abspringen.'],
 ['Pisten','Grün leicht · Blau mittel · Rot schwer · Lila sehr schwer · Schwarz Experten · Gelb ungespurt · Pink Snowpark'],
 ['Steez','Jeder Trick bringt Steez. Unter einem Lift zählt er doppelt. Dein Steez und deine Rekorde bleiben gespeichert.'],
 ['Live','Alle fahren auf demselben Berg. T Chat · Z Spielerliste · Y zuschauen.']
];
let helpKind='';
const helpOn=()=>$('help').classList.contains('on');
function keyCaps(k){return k?k.split(' ').map(x=>'<kbd>'+x+'</kbd>').join(' '):''}
function openHelp(kind){
 releaseAll();helpKind=kind;const h=$('help');
 h.classList.toggle('wide',kind==='keys');
 h.innerHTML=kind==='keys'
  ?'<h2>Alle Tasten</h2><div class="kgrid">'+KEYMAP.map(([t,rows])=>'<section><h3>'+t+'</h3><div class="keys">'+rows.map(([k,d])=>'<span>'+keyCaps(k)+'</span><span>'+d+'</span>').join('')+'</div></section>').join('')+'</div><p class="hfoot"><kbd>E</kbd> schließen · <kbd>H</kbd> Hilfe</p>'
  :'<h2>Hilfe</h2><div class="keys">'+HELPTEXT.map(([t,d])=>'<span><b>'+t+'</b></span><span>'+d+'</span>').join('')+'</div><p class="hfoot"><kbd>H</kbd> schließen · <kbd>E</kbd> alle Tasten</p>';
 h.classList.add('on')
}
function closeHelp(){$('help').classList.remove('on');helpKind=''}
function openCrew(){releaseAll();closeHelp();picker='crew';crewPage=0;$('picker').hidden=false;roster()}
function closeBuild(){buildOpen=false;$('bp').classList.remove('on')}
function raceBack(){
 const r=race,a=pisteAt(r.p,clamp(r.s-8,9,r.p.L-48));race=null;
 teleport(a.x,a.z,Math.atan2(a.dx,a.dz));race=r;r.offLine=false;r.t+=2;r.s=clamp(r.s-8,9,r.p.L-48);
 stand();
 P.combo=P.comboT=P.steer=P.edge=P.skidT=0;$('timer').style.display='block';raceHUD();toast('Zurück auf der Piste  +2 s')
}
// Sound: 0 (mute) to 10, 8 is the old default loudness.
let vol=clamp(Math.round(Number(store.get('fs3d_vol',store.get('fs3d_snd',true)?8:0))||0),0,10);
const volGain=()=>vol?.7*(vol/8)**1.6:0;
AC.on=vol>0;
function setVol(v){
 vol=clamp(Math.round(v),0,10);store.set('fs3d_vol',vol);AC.on=vol>0;
 if(AC.master)AC.master.gain.setTargetAtTime(volGain(),AC.ctx.currentTime,.03);
 if(vol)sfx.chime?.(1)
}
function drawSound(){
 $('pickcard').innerHTML='<small>FREERIDE　/　TON</small><h2>Lautstärke</h2><div class="volbar"><i style="width:'+vol*10+'%"></i><b>'+(vol?vol*10+' %':'Stumm')+'</b></div>'+
 '<div class="volticks">'+Array.from({length:11},(_,i)=>'<span class="'+(i===vol?'on':'')+'">'+(i===10?'10':i)+'</span>').join('')+'</div>'+
 '<p>A und D machen leiser oder lauter. 0–9 springt direkt auf eine Stufe, 0 ist stumm.</p><footer><span>A D ändern</span><b>F fertig</b><span>U zurück</span></footer>'
}
function soundKey(c){
 if(['KeyU','KeyF','Escape','Enter','Space'].includes(c)){closePicker();return}
 if(c==='KeyM'){closePicker();openMap();return}
 if(c==='KeyA'||c==='ArrowLeft')setVol(vol-1);
 else if(c==='KeyD'||c==='ArrowRight')setVol(vol+1);
 else if(/^Digit[0-9]$/.test(c))setVol(Number(c.slice(-1)));
 drawSound()
}
// Spectator: follow other riders. Your own rider waits where it is.
let spec=null;
function specList(){return Array.from(peers.entries()).filter(([,p])=>p.s).sort((a,b)=>a[1].name.localeCompare(b[1].name,'de')).map(([id])=>id)}
function specBar(){const p=spec&&peers.get(spec.id);if(p)$('racebar').textContent='Zuschauen · '+p.name+' · Y nächster · X zurück zu dir'}
function spectate(){
 const list=specList();
 if(!list.length){spec&&stopSpec();toast(!netOK?'Noch nicht mit dem Berg verbunden':'Gerade ist niemand sonst am Berg');return}
 if(!spec&&race){toast('Zuschauen geht im freien Fahren · X beendet das Rennen');return}
 const i=spec?list.indexOf(spec.id)+1:0;
 if(spec&&i>=list.length){stopSpec();return}
 if(!spec){releaseAll();closeBuild();P.charge=0;$('ready').style.display='none';spec={id:'',pos:new V3(),look:new V3(),snap:true}}
 spec.id=list[i];spec.snap=true;specBar();toast('Du schaust '+peers.get(spec.id).name+' zu')
}
function stopSpec(){
 if(!spec)return;spec=null;camSnap=true;cs.triOK=false;releaseAll();
 if(waiting){$('racebar').textContent=STANDBAR;$('ready').style.display='flex'}else if(!race)freeBar();
 toast('Zurück bei dir')
}
function specKey(c){
 if(c==='KeyY'){spectate();return true}
 if(['KeyX','KeyR','KeyW','KeyS','KeyP','Escape'].includes(c)){stopSpec();return true}
 if(['KeyM','KeyG','KeyI','KeyB'].includes(c)){stopSpec();return false}
 return !['KeyT','KeyZ','KeyE','KeyH','KeyU','KeyK','KeyN','KeyV'].includes(c)
}
function uiKey(c){
 if(naming)return;
 if(picker){pickKey(c);return}
 if(wardrobe){clothesKey(c);return}
 if(mapOn()){mapKey(c);return}
 if(!started)return;
 if(helpOn()&&helpKind==='lb'){boardsKey(c);return}
 if(helpOn()){
  if(c==='KeyE'&&helpKind!=='keys')openHelp('keys');
  else if(c==='KeyH'&&helpKind!=='help')openHelp('help');
  else if(['KeyE','KeyH','KeyX','KeyP','Escape','Enter'].includes(c))closeHelp();
  else if(c==='KeyM'){closeHelp();openMap()}
  return
 }
 if(spec&&specKey(c))return;
 if(c==='KeyE'){openHelp('keys');return}
 if(c==='KeyH'){openHelp('help');return}
 if(c==='KeyM'){openMap();return}
 if(c==='KeyG'){openPicker('mode');return}
 if(c==='KeyI'){closeBuild();openPicker('gear');return}
 if(c==='KeyU'){openPicker('sound');return}
 if(c==='KeyZ'&&!buildOpen){openCrew();return}
 if(c==='KeyT'&&!done){openChat();return}
 if(c==='KeyL'){openBoards();return}
 if(done){if(['KeyR','Enter','KeyJ'].includes(c))go();else if(c==='Escape')openMap();return}
 if(c==='KeyY'){spectate();return}
 if(c==='KeyR'){
  if(race)go();else{resumePlay();releaseAll();closeHelp();closeBuild();const a=P.start;teleport(a.x,a.z,a.yaw);stand(zoneInfo()?.name||'Freies Gelände')}
  return
 }
 if(c==='Escape'){if(buildOpen)closeBuild();else openMap();return}
 if(paused){if(['KeyP','KeyW','Space','KeyX'].includes(c))resumePlay();else return}
 else if(c==='KeyP'){releaseAll();paused=true;$('pause').style.display='flex';return}
 if(c==='KeyX'){returnToSnow();return}
 if(c==='KeyB'){if(race){toast('Bauen nur im freien Fahren');return}buildOpen=!buildOpen;$('bp').classList.toggle('on',buildOpen);return}
 if(buildOpen&&BK[c]){build(BK[c]);return}
 if(c==='KeyV'){camSnap=true;camMode=(camMode+1)%4;store.set('fs3d_cam',camMode);cs.triOK=false;toast(P.mode==='lift'?['Bergblick','Seitlich','Talblick','Mitfahren'][camMode]:['Verfolger','Tief','Panorama','Ego'][camMode])}
 else if(c==='KeyK'){tod=(tod+1)%TOD.length;applyTOD();toast(TOD[tod].name)}
 else if(c==='KeyN'){snowing=!snowing;snowfall.visible=snowing;applyTOD();toast(snowing?'Schneefall an':'Schneefall aus')}
}
function keyCode(e){
 if(/^[yz]$/i.test(e.key))return 'Key'+e.key.toUpperCase();
 if(/^([1-9])$/.test(e.key))return 'Digit'+e.key;if(e.code&&e.code!=='Unidentified')return e.code;
 return /^[a-z]$/i.test(e.key)?'Key'+e.key.toUpperCase():e.key===' '?'Space':e.key
}
addEventListener('keydown',e=>{
 if(naming){
  if(e.isComposing)return;
  if(e.key==='Enter'||e.code==='NumpadEnter'){e.preventDefault();if(!e.repeat&&!$('identity').hidden)submitName();return}
  if(e.key==='Tab'){e.preventDefault();$('riderName').focus();return}
  if(document.activeElement!==$('riderName')&&!$('identity').hidden){
   const f=$('riderName');f.focus();
   if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();f.value=(f.value+e.key).slice(0,16)}
  }
  return
 }
 if(chatOpen){
  if(e.isComposing)return;
  if(e.key==='Enter'||e.code==='NumpadEnter'){e.preventDefault();if(!e.repeat)submitChat()}
  else if(e.key==='Escape'){e.preventDefault();closeChat()}
  return
 }
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 const raw=keyCode(e);
 if((['Space','Enter','Backspace','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(raw)||raw.startsWith('Key')))e.preventDefault();
 if(picker||wardrobe||mapOn()||!started||done||helpOn()||spec){
  if(!e.repeat||(mapOn()&&['KeyI','KeyJ','KeyK','KeyL','KeyW','KeyS'].includes(raw))||(picker==='sound'&&['KeyA','KeyD'].includes(raw)))uiKey(raw);return
 }
 if(e.repeat)return;
 const c=actions[raw]||raw;
 if(!K[c])KP[c]=1;K[c]=1;uiKey(c);if(c==='KeyW'||c==='ArrowUp')depart()
});
addEventListener('keyup',e=>{const raw=keyCode(e),c=actions[raw]||raw;if(K[c])KR[c]=1;K[c]=0;K[raw]=0});
// ---- Touch controls: a joystick and buttons that press the same keys as the keyboard ----
const uiOpen=()=>!!(picker||wardrobe||mapOn()||!started||done||helpOn()||spec||naming);
function vkey(code,down){
 const key=code==='Space'?' ':code==='ShiftLeft'?'Shift':/^Key/.test(code)?code.slice(3).toLowerCase():/^Digit/.test(code)?code.slice(5):code;
 dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key,bubbles:true}))
}
const joy={id:null,ox:0,oy:0,held:new Set(),pulse:'',pulseT:0,menu:false};
function joyDirs(dx,dy){const r=Math.hypot(dx,dy),s=new Set();if(r<16)return s;const a=Math.atan2(dy,dx);
 if(Math.abs(dx)>r*.38)s.add(dx<0?'KeyA':'KeyD');if(Math.abs(dy)>r*.38)s.add(dy<0?'KeyW':'KeyS');return s}
function joyRelease(){for(const k of joy.held)vkey(k,false);joy.held.clear();joy.pulse=''}
function joyMove(dx,dy){
 const r=Math.hypot(dx,dy),m=Math.min(r,52)/(r||1);$('joy').firstChild.style.transform='translate('+dx*m+'px,'+dy*m+'px)';
 const dirs=joyDirs(dx,dy);
 if(uiOpen()){
  // Menus get single presses, repeating while the stick is held.
  if(joy.held.size)joyRelease();
  const main=Math.abs(dx)>Math.abs(dy)?(dx<0?'KeyA':'KeyD'):(dy<0?'KeyW':'KeyS'),k=r>30?main:'';
  if(k!==joy.pulse){joy.pulse=k;joy.pulseT=performance.now()+380;if(k){vkey(k,true);vkey(k,false)}}
  return
 }
 joy.pulse='';
 for(const k of [...joy.held])if(!dirs.has(k)){vkey(k,false);joy.held.delete(k)}
 for(const k of dirs)if(!joy.held.has(k)){joy.held.add(k);vkey(k,true)}
}
function tuiSync(){
 const menu=uiOpen();document.body.classList.toggle('tmenu',menu);document.body.classList.toggle('tmap',mapOn()||naming||chatOpen);
 if(menu!==joy.menu){joy.menu=menu;joyRelease()}
 if(joy.pulse&&performance.now()>joy.pulseT){joy.pulseT=performance.now()+140;vkey(joy.pulse,true);vkey(joy.pulse,false)}
}
if(MOBILE){
 const pad=$('joy');
 pad.addEventListener('pointerdown',e=>{e.preventDefault();unlock();joy.id=e.pointerId;try{pad.setPointerCapture(e.pointerId)}catch{}const r=pad.getBoundingClientRect();joy.ox=r.left+r.width/2;joy.oy=r.top+r.height/2;joyMove(e.clientX-joy.ox,e.clientY-joy.oy)});
 pad.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)joyMove(e.clientX-joy.ox,e.clientY-joy.oy)});
 const end=e=>{if(e.pointerId!==joy.id)return;joy.id=null;joyRelease();pad.firstChild.style.transform=''};
 pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end);
 document.querySelectorAll('#tui .tb').forEach(b=>{
  const k=b.dataset.k;let down=null;
  b.addEventListener('pointerdown',e=>{
   e.preventDefault();unlock();
   if(k==='MENU'){$('tgrid').classList.toggle('on');return}
   if(b.parentNode.id==='tgrid')$('tgrid').classList.remove('on');
   down=k==='OK'?(picker||mapOn()?'KeyF':'Enter'):k;b.classList.add('on');vkey(down,true);try{b.setPointerCapture(e.pointerId)}catch{}
  });
  const up=()=>{if(!down)return;vkey(down,false);down=null;b.classList.remove('on')};
  b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)
 });
 $('nameGo').addEventListener('pointerdown',e=>{e.preventDefault();if(naming&&!$('identity').hidden)submitName()});
 // The map and the result buttons can simply be tapped.
 const tap=(el,fn)=>el&&el.addEventListener('click',e=>{e.preventDefault();unlock();fn(e)});
 tap($('zoom'),()=>mapKey('KeyZ'));tap($('mx'),()=>closeMap());tap($('fly'),()=>mapKey('KeyF'));
 tap($('pins'),e=>{const b=e.target.closest('button[data-i]');if(!b)return;const i=+b.dataset.i;if(!cursor&&pin===i)mapKey('KeyF');else focusPin(i)});
 document.querySelectorAll('[data-action]').forEach(b=>tap(b,()=>{vkey(b.dataset.action,true);vkey(b.dataset.action,false)}));
 tap($('ready'),()=>{if(waiting){vkey('KeyW',true);setTimeout(()=>vkey('KeyW',false),120)}});
 tap($('pickcard'),e=>{const r=e.target.closest('.crew[data-n]');if(r&&picker==='crew'){const p=crewRows[+r.dataset.n];if(p)beamTo(p)}})
}
addEventListener('blur',()=>{releaseAll();if(started&&!naming&&!picker&&!waiting&&!wardrobe&&!done&&!paused&&!mapOn()&&!helpOn()&&!spec)uiKey('KeyP')});
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()});

