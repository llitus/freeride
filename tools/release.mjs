// Neue Version in alle Dateien schreiben. Aufruf aus dem Projektordner:
//   node tools/release.mjs notes.json
// notes.json: {"title":"…","de":"…","meta":"…","metaDe":"…","lines":[["English","Deutsch"],["…","…"]]}
// Zählt um +0.0.1 hoch (oder auf "version":"1.8.46" aus der Datei, wenn der Nutzer eine Nummer vorgibt), trägt das Update-Log (js/news.js), die deutschen Texte (js/lang.js) und den Hinweis in index.html ein.
// Der Titel muss auf Deutsch anders lauten als auf Englisch, sonst meldet der Test „update log in German“ einen Fehler.
import fs from 'fs';
// Der Nutzer will in Anzeigen keine Punkte (·, •) als Trenner: Komma, Doppelpunkt, Klammer oder Abstand nehmen.
const DOT=/·|•|∙|&middot;|&bull;|\\u00b7|\\u2022/,dots=['index.html','admin.html','verbindung.html',process.argv[2],...fs.readdirSync('js').filter(f=>f.endsWith('.js')).map(f=>'js/'+f)]
 .flatMap(f=>fs.readFileSync(f,'utf8').split('\n').map((l,i)=>DOT.test(l)&&!/^\s*(\/\/|\/\*)/.test(l)?f+':'+(i+1):'').filter(Boolean));
if(dots.length)throw Error('Punkte als Trenner in: '+dots.join(', '));
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'),q=s=>"'"+s.replace(/'/g,"\\'")+"'";
const n=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
if(n.lines.length<2||n.title===n.de)throw Error('mindestens zwei Zeilen, Titel in beiden Sprachen verschieden');
const from=read('index.html').match(/<meta name="version" content="(.*?)"/)[1],to=n.version||from.replace(/\d+$/,d=>+d+1),out={};
const put=(f,a,b)=>{const s=out[f]??read(f);if(s.split(a).length!==2)throw Error(f+': Stelle nicht eindeutig: '+a);out[f]=s.replace(a,()=>b)};
for(const f of ['index.html','verbindung.html','README.md','tools/game-test.cjs','tools/multiplayer-test.cjs'])out[f]=read(f).split(from).join(to);
// In den Tests nur die Prüfung selbst: Kommentare wie „since 1.8.33“ bleiben stehen.
put('tools/scenarios.js',"VERSION==='"+from+"'","VERSION==='"+to+"'");
put('js/news.js',' const LOG=[\n',' const LOG=[\n  {v:'+q(to)+',t:'+q(n.title)+',l:['+n.lines.map(l=>q(l[0])).join(',')+']},\n');
put('js/lang.js',' // Update log (js/news.js)\n',' // Update log (js/news.js)\n '+[[n.title,n.de],...n.lines,[n.meta,n.metaDe]].map(([a,b])=>q(a)+':'+q(b)).join(',')+',\n');
out['index.html']=out['index.html'].replace(/<meta name="news" content="[^"]*">/,()=>'<meta name="news" content="'+n.meta+'">');
for(const f in out)fs.writeFileSync(f,out[f]);
console.log(from+' → '+to+', '+(out['index.html'].split(to).length-1)+'-mal in index.html');
