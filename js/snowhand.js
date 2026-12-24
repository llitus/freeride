// Freeride · A free hand in the snow (since 1.8.59): on the snowboard and on ski without poles.
// Nothing here asks for keys. Every frame the distance from both shoulders to the snow is measured, in carves, on banks and in the air.
// Once the snow comes within reach, the nearer arm stretches out for it, the upper body leans along, and where the glove touches, snow sprays.
const SnowHand=(()=>{
 // Distance shoulder to snow in metres: the hand is all the way down at IN, starts to reach out at OUT. PALM: wrist above the snow.
 const IN=.68,OUT=.92,PALM=.12,DIP=.42;
 const V=()=>new V3(),M=new T.Matrix4(),inv=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion(),ps=V(),sc=V(),up=V(),n=V(),out=V(),a1=V(),a2=V(),mid=V(),
  S=[V(),V()],C=[V(),V()],N=[V(),V()],d=[9,9];
 const make=()=>({w:[0,0],k:0,dip:0,axis:V(),to:[V(),V()],acc:[0,0,0,0],on:[false,false],gap:[0,0],fix:[0,0]});
 // Nearest point of the snow around p: follow the surface normal twice, that also finds banks and pipe walls beside the rider.
 function nearest(p,c,nn){
  c.copy(p);let r=9;
  for(let i=0;i<3;i++){const h=hAt(c.x,c.z);normalAt(c.x,c.z,nn);r=(p.x-c.x)*nn.x+(p.y-h)*nn.y+(p.z-c.z)*nn.z;c.copy(p).addScaledVector(nn,-r)}
  c.y=hAt(c.x,c.z);return r
 }
 // Before the arms are posed: which hand is close, how far it goes, and how much the upper body (torso, around lum) leans along.
 function look(a,dt,on,torso,lum,grab){
  const h=a.AN.hand||=make(),{P,BONES}=a,sp=P.v.length();let near=-1,want=0;h.low=false;if(!on)h.on[0]=h.on[1]=false;
  if(on&&sp>1.5){
   const node=BONES[0].parent;node.updateWorldMatrix(true,false);M.copy(node.matrixWorld);M.decompose(ps,q,sc);
   if(ps.y-hAt(ps.x,ps.z)<2.2){
    inv.copy(M).invert();h.low=true;
    for(let k=0;k<2;k++){S[k].set((k?-1:1)*LEN.shX,LEN.shY+LEN.chest,-.01).applyQuaternion(torso).add(lum).applyMatrix4(M);d[k]=nearest(S[k],C[k],N[k])}
    near=d[0]<d[1]?0:1;
    // Two shoulders at the same height: stay with the hand that is already down.
    if(near!==h.k&&h.w[h.k]>.15&&d[h.k]<d[near]+.1)near=h.k;
    want=(1-sstep(IN,OUT,d[near]))*(1-grab)*sstep(1.5,4,sp);
    if(!snowHere(C[near].x,C[near].z))want=0;
    if(want>.01){h.k=near;aim(h,near,P,lum)}
   }
  }
  for(let k=0;k<2;k++){const g=k===near?want:0;h.w[k]=damp(h.w[k],g,g>h.w[k]?7:6,dt)}
  h.dip=damp(h.dip,near<0?0:want*sstep(.5,.8,d[near])*DIP,8,dt);
  if(h.dip>.004)torso.premultiply(q2.setFromAxisAngle(h.axis,h.dip))
 }
 function aim(h,k,P,lum){
  // Away from the body and a little behind, so the arm is long and the hand is dragged along.
  mid.copy(lum).applyMatrix4(M);n.copy(N[k]);out.subVectors(S[k],mid);out.addScaledVector(n,-out.dot(n));const l=out.length();if(l<.02)out.set(k?-1:1,0,0).applyQuaternion(q);else out.multiplyScalar(1/l);
  const reach=Math.sqrt(Math.max(.012,.27-Math.max(0,d[k]-PALM-.12)**2)),sp=P.v.length();
  const t=a1.copy(C[k]).addScaledVector(out,Math.min(.34,reach*.8)).addScaledVector(P.v,-.1/Math.max(6,sp));
  t.y=hAt(t.x,t.z)+(PALM-h.fix[k]-.055*(P.deep||0)+.012*Math.sin(time*13+k*2))/Math.max(.35,n.y);
  t.applyMatrix4(inv);if(h.w[k]<.02)h.to[k].copy(t);else h.to[k].lerp(t,.6);
  // Lean towards that side: turn from the snow's normal to the arm, both seen from the body.
  q2.copy(q).invert();a2.copy(n).applyQuaternion(q2);out.applyQuaternion(q2);const x=up.crossVectors(a2,out);if(x.lengthSq()>1e-4)h.axis.lerp(x.normalize(),h.dip<.02?1:.25).normalize()
 }
 // While an arm is posed: pull its hand (in body space) towards the snow.
 function pull(a,k,hand){const h=a.AN.hand,w=h?h.w[k]:0;if(w>.005)hand.lerp(h.to[k],w*w*(3-2*w));
  // Neither hand ever goes through the snow.
  if(h&&h.low){a1.copy(hand).applyMatrix4(M);const y=hAt(a1.x,a1.z)+PALM-h.fix[k]-.055*(a.P.deep||0);if(a1.y<y){a1.y=y;hand.copy(a1.applyMatrix4(inv))}}
  return w}
 // After the pose: snow from the glove, like the spray of the skis, only smaller.
 function spray(a,dt){
  const h=a.AN.hand;if(!h)return;const {P,BONES}=a,sp=P.v.length();
  for(let k=0;k<2;k++){
   h.on[k]=false;if(h.w[k]<.3)h.fix[k]=damp(h.fix[k],0,4,dt);if(h.w[k]<.45||sp<2.5){h.acc[k]=h.acc[k+2]=0;continue}
   const b=BONES[BI.fa[k]];b.parent.updateWorldMatrix(true,false);
   a1.set(0,LEN.fa+.13,0).applyQuaternion(b.quaternion).add(b.position).applyMatrix4(b.parent.matrixWorld);
   // The arm comes in at an angle: lower or raise the wrist until the finger tips just touch.
   const y=hAt(a1.x,a1.z);h.gap[k]=a1.y-y;h.fix[k]=clamp(h.fix[k]+(h.gap[k]-.005+.04*(P.deep||0))*Math.min(.3,dt*9),-.06,.085);
   if(a1.y-y>.085||!snowHere(a1.x,a1.z)||Powder.stone(a1.x,a1.z)>.55)continue;
   h.on[k]=true;if(dt<.001)continue;
   const deep=P.deep||0,m=(MOBILE?.45:1)*Math.min(sp,24)*dt,fx=P.v.x/sp,fz=P.v.z/sp,side=k?-1:1;
   h.acc[k]+=m*(5+3*deep);h.acc[k+2]+=m*(1.5+1.6*deep);
   for(;h.acc[k]>=1;h.acc[k]--)emit(a1.x,y+.03,a1.z,P.v.x*.55+fz*side*sp*.06,.5+rnd()*1.1*Math.min(1.4,sp*.09),P.v.z*.55-fx*side*sp*.06,.9,.022+rnd()*.026,.6,0,.95);
   for(;h.acc[k+2]>=1;h.acc[k+2]--)emit(a1.x,y+.05,a1.z,P.v.x*.4,.2+rnd()*.45,P.v.z*.4,.45,.17+.14*deep,.6+.3*deep,1,.2+.16*deep)
  }
 }
 return {look,pull,spray,make,get debug(){return {d:[...d]}}}
})();
