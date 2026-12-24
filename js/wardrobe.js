// Freeride · Gear and outfits in one menu (key I, since 1.8.59; before that outfits had a menu of their own on O)
// Left the rider with everything chosen so far, right the rows for the gear and every outfit as a small picture.
// STANCE: how the rider stands in the pictures, taken once while loading: with poles, without, on the snowboard, on foot.
let thumbs=[];
const STANCE={};
const stanceOf=g=>g.board===1?'board':g.board?'foot':g.poles?'poles':'free';
function captureNeutral(){
 const sport=gear;
 for(const [name,g] of Object.entries({board:{board:1},foot:{board:3},free:{board:0,poles:0},poles:{board:0,poles:1}})){
  gear={...sport,...g};showEquipment();placeRig(.016);for(let i=0;i<(name==='poles'?1:60);i++)poseSkier(.016);
  const list=STANCE[name]=[];rig.traverse(o=>list.push([o,o.position.clone(),o.quaternion.clone()]))
 }
 gear=sport;showEquipment()
}
// Photo studio: fn gets shoot(outfit, gear) which returns a picture of 450 × 600.
function studioShots(fn){
 const studio=new T.Scene(),camera=new T.OrthographicCamera(-.86,.86,1.15,-1.15,.01,20);
 const key=new T.DirectionalLight(0xfff5ea,1.5),rim=new T.DirectionalLight(0xbdeaff,1.7);
 key.position.set(3,5,4);rim.position.set(-3,2,-4);
 studio.add(new T.HemisphereLight(0xf2f8ff,0xa6bad0,.82),key,rim);
 camera.position.set(2.45,2,5);camera.lookAt(0,.86,0);
 // Drawn at twice the size and scaled down, so the edges are smooth.
 const F=MOBILE?1:2,W=450*F,H=600*F,rt=new T.WebGLRenderTarget(W,H,{encoding:T.sRGBEncoding}),pixels=new Uint8Array(W*H*4);
 const saved=[];rig.traverse(o=>saved.push([o,o.position.clone(),o.quaternion.clone(),o.visible]));
 const prior=OUT,sport=gear,old=renderer.getRenderTarget(),bg=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
 const shoot=(kit,g)=>{
  OUT=kit;gear=g.board===2?{...g,board:3}:g;
  Tumble.clear(BONES);STANCE[stanceOf(g)].forEach(([o,p,q])=>{o.position.copy(p);o.quaternion.copy(q)});
  showEquipment();SK.head.children.forEach(o=>{if(o.isMesh)o.visible=kitOn(o)});rig.position.set(0,0,0);rig.quaternion.identity();spinner.quaternion.identity();
  repaint();Gloss.studio(()=>renderer.render(studio,camera));
  renderer.readRenderTargetPixels(rt,0,0,W,H,pixels);
  const big=document.createElement('canvas');big.width=W;big.height=H;
  const ctx=big.getContext('2d'),img=ctx.createImageData(W,H);
  for(let j=0;j<H;j++)img.data.set(pixels.subarray(j*W*4,(j+1)*W*4),(H-j-1)*W*4);
  ctx.putImageData(img,0,0);return big
 };
 try{studio.add(rig);rig.visible=true;renderer.setClearColor(0,0);renderer.setRenderTarget(rt);fn(shoot)}
 finally{
  renderer.setRenderTarget(old);renderer.setClearColor(bg,alpha);rt.dispose();scene.add(rig);
  OUT=prior;gear=sport;repaint();showEquipment();
  saved.forEach(([o,p,q,v])=>{o.position.copy(p);o.quaternion.copy(q);o.visible=v});rig.updateMatrixWorld(true)
 }
}
function wearKit(i){const o=OUTFITS[i];if(!o)return false;if(kitLocked(o)){toast(kitNeed(o));return false}if(OUT!==o)lookChanged('kit');OUT=o;store.set('fs3d_kitname',o.name);repaint();return true}
const kitTiles=()=>OUTFITS.map((o,i)=>'<button type="button" data-o="'+i+'" class="look'+(kitLocked(o)?' locked':'')+'"><kbd>'+(i+1)+'</kbd><img alt="" src="'+(thumbs[i]||'')+'"><span>'+o.name+'</span>'+(o.need?'<em class="need">'+(o.need>=1e6?o.need/1e6+'M':o.need/1e3+'k')+' Steez</em>':'')+'</button>').join('');
let kitShown='';
function drawKit(fresh){
 const k=kitDraft,o=OUTFITS[k.outfit]||OUT,has=$('kits'),look=JSON.stringify(k);
 if(fresh)kitShown='';
 if(look!==kitShown||!thumbs.length){
  let shot=null;
  studioShots(shoot=>{
   if(!thumbs.length)thumbs=OUTFITS.map(kit=>{const c=document.createElement('canvas');c.width=216;c.height=222;const big=shoot(kit,{...k,board:0,poles:1}),f=big.width/450,x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(big,92*f,12*f,266*f,274*f,0,0,216,222);return c.toDataURL('image/png')});
   shot=shoot(o,safeGear(k))
  });
  drawKit.shot=shot;kitShown=look
 }
 if(fresh||!has)$('pickcard').innerHTML=menuBar('KeyI')+'<h2>Gear and outfit</h2><div class="kitgrid"><div class="kitview"><canvas id="full" width="450" height="600"></canvas><div class="kitcap"><b id="kitn"></b><span id="colors"></span></div><div id="kitdeck">'+gearDeck()+'</div></div><div class="kitside"><div id="kitrows">'+gearRows()+'</div><div id="kits">'+kitTiles()+'</div></div></div><div class="kitfoot"><p id="kithint">'+gearHint()+'</p>'+touchFoot([['KeyF','Done',1]])+'</div>';
 else{$('kitrows').innerHTML=gearRows();$('kitdeck').innerHTML=gearDeck();$('kithint').textContent=gearHint()}
 const name=$('kitn'),colors=$('colors'),full=$('full');if(!name||!full)return;
 name.textContent=o.name+(kitLocked(o)?(LANG==='de'?', ab ':', from ')+o.need.toLocaleString(LANG)+' Steez':'');
 colors.innerHTML=[o.jacket,o.yoke,o.pants,o.helmet].map(c=>'<i style="background:'+c+'"></i>').join('');
 const x=full.getContext('2d');x.clearRect(0,0,450,600);x.imageSmoothingQuality='high';if(drawKit.shot)x.drawImage(drawKit.shot,0,0,450,600);
 $('kits').querySelectorAll('.look').forEach((b,j)=>{b.classList.toggle('worn',j===k.outfit);b.setAttribute('aria-pressed',String(j===k.outfit));if(j===k.outfit&&kitRow()==='outfit')b.scrollIntoView({block:'nearest'})})
}
