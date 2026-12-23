// Run with Node 22+. Uses the real worker routes with in-memory storage, never production.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('../cloudflare/worker.js',import.meta.url),'utf8')
 .replace("import {DurableObject} from 'cloudflare:workers';","class DurableObject {constructor(ctx,env){this.ctx=ctx;this.env=env}}");
const {Accounts,Mountain,default:worker}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const database=new Map();
let lock=Promise.resolve();
const ctx={
 storage:{async get(k){return structuredClone(database.get(k))},async put(k,v){database.set(k,structuredClone(v))},async delete(k){return database.delete(k)},
  async list({prefix,limit,startAfter=''}){return new Map([...database].filter(([k])=>k.startsWith(prefix)&&k>startAfter).sort(([a],[b])=>a<b?-1:1).slice(0,limit).map(e=>structuredClone(e)))}},
 blockConcurrencyWhile(fn){const r=lock.then(fn);lock=r.catch(()=>{});return r}
};
const accounts=new Accounts(ctx,{});
const env={ACCOUNTS:{idFromName:s=>s,get:()=>({fetch:(url,opts)=>accounts.fetch(new Request(url,opts))})}};
const name='AlpinTest',key='c'.repeat(64),call=async(op,fields={})=>{
 const r=await worker.fetch(new Request('https://local.invalid/acct/'+op,{method:'POST',
  headers:{origin:'http://localhost:8765'},body:JSON.stringify({name,...fields})}),env);
 assert.equal(r.status,200);return r.json()
};
const a=await call('register',{key,data:{steez:21000,lang:'de',best:{park:45},kit:'Park Rat',gear:{board:1}}});
assert.ok(a.ok);assert.ok((await call('check')).taken);
assert.equal((await call('login',{key:'a'.repeat(64)})).err,'wrong');
const b=await call('login',{name:'alpintest',key});
assert.ok(b.ok);assert.notEqual(a.token,b.token);
const save=(user,data)=>call('save',{token:user.token,data});
const load=async user=>(await call('load',{token:user.token})).data;
const order=(user,spent,i)=>call('order',{token:user.token,spent,id:i.repeat(32),item:'cocoa'});
await save(a,{lang:'en',gear:{board:2},records:{park_2:1000}});
await save(b,{best:{park:42},records:{park_2:50},steez:12000});
const d=await load(b);
assert.deepEqual([d.lang,d.gear.board,d.kit,d.best.park,d.records.park_2,d.steez],['en',2,'Park Rat',42,1000,21000]);
const x=await Promise.all([order(a,0,'1'),order(b,0,'2')]);
assert.equal(x.filter(r=>r.ok).length,1);assert.equal(x.find(r=>!r.ok).err,'changed');
assert.ok((await order(a,0,x[0].ok?'1':'2')).ok);assert.equal((await load(b)).spent,5000);
assert.ok((await order(b,5000,'3')).ok);
await save(a,{steez:21000,spent:0});
assert.equal((await load(a)).spent,10000);
assert.ok((await order(a,10000,'5')).ok);assert.ok((await order(a,15000,'6')).ok);
assert.equal((await order(a,20000,'4')).err,'funds');
await call('logout',{token:b.token});assert.equal((await call('load',{token:b.token})).err,'token');
assert.ok(await load(a));
{ // New password: a signed-in device keeps its session, every other one and the old password are out.
 const other=await call('login',{key}),fresh='d'.repeat(64);
 assert.equal((await call('passwd',{token:'0'.repeat(48),newKey:fresh})).err,'token');
 assert.equal((await call('passwd',{token:a.token,newKey:'short'})).err,'bad');
 const held=await load(a);assert.ok((await call('passwd',{token:a.token,newKey:fresh})).ok);
 assert.deepEqual(await load(a),held);assert.equal((await call('load',{token:other.token})).err,'token');
 assert.equal((await call('login',{key})).err,'wrong');assert.ok((await call('login',{key:fresh})).ok);
 assert.ok((await call('passwd',{token:a.token,newKey:key})).ok)
}
console.log('PASS  Registration, login, two devices, records, concurrent purchases, retry, balance and logout');

// Exercise the browser's real polling and debit logic against the same Worker.
// These two contexts have independent local storage and share no player variables.
const {runInNewContext}=await import('node:vm');
const riderJS=readFileSync(new URL('../js/rider.js',import.meta.url),'utf8');
const accountJS=riderJS.slice(riderJS.indexOf('const palette='),riderJS.indexOf('const SPORTS='))+readFileSync(new URL('../js/account.js',import.meta.url),'utf8');
function device(session,ZT=false){
 const values=new Map();
 return runInNewContext(accountJS+`
  const setLang=l=>LANG=l,applyGear=g=>gear=g,savedKit=()=>undefined,kitLocked=()=>true;
  ACCT={name,token};acctOn=true;
  acctApply(initial);acctPrefs=accountPrefs(acctCollect());
  ({
   sync:acctSync, buy:acctOrder,
   prefs:(lang,board)=>{LANG=lang;gear.board=board},
   state:()=>[LANG,gear.board,wallet(),steez],
   award:amount=>{steez+=amount},
   ride:(best,rec,jump)=>{Object.assign(BEST,best);Object.assign(records,rec);hill.best=jump},
   times:()=>JSON.stringify([BEST,records,hill.best||0])
  })
 `,{
  ZT,OFFLINE:false,name,token:session.token,initial:structuredClone(session.data),
  fetch:(url,opts)=>worker.fetch(new Request(url,{...opts,headers:{origin:'http://localhost:8765'}}),env),
  setInterval:()=>{},addEventListener:()=>{},setTimeout,clearTimeout,AbortController,crypto,
  hexOf:b=>Buffer.from(b).toString('hex'),steezKey:()=>'earnings',
  store:{get:(k,d)=>values.get(k)??d,set:(k,v)=>values.set(k,v)},
  clamp:(n,min,max)=>Math.min(max,Math.max(min,n)),steez:0,BEST:{},records:{},hill:{},
  gear:{board:0},OUT:{name:'Ember'},OUTFITS:[],LANG:'de',
 })
}
const first=device(await call('login',{key})),second=device(await call('login',{key}));
assert.deepEqual([...first.state()],['en',2,1000,21000]);
first.award(20000);first.prefs('de',1);assert.ok(await first.sync());
assert.ok(await second.sync());
assert.deepEqual([...second.state()],['de',1,21000,41000]);
assert.ok(await second.buy());assert.ok(await first.sync());
assert.deepEqual([...first.state()],['de',1,11000,41000]);
second.prefs('en',0);assert.ok(await second.sync());assert.ok(await first.sync());
assert.deepEqual([...first.state()],['en',0,11000,41000]);
assert.equal(await second.buy('fine'),false);
first.award(100000);assert.ok(await first.sync());assert.ok(await second.sync());
assert.ok(await second.buy('fine'));assert.ok(await first.sync());
assert.deepEqual([...first.state()],['en',0,11000,141000]);
// One account on two maps (since 1.8.46): the server keeps everything, each map only reads its own times.
{const old=device(await call('login',{key})),zirbe=device(await call('login',{key}),true);
 old.ride({Panorama:61},{'0_0':60},131);zirbe.ride({'z-alm':88},{'z-alm_0':87},104);
 assert.ok(await old.sync());assert.ok(await zirbe.sync());assert.ok(await old.sync());assert.ok(await zirbe.sync());
 const [a,b]=[old,zirbe].map(d=>JSON.parse(d.times()));assert.ok(a[0].Panorama===61&&!('z-alm' in a[0])&&!('z-alm_0' in a[1])&&a[2]===131);assert.ok(b[0]['z-alm']===88&&!('Panorama' in b[0])&&!('0_0' in b[1])&&b[2]===104);
 const again=session=>device(session,true),fresh=JSON.parse(again(await call('login',{key})).times());assert.deepEqual([fresh[0]['z-alm'],fresh[1]['z-alm_0'],fresh[2]],[88,87,104]);
 const back=JSON.parse(device(await call('login',{key})).times());assert.deepEqual([back[0].Panorama,back[1]['0_0'],back[2]],[61,60,131]);
 console.log('PASS  One account keeps the times of both maps apart')}
console.log('PASS  Two account clients, idle-device polling, language, equipment and server debit');
{ // Admin: list of all accounts and deleting one, only through a signed-in admin room.
 const own=new Map(),room=new Mountain({storage:{async get(k){return own.get(k)},async put(k,v){own.set(k,v)}},blockConcurrencyWhile:f=>f(),getWebSockets:()=>[ws]},{...env,ADMIN_KEY:'local test'});
 const got=[],ws={a:{role:'a'},send:t=>got.push(JSON.parse(t)),close(){},serializeAttachment(v){this.a=v},deserializeAttachment(){return structuredClone(this.a)}};
 const say=async o=>{got.length=0;await room.webSocketMessage(ws,JSON.stringify(o));return got.slice()};
 for(let i=0;i<450;i++)database.set('u:bulk'+i,{name:'Bulk'+i,salt:'s',h:'secret',toks:['secret'],data:{steez:i,lbkey:'secret'},made:1,seen:2});
 assert.deepEqual(await say({cmd:'accounts'}),[]);assert.deepEqual(await say({cmd:'accountDelete',name}),[]);
 assert.equal((await say({cmd:'auth',key:'wrong'}))[0].ok,false);assert.deepEqual(await say({cmd:'accounts'}),[]);
 for(const op of ['admin-list','admin-delete','accounts','list'])assert.notEqual((await worker.fetch(new Request('https://local.invalid/acct/'+op,{method:'POST',headers:{origin:'http://localhost:8765'},body:JSON.stringify({name})}),env)).headers.get('Content-Type'),'application/json');
 assert.ok(await load(a));assert.equal((await say({cmd:'auth',key:'local test'}))[0].ok,true);
 const [{list}]=await say({cmd:'accounts'}),mine=list.find(x=>x[0]===name),held=await load(a);
 assert.equal(list.length,451);assert.deepEqual(mine.slice(1,3),[held.steez,held.spent]);assert.ok(!JSON.stringify(list).includes('secret'));
 const gone=await say({cmd:'accountDelete',name:name.toUpperCase()});assert.equal(gone[0].type,'accountGone');assert.equal(gone[0].name,name);
 assert.equal((await call('load',{token:a.token})).err,'token');assert.equal((await call('save',{token:a.token,data:{steez:5}})).err,'token');assert.equal((await call('check')).taken,false);
 assert.equal((await say({cmd:'accounts'}))[0].list.length,450);assert.ok((await say({cmd:'accounts'}))[0].gone[name.toLowerCase()]>0);
 // Riders without a password: listed with their Steez, deleted on their own device, not back by leaving late.
 const gast=(n,steez,since)=>room.keepGuest({name:n,steez,since,real:true}),guests=async()=>(await say({cmd:'accounts'}))[0].guests.map(g=>g.slice(0,2));
 await gast('Gast_1',700,Date.now());await gast('Bulk3',9,Date.now());await gast('Gast_1',900,Date.now());assert.deepEqual(await guests(),[['Gast_1',900]]);
 const joined=Date.now()-5000;await say({cmd:'accountDelete',name:'gast_1'});await gast('Gast_1',900,joined);assert.deepEqual(await guests(),[]);
 const {wipe}=await call('check',{name:'Gast_1'});assert.ok(wipe>0);assert.equal((await call('check',{name:'Gast_1',w:wipe})).wipe,undefined);
 const again=await call('register',{name:'Gast_1',key,data:{steez:900,best:{park:9}}});assert.equal(again.data.steez||0,0);assert.deepEqual(again.data.best,{});
 assert.equal((await call('load',{name:'Gast_1',token:again.token})).wipe,undefined);assert.equal((await call('check',{name:'Nobody'})).wipe,undefined)
}
console.log('PASS  Admin lists and deletes accounts, nobody else can');
