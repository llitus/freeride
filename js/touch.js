// Freeride · Touch controls (since 1.8.39): a floating joystick that steers in fine steps, a few big buttons and menus made for fingers.
// The stick fills stick.x and stick.y (physics.js) and, once it is pushed far enough, also presses W A S D, so everything that
// knows keys (spins, flips, lifts, the Gipfelstube) works with it too. Buttons press keys through vkey.
// Anything in a menu with data-action="KeyX" is a button that presses that key.
// Everything on screen while riding has one common size (since 1.8.51): drawn for a phone of 740 x 360 (upright 360 x 640), smaller
// on smaller screens, a little larger on tablets. css/touch.css applies --u as zoom; --W is the screen width inside that zoom. Menus use --m (never above 1), --MW and --MH.
let uiScale=1,JOY_R=58;
function fitUI(){
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),r=w>h?Math.min(w/740,h/360):Math.min(w/360,h/640);
 uiScale=r<1?Math.max(.4,r):touchOn?Math.min(1.25,1+(r-1)*.5):1;JOY_R=58*uiScale;
 const s=document.documentElement.style;s.setProperty('--u',uiScale.toFixed(4));s.setProperty('--W',(w/uiScale).toFixed(1)+'px');const m=Math.min(1,uiScale);s.setProperty('--m',m.toFixed(4));s.setProperty('--MW',(w/m).toFixed(1)+'px');s.setProperty('--MH',(h/m).toFixed(1)+'px');
 // Distance, lift and race: on a computer the last line inside the box with the run, by touch between stick and buttons.
 const bar=$('racebar'),home=touchOn?document.body:$('zonebox');if(bar.parentNode!==home){if(touchOn)home.insertBefore(bar,$('finish'));else home.appendChild(bar)}
}
const joy={id:null,ox:0,oy:0,held:new Set(),ctx:'',menu:false,hold:0};
const touchSheet=()=>$('tgrid').classList.contains('on');
const keyName=k=>k==='Escape'?'Esc':k.replace(/^(Key|Digit)/,'');
// Buttons for the foot of a menu, for finger and mouse: [key, label, main button].
const touchFoot=list=>'<div class="tfoot">'+list.map(([k,t,main])=>'<button type="button" class="'+(main?'cta':'btn')+'" data-action="'+k+'">'+t+'<kbd class="konly">'+keyName(k)+'</kbd></button>').join('')+'</div>';
function joyKeys(){
 // The keys take hold later and let go earlier than the stick itself: a gentle curve is no spin and no brake.
 const want=new Set(),on=(k,v)=>{if(v>(joy.held.has(k)?.38:.5))want.add(k)};
 on('KeyA',-stick.x);on('KeyD',stick.x);on('KeyW',-stick.y);on('KeyS',stick.y);
 for(const k of [...joy.held])if(!want.has(k)){joy.held.delete(k);vkey(k,false)}
 for(const k of want)if(!joy.held.has(k)){joy.held.add(k);vkey(k,true)}
}
function joyRelease(){const h=[...joy.held];joy.held.clear();stick.on=false;stick.x=stick.y=0;for(const k of h)vkey(k,false)}
function joyPaint(){
 const pad=$('joy');pad.firstChild.style.transform='translate('+stick.x*58+'px,'+stick.y*58+'px)';pad.classList.toggle('held',joy.id!==null);
 pad.style.left=joy.id===null?'':joy.ox/uiScale+'px';pad.style.top=joy.id===null?'':joy.oy/uiScale+'px';pad.style.bottom=joy.id===null?'':'auto'
}
function joyStart(id,x,y){joy.id=id;joy.ox=x;joy.oy=y;stick.on=true;stick.x=stick.y=0;joyPaint()}
function joyMove(x,y){
 let dx=x-joy.ox,dy=y-joy.oy;const r=Math.hypot(dx,dy);
 // Pulled further than the rim, the whole stick comes along, so turning the other way answers at once.
 if(r>JOY_R){const m=1-JOY_R/r;joy.ox+=dx*m;joy.oy+=dy*m;dx=x-joy.ox;dy=y-joy.oy}
 stick.on=true;stick.x=clamp(dx/JOY_R,-1,1);stick.y=clamp(dy/JOY_R,-1,1);joyPaint();joyKeys()
}
function joyEnd(){joy.id=null;joyRelease();joyPaint()}
function toggleSheet(on=!touchSheet()){$('tgrid').classList.toggle('on',on);if(on)releaseAll()}
// Once per frame: which buttons show, what they say, and keys that a menu or a fall took away from a finger still on the stick.
function tuiSync(){
 const menu=(uiOpen()&&!spec)||touchSheet()||chatOpen||paused,cl=document.body.classList;cl.toggle('tmenu',menu);
 if(menu!==joy.menu){joy.menu=menu;if(menu)joyEnd()}
 if(!waiting&&!paused)for(const k of joy.held)if(!K[k])K[k]=1;
 const ctx=spec?'spec':P.mode==='lift'?'lift':P.mode==='air'&&P.airT>.25?'air':race&&race.offLine?'off':'ride';
 if(ctx!==joy.ctx){
  joy.ctx=ctx;$('tui').dataset.ctx=ctx;
  $('tJump').textContent=ctx==='lift'?'FASTER':ctx==='air'?'GRAB':'JUMP';$('tLeave').textContent=ctx==='off'?'BACK TO RUN':'GET OFF'
 }
}
function setTouch(on){
 touchOn=on;store.set('fs3d_touch2',on);document.body.classList.toggle('touch',on);fitUI();
 joyEnd();toggleSheet(false);toast(on?'Touch controls on':'Touch controls off')
}
addEventListener('resize',()=>{if(joy.id!==null)joyEnd();fitUI()});
fitUI();
// Always wired; the controls only show while touch is on (settings, N).
{
 const press=k=>{vkey(k,true);vkey(k,false)};
 // A touch anywhere on the free left half puts the stick under the finger.
 const skip='button,a,input,textarea,select,label,.tb,#tgrid,#mm,#map,#chatbar,#bp,#picker,#help,#finish,#identity,#lodge button,#news,[data-action]';
 addEventListener('pointerdown',e=>{
  if(chatOpen&&!e.target.closest?.('#chatbar')){e.preventDefault();closeChat();return}
  if(!touchOn||naming||joy.menu||spec||joy.id!==null||e.clientX>innerWidth*.52||e.target.closest?.(skip))return;
  e.preventDefault();unlock();joyStart(e.pointerId,e.clientX,e.clientY)
 },{passive:false});
 addEventListener('pointermove',e=>{if(e.pointerId===joy.id)joyMove(e.clientX,e.clientY)});
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===joy.id)joyEnd()});
 addEventListener('blur',()=>{if(joy.id!==null)joyEnd()});
 // Held buttons: down as long as the finger is.
 document.querySelectorAll('#tui>.tb').forEach(b=>{
  const k=b.dataset.k;let down=false;
  b.addEventListener('pointerdown',e=>{
   e.preventDefault();unlock();if(k==='MENU'){toggleSheet();return}
   down=true;b.classList.add('on');vkey(k,true);try{b.setPointerCapture(e.pointerId)}catch{}
  });
  const up=()=>{if(!down)return;down=false;b.classList.remove('on');vkey(k,false)};
  for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,up)
 });
 $('tui').addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('gesturestart',e=>{if(!mapOn())e.preventDefault()},{passive:false});
 // The menu sheet: tap a tile, or anywhere beside it to close.
 $('tgrid').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b&&e.target!==$('tgrid'))return;unlock();toggleSheet(false);if(b&&b.dataset.k!=='CLOSE')press(b.dataset.k)});
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-action]');if(!b)return;e.preventDefault();unlock();press(b.dataset.action)});
 $('mm').addEventListener('click',()=>{if(!uiOpen()){unlock();openMap()}});
 // Game mode and gear: tap a row, or its arrows. A second tap on the chosen mode starts it.
 $('pickcard').addEventListener('click',e=>{
  if(picker!=='mode'&&picker!=='gear')return;
  const look=e.target.closest('[data-o]');if(look&&picker==='gear'){unlock();row=kitRows().length-1;kitDraft.outfit=+look.dataset.o;drawPicker();return}
  const r=e.target.closest('.pickrow');if(!r)return;unlock();
  const i=+r.dataset.row,step=e.target.closest('[data-step]');
  if(picker==='mode'){if(row===i){pickKey('KeyF');return}row=i}
  else{row=i;cycleGear(step?+step.dataset.step:1)}
  drawPicker()
 })
}
