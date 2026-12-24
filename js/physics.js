// Freeride · Rider state, controls, skiing, air, tricks, crashes, rails, lifts and the simulation step
const G=9.81;
const P={p:new V3(),v:new V3(),yaw:0,mode:'ski',sw:false,n:new V3(0,1,0),steer:0,latA:0,skid:0,snowG:1,deep:0,stone:0,sink:0,sinkV:0,rise:0,tuck:0,brake:0,charge:0,airT:0,spin:0,spinV:0,spinSnap:null,flip:0,flipV:0,flipSnap:null,pitch:0,
 grab:-1,grabT:0,grabName:'',takeSw:false,maxAlt:0,crashT:0,grind:null,gs:0,gu:0,gSlide:0,gTime:0,gPts:0,lift:null,liftS:0,impact:0,idleT:0,pushT:0,pushPh:1,poleT:9,poleSide:1,lastSteer:0,
 combo:0,comboT:0,score:0,run:null,start:null,lastAir:0,lock:{L:0,R:0,U:0,D:0},trackAcc:0,prevX:0,prevZ:0,brakeSide:1,toGround:9,edge:0,pre:{s:0,f:0,g:-1},skidT:0,ollie:false,road:0};
const AN={cr:.15,crV:0,phi:0,ctr:0,tuck:0,wob:0,brakeYaw:0,spinPitch:0,slide:0,grabW:0,grabK:0,nrm:new V3(0,1,0),look:0,pole:[0,0],pop:0,lean:0,wind:0,arm:0,land:0};
const K={},KP={},KR={};let started=false,paused=false,autoPause=false,time=0,camMode=clamp(store.get('fs3d_cam',0)|0,0,3),tod=1,snowing=false,buildOpen=false;

function resetAir(){P.spaceGrab=false;P.airT=0;P.spin=0;P.spinV=0;P.spinSnap=null;P.flip=0;P.flipV=0;P.flipSnap=null;P.grab=-1;P.grabT=0;P.maxAlt=0}
function teleport(x,z,yaw){if(Lodge.inside())Lodge.detach();Crew.drop();liftBonus=0;P.tun=null;P.sink=P.sinkV=P.deep=P.stone=P.rise=P.rut=0;hill.active=false;if(race)clearRace();x=clamp(x,-WORLD+15,WORLD-15);z=clamp(z,-WORLD+15,WORLD-15);P.mode='ski';P.p.set(x,hAt(x,z),z);P.v.set(0,0,0);P.yaw=yaw==null?downhillYaw(x,z):yaw;P.sw=false;P.brake=P.tuck=P.edge=P.steer=P.latA=AN.brakeYaw=AN.land=AN.phi=0;P.brakeSide=1;resetAir();P.crashT=0;P.charge=0;P.grind=null;P.lift=null;P.run=null;$('timer').style.display='none';
 P.start={x,z,yaw:P.yaw};AN.contact=null;trackReset('me');P.prevX=x;P.prevZ=z;normalAt(x,z,P.n);AN.nrm.copy(P.n);groundQuat(P.yaw,P.n,rig.quaternion);AN.spinPitch=0;spinner.quaternion.identity();camSnap=true;closeMap()}
function groundQuat(yaw,n,out){tv1.set(Math.sin(yaw),0,Math.cos(yaw));tv1.addScaledVector(n,-tv1.dot(n)).normalize();tv2.crossVectors(n,tv1).normalize();tm4.makeBasis(tv2,n,tv1);return out.setFromRotationMatrix(tm4)}

const inL=()=>K.KeyA||K.ArrowLeft,inR=()=>K.KeyD||K.ArrowRight,inU=()=>K.KeyW||K.ArrowUp,inD=()=>K.KeyS||K.ArrowDown;
// Joystick of the touch controls (touch.js): x 1 = right, y 1 = down. Keys always steer fully; the stick steers in fine steps, gently
// around the middle. stickSharp: 0 calm … 10 sharp, from the settings.
const stick={on:false,x:0,y:0};let stickSharp=clamp(Number(store.get('fs3d_tsteer',5)),0,10)||0;
function stickCurve(v){const a=clamp((Math.abs(v)-.09)/.91,0,1),q=stickSharp/10,lin=lerp(.12,.8,q);return Math.sign(v)*a*(lin+(1-lin)*a*a)*Math.min(1,lerp(.72,1.12,q))}
const steerIn=()=>stick.on?stickCurve(-stick.x):(inL()?1:0)-(inR()?1:0);
const brakeIn=()=>K.ArrowDown||!stick.on?(inD()?1:0):clamp((stick.y-.38)/.5,.15,1);
const grabKey=()=>K.KeyQ?1:K.KeyF?2:(K.ShiftLeft||K.ShiftRight)?3:K.Space&&P.spaceGrab?0:-1;
const fV=new V3(),lV=new V3(),acc=new V3(),vt=new V3(),gt=new V3();
function lipBonus(p,v,n){const hs=Math.hypot(v.x,v.z);if(hs<3)return 0;const dx=v.x/hs,dz=v.z/hs,gh=hAt(p.x,p.z),sl=-(n.x*dx+n.z*dz)/n.y;let best=0;
 for(const d of[1.2,2.4,3.6]){const drop=gh+sl*d-hAt(p.x+dx*d,p.z+dz*d);best=Math.max(best,drop/(.12*d))}const up=featH(p.x,p.z)>.25&&sl>.15?.6:0;return clamp(Math.max(best,up),0,1)}
function stepSki(h,pop){
 const p=P.p,v=P.v,n=normalAt(p.x,p.z,P.n,.55),sp=v.length(),road=P.road,gr=Math.max(road,groomAt(p.x,p.z)),stone=P.stone||0,pw=(1-gr)*(1-stone),load=!!K.Space;P.snowG=gr;
 const st=steerIn(),dir=Math.abs(st)>.3?Math.sign(st):0;
 if(load){if(P.charge===0){P.pre.s=0;P.pre.f=0;P.pre.g=-1}P.charge=Math.min(1,P.charge+h*1.5);P.pre.s=(inL()?1:0)-(inR()?1:0);P.pre.f=(inU()?1:0)-(inD()?1:0);P.pre.g=grabKey()}
 // Drunk: the skis wander off in slow curves, now and then with a sudden lurch, and the legs answer late.
 const buzz=Lodge.effect;
 const drift=buzz?buzz*sstep(1,7,sp)*(.4*Math.sin(time*1.74)+.2*Math.sin(time*3.47+.4)+.5*Math.max(0,noise(time*.55,31)-.35)*Math.sign(Math.sin(time*.41))):0;
 const demand=clamp(st*(1-.3*buzz)+drift,-1,1);
 P.steer=damp(P.steer,demand*(load?.22:1),(stick.on?6:st?8:13)*(1-.68*buzz),h);P.edge=damp(P.edge,P.steer,lerp(15,10,sstep(6,26,sp))*(1-.36*pw),h);
 P.tuck=damp(P.tuck,inU()&&sp>2.5&&!inD()&&!load?1:0,5,h);P.brake=damp(P.brake,inD()&&!load?brakeIn():0,inD()?6.5:5,h);
 const grip=lerp(15,31,Math.max(gr,.4*stone))*(1-.24*road)*(1-.3*stone)*(1-.14*buzz)*(1-.4*P.brake)*(gear.board===1?1.06:1),R=(lerp(10.5,14,pw)+P.tuck*9)*(gear.board===1?.86:1),pivot=lerp(2.0,1.4,pw)*(1-sstep(3,13,sp))+.3;
 const wmax=Math.min(2.4,Math.max(pivot,Math.min(sp/R,grip*1.15/Math.max(sp,.5)))),yr=P.edge*wmax;
 P.yaw+=yr*h;
 Powder.ride(h,sp,dir&&dir!==P.lastSteer);
 if(dir&&dir!==P.lastSteer){P.lastSteer=dir;if(sp>4&&P.poleT>.5&&!load){P.poleT=0;P.poleSide=dir}}
 if(dir&&(!gear.board||P.brake<.35))P.brakeSide=dir;
 fV.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).addScaledVector(n,-fV.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).dot(n)).normalize();lV.crossVectors(n,fV).normalize();
 acc.set(0,-G,0);gt.copy(acc).addScaledVector(n,-acc.dot(n));
 vt.copy(v).addScaledVector(n,-v.dot(n));const vl=vt.dot(lV);
 const latC=clamp(vl/h,-grip,grip);acc.addScaledVector(lV,-latC);
 P.latA=damp(P.latA,clamp(sp*yr,-grip*1.1,grip*1.1)+(Math.abs(vl)>.3?-Math.sign(vl)*Math.min(4,Math.abs(vl)*3):0),14,h);
 P.skid=damp(P.skid,Math.min(1,Math.max(0,Math.abs(vl)-grip*h)*2.2+P.brake*sstep(2,8,sp)),8,h);
 P.skidT=P.skid>.8&&sp>19&&!P.brake?P.skidT+h:Math.max(0,P.skidT-h*2);if(P.skidT>1.35&&!isSled()){P.skidT=0;crash('Caught an edge');return}
 const Nf=G*Math.max(.25,n.y),mu=.026+pw*(.034+.13*P.sink)+stone*.12+road*(isSled()?.03:.042)+P.brake*(gear.board===1?1.18:gear.board?.8:.52)+P.skid*.06,cd=lerp(.0039,.0022,P.tuck)*(1+P.charge*.15)*(1-.12*gr);// groomed snow runs a bit faster (since 1.7.15)
 const dec=mu*Nf+cd*sp*sp+pw*.055*sp*(1-.5*sstep(10,24,sp)),vtl=vt.length();
 if(vtl>1e-4)acc.addScaledVector(vt,-Math.min(dec,vtl/h)/vtl);
 if(isSled())sledDrive(h,sp,fV,gt,vt,acc,inU()&&!inD());else if(inU()&&!inD()&&!load&&sp<29)acc.addScaledVector(fV,3.8*(1-sp/29)+Math.max(0,1-sp/9)*(4+Math.max(0,-gt.dot(fV))));
 if(!isSled()&&!inD()&&!load&&sp<7&&gr>.5&&gt.dot(fV)>-1.5)acc.addScaledVector(fV,(7-sp)*.7);
 // Pumping the halfpipe: dropping down a transition keeps the speed up.
 if(HALFPIPE){const pl=pipeLocal(p.x,p.z);if(pl){const vtl2=Math.max(1,vt.length());
  if(v.y<-1&&sp<15&&Math.abs(pl.la)>PIPE.F*.5)acc.addScaledVector(vt,2.4/vtl2);
  if(sp>14)acc.addScaledVector(vt,-1.7*(sp-14)/vtl2)}}
 P.pushT-=h;if(!isSled()&&inU()&&!inD()&&!load&&sp<6&&P.pushT<=0&&gt.dot(fV)>-1.2){v.addScaledVector(fV,1.7);P.pushT=.8;P.pushPh=0}
 if(gear.board===1&&inD()&&P.brake>.6&&sp<.5){v.set(0,0,0);P.idleT+=h}else if(sp<.3&&!st&&!inU()&&Math.abs(gt.dot(fV))<.25){v.set(0,0,0);P.idleT+=h}else{v.addScaledVector(acc,h);P.idleT=0}
 if(pop&&P.charge>.04){const c=P.charge,lip=lipBonus(p,v,n),up=(1.1+1.75*c)*(.7+.3*Math.min(1,sp/14))+c*lip*Math.min(2.4,sp*.1);
  v.addScaledVector(n,up);P.charge=0;p.addScaledVector(v,h);takeoff(true);sfx.pop();AN.crV=-7-c*5;return}
 if(!load)P.charge=0;
 const dz=p.z-hill.z;
 if(dz<0&&dz+v.z*h>=-.65&&v.z>9&&Math.abs(p.x-hill.x)<5.5){
  const speed=v.length();p.y=hAt(p.x,hill.z)+.08;p.z=hill.z+.12;
  v.y=speed*.048;takeoff(false);hill.active=true;sfx.pop();return
 }
 p.addScaledVector(v,h);clampWorld();
 const gh=hAt(p.x,p.z);
 if(p.y<=gh+.022){p.y=gh;normalAt(p.x,p.z,tv3,.55);const vn=v.dot(tv3);if(vn<0){v.addScaledVector(tv3,-vn);if(-vn>P.impact)P.impact=-vn}}
 else takeoff(false)}
function clampWorld(){const p=P.p,L=WORLD-6;if(p.x<-L){p.x=-L;P.v.x=Math.max(0,P.v.x)}if(p.x>L){p.x=L;P.v.x=Math.min(0,P.v.x)}if(p.z<-L){p.z=-L;P.v.z=Math.max(0,P.v.z)}if(p.z>L){p.z=L;P.v.z=Math.min(0,P.v.z)}}
function takeoff(ollie){P.chargeAtTO=P.charge;P.mode='air';resetAir();P.takeSw=P.sw;P.ollie=ollie;P.lock={L:inL()?1:0,R:inR()?1:0,U:inU()?1:0,D:inD()?1:0};const hs=Math.hypot(P.v.x,P.v.z);if(hs>1){const hy=Math.atan2(P.v.x,P.v.z);P.spin=wrapA(P.yaw-hy);P.yaw=hy}P.pitch=Math.atan2(-P.v.y,Math.max(hs,3))*.75;P.charge=0;AN.spinPitch=P.pitch;
 if(ollie&&Math.abs(P.p.x-hill.x)<5.5&&P.p.z>hill.z-7&&P.p.z<hill.z+1&&P.v.z>9)hill.active=true;
 // Out of the halfpipe wall: drop the sideways drift, so the rider flies straight up and lands back on the wall.
 const pl=pipeLocal(P.p.x,P.p.z);
 if(pl&&Math.abs(pl.la)>PIPE.F+PIPE.R*.55){const lx=-HALFPIPE.dz,lz=HALFPIPE.dx,s=Math.sign(pl.la),vl=P.v.x*lx+P.v.z*lz;
  P.v.x-=lx*vl;P.v.z-=lz*vl;P.v.y+=Math.max(0,vl*s)*.55;const drift=clamp(.28*G/Math.max(1,P.v.y),.12,1);P.v.x-=lx*s*drift;P.v.z-=lz*s*drift;P.pipeAir=true}else P.pipeAir=false;
 P.lateC=ollie?0:P.chargeAtTO;if(ollie)applyPre()}
function applyPre(){const q=P.pre;if(q.s){P.spinV=q.s*5.2;if(q.s>0)P.lock.L=0;else P.lock.R=0}if(q.f){P.flipV=q.f*4;if(q.f>0)P.lock.U=0;else P.lock.D=0}if(q.s||q.f||q.g>=0)AN.pop=1;q.s=q.f=0;q.g=-1}
function roundDir(a,st,vel){if(Math.abs(vel)<1.2)return Math.round(a/st)*st;return vel>0?Math.ceil(a/st-.18)*st:Math.floor(a/st+.18)*st}
function stepAir(h,pop){

 if(pop&&P.lateC>.04&&P.airT<.2&&!P.ollie){const c=P.lateC;P.v.y+=.5+1.3*c;P.ollie=true;P.lateC=0;P.lock={L:0,R:0,U:0,D:0};applyPre();sfx.pop()}
 const p=P.p,v=P.v;P.airT+=h;
 const glide=hill.active&&Math.abs(wrapA(P.flip))<.35&&Math.abs(wrapA(P.spin))<.4&&P.v.z>20;
 v.y-=G*h*(glide?.95:1);
 if(glide&&v.y< -23)v.y+=(-23-v.y)*(1-Math.exp(-2.2*h));const sp=v.length();v.multiplyScalar(1-.0011*sp*h);p.addScaledVector(v,h);clampWorld();
 const lk=P.lock;if(lk.L&&!inL())lk.L=0;if(lk.R&&!inR())lk.R=0;if(lk.U&&!inU())lk.U=0;if(lk.D&&!inD())lk.D=0;
 const sIn=(inL()&&!lk.L?1:0)-(inR()&&!lk.R?1:0),fIn=(inU()&&!lk.U?1:0)-(inD()&&!lk.D?1:0);
 if(sIn&&P.airT>.06){P.spinV=damp(P.spinV,sIn*7.4,9,h);P.spinSnap=null}else{if(P.spinSnap==null)P.spinSnap=roundDir(P.spin,PI,P.spinV);P.spinV+=((P.spinSnap-P.spin)*60-P.spinV*14)*h}
 P.spin+=P.spinV*h;
 if(fIn&&P.airT>.08){P.flipV=damp(P.flipV,fIn*5.8,7,h);P.flipSnap=null}else{if(P.flipSnap==null)P.flipSnap=roundDir(P.flip,TAU,P.flipV);P.flipV+=((P.flipSnap-P.flip)*48-P.flipV*13)*h}
 P.flip+=P.flipV*h;
 if(KP.Space&&P.airT>.04)P.spaceGrab=true;if(!K.Space)P.spaceGrab=false;
 const gk=grabKey();if(gk>=0&&P.airT>.12){if(P.grab!==gk)P.grabName=['Mute','Tail','Safety','Japan'][gk];P.grab=gk;P.grabT+=h}else P.grab=-1;
 const hs=Math.hypot(v.x,v.z);P.pitch=damp(P.pitch,Math.atan2(-v.y,Math.max(hs,3))*.75,3,h);
 const gh=hAt(p.x,p.z),alt=p.y-gh;if(alt>P.maxAlt)P.maxAlt=alt;P.toGround=v.y<0?alt/Math.max(.5,-v.y):9;
 if(p.y<=gh){p.y=gh;land()}}
function land(){
 const n=normalAt(P.p.x,P.p.z,P.n),vn=-P.v.dot(n),half=Math.round(P.spin/PI),sr=Math.abs(P.spin-half*PI),fl=Math.round(P.flip/TAU),fr=Math.abs(P.flip-fl*TAU);
 const hard=Math.max(0,vn-6.5)/(hill.active?17:13),q=Math.max(sr/.62,fr/.85,hard,P.grab>=0?.8:0);
 if(vn>0)P.v.addScaledVector(n,vn);
 P.lastAir=P.airT;
 if(q>=1){crash(sr>=.62?'Over-rotated':fr>=.85?'Flip not finished':hard>=1?'Landed too hard':'Held the grab too long');return}
 P.mode='ski';if(half%2!==0)P.sw=!P.sw;if(isSled())P.sw=false;const hs=Math.hypot(P.v.x,P.v.z),res=P.spin-half*PI;if(hs>.5)P.yaw=Math.atan2(P.v.x,P.v.z)+res*.45;
 P.v.multiplyScalar(1-Math.min(.22,hard*.25+Math.max(0,vn-4)*.012));P.edge=P.steer=0;P.latA=0;
 AN.spinPitch=P.flip-fl*TAU+P.pitch;AN.crV+=Math.min(5.5,vn*.42)+(q>.5?1.2:0);AN.land=Math.min(1,vn/9);AN.wob=q>.6?(q-.35)*.8:0;P.impact=0;
 const quality=q<.42?'Clean':q<.75?'Solid':'Sketchy',qm=q<.42?1.25:q<.75?1:.6,small=P.airT<.25&&vn<3;
 sfx.land(small?vn*.4:vn);if(!small){burst(14+Math.min(40,vn*4)|0,P.p,P.v,2.5+vn*.15,.5);landPuff(P.p,P.v,vn,1-P.snowG)}P.sinkV+=Math.min(4.2,vn*.5)*P.deep;camShake=small?0:Math.min(.3,vn*.018);
 const spins=Math.abs(half)*180,flips=Math.abs(fl),grabbed=P.grabT>.22;
 if(spins||flips||grabbed||P.airT>.85){
  let name='';if(flips){const dir=P.flip>0?1:-1,dbl=flips>1?(flips>2?'Triple ':'Double '):'';name=spins>=360?dbl+(dir<0?'Cork ':'Rodeo ')+spins:dbl+(dir<0?'Backflip':'Frontflip')+(spins?' '+spins:'')}else if(spins)name=String(spins);
  if(grabbed)name+=(name?' ':'')+P.grabName+(spins||flips?'':' Grab');if(!name)name=P.maxAlt>4?'Big Air':'Straight Air';if(P.takeSw&&(spins||flips))name='Switch '+name;
  let pts=spins/180*120+flips*320+(grabbed?110+P.grabT*160:0)+P.airT*45+P.maxAlt*12;pts*=(P.takeSw&&(spins||flips)?1.2:1)*(flips&&spins?1.4:1)*qm;
  scoreTrick(name,pts,quality)}
 else if(P.airT>.5)say(quality+' landing','',quality==='Sketchy'?'bad':'');
 if(hill.active){
  hill.active=false;const dist=Math.round((P.p.z-hill.z)*2)/2;
  if(dist>0&&Math.abs(P.p.x-hill.x)<20){
   hill.last=dist;const pb=dist>hill.best;
   if(pb){hill.best=dist;store.set('adlerPB',dist);lbPublish('adler',dist)}
   say(dist.toFixed(1)+' m',(pb?'Personal best':'Best '+hill.best+' m')+', K 120')
  }else toast('Missed the landing')
 }
}
let steez=0,liftBonus=0;
function steezKey(){return 'summitSteez13_'+riderName.toLowerCase()}
function underCable(pos){
 for(const l of LIFTDATA){
  const x=pos.x-l.ax,z=pos.z-l.az,s=x*l.dx+z*l.dz;
  if(s<10||s>l.len-10||Math.abs(x*l.px+z*l.pz)>6)continue;
  if(pos.y+1<cableY(l,s))return true
 }
 return false
}
function scoreTrick(name,pts,sub){
 P.combo=P.comboT>0?Math.min(9,P.combo+1):1;P.comboT=3;
 const bonus=(liftBonus>0||underCable(P.p)),tot=Math.round(pts*P.combo)*(bonus?2:1);
 P.score+=tot;
 if(riderName){
  steez=Math.min(2147483647,Math.max(steez,Number(store.get(steezKey(),0))||0)+tot);
  store.set(steezKey(),steez)
 }
 say(name,'+'+tot.toLocaleString('en-US')+' Steez'+(bonus?', Lift ×2':'')+(sub?', '+sub:''));sfx.chime(P.combo)
}
function crash(reason){liftBonus=0;hill.active=false;P.mode='crash';P.crashT=Tumble.fallTime(P.v.length());P.fallen=false;P.fallAir=0;P.charge=P.brake=P.tuck=P.edge=P.steer=P.latA=0;P.grab=-1;P.pushPh=1;P.grind=null;sfx.grind(0);
 P.combo=0;P.comboT=0;say('WIPEOUT',reason,'bad');sfx.land(14);burst(26,P.p,P.v,4,.6);camShake=.45}
function stepCrash(h){const p=P.p,v=P.v,gh=hAt(p.x,p.z);P.crashT-=h;
 // Thrown through the air: the fall only counts from the snow on.
 if(!P.fallen&&p.y>gh+.5&&(P.fallAir+=h)<3)P.crashT=Math.max(P.crashT,Tumble.RISE+.7);
 if(p.y>gh+.05){v.y-=G*h}else{const n=normalAt(p.x,p.z,P.n);v.y-=G*h;vt.copy(v).addScaledVector(n,-v.dot(n));const l=vt.length();if(l>1e-4)v.addScaledVector(vt,-Math.min(l/h,G*.52+.026*l*l)*h/l)}
 // The last part belongs to getting up (tumble.js): the slide ends and the rider turns downhill.
 if(P.crashT<Tumble.RISE){const down=downhillYaw(p.x,p.z),go=1-P.crashT/.4;if(!P.fallen){P.fallen=true;P.sw=false;P.yaw=down+Tumble.side(BONES,down)*1.25}
  // Skis stay across the slope while getting up, then they turn downhill and glide off.
  if(go<=0)v.multiplyScalar(Math.exp(-6*h));else{P.yaw+=wrapA(down-P.yaw)*(1-Math.exp(-11*h));if(!isFoot())v.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).projectOnPlane(normalAt(p.x,p.z,P.n)).setLength(6*go*go)}}
 p.addScaledVector(v,h);clampWorld();const g2=hAt(p.x,p.z);if(p.y<g2){p.y=g2;normalAt(p.x,p.z,tv3);const vn=v.dot(tv3);if(vn<0){v.addScaledVector(tv3,-vn*1.12);const l=v.length();if(l>.1)v.multiplyScalar(1-Math.min(.6,-vn*.4/l))}}
 if(P.crashT<=0){P.mode='ski';P.v.multiplyScalar(0);P.sw=false;P.yaw=downhillYaw(p.x,p.z);P.steer=P.edge=P.skidT=0;P.v.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).projectOnPlane(normalAt(p.x,p.z,P.n)).setLength(isFoot()?.4:6);resetAir()}}
let collisionPass=0;
function collide(){const stamp=++collisionPass,p=P.p,i0=Math.floor(p.x/CBS),j0=Math.floor(p.z/CBS);
 for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){const a=COLB.get(ckey(i,j));if(!a)continue;for(const o of a){if(p.y>o.top||o.pass===stamp)continue;
  o.pass=stamp;
  // Screen repeated grid references and distant objects before evaluating their exact outline.
  const pad=isSled()?.62:gear.board===1?.32:.30;
  if(Math.abs(p.x-o.x)>o.r+pad||Math.abs(p.z-o.z)>o.r+pad)continue;
  const [dd,nx,nz]=colDist(o,p.x,p.z);if(dd>=pad)continue;
  const sp=Math.hypot(P.v.x,P.v.z),into=-(P.v.x*nx+P.v.z*nz);
  if(into>7.5&&P.mode!=='crash'){crash('Hit an obstacle');P.v.x*=.2;P.v.z*=.2}else if(into>0){P.v.x+=nx*into*1.3;P.v.z+=nz*into*1.3;P.v.multiplyScalar(.8)}
  p.x+=nx*(pad-dd);p.z+=nz*(pad-dd);if(sp>4)burst(6,p,P.v,2,.4)}}}
// Tunnel shells are solid: whoever is inside stays inside (also under the roof), whoever is outside stays out.
// Only the two open portals let riders in and out.
const TUN={x:0,z:0,dx:0,dz:1,la:0,g:0};
function tunnelHere(T0,p){
 const b=T0.bb;if(p.x<b[0]||p.x>b[1]||p.z<b[2]||p.z>b[3])return false;
 const r=T0.p;let best=Infinity,n=0;
 for(let i=0;i<=T0.count;i++){const k=T0.s0+i,d=(r.X[k]-p.x)**2+(r.Z[k]-p.z)**2;if(d<best){best=d;n=k}}
 const along=(p.x-r.X[n])*r.DX[n]+(p.z-r.Z[n])*r.DZ[n];
 if(n===T0.s0&&along<0||n===T0.s0+T0.count&&along>0)return false;
 // Between two points of the run everything is blended, so the wall is one smooth surface without steps.
 const m=clamp(n+(along<0?-1:1),0,r.n-1),f=clamp(Math.abs(along)/r.ds,0,1),dx=lerp(r.DX[n],r.DX[m],f),dz=lerp(r.DZ[n],r.DZ[m],f),l=Math.hypot(dx,dz)||1;
 TUN.dx=dx/l;TUN.dz=dz/l;TUN.x=lerp(r.X[n],r.X[m],f);TUN.z=lerp(r.Z[n],r.Z[m],f);TUN.la=(p.x-TUN.x)*-TUN.dz+(p.z-TUN.z)*TUN.dx;TUN.g=gridH(TUN.x,TUN.z);return true
}
function tunnelWalls(soft){
 const p=P.p,v=P.v;let t=-1;
 for(let i=0;i<TUNNELS.length;i++)if(tunnelHere(TUNNELS[i],p)){t=i;break}
 if(t<0||Math.abs(TUN.la)>(TUNNELS[t].A||ARCH).R+22){P.tun=null;return}
 const A=TUNNELS[t].A||ARCH,{la,g,dx,dz}=TUN,lx=-dz,lz=dx,yy=Math.max(0,p.y+1.1-g-A.Y0);
 // Room for the rider inside, and the outer skin (rock: its own colliders) for everybody outside.
 const iR=A.R-.75,iH=A.H-.5,oR=A.R+(TUNNELS[t].A?.6:3),oH=A.H+(TUNNELS[t].A?.6:3.4);
 if(!P.tun||P.tun.t!==t)P.tun={t,inside:Math.hypot(la/(iR+oR)*2,yy/(iH+oH)*2)<1};
 let nx=0,ny=0,nz=0;
 if(P.tun.inside){
  // Walls only push sideways, so nobody is pressed into the ground; the roof only pushes down.
  if(yy>iH*.94){p.y-=yy-iH*.94;ny=1}
  const max=iR*Math.sqrt(1-Math.min(.94,yy/iH)**2);
  if(Math.abs(la)>max){const s=Math.sign(la),move=Math.abs(la)-max;p.x-=lx*s*move;p.z-=lz*s*move;nx=lx*s;nz=lz*s;ny=0}
 }else{
  const rho=Math.hypot(la/oR,yy/oH);if(rho>=1)return;
  if(yy>oH*.55&&Math.abs(la)<oR*.9){p.y+=oH*Math.sqrt(1-(la/oR)**2)-yy;ny=-1;const s=(la<0?-1:1)*.06;v.x+=lx*s;v.z+=lz*s}
  else{const s=la<0?-1:1,move=oR*Math.sqrt(1-Math.min(.99,yy/oH)**2)-Math.abs(la);p.x+=lx*s*move;p.z+=lz*s*move;nx=-lx*s;nz=-lz*s}
 }
 if(!nx&&!ny&&!nz)return;
 if(P.mode==='ski')p.y=hAt(p.x,p.z);
 const into=v.x*nx+v.y*ny+v.z*nz;
 if(into>0){
  if(!soft&&into>13&&P.mode!=='crash'){crash('Hit the tunnel wall');v.multiplyScalar(.25);v.x-=nx*2;v.z-=nz*2}
  else{
   // Glance off: only the speed into the wall is lost, and the skis turn along it.
   v.x-=nx*into*1.05;v.y-=ny*into*1.05;v.z-=nz*into*1.05;v.multiplyScalar(1-Math.min(.12,into*.012));
   if(P.mode==='ski'&&!isFoot()&&!ny&&into>.15){const w=Math.atan2(dx,dz),a=wrapA(P.yaw-w),s=Math.abs(a)<PI/2?w:w+PI;P.yaw+=clamp(wrapA(s-P.yaw),-.05,.05)}
  }
 }
 if(into>1.5&&Math.hypot(v.x,v.z)>4)burst(5,p,v,2,.4)
}
function checkGrind(){if(P.v.y>3||isFoot())return;const p=P.p;for(const r of RAILS){if(Math.abs(p.x-r.mid.x)>r.len/2+3||Math.abs(p.z-r.mid.z)>r.len/2+3)continue;
 tv1.subVectors(p,r.a);const s=tv1.dot(r.dir);if(s<.15||s>r.len-.4)continue;tv2.copy(r.a).addScaledVector(r.dir,s);const dy=p.y-tv2.y,lat=Math.hypot(p.x-tv2.x,p.z-tv2.z);
 if(lat<r.hw+.2&&dy>-.34&&dy<.8){const u=P.v.dot(r.dir);if(u<1.2)continue;const rel=wrapA(P.yaw+(P.sw?PI:0)+(P.mode==='air'?P.spin:0)-Math.atan2(r.dir.x,r.dir.z));
  P.mode='grind';P.grind=r;P.gs=s;P.gu=u;P.gSlide=Math.abs(Math.abs(rel)-PI/2)<.6?1:0;P.gTime=0;P.gPts=0;resetAir();sfx.grind(1);burst(8,p,P.v,1.5,.3);return}}}
function stepGrind(h,pop){const r=P.grind;P.gu+=(-G*r.dir.y-(.9+P.gu*.02)*Math.sign(P.gu))*h;P.gs+=P.gu*h;P.gTime+=h;P.gPts+=h*(P.gSlide?110:80);
 if(KP.KeyA||KP.KeyD||KP.ArrowLeft||KP.ArrowRight){P.gSlide^=1;KP.KeyA=KP.KeyD=KP.ArrowLeft=KP.ArrowRight=0;P.gPts+=60}
 P.p.copy(r.a).addScaledVector(r.dir,P.gs);P.v.copy(r.dir).multiplyScalar(P.gu);P.yaw=Math.atan2(r.dir.x,r.dir.z);
 if(pop||P.gs>=r.len||P.gu<.4){const name=(r.kind==='box'?'Box ':'Rail ')+(P.gSlide?'Boardslide':'50-50');sfx.grind(0);
  if(P.gTime>.25)scoreTrick(name,P.gPts,P.gTime.toFixed(1)+' s');P.grind=null;if(pop)P.v.y+=3.6;P.p.y+=.06;takeoff(pop);P.spin=0}}
// The normal arrival and the X shortcut use the same spot: beside the platform, on the open side, facing a free way down.
function liftExit(L){
 if(L.out)return L.out;
 // Riding down to the shared valley station ends on the platform of the other line, next to the runs.
 const st=L.down===L?L.mate.lower:L.upper;let best,score=Infinity;
 for(const v of [7.5,9,10.5,12.5,15,18])for(const u of [3,0,6,9,12,16,20]){
  const [x,z]=Stations.toWorld(st,v,u);if(solidNear(x,z,1.5))continue;
  const n=normalAt(x,z,new V3(),1.1),h=hAt(x,z);
  for(const a of [.5,.25,0,.8,1.1,1.5,-.3]){
   const dx=st.ux*Math.cos(a)+st.vx*Math.sin(a),dz=st.uz*Math.cos(a)+st.vz*Math.sin(a);let cost=(v-7.5)*.8+Math.abs(u-3)*.5+(1-n.y)*90+Math.abs(a-.5)*2;
   // Nothing solid ahead, and the way should lead down, not into a bank.
   for(let d=2;d<=24;d+=2){if(solidNear(x+dx*d,z+dz*d,1.3))cost+=60/d+4;const up=hAt(x+dx*d,z+dz*d)-h;if(up>.2)cost+=up*3}
   cost-=clamp((h-hAt(x+dx*26,z+dz*26))*.5,-6,5);
   if(cost<score){score=cost;best={x,z,yaw:Math.atan2(dx,dz)}}
  }
 }
 return L.out=best||{x:L.bx-L.dx*14,z:L.bz-L.dz*14,yaw:Math.atan2(-L.dx,-L.dz)}
}
function stationTransition(){
 if(!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  $('gl').animate?.([{opacity:.42},{opacity:1}],{duration:320,easing:'ease-out'})
}
function disembark(L){
 stationTransition();
 // X during the glide through the valley station: get off there.
 if(L.curve)L=L.next.mate.down;
 const seat=Crew.mine()?.i||0;let {x,z,yaw}=liftExit(L);
 // Riders of one vehicle get off side by side.
 if(seat){const o=[0,1.7,-1.7,3.4][seat],X=x+Math.cos(yaw)*o,Z=z-Math.sin(yaw)*o;if(!solidNear(X,Z,.8)){x=X;z=Z}}
 teleport(x,z,yaw);stand(L.name+(L.down===L?', '+L.ends[0]:''))
}
function stepLift(dt){
 let L=P.lift;
 const run=LiftClock.ride(dt,Crew.behind());P.liftS+=run*L.speed*liftPace(L,P.liftS);
 // Down to a shared station and on up the other line: Ostgrat to Ostwand, and both ways on the Nordbahn (thru).
 const through=L.curve||L.down===L&&L.thru;
 if(through&&P.liftS>=L.len){P.liftS-=L.len;L=P.lift=L.next;P.liftS=Math.min(P.liftS,4);LiftLook.reset()}
 const s=P.liftS;
 if(!through&&!L.curve&&s>=L.len-(L.kind==='tow'?9:2.5)){disembark(L);return}
 const speed=LiftClock.boost*L.speed*liftPace(L,s);let x,z;
 if(L.curve){const p=L.curve.at(s),f=Math.sign(L.px*L.dz-L.pz*L.dx)||1;x=p.x;z=p.z;L.dx=p.dx;L.dz=p.dz;L.px=f*p.dz;L.pz=-f*p.dx}
 else{x=L.ax+L.dx*s-L.px*2.5;z=L.az+L.dz*s-L.pz*2.5}
 const y=rideHeight(L,s,x,z);
 const vy=dt?(y-P.p.y)/dt:0;P.p.set(x,y,z);P.v.set(L.dx*speed,clamp(vy,-90,90),L.dz*speed);
 if(L.kind==='tow'&&dt&&!isFoot())trackStep('me',speed*dt,x,z,Math.atan2(L.dx,L.dz),gear.board,0,0,0,false,SK.ski,rig);
 $('racebar').textContent=(touchOn?L.name+' ':'')+(L.to?'→ '+(L.curve?L.next.to:L.down===L?(L.thru?L.mate.to:'Valley'):L.to)+', ':touchOn?', ':'')+Math.max(0,Math.ceil(L.len-s))+' m, '+(touchOn?'Swipe to look':'Mouse or WASD to look, V camera, Space fast-forward, X '+(L.down===L||L.curve?L.ends[0]:L.ends[1]))
}
// Free look on the lift (since 1.8.3): the mouse, WASD or the arrows turn the view, on a phone a swipe or the stick does.
// In third person the camera circles the rider, in first person the head turns. V and every new ride start straight again.
const LiftLook={yaw:0,pitch:0,y:0,p:0,
 reset(){this.yaw=this.pitch=this.y=this.p=0},
 turn(dx,dy){this.yaw-=dx;this.pitch=clamp(this.pitch+dy,-1.35,1.35)},
 step(dt){const a=stick.on?-steerIn():(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0),b=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0);
  if(a||b)this.turn(a*1.7*dt,b*1.1*dt);const k=1-Math.exp(-16*dt);this.y+=(this.yaw-this.y)*k;this.p+=(this.pitch-this.p)*k}};
function liftCamera(dt){
 const L=P.lift,p=P.p,tow=L.kind==='tow',cabin=L.kind==='cabin';
 const seat=tow?1.46:cabin?1.26:.77,step=camMode===3?12:19;
 const liftSlope=tow?hAt(p.x+step*L.dx,p.z+step*L.dz)-p.y:cableY(L,Math.min(L.len,P.liftS+step))-cableY(L,P.liftS);
 const me=camMode===3&&Crew.mine(),aside=me?Math.sign(L.dz*L.px-L.dx*L.pz||1)*me.x:0,way=me&&me.back?-1:1;
 const point=(v,d,side,h)=>v.set(p.x+way*d*L.dx+(side+aside)*L.px,p.y+h,p.z+way*d*L.dz+(side+aside)*L.pz);
 const tp=tv1,la=tv2;
 if(camMode===3){point(tp,tow?.59:cabin?-.47:.24,0,seat);point(la,step,0,seat+clamp(liftSlope*.78,-3,8)-.55)}
 else if(camMode===2){point(tp,cabin?9:6,3.3,3.4);point(la,-3,0,.6)}
 else if(camMode===1){point(tp,1.7,tow?-5:-7,2.35);point(la,0,0,seat*.61)}
 else{point(tp,cabin?-9:-6,-1.7,cabin?3.8:2.8);point(la,2,0,seat*.8+liftSlope*.12)}
 if(camSnap)LiftLook.reset();LiftLook.step(dt);
 const {y:ly,p:lp}=LiftLook;
 if(ly||lp){
  if(camMode===3){
   tv3.subVectors(la,tp);const r=Math.hypot(tv3.x,tv3.z),a=Math.atan2(tv3.x,tv3.z)+ly,e=clamp(Math.atan2(tv3.y,r)-lp,-1.4,1.4);
   la.set(tp.x+Math.sin(a)*Math.cos(e)*9,tp.y+Math.sin(e)*9,tp.z+Math.cos(a)*Math.cos(e)*9)
  }else{
   // Circle around the rider; looking away from the start view also centres the rider.
   const c=tv3.set(p.x,p.y+seat*.8,p.z),ox=tp.x-c.x,oy=tp.y-c.y,oz=tp.z-c.z,R=Math.hypot(ox,oy,oz),a=Math.atan2(ox,oz)+ly,e=clamp(Math.asin(oy/R)+lp,-.75,1.45),f=Math.min(1,(Math.abs(ly)+Math.abs(lp))*1.5);
   tp.set(c.x+Math.sin(a)*Math.cos(e)*R,c.y+Math.sin(e)*R,c.z+Math.cos(a)*Math.cos(e)*R);la.lerp(c,f)
  }
 }
 if(camMode!==3)tp.y=Math.max(tp.y,hAt(tp.x,tp.z)+1.3);
 if(camSnap||camMode===3){cam.position.copy(tp);cs.look.copy(la)}
 else{const a=1-Math.exp(-dt*13);cam.position.lerp(tp,a);cs.look.lerp(la,a)}
 cam.lookAt(cs.look);cam.fov=camMode===3?64:55;cam.updateProjectionMatrix();cs.yaw=liftYaw;camSnap=false;fpSnap=true
}
// Boarding: ski or walk from the open side onto the marked lane under the cable. u = where along the platform.
function boardLift(L,u=3){stationTransition();rideSlot=null;LiftLook.reset();trackReset("me");P.mode='lift';P.lift=L;P.liftS=clamp(u,1,8);P.yaw=Math.atan2(L.dx,L.dz);P.sw=false;P.charge=0;resetAir();P.tuck=P.edge=P.steer=P.brake=AN.brakeYaw=0;camSnap=true;stepLift(0);P.run=null;$('timer').style.display='none';$('racebar').textContent=L.name+', '+liftType(L)+(touchOn?'':', V camera, Space fast-forward, X top station');sfx.chime?.(1)}
let liftHintAt=-99;
function checkLifts(){
 if(race||P.mode!=='ski')return false;
 for(const b of Stations.boards){
  const x=P.p.x-b.x,z=P.p.z-b.z;
  if(Math.abs(x)>18||Math.abs(z)>18)continue;
  const u=x*b.ux+z*b.uz,v=x*b.vx+z*b.vz;
  // Bumping along the closed side or the back wall: say where to get on.
  if(u>-14&&u<13&&v<.6&&v>-13&&P.v.length()<3&&time-liftHintAt>15&&!waiting&&!b.L.mate){liftHintAt=time;toast('Get on from the open side, follow the arrows')}
  if(u>=b.u0&&u<=b.u1&&v>.95&&v<4.5&&P.v.x*b.vx+P.v.z*b.vz<1.2){Crew.enter(b,u);return true}
 }
 return false
}
function checkGates(){const x=P.p.x,z=P.p.z;if(noTimes()){P.prevX=x;P.prevZ=z;return}for(const g of GATES){const a0=(P.prevX-g.x)*g.dx+(P.prevZ-g.z)*g.dz,a1=(x-g.x)*g.dx+(z-g.z)*g.dz,lat=Math.abs(-(x-g.x)*g.dz+(z-g.z)*g.dx);
 if(!g.p.park&&a0<0&&a1>=0&&lat<g.w){if(g.k===0){P.run={p:g.p,t:0};$('timer').style.display='block';$('tName').textContent=g.p.name;const b=BEST[g.p.key];$('tBest').textContent=b?'Best '+fmtT(b):'No best time yet';sfx.chime(1)}
  else if(P.run&&P.run.p===g.p){const t=P.run.t,b=BEST[g.p.key],nb=!b||t<b;if(nb){BEST[g.p.key]=t;store.set('fs3d_best',BEST);lbPublish(g.p.key+'_4',t)}say(fmtT(t),nb?'Best time on '+g.p.name+'!':g.p.name+', best '+fmtT(b));sfx.chime(4);P.run=null;setTimeout(()=>{if(!P.run&&!race)$('timer').style.display='none'},2600)}}}
 P.prevX=x;P.prevZ=z}
const BEST=scoresFor('fs3d_best');
const fmtT=t=>{const c=Math.round(t*100);return Math.floor(c/6000)+':'+String(Math.floor(c/100)%60).padStart(2,'0')+'.'+String(c%100).padStart(2,'0')};
let accTrack=0;
function simulate(dt){
 if(dt<=0)return;
 Lodge.tick(dt);
 if(Lodge.inside()){Lodge.step(dt);return}
 if(waiting){if(inU())depart();if(waiting)return}
 if(Crew.wait(dt)){Powder.frame(dt);trackReset('me');accTrack=0;return}

 if(!race&&P.mode!=='lift'){
  const p=zoneInfo();P.toFin='';
  if(p&&p.high){
   let d=Infinity,j=0;
   for(let i=0;i<=p.n;i++){const ds=(p.X[i]-P.p.x)**2+(p.Z[i]-P.p.z)**2;if(ds<d){j=i;d=ds}}

   const m=Math.max(0,Math.round(finS(p)-sOfI(p,j)))+' m';
   // On a computer the distance is a row of the box with the run (updateHUD), by touch a line of its own.
   if(touchOn)$('racebar').textContent=p.name+', '+m+' to the finish';else{P.toFin=m;$('racebar').textContent=''}
  }
 }
 liftBonus=Math.max(0,liftBonus-dt);
 if(P.mode!=='lift'&&P.mode!=='crash'&&P.v.length()>1&&underCable(P.p))liftBonus=2.5;
 const pop=!!KR.Space;
 if(P.mode==='lift'){liftBonus=0;P.sink=P.sinkV=P.rise=0;stepLift(dt);return}
 Powder.frame(dt);
 // Asphalt in the village: the bases scrape, edges hold a little less and the ground buzzes (since 1.8.7).
 P.road=damp(P.road,P.mode==='ski'&&streetAt(P.p.x,P.p.z)?1:0,16,dt);
 const n=Math.max(1,Math.ceil(dt/.0075)),h=dt/n;
 for(let i=0;i<n;i++){const first=i===0;
  if(isFoot()&&(P.mode==='ski'||P.mode==='air')){if(P.mode==='ski')stepFoot(h,first&&KP.Space);else stepFootAir(h)}else if(P.mode==='ski')stepSki(h,first&&pop);else if(P.mode==='air')stepAir(h,first&&pop);else if(P.mode==='grind')stepGrind(h,first&&pop);else if(P.mode==='crash')stepCrash(h);
  if(Lodge.approach()||checkLifts())return;
  if(P.mode==='ski'||P.mode==='air'){checkGrind();if(P.mode!=='grind'){collide();tunnelWalls(false);bridgeRails()}}else if(P.mode==='crash'){collide();tunnelWalls(true);bridgeRails()}}
 if(P.impact>1.6)AN.crV+=Math.min(3,P.impact*.07);P.impact=0;
 if(race)raceStep(dt);else{if(P.mode!=='lift')checkGates();if(P.run)P.run.t+=dt}if(P.comboT>0){P.comboT-=dt;if(P.comboT<=0)P.combo=0}
 if(hill.active)$('racebar').textContent=(ZT?'FALKENSCHANZE':'ADLERSCHANZE')+', '+Math.max(0,Math.round(P.p.z-hill.z))+' m, K 120, Best '+hill.best+' m';
 P.poleT+=dt;if(P.pushPh<1)P.pushPh+=dt/.8;
 if(P.mode==='ski'){const sp=P.v.length();accTrack+=sp*dt;normalAt(P.p.x,P.p.z,tv3);fV.set(Math.sin(P.yaw),0,Math.cos(P.yaw));lV.crossVectors(tv3,fV).normalize();
  const pw=P.deep;if(!isFoot()&&sp>.6)trackStep('me',sp*dt,P.p.x,P.p.z,P.yaw,gear.board,P.skid,AN.brakeYaw,AN.phi,P.sink>.025,SK.ski,rig);
  if(!isFoot())rideSpray('me',P.p,P.v,P.yaw,AN.phi,P.skid,P.brake,P.brakeSide,pw,gear.board,dt)}
 // Back on the feet after a fall the skis glide off: their track starts there. What the body leaves behind: tumble.js.
 else if(P.mode==='crash'&&P.fallen&&P.crashT<.4&&!isFoot()){const sp=P.v.length();if(sp>.6)trackStep('me',sp*dt,P.p.x,P.p.z,P.yaw,gear.board,0,0,0,P.sink>.025,SK.ski,rig)}
 else{trackReset('me');accTrack=0}}

// Spawn points: never inside a station, house or tree; prefer a calm spot close to the wanted one.
function solidNear(x,z,m){const i0=Math.floor(x/CBS),j0=Math.floor(z/CBS);
 for(let i=i0-2;i<=i0+2;i++)for(let j=j0-2;j<=j0+2;j++){const a=COLB.get(ckey(i,j));if(a)for(const o of a)if(colDist(o,x,z)[0]<m)return true}
 return false}
function spotBlocked(x,z,m){return solidNear(x,z,m)||normalAt(x,z,new V3(),1.5).y<.94}
function freeSpot(x,z,yaw,jitter){
 if(jitter){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*jitter;x+=Math.cos(a)*r;z+=Math.sin(a)*r}
 if(!spotBlocked(x,z,2.5))return{x,z};
 const fx=Math.sin(yaw),fz=Math.cos(yaw);
 for(let d=3;d<=40;d+=1.5)for(const [s,f] of [[1,0],[-1,0],[0,-1],[.7,-.7],[-.7,-.7],[0,1]]){
  const px=x+(fz*s+fx*f)*d,pz=z+(-fx*s+fz*f)*d;if(!spotBlocked(px,pz,2.5))return{x:px,z:pz}}
 return{x,z}}
// Bridge hand rails keep riders on the deck; only a jump clearly above the rope carries them over the side.
function bridgeRails(){const p=P.p;for(const b of BRIDGES){const rx=p.x-b.P0[0],rz=p.z-b.P0[1],al=rx*b.ux+rz*b.uz;if(al<0||al>b.L)continue;
 const la=rx*b.px+rz*b.pz,lim=b.hw-.35;if(Math.abs(la)<lim||Math.abs(la)>b.hw+1.2)continue;const dk=b.deck(al/b.L);if(p.y>dk+1.3||p.y<dk-1.5)continue;
 const s=Math.sign(la);p.x-=b.px*(la-s*lim);p.z-=b.pz*(la-s*lim);const out=(P.v.x*b.px+P.v.z*b.pz)*s;
 if(out>0){P.v.x-=b.px*s*out*1.3;P.v.z-=b.pz*s*out*1.3;P.v.multiplyScalar(.97)}}}
