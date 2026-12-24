// ---------- hitboxes: riders, buildings, boxes and rails, other riders (since 1.8.62) ----------
// Until then a rider was a circle of 30 cm: skis, board and snowmobile went through every wall, and friends had no body at all.
// Now the body is a circle and everything on the feet a long rounded shape that turns with the skis. A knock against the body stops the
// rider, a knock far out at a tip mostly turns the skis (share: how much of it reaches the body), as a real tip does.
const Hitbox=(()=>{
 // By equipment (gear.board): reach in front of and behind the boots, half width and height of what lies on the snow, radius of the
 // body, weight in kg, and how far out a knock starts to turn the rider.
 const SHAPE=[
  {f:.94,b:.84,w:.21,h:.3,r:.3,kg:85,k:.34},
  {f:.76,b:.76,w:.15,h:.3,r:.3,kg:85,k:.34},
  {f:1.45,b:1.32,w:.56,h:1.1,r:0,kg:330,k:.95},
  {f:0,b:0,w:0,h:0,r:.28,kg:80,k:.4}];
 const FALL=7.5,   // m/s straight into something solid: a fall, as before
  SHOVE=5.4,       // m/s that another rider may knock into you before you fall
  CALM=3;          // seconds after a start, a lift or a fall in which nobody can knock you over
 const HIGH=[1.75,1.75,1.55,1.78];
 // ---------- the rider ----------
 // Heading of what is on the feet: skis turn out of the line when braking, everything turns with a spin.
 const heading=()=>P.yaw+(P.mode==='air'?P.spin:P.mode==='ski'?AN.brakeYaw:0)+(P.sw&&!gear.board?PI:0);
 const parts=[],hit={x:0,z:0,r:0,deep:0,nx:0,nz:0};let reach=0,S=SHAPE[0],high=1.75;
 // Circles that make up the rider, [offset x, offset z, radius], the body first. down: lying in the snow, somersault: the skis point up.
 function body(){
  const kind=clamp(gear.board|0,0,3);S=SHAPE[kind];parts.length=0;const down=P.mode==='crash';
  high=down?.6:HIGH[kind]-(kind<2?.5*clamp(P.tuck,0,1):0);
  if(down){parts.push([0,0,.4]);reach=.4;return}
  if(S.r)parts.push([0,0,S.r]);reach=S.r;
  if(S.f){const a=heading(),s=Math.sin(a),c=Math.cos(a),q=P.mode==='air'?Math.max(.25,Math.abs(Math.cos(P.flip))):1,f=S.f*q-S.w,b=S.b*q-S.w,n=Math.max(1,Math.ceil((f+b)/.34));
   for(let i=0;i<=n;i++){const t=f-(f+b)*i/n;parts.push([s*t,c*t,S.w])}reach=Math.max(S.f,S.b)}
 }
 // The deepest touch of the rider with a collider from world.js.
 function touch(o){
  hit.deep=0;
  for(const q of parts){const [d,nx,nz]=colDist(o,P.p.x+q[0],P.p.z+q[1]),deep=q[2]-d;if(deep>hit.deep+1e-6){hit.deep=deep;hit.x=q[0];hit.z=q[1];hit.r=q[2];hit.nx=nx;hit.nz=nz}}
  return hit.deep>0
 }
 // Where the touch is seen from the middle of the rider, and how much of a knock there reaches the body.
 const lever=()=>hit.z*hit.nx-hit.x*hit.nz,shareAt=(l,k)=>1/(1+(l/k)**2);
 // Out of the obstacle: the tips turn away as far as they can, the rest moves the rider.
 function out(l,share,slow=1){
  let left=hit.deep*slow;
  if(share<.97&&P.mode!=='crash'&&Math.abs(l)>.05){const a=clamp(left*(1-share)/l,-.07,.07);P.yaw+=a;left-=a*l}
  P.p.x+=hit.nx*left;P.p.z+=hit.nz*left
 }
 // Something that does not give way.
 function solid(reason='Hit an obstacle'){
  const l=lever(),share=shareAt(l,S.k),v=P.v,sp=Math.hypot(v.x,v.z),into=-(v.x*hit.nx+v.z*hit.nz);
  if(into*share>FALL&&P.mode!=='crash'){crash(reason);v.x*=.2;v.z*=.2}
  // A glancing blow only takes the speed into the wall, and the tips swing round until the rider slides along it.
  else if(into>0){const j=into*share*1.3;v.x+=hit.nx*j;v.z+=hit.nz*j;v.multiplyScalar(1-Math.min(.2,.03*Math.max(0,into-1))*share);if(P.mode!=='crash')P.yaw+=Math.sign(l)*(1-share)*Math.min(.06,into*.014)}
  out(l,share);if(sp>4&&into>.5)burst(6,P.p,v,2,.4)
 }
 // ---------- the world ----------
 function world(){
  body();const stamp=++collisionPass,p=P.p,i0=Math.floor(p.x/CBS),j0=Math.floor(p.z/CBS);
  for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){const a=COLB.get(ckey(i,j));if(!a)continue;for(const o of a){
   if(p.y>o.top||o.pass===stamp)continue;o.pass=stamp;
   // Distant objects are out before anybody evaluates their exact outline.
   if(Math.abs(p.x-o.x)>o.r+reach||Math.abs(p.z-o.z)>o.r+reach)continue;
   if(touch(o))solid()}}
  rails();side()
 }
 // Bridges, piers and other decks: ground for whoever stands on them, a ceiling or a wall for whoever comes from below. The ground is
 // only a height at a place, so a deck steps aside (off) while the rider in question is underneath it.
 const decks=[];
 function deck({P0,P1,hw,top,thick=.3,f}){
  const L=Math.hypot(P1[0]-P0[0],P1[1]-P0[1]),ux=(P1[0]-P0[0])/L,uz=(P1[1]-P0[1])/L,a=Math.atan2(ux,uz),hd=L/2,
   d={P0,L,ux,uz,hw,top,thick,off:false,box:{x:(P0[0]+P1[0])/2,z:(P0[1]+P1[1])/2,r:Math.hypot(hw,hd),rect:{hw,hd,rr:.05,c:Math.cos(a),s:Math.sin(a)}}};
  if(f){const fn=f.fn;f.fn=(x,z)=>d.off?0:fn(x,z)}
  else{const r=d.box.r+1,{x:X,z:Z}=d.box;regFeat({kind:'deck',bb:[X-r,X+r,Z-r,Z+r],fn:(x,z)=>{if(d.off)return 0;const [al,la]=on(d,x,z);return al<0||al>L||Math.abs(la)>hw?0:Math.max(0,top(al)-gridH(x,z))}})}
  decks.push(d);return d
 }
 const on=(d,x,z)=>{const rx=x-d.P0[0],rz=z-d.P0[1];return [rx*d.ux+rz*d.uz,rz*d.ux-rx*d.uz]};
 // Decides for somebody at p whether each deck counts. Everything that asks for the ground afterwards sees it the way they do.
 function level(p){for(const d of decks){const [al,la]=on(d,p.x,p.z);d.off=al>-2&&al<d.L+2&&Math.abs(la)<d.hw+4&&p.y<d.top(clamp(al,0,d.L))-.55}}
 function side(){const p=P.p;for(const d of decks)if(d.off){const [al]=on(d,p.x,p.z);if(d.top(clamp(al,0,d.L))-d.thick-p.y<high&&Math.abs(p.x-d.box.x)<d.box.r+reach&&Math.abs(p.z-d.box.z)<d.box.r+reach&&touch(d.box))solid()}}
 // Boxes, rails and logs from the side. Whoever is high enough lands on them (checkGrind) or flies over them.
 function rails(){
  const p=P.p;for(const r of RAILS){
   if(Math.abs(p.x-r.mid.x)>r.len/2+2||Math.abs(p.z-r.mid.z)>r.len/2+2)continue;
   const s=(p.x-r.a.x)*r.dir.x+(p.y-r.a.y)*r.dir.y+(p.z-r.a.z)*r.dir.z;if(s<-.8||s>r.len+.8)continue;
   const y=r.a.y+r.dir.y*clamp(s,0,r.len),low=r.kind==='box'?.6:.3;if(p.y>y-.34||p.y+high<y-low)continue;
   // Its own collider, a little shorter than the box: the ramp in front stays free.
   const o=r.box||(r.box=railBox(r));if(touch(o))solid()}
 }
 function railBox(r){const hw=r.kind==='box'?r.hw:.1,hd=Math.max(.2,r.len*Math.hypot(r.dir.x,r.dir.z)/2-.25),a=Math.atan2(r.dir.x,r.dir.z);return {x:r.mid.x,z:r.mid.z,r:Math.hypot(hw,hd),rect:{hw,hd,rr:.06,c:Math.cos(a),s:Math.sin(a)}}}
 // How far the rider reaches to the side of a line (tunnel walls, bridge ropes).
 function across(dx,dz){body();let m=0;for(const q of parts)m=Math.max(m,Math.abs(q[0]*dz-q[1]*dx)+q[2]);return m}
 // ---------- other riders ----------
 // Friends are solid where they are seen. Everybody works out their own part of a knock, so both feel it. Nobody is solid in a lift,
 // in the hut or while waiting for a chair, and whoever starts inside somebody else is moved apart gently.
 const round=[];let calm=0,lastX=1e9,lastZ=1e9;
 const solidState=s=>s[11]===0||s[11]===1||s[11]===4||s[11]===5;
 // Once per frame: who is close enough, and what shape they have right now.
 function around(){
  round.length=0;const p=P.p;
  if(P.mode==='lift'||P.mode==='walk'||P.mode==='crash'||Math.hypot(p.x-lastX,p.z-lastZ)>25)calm=time+CALM;lastX=p.x;lastZ=p.z;
  if(P.mode==='lift'||P.mode==='walk')return;
  for(const [id,q] of peers){
   const s=q.s;if(!s||!solidState(s)||q.lf&&performance.now()-q.lf.at<3000){q.apart=false;continue}
   if(Math.abs(q.pos.x-p.x)>7||Math.abs(q.pos.z-p.z)>7||Math.abs(q.pos.y-p.y)>5){q.apart=true;continue}
   const kind=clamp(s[10]|0,0,3),F=SHAPE[kind],down=s[11]===5,a=q.yaw+(q.model?.actor.AN.brakeYaw||0),list=[];
   if(down)list.push({x:q.pos.x,z:q.pos.z,r:.4,top:q.pos.y+.6});
   else{
    if(F.r)list.push({x:q.pos.x,z:q.pos.z,r:F.r,top:q.pos.y+HIGH[kind]});
    if(F.f){const m=(F.f-F.b)/2,hd=(F.f+F.b)/2,c=Math.cos(a),t=Math.sin(a);list.push({x:q.pos.x+t*m,z:q.pos.z+c*m,r:Math.hypot(F.w,hd),top:q.pos.y+(kind===2?1.45:F.h),rect:{hw:F.w,hd,rr:F.w*.98,c,s:t}})}}
   round.push({id,q,list,kg:F.kg,k:F.k,y:q.pos.y})}
 }
 const best={x:0,z:0,r:0,deep:0,nx:0,nz:0,o:null};
 function riders(h){
  if(!round.length)return;
  for(const f of round){
   body();best.deep=0;
   for(const o of f.list){if(P.p.y>o.top||P.p.y+high<f.y||Math.abs(P.p.x-o.x)>o.r+reach||Math.abs(P.p.z-o.z)>o.r+reach)continue;if(touch(o)&&hit.deep>best.deep)Object.assign(best,hit,{o})}
   const q=f.q;if(!best.deep){q.apart=true;continue}
   Object.assign(hit,best);
   // Two riders on exactly the same spot: one goes left, the other right.
   if(Math.hypot(P.p.x-q.pos.x,P.p.z-q.pos.z)<.02){const s=UID>f.id?1:-1;hit.nx=Math.cos(P.yaw)*s;hit.nz=-Math.sin(P.yaw)*s}
   if(P.mode==='grind'&&!q.apart)continue;
   if(!q.apart){out(0,1,Math.min(1,1.3*h/hit.deep));continue}
   const l=lever(),share=shareAt(l,S.k),v=P.v,into=(q.s[3]-v.x)*hit.nx+(q.s[5]-v.z)*hit.nz;
   if(into>0&&!(time-q.bump<.45)){
    q.bump=time;
    // What the other one weighs at the place of the knock, seen from their own middle.
    const cx=P.p.x+hit.x-hit.nx*hit.r-q.pos.x,cz=P.p.z+hit.z-hit.nz*hit.r-q.pos.z,mine=S.kg*share,theirs=f.kg*shareAt(cz*hit.nx-cx*hit.nz,f.k);
    const j=into*1.2*theirs/(mine+theirs)*share;
    if(j>SHOVE&&P.mode!=='crash'&&time>calm){v.x+=hit.nx*j*.7;v.z+=hit.nz*j*.7;crash('Ran into '+escH(q.name))}
    else if(P.mode!=='grind'){const g=Math.min(j,P.mode==='crash'?2.5:4.5);v.x+=hit.nx*g;v.z+=hit.nz*g;
     if(j>1.2){sfx.land(Math.min(7,1+j));burst(5,P.p,v,1.6,.35);camShake=Math.max(camShake,Math.min(.2,j*.05))}}
   }
   if(P.mode==='grind')continue;
   // Leaning on somebody: nobody runs on the spot, the own speed into them is gone.
   {const own=-(v.x*hit.nx+v.z*hit.nz),rest=Math.min(own,own+q.s[3]*hit.nx+q.s[5]*hit.nz);if(rest>0){v.x+=hit.nx*rest*share;v.z+=hit.nz*rest*share}}
   out(l,share)
  }
 }
 return {SHAPE,FALL,SHOVE,CALM,heading,world,deck,decks,railBox,level,across,around,riders,rest(){calm=time+CALM},get parts(){body();return parts},get high(){body();return high}}
})();
