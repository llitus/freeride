// A discreet snow break. No charge on the first press. Keep the 27-value rider protocol intact.
const SnowBreak=(()=>{
 const fine=100000,marks=[],say=(de,en)=>toast(LANG==='de'?de:en);
 let arm=null,busy=false,local=null,mat=null,plane=null;
 function paint(x,z,age){
  if(!mat){
   const c=document.createElement('canvas');c.width=c.height=128;
   const q=c.getContext('2d');
   for(let i=0;i<70;i++){
    const a=2.4*i,r=Math.sqrt(i/70),u=64+Math.sin(a)*r*(36+i%17),v=64+Math.cos(a)*r*(43+i%13);
    const g=q.createRadialGradient(u,v,0,u,v,3+12*(1-r)+i%5);
    g.addColorStop(0,'rgba(239,185,18,.84)');g.addColorStop(1,'rgba(255,215,8,0)');
    q.fillStyle=g;q.fillRect(u-19,v-19,38,38)
   }
   const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
   mat=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
   plane=new T.PlaneGeometry(.5,.65).rotateX(-PI/2)
  }
  if(marks.length>=24)discard(0);
  const m=new T.Mesh(plane,mat.clone()),n=new V3();
  normalAt(x,z,n);groundQuat(Math.sin(x+z),n,m.quaternion);m.position.set(x,hAt(x,z)+.02,z);
  scene.add(m);marks.push({m,t:performance.now()-age*1000})
 }
 function discard(i){const {m}=marks.splice(i,1)[0];scene.remove(m);m.material.dispose()}
 function ready(){return isFoot()&&P.mode==='ski'&&P.v.lengthSq()<.04&&!race&&!adminFrozen&&!paused&&!naming&&!buildOpen&&!spec&&!Lodge.inside()}
 async function ask(){
  if(busy||P.snowPause>0)return;
  const x=P.p.x+.75*Math.sin(P.yaw),z=P.p.z+.75*Math.cos(P.yaw),id=profileId,now=performance.now();
  if(!ready()||!snowHere(P.p.x,P.p.z)||!snowHere(x,z)){
   arm=null;return say('Dafür musst du zu Fuß im Schnee stillstehen.','Stand still on foot in the snow.')
  }
  if(!acctOn)setSpent(Math.max(acctSpent,Number(store.get(spentKey(),0))||0));
  if(wallet()<fine){arm=null;return say('Die Strafe kostet 100.000 Steez. Guthaben zu niedrig.','The fine is 100,000 Steez. Insufficient balance.')}
  if(!arm||arm.id!==id||now>arm.until||Math.hypot(arm.x-x,arm.z-z)>.3){
   arm={until:now+4000,x,z,id};
   return say('In den Schnee pinkeln? 100.000 Steez Strafe! Nochmals 8 zum Bestätigen.','Pee in the snow? Fine of 100,000 Steez! Press 8 again to confirm.')
  }
  arm=null;busy=true;
  try{
   if(acctOn){
    if(!await acctOrder('fine')){say('Strafe nicht bestätigt. Bitte Kontostand prüfen.','Fine unconfirmed. Check your balance.');return}
   }else setSpent(acctSpent+fine);
   if(profileId!==id)return;
   local={x,z,t:performance.now(),id};paint(x,z,0);P.snowPause=1.8;
   say('Gelber Schnee! −100.000 Steez','Yellow snow! −100,000 Steez')
  }finally{busy=false}
 }
 function outgoing(){
  if(!local||profileId!==local.id)return;
  const elapsed=Math.round(performance.now()-local.t);
  if(elapsed>=0&&elapsed<8000)return [Math.round(local.t),local.x,local.z,elapsed]
 }
 function receive(p,s,a,now){
  if(!Array.isArray(a)||a.length!==4||!a.every(Number.isFinite)||a[3]<0||a[3]>8000||
     p.markId===a[0]||p.markTime!=null&&now-p.markTime<1500||s[10]!==3||s[11]!==0||
     Math.hypot(s[0]-a[1],s[2]-a[2])>2||!snowHere(a[1],a[2]))return;
  p.markId=a[0];p.markTime=now;p.pauseUntil=now+1800-a[3];paint(a[1],a[2],a[3]/1000)
 }
 function tick(){
  const now=performance.now();
  if(arm&&(now>arm.until||!ready()))arm=null;
  P.snowPause=local&&local.id===profileId&&ready()&&Math.hypot(P.p.x-local.x,P.p.z-local.z)<1.2?Math.max(0,1.8-(now-local.t)*.001):0;
  for(let i=marks.length-1;i>=0;i--){
   const {m,t}=marks[i],age=(now-t)/1000;if(age>=90){discard(i);continue}
   m.scale.setScalar(.2+.8*sstep(0,1.7,age));m.material.opacity=.83*sstep(0,.35,age)*(1-sstep(75,90,age))
  }
 }
 return {ask,tick,receive,outgoing,reset(){arm=local=null;P.snowPause=0}}
})();
