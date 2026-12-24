// Freeride · On foot: the fourth choice next to ski, snowboard and snowmobile (gear.board===3), since 1.8.4.
// The rider keeps P.mode 'ski' on the ground, so lifts, the Gipfelstube, the map and multiplayer work as usual.
// W walks, Shift runs (on a phone: stick all the way up), S steps back, A D turn, Space jumps.
const FOOT={walk:4.6,run:6.5,back:1.4,jump:3.7};
const isFoot=()=>gear.board===3,noTimes=()=>gear.board>1;
// K: out of the bindings and back in again, with whatever was ridden last.
let lastRide=gear.board===3?0:gear.board;
function switchFeet(){
 if(adminFrozen||!['ski','walk'].includes(P.mode)||Lodge.inside()||LiftScene.led)return;
 if(!isFoot()&&P.v.length()>8){toast('Slow down first, '+(touchOn?'Walk ':'K ')+(gear.board===2?'gets you off the snowmobile':'takes your '+(gear.board?'board':'skis')+' off'));return}
 const board=isFoot()?lastRide:3;if(!isFoot())lastRide=gear.board;
 applyGear({...gear,board});sfx.land?.(1.2);burst(10,P.p,P.v,.8,.16)
}
function stepFoot(h,jump){
 const p=P.p,v=P.v,n=normalAt(p.x,p.z,P.n,.55),deep=P.deep*(1-P.road),hs0=Math.hypot(v.x,v.z),buzz=Lodge.effect;P.snowG=1-deep;
 P.edge=P.tuck=P.brake=P.charge=P.skid=P.skidT=P.latA=0;P.sw=false;
 const st=steerIn(),way=(inU()?1:0)-(inD()?1:0),run=way>0&&(K.ShiftLeft||K.ShiftRight||stick.y<-.82);
 P.steer=damp(P.steer,st,st?9:14,h);P.yaw+=(P.steer*2.7+(hs0>.5?buzz*1.1*Math.sin(time*1.7):0))*h;
 const fx=Math.sin(P.yaw),fz=Math.cos(P.yaw),rise=-(n.x*fx+n.z*fz)/Math.max(.2,n.y);
 // Deep snow and climbing cost speed; a slope steeper than about 50 degrees carries nobody.
 const slow=(1-.38*deep)*(1-clamp(rise*way*.75,-.08,.72))*(1-.7*(n.y<.62?1:n.y<.7?(.7-n.y)/.08:0));
 const want=(way>0?run?FOOT.run:FOOT.walk:way<0?-FOOT.back:0)*slow,k=hs0>7?2.4:8.5;
 v.x=damp(v.x,fx*want,k,h);v.z=damp(v.z,fz*want,k,h);
 if(n.y<.62){v.x+=n.x*G*.55*h;v.z+=n.z*G*.55*h}
 if(!way&&hs0<.05&&n.y>=.62){v.x=v.z=0;P.idleT+=h}else P.idleT=way?0:P.idleT+h;
 if(jump){v.y=FOOT.jump;p.y+=.03;footAir();sfx.pop();return}
 const y0=p.y;p.x+=v.x*h;p.z+=v.z*h;clampWorld();
 const gh=hAt(p.x,p.z);
 if(y0-gh>.4){v.y=0;footAir();return}
 v.y=clamp((gh-y0)/h,-5,5);p.y=gh
}
function footAir(){P.mode='air';resetAir();P.pitch=0;P.ollie=true;P.takeSw=false;P.pipeAir=false;P.lateC=0;hill.active=false}
function stepFootAir(h){
 const p=P.p,v=P.v;P.airT+=h;v.y-=G*h;P.pitch=0;
 const st=(inL()?1:0)-(inR()?1:0);P.yaw+=st*1.8*h;
 p.addScaledVector(v,h);clampWorld();
 const gh=hAt(p.x,p.z),alt=p.y-gh;P.maxAlt=Math.max(P.maxAlt,alt);P.toGround=v.y<0?alt/Math.max(.5,-v.y):9;
 if(alt>0)return;
 p.y=gh;normalAt(p.x,p.z,P.n);const vn=-v.dot(P.n);
 if(vn>17){v.addScaledVector(P.n,vn);crash('Landed too hard');return}
 P.mode='ski';v.y=0;resetAir();P.impact=0;
 AN.crV+=Math.min(6,vn*.75);AN.land=Math.min(1,vn/8);sfx.land(Math.min(6,vn*.5));if(vn>2.5)burst(6+Math.min(24,vn*2)|0,p,v,1.4,.35)
}
// Slope under the feet in walking direction and to the side; poseRider puts each boot on it.
function footSlope(AN,n,yaw,dt){
 const fx=Math.sin(yaw),fz=Math.cos(yaw),ny=Math.max(.3,n.y),k=1-Math.exp(-14*dt);
 AN.gz=lerp(AN.gz||0,clamp(-(n.x*fx+n.z*fz)/ny,-.9,.9),k);AN.gx=lerp(AN.gx||0,clamp(-(n.x*fz-n.z*fx)/ny,-.9,.9),k)
}
// On asphalt a step is a short, dry tap of the boot instead of a crunch.
function hardStep(sp,half){
 const c=AC.ctx;if(!c||!AC.noise||!AC.master)return;
 const t=c.currentTime,o=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),vol=.12+.035*Math.min(4,sp);o.buffer=AC.noise;
 f.type='bandpass';f.frequency.value=half?430:380;f.Q.value=1.3;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol*1.6,t+.004);g.gain.exponentialRampToValueAtTime(vol*.3,t+.035);g.gain.exponentialRampToValueAtTime(.0005,t+.1);
 o.connect(f);f.connect(g);g.connect(AC.master);o.start(t,(time*.61)%1.5);o.stop(t+.12)
}
// One soft crunch and a little snow for every step.
const solePos=new V3(),soleDir=new V3();
function footSteps(actor,local){
 const a=actor.AN,sp=actor.P.v.length();
 const half=Math.cos(a.gait||0)>0?1:0,prev=a.contact;
 a.contact=half;if(prev===half||prev==null||sp<.42)return;
 const boot=actor.SK.ski[half];
 boot.updateWorldMatrix(true,false);
 solePos.set(0,.028,-.005).applyMatrix4(boot.matrixWorld);
 soleDir.set(0,0,1).transformDirection(boot.matrixWorld);soleDir.y=0;soleDir.normalize();
 const {x,z}=solePos,y=hAt(x,z),rock=Powder.stone(x,z),deep=Powder.depth(x,z,rock);
 if(Math.abs(solePos.y-y)>.42)return;
 if(streetAt(x,z)||rock>.5){if(local)hardStep(sp,half);return}
 if(!snowHere(x,z))return;
 const mark=(side)=>trkSeg('sole','foot',x+side*.23*soleDir.x,z+side*.23*soleDir.z,.212,.87+.58*deep,0,!!half);
 mark(-1);mark(1);delete trPrev.sole;
 if(!local)return;
 burst((MOBILE?1:2)+(sp>3.5?2:0)+Math.round(deep*3),tv1.set(x,y+.03,z),tv2.set(P.v.x*.2,.5,P.v.z*.2),.36+.09*sp,.105);
 const c=AC.ctx;if(!c||!AC.wind)return;
 const t=c.currentTime,o=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();o.buffer=AC.noise;if(!o.buffer)return;
 f.type='bandpass';f.frequency.value=lerp(1500,700,deep)*(half?1:.9);f.Q.value=.7;const vol=.1+.03*Math.min(4,sp);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(vol*.4,t+.06);g.gain.linearRampToValueAtTime(vol*.7,t+.09);g.gain.exponentialRampToValueAtTime(.0005,t+.2);
 o.connect(f);f.connect(g);g.connect(AC.master);o.start(t,(time*.37)%1.5);o.stop(t+.22)
}
