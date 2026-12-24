// Freeride · Settings (since 1.8.7): key N opens one menu for everything that used to have a hotkey of its own.
// Rows are sliders, switches or actions. W S selects, A D changes, F confirms; by touch every row can be tapped.
const Settings=(()=>{
 const onOff=v=>v?'On':'Off',locked=()=>{if(!adminWorld)return false;toast('The admin controls weather and time of day right now');return true};
 const outdoors=()=>{if(!Lodge.inside())return true;toast('This works out on the slopes');return false};
 // bar: 0–10, or 0–n · step(dir): a switch · go(): an action that leaves the menu
 const ROWS=[
  {t:'Camera distance',bar:()=>camDist,set:setCamDist,v:()=>Math.round(camFar()*100)+' %',d:()=>camMode===3?'First person has no distance. Press V after closing to switch the camera.':camMode===2?'Panorama keeps its own distance. Press V after closing to switch the camera.':'How far the camera stays behind your rider. 100 % is the standard.'},
  {t:'Graphics',v:()=>Look.label,step(dir){const n=Look.NAMES.length+1;Look.pick((Look.choice+1+dir+n)%n-1)},d:()=>Look.able?['Straight picture without effects, for slow devices.','Glow, valley haze and richer colours.','Adds shade in corners, sun rays and shadows far away.','Finest shadows and shade, for strong graphics cards.'][Look.level]+(Look.choice<0?' Auto picks what your device can do.':''):'This device only supports Low'},
  {t:'Volume',bar:()=>vol,set:setVol,v:()=>vol?vol*10+' %':'Muted',d:()=>'Wind, skis, engine and the music in the Gipfelstube.'},
  {t:'Weather',v:()=>WEATHERS[weather],step(dir){if(!locked())setWeather((weather+WEATHERS.length+dir)%WEATHERS.length)},d:()=>['Open sky with drifting clouds.','Flakes fall from the sky and the light turns grey.','Wind drives the snow across the slopes and you barely see the next marker.','A sea of fog fills the valley, the peaks stand in the sun.'][weather]},
  {t:'Time of day',v:()=>TOD[tod].name,step(dir){if(!locked()){tod=TODORDER[(TODORDER.indexOf(tod)+TOD.length+dir)%TOD.length];applyTOD()}},d:()=>'Day, golden hour, sunset or a night under the moon.'},
  {t:'Language',v:()=>LANG==='de'?'Deutsch':'English',step(){setLang(LANG==='de'?'en':'de',true)},d:()=>'Names of places, runs and lifts stay German.'},
  {t:'Touch controls',v:()=>onOff(touchOn),step(){if(touchOn&&!matchMedia('(any-pointer:fine)').matches){toast('Phones and tablets always use touch');return}setTouch(!touchOn);if(picker==='settings')Settings.open()},d:()=>'Joystick and buttons on the screen.'},
  {t:'Build',v:()=>'Open',go(){if(!outdoors())return;if(race){toast('Building only in free ride');return}closePicker();if(spec)stopSpec();leaveFinish();resumePlay();buildOpen=true;$('bp').classList.add('on')},d:()=>'Put kickers, boxes, rails and trees in front of you.'},
  {t:'Password',v:()=>acctOn&&ACCT?'Change':'Add',go(){if(!outdoors())return;if(OFFLINE){toast('Accounts need a connection');return}closePicker();if(spec)stopSpec();leaveFinish();resumePlay();acctProtect()},d:()=>acctOn&&ACCT?'Set a new password for your account. Your progress stays.':'Protect your name and take your progress to every device.'},
  {t:'What\'s new',v:()=>News.LOG[0].v,go(){closePicker();News.show(30)},d:()=>'Shows the latest update again.'},
  // Further rows go here with a place of their own (o), so the number keys of the rows above stay what they are.
  {t:'Field of view',o:1,n:(FOV.max-FOV.min)/FOV.step,bar:()=>(camFov-FOV.min)/FOV.step,set:i=>setCamFov(FOV.min+i*FOV.step),v:()=>camFov+'°',d:()=>camMode===2?'Panorama zooms by itself. Press V after closing to switch the camera.':'How much you see at once, in degrees. 62 is the standard, 40 the narrowest.'}
 ];
 // Only with touch on, shown right below its switch; the numbers of the other rows never change.
 const STEER={t:'Steering',o:13,bar:()=>stickSharp,set(v){stickSharp=clamp(Math.round(v),0,10);store.set('fs3d_tsteer',stickSharp)},v:()=>stickSharp<4?'Calm':stickSharp>6?'Sharp':'Balanced',d:()=>'How quickly the joystick turns you. Calm makes wide, smooth curves easier.'};
 let at=0,els=[],drag=null;
 const slider=()=>!!ROWS[at].bar,place=r=>r.o??ROWS.indexOf(r)*2;
 // The next row as they stand on the screen.
 const go=d=>{const L=[...ROWS].sort((a,b)=>place(a)-place(b));at=ROWS.indexOf(L[(L.indexOf(ROWS[at])+d+L.length)%L.length])};
 const put=(el,s)=>{if(el._s!==s){el._s=s;el.textContent=s}};
 // The rows are built once and then only updated, so a finger can keep dragging a slider.
 function open(){
  const card=$('pickcard'),k=ROWS.indexOf(STEER);els=[];if(touchOn&&k<0)ROWS.push(STEER);if(!touchOn&&k>=0)ROWS.splice(k,1);at=Math.min(at,ROWS.length-1);
  card.innerHTML=menuBar('KeyN')+'<button type="button" class="btn setx">Done</button><h2>Settings</h2><div class="sets">'+ROWS.map((r,i)=>'<div class="set" data-set="'+i+'" style="order:'+place(r)+'"><strong>'+(i<10?(i+1)%10:'')+'</strong><b>'+r.t+'</b>'+(r.bar?'<span class="sbar"><i></i></span>':'')+'<em></em></div>').join('')+'</div><p></p><footer><span>W S select</span><b></b><span>N close</span></footer>';
  card.querySelectorAll('.set').forEach(el=>els.push({el,em:el.querySelector('em'),bar:el.querySelector('.sbar i')}));draw()
 }
 function draw(){
  const card=$('pickcard');
  ROWS.forEach((r,i)=>{const e=els[i];if(!e)return;e.el.classList.toggle('on',i===at);put(e.em,r.v());if(e.bar)e.bar.style.width=r.bar()*100/(r.n||10)+'%'});
  put(card.querySelector('p'),ROWS[at].d());put(card.querySelector('footer b'),ROWS[at].go?'F open':'A D change')
 }
 function change(dir){const r=ROWS[at];if(r.bar)r.set(r.bar()+dir);else if(r.step)r.step(dir)}
 function key(c){
  if(['KeyN','Escape'].includes(c)){closePicker();return}
  if(c==='KeyW'||c==='ArrowUp')go(-1);
  else if(c==='KeyS'||c==='ArrowDown')go(1);
  else if(c==='KeyA'||c==='ArrowLeft')change(-1);
  else if(c==='KeyD'||c==='ArrowRight')change(1);
  else if(/^Digit\d$/.test(c))at=(Number(c.slice(-1))+9)%10;
  else if(['KeyF','Enter','Space'].includes(c)){if(ROWS[at].go){ROWS[at].go();return}if(slider()){closePicker();return}change(1)}
  if(picker==='settings')draw()
 }
 // Touch: tap a row to switch it, drag along a bar.
 const slide=e=>{const r=drag.getBoundingClientRect();ROWS[at].set(Math.round(clamp((e.clientX-r.left)/r.width,0,1)*(ROWS[at].n||10)));draw()};
 $('pickcard').addEventListener('pointerdown',e=>{
  if(picker!=='settings')return;const el=e.target.closest('.set');if(!el)return;
  at=+el.dataset.set;drag=e.target.closest('.sbar');if(drag){e.preventDefault();slide(e)}else draw()
 });
 addEventListener('pointermove',e=>{if(drag&&picker==='settings')slide(e)});
 for(const n of ['pointerup','pointercancel'])addEventListener(n,()=>drag=null);
 $('pickcard').addEventListener('click',e=>{
  if(picker!=='settings')return;if(e.target.closest('.setx')){closePicker();return}
  if(!e.target.closest('.set')||e.target.closest('.sbar')||slider())return;unlock();key('KeyF')});
 return {open,draw,key,slider,get row(){return at},ROWS}
})();
