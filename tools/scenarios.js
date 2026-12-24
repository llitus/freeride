(async()=>{enterAs("Tester");retryAt=Infinity;waiting=false;
const test=(a,m)=>{if(!a)throw Error('FAILED '+m);console.log('PASS',m)};
test(VERSION==='1.8.63','version');
test(!OFFLINE||wallet()===100000,'opening balance');
const press=c=>{vkey(c,true);vkey(c,false)}
setLang('de',true);press('KeyN');test(picker==='settings','N opens the settings');
press('Digit6');press('KeyF');test(LANG==='en','language toggle');press('KeyF');
{ // Every former hotkey lives in the settings now and does nothing on its own.
 const at=()=>JSON.stringify([camDist,vol,snowing,tod,LANG,touchOn,buildOpen,picker,naming]);
 press('Digit1');press('KeyD');test(camDist===6&&camFar()>1,'camera distance slider');for(let i=0;i<9;i++)press('KeyD');test(camDist===10,'slider stops at the end');setCamDist(5);
 press('KeyS');for(let i=0;i<30;i++)press('KeyA');test(Settings.ROWS[Settings.row].t==='Field of view'&&camFov===40,'field of view goes down to 40');
 {const m=camMode,on=()=>{camSnap=true;for(let i=0;i<240;i++)updateCam(1/60);return cam.fov};closePicker();camMode=3;test(on()===40,'first person shows 40 degrees');camMode=0;test(Math.abs(on()-40)<.05,'chase camera shows 40 degrees '+cam.fov.toFixed(1));setCamFov(62);test(on()>48&&cam.fov<=52.21,'the standard stays as it was '+cam.fov.toFixed(1));camMode=m;press('KeyN')}
 const v=vol;press('Digit3');press('KeyA');test(vol===Math.max(0,v-1),'volume slider');setVol(v);
 press('Digit4');press('KeyF');test(snowing&&weather===1,'snowfall switch');press('KeyF');test(snowing&&weather===2,'snowstorm');for(let i=0;i<400;i++)updateWeather(1/60);
 test(WX.storm===1&&WX.snow===1&&scene.fog.density>.001&&Number.isFinite(scene.fog.density),'the storm rolls in');press('KeyF');test(!snowing&&weather===3,'valley fog');for(let i=0;i<400;i++)updateWeather(1/60);
 test(WX.mist===1&&WX.storm===0&&WX.snow===0,'the storm leaves, fog fills the valley');press('KeyF');test(weather===0,'clear sky again');for(let i=0;i<400;i++)updateWeather(1/60);test(Math.abs(scene.fog.density-TOD[tod].fog)<1e-9,'clear air after the weather');
 {const keep=[tod,weather];applyAdminWorld({tod:3,snow:true});test(TOD[tod].name==='Sunset'&&snowing,'admin sets sunset and snowfall');applyAdminWorld(null);tod=keep[0];setWeather(keep[1]);test([...TODORDER].sort().join()===TOD.map((_,i)=>i).join(),'every time of day can be chosen')}
 const t=tod;press('Digit5');press('KeyD');test(tod===TODORDER[(TODORDER.indexOf(t)+1)%TOD.length],'time of day');press('KeyA');test(tod===t,'time of day back');
 const on=touchOn;press('Digit7');if(!on){press('KeyF');test(touchOn&&Settings.ROWS.some(r=>r.t==='Steering'),'touch switch');setTouch(false)}
 press('Digit8');press('KeyF');test(buildOpen&&!picker,'build from settings');press('KeyX');test(!buildOpen,'X ends building');
 if(!OFFLINE){press('KeyN');press('Digit9');press('KeyF');test(naming&&pwMode==='add','add a password');pwClose();
  const keep=[ACCT,acctOn];ACCT={name:'Tester',token:'x'};acctOn=true;press('KeyN');press('Digit9');press('KeyF');test(pwMode==='change','change the password');pwClose();[ACCT,acctOn]=keep}
 press('KeyN');press('KeyN');test(!picker&&!naming,'N closes the settings');
 test(News.LOG[0].v===VERSION&&News.LOG[0].l.length>1,'update log belongs to this version');press('KeyN');press('Digit0');press('KeyF');test(News.open&&!picker,'update log from settings');News.tick(31);test(!News.open,'update log leaves by itself');
 {const k='fs3d_news';store.set(k,'');News.greet(false);test(!News.open,'no update log for new riders');store.set(k,'1.0.0');News.greet(true);test(News.open,'update log after an update');News.hide();News.greet(true);test(!News.open,'update log only once')}
 press('KeyN');press('Digit2');press('KeyD');test(Look.level===0&&picker==='settings','graphics stay Low without support');test(TEXU.texOn.value===0&&!Surface.ready,'no photo surfaces on Low');press('KeyN');
 setLang('de',true);test(News.LOG[0].l.every(x=>trS(x)!==x)&&trS(News.LOG[0].t)!==News.LOG[0].t,'update log in German');setLang('en',true);
 const before=at();for(const k of ['KeyB','KeyU','KeyC','KeyK','KeyE','Digit9'])press(k);test(at()===before,'old hotkeys are free')
}
{ // One size for the whole screen: smaller on small screens, a little larger on tablets, unchanged on the desktop.
 const w=innerWidth,h=innerHeight,on=touchOn,at=(x,y,t)=>{innerWidth=x;innerHeight=y;touchOn=t;fitUI();return uiScale};
 test(at(402,233,true)<.6&&at(320,568,true)<.9&&at(740,360,true)===1&&at(1024,768,true)>1.1&&at(1024,768,true)<=1.25&&at(1920,1080,false)===1,'screen elements scale with the screen');
 at(w,h,on)
}
{ // Touch: the joystick steers in fine steps, keys stay at full lock, and a gentle curve presses no key.
 const on=touchOn,sharp=stickSharp,turn=(set,s=5)=>{stickSharp=s;sel=order.indexOf(PISTES.findIndex(p=>p.name==='Panorama'));mode=4;go();waiting=false;K.KeyW=1;for(let i=0;i<900&&!(P.mode==='ski'&&P.v.length()>13);i++)simulate(1/60);releaseAll();const y=P.yaw;set();for(let i=0;i<60;i++)simulate(1/60);const d=wrapA(P.yaw-y);joyEnd();releaseAll();return d*180/Math.PI};
 touchOn=true;const at=(x,y=0)=>()=>{joyStart(1,200,200);joyMove(200+x*JOY_R,200+y*JOY_R)};
 const a=[.05,.3,.6,1].map(x=>Math.abs(turn(at(x)))),key=Math.abs(turn(()=>K.KeyD=1));
 test(a[0]<.2&&a[1]>1&&a[1]<15&&a[2]>a[1]*1.6&&a[3]>a[2]*1.6&&a[3]<=key,'joystick steers in fine steps '+JSON.stringify([...a,key].map(v=>+v.toFixed(1))));
 test(Math.sign(turn(at(.7)))===Math.sign(turn(()=>K.KeyD=1))&&Math.sign(turn(at(-.7)))===Math.sign(turn(()=>K.KeyA=1)),'joystick and keys turn the same way');
 test(Math.abs(turn(at(.6),0))<a[2]&&Math.abs(turn(at(.6),10))>a[2],'steering setting makes the stick calmer or sharper');
 at(.4)();test(!K.KeyD&&!K.KeyW&&!K.KeyS,'a gentle curve presses no key');joyMove(200+JOY_R,200);test(K.KeyD&&!K.KeyA,'full deflection also presses the key');joyMove(200,200-JOY_R);test(K.KeyW&&!K.KeyD,'stick up pushes off');
 openPicker('gear');tuiSync();test(!stick.on&&!joy.held.size&&joy.id===null,'a menu lets go of the joystick');test($('pickcard').innerHTML.includes('data-action="KeyF"')&&$('pickcard').innerHTML.includes('data-step="1"'),'gear menu has buttons');closePicker();tuiSync();
 touchOn=on;stickSharp=sharp
}
{ // Mouse on a computer (since 1.8.57): every menu shows the pointer and has buttons, touch stays as it is
 const on=touchOn,cl=c=>document.body.classList.contains(c),k=c=>{vkey(c,true);vkey(c,false)};
 touchOn=false;fitUI();Mouse.tick();test(!cl('inmenu')&&$('racebar').parentNode===$('zonebox'),'one box for the run on a computer');
 const keep=lbShow;lbShow=()=>{};const bad=[];for(const [key,name] of MENUS){k(key);Mouse.tick();if(!cl('cur')||!cl('inmenu'))bad.push(name);k('Escape');if(helpOn())closeHelp();Mouse.tick();if(uiOpen()||cl('inmenu'))bad.push(name+' stays')}
 lbShow=keep;test(!bad.length,'pointer in every menu '+bad.join(', '));
 openPicker('mode');test($('pickcard').innerHTML.includes('class="konly"'),'buttons name their key');closePicker();
 toggleSheet(true);Mouse.tick();test(cl('inmenu'),'menu sheet for the mouse');k('Escape');test(!touchSheet()&&!paused,'Escape closes the sheet');
 touchOn=true;openPicker('gear');Mouse.tick();test(!cl('cur')&&!cl('inmenu'),'no pointer with touch');closePicker();fitUI();test($('racebar').parentNode!==$('zonebox'),'line keeps its place with touch');
 touchOn=on;fitUI();Mouse.tick()
}
{ // Start window (since 1.8.60): on every run the camera finds a clear view of the rider, nothing moves until the rider starts
 const s0=sel,m0=mode,c0=camMode,n0=naming;mode=4;camMode=3;let bad=[];
 for(let i=0;i<PISTES.length;i++){
  naming=false;Welcome.tick();sel=i;go();naming=true;Welcome.tick();const at=P.p.clone();updateCam(.016);const e=cam.position,d=e.distanceTo(P.p),name=PISTES[order[i]]?.name;
  if(!Number.isFinite(d)||d<3||d>7||e.y-hAt(e.x,e.z)<.5)bad.push(name+' place');
  for(let f=.3;f<=1.01;f+=.1)if(solidNear(lerp(P.p.x,e.x,f),lerp(P.p.z,e.z,f),.2)){bad.push(name+' blocked');break}
  const v=new V3(P.p.x,P.p.y+1,P.p.z);cam.updateMatrixWorld(true);v.project(cam);if(Math.abs(v.x)>.9||Math.abs(v.y)>.9||v.z>1)bad.push(name+' out of view');if(at.distanceTo(P.p)>.01)bad.push(name+' moves')
 }
 test(!bad.length,'start window shows the rider on every run '+bad.slice(0,6).join(', '));test(document.body.classList.contains('atStart'),'start window hides the riding display');
 pwMode='add';test(!Welcome.on(),'setting a password keeps the riding view');pwMode='';
 naming=false;Welcome.tick();test(!document.body.classList.contains('atStart')&&!Welcome.cam()&&camSnap,'back to the riding camera');naming=n0;sel=s0;mode=m0;camMode=c0
}
{ // One menu for gear and outfits, poles as a choice, free hands in the snow (since 1.8.59)
 const g0={...gear},o0=OUT,m0=mode,s0=sel,k=c=>{vkey(c,true);vkey(c,false)};
 k('KeyO');test(!uiOpen(),'outfits have no key of their own');applyGear({...gear,board:0,poles:1});
 k('KeyI');test(picker==='gear'&&kitRows().join()==='board,poles,base,trim,style,outfit'&&$('pickcard').innerHTML.includes('data-o="11"'),'everything in one menu');
 k('ArrowDown');k('KeyD');k('Digit2');k('KeyI');test(!picker&&gear.poles===0&&OUT===OUTFITS[1],'poles off and outfit chosen in one menu');
 test(!hasPoles(gear)&&SK.pole.every(p=>!p.visible)&&SK.palm.every(p=>p.visible)&&SK.fist.every(p=>!p.visible),'no poles, open hands');
 test(packet().length===27&&packet()[25]===1&&validState(packet()),'riders online see it too');
 openPicker('gear');kitDraft.board=1;test(!kitRows().includes('poles'),'no poles row on the snowboard');closePicker();
 // Same turn on the same slope: only free hands reach down, and always the hand on the inside.
 const lap=(g,key)=>{applyGear({...gear,...g});sel=order.indexOf(PISTES.findIndex(p=>p.name==='Panorama'));mode=4;go();waiting=false;AN.hand=null;K.KeyW=1;const r={touch:0,wrong:0,high:0,early:0,grains:0},E=emit;let own=0;emit=(...a)=>{if(own)r.grains++;E(...a)};const sp=SnowHand.spray;
  for(let i=0;i<60*10;i++){K[key]=i>200&&(i%150)<80?1:0;time+=1/60;simulate(1/60);placeRig(1/60);poseSkier(1/60);const h=AN.hand;if(!h||P.mode!=='ski'&&P.mode!=='air')continue;
   own=1;sp({P,AN,BONES},1/60);own=0;if(h.on[0]||h.on[1])r.touch++;if(h.on[0]&&h.on[1])r.wrong++;if(h.w[0]+h.w[1]>.05&&P.p.y-hAt(P.p.x,P.p.z)>3.5)r.high++;if(i<120&&(h.on[0]||h.on[1]))r.early++}
  emit=E;releaseAll();return r};
 const a=lap({board:0,poles:0},'KeyA'),b=lap({board:1},'KeyD'),c=lap({board:0,poles:1},'KeyA');
 test(a.touch>20&&b.touch>20,'free hands touch the snow in hard turns '+a.touch+' '+b.touch);test(!a.early&&!b.early,'upright riding leaves the hands up');test(a.wrong+b.wrong<4,'only the nearer hand');
 test(!a.high&&!b.high,'nothing reached for high in the air');test(a.grains>10&&b.grains>10,'snow sprays from the glove');test(!c.touch,'with poles the hands stay on them');
 gear=g0;OUT=o0;mode=m0;sel=s0;repaint();showEquipment()
}
{ // Tunnels: five of them, nothing solid reaches into the space riders use, all numbers sound, shadows follow the graphics level.
 let bad=0,inside=0,shells=0;scene.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.aIn)return;shells++;const p=o.geometry.attributes.position,q=o.geometry.attributes.aIn;if(!p.array.every(Number.isFinite)||!o.geometry.attributes.normal.array.every(Number.isFinite))bad++;
  const c=o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere),t=TUNNELS.reduce((b,t)=>{const m=t.s0+(t.count>>1),d=Math.hypot(t.p.X[m]-c.center.x,t.p.Z[m]-c.center.z);return d<b.d?{d,t}:b},{d:1e9}).t,A=t.A||ARCH,r=t.p;
  for(let i=0;i<p.count;i+=7){if(!q.getX(i))continue;const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let b=1e9,n=0;for(let k=t.s0;k<=t.s0+t.count;k++){const d=(r.X[k]-x)**2+(r.Z[k]-z)**2;if(d<b){b=d;n=k}}
   const la=(x-r.X[n])*-r.DZ[n]+(z-r.Z[n])*r.DX[n],al=(x-r.X[n])*r.DX[n]+(z-r.Z[n])*r.DZ[n],h=Math.max(0,y-gridH(r.X[n]+r.DX[n]*al,r.Z[n]+r.DZ[n]*al)-A.Y0);if(Math.hypot(la/A.R,h/A.H)<.97)inside++}});
 test(TUNNELS.length===5&&shells===9&&!bad,'tunnel shells');
 test(inside===0,'tunnel walls stay outside the riding space');
 const ts=[];scene.traverse(o=>{if(o.isMesh&&o.geometry.attributes.aIn)ts.push(o)});Tunnels.shadows(0);const low=ts.every(m=>!m.castShadow);Tunnels.shadows(2);test(low&&ts.every(m=>m.castShadow),'tunnel shadows follow the graphics level');Look.apply();
 // The lamps light the snow itself: nothing see-through lies on the floor any more (until 1.8.28 a white film).
 let film=0,lit=0;scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;if(g.attributes.aLamp&&o.material.defines&&'USE_LAMP' in o.material.defines){lit++;if(!g.attributes.aLamp.array.every(Number.isFinite))bad++}else if(o.material.transparent&&o.material.vertexColors&&o.material.polygonOffsetFactor<=-4&&!g.attributes.aStr)film++});
 const dark=TUNNELS.filter(t=>{const n=t.s0+(t.count>>1),l=Tunnels.lampAt(t.p.X[n],t.p.Z[n]);return !(l[0]>.05&&l[3]>.99)}).length;
 test(lit>0&&!bad&&!film&&!dark&&Tunnels.lampAt(0,0).every(v=>v===0),'tunnel lamps light the snow without a film on top');
 test(GATES.length===PISTES.length*2,'every run keeps its two gates');
 // No cable runs through a tunnel, and nothing solid stands in one.
 let cable=0,solid=0;for(const t of TUNNELS){const p=t.p,R=(t.A||ARCH).R;for(let i=0;i<=t.count;i++){const n=t.s0+i;for(const L of LIFTDATA){const s=(p.X[n]-L.ax)*L.dx+(p.Z[n]-L.az)*L.dz,l=(p.X[n]-L.ax)*L.px+(p.Z[n]-L.az)*L.pz;if(s>0&&s<L.len&&Math.abs(l)<R+6)cable++}
  for(let la=-R+2;la<R-1;la+=2)if(solidNear(p.X[n]-p.DZ[n]*la,p.Z[n]+p.DX[n]*la,.2)){solid++}}}
 test(!cable&&!solid,'no lift and nothing solid inside a tunnel');
 test(!Sponsors.LIST.some(s=>/torion/i.test(s.name))&&Sponsors.LIST.length===5,'sponsors in the tunnels');
 // Riders who touch a wall, at any speed and angle, always get out again.
 const keepG=gear.board;let stuck=0;for(const t of TUNNELS)for(const side of [1,-1])for(const v0 of [0,22])for(const off of [-1.3,.3]){const p=t.p,n=t.s0+8,la=side*((t.A||ARCH).R-1.2),y=Math.atan2(p.DX[n],p.DZ[n])-side*off;gear.board=0;teleport(p.X[n]-p.DZ[n]*la,p.Z[n]+p.DX[n]*la,y);P.v.set(Math.sin(y)*v0,0,Math.cos(y)*v0);
  let out=false;for(let q=0;q<1800&&!out;q++){if(!tunnelHere(t,P.p)){out=true;break}const a=wrapA(Math.atan2(TUN.dx,TUN.dz)-clamp(TUN.la*-.03,-.4,.4)-P.yaw);K.KeyW=1;K.KeyA=a>.06?1:0;K.KeyD=a<-.06?1:0;simulate(1/60)}if(!out)stuck++}
 K.KeyW=K.KeyA=K.KeyD=0;gear.board=keepG;test(stuck===0,'nobody gets stuck on a tunnel wall');
}
{ // Rider and gear: sound geometry, colours that follow outfit and gear, every part known to the copies of other riders.
 let bad=0,n=0;for(const root of [spinner,nearScene])root.traverse(o=>{if(!o.isMesh)return;n++;for(const k of ['position','normal'])if(!o.geometry.attributes[k]?.array.every(Number.isFinite))bad++;const c=o.geometry.attributes.color;if(o.material.vertexColors&&(!c||c.count!==o.geometry.attributes.position.count||!c.array.every(Number.isFinite)))bad++});
 test(n>60&&!bad,'rider and gear geometry');
 const top=SK.ski[0].children[0].geometry.attributes.color.array,sum=()=>top.reduce((a,b)=>a+b,0),g0=gear,a=sum();gear={...gear,base:(gear.base+3)%palette.length,trim:(gear.trim+5)%palette.length,style:(gear.style+1)%patterns.length};repaint();const b=sum();gear=g0;repaint();
 test(Math.abs(a-b)>1&&Math.abs(sum()-a)<.01,'skis take the chosen colours and back');
 test(SK.ski.every(s=>s.children.some(m=>m.userData.boot)&&s.children.some(m=>!m.userData.boot)),'boots stay when the skis are off');
 test(Gloss.copy(sledModel.body).onBeforeCompile===sledModel.body.onBeforeCompile,'paint keeps its finish on other riders');
 test(sledModel.skids.length===2&&[sledModel.bars,sledModel.tread,sledModel.screen,sledModel.glow].every(Boolean),'snowmobile parts');
}
{ // Land without seams, calm runs (1.8.20).
 test(HG.every(Number.isFinite),'ground is finite');
 // Places where older versions left a step of 4 to 7 m across a few metres.
 const jump=(x,z,dx,dz)=>{let m=0;for(let d=-12;d<12;d+=1.5){const s=[0,4,8].map(q=>gridH(x+dx*(d+q),z+dz*(d+q)));m=Math.max(m,Math.abs(s[0]+s[2]-2*s[1]))}return m};
 const seams=[[-1400,772,0,1],[-1440,1170,0,1],[-200,2478,0,1],[-1150,-1634,1,0]].map(a=>jump(...a));test(Math.max(...seams)<1.2,'old map seams are smooth '+seams.map(v=>v.toFixed(1)));
 const runs=PISTES.filter(p=>p.swells);test(runs.length>14&&runs.every(p=>p.swells.length&&p.swells.every((s,i)=>p.swells.every((q,j)=>i===j||Math.abs(q-s)>=130))),'swells keep their distance');
 const b0=gear.board;gear.board=0;let falls=0,high=0;
 const pass=(p,s)=>{const a=pisteAt(p,s-34),y=Math.atan2(a.dx,a.dz);teleport(a.x,a.z,y);P.v.set(a.dx*21,0,a.dz*21);let air=0;for(let i=0;i<240;i++){simulate(1/60);if(P.mode==='crash')return {air,fall:1};if(P.mode==='air')air++}return {air,fall:0}};
 for(const p of runs)for(const s of p.swells){const c=pisteAt(p,s),f=FEATS.find(q=>q.kind==='roller'&&Math.hypot(q.cx-c.x,q.cz-c.z)<2),fn=f.fn,a=pass(p,s);f.fn=()=>0;const b=pass(p,s);f.fn=fn;if(a.fall>b.fall)falls++;high=Math.max(high,(a.air-b.air)/60)}
 gear.board=b0;test(!falls&&high<.7,'swells ride clean, extra flight '+high.toFixed(2)+' s')
}
{ // Under the skis (1.8.19): powder gives way, runs and streets do not; two skis leave two tracks, braking in powder one wide one.
 const spot=PISTES.filter(p=>!p.natural).flatMap(p=>[40,80,120].map(s=>pisteAt(p,Math.min(s,p.L*.5)))).filter(a=>groomAt(a.x,a.z)>.9);
 test(spot.length>40&&spot.every(a=>Powder.depth(a.x,a.z)<.1&&Powder.stone(a.x,a.z)<.1),'runs are firm and free of rock');
 const s=streetLines.filter(q=>q.w>5),on=s.filter(q=>Powder.road((q.a[0]+q.b[0])/2,(q.a[1]+q.b[1])/2,0)>.03).length;test(on/s.length>.97,'skis and boots stand on the street');
 const keepG=gear.board,ride=(x,z,yaw,v,keys,t)=>{teleport(x,z,yaw);{const n=normalAt(x,z,new V3()),a=Math.sin(yaw)*v,b=Math.cos(yaw)*v;P.v.set(a,-(n.x*a+n.z*b)/n.y,b)}for(const k of keys)K[k]=1;let lo=9,hi=0,merged=0;for(let i=0;i<t*60;i++){simulate(1/60);placeRig(1/60);poseSkier(1/60);if(P.mode==='ski'){lo=Math.min(lo,P.sink);hi=Math.max(hi,P.sink)}
   const l=trPrev.meL,r=trPrev.meR;if(trPrev.meC)merged++;if(l&&r&&l.w&&r.w&&Math.hypot(l.x-r.x,l.z-r.z)<(l.w+r.w)/2+.01)merged++}for(const k of keys)K[k]=0;return {lo,hi,merged}};
 let field;for(let i=0;i<60000&&!field;i++){const x=((i*73.31)%4400)-2200,z=((i*191.7)%4400)-2200;if(groomAt(x,z)>.01)continue;const n=normalAt(x,z,new V3(),3);if(n.y<.9||n.y>.95)continue;const l=Math.hypot(n.x,n.z);let ok=true;for(let d=0;d<70&&ok;d+=3)for(const o of [-9,0,9]){const X=x+n.x/l*d-n.z/l*o,Z=z+n.z/l*d+n.x/l*o;if(solidNear(X,Z,1.5)||Powder.depth(X,Z)<.45)ok=false}if(ok)field=[x,z,Math.atan2(n.x,n.z)]}
 test(!!field,'open powder field');gear.board=0;
 const still=ride(...field,0,[],1.2),fast=ride(...field,15,['KeyW'],2);test(still.hi>.2&&still.hi<.7&&fast.hi<.6,'standing sinks in deep, speed carries');
 const turn=ride(...field,14,['KeyA'],1.4),stop=ride(...field,14,['KeyS'],1);const wide=trPrev.meC;test(!turn.merged&&stop.merged>20&&wide?.kind==='plow'&&wide.w>1.8&&!trPrev.meL&&!trPrev.meR,'two ski tracks in powder, one wide track while braking '+JSON.stringify([turn.merged,stop.merged,wide&&[wide.kind,+wide.w.toFixed(2)]]));
 // Tracks are pressed into the snow itself (since 1.8.30): the rider stands in the same trench that stays behind.
 const step=n=>{for(let i=0;i<n;i++){simulate(1/60);placeRig(1/60);poseSkier(1/60);rig.updateMatrixWorld(true);cam.position.copy(P.p);Powder.pitFrame()}};
 for(const board of [0,1,2]){gear.board=board;showEquipment();teleport(...field);step(40);const n=normalAt(field[0],field[1],new V3()),A=Math.sin(field[2])*9,B=Math.cos(field[2])*9;P.v.set(A,-(n.x*A+n.z*B)/n.y,B);const way=[];K.KeyW=1;for(let i=0;i<12;i++){step(10);way.push([P.p.x,P.p.z])}K.KeyW=0;
  // Over the soles no snow may lie, and none of the track may be lost again.
  const tops=o=>{let over=-9;for(const v of [-.6,-.3,0,.3,.6]){const q=o.localToWorld(new V3(0,board===2?-.95:0,board===2?v-.75:v));over=Math.max(over,hAt(q.x,q.z)-Powder.dug(q.x,q.z)-q.y)}return over},over=Math.max(...(board===1?[deck]:board===2?[sledModel.tread]:SK.ski).map(tops));
  const left=way.filter(([x,z])=>{let d=0;for(let o=-.7;o<=.7;o+=.07)d=Math.max(d,Powder.dug(x+Math.cos(field[2])*o,z-Math.sin(field[2])*o));return d>.05}).length;
  test(over<.06&&left===way.length,SPORTS[board]+' leaves a lasting track in deep snow: snow over the soles '+over.toFixed(3)+' m, '+left+' of '+way.length+' places')}
 {let bad=0,seen=0,gap=0;for(const s of Powder.slots){if(!s.c)continue;seen++;for(const g of ['pos','nor','cord'])if(!s[g].array.every(Number.isFinite))bad++;const I=s.I.array;for(let i=0;i<s.cells*6;i++)if(I[i]>=s.pos.count)bad++;
   // Neighbouring pieces meet without a crack.
   const c=s.c,m=[...Powder.chunks.values()].find(q=>q.slot&&q.x===c.x+1&&q.z===c.z);if(m){const n=Math.sqrt(s.pos.count);for(let j=0;j<n;j++){const p=(j*n+n-1)*3,q=j*n*3,u=s.pos.array,v=m.slot.pos.array;if(u[p+1]&&v[q+1])gap=Math.max(gap,Math.abs(u[p+1]-v[q+1]))}}}
  test(seen>3&&!bad&&gap<.002,'trench pieces are sound and meet without cracks ('+seen+', '+gap.toFixed(4)+')')}
 {const clock=trkSnowClock,n=Powder.chunks.size;trkSnowClock+=170;Powder.pitFrame();test(n>3&&Powder.chunks.size===0,'falling snow fills the tracks again');trkSnowClock=clock}
 gear.board=0;showEquipment();
 const near=[];for(const p of PISTES)if(p.groom&&!p.natural)for(let s=30;s<p.L-20;s+=60){const c=pisteAt(p,s);for(const o of [-1,1])near.push([c.x-c.dz*o*(p.w+6),c.z+c.dx*o*(p.w+6)])}
 for(const L of LIFTDATA)for(const [x,z] of [[L.ax,L.az],[L.bx,L.bz],[(L.ax+L.bx)/2,(L.az+L.bz)/2]])for(const o of [-9,9])near.push([x+L.px*o,z+L.pz*o]);
 for(const h of vilPlan().homes)for(const o of [-14,14])near.push([h.x+o,h.z]);for(let x=-180;x<=180;x+=20)for(let z=950;z<=1060;z+=20)near.push([x,z]);
 const most=Math.max(...near.map(([x,z])=>Powder.depth(x,z)));let far=0,all=0;for(let i=0;i<6000;i++){const x=((i*73.31)%4400)-2200,z=((i*191.7)%4400)-2200;if(Powder.wild(x,z)>.99&&Powder.stone(x,z)<.1){all++;if(Powder.depth(x,z)>.4)far++}}
 test(most<.2&&far/all>.8,'no deep snow beside runs, at lifts or in the village ('+most.toFixed(2)+'), plenty out in the open');
 const a=pisteAt(PISTES[0],60),y=Math.atan2(a.dx,a.dz),firm=ride(a.x,a.z,y,14,['KeyD'],1.2),brake=ride(a.x,a.z,y,14,['KeyS'],1);test(firm.hi<.08&&!firm.merged&&brake.merged,'two ski tracks on the run, one wide band when braking, no sinking in');
 // The tracks lie under the skis: carving right under the edge each ski stands on, sliding within the room the skis sweep.
 {let carve=0,mean=0,slide=-9,n=0,m=0;for(const key of ['','KeyA','KeyD','KeyS']){ride(a.x,a.z,y,12,[],.1);if(key)K[key]=1;for(let i=0;i<110;i++){const was=[trPrev.meL,trPrev.meR,trPrev.meC];simulate(1/60);placeRig(1/60);poseSkier(1/60);
   const h=Math.atan2(P.v.x,P.v.z),lat=p=>(p.x-P.p.x)*Math.cos(h)-(p.z-P.p.z)*Math.sin(h),at=(k,x,z)=>SK.ski[k].localToWorld(new V3(x,0,z)),flat=Math.abs(wrapA(skiHead(SK.ski)-h))<.1;
   if(P.mode!=='ski'||P.v.length()<3)continue;const ends=[0,1].flatMap(k=>[lat(at(k,0,.94)),lat(at(k,0,-.84))]);
   // Measured across the way, at the moment a new piece of track is laid.
   const band=trPrev.meC;if(band&&band!==was[2]){slide=Math.max(slide,lat(band)+band.w/2-Math.max(...ends),Math.min(...ends)-lat(band)+band.w/2);m++}
   [trPrev.meL,trPrev.meR].forEach((l,k)=>{if(!l||l===was[k])return;const e=[at(k,-.045,0),at(k,.045,0)],d=e[0].y-e[1].y,q=Math.abs(d)<.01?e[0].lerp(e[1],.5):d<0?e[0]:e[1];
    if(flat){const c=Math.abs(lat(l)-lat(q));carve=Math.max(carve,c);mean+=c;n++}else{slide=Math.max(slide,lat(l)+l.w/2-Math.max(...ends),Math.min(...ends)-lat(l)+l.w/2);m++}})}if(key)K[key]=0}
  test(n>20&&m>20&&carve<.06&&mean/n<.015&&slide<.08,'the tracks lie under the skis: '+(mean/n).toFixed(3)+' m off the edge, '+carve.toFixed(3)+' at most, sliding '+slide.toFixed(3)+' m beyond the skis ('+n+', '+m+')')}
 gear.board=keepG;trackReset('me');teleport(a.x,a.z,y)
}
{ // The village since 1.8.24: the ground stays as it is, houses stand in groups along the paths, nobody in anybody's way.
 const H=vilPlan().homes,fall=H.map(h=>{const [lo,hi]=vilGround(h.x,h.z,h.w,h.d,h.rot);return hi-lo}),next=H.map(h=>Math.min(...H.filter(q=>q!==h).map(q=>Math.hypot(q.x-h.x,q.z-h.z))));
 test(H.length>58&&Math.max(...fall)<3.4&&typeof levelVillage==='undefined','houses fit the slope, steepest '+Math.max(...fall).toFixed(2)+' m');
 let buried=-9;for(const h of H){const [,hi]=vilGround(h.x,h.z,h.w+.4,h.d+.4,h.rot),[,front]=vilGround(...spin(h.x,h.z,h.rot,0,h.d/2+.9),h.w*.8,1.4,h.rot),floor=Math.max(hi-1.43,Math.min(hi,front)-.82)+1.02;buried=Math.max(buried,front-floor)}test(buried<.45,'doors stay clear of the snow '+buried.toFixed(2)+' m');
 test(next.filter(v=>v>36).length<4&&Math.max(...next)<56&&Math.min(...next)>14,'no lonely house, none too close: '+Math.min(...next).toFixed(0)+' to '+Math.max(...next).toFixed(0)+' m');
 test(H.every(h=>roadInfo(h.x,h.z).e>h.d/2+1&&solidNear(h.x,h.z,0)&&EDGE[vIdx(h.x,h.z)]>20),'houses beside streets and runs');
 const s=roadInfo(...VIL.sq).e;let slope=0;for(let a=0;a<12;a++)slope=Math.max(slope,Math.abs(hAt(VIL.sq[0]+13.5*Math.cos(a),VIL.sq[1]+13.5*Math.sin(a))-hAt(...VIL.sq)));test(s<0&&slope<2.8,'market follows the gentle slope '+slope.toFixed(2)+' m')
}
{ // Stairs reach the snow on any slope; the mountain huts stand on gentle ground.
 let ok=true;for(const drop of [0,.15,.3,.5]){const g=(u,v)=>-.4-drop*v,b=[];Houses.stairs((x,y,z,w,h,d,c)=>{if(h>.1&&w>1)b.push([y-h/2,y+h/2,z-d/2,z+d/2])},g,0,1,0,2);
  for(const q of b)ok=ok&&q[0]<g(0,q[3])-.2;const last=b[b.length-1];ok=ok&&last[1]-g(0,last[3])<.32}
 test(ok,'stairs reach the ground on every slope');
 const fall=HUTS.map(([x,z,w,d,h,r])=>{const [lo,hi]=vilGround(x,z,w,d,r);return hi-lo});test(HUTS.every(h=>solidNear(h[0],h[1],0))&&Math.max(...fall)<(MOBILE?4:3.2),'mountain huts on gentle ground '+fall.map(v=>v.toFixed(1)))
}
{ // Grabs: hips and skis keep their distance in every trick, also while spinning and flipping.
 const keep={mode:P.mode,y:P.p.y},up=new V3();let gap=9;applyGear({...gear,board:0});P.mode='air';P.ollie=true;P.airT=.5;P.maxAlt=3;P.toGround=9;
 for(const g of [-1,0,1,2,3])for(const [a,b] of [[0,0],[7,0],[0,5.5],[0,-5.5],[7,5.5]]){P.grab=g;P.spinV=a;P.flipV=b;for(let i=0;i<40;i++){poseSkier(1/60);for(const s of SK.ski)gap=Math.min(gap,up.set(0,1,0).applyQuaternion(s.quaternion).dot(new V3().subVectors(BONES[0].position,s.position)))}}
 resetAir();P.mode='ski';for(let i=0;i<60;i++)poseSkier(1/60);test(gap>SEAT_GAP-.03,'skis never reach the seat, closest '+gap.toFixed(2)+' m')
}
{ // A ride up: every other vehicle stays in sight, also those passing on the other cable.
 let ok=true,met=0;for(const L of [LIFTDATA.find(l=>l.kind==='cabin'),LIFTDATA.find(l=>l.kind==='chair')]){
  boardLift(L);for(let i=0;i<60*70&&P.mode==='lift'&&P.liftS<L.len*.8;i++){simulate(1/60);const t=LiftClock.frame(1/60);cam.position.copy(P.p);updateChairs(t);const f=fleet[L.kind];let want=0;
   for(const R of liftTracks)if(R.kind===L.kind)for(let c=0;c<R.count;c++){const n=R.X.length,at=((t/R.period+c/R.count)%1)*n,a=Math.min(n-1,at|0),b=(a+1)%n,x=lerp(R.X[a],R.X[b],at-a),z=lerp(R.Z[a],R.Z[b],at-a),d=(x-P.p.x)**2+(z-P.p.z)**2;if(d<=(MOBILE?850:1550)**2)want++;if(d<30&&!(rideSlot&&rideSlot.R===R&&rideSlot.c===c))met++}
   if(f.count+f.farCount!==want-1)ok=false}
  teleport(P.p.x,P.p.z)}
 test(ok&&met>20,'passing vehicles stay in sight, '+met+' frames side by side')
}
{ // Houses: every pane knows its place on the glass, lamps light the snow only in the dark, nothing new stands on a run.
 let glass=0,bad=0;scene.traverse(o=>{if(o.isMesh&&o.material===WINMAT){glass++;const w=o.geometry.attributes.aWin;if(!w||w.count!==o.geometry.attributes.position.count||!w.array.every(Number.isFinite))bad++}});
 test(glass>50&&!bad,'windows of all houses and stations');
 test(Houses.spots.length>100&&Houses.spots.flat().every(Number.isFinite),'lamps light the snow');
 const keep=tod,shine=()=>{let n=0;scene.traverse(o=>{if(o.isMesh&&o.visible&&o.material.blending===T.AdditiveBlending&&o.renderOrder===1&&o.geometry.attributes.color)n++});return n};
 tod=0;applyTOD();const day=shine();tod=2;applyTOD();const night=shine();tod=keep;applyTOD();test(night>day,'pools of light at night, none by day');
 const X=Stations.extras||[];test(X.length>15&&X.every(([,s,v,u])=>{const [x,z]=Stations.toWorld(s,v,u);return groomAt(x,z)<.25}),'maps, racks and benches stand beside the runs');
}
{ // Flying snow: none while standing, grains and powder while braking in deep snow, and everything settles again.
 const alive=()=>plife.reduce((n,x)=>n+(x>0),0),w=PISTES.find(p=>p.name==='West Face'),a=pisteAt(w,120),at={x:a.x,y:hAt(a.x,a.z),z:a.z},v=new V3(a.dx*15,0,a.dz*15),yaw=Math.atan2(a.dx,a.dz);
 plife.fill(0);rideSpray('test',at,new V3(),yaw,0,0,0,1,1,0,.1);test(alive()===0,'no spray while standing');
 for(let i=0;i<20;i++){rideSpray('test',at,v,yaw,.3,1,1,1,1,0,1/60);updateParticles(1/60)}
 let soft=0,hard=0;for(let i=0;i<PMAX;i++)if(plife[i]>0)pkind[i*2]?soft++:hard++;
 test(soft>5&&hard>5&&ppos.every(Number.isFinite)&&palp.every(x=>x>=0&&x<=1),'braking throws up grains and powder');
 landPuff(at,v,8,1);for(let i=0;i<300;i++)updateParticles(1/60);test(alive()===0&&!parts.visible,'the powder settles');delete sprayAcc.test;
 test(Object.values(trLayers).every(L=>L.dir.array.every(Number.isFinite)&&L.u.uDeep.value===0),'plain tracks on Low')
}
{ // Woods: young firs never block, new trees keep clear of runs and lifts, wind and brushed branches work.
 let all=0,young=0,bad=0;const m=new T.Matrix4();for(const t of TREE_TILES)for(let i=0;i<t.near.count;i++){t.near.getMatrixAt(i,m);const e=m.elements,s=Math.hypot(e[0],e[1],e[2]);all++;if(s<.34){young++;if(EDGE[vIdx(e[12],e[14])]<2.9||nearLift(e[12],e[14],9))bad++}}
 test(WOODS===null&&young>500&&all-young<=TREES.length&&bad===0,'young firs stand clear of runs and lifts');
 const t=TREES.find(o=>!solidNear(o.x+1.1+o.r,o.z,.2)&&snowHere(o.x+1.1+o.r,o.z)),keep=[P.p.clone(),P.v.clone(),P.mode],before=Firs.W.wT.value;
 P.p.set(t.x+.9+t.r,hAt(t.x+1+t.r,t.z),t.z);P.v.set(0,0,9);P.mode='ski';plife.fill(0);time+=5;Firs.wind(1/60);
 test(Firs.W.wT.value>before&&Firs.W.wRid.value.w>0,'wind blows');test(plife.some(x=>x>0),'brushed branches drop snow');
 P.p.copy(keep[0]);P.v.copy(keep[1]);P.mode=keep[2];plife.fill(0)
}
test(!PISTES.some(p=>p.name==='Adlerkante')&&!LIFTDATA.some(l=>l.name==='Adlerkantenbahn'),'Adlerkante and its lift are gone');
test(OUTFITS.length===12&&OUTFITS.filter(o=>!o.need).length===6&&OUTFITS.slice(6,9).map(o=>o.need).join()==='10000,50000,100000','outfit levels')
{
 const prior=sel;
 const damaged={board:88,trim:NaN,style:-1,base:'0',symbol:5};
 test(safeGear(damaged).board===0&&safeGear(damaged).trim===3,'reject out-of-range save data');
 const before=FEATS.length,keys=store.get('fs3d_build',null);
 const feature=buildObj('k1',200,200,0,1);
 test(feature.f.mesh&&FEATS.length===before+1&&store.get('fs3d_build',null)===keys,'build only kept in memory');
 build('z');test(FEATS.length===before&&BUILT.length===0,'undo restores surface');
 const validGates=PISTES.every(p=>[0,1].every(k=>GATES.filter(g=>g.k===k&&g.p===p).length===1)&&p._start<finS(p));
 test(validGates&&GATES.length===2*PISTES.length,'52 runs have a start and a finish');
 test(GATES.every((g,i)=>GATES.slice(0,i).every(a=>g.goal&&a.goal===g.goal||Math.hypot(a.x-g.x,a.z-g.z)>=a.span+g.span+2.99)),'gate separation');
 const lines=LIFTDATA;
 test(lines.every((l,i)=>lines.slice(0,i).every(b=>{
  const q=(b.ax-l.ax)*b.px+(b.az-l.az)*b.pz,t=q/(l.dx*b.px+l.dz*b.pz),u=(l.ax+t*l.dx-b.ax)*b.dx+(l.az+t*l.dz-b.az)*b.dz;
  return !(t>=-7&&t<=l.len+7&&u>=-7&&u<=b.len+7)
 })),'no crossed lift axes');
 test(lines.every(l=>{
  const e=liftExit(l),[v,u]=Stations.toLocal(l.upper,e.x,e.z);return v>6&&u>=0&&!solidNear(e.x,e.z,1.3)
 }),'unobstructed exits beside the platform');
 test(terrain.userData.lods.every(level=>{
  const used=new Set(level.array),w=N/8+1;
  for(let i=0;i<w;i++)if(![i,w*i,w*(i+1)-1,w*(w-1)+i].every(v=>used.has(v)))return false;
  return true
 }),'every terrain LOD retains its entire border');
 for(let i=0;i<PISTES.length;i++){
  sel=i;go();camMode=i%4;frame(performance.now());
  if(!Number.isFinite(P.p.lengthSq()+cam.position.lengthSq()+cam.quaternion.lengthSq()+cam.fov))throw Error('spawn '+i)
 }
 sel=prior;camMode=0;go();waiting=false;
 test(true,'all 52 spawns and camera modes');
 cam.position.x=NaN;P.v.x=NaN;frame(performance.now());
 test(Number.isFinite(cam.position.length()+P.p.length()+P.v.length()),'invalid rider and camera recovery');
 lostView({preventDefault(){}});test(gpuLost,'suspend on WebGL loss');restoredView();
 test(!gpuLost&&renderer.autoClear&&camSnap,'restore WebGL view');
 test(!snowHere(...VIL.sq)&&!snowHere(WORLD+1,0),'no snow tracks on the village square or outside map');
 const f=mkJump(0,0,0,1,2.4,9.5,9,14,5);
 let overlaps=0;
 const ramps=FEATS.filter(g=>g.kind==='jump');
 for(const g of ramps){
  for(let u=-g.l;u<g.a1;u+=.6)for(let v=1-g.hw;v<g.hw;v+=1.3){
   const x=g.cx+u*g.dx-v*g.dz,z=g.cz+u*g.dz+v*g.dx,y=g.fn(x,z);
   if(y>.1&&featH(x,z)>y+.1)overlaps++
  }
 }
 test(!overlaps,'no stacked surfaces on '+ramps.length+' kickers');
 test(!f.fn(0,-10)&&!f.fn(0,23)&&Math.abs(f.fn(0,-.0001)-f.fn(0,.0001))<.001,'continuous takeoff surface');
 test(Band.at(17000).i===0&&Band.at(221000).i===1&&Band.at(440000).i===2&&Band.at(652000).i===0&&new Set(Band.SONGS.map(s=>s.name)).size===3,'playlist order, titles and loop');
 test(!('symbol' in safeGear({symbol:4}))&&safeGear({board:-1,base:null,trim:50}).board===0,'legacy gear sanitation');
}
for(const key of ['ski','board','sled','deepski','deep','deepsled']){
 const deep=key.startsWith('deep'),equipment=key.includes('ski')?0:key.includes('sled')?2:1;
 let found=false;
 for(let x=-700;x<700&&!found;x+=7)for(let z=-700;z<700;z+=7){
  if([0,1].every(d=>deep?Powder.depth(x,z+d)>.5:groomAt(x,z+d)>.9)){
   const count=trLayers[key].head;trackReset('test');
   for(let d=0;d<2;d++)trackStep('test',1,x,z+d*.8,0,equipment,0,0);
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
press('KeyJ');test(Lodge.emote()===0,'J skips the song and never dances');press('Space');test(Lodge.emote()===2,'Space dances');press('Space');
const drunk=()=>{for(let i=0;i<60;i++)Lodge.render(.1)};
steez=4999;await Lodge.order('cocoa');await Lodge.order();test(!acctSpent&&!Lodge.intensity,'insufficient funds')
steez=120000;
for(let i=1;i<=10;i++){await Lodge.order();drunk();if(Lodge.intensity!==i/10||wallet()!==120000-i*10000)throw Error('balance '+i)}
await Lodge.order();drunk();test(acctSpent===100000&&wallet()===20000&&Lodge.intensity===1,'ten orders and blocked 11th')
{const l=Lodge.intensity;steez+=5000;await Lodge.order('cocoa');drunk();test(Math.abs(l-Lodge.intensity-.3)<1e-9&&wallet()===20000,'cocoa sobers up');
 for(let i=0;i<2;i++){Lodge.treat('Rider');test(Lodge.emote()===1,'beer in hand');drunk()}test(Math.abs(Lodge.intensity-.9)<1e-9&&wallet()===20000,'round gives everyone a free beer');
 steez+=10000;await Lodge.order('round');drunk();test(Lodge.intensity===1&&wallet()===20000,'round costs 10,000');steez-=15000;setSpent(100000)}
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
{ // Menus: the same keys lead from every menu to every other one, boards are chosen by difficulty, run and mode.
 const keep=lbShow,seen=[];lbShow=(box,b)=>{seen.push(b)};
 const now=()=>picker||(mapOn()?'map':helpOn()?helpKind:'');
 const want={KeyG:'mode',KeyI:'gear',KeyL:'lb',KeyZ:'crew',KeyN:'settings',KeyH:'help',KeyM:'map'},keys=Object.keys(want);let bad=[];
 for(const a of keys)for(const b of keys){if(a===b||a==='KeyM'&&['KeyI','KeyL','KeyZ'].includes(b))continue;press(a);if(now()!==want[a])bad.push(a);press(b);if(now()!==want[b])bad.push(a+b);press(b);if(now())bad.push(b+' stays open')}
 test(!bad.length,'every menu leads to every other one '+bad.join(' '));
 sel=order.indexOf(PISTES.findIndex(p=>p.name==='Ostwand'));mode=4;press('KeyL');const p=PISTES.find(p=>p.name==='Ostwand');test(seen.at(-1)===p.key+'_4','boards open on the current run');
 press('Digit1');test(seen.at(-1)==='steez','first group: Steez');press('KeyD');press('KeyS');test(seen.at(-1)==='adler','then the ski jump');press('KeyS');test(/_4$/.test(seen.at(-1)),'scrolling on reaches the runs');
 const gs=lbGroups();let ok=lbBoards().length===gs.reduce((n,g)=>n+g.items.length,0)&&PISTES.every((p,i)=>!p.timed||lbBoards().includes(i));gs.forEach((g,n)=>{press('Digit'+(n+1));ok=ok&&lbBoards()[lbView.i]===g.items[0]});test(ok,'a number key per difficulty, no run missing');
 press('KeyD');test(/_0$/.test(seen.at(-1)),'A D change the mode');press('KeyL');test(!helpOn(),'L closes the boards');lbShow=keep
}
{ // Falls (js/tumble.js): the body stays whole and near the rider, skis stay on, nothing shakes, every sport gets up again.
 const kit={...gear},p=PISTES[0],at=pisteAt(p,p.L*.4),dt=1/60,bad=[],kids=()=>SK.ski.map(g=>g.children.length).join(),had=kids();let flew=0,rose=0,through=0;
 // How deep forearm and hand are inside chest, hips, thighs or shins (since 1.8.56 the arms go around the body).
 const armIn=()=>{const pt=(i,x,y)=>new V3(x,y,0).applyQuaternion(BONES[i].quaternion).add(BONES[i].position),off=(a,b,q)=>{const d=b.clone().sub(a);return a.clone().addScaledVector(d,clamp(q.clone().sub(a).dot(d)/d.lengthSq(),0,1)).distanceTo(q)},caps=[];for(const x of [-.055,.055])caps.push([pt(BI.che,x,-.07),pt(BI.che,x,.2),.135],[pt(BI.pel,x,-.04),pt(BI.pel,x,.12),.135]);for(const k of [0,1])caps.push([pt(BI.th[k],0,0),pt(BI.th[k],0,LEN.th),.088],[pt(BI.sh[k],0,0),pt(BI.sh[k],0,LEN.sh),.08]);
  let m=0;for(const k of [0,1])for(const y of [.1,.2,.29])for(const [a,b,r] of caps)m=Math.max(m,r+.045-off(a,b,pt(BI.fa[k],0,y)));return m};
 const tickFall=()=>{simulate(dt);time+=dt;placeRig(dt);poseSkier(dt);rig.updateMatrixWorld(true)};
 for(let board=0;board<4;board++)for(const [sp,up] of [[2,0],[18,0],[34,0],[24,3]]){
  applyGear({...gear,board});teleport(at.x,at.z,Math.atan2(at.dx,at.dz));waiting=paused=false;P.v.set(at.dx*sp,0,at.dz*sp);for(let i=0;i<3;i++)tickFall();P.p.y+=up;crash('Test');
  let n=0,low=0,far=0,last=null,jump=0;for(;n<600&&(P.mode==='crash'||Tumble.on(BONES));n++){tickFall();
   for(const b of BONES.slice(0,10))if(!Number.isFinite(b.position.lengthSq()+b.quaternion.lengthSq()))bad.push('NaN');
   // Shaking showed as limbs that turned over from one frame to the next.
   const now=BONES.slice(0,10).map(b=>rig.getWorldQuaternion(new T.Quaternion()).multiply(b.quaternion));if(last)now.forEach((q,i)=>jump=Math.max(jump,q.angleTo(last[i])));last=now;
   if(Tumble.on(BONES)){const st=Tumble.states.get(BONES);if(st.u&&board<3){rose++;if(armIn()>.06)through++}if(!board&&kids()===had)flew++;for(let i=0;i<13;i++){far=Math.max(far,st.p[i].distanceTo(P.p));if(!st.u)low=Math.max(low,hAt(st.p[i].x,st.p[i].z)-st.p[i].y)}}}
  if(jump>1.6)bad.push('shakes '+jump.toFixed(1)+' '+board+' '+sp);if(n>=600||P.mode==='crash')bad.push('stays down '+board+' '+sp);if(far>4.5)bad.push('far '+far.toFixed(1)+' '+board+' '+sp);if(low>.25)bad.push('under the snow '+low.toFixed(2)+' '+board+' '+sp);if(kids()!==had)bad.push('skis lost')}
 test(!bad.length,'falls '+[...new Set(bad)].join(', '));test(flew>20,'skis stay on in a fall');test(rose>300&&through<rose*.03,'getting up, no arm goes through the body '+through+'/'+rose);test(Tumble.RISE>=2.3,'getting up takes its time');
 // Getting up with a snowboard (since 1.8.63), as soon as the fall is over: both feet are on the board, so the knees stay side by side and bend towards its edge.
 {let side=9,toes=0,steps=0;applyGear({...gear,board:1});const v=(i,x,y)=>new V3(x,y,0).applyQuaternion(BONES[i].quaternion).add(BONES[i].position);
  for(const sw of [false,true])for(const sp of [8,20]){teleport(at.x,at.z,Math.atan2(at.dx,at.dz));P.mode='ski';P.sw=sw;waiting=false;P.v.set(at.dx*sp,0,at.dz*sp);for(let i=0;i<12;i++)tickFall();crash('Test');
   for(let i=0;i<500&&P.mode==='crash';i++){tickFall();if(Tumble.up(BONES)<=.06)continue;steps++;const H=[0,1].map(k=>v(0,(k?-1:1)*LEN.hipX,LEN.hipY)),N=[0,1].map(k=>BONES[BI.sh[k]].position),A=[0,1].map(k=>v(BI.sh[k],0,LEN.sh));side=Math.min(side,N[0].clone().sub(N[1]).dot(A[0].clone().sub(A[1]).normalize()));
    for(const k of [0,1]){const l=A[k].clone().sub(H[k]).normalize(),d=N[k].clone().sub(H[k]);d.addScaledVector(l,-d.dot(l));if(d.length()>.03&&d.normalize().dot(new V3(0,0,1).applyQuaternion(bindings[k].quaternion).applyQuaternion(deck.quaternion))<0)toes++}}}
  P.sw=false;test(steps>300&&side>.1&&toes<steps*.05,'snowboard: the legs do not cross while getting up '+side.toFixed(2)+" "+toes+"/"+steps)}
 // What a fall leaves in the snow (since 1.8.61): scrapes, then the trough of the body; a real dent in deep snow; nothing while it flies.
 {const slide=trLayers.slide,scrapes=()=>trLayers.scrape.head+trLayers.sled.head,lanes=()=>Object.keys(fallWay).length+Object.keys(trPrev).filter(k=>/^f\d/.test(k)).length,go=()=>{tickFall();cam.position.copy(P.p).add(new V3(3,3,3));Powder.pitFrame()};
  const drop=(x,z,board,sp,up=0)=>{applyGear({...gear,board});teleport(x,z,downhillYaw(x,z));waiting=paused=false;P.v.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).projectOnPlane(normalAt(x,z,new V3())).setLength(sp);for(let i=0;i<3;i++)go();P.p.y+=up;const a=slide.head,b=scrapes();let fly=0,edge=0;crash('Test');
   for(let i=0;i<600&&(P.mode==='crash'||Tumble.on(BONES));i++){const h=slide.head;go();if(P.crashT>.5)edge=scrapes()-b;const st=Tumble.states.get(BONES);if(st&&!st.u&&slide.head>h&&Math.min(...st.p.slice(0,13).map(q=>q.y-hAt(q.x,q.z)))>1)fly++}return [slide.head-a,edge,fly]};
  for(let board=0;board<4;board++){const [body,edge,fly]=drop(at.x,at.z,board,board===3?14:18);test(body>=5&&!fly&&!lanes(),'a fall leaves a trough, sport '+board+': '+body+' '+edge);test(edge>0,'skis, board, boots or sled scrape, sport '+board)}
  test(drop(at.x,at.z,0,18,6)[2]===0,'no trough in the air');
  let deep=null;for(const q of PISTES){for(let s=60;s<q.L-60&&!deep;s+=20)for(const o of [-60,-45,45,60]){const a=pisteAt(q,s),x=a.x+o*a.dz,z=a.z-o*a.dx,y=downhillYaw(x,z),x2=x+Math.sin(y)*12,z2=z+Math.cos(y)*12;if(Powder.depth(x,z)>.8&&Powder.depth(x2,z2)>.7&&!solidNear(x,z,8)&&!solidNear(x2,z2,8)){deep=[x,z];break}}if(deep)break}
  for(const board of [0,1]){Powder.chunks.clear();drop(...deep,board,10);let dig=0,rim=0,n=0;for(const c of Powder.chunks.values())for(let i=0;i<c.dig.length;i++){if(c.dig[i]>.03)n++;dig=Math.max(dig,c.dig[i]);rim=Math.max(rim,c.rim[i])}test(n>(MOBILE?150:500)&&dig>.12&&dig<.6&&rim<.3,'deep snow keeps the shape of a fall '+board+': '+n+' '+dig.toFixed(2)+' '+rim.toFixed(2))}
  Powder.chunks.clear();applyGear({...gear,board:0});teleport(at.x,at.z)}
 // Leaving in the middle of a fall puts everything back at once.
 applyGear({...gear,board:0});teleport(at.x,at.z);P.v.set(at.dx*20,0,at.dz*20);crash('Test');for(let i=0;i<30;i++)tickFall();teleport(at.x+80,at.z+80);for(let i=0;i<30;i++)tickFall();test(kids()===had&&!Tumble.on(BONES),'teleport ends a fall');
 // A friend falls with the state 5 that every version sends.
 const s5=packet(),off=[s5[0]+5,s5[2]];s5[0]=at.x+5;s5[2]=at.z;{s5[1]=hAt(s5[0],s5[2]);const v=new V3(at.dx,0,at.dz).projectOnPlane(normalAt(s5[0],s5[2],new V3())).setLength(16);s5[3]=v.x;s5[4]=v.y;s5[5]=v.z}s5[10]=0;s5[11]=0;let now=performance.now();acceptPeer('faller',{s:s5.slice(),n:'Faller'});const go5=n=>{for(let i=0;i<n;i++){now+=16;const q=peers.get('faller');q.at=now;liveFrame(now,.016)}};go5(3);
 const q=peers.get('faller'),B=q.model?.actor.BONES;q.s[11]=5;(q.buf||[]).forEach(b=>b.s[11]=5);cam.position.copy(q.pos).add(new V3(3,3,3));const marks=()=>trLayers.slide.head+trLayers.scrape.head,m0=marks();for(let i=0;i<45;i++){for(const b of [q,...(q.buf||[])]){b.s=b.s.slice();b.s[0]+=at.dx*.25;b.s[2]+=at.dz*.25;b.s[1]=hAt(b.s[0],b.s[2])}go5(1)}test(!!B&&Tumble.on(B),'friends fall too');test(marks()>m0+5,'friends leave a trough as well '+(marks()-m0));q.s[11]=0;go5(60);test(!!B&&!Tumble.on(B),'friends get up');q.s[11]=5;go5(5);removePeer('faller',q);test(!Tumble.on(B),'a friend who leaves takes the fall along');
 // The same in deep snow beside the run: pressed in, and the friend lies in it instead of on top.
 {Powder.chunks.clear();s5[0]=off[0];s5[2]=off[1];s5[1]=hAt(...off);acceptPeer('deepfall',{s:s5.slice(),n:'Deepfall'});let t=performance.now();const q=peers.get('deepfall'),all=f=>[q,...(q.buf||[])].forEach(b=>{b.s=b.s.slice();f(b.s)});let low=0;
  for(let i=0;i<60;i++){all(s=>{if(i>3){s[11]=5;s[0]+=at.dx*.2;s[2]+=at.dz*.2;s[1]=hAt(s[0],s[2])}});t+=16;q.at=t;liveFrame(t,.016);cam.position.copy(q.pos).add(new V3(3,3,3));Powder.pitFrame();low=q.model.root.position.y-hAt(q.pos.x,q.pos.z)}
  let n=0;for(const c of Powder.chunks.values())for(const d of c.dig)if(d>.03)n++;test(Powder.depth(q.pos.x,q.pos.z)>.5&&n>150&&low<-.05&&low>-.35,'friends sink into deep snow when they fall '+n+' '+low.toFixed(2));removePeer('deepfall',q);Powder.chunks.clear()}
 applyGear(kit);teleport(at.x,at.z)
}
{ // No dots between pieces of information; commas and colons translate just as well.
 const de=LANG,dot=/[·•∙]/;setLang('de',true);
 test(![STANDBAR,...PISTES.flatMap(p=>[p.label,diffName(p)]),...PINS.map(p=>p.n),...Object.entries(DE_WORDS).flat()].some(t=>dot.test(t)),'no dots as separators');
 test(trS('New record, 12 gates, 4 s penalty')==='Neuer Rekord, 12 Tore, 4 s Strafe'&&trS('Left the Spiralgrat, X back to the last line (+2 s)')==='Spiralgrat verlassen, X zurück zur letzten Linie (+2 s)','joined texts in German');setLang(de,true)
}
{ // Under the minimap: connected and how many players, nothing while connecting.
 const keep=[srvUp,offAt],de=LANG;setLang('en',true);const label=()=>{liveLabel();return $('online').textContent};
 if(!OFFLINE&&!peers.size){srvUp=true;test(label()==='Connected, 1 player','connection label');peers.set('x',{});netOK=true;test(connectionShort()==='Connected, 2 players','players counted');peers.delete('x');
  srvUp=false;offAt=0;test(label()==='','silent while connecting');offAt=performance.now()-OFF_WAIT-1;test(label()==='Offline','offline after a while');clearTimeout(offTimer)}
 [srvUp,offAt]=keep;setLang(de,true)
}
{ // A rider deleted by an admin loses the progress on this device, once and only under this name.
 const keep=[acctSend,ACCT,acctOn,steez,acctSpent,{...BEST},naming],seen=[];let at=5e12;
 acctSend=async(op,b)=>{seen.push(b.w);return {ok:true,...(at>b.w?{wipe:at}:{})}};
 naming=true;steez=900;store.set(steezKey(),900);store.set('summitSteez13_other',77);BEST[PISTES[0].key]=50;store.set('fs3d_best',BEST);
 await acctPost('check',{name:'Tester'});test(steez===0&&!store.get(steezKey(),0)&&!Object.keys(BEST).length&&!Object.keys(store.get('fs3d_best',{})).length&&store.get('summitSteez13_other',0)===77,'a deleted rider starts from zero');
 steez=40;store.set(steezKey(),40);await acctPost('check',{name:'tester'});test(steez===40&&seen[1]===at,'and only once');
 delete acctGone.tester;localStorage.removeItem('fs3d_gone:tester');localStorage.removeItem('summitSteez13_other');
 let b;[acctSend,ACCT,acctOn,steez,acctSpent,b,naming]=keep;Object.assign(BEST,b);store.set('fs3d_best',BEST);store.set(steezKey(),steez)
}
{ // The last outfit survives a reload, for guests and with an account, even if the server still has an older one.
 const spent=acctSpent,keep=[acctPost,ACCT,acctOn,steez],worn=OUTFITS.find(o=>o.need===100000),sent=[];let srv={steez:120000,kit:'Park Rat',gear:{board:1}},down=false;
 acctPost=async(op,b)=>{if(down)return {ok:false,err:'net'};if(op==='save'){sent.push(b.data);srv={...srv,...b.data}}return {ok:true,name:'Tester',token:'a'.repeat(48),data:structuredClone(srv)}};
 const reload=async()=>{acctOn=false;OUT=savedKit();acctSubmit('Tester','');while(acctBusy)await new Promise(r=>setTimeout(r,5))};
 ACCT=null;steez=120000;store.set(steezKey(),steez);wearKit(OUTFITS.indexOf(worn));OUT=savedKit();enterAs('Tester');test(OUT===worn,'a guest keeps the outfit');
 ACCT={name:'Tester',token:'a'.repeat(48)};await reload();test(OUT.name==='Park Rat'&&gear.board===1,'looks from another device arrive');
 down=true;wearKit(OUTFITS.indexOf(worn));applyGear({...gear,board:0});await acctSync();down=false;await reload();test(OUT===worn&&gear.board===0,'the newest outfit wins over an older one on the server');
 await acctSync();test(srv.kit===worn.name&&srv.gear.board===0,'and reaches the server');
 srv.kit='Park Rat';await reload();test(OUT.name==='Park Rat','once sent, a change on another device counts again');
 wearKit(OUTFITS.indexOf(worn));await acctSync();store.set(steezKey(),0);delete srv.kit;await reload();test(OUT===worn&&store.get('fs3d_kitname')===worn.name,'an outfit is not lost while the Steez is still loading');
 openPicker('gear');row=0;press('KeyD');press('KeyI');test(gear.board===1&&!picker,'closing the gear menu keeps the choice');
 [acctPost,ACCT,acctOn,steez]=keep;store.set(steezKey(),steez);setSpent(spent);applyGear({...gear,board:2,outfit:0})
}
{ // On foot: walk, run, step back, jump, no timed races, every lift, and the state other riders get.
 applyGear({...gear,board:3});const a=pisteAt(PISTES.find(p=>p.name==='Waldpark'),30);
 const go3=(keys,n)=>{teleport(a.x,a.z,Math.atan2(a.dx,a.dz));waiting=false;keys.forEach(k=>vkey(k,true));const yaw=P.yaw;for(let i=0;i<n;i++){time+=.016;simulate(.016);for(const k in KP)delete KP[k]}const r=[P.v.x*Math.sin(yaw)+P.v.z*Math.cos(yaw),P.mode];keys.forEach(k=>vkey(k,false));return r};
 const startTrack=trLayers.foot.head;
 teleport(a.x,a.z,Math.atan2(a.dx,a.dz));waiting=false;vkey('KeyW',true);
 for(let i=0;i<120;i++){time+=.016;simulate(.016);placeRig(.016);poseSkier(.016)}
 vkey('KeyW',false);test(trLayers.foot.head-startTrack>=2,'actual boot contacts produce prints');
 const w=go3(['KeyW'],80),r=go3(['KeyW','ShiftLeft'],80),b=go3(['KeyS'],80);
 test(w[0]>3.2&&w[0]<5.6&&r[0]>5&&r[0]<8&&b[0]<-1&&b[0]>-2,'walk, run, step back');
 test(go3(['Space'],12)[1]==='air'&&go3(['Space'],90)[1]==='ski','jump on foot');
 test(validState(packet())&&packet()[10]===3&&noTimes()&&!lbValid(null,null),'foot state');
 let miss=0;for(const L of LIFTDATA){teleport(L.ax-L.px*11+L.dx*4,L.az-L.pz*11+L.dz*4,Math.atan2(L.px,L.pz));waiting=false;vkey('KeyW',true);for(let i=0;i<400&&P.mode==='ski';i++)simulate(.016);vkey('KeyW',false);if(P.mode!=='lift')miss++}
 test(!miss,'all lifts on foot');press('KeyX')
}
applyGear({...gear,board:0,outfit:0});
let liftFailures=[];
for(const L of LIFTDATA){
 const pt=(d,v,yaw)=>{teleport(L.ax+L.dx*d+L.px*v,L.az+L.dz*d+L.pz*v,yaw);waiting=false;launch(9)}
 // Open side: on. Closed side and back: never.
 const run=n=>{vkey('KeyW',true);for(let i=0;i<n&&P.mode!=='lift';i++)simulate(.016);vkey('KeyW',false)};
 pt(4,-9,Math.atan2(L.px,L.pz));run(900);
 if(P.mode!=='lift'||P.lift!==L)liftFailures.push([L.name,'open side',P.mode]);else disembark(L);
 if(L.mate)continue;
 pt(3,24,Math.atan2(-L.px,-L.pz));run(300);if(P.mode==='lift'){liftFailures.push([L.name,'closed side']);disembark(L)}
 pt(-28,0,Math.atan2(L.dx,L.dz));run(300);if(P.mode==='lift'){liftFailures.push([L.name,'back']);disembark(L)}
}
console.log(LIFTDATA.length,'lifts',liftFailures);
test(LIFTDATA.length===20&&!liftFailures.length,'20 lines: open side, closed side and back');
{ // Stations since 1.8.6: every one its own building, flat ground right below, none in the air.
 const built=Stations.list.filter(s=>s.hub||s.L.kind!=='tow'),own=new Set(built.map(s=>s.hub?s:Stations.designs[s.L.key||s.L.name][s.top?1:0]));
 test(own.size===built.length&&built.length===34,'34 individual stations');
 let worst=0;for(const s of Stations.list){const [v0,v1,u0,u1]=s.pad;for(let v=v0;v<=v1;v+=1.5)for(let u=u0;u<=u1;u+=1.5){const [x,z]=Stations.toWorld(s,v,u);worst=Math.max(worst,Math.abs(hAt(x,z)-s.y))}}
 console.log('station ground',worst.toFixed(2));test(worst<.7,'stations stand on the ground');
 // Ostgrat, through the shared valley station without getting off, Ostwand, and back to the valley.
 const [a,b]=['kogelA','kogelB'].map(k=>LIFTDATA.find(l=>l.key===k)),ride=L=>{boardLift(L);waiting=false;const seen=new Set();let far=0,last=P.p.clone();for(let i=0;i<14000&&P.mode==='lift';i++){simulate(.03);if(P.mode==='lift'){seen.add(P.lift);far=Math.max(far,last.distanceTo(P.p));last.copy(P.p)}}return [seen,far]};
 const [s1,f1]=ride(b.down);test(s1.size===3&&s1.has(a)&&f1<1&&Math.hypot(P.p.x-a.bx,P.p.z-a.bz)<30,'Ostgrat to Ostwand in one ride');
 const [s2,f2]=ride(a.down);test(s2.size===3&&f2<1&&Math.hypot(P.p.x-a.ax,P.p.z-a.az)<45,'back to the shared valley station');
 test(PINS[PISTES.length+LIFTDATA.indexOf(a)].number===PINS[PISTES.length+LIFTDATA.indexOf(b)].number,'one number for the Hochkogelbahn');
 // Nordbahn (since 1.8.33): valley, middle station on the old top, top station in the saddle; through the middle station both ways.
 const [na,nb]=['nordA','nordB'].map(k=>LIFTDATA.find(l=>l.key===k));
 const [s3,f3]=ride(nb.down);test(s3.size===3&&s3.has(na)&&f3<1&&Math.hypot(P.p.x-na.bx,P.p.z-na.bz)<30,'Nordbahn from the valley to the saddle in one ride');
 const [s4,f4]=ride(na.down);test(s4.size===3&&s4.has(nb)&&f4<1&&Math.hypot(P.p.x-nb.bx,P.p.z-nb.bz)<30,'Nordbahn from the saddle to the valley in one ride');
 const [s5]=ride(na);const [s6]=ride(nb);test(s5.size===1&&s6.size===1&&Math.hypot(P.p.x-nb.bx,P.p.z-nb.bz)<30,'Nordbahn: on and off at the middle station');
 test(PINS[PISTES.length+LIFTDATA.indexOf(na)].number===PINS[PISTES.length+LIFTDATA.indexOf(nb)].number,'one number for the Nordbahn');
 test(PINS.every((p,i)=>PIN_ORDER.includes(listPin(i))&&PINS[listPin(i)].number===p.number),'every pin has a row in the trail map list');
}
{ // One clock for all lifts: fast-forward keeps the distance to the next chair.
 applyGear({...gear,board:0});const L=LIFTDATA.find(l=>l.kind==='chair');boardLift(L,6);
 const step=n=>{for(let i=0;i<n;i++){stepLift(1/60);LiftClock.frame(1/60)}},gap=()=>{let g=1e9;for(const r of liftTracks)if(r.kind==='chair')for(let c=0;c<r.count;c++){const i=((LiftClock.t/r.period+c/r.count)%1)*r.X.length|0,dx=r.X[i]-P.p.x,dz=r.Z[i]-P.p.z,d=dx*L.dx+dz*L.dz;if(d>2&&Math.abs(dx*L.px+dz*L.pz)<1)g=Math.min(g,d)}return g};
 // (the own chair, right at the rider, does not count)
 step(900);const a=gap(),s=P.liftS;K.Space=1;step(150);K.Space=0;const b=gap();test(P.liftS-s>90&&Math.abs(a-b)<1.2,'fast-forward moves every lift');step(90);test(LiftClock.boost<1.01,'normal speed again');
 test(trLayers.tow.head>800,'tracks under the T-bars');
 const A=LIFTDATA.find(l=>l.kind==='chair'),e=liftExit(A);teleport(e.x,e.z,e.yaw);P.mode='ski';
 press('KeyK');showEquipment();test(isFoot()&&SK.ski.every(g=>g.children.every(m=>m.visible===!!m.userData.boot)),'K takes the skis off');
 press('KeyK');showEquipment();test(gear.board===0&&SK.ski.every(g=>g.children.every(m=>m.visible)),'K puts them back on')
}
applyGear({...gear,board:2,outfit:0});
for(const kind of ['chair','cabin','tow']){
 const L=LIFTDATA.find(l=>l.kind===kind);
 if(!L)throw Error('Missing lift type '+kind);
 boardLift(L);stepLift(.04);showEquipment();poseSkier(.04);
 const remote=makeRider(packet(),'LiftGuest');const m={model:remote};remote.actor.P.mode='lift';remote.actor.P.lift=L;
 poseSkier(.04,remote.actor);
 test(remote.actor.SK.ski.every(g=>g.visible&&g.children.every(part=>part.visible===!!part.userData.boot)),'remote boots on '+kind);freeRider(m);
 test(sledModel.g.visible===(kind==='tow')&&validState(packet()),'transport '+kind);
 P.liftS=L.len-.02-(kind==='tow'?9:2.5);stepLift(.04);for(let i=0;i<700&&(P.mode==='lift'||LiftScene.led);i++)simulate(.016);showEquipment();
 test(P.mode==='ski'&&!LiftScene.led&&sledModel.g.visible,'arrival '+kind);
}

{
 applyGear({...gear,board:3});const a=pisteAt(PISTES.find(p=>p.name==='Waldpark'),30);
 teleport(a.x,a.z,Math.atan2(a.dx,a.dz));waiting=false;steez=220000;
 press('Digit8');test(wallet()===120000&&!SnowBreak.outgoing(),'first confirmation is free');
 press('Digit8');const d=statePacket();test(wallet()===20000&&d.mark?.length===4&&validState(d.s),'confirmed 100k fine and backwards-compatible packet');
 const peer={};SnowBreak.receive(peer,d.s,d.mark,1000);test(peer.markId===d.mark[0],'visible to another rider');
 await SnowBreak.ask();test(wallet()===20000,'no duplicate charge');
 applyGear({...gear,board:0});SnowBreak.reset();
}
if(!OFFLINE){
 leaveMountain();
 // A CDN outage must never keep the game from opening its server connection.
 loadLib=()=>new Promise(()=>{});
 const sockets=[],sent=[];
 globalThis.WebSocket=class{
  constructor(url){this.url=url;this.readyState=1;sockets.push(this)}
  send(data){sent.push(data)}
  deliver(m){this.onmessage({data:JSON.stringify(m)})}
  close(){this.readyState=3}
 };
 connect();
 const socket=sockets[0];
 test(socket&&socket.url.includes('/room/'+NET_APP+'/berg?')&&!srvUp,'socket starts even with stalled CDN');
 socket.deliver({type:'hi',peers:['other']});
 test(srvUp&&JSON.parse(sent[0]).to==='other','server handshake and initial state');
 openCrew();
 const packetFrom=(t,x)=>{const s=packet();s[0]=x;s[10]=3;return {a:'st',from:'other',d:{s,t,n:'Alpin',u:'abc123xy'}}};
 socket.deliver(packetFrom(10,32));
 test(peers.size===1&&$('pickcard').innerHTML.includes('Alpin'),'rider joining while crew list open');
 socket.deliver(JSON.stringify(packetFrom(11,35)));
 test(peers.get('abc123xy').s[0]===35,'1.8.4 broadcast updates movement');
 socket.deliver(packetFrom(12,40));
 const dup=packetFrom(11,22);dup.d.s[10]=1;
 acceptPeer('duplicate',dup.d,performance.now(),'1:duplicate');
 test(peers.size===1&&peers.get('abc123xy').s[0]===40&&peers.get('abc123xy').s[10]===3,'deduplicate late WebRTC state');
 dropRoute('1:duplicate');
 test(peers.size===1,'keep server path when direct path leaves');
 socket.deliver({type:'leave',id:'other'});
 test(!peers.size,'server departure');
 netTick(performance.now()+60000);
 test(srvUp&&room,'empty healthy room stays open');
 press('KeyR');netTick(performance.now());
 test(socket.readyState===3&&sockets.length===2,'Z then R reconnects');
 sockets[1].deliver({type:'hi',peers:[]});test(srvUp,'reconnected');
 leaveMountain();closePicker()
}
{ // Riding lifts together (since 1.8.25): several riders, each with their own game and a slow line, share chairs and cabins.
 const lane=k=>Stations.boards.find(b=>b.L.kind===k&&!b.L.mate),DT=1/60;
 const sim=(kind,arrive,lag=[90,40],secs=9)=>{
  const b=lane(kind),R=arrive.map((t,i)=>{const r={uid:'abc'+i+'xyz',t,log:[],peers:new Map(),P:{mode:'ski',p:new V3(b.x+b.ux*2+b.vx*4.3,0,b.z+b.uz*2+b.vz*4.3),v:new V3(),yaw:0,lift:null,liftS:0}};
   r.crew=makeCrew({P:r.P,peers:r.peers,uid:r.uid,board(L,u){r.P.mode='lift';r.P.lift=L;r.P.liftS=u;r.at=now/1000;r.solo=!r.crew.here},send(){r.next=0}});r.next=i*13;return r}),Q=[];
  let now=1000;const end=now+secs*1000;
  for(const a of R)for(const o of R)if(a!==o)a.peers.set(o.uid,{s:Array(27).fill(0),pos:o.P.p,lf:null});
  for(let n=0;now<end;n++){now+=DT*1000;
   for(const r of R){
    if(now>=r.next){r.next=now+66;const f=r.crew.field(),sp=r.P.mode==='lift'?r.P.lift.speed:0;for(const o of R)if(o!==r)Q.push([now+lag[0]+(n*7919%97)/97*lag[1],o,r.uid,f&&[...f],sp])}
    if(r.P.mode==='lift'){const d=r.crew.behind(now);r.P.liftS+=DT*r.P.lift.speed*Math.max(.02,liftPace(r.P.lift,r.P.liftS))*clamp(1+(d-.15)*1.6,1,8);continue}
    if(!r.crew.here&&now/1000-1>=r.t){r.start=now/1000;r.crew.enter(b,2,now)}
    else if(r.crew.here){r.crew.wait(DT,now);r.moved=Math.max(r.moved||0,r.P.v.length())}}
   for(let i=Q.length-1;i>=0;i--)if(Q[i][0]<=now){const [,o,u,f,sp]=Q.splice(i,1)[0],p=o.peers.get(u);p.s=[0,0,0,sp,...Array(23).fill(0)];o.crew.read(p,f,now)}
  }
  const crews=new Map();for(const r of R){const id=r.crew.here?.id??'solo'+r.uid;(crews.get(id)||crews.set(id,[]).get(id)).push(r)}
  return {R,crews:[...crews.values()]}
 };
 const seats=g=>new Set(g.map(r=>r.crew.here.seat)).size===g.length,spread=g=>Math.max(...g.map(r=>r.P.liftS))-Math.min(...g.map(r=>r.P.liftS));
 let a=sim('chair',[0,.8,1.5]);
 test(a.crews.length===1&&seats(a.crews[0])&&a.R.every(r=>r.P.mode==='lift'),'three riders share one chair');
 test(a.R[0].at-a.R[0].start>3&&a.R[0].at-a.R[0].start<4&&Math.max(...a.R.map(r=>r.at))-Math.min(...a.R.map(r=>r.at))<.4,'they leave together after three to four seconds');
 test(spread(a.crews[0])<.6,'and stay side by side '+spread(a.crews[0]).toFixed(2)+' m');
 test(a.R.every(r=>r.moved===0&&Math.hypot(r.P.p.x-a.R[0].P.p.x,r.P.p.z-a.R[0].P.p.z)<4),'nobody moves while waiting');
 a=sim('chair',[0,0,0]);test(a.crews.length===1&&seats(a.crews[0]),'arriving at the very same moment still makes one chair');
 a=sim('chair',[0,.4,.8,1.2,1.5],[90,40],14);test(a.crews.every(g=>g.length<=3&&seats(g))&&a.crews.length===2&&a.R.every(r=>r.P.mode==='lift'),'five riders need two chairs: '+a.crews.map(g=>g.length));
 a=sim('cabin',[0,.4,.8,1.2,1.5],[90,40],14);test(a.crews.every(g=>g.length<=4&&seats(g))&&a.crews.length===2,'a gondola takes four: '+a.crews.map(g=>g.length));
 a=sim('cabin',[0,0,0,0,0,0],[220,150],16);test(a.crews.every(g=>g.length<=4&&seats(g))&&a.R.every(r=>r.P.mode==='lift'),'six at once on slow lines: '+a.crews.map(g=>g.length));
 for(let k=0;k<30;k++){a=sim('cabin',[0,0,0,0,0,0],[220,150],20);if(!a.R.every(r=>r.P.mode==='lift'))throw Error('FAILED somebody never gets on')}test(true,'on a slow line nobody waits for ever');
 let WMAX=0;for(let k=0;k<40;k++){const t=Array.from({length:6},(_,i)=>(k*i*.37+i*i*.13)%3.1),c=k%2?'chair':'cabin';a=sim(c,t,[60+k*4,30+k*3],20);if(!a.crews.every(g=>g.length<=(c==='chair'?3:4)&&seats(g))||!a.R.every(r=>r.P.mode==='lift'&&(WMAX=Math.max(WMAX,r.at-r.start))<14))throw Error('FAILED random arrivals '+c+' '+k+' '+t+' / '+a.crews.map(g=>g.map(r=>r.crew.here?.seat))+' / '+a.R.map(r=>(r.at-r.start).toFixed(1)))}
 test(true,'forty random groups all find a place, nobody waits longer than '+WMAX.toFixed(0)+' s');
 a=sim('chair',[0,5]);test(a.crews.length===2&&a.R.every(r=>r.P.mode==='lift'),'too late means the next chair');
 a=sim('tow',[0,.2]);test(a.R[0].at-a.R[0].start<1.2&&a.R[1].at-a.R[0].at>1.8&&a.R[1].at-a.R[0].at<2.8,'one T-bar after the other');
 a=sim('cabin',[0]);test(a.R[0].at-a.R[0].start<.05,'alone there is no waiting');

 // The same in the real game with a friend nearby.
 const b=lane('chair'),L=b.L,go=()=>{teleport(b.x+b.ux*2+b.vx*3.5,b.z+b.uz*2+b.vz*3.5,Math.atan2(L.dx,L.dz));waiting=false;paused=false;P.v.set(0,0,0)};
 for(const id of [...peers.keys()])removePeer(id,peers.get(id));
 go();simulate(.02);test(LiftScene.led&&!Crew.here,'alone in the game: led onto the lift at once');for(let i=0;i<330&&P.mode==='ski';i++)simulate(.02);test(P.mode==='lift'&&P.lift===L&&!Crew.mine()&&!Crew.field(),'and nobody to wait for');
 const s=packet().slice();s[0]=b.x+b.ux*2+b.vx*4;s[1]=hAt(b.x,b.z);s[2]=b.z+b.uz*2+b.vz*4;s[3]=s[4]=s[5]=0;s[10]=0;s[11]=0;s[14]=1;
 const mate=(lf,st=s)=>acceptPeer('m',{s:st,n:'Mate',u:'mate00',t:performance.now()+(mate.n=(mate.n||0)+1),...(lf?{lf}:{})},performance.now(),'9:m');
 go();mate();simulate(.02);test(P.mode==='ski'&&Crew.here&&Crew.field().length===5,'with others online the rider waits');
 vkey('KeyW',true);const x=P.p.x,z=P.p.z;for(let i=0;i<50;i++)simulate(.02);vkey('KeyW',false);test(P.mode==='ski'&&LiftScene.led&&P.v.length()<3&&Math.hypot(P.p.x-x,P.p.z-z)<2.5,'and cannot ski away');
 {const now=performance.now(),a=Crew.here.left;let c;Crew.wait(.02,now);const b=Crew.here.left;Crew.wait(.02,now+700);test(a-b<.1&&Math.abs(b-Crew.here.left-.7)<.01,'waiting runs by the clock, not by the frame rate');
  go();mate();LiftScene.enter(lane('chair'),2);Crew.enter(lane('chair'),2,now);c=Crew.here.left;Crew.wait(.02,now+1000);test(Math.abs(c-Crew.here.left-1)<.01,'a slow first frame counts too');Crew.here.t=performance.now()}
 const f=Crew.field();mate([f[0],f[1],1,0,f[4]]);for(let i=0;i<400&&P.mode==='ski';i++)simulate(.02);
 test(P.mode==='lift'&&P.lift===L&&Crew.mine(),'then the chair leaves');
 const r=s.slice();r[0]=P.p.x;r[1]=P.p.y;r[2]=P.p.z;r[3]=P.v.x;r[5]=P.v.z;r[11]=3;mate([f[0],f[1],1,1,Math.round(P.liftS*100)],r);
 liveFrame(performance.now(),.02);const m=peers.get('mate00')||[...peers.values()][0];
 test(m.model&&!m.model.vehicle.visible&&Math.abs(m.model.body.position.x)>.6&&m.model.root.position.distanceTo(P.p)<.01,'the friend sits beside me, one chair only');
 mate([999,1,1,1,5],r);test(!m.lf,'broken lift data is ignored');mate([f[0],f[1],7,1,5],r);test(!m.lf,'no fourth place in a chair');
 teleport(0,600);test(!Crew.here&&!Crew.field(),'leaving the lift leaves the crew');
 const tb=lane('tow');teleport(tb.x+tb.ux*2+tb.vx*3,tb.z+tb.uz*2+tb.vz*3,Math.atan2(tb.L.dx,tb.L.dz));waiting=false;for(let i=0;i<220&&P.mode==='ski';i++)simulate(.02);test(P.mode==='lift'&&P.lift.kind==='tow','T-bar without waiting for company');
 for(const id of [...peers.keys()])removePeer(id,peers.get(id));teleport(0,600);
}
test(TREES.length>1000&&!TREES.some(o=>Stations.wayIn(o.x,o.z)),'no tree blocks the way into a lift');
{ // Lifts and runs fit together (since 1.8.26): from every top station the way leads down to a start, nobody has to climb.
 // climb(x,z) gives the least number of metres uphill on the way from there to any other place nearby.
 const climb=(x0,z0,R=440,h=8)=>{const n=Math.floor(R/h),W=2*n+1,H=new Float32Array(W*W),C=new Float32Array(W*W).fill(1e9),B=[];for(let j=0;j<W;j++)for(let i=0;i<W;i++)H[j*W+i]=hAt(x0+(i-n)*h,z0+(j-n)*h);
  const push=(c,k)=>(B[Math.round(c*4)]??=[]).push(k),o=n*W+n;C[o]=0;push(0,o);
  for(let b=0;b<B.length;b++)for(const k of B[b]||[]){if(Math.round(C[k]*4)!==b)continue;const i=k%W,j=k/W|0;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const I=i+a,J=j+c,K=J*W+I;if(I<0||J<0||I>=W||J>=W)continue;const v=C[k]+Math.max(0,H[K]-H[k])+.03;if(v<C[K]-.02){C[K]=v;push(v,K)}}}
  return (x,z)=>{const i=Math.round((x-x0)/h)+n,j=Math.round((z-z0)/h)+n;return i<0||j<0||i>=W||j>=W?1e9:C[j*W+i]}};
 // A line down to the valley has no top; getting off at a middle station counts as a top of its own.
 const tops=[...LIFTDATA.filter(L=>L.ends[1]!=='valley station'),...LIFTDATA.filter(L=>L.ends[0]==='middle station').map(L=>L.down)].map(L=>{const e=liftExit(L);return {L,c:climb(e.x,e.z)}}),start=p=>pisteAt(p,p._start-3),lost=[],far=[];
 for(const {L,c} of tops)if(!PISTES.some(p=>{const a=start(p);return c(a.x,a.z)<3}))lost.push(L.name);
 test(!lost.length,'every lift leads down to its runs '+lost);
 // Ostbach and Kogeltal are trails that begin where other runs end.
 for(const p of PISTES){const a=start(p);if(!['Ostbach','Kogeltal'].includes(p.name)&&!tops.some(t=>t.c(a.x,a.z)<5))far.push(p.name)}
 test(!far.length,'every start can be reached from a lift without climbing '+far);
 const up=[];for(const L of LIFTDATA){const b=Stations.boards.find(b=>b.L===L);if(!b||L.ends[0]==='middle station')continue;const x=b.x+b.ux*4+b.vx*6,z=b.z+b.uz*4+b.vz*6;
  const v=Math.min(...PISTES.map(p=>{const a=p._aim||pisteAt(p,finS(p));return Math.hypot(a.x-x,a.z-z)<420?climb(a.x,a.z)(x,z):1e9}));if(v>2)up.push(L.name+' '+v.toFixed(1))}
 test(!up.length,'every valley station lies below a run '+up);
}
{ // Runs lengthened up to a lift (since 1.8.32): they begin at the lift, lie on the ground, stay rideable and keep the old run in place.
 const bad=[];for(const p of PISTES.filter(p=>p.head)){const a=pisteAt(p,-p.h0),near=Math.min(...[...LIFTDATA,...LIFTDATA.filter(L=>L.ends[0]==='middle station').map(L=>L.down)].map(L=>{const e=liftExit(L);return Math.hypot(e.x-a.x,e.z-a.z)}));
  // along the middle of the new part as it is ridden: no steeper than the steepest bits of these runs (1.05 over 15 m, the coarser phone ground a little more) and never uphill
  const h=s=>{const q=pisteAt(p,s);return hAt(q.x,q.z)};let mx=0,up=0;for(let s=-p.h0;s<(p.join||0)+15;s+=3){mx=Math.max(mx,(h(s)-h(s+15))/15);up=Math.max(up,h(s+3)-h(s))}
  const o=pisteAt(p,0);if(near>45||mx>(MOBILE?1.15:1.05)||up>.4||Math.hypot(o.x-p.X[p.i0],o.z-p.Z[p.i0])>.01||p.hl<30)bad.push(p.name+' '+Math.round(near)+' '+mx.toFixed(2)+' '+up.toFixed(1));
  // nothing solid (station, tower, gate post, tree) on the middle of the new part
  for(let s=-p.h0+3;s<(p.join||0);s+=3){const q=pisteAt(p,s);if(solidNear(q.x,q.z,1.2)){bad.push(p.name+' blocked at '+Math.round(q.x)+','+Math.round(q.z));break}}}
 test(PISTES.filter(p=>p.head).length>=3&&!bad.length,'lengthened runs begin at their lift and run smoothly into the old start '+bad);
}
{ // Flugschule (since 1.8.56): straight from the lift onto the run, nobody is led off it any more, not even without steering.
 const p=PISTES.find(p=>p.name==='Flugschule');if(p){applyGear({...gear,board:0});const a=pisteAt(p,startS(p));teleport(a.x,a.z,Math.atan2(a.dx,a.dz));waiting=paused=false;let off=0,s=startS(p),turn=0,n=0;
  for(;n<900&&s<100;n++){simulate(1/60);for(let q;q=pisteAt(p,s+1),(P.p.x-q.x)*q.dx+(P.p.z-q.z)*q.dz>0&&s<100;)s++;const q=pisteAt(p,s);off=Math.max(off,Math.hypot(P.p.x-q.x,P.p.z-q.z))}
  for(let s=-p.h0;s<150;s+=10){const a=pisteAt(p,s),b=pisteAt(p,s+20);turn=Math.max(turn,Math.acos(clamp(a.dx*b.dx+a.dz*b.dz,-1,1)))}
  test(s>=100&&off<20&&P.mode!=='crash'&&turn<.5,'Flugschule begins straight '+off.toFixed(1)+' m, '+turn.toFixed(2))}
}
{ // One shape for the whole ski area (since 1.8.40, relief.js). Until 1.8.39 lengthened runs cut through others: the green Panorama fell at 68°.
 const cap={gruen:.52,blau:.6,rot:.72,lila:.85,schwarz:1,gelb:.95,pink:.8},bad=[],lost=[];
 for(const p of PISTES){const w=Math.round(15/p.ds),H=[];for(let i=0;i<=p.n;i++)H.push(gridH(p.X[i],p.Z[i]));const lim=Math.max(cap[p.diff],1.5*(H[0]-H[p.n])/(p.n*p.ds));let mx=0,at=0,up=0;
  for(let i=0;i+w<=p.n;i++){const g=(H[i]-H[i+w])/(w*p.ds);if(g>mx){mx=g;at=sOfI(p,i)}}for(let i=0;i<p.n;i++)up=Math.max(up,H[i+1]-H[i]);
  if(mx>lim||up>.7)bad.push(p.name+' '+mx.toFixed(2)+'@'+Math.round(at)+' up '+up.toFixed(2))}
 test(!bad.length,'no run is steeper than its colour allows, none climbs '+bad);
 // no wall and no cliff beside a run or a station: at most 65° between two neighbouring points of the grid
 let steep=0,n=0;for(let j=1;j<N;j++)for(let i=1;i<N;i++){const v=j*NV+i;if(EDGE[v]>45)continue;n++;const g=Math.hypot(TGX[v],TGZ[v]);if(g>2.14){steep++;if(lost.length<4)lost.push([axis[i],axis[j]].map(Math.round)+' '+g.toFixed(1))}}
 test(!steep&&n>1e5/(MOBILE?3:1),'no wall beside a run '+steep+' '+lost.join(' | '));
 // stations and mountain huts stand on level ground, the way down from every platform starts gently
 const st=Stations.list.filter(s=>Math.abs(hAt(s.x,s.z)-s.y)>.3).map(s=>s.L.name);test(!st.length,'stations are level '+st);
 const tall=LIFTDATA.filter(L=>L.towers.some(t=>!t.st&&t.y-hAt(L.ax+L.dx*t.s,L.az+L.dz*t.s)>45)).map(L=>L.name);test(!tall.length,'no giant lift pylon '+tall);
}
{ // Shared finishes: one wide gate, and each of its runs still ends there, in a race and in free timing.
 const goals=[...new Set(GATES.map(g=>g.goal).filter(Boolean))],bad=[];applyGear({...gear,board:0});
 test(goals.length===7&&goals[0].gates.length===4&&goals.every(G=>G.gates.length>1&&G.gates.every(g=>g.x===G.x&&g.z===G.z)),'seven shared finish gates for '+goals.reduce((n,G)=>n+G.gates.length,0)+' runs');
 const before=[sel,mode],best={...BEST},rec={...records};
 for(const G of goals)for(const g of G.gates){const p=g.p,a=p._aim,run=(fn)=>{for(let d=-24;d<=8&&!fn(d);d+=1.5);};
  const at=d=>{P.prevX=P.p.x;P.prevZ=P.p.z;P.p.set(a.x+g.dx*d,hAt(a.x+g.dx*d,a.z+g.dz*d),a.z+g.dz*d)};
  // free timing
  clearRace();P.mode='ski';P.run={p,t:60};P.p.set(a.x-g.dx*25,0,a.z-g.dz*25);at(-24);let ok=false;run(d=>{at(d);if(P.run)P.run.t+=.01;checkGates();return ok=!P.run});if(!ok&&p.k!==3)bad.push(p.name+' time');
  // race
  mode=0;sel=order.indexOf(PISTES.indexOf(p));if(current()!==p){bad.push(p.name+' not selected');continue}go();waiting=false;P.mode='ski';at(-24);race.s=finS(p)-24;race.next=race.marks.length;done=false;run(d=>{at(d);if(race)raceStep(.02);return done});if(!done)bad.push(p.name+' race');
  for(const m of race?.marks||[])if(m.s>finS(p)-20)bad.push(p.name+' mark');leaveFinish();clearRace()}
 test(!bad.length,'all runs of a shared gate finish there '+bad);
 [sel,mode]=before;Object.assign(BEST,best);for(const k in BEST)if(!(k in best))delete BEST[k];for(const k in records)if(!(k in rec))delete records[k];Object.assign(records,rec);paused=false;done=false;P.run=null;teleport(0,600)
}
{ // Hitboxes (since 1.8.62, hitbox.js): what is on the feet is solid too, knocks far out turn the rider, friends are solid.
 if(race)clearRace();waiting=done=paused=false;const chat=chatLine;chatLine=()=>{};for(const [id,p] of [...peers])removePeer(id,p);
 let X=0,Z=0;out:for(X=-900;X<900;X+=7)for(Z=-900;Z<1000;Z+=7)if(!solidNear(X,Z,18)&&normalAt(X,Z,new V3()).y>.99&&hAt(X,Z)===gridH(X,Z))break out;
 const run=(t,f)=>{for(let i=0;i<t*60;i++){simulate(1/60);f&&f()}},go=(x,z,yaw,v,board=0)=>{applyGear({...gear,board});teleport(x,z,yaw);waiting=false;P.v.set(Math.sin(yaw)*v,0,Math.cos(yaw)*v)};
 // A wall: nothing of the rider ends up inside it, with any equipment, and a hard hit is a fall.
 const wall=addRect(X,Z,9,.5,0,hAt(X,Z)+4,.05),deep=()=>Math.max(...Hitbox.parts.map(q=>q[2]-colDist(wall,P.p.x+q[0],P.p.z+q[1])[0]));
 for(const b of [0,1,2,3]){let m=0;go(X,Z-6,0,4,b);run(2.5,()=>m=Math.max(m,deep()));const near=wall.z-.5-P.p.z;test(m<.02&&P.mode==='ski'&&near<8,'stops at a wall '+b+', '+m.toFixed(3)+' m inside');if(b<3)test(near>[.93,.75,1.44][b],'the tips stop at the wall '+b+', middle '+near.toFixed(2)+' m away')}
 go(X,Z-6,0,14);let fell=false;run(1,()=>fell=fell||P.mode==='crash');test(fell,'a wall at 50 km/h is a fall');
 go(X-6,Z-3.2,1.25,16);fell=false;run(1.1,()=>fell=fell||P.mode==='crash');test(!fell&&P.v.length()>7&&P.p.z<Z-.4,'glances off a wall and keeps '+(P.v.length()*3.6).toFixed(0)+' km/h');remCol(wall);
 // A post beside the middle turns the skis, the middle of it stops the rider.
 const post=addCol(X,Z,.4,hAt(X,Z)+9);go(X-.55,Z-6,0,14);const y0=P.yaw;fell=false;run(.7,()=>fell=fell||P.mode==='crash');test(!fell&&P.p.z>Z,'a post brushed at the side only turns the rider '+((P.yaw-y0)*57.3).toFixed(0)+'°');
 go(X,Z-6,0,14);fell=false;run(.7,()=>fell=fell||P.mode==='crash');test(fell,'a post in the middle is a fall');remCol(post);
 // Boxes and rails from the side: nobody gets through, from the ramp they still work.
 const bad=[];let tried=0;for(const r of RAILS){const a=Math.atan2(r.dir.x,r.dir.z)+PI/2,x=r.mid.x-Math.sin(a)*4,z=r.mid.z-Math.cos(a)*4;if(solidNear(x,z,2))continue;tried++;go(x,z,a,5);let m=-9;run(1.2,()=>m=Math.max(m,(P.p.x-r.mid.x)*Math.sin(a)+(P.p.z-r.mid.z)*Math.cos(a)));if(m>.1&&P.mode!=='grind')bad.push(r.kind+' '+[r.mid.x|0,r.mid.z|0])}
 test(tried>(ZT?3:12)&&!bad.length,'boxes and rails are solid from the side, '+tried+' tried '+bad);
 const r=RAILS.find(r=>r.kind==='box'),ry=Math.atan2(r.dir.x,r.dir.z);go(r.a.x-r.dir.x*7,r.a.z-r.dir.z*7,ry,8);let slid=false;run(1.6,()=>slid=slid||P.mode==='grind');test(slid,'a box still slides from its ramp');
 // Friends. fz: metres ahead, fv: their speed towards me.
 let clock=performance.now(),no=0;const meet=(v,fv,{b=0,fb=0,state=0,off=0,fz=6,rest=true,t=2}={})=>{
  for(const [id,p] of [...peers])removePeer(id,p);go(X,Z,0,0,b);const id='solid'+(++no),s=packet().slice();s[0]=X+off;s[1]=hAt(X+off,Z+fz);s[2]=Z+fz;s[3]=s[4]=s[5]=0;s[6]=PI;s[10]=fb;s[11]=state;s[14]=1;
  const send=(z,v)=>{const q=peers.get(id),a=q.s.slice();a[2]=z;a[1]=hAt(a[0],z);a[5]=-v;q.s=a;q.buf=[{t:clock-400,s:a}];q.at=clock;q.expiry=clock+1e4;return q};
  acceptPeer(id,{s,n:'Solid',t:clock,u:id},clock,'9:'+id);let z=Z+fz,min=9,hidden=false,side=0,fell=false;const frame=v=>{clock+=1000/60;z-=v/60;const q=send(z,v);liveFrame(clock,1/60);simulate(1/60);return q};
  if(rest){for(let i=0;i<40;i++){P.p.set(X,hAt(X,Z),Z);P.v.set(0,0,0);frame(0)}time+=9}
  P.p.set(X,hAt(X,Z),Z);P.yaw=0;P.v.set(0,0,v);for(let i=0;i<t*60;i++){const q=frame(fv),d=Math.hypot(P.p.x-q.pos.x,P.p.z-q.pos.z);min=Math.min(min,d);if(d<2.5&&!q.model?.root.visible)hidden=true;side=Math.max(side,Math.abs(P.p.x-X));fell=fell||P.mode==='crash'}
  return {min,hidden,side,fell,v:P.v.length()*3.6}};
 let m=meet(4.2,0);test(!m.fell&&m.min>1.7&&!m.hidden,'stops at a friend and still sees them, '+m.min.toFixed(2)+' m');
 acceptPeer('markup',{s:packet(),n:'<b>Solid',t:clock,u:'markup'},clock,'9:markup');test(!peers.has('markup'),'names with markup never arrive');
 m=meet(14,0);test(m.fell&&m.min>.55,'riding into a friend at 50 km/h is a fall');
 m=meet(0,6);test(!m.fell&&m.min>.55,'a slow friend only pushes, '+m.min.toFixed(2)+' m');
 m=meet(0,14);test(m.fell,'a fast friend knocks me over');
 m=meet(0,14,{rest:false});test(!m.fell,'but not right after the start');
 m=meet(13,0,{off:.5,t:1});test(!m.fell&&m.min>.55&&m.side>.05&&m.v>25,'shoulder to shoulder both ride on '+m.v.toFixed(0)+' km/h');
 m=meet(13,0,{off:1.05,t:1});test(!m.fell&&m.v>25,'one metre is enough to pass, '+m.side.toFixed(2)+' m aside, '+m.v.toFixed(0)+' km/h');
 for(const state of [3,6,7]){m=meet(10,0,{state,t:1});test(!m.fell&&m.min<.5,'friends in a lift are not in the way '+state)}
 m=meet(0,0,{rest:false,fz:0});test(!m.fell&&m.side>.4&&m.v<4,'two riders on one spot move apart gently');
 m=meet(0,7,{fb:2});test(m.fell,'a snowmobile weighs more');m=meet(7,0,{b:2,t:1});test(!m.fell,'and its rider hardly feels it');
 for(const [id,p] of [...peers])removePeer(id,p);chatLine=chat;applyGear({...gear,board:0});teleport(X,Z)
}
})()
