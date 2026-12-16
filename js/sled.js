// Freeride · Snowmobile: the third choice next to ski and snowboard (gear.board===2).
// Model under the rider's spinner (so it flips along in the air and is copied for other players),
// engine physics (called from stepSki), engine sound and a snow plume behind the track.
const SLED_VMAX=100/3.6,isSled=()=>gear.board===2;
const sledModel=(()=>{
 const g=new T.Group(),Y=-.95,M=(c,o={})=>new T.MeshStandardMaterial({color:lin(c),roughness:.4,metalness:.3,...o}),col=(i,d)=>palette[i]?palette[i][1]:d;
 const body=M(col(gear.base,'#ff4735'),{metalness:.55,roughness:.2}),trim=M(col(gear.trim,'#102741'),{metalness:.35,roughness:.3}),
  dark=M('#15171c',{roughness:.8,metalness:.1}),carbon=M('#262a31',{roughness:.3,metalness:.65}),steel=M('#d3dae2',{metalness:.95,roughness:.15}),
  seatM=M('#1b1c21',{roughness:.55,metalness:.05}),glass=M('#1d2a36',{transparent:true,opacity:.55,metalness:.9,roughness:.04}),
  lamp=new T.MeshBasicMaterial({color:0xeefcff,toneMapped:false}),red=new T.MeshBasicMaterial({color:0xff2333,toneMapped:false}),screen=new T.MeshBasicMaterial({color:0x37f2ff,toneMapped:false});
 const add=(geo,m,x,y,z,rx=0,ry=0,rz=0,sh=true)=>{const o=new T.Mesh(geo,m);o.position.set(x,Y+y,z);o.rotation.set(rx,ry,rz);o.castShadow=sh;g.add(o);return o};
 // Side profile in (z forward, y up), extruded across width w with rounded edges. [z,y] or [z,y,cz,cy] for a curve.
 const prof=(pts,w,bev=.05)=>{const s=new T.Shape();pts.forEach(([z,y,cz,cy],i)=>!i?s.moveTo(z,y):cz===undefined?s.lineTo(z,y):s.quadraticCurveTo(cz,cy,z,y));
  const d=Math.max(.005,w-2*bev),geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:10});geo.translate(0,0,-d/2);geo.rotateY(-PI/2);return geo};
 const capG=(r,l,_c,seg)=>{const p=[];for(let i=0;i<=6;i++){const a=-PI/2+i/6*PI/2;p.push(new T.Vector2(Math.cos(a)*r+1e-4,-l/2+Math.sin(a)*r))}for(let i=0;i<=6;i++){const a=i/6*PI/2;p.push(new T.Vector2(Math.cos(a)*r+1e-4,l/2+Math.sin(a)*r))}return new T.LatheGeometry(p,seg)};
 const bar=(a,b,r,m)=>{a=new V3(a[0],Y+a[1],a[2]);b=new V3(b[0],Y+b[1],b[2]);const c=new T.Mesh(new T.CylinderGeometry(r,r,a.distanceTo(b),8),m);
  c.position.copy(a).add(b).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new V3(0,1,0),b.sub(a).normalize());g.add(c);return c};
 // Hood: one smooth wedge in the base colour, racing stripes and side flash in the trim colour, carbon belly pan.
 add(prof([[.05,.42],[.05,.8],[.27,.93],[1.55,.52,.95,.97],[1.8,.34,1.78,.45],[1.62,.2,1.78,.2],[.3,.3]],.94,.07),body,0,0,0);
 add(prof([[.29,.95],[1.5,.6,.95,.985],[1.47,.565],[.29,.91,.93,.945]],.2,.015),trim,0,0,0);
 add(prof([[.07,.6],[1.58,.42,.9,.56],[1.64,.5],[1.0,.6,1.3,.56],[.1,.76]],.97,.01),trim,0,0,0);
 add(prof([[.1,.33],[1.6,.22],[1.5,.1],[.25,.17]],.8,.03),carbon,0,0,0);
 // Headlights like narrowed eyes, LED strip, intake.
 for(const s of[1,-1]){add(new T.BoxGeometry(.26,.07,.06),lamp,s*.22,.46,1.78,-.6,s*.3,s*-.15,false)}
 add(new T.BoxGeometry(.46,.03,.04),lamp,0,.3,1.83,-.5,0,0,false);add(new T.BoxGeometry(.4,.08,.05),dark,0,.24,1.72,-.3);
 // Smoked, swept windshield, gauge screen, handlebar with hand guards.
 {const s=new T.Shape();s.moveTo(-.38,0);s.lineTo(.38,0);s.quadraticCurveTo(.34,.3,.2,.45);s.lineTo(-.2,.45);s.quadraticCurveTo(-.34,.3,-.38,0);
  add(new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}),glass,0,.76,.86,-.62,0,0,false)}
 // Instrument on the hood. The handlebar (since 1.8.7) is a group of its own that turns on the steering column.
 add(new T.BoxGeometry(.27,.135,.05),dark,0,1.185,.66,.42);add(new T.PlaneGeometry(.245,.108),screen,0,1.1974,.6325,.42,PI,0,false);
 bar([0,.8,.72],[0,1.15,.67],.03,dark);bar([0,.7,.6],[0,.95,.44],.04,dark);
 const bars=new T.Group(),piv=new V3(0,.94,.44),bits=[],cyl=(a,b,r,c)=>{a=new V3(...a).sub(piv);b=new V3(...b).sub(piv);
  bits.push([new T.CylinderGeometry(r,r,a.distanceTo(b),10),c,new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new V3(0,1,0),b.sub(a).normalize()),new V3(1,1,1))])};
 cyl([-.3,1.13,.36],[.3,1.13,.36],.017,'#c9d0d8');cyl([.06,.92,.44],[.1,1.12,.365],.02,'#c9d0d8');cyl([-.06,.92,.44],[-.1,1.12,.365],.02,'#c9d0d8');
 bits.push([new T.BoxGeometry(.26,.055,.06),'#1b1e24',M4(0,1.13-piv.y,.36-piv.z)],[new T.BoxGeometry(.09,.06,.12),'#1b1e24',M4(0,.95-piv.y,.43-piv.z)]);
 for(const s of[1,-1]){cyl([s*.27,1.13,.36],[s*.45,1.13,.345],.024,'#14161a');cyl([s*.445,1.13,.345],[s*.46,1.13,.344],.03,'#c9d0d8');
  cyl([s*.24,1.13,.37],[s*.25,1.12,.43],.012,'#2a2e35');cyl([s*.25,1.12,.43],[s*.43,1.11,.425],.008,'#c9d0d8');// brake and throttle levers
  bits.push([new T.BoxGeometry(.045,.038,.045),'#15171c',M4(s*.235,1.135-piv.y,.35-piv.z)]);if(s<0)cyl([s*.235,1.15,.345],[s*.235,1.166,.34],.013,'#d62432')}
 bars.position.set(0,Y+piv.y,piv.z);const barMesh=new T.Mesh(mergeGeos(bits),new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.4}));barMesh.castShadow=true;bars.add(barMesh);
 // Hand guards: thin plates bent around the knuckles.
 for(const s of[1,-1]){const geo=new T.BoxGeometry(.25,.1,.012,10,4,1),p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x,y*(1-Math.max(0,-s*x)*2.2),p.getZ(i)-x*x*3.2-y*y*4)}geo.computeVertexNormals();
  const gd=new T.Mesh(geo,trim);gd.position.set(s*.36,1.145-piv.y,.475-piv.z);gd.castShadow=true;bars.add(gd)}
 g.add(bars);
 const skids=[];
 // Tunnel with kicked-up tail, seat, running boards, track with wheels and lugs.
 add(prof([[.1,.62],[-1.45,.62],[-1.75,.8],[-1.82,.74],[-1.56,.5],[.1,.42]],.72,.03),carbon,0,0,0);
 {const sg=capG(.2,.78,4,12);sg.rotateX(PI/2);sg.scale(1.22,.55,1);add(sg,seatM,0,.8,-.5);
  const pg=capG(.205,.78,4,12);pg.rotateX(PI/2);pg.scale(1.24,.12,1);add(pg,trim,0,.74,-.5)}
 for(const s of[1,-1]){add(new T.BoxGeometry(.22,.04,1.1),dark,s*.47,.47,-.2);add(new T.BoxGeometry(.04,.1,1.1),body,s*.58,.5,-.2);bar([s*.3,.5,.3],[s*.56,.52,.3],.02,steel)}
 {const tg=capG(.2,1.65,4,12);tg.rotateX(PI/2);tg.scale(1.45,1,1);add(tg,dark,0,.24,-.72)}
 for(const z of[.05,-.72,-1.5])for(const s of[1,-1])add(new T.CylinderGeometry(.13,.13,.06,14),steel,s*.31,.24,z,0,0,PI/2);
 const tracks=[],lug=new T.BoxGeometry(.265,.051,.041);
 for(let i=0;i<11;i++)for(const side of [-1,1])tracks.push([lug,'#25272a',M4(side*.135,Y+.035,-1.5+i*.152,1,1,1,side*.18)]);
 const tread=hardware(g,tracks);tread.castShadow=false;
 // Front skis with curled tips on A-arms and coil-over shocks in the trim colour.
 for(const s of[1,-1]){add(prof([[.5,.02],[1.72,.02],[2.04,.22,2.02,.02],[1.96,.24],[1.62,.07,1.88,.07],[.5,.07]],.17,.02),trim,s*.52,0,0);
  add(new T.BoxGeometry(.05,.07,1.3),steel,s*.52,.0,1.1);
  // Ski, keel and spindle turn together with the handlebar.
  {const sk=new T.Group();sk.position.set(s*.52,0,1.05);for(const m of g.children.slice(-2)){g.remove(m);m.position.x-=s*.52;m.position.z-=1.05;sk.add(m)}const sp=bar([s*.52,.07,1.05],[s*.52,.34,1.05],.035,steel);g.remove(sp);sp.position.x-=s*.52;sp.position.z-=1.05;sk.add(sp);g.add(sk);skids.push(sk)}
  bar([s*.28,.32,.85],[s*.52,.3,1.05],.025,steel);bar([s*.28,.3,1.2],[s*.52,.3,1.05],.025,steel);
  const piston=bar([s*.35,.7,.85],[s*.53,.3,1.02],.021,steel),wire=[];
  for(let i=0;i<=72;i++){
   const a=i/72*TAU*7;
   wire.push(new V3(.055*Math.sin(a),.365*(i/72-.5),.055*Math.cos(a)))
  }
  const spring=add(new T.TubeGeometry(new T.CatmullRomCurve3(wire),72,.009,6,false),trim,0,0,0);
  spring.position.copy(piston.position);spring.quaternion.copy(piston.quaternion);
  for(let i=0;i<6;i++)add(new T.BoxGeometry(.015,.092,.032),dark,s*.47,.697-i*.011,.52+i*.069,.5);
  for(let i=0;i<11;i++)add(new T.BoxGeometry(.143,.012,.022),carbon,s*.488,.494,-.687+i*.088,0,.25*s);
  for(const z of [.05,-.72,-1.5]){
   add(new T.CylinderGeometry(.098,.098,.018,14),dark,s*.348,.24,z,0,0,PI/2);
   add(new T.CylinderGeometry(.038,.038,.023,8),steel,s*.359,.24,z,0,0,PI/2)
  }
  bar([s*.43,.5,-.74],[s*.57,.53,-.69],.014,steel);
  bar([s*.42,.63,-.9],[s*.42,.53,-.74],.014,steel)
 }
 // Tail: red light bar, rear bumper, upswept exhausts with hot tips, snow flap.
 add(new T.BoxGeometry(.5,.05,.04),red,0,.78,-1.82,-.5,0,0,false);bar([-.38,.7,-1.86],[.38,.7,-1.86],.03,steel);
 for(const s of[1,-1]){bar([s*.22,.6,-1.45],[s*.26,.9,-1.82],.045,steel);add(new T.CylinderGeometry(.05,.05,.02,10),red,s*.26,.9,-1.82,-.9,0,0,false)}
 add(new T.BoxGeometry(.66,.3,.03),dark,0,.25,-1.62);add(new T.BoxGeometry(.5,.05,.035),trim,0,.3,-1.64);
 // Batch static parts by finish. The moving tread and the lamps stay independent.
 for(const finish of [steel,trim,body,carbon,dark,seatM,lamp,red]){
  const pieces=g.children.filter(m=>m.material===finish);
  if(pieces.length<2)continue;
  const parts=pieces.map(m=>{m.updateMatrix();g.remove(m);return [m.geometry,'#ffffff',m.matrix]});
  const geo=mergeGeos(parts);geo.deleteAttribute('color');
  const mesh=new T.Mesh(geo,finish);mesh.castShadow=pieces.some(m=>m.castShadow);g.add(mesh)
 }
 // Soft underglow in the trim colour.
 const cv=document.createElement('canvas');cv.width=cv.height=64;{const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64)}
 const glowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),color:lin(col(gear.trim,'#31e5e2')),transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 add(new T.PlaneGeometry(1.5,3.8),glowMat,0,.03,0,-PI/2,0,0,false);
 const glow=g.children[g.children.length-1];g.visible=false;spinner.add(g);return {g,body,trim,glowMat,tread,bars,skids,glow,screen}
})();
// Steering: handlebar and front skis follow the rider's steering input (1 = full left).
const STEERAX=new V3(0,.96,-.28).normalize(),steerQ=new T.Quaternion();
function sledTurn(bars,skids,steer){bars.quaternion.setFromAxisAngle(STEERAX,steer*.46);for(const s of skids)s.rotation.y=steer*.34}
// Where a hand holds the bar, in the rider's space. s: 1 left, -1 right.
function sledGrip(s,steer,out){return out.set(s*.362,.2,-.135).applyQuaternion(steerQ.setFromAxisAngle(STEERAX,steer*.46)).add(tmpA.set(0,.94,.44))}
// First person (since 1.8.7): the driver sees hood, windshield, skis, a working speedometer and both gloves on the handlebar.
const Cockpit=(()=>{
 let hold=null,arms,model,bars,skids,paint,tex,shown='',rel=0,clock=0,last=0;
 const EYE=[1.53,-.5],q=new T.Quaternion(),qz=new T.Quaternion(),v=new V3();
 function make(){
  hold=new T.Group();model=sledModel.g.clone(true);const same=(a,b,f)=>{f(a,b);a.children.forEach((c,i)=>same(c,b.children[i],f))};skids=[];
  const cv=document.createElement('canvas');cv.width=256;cv.height=112;paint=cv.getContext('2d');tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;
  same(sledModel.g,model,(a,b)=>{if(a===sledModel.bars)bars=b;if(sledModel.skids.includes(a))skids.push(b);if(a===sledModel.glow)b.visible=false;b.castShadow=false;b.frustumCulled=false;
   if(a.material===sledModel.screen)b.material=new T.MeshBasicMaterial({map:tex,toneMapped:false})});
  model.visible=true;model.rotation.y=PI;model.position.set(0,.95-EYE[0],EYE[1]);hold.add(model);nearScene.add(hold);
  // Forearms of their own: they run from the grip back to the elbow, whichever way the bar points.
  arms=povHands.map(h=>{const arm=new T.Group();nearScene.add(arm);
   closePart(arm,new T.CylinderGeometry(.064,.094,.95,20).rotateX(PI/2),'jacket',0,0,.63);closePart(arm,new T.CylinderGeometry(.07,.071,.035,20).rotateX(PI/2),'acc',0,0,.118);closePart(arm,new T.CylinderGeometry(.056,.06,.1,18).rotateX(PI/2),'gaiter',0,0,.06);
   return arm})
 }
 function dial(){
  const kmh=Math.round(P.v.length()*3.6),rev=clamp(.14+kmh/125+(P.sledThr||0)*.18,0,1),key=kmh+'|'+Math.round(rev*14);if(key===shown)return;shown=key;
  const c=paint;c.fillStyle='#06121b';c.fillRect(0,0,256,112);c.textAlign='right';c.textBaseline='alphabetic';c.fillStyle='#e9fbff';c.font='italic 800 74px Barlow Condensed, Arial Narrow, sans-serif';c.fillText(kmh,166,74);
  c.textAlign='left';c.fillStyle='#69d9ee';c.font='700 25px Barlow Condensed, Arial Narrow, sans-serif';c.fillText('km/h',176,72);
  for(let i=0;i<14;i++){c.fillStyle=i/14<rev?i>11?'#ff4b3e':i>8?'#ffc93c':'#37f2c8':'#17303d';c.fillRect(12+i*16.8,88,13,14)}
  tex.needsUpdate=true
 }
 // Called every frame in first person.
 function show(on){
  if(!on){if(hold?.visible){hold.visible=false;povHands.forEach((h,i)=>{arms[i].visible=false;for(let k=1;k<5;k++)h.hand.children[k].visible=true})}return}
  if(!hold)make();hold.visible=true;const dt=clamp(time-last,0,.1);last=time;
  const steer=AN.bar||0,sp=P.v.length(),fx=Math.sin(P.yaw),fz=Math.cos(P.yaw),ground=P.mode==='air'?0:Math.atan2(-(P.n.x*fx+P.n.z*fz),Math.max(.2,P.n.y))-(cs.pitch||0);
  rel=damp(rel,clamp(ground,-.2,.16),9,Math.max(.001,dt));clock+=dt*(14+sp*1.6);
  const shake=(.0012+.0035*Math.min(1,sp/26)*(P.mode==='air'?.2:1)+.004*P.road);
  hold.position.set(Math.sin(clock*1.3)*shake*.6-steer*.012,Math.sin(clock*2.1)*shake-AN.land*.05,0);
  hold.rotation.set(.13+rel,steer*-.02,-P.edge*.075,'YXZ');
  sledTurn(bars,skids,steer);hold.updateMatrixWorld(true);
  povHands.forEach((h,i)=>{// side 1 = right in view = the model's -x
   h.hand.visible=arms[i].visible=true;h.pole.visible=false;for(let k=1;k<5;k++)h.hand.children[k].visible=false;
   v.set(-h.side*.362,.19,-.085);bars.localToWorld(v);h.hand.position.copy(v);
   bars.getWorldQuaternion(q);h.hand.quaternion.copy(q).multiply(qz.setFromAxisAngle(UPV,PI)).multiply(qz.setFromAxisAngle(v.set(0,0,1),h.side*PI/2));
   arms[i].position.copy(h.hand.position);arms[i].position.y-=.012;arms[i].lookAt(h.side*.47,-.47,-.16)
  })
  dial()
 }
 return {show,get group(){return hold}}
})();

function animateTrack(tread,velocity,now){
 const dt=clamp((now-(tread.userData.last??now))*.001,0,.09);tread.userData.last=now;
 tread.position.z=(tread.position.z+.228-dt*velocity+4.56)%.152-.076
}
function showSled(){const on=isSled();sledModel.g.visible=on&&(P.mode!=='lift'||P.lift.kind==='tow');
 // Races and timed runs are for ski and snowboard only: getting on the sled or walking ends them without a time.
 if(noTimes()&&(race||P.run)){const was=!!race;P.run=null;if(race)clearRace();$("timer").style.display="none";if(typeof started!=="undefined"&&started)toast((was?'Race cancelled':'Timing cancelled')+(on?' · no times on the snowmobile':' · no times on foot'))}
 if(!on)return;
 if(sledModel.g.visible)sledTurn(sledModel.bars,sledModel.skids,AN.bar||0);
 if(sledModel.g.visible)animateTrack(sledModel.tread,P.mode==='ski'?P.v.length():0,performance.now());
 if(palette[gear.base])sledModel.body.color.set(lin(palette[gear.base][1]));if(palette[gear.trim]){const c=lin(palette[gear.trim][1]);sledModel.trim.color.set(c);sledModel.glowMat.color.set(c)}}
// Engine: full power to 100 km/h on the flat and downhill; uphill the reachable speed drops with the grade
// (about 75 km/h at 30 %, 55 km/h at 60 %). Without throttle the engine brakes gently.
function sledDrive(h,sp,fV,gt,vt,acc,thr){
 const up=Math.max(0,-gt.dot(fV))/G,vmax=SLED_VMAX*(1-clamp(up*.8,0,.5)),vtl=Math.max(.001,vt.length());
 if(thr)acc.addScaledVector(fV,(7+Math.max(0,-gt.dot(fV)))*clamp((vmax-sp)/4,0,1));else acc.addScaledVector(vt,-Math.min(1.1,vtl/h)/vtl);
 if(sp>SLED_VMAX)acc.addScaledVector(vt,-3*(sp-SLED_VMAX)/vtl);
 P.sledThr=thr?1:0
}
// Engine sound and snow plume.
let sledPlume=0,sledClock=0;
const _audioBase=audioUpdate;
audioUpdate=function(){_audioBase();sledEffects();const c=AC.ctx;if(!c)return;
 if(!AC.eng&&isSled()){const o=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=900;g.gain.value=0;
  o.connect(f);o2.connect(f);f.connect(g);g.connect(AC.master);o.start();o2.start();AC.eng={o,o2,f,g}}
 if(!AC.eng)return;const e=AC.eng,t=c.currentTime,sp=P.v.length(),on=isSled()&&!Lodge.inside()&&started&&!picker&&!paused&&P.mode!=='lift',thr=P.sledThr||0;
 const rpm=48+sp*3.1+thr*22+(P.mode==='air'?thr*40:0);
 e.o.frequency.setTargetAtTime(rpm,t,.08);e.o2.frequency.setTargetAtTime(rpm*.5,t,.08);e.f.frequency.setTargetAtTime(500+thr*900+sp*12,t,.1);
 e.g.gain.setTargetAtTime(on?.05+thr*.06:0,t,.12)};
function sledEffects(){const now=performance.now()/1000,dt=Math.min(.1,now-sledClock);sledClock=now;if(!isSled()||P.mode!=='ski'||!P.sledThr)return;const sp=P.v.length();if(sp<3)return;
 sledPlume+=dt;if(sledPlume<(MOBILE?.09:.045))return;sledPlume=0;
 const bx=P.p.x-Math.sin(P.yaw)*1.6,bz=P.p.z-Math.cos(P.yaw)*1.6;burst(MOBILE?1:2,new V3(bx,P.p.y,bz),new V3(-P.v.x*.6,2+sp*.08,-P.v.z*.6),1.2,.5)}

// Studio photo of the real snowmobile model in the chosen colors (gear picker, since 1.7.35). Cached per color pair.
const sledShots=new Map();
function sledShot(base,trim){
 const key=base+'/'+trim;if(sledShots.has(key))return sledShots.get(key);
 const g=sledModel.g,parent=g.parent,vis=g.visible,pos=g.position.clone(),rot=g.rotation.clone();
 const b0=sledModel.body.color.clone(),t0=sledModel.trim.color.clone(),gl0=sledModel.glowMat.color.clone();
 const W=1000,H=300,studio=new T.Scene(),camera=new T.PerspectiveCamera(24,W/H,.1,50);
 const keyL=new T.DirectionalLight(0xfff3e4,2.4),rim=new T.DirectionalLight(0xbfe6ff,2.2),fill=new T.HemisphereLight(0xf4f8ff,0x8aa0b8,1.25);
 keyL.position.set(4,6,5);rim.position.set(-5,3,-4);studio.add(keyL,rim,fill);
 const rt=new T.WebGLRenderTarget(W,H,{encoding:T.sRGBEncoding,samples:4}),px=new Uint8Array(W*H*4),old=renderer.getRenderTarget(),bg=renderer.getClearColor(new T.Color()),al=renderer.getClearAlpha();
 let url='';
 try{
  if(palette[base])sledModel.body.color.set(lin(palette[base][1]));
  if(palette[trim]){const c=lin(palette[trim][1]);sledModel.trim.color.set(c);sledModel.glowMat.color.set(c)}
  studio.add(g);g.visible=true;g.position.set(0,.95,0);g.rotation.set(0,-.95,0);
  camera.position.set(4.6,2.05,2.1);camera.lookAt(0,.42,0);
  renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(studio,camera);renderer.readRenderTargetPixels(rt,0,0,W,H,px);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),img=x.createImageData(W,H);
  for(let j=0;j<H;j++)img.data.set(px.subarray(j*W*4,(j+1)*W*4),(H-j-1)*W*4);x.putImageData(img,0,0);url=c.toDataURL('image/png')
 }catch(e){console.warn('sledShot',e)}
 finally{renderer.setRenderTarget(old);renderer.setClearColor(bg,al);rt.dispose();
  parent.add(g);g.visible=vis;g.position.copy(pos);g.rotation.copy(rot);sledModel.body.color.copy(b0);sledModel.trim.color.copy(t0);sledModel.glowMat.color.copy(gl0)}
 if(url){if(sledShots.size>=8)sledShots.delete(sledShots.keys().next().value);sledShots.set(key,url)}return url
}
