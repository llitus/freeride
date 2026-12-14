// Accounts (since 1.7.39): rider name + password, progress synced across devices through the Cloudflare
// worker (see cloudflare/worker.js, class Accounts). The password is turned into a key with PBKDF2 here in
// the browser and never sent. Without a password you ride as a guest exactly like before.
let ACCT_URL=(typeof NET_SERVER==='string'&&NET_SERVER?NET_SERVER:'wss://freeride-mp.freeride-sumit.workers.dev').replace(/^ws/,'http')+'/acct/';
let ACCT=store.get('fs3d_acct',null),acctOn=false,acctBusy=false,acctConfirm='',acctSent='',acctNext=0;
if(!ACCT||typeof ACCT.name!=='string'||!/^[0-9a-f]{48}$/.test(ACCT.token||''))ACCT=null;
async function acctPost(op,body){
 const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),op==='check'?2500:8000);
 try{const r=await fetch(ACCT_URL+op,{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'text/plain'},signal:ctl.signal,keepalive:op==='save'});return await r.json()}
 catch(e){return {ok:false,err:'net'}}finally{clearTimeout(tm)}
}
async function acctKey(name,pw){
 const enc=new TextEncoder(),base=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('freeride-acct:'+name.toLowerCase()),iterations:100000},base,256);
 return [...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('')
}
// Everything that makes up a rider's progress, read from the running game.
function acctCollect(){
 return {steez,gear:{symbol:gear.symbol,board:gear.board,base:gear.base,trim:gear.trim,style:gear.style},kit:OUT.name,
  best:{...BEST},records:{...records},adler:hill.best||0,lbkey:store.get('fs3d_lbkey',''),lang:LANG}
}
// Server data merged into the running game: higher Steez and better times win, looks come from the account.
function acctApply(d){
 if(!d)return;
 if(d.steez>steez){steez=d.steez;store.set(steezKey(),steez)}
 for(const [k,v] of Object.entries(d.best||{}))if(!(k in BEST)||v<BEST[k])BEST[k]=v;store.set('fs3d_best',BEST);
 for(const [k,v] of Object.entries(d.records||{})){const hi=/_2$/.test(k);if(!(k in records)||(hi?v>records[k]:v<records[k]))records[k]=v}store.set('alpine_records',records);
 if(d.adler>(hill.best||0)){hill.best=d.adler;store.set('adlerPB',d.adler)}
 if(d.lbkey&&d.lbkey!==store.get('fs3d_lbkey','')){store.set('fs3d_lbkey',d.lbkey);lbMe=null}
 if(d.lang&&d.lang!==LANG)setLang(d.lang,true);
 const kit=OUTFITS.find(o=>o.name===d.kit&&!kitLocked(o));
 if(d.gear||kit){const g={...gear,...(d.gear||{})};g.board=clamp(g.board|0,0,2);applyGear({...g,outfit:OUTFITS.indexOf(kit||OUT)});if(typeof showSled==='function')showSled()}
}
function acctMsg(t,err){const e=$('nameError');e.textContent=t;e.classList.toggle('ok',!err)}
function acctShow(){
 const on=ACCT&&$('riderName').value.trim().toLowerCase()===ACCT.name.toLowerCase();
 $('riderPass').placeholder=on?'Logged in ✓':'Password (optional)';
 $('acctInfo').innerHTML=ACCT?'Account <b>'+escH(ACCT.name)+'</b> on this device · <span id="acctOut">F2 log out</span>':'With a password your Steez, outfits and best times sync to every device. A new name with a password creates an account.'
}
async function acctLogout(){
 if(!ACCT)return;const a=ACCT;ACCT=null;acctOn=false;store.set('fs3d_acct',null);acctShow();acctMsg('Logged out on this device.');
 acctPost('logout',{name:a.name,token:a.token})
}
// Called by submitName. Returns true when it took over (login, account or name check running).
function acctSubmit(name,pw){
 if(acctBusy)return true;
 const mine=ACCT&&ACCT.name.toLowerCase()===name.toLowerCase();
 acctBusy=true;$('identity').classList.add('busy');
 (async()=>{
  let r,made=false;
  if(pw){
   if(pw.length<6){acctMsg('The password needs at least 6 characters.',true);return}
   acctMsg('Checking …');
   const key=await acctKey(name,pw);r=await acctPost('login',{name,key});
   if(r.err==='none'){
    if(acctConfirm!==name.toLowerCase()){acctConfirm=name.toLowerCase();acctMsg('No account “'+name+'” yet. Press Enter again to create it.');return}
    r=await acctPost('register',{name,key,data:{...acctCollectFor(name)}});made=r.ok
   }
  }else if(mine){acctMsg('Loading your account …');r=await acctPost('load',{name,token:ACCT.token});if(r.err==='token'){ACCT=null;store.set('fs3d_acct',null);acctShow();acctMsg('Session expired. Enter your password.',true);return}}
  else{
   r=await acctPost('check',{name});
   if(r.ok&&r.taken){acctMsg('“'+name+'” belongs to an account. Enter its password.',true);$('riderPass').focus();return}
   enterAs(name);return
  }
  if(!r.ok){acctMsg({wrong:'Wrong password.',slow:'Too many tries. Wait a few minutes.',taken:'This name was just taken.',net:'Account server unreachable. Clear the password to ride as a guest.'}[r.err]||'Something went wrong. Try again.',true);return}
  ACCT={name:r.name,token:r.token||ACCT.token};store.set('fs3d_acct',ACCT);acctConfirm='';$('riderPass').value='';
  enterAs(r.name);acctOn=true;acctApply(r.data);acctSent='';acctNext=0;acctSync();
  toast(made?'Account created · progress syncs to every device':'Logged in as '+r.name+' · synced')
 })().finally(()=>{acctBusy=false;$('identity').classList.remove('busy')});
 return true
}
// A new account starts with this device's progress for that name.
function acctCollectFor(name){const was=riderName;riderName=name;const s=Number(store.get(steezKey(),0))||0;riderName=was;return {...acctCollect(),steez:s}}
// Upload when something changed: every 20 s while riding and when the page goes away.
async function acctSync(now){
 if(!acctOn||!ACCT||acctBusy)return;
 const d=acctCollect(),s=JSON.stringify(d);if(s===acctSent)return;acctSent=s;
 const r=await acctPost('save',{name:ACCT.name,token:ACCT.token,data:d});
 if(r.ok)acctApply(r.data);else if(r.err==='token'){acctOn=false;ACCT=null;store.set('fs3d_acct',null);toast('Account session expired · log in again')}else acctSent=''
}
setInterval(()=>{if(acctOn&&performance.now()>acctNext){acctNext=performance.now()+20000;acctSync()}},5000);
addEventListener('visibilitychange',()=>{if(document.hidden)acctSync()});
addEventListener('pagehide',()=>acctSync());
