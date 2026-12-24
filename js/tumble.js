// Freeride · Falls (since 1.8.54): the body of a fallen rider is a chain of joints with weight. It is thrown by the speed and
// spin of the crash, hits the snow, slides, rolls, protects itself with its arms and gets up again: onto the hip, a hand on the snow,
// up into the squat, upright. Skis and snowboard stay on the feet (since 1.8.55), the snowmobile rolls on without its rider.
// P.p stays the truth for game and network; the body only follows it. Everything here is picture, for the own rider and for friends.
const Tumble=(()=>{
 const RISE=2.5,states=new Map(),R=Math.random;// RISE: seconds for getting up, the last part of a fall
 const fallTime=sp=>RISE+.95+Math.min(.5,sp*.02);
 // Joints: hips, shoulders, head, knees, ankles, elbows, hands, ends of the poles or of the board. Even = side k 0 (s=1).
 const HIP=0,SHO=2,HEAD=4,KNEE=5,ANK=7,ELB=9,HAND=11,TIP=13,FRONT=15,BACK=17,N=19;// FRONT, BACK: ends of the skis
 const INV=[.45,.45,.5,.5,1,.9,.9,1.2,1.2,1.7,1.7,2,2,7,7,2.2,2.2,2.2,2.2],RAD=[.12,.12,.12,.12,.13,.075,.075,.1,.1,.05,.05,.05,.05,.015,.015,.02,.02,.02,.02];
 // [a, b, shortest, longest, stiffness]
 const LINKS=[[0,1,.19,.19,1],[2,3,.37,.37,1],[0,2,.4,.488,1],[1,3,.4,.488,1],[0,3,.47,.556,1],[1,2,.47,.556,1],[4,2,.265,.285,1],[4,3,.265,.285,1],[4,0,.58,.75,.6],[4,1,.58,.75,.6],
  [0,5,.43,.43,1],[1,6,.43,.43,1],[5,7,.42,.42,1],[6,8,.42,.42,1],[2,9,.29,.29,1],[3,10,.29,.29,1],[9,11,.27,.27,1],[10,12,.27,.27,1],
  [0,7,.36,.845,1],[1,8,.36,.845,1],[2,11,.17,.555,1],[3,12,.17,.555,1],[5,6,.15,9,1],[7,8,.2,9,1],[5,2,.27,9,.7],[6,3,.27,9,.7],[7,2,.5,9,.6],[8,3,.5,9,.6],[11,12,.13,9,.6],[11,4,.19,9,.7],[12,4,.19,9,.7],[11,0,.17,9,.6],[12,1,.17,9,.6],[9,3,.3,9,.6],[10,2,.3,9,.6]];
 const V=()=>new V3(),Q=()=>new T.Quaternion(),a1=V(),a2=V(),a3=V(),a4=V(),a5=V(),a6=V(),X=V(),Y=V(),Z=V(),Xc=V(),com=V(),cv=V(),nrm=V(),up0=new V3(0,1,0);
 const m1=new T.Matrix4(),inv=new T.Matrix4(),q1=Q(),q2=Q(),q3=Q(),qi=Q();
 const mid=(o,p,i,j)=>o.addVectors(p[i],p[j]).multiplyScalar(.5);
 // Rotation with the given up direction and a front as close as possible to z.
 const frame=(q,y,z)=>{a6.crossVectors(y,z);if(a6.lengthSq()<1e-8)a6.set(1,0,0);a6.normalize();return q.setFromRotationMatrix(m1.makeBasis(a6,y,a5.crossVectors(a6,y)))};

 // ---------- a loose thing: ski or snowmobile ----------
 function thing(o,node,v,w){const c=V(),q=Q(),s=V();node.updateWorldMatrix(true,false);node.matrixWorld.decompose(c,q,s);return {o,c,q,v:v.clone(),w:w.clone(),l:.8}}
 function moveThing(t,h,drag,keepUp){
  t.v.y-=G*h;t.c.addScaledVector(t.v,h);const l=t.w.length();if(l>1e-3)t.q.premultiply(q1.setFromAxisAngle(a1.copy(t.w).multiplyScalar(1/l),l*h)).normalize();
  let low=0,g=hAt(t.c.x,t.c.z);for(const s of [-1,1]){a1.set(0,0,s*t.l).applyQuaternion(t.q).add(t.c);low=Math.max(low,hAt(a1.x,a1.z)-a1.y)}
  low=Math.max(low,g-t.c.y);if(low<=0)return;
  t.c.y+=Math.min(low,.5);normalAt(t.c.x,t.c.z,nrm);const vn=t.v.dot(nrm);if(vn<0)t.v.addScaledVector(nrm,-vn*1.2);
  const sp=t.v.length();if(sp>1e-3)t.v.multiplyScalar(Math.max(0,1-(drag*G+.02*sp*sp)*h/sp));
  a2.set(0,1,0).applyQuaternion(t.q);const side=keepUp||a2.dot(nrm)>=0?1:-1,turn=t.w.dot(nrm);
  // It settles flat on the snow, a ski also with its base up.
  q1.setFromUnitVectors(a2,a3.copy(nrm).multiplyScalar(side)).multiply(t.q);t.q.slerp(q1,1-Math.exp(-(keepUp?5:9)*h));
  t.w.multiplyScalar(Math.exp(-9*h)).addScaledVector(nrm,turn*(1-Math.exp(-9*h))*.75)
 }

 // ---------- start: joints from the last pose, speed from the crash ----------
 function begin(a){
  const {P,BONES,SK}=a,node=BONES[0].parent,frameP=node.parent.parent.position;
  a1.setFromMatrixPosition(node.matrixWorld);if(a1.distanceTo(frameP)>5)node.updateWorldMatrix(true,false);
  const M=node.matrixWorld,p=Array.from({length:N},V),sp=P.v.length();
  const at=(o,i,x,y,z)=>o.set(x,y,z).applyQuaternion(BONES[i].quaternion).add(BONES[i].position).applyMatrix4(M);
  for(let k=0;k<2;k++){const s=k?-1:1;
   at(p[HIP+k],BI.pel,s*LEN.hipX,LEN.hipY,0);at(p[SHO+k],BI.che,s*LEN.shX,LEN.shY,-.01);
   at(p[KNEE+k],BI.sh[k],0,0,0);at(p[ANK+k],BI.sh[k],0,LEN.sh,0);at(p[ELB+k],BI.fa[k],0,0,0);at(p[HAND+k],BI.fa[k],0,LEN.fa,0)}
  at(p[HEAD],BI.che,0,LEN.neck+.09,0);
  const board=a.gear.board,st={a,p,t:0,u:0,dur:fallTime(sp),out:false,hits:0,hitAt:0,acc:0,seed:R()*99,sgn:R()<.5?-1:1,air:0,sled:null,board:null,sp,eye:{y:0,roll:0,x:0,z:0},links:LINKS.slice(),base:frameP.clone()};
  if(board===1){
   a1.subVectors(p[ANK],p[ANK+1]).normalize();for(const k of [0,1])p[TIP+k].copy(p[ANK+k]).addScaledVector(a1,k?-.52:.52);
   for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const I=[7,8,13,14][i],J=[7,8,13,14][j],d=p[I].distanceTo(p[J]);st.links.push([I,J,d,d,1])}
   // Where the ankles sit on the deck, as a line and its middle.
   const A=[0,1].map(k=>ankleSockets[k].clone().applyQuaternion(bindings[k].quaternion).add(bindings[k].position)),x=A[0].clone().sub(A[1]).normalize(),y=new V3(0,1,0);y.addScaledVector(x,-y.dot(x)).normalize();
   st.board={A,mid:A[0].clone().add(A[1]).multiplyScalar(.5),inv:Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y))).invert(),q:Q(),c:V()}
  }else for(const k of [0,1]){a1.copy(SK.pole[k].position).add(a2.set(0,-1.12,0).applyQuaternion(SK.pole[k].quaternion)).applyMatrix4(M);const none=board||!hasPoles(a.gear);p[TIP+k].copy(none?p[HAND+k]:a1);const d=none?.02:1.1;st.links.push([HAND+k,TIP+k,d,d,1])}
  st.n=15;
  if(!board){st.n=N;
   // A ski is a stiff triangle with the boot: ankle, front, back. The shin leans in the boot within a small range.
   for(const k of [0,1]){const o=SK.ski[k];for(const [i,z] of [[FRONT,.8],[BACK,-.8]])p[i+k].set(0,0,z).applyQuaternion(o.quaternion).add(o.position).applyMatrix4(M);
    st.links.push([ANK+k,FRONT+k,.827,.827,1],[ANK+k,BACK+k,.788,.788,1],[FRONT+k,BACK+k,1.6,1.6,1],[KNEE+k,FRONT+k,.8,.96,.8],[KNEE+k,BACK+k,.94,1.09,.8])}
   st.links.push([FRONT,FRONT+1,.17,9,.6],[BACK,BACK+1,.17,9,.6])}
  // Turning: head first over the feet, plus what the rider was doing in the air.
  const w=V(),dir=a3.set(P.v.x,0,P.v.z);if(dir.lengthSq()<1)dir.set(Math.sin(P.yaw||0),0,Math.cos(P.yaw||0));dir.normalize();
  w.crossVectors(up0,dir).multiplyScalar(1.3+Math.min(2.6,st.sp*.11));w.addScaledVector(dir,st.sgn*(1.3+R()*1.6)).y+=st.sgn*(.3+R());
  w.y+=clamp(P.spinV||0,-9,9)*.45;w.addScaledVector(a4.set(1,0,0).transformDirection(M),clamp(P.flipV||0,-9,9)*.45);
  mid(com,p,0,1).add(mid(a1,p,2,3)).multiplyScalar(.5);
  st.v=p.map(x=>a1.subVectors(x,com).cross(w).negate().add(P.v).clone());for(const v of st.v)v.y+=.5;st.o=p.map(x=>x.clone());
  st.s=p.map(x=>x.clone().sub(st.base));st.d=p.map(()=>V());st.h=[0,1,2,3].map(()=>V());st.hr=[V(),V()];st.hs=0;
  if(board===2&&a.sled){const g=a.sled;st.sled=thing(g,g,a2.copy(P.v).multiplyScalar(.92).addScaledVector(a4.crossVectors(up0,a3),st.sgn*(3+Math.min(3.5,st.sp*.2))),w.set(0,st.sgn*(1+R()*1.2),0).addScaledVector(a3,st.sgn*-1.6));st.sled.p0=g.position.clone();st.sled.q0=g.quaternion.clone();st.sled.l=1.05;
   // Its group hangs at hip height, it slides on what lies .95 m below.
   st.sled.c.add(a1.set(0,-.95,0).applyQuaternion(st.sled.q))}
  return st
 }
 function finish(st){
  trough0(st);
  if(st.sled){st.sled.o.position.copy(st.sled.p0);st.sled.o.quaternion.copy(st.sled.q0)}
  states.delete(st.a.BONES)
 }

 // ---------- physics ----------
 function axes(p){X.subVectors(p[0],p[1]).normalize();mid(a1,p,0,1);mid(a2,p,2,3);Y.subVectors(a2,a1);Y.addScaledVector(X,-Y.dot(X)).normalize();Z.crossVectors(X,Y);Xc.subVectors(p[2],p[3]).normalize()}
 // Flesh and clothes swallow what shakes: every joint is drawn towards the motion of the body as one piece, so it turns and
 // slides on, but nothing trembles. On the snow the turning itself dies down too.
 // whole: motion v of all joints as one piece, cv = its shift, a3 = its turning about the centre com.
 function whole(p,v,n){com.set(0,0,0);cv.set(0,0,0);let sum=0;for(let i=0;i<n;i++){const m=1/INV[i];sum+=m;com.addScaledVector(p[i],m);cv.addScaledVector(v[i],m)}com.multiplyScalar(1/sum);cv.multiplyScalar(1/sum);
  let xx=.02,yy=.02,zz=.02,xy=0,xz=0,yz=0;a4.set(0,0,0);for(let i=0;i<n;i++){const m=1/INV[i],r=a1.subVectors(p[i],com);xx+=m*(r.y*r.y+r.z*r.z);yy+=m*(r.x*r.x+r.z*r.z);zz+=m*(r.x*r.x+r.y*r.y);xy-=m*r.x*r.y;xz-=m*r.x*r.z;yz-=m*r.y*r.z;a4.addScaledVector(a2.subVectors(v[i],cv).cross(r).negate(),m)}
  // Turning = inverse inertia × spin.
  const A=yy*zz-yz*yz,B=xz*yz-xy*zz,C=xy*yz-xz*yy,det=xx*A+xy*B+xz*C;
  a3.set(A*a4.x+B*a4.y+C*a4.z,B*a4.x+(xx*zz-xz*xz)*a4.y+(xy*xz-xx*yz)*a4.z,C*a4.x+(xy*xz-xx*yz)*a4.y+(xx*yy-xy*xy)*a4.z).multiplyScalar(1/det)}
 function calm(st,h){const {p,v,n}=st;whole(p,v,n);if(st.touch)a3.multiplyScalar(Math.exp(-1.8*h));
  const f=1-Math.exp(-11*h);for(let i=0;i<n;i++){a1.subVectors(p[i],com);a2.crossVectors(a3,a1).add(cv);v[i].lerp(a2,f)}
 }
 function step(st,h){
  const {p,o,v,a}=st,B=a.P,N=st.n;st.t+=h;
  com.set(0,0,0);cv.set(0,0,0);let sum=0;for(let i=0;i<13;i++){const m=1/INV[i];sum+=m;com.addScaledVector(p[i],m);cv.addScaledVector(v[i],m)}com.multiplyScalar(1/sum);cv.multiplyScalar(1/sum);
  const fast=clamp(cv.length()/9,0,1),low=lerp(3.2,7,1-fast);
  // The body stays with the point the game moves: a soft pull at its centre, none downwards while it lies on the snow.
  const ax=(st.base.x-com.x)*34+(B.v.x-cv.x)*8,az=(st.base.z-com.z)*34+(B.v.z-cv.z)*8,high=st.base.y-hAt(st.base.x,st.base.z)>.35,ay=high?(st.base.y+.75-com.y)*20+(B.v.y-cv.y)*6:0;
  for(let i=0;i<N;i++){o[i].copy(p[i]);v[i].x+=ax*h;v[i].z+=az*h;v[i].y+=(ay-G)*h;p[i].addScaledVector(v[i],h)}
  // Coming to rest the feet swing downhill and the head uphill, as on every slope: that is how one gets up.
  if(st.left<RISE+.8){normalAt(st.base.x,st.base.z,nrm);const f=9*h*h;for(let i=0;i<9;i++){const g=i<2?0:i<5?-f:f*.9;p[i].x+=nrm.x*g;p[i].z+=nrm.z*g}}
  axes(p);
  for(let i=0;i<N;i++)st.d[i].copy(p[i]);
  // Muscles: legs half drawn in, arms out in front to break the fall; firmer on the snow than in the wild part.
  const k=1-Math.exp(-low*h);
  for(let i=0;i<2;i++){const s=i?-1:1,b=st.sgn*s;
   const pull=(j,from,x,y,z,f=1)=>{a3.copy(p[from]).addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(Z,z).sub(p[j]).multiplyScalar(k*f);p[j].add(a3);p[from].addScaledVector(a3,-INV[from]/INV[j])};
   pull(KNEE+i,HIP+i,s*.14,-.3+.09*b,.24+.1*b);pull(ANK+i,HIP+i,s*.2,-.69+.12*b,.02-.1*b,.7);
   pull(ELB+i,SHO+i,s*.19,-.13,.13,.8);pull(HAND+i,SHO+i,s*(.27+.06*b),.02+.12*b,.35-.08*b,.8)}
  // Both skis point where the knees point and stay side by side.
  if(N>15){a4.subVectors(p[FRONT],p[BACK]).add(a5.subVectors(p[FRONT+1],p[BACK+1])).normalize();for(let i=0;i<2;i++){
   a1.subVectors(p[ANK+i],p[HIP+i]).normalize();a2.crossVectors(a1,X).multiplyScalar(.5).addScaledVector(a4,.8);a1.subVectors(p[KNEE+i],p[ANK+i]).normalize();a2.addScaledVector(a1,-a2.dot(a1)).normalize();
   a5.subVectors(p[FRONT+i],p[BACK+i]).multiplyScalar(1/1.6);a2.sub(a5).multiplyScalar(k*.8);p[FRONT+i].addScaledVector(a2,.8);p[BACK+i].addScaledVector(a2,-.8)}}
  a3.copy(p[SHO]).add(p[SHO+1]).multiplyScalar(.5).addScaledVector(Y,.19).addScaledVector(Z,.05).sub(p[HEAD]).multiplyScalar(k*1.4);p[HEAD].add(a3);p[SHO].addScaledVector(a3,-.25);p[SHO+1].addScaledVector(a3,-.25);
  // Muscles only move the body against itself: whatever would push or turn it as a whole is taken out again.
  for(let i=0;i<N;i++)st.d[i].subVectors(p[i],st.d[i]);whole(p,st.d,N);for(let i=0;i<N;i++)p[i].addScaledVector(a2.crossVectors(a3,a1.subVectors(p[i],com)).add(cv),-1);
  // Nobody slides through the snowmobile: it shoves the body aside.
  if(st.sled&&st.t>.12){const s=st.sled;q2.copy(s.q).invert();for(let i=0;i<13;i++){a1.subVectors(p[i],s.c).applyQuaternion(q2);if(Math.abs(a1.x)<.62&&Math.abs(a1.z)<1.35&&a1.y<.75&&a1.y>-.4)p[i].addScaledVector(a2.set(-st.sgn,0,0).applyQuaternion(s.q),.035)}}
  for(let n=0;n<6;n++){
   for(const [i,j,lo,hi,f] of st.links){a1.subVectors(p[j],p[i]);const d=a1.length()||1e-4,to=d<lo?lo:d>hi?hi:d;if(to===d)continue;const c=(d-to)/d/(INV[i]+INV[j])*f;p[i].addScaledVector(a1,c*INV[i]);p[j].addScaledVector(a1,-c*INV[j])}
   // Knees and elbows bend one way only, thighs do not fold backwards or across.
   if(n%2)for(let i=0;i<2;i++){const s=i?-1:1;
    a1.subVectors(p[ANK+i],p[HIP+i]).normalize();a2.crossVectors(a1,X).normalize();let e=.035-a3.subVectors(p[KNEE+i],p[HIP+i]).dot(a2);if(e>0){p[KNEE+i].addScaledVector(a2,e*.5);p[HIP+i].addScaledVector(a2,-e*.18);p[ANK+i].addScaledVector(a2,-e*.187)}
    a1.subVectors(p[HAND+i],p[SHO+i]).normalize();a2.crossVectors(a1,Xc).normalize();e=.02+a3.subVectors(p[ELB+i],p[SHO+i]).dot(a2);if(e>0){p[ELB+i].addScaledVector(a2,-e*.55);p[SHO+i].addScaledVector(a2,e*.12);p[HAND+i].addScaledVector(a2,e*.167)}
    a3.subVectors(p[KNEE+i],p[HIP+i]);e=-.17-a3.dot(Z);if(e>0){p[KNEE+i].addScaledVector(Z,e*.7);p[HIP+i].addScaledVector(Z,-e*.35)}
    const x=s*a3.dot(X),out=x<-.08?-.08-x:x>.27?.27-x:0;if(out){p[KNEE+i].addScaledVector(X,s*out*.7);p[HIP+i].addScaledVector(X,-s*out*.35)}}
   for(let i=0;i<N;i++)if(p[i].y<hAt(p[i].x,p[i].z)+st.off+RAD[i]+.6){
    const g=hAt(p[i].x,p[i].z)+st.off+RAD[i],pen=g-p[i].y;if(pen<=0)continue;
    normalAt(p[i].x,p[i].z,nrm);p[i].addScaledVector(nrm,pen*nrm.y);
    if(n!==5)continue;
    // Snow holds what is pressed into it: friction grows with the pressure, hands and feet dig in and turn the body over.
    a1.subVectors(p[i],o[i]);a2.copy(nrm).multiplyScalar(a1.dot(nrm));a1.sub(a2);const hard=-v[i].dot(nrm);p[i].addScaledVector(a1,-(1-Math.exp(-(i<5?2.4:i<9?4:i<13?3:1.5)*h)));
    st.touch=true;if(i<5&&hard>1.6&&hard>st.hits){st.hits=hard;st.hitP.copy(p[i])}}
  }
  for(let i=0;i<N;i++){v[i].subVectors(p[i],o[i]).multiplyScalar(1/h);const l=v[i].length();if(l>42)v[i].multiplyScalar(42/l);v[i].multiplyScalar(Math.exp(-.35*h));
   // Snow gives way, it does not throw anybody back up.
   if(p[i].y<hAt(p[i].x,p[i].z)+st.off+RAD[i]+.01){normalAt(p[i].x,p[i].z,nrm);const up=v[i].dot(nrm);if(up>.25)v[i].addScaledVector(nrm,.25-up)}}
  calm(st,h);
  if(st.sled)moveThing(st.sled,h,.42,true)
 }

 // ---------- before and after the normal pose ----------
 function before(a){
  const st=states.get(a.BONES),fall=a.P.mode==='crash';
  if(st&&(fall&&st.out||st.a.gear.board!==a.gear.board)){finish(st);if(!fall)return}
  if(fall&&!states.has(a.BONES)){const s=begin(a);s.hitP=V();s.t0=0;states.set(a.BONES,s)}
 }

 // Getting up, seen from the rider's own ground: x sideways, y up, z along the skis, hs = side on which the slope rises.
 // 1: on the uphill hip, skis across the slope, hand on the snow. 2: pushing off, weight over the feet.
 const KEY=[0,1].map(()=>({pel:V(),pelQ:Q(),cheQ:Q(),hand:[V(),V()],knee:[V(),V()],deck:V(),deckQ:Q()})),dirUp=V(),dirTo=V();
 const aim=(q,ux,uy,uz,fx,fy,fz)=>frame(q,dirUp.set(ux,uy,uz).normalize(),dirTo.set(fx,fy,fz));
 function keys(hs,boarding){const [a,b]=KEY,u=hs>0?0:1,d=1-u;
  if(boarding){
   // Since 1.8.63 with the board on its edge, as on a real slope. The toes point to +x both times.
   if(hs<0){
    // Slope behind the back: sitting, board on its heel edge, then rocked forward over it.
    edge(a,.85);edge(b,.36);a.pel.set(-.74,.16,0);aim(a.pelQ,-.22,.97,0,1,.2,0);aim(a.cheQ,.12,1,0,1,0,0);b.pel.set(-.42,.37,0);aim(b.pelQ,.42,.86,0,1,-.3,0);aim(b.cheQ,.62,.78,0,1,-.5,0);
    for(const k of [0,1]){const z=k?1:-1;a.hand[k].set(-.8,.06,z*.33);b.hand[k].set(k?.16:-.47,k?.5:.27,z*.33)}
   }else{
    // Slope in front: on hands and knees, board behind on its toe edge, then pushed up over it.
    edge(a,-1.4);edge(b,-.72);a.pel.set(.41,.51,0);aim(a.pelQ,.62,.78,0,.78,-.62,0);aim(a.cheQ,1,-.06,0,-.06,-1,0);b.pel.set(.27,.66,0);aim(b.pelQ,.68,.73,0,.73,-.68,0);aim(b.cheQ,.84,.54,0,.54,-.84,0);
    for(const k of [0,1]){const z=k?1:-1;a.hand[k].set(.98,.06,z*.25);b.hand[k].set(.84,.5,z*.3)}
   }
  }else{
   a.pel.set(hs*.5,.17,-.1);aim(a.pelQ,hs*.7,.7,.05,-hs*.25,0,1);aim(a.cheQ,hs*.35,.9,.3,-hs*.2,0,1);b.pel.set(hs*.27,.37,-.2);aim(b.pelQ,hs*.3,.75,.55,0,0,1);aim(b.cheQ,hs*.25,.42,.86,0,-.4,1);
   a.hand[u].set(hs*1,.05,.1);a.hand[d].set(hs*.1,.6,.3);b.hand[u].set(hs*.68,.05,.12);b.hand[d].set(-hs*.34,.52,.34);
   for(const c of KEY)for(const k of [0,1])c.knee[k].set((k?-1:1)*.22-hs*.1,.35,1)
  }}
 // Board tipped onto an edge by w (toe side up when positive), the edge itself stays on the snow.
 function edge(c,w){c.deckQ.setFromAxisAngle(a1.set(0,0,1),w);c.deck.set(0,.15*Math.abs(Math.sin(w)),0)}
 // Where the rider turns skis or board before getting up: across the slope, on the side that is closer to how the body lies (+1, -1).
 function side(b,yaw){const st=states.get(b);if(!st)return -1;const boarding=st.a.gear.board===1;let best=1,most=-1e9;axes(st.p);normalAt(st.base.x,st.base.z,nrm);pq.setFromRotationMatrix(m1.makeBasis(X,Y,Z));
  if(boarding)deckOf(st.p,st.board);
  for(const s of [1,-1]){keys(s,boarding);
   // On a board: the way with less turning on the snow and less rolling over.
   if(boarding){groundQuat(yaw+s*1.25,nrm,q3).invert();const w=turns(q3.multiply(st.board.q),lie),c=-Math.abs(w[0])-1.3*Math.abs(wrapA(w[2]-(s<0?.85:-1.4)));if(c>most){most=c;best=s}continue}groundQuat(yaw+s*1.25,nrm,q3);const c=Math.abs(q3.multiply(KEY[0].pelQ).dot(pq));if(c>most){most=c;best=s}}if(boarding)st.hs=best;return best}
 // The deck under both ankles, from the joints p: b.q its rotation, b.c its place.
 function deckOf(p,b){a1.subVectors(p[ANK],p[ANK+1]).normalize();mid(a2,p,KNEE,KNEE+1).sub(mid(a3,p,ANK,ANK+1));a2.addScaledVector(a1,-a2.dot(a1));if(a2.lengthSq()<1e-6)a2.copy(Y);a2.normalize();
  b.q.setFromRotationMatrix(m1.makeBasis(a1,a2,a4.crossVectors(a1,a2))).multiply(b.inv);b.c.copy(a3).sub(a4.copy(b.mid).applyQuaternion(b.q))}
 // A rotation of the board as three angles: where it points, how far its nose rises, how it is rolled about its length. Blending these
 // instead of the rotation as a whole turns the board flat on the snow; its nose never swings down through it.
 const lie=[0,0,0],eul=new T.Euler();
 function turns(q,o){a1.set(0,0,1).applyQuaternion(q);o[0]=Math.atan2(a1.x,a1.z);o[1]=Math.asin(clamp(a1.y,-1,1));q1.setFromEuler(eul.set(-o[1],o[0],0,'YXZ')).invert().multiply(q);o[2]=wrapA(2*Math.atan2(q1.z,q1.w));return o}
 // Knees over a board bend where the boots allow it: up from the deck and towards the toes, so both legs always stay side by side.
 // o = way from the middle of the leg to its knee. A knee that would end in the snow swings up around the leg.
 function boardKnee(hp,ak,q,k,o){a1.set(0,0,1).applyQuaternion(bindings[k].quaternion).applyQuaternion(q).multiplyScalar(.6);a2.set(0,1,0).applyQuaternion(q);return o.addVectors(a1,a2).normalize()}
 function kneeUp(hp,ak,o){c3.subVectors(ak,hp);const d=clamp(c3.length(),.05,LEN.th+LEN.sh-.003);c3.normalize();const ca=(LEN.th**2+d*d-LEN.sh**2)/(2*LEN.th*d),sa=Math.sqrt(Math.max(0,1-ca*ca))*LEN.th;
  c4.set(0,1,0).addScaledVector(c3,-c3.y);const l=c4.length();if(l<.05||sa<.03)return;c4.multiplyScalar(1/l);o.addScaledVector(c3,-o.dot(c3)).normalize();
  // Height of the knee: hp.y + ca·th·axis.y + sa·(o·up). Only as much of the swing as it takes to keep .09 m.
  const need=clamp((.09-hp.y-ca*LEN.th*c3.y)/(sa*l),-1,.98),has=o.dot(c4);if(has>=need)return;c5.copy(o).addScaledVector(c4,-has);const r=c5.length();if(r<1e-3)c5.crossVectors(c3,c4);else c5.multiplyScalar(1/r);
  o.copy(c4).multiplyScalar(need).addScaledVector(c5,Math.sqrt(1-need*need))}
 // The bend of a knee or elbow turns about the limb at a limited pace. Nearly straight limbs have no clear bend of their own;
 // up to 1.8.54 it jumped to the other side from one frame to the next, which looked like shaking.
 function bend(st,i,axis,want,dt,out){const h=st.h[i];a1.copy(want).addScaledVector(axis,-want.dot(axis));if(a1.lengthSq()<1e-8)a1.set(axis.y,-axis.x,.01);a1.normalize();
  if(h.lengthSq()<.5)out.copy(a1);else{out.copy(h).applyQuaternion(qInv);out.addScaledVector(axis,-out.dot(axis));if(out.lengthSq()<1e-4)out.copy(a1);out.normalize();
   const w=Math.atan2(a2.crossVectors(out,a1).dot(axis),out.dot(a1));out.applyAxisAngle(axis,clamp(w*(1-Math.exp(-11*dt)),-8*dt,8*dt))}
  h.copy(out).applyQuaternion(qi);return out}
 // Arms reach around the body, never through it (since 1.8.56): chest, hips, head and legs are solid capsules [a, b, radius].
 // A hand that would end inside is led along the surface, an elbow turns to the side where the arm has room.
 const CAPS=Array.from({length:9},()=>[V(),V(),0]),c1=V(),c2=V(),c3=V(),c4=V(),c5=V(),c6=V(),want=V(),ha=V(),hl=V(),outw=V();
 function solids(pq,pel,cq,che){for(const [i,x] of [[0,-.055],[1,.055]]){const c=CAPS[i],h=CAPS[i+2];c[0].set(x,-.07,0).applyQuaternion(cq).add(che);c[1].set(x,.2,0).applyQuaternion(cq).add(che);c[2]=.135;h[0].set(x,-.04,0).applyQuaternion(pq).add(pel);h[1].set(x,.12,0).applyQuaternion(pq).add(pel);h[2]=.135}
  CAPS[4][0].set(0,.46,0).applyQuaternion(cq).add(che);CAPS[4][1].set(0,.48,0).applyQuaternion(cq).add(che);CAPS[4][2]=.13}
 // How deep a ball at q lies in capsule c; c1 is then the way out.
 const inside=(q,r,c)=>{c2.subVectors(c[1],c[0]);const t=clamp(c1.subVectors(q,c[0]).dot(c2)/(c2.lengthSq()||1),0,1);c1.addScaledVector(c2,-t);return c[2]+r-c1.length()};
 function clearHand(q,sh){for(let n=0;n<4;n++){let hit=false;for(let i=0;i<9;i++){const d=inside(q,.05,CAPS[i]);if(d>.002){hit=true;c1.normalize();/* round the outer side of the body, never stuck in front of it */if(i<4)c1.addScaledVector(outw,.5).normalize();q.addScaledVector(c1,d*1.05)}}
   c1.subVectors(q,sh);const l=c1.length();if(l>.545)q.copy(sh).addScaledVector(c1,.545/l);if(!hit)break}}
 function clearElbow(sh,hd,hint,last,out){c3.subVectors(hd,sh);const d=clamp(c3.length(),.05,LEN.ua+LEN.fa-.003);c3.normalize();c4.copy(hint).addScaledVector(c3,-hint.dot(c3));if(c4.lengthSq()<1e-8)return out.copy(hint);c4.normalize();
  const ca=(LEN.ua**2+d*d-LEN.fa**2)/(2*LEN.ua*d),sa=Math.sqrt(Math.max(0,1-ca*ca));let best=1e9;
  for(let i=0;i<18;i++){const w=(i%2?1:-1)*((i+1)>>1)*PI/9;c5.copy(c4).applyAxisAngle(c3,w);c6.copy(sh).addScaledVector(c3,ca*LEN.ua).addScaledVector(c5,sa*LEN.ua);let cost=.0004*(1-Math.cos(w))+.0005*(1-c5.dot(last));
   for(let j=0;j<5;j++){j<2?want.lerpVectors(sh,c6,.68+.32*j):want.lerpVectors(c6,hd,(j-1)*.27);for(let m=0;m<9;m++){const e=inside(want,j<1&&m<4?.02:.05,CAPS[m]);if(e>0)cost+=e*e}}
   if(cost<best){best=cost;out.copy(c5)}}return out}
 // The same for a knee: away from the chest and from the other leg (o: how many capsules count).
 function clearKnee(hp,ak,hint,last,o,out){c3.subVectors(ak,hp);const d=clamp(c3.length(),.05,LEN.th+LEN.sh-.003);c3.normalize();c4.copy(hint).addScaledVector(c3,-hint.dot(c3));if(c4.lengthSq()<1e-8)return out.copy(hint);c4.normalize();
  const ca=(LEN.th**2+d*d-LEN.sh**2)/(2*LEN.th*d),sa=Math.sqrt(Math.max(0,1-ca*ca));let best=1e9;
  for(let i=0;i<13;i++){const w=(i%2?1:-1)*((i+1)>>1)*PI/12;c5.copy(c4).applyAxisAngle(c3,w);c6.copy(hp).addScaledVector(c3,ca*LEN.th).addScaledVector(c5,sa*LEN.th);let cost=.002*(1-Math.cos(w))+.001*(1-c5.dot(last));
   for(let j=0;j<4;j++){j<2?want.lerpVectors(hp,c6,.6+.4*j):want.lerpVectors(c6,ak,(j-1)*.4);for(let m=0;m<o;m++){const c=CAPS[m<4?m:m===4?5:7],e=inside(want,.08,c);if(e>0)cost+=e*e}}
   if(cost<best){best=cost;out.copy(c5)}}return out}
 // What is still inside with the elbow where it is now: the hand gives way by as much.
 function giveWay(sh,hd,hint){c3.subVectors(hd,sh);const d=clamp(c3.length(),.05,LEN.ua+LEN.fa-.003);c3.normalize();c5.copy(hint).addScaledVector(c3,-hint.dot(c3)).normalize();
  const ca=(LEN.ua**2+d*d-LEN.fa**2)/(2*LEN.ua*d),sa=Math.sqrt(Math.max(0,1-ca*ca));c6.copy(sh).addScaledVector(c3,ca*LEN.ua).addScaledVector(c5,sa*LEN.ua);c4.set(0,0,0);
  for(let j=1;j<5;j++){j<2?want.copy(c6):want.lerpVectors(c6,hd,(j-1)*.27);for(const c of CAPS){const e=inside(want,.045,c);if(e>.01)c4.addScaledVector(c1.normalize(),e*.6)}}
  if(c4.lengthSq()<1e-6)return false;hd.add(c4.clampLength(0,.12));clearHand(hd,sh);return true}
 const T0={pel:V(),pelQ:Q(),che:V(),cheQ:Q(),knee:[V(),V()],ank:[V(),V()],elb:[V(),V()],hand:[V(),V()],ski:[Q(),Q()],pole:[Q(),Q()],head:Q(),deck:V(),deckQ:Q()},ride={pel:V(),pq:Q(),cq:Q(),hand:[V(),V()]};
 const L=Array.from({length:N},V),pel=V(),che=V(),pq=Q(),cq=Q(),hp=V(),ak=V(),kn=V(),sh=V(),hd=V(),el=V(),hint=V(),axis=V(),pl=V(),qInv=Q(),outK=V(),outE=V(),Yp=V(),XL=V();
 function after(dt,a){
  const st=states.get(a.BONES);if(!st)return;const {P:B,BONES,SK}=a,own=B===P,node=BONES[0].parent,rootP=node.parent.parent.position,fall=B.mode==='crash';
  st.a=a;const jump=a1.subVectors(rootP,st.base);if(jump.length()>7+dt*60){finish(st);return}
  if(!fall)st.out=true;
  // The own base is the point on the snow, without the sinking in: measured the same way, or the joints would drift down in deep snow.
  if(own)jump.y=B.p.y-st.base.y;
  const left=own&&fall?B.crashT:st.dur-st.t0;st.t0+=dt;if(!own&&st.u===0&&st.base.y>hAt(st.base.x,st.base.z)+.5)st.t0=Math.min(st.t0,st.dur-RISE-.7);
  st.left=left;const rising=st.u>0||st.out||left<RISE;
  if(rising){for(const q of st.p)q.add(jump);st.u=st.out?st.u+dt/.24:Math.max(st.u,clamp((RISE-left)/RISE,0,.97))}
  st.base.copy(rootP);st.off=(B.rise||0)-(B.sink||0);if(own)st.base.y=B.p.y;
  if(st.u>=1){finish(st);return}
  node.updateWorldMatrix(true,false);const M=node.matrixWorld;inv.copy(M).invert();
  if(!rising&&dt>0){
   st.hits=0;st.touch=false;const n=Math.min(12,Math.max(1,Math.ceil(dt/.0085)));for(let i=0;i<n;i++)step(st,dt/n);
   snow(st,dt,own);
   const f=1-Math.exp(-dt*26);for(let i=0;i<st.n;i++)st.s[i].lerp(a1.subVectors(st.p[i],st.base),f)
  }
  // The trough follows the body until it really lies still, also when getting up has already begun.
  if(dt>0&&!st.rose){const far=st.base.distanceTo(cam.position);if(far<90&&(!rising||!st.out&&st.u<.25&&B.v.length()>.4))trough(st,far);else{st.rose=rising;trough0(st)}}
  const p=st.p;M.decompose(a1,qi,a2);qInv.copy(qi).invert();
  for(let i=0;i<st.n;i++)L[i].copy(st.s[i]).add(st.base).applyMatrix4(inv);
  // The normal pose, as poseRider has just left it: where getting up leads to.
  const end=(o,i,l)=>o.set(0,l,0).applyQuaternion(BONES[i].quaternion).add(BONES[i].position);
  T0.pel.copy(BONES[BI.pel].position);T0.pelQ.copy(BONES[BI.pel].quaternion);T0.che.copy(BONES[BI.che].position);T0.cheQ.copy(BONES[BI.che].quaternion);T0.head.copy(SK.head.quaternion);T0.deck.copy(a.deck.position);T0.deckQ.copy(a.deck.quaternion);
  for(let k=0;k<2;k++){T0.knee[k].copy(BONES[BI.sh[k]].position);end(T0.ank[k],BI.sh[k],LEN.sh);T0.elb[k].copy(BONES[BI.fa[k]].position);end(T0.hand[k],BI.fa[k],LEN.fa);T0.ski[k].copy(SK.ski[k].quaternion);T0.pole[k].copy(SK.pole[k].quaternion)}
  // Getting up: three moves that flow into each other, feet first, then hips, back and head.
  const u=st.u,boarding=a.gear.board===1,part=(from,to,late=0)=>sstep(from+late,to+late,u),w1=part(0,.42),w2=part(.42,.7),w3=part(.66,.97),wf=part(.02,.38),wh=part(.68,1);
  if(u>0&&(!st.hs||!own&&u<.08)){a1.set(1,0,0).applyQuaternion(qi);normalAt(st.base.x,st.base.z,nrm);const d=-(a1.x*nrm.x+a1.z*nrm.z);st.hs=Math.abs(d)>.03?Math.sign(d):st.hs||(boarding?-1:st.sgn)}
  const [K1,K2]=(u>0&&keys(st.hs,boarding),KEY),flow=(o,a,b,c,l=0)=>o.lerp(a,part(0,.42,l)).lerp(b,part(.42,.7,l)).lerp(c,part(.66,.97,l)),turn=(o,a,b,c,l=0)=>o.slerp(a,part(0,.42,l)).slerp(b,part(.42,.7,l)).slerp(c,part(.66,.97,l));
  axes(L);XL.copy(X);
  // Hips tilt with the thighs, so the back stays round when the legs come up.
  a3.subVectors(L[KNEE],L[HIP]).add(a4.subVectors(L[KNEE+1],L[HIP+1])).normalize();Yp.copy(Y).addScaledVector(a3,-.3);Yp.addScaledVector(X,-Yp.dot(X)).normalize();
  pq.setFromRotationMatrix(m1.makeBasis(X,Yp,a4.crossVectors(X,Yp)));pel.copy(mid(a1,L,0,1)).addScaledVector(Yp,-LEN.hipY);
  a3.copy(Y).addScaledVector(Xc,-Y.dot(Xc)).normalize();cq.setFromRotationMatrix(m1.makeBasis(Xc,a3,a4.crossVectors(Xc,a3)));che.copy(mid(a1,L,2,3)).addScaledVector(a3,-LEN.shY).addScaledVector(a4,.01);
  a1.subVectors(L[HEAD],mid(a2,L,2,3)).normalize().applyQuaternion(q1.copy(cq).invert());q2.setFromUnitVectors(up0,a1);if(q2.w<.93)q2.slerp(q1.identity(),1-Math.acos(.93)/Math.acos(clamp(q2.w,-1,1)));
  if(boarding){const b=st.board;deckOf(L,b);a.deck.quaternion.copy(b.q);a.deck.position.copy(b.c);
   if(u>0){
    // Board and body turn as one piece into the first position: everything is measured from the deck, so hips and feet never turn
    // against each other (up to 1.8.62 they did, and the legs went through one another).
    const o=ride,w=w1,D=a.deck.quaternion,C=a.deck.position,rel=(x,y,c,q)=>x.copy(y).sub(c).applyQuaternion(q);q1.copy(b.q).invert();q2.copy(K1.deckQ).invert();
    rel(o.pel,pel,b.c,q1).lerp(rel(a1,K1.pel,K1.deck,q2),w);o.pq.copy(q1).multiply(pq).slerp(q3.copy(q2).multiply(K1.pelQ),w);o.cq.copy(q1).multiply(cq).slerp(q3.copy(q2).multiply(K1.cheQ),w);
    for(let k=0;k<2;k++)rel(o.hand[k],L[HAND+k],b.c,q1).lerp(rel(a1,K1.hand[k],K1.deck,q2),w);
    const to=st.hs<0?.85:-1.4,t=turns(b.q,lie),was=st.lie||=[t[0],0,to+wrapA(t[2]-to)];
    for(const i of [0,2])t[i]=was[i]+=wrapA(t[i]-was[i]);// always the same way round, also at half a turn
    D.setFromEuler(eul.set(-t[1]*(1-w),t[0]*(1-w),0,'YXZ')).multiply(q3.setFromAxisAngle(a1.set(0,0,1),lerp(t[2],to,w)));C.lerp(K1.deck,w);
    // While it turns no corner of the board dips into the snow.
    let low=0;for(const x of [-.15,.15])for(const z of [-.78,.78])low=Math.min(low,a1.set(x,0,z).applyQuaternion(D).y+C.y);C.y-=low*Math.min(1,u*9);
    const back=(x,y)=>x.copy(y).applyQuaternion(D).add(C),y0=lerp(pel.y,K1.pel.y,w)+.16*Math.sin(PI*w);back(pel,o.pel);pq.copy(D).multiply(o.pq);cq.copy(D).multiply(o.cq);for(let k=0;k<2;k++)back(L[HAND+k],o.hand[k]);
    // The hips stay down on the snow while the legs with the board come around, never further from the feet than the legs are long.
    pel.y=lerp(pel.y,clamp(pel.y,.14,Math.max(.14,y0)),Math.min(1,u*9));
    for(let n=0;n<3;n++)for(let k=0;k<2;k++){a1.set((k?-1:1)*LEN.hipX,LEN.hipY,0).applyQuaternion(pq).add(pel);a2.copy(b.A[k]).applyQuaternion(D).add(C).sub(a1);const l=a2.length()||1,x=l>.83?l-.83:l<.3?l-.3:0;if(x){a2.multiplyScalar(x/l);if(x<0)a2.y=0;pel.add(a2)}}
    D.slerp(K2.deckQ,w2).slerp(T0.deckQ,w3);C.lerp(K2.deck,w2).lerp(T0.deck,w3);pel.lerp(K2.pel,w2).lerp(T0.pel,w3);pq.slerp(K2.pelQ,w2).slerp(T0.pelQ,w3);cq.slerp(K2.cheQ,w2).slerp(T0.cheQ,w3)}
  }else if(u>0){flow(pel,K1.pel,K2.pel,T0.pel);turn(pq,K1.pelQ,K2.pelQ,T0.pelQ);turn(cq,K1.cheQ,K2.cheQ,T0.cheQ,.03)}
  // Hips and chest stay one body while both are on their way.
  a1.set(0,LEN.lum,0).applyQuaternion(pq).add(pel);a2.set(0,LEN.chest,0).applyQuaternion(cq).add(a1);if(u>0)che.lerp(a2,Math.min(1,u*6)).lerp(T0.che,w3);
  BONES[BI.pel].position.copy(pel);BONES[BI.pel].quaternion.copy(pq);BONES[BI.che].position.copy(che);BONES[BI.che].quaternion.copy(cq);SK.head.quaternion.copy(q2.slerp(T0.head,wh));
  solids(pq,pel,cq,che);const free=1-sstep(.86,1,u);
  for(let k=0;k<2;k++){const s=k?-1:1;
   hp.set(s*LEN.hipX,LEN.hipY,0).applyQuaternion(pq).add(pel);
   if(boarding)ak.copy(st.board.A[k]).applyQuaternion(a.deck.quaternion).add(a.deck.position);else{ak.copy(L[ANK+k]);if(u>0){a1.copy(T0.ank[k]);if(a.gear.board===2)a1.set(s*.14,.11,-.02).lerp(T0.ank[k],w3);ak.lerp(a1,wf);ak.y+=.12*Math.sin(PI*wf)}}
   axis.subVectors(ak,hp).normalize();kn.addVectors(L[HIP+k],L[ANK+k]).multiplyScalar(-.5).add(L[KNEE+k]).addScaledVector(a1.crossVectors(axis,XL),.1);
   const toEnd=o=>o.set(s*LEN.hipX,LEN.hipY,0).applyQuaternion(T0.pelQ).add(T0.pel).add(T0.ank[k]).multiplyScalar(-.5).add(T0.knee[k]).normalize();
   if(boarding&&u>0){boardKnee(hp,ak,a.deck.quaternion,k,ha);kneeUp(hp,ak,ha);ha.lerp(kn.normalize(),1-sstep(0,.12,u)).lerp(toEnd(a2),sstep(.86,1,u))}
   else{if(u>0)kn.normalize().lerp(K1.knee[k],w1).lerp(toEnd(a2),w3);
    clearKnee(hp,ak,kn,hl.copy(st.h[k]).applyQuaternion(qInv),k?6:4,ha);if(free<1)ha.lerp(kn.normalize(),1-free)}
   bend(st,k,axis,ha,dt,hint);pl.crossVectors(hint,axis);/* plane of the limb: gives every bone a clear front, even in a fully bent joint */
   ik2(hp,ak,LEN.th,LEN.sh,hint,outK,outE);
   a1.subVectors(outK,hp).normalize();a2.crossVectors(a1,pl);setBone(BI.th[k],hp,outK,a2,BONES);
   a1.subVectors(outE,outK).normalize();a2.crossVectors(a1,pl);setBone(BI.sh[k],outK,outE,a2,BONES);
   a1.subVectors(outK,outE).normalize();
   if(boarding){const g=a.bootGaiters[k];g.position.copy(outE).addScaledVector(a1,.075);g.quaternion.setFromUnitVectors(up0,a1);g.scale.y=.182}
   else{
    if(st.n>15){a3.subVectors(L[FRONT+k],L[BACK+k]).normalize();a2.copy(a1).addScaledVector(a3,-a1.dot(a3)).normalize();q1.setFromRotationMatrix(m1.makeBasis(a4.crossVectors(a2,a3),a2,a3)).slerp(T0.ski[k],wf)}else{
    // Stiff boots: the foot follows the shin, which leans a little forward in it.
    frame(q1,a1,a2.crossVectors(a4.copy(a1).negate(),pl));q1.multiply(q3.setFromAxisAngle(a3.set(1,0,0),-.26)).slerp(T0.ski[k],wf)}
    SK.ski[k].quaternion.copy(q1);SK.ski[k].position.copy(outE).sub(a3.set(0,.11,-.02).applyQuaternion(q1));
    a3.set(0,0,1).applyQuaternion(q1);frameMat(cufM,outE,cufD.subVectors(outK,outE),a3);cufM.decompose(SK.cuff[k].position,SK.cuff[k].quaternion,cufS)
   }
   const c=CAPS[5+k],e=CAPS[7+k];c[0].copy(hp);c[1].copy(outK);c[2]=.088;e[0].copy(outK);e[1].copy(outE);e[2]=.08
  }
  for(let k=0;k<2;k++){const s=k?-1:1;
   outw.set(s,0,0).applyQuaternion(cq);sh.set(s*LEN.shX,LEN.shY,-.01).applyQuaternion(cq).add(che);hd.copy(L[HAND+k]);if(u>0)boarding?hd.lerp(K2.hand[k],w2).lerp(T0.hand[k],w3):flow(hd,K1.hand[k],K2.hand[k],T0.hand[k],-.02);
   // From where the hand was in the last picture towards where it wants to be, around whatever is in between.
   {const o=st.hr[k];c5.copy(st.h[2+k]).applyQuaternion(qInv);if(st.held){c6.copy(o).applyQuaternion(qInv);c6.lerp(hd,1-Math.exp(-16*dt))}else c6.copy(hd);ha.copy(c6);clearHand(ha,sh);if(st.held)for(let i=0;i<4&&giveWay(sh,ha,hl.copy(c5));i++);o.copy(ha).applyQuaternion(qi);hd.lerp(ha,free)}
   axis.subVectors(hd,sh).normalize();el.addVectors(L[SHO+k],L[HAND+k]).multiplyScalar(-.5).add(L[ELB+k]).addScaledVector(a1.crossVectors(axis,Xc),-.08);
   if(u>0){a2.set(s*LEN.shX,LEN.shY,-.01).applyQuaternion(T0.cheQ).add(T0.che).add(T0.hand[k]).multiplyScalar(-.5).add(T0.elb[k]).normalize();el.normalize().lerp(a1.set(s*.55,-.1,-.8).applyQuaternion(cq),boarding?sstep(0,.12,u):w1).lerp(a2,w3)}
   axis.subVectors(hd,sh).normalize();clearElbow(sh,hd,el,hl.copy(st.h[2+k]).applyQuaternion(qInv),ha);if(free<1)ha.lerp(el.normalize(),1-free);
   bend(st,2+k,axis,ha,dt,hint);pl.crossVectors(hint,axis);/* plane of the limb: gives every bone a clear front, even in a fully bent joint */
   ik2(sh,hd,LEN.ua,LEN.fa,hint,outK,outE);
   a1.subVectors(outK,sh).normalize();a2.crossVectors(a1,pl);setBone(BI.ua[k],sh,outK,a2,BONES);
   a1.subVectors(outE,outK).normalize();a2.crossVectors(a1,pl);setBone(BI.fa[k],outK,outE,a2,BONES);
   SK.pole[k].position.copy(outE).addScaledVector(a1,.075);
   if(!a.gear.board){a2.subVectors(L[TIP+k],L[HAND+k]).normalize();SK.pole[k].quaternion.setFromUnitVectors(DOWNV,a2).slerp(T0.pole[k],wh)}
  }
  st.held=true;
  if(st.sled){const t=st.sled,w=sstep(.42,.9,u);t.o.parent.updateWorldMatrix(true,false);inv.copy(t.o.parent.matrixWorld).invert();t.o.parent.matrixWorld.decompose(a1,q1,a2);
   t.o.position.set(0,.95,0).applyQuaternion(t.q).add(t.c).applyMatrix4(inv).lerp(t.p0,w);t.o.quaternion.copy(q1.invert()).multiply(t.q).slerp(t.q0,w)}
  if(own){const e=st.eye;a1.copy(st.s[HEAD]).add(st.base);e.x=a1.x;e.z=a1.z;e.y=a1.y+.12;axes(st.s);e.roll=clamp(-X.y,-1,1)*.45;e.w=sstep(0,.16,st.t)*(1-sstep(.3,.95,u))}
 }
 // The trough the body leaves (since 1.8.61): a flat band on firm snow, a real dent in deep snow, both as wide as the body lies there.
 const LIMBS=[[0,2,.15],[1,3,.15],[0,5,.09],[1,6,.09],[5,7,.07],[6,8,.07],[2,11,.055],[3,12,.055],[4,4,.12]];let falls=0;
 function trough(st,far){
  st.key||='f'+ ++falls;const p=st.p,pts=[],B=st.a.P,cut=st.off<-.025&&far<45;
  // Skimming just above the snow still counts, and a trough that has begun goes on over short hops.
  const hop=st.mark?.24:.12;for(let i=0;i<13;i++)if(p[i].y<hAt(p[i].x,p[i].z)+st.off+RAD[i]+hop)pts.push([p[i].x,p[i].z,RAD[i]+.02]);
  // A single hand or foot is no trough yet.
  const body=st.mark=pts.length>2;let x=0,z=0;for(let i=0;i<4;i++){x+=p[i].x/4;z+=p[i].z/4}
  fallTrack(st.key,x,z,B.v.x,B.v.z,body?pts:[],cut);
  if(cut)Powder.body(st.key,LIMBS.map(([a,b,r])=>[p[a],p[b],r]).concat(soles(st)));
  // Until the body lies there, skis, board or boots scrape over the snow.
  if(!cut&&(!body||(fallWay[st.key]?.way||0)<.7))edges(st);else noEdges(st);
  // The snowmobile slides on by itself and leaves its own track.
  if(st.sled){const s=st.sled,k=st.key+'s',sp=Math.hypot(s.v.x,s.v.z);if(sp<.8||s.c.y>hAt(s.c.x,s.c.z)+.35){if(trPrev[k])delete trPrev[k];return}
   a1.set(0,0,1).applyQuaternion(s.q);const side=Math.abs(a1.x*s.v.z-a1.z*s.v.x)/sp/(Math.hypot(a1.x,a1.z)||1),was=trPrev[k];trkCut=0;
   if(!was||Math.hypot(s.c.x-was.x,s.c.z-was.z)>.3)trkSeg(k,side>(was?.kind==='scrape'?.25:.4)?'scrape':'sled',s.c.x,s.c.z,1.28+.5*side,.95)}
 }
 // Both ends of what is under the feet: skis, board or boots, with half its width.
 const ENDS=[[V(),V(),.06],[V(),V(),.06]],BOARD=[[V(),V(),.14]];
 function soles(st){
  const p=st.p,sport=st.sled?2:st.a.gear.board;if(sport===2)return [];
  if(sport===1){const [a,b]=BOARD[0];b.subVectors(p[ANK+1],p[ANK]).normalize().multiplyScalar(.5);a.copy(p[ANK]).add(p[ANK+1]).multiplyScalar(.5);b.add(a);a.multiplyScalar(2).sub(b);return BOARD}
  for(let i=0;i<2;i++){const [a,b]=ENDS[i];if(sport===0){a.copy(p[FRONT+i]);b.copy(p[BACK+i])}else{a.copy(p[ANK+i]);b.copy(a)}}return ENDS
 }
 const e0=V(),e1=V(),noEdges=st=>{endEdge(st,'e0');endEdge(st,'e1')};
 // A scrape runs out over half a metre.
 function endEdge(st,i){const k=st.key+i,o=trPrev[k],v=st.a.P.v,l=Math.hypot(v.x,v.z);if(!o)return;if(o.str>0&&l>.3){trkCut=0;trkSeg(k,'scrape',o.x+v.x/l*.5,o.z+v.z/l*.5,o.w*.75,0)}delete trPrev[k]}
 function edges(st){
  const v=st.a.P.v,l=Math.hypot(v.x,v.z),sport=st.a.gear.board,list=soles(st);if(l<1.2||!list.length){noEdges(st);return}
  const ux=-v.z/l,uz=v.x/l,low=(q,h)=>q.y<hAt(q.x,q.z)+st.off+h;
  for(let i=0;i<list.length;i++){const k=st.key+'e'+i,h=sport===1?.2:sport?RAD[ANK]+.06:.09;e0.copy(list[i][0]);e1.copy(list[i][1]);
   const a=low(e0,h),b=low(e1,h);if(!a&&!b){endEdge(st,'e'+i);continue}
   if(!a)e0.lerp(e1,.8);else if(!b)e1.lerp(e0,.8);
   let x=(e0.x+e1.x)/2,z=(e0.z+e1.z)/2;const was=trPrev[k];let w=clamp(Math.abs((e1.x-e0.x)*ux+(e1.z-e0.z)*uz)*1.15+.16,.2,1.6),str=0;
   if(was){const m=Math.hypot(x-was.x,z-was.z);if(m<.22)continue;
    // One end lifts, the other digs in: the mark drifts over there, it never jumps sideways.
    const side=(x-was.x)*ux+(z-was.z)*uz,off=clamp(side,-.3*m,.3*m)-side;x+=ux*off;z+=uz*off;w=clamp(w,was.w-.3*m,was.w+.3*m);str=Math.min(.85,was.str+.6*m)}
   trkCut=0;trkSeg(k,'scrape',x,z,w,str)}
 }
 function trough0(st){if(st.key){noEdges(st);fallEnd(st.key);delete trPrev[st.key+'s'];Powder.forget(st.key)}}
 // Snow flies where the body hits, and a plume runs along while it slides.
 function snow(st,dt,own){
  const B=st.a.P,sp=B.v.length(),far=st.base.distanceTo(cam.position);if(far>90||!snowHere(st.base.x,st.base.z))return;
  if(st.hits>1.6&&st.t-st.hitAt>.28){st.hitAt=st.t;const hard=Math.min(9,st.hits);landPuff(st.hitP,B.v,hard*.4,.12+(B.deep||0)*.6);burst(MOBILE?4:Math.round(5+hard*2.2),st.hitP,B.v,1.6+hard*.3,.5);if(own){sfx.land(Math.min(9,hard*1.1));if(hard>4)camShake=Math.max(camShake,.018*hard)}}
  if(!st.touch||sp<2.5)return;st.acc+=dt*Math.min(60,sp*(MOBILE?1.4:3.4))*(far>40?.4:1);
  while(st.acc>1){st.acc--;const q=st.p[[0,1,2,3,7,8,5,6][R()*8|0]];if(q.y>hAt(q.x,q.z)+.32)continue;const soft=R()<.45?1:0;emit(q.x+(R()-.5)*.3,q.y,q.z+(R()-.5)*.3,B.v.x*.55,.8+R()*(1+sp*.11),B.v.z*.55,1.6+sp*.06,soft?.75+.5*(B.deep||0):.075,soft?1.4:.9,soft,soft?.24:.9)}
 }
 return {fallTime,RISE,side,up:b=>states.get(b)?.u||0,before,after,on:a=>states.has(a),clear(a){const st=states.get(a);if(st)finish(st)},eye(){const st=states.get(BONES);return st&&st.eye.w>0?st.eye:null},states}
})();
