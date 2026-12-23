// Freeride · Key map, help, sound, spectator, keyboard and buttons
// ---- Keys: only letters, digits, Space and Shift --------------------------------------------------
const KEYMAP=[
 ['Riding',[['W','Push · start'],['S','Brake'],['A D','Steer'],['Space','Hold to charge, release to jump'],['X','Back to the run'],['R','Restart'],['P','Pause']]],
 ['In the air',[['A D','Spin'],['W S','Front · back flip'],['Space','Mute grab'],['Q','Tail grab'],['F','Safety grab'],['Shift','Japan grab'],['','Grabs work with every spin and flip. Let go before landing.']]],
 ['Menus',[['M','Map · runs, lifts, maps'],['G','Game mode'],['I','Gear'],['O','Change outfit'],['L','Leaderboards'],['N','Settings'],['','Camera distance, volume, weather, time of day, language, touch controls, building and your password.'],['0','Après-Ski · Gipfelstube']]],
 ['On foot',[['W','Walk'],['Shift','Run'],['S','Step back'],['8 ×2','Snow break · 100,000 Steez fine'],['A D','Turn'],['Space','Jump'],['K','Skis off · skis on'],['','Also under Gear (I). Lifts and the Gipfelstube work on foot too.']]],
 ['Live & view',[['T','Chat'],['Z','Riders · 1–9 teleport'],['Y','Spectate · Y next'],['V','Camera'],['H','This help']]]
];
const HELPTEXT=[
 ['Lifts','Glide in from the open side, where the arrows are. Look around with the mouse. Hold Space to go faster.'],
 ['Races','Ride through a start gate, or pick a run with M and a mode with G. The finish shows the world leaderboard.'],
 ['Rails','A D for boardslides, Space to pop off.'],
 ['Steez','Every trick earns Steez, double under a lift. Steez and records are saved.']
];
const TOUCHTEXT=[
 ['Steer','Put your thumb anywhere on the left. A little to the side is a wide turn, all the way a tight one.'],
 ['Speed','Push the stick up to push off and tuck. Pull it down or hold BRAKE to slow down.'],
 ['Jump','Hold JUMP to charge, let go to take off. In the air the stick spins and flips, GRAB grabs. Let go before landing.'],
 ['Lifts','Glide in from the open side, where the arrows are. Swipe on the right to look around, hold FASTER to speed up.'],
 ['Menu','Tap ☰ for runs, modes, gear, chat and settings. Tap the small map to open the big one.'],
 ['Settings','Steering there makes the stick calmer or sharper.']
];
let helpKind='';
const helpOn=()=>$('help').classList.contains('on');
function keyCaps(k){return k?k.split(' ').map(x=>'<kbd>'+x+'</kbd>').join(' '):''}
// H: every key in four groups, then a few short tips and the piste colours.
function openHelp(){
 releaseAll();helpKind='help';const h=$('help');h.classList.add('wide');h.classList.remove('boards');
 h.innerHTML=menuBar('KeyH')+'<header class="hhead"><h2>Help</h2><span><kbd>H</kbd> close</span></header>'
  +(touchOn?'<div class="tips">'+TOUCHTEXT.map(([t,d])=>'<p><b>'+t+'</b>'+d+'</p>').join('')+'</div>':'<div class="kgrid">'+KEYMAP.map(([t,rows])=>'<section><h3>'+t+'</h3><div class="keys">'+rows.map(([k,d])=>k?'<span>'+keyCaps(k)+'</span><span>'+d+'</span>':'<span class="knote">'+d+'</span>').join('')+'</div></section>').join('')+'</div>'
  +'<div class="tips">'+HELPTEXT.map(([t,d])=>'<p><b>'+t+'</b>'+d+'</p>').join('')+'</div>')
  +'<div class="pdots"><b>Runs</b>'+DIFFORDER.map(k=>'<span><i style="background:'+DIFF[k][0]+'"></i>'+DIFF[k][1]+' · '+DIFF[k][2]+'</span>').join('')+'</div>'+touchFoot([['KeyH','Close',1]]);
 h.classList.add('on')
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
// Spectator: follow other riders. Your own rider waits where it is.
let spec=null;
function specList(){return Array.from(peers.entries()).filter(([,p])=>p.s&&p.s[11]!==8).sort((a,b)=>a[1].name.localeCompare(b[1].name,'de')).map(([id])=>id)}
function specBar(){const p=spec&&peers.get(spec.id);if(p)$('racebar').textContent='Spectating · '+p.name+(touchOn?'':' · Y next · X back to you')}
function spectate(){
 const list=specList();
 if(!list.length){spec&&stopSpec();toast(!netOK?'Not connected to the mountain yet':'Nobody else is on the mountain right now');return}
 if(!spec&&race){toast('Spectating works in free ride'+(touchOn?'':' · X ends the race'));return}
 const i=spec?list.indexOf(spec.id)+1:0;
 if(spec&&i>=list.length){stopSpec();return}
 if(!spec){releaseAll();closeBuild();P.charge=0;$('ready').style.display='none';spec={id:'',pos:new V3(),look:new V3(),snap:true}}
 spec.id=list[i];spec.snap=true;specBar();toast('Watching '+peers.get(spec.id).name)
}
function stopSpec(){
 if(!spec)return;spec=null;camSnap=true;cs.triOK=false;releaseAll();
 if(waiting){$('racebar').textContent=barText();$('ready').style.display='flex'}else if(!race)freeBar();
 toast('Back to you')
}
function specKey(c){
 if(c==='KeyY'){spectate();return true}
 if(['KeyX','KeyR','KeyW','KeyS','KeyP','Escape'].includes(c)){stopSpec();return true}
 if(['KeyM','KeyG','KeyI','KeyO'].includes(c)){stopSpec();return false}
 return !['KeyT','KeyZ','KeyH','KeyN','KeyV'].includes(c)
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
  else menuGo(c,'KeyH');
  return
 }
 if(spec&&specKey(c))return;
 if(c==='KeyH'){openHelp();return}
 if(c==='KeyM'){leaveFinish();openMap();return}
 if(c==='KeyG'){leaveFinish();openPicker('mode');return}
 if(c==='KeyI'){leaveFinish();closeBuild();openPicker('gear');return}
 if(c==='KeyO'&&!done){closeBuild();dress(true);return}
 if(c==='KeyN'){openPicker('settings');return}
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
 else if(c==='KeyP'){releaseAll();paused=true;$('pause').style.display='flex';return}
 if(c==='KeyX'){if(buildOpen)closeBuild();else returnToSnow();return}
 if(buildOpen&&BK[c]){build(BK[c]);return}
 if(c==='KeyK'){switchFeet();return}
 if(c==='KeyV'){camSnap=true;camMode=(camMode+1)%4;store.set('fs3d_cam',camMode);cs.triOK=false;toast(P.mode==='lift'?['Uphill view','Side view','Downhill view','Ride along'][camMode]:['Chase','Low','Panorama','First person'][camMode])}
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
  if(e.key==='F4'&&!e.altKey){e.preventDefault();if(!pwMode&&!acctBusy)rideMap(nextMap());return}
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
  if(!e.repeat||(mapOn()&&['KeyI','KeyJ','KeyK','KeyL','KeyW','KeyS'].includes(raw))||(helpOn()&&helpKind==='lb'&&['KeyW','KeyS','ArrowUp','ArrowDown'].includes(raw))||(picker==='settings'&&(['KeyW','KeyS'].includes(raw)||Settings.slider()&&['KeyA','KeyD'].includes(raw))))uiKey(raw);return
 }
 if(e.repeat)return;
 const c=Lodge.inside()?raw:actions[raw]||raw;
 if(!K[c])KP[c]=1;K[c]=1;uiKey(c);if(c==='KeyW'||c==='ArrowUp')depart()
});
addEventListener('keyup',e=>{const raw=keyCode(e),c=actions[raw]||raw;if(K[c])KR[c]=1;K[c]=0;K[raw]=0});
// ---- Keys pressed by code (touch.js, buttons in menus) and everything that can be clicked ----
const uiOpen=()=>!!(picker||wardrobe||mapOn()||!started||done||helpOn()||spec||naming);
function vkey(code,down){
 const key=code==='Space'?' ':code==='ShiftLeft'?'Shift':/^Key/.test(code)?code.slice(3).toLowerCase():/^Digit/.test(code)?code.slice(5):code;
 dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key,bubbles:true}))
}
{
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
