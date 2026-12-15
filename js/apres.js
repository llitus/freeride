// Freeride · Everything that brings the Gipfelstube to life: the band (synthesised, own tune), innkeeper,
// regulars, fireplace, disco ball, darts board and the smoking chimney. js/lodge.js places and drives it.
const Apres=(()=>{
 // ---------- Music: a little polka, 128 beats per minute, scheduled a moment ahead ----------
 const BPM=128,eighth=30/BPM;
 const hz=m=>440*2**((m-69)/12);
 // One entry per bar: bass note, then the chord above it.
 const G1=[43,[59,62,67]],C1=[48,[60,64,67]],D1=[50,[60,62,66]];
 const partA=[G1,G1,D1,D1,D1,D1,G1,G1],partB=[C1,C1,G1,G1,D1,D1,G1,G1];
 const tuneA=[74,79,83,79, 81,83,79,0, 78,81,84,81, 83,81,78,0, 74,78,81,84, 86,84,81,78, 79,83,86,83, 79,0,79,0];
 const tuneB=[76,79,84,79, 88,84,79,76, 74,79,83,86, 83,79,74,0, 78,81,84,86, 84,81,78,74, 79,78,79,83, 79,0,74,0];
 const bars=[...partA,...partA,...partB,...partA],tune=[...tuneA,...tuneA,...tuneB,...tuneA],LEN8=bars.length*4;
 let bus=null,tone=null,hiss=null,next=0,step=0,started8=0;
 function note(f,t,dur,type,vol,cut=0){
  const c=AC.ctx,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  if(cut){const l=c.createBiquadFilter();l.type='lowpass';l.frequency.value=cut;o.connect(l);l.connect(g)}else o.connect(g);
  g.connect(tone);o.start(t);o.stop(t+dur+.03)
 }
 function tick8(t,vol,f,dur){
  const c=AC.ctx,s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain();
  s.buffer=hiss;l.type='bandpass';l.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  s.connect(l);l.connect(g);g.connect(tone);s.start(t,Math.random()*.5);s.stop(t+dur+.02)
 }
 function play(i,t){
  const bar=i>>2,k=i&3,[bass,chord]=bars[bar],verse=Math.floor(started8/LEN8)%2;
  if(k===0)note(hz(bass-12),t,eighth*1.5,'triangle',.5,500);
  if(k===2)note(hz(bass-5-(bass>47?0:-0)),t,eighth*1.4,'triangle',.42,500);
  if(k&1){for(const n of chord)note(hz(n),t,eighth*.72,'sawtooth',.052,1900);tick8(t,.12,5200,.07)}
  else tick8(t,.1,170,.12);
  const m=tune[i];
  if(m){
   const hold=tune[(i+1)%LEN8]?1:1.9;
   note(hz(m),t,eighth*hold,'square',.05,2600);note(hz(m)*1.004,t,eighth*hold,'sawtooth',.045,2600);
   if(verse)note(hz(m-12),t,eighth*hold,'triangle',.09)
  }
  started8++
 }
 // Full band inside, a muffled thump through the walls outside.
 function audio(){
  const c=AC.ctx;if(!c)return;
  const inn=Lodge.inside(),d=inn?0:Math.hypot(P.p.x-16,P.p.z-983),quiet=!started||paused||naming||document.hidden;
  const vol=quiet?0:inn?.62:d<80?.5*(1-d/80)**2:0;
  if(!bus){
   if(!vol)return;
   bus=c.createGain();bus.gain.value=0;tone=c.createBiquadFilter();tone.type='lowpass';tone.frequency.value=400;
   tone.connect(bus);bus.connect(AC.master);
   hiss=c.createBuffer(1,c.sampleRate,c.sampleRate);const a=hiss.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  const t=c.currentTime;
  bus.gain.setTargetAtTime(vol,t,.22);tone.frequency.setTargetAtTime(inn?9000:360,t,.15);
  if(!vol){next=0;return}
  if(next<t)next=t+.06;
  while(next<t+.4){play(step,next);next+=eighth;step=(step+1)%LEN8}
 }
 // Beats since the song began. Dancers follow the band when it can be heard.
 const beat=()=>AC.ctx&&next?(started8-(next-AC.ctx.currentTime)/eighth)/2:time*BPM/60;
 function ping(list,vol=.16){
  const c=AC.ctx;if(!c||!AC.master)return;const t=c.currentTime;
  for(const [f,at,dur,type] of list){
   const o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.value=f;
   g.gain.setValueAtTime(0,t+at);g.gain.linearRampToValueAtTime(vol,t+at+.006);g.gain.exponentialRampToValueAtTime(.0008,t+at+dur);
   o.connect(g);g.connect(AC.master);o.start(t+at);o.stop(t+at+dur+.03)
  }
 }
 const clink=()=>ping([[2350,0,.5],[3620,.01,.4],[5230,.015,.25]],.11);
 const thud=()=>ping([[190,0,.09,'triangle'],[95,0,.12,'triangle']],.4);
 const hic=()=>ping([[420,0,.07,'triangle'],[640,.06,.09,'triangle']],.2);
 const fanfare=()=>ping([[523,0,.18,'square'],[659,.13,.18,'square'],[784,.26,.18,'square'],[1047,.39,.6,'square']],.07);

 // ---------- People: simple figures with separate torso, head and arms ----------
 const bodyMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
 const BX=new T.BoxGeometry(),CY=new T.CylinderGeometry(1,1,1,14),SP=new T.SphereGeometry(1,14,10);
 const solid=list=>{const m=new T.Mesh(mergeGeos(list),bodyMat);m.castShadow=m.receiveShadow=true;return m};
 function mug(kind='beer'){
  const cocoa=kind==='cocoa',g=solid([
   [CY,cocoa?'#b8362c':'#e3921d',M4(0,.11,0,.062,.21,.062)],
   [CY,cocoa?'#fff6ea':'#fff4da',M4(0,.225,0,.066,.04,.066)],
   [new T.TorusGeometry(.055,.012,6,14),cocoa?'#b8362c':'#e8dfc3',M4(.078,.115,0)]]);
  g.castShadow=false;return g
 }
 function person(o){
  const g=new T.Group(),torso=new T.Group(),head=new T.Group(),arms=[],skin=o.skin||'#e0a582',hip=o.sit?.9:.92;
  const legs=[];
  for(const s of [-1,1]){
   if(o.sit){
    legs.push([CY,o.pants,M4(s*.1,hip-.03,.2,.085,.44,.08,0,PI/2)],[CY,o.socks||o.pants,M4(s*.1,hip-.26,.4,.062,.46,.062)]);
    legs.push([BX,'#3c2618',M4(s*.1,hip-.5,.45,.11,.09,.26)])
   }else{
    legs.push([CY,o.pants,M4(s*.1,.5,0,.088,.82,.088)],[BX,'#2f1f16',M4(s*.1,.05,.04,.12,.1,.28)])
   }
  }
  g.add(solid(legs));
  const belly=o.belly||0,t=[
   [new T.CylinderGeometry(.215,.175+belly*.4,.5,14),o.shirt,M4(0,.25,0,1,1,.68)],
   [SP,o.shirt,M4(0,.47,0,.225,.1,.14)],[CY,skin,M4(0,.57,0,.055,.12,.055)],
   [CY,'#33221a',M4(0,.02,0,.18+belly*.35,.05,.13+belly*.4)]];
  if(belly)t.push([SP,o.shirt,M4(0,.17,.05+belly*.2,.185+belly*.3,.2,.12+belly*.5)]);
  if(o.vest)for(const s of [-1,1])t.push([BX,o.vest,M4(s*.125,.27,.112+belly*.28,.125,.44,.07+belly*.5)],[BX,o.vest,M4(s*.1,.3,-.105,.2,.42,.1)]);
  if(o.braces){
   for(const s of [-1,1])t.push([BX,o.braces,M4(s*.1,.27,.15+belly*.42,.038,.5,.02,0,-.1)]);
   t.push([BX,o.braces,M4(0,.33,.17+belly*.4,.2,.045,.02)])
  }
  if(o.apron)t.push([BX,o.apron,M4(0,-.1,.15+belly*.5,.36,.48,.025)]);
  if(o.scarf)t.push([new T.TorusGeometry(.085,.035,8,16),o.scarf,M4(0,.55,.01,1,1,1,0,PI/2)],[BX,o.scarf,M4(.06,.4,.17,.07,.27,.03)]);
  torso.position.y=hip;torso.add(solid(t));
  const f=[[SP,skin,M4(0,.12,0,.105,.13,.115)],[SP,o.nose||'#d58b6c',M4(0,.11,.118,.026,.028,.028)],
   [SP,'#20242b',M4(-.04,.145,.1,.013,.017,.011)],[SP,'#20242b',M4(.04,.145,.1,.013,.017,.011)],
   [BX,o.hair,M4(-.04,.178,.103,.042,.011,.014,0,0,.12)],[BX,o.hair,M4(.04,.178,.103,.042,.011,.014,0,0,-.12)],
   [SP,skin,M4(-.106,.12,0,.018,.035,.025)],[SP,skin,M4(.106,.12,0,.018,.035,.025)],
   [SP,o.hair,M4(0,.15,-.025,.112,.125,.112)]];
  if(o.beard)f.push([SP,o.hair,M4(0,.03,.05,.092,.1,.082)]);
  if(o.tache)for(const s of [-1,1])f.push([SP,o.hair,M4(s*.037,.077,.116,.044,.017,.018,0,0,-s*.35)]);
  else f.push([BX,'#a14f41',M4(0,.058,o.beard?.128:.108,.045,.01,.01)]);
  if(o.braids)for(const s of [-1,1])for(let j=0;j<4;j++)f.push([SP,o.hair,M4(s*.112,.04-j*.055,.02,.026,.034,.026)]);
  if(o.hat==='tyrol')f.push([CY,o.hatCol,M4(0,.205,0,.172,.018,.172)],[new T.CylinderGeometry(.078,.118,.12,16),o.hatCol,M4(0,.265,0)],
   [new T.CylinderGeometry(.12,.122,.026,16),'#d8b25a',M4(0,.222,0)],[SP,'#f6efdc',M4(-.112,.3,-.02,.018,.085,.03,0,-.3,.25)]);
  if(o.hat==='beanie')f.push([new T.SphereGeometry(1,16,8,0,TAU,0,PI/2),o.hatCol,M4(0,.155,0,.125,.155,.13)],[CY,'#f4ead2',M4(0,.165,0,.13,.04,.134)],[SP,'#f4ead2',M4(0,.32,0,.04,.04,.04)]);
  head.position.y=.6;head.add(solid(f));torso.add(head);
  for(const s of [-1,1]){
   const up=new T.Group(),fore=new T.Group();
   up.position.set(s*.235,.46,0);fore.position.y=-.27;
   up.add(solid([[SP,o.shirt,M4(0,0,0,.07,.07,.07)],[CY,o.shirt,M4(0,-.135,0,.056,.27,.056)]]));
   fore.add(solid([[CY,o.sleeves?o.shirt:skin,M4(0,-.12,0,.044,.24,.044)],[SP,o.shirt,M4(0,0,0,.054,.054,.054)],[SP,skin,M4(0,-.265,.01,.048,.058,.04)]]));
   up.add(fore);torso.add(up);arms.push({up,fore})
  }
  g.add(torso);return {g,torso,head,arms,hip}
 }
 const host=()=>person({shirt:'#f1ead9',vest:'#2d5440',pants:'#3f3027',apron:'#e6ddc8',hair:'#8d8378',beard:1,tache:1,belly:.12,hat:'tyrol',hatCol:'#37594a',nose:'#d4745a'});
 const guests=()=>[
  person({sit:1,shirt:'#b9483b',braces:'#3a2b23',pants:'#5b4630',socks:'#e9dfc7',hair:'#5a3a24',tache:1,hat:'tyrol',hatCol:'#5b4a32',belly:.06}),
  person({sit:1,shirt:'#2f6d92',sleeves:1,scarf:'#f2c14e',pants:'#27324a',hair:'#d9a441',braids:1,hat:'beanie',hatCol:'#c94f7c',skin:'#eab695'}),
  person({sit:1,shirt:'#4c8f6a',sleeves:1,pants:'#33302f',hair:'#2a211d',beard:1,hat:'beanie',hatCol:'#e07b39',skin:'#a96f4d',nose:'#9a5f40'})];

 // ---------- Fireplace ----------
 function fireplace(x,z){
  const g=new T.Group(),stones=[],shade=['#776a60','#8a7a6c','#66594f','#94867a'];
  for(let r=0;r<13;r++)for(let j=0;j<5;j++){
   const y=.2+r*.4,w=r>4?.36:.46,a=(j-2)*w+(r%2?.07:-.07);
   if(r<4&&Math.abs(j-2)<2&&y<1.3)continue;
   stones.push([BX,shade[(r*3+j*5)%4],M4(0,y,a,.86-(r>4?.22:0)+(r+j)%3*.03,.385,w*.97)])
  }
  stones.push([BX,'#150f0d',M4(-.3,.75,0,.1,1.4,1.5)],[BX,'#4a4039',M4(.14,.06,0,1.25,.14,2.5)],[BX,'#633421',M4(.06,1.83,0,1.02,.16,2.6)]);
  for(const [a,b,r] of [[-.22,.22,.5],[.2,.2,-.45],[0,.34,.1]])stones.push([CY,'#53321f',M4(.06,b,a*.4,.075,.95,.075,r,PI/2)]);
  const base=solid(stones);base.castShadow=false;g.add(base);
  const flames=[];
  for(let i=0;i<9;i++){
   const m=new T.Mesh(new T.ConeGeometry(.13-.008*i,.62,9).translate(0,.31,0),new T.MeshBasicMaterial({color:lin(['#ff5a14','#ff8a1c','#ffd257'][i%3]),transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
   m.position.set(.08+.05*Math.sin(i*2.4),.28,(i-4)*.115);flames.push(m);g.add(m)
  }
  const sparks=[];
  for(let i=0;i<10;i++){const m=new T.Mesh(SP,flames[2].material);m.scale.setScalar(.011);sparks.push(m);g.add(m)}
  const glow=new T.PointLight(0xff7a2c,2.4,6.2,2);glow.position.set(.95,.95,0);g.add(glow);
  g.position.set(x,0,z);
  return {g,frame(t){
   flames.forEach((m,i)=>{const n=.72+.3*Math.sin(t*(7+i*1.3)+i*1.9)+.16*Math.sin(t*17+i*4);m.scale.set(.85+.2*Math.sin(t*9+i),Math.max(.3,n*(1.12-Math.abs(i-4)*.13)),1);m.rotation.x=.16*Math.sin(t*5+i*2)});
   sparks.forEach((m,i)=>{const u=(t*(.35+i*.03)+i*.37)%1;m.position.set(.16+.06*Math.sin(t*3+i),.45+u*.9,Math.sin(i*5.1+u*3)*.34);m.visible=u<.85});
   glow.intensity=2.2+.5*Math.sin(t*11)+.35*Math.sin(t*23.7)
  }}
 }

 // ---------- Darts ----------
 const RING=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],R=.42;
 // u to the right, v up, both in metres from the centre. Rings are a little wider than on a real board.
 function score(u,v){
  const r=Math.hypot(u,v)/R;
  if(r<.065)return {p:50,t:'BULLSEYE'};if(r<.145)return {p:25,t:'25'};if(r>1)return {p:0,t:'—'};
  const n=RING[Math.round(((Math.atan2(u,v)+TAU)%TAU)/(TAU/20))%20];
  return r>.9?{p:2*n,t:'D'+n}:r>.55&&r<.66?{p:3*n,t:'T'+n}:{p:n,t:String(n)}
 }
 function board(x,y,z){
  const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d'),S=512/(2*R*1.28),pie=(r0,r1,i,col)=>{
   const a=(i-.5)*TAU/20-PI/2;q.beginPath();q.arc(256,256,r1*R*S,a,a+TAU/20);q.arc(256,256,r0*R*S,a+TAU/20,a,true);q.closePath();q.fillStyle=col;q.fill()};
  q.fillStyle='#121212';q.beginPath();q.arc(256,256,254,0,TAU);q.fill();
  for(let i=0;i<20;i++){
   const d=i%2;pie(0,1,i,d?'#efe2c0':'#1b1a19');pie(.55,.66,i,d?'#1f8a4c':'#c8322b');pie(.9,1,i,d?'#1f8a4c':'#c8322b');
   const a=i*TAU/20;q.fillStyle='#f4f0e2';q.font='bold 34px "Barlow Condensed",Arial,sans-serif';q.textAlign='center';q.textBaseline='middle';
   q.fillText(RING[i],256+Math.sin(a)*R*1.14*S,256-Math.cos(a)*R*1.14*S)
  }
  for(const [r,col] of [[.145,'#1f8a4c'],[.065,'#c8322b']]){q.fillStyle=col;q.beginPath();q.arc(256,256,r*R*S,0,TAU);q.fill()}
  q.strokeStyle='#c9ccd0';q.lineWidth=1.5;for(const r of [.065,.145,.55,.66,.9,1]){q.beginPath();q.arc(256,256,r*R*S,0,TAU);q.stroke()}
  const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;
  const g=new T.Group(),face=new T.Mesh(new T.CircleGeometry(R*1.28,48),new T.MeshStandardMaterial({map:tx,roughness:.85,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.28}));
  face.rotation.y=-PI/2;face.position.x=-.07;
  g.add(solid([[BX,'#4b2a1c',M4(.02,0,0,.1,1.5,1.5)],[BX,'#8a5330',M4(-.02,.78,0,.16,.09,1.66)],[BX,'#8a5330',M4(-.02,-.78,0,.16,.09,1.66)],[BX,'#8a5330',M4(-.02,0,.79,.16,1.6,.09)],[BX,'#8a5330',M4(-.02,0,-.79,.16,1.6,.09)]]),face);
  const aim=new T.Mesh(new T.RingGeometry(.026,.036,28),new T.MeshBasicMaterial({color:0xffe14a,depthTest:false,transparent:true,toneMapped:false,side:T.DoubleSide}));
  const dot=new T.Mesh(new T.CircleGeometry(.007,12),aim.material);aim.add(dot);aim.rotation.y=-PI/2;aim.renderOrder=9;dot.renderOrder=9;aim.visible=false;g.add(aim);
  const darts=[0,1,2].map(i=>{const m=solid([[new T.ConeGeometry(.006,.05,8),'#d8dde2',M4(.025,0,0,1,1,1,0,0,-PI/2)],[CY,'#c39a3e',M4(-.045,0,0,.0095,.09,.0095,0,0,PI/2)],[CY,'#20242b',M4(-.12,0,0,.005,.07,.005,0,0,PI/2)],[BX,['#ff5238','#39b6e8','#ffd23c'][i],M4(-.165,0,0,.06,.052,.003)],[BX,['#ff5238','#39b6e8','#ffd23c'][i],M4(-.165,0,0,.06,.003,.052)]]);m.visible=false;g.add(m);return m});
  g.position.set(x,y,z);return {g,aim,darts}
 }

 // ---------- Disco: a mirror ball, two coloured lights and dots that wander over the floor ----------
 function disco(){
  const g=new T.Group(),geo=new T.IcosahedronGeometry(.3,3),n=geo.attributes.position.count,col=new Float32Array(n*3);
  for(let i=0;i<n;i+=3){const v=.25+.75*Math.abs(Math.sin(i*12.9898)*43758.5453%1);for(let k=0;k<9;k++)col[i*3+k]=v}
  geo.setAttribute('color',new T.BufferAttribute(col,3));
  const ball=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}));ball.position.set(0,4.1,1.2);
  const rod=solid([[CY,'#22262c',M4(0,4.95,1.2,.015,1.2,.015)]]);
  const dots=new T.InstancedMesh(new T.CircleGeometry(.13,14).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),54);
  dots.frustumCulled=false;
  const cols=['#ff3f7f','#3fd8ff','#ffe14a','#7dff6b','#b26bff'].map(lin),m=new T.Matrix4();
  for(let i=0;i<54;i++)dots.setColorAt(i,cols[i%5]);
  const a=new T.PointLight(0xff3f7f,0,9,2),b=new T.PointLight(0x3fd8ff,0,9,2);g.add(ball,rod,dots,a,b);
  let w=0;
  return {g,frame(dt,on){
   w=damp(w,on?1:0,3,dt);ball.rotation.y+=dt*(.25+1.3*w);dots.material.opacity=.55*w;dots.visible=w>.02;
   const t=beat();
   if(w>.02){
    for(let i=0;i<54;i++){const r=.7+4.7*((i*.7548)%1),an=i*2.39996+t*.16*(i%2?1:-1);const x=Math.cos(an)*r,z=1.2+Math.sin(an)*r*.62;m.makeTranslation(clamp(x,-6,6),.05,clamp(z,-2,4.6));dots.setMatrixAt(i,m)}
    dots.instanceMatrix.needsUpdate=true
   }
   const pulse=.65+.35*Math.cos(t*TAU);
   a.position.set(3*Math.sin(t*.5),2.8,1+1.6*Math.cos(t*.4));b.position.set(-3*Math.sin(t*.5),2.8,1-1.6*Math.cos(t*.4));
   a.intensity=2.6*w*pulse;b.intensity=2.6*w*pulse;a.color.copy(cols[(t>>2)%5]);b.color.copy(cols[((t>>2)+2)%5]);return w
  }}
 }

 // ---------- Chimney smoke outside ----------
 const puffs=[];let stack=null;
 function chimney(x,y,z){
  stack=new V3(x,y,z);
  const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,2,32,32,32);
  r.addColorStop(0,'rgba(255,255,255,.75)');r.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=r;q.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(c);
  for(let i=0;i<(MOBILE?7:12);i++){const s=new T.Sprite(new T.SpriteMaterial({map,color:0xdfe5ec,transparent:true,depthWrite:false,opacity:0}));s.position.copy(stack);puffs.push(s);scene.add(s)}
 }
 function smoke(){
  if(!stack)return;const near=cam.position.distanceToSquared(stack)<420*420,dark=TOD[tod].night>.5;
  puffs.forEach((s,i)=>{
   s.visible=near;if(!near)return;
   const u=(time*.11+i/puffs.length)%1;
   s.position.set(stack.x+u*u*5+Math.sin(time*.7+i*2)*.35*u,stack.y+u*9,stack.z+Math.cos(time*.5+i)*.5*u);
   s.scale.setScalar(.8+u*4.2);s.material.opacity=(dark?.22:.5)*Math.min(1,u*7)*(1-u)
  })
 }
 return {audio,beat,clink,thud,hic,fanfare,mug,host,guests,fireplace,board,score,disco,chimney,smoke,BOARD_R:R}
})();
