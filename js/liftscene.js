// Freeride · Getting on and off the lifts (since 1.8.63). From the boarding lane until the vehicle is on its way, and again at the top,
// the rider is led: no keys, no jump, every lift in its own way. Chair: glide in front of it, sit down, the bar comes down. T-bar: the
// bar swings in behind the legs and pulls. Gondola: the doors stand open, one after the other walks in, sits down, the doors close.
// Everything that happens on the lift itself depends only on the place of the vehicle on its line (s) and on the seat. So every rider
// sees the same scene at the same moment without any extra messages, and it always fits the real speed of the lift.
const LiftScene=(()=>{
 // Metres on the lane at which the vehicle is there for the rider: chair at the knees, T-bar behind the legs, gondola with its door.
 const AT={chair:4,cabin:.1,tow:2.6},PULL=1.5,V=LIFT_SPEED.tow,REAR=.58;// REAR: skis in front of the middle of the chair
 const GO={chair:1.9,cabin:2.4,tow:1.9};// seconds before that at which the rider sets off from the waiting place
 let own=null,ride=null,letGo=null,me=null;const cars=[],parked=[];
 const v1=new V3(),v2=new V3(),v3=new V3(),q1=new T.Quaternion(),q2=new T.Quaternion(),e1=new T.Euler();
 const down=(a,b,x)=>1-sstep(a,b,x),yawOf=L=>Math.atan2(L.dx,L.dz),turnTo=(a,b,k)=>a+wrapA(b-a)*k;
 // World place of a point beside the lane: s along it, x to the side as the riders see it (their left is +).
 const lane=(L,s,x=0)=>{const f=liftSide(L)*x-2.5;return [L.ax+L.dx*s+L.px*f,L.az+L.dz*s+L.pz*f]};
 const spin=(yaw,x,z)=>[x*Math.cos(yaw)+z*Math.sin(yaw),z*Math.cos(yaw)-x*Math.sin(yaw)];

 // ---------- the way a rider is led: a smooth curve with a heading at both ends ----------
 function track(p0,a0,m0,p1,a1,m1,side,room=null){
  const n=36,pts=[];let len=0;
  const c=(t,k)=>{const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*p0[k]+(t3-2*t2+t)*m0*(k?Math.cos(a0):Math.sin(a0))+(3*t2-2*t3)*p1[k]+(t3-t2)*m1*(k?Math.cos(a1):Math.sin(a1))};
  for(let i=0;i<=n;i++){const t=i/n;pts.push([c(t,0),c(t,1)])}
  if(room!=null)around(pts,room);
  // side: riders of one chair stay next to each other all the way.
  if(side){const P0=pts.map(p=>p.slice());for(let i=0;i<=n;i++){const a=i?P0[i-1]:P0[0],b=i<n?P0[i+1]:P0[n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,o=lerp(side[0],side[1],sstep(0,1,i/n));pts[i]=[P0[i][0]+dz/l*o,P0[i][1]-dx/l*o]}
   // The chair goes around those who stand there as a whole; now each rider keeps clear of them too.
   if(room)around(pts,-.1)}
  pts.forEach((p,i)=>{len+=i?Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0;p[2]=len});
  return {pts,len,end:a1,at(d){let i=1;while(i<n&&pts[i][2]<d)i++;const a=pts[i-1],b=pts[i],k=clamp((d-a[2])/((b[2]-a[2])||1),0,1);return {x:lerp(a[0],b[0],k),z:lerp(a[1],b[1],k),yaw:b[2]-a[2]>1e-4?Math.atan2(b[0]-a[0],b[1]-a[1]):a1}}}
 }
 // Puts the rider there. The pose follows from speed and heading, like in normal riding.
 function put(x,z,yaw,v,dt,brake=0){
  const p=P.p,was=P.yaw;P.yaw=wrapA(turnTo(P.yaw,yaw,1-Math.exp(-9*dt)));p.set(x,hAt(x,z),z);P.v.set(Math.sin(yaw)*v,0,Math.cos(yaw)*v);normalAt(x,z,P.n);
  const rate=dt?wrapA(P.yaw-was)/dt:0;P.latA=damp(P.latA,clamp(v*rate,-3,3),6,dt);P.edge=P.steer=damp(P.steer,clamp(rate*.3,-.5,.5),7,dt);
  P.tuck=P.skid=0;P.brake=damp(P.brake,foot()||isFoot()?0:brake,9,dt);P.charge=0;P.idleT=v<.3?P.idleT+dt:0;P.poleT+=dt;if(P.pushPh<1)P.pushPh+=dt/.8;
  if(!foot()&&!isFoot()&&v>.5)trackStep('me',v*dt,x,z,P.yaw,gear.board,0,0,AN.phi,false,SK.ski,rig);else trackReset('me')
 }

 // ---------- getting on: from the lane to the vehicle ----------
 const seat=()=>own.kind==='tow'?{i:0,x:0}:Crew.seatOf(own.kind,Crew.here?Crew.here.seat:0,own.L);
 // Where a rider stands when the vehicle arrives.
 function goal(L,kind,s,onFeet){
  if(kind==='cabin')return [...lane(L,1+s.i,-liftSide(L)*2.4),Math.atan2(L.px,L.pz)];
  return [...lane(L,kind==='tow'?AT.tow:onFeet?AT.chair+REAR+.08:4.196,s.x),yawOf(L)]
 }
 // Crews in front of mine: those that still wait, and at a gondola the one that is just climbing in.
 function queued(){
  let n=Crew.ahead();const k=liftLines().indexOf(own.L);
  if(own.kind==='cabin'&&[...peers.values()].some(p=>{const f=Crew.riding(p);return f&&f.i===k&&f.v<540}))n++;
  return n
 }
 // Where a crew waits: clear of passing vehicles and of each other, facing the lane; the next crew stands in a second row.
 // At a chairlift every seat has its place: who sits further out in the lane stands further back, so nobody crosses the way of a friend.
 const slotOf=(i,L)=>2.2-1.94*Crew.seatOf('chair',i,L).x*liftSide(L);
 function queue(){
  const {b,kind,L}=own,row=queued(),i=seat().i,v=kind==='cabin'?4.9+1.5*row:(kind==='tow'?4.3:4.05)+1.5*row;
  // Shortly before the chair comes the seats may move up, but nobody walks to another place any more.
  if(own.slot==null||own.left>3.1)own.slot=kind==='cabin'?1+i:kind==='chair'?slotOf(i,L):1.1;
  const u=own.slot;return [b.x+b.ux*u+b.vx*v,b.z+b.uz*u+b.vz*v,turnTo(yawOf(L),Math.atan2(-b.vx,-b.vz),kind==='tow'?.35:.8)]
 }
 // On the way to that place: behind those who stand there already.
 function round(g,b,x,z){
  const U=(x-b.x)*b.ux+(z-b.z)*b.uz,V0=(x-b.x)*b.vx+(z-b.z)*b.vz,n=g.pts.length-1;let len=0;
  g.pts.forEach((p,i)=>{const u=(p[0]-b.x)*b.ux+(p[1]-b.z)*b.uz,v=(p[0]-b.x)*b.vx+(p[1]-b.z)*b.vz,k=Math.max(0,V0+1.1*sstep(.4,1.2,Math.abs(u-U))-v)*sstep(0,.16,i/n);p[0]+=b.vx*k;p[1]+=b.vz*k});
  g.pts.forEach((p,i)=>{len+=i?Math.hypot(p[0]-g.pts[i-1][0],p[1]-g.pts[i-1][1]):0;p[2]=len});g.len=len
 }
 // Seat for somebody who comes in at u: the one whose place at the lane is closest.
 function pick(kind,open,b,u){
  if(kind==='tow')return open[0];const at=i=>Math.abs((kind==='cabin'?1+i:slotOf(i,b.L))-u);return open.reduce((a,i)=>at(i)<at(a)?i:a)
 }
 // Metres along the lane from there to the closest place that is still free.
 function gap(kind,list,b,p){
  const u=(p.x-b.x)*b.ux+(p.z-b.z)*b.uz,taken=new Set(list.map(([,q])=>q.lf.seat).concat(Crew.here.seat));let d=99;
  for(let i=0;i<Crew.CAP[kind];i++)if(!taken.has(i))d=Math.min(d,Math.abs((kind==='cabin'?1+i:slotOf(i,b.L))-u));return d
 }
 // Alone in a chair, or two with a gap between them: somebody takes the middle. Always the lowest session id, so all agree.
 const sort=(kind,list)=>kind==='chair'&&list.length<2&&(!list.length||Crew.here.seat&&list[0][1].lf.seat&&UID<list[0][0])?0:-1;
 // Snowmobiles stay behind at chairlifts and gondolas: next to the lane, side by side, nose to the station.
 function yard(b,s){
  const cab=b.L.kind==='cabin',v0=cab?7.4:6.4,yaw=turnTo(yawOf(b.L),Math.atan2(-b.vx,-b.vz),.85);let x,z;
  // Taken: something solid, a snowmobile that stands there already, or somebody closer to that place.
  const busy=()=>{const d=Math.hypot(P.p.x-x,P.p.z-z);for(const [id,p] of peers){const m=p.sledM&&p.sledK==='in'&&p.mount;if(m&&Math.hypot(m.x-x,m.z-z)<1.5)return true;if(!m&&p.lf&&!p.lf.ride&&p.s[10]===2){const e=Math.hypot(p.pos.x-x,p.pos.z-z);if(e<1.5&&(e<d-.05||e<d+.05&&id<UID))return true}}return solidNear(x,z,1.15)};
  const at=(u,v)=>{x=b.x+b.ux*u+b.vx*v;z=b.z+b.uz*u+b.vz*v};
  // In the order of the seats: the way to the lane crosses nobody else's.
  const first=cab?0:(3.45-slotOf(s.i,b.L))*1.4;
  if(own&&own.yard&&own.yard[4]===s.i){[x,z]=own.yard;if(!busy())return own.yard}
  let best=null;
  for(const [du,dv] of [[0,0],[1.75,0],[-1.75,.3],[3.5,0],[.9,2.4],[-.9,2.6],[2.6,2.4]]){at((cab?4.6:6.2)+du,v0+dv);const c=Math.hypot(P.p.x-x,P.p.z-z)*(cab?1:.2)+(cab?0:Math.abs(du-first)*2)+(du<0?.8:0)+dv*.3+(busy()?1e3:0);if(!best||c<best[3])best=[x,z,yaw,c,s.i]}
  if(own)own.yard=best;return best
 }
 // Seconds from the parked snowmobile to the place at the lane.
 const stroll=(y,g)=>Math.hypot(y[0]-g[0],y[1]-g[1])/1.9+(own&&own.kind==='cabin'?1.6:1.1);
 const parks=kind=>gear.board===2&&kind!=='tow';
 // Seconds a rider needs from here until the vehicle may come.
 function need(b){
  const L=b.L,kind=L.kind,g=goal(L,kind,{i:clamp(Math.round((P.p.x-b.x)*b.ux+(P.p.z-b.z)*b.uz-1),0,3),x:0},parks(kind)),d=Math.hypot(P.p.x-g[0],P.p.z-g[1]);
  if(parks(kind)){const y=yard(b,{i:0});return clamp(Math.hypot(P.p.x-y[0],P.p.z-y[1])/2.3+.5+stroll(y,g),3,8)}
  return kind==='cabin'?clamp(d/2+1.6,2.4,6):clamp(d/2.5+.9,1.9,6)
 }
 function enter(b,u){
  if(own)return;const L=b.L;
  if(P.sw){P.sw=false;if(!gear.board)P.yaw=wrapA(P.yaw+PI)}
  resetAir();P.run=null;$('timer').style.display='none';ride=letGo=null;
  own={phase:'in',b,L,kind:L.kind,left:9,leg:null,key:'',veh:null,foot:false,t:0};
  Crew.enter(b,u);if(own&&Crew.here)own.left=Crew.here.left;
  if(own&&!Crew.here)$('racebar').textContent=L.name+', '+liftType(L)
 }
 // Seconds of the lift's clock until vehicle c is there; just past counts as a little less than zero.
 function due(R,c,L){const d=(((loopTime(R,L,AT[L.kind])-slotTime(R,c))%R.period)+R.period)%R.period;return d>R.period-2.5?d-R.period:d}
 const pace=(d,left)=>{const F=Math.min(1.1,left);return left>F+.05?(d-F)/(left-F):d/Math.max(left,.05)};
 // Alone nobody has to wait for others: the next vehicle that leaves enough time is called.
 function alone(b){
  const L=b.L,R=loopOf(L),n=need(b);let best=null;
  if(R)for(let c=0;c<R.count;c++){const d=due(R,c,L);if(d>=n*.8&&(!best||d<best.d))best={R,c,d}}
  own.veh=best;own.left=!best?n:best.d<n+1?Math.max(n,best.d):n+1+(best.d-n-1)*.27
 }
 // The vehicle for this departure, and how fast the lift has to run until then.
 function call(dt){
  const {L,left}=own,R=loopOf(L);if(!R)return;
  let v=own.veh,d=v&&due(R,v.c,L),r=v?pace(d,left):0;
  if(!v||left>1.6&&(r<.35||r>3.5)){let cost=1e9;for(let c=0;c<R.count;c++){const e=due(R,c,L),q=pace(e,left),k=e<.5?1e8:Math.abs(Math.log(clamp(q,.02,50)));if(k<cost){cost=k;own.veh=v={R,c};d=e;r=q}}}
  LiftClock.want=left>1.1?clamp(r,.25,3.6):left>.25?clamp(d/left,.5,2):1
 }
 function lead(dt){
  if(!own){Crew.drop();return}
  const {L,kind}=own,left=own.left=Math.max(0,Crew.here?Crew.here.left:own.left-dt),s=seat(),board=gear.board;own.t+=dt;
  call(dt);
  // Skis come off before a gondola.
  if(!own.foot&&board<2&&kind==='cabin'&&left<.95)own.foot=true;
  // The snowmobile stays behind at a chairlift or gondola: stop beside the lane, climb off, walk on.
  const sled=parks(kind)&&!own.foot,y=sled&&yard(own.b,s),walk=sled?stroll(y,goal(L,kind,s,true)):0;
  if(sled&&(own.key[0]==='y'&&own.leg.len-own.d<.1||left<walk-.6)){
   own.foot=true;park(P.p.x,P.p.z,P.yaw,'here');const g=goal(L,kind,s,true),rx=-Math.cos(P.yaw),rz=Math.sin(P.yaw),k=(g[0]-P.p.x)*rx+(g[1]-P.p.z)*rz<0?-.9:.9;
   own.hop={t:0,x:P.p.x,z:P.p.z,X:P.p.x+rx*k,Z:P.p.z+rz*k,yaw:P.yaw}
  }
  if(own.hop){const h=own.hop,k=sstep(0,.55,h.t+=dt);put(lerp(h.x,h.X,k),lerp(h.z,h.Z,k),h.yaw,0,dt);if(h.t<.55)return;own.hop=null;own.off=true;own.key='';own.v=0;return}
  const near=!Crew.here||left<=GO[kind]+(own.foot?.6:0)+(kind==='chair'?.2+.3*s.x*liftSide(L):0)||kind==='cabin'&&!queued();
  const [gx,gz,gy]=sled?y:near?goal(L,kind,s,own.foot||board===3):queue(),end=sled?walk:near?kind==='chair'&&!own.foot&&board<3?.74:kind==='cabin'?own.foot?.5:1.5:.35:0;
  const key=(sled?'y':near?'g':'q')+gx.toFixed(1)+gz.toFixed(1);
  if(key!==own.key){
   own.key=key;const dx=gx-P.p.x,dz=gz-P.p.z,d=Math.hypot(dx,dz),sp=P.v.length(),go=sp>1?Math.atan2(P.v.x,P.v.z):turnTo(Math.atan2(dx,dz),P.yaw,own.off?.9:near&&Crew.here?.75:d<1?.2:.35),k=own.off?1:Math.min(1,sp/4);own.off=false;
   own.leg=track([P.p.x,P.p.z],go,d*lerp(.4,.8,k),[gx,gz],gy,d*(d<1?.25:.65));if(!near&&!sled)round(own.leg,own.b,gx,gz);own.d=0;own.v=Math.min(sp,Math.sqrt(16*own.leg.len));own.slow=0;
   // Arrive in good time, but do not hurry when there is plenty of it.
   own.end=Math.max(end,near&&kind!=='cabin'&&!sled?end:left-Math.max(.7,own.leg.len/(sled?2.6:1.8)));if(own.v<.6&&d>.7&&board<2&&!own.foot)P.pushPh=0
  }
  const g=own.leg;let q;
  if(kind==='chair'&&near&&left<.7&&!own.foot&&board<3){
   // The last moment before the chair: pick up speed with it.
   const u=left/.7,w=1.28*(1-u);q=lane(L,4.644-1.28*(left-left*left/1.4),s.x);if(!own.err)own.err=[P.p.x-q[0],P.p.z-q[1]];
   put(q[0]+own.err[0]*u,q[1]+own.err[1]*u,yawOf(L),w,dt)
  }else{
   own.err=null;const R=left-own.end;
   if(R>.12){
    // In time for the vehicle; whoever comes in fast brakes first.
    const rest=Math.max(.02,g.len-own.d),stop=own.v*own.v/2/rest,a=stop>2.2?-stop:6*rest/(R*R)-4*own.v/R;own.slow=clamp((-a-1.5)/5,0,.75)*clamp(own.v-.6,0,1);
    own.v=clamp(own.v+a*dt,0,Math.max(own.v,6));if(sled&&inWay())own.v=Math.max(Math.min(own.v,.4),own.v-14*dt);own.d=Math.min(g.len,own.d+own.v*dt)
   }
   // Time is up: the rest at a pace somebody can really go.
   else{const n=Math.min(lerp(own.d,g.len,1-Math.exp(-9*dt)),own.d+Math.max(own.v,board===3||own.foot?3.2:5)*dt);own.v=dt?(n-own.d)/dt:0;own.d=n}
   q=g.at(own.d);const [a,c]=room(q.x,q.z,dt,left);put(q.x+a,q.z+c,g.len-own.d<.06?gy:q.yaw,own.v,dt,own.slow)
  }
  // Bending down to the bindings.
  if(kind==='cabin'&&board<2)P.charge=sstep(0,1,1-Math.abs(left-1)/.5)
 }
 // A snowmobile lets those on foot, on skis and on a board pass in front of it, and of two snowmobiles one goes first.
 function inWay(){
  const sx=Math.sin(P.yaw),sz=Math.cos(P.yaw);
  for(const [id,p] of peers){if(p.shown&&p.shown[11]||p.s[10]===2&&!p.feet&&id>UID)continue;const dx=p.pos.x-P.p.x,dz=p.pos.z-P.p.z,f=dx*sx+dz*sz;if(f>0&&f<2.1&&Math.abs(dx*sz-dz*sx)<.8)return true}
  return false
 }
 // Friends on their way next to me: a small step aside, gone again before the vehicle comes.
 function room(x,z,dt,left){
  const o=own.aside||(own.aside=[0,0]),far=clamp((left-.75)/.6,0,1);
  const hx=Math.cos(P.yaw),hz=-Math.sin(P.yaw),{b,L}=own,at=p=>(p.x-b.x)*b.ux+(p.z-b.z)*b.uz,row=own.phase==='in'&&own.key[0]==='q'&&L.kind!=='tow'&&Crew.here,spot=i=>L.kind==='cabin'?1+i:slotOf(i,L);
  // Only those who move make room, mostly to the side; whoever stands stays where they are.
  if(own.v>.35)for(const [id,p] of peers){
   if(p.shown&&p.shown[11]&&!p.feet)continue;const dx=x+o[0]-p.pos.x,dz=z+o[1]-p.pos.z,d=Math.hypot(dx,dz);
   // In the queue: whoever has to get past the other one goes behind them (or stays in front), never through.
   if(d<1.1&&row&&p.lf&&p.lf.id===row.id&&(own.slot-spot(p.lf.seat))*(at(P.p)-at(p.pos))<0){const w=(dx*b.vx+dz*b.vz<0?-1:1)*(1.1-d)*7*dt;o[0]+=b.vx*w;o[1]+=b.vz*w;continue}
   if(d<.9){const q=dx*hx+dz*hz,k=(.9-d)*4*dt,w=k*(Math.abs(q)>.04?Math.sign(q):id<UID?1:-1);o[0]+=hx*w+dx/(d+.01)*k*.6;o[1]+=hz*w+dz/(d+.01)*k*.6}}
  const k=Math.exp(-1.6*dt),l=Math.hypot(...o),m=l>.6?.6/l:1;o[0]*=k*m;o[1]*=k*m;return [o[0]*far,o[1]*far]
 }
 // The vehicle is there.
 function contact(L){
  const v=own&&own.veh;let s=AT[L.kind];
  if(v&&L.kind!=='tow')s=Math.max(0,s-clamp(due(v.R,v.c,L),-.4,.4)*LIFT_SPEED[L.kind]*liftPace(L,s));
  const from={x:P.p.x,z:P.p.z,yaw:P.yaw};own=null;boardLift(L,s,true);ride.from=from;if(v)rideSlot={R:v.R,c:v.c}
  if(L.kind==='chair'){const i=info();v1.set(from.x-P.p.x,0,from.z-P.p.z);ride.fix=[...local(L,v1.x,v1.z)];ride.fix[0]-=i.x;ride.fix[1]-=i.z+.48}
 }
 const local=(L,dx,dz)=>[liftSide(L)*(dx*L.px+dz*L.pz),dx*L.dx+dz*L.dz];
 // Called by boardLift, also when a ride starts without a scene (from tests or after a jump).
 function start(){ride={from:null,fix:null,rank:0,n:1};me=null}

 // ---------- the ride ----------
 // Whoever is on this line gets off at its end; on the way down everybody glides on through the shared station.
 const ends=L=>!L.curve&&L.down!==L,exitLeft=(L,s)=>L.isLand?8.5-s:L.len-s;
 // T-bar: the reel runs on at full speed while the rope pays out and the rider gathers speed.
 const pullX=t=>{const u=t/PULL;return u<1?V*PULL*(u*u*u-u*u*u*u/2):V*(t-PULL/2)};
 function pullT(x){if(x<=0)return 0;if(x>=V*PULL/2)return x/V+PULL/2;let a=0,b=PULL;for(let i=0;i<30;i++){const m=(a+b)/2;if(pullX(m)<x)a=m;else b=m}return (a+b)/2}
 const advance=(L,s,run)=>{
  if(L.kind==='tow')return s<AT.tow?s+run*V:AT.tow+pullX(pullT(s-AT.tow)+run);
  s+=run*L.speed*liftPace(L,s);
  // The rider's vehicle is one of the loop: it moves exactly like that one, a small difference from the start fades away.
  if(rideSlot&&ride&&rideSlot.R.lines.has(L)){
   const q=loopPlace(rideSlot.R,L,slotTime(rideSlot.R,rideSlot.c));
   if(q!=null){if(ride.on!==L){ride.on=L;ride.slip=s-q;ride.far=Math.abs(ride.slip)>2.5}if(!ride.far){const m=.3*run*L.speed*liftPace(L,s);ride.slip-=clamp(ride.slip*(1-Math.exp(-run*.8)),-m,m);return q+ride.slip}}
  }
  return s
 };
 // Fast-forward rests while somebody gets on or off.
 function haste(L,s,want,behind){
  const e=ends(L)?exitLeft(L,s):L.len-s,z={chair:29,cabin:16,tow:14}[L.kind];let top=8;
  top=Math.min(top,P.liftIn?1+Math.max(0,s-(L.kind==='tow'?8:12))/2:3+Math.max(0,s-20)/3);
  if(ends(L))top=Math.min(top,1+Math.max(0,e-z)/7);else top=Math.min(top,L.curve?L.next.isLand?1+Math.max(0,e-4)/4:3:3+Math.max(0,e-20)/7);
  return Math.min(want,Math.max(top,clamp(1+behind,1,1.7)))
 }
 // Who gets out first: the seats beside the door, then those behind them.
 const ORDER=[2,3,0,1];
 function ranks(){const list=Crew.seats();ride.order=list.slice().sort((a,b)=>ORDER[a]-ORDER[b]);ride.n=list.length;ride.rank=list.filter(i=>ORDER[i]<ORDER[(Crew.mine()||{i:0}).i]).length}
 // Everything about one rider on a lift: pose, place in the vehicle, bar and doors. o: {L,s,seat,inn,rank,from,board}
 function scene(o){
  const {L,s,seat:st,inn,board}=o,kind=L.kind,out=ends(L),e=out?exitLeft(L,s):99,f=liftSide(L),r=o;r.kind=kind;r.reach=r.look=r.bend=null;r.walk=0;r.charge=0;
  if(kind==='chair'){
   const feet=board>1,w=Math.min(inn?sstep(3.85,5.7,s):1,out?sstep(5.35,7.3,e):1),bar=Math.min(inn?sstep(6.3,10.2,s):1,out?sstep(14,25,e):1);
   r.w=w;r.bar=bar;r.hang=L.curve?0:Math.min(sstep(10.8,13,s),sstep(12.3,16,L.len-s));
   r.spread=Math.max(inn?sstep(8,9.3,s)*down(10.2,11.3,s):0,out?down(25,27,e)*sstep(18.5,21,e):0);
   const q=s-AT.chair;r.x=st.x;r.y=.06;r.z=.1;r.yaw=0;if(inn&&q<3){r.z+=feet?Math.max(0,.08-q):.064*Math.exp(-q/.26);if(o.fix){const k=Math.exp(-q/.3);r.x+=o.fix[0]*k;r.z+=o.fix[1]*k}}
   r.off=[0,-.515,.48];r.rest=feet&&inn&&s<9;
   // Leaning forward while sitting down and standing up, hands on the seat, a look back at the chair; later both hands on the bar.
   const mid=4*w*(1-w),open=(1-bar)*BAR_UP,ry=-.42,rz=.84,by=BAR_AT[1]+ry*Math.cos(open)+rz*Math.sin(open)-.06,bz=BAR_AT[2]+rz*Math.cos(open)-ry*Math.sin(open)-.1;
   r.bend=[.42*mid,0,0];const hold=Math.max(inn?sstep(.2,.55,bar)*down(17,24,s):0,out?down(27,34,e)*sstep(.2,.55,bar):0);
   if(mid>.02||hold>0)r.reach=[1,-1].map(k=>hold>0?[k*.24,by+.05,bz-.02,hold]:[k*.36,.02,.1,mid*.8]);
   if(inn&&w<.3)r.look=[0,-f*.9*down(4.1,4.6,s),0]
  }else if(kind==='tow'){
   r.pull=Math.max(0,s-AT.tow);r.w=inn?sstep(0,1.6,r.pull):1;r.x=r.y=r.z=r.yaw=0;r.off=[0,0,0];r.lead=V*pullT(r.pull)-r.pull;if(!inn)r.lead=V*PULL/2;
   r.bend=[-.1*sstep(0,.5,r.pull)*down(1.5,4,r.pull),0,0]
  }else cabin(r,L,s,e,st,f,inn,out,board);
  return r
 }
 // Gondola, in its own coordinates: x to the side (the door is at -1.3f), z forward, floor at 0, platform a step below.
 function cabin(r,L,s,e,st,f,inn,out,board){
  const door=-f,home=st.back?PI:0,zc=st.back?.216:-.216,far=st.x*door<0,T0=far?2.45:1.7,s0=AT.cabin+st.i,face=f*PI/2;
  r.doors=inn||out?Math.max(inn?liftDoor(L,s):0,L.isLand?1:0,out&&!L.isLand?down(8.1,9.6,e):0):0;if(L.curve&&L.next&&L.next.isLand)r.doors=sstep(L.len-3.4,L.len-1.2,s);
  const step=x=>-.25*sstep(1.2,1.5,Math.abs(x));r.feet=true;r.w=1;
  // Seated: the frame of the rider is the seat, turned round for those who look back.
  const sit=w=>{r.w=w;r.x=st.x;r.y=0;r.z=0;r.yaw=home;r.off=[0,0,-.216];r.bend=[.4*4*w*(1-w),0,0];if(w<1)r.reach=[1,-1].map(k=>[k*.3,.5,-.55,3*w*(1-w)])};
  const walk=(x,z,yaw,v)=>{r.w=0;r.x=x;r.z=z;r.y=step(x);r.yaw=yaw;r.off=[0,0,0];r.walk=v};
  const mps=L.speed*liftPace(L,s);
  if(inn&&s<s0+T0+1){
   const u=(s-s0)/T0;let px=door*2.4,pz=1+st.i-s,py=face;
   if(r.from){const l=local(L,r.from.x-(L.ax+L.dx*s-L.px*2.5),r.from.z-(L.az+L.dz*s-L.pz*2.5));px=l[0];pz=l[1];py=wrapA(r.from.yaw-yawOf(L))}
   if(u<=0)return walk(px,pz,py,0);if(u>=1)return sit(sstep(0,.95,s-s0-T0));
   const ud=far?.42:.55,k=sstep(0,1,u),x=lerp(px,st.x,k),z=u<ud?lerp(pz,0,sstep(0,ud,u)):lerp(0,zc,sstep(ud+.05,1,u));
   return walk(x,z,turnTo(turnTo(py,face,sstep(0,.2,u)),home,sstep(.62,.98,u)),6*u*(1-u)*Math.abs(st.x-px)/T0*mps)
  }
  if(out){
   const e0=8.2-.95*r.rank,T1=far?2.45:1.4,u=(e0-.7-e)/T1;if(e>=e0)return sit(1);if(u<=0)return sit(1-sstep(0,.7,e0-e));
   const h=.35,g=(u<h?u*u/(2*h):u-h/2)/(1-h/2),x=lerp(st.x,door*1.9,g);r.gone=u>=1;
   return walk(x,lerp(zc,0,sstep(0,.45,u)),turnTo(home,-face,sstep(0,.45,u)),Math.min(1,u/h)/(1-h/2)*Math.abs(door*1.9-st.x)/T1*mps)
  }
  sit(1)
 }
 // My own scene right now, for placeRig, pose and camera.
 function info(){const L=P.lift;return scene({L,s:P.liftS,seat:Crew.mine()||Crew.seatOf(L.kind,0,L),inn:P.liftIn,rank:ride?ride.rank:0,from:ride&&ride.from,fix:ride&&ride.fix,board:gear.board})}

 // ---------- getting off ----------
 // Returns true when the rider has left the vehicle.
 function leave(L,s){
  if(!ends(L))return false;const e=exitLeft(L,s),kind=L.kind;
  if(e<90&&!ride.done){ride.done=true;ranks()}
  if(parks(kind)&&e<90&&!parked.some(p=>p.k==='there')){const [x,z,yaw]=target(L);park(x,z,yaw,'there')}
  if(kind==='tow'?e>9:kind==='chair'?e>5:e>12)return false;
  if(kind==='cabin'&&!info().gone)return false;
  const i=info(),to=target(L),yL=yawOf(L),board=gear.board;let from,path,v0;
  own={phase:'out',L,kind,d:0,foot:kind==='cabin'&&board!==3||kind==='chair'&&board===2,to,t:0};
  if(kind==='cabin'){
   const [dx,dz]=spin(yL,i.x,i.z),c=lane(L,s);from=[c[0]+dx,c[1]+dz];v0=1.35;const y0=yL-liftSide(L)*PI/2+liftSide(L)*.6;P.yaw=wrapA(yL+i.yaw);
   const d=Math.hypot(to[0]-from[0],to[1]-from[1]);own.path=track(from,y0,d*.7,[to[0],to[1]],to[2],d*(board===3?.6:.8),null,0)
  }else{
   from=lane(L,s+(kind==='chair'?REAR:0),0);v0=kind==='chair'?L.speed*liftPace(L,s):V;P.yaw=yL;
   const d=Math.hypot(to[3]-from[0],to[4]-from[1]),x=i.x;own.path=track(from,yL,d*(kind==='tow'?.9:.72),[to[3],to[4]],to[2],d*(kind==='tow'?.75:.85),kind==='chair'?[x,to[5]]:null,kind==='chair'&&ride&&ride.n>1?.65:0)
  }
  own.v=v0;own.v0=v0;const slot=rideSlot;
  P.mode='ski';P.lift=null;Crew.drop();const q=own.path.at(0);P.p.set(q.x,hAt(q.x,q.z),q.z);P.v.set(Math.sin(q.yaw)*v0,0,Math.cos(q.yaw)*v0);normalAt(q.x,q.z,P.n);AN.nrm.copy(P.n);
  if(kind==='tow'){letGo={L,s,t:0,slot,board};rideSlot=slot}else rideSlot=null;
  trackReset('me');camSnap=camMode!==3;ride=null;$('racebar').textContent=L.name;return true
 }
 // Riders who stand still at the top: the way out leads around them, like a rubber band.
 const idle=()=>[...peers.values()].filter(p=>p.shown&&!p.shown[11]&&Math.hypot(p.s[3],p.s[5])<.8);
 function around(pts,extra){
  const n=pts.length-1,r=.95+extra,all=idle().map(p=>p.pos).filter(q=>pts.some(p=>Math.hypot(p[0]-q.x,p[1]-q.z)<r));
  if(all.length)for(let k=0;k<60;k++)for(let i=1;i<n;i++){const p=pts[i],a=pts[i-1],b=pts[i+1];p[0]=lerp(p[0],(a[0]+b[0])/2,.5);p[1]=lerp(p[1],(a[1]+b[1])/2,.5);for(const q of all){const dx=p[0]-q.x,dz=p[1]-q.z,d=Math.hypot(dx,dz)||.01;if(d<r){p[0]+=dx/d*(r-d);p[1]+=dz/d*(r-d)}}}
 }
 // The place next to the station where the way down begins, for this rider: [x, z, yaw, middle x, middle z, sideways].
 function target(L,n=ride?ride.n:1,rank=ride?ride.rank:0,m=Crew.mine(),friend=false){
  const c=liftExit(L),ex=Math.cos(c.yaw),ez=-Math.sin(c.yaw),[vx,vz]=[-L.px,-L.pz],side=Math.sign(ex*vx+ez*vz)||1,cab=L.kind==='cabin';
  const base=(r,m)=>L.kind==='chair'?m?Math.sign(m.x)*1.7:0:cab?((n-1)/2-r)*1.7*side:0,o=base(rank,m);
  // Others still stand there: next to them, on the side of the vehicle. A gondola lets its riders out one by one, so everybody gets
  // a place in turn, and no two choose the same one; those from one chair move over together and stay side by side.
  if(!friend){
   const id=Crew.here&&Crew.here.id,all=idle().filter(p=>!p.rode||p.rode.id!==id).map(p=>p.pos),at=d=>[c.x+ex*d,c.z+ez*d],got=[],[u,v]=lane(L,L.len-5);
   const seatAt=r=>r===rank?m:ride&&ride.order?Crew.seatOf(L.kind,ride.order[r]??0,L):null;
   const full=d=>{const [x,z]=at(d);return got.some(q=>Math.abs(q-d)<1.6)||all.some(p=>Math.hypot(p.x-x,p.z-z)<1.2)};
   const open=d=>{const [x,z]=at(d);return !full(d)&&!solidNear(x,z,.75)&&Math.abs((x-u)*L.px+(z-v)*L.pz)>2.3};
   const near=(d0,ok)=>{let best=1e9,d1=d0;for(let d=-6.8;d<6.9;d+=.85){const [x,z]=at(d),l=Math.hypot(x-u,z-v);if(l<best&&ok(d)){best=l;d1=d}}return d1};
   if(all.length&&cab)for(let r=0;r<=rank;r++){const d=base(r,seatAt(r));got.push(full(d)?near(d,open):d)}
   if(cab&&got.length&&got[rank]!==o)return [...at(got[rank]),c.yaw,c.x,c.z,got[rank]];
   // T-bars come close behind each other: whoever let go just before me is still on the way to the next free place.
   if(L.kind==='tow')for(const p of peers.values())if(p.la&&p.la[0]===3&&Math.hypot(p.pos.x-c.x,p.pos.z-c.z)<25)got.push(full(0)?near(0,open):0);
   if((all.length||got.length)&&!cab){const crew=Array.from({length:n},(_,r)=>base(r,seatAt(r)));if(crew.some(full)){const d=near(0,q=>crew.every(b=>open(b+q)));if(d)return [...at(o+d),c.yaw,...at(d),o]}}
  }
  for(const k of [1,.75,.5,0]){const x=c.x+ex*o*k,z=c.z+ez*o*k;if(!k||!solidNear(x,z,.75))return [x,z,c.yaw,c.x,c.z,o*k]}
 }
 function out(dt){
  const g=own.path,left=g.len-own.d,{kind}=own;own.t+=dt;
  // Whatever happens, the rider gets the controls back.
  if(own.t>14){put(own.to[0],own.to[1],own.to[2],0,dt);finish();return}
  if(own.stage){
   // Standing at the place: skis on again, or back onto the snowmobile that waits here.
   own.w+=dt;const [x,z,yaw]=own.to,mount=gear.board===2,T1=mount?.6:.95;
   if(mount){const k=sstep(0,T1,own.w);if(own.w>.12&&own.foot){own.foot=false;unpark('there')}put(lerp(own.x,x,k),lerp(own.z,z,k),yaw,0,dt)}
   else{put(x,z,yaw,0,dt);if(gear.board!==3)P.charge=sstep(0,1,1-Math.abs(own.w-.45)/.42);if(own.w>.45)own.foot=false}
   if(own.w>=T1)finish();return
  }
  const slow=kind==='cabin'?0:kind==='tow'?1.5:1.3,top=kind==='tow'?V:2.5,stop=own.foot||kind==='cabin';
  own.v=kind==='tow'?lerp(V,slow,sstep(0,g.len*.92,own.d)):stop?Math.min(lerp(own.v0,2,sstep(0,1.2,own.d)),Math.sqrt(2*1.6*Math.max(0,left))+.08):lerp(lerp(own.v0,top,sstep(0,1.8,own.d)),slow,sstep(g.len*.45,g.len,own.d));
  own.d=Math.min(g.len,own.d+own.v*dt);const q=g.at(own.d),[a,c]=kind==='cabin'?room(q.x,q.z,dt,g.len-own.d):[0,0];put(q.x+a,q.z+c,q.yaw,own.v,dt);
  if(g.len-own.d<(own.foot&&gear.board===2?.85:.03)){if(own.foot){own.stage=1;own.w=0;own.x=P.p.x;own.z=P.p.z}else finish()}
 }
 function finish(){
  const {L}=own;own=null;P.charge=0;P.yaw=wrapA(P.yaw);P.start={x:P.p.x,z:P.p.z,yaw:P.yaw};P.prevX=P.p.x;P.prevZ=P.p.z;P.idleT=0;Hitbox.rest();unpark();
  toast(L.name+', '+L.ends[L.isLand?0:1]);freeBar()
 }

 // ---------- the snowmobile waits at the station ----------
 function put3(model,x,z,yaw){const o=model.clone(true);o.visible=true;groundQuat(yaw,normalAt(x,z,v3),o.quaternion);o.position.set(0,.95,0).applyQuaternion(o.quaternion);o.position.x+=x;o.position.y+=hAt(x,z)+Powder.road(x,z,yaw,.8);o.position.z+=z;o.scale.setScalar(1);scene3().add(o);return o}
 function park(x,z,yaw,k){if(k==='there')unpark('there');parked.push({o:put3(sledModel.g,x,z,yaw),k})}
 // The snowmobile of a friend: where they climbed off, later where they will get out.
 function friendSled(p,s,r){
  const src=p.model&&p.model.actor.sled,la=r?p.la&&(p.la[0]<3?p.la:p.laRide):p.la;let k=null,at;
  if(src&&s[10]===2&&p.feet){
   if(!r)k=la&&la[0]===4?'in':la&&la[0]===3&&p.sledK==='out'?'out':null;
   else if(ends(r.L)&&exitLeft(r.L,r.s)<90&&la){k='out';at=target(r.L,Math.max(1,la[2]),la[1],r.seat,true)}
   else if(r.inn&&r.s<70)k=p.sledK==='in'?'in':null
  }
  if(k==='in'&&!p.mount)k=null;if(k===p.sledK)return;if(p.sledM){p.sledM.parent?.remove(p.sledM);p.sledM=null}
  p.sledK=k;if(!k)return;const [x,z,yaw]=at||[p.mount.x,p.mount.z,p.mount.yaw];p.sledM=put3(src,x,z,yaw)
 }
 const scene3=()=>rig.parent||scene_;let scene_=null;
 function unpark(k){for(let i=parked.length-1;i>=0;i--)if(!k||parked[i].k===k){parked[i].o.parent?.remove(parked[i].o);parked.splice(i,1)}}

 // ---------- one step, called by simulate ----------
 // True while the rider is led and nothing else may move them.
 function step(dt){
  if(letGo){letGo.t+=dt;if(letGo.t>1.6){letGo=null;if(P.mode!=='lift')rideSlot=null}}
  if(parked.length&&P.mode==='lift'&&P.liftS>70&&(!ends(P.lift)||exitLeft(P.lift,P.liftS)>95))unpark();
  if(!own)return false;
  if(P.mode!=='ski'){stop();return false}
  if(own.phase==='out'){out(dt);return true}
  if(Crew.here){if(!Crew.wait(dt))return !!own;return true}
  lead(dt);if(own.left<=0){contact(own.L);return false}return true
 }
 function stop(){own=ride=letGo=me=null;LiftClock.want=0;unpark();P.charge=0}
 const foot=()=>!!own&&own.foot;

 // ---------- vehicles ----------
 // Bar and doors of a vehicle somebody sits in or gets into.
 function dress(model,r){
  if(r.kind==='chair')model.children[1].rotation.x=-BAR_UP*(1-r.bar);
  else if(r.kind==='cabin'){const f=liftSide(r.L);LEAVES.forEach(([x,z],i)=>{const g=model.children[2+i];leafMatrix(g.matrix,x,z,x===-f?r.doors:0);g.matrixWorldNeedsUpdate=true})}
 }
 // A T-bar with its rope: c = middle of the wooden bar, reel = where the rope comes from, k = how far it leans into the pull.
 const cross=new V3(),reel=new V3(),A=new V3(),B=new V3(),spot={};
 function drawTow(model,L,yaw,k,root){
  const f=liftSide(L),[bar,line,drum]=model.children;/* in first person the bow would hang right in front of the eyes */bar.visible=model!==fleet.tow.player||camMode!==3||!!spec;bar.geometry=fleet.tow.hands[f<0?1:0];
  q1.setFromAxisAngle(UPV,yaw);if(root){q2.copy(root.quaternion).invert();model.position.copy(cross).sub(root.position).applyQuaternion(q2);model.quaternion.copy(q2).multiply(q1)}else{model.position.copy(cross);model.quaternion.copy(q1)}
  v1.copy(reel).sub(cross).applyQuaternion(q2.copy(q1).invert());drum.position.copy(v1);v1.y-=.66;
  const tilt=-k*(Math.atan2(v1.y,Math.hypot(v1.x,v1.z))-.559);bar.rotation.x=tilt;bar.position.set(0,-.8,.24).applyAxisAngle(XAX,tilt);
  v2.set(0,.62,1.07).applyAxisAngle(XAX,tilt);line.position.copy(v2);v1.sub(v2);const l=v1.length();line.scale.y=Math.max(.15,l);line.quaternion.setFromUnitVectors(UPV,v1.multiplyScalar(1/l))
 }
 // Behind the hips on skis and above the rear of the saddle on a snowmobile.
 const anchor=(board,q,out)=>(board===2?out.set(0,.98,-.65):out.set(0,.8,-.28)).applyQuaternion(q);
 function hanging(L,t){const R=loopOf(L);loopSpot(R,t,spot);const sx=Math.sin(spot.w),sz=Math.cos(spot.w);A.set(spot.x-.24*sx,Math.max(hAt(spot.x,spot.z)+1.2,spot.y-4.1)+.8,spot.z-.24*sz);reel.set(spot.x+.83*sx,spot.y,spot.z+.83*sz);return spot.w}
 // While riding: r from scene(), p = rider, q = ground under the skis.
 function towRide(model,r,p,q,board,root){
  const L=r.L,s=r.s+.83+r.lead;cross.copy(p).add(anchor(board,q,v3));if(s<L.len)reel.set(...lane(L,s).toSpliced(1,0,cableY(L,s)));else{const R=loopOf(L);loopSpot(R,loopTime(R,L,L.len-.01)+(s-L.len)/V,spot);reel.set(spot.x,spot.y,spot.z)}
  drawTow(model,L,yawOf(L),r.inn===false?1:sstep(0,2,r.pull),root);
  // One hand holds on to the bow of the T-bar beside the hip.
  if(board!==2){const f=liftSide(L);v2.set(f*.585,.17,.34).applyAxisAngle(XAX,model.children[0].rotation.x).applyAxisAngle(UPV,yawOf(L)).applyQuaternion(q2.copy(q).invert()).add(v3.set(0,.8,-.28));
   r.reach=[null,null];r.reach[f>0?0:1]=[v2.x,v2.y+.03,v2.z,r.inn?sstep(.1,1.2,r.pull):1]}
 }
 // On its way to a rider: down from the wheel, along the closed side, in behind the legs. left = seconds until it pulls.
 function towCome(model,L,t,p,q,board,left){
  const w=hanging(L,t),y=yawOf(L),f=liftSide(L);anchor(board,q,v3);const [sx,sz]=spin(y,f*1.02,-.45);B.set(p.x+sx,p.y+v3.y+.05,p.z+sz);
  cross.copy(A).lerp(B,down(.55,1.6,left)).lerp(v2.copy(p).add(v3),down(0,.5,left));drawTow(model,L,turnTo(w,y,down(.6,1.5,left)),0,null)
 }
 // Let go at the top: out to the closed side, up and back under its reel.
 function towAway(model,g){
  const {L,s,t,board}=g,R=loopOf(L),w=hanging(L,loopTime(R,L,Math.min(L.len-.01,s))+t+PULL/2),y=yawOf(L),[x,z]=lane(L,s+V*t*down(-.2,1.6,t)),f=liftSide(L),[sx,sz]=spin(y,f*1.05*sstep(0,.42,t),-.28);
  B.set(x+sx,hAt(x,z)+(board===2?.98:.8),z+sz);cross.copy(B).lerp(A,sstep(.3,1.45,t));drawTow(model,L,turnTo(y,w,sstep(.3,1.45,t)),down(0,1.2,t),null)
 }
 // Own vehicle: called by placeRig. Returns true when the rig is placed as well.
 function place(){
  me=null;const tow=fleet.tow.player;
  if(P.mode!=='lift'){
   if(letGo){tow.visible=true;towAway(tow,letGo)}
   else if(own&&own.phase==='in'&&own.kind==='tow'&&own.veh&&own.left<1.6){tow.visible=true;towCome(tow,own.L,slotTime(own.veh.R,own.veh.c),P.p,rig.quaternion,gear.board,own.left)}
   if(own&&own.phase==='in'&&own.kind==='chair'&&own.left<2)me={kind:'look',look:[0,-liftSide(own.L)*.95*down(.25,.6,own.left)*down(1.5,2,own.left)*(own.v<1.2?1:.4),0]};
   return false
  }
  const r=me=info(),model=fleet[r.kind].player,yaw=yawOf(r.L);
  if(r.kind==='tow'){towRide(model,r,P.p,rig.quaternion,gear.board,null);return true}
  model.position.copy(P.p);model.quaternion.setFromAxisAngle(UPV,yaw);dress(model,r);
  const [dx,dz]=spin(yaw,r.x,r.z);rig.position.set(P.p.x+dx,P.p.y+r.y,P.p.z+dz);rig.quaternion.setFromAxisAngle(UPV,yaw+r.yaw);return true
 }
 // The loop leaves out the vehicle somebody rides in, and every one that would stand in the vehicle of a friend.
 function taken(R,c,x,z,yaw){
  if(rideSlot&&rideSlot.R===R&&rideSlot.c===c)return true;
  if(own&&own.phase==='in'&&own.kind==='tow'&&own.veh&&own.veh.R===R&&own.veh.c===c&&own.left<1.6)return true;
  for(const k of cars)if(k.kind===R.kind&&(k.R===R&&k.c===c||(k.x-x)**2+(k.z-z)**2<9&&Math.cos(k.yaw-yaw)>.5))return true;
  return false
 }

 // ---------- friends ----------
 // la: [1 got on here | 2 passing through | 3 getting off | 4 walks to the lane, rank, riders in the vehicle, on foot]. Older versions send nothing.
 const field=()=>P.mode==='lift'?[P.liftIn?1:2,ride?ride.rank:0,ride?ride.n:1,0]:own&&own.phase==='out'?[3,0,1,+own.foot]:own&&own.foot?[4,0,1,1]:undefined;
 function read(p,a){p.la=Array.isArray(a)&&a.length===4&&a.every(v=>Number.isInteger(v)&&v>=0&&v<5)?a:null;if(p.la&&p.la[0]<3)p.laRide=p.la}
 // The line a friend rides on, when an older version does not tell.
 function locate(p,kind){
  const on=L=>L&&L.kind===kind&&(()=>{const x=p.pos.x-L.ax,z=p.pos.z-L.az,s=x*L.dx+z*L.dz;return s>-1&&s<L.len+1&&Math.abs(x*L.px+z*L.pz+2.5)<1.3&&Math.cos(p.yaw-yawOf(L))>.5})();
  if(on(p.line))return p.line;return p.line=LIFTDATA.find(on)||LIFTDATA.map(L=>L.down).find(on)||null
 }
 // Seconds until the vehicle of a waiting friend is there, as the friend is shown here (a little late, see net.js); -1: does not wait.
 const waits=(p,now)=>{const d=p.due;if(!d||(p.shown||p.s)[11])return -1;const l=(d.at+(p.delay||0)-now)/1000;return l>-.6?Math.max(0,l):-1};
 // A line at s, also in a bend: there its direction changes on the way.
 const frame=(L,s)=>{if(!L.curve)return L;const q=L.curve.at(s),f=liftSide(L),o=Object.create(L);o.dx=q.dx;o.dz=q.dz;o.px=f*q.dz;o.pz=-f*q.dx;return o};
 // The scene a friend is in, or null. Also says whether they are on foot at the moment.
 function friend(p,s,now){
  const kind=s[11]===7?'cabin':s[11]===6?'tow':s[11]===3?'chair':'',lf=Crew.riding(p,now),la=p.la&&(p.la[0]<3?p.la:p.laRide);
  if(!kind){
   const l=waits(p,now),k=l>=0&&p.due.kind;p.feet=s[11]===0&&(p.la&&p.la[0]>2&&!!p.la[3]||k==='cabin'&&s[10]<2&&l<.95);
   if(s[11]===0){p.from={x:p.pos.x,z:p.pos.z,yaw:p.yaw};if(!p.feet)p.mount=p.from}friendSled(p,s,null);return null
  }
  p.feet=kind==='cabin'||kind==='chair'&&s[10]===2;
  const L=lf&&lf.kind===kind?liftLines()[lf.i]:locate(p,kind);if(!L)return null;
  const at=L.curve?(lf?lf.v/100:0):(p.pos.x-L.ax)*L.dx+(p.pos.z-L.az)*L.dz;
  const r=scene({L:frame(L,at),s:at,seat:Crew.seatOf(kind,lf?lf.seat:0,L),inn:!la||la[0]===1,rank:la?la[1]:0,from:at<9?p.from:null,fix:null,board:s[10]});friendSled(p,s,r);return r
 }
 // The vehicle that comes for a friend who waits: one of the loop, a little faster or slower than the others, so it is there in time.
 function calling(id,p,now,dt){
  const l=waits(p,now),kind=l>=0&&p.due.kind,L=kind&&liftLines()[p.due.i],R=L&&loopOf(L),m11=(p.shown||p.s)[11];
  if(p.away&&p.awayM){if((p.away.t+=dt)>1.6){p.awayM.parent?.remove(p.awayM);p.awayM=p.away=null}else{towAway(p.awayM,p.away);cars.push({kind:'tow',x:p.awayM.position.x,z:p.awayM.position.z,yaw:yawOf(p.away.L)})}}
  const drop=()=>{if(p.carM){p.carM.parent?.remove(p.carM);p.carM=null}};
  if(!R){drop();if(p.car&&!(m11===3||m11===6||m11===7))p.car=null;if(p.car)cars.push({kind:p.car.R.kind,R:p.car.R,c:p.car.c,x:1e9,z:0,yaw:0});return}
  // One vehicle for the whole crew; my own crew uses mine.
  if(Crew.here&&Crew.here.id===p.due.id||[...peers].some(([u,q])=>q.due&&q.due.id===p.due.id&&u!==id&&(waits(q,now)>=0?u<id:!!(q.shown&&q.shown[11])))){drop();p.car=null;return}
  if(!p.car||p.car.R!==R){let cost=1e9;for(let c=0;c<R.count;c++){const d=due(R,c,L),k=d<.4||Crew.here&&own&&own.veh&&own.veh.R===R&&own.veh.c===c||[...peers.values()].some(q=>q!==p&&q.car&&q.car.R===R&&q.car.c===c)?1e8:Math.abs(Math.log(clamp(pace(d,Math.max(l,.4)),.02,50)));if(k<cost){cost=k;p.car={R,c,d}}}drop()}
  p.car.d-=dt*clamp(pace(p.car.d,Math.max(l,.02)),0,6);
  // One after the other, like the crews.
  const after=(d,w)=>{if(w<l-.4)p.car.d=Math.max(p.car.d,d+Math.min(1.5,(l-w)*.7))};
  for(const q of peers.values())if(q!==p&&q.carM&&q.car&&q.car.R===R)after(q.car.d,waits(q,now));
  if(own&&own.phase==='in'&&own.veh&&own.veh.R===R)after(due(R,own.veh.c,L),own.left);
  if(!p.carM){p.carM=fleet[kind].player.clone();p.carM.visible=true;fleet[kind].player.parent.add(p.carM)}
  const t=loopTime(R,L,AT[kind])-p.car.d,m=p.carM;
  if(kind==='tow'){groundQuat(p.yaw,normalAt(p.pos.x,p.pos.z,v3),q1);towCome(m,L,t,p.pos,q2.copy(q1),p.s[10],Math.max(p.car.d,l))}
  else{loopSpot(R,t,spot);m.position.set(spot.x,spot.y-(kind==='cabin'?3.32:2.5),spot.z);m.quaternion.setFromAxisAngle(UPV,spot.w);dress(m,{kind,L,bar:0,doors:spot.d})}
  cars.push({kind,R,c:p.car.c,x:m.position.x,z:m.position.z,yaw:spot.w})
 }

 // What a friend leaves behind: the T-bar that swings back up, and nothing else once they are gone.
 function release(p){for(const k of ['carM','awayM','sledM']){p[k]?.parent?.remove(p[k]);p[k]=null}p.car=p.away=p.sledK=null}
 function after(p,was,s){
  if(was[11]===6&&!s[11]&&p.line&&p.line.kind==='tow'){const L=p.line,at=(p.pos.x-L.ax)*L.dx+(p.pos.z-L.az)*L.dz;if(at>L.len-16&&at<L.len){p.away={L,s:at,t:0,board:s[10]};p.awayM=fleet.tow.player.clone();p.awayM.visible=true;fleet.tow.player.parent.add(p.awayM)}}
 }

 // ---------- the body ----------
 // Two poses become one: first the standing one is kept (step 1), then the seated one is mixed with it before the limbs are bent to fit.
 const Mix={step:0,w:0,r:null,off:new V3(),pelv:new V3(),pelQ:new T.Quaternion(),tor:new T.Quaternion(),head:new T.Euler(),hint:0,
  sk:[new V3(),new V3()],sq:[new T.Quaternion(),new T.Quaternion()],hand:[new V3(),new V3()],tip:[new V3(),new V3()],dp:new V3(),dq:new T.Quaternion(),
  deck(d){
   if(this.step===1){this.dp.copy(d.position).add(this.off);this.dq.copy(d.quaternion);return}
   const r=this.r;if(r&&r.kind==='chair'){d.position.x-=.19+.12*r.spread;d.position.y=lerp(-.515,-.5,r.hang);d.rotation.x=.22*r.hang}
   if(this.step===2){d.position.lerp(this.dp,1-this.w);d.quaternion.slerp(this.dq,1-this.w)}
  },
  feet(k,p,q){
   if(this.step===1){this.sk[k].copy(p).add(this.off);this.sq[k].copy(q);return}
   const r=this.r;if(r&&r.kind==='chair'){p.x+=(k?-1:1)*.117*r.spread;p.y=lerp(r.board>1&&!r.L.curve?-.515+.05*this.w:-.515,-.5,r.hang);q.setFromEuler(e1.set(.22*r.hang,0,0))}
   if(this.step===2){p.lerp(this.sk[k],1-this.w);q.slerp(this.sq[k],1-this.w)}
  },
  hips(p,q){if(this.step===1){this.pelv.copy(p).add(this.off);this.pelQ.copy(q)}else if(this.step===2){p.lerp(this.pelv,1-this.w);q.slerp(this.pelQ,1-this.w)}},
  up(v){if(this.step===1){this.hint=v;return v}return this.step===2?lerp(this.hint,v,this.w):v},
  chest(q){if(this.step===1){this.tor.copy(q);return}if(this.step===2)q.slerp(this.tor,1-this.w);const b=this.r&&this.r.bend;if(b)q.premultiply(q1.setFromEuler(e1.set(b[0],b[1],b[2])))},
  face(r){if(this.step===1){this.head.copy(r);return}if(this.step===2)r.set(lerp(this.head.x,r.x,this.w),lerp(this.head.y,r.y,this.w),lerp(this.head.z,r.z,this.w));const l=this.r&&this.r.look,b=this.r&&this.r.bend;if(l){r.x+=l[0];r.y+=l[1]}if(b)r.x-=b[0]*.6},
  grab(k,h){if(this.step===1){this.hand[k].copy(h).add(this.off);return}if(this.step===2)h.lerp(this.hand[k],1-this.w);const o=this.r&&this.r.reach&&this.r.reach[k];if(o)h.lerp(v3.set(o[0],o[1],o[2]),clamp(o[3],0,1))},
  pole(k,t){if(this.step===1)this.tip[k].copy(t).add(this.off);else if(this.step===2)t.lerp(this.tip[k],1-this.w)}
 };
 const stood={mode:'ski',lift:null,tuck:0,brake:0,edge:0,steer:0,latA:0,spinV:0,flipV:0,grab:-1,airT:0,sw:false,pushPh:1,poleT:9};
 // Called by poseSkier for a rider in a scene. a.act: what scene() said, or null.
 function pose(dt,a,r){
  if(!r||r.kind==='look'){
   const b=a.feet?{...a,gear:{...a.gear,board:3}}:a;if(r){Mix.step=3;Mix.r=r}try{poseRider(dt,b)}finally{Mix.step=0;Mix.r=null}return
  }
  // Floors are level, whatever the snow was like before.
  a.AN.gz=damp(a.AN.gz||0,0,14,dt);a.AN.gx=damp(a.AN.gx||0,0,14,dt);
  const L=r.L,yaw=r.yaw+yawOf(L),walks=r.feet||r.board>1&&r.kind==='chair',sp=r.kind==='cabin'?r.walk:r.rest?0:a.P.v.length();
  const up={...a,gear:walks?{...a.gear,board:3}:a.gear,P:Object.assign(Object.create(a.P),stood,{v:new V3(Math.sin(yaw)*sp,0,Math.cos(yaw)*sp),yaw,idleT:sp<.3?1:0,charge:r.kind==='chair'&&r.w<.05&&r.inn?.12:0})};
  Mix.r=r;Mix.w=r.w;Mix.off.set(...r.off);
  try{
   if(r.kind==='cabin'&&r.w<=0&&!r.off[2]){Mix.step=3;poseRider(dt,up)}
   else if(r.w>=.999){Mix.step=3;poseRider(dt,a)}
   else{Mix.step=1;poseRider(dt,up);Mix.step=2;poseRider(0,a)}
  }finally{Mix.step=0;Mix.r=null}
 }
 // A change of style (skis off, onto the seat, off the snowmobile) never jumps: the last pose runs into the new one.
 const inv=new T.Matrix4(),mt=new T.Matrix4(),sc=new V3(),ONE=new V3(1,1,1),FADE=.32;
 function soften(dt,a){
  const {AN,BONES,SK}=a,node=BONES[0].parent,key=(a.feet||a.act&&a.act.feet?'f':'s')+(a.gear.board===2&&!a.feet&&a.P.mode!=='lift'?'m':'')+(a.P.mode==='lift'?'l':a.P.mode==='crash'?'c':'');
  const list=AN.softL?.[0]===BONES[0]?AN.softL:AN.softL=[...BONES,...SK.ski,...SK.cuff,...SK.pole,a.deck,...a.bootGaiters].filter(Boolean),hq=SK.head.quaternion;
  node.updateWorldMatrix(true,false);
  // A friend starts with a copy of my values: every rider needs their own memory.
  const s=AN.soft&&AN.soft.of===list?AN.soft:(AN.soft={of:list,key,t:1,M:new T.Matrix4(),v:new V3(),p:new V3(),h:new T.Quaternion(),hf:new T.Quaternion(),L:list.map(()=>[new V3(),new T.Quaternion()]),F:list.map(()=>[new V3(),new T.Quaternion()])});
  if(s.key!==key){
   const crash=(s.key+key).includes('c');s.key=key;s.M.elements[12]+=s.v.x*dt;s.M.elements[13]+=s.v.y*dt;s.M.elements[14]+=s.v.z*dt;inv.copy(node.matrixWorld).invert().multiply(s.M);v1.setFromMatrixPosition(inv);
   if(!crash&&v1.length()<3){s.t=0;s.hf.copy(s.h);list.forEach((o,i)=>{mt.compose(s.L[i][0],s.L[i][1],ONE).premultiply(inv).decompose(s.F[i][0],s.F[i][1],sc)})}else s.t=1
  }
  if(s.t<1){s.t=Math.min(1,s.t+dt/FADE);const k=1-sstep(0,1,s.t);if(k>0)list.forEach((o,i)=>{o.position.lerp(s.F[i][0],k);o.quaternion.slerp(s.F[i][1],k)});if(k>0)hq.slerp(s.hf,k)}
  s.h.copy(hq);
  // The last pose keeps moving with the rider while it fades out.
  v1.setFromMatrixPosition(node.matrixWorld);if(dt>1e-4&&v1.distanceTo(s.p)<3)s.v.subVectors(v1,s.p).multiplyScalar(1/dt);s.p.copy(v1);
  s.M.copy(node.matrixWorld);list.forEach((o,i)=>{s.L[i][0].copy(o.position);s.L[i][1].copy(o.quaternion)})
 }

 // ---------- pictures ----------
 // First person: where the eyes are on the lift, from the vehicle: side, up, forward, and which way they look.
 const eyes={x:0,y:0,z:0,yaw:0,w:1};
 function eye(){
  const r=me&&me.L?me:P.mode==='lift'?info():null;if(!r||r.kind==='tow')return null;const cab=r.kind==='cabin',back=r.yaw;
  const [sx,sz]=cab?spin(r.w>0?r.yaw:0,0,-.47):[0,.24-.1],[ux,uz]=cab?spin(r.yaw,0,r.w>0?-.216:.1):[0,.48];
  eyes.w=r.w;eyes.x=r.x+lerp(ux,sx,r.w);eyes.z=r.z+lerp(uz,sz,r.w);eyes.y=cab?lerp(r.y+1.55,1.26,r.w):lerp(1.03,.77,r.w);eyes.yaw=back;return eyes
 }
 // Third person: a camera on the open side of the station watches the scene, before and afterwards the normal one takes over smoothly.
 const film={k:0,on:null,pos:new V3(),keep:new V3(),kept:false,look:new V3(),base:new V3()};
 function shot(L,top){
  const st=top?L.isLand?L.home.mate.lower:L.upper:null,b=!top&&Stations.boards.find(q=>q.L===L);if(!st&&!b)return null;const g=st||b;
  const list=top?[[-2.6,6.6],[-2.4,8.4],[-1.2,9.4],[-3.4,5.4],[-.4,10.4],[1.5,11.5]]:[[8.4,7],[8.6,8.4],[7,8.8],[10,6.4],[6,9.6],[11.5,8]];
  for(const [u,v] of list){const x=g.x+g.ux*u+g.vx*v,z=g.z+g.uz*u+g.vz*v;if(!solidNear(x,z,.55))return new V3(x,hAt(x,z)+2.05,z)}
  return null
 }
 function filming(){
  if(own)return own.phase==='in'?[own.L,false]:own.path&&own.d>own.path.len-2.2&&!own.stage||own.stage&&own.w>.3?null:[own.L,true];
  if(P.mode!=='lift')return null;const L=P.lift,s=P.liftS,e=ends(L)?exitLeft(L,s):99,cab=L.kind==='cabin';
  if(P.liftIn&&s<(cab?7.2:L.kind==='tow'?6:9))return [L,false];if(e<(cab?10:L.kind==='tow'?13:9.5))return [L,true];return null
 }
 // Before the normal camera works on: give it back its own place.
 function preCam(){if(film.kept){cam.position.copy(film.base);film.kept=false}}
 function postCam(dt){
  const want=camMode===3||spec||DBG.cam||Welcome.on()?null:filming();if(camMode===3||spec||DBG.cam||Welcome.on()){film.k=0;film.on=null;return}
  if(want){const key=want[0].name+(liftLines().indexOf(want[0]))+want[1];if(film.key!==key||!film.on){const p=shot(...want);if(film.k<.02||!p)film.on=p&&p;else if(film.key!==key)film.on=p;film.key=key}}
  const goal=want&&film.on?1:0;film.k=clamp(film.k+(goal?dt/1.15:-dt/1.25),0,1);if(film.k<=0){film.on=goal?film.on:null;return}
  const w=sstep(0,1,film.k);film.base.copy(cam.position);film.kept=true;
  rig.updateMatrixWorld(true);v1.setFromMatrixPosition(BONES[BI.che].matrixWorld);if(film.k<=dt/1.1)film.look.copy(v1);else film.look.lerp(v1,1-Math.exp(-9*dt));if(film.look.distanceTo(v1)>4)film.look.copy(v1);
  // Straight ahead of the normal camera, at the distance of the rider.
  cam.getWorldDirection(v2);v2.multiplyScalar(Math.max(2,cam.position.distanceTo(v1))).add(cam.position);
  cam.position.lerp(film.on,w);const g=hAt(cam.position.x,cam.position.z)+.8;if(cam.position.y<g)cam.position.y=g;
  cam.lookAt(v2.lerp(film.look,w));cam.fov=lerp(cam.fov,Math.max(FOV.min,48*fovK()),w);cam.updateProjectionMatrix()
 }
 return {release,after,enter,step,stop,contact,alone,need,pick,sort,gap,start,advance,haste,leave,info,place,taken,dress,towRide,friend,calling,read,field,pose,soften,eye,preCam,postCam,Mix,lead,cars,towAway,
  // The eyes are on the move: first person turns softly then.
  get moving(){return !!own||P.mode==='lift'&&!!filming()},get busy(){return !!own||!!letGo},get led(){return !!own},get foot(){return foot()},get me(){return me},get own(){return own},get film(){return film.k}}
})();
