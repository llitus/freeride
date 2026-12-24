// Freeride · Mouse (since 1.8.57): on a computer every menu can be used with the mouse as well as with the keys.
// The pointer shows in every menu; on the slope it appears when the mouse moves, together with a ☰ button, and leaves again by itself.
// Clicks use the same handlers as taps: data-action="KeyX" presses a key, touchFoot() makes the buttons at the foot of a menu.
// What can be clicked is listed once for fingers and mouse, at the top of css/touch.css. With touch controls on, nothing here is active.
const Mouse=(()=>{
 let until=0,over=false,down=null,shown=null,open=null;
 const menu=()=>(uiOpen()&&!spec)||paused||chatOpen||buildOpen||touchSheet();
 // On a lift the mouse looks around, so there the pointer only shows near the button in the upper right corner.
 const wanted=(x,y)=>P.mode!=='lift'||spec||x>innerWidth-300*uiScale&&y<320*uiScale;
 function tick(){
  const m=!touchOn&&menu(),on=!touchOn&&(m||over||performance.now()<until),cl=document.body.classList;
  if(on!==shown){shown=on;cl.toggle('cur',on)}
  if(m!==open){open=m;cl.toggle('inmenu',m);if(m)over=false}
  cl.toggle('watching',!!spec)
 }
 const press=k=>{vkey(k,true);vkey(k,false)};
 addEventListener('pointermove',e=>{
  if(touchOn||e.pointerType!=='mouse'||!e.movementX&&!e.movementY)return;
  over=!!e.target.closest?.('#pcbar,#mm,#news');if(over||wanted(e.clientX,e.clientY))until=performance.now()+2200;else until=0
 });
 document.addEventListener('pointerleave',()=>{over=false;until=0});
 addEventListener('pointerdown',e=>{down=e.target});
 // A click beside a menu closes it, but not the end of a drag that began inside.
 const BESIDE=['picker','closet','map'];
 document.addEventListener('click',e=>{
  if(touchOn)return;
  if(e.target===down&&BESIDE.includes(e.target.id))press('Escape');
  // A clicked button must not keep the focus: Space and Enter belong to the game.
  const a=document.activeElement;if(!naming&&a&&a.tagName==='BUTTON')a.blur()
 });
 $('pcMenu').addEventListener('click',()=>{unlock();over=false;toggleSheet(true)});
 for(const b of document.querySelectorAll('#tgrid [data-k]')){const k=document.createElement('kbd');k.className='konly';k.textContent=keyName(b.dataset.k==='CLOSE'?'Escape':b.dataset.k);b.appendChild(k)}
 return {tick,get shown(){return !!shown}}
})();
