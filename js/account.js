// Accounts (since 1.7.39): rider name + password, progress synced across devices through the Cloudflare
// worker (see cloudflare/worker.js, class Accounts). The password is turned into a key with PBKDF2 here in
// the browser and never sent. Without a password you ride as a guest exactly like before.
let ACCT_URL=(typeof NET_SERVER==='string'&&NET_SERVER?NET_SERVER:'wss://freeride-mp.freeride-sumit.workers.dev').replace(/^ws/,'http')+'/acct/';
let ACCT=store.get('fs3d_acct',null),acctOn=false,acctBusy=false,acctConfirm='',acctSent='',acctNext=0;
if(!ACCT||typeof ACCT.name!=='string'||!/^[0-9a-f]{48}$/.test(ACCT.token||''))ACCT=null;
// Spending and unlock milestones are distinct. Legacy high scores remain valid.
let acctSpent=0,acctSyncing=null,acctPrefs={};
const spentKey=()=>'spent:'+steezKey();
const wallet=()=>Math.max(0,steez-acctSpent);
function setSpent(v){
 acctSpent=clamp(Math.floor(Number(v)||0),0,steez);
 store.set(spentKey(),acctSpent)
}
// Outfit and gear picked on this device that the server has not confirmed yet (since 1.8.41). They win over the older ones in the
// account after a reload, so a rider always comes back in what they wore last. wearKit and applyGear report every change.
const unsentLooks=()=>({...store.get('fs3d_unsent',null)});
let looksQuiet=false;
function lookChanged(key){if(!acctOn||looksQuiet)return;store.set('fs3d_unsent',{...unsentLooks(),[key]:1});acctNext=0}
// Signing in: take over the account, except for looks that are still waiting to be sent.
function acctTake(d){
 const wait=unsentLooks(),rest={...d};for(const k of ['kit','gear'])if(wait[k])delete rest[k];
 acctApply(rest);acctPrefs=accountPrefs(acctCollect());
 for(const k of ['kit','gear'])if(wait[k])acctPrefs[k]=d?.[k]
}
function accountPrefs(d){return {gear:d.gear,lang:d.lang,kit:d.kit}}
async function acctOrder(item='beer'){
 if(!acctOn)return false;
 const a=ACCT;
 if(acctSyncing)await acctSyncing;
 if(!await acctSync()||ACCT!==a||!acctOn)return false;
 const body={name:a.name,token:a.token,id:hexOf(crypto.getRandomValues(new Uint8Array(16))),spent:acctSpent,item};
 let r=await acctPost('order',body);
 if(r.err==='net')r=await acctPost('order',body);
 if(ACCT!==a||!acctOn)return false;
 if(r.data)setSpent(Math.max(acctSpent,r.data.spent||0));
 return !!r.ok
}
// An admin deleted this name (since 1.8.50): its progress on this device goes as well, once per deletion. The server says so with
// 'wipe' = the time of the deletion and gets the last one carried out here back as 'w'.
const goneKey=id=>'fs3d_gone:'+id,acctGone={};
function acctWipe(name,at){
 const id=name.toLowerCase(),riding=started&&!naming&&riderName.toLowerCase()===id;
 if(acctGone[id]===at)return;acctGone[id]=at;
 const clear=()=>{
  const tail='summitSteez13_'+id;
  for(const k of Object.keys(localStorage))if(k===tail||k==='spent:'+tail||k==='fs3d_darts:'+tail||k.endsWith(':'+id)&&PERSONAL.some(p=>k.startsWith(p)))localStorage.removeItem(k);
  store.set(goneKey(id),at);
  if(ACCT&&ACCT.name.toLowerCase()===id){ACCT=null;acctOn=false;store.set('fs3d_acct',null)}
  if(profileId===id){steez=acctSpent=0;for(const o of [BEST,records])for(const k of Object.keys(o))delete o[k];hill.best=0;lbMe=null}
 };
 clear();
 if(!riding)return;
 say('Admin','Your rider was deleted. You start again from zero.','admin');toast('Your rider was deleted. You start again from zero.');
 setTimeout(()=>{clear();location.reload()},3500)
}
async function acctPost(op,body){
 const id=body.name.toLowerCase(),r=await acctSend(op,{...body,w:Math.max(acctGone[id]||0,Number(store.get(goneKey(id),0))||0)});
 if(r.wipe)acctWipe(body.name,r.wipe);return r
}
async function acctSend(op,body){
 if(OFFLINE)return {ok:false,err:'net'};
 const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),op==='check'?2500:8000);
 try{const r=await fetch(ACCT_URL+op,{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'text/plain'},signal:ctl.signal,keepalive:op==='save'});return await r.json()}
 catch(e){return {ok:false,err:'net'}}finally{clearTimeout(tm)}
}
async function acctKey(name,pw){
 const enc=new TextEncoder(),base=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('freeride-acct:'+name.toLowerCase()),iterations:100000},base,256);
 return [...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('')
}
// The account keeps the times of both maps together. Runs of the Zirbental have keys that start with z-, and its longest jump travels as
// the record z-hill_2 (the server keeps the higher value of everything that ends in _2). Each map only takes what is its own (since 1.8.46).
const acctHill=(records,m)=>ZT?{records:m?{...records,'z-hill_2':m}:records,adler:0}:{records,adler:m||0};
const acctMine=k=>k.startsWith('z-')===ZT&&k!=='z-hill_2';
// Everything that makes up a rider's progress, read from the running game.
function acctCollect(){
 return {steez,gear:safeGear(gear),kit:OUT.name,
  best:{...BEST},...acctHill({...records},hill.best),lbkey:store.get('fs3d_lbkey',''),lang:LANG}
}
// Server data merged into the running game: higher Steez and better times win, looks come from the account.
function acctApply(d){
 if(!d)return;
 if(d.steez>steez){steez=d.steez;store.set(steezKey(),steez)}
 setSpent(Math.max(acctSpent,d.spent||0));
 for(const [k,v] of Object.entries(d.best||{}))if(acctMine(k)&&(!(k in BEST)||v<BEST[k]))BEST[k]=v;store.set('fs3d_best',BEST);
 for(const [k,v] of Object.entries(d.records||{})){const hi=/_2$/.test(k);if(acctMine(k)&&(!(k in records)||(hi?v>records[k]:v<records[k])))records[k]=v}store.set('alpine_records',records);
 {const m=ZT?d.records?.['z-hill_2']:d.adler;if(m>(hill.best||0)){hill.best=m;store.set('adlerPB',m)}}
 if(d.lbkey&&d.lbkey!==store.get('fs3d_lbkey','')){store.set('fs3d_lbkey',d.lbkey);lbMe=null}
 if(d.lang&&d.lang!==LANG)setLang(d.lang,true);
 // Without an outfit from the account the saved one counts: it may have been locked until the Steez arrived a moment ago.
 const mine=savedKit(),kit=OUTFITS.find(o=>o.name===(d.kit==='Jesper Tjäden'?'Jesper Tjäder':d.kit)&&!kitLocked(o))||(kitLocked(mine)?null:mine);
 looksQuiet=true;
 try{if(d.gear||kit){const g=safeGear({...gear,...(d.gear||{})});if((kit&&kit!==OUT)||Object.keys(g).some(k=>g[k]!==gear[k]))applyGear({...g,outfit:OUTFITS.indexOf(kit||OUT)})}}finally{looksQuiet=false}
}
function acctMsg(t,err){const e=$('nameError');e.textContent=t;e.classList.toggle('ok',!err)}
function acctShow(){
 if(OFFLINE)return;
 if(pwMode==='change'){$('acctInfo').textContent='Your progress stays as it is. Other devices have to sign in again with the new password.';return}
 if(pwMode){$('acctInfo').textContent='Everything stays exactly as it is: Steez, outfits, gear, best times and records. From now on this name only opens with your password, on every device.';return}
 const on=ACCT&&$('riderName').value.trim().toLowerCase()===ACCT.name.toLowerCase();
 $('riderPass').placeholder=on?'Logged in ✓':'Password (optional)';
 $('acctInfo').innerHTML=ACCT?'Account <b>'+escH(ACCT.name)+'</b> on this device <span id="acctOut">F2 log out</span>':guestSteez()?'This device has '+guestSteez().toLocaleString(LANG)+' Steez for this name. Enter a password to protect it, nothing gets lost.':'With a password your Steez, outfits and best times sync to every device. A new name with a password creates an account.';
 // Someone this device knows needs no introduction.
 const known=on||guestSteez()>0;$('idTitle').textContent=known?'Welcome back':'Your rider name';$('nameInfo').hidden=known
}
function guestSteez(){const n=$('riderName').value.trim().toLowerCase();return n?Number(store.get('summitSteez13_'+n,0))||0:0}
// Settings menu: an account sets a new password (pwMode 'change', since 1.8.7), or the guest who is riding right now adds a password. The running game is uploaded as it is,
// nothing is reloaded or reset here, so no progress can get lost even if the server cannot be reached.
let pwMode='';
function acctProtect(){
 if(OFFLINE){toast('Accounts need a connection');return}
 if(!started||naming)return;
 const change=acctOn&&!!ACCT;askName();pwMode=change?'change':'add';
 const f=$('riderName');f.value=change?ACCT.name:riderName;f.readOnly=true;
 $('idTitle').textContent=change?'Set a new password':'Add a password';$('loginLabel').textContent='Save password';
 $('riderPass').placeholder='New password';$('riderPass2').value='';$('riderPass2').hidden=$('pwBack').hidden=false;$('nameInfo').hidden=true;
 acctShow();$('riderPass').focus?.()
}
function pwClose(){
 if(!pwMode)return;pwMode='';
 $('riderName').readOnly=false;$('idTitle').textContent='Your rider name';$('riderPass').value=$('riderPass2').value='';$('riderPass2').hidden=$('pwBack').hidden=true;$('nameInfo').hidden=false;
 $('riderPass').blur?.();$('riderPass2').blur?.();$('identity').hidden=true;naming=false;releaseAll()
}
async function pwSave(){
 if(acctBusy)return;
 const name=riderName,pw=$('riderPass').value;
 if(pw.length<6){acctMsg('The password needs at least 6 characters.',true);return}
 if(pw!==$('riderPass2').value){acctMsg('The two passwords are different.',true);return}
 acctBusy=true;$('identity').classList.add('busy');acctMsg('Saving …');
 try{
  if(pwMode==='change'){
   if(!ACCT){acctMsg('Session expired. Enter your password.',true);return}
   const r=await acctPost('passwd',{name:ACCT.name,token:ACCT.token,newKey:await acctKey(ACCT.name,pw)});
   if(!r.ok){acctMsg({slow:'Too many tries. Wait a few minutes.',token:'Session expired. Reload the game and sign in again.',net:'Account server unreachable. Your old password still works, try again later.'}[r.err]||'Something went wrong. Try again.',true);return}
   pwClose();toast('New password saved');return
  }
  const key=await acctKey(name,pw),d=acctCollect();
  let r=await acctPost('register',{name,key,data:{...d,spent:acctSpent}}),again=false;
  // Taken can also mean: the first try arrived, only its answer got lost. Then the same password opens it.
  if(r.err==='taken'){r=await acctPost('login',{name,key});again=r.ok;if(r.err==='wrong')r.err='taken'}
  if(!r.ok){acctMsg({taken:'This name already belongs to an account with another password.',slow:'Too many tries. Wait a few minutes.',net:'Account server unreachable. Your progress is safe on this device, try again later.'}[r.err]||'Something went wrong. Try again.',true);return}
  ACCT={name:r.name,token:r.token};store.set('fs3d_acct',ACCT);acctOn=true;if(again)acctApply(r.data);
  acctPrefs=accountPrefs(acctCollect());acctSent='';acctNext=0;
  pwClose();toast('Password saved, everything is kept')
 }catch(e){acctMsg('Something went wrong. Try again.',true)}
 finally{acctBusy=false;$('identity').classList.remove('busy')}
}
async function acctLogout(){
 if(!ACCT||acctBusy)return;const a=ACCT;ACCT=null;acctOn=false;store.set('fs3d_acct',null);acctShow();acctMsg('Logged out on this device.');
 acctPost('logout',{name:a.name,token:a.token})
}
// Called by submitName. Returns true when it took over (login, account or name check running).
function acctSubmit(name,pw){
 if(OFFLINE){enterAs(name);return true}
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
    if(acctConfirm!==name.toLowerCase()){acctConfirm=name.toLowerCase();$('loginLabel').textContent='Create account';acctMsg('No account “'+name+'” yet. Press Enter again to create it.');return}
    r=await acctPost('register',{name,key,data:{...acctCollectFor(name)}});made=r.ok
   }
  }else if(mine){acctMsg('Loading your account …');r=await acctPost('load',{name,token:ACCT.token});if(r.err==='token'){ACCT=null;store.set('fs3d_acct',null);acctShow();acctMsg(r.wipe?'Your rider was deleted. You start again from zero.':'Session expired. Enter your password.',true);return}}
  else{
   r=await acctPost('check',{name});
   if(r.ok&&r.taken){acctMsg('“'+name+'” belongs to an account. Enter its password.',true);$('riderPass').focus();return}
   enterAs(name);return
  }
  if(!r.ok){acctMsg({wrong:'Wrong password.',slow:'Too many tries. Wait a few minutes.',taken:'This name was just taken.',net:'Account server unreachable. Clear the password to ride as a guest.'}[r.err]||'Something went wrong. Try again.',true);return}
  ACCT={name:r.name,token:r.token||ACCT.token};store.set('fs3d_acct',ACCT);acctConfirm='';$('riderPass').value='';
  enterAs(r.name);acctOn=true;acctTake(r.data);acctSent='';acctNext=0;
  toast(made?'Account created, progress syncs to every device':'Logged in as '+r.name+', synced')
 })().catch(()=>acctMsg('Something went wrong. Try again.',true)).finally(()=>{acctBusy=false;$('identity').classList.remove('busy')});
 return true
}
// A new account starts with this device's progress for that name.
function acctCollectFor(name){
 const was=riderName,previous=profileId;
 try{
  selectProfile(name);riderName=name;
  return {steez:Number(store.get(steezKey(),0))||0,spent:Number(store.get(spentKey(),0))||0,
   kit:store.get('fs3d_kitname','Ember'),gear:store.get('alpinGear7',{}),lang:LANG,
   best:store.get('fs3d_best',{}),...acctHill(store.get('alpine_records',{}),store.get('adlerPB',0)),lbkey:store.get('fs3d_lbkey','')}
 }finally{riderName=was;profileId=previous}
}
// Poll idle devices too. Send only settings that were edited on this device.
async function acctSync(){
 if(!acctOn||!ACCT||acctBusy)return false;
 if(acctSyncing)return acctSyncing;
 const a=ACCT,d=acctCollect(),snapshot=JSON.stringify(d),saving=snapshot!==acctSent;
 const data={...d},prefs=accountPrefs(d);
 for(const key of Object.keys(prefs))if(JSON.stringify(prefs[key])===JSON.stringify(acctPrefs[key]))delete data[key];
 acctSyncing=(async()=>{
  const r=await acctPost(saving?'save':'load',{name:a.name,token:a.token,...(saving?{data}:{})});
  if(ACCT!==a||!acctOn)return false;
  if(!r.ok){
   if(r.err==='token'){acctOn=false;ACCT=null;store.set('fs3d_acct',null);toast('Account session expired, log in again')}
   return false
  }
  const remote={...r.data},current=acctCollect(),wait=unsentLooks();
  let changed=false;
  for(const key of Object.keys(prefs)){
   if(JSON.stringify(current[key])!==JSON.stringify(prefs[key])){delete remote[key];changed=true}
   else{acctPrefs[key]=remote[key]??prefs[key];delete wait[key]}
  }
  store.set('fs3d_unsent',wait);
  acctApply(remote);
  acctSent=changed||current.steez!==d.steez||JSON.stringify(current)!==snapshot?'':JSON.stringify(acctCollect());
  return true
 })().finally(()=>{acctSyncing=null});
 return acctSyncing
}
// Changes go out every 20 s. Without any, look for news from other devices once a minute.
let acctIdle=0;
setInterval(()=>{
 if(!acctOn||document.hidden||performance.now()<acctNext)return;acctNext=performance.now()+20000;
 if(JSON.stringify(acctCollect())===acctSent&&++acctIdle%3)return;acctIdle=0;acctSync()
},5000);
// Leaving the page: do not wait for a running poll, send the latest state right away.
function acctFlush(){
 if(!acctOn||!ACCT||acctBusy)return;
 if(!acctSyncing){acctSync();return}
 const data=acctCollect(),prefs=accountPrefs(data);if(JSON.stringify(data)===acctSent)return;
 for(const key of Object.keys(prefs))if(JSON.stringify(prefs[key])===JSON.stringify(acctPrefs[key]))delete data[key];
 acctSent='';acctPost('save',{name:ACCT.name,token:ACCT.token,data})
}
addEventListener('visibilitychange',()=>{if(document.hidden)acctFlush();else acctNext=0});
addEventListener('pagehide',()=>acctFlush());
