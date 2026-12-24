// Filmstudio: dreht Videos im Spiel, ohne dass jemand spielt. Anleitung und Aufbau eines Auftrags: tools/film.md
//   node tools/film.cjs places [zirbental]          alle Pisten, Lifte und Orte mit Nummer
//   node tools/film.cjs find "Lift 54" "Piste 23"   einzelne Orte
//   node tools/film.cjs scout "Piste 50" 20 1        Probefahrt: wo wird gesprungen? (Tempo in m/s, 0 Ski, 1 Snowboard)
//   node tools/film.cjs plan auftrag.json           Probebilder und Messwerte, in Sekunden
//   node tools/film.cjs shoot auftrag.json          fertiges Video nach videos/<name>.mp4
//   node tools/film.cjs stop                        Studio schließen (sonst von selbst nach 30 Minuten Ruhe)
// Das Studio startet beim ersten Aufruf von selbst: ein unsichtbarer Browser (Chrome oder Edge) mit der Grafikkarte, eigenem
// leeren Profil und eigenem kleinen Server. Gefilmt wird der letzte Commit, nicht die Baustelle im Ordner ("work": true im
// Auftrag filmt den Ordner). Offline, ohne Spielernamen, ohne Bestenlisten.
const {spawn,execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const ROOT=path.resolve(process.env.FREERIDE_ROOT||path.join(__dirname,'..')),PORT=8791,TMP=path.join(os.tmpdir(),'freeride-film'),LOG=path.join(TMP,'studio.log'),OUT=process.env.FILM_OUT||path.join(ROOT,'videos'),CHECK=path.join(OUT,'pruefung');
const wait=ms=>new Promise(r=>setTimeout(r,ms)),git=(...a)=>execFileSync('git',['-C',ROOT,...a],{encoding:'utf8',windowsHide:true}).trim();

// ---------- Aufruf von außen ----------
function ask(cmd,body,ms){return new Promise((ok,no)=>{const q=http.request({host:'127.0.0.1',port:PORT,path:'/film-cmd?do='+cmd,method:'POST'},r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>{try{ok(JSON.parse(b))}catch{no(Error(b||'Studio antwortet nicht'))}})});q.on('error',no);if(ms)q.setTimeout(ms,()=>q.destroy(Error('Studio antwortet nicht')));q.end(JSON.stringify(body||{}))})}
async function cli(){
 const [cmd,...args]=process.argv.slice(2);
 if(!['places','find','scout','plan','shoot','stop','eval'].includes(cmd))return console.log(fs.readFileSync(__filename,'utf8').split('\n').slice(0,11).join('\n').replace(/^\/\/ ?/gm,''));
 const up=()=>ask('ping',null,2000).then(r=>r,()=>null);
 if(cmd==='stop')return console.log(await up()?(await ask('stop')).text:'Studio war nicht offen');
 // Ein Studio, das für einen anderen Ordner (Worktree) offen ist, würde das falsche Spiel filmen.
 const old=await up();if(old&&old.root!==ROOT){if(old.busy)throw Error('Das Studio dreht gerade für '+old.root);await ask('stop');for(let i=0;i<40&&await up();i++)await wait(250)}
 if(!await up()){fs.mkdirSync(TMP,{recursive:true});const f=fs.openSync(LOG,'w');spawn(process.execPath,[__filename,'--studio'],{detached:true,windowsHide:true,stdio:['ignore',f,f],env:process.env}).unref();for(let i=0;i<60&&!await up();i++)await wait(250);if(!await up())throw Error('Studio startet nicht: '+LOG)}
 let body;if(cmd==='plan'||cmd==='shoot'){body=JSON.parse(fs.readFileSync(args[0],'utf8'));body.name=String(body.name||path.basename(args[0]).replace(/\.json$/,'')).replace(/[^\wäöüÄÖÜß-]+/g,'-')}else body={q:args,map:args.includes('zirbental')?'zirbental':undefined};
 const r=await ask(cmd,body);if(r.error){console.error('FEHLER: '+r.error);process.exitCode=1}else console.log(typeof r.text==='string'?r.text:JSON.stringify(r,null,1).replace(/\n\s+(-?[\d.]+,?)(?=\n)/g,' $1').replace(/\[\s+/g,'[').replace(/(\d)\s+\]/g,'$1]'))
}

// ---------- Studio ----------
async function studio(){
 let site='',commit='',chrome=null,cdp=null,script=0,loaded='',busy=false,last=Date.now(),tail=Promise.resolve();const say=(...a)=>console.log(new Date().toLocaleTimeString('de'),...a);
 const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2'};
 // Eigene Kopie des letzten Commits: Änderungen, die gerade im Ordner entstehen, stören keine Aufnahme.
 function snapshot(work){
  if(work){site=ROOT;commit='work-'+Date.now();return}const head=git('rev-parse','HEAD');if(head===commit)return;
  const dir=path.join(TMP,'site-'+head.slice(0,10));if(!fs.existsSync(path.join(dir,'index.html'))){fs.mkdirSync(dir,{recursive:true});const tar=dir+'.tar';execFileSync('git',['-C',ROOT,'archive','--format=tar','-o',tar,'HEAD'],{windowsHide:true});execFileSync(process.platform==='win32'?'C:/Windows/System32/tar.exe':'tar',['-xf',tar,'-C',dir],{windowsHide:true});fs.unlinkSync(tar);for(const n of fs.readdirSync(TMP))if(/^site-[0-9a-f]{10}$/.test(n)&&n!==path.basename(dir))try{fs.rmSync(path.join(TMP,n),{recursive:true,force:true})}catch{}}site=dir;commit=head}
 async function browser(){
  if(chrome&&chrome.exitCode===null&&cdp)return;const exe=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome'].find(f=>f&&fs.existsSync(f));
  if(!exe)throw Error('Weder Chrome noch Edge gefunden');const prof=path.join(TMP,'profile-'+process.pid),pf=path.join(prof,'DevToolsActivePort');for(const n of fs.readdirSync(TMP))if(/^profile-\d+$/.test(n)&&n!==path.basename(prof))try{fs.rmSync(path.join(TMP,n),{recursive:true,force:true})}catch{}
  fs.mkdirSync(prof,{recursive:true});loaded='';
  chrome=spawn(exe,['--headless=new','--remote-debugging-port=0','--user-data-dir='+prof,'--no-first-run','--no-default-browser-check','--disable-extensions','--force_high_performance_gpu','--mute-audio','--hide-scrollbars','--disable-background-timer-throttling','--window-size=1920,1080','about:blank'],{stdio:'ignore',windowsHide:true});
  for(let i=0;i<150&&!fs.existsSync(pf);i++)await wait(100);await wait(200);const port=fs.readFileSync(pf,'utf8').split('\n')[0],tabs=await (await fetch('http://127.0.0.1:'+port+'/json')).json(),ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((a,b)=>{ws.onopen=a;ws.onerror=b});
  let id=0;const open=new Map();ws.onclose=()=>{for(const [,f] of open)f({error:{message:'Browser geschlossen'}});open.clear();cdp=null};
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){open.get(m.id)?.(m);open.delete(m.id)}else if(m.method==='Runtime.consoleAPICalled'){const t=m.params.args.map(a=>a.value??a.description??'').join(' ');if(/^\[film\]/.test(t)||m.params.type==='error')say(t.slice(0,900))}else if(m.method==='Runtime.exceptionThrown')say('AUSNAHME',m.params.exceptionDetails.exception?.description?.slice(0,600))};
  const c=(method,params={})=>new Promise((a,b)=>{const n=++id;open.set(n,m=>m.error?b(Error(m.error.message)):a(m.result));ws.send(JSON.stringify({id:n,method,params}))});
  await c('Runtime.enable');await c('Page.enable');cdp=c;say('Browser bereit',exe)
 }
 const run=async src=>{const r=await cdp('Runtime.evaluate',{expression:src,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description?.replace(/^Error: (.*)[^]*$/,'$1').split('\n').slice(0,4).join('\n')||r.exceptionDetails.text);return r.result.value};
 async function stage(o){
  snapshot(o.work);await browser();const want=o.map&&/zirb/i.test(o.map)?'zirbental':'risser-tal',key=commit+want,cam=path.join(__dirname,'film-cam.js'),fresh=fs.statSync(cam).mtimeMs,big=/tiktok|reels|shorts/i.test(o.format)?[1080,1920]:null;
  // Größe vor dem Laden setzen, danach nur noch bei Bedarf ändern.
  const size=Array.isArray(o.format)?o.format:big||{'4k':[3840,2160],'1440p':[2560,1440],instagram:[1080,1350],quadrat:[1080,1080],square:[1080,1080]}[String(o.format||'').toLowerCase()]||[1920,1080];
  await cdp('Emulation.setDeviceMetricsOverride',{width:size[0],height:size[1],deviceScaleFactor:1,mobile:false});
  if(loaded===key){if(fresh!==script){await run(fs.readFileSync(cam,'utf8')+';1');await run('Film.enter()');script=fresh}return}const t=Date.now(),url='http://localhost:'+PORT+'/';loaded='';await cdp('Page.navigate',{url:url+'film-blank'});await wait(200);await run('localStorage.setItem("fs3d_map",JSON.stringify("'+want+'"));localStorage.setItem("fs3d_snd","false")');
  await cdp('Page.navigate',{url});for(let i=0;i<300;i++){await wait(200);if(await run('typeof DEV!=="undefined"&&typeof readyToPlay!=="undefined"&&readyToPlay').catch(()=>false))break}
  await run(fs.readFileSync(cam,'utf8')+';1');script=fresh;const gpu=await run('(async()=>{await Film.enter();const g=renderer.getContext(),x=g.getExtension("WEBGL_debug_renderer_info");return x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):""})()');loaded=key;say('Spiel geladen:',want,commit.slice(0,10),((Date.now()-t)/1000).toFixed(0)+' s',gpu);
  if(/SwiftShader|Basic Render/i.test(gpu))say('ACHTUNG: ohne Grafikkarte, Aufnahmen dauern sehr lange')
 }
 async function work(cmd,o){
  if(cmd==='plan'||cmd==='shoot'){if(!Array.isArray(o.shots)||!o.shots.length)throw Error('Der Auftrag braucht „shots“');await stage(o);say(cmd,o.name);return run('Film.'+(cmd==='plan'?'stills':'shoot')+'('+JSON.stringify(o)+')')}
  // Ohne Angabe bleibt „eval“ auf der gerade geladenen Karte.
  if(cmd==='eval'&&/zirb/.test(loaded))o.map='zirbental';await stage({...o,format:loaded?undefined:o.format});if(cmd==='places')return {text:await run('Film.list()')};
  if(cmd==='find'){const r=[];for(const q of o.q.filter(q=>q!=='zirbental'))r.push(await run('Film.find('+JSON.stringify(q)+').catch(e=>({fehler:e.message}))'));return {text:r.map(x=>JSON.stringify(x)).join('\n')}}
  if(cmd==='scout')return {text:JSON.stringify(await run('Film.scout('+JSON.stringify(o.q[0])+','+(+o.q[1]||15)+','+(+o.q[2]||0)+')'))};
  if(cmd==='eval')return {text:String(await run(fs.existsSync(o.q[0])?fs.readFileSync(o.q[0],'utf8'):o.q[0]))}
 }
 const close=()=>{try{chrome?.kill()}catch{}setTimeout(()=>{try{fs.rmSync(path.join(TMP,'profile-'+process.pid),{recursive:true,force:true})}catch{}process.exit()},700)};
 http.createServer(async(q,r)=>{
  const u=new URL(q.url,'http://x'),json=(o,c=200)=>{r.statusCode=c;r.setHeader('Content-Type','application/json; charset=utf-8');r.end(JSON.stringify(o))};
  // Fremde Webseiten dürfen hier nichts auslösen oder ablegen.
  if(q.method==='POST'&&q.headers.origin&&q.headers.origin!=='http://localhost:'+PORT)return json({error:'nicht erlaubt'},403);
  if(u.pathname==='/film-cmd'&&q.method==='POST'){const cmd=u.searchParams.get('do');let b='';q.on('data',d=>b+=d);q.on('end',()=>{if(cmd==='ping')return json({ok:1,root:ROOT,busy});if(cmd==='stop'){json({text:'Studio geschlossen'});return close()}
    last=Date.now();tail=tail.then(async()=>{busy=true;try{json(await work(cmd,JSON.parse(b||'{}')))}catch(e){say('FEHLER',e.message);json({error:e.message})}busy=false;last=Date.now()})});return}
  if(u.pathname==='/film-save'&&q.method==='POST'){const n=path.basename(u.searchParams.get('name')||'').replace(/[^\wäöüÄÖÜß.-]/g,'');if(!/\.(mp4|jpg)$/.test(n))return json({error:'Name'},400);const dir=n.endsWith('.mp4')?OUT:CHECK;fs.mkdirSync(dir,{recursive:true});const f=path.join(dir,n),w=fs.createWriteStream(f);q.pipe(w);w.on('finish',()=>json({path:f}));w.on('error',e=>json({error:e.message},500));return}
  if(u.pathname==='/film-blank'){r.setHeader('Content-Type','text/html');return r.end('<!doctype html>')}
  const f=path.resolve(site,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
  if(q.method!=='GET'||!site||!f.startsWith(path.resolve(site)+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.statusCode=404;return r.end()}
  r.setHeader('Content-Type',TYPES[path.extname(f)]||'application/octet-stream');r.setHeader('Cache-Control','no-store');
  // Nur im Studio: Der Dunst lässt sich je Einstellung dosieren.
  if(u.pathname==='/js/look.js'){const s=fs.readFileSync(f,'utf8'),t=s.replace('haze:now.haze*','haze:(globalThis.FILMHAZE??1)*now.haze*');if(t===s)say('ACHTUNG: Dunst in look.js nicht gefunden, FILMHAZE wirkt nur halb');return r.end(t)}
  fs.createReadStream(f).pipe(r)
 }).listen(PORT,'127.0.0.1',()=>say('Studio offen, Port '+PORT));
 setInterval(()=>{if(!busy&&Date.now()-last>18e5){say('30 Minuten Ruhe, Studio schließt');close()}},60000)
}
(process.argv[2]==='--studio'?studio():cli()).catch(e=>{console.error('FEHLER: '+e.message);process.exit(1)});
