// Freeride · Map selection (since 1.7.31). The trail map header shows the current map; a click opens the map sheet.
// Since 1.8.46 there are two maps. Only one is ever loaded (ZT in core.js): choosing the other one reloads the page and rides on
// under the same name. facts: runs, lifts, km, summit and vertical, for the card of the map that is not loaded; pic: its picture.
const MAPS=[
 {id:'risser-tal',name:'Rißer-Tal',sub:'Alpine valley with village, park and glacier',live:true,pic:'img/map-risser-tal.jpg',facts:[52,18,61,2400,911]},
 {id:'zirbental',name:'Zirbental',sub:'Small valley full of detail: silver mine, gnome trail, frozen lake',live:true,pic:'img/map-zirbental.jpg',facts:[10,4,13,2009,509]},
 {id:'next-1',name:'New map',sub:'In the works',soon:true}
];
const curMap=MAPS[ZT?1:0];

// Facts about the loaded map, read from the runs and lifts themselves.
function mapFacts(){let top=-1e9,low=1e9;for(const p of PISTES){top=Math.max(top,p.G[0]);low=Math.min(low,p.G[p.n])}
 const km=PISTES.reduce((a,p)=>a+p.L,0)/1000;
 return[PISTES.length,LIFTDATA.filter(l=>!l.twin).length,Math.round(km),Math.round(top+1460),Math.round(top-low)]}
const factRow=f=>[[f[0],'runs'],[f[1],'lifts'],[f[2],'km of runs'],[f[3].toLocaleString('en-US')+' m','top'],[f[4]+' m','vertical']];
// Leave for another map. From the slope the same rider goes straight on (mapHop), from the start window it opens again.
function rideMap(m){
 store.set('fs3d_map',m.id);if(!naming)try{sessionStorage.setItem('fs3d_hop','1')}catch(e){}
 toast('Off to '+m.name);const go=()=>location.reload();
 if(acctOn)Promise.race([acctSync(),new Promise(r=>setTimeout(r,1500))]).then(go,go);else setTimeout(go,250)}
function mapHop(){let hop=null;try{hop=sessionStorage.getItem('fs3d_hop');sessionStorage.removeItem('fs3d_hop')}catch(e){}if(hop&&$('riderName').value)submitName()}
const nextMap=()=>{const l=MAPS.filter(m=>m.live);return l[(l.indexOf(curMap)+1)%l.length]};

function mapsInit(){
 const h=$('mapc').querySelector('header strong');if(!h)return;
 const b=document.createElement('button');b.id='mapname';b.type='button';b.setAttribute('aria-haspopup','dialog');
 b.innerHTML='<span>Trail map · <kbd>B</kbd> maps</span><b>'+curMap.name+'</b><i aria-hidden="true">▾</i>';h.replaceWith(b);
 const s=document.createElement('div');s.id='mapsheet';s.setAttribute('role','dialog');s.setAttribute('aria-label','Choose a map');$('map').appendChild(s);
 b.addEventListener('click',e=>{e.stopPropagation();toggleMapSheet()});
 s.addEventListener('click',e=>{const c=e.target.closest('[data-map]');if(e.target.closest('#msx')||e.target===s){toggleMapSheet(false);return}if(!c)return;
  const m=MAPS.find(x=>x.id===c.dataset.map);if(m.soon){c.classList.remove('nope');void c.offsetWidth;c.classList.add('nope');toast('This map is coming soon');return}
  toggleMapSheet(false);if(m===curMap)toast(m.name+' · you are here');else rideMap(m)})
 for(const id of ['loadMap','idMap'])if($(id))$(id).textContent=curMap.name;
 $('idMapGo').lastChild.textContent=nextMap().name;$('idMapGo').addEventListener('click',()=>rideMap(nextMap()))}

function mapSheetOn(){return $('mapsheet')?.classList.contains('on')}
function toggleMapSheet(on=!mapSheetOn()){const s=$('mapsheet');if(!s)return;
 if(on){
  s.innerHTML='<div class="mshead"><div><small>← → pick · Enter ride · Esc back</small><h3>Choose a map</h3></div><button class="btn" id="msx">Close <kbd>Esc</kbd></button></div><div class="mscards">'+
   MAPS.map(m=>'<button type="button" class="mcard'+(m.soon?' soon':'')+(m===curMap?' on':'')+'" data-map="'+m.id+'"'+(m.soon?' aria-disabled="true"':'')+'>'+
    '<span class="mthumb">'+(m.soon?'<i>?</i>':m===curMap?'<canvas width="320" height="200"></canvas>':'<img src="'+m.pic+'" alt="" width="320" height="200">')+(m===curMap?'<em>You are here</em>':m.soon?'<em>Coming soon</em>':'')+'</span>'+
    '<b>'+m.name+'</b><small>'+m.sub+'</small>'+(m.live?'<span class="mfacts">'+factRow(m===curMap?mapFacts():m.facts).map(([v,l])=>'<span><b>'+v+'</b>'+l+'</span>').join('')+'</span>':'<span class="mfacts lock"><span>🔒 Locked</span></span>')+'</button>').join('')+'</div>';
  const cv=s.querySelector('.mcard.on canvas');if(cv&&typeof miniBase!=='undefined'){const k=MR/MW,bb=MAPX.bb,w=(bb[1]-bb[0])*k,hh=(bb[3]-bb[2])*k,sc=Math.max(320/w,200/hh);
   cv.getContext('2d').drawImage(miniBase,bb[0]*k+(w-320/sc)/2,bb[2]*k+(hh-200/sc)/2,320/sc,200/sc,0,0,320,200)}}
 s.classList.toggle('on',on);$('mapname')?.setAttribute('aria-expanded',on);if(on){mapSel=Math.max(0,MAPS.indexOf(curMap));mapSheetKey('')}}

mapsInit();

// Keyboard in the map sheet: ← → (or A D) pick a card, Enter takes it, Esc or M closes.
let mapSel=0;
function mapSheetKey(c){const cards=[...document.querySelectorAll('#mapsheet .mcard')];if(!cards.length)return;
 if(['ArrowLeft','KeyA','ArrowUp','KeyW'].includes(c))mapSel=(mapSel+cards.length-1)%cards.length;
 else if(['ArrowRight','KeyD','ArrowDown','KeyS'].includes(c))mapSel=(mapSel+1)%cards.length;
 else if(['Enter','Space','KeyF'].includes(c)){cards[mapSel].click();return}
 else{cards.forEach((el,i)=>el.classList.toggle('kb',i===mapSel));return}
 cards.forEach((el,i)=>el.classList.toggle('kb',i===mapSel))}
