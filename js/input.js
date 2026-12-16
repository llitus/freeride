// Freeride · Key map, help, sound, spectator, keyboard and touch controls
// ---- Keys: only letters, digits, Space and Shift --------------------------------------------------
const KEYMAP=[
 ['Riding',[['W','Push · start'],['S','Brake'],['A D','Steer'],['Space','Hold to charge, release to jump'],['X','Back to the run'],['R','Restart'],['P','Pause']]],
 ['In the air',[['A D','Spin'],['W S','Front · back flip'],['Space','Mute grab'],['Q','Tail grab'],['F','Safety grab'],['Shift','Japan grab'],['','Grabs work with every spin and flip. Let go before landing.']]],
 ['Menus',[['M','Map · runs, lifts, maps'],['G','Game mode'],['I','Gear'],['O','Change outfit'],['L','Leaderboards'],['C','Build · 1–5 · Z undo'],['U','Volume'],['0','Après-Ski · Gipfelstube'],['9','Add a password']]],
 ['On foot',[['W','Walk'],['Shift','Run'],['S','Step back'],['8 ×2','Snow break · 100,000 Steez fine'],['A D','Turn'],['Space','Jump'],['','Pick it under Gear (I). Lifts and the Gipfelstube work on foot too.']]],
 ['Live & view',[['T','Chat'],['Z','Riders · 1–9 teleport'],['Y','Spectate · Y next'],['V','Camera'],['K','Time of day'],['N','Snowfall'],['B','Touch controls on/off'],['E','English · Deutsch'],['H','This help']]]
];
const HELPTEXT=[
 ['Lifts','Glide in from the open side, where the arrows are. Look around with the mouse. Hold Space to go faster.'],
 ['Races','Ride through a start gate, or pick a run with M and a mode with G. The finish shows the world leaderboard.'],
 ['Rails','A D for boardslides, Space to pop off.'],
 ['Steez','Every trick earns Steez, double under a lift. Steez and records are saved.']
];
let helpKind='';
const helpOn=()=>$('help').classList.contains('on');
function keyCaps(k){return k?k.split(' ').map(x=>'<kbd>'+x+'</kbd>').join(' '):''}
// H: every key in four groups, then a few short tips and the piste colours.
function openHelp(){
 releaseAll();helpKind='help';const h=$('help');h.classList.add('wide');
 h.innerHTML='<header class="hhead"><h2>Help</h2><span><kbd>H</kbd> close</span></header>'
  +'<div class="kgrid">'+KEYMAP.map(([t,rows])=>'<section><h3>'+t+'</h3><div class="keys">'+rows.map(([k,d])=>k?'<span>'+keyCaps(k)+'</span><span>'+d+'</span>':'<span class="knote">'+d+'</span>').join('')+'</div></section>').join('')+'</div>'
  +'<div class="tips">'+HELPTEXT.map(([t,d])=>'<p><b>'+t+'</b>'+d+'</p>').join('')+'</div>'
  +'<div class="pdots"><b>Runs</b>'+DIFFORDER.map(k=>'<span><i style="background:'+DIFF[k][0]+'"></i>'+DIFF[k][1]+' · '+DIFF[k][2]+'</span>').join('')+'</div>';
 h.classList.add('on')
}
function setTouch(on){
 touchOn=on;store.set('fs3d_touch2',on);document.body.classList.toggle('touch',on);
 joyRelease();$('tgrid').classList.remove('on');toast(on?'Touch controls on · B':'Touch controls off · B')
}
function closeHelp(){$('help').classList.remove('on');helpKind=''}
function openCrew(){releaseAll();closeHelp();picker='crew';crewPage=0;$('picker').hidden=false;roster()}
function closeBuild(){buildOpen=false;$('bp').classList.remove('on')}
function raceBack(){
 const r=race,a=pisteAt(r.p,clamp(r.s-8,startS(r.p),r.p.L-48));race=null;
 teleport(a.x,a.z,Math.atan2(a.dx,a.dz));race=r;r.offLine=false;r.t+=2;r.s=clamp(r.s-8,startS(r.p),r.p.L-48);
 stand();
 P.combo=P.comboT=P.steer=P.edge=P.skidT=0;$('timer').style.display='block';raceHUD();toast('Back on the run  +2 s')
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
 $('pickcard').innerHTML='<small>FREERIDE　/　SOUND</small><h2>Volume</h2><div class="volbar"><i style="width:'+vol*10+'%"></i><b>'+(vol?vol*10+' %':'Muted')+'</b></div>'+
 '<div class="volticks">'+Array.from({length:11},(_,i)=>'<span class="'+(i===vol?'on':'')+'">'+(i===10?'10':i)+'</span>').join('')+'</div>'+
 '<p>A and D turn it down or up. 0–9 jumps to a level, 0 is mute.</p><footer><span>A D change</span><b>F done</b><span>U back</span></footer>'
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
function specList(){return Array.from(peers.entries()).filter(([,p])=>p.s&&p.s[11]!==8).sort((a,b)=>a[1].name.localeCompare(b[1].name,'de')).map(([id])=>id)}
function specBar(){const p=spec&&peers.get(spec.id);if(p)$('racebar').textContent='Spectating · '+p.name+' · Y next · X back to you'}
function spectate(){
 const list=specList();
 if(!list.length){spec&&stopSpec();toast(!netOK?'Not connected to the mountain yet':'Nobody else is on the mountain right now');return}
 if(!spec&&race){toast('Spectating works in free ride · X ends the race');return}
 const i=spec?list.indexOf(spec.id)+1:0;
 if(spec&&i>=list.length){stopSpec();return}
 if(!spec){releaseAll();closeBuild();P.charge=0;$('ready').style.display='none';spec={id:'',pos:new V3(),look:new V3(),snap:true}}
 spec.id=list[i];spec.snap=true;specBar();toast('Watching '+peers.get(spec.id).name)
}
function stopSpec(){
 if(!spec)return;spec=null;camSnap=true;cs.triOK=false;releaseAll();
 if(waiting){$('racebar').textContent=STANDBAR;$('ready').style.display='flex'}else if(!race)freeBar();
 toast('Back to you')
}
function specKey(c){
 if(c==='KeyY'){spectate();return true}
 if(['KeyX','KeyR','KeyW','KeyS','KeyP','Escape'].includes(c)){stopSpec();return true}
 if(['KeyM','KeyG','KeyI','KeyO','KeyC'].includes(c)){stopSpec();return false}
 return !['KeyT','KeyZ','KeyH','KeyU','KeyK','KeyN','KeyV','KeyB'].includes(c)
}
function uiKey(c){
 if(naming)return;
 if(Lodge.inside()&&!picker){Lodge.key(c);return}
 if(picker){pickKey(c);return}
 if(wardrobe){clothesKey(c);return}
 if(mapOn()){mapKey(c);return}
 if(!started)return;
 if(helpOn()&&helpKind==='lb'){boardsKey(c);return}
 if(helpOn()){
  if(['KeyH','KeyX','KeyP','Escape','Enter'].includes(c))closeHelp();
  else if(c==='KeyM'){closeHelp();openMap()}
  else if(c==='KeyB')setTouch(!touchOn);
  return
 }
 if(c==='KeyB'){setTouch(!touchOn);return}
 if(spec&&specKey(c))return;
 if(c==='KeyH'){openHelp();return}
 if(c==='KeyM'){leaveFinish();openMap();return}
 if(c==='KeyG'){leaveFinish();openPicker('mode');return}
 if(c==='KeyI'){leaveFinish();closeBuild();openPicker('gear');return}
 if(c==='KeyO'&&!done){closeBuild();dress(true,true);return}
 if(c==='KeyU'){openPicker('sound');return}
 if(c==='KeyZ'&&!buildOpen){openCrew();return}
 if(c==='KeyT'&&!done){openChat();return}
 if(c==='KeyL'){openBoards();return}
 if(done){if(['KeyR','Enter','KeyJ'].includes(c))go();else if(['KeyW','Space','ArrowUp'].includes(c))leaveFinish();else if(c==='Escape'){leaveFinish();openMap()}return}
 if(c==='Digit8'){SnowBreak.ask();return}
 if(c==='Digit0'&&!race&&!adminFrozen){travel(PINS.at(-1),PINS.length-1);return}
 if(c==='KeyY'){spectate();return}
 if(c==='KeyR'){
  if(race)go();else{resumePlay();releaseAll();closeHelp();closeBuild();const a=P.start;teleport(a.x,a.z,a.yaw);stand(zoneInfo()?.name||'Open terrain')}
  return
 }
 if(c==='Escape'){if(buildOpen)closeBuild();else openMap();return}
 if(paused){resumePlay();if(c==='KeyP')return}
 else if(c==='Digit9'){acctProtect();return}
 else if(c==='KeyP'){releaseAll();paused=true;$('pause').style.display='flex';return}
 if(c==='KeyX'){returnToSnow();return}
 if(c==='KeyC'){if(race){toast('Building only in free ride');return}buildOpen=!buildOpen;$('bp').classList.toggle('on',buildOpen);return}
 if(buildOpen&&BK[c]){build(BK[c]);return}
 if(c==='KeyV'){camSnap=true;camMode=(camMode+1)%4;store.set('fs3d_cam',camMode);cs.triOK=false;toast(P.mode==='lift'?['Uphill view','Side view','Downhill view','Ride along'][camMode]:['Chase','Low','Panorama','First person'][camMode])}
 else if((c==='KeyK'||c==='KeyN')&&adminWorld)toast('The admin controls weather and time of day right now')
 else if(c==='KeyK'){tod=(tod+1)%TOD.length;applyTOD();toast(TOD[tod].name)}
else if(c==='KeyE')setLang(LANG==='de'?'en':'de');
 else if(c==='KeyN'){snowing=!snowing;snowfall.visible=snowing;applyTOD();toast(snowing?'Snowfall on':'Snowfall off')}
}
function keyCode(e){
 if(/^[yz]$/i.test(e.key))return 'Key'+e.key.toUpperCase();
 if(/^([0-9])$/.test(e.key))return 'Digit'+e.key;if(e.code&&e.code!=='Unidentified')return e.code;
 return /^[a-z]$/i.test(e.key)?'Key'+e.key.toUpperCase():e.key===' '?'Space':e.key
}
addEventListener('keydown',e=>{
 if(naming){
  if(e.isComposing)return;
  if(e.key==='Tab'||document.activeElement===$('switchLanguage')&&['Enter',' '].includes(e.key))return;
  if(e.key==='Enter'||e.code==='NumpadEnter'){e.preventDefault();if(!e.repeat&&!$('identity').hidden)submitName();return}
  if(pwMode&&e.key==='Escape'){e.preventDefault();pwClose();return}
  if(e.key==='F2'){e.preventDefault();if(!pwMode)acctLogout();return}
  if(!['riderName','riderPass','riderPass2'].includes(document.activeElement?.id)&&!$('identity').hidden){
   const f=$(pwMode?'riderPass':'riderName');f.focus();
   if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();f.value=(f.value+e.key).slice(0,pwMode?64:16)}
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
// Always wired; the controls only show while touch is on (B).
{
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
 $('switchLanguage').addEventListener('click',()=>{setLang(LANG==='de'?'en':'de',true);$('riderName').focus()});
 $('nameGo').addEventListener('pointerdown',e=>{e.preventDefault();if(naming&&!$('identity').hidden)submitName()});
 $('acctInfo').addEventListener('click',e=>{if(e.target.id==='acctOut'){e.preventDefault();acctLogout()}});
 function updateLoginLabel(){
  if(pwMode){$('nameError').textContent='';return}
  acctConfirm='';$('loginLabel').textContent=$('riderPass').value?'Sign in or register':'Hit the slopes';
  acctShow()
 }
 $('riderName').addEventListener('input',updateLoginLabel);
 $('riderPass').addEventListener('input',updateLoginLabel);
 $('riderPass2').addEventListener('input',updateLoginLabel);
 $('pwBack').addEventListener('click',e=>{e.preventDefault();pwClose()});
 // The map and the result buttons can simply be tapped.
 const tap=(el,fn)=>el&&el.addEventListener('click',e=>{e.preventDefault();unlock();fn(e)});
 tap($('zoom'),()=>mapKey('KeyZ'));tap($('zin'),()=>zoomMap(1.4));tap($('zout'),()=>zoomMap(1/1.4));tap($('mx'),()=>closeMap());tap($('fly'),()=>mapKey('KeyF'));
 tap($('pins'),e=>{const b=e.target.closest('button[data-i]');if(!b)return;const i=+b.dataset.i;if(!cursor&&pin===i)mapKey('KeyF');else focusPin(i)});
 document.querySelectorAll('[data-action]').forEach(b=>tap(b,()=>{vkey(b.dataset.action,true);vkey(b.dataset.action,false)}));
 tap($('ready'),()=>{if(waiting){vkey('KeyW',true);setTimeout(()=>vkey('KeyW',false),120)}});
 tap($('bp'),e=>{const b=e.target.closest('[data-b]');if(!b)return;if(b.dataset.b==='x')closeBuild();else build(b.dataset.b)});
 tap($('pickcard'),e=>{if(picker==='crew'&&e.target.closest('[data-retry]')){crewKey('KeyR');return}const r=e.target.closest('.crew[data-n]');if(r&&picker==='crew'){const p=crewRows[+r.dataset.n];if(p)beamTo(p)}})
}
addEventListener('blur',()=>{releaseAll();if(started&&!naming&&!picker&&!waiting&&!wardrobe&&!done&&!paused&&!mapOn()&&!helpOn()&&!spec){paused=autoPause=true}});
const wake=()=>{if(autoPause&&!document.hidden){autoPause=false;if(paused&&!done)resumePlay()}};addEventListener('focus',wake);document.addEventListener('visibilitychange',wake);
addEventListener('resize',()=>{if(typeof resizeView==='function')resizeView()});

// Free look on the lift: moving the mouse is enough (the pointer is hidden while riding); on a phone swipe the right half.
{
 let id=null,lx=0,ly=0;const free=()=>P.mode==='lift'&&!paused&&!uiOpen()&&!chatOpen;
 addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!free()||e.clientX<=innerWidth/2||e.target.closest?.('button,a,input,.tb,#tools,#tgrid,#mm,#chat,[data-action]'))return;id=e.pointerId;lx=e.clientX;ly=e.clientY});
 addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){if(free())LiftLook.turn(clamp(e.movementX,-120,120)*.0042,clamp(e.movementY,-120,120)*.0034);return}
  if(e.pointerId!==id)return;if(free())LiftLook.turn((e.clientX-lx)*.008,(e.clientY-ly)*.006);lx=e.clientX;ly=e.clientY});
 const end=e=>{if(e.pointerId===id)id=null};addEventListener('pointerup',end);addEventListener('pointercancel',end)
}
// Dynamic stick: a touch anywhere on the free left half of the screen puts the joystick under the finger.
{
 const pad=$('joy'),skip='button,a,input,textarea,select,label,.tb,#tools,#mm,#map,#chat,#bp,.panel,[data-action],#joy';
 const home=()=>{pad.classList.remove('dyn');pad.style.left=pad.style.top=pad.style.bottom='';pad.firstChild.style.transform=''};
 addEventListener('pointerdown',e=>{
  if(!touchOn||naming||joy.id!==null||e.clientX>innerWidth/2||document.body.classList.contains('tmap'))return;
  if(e.target.closest&&e.target.closest(skip))return;
  e.preventDefault();unlock();joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;
  const h=pad.offsetWidth/2;pad.classList.add('dyn');pad.style.left=(e.clientX-h)+'px';pad.style.top=(e.clientY-h)+'px';pad.style.bottom='auto';joyMove(0,0)
 },{passive:false});
 addEventListener('pointermove',e=>{if(e.pointerId===joy.id&&pad.classList.contains('dyn'))joyMove(e.clientX-joy.ox,e.clientY-joy.oy)});
 const end=e=>{if(e.pointerId!==joy.id||!pad.classList.contains('dyn'))return;joy.id=null;joyRelease();home()};
 addEventListener('pointerup',end);addEventListener('pointercancel',end)
}
