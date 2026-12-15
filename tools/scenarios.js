(async()=>{enterAs("Tester");retryAt=Infinity;waiting=false;
const test=(a,m)=>{if(!a)throw Error('FAILED '+m);console.log('PASS',m)};
test(VERSION==='1.8.4','version');
test(!OFFLINE||wallet()===100000,'opening balance');
const press=c=>{vkey(c,true);vkey(c,false)}
setLang('de',true);press('KeyE');test(LANG==='en','language toggle');press('KeyE');
test(OUTFITS.length===12&&OUTFITS.filter(o=>!o.need).length===6&&OUTFITS.slice(6,9).map(o=>o.need).join()==='10000,50000,100000','outfit levels')
for(const key of ['ski','board','sled','deepski','deep','deepsled']){
 const deep=key.startsWith('deep'),equipment=key.includes('ski')?0:key.includes('sled')?2:1;
 let found=false;
 for(let x=-700;x<700&&!found;x+=7)for(let z=-700;z<700;z+=7){
  if([0,1].every(d=>deep?groomAt(x,z+d)<.1:groomAt(x,z+d)>.9)){
   const count=trLayers[key].head;trackReset('test');
   for(let d=0;d<2;d++)trackStep('test',1,x,z+d,0,equipment,0,0);
   test(trLayers[key].head-count===(equipment===0?2:1),'tracks '+key);found=true;break
  }
 }
 if(!found)throw Error('missing test spot')
}
for(const type of [0,1,2,3]){
 applyGear({...gear,board:type,outfit:0});press('Digit0');vkey('KeyW',true);
 for(let i=0;i<(type===3?500:160)&&!Lodge.inside();i++)simulate(.016);
 vkey('KeyW',false);
 test(Lodge.inside(),'entry '+type);Lodge.render(.016);
 press('KeyX');test(P.mode==='ski','exit '+type)
}
applyGear({...gear,board:2});teleport(20,974,0);stand('Gipfelstube');press('KeyW');
for(let i=0;i<180&&!Lodge.inside();i++)simulate(.016);
test(Lodge.inside(),'ski rack');
vkey('KeyW',true);for(let i=0;i<130;i++)simulate(.016);vkey('KeyW',false);
test(Lodge.atBar()&&validState(packet()),'walk and bar');
const drunk=()=>{for(let i=0;i<60;i++)Lodge.render(.1)};
steez=4999;await Lodge.order('cocoa');await Lodge.order();test(!acctSpent&&!Lodge.intensity,'insufficient funds')
steez=120000;
for(let i=1;i<=10;i++){await Lodge.order();drunk();if(Lodge.intensity!==i/10||wallet()!==120000-i*5000)throw Error('balance '+i)}
await Lodge.order();drunk();test(acctSpent===50000&&wallet()===70000&&Lodge.intensity===1,'ten orders and blocked 11th')
{const l=Lodge.intensity;steez+=5000;await Lodge.order('cocoa');drunk();test(Math.abs(l-Lodge.intensity-.3)<1e-9&&wallet()===70000,'cocoa sobers up');
 for(let i=0;i<2;i++){Lodge.treat('Rider');test(Lodge.emote()===1,'beer in hand');drunk()}test(Math.abs(Lodge.intensity-.9)<1e-9&&wallet()===70000,'round gives everyone a free beer');
 steez+=10000;await Lodge.order('round');drunk();test(Lodge.intensity===1&&wallet()===70000,'round costs 10,000');steez-=15000;setSpent(100000)}
test(!kitLocked(OUTFITS[8]),'unlock remains after spending');
const guest=packet();guest[0]+=2;guest[10]=2;guest[9]=7;
acceptPeer('peer',{s:guest,n:'Rider'});liveFrame(performance.now(),.02);Lodge.render(.016);
test(peers.get('peer')?.model?.root.visible,'other guest');
vkey('KeyS',true);for(let i=0;i<700&&Lodge.inside();i++){time+=.016;simulate(.016)};vkey('KeyS',false);
liveFrame(performance.now(),.02);
test(P.mode==='ski'&&!peers.get('peer')?.model,'exit on foot');
Lodge.tick(75);test(Lodge.intensity===.9,'decay');
for(let i=0;i<9;i++)Lodge.tick(75);test(Lodge.intensity===0,'sober')
store.set(steezKey(),steez);store.set('fs3d_best',{ski:13});store.set('fs3d_lbkey','b'.repeat(64));
const other=acctCollectFor('Unrelated');
test(!other.best.ski&&!other.lbkey&&!other.steez&&!other.spent,'separate registration');
enterAs('Unrelated');test(!acctSpent&&!BEST.ski&&gear.board===0,'new profile');
enterAs('Tester');test(acctSpent===100000&&wallet()===20000&&BEST.ski===13&&gear.board===2,'restored gear and local profile');
{ // On foot: walk, run, step back, jump, no timed races, every lift, and the state other riders get.
 applyGear({...gear,board:3});const a=pisteAt(PISTES.find(p=>p.name==='Waldpark'),30);
 const go3=(keys,n)=>{teleport(a.x,a.z,Math.atan2(a.dx,a.dz));waiting=false;keys.forEach(k=>vkey(k,true));const yaw=P.yaw;for(let i=0;i<n;i++){time+=.016;simulate(.016);for(const k in KP)delete KP[k]}const r=[P.v.x*Math.sin(yaw)+P.v.z*Math.cos(yaw),P.mode];keys.forEach(k=>vkey(k,false));return r};
 const w=go3(['KeyW'],80),r=go3(['KeyW','ShiftLeft'],80),b=go3(['KeyS'],80);
 test(w[0]>1.6&&w[0]<2.8&&r[0]>4&&r[0]<6.6&&b[0]<-1&&b[0]>-2,'walk, run, step back');
 test(go3(['Space'],12)[1]==='air'&&go3(['Space'],90)[1]==='ski','jump on foot');
 test(validState(packet())&&packet()[10]===3&&noTimes()&&!lbValid(null,null),'foot state');
 let miss=0;for(const L of LIFTDATA){teleport(L.ax+L.dx*11,L.az+L.dz*11,Math.atan2(-L.dx,-L.dz));waiting=false;vkey('KeyW',true);for(let i=0;i<400&&P.mode==='ski';i++)simulate(.016);vkey('KeyW',false);if(P.mode!=='lift')miss++}
 test(!miss,'all lifts on foot');press('KeyX')
}
applyGear({...gear,board:0,outfit:0});
let liftFailures=[];
for(const L of LIFTDATA){
 const pt=(d,v,yaw)=>{teleport(L.ax+L.dx*d+L.px*v,L.az+L.dz*d+L.pz*v,yaw);waiting=false;launch(9)}
 const a=Math.atan2(L.dx,L.dz);pt(8,0,a+PI);
 for(let i=0;i<60&&P.mode==='ski';i++)simulate(.01)
 if(P.mode!=='lift')liftFailures.push([L.name,'front',P.mode,P.p.y-hAt(P.p.x,P.p.z)])
 pt(-8,0,a);for(let i=0;i<40;i++)simulate(.01);
 if(P.mode==='lift')liftFailures.push([L.name,'back']);
 pt(3,8,a-PI/2);for(let i=0;i<40;i++)simulate(.01);
 if(P.mode==='lift')liftFailures.push([L.name,'side'])
}
console.log(LIFTDATA.length,'lifts',liftFailures);
test(LIFTDATA.length===20&&!liftFailures.length,'20 lift fronts, sides and rear');
applyGear({...gear,board:2,outfit:0});
for(const kind of ['chair','cabin','tow']){
 const L=LIFTDATA.find(l=>l.kind===kind);
 if(!L)throw Error('Missing lift type '+kind);
 boardLift(L);stepLift(.04);showEquipment();poseSkier(.04);
 test(sledModel.g.visible===(kind==='tow')&&validState(packet()),'transport '+kind);
 P.liftS=L.len-11;stepLift(.04);showEquipment();
 test(P.mode==='ski'&&sledModel.g.visible,'arrival '+kind);
}
})()
