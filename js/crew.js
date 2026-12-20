// Freeride · Riding lifts together (since 1.8.25). Whoever reaches the boarding lane of a chairlift or gondola while others are
// online waits there for a moment; everybody who comes to the same lane in that time gets into the same chair or cabin.
// There is no host: every state message carries five numbers (lf), and all riders draw the same conclusions from them.
const makeCrew=me=>{
 const {P,peers,board}=me,CAP={chair:3,cabin:4},WAIT=2.5,FRESH=3000,LAST=.4; // LAST: so close to departure nobody gets on any more, the line may be slow
 // Places in the vehicle: metres to the side, and whether the rider sits on the front bench and looks back.
 const SEATS={chair:[[0,0],[.645,0],[-.645,0]],cabin:[[0,0],[0,1],[.68,0],[-.68,1]]};
 let here=null; // {L, crew number, seat, left: seconds until departure, x, z: waiting place, ride}
 const index=L=>LIFTDATA.indexOf(L),fresh=(p,now)=>p.lf&&now-p.lf.at<FRESH;
 const crewId=()=>1+Math.floor(Math.random()*2e9);
 // All riders of one crew except me, as [uid, peer].
 const mates=now=>here?[...peers].filter(([,p])=>fresh(p,now)&&p.lf.id===here.id):[];
 const free=(kind,list)=>{const t=new Set(list.map(([,p])=>p.lf.seat));for(let i=0;i<CAP[kind];i++)if(!t.has(i))return i;return -1};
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
  const L=b.L;if(!CAP[L.kind]||!peers.size){here=null;board(L,u);return}
  let pick=null,wait=WAIT;
  for(const [id,list] of waitingAt(L,now)){const left=leaves(list,now);if(left<-.2)continue;
   const seat=left<LAST?-1:free(L.kind,list);if(seat<0)wait=Math.max(wait,left+2);else if(!pick||left<pick.left)pick={id,seat,left}}
  here={L,b,u,ride:0,t:now,...(pick||{id:crewId(),seat:0,left:wait})};place();me.send?.()
 }
 // One step while waiting; true as long as the rider stands at the lane and cannot move.
 function wait(dt,now=performance.now()){
  if(!here||here.ride)return false;
  if(P.mode!=='ski'){here=null;return false}
  const {L}=here,kind=L.kind;let list=mates(now).filter(e=>!e[1].lf.ride);
  // By the real clock: with a low frame rate game time runs slower, and friends must not wait for a slow computer.
  here.left-=Math.max(dt,(now-here.t)/1000);here.t=now;
  // Two riders came at the same moment: both crews become the one with the lower number, if everybody fits in.
  for(const [id,o] of waitingAt(L,now))if(id<here.id&&here.left>LAST&&leaves(o,now)>LAST&&o.length+list.length+1<=CAP[kind]){here.id=id;here.left=leaves(o,now);list=o;here.seat=free(kind,o);place();me.send?.()}
  // Same seat twice: the lower session id keeps it.
  if(list.some(([u,p])=>p.lf.seat===here.seat&&u<me.uid)){const s=free(kind,list);if(s<0){here.id=crewId();here.left=WAIT;here.seat=0;list=[]}else here.seat=s;place();me.send?.()}
  for(const e of list)here.left=Math.min(here.left,Math.max(0,leftOf(e[1],now)));
  // A mate has already set off: follow at once.
  if(mates(now).some(e=>e[1].lf.ride)||!peers.size)here.left=0;
  const k=1-Math.exp(-9*dt),dx=here.x-P.p.x,dz=here.z-P.p.z,g=Math.min(k,2.2*dt/(Math.hypot(dx,dz)||1));P.v.set(0,0,0);P.p.x+=dx*g;P.p.z+=dz*g;P.p.y=hAt(P.p.x,P.p.z);P.yaw+=wrapA(Math.atan2(L.dx,L.dz)-P.yaw)*k;P.brake=P.skid=P.tuck=P.edge=P.steer=0;
  me.text?.(L.name+' · '+(list.length+1)+'/'+CAP[kind]+' · Others can get on with you');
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
  return [index(here.ride?P.lift:here.L),here.id,here.seat,here.ride,Math.round(here.ride?P.liftS*100:Math.max(0,here.left)*1000)]
 }
 function read(p,a,now=performance.now()){
  const L=Array.isArray(a)&&a.length===5&&a.every(v=>Number.isInteger(v)&&v>=0&&v<3e9)&&LIFTDATA[a[0]];
  p.lf=L&&CAP[L.kind]&&a[2]<CAP[L.kind]&&a[3]<2?{i:a[0],id:a[1],seat:a[2],ride:a[3],v:a[4],kind:L.kind,at:now}:null
 }
 const seatOf=(kind,i)=>{const s=SEATS[kind]?.[i]||SEATS.chair[0];return {x:s[0],back:!!s[1],i}};
 // My own place in the vehicle, and that of another rider. lead: the rider whose vehicle is drawn for the whole crew ('me' = mine).
 const mine=()=>here?.ride&&P.mode==='lift'?seatOf(P.lift.kind,here.seat):null;
 function other(uid,p,now=performance.now()){
  if(!fresh(p,now)||!p.lf.ride)return null;const r={...seatOf(p.lf.kind,p.lf.seat),lead:null};
  if(here?.ride&&P.mode==='lift'&&p.lf.id===here.id&&p.lf.i===index(P.lift)&&Math.abs(p.lf.v/100-P.liftS)<9)r.lead='me';
  else for(const [u,q] of peers)if(u<uid&&fresh(q,now)&&q.lf.ride&&q.lf.id===p.lf.id&&q.lf.i===p.lf.i&&q.pos.distanceToSquared(p.pos)<81&&(!r.lead||u<r.lead))r.lead=u;
  return r
 }
 return {enter,wait,behind,field,read,mine,other,drop(){here=null},get here(){return here},CAP}
};
const Crew=makeCrew({P,peers,uid:UID,board:(L,u)=>boardLift(L,u),send(){nextSync=0},text(t){$('racebar').textContent=t}});
