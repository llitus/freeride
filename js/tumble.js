// Freeride · Falls (since 1.8.54): the body of a fallen rider is a chain of joints with weight. It is thrown by the speed and
// spin of the crash, hits the snow, slides, rolls, protects itself with its arms and gets up again. Bindings let go of the skis,
// the snowboard stays on the feet, the snowmobile rolls on without its rider.
// P.p stays the truth for game and network; the body only follows it. Everything here is picture, for the own rider and for friends.
const Tumble=(()=>{
 const RISE=.8,states=new Map(),R=Math.random;// RISE: seconds for getting up, the last part of a fall
 const fallTime=sp=>1.75+Math.min(.65,sp*.024);
 // Joints: hips, shoulders, head, knees, ankles, elbows, hands, ends of the poles or of the board. Even = side k 0 (s=1).
 const HIP=0,SHO=2,HEAD=4,KNEE=5,ANK=7,ELB=9,HAND=11,TIP=13,N=15;
 const INV=[.45,.45,.5,.5,1,.9,.9,1.2,1.2,1.7,1.7,2,2,7,7],RAD=[.12,.12,.12,.12,.13,.075,.075,.1,.1,.05,.05,.05,.05,.015,.015];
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
  const board=a.gear.board,st={a,p,t:0,u:0,dur:fallTime(sp),out:false,hits:0,hitAt:0,acc:0,seed:R()*99,sgn:R()<.5?-1:1,air:0,skis:[],sled:null,board:null,sp,eye:{y:0,roll:0,x:0,z:0},links:LINKS.slice(),base:frameP.clone()};
  if(board===1){
   a1.subVectors(p[ANK],p[ANK+1]).normalize();for(const k of [0,1])p[TIP+k].copy(p[ANK+k]).addScaledVector(a1,k?-.52:.52);
   for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const I=[7,8,13,14][i],J=[7,8,13,14][j],d=p[I].distanceTo(p[J]);st.links.push([I,J,d,d,1])}
   // Where the ankles sit on the deck, as a line and its middle.
   const A=[0,1].map(k=>ankleSockets[k].clone().applyQuaternion(bindings[k].quaternion).add(bindings[k].position)),x=A[0].clone().sub(A[1]).normalize(),y=new V3(0,1,0);y.addScaledVector(x,-y.dot(x)).normalize();
   st.board={A,mid:A[0].clone().add(A[1]).multiplyScalar(.5),inv:Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y))).invert(),q:Q(),c:V()}
  }else for(const k of [0,1]){a1.copy(SK.pole[k].position).add(a2.set(0,-1.12,0).applyQuaternion(SK.pole[k].quaternion)).applyMatrix4(M);p[TIP+k].copy(a1);if(board)p[TIP+k].copy(p[HAND+k]);const d=board?.02:1.1;st.links.push([HAND+k,TIP+k,d,d,1])}
  // Turning: head first over the feet, plus what the rider was doing in the air.
  const w=V(),dir=a3.set(P.v.x,0,P.v.z);if(dir.lengthSq()<1)dir.set(Math.sin(P.yaw||0),0,Math.cos(P.yaw||0));dir.normalize();
  w.crossVectors(up0,dir).multiplyScalar(2.2+Math.min(3.6,st.sp*.17));w.addScaledVector(dir,st.sgn*(1+R()*2)).y+=st.sgn*(.6+R()*1.8);
  w.y+=clamp(P.spinV||0,-9,9)*.45;w.addScaledVector(a4.set(1,0,0).transformDirection(M),clamp(P.flipV||0,-9,9)*.45);
  mid(com,p,0,1).add(mid(a1,p,2,3)).multiplyScalar(.5);
  st.v=p.map(x=>a1.subVectors(x,com).cross(w).negate().add(P.v).clone());for(const v of st.v)v.y+=.5;st.o=p.map(x=>x.clone());
  if(!board){
   for(const k of [0,1]){const o=new T.Group(),src=SK.ski[k];w.set((R()-.5)*7,(R()-.5)*9,(R()-.5)*7);a2.copy(P.v).multiplyScalar(.62+.3*R());a2.x+=(R()-.5)*3;a2.z+=(R()-.5)*3;a2.y+=.8+R()*Math.min(3,.6+st.sp*.12);
    const t=thing(o,src,a2,w);for(const m of src.children.filter(m=>!m.userData.boot))o.add(m);t.home=src;t.wait=k===(st.sgn>0?0:1)?0:.1+.16*R();scene.add(o);st.skis.push(t)}
  }
  if(board===2&&a.sled){const g=a.sled;st.sled=thing(g,g,a2.copy(P.v).multiplyScalar(.92).addScaledVector(a4.crossVectors(up0,a3),st.sgn*(3+Math.min(3.5,st.sp*.2))),w.set(0,st.sgn*(1+R()*1.2),0).addScaledVector(a3,st.sgn*-1.6));st.sled.p0=g.position.clone();st.sled.q0=g.quaternion.clone();st.sled.l=1.05;
   // Its group hangs at hip height, it slides on what lies .95 m below.
   st.sled.c.add(a1.set(0,-.95,0).applyQuaternion(st.sled.q))}
  return st
 }
 function finish(st){
  for(const t of st.skis){while(t.o.children.length)t.home.add(t.o.children[0]);t.o.parent?.remove(t.o)}
  // Skis come before the boots in their group, as they were built.
  for(const t of st.skis)t.home.children.sort((x,y)=>+!!x.userData.boot- +!!y.userData.boot);
  if(st.sled){st.sled.o.position.copy(st.sled.p0);st.sled.o.quaternion.copy(st.sled.q0)}
  states.delete(st.a.BONES)
 }

 // ---------- physics ----------
 function axes(p){X.subVectors(p[0],p[1]).normalize();mid(a1,p,0,1);mid(a2,p,2,3);Y.subVectors(a2,a1);Y.addScaledVector(X,-Y.dot(X)).normalize();Z.crossVectors(X,Y);Xc.subVectors(p[2],p[3]).normalize()}
 function step(st,h){
  const {p,o,v,a}=st,B=a.P,own=B===P,near=st.near;st.t+=h;
  const fast=clamp(cv.length()/9,0,1),low=lerp(3.2,7,1-fast);
  com.set(0,0,0);cv.set(0,0,0);let sum=0;for(let i=0;i<13;i++){const m=1/INV[i];sum+=m;com.addScaledVector(p[i],m);cv.addScaledVector(v[i],m)}com.multiplyScalar(1/sum);cv.multiplyScalar(1/sum);
  // The body stays with the point the game moves: a soft pull at its centre, none downwards while it lies on the snow.
  const ax=(st.base.x-com.x)*34+(B.v.x-cv.x)*8,az=(st.base.z-com.z)*34+(B.v.z-cv.z)*8,high=st.base.y-hAt(st.base.x,st.base.z)>.35,ay=high?(st.base.y+.75-com.y)*20+(B.v.y-cv.y)*6:0;
  for(let i=0;i<N;i++){o[i].copy(p[i]);v[i].x+=ax*h;v[i].z+=az*h;v[i].y+=(ay-G)*h;p[i].addScaledVector(v[i],h)}
  axes(p);
  // Muscles: legs half drawn in, arms out in front to break the fall; firmer on the snow than in the wild part.
  const k=1-Math.exp(-low*h),t=st.t*7+st.seed;
  for(let i=0;i<2;i++){const s=i?-1:1,b=st.sgn*s,fl=fast*.13;
   const pull=(j,from,x,y,z,f=1)=>{a3.copy(p[from]).addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(Z,z).sub(p[j]).multiplyScalar(k*f);p[j].add(a3);p[from].addScaledVector(a3,-.22)};
   pull(KNEE+i,HIP+i,s*.14,-.3+.09*b,.24+.1*b+fl*Math.sin(t+i*2));pull(ANK+i,HIP+i,s*.2,-.69+.12*b,.02-.1*b,.7);
   pull(ELB+i,SHO+i,s*.19,-.13+fl*Math.sin(t*1.1+i*2.4),.13,.8);pull(HAND+i,SHO+i,s*(.27+.06*b),.02+.12*b+fl*Math.cos(t*1.3+i*2),.35-.08*b,.8)}
  a3.copy(p[SHO]).add(p[SHO+1]).multiplyScalar(.5).addScaledVector(Y,.19).addScaledVector(Z,.05).sub(p[HEAD]).multiplyScalar(k*1.4);p[HEAD].add(a3);
  // Nobody slides through the snowmobile: it shoves the body aside.
  if(st.sled&&st.t>.12){const s=st.sled;q2.copy(s.q).invert();for(let i=0;i<13;i++){a1.subVectors(p[i],s.c).applyQuaternion(q2);if(Math.abs(a1.x)<.62&&Math.abs(a1.z)<1.35&&a1.y<.75&&a1.y>-.4)p[i].addScaledVector(a2.set(-st.sgn,0,0).applyQuaternion(s.q),.035)}}
  for(let n=0;n<6;n++){
   for(const [i,j,lo,hi,f] of st.links){a1.subVectors(p[j],p[i]);const d=a1.length()||1e-4,to=d<lo?lo:d>hi?hi:d;if(to===d)continue;const c=(d-to)/d/(INV[i]+INV[j])*f;p[i].addScaledVector(a1,c*INV[i]);p[j].addScaledVector(a1,-c*INV[j])}
   // Knees and elbows bend one way only, thighs do not fold backwards or across.
   if(n%2)for(let i=0;i<2;i++){const s=i?-1:1;
    a1.subVectors(p[ANK+i],p[HIP+i]).normalize();a2.crossVectors(a1,X).normalize();let e=.035-a3.subVectors(p[KNEE+i],p[HIP+i]).dot(a2);if(e>0){p[KNEE+i].addScaledVector(a2,e*.5);p[HIP+i].addScaledVector(a2,-e*.18);p[ANK+i].addScaledVector(a2,-e*.32)}
    a1.subVectors(p[HAND+i],p[SHO+i]).normalize();a2.crossVectors(a1,Xc).normalize();e=.02+a3.subVectors(p[ELB+i],p[SHO+i]).dot(a2);if(e>0){p[ELB+i].addScaledVector(a2,-e*.55);p[SHO+i].addScaledVector(a2,e*.12);p[HAND+i].addScaledVector(a2,e*.33)}
    a3.subVectors(p[KNEE+i],p[HIP+i]);e=-.17-a3.dot(Z);if(e>0){p[KNEE+i].addScaledVector(Z,e*.7);p[HIP+i].addScaledVector(Z,-e*.3)}
    const x=s*a3.dot(X),out=x<-.08?-.08-x:x>.27?.27-x:0;if(out)p[KNEE+i].addScaledVector(X,s*out*.8)}
   for(let i=0;i<N;i++)if(p[i].y<hAt(p[i].x,p[i].z)+st.off+RAD[i]+.6){
    const g=hAt(p[i].x,p[i].z)+st.off+RAD[i],pen=g-p[i].y;if(pen<=0)continue;
    normalAt(p[i].x,p[i].z,nrm);p[i].addScaledVector(nrm,pen*nrm.y);
    if(n!==5)continue;
    // Snow holds what is pressed into it: friction grows with the pressure, hands and feet dig in and turn the body over.
    a1.subVectors(p[i],o[i]);a2.copy(nrm).multiplyScalar(a1.dot(nrm));a1.sub(a2);const hard=-v[i].dot(nrm);p[i].addScaledVector(a1,-(1-Math.exp(-(i<5?2.4:i<9?5:4)*h)));
    st.touch=true;if(i<5&&hard>1.6&&hard>st.hits){st.hits=hard;st.hitP.copy(p[i])}}
  }
  for(let i=0;i<N;i++){v[i].subVectors(p[i],o[i]).multiplyScalar(1/h);const l=v[i].length();if(l>42)v[i].multiplyScalar(42/l);v[i].multiplyScalar(Math.exp(-.35*h))}
  for(const s of st.skis){if(st.t>s.wait)s.free=true;if(s.free)moveThing(s,h,.34,false)}
  if(st.sled)moveThing(st.sled,h,.42,true)
 }

 // ---------- before and after the normal pose ----------
 function before(a){
  const st=states.get(a.BONES),fall=a.P.mode==='crash';
  if(st&&(fall&&st.out||st.a.gear.board!==a.gear.board)){finish(st);if(!fall)return}
  if(fall&&!states.has(a.BONES)){const s=begin(a);s.hitP=V();s.t0=0;states.set(a.BONES,s)}
 }
 const T0={pel:V(),pelQ:Q(),che:V(),cheQ:Q(),knee:[V(),V()],ank:[V(),V()],elb:[V(),V()],hand:[V(),V()],ski:[Q(),Q()],pole:[Q(),Q()],head:Q(),deck:V(),deckQ:Q()};
 const L=Array.from({length:N},V),pel=V(),che=V(),pq=Q(),cq=Q(),hp=V(),ak=V(),kn=V(),sh=V(),hd=V(),el=V(),hint=V(),outK=V(),outE=V(),Yp=V(),XL=V();
 function after(dt,a){
  const st=states.get(a.BONES);if(!st)return;const {P:B,BONES,SK}=a,own=B===P,node=BONES[0].parent,rootP=node.parent.parent.position,fall=B.mode==='crash';
  st.a=a;const jump=a1.subVectors(rootP,st.base);if(jump.length()>7+dt*60){finish(st);return}
  if(!fall)st.out=true;
  const left=own&&fall?B.crashT:st.dur-st.t0;st.t0+=dt;if(!own&&st.u===0&&st.base.y>hAt(st.base.x,st.base.z)+.5)st.t0=Math.min(st.t0,st.dur-RISE-.7);
  const rising=st.u>0||st.out||left<RISE;
  if(rising){for(const q of st.p)q.add(jump);st.u=st.out?st.u+dt/.24:Math.max(st.u,clamp((RISE-left)/RISE,0,.97))}
  st.base.copy(rootP);st.off=(B.rise||0)-(B.sink||0);if(own)st.base.y=B.p.y;
  if(st.u>=1){finish(st);return}
  node.updateWorldMatrix(true,false);const M=node.matrixWorld;inv.copy(M).invert();
  if(!rising&&dt>0){
   st.hits=0;st.touch=false;const n=Math.min(12,Math.max(1,Math.ceil(dt/.0085)));for(let i=0;i<n;i++)step(st,dt/n);
   snow(st,dt,own)
  }else for(const s of st.skis)if(dt>0&&st.u<.05)moveThing(s,dt,.34,false);
  const p=st.p;M.decompose(a1,qi,a2);const qInv=qi.clone().invert();
  for(let i=0;i<N;i++)L[i].copy(p[i]).applyMatrix4(inv);
  // The normal pose, as poseRider has just left it: where getting up leads to.
  const end=(o,i,l)=>o.set(0,l,0).applyQuaternion(BONES[i].quaternion).add(BONES[i].position);
  T0.pel.copy(BONES[BI.pel].position);T0.pelQ.copy(BONES[BI.pel].quaternion);T0.che.copy(BONES[BI.che].position);T0.cheQ.copy(BONES[BI.che].quaternion);T0.head.copy(SK.head.quaternion);T0.deck.copy(a.deck.position);T0.deckQ.copy(a.deck.quaternion);
  for(let k=0;k<2;k++){T0.knee[k].copy(BONES[BI.sh[k]].position);end(T0.ank[k],BI.sh[k],LEN.sh);T0.elb[k].copy(BONES[BI.fa[k]].position);end(T0.hand[k],BI.fa[k],LEN.fa);T0.ski[k].copy(SK.ski[k].quaternion);T0.pole[k].copy(SK.pole[k].quaternion)}
  // Getting up: feet under the body, a hand on the snow, then hips, back and head.
  const u=st.u,wf=sstep(0,.5,u),wp=sstep(.08,.9,u),wc=sstep(.16,.96,u),wh=sstep(.3,1,u),prop=Math.sin(PI*clamp((u-.05)/.55,0,1));
  axes(L);XL.copy(X);
  // Hips tilt with the thighs, so the back stays round when the legs come up.
  a3.subVectors(L[KNEE],L[HIP]).add(a4.subVectors(L[KNEE+1],L[HIP+1])).normalize();Yp.copy(Y).addScaledVector(a3,-.3);Yp.addScaledVector(X,-Yp.dot(X)).normalize();
  pq.setFromRotationMatrix(m1.makeBasis(X,Yp,a4.crossVectors(X,Yp)));pel.copy(mid(a1,L,0,1)).addScaledVector(Yp,-LEN.hipY);
  a3.copy(Y).addScaledVector(Xc,-Y.dot(Xc)).normalize();cq.setFromRotationMatrix(m1.makeBasis(Xc,a3,a4.crossVectors(Xc,a3)));che.copy(mid(a1,L,2,3)).addScaledVector(a3,-LEN.shY).addScaledVector(a4,.01);
  a1.subVectors(L[HEAD],mid(a2,L,2,3)).normalize().applyQuaternion(q1.copy(cq).invert());q2.setFromUnitVectors(up0,a1);if(q2.w<.93)q2.slerp(q1.identity(),1-Math.acos(.93)/Math.acos(clamp(q2.w,-1,1)));
  pel.lerp(T0.pel,wp);pel.y+=0;pq.slerp(T0.pelQ,wp);che.lerp(T0.che,wc);cq.slerp(T0.cheQ,wc);
  // Hips and chest stay one body while both are on their way.
  a1.set(0,LEN.lum,0).applyQuaternion(pq).add(pel);a2.set(0,LEN.chest,0).applyQuaternion(cq).add(a1);che.lerp(a2,Math.min(1,u*6));
  BONES[BI.pel].position.copy(pel);BONES[BI.pel].quaternion.copy(pq);BONES[BI.che].position.copy(che);BONES[BI.che].quaternion.copy(cq);SK.head.quaternion.copy(q2.slerp(T0.head,wh));
  const boarding=a.gear.board===1;
  if(boarding){const b=st.board;
   a1.subVectors(L[ANK],L[ANK+1]).normalize();mid(a2,L,KNEE,KNEE+1).sub(mid(a3,L,ANK,ANK+1));a2.addScaledVector(a1,-a2.dot(a1));if(a2.lengthSq()<1e-6)a2.copy(Y);a2.normalize();
   b.q.setFromRotationMatrix(m1.makeBasis(a1,a2,a4.crossVectors(a1,a2))).multiply(b.inv);b.c.copy(a3).sub(a4.copy(b.mid).applyQuaternion(b.q));
   a.deck.quaternion.copy(b.q.slerp(T0.deckQ,wf));a.deck.position.copy(b.c.lerp(T0.deck,wf))}
  for(let k=0;k<2;k++){const s=k?-1:1;
   hp.set(s*LEN.hipX,LEN.hipY,0).applyQuaternion(pq).add(pel);
   if(boarding)ak.copy(st.board.A[k]).applyQuaternion(a.deck.quaternion).add(a.deck.position);else{ak.copy(L[ANK+k]).lerp(T0.ank[k],wf);ak.y+=.1*Math.sin(PI*wf)}
   kn.copy(L[KNEE+k]).lerp(T0.knee[k],wf);hint.addVectors(hp,ak).multiplyScalar(-.5).add(kn);if(hint.lengthSq()<9e-4)hint.crossVectors(a1.subVectors(ak,hp),XL);
   ik2(hp,ak,LEN.th,LEN.sh,hint,outK,outE);
   a1.subVectors(outK,hp).normalize();a2.copy(hint).addScaledVector(a1,-hint.dot(a1));setBone(BI.th[k],hp,outK,a2,BONES);
   a1.subVectors(outE,outK).normalize();a2.copy(hint).addScaledVector(a1,-hint.dot(a1));setBone(BI.sh[k],outK,outE,a2,BONES);
   a1.subVectors(outK,outE).normalize();
   if(boarding){const g=a.bootGaiters[k];g.position.copy(outE).addScaledVector(a1,.075);g.quaternion.setFromUnitVectors(up0,a1);g.scale.y=.182}
   else{
    // Stiff boots: the foot follows the shin, which leans a little forward in it.
    frame(q1,a1,a2.copy(hint));q1.multiply(q3.setFromAxisAngle(a3.set(1,0,0),-.26)).slerp(T0.ski[k],wf);
    SK.ski[k].quaternion.copy(q1);SK.ski[k].position.copy(outE).sub(a3.set(0,.11,-.02).applyQuaternion(q1));
    a3.set(0,0,1).applyQuaternion(q1);frameMat(cufM,outE,cufD.subVectors(outK,outE),a3);cufM.decompose(SK.cuff[k].position,SK.cuff[k].quaternion,cufS)
   }
   sh.set(s*LEN.shX,LEN.shY,-.01).applyQuaternion(cq).add(che);hd.copy(L[HAND+k]).lerp(T0.hand[k],wh);if(k===(st.sgn>0?0:1))hd.y=lerp(hd.y,.07,prop);el.copy(L[ELB+k]).lerp(T0.elb[k],wh);
   hint.addVectors(sh,hd).multiplyScalar(-.5).add(el);if(hint.lengthSq()<9e-4)hint.set(s*.5,-.3,-.8).applyQuaternion(cq);
   ik2(sh,hd,LEN.ua,LEN.fa,hint,outK,outE);
   a1.subVectors(outK,sh).normalize();a2.copy(hint).addScaledVector(a1,-hint.dot(a1));setBone(BI.ua[k],sh,outK,a2,BONES);
   a1.subVectors(outE,outK).normalize();a2.copy(hint).addScaledVector(a1,-hint.dot(a1));setBone(BI.fa[k],outK,outE,a2,BONES);
   SK.pole[k].position.copy(outE).addScaledVector(a1,.075);
   if(!a.gear.board){a2.subVectors(L[TIP+k],L[HAND+k]).normalize();SK.pole[k].quaternion.setFromUnitVectors(DOWNV,a2).slerp(T0.pole[k],wh)}
  }
  // Loose skis lie in the snow and come back under the boots when the rider steps in.
  st.skis.forEach((t,k)=>{const o=t.o,src=SK.ski[k];src.updateMatrix();m1.multiplyMatrices(M,src.matrix).decompose(a1,q1,a2);
   if(!t.free&&u===0){t.c.copy(a1);t.q.copy(q1)}
   const w=sstep(.05,.62,u);o.position.copy(t.c).lerp(a1,w);o.position.y+=.22*Math.sin(PI*w);o.quaternion.copy(t.q).slerp(q1,w);o.visible=node.parent.parent.visible||own});
  if(st.sled){const t=st.sled,w=sstep(0,.7,u);t.o.parent.updateWorldMatrix(true,false);inv.copy(t.o.parent.matrixWorld).invert();t.o.parent.matrixWorld.decompose(a1,q1,a2);
   t.o.position.set(0,.95,0).applyQuaternion(t.q).add(t.c).applyMatrix4(inv).lerp(t.p0,w);t.o.quaternion.copy(q1.invert()).multiply(t.q).slerp(t.q0,w)}
  if(own){const e=st.eye;e.x=p[HEAD].x;e.z=p[HEAD].z;e.y=p[HEAD].y+.12;axes(p);e.roll=clamp(-X.y,-1,1)*.45;e.w=sstep(0,.16,st.t)*(1-sstep(.1,.95,u))}
 }
 // Snow flies where the body hits, and a plume runs along while it slides.
 function snow(st,dt,own){
  const B=st.a.P,sp=B.v.length(),far=st.base.distanceTo(cam.position);if(far>90||!snowHere(st.base.x,st.base.z))return;
  if(st.hits>1.6&&st.t-st.hitAt>.13){st.hitAt=st.t;const hard=Math.min(9,st.hits);landPuff(st.hitP,B.v,hard*.4,.12+(B.deep||0)*.6);burst(MOBILE?4:Math.round(5+hard*2.2),st.hitP,B.v,1.6+hard*.3,.5);if(own){sfx.land(Math.min(9,hard*1.1));camShake=Math.max(camShake,.035*hard)}}
  if(!st.touch||sp<2.5)return;st.acc+=dt*Math.min(60,sp*(MOBILE?1.4:3.4))*(far>40?.4:1);
  while(st.acc>1){st.acc--;const q=st.p[[0,1,2,3,7,8,5,6][R()*8|0]];if(q.y>hAt(q.x,q.z)+.32)continue;const soft=R()<.45?1:0;emit(q.x+(R()-.5)*.3,q.y,q.z+(R()-.5)*.3,B.v.x*.55,.8+R()*(1+sp*.11),B.v.z*.55,1.6+sp*.06,soft?.75+.5*(B.deep||0):.075,soft?1.4:.9,soft,soft?.24:.9)}
 }
 return {fallTime,RISE,before,after,on:a=>states.has(a),clear(a){const st=states.get(a);if(st)finish(st)},eye(){const st=states.get(BONES);return st&&st.eye.w>0?st.eye:null},states}
})();
