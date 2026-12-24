// Freunde am Lift: mehrere echte Spiele nebeneinander, verbunden wie über den Server (mit Verzögerung), ohne Netz und ohne Browser.
//   node tools/friends.cjs [Lift] [Ausrüstung je Fahrer] [Sekunden bis zum Losfahren je Fahrer]
//   node tools/friends.cjs Westgondel 0,1,2,3 0,.8,1.2,1.4      (0 Ski, 1 Snowboard, 2 Schneemobil, 3 zu Fuß; Zirbental: MAP=zirbental davor)
// Alle fahren an den Einstieg, die Mitte der Fahrt wird übersprungen, oben steigen alle aus. Geprüft wird, was jeder von den anderen sieht.
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads'),path=require('node:path');
if(!isMainThread){
 let now=1000;Object.defineProperty(performance,'now',{value:()=>now,configurable:true,writable:true});
 globalThis.FRIEND={port:parentPort,...workerData,clock:v=>now=v};process.env.TEST_SCRIPT=__filename+'.js';
 const fs=require('node:fs'),read=fs.readFileSync;fs.readFileSync=(f,...a)=>f===process.env.TEST_SCRIPT?'('+rider+')()':read(f,...a);require('./game-test.cjs')
}else main();
// Läuft im Spiel jedes Fahrers: je Nachricht ein Bild.
function rider(){
 const {port,name,board,lift,go,clock}=FRIEND,DT=1/60,out=[];let first=true,drive=false,skipped=false;
 riderName=name;started=true;waiting=naming=false;applyGear({...gear,board});room={list:[]};sendState=d=>out.push(JSON.parse(JSON.stringify(d)));
 const at=o=>{o.updateWorldMatrix(true,false);return new V3().setFromMatrixPosition(o.matrixWorld).toArray()};
 const L=LIFTDATA.find(l=>l.name===lift),b=Stations.boards.find(q=>q.L===L),u=3+[0,1.6,-1.6,3.2,4.5][FRIEND.i],v=11+FRIEND.i*.2;
 port.on('message',m=>{
  clock(m.now);if(first){teleport(b.x+b.ux*u+b.vx*v,b.z+b.uz*u+b.vz*v,Math.atan2(-b.vx,-b.vz));waiting=false}
  if(!drive&&m.t>=1+go){drive=true;P.v.set(-b.vx*4,0,-b.vz*4)}
  // Alle überspringen im selben Bild dasselbe Stück der Fahrt, danach ist der Vorderste 34 m vor dem Ziel.
  if(m.skip&&P.mode==='lift'){const R=loopOf(L),to=L.len-34;LiftClock.ridden+=loopTime(R,L,to)-loopTime(R,L,m.skip);if(L.kind==='tow')P.liftS+=to-m.skip;skipped=true}
  for(const d of m.inbox)acceptPeer(d.u,d,m.now,'9:'+d.u);
  liveFrame(m.now,DT);if(first){sendState(statePacket());first=false}
  K.KeyW=drive&&P.mode==='ski'&&!LiftScene.led&&!Crew.here&&!skipped;time+=DT;simulate(DT);updateChairs(LiftClock.frame(DT));placeRig(DT);poseSkier(DT);showEquipment();updateCam(DT);scene.updateMatrixWorld();
  const cars=[],car=(o,k)=>{if(o&&o.visible)cars.push([k,...at(o)])},them=[];for(const k of ['chair','cabin','tow'])car(fleet[k].player,name);
  for(const p of peers.values()){if(p.model){them.push([p.name,at(p.model.actor.BONES[0]),p.shown?p.shown[11]:-1,p.feet?1:0]);if(p.model.vehicle&&p.model.transport)car(p.model.vehicle,p.name)}car(p.carM,'für '+p.name)}
  port.postMessage({name,out:out.splice(0),me:at(BONES[0]),mode:P.mode,led:!!LiftScene.led,s:P.mode==='lift'?P.liftS:null,crew:Crew.here?.id,ride:Crew.here?.ride,them,cars})
 });
 port.postMessage({name});return new Promise(()=>{})
}
async function main(){
 const [lift='Westgondel',kit='0,1,2,3',when='0,.8,1.2,1.4']=process.argv.slice(2),start=when.split(',').map(Number),names=['Anna','Ben','Cleo','Dora','Emil'],LAG=45,bad=[];
 const W=kit.split(',').map((board,i)=>{const w=new Worker(__filename,{workerData:{i,name:names[i],board:+board,lift,go:start[i]||0}}),got=[];let want=null;
  w.on('error',e=>{console.log('FAIL',names[i],e.stack);process.exit(1)});w.on('message',m=>{if(want){want(m);want=null}else got.push(m)});w.next=()=>got.length?Promise.resolve(got.shift()):new Promise(f=>want=f);return w});
 await Promise.all(W.map(w=>w.next()));
 const narrow=/Skicross|Fichten|bügel/.test(lift),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),mail=[],hist=[],was=new Map(),twice=new Map(),close=new Map(),worst={near:[9],jump:[0],off:[0]};let now=2000,skip=0,done=0;
 const note=(k,v,t,s,less)=>{if(less?v<worst[k][0]:v>worst[k][0])worst[k]=[v,t.toFixed(2)+' s '+s]};
 for(let i=0;i<60*70&&!done;i++){
  const t=i/60;now+=1000/60;
  W.forEach((w,k)=>{const inbox=[];for(let j=0;j<mail.length;)if(mail[j].to===k&&mail[j].at<=now)inbox.push(mail.splice(j,1)[0].d);else j++;w.postMessage({now,t,inbox,skip:skip===i&&i>0&&Math.max(...hist.at(-1).map(r=>r.s||0))})});
  const R=await Promise.all(W.map(w=>w.next()));R.forEach((r,k)=>r.out.forEach(d=>W.forEach((_,o)=>o!==k&&mail.push({to:o,at:now+LAG+Math.random()*20,d}))));hist.push(R);
  if(!skip&&R.every(r=>r.mode==='lift'&&r.s>12))skip=i+30;const calm=!skip||Math.abs(i-skip)>50;
  if(skip&&i>skip&&R.every(r=>r.mode==='ski'&&!r.led))done=t;
  for(const r of R){const seen=[[r.name,r.me],...r.them];
   if(r.led||r.mode==='lift')for(const [a,p] of seen)for(const [b,q] of seen)if(a<b){const d=far(p,q),k=r.name+': '+a+' und '+b;note('near',d,t,a+' und '+b+' bei '+r.name,true);if(d<.3)close.set(k,(close.get(k)||0)+1)}
   for(const [m,p] of r.them){const k=r.name+m,l=was.get(k),v=l&&p.map((x,j)=>x-l.p[j]);if(calm&&t>1.5){if(l&&l.v)note('jump',far(v,l.v)*60,t,m+' bei '+r.name);let d=9;const o=names.indexOf(m);for(let j=0;j<30&&j<hist.length;j++)d=Math.min(d,far(hist[hist.length-1-j][o].me,p));note('off',d,t,m+' bei '+r.name)}was.set(k,{p,v})}
   if(calm)r.cars.forEach((a,x)=>r.cars.forEach((b,y)=>{if(x<y&&Math.hypot(a[1]-b[1],a[3]-b[3])<(narrow?1:2)){const k=r.name+': '+a[0]+' und '+b[0];twice.set(k,(twice.get(k)||0)+1)}}))}
 }
 const on=W.map((_,k)=>hist.findIndex(R=>R[k].mode==='lift')),crews=new Map();on.forEach((n,k)=>{const id=n<0?'zu Fuß':hist[n][k].crew;crews.set(id,[...(crews.get(id)||[]),names[k]])});
 console.log('INFO',lift+':',[...crews.values()].map(g=>g.join(' + ')).join(', '),'| Abfahrt',on.map(n=>(n/60).toFixed(1)).join(' '),'s | alle oben frei nach',done.toFixed(1),'s');
 console.log('INFO kleinster Abstand',worst.near[0].toFixed(2),'m,',worst.near[1],'| größter Ruck',worst.jump[0].toFixed(1),'m/s,',worst.jump[1],'| größte Abweichung',worst.off[0].toFixed(2),'m,',worst.off[1]);
 if(!done)bad.push('nicht alle kommen oben an');for(const [k,n] of close)if(n>15)bad.push('zwei stehen ineinander ('+k+', '+(n/60).toFixed(1)+' s)');if(worst.jump[0]>12)bad.push('ein Freund springt');if(worst.off[0]>1.6)bad.push('ein Freund ist am falschen Platz');
 for(const [k,n] of twice)if(n>8)bad.push('zwei Fahrzeuge an einer Stelle ('+k+', '+n+' Bilder)');
 console.log(bad.length?'FAIL '+bad.join(', '):'PASS '+W.length+' Freunde fahren gemeinsam '+lift);process.exit(bad.length?1:0)
}
