// Gipfelstube. The room has its own scene and camera. World coordinates remain near the
// village so the network, map and admin tools can keep using ordinary rider packets.
const Lodge=(()=>{
 const X=16,Z=988,front=Z-5,limit=10,seconds=75,BX=6.28,BZ=-2.95;
 // Prices are checked again on the server (ITEMS in cloudflare/worker.js).
 const MENU={beer:{price:10000},cocoa:{price:5000},round:{price:10000}};
 const tables=[[-4,1.35],[4,1.35]],chairs=[-3.1,-1.7,1.7,3.1];
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const room=new T.Scene(),eye=new T.PerspectiveCamera(54,1,.05,45);
 let floor=0,built=false,avatar=null,level=0,clock=0,busy=false,lastText='',lastStatus='';
 let keeper=null,polish=null,regulars=[],fire=null,darts=null,ball=null,mood=[],party=0,clockRoom=0,snap=true;
 let dancing=false,sip=0,roundT=0,serve=0,slide=null,drink='beer',game=null,hicT=8;
 const look=new V3();
 const inside=()=>P.mode==='walk';
 const atBar=()=>inside()&&Math.abs(P.p.x-X)<3.94&&P.p.z-Z<-.96;
 const sayIn=(en,de)=>LANG==='de'?de:en;
 function outside(){
  floor=hAt(X,front);let stackY=8;
  const g=vilBuild(X,Z,14,10,0,({box,win,lit,parts,h0,B,wall})=>{
   {const F=wall(0,5);for(const u of [-4.8,-1.6,1.6,4.8])F.window(u,h0+2.3,1.3,1.6,{frame:'#efe6d6',shut:'#2f5a4a'});F.window(0,h0+6,1.5,1.3,{frame:'#efe6d6'});F.box(0,h0+.5,.05,14.1,.2,.14,'#3f231c');F.box(0,h0+4.1,.05,14.1,.2,.14,'#3f231c')}
   const base=floor-vilGround(X,Z,14,10,0)[0];
   box(0,h0+2.34,0,14,4.7,10,'#683a26');
   for(let j=0;j<20;j++)box(0,h0+.12+j*.23,-5.015,14,.212,.08,j%3?'#8f5030':'#a05f39');
   for(const s of [-1,1]){
    for(const a of [1.4,6.65])box(s*a,h0+2.24,-5.15,.28,4.95,.36,'#3f231c');
    for(let i=0;i<3;i++){
     const a=s*(2.5+i*1.52);
     box(a,h0+1.6,-5.14,1.44,2.1,.16,'#41271c');win(a,h0+1.6,-5.25,1.24,1.86,.06);
     box(a,h0+1.6,-5.31,.08,1.91,.08,'#59321e');box(a,h0+1.85,-5.31,1.33,.08,.08,'#59321e')
    }
    box(s*4,h0+.56,-5.4,4.91,.14,.56,'#f4fcff');
    for(const z of [-3,0,3])win(s*7.04,h0+2,z,.09,1.9,1.7)
   }
   box(0,base+1.7,-5.32,2.6,3.55,.25,'#281c18');
   for(const s of [-1,1]){
    box(s*.58,base+1.52,-5.47,1.09,3.08,.14,'#905631');
    win(s*.58,base+2,-5.56,.84,1.55,.04);
    box(s*.16,base+1.1,-5.62,.08,.6,.1,'#ffb94b')
   }
   box(0,h0+4.4,-5.87,14.7,.26,2.3,'#4e2f26');box(0,h0+4.6,-5.88,14.9,.2,2.4,'#edf6ff');
   for(let j=0;j<39;j++)lit(j*.37-7,h0+4.15-.19*Math.abs(Math.sin(j*PI/13)),-6.98,.108,'#ffcb71');
   // Timber gable, snow cap, braces and a round loft window.
   const y=h0+4.72;
   vilRoof(parts,y,15.6,12,3.9,0,'#5d3324');
   for(const s of [-1,1]){
    const pitch=-s*Math.atan(.5);
    parts.push([B,'#edf5ff',M4(s*4,y+2,0,9.2,.31,12.46,0,0,pitch)]);
    parts.push([B,'#301e1a',M4(s*3.94,y+1.79,-6.11,8.94,.26,.23,0,0,pitch)]);
    parts.push([B,'#b57649',M4(s*3.1,y+.86,-6.07,3.13,.14,.12,0,0,pitch)]);
    for(let i=1;i<=9;i++)box(s*i*.68,y+(3.7-i*.34)*.5,-6.02,.051,3.7-i*.34,.065,'#41261e')
   }
   box(0,y+.15,-6.13,15.6,.24,.21,'#361c17');
   for(const s of [-1,1]){
    box(s*1.35,y+1.49,-6.1,.19,2.88,.21,'#2d1f1b');
    for(let j=0;j<3;j++)win(s*(.19+j*.39),y+1.45,-6.14,.32,1.34,.04);
    box(s*.58,y+1.48,-6.21,1.23,.085,.12,'#603319')
   }
   box(0,y+.69,-6.2,2.68,.14,.37,'#e5f3ff');
   for(const s of [-1,1]){
    for(let j=0;j<3;j++)box(s*4,h0-.21-j*.39,-5.34,5.25,.36,.25,j===2?'#61544d':'#79685d');
    box(s*1.41,base+1.73,-5.48,.21,3.73,.27,'#39271d');
    box(s*1.42,base+2.28,-5.87,.34,.62,.34,'#322822');
    for(let j=0;j<3;j++)lit(s*1.42,base+2.16+j*.13,-6.04,.18,'#ffb643')
   }
   box(4.6,h0+6.6,1.8,.92,3.3,.92,'#785851');box(4.6,h0+8.23,1.8,1.2,.19,1.2,'#e6f4ff'); stackY=h0+8.5;
   // The ski rack and door are both usable approach points.
   const rack=hAt(X+4,front-2)-floor+base;
   for(const x of [2.4,5.6])box(x,rack+.56,-7,.14,1.5,.15,'#2d2421');
   box(4,rack+1,-7,3.56,.13,.16,'#513021');
   for(let j=0;j<10;j++)box(2.62+j*.3,rack+.95,-7.12,.13,1.93+(j%3)*.06,.08,['#f66b31','#64baca','#f4e3ba','#272a43','#c83c34'][j>>1]);
  },8.7);
  const sign=vilSign('GIPFELSTUBE   /   APRÈS-SKI',10.6,1.24,'#163739','#ffdc90');
  sign.position.set(0,vilGround(X,Z,14,10,0)[1]-g.position.y+4.62,-5.55);
  sign.rotation.y=PI;g.add(sign);
  addRect(X+4,front-2,1.71,.19,0,floor+2,.12);
  Apres.chimney(X+4.6,g.position.y+stackY,Z+1.8)
 }
 function build(){
  if(built)return;
  room.background=lin('#241925');
  const solids=[],glow=[],B=new T.BoxGeometry(),C=new T.CylinderGeometry(1,1,1,24);
  const block=(x,y,z,w,h,d,color,angle=0)=>solids.push([B,color,M4(x,y,z,w,h,d,angle)]);
  const cylinder=(x,y,z,r,h,col)=>solids.push([C,col,M4(x,y,z,r,h,r)]);
  const light=(x,y,z,w,h,d,col)=>glow.push([B,col,M4(x,y,z,w,h,d)]);
  const sign=(t,x,y,z,w,h,bg,fg)=>{const a=vilSign(t,w,h,bg,fg);a.position.set(x,y,z);a.material.emissiveIntensity=.24;room.add(a)};
  const wood='#a05e38',oak='#633421',dark='#322220',metal='#232736',brass='#d5a25a',teal='#144442';
  // Staggered ash boards, panelled walls, rafters and a woven runner.
  for(let i=0;i<44;i++)for(let j=0;j<4;j++)block(-6.45+i*.3,-.08,-4.5+j*3+.73*(i%2),.297,.155,2.99,['#955b3b','#855136','#966141','#895434','#a46c48'][(i*3+j*7)%5]);
  for(let j=0;j<24;j++){
   const col=['#7b462e','#874d30','#80472b'][j%3],y=.12+.24*j;
   block(0,y,-5,13.4,.234,.16,col);
   for(const s of [-1,1])block(6.5*s,y,0,.2,.234,10,col)
  }
  block(0,5.56,0,13,.25,11,dark);
  for(const z of [-4.6,-1.8,1.2,4.4]){
   block(0,5.16,z,13,.54,.32,oak);
   for(const s of [-1,1])block(s*6.26,2.56,z,.37,5.2,.37,oak)
  }
  block(0,.01,1.55,2.4,.028,5.78,'#9b2930');
  for(const s of [-1,1])for(const x of [.96,1.08])block(x*s,.027,1.55,.048,.01,5.7,'#ebbb79');
  for(let i=0;i<13;i++)block(0,.031,-1+i*.42,.23,.012,.23,i%2?brass:'#e4c49c',PI/4);
  // Counter, foot rail, shelves and glassware.
  block(0,.52,-2.86,8,1.04,.92,teal);block(0,1.095,-2.86,8.34,.145,1.14,wood);
  block(0,1.01,-2.36,8.22,.065,.09,brass);
  for(let i=-16;i<=16;i++)block(i*.24,.54,-2.392,.041,.88,.04,'#246260');
  block(0,.2,-2.26,8,.055,.07,brass);
  for(const x of [-3.6,-1,1,3.6])block(x,.2,-2.33,.06,.06,.2,brass);
  block(0,1.87,-4.78,8.6,3.74,.35,dark);
  for(const x of [-4.26,-1.91,1.91,4.26])block(x,1.94,-4.53,.1,3.86,.52,wood);
  for(let i=0;i<4;i++){
   const y=1+i*.68;
   block(0,y,-4.43,8.65,.085,.54,wood);
   light(0,y-.06,-4.32,8.25,.04,.05,'#ffc471');
   for(let j=0;j<32;j++){
    const x=(j-15.5)*.258;
    if(Math.abs(x)<2&&i>0||j%9===1||((j+2)*7+i*19)%13<3)continue;
    const h=.24+((j*7+3*i)%4)*.038,col=['#39755d','#ad5426','#407282','#6e3920'][(j+i)%4];
    cylinder(x,y+.05+h/2,-4.43,.074,h,col);cylinder(x,y+.1+h,-4.43,.034,.14,col);
    cylinder(x,y+.16,-4.43,.076,.087,j%2?'#e7c791':'#eff3d6')
   }
  }
  sign('GIPFELSTUBE',0,2.65,-4.11,3.62,.7,'#123739','#ffe3aa');
  sign('APRÈS-SKI   /   '+(ZT?'Zirbental':'Rißer-Tal'),0,2,-4.11,3.59,.48,'#281d1b','#efca88');
  for(const x of [-.32,0,.32]){
   cylinder(x,1.39,-2.94,.04,.5,brass);block(x,1.55,-2.79,.084,.085,.36,brass);
   cylinder(x,1.68,-2.67,.042,.25,metal)
  }
  function mug(x,y,z){
   cylinder(x,y+.12,z,.086,.24,'#df8a1b');cylinder(x,y+.251,z,.091,.042,'#fff2d6');
   solids.push([new T.TorusGeometry(.065,.014,5,12),'#ddd4b0',M4(x+.085,y+.136,z)])
  }
  function stool(x,z){
   cylinder(x,.04,z,.25,.08,metal);cylinder(x,.38,z,.056,.7,metal);
   cylinder(x,.735,z,.279,.14,'#8e3020');cylinder(x,.67,z,.28,.037,brass)
  }
  for(const x of chairs){stool(x,-1.72);mug(x,1.168,-2.55)}
  for(const [x,z] of tables){
   cylinder(x,.49,z,.12,.98,dark);cylinder(x,.08,z,.4,.15,dark);cylinder(x,1,z,.82,.13,wood);
   cylinder(x,.93,z,.77,.04,brass);mug(x-.25,1.067,z);mug(x+.35,1.067,z-.2);
   for(const s of [-1,1])stool(x,z+s*1.06)
  }
  for(const s of [-1,1]){
   const x=s*5.34;
   // Twilight windows, muntins and upholstered wall benches.
   light(x,2.35,-4.88,1.66,2.8,.04,'#76a6cc');
   for(let j=0;j<6;j++){
    const tx=x-.57+j*.22,y=1.48+Math.cos(j*16.23+s*1.46)*.32;
    for(let n=0;n<4;n++)glow.push([new T.ConeGeometry(.205-n*.024,.51,7),j%2?'#173248':'#2f526e',M4(tx,y+n*.19,-4.8-.018*j)]);
   }
   for(let j=0;j<17;j++)light(x+.76*Math.sin(j*84+s),2.88+.67*Math.sin(j*35.4),-4.8,.028,.028,.025,'#ffffe9');
   for(const offset of [-.86,0,.86])block(x+offset,2.35,-4.72,.092,2.92,.1,oak);
   for(const y of [.95,2.27,3.74])block(x,y,-4.72,1.8,.096,.1,oak);
   block(5.85*s,.28,1.23,.86,.54,4.9,oak);block(5.79*s,.59,1.23,.9,.16,4.9,teal);
   for(let j=0;j<7;j++)block(6.09*s,1.05,-.86+j*.696,.24,.89,.67,teal)
  }
  for(const [x,z] of [[-2.85,-2.9],[0,-2.9],[2.85,-2.9],...tables]){
   const y=z>0?3.4:3.64;
   cylinder(x,(5.5+y)/2,z,.018,5.5-y,metal);
   solids.push([new T.CylinderGeometry(.13,.41,.38,24),teal,M4(x,y,z)]);
   cylinder(x,y-.19,z,.417,.027,brass);
   glow.push([new T.SphereGeometry(.148,12,8),'#ffe3a2',M4(x,y-.22,z)])
  }
  // Contact shading baked once, shared by mobile and desktop. No extra light passes.
  const geo=mergeGeos(solids),pos=geo.attributes.position,col=geo.attributes.color;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const ao=(.52+.48*sstep(0,1.7,y))*(1-.38*sstep(4.5,6.6,Math.abs(x)))*(1-.32*sstep(3.4,5,-z));
   col.setXYZ(i,col.getX(i)*ao,col.getY(i)*ao,col.getZ(i)*ao)
  }
  const furniture=new T.Mesh(geo,timberMat);furniture.receiveShadow=true;
  const shade=document.createElement('canvas');shade.width=shade.height=64;
  const ctx=shade.getContext('2d'),r=ctx.createRadialGradient(32,32,1,32,32,32);
  r.addColorStop(0,'rgba(22,9,7,.8)');r.addColorStop(1,'rgba(22,9,7,0)');ctx.fillStyle=r;ctx.fillRect(0,0,64,64);
  const patches=[],plane=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const patch=(x,z,w,d)=>patches.push(M4(x,.012,z,w,1,d));
  for(const [x,z] of tables){patch(x,z,3.8,3.4);for(const s of [-1,1])patch(x,z+s*1.06,1.23,1.25)}
  for(const x of chairs)patch(x,-1.72,1.24,1.23);
  patch(0,-2.62,13,2.9);
  const occlusion=new T.InstancedMesh(plane,new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}),patches.length);
  patches.forEach((m,i)=>occlusion.setMatrixAt(i,m));occlusion.frustumCulled=false;room.add(occlusion);
  const lamps=new T.Mesh(mergeGeos(glow),VIL.glow);
  const key=new T.DirectionalLight(0xffdeb8,.83);key.position.set(3,6,2);
  key.castShadow=!MOBILE;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:22});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.018;
  // A solid ceiling would occlude the light. Use ambient and local pools on the static scene.
  furniture.castShadow=false;
  room.add(furniture,lamps,key,new T.HemisphereLight(0xffe6c6,0xb99387,.62));
  const bulbs=[-2.7,2.7].map(x=>{const bulb=new T.PointLight(0xffad6b,3.2,5.7,2);bulb.position.set(x,3,-2.6);room.add(bulb);return bulb});
  const fill=new T.PointLight(0xffcc88,1.42,6,2);fill.position.set(0,3.3,1.7);room.add(fill);
  mood=[[key,.83],...bulbs.map(b=>[b,3.2]),[fill,1.42]];
  fire=Apres.fireplace(-6.12,-2.95);room.add(fire.g);
  darts=Apres.board(BX,1.73,BZ);room.add(darts.g);
  ball=Apres.disco();room.add(ball.g);
  keeper=Apres.host();keeper.g.position.set(0,0,-3.75);room.add(keeper.g);
  polish=Apres.mug();polish.position.set(.02,-.33,.05);polish.scale.setScalar(.9);keeper.arms[0].fore.add(polish);
  regulars=Apres.guests();
  [[-4,.29,0],[-4,2.41,PI],[4,2.41,PI]].forEach(([x,z,yaw],i)=>{
   const q=regulars[i],m=Apres.mug(i===1?'cocoa':'beer');
   q.g.position.set(x,-.02,z);q.g.rotation.y=yaw;m.position.set(0,-.3,.07);m.rotation.x=1.5;q.arms[1].fore.add(m);room.add(q.g)
  });
  // In the Zirbental only players are around for now: no innkeeper, no regulars. Drinks and music work as ever.
  if(ZT)for(const q of [keeper,...regulars])q.g.visible=false;
  built=true
 }
 function approach(){
  if(P.mode!=='ski'||race||P.run||Math.abs(P.p.x-X)>6||Math.abs(P.p.z-front)>4)return false;
  const x=P.p.x-X,z=P.p.z-front;
  if((Math.abs(x)<1.33&&z>=-1.75&&z<0||Math.abs(x-4)<1.9&&Math.abs(z+2)<1.7)&&P.v.z>0){
   enter();return true
  }
  return false
 }
 function enter(){
  if(inside()||race||adminFrozen)return;
  build();releaseAll();closeBuild();closeMap();resumePlay();waiting=false;$('ready').style.display='none';
  P.run=null;P.lift=null;P.mode='walk';P.yaw=PI;P.sw=false;P.p.set(X,floor,Z+3);P.v.set(0,0,0);
  P.edge=P.tuck=P.brake=P.latA=P.skid=P.steer=P.comboT=P.combo=P.sledThr=0;
  trackReset('me');resetAir();sfx.grind(0);$('timer').style.display='none';
  document.body.classList.add('atLodge');$('lodge').hidden=false;Apres.title();
  snap=true;dancing=false;sip=0;roundT=0;game=null;lastText='';hud()
 }
 function detach(){
  if(avatar){freeRider(avatar);avatar=null}
  stopDarts();dancing=false;sip=0;roundT=0;
  if(slide){room.remove(slide.m);slide.m.geometry.dispose();slide=null}
  document.body.classList.remove('atLodge');$('lodge').hidden=true;releaseAll()
 }
 function leave(){
  if(!inside()||busy||adminFrozen)return;
  teleport(X,front-3.65,PI);stand('Gipfelstube');sfx.chime(1)
 }
 const zone=()=>{
  if(!inside())return '';const x=P.p.x-X,z=P.p.z-Z;
  return atBar()?'bar':x>=3.94&&z<-.35?'darts':x<=-3.94&&z<-.35?'fire':''
 };
 function step(dt){
  let u=-steerIn(),v=stick.on?stickCurve(stick.y):Number(!!inD())-Number(!!inU());
  if(game){aimDarts(dt,u,v);P.v.set(0,0,0);return}
  if(u||v){
   dancing=false;
   // After a few beers the straight line to the bar is gone.
   const a=effect()*(.7*Math.sin(time*2.3)+.35*Math.sin(time*5.1+1)),c=Math.cos(a),s=Math.sin(a);[u,v]=[u*c-v*s,u*s+v*c]
  }
  const s=2.65/Math.max(1,Math.hypot(u,v));
  const p=P.p,oldX=p.x,oldZ=p.z;
  let x=clamp(oldX-X+u*s*dt,-5.01,5.01),z=clamp(oldZ-Z+v*s*dt,-2,4.3);
  const avoid=(a,b,r)=>{
   const dx=x-a,dz=z-b,d=Math.hypot(dx,dz);
   if(d<r&&d>0){x=a+dx*r/d;z=b+dz*r/d}
  };
  for(const [a,b] of tables){avoid(a,b,1.13);avoid(a,b-1.06,.56);avoid(a,b+1.06,.56)}
  for(const a of chairs)avoid(a,-1.72,.56);
  // Friends in the hut are solid too; it is a small room, so they only take the space of their shoulders.
  if(u||v)for(const q of peers.values())if(q.s?.[11]===8)avoid(q.pos.x-X,q.pos.z-Z,.5);
  p.set(X+clamp(x,-5.01,5.01),floor,Z+clamp(z,-2,4.3));
  P.v.set((p.x-oldX)/dt,0,(p.z-oldZ)/dt);
  if(u||v)P.yaw+=wrapA(Math.atan2(u,v)-P.yaw)*(1-Math.exp(-15*dt));
  // Dancers turn to the room, drinkers to the camera side a little, so everybody sees them.
  else if(dancing)P.yaw+=wrapA(.35*Math.sin(Apres.beat()*PI/8)-P.yaw)*(1-Math.exp(-5*dt));
  if(z>4.22&&Math.abs(x)<1.32&&v>0)leave()
 }
 // What this rider is doing right now, sent along with the position: 0 nothing, 1 drinking, 2 dancing, 3 buying a round.
 const emote=()=>roundT>0?3:sip>0?1:dancing?2:0;
 // Use the ordinary character skeleton and the same interpolated snapshots as outdoors.
 function walk(model,pos,yaw,velocity,local,dt,em=0){
  const {root,body,marker,actor:a}=model;
  if(root.parent!==room)room.add(root);
  root.visible=true;root.position.set(pos.x-X,0,pos.z-Z);root.rotation.set(0,yaw,0);
  body.quaternion.identity();if(local&&level){const e=effect();body.quaternion.setFromEuler(te.set(.13*e*Math.sin(time*1.7+1),0,.21*e*Math.sin(time*2.3),'XYZ'))}
  marker.visible=!local;marker.scale.set(1.05,.213,1);marker.position.y=2.1;
  a.P.v.copy(velocity);a.P.mode='walk';a.P.steer=a.P.tuck=a.P.brake=a.P.edge=0;
  a.P.grab=-1;a.P.sw=false;a.gear.board=0;a.P.emote=em;
  poseSkier(Math.min(dt,.05),a);
  if(em===2)party=.4;
  const holds=em===1||em===3;
  if(holds&&!model.mug){model.mug=Apres.mug(local?drink:'beer');body.add(model.mug)}
  if(model.mug){
   if(!holds){body.remove(model.mug);model.mug.children.length||model.mug.geometry.dispose();model.mug=null}
   else{
    model.mug.position.copy(a.SK.pole[1].position).add(tv1.set(-.015,-.1,.05));
    model.mug.rotation.set(-1.15*sstep(.55,.95,a.AN.sipW||0),0,0)
   }
  }
 }
 // Somebody buys a round: everyone in the room has a beer in the hand at once.
 function treat(name){
  if(!inside())return;
  if(level<limit)level++;clock=seconds;
  if(!game&&!slide&&sip<=0){drink='beer';dancing=false;sip=3.3}
  lastText='';toast(sayIn(name+' buys a round! Cheers!','Lokalrunde von '+name+'! Prost!'));Apres.fanfare();Apres.clink();hud()
 }
 // ---------- Darts: steer with WASD against your own sway, throw with F ----------
 function startDarts(){
  if(game||busy||paused)return;
  dancing=false;sip=0;P.yaw=PI/2;P.v.set(0,0,0);
  game={u:0,v:0,n:0,sum:0,list:[],fly:0,wait:0,t:0,from:null};darts.darts.forEach(d=>d.visible=false);darts.aim.visible=true;lastText='';hud()
 }
 function stopDarts(){if(!game)return;game=null;if(darts){darts.aim.visible=false;darts.darts.forEach(d=>d.visible=false)}lastText=''}
 const aimAt=()=>{
  const a=.085+.33*effect(),t=game.t;
  return [clamp(game.u+a*(Math.sin(t*1.83)+.42*Math.sin(t*4.1+1)),-.6,.6),clamp(game.v+a*(Math.cos(t*1.37+.6)+.42*Math.sin(t*3.7)),-.6,.6)]
 };
 function aimDarts(dt,u,v){
  game.t+=dt;game.u=clamp(game.u+u*dt*.42,-.5,.5);game.v=clamp(game.v-v*dt*.42,-.5,.5);
  if(game.fly>0){
   game.fly-=dt;const d=darts.darts[game.n],f=1-clamp(game.fly/.24,0,1),[a,b]=game.hit;
   d.visible=true;d.position.set(lerp(-2.2,-.1,f),lerp(-.22,b,f)+.12*Math.sin(f*PI),lerp(.25,a,f));
   if(game.fly<=0){
    const r=Apres.score(a,b);Apres.thud();game.n++;game.sum+=r.p;game.list.push(r.t);lastText='';
    if(r.p>=50)toast(r.t+': '+r.p);
    if(game.n===3){game.wait=2.6;darts.aim.visible=false;finishDarts()}
   }
  }else if(game.wait>0){game.wait-=dt;if(game.wait<=0&&game.n===3)game.over=true}
  if(game.n<3){const [a,b]=aimAt();darts.aim.position.set(-.12,b,a)}
 }
 function throwDart(){
  if(!game||paused||adminFrozen)return;
  if(game.over){stopDarts();startDarts();return}
  if(game.n>2||game.fly>0)return;
  const [a,b]=aimAt(),r=()=>(Math.random()-.5)*.022;
  game.hit=[a+r(),b+r()];game.fly=.24;lastText=''
 }
 // Only beating your own record pays, so the board is no money machine.
 function finishDarts(){
  const best=dartBest(),s=game.sum;
  if(s>best){
   const win=(s-best)*10;store.set(dartKey(),s);
   steez=Math.min(2147483647,Math.max(steez,Number(store.get(steezKey(),0))||0)+win);store.set(steezKey(),steez);
   toast(sayIn('New darts record: ','Neuer Dart-Rekord: ')+s+', +'+win.toLocaleString(LANG)+' Steez');Apres.fanfare()
  }else toast(sayIn('Round over: ','Runde vorbei: ')+s+sayIn(' points',' Punkte'))
 }
 const dartKey=()=>'fs3d_darts:'+steezKey(),dartBest=()=>clamp(Number(store.get(dartKey(),0))||0,0,180);
 // ---------- Room life, once per frame ----------
 function life(dt){
  clockRoom+=dt;const t=clockRoom,b=Apres.beat();
  party=Math.max(0,party-dt);const w=ball.frame(dt,party>0&&!motion.matches);
  mood.forEach(([l,v])=>l.intensity=v*(1-.55*w));fire.frame(t);
  // The innkeeper stays in front of whoever stands at the bar, polishing a mug in the meantime.
  const h=keeper,near=atBar(),goal=near?clamp(P.p.x-X+(P.p.x>X+.1?-.85:.85),-3.2,3.2):1.7*Math.sin(t*.16);
  h.vx=damp(h.vx||0,clamp((goal-h.g.position.x)*2.2,-1.3,1.3),6,dt);h.g.position.x+=h.vx*dt;
  h.g.rotation.y=damp(h.g.rotation.y,h.vx*.75,7,dt);h.g.position.y=.02*Math.abs(Math.sin(t*7))*Math.min(1,Math.abs(h.vx));
  serve=Math.max(0,serve-dt);const s=Math.sin(Math.min(1,serve/.9)*PI);
  const [l,r]=h.arms;
  l.up.rotation.set(-.62-.5*s,0,-.12);l.fore.rotation.set(-1.15+.5*s,0,.35);
  r.up.rotation.set(-.6-1.02*s,0,.1);r.fore.rotation.set(-1.25+.16*Math.sin(t*6)*(1-s)+1.0*s,0,-.45+.2*Math.cos(t*6)*(1-s));
  h.torso.rotation.set(.05+.12*s,0,.025*Math.sin(t*1.4));h.head.rotation.set(near?.02:.16,near?0:.35*Math.sin(t*.5),.05*Math.sin(t*1.1));
  polish.visible=serve<=0;
  // Regulars link arms and sway with the music, now and then one lifts the mug.
  regulars.forEach((q,i)=>{
   const sway=Math.sin(b*PI/2+(i===1?PI:0)),gulp=sstep(.86,.93,Math.sin(t*.34+i*2.1))*(1-0*i);
   q.torso.rotation.set(.1+.03*Math.sin(b*PI),0,.11*sway);q.head.rotation.set(-.3*gulp,.25*Math.sin(t*.6+i*2),-.06*sway);
   const [a,c]=q.arms;
   c.up.rotation.set(-.95-.35*gulp,0,.1);c.fore.rotation.set(-.75-1.25*gulp,0,-.3*gulp);
   a.up.rotation.set(-1.0+.12*Math.sin(b*PI),0,-.1);a.fore.rotation.set(-.6,0,.2)
  });
  // The fresh drink slides over the counter.
  if(slide){
   slide.t+=dt*2.1;const f=Math.min(1,slide.t);slide.m.visible=slide.t>0;
   slide.m.position.set(lerp(slide.a,slide.b,f*(2-f)),1.168,lerp(-3.05,-2.46,f));
   if(slide.t>=1.15){room.remove(slide.m);slide.m.geometry.dispose();slide=null;sip=3.3;Apres.clink()}
  }
 }
 function render(dt){
  if(!avatar||avatar.kit!==OUT){
   if(avatar)freeRider(avatar);
   const s=packet();s[10]=0;avatar={kit:OUT,model:makeRider(s,riderName)}
  }
  sip=Math.max(0,sip-dt);roundT=Math.max(0,roundT-dt);
  walk(avatar.model,P.p,P.yaw,P.v,true,dt,emote());life(dt);
  eye.aspect=innerWidth/innerHeight;const thin=eye.aspect<.86;
  const x=P.p.x-X,z=P.p.z-Z;
  if(game){
   avatar.model.root.visible=false;
   eye.fov=thin?58:42;tv1.set(BX-2.35,1.74,BZ);tv2.set(BX,1.7,BZ)
  }else{
   eye.fov=thin?66:54;const c=emote();
   // By the fire the camera turns to the flames.
   if(zone()==='fire'){tv1.set(-2.7,2.3,-.1);tv2.set(-5.7,.95,-2.9)}else{
   // A closer look at drinkers and dancers from the front side.
   const k=c===2?.8:0;
   tv1.set(x*.85,3.25-k*.5,z+4.05-k*.2);tv2.set(x*.89,1.02+k*.1,z-.88+k*.5)}
  }
  const a=snap?1:1-Math.exp(-dt*(game?7:9));snap=false;
  eye.position.lerp(tv1,a);look.lerp(tv2,a);eye.updateProjectionMatrix();eye.lookAt(look);
  if(level&&!motion.matches&&!game)reel(eye,1);else eye.zoom=1;
  eye.updateProjectionMatrix();
  const exposure=renderer.toneMappingExposure;renderer.toneMappingExposure=.78;
  try{Gloss.indoors(()=>renderer.render(room,eye))}finally{renderer.toneMappingExposure=exposure}haze(dt);hud()
 }
 // ---------- What the beer does. The first ones are already noticeable, ten are a real handful. ----------
 const effect=()=>level?(level/limit)**.7:0;
 // The horizon rolls, the view drifts and breathes.
 function reel(c,k){
  const e=effect()*k,t=time;
  c.rotateZ(e*(.17*Math.sin(t*1.13)+.06*Math.sin(t*2.71+1)));c.rotateY(e*(.07*Math.sin(t*.83+2)+.03*Math.sin(t*2.1)));c.rotateX(e*.04*Math.sin(t*1.47));
  c.zoom=1+e*(.05+.1*Math.sin(t*.9));c.updateProjectionMatrix()
 }
 // Blurred and double vision: the last frames stay on a second canvas and wander off to the side. It comes in waves.
 let foggy=0;const gl=$('gl'),ghost=$('ghost'),gx=ghost.getContext('2d');
 function haze(dt){
  const want=spec?0:effect();foggy=damp(foggy,want,1.6,dt);
  if(foggy<.02){if(!ghost.hidden){ghost.hidden=true;gl.style.filter='';foggy=0}return}
  const t=time,w=foggy*(.68+.32*Math.sin(t*.62));
  gl.style.filter='blur('+(w*w*2.8).toFixed(2)+'px) saturate('+(1+.6*w).toFixed(2)+') hue-rotate('+(14*w*Math.sin(t*.7)).toFixed(1)+'deg)';
  const gw=MOBILE?360:640,gh=clamp(Math.round(gw*innerHeight/Math.max(1,innerWidth)),1,2048);
  if(ghost.width!==gw||ghost.height!==gh){ghost.width=gw;ghost.height=gh}
  gx.globalAlpha=ghost.hidden?1:1-Math.exp(-Math.max(dt,.001)*lerp(16,5,w));gx.drawImage(gl,0,0,gw,gh);ghost.hidden=false;
  const a=motion.matches?0:w;
  ghost.style.opacity=(.14+.4*w).toFixed(2);
  ghost.style.transform='translate('+(a*3.6*Math.sin(t*1.3)).toFixed(2)+'%,'+(a*1.7*Math.sin(t*.9+1)).toFixed(2)+'%) rotate('+(a*2.4*Math.sin(t*.77)).toFixed(2)+'deg) scale('+(1+.07*a).toFixed(3)+')'
 }
 async function order(item='beer'){
  const it=MENU[item];
  if(!it||!atBar()||busy||slide||sip>0||paused||adminFrozen||chatOpen||game)return;
  if(item!=='cocoa'&&level>=limit||wallet()<it.price)return;
  busy=true;hud();
  try{
   if(acctOn){
    if(!await acctOrder(item)){toast('Order not confirmed. Check your balance.');return}
   }else{
    setSpent(Math.max(acctSpent,Number(store.get(spentKey(),0))||0));
    if(wallet()<it.price)return;
    setSpent(acctSpent+it.price)
   }
   if(item==='cocoa'){level=Math.max(0,level-3);if(!level)clock=0}else{level++;clock=seconds}
   if(!inside())return;
   drink=item==='cocoa'?'cocoa':'beer';dancing=false;serve=.9;
   if(item==='round'){roundT=3;Apres.fanfare();toast(sayIn('A round for everyone! Cheers!','Lokalrunde! Prost zusammen!'))}
   else toast(item==='cocoa'?sayIn('Hot chocolate. That clears your head.','Heiße Schokolade. Das macht den Kopf klar.'):sayIn('Cheers!','Prost!'));
   P.yaw=PI;const m=Apres.mug(drink),to=P.p.x-X+.28;m.visible=false;room.add(m);
   slide={m,t:-.35,a:keeper.g.position.x,b:to}
  }finally{busy=false;hud()}
 }
 // ---------- Labels and buttons ----------
 function options(){
  const list=[],z=zone(),w=wallet(),add=(k,en,de,off=false)=>list.push({k,t:sayIn(en,de),off:off||adminFrozen});
  if(game){
   if(game.over)add('KeyF','Play again','Nochmal spielen');else add('KeyF','Throw','Werfen',game.n>2||game.fly>0);
   add('KeyX','Stop','Aufhören');return list
  }
  const full=level>=limit,no=busy||!!slide||sip>0;
  if(z==='bar'){
   add('KeyF',full?'Beer, limit reached':'Beer 10,000',full?'Bier, Limit erreicht':'Bier 10.000',no||full||w<MENU.beer.price);
   add('KeyC','Hot chocolate 5,000','Kakao 5.000',no||w<MENU.cocoa.price);
   add('KeyR','Round for all 10,000','Lokalrunde 10.000',no||full||w<MENU.round.price)
  }else if(z==='darts')add('KeyF','Play darts','Darts spielen');
  add('Space',dancing?'Stop dancing':'Dance',dancing?'Pause':'Tanzen');
  if(z!=='bar'||!touchOn)add('KeyJ','Next song','Nächstes Lied');
  add('KeyN','Settings','Einstellungen');
  return list
 }
 function hud(){
  const de=LANG==='de';
  const status=level?('Après-Ski  '+level+'/10, '+Math.ceil(clock)+' s'):'';
  if(status!==lastStatus){lastStatus=status;$('buzz').hidden=!level;$('buzz').textContent=status}
  if(!inside())return;
  const z=zone(),money=wallet().toLocaleString(de?'de-DE':'en-US')+' Steez',list=options();
  const title=game?sayIn('Darts','Darts')+', '+(game.list.join('  ')||sayIn('3 darts','3 Pfeile'))+', '+game.sum:
   z==='bar'?sayIn('What can I get you?','Was darf’s sein?'):z==='darts'?sayIn('Darts, record ','Darts, Rekord ')+dartBest():
   z==='fire'?sayIn('By the fire','Am Kamin'):dancing?sayIn('Party!','Party!'):sayIn('Bar ahead, darts right, fire left','Vorne die Theke, rechts Darts, links der Kamin');
  const keys=game?(touchOn?sayIn('Aim with the joystick','Mit dem Joystick zielen'):sayIn('WASD to aim','WASD zielen')):
   z==='fire'?sayIn('You sober up three times as fast here','Hier wirst du dreimal so schnell nüchtern'):
   z==='bar'&&wallet()<MENU.cocoa.price?sayIn('Not enough Steez. Tricks earn more.','Zu wenig Steez. Tricks bringen neue.'):
   touchOn?sayIn('Move with the joystick','Mit dem Joystick laufen'):OFFLINE?'WASD':sayIn('WASD to walk, T to chat','WASD laufen, T Chat');
  const state=[title,keys,money,de,touchOn,busy,...list.map(o=>o.k+o.t+o.off)].join('/');
  if(lastText===state)return;lastText=state;
  $('cash').textContent=money;$('lodgeExit').textContent=sayIn('Exit','Ausgang')+(touchOn?'':' (X)');
  $('lodgeExit').disabled=busy||adminFrozen;
  $('lodgeHint').textContent=title;$('lodgeKeys').textContent=keys;
  const row=$('lodgeMenu');row.textContent='';
  for(const o of list){
   const b=document.createElement('button');b.type='button';b.dataset.k=o.k;b.disabled=o.off;b.textContent=o.t;
   if(!touchOn){const i=document.createElement('kbd');i.textContent=o.k==='Space'?sayIn('Space','Leer'):o.k.slice(3);b.prepend(i)}
   row.append(b)
  }
 }
 function tick(dt){
  if(!level)return;
  clock-=dt*(zone()==='fire'&&!game?3:1);
  if(clock<=0){level--;clock=level?seconds:0}
  // A hiccup now and then on the way down.
  if(level>2&&P.mode==='ski'&&!race&&P.v.length()>4&&(hicT-=dt)<=0){hicT=9+Math.random()*14;Apres.hic();toast(sayIn('Hic!','Hicks!'));AN.wob=Math.max(AN.wob,.25+.04*level)}
  hud()
 }
 function key(c){
  if(c==='KeyT'){openChat();return}
  if(c==='KeyN'){openPicker('settings');return}
  if(adminFrozen)return;
  if(game){
   if(['KeyX','Escape'].includes(c))stopDarts();else if(['KeyF','Enter','Space'].includes(c))throwDart();
   hud();return
  }
  if(c==='KeyX'||c==='Escape'){leave();return}
  if(c==='Space'){if(!busy&&!slide&&sip<=0){dancing=!dancing;hud()}return}
  if(c==='KeyC'){order('cocoa');return}
  if(c==='KeyR'){order('round');return}
  if(c==='KeyJ'){Apres.skip();return}
  if(c==='KeyF'||c==='Enter'){if(zone()==='darts')startDarts();else order()}
 }
 $('lodgeChat').hidden=OFFLINE;
 $('lodgeChat').addEventListener('click',openChat);
 $('lodgeExit').addEventListener('click',leave);
 $('lodgeMenu').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled){b.blur();unlock();key(b.dataset.k)}});
 return {outside,inside,approach,step,render,walk,enter,leave,detach,key,tick,order,atBar,zone,emote,treat,haze,
  reset(){level=clock=0;hud()},
  get intensity(){return level/limit},get effect(){return effect()},
  // In first person the view is smoothed from the last frame, so the same push would add up there.
  sway(){if(level&&!motion.matches&&!spec)reel(cam,camMode===3?.3:1);else if(cam.zoom!==1){cam.zoom=1;cam.updateProjectionMatrix()}}}
})();
