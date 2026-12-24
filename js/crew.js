// Freeride · Riding lifts together (since 1.8.25). Whoever reaches the boarding lane of a lift while others are online waits there
// for a moment; everybody who comes to the same lane in that time gets into the same chair or cabin. A T-bar takes one rider at a time.
// There is no host: every state message carries five numbers (lf), and all riders draw the same conclusions from them.
// How the riders move meanwhile, get on and get off again: js/liftscene.js (since 1.8.63).
const makeCrew=me=>{
 // LAST: so close to departure nobody gets on any more, the line may be slow. GAP: seconds between two vehicles that are called.
 const {P,peers,board}=me,CAP={chair:3,cabin:4,tow:1},WAIT=3.6,FRESH=3000,LAST=1.6,GAP={chair:3.2,cabin:6,tow:2.2},CLEAR={chair:[5.5,1.7],cabin:[5.1,1.1],tow:[5,3]};
 // Places in the vehicle: metres to the side, and whether the rider looks back. In a gondola the first two sit away from the door.
 const SEATS={chair:[[0,0],[.645,0],[-.645,0]],cabin:[[1,0],[1,1],[-1,0],[-1,1]]},AISLE=.52;
 let here=null; // {L, crew number, seat, left: seconds until departure, x, z: waiting place, ride}
 const index=L=>liftLines().indexOf(L),fresh=(p,now)=>p.lf&&now-p.lf.at<FRESH;
 const crewId=()=>1+Math.floor(Math.random()*2e9);
 // All riders of one crew except me, as [uid, peer].
 const mates=now=>here?[...peers].filter(([,p])=>fresh(p,now)&&p.lf.id===here.id):[];
 const free=(kind,list)=>{const t=new Set(list.map(([,p])=>p.lf.seat));for(let i=0;i<CAP[kind];i++)if(!t.has(i))return i;return -1};
 // Which free seat: the one closest to where the rider comes in, so nobody has to walk through the others.
 const choose=(kind,list,b,u)=>{const t=new Set(list.map(([,p])=>p.lf.seat)),open=[];for(let i=0;i<CAP[kind];i++)if(!t.has(i))open.push(i);return open.length?me.pick?me.pick(kind,open,b,u,list):open[0]:-1};
 const along=()=>(P.p.x-here.b.x)*here.b.ux+(P.p.z-here.b.z)*here.b.uz;
 const leftOf=(p,now)=>p.lf.v/1000-(now-p.lf.at)/1000;
 // Crews still waiting at this lift: number → its riders. A crew of which somebody has left already is gone.
 function waitingAt(L,now){const k=index(L),m=new Map();for(const e of peers)if(fresh(e[1],now)&&e[1].lf.ride===0&&e[1].lf.i===k)(m.get(e[1].lf.id)||m.set(e[1].lf.id,[]).get(e[1].lf.id)).push(e);
  for(const [,p] of peers)if(fresh(p,now)&&p.lf.ride)m.delete(p.lf.id);return m}
 const leaves=(list,now)=>Math.min(...list.map(e=>leftOf(e[1],now)));
 // Where to stand: beside the lane, clear of passing vehicles, as close as possible to where the rider came in and not inside a friend.
 function place(){
  const b=here.b;let best=1e9;
  for(const o of [0,1.35,-1.35,2.7,-2.7,4.05,-4.05]){const u=clamp(here.u+o,b.u0+.4,b.u1-.4),v=4.35,x=b.x+b.ux*u+b.vx*v,z=b.z+b.uz*u+b.vz*v;let cost=Math.abs(u-here.u);
   for(const [,p] of peers)if(Math.hypot(p.pos.x-x,p.pos.z-z)<1.25)cost+=20;if(cost<best){best=cost;here.x=x;here.z=z}}
 }
 // Reached the lane. Returns after either boarding at once or starting to wait.
 function enter(b,u,now=performance.now()){
  const L=b.L,kind=L.kind;if(!CAP[kind]||!peers.size){here=null;if(me.alone)me.alone(b);else board(L,u);return}
  // need: seconds this rider takes to get to the lane.
  const need=me.need?me.need(b):0,last=Math.max(LAST,need);let pick=null,wait=kind==='tow'?Math.max(1,need):Math.max(WAIT,need);
  for(const [id,list] of waitingAt(L,now)){const left=leaves(list,now);if(left<-.2)continue;
   const seat=left<last?-1:choose(kind,list,b,u);if(seat<0)wait=Math.max(wait,left+GAP[kind]);else if(!pick||left<pick.left)pick={id,seat,left}}
  // Not into a vehicle that has only just set off.
  const [far,pace]=CLEAR[kind],k=index(L);for(const [,p] of peers)if(fresh(p,now)&&p.lf.ride&&p.lf.i===k)wait=Math.max(wait,(far-p.lf.v/100)/pace);
  here={L,b,u,ride:0,t:now,...(pick||{id:crewId(),seat:choose(kind,[],b,u),left:wait})};place();me.send?.()
 }
 // One step while waiting; true as long as the rider stands at the lane and cannot move.
 function wait(dt,now=performance.now()){
  if(!here||here.ride)return false;
  if(P.mode!=='ski'){here=null;return false}
  // The game stood still (pause, a menu, a hidden tab) and the others have gone: line up again.
  if(now-here.t>1500&&here.left-(now-here.t)/1000<LAST){enter(here.b,here.u,now);if(!here)return true}
  const {L}=here,kind=L.kind;let list=mates(now).filter(e=>!e[1].lf.ride);
  // By the real clock: with a low frame rate game time runs slower, and friends must not wait for a slow computer.
  here.left-=Math.max(dt,(now-here.t)/1000);here.t=now;
  const others=waitingAt(L,now);
  // Two crews that fit into one vehicle become one, always under the lower number, so all of them come to the same end at once.
  // Both take the same new time: the earlier crew waits for the later one, but only as long as somebody on the way needs.
  const joins=(o,l)=>here.left>LAST&&l>LAST&&o.length+list.length+1<=CAP[kind],sled=e=>e[1].s?.[10]===2&&!e[1].feet;
  for(const [id,o] of others){
   const l=leaves(o,now);if(id===here.id||!joins(o,l))continue;
   here.left=Math.min(Math.max(l,here.left),Math.max(Math.min(l,here.left),me.slow?.()||[...o,...list].some(sled)?6:3.3));if(id>here.id)continue;
   here.id=id;if(o.some(e=>e[1].lf.seat===here.seat))here.seat=choose(kind,o.length+list.length<CAP[kind]?[...o,...list]:o,here.b,along());list=o;here.known=new Set(o.map(e=>e[0]));here.hold=now+400;place();me.send?.();break
  }
  // Shortly before a chair comes a gap in the middle closes.
  if(me.sort&&here.left<3&&here.left>LAST){const s=me.sort(kind,list);if(s>=0&&s!==here.seat){here.seat=s;me.send?.()}}
  // Same seat twice: whoever is closer to a free place moves on, so nobody walks across; at the end the lower session id keeps it.
  const yields=(u,q)=>{if(me.gap&&here.left>3){const d=me.gap(kind,list,here.b,P.p)-me.gap(kind,list,here.b,q);if(Math.abs(d)>.15)return d<0}return u<me.uid};
  if(list.some(([u,p])=>p.lf.seat===here.seat&&yields(u,p.pos))){const s=choose(kind,list,here.b,along());if(s<0){here.id=crewId();here.left=Math.max(here.left,0)+GAP[kind];here.seat=0;list=[]}else here.seat=s;place();me.send?.()}
  // Somebody new in the crew who needs longer: their time counts for all. Otherwise everybody goes with the first one, and whoever
  // has just joined waits a moment until the others know.
  here.known=here.known||new Set(list.map(e=>e[0]));
  for(const e of list){const l=leftOf(e[1],now);if(!here.known.has(e[0])){here.known.add(e[0]);if(here.left>LAST&&l>here.left+.2){here.left=l;here.hold=now+400}}}
  if(!(now<here.hold))for(const e of list)here.left=Math.min(here.left,Math.max(0,leftOf(e[1],now)));
  // One vehicle after the other: whoever leaves first goes first, at the same time the lower number.
  if(here.left>LAST*.6)for(const [id,o] of others){const l=leaves(o,now);if(id===here.id||joins(o,l))continue;if((l<here.left-.3||l<=here.left+.3&&id<here.id)&&here.left<l+GAP[kind]-.05)here.left=l+GAP[kind]}
  // A mate has already set off: follow at once.
  if(mates(now).some(e=>e[1].lf.ride))here.left=Math.min(here.left,.3);
  if(me.move)me.move(dt);else{
   const k=1-Math.exp(-9*dt),dx=here.x-P.p.x,dz=here.z-P.p.z,g=Math.min(k,2.2*dt/(Math.hypot(dx,dz)||1));P.v.set(0,0,0);P.p.x+=dx*g;P.p.z+=dz*g;P.p.y=hAt(P.p.x,P.p.z);P.yaw+=wrapA(Math.atan2(L.dx,L.dz)-P.yaw)*k;P.brake=P.skid=P.tuck=P.edge=P.steer=0
  }
  me.text?.(CAP[kind]<2?L.name+', '+liftType(L):L.name+', '+(list.length+1)+'/'+CAP[kind]+', Others can get on with you');
  if(here.left>0)return true;
  here.ride=1;board(L,3);me.send?.();return false
 }
 // While riding: how many metres mates in the same vehicle are ahead (someone fast-forwards, or left a moment earlier).
 function behind(now=performance.now()){
  if(!here?.ride||P.mode!=='lift')return 0;let d=0;const list=mates(now);
  // On a very slow line two riders may have taken the same place: the lower session id keeps it here too.
  if(list.some(([u,p])=>p.lf.ride&&p.lf.seat===here.seat&&u<me.uid)){const s=free(P.lift.kind,list);if(s<0){here=null;return 0}here.seat=s;me.send?.()}
  for(const [,p] of list){if(!p.lf.ride||p.lf.i!==index(P.lift))continue;const s=p.lf.v/100+Math.hypot(p.s[3],p.s[5])*Math.min(.5,(now-p.lf.at)/1000);d=Math.max(d,s-P.liftS)}
  if(d>60){here.id=crewId();return 0}return d
 }
 // What goes into the state message: lift, crew, seat, 0 waiting or 1 riding, then ms left or cm along the lift.
 function field(){
  if(here?.ride&&P.mode!=='lift')here=null;if(!here)return;
  return [index(here.ride?P.lift:here.L),here.id,here.seat,here.ride,Math.round(Math.max(0,here.ride?P.liftS*100:here.left*1000))]
 }
 // due: when the vehicle of a waiting friend is there; it stays known until the friend is seen in it.
 function read(p,a,now=performance.now()){
  const L=Array.isArray(a)&&a.length===5&&a.every(v=>Number.isInteger(v)&&v>=0&&v<3e9)&&liftLines()[a[0]];
  p.lf=L&&CAP[L.kind]&&a[2]<CAP[L.kind]&&a[3]<2?{i:a[0],id:a[1],seat:a[2],ride:a[3],v:a[4],kind:L.kind,at:now}:null;
  if(p.lf&&p.lf.ride)p.rode=p.lf;
  if(!p.lf)p.due=null;else if(!p.lf.ride)p.due={at:now+a[4],i:a[0],id:a[1],seat:a[2],kind:L.kind}
 }
 // L: the line, it says on which side the door of the gondola is.
 const seatOf=(kind,i,L)=>{const s=SEATS[kind]?.[i]||(SEATS[kind]||SEATS.chair)[0];return {x:kind==='cabin'?s[0]*AISLE*(L?liftSide(L):1):s[0],back:!!s[1],i}};
 // The ride of a friend as it is shown here: their place on the slope comes a little later than the news that they got off.
 const riding=(p,now=performance.now())=>fresh(p,now)&&p.lf.ride?p.lf:p.rode&&p.shown&&p.shown[11]&&now-p.rode.at<1500?p.rode:null;
 // My own place in the vehicle, and that of another rider. lead: the rider whose vehicle is drawn for the whole crew ('me' = mine).
 const mine=()=>here?.ride&&P.mode==='lift'?seatOf(P.lift.kind,here.seat,P.lift):null;
 function other(uid,p,now=performance.now()){
  const lf=riding(p,now);if(!lf)return null;const r={...seatOf(lf.kind,lf.seat,liftLines()[lf.i]),lead:null};
  if(here?.ride&&P.mode==='lift'&&lf.id===here.id&&(lf.i===index(P.lift)?Math.abs(lf.v/100-P.liftS)<9:p.pos.distanceToSquared(P.p)<81))r.lead='me';
  else for(const [u,q] of peers){const o=u<uid&&(!q.shown||q.shown[11])&&riding(q,now);if(o&&o.id===lf.id&&q.pos.distanceToSquared(p.pos)<81&&(!r.lead||u<r.lead))r.lead=u}
  return r
 }
 // All places taken in my vehicle, and how many crews leave from this lane before mine.
 const seats=(now=performance.now())=>here?[...new Set([here.seat,...mates(now).filter(e=>e[1].lf.ride===here.ride).map(e=>e[1].lf.seat)])]:[0];
 const ahead=(now=performance.now())=>{let n=0;if(here&&!here.ride)for(const [id,o] of waitingAt(here.L,now)){const l=leaves(o,now);if(id!==here.id&&l>-.2&&(l<here.left-.3||l<=here.left+.3&&id<here.id))n++}return n};
 return {riding,enter,wait,behind,field,read,mine,other,seatOf,seats,ahead,drop(){here=null},get here(){return here},CAP}
};
const Crew=makeCrew({P,peers,uid:UID,board:L=>LiftScene.contact(L),alone:b=>LiftScene.alone(b),need:b=>LiftScene.need(b),pick:(...a)=>LiftScene.pick(...a),sort:(...a)=>LiftScene.sort(...a),gap:(...a)=>LiftScene.gap(...a),move:dt=>LiftScene.lead(dt),slow:()=>gear.board===2&&!LiftScene.foot,send(){nextSync=0},text(t){$('racebar').textContent=t}});
