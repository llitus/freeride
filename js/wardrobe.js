// Freeride · Outfit wardrobe and photos
let wardrobe=false,photos=[],neutral=[];
function captureNeutral(){
 // Always on skis, whatever the rider chose last: the photos show the outfit in this pose.
 const sport=gear.board;gear.board=0;showEquipment();
 placeRig(.016);poseSkier(.016);rig.updateMatrixWorld(true);
 rig.traverse(o=>neutral.push([o,o.position.clone(),o.quaternion.clone(),o.visible]));gear.board=sport;showEquipment()
}
function takePhotos(){
 if(photos.length)return;
 const studio=new T.Scene(),camera=new T.OrthographicCamera(-.86,.86,1.15,-1.15,.01,20);
 const key=new T.DirectionalLight(0xfff5ea,1.5),rim=new T.DirectionalLight(0xbdeaff,1.7);
 key.position.set(3,5,4);rim.position.set(-3,2,-4);
 studio.add(new T.HemisphereLight(0xf2f8ff,0xa6bad0,.82),key,rim);
 camera.position.set(2.45,2,5);camera.lookAt(0,.86,0);
 // Drawn at twice the size and scaled down, so the edges are smooth.
 const F=MOBILE?1:2,W=450*F,H=600*F,rt=new T.WebGLRenderTarget(W,H,{encoding:T.sRGBEncoding}),pixels=new Uint8Array(W*H*4);
 const saved=neutral.map(([o])=>[o,o.position.clone(),o.quaternion.clone(),o.visible]);
 const prior=OUT,sport=gear.board,old=renderer.getRenderTarget(),bg=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
 const restore=arr=>arr.forEach(([o,p,q,v])=>{o.position.copy(p);o.quaternion.copy(q);o.visible=v});
 try{
  restore(neutral);gear.board=0;showEquipment();SK.head.children.forEach(o=>{if(o.isMesh)o.visible=kitOn(o)});studio.add(rig);rig.position.set(0,0,0);rig.quaternion.identity();spinner.quaternion.identity();
  renderer.setClearColor(0,0);renderer.setRenderTarget(rt);
  for(let i=0;i<OUTFITS.length;i++){
   OUT=OUTFITS[i];repaint();Gloss.studio(()=>renderer.render(studio,camera));
   renderer.readRenderTargetPixels(rt,0,0,W,H,pixels);
   const big=document.createElement('canvas');big.width=W;big.height=H;
   const ctx=big.getContext('2d'),img=ctx.createImageData(W,H);
   for(let j=0;j<H;j++)img.data.set(pixels.subarray(j*W*4,(j+1)*W*4),(H-j-1)*W*4);
   ctx.putImageData(img,0,0);const shot=document.createElement('canvas');shot.width=450;shot.height=600;const sx=shot.getContext('2d');sx.imageSmoothingQuality='high';sx.drawImage(big,0,0,450,600);photos.push(shot);
   const t=$('kits').querySelectorAll('canvas')[i];t.getContext('2d').drawImage(shot,92,12,266,274,0,0,t.width,t.height)
  }
 }finally{renderer.setRenderTarget(old);renderer.setClearColor(bg,alpha);rt.dispose();scene.add(rig);restore(saved);gear.board=sport;OUT=prior;repaint();showEquipment();rig.updateMatrixWorld(true)}
}
$('kits').innerHTML=OUTFITS.map((o,i)=>'<button data-o="'+i+'" class="look"><kbd>'+(i+1)+'</kbd><canvas width="216" height="222"></canvas><span>'+o.name+'</span>'+(o.need?'<em class="need">'+(o.need>=1e6?o.need/1e6+'M':o.need/1e3+'k')+' Steez</em>':'')+'</button>').join('');
function wearKit(i){const o=OUTFITS[i];if(!o)return false;if(kitLocked(o)){toast(kitNeed(o));return false}OUT=o;store.set('fs3d_kitname',o.name);repaint();return true}
const shots=[];
function outfitShot(i){if(!photos.length)takePhotos();return shots[i]||(shots[i]=photos[i]?photos[i].toDataURL('image/png'):'')}
function setKit(i){
 const item=OUTFITS[i];if(!item)return;
 if(kitLocked(item)){
  if(wardrobe){wardIndex=i;paintLook(i,item)}
  return
 }
 if(!wearKit(i))return;
 wardIndex=i;paintLook(i,item)
}
let wardIndex=0;
function paintLook(i,item){
 $('kitn').textContent=item.name+(kitLocked(item)?' · '+item.need.toLocaleString(LANG)+' Steez':'');
 $('colors').innerHTML=[item.jacket,item.yoke,item.pants,item.helmet].map(c=>'<i style="background:'+c+'"></i>').join('');
 document.querySelectorAll('.look').forEach((b,j)=>{b.classList.toggle('worn',OUTFITS[j]===OUT);b.classList.toggle('inspecting',i===j);b.setAttribute('aria-pressed',String(OUTFITS[j]===OUT))});
 if(photos[i]){const c=$('full').getContext('2d');c.clearRect(0,0,450,600);c.drawImage(photos[i],0,0)}
}
let wardDirect=false;
// direct: opened with O from the slope, so O or Esc go straight back to riding.
function dress(on,direct=false){
 releaseAll();wardrobe=on;if(on)wardDirect=direct;
 if(on){$('help').classList.remove('on');takePhotos();document.querySelectorAll('.look').forEach((b,j)=>b.classList.toggle('locked',kitLocked(OUTFITS[j])));setKit(OUTFITS.indexOf(OUT))}
 $('closet').classList.toggle('on',on)
}
function clothesKey(c){
 if(c==='KeyG'){dress(false);openPicker('mode');return}
 if(wardDirect&&['KeyO','KeyF','Escape','Enter','Space'].includes(c)){dress(false);return}
 if(['KeyI','KeyO','KeyF','Escape','Enter','Space'].includes(c)){dress(false);openPicker('gear');row=4;drawPicker();return}
 if(c==='KeyM'){dress(false);openMap();return}
 const n=Number(c.slice(-1)),move={KeyW:-3,KeyS:3,KeyA:-1,KeyD:1,ArrowUp:-3,ArrowDown:3,ArrowLeft:-1,ArrowRight:1}[c];
 if(n>=1&&n<=9)setKit(n-1);else if(move)setKit((wardIndex+move+OUTFITS.length)%OUTFITS.length)
}
$('kits').addEventListener('click',event=>{
 const cell=event.target.closest('button[data-o]');
 if(wardrobe&&cell)setKit(Number(cell.dataset.o))
});
$('wear').addEventListener('click',()=>clothesKey('KeyF'));
$('wearClose').addEventListener('click',()=>clothesKey('Escape'));
