// Exercise js/band.js in two isolated browser-like clocks. Media element and audio nodes are test doubles.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),file=fs.readFileSync(path.join(root,'js/band.js'),'utf8');
let now=918000,origin=262000;
function client(skew){
 const hooks={},node=()=>({connect(){},gain:{setTargetAtTime(){}},frequency:{setTargetAtTime(){}}});
 const document={hidden:false,addEventListener:(event,fn)=>hooks[event]=fn};
 const env={window:{},document,Date:{now:()=>now+skew},performance:{now:()=>now},started:true,paused:false,naming:false,vol:7,
  P:{p:{x:0,z:0}},Lodge:{inside:()=>env.inside},OFFLINE:false,toast(){},addEventListener:(e,fn)=>hooks[e]=fn,
  clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),lerp:(x,y,f)=>x+(y-x)*f,AC:{ctx:{createMediaElementSource:node,createBiquadFilter:node,createGain:node,currentTime:1},master:node}};
 env.Audio=class{
  constructor(){env.player=this;this.paused=true;this.readyState=0;this.currentTime=0}
  addEventListener(e,fn){hooks[e]=fn}
  set src(src){this.track=src;this.currentTime=0;this.paused=true;this.readyState=0}
  play(){this.paused=false;this.readyState=2;this.duration=env.band.at().song.seconds;hooks.loadedmetadata();hooks.playing();return Promise.resolve()}
  pause(){this.paused=true}
 };
 env.band=vm.runInNewContext(file+'\nBand',env);
 env.update=()=>{env.band.sync({now:now-50,origin},100);env.band.audio()};
 env.hide=hidden=>{document.hidden=hidden;hooks.visibilitychange()};
 return env
}
const a=client(-120000),b=client(240000);
a.update();assert(!a.player);
a.inside=true;a.update();assert(a.player.currentTime>1);
now+=37500;b.inside=true;b.update();a.update();
function equal(){
 assert(!a.player.paused&&!b.player.paused);
 assert.equal(a.player.track,b.player.track);
 assert(Math.abs(a.player.currentTime-b.player.currentTime)<.001)
}
equal();
b.vol=0;now+=350;b.update();now+=1200;b.update();assert(b.player.paused);
b.vol=7;now+=400;a.update();b.update();equal();
b.hide(true);assert(b.player.paused);now+=200000;a.update();b.hide(false);b.update();equal();
origin=now-435640;now+=600;a.update();b.update();equal();assert.equal(a.player.track,'music/tanz.mp3');
b.inside=false;now+=500;b.update();now+=1200;b.update();assert(b.player.paused);
now+=23000;a.update();b.inside=true;b.update();equal();
for(const song of a.band.SONGS)assert(fs.statSync(path.join(root,'music',song.file+'.mp3')).size>4000000);
console.log('PASS  No audio on the mountain, clock skew, late entry, mute, resume, shared skip, departure, re-entry and all MP3 paths');
