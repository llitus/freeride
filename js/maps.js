// Freeride · Map selection (since 1.7.31). The trail map header shows the current map; a click opens the map sheet.
// Rißer-Tal is the only map so far; the other slots are locked until a new map is built.
const MAPS=[
 {id:'risser-tal',name:'Rißer-Tal',sub:'Alpine valley with village, park and glacier',live:true},
 {id:'next-1',name:'New map',sub:'In the works',soon:true},
 {id:'next-2',name:'New map',sub:'In the works',soon:true}
];
let curMap=MAPS.find(m=>m.id===store.get('fs3d_map','risser-tal')&&m.live)||MAPS[0];

// Facts about the loaded map, read from the runs and lifts themselves.
function mapFacts(){let top=-1e9,low=1e9;for(const p of PISTES){top=Math.max(top,p.G[0]);low=Math.min(low,p.G[p.n])}
 const km=PISTES.reduce((a,p)=>a+p.L,0)/1000;
 return[[PISTES.length,'runs'],[LIFTDATA.filter(l=>!l.twin).length,'lifts'],[Math.round(km),'km of runs'],[Math.round(top+1460).toLocaleString('en-US')+' m','top'],[Math.round(top-low)+' m','vertical']]}

function mapsInit(){
 const h=$('mapc').querySelector('header strong');if(!h)return;
 const b=document.createElement('button');b.id='mapname';b.type='button';b.setAttribute('aria-haspopup','dialog');
 b.innerHTML='<span>Trail map · <kbd>B</kbd> maps</span><b>'+curMap.name+'</b><i aria-hidden="true">▾</i>';h.replaceWith(b);
 const s=document.createElement('div');s.id='mapsheet';s.setAttribute('role','dialog');s.setAttribute('aria-label','Choose a map');$('map').appendChild(s);
 b.addEventListener('click',e=>{e.stopPropagation();toggleMapSheet()});
 s.addEventListener('click',e=>{const c=e.target.closest('[data-map]');if(e.target.closest('#msx')||e.target===s){toggleMapSheet(false);return}if(!c)return;
  const m=MAPS.find(x=>x.id===c.dataset.map);if(m.soon){c.classList.remove('nope');void c.offsetWidth;c.classList.add('nope');toast('This map is coming soon');return}
  curMap=m;store.set('fs3d_map',m.id);toggleMapSheet(false);toast(m.name+' · you are here')})
 for(const id of ['loadMap','idMap'])if($(id))$(id).textContent=curMap.name}

function mapSheetOn(){return $('mapsheet')?.classList.contains('on')}
function toggleMapSheet(on=!mapSheetOn()){const s=$('mapsheet');if(!s)return;
 if(on){const f=mapFacts();
  s.innerHTML='<div class="mshead"><div><small>← → pick · Enter ride · Esc back</small><h3>Choose a map</h3></div><button class="btn" id="msx">Close <kbd>Esc</kbd></button></div><div class="mscards">'+
   MAPS.map(m=>'<button type="button" class="mcard'+(m.soon?' soon':'')+(m===curMap?' on':'')+'" data-map="'+m.id+'"'+(m.soon?' aria-disabled="true"':'')+'>'+
    '<span class="mthumb">'+(m.soon?'<i>?</i>':'<canvas width="320" height="200"></canvas>')+(m===curMap?'<em>You are here</em>':m.soon?'<em>Coming soon</em>':'')+'</span>'+
    '<b>'+m.name+'</b><small>'+m.sub+'</small>'+(m.live?'<span class="mfacts">'+f.map(([v,l])=>'<span><b>'+v+'</b>'+l+'</span>').join('')+'</span>':'<span class="mfacts lock"><span>🔒 Locked</span></span>')+'</button>').join('')+'</div>';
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
