// Headless integration test. Run only on a trusted local project, with Node 22+.
// Three.js, scene construction, canvas textures and physics are real. No WebGL or network.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createCanvas}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),demo=process.argv.includes('--offline');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read(demo?'../Freeride-1.8.61-Offline.html':'index.html');
const none=()=>{},ids=new Map(),events={};
function classes(){
 const entries=new Set();
 return {add:(...x)=>x.forEach(c=>entries.add(c)),remove:(...x)=>x.forEach(c=>entries.delete(c)),contains:x=>entries.has(x),
  toggle:(x,b)=>b?entries.add(x):entries.delete(x)}
}
function elem(tag='div'){
 const n=tag==='canvas'?createCanvas(400,400):{};
 return Object.assign(n,{
  style:{setProperty:none},classList:classes(),nodeType:1,children:[],dataset:{},
  addEventListener:none,removeEventListener:none,appendChild(v){this.children.push(v);if(v)v.parentNode=this},insertBefore(v){this.appendChild(v)},
  append:none,prepend:none,remove:none,replaceWith:none,replaceChildren:none,focus:none,blur:none,select:none,
  scrollIntoView:none,getAttribute:()=>null,setAttribute:none,hasAttribute:()=>false,querySelector:()=>elem(),
  querySelectorAll:s=>s==='canvas'?Array.from({length:12},()=>elem('canvas')):[],
  getBoundingClientRect:()=>({width:700,height:550}),value:'',hidden:false,firstChild:{style:{}},lastChild:{style:{}}
 })
}
for(const [,tag,id] of html.matchAll(/<(\w+)[^>]*? id="(\w+)"/g))ids.set(id,elem(tag));
const document={body:elem(),documentElement:elem(),getElementById:id=>ids.get(id),createElement:elem,
 createTextNode:v=>({nodeType:3,nodeValue:v}),querySelectorAll:()=>[],
 querySelector:()=>({content:html.match(/<meta name="version" content="(.*?)"/)[1],src:'net.js?v=1.8.61'}),
 addEventListener:none,removeEventListener:none,hidden:false};
const mem=new Map(process.env.MAP?[['fs3d_map',JSON.stringify(process.env.MAP)]]:[]),
 // Like the real one: Object.keys gives the saved keys.
 storage=new Proxy({getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},{ownKeys:()=>[...mem.keys()],getOwnPropertyDescriptor:(t,k)=>mem.has(k)?{value:mem.get(k),enumerable:true,configurable:true,writable:true}:undefined});
class Renderer {
 shadowMap={};
 setPixelRatio(){} setSize(){} setRenderTarget(){} setClearColor(){} clearDepth(){} clear(){} getRenderTarget(){}
 getClearColor(){return new THREE.Color()} getClearAlpha(){return 1} readRenderTargetPixels(){}
 render(s,c){s.updateMatrixWorld();c.updateMatrixWorld()}
}
const ready=Promise.withResolvers();
Object.assign(globalThis,{
 window:globalThis,document,screen:{width:1280,height:800},location:{hostname:'localhost',search:''},
 localStorage:storage,sessionStorage:storage,innerHeight:800,innerWidth:1280,devicePixelRatio:1,
 fetch:()=>Promise.reject(Error('offline')),MutationObserver:class{disconnect(){}observe(){}},
 matchMedia:q=>({matches:process.argv.includes('--mobile')&&q.includes('coarse')}),
 removeEventListener:none,addEventListener:(k,fn)=>(events[k]??=[]).push(fn),dispatchEvent:e=>events[e.type]?.forEach(f=>f(e)),
 KeyboardEvent:class{constructor(t,o){this.type=t;Object.assign(this,o)}preventDefault(){}},
 setInterval:none,clearInterval:none,requestAnimationFrame:f=>{if(f.name==='frame')ready.resolve()}
});
for(const [,src,source] of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)){
 if(source.includes('Test helpers'))continue;
 const file=src?.split('?')[0];
 vm.runInThisContext(file?read(file):source,{filename:file||'inline.js'});
 if(globalThis.THREE)THREE.WebGLRenderer=Renderer
}
// Other script instead of the tests: TEST_SCRIPT=path node tools/game-test.cjs
const script=process.env.TEST_SCRIPT;
ready.promise.then(()=>vm.runInThisContext(script?fs.readFileSync(script,'utf8'):read('tools/scenarios.js'),{filename:script||'tools/scenarios.js'}))
 .then(()=>console.log('PASS',demo?'single file':'project',MOBILE?'mobile':'desktop'))
 .catch(e=>{console.error(e);process.exitCode=1;/* open timers must not keep a failed run alive */setTimeout(()=>process.exit(1),300)});
