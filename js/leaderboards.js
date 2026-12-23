// Freeride · Worldwide leaderboards on public Nostr relays
// ---- Worldwide leaderboards on public Nostr relays ----
// Every rider signs their best per board with a key kept in this browser (kind 30078, one replaceable event per board).
const LB_RELAYS=['wss://nos.lol','wss://nostr.mom','wss://relay.primal.net','wss://relay.snort.social','wss://relay.damus.io','wss://relay.nostr.net'];
const LB_LIBS=['https://cdn.jsdelivr.net/npm/nostr-tools@2.7.2/+esm','https://esm.sh/nostr-tools@2.7.2'];
const LB_APP=NET_APP.startsWith('freeride-summit-multiplayer-v1')?'freeride-summit-lb1'+MAPID:'freeride-summit-lokal-test'+MAPID;
const escH=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hexOf=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join(''),bytesOf=s=>Uint8Array.from(s.match(/../g),h=>parseInt(h,16));
// Riders taken off every board for cheating (since 1.8.37). Their signed entries stay on the relays, where only they could delete
// them, so the game leaves them out by public key; a new name does not help.
const LB_BANNED=new Set(['da92a3fdb4a75e47ff76efef8a8f1ef60ccef8670b19f21032f921f16e72bb62']);
let NT=null,lbMe=null,lbSteezSent=0;const lbCache={};
async function lbLib(){
 if(OFFLINE)throw Error("offline");
 if(NT)return NT;
 for(const u of LB_LIBS){try{const m=await import(u);if(m.finalizeEvent&&m.verifyEvent){NT=m;return m}}catch{}}
 throw new Error('offline')
}
async function lbSigner(){
 const m=await lbLib();
 if(!lbMe){let s=store.get('fs3d_lbkey','');if(!/^[0-9a-f]{64}$/.test(s)){s=hexOf(m.generateSecretKey());store.set('fs3d_lbkey',s)}const sk=bytesOf(s);lbMe={sk,pk:m.getPublicKey(sk)}}
 return lbMe
}
function lbSocket(url,msg,onMsg,ms){
 return new Promise(ok=>{let ws=null;const t=setTimeout(()=>done(null),ms);
  function done(v){clearTimeout(t);try{ws&&ws.close()}catch{}ok(v)}
  try{ws=new WebSocket(url)}catch{return done(null)}
  ws.onopen=()=>ws.send(JSON.stringify(msg));
  ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch{return}const r=onMsg(d);if(r!==undefined)done(r)};
  ws.onerror=()=>done(null)})
}
const lbHigher=b=>b==='steez'||b==='adler'||/_2$/.test(b);
function lbPiste(b){const i=b.lastIndexOf('_');return i>0?PISTES.find(p=>p.key===b.slice(0,i)):null}
function lbValid(b,v){
 if(!isFinite(v)||v<=0)return false;
 if(b==='steez')return v<=2147483647;if(b==='adler')return v<=400;if(/_2$/.test(b))return v<=5e6;
 const p=lbPiste(b);return v<3600&&(!p||p.L/v<46)
}
function lbFormat(b,v){
 if(b==='steez')return Math.round(v).toLocaleString('en-US')+' Steez';
 if(b==='adler')return v.toFixed(1)+' m';
 return /_2$/.test(b)?Math.round(v).toLocaleString('en-US')+' pts':fmtT(v)
}
async function lbPublish(b,v){
 if(OFFLINE||!riderName||noTimes()||!lbValid(b,v))return false;
 try{
  const m=await lbLib(),k=await lbSigner();if(LB_BANNED.has(k.pk))return false;
  const ev=m.finalizeEvent({kind:30078,created_at:Math.floor(Date.now()/1000),tags:[['d',LB_APP+':'+b],['t',LB_APP+'-'+b]],content:JSON.stringify({n:riderName,v,g:gear.board?1:0})},k.sk);
  const ok=await Promise.all(LB_RELAYS.map(u=>lbSocket(u,['EVENT',ev],d=>d[0]==='OK'&&d[1]===ev.id?!!d[2]:undefined,7000)));
  const rows=lbCache[b];if(rows){const r=rows.find(r=>r.pk===k.pk);if(r){r.v=v;r.name=riderName}else rows.push({pk:k.pk,name:riderName,v,g:gear.board?1:0});rows.sort((x,y)=>lbHigher(b)?y.v-x.v:x.v-y.v)}
  return ok.some(Boolean)
 }catch{return false}
}
async function lbFetch(b){
 const m=await lbLib();await lbSigner();const seen=new Map();
 await Promise.all(LB_RELAYS.map(u=>lbSocket(u,['REQ','lb',{kinds:[30078],'#t':[LB_APP+'-'+b],limit:500}],d=>{
  if(d[0]==='EVENT'&&d[2]&&typeof d[2].pubkey==='string'&&!LB_BANNED.has(d[2].pubkey)){const e=d[2],o=seen.get(e.pubkey);if(!o||o.created_at<e.created_at)seen.set(e.pubkey,e)}
  if(d[0]==='EOSE'||d[0]==='CLOSED')return true},7000)));
 const rows=[];
 for(const e of seen.values()){
  try{
   if(e.kind!==30078||!e.tags.some(t=>t[0]==='d'&&t[1]===LB_APP+':'+b)||!m.verifyEvent(e))continue;
   const c=JSON.parse(e.content),v=Number(c.v);if(!lbValid(b,v))continue;
   rows.push({pk:e.pubkey,name:String(c.n||'?').slice(0,16),v,g:c.g?1:0})
  }catch{}
 }
 rows.sort((x,y)=>lbHigher(b)?y.v-x.v:x.v-y.v);rows.at=performance.now();lbCache[b]=rows;return rows
}
function lbList(b,rows,limit){
 if(!rows)return '<div class="lbnone">No connection to the world leaderboard.</div>';
 if(!rows.length)return '<div class="lbnone">No entries yet. First place is up for grabs.</div>';
 const me=lbMe&&lbMe.pk,mine=rows.findIndex(r=>r.pk===me);
 const row=(r,i)=>'<li'+(r.pk===me?' class="me"':'')+'><b>'+(i+1)+'</b><span>'+escH(r.name)+(r.pk===me?' · You':'')+'</span><em>'+lbFormat(b,r.v)+'</em></li>';
 return '<ol class="lb">'+rows.slice(0,limit).map(row).join('')+(mine>=limit?'<li class="gap">· · ·</li>'+row(rows[mine],mine):'')+'</ol>'+(rows.length>limit?'<div class="lbnone">'+rows.length+' riders on this board</div>':'')
}
// Load the board, add the rider's own result if it beats their entry, then show it in box. A board seen before shows at once;
// wait (ms) holds the download back while someone is still scrolling through the runs.
async function lbShow(box,b,title,score,wait=0){
 const head='<div class="lbh">'+escH(title)+'</div>',limit=box.id==='lbBox'?10:touchOn?15:clamp(Math.floor((box.clientHeight-95)/32),6,15)||10;
 if(OFFLINE){box.innerHTML=head+'<div class="lbnone">Offline</div>';return}
 const token={},old=lbCache[b];box.lbToken=token;
 box.innerHTML=head+(old?lbList(b,old,limit):'<div class="lbnone">Loading world leaderboard …</div>');
 let rows=old;
 if(!old||!wait||performance.now()-old.at>60000){
  if(wait){await new Promise(r=>setTimeout(r,wait));if(box.lbToken!==token)return}
  try{rows=await lbFetch(b)}catch{}
  if(box.lbToken!==token)return
 }
 if(rows&&lbMe&&score!=null&&riderName&&lbValid(b,score)){
  const mine=rows.find(r=>r.pk===lbMe.pk);
  if(!mine||(lbHigher(b)?score>mine.v:score<mine.v)){
   if(mine){mine.v=score;mine.name=riderName}else rows.push({pk:lbMe.pk,name:riderName,v:score,g:gear.board?1:0});
   rows.sort((x,y)=>lbHigher(b)?y.v-x.v:x.v-y.v);lbPublish(b,score)
  }
 }
 box.innerHTML=head+lbList(b,rows,limit)
}
// L: every board (since 1.8.41). Number keys or a tap choose the difficulty, W S the run in the list on the left, A D the mode.
// The own record stands beside every run, the world list on the right.
const LB_MODES=['Downhill','Slalom','Trick session','Avalanche escape','Free ride · gate time'];
let lbView={i:0,m:0,g:-1};
function lbGroups(){
 const timed=PIN_ORDER.filter(i=>i<PISTES.length&&PISTES[i].timed);
 return [{t:'Overall',col:'#ffd23f',items:['steez','adler']},...DIFFORDER.map(d=>({t:DIFF[d][1],sub:DIFF[d][2],col:DIFF[d][0],items:timed.filter(i=>PISTES[i].diff===d)})).filter(g=>g.items.length)]
}
const lbBoards=()=>lbGroups().flatMap(g=>g.items);
const lbKey=it=>typeof it==='number'?PISTES[it].key+'_'+lbView.m:it;
const lbName=it=>it==='steez'?'Steez':it==='adler'?ZT?'Falkenschanze':'Adlerschanze':PISTES[it].name;
function lbMine(b){
 if(b==='steez')return steez||null;if(b==='adler')return hill.best||null;
 const p=lbPiste(b);if(!p)return null;if(/_4$/.test(b))return BEST[p.key]||null;return records[b]??null
}
function openBoards(){
 releaseAll();closeHelp();helpKind='lb';
 const cur=race?race.p:current(),i=lbBoards().indexOf(PISTES.indexOf(cur)),h=$('help');
 lbView={i:i<0?0:i,m:mode,g:-1};
 h.classList.remove('wide');h.classList.add('boards','on');
 h.innerHTML=menuBar('KeyL')+'<header class="hhead"><h2>Leaderboards</h2><div class="lbgrps"></div></header>'
  +'<div class="lbgrid"><div class="lbruns"></div><section><div class="lbmodes"></div><div id="lbPanel"></div><div class="lbown"></div></section></div>'
  +'<p class="hfoot"><span><kbd>1</kbd>–<kbd>'+lbGroups().length+'</kbd> <span>Difficulty</span></span><span><kbd>W</kbd> <kbd>S</kbd> <span>Choose run</span></span><span><kbd>A</kbd> <kbd>D</kbd> <span>Mode</span></span><span><kbd>L</kbd> <span>Close</span></span></p>'+touchFoot([['KeyL','Close',1]]);
 drawBoards()
}
// Only what changed is drawn again, so the list keeps its place while scrolling.
function drawBoards(){
 const h=$('help'),q=s=>h.querySelector(s),groups=lbGroups(),it=lbBoards()[lbView.i],g=groups.findIndex(x=>x.items.includes(it)),run=typeof it==='number',b=lbKey(it),mine=lbMine(b);
 if(g!==lbView.g){lbView.g=g;q('.lbgrps').innerHTML=groups.map((x,n)=>'<button type="button" data-g="'+n+'"'+(n===g?' class="on"':'')+'><kbd>'+(n+1)+'</kbd><i style="background:'+x.col+'"></i><span>'+x.t+'</span></button>').join('')}
 const at=lbBoards().indexOf(groups[g].items[0]);
 q('.lbruns').innerHTML=groups[g].items.map((x,n)=>{const v=lbMine(lbKey(x));return '<button type="button" data-n="'+(at+n)+'"'+(x===it?' class="on"':'')+'><b>'+escH(lbName(x))+'</b><em>'+(v==null?'–':lbFormat(lbKey(x),v))+'</em></button>'}).join('');
 q('.lbmodes').innerHTML=run?LB_MODES.map((t,n)=>'<button type="button" data-m="'+n+'"'+(n===lbView.m?' class="on"':'')+'>'+t.split(' · ')[0]+'</button>').join(''):'';
 q('.lbown').innerHTML='<span>Your record</span> <b>'+(mine==null?'–':lbFormat(b,mine))+'</b>';
 const box=q('.lbruns'),on=q('.lbruns .on');
 if(on&&box.scrollHeight>box.clientHeight)box.scrollTop=on.offsetTop-box.offsetTop-(box.clientHeight-on.offsetHeight)/2;
 const p=run?PISTES[it]:null;
 lbShow($('lbPanel'),b,p?p.name+' · '+LB_MODES[lbView.m]+' · '+(p.L/1000).toFixed(2)+' km':it==='steez'?'Steez collected from all tricks':'Longest jump off the K 120 hill',mine,280)
}
function boardsKey(c){
 if(menuGo(c,'KeyL'))return;
 const n=lbBoards().length,run=typeof lbBoards()[lbView.i]==='number',step={KeyW:-1,ArrowUp:-1,KeyS:1,ArrowDown:1}[c],turn={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1}[c];
 if(step)lbView.i=(lbView.i+n+step)%n;
 else if(turn){if(!run)return;lbView.m=(lbView.m+5+turn)%5}
 else if(/^Digit[1-9]$/.test(c)){const g=lbGroups()[c.slice(-1)-1];if(!g)return;lbView.i=lbBoards().indexOf(g.items[0])}
 else{if(['KeyL','Escape','KeyX','Enter'].includes(c))closeHelp();return}
 drawBoards()
}
$('help').addEventListener('click',e=>{
 const r=helpKind==='lb'&&e.target.closest('[data-g],[data-n],[data-m]');if(!r)return;const d=r.dataset;
 if(d.g)boardsKey('Digit'+(+d.g+1));else{if(d.n)lbView.i=+d.n;else lbView.m=+d.m;drawBoards()}
});
setInterval(()=>{if(riderName&&steez>lbSteezSent&&!document.hidden){lbSteezSent=steez;lbPublish('steez',steez)}},150000);
