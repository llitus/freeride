// Freeride · Start window (since 1.8.60): behind the name card stands your own rider with the mountains, the camera drifts slowly.
// The camera looks for a clear place around the start by itself, so it works on every run of both maps, also on new ones.
const Welcome=(()=>{
 const eye=new V3(),aim=new V3(),fwd=new V3(),right=new V3(),up=new V3();let shown=false,spot=null,t0=0,card=null,seen='';
 const wide=()=>innerWidth>innerHeight*1.15&&innerWidth>=640;
 const on=()=>naming&&!pwMode&&started;
 // Once per frame, before anything is drawn.
 function tick(){const v=on();if(v===shown)return;shown=v;document.body.classList.toggle('atStart',v);spot=null;seen='';if(!v){camSnap=fpSnap=true;cs.triOK=false}}
 // Try the angles in front of the rider: free ground, nothing in between, open sky and far mountains behind, sun on the rider.
 function find(){
  let best=null;const p=P.p,d=4.3;
  for(let k=-9;k<=9;k++){
   const off=k*.16,a=P.yaw+off,sx=Math.sin(a),sz=Math.cos(a),x=p.x+sx*d,z=p.z+sz*d,y=Math.max(p.y+.75,hAt(x,z)+.55);
   let s=-Math.abs(Math.abs(off)-.75)*.9-Math.max(0,y-p.y-1.5)*1.2+(sunDir.x*sx+sunDir.z*sz)*.5;
   for(const f of [.35,.6,.85,1,1.15])if(solidNear(p.x+sx*d*f,p.z+sz*d*f,.5))s-=4;
   for(const f of [.4,.7])s-=Math.max(0,hAt(p.x+sx*d*f,p.z+sz*d*f)-lerp(p.y,y,f))*4;
   // How much of the picture the slope behind the rider covers.
   let rise=-1;for(const far of [14,30,60,120,240,420])rise=Math.max(rise,(hAt(p.x-sx*far,p.z-sz*far)-y)/(far+d));
   s-=Math.max(0,rise-.02)*5;if(solidNear(p.x-sx*3,p.z-sz*3,1.2))s-=.8;
   if(!best||s>best.s)best={s,off,a,d}
  }
  return best
 }
 function cam_(){
  if(!on())return false;
  if(!spot){spot=find();t0=performance.now()}
  const t=(performance.now()-t0)/1000,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,a=spot.a+(calm?0:Math.sin(t*.16)*.13),d=spot.d+(calm?0:.9*Math.exp(-t*1.1)),p=P.p;
  eye.set(p.x+Math.sin(a)*d,0,p.z+Math.cos(a)*d);eye.y=Math.max(p.y+.8,hAt(eye.x,eye.z)+.55);
  // The card covers one side of the screen: the rider stands in the middle of the rest.
  const key=innerWidth+'x'+innerHeight+$('identity').innerText?.length;
  if(key!==seen){seen=key;const r=$('identity').querySelector('section')?.getBoundingClientRect()||{};card={r:r.right||0,t:r.top||innerHeight*.5}}
  const w=wide(),nx=w?clamp(card.r/innerWidth,0,.55):0,ny=w?0:clamp(1-card.t/innerHeight,0,.62);
  cam.fov=w?34:clamp(30/(1-ny),34,64);cam.updateProjectionMatrix();
  const h=Math.tan(cam.fov*PI/360)*d;
  aim.set(p.x,p.y+(w?1.02:.92),p.z);fwd.subVectors(aim,eye).normalize();right.crossVectors(fwd,UPV).normalize();up.crossVectors(right,fwd);
  aim.addScaledVector(right,-nx*h*cam.aspect).addScaledVector(up,-ny*h);
  cam.position.copy(eye);cam.lookAt(aim);cs.look.copy(aim);
  partU.uScale.value=innerHeight*.5/Math.tan(cam.fov*PI/360);return true
 }
 return {on,tick,cam:cam_,find}
})();
