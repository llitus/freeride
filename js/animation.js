// Freeride · Rider pose (IK, grabs), rig placement and cameras
const pelv=new V3(),hip=new V3(),ank=[new V3(),new V3()],knee=new V3(),endP=new V3(),hand=new V3(),elb=new V3(),tip=new V3(),hint=new V3(),shw=new V3(),skP=[new V3(),new V3()],skQ=[new T.Quaternion(),new T.Quaternion()],torQ=new T.Quaternion(),pelQ=new T.Quaternion();
// Between standing and sitting on a lift two poses are mixed, see js/liftscene.js.
const Mix=LiftScene.Mix;
const lumP=new V3(),cheP=new V3(),chM=new T.Matrix4(),one=new V3(1,1,1),tmpA=new V3(),tmpB=new V3(),ahint=new V3();
function ik2(a,c,l1,l2,hn,outK,outE){tv1.subVectors(c,a);let d=tv1.length();if(d<1e-6)tv1.set(0,-1,0);else tv1.multiplyScalar(1/d);d=clamp(d,Math.abs(l1-l2)+.02,l1+l2-.003);
 const ca=(l1*l1+d*d-l2*l2)/(2*l1*d),sa=Math.sqrt(Math.max(0,1-ca*ca));tv2.copy(hn).addScaledVector(tv1,-hn.dot(tv1));if(tv2.lengthSq()<1e-8)tv2.set(0,0,1);tv2.normalize();
 outK.copy(a).addScaledVector(tv1,ca*l1).addScaledVector(tv2,sa*l1);outE.copy(a).addScaledVector(tv1,d)}
// [hand side, ski, x, y, z on that ski]: Mute, Tail, Safety, Japan.
const GRABPT=[[1,1,0,.1,.26],[-1,1,0,.1,-.55],[-1,1,-.07,.09,.0],[1,1,.05,.1,.16]];
function poseSkier(dt,actor){
 // act: the scene on a lift this rider is in, feet: skis, board or snowmobile are off for it (js/liftscene.js).
 const a=actor||{P,AN,SK,BONES,gear,deck,bootGaiters,sled:sledModel.g,feet:LiftScene.foot,act:LiftScene.me};
 Tumble.before(a);LiftScene.pose(dt,a,a.act);Tumble.after(dt,a);LiftScene.soften(dt,a);Cloth.step(dt,a.BONES,a.P.v,a.P);
 if((a.gear.board===3||a.feet)&&a.P.mode==='ski'&&dt>.001)footSteps(a,!actor);
 else a.AN.contact=null;
 if(freeHands(a.gear)&&!a.feet)SnowHand.spray(a,dt)
}
const m0=P=>P.mode==='ski'||P.mode==='air';
// Room between hips and skis in metres, measured square to the ski: seat, boots and bindings fit into it in every trick.
const SEAT_GAP=.43;
function poseRider(dt,actor){
 const {P,AN,SK,BONES,deck,bootGaiters}=actor;let {gear}=actor;const bare=!gear.board&&!hasPoles(gear);
 const foot=gear.board===3&&(P.mode==='ski'||P.mode==='crash'),walking=P.mode==='walk'||foot;
 const cab=P.mode==='lift'&&P.lift?.kind==='cabin',tow=P.mode==='lift'&&P.lift?.kind==='tow';
 if(cab||gear.board===3||P.mode==='lift'&&P.lift&&P.lift.kind!=='tow'&&gear.board===2)gear={...gear,board:0};
 AN.bar=damp(AN.bar||0,m0(P)?clamp(P.steer,-1,1):0,9,dt);
 const m=tow||P.mode==='crash'?'ski':P.mode,sp=P.v.length(),air=m==='air',lift=m==='lift'||gear.board===2,crashM=P.mode==='crash',grind=m==='grind',idle=m==='ski'&&sp<.3&&P.idleT>.6,ch=m==='ski'?P.charge:0,realAir=air&&(P.airT>.22||!P.ollie&&P.maxAlt>.5||P.ollie);
 let crT=.2,phiT=0,ctrT=0,tuckT=0,spread=0,leanT=0,windT=0;
 if(crashM)crT=Tumble.up(BONES)>.74?.3:.95;/* the squat a fallen rider gets up from, see tumble.js */else if(m==='ski'){crT=idle?.04:.22+Math.min(.12,sp*.005)+Math.abs(AN.phi)*.28+ch*.62+P.tuck*.58+P.brake*.2;phiT=clamp(Math.atan2(P.latA,G),-1.05,1.05);ctrT=-P.edge*.16-AN.brakeYaw*.8;
  if(ch>.02){windT=-P.pre.s*ch;leanT=P.pre.f*ch}}
 else if(air){const spinning=Math.abs(P.spinV)>2,flipping=Math.abs(P.flipV)>1.5;tuckT=realAir&&P.airT>.12?Math.min(1,.3+(P.grab>=0?.65:0)+(flipping?.6:0)+(spinning?.15:0)):0;if(P.toGround<.22)tuckT*=.15;
  crT=realAir?.24+AN.tuck*.3+(P.grab>=0?.22:0):.25;ctrT=spinning?clamp(P.spinV*.06,-.45,.45):0;leanT=flipping?clamp(P.flipV*.06,-.3,.3):0}
 else if(grind){crT=.36;ctrT=-AN.slide*.95}
 else if(lift){crT=0}
 // Semi-implicit spring in short steps keeps knee compression stable on slower frames.
 if(walking)crT=.055;
 if(tow){crT=.18;phiT=ctrT=0}
 const steps=Math.max(1,Math.ceil(dt*90)),h=dt/steps;
 for(let i=0;i<steps;i++){AN.crV+=((crT-AN.cr)*110-AN.crV*15)*h;AN.cr=clamp(AN.cr+AN.crV*h,-.08,1)}
 if(walking){
  AN.stride=damp(AN.stride||0,Math.min(1,sp/1.3),12,dt);
  AN.run=damp(AN.run||0,foot?sstep(2.6,4.7,sp):0,8,dt);
  const cadence=(1+.035*noise(time*1.43,6)+.026*Math.sin((AN.gait||0)+.57));
  const rate=foot?(P.back?-1:1)*PI*Math.min(sp/lerp(lerp(.45,.76,Math.min(1,sp/1.6)),1.36,AN.run),2.65+.175*sp):Math.min(sp,3)*4.48;
  // Length of a step and the share of the cycle each boot stands on the snow; a standing boot never slides.
  const step=Math.max(.2,sp*PI/Math.max(.4,Math.abs(rate)));AN.duty=clamp(.43/step,.3,.62);AN.reach=Math.min(.45,step*AN.duty);
  AN.gait=((AN.gait||0)+rate*cadence*dt+TAU)%TAU
 }
 // Gipfelstube: 1 drinking, 2 dancing, 3 cheering with a raised mug (see js/lodge.js).
 const em=walking&&!foot?P.emote|0:0,rn=foot?AN.run:0,gz=foot?AN.gz||0:0,gx=foot?AN.gx||0:0;
 if(walking){
  if(em&&(em!==AN.emK||(AN.emW||0)<.05)){AN.emK=em;AN.emT=0}
  AN.emT=(AN.emT||0)+dt;AN.emW=damp(AN.emW||0,em?1:0,9,dt);
  const u=AN.emT%3.3;AN.sipW=em===1?sstep(.25,.8,u)*(1-sstep(2.3,2.9,u)):0
 }
 const eb=walking&&AN.emK===2?Apres.beat()*PI:0,ew=walking?AN.emW||0:0,dw=AN.emK===2?ew:0;
 AN.phi=damp(AN.phi,phiT,7,dt);AN.ctr=damp(AN.ctr,ctrT,air?9:6,dt);AN.tuck=damp(AN.tuck,tuckT,air?10:14,dt);AN.wob*=Math.exp(-2.8*dt);AN.land*=Math.exp(-3*dt);
 AN.wind=damp(AN.wind,windT,ch>.02?6:12,dt);AN.lean=damp(AN.lean,leanT,8,dt);AN.pop*=Math.exp(-4*dt);
 AN.brakeYaw=damp(AN.brakeYaw,m==='ski'&&gear.board!==2?P.brake*(gear.board?1.54:sstep(1.5,6,sp)*1.25)*P.brakeSide:0,8,dt);AN.slide=damp(AN.slide,grind?P.gSlide*PI/2:0,14,dt);
 AN.grabW=damp(AN.grabW,air&&P.grab>=0?1:0,12,dt);if(P.grab>=0)AN.grabK=P.grab;
 const cr=Math.max(0,AN.cr),phi=AN.phi,tk=AN.tuck,gw=AN.grabW,gp=GRABPT[AN.grabK],wb=Math.sin(time*11)*AN.wob,wd=AN.wind,ln=AN.lean;
 if(lift){pelv.set(0,cab?.605:.1,cab?-.716:.06);pelQ.setFromEuler(te.set(-.05,0,0,'ZYX'))}
 if(lift&&gear.board===2&&m!=='lift'){pelv.set(0,.93,-.32);pelQ.setFromEuler(te.set(-.12+.1*AN.tuck,0,-phi*.15,'ZYX'))}
 else if(!lift){const hipY=.13+.86*(1-.5*cr);pelv.set(Math.sin(phi)*hipY*.9+wb*.04,Math.cos(phi)*hipY+tk*.05,-.03-.16*cr+tk*.06-ln*.05);pelQ.setFromEuler(te.set(.12+cr*.34+gw*.2+ln*.25,AN.ctr*.3+wd*.18,-phi*.55+wb*.15,'ZYX'))}
 if(walking){
  // The hips rise over the standing leg when walking and sink into it when running, and turn with the leading leg.
  const mid=AN.gait-PI/2-PI*(AN.duty||.6),side=Math.cos(mid),bob=Math.cos(2*mid);
  pelv.set((.028*(1-.45*rn)*side+.011*P.steer)*AN.stride,.932-.03*rn-.45*Math.max(0,cr-.055)+lerp(.014,-.03,rn)*bob*AN.stride,.015*rn);
  pelQ.setFromEuler(te.set(.04+.1*rn,-.13*Math.sin(AN.gait)*AN.stride,.045*side*AN.stride));
  if(dw>.01){pelv.x+=dw*.085*Math.sin(eb);pelv.y-=dw*(.03+.05*Math.abs(Math.cos(eb)));pelQ.setFromEuler(te.set(.04,dw*.3*Math.sin(eb),dw*.1*Math.sin(eb)))}
 }
 const boarding=gear.board===1,lead=P.sw?-1:1;
 if(boarding){
  if(!lift){
   const bank=clamp(phi,-.76,.76),flex=clamp(cr,.06,1);
   pelv.set(.42*Math.sin(bank)-lead*(.04+flex*.09),.971-.263*flex-.105*Math.abs(bank)+tk*.1,-.027*lead+tk*.065);
   pelQ.setFromEuler(te.set(.055+flex*.12,1.39*lead,-bank*.48,'ZXY'))
  }else pelQ.multiply(tq1.setFromAxisAngle(UPV,1.39*lead));
  const roll=air||lift?0:clamp(-phi*.72-AN.brakeYaw*.23,-.63,.63);
  deck.position.set(0,lift?-.5:.15*Math.abs(Math.sin(roll))+tk*.32+gw*.035,lift?.48:tk*.08);
  deck.rotation.set(lift?.22:-tk*.13+ln*.12,P.sw?PI:0,roll,'ZXY');Mix.deck(deck)
 }
 const grabPitch=gw*(AN.grabK===3?.55:AN.grabK===1?.56:0);
 let seat=0;const skiPose=(k,s)=>{const inside=Math.sign(phi)===s?1:0;skP[k].set(s*(.124+spread+.036*Math.abs(phi))+Math.sin(phi)*.07,tk*.52+gw*.06+(air?0:Math.abs(Math.sin(phi))*.05+inside*Math.abs(phi)*.09),inside*Math.abs(phi)*.12+tk*.1);skQ[k].setFromEuler(te.set(-tk*.12+grabPitch+ln*.15*tk,s*spread*.8,air?0:-phi*1.12,'YXZ'))};
 if(!lift&&!boarding&&!walking){
  // However hard the knees are pulled up, the skis stop below the seat: both give way, the legs bend to fit.
  let miss=0;for(let k=0;k<2;k++){skiPose(k,k?-1:1);miss=Math.max(miss,SEAT_GAP-tmpA.subVectors(pelv,skP[k]).dot(tmpB.set(0,1,0).applyQuaternion(skQ[k])))}
  seat=Math.max(0,miss)}
 for(let k=0;k<2;k++){const s=k?-1:1;
  if(lift){skP[k].set(s*.145,cab?.025:-.5,cab?-.216:.48);skQ[k].setFromEuler(te.set(cab?0:.22,0,0,'YXZ'))}
  if(lift&&gear.board===2&&m!=='lift'){skP[k].set(s*.38,.5,.02);skQ[k].setFromEuler(te.set(0,0,0,'YXZ'))}
  else if(!lift){skiPose(k,s);skP[k].addScaledVector(tmpB.set(0,1,0).applyQuaternion(skQ[k]),-seat)}
  if(walking){
   // One step: heel down, roll over the boot, push off with the toe, then swing the bent leg forward.
   const duty=AN.duty||.6,reach=AN.reach||.3,u=((AN.gait-PI/2)/TAU+(k?.5:0)+2)%1,off=lerp(.5,.72,rn);let fz,up=0,tilt;
   if(u<duty){const q=u/duty;fz=lerp(reach,-reach,q);tilt=off*sstep(.58,1,q)-.22*(1-sstep(0,.17,q))}
   else{
    const w=(u-duty)/(1-duty),m=-.9*reach*(1-duty)/duty,w2=w*w,w3=w2*w;
    fz=-reach*(2*w3-3*w2+1)+m*(w3-2*w2+w)+reach*(3*w2-2*w3)+m*(w3-w2);
    up=Math.sin(PI*Math.pow(w,.8));tilt=off*(1-sstep(.2,.75,w))+.5*rn*Math.sin(PI*Math.min(1,w*1.5))-.22*sstep(.7,1,w)
   }
   const st=AN.stride;fz=fz*st-.05*rn;tilt*=st;
   skP[k].set(s*(.108-.026*rn),((.075+.135*rn)*up)*st+.15*Math.abs(Math.sin(tilt))*(1-.5*up)+gz*fz+gx*s*.105-(foot?.02:0),fz);
   skQ[k].setFromEuler(te.set(tilt-Math.atan(gz)*(1-.6*up*st),s*.07,Math.atan(gx)*(1-up*st),'YXZ'));
   if(dw>.01){const lift2=Math.max(0,-s*Math.sin(eb));skP[k].y+=dw*.11*lift2;skP[k].x+=s*dw*.05;skP[k].z+=dw*.07*lift2}
  }
  if(!boarding)Mix.feet(k,skP[k],skQ[k]);
  if(boarding){
   const b=bindings[k];
   skP[k].copy(b.position).applyQuaternion(deck.quaternion).add(deck.position);
   skQ[k].copy(deck.quaternion).multiply(b.quaternion);
   ank[k].copy(ankleSockets[k]).applyQuaternion(skQ[k]).add(skP[k])
  }else ank[k].set(0,.11,-.02).applyQuaternion(skQ[k]).add(skP[k])
 }
 if(Mix.step===2)Mix.hips(pelv,pelQ);
 if(boarding){
  // Constrain the pelvis rather than sliding the feet out of the bindings.
  for(let n=0;n<4;n++)for(let k=0;k<2;k++){
   hip.set((k?-1:1)*LEN.hipX,LEN.hipY,0).applyQuaternion(pelQ).add(pelv);
   const v=tmpA.subVectors(ank[k],hip),l=v.length();
   if(l>.838)pelv.addScaledVector(v,(l-.838)/l)
  }
 }
 if((!lift||Mix.step===2)&&!boarding)for(let it=0;it<2;it++){let ex=0;for(let k=0;k<2;k++){hip.set((k?-1:1)*LEN.hipX,LEN.hipY,0).applyQuaternion(pelQ).add(pelv);ex=Math.max(ex,hip.distanceTo(ank[k])-(LEN.th+LEN.sh-.008))}if(ex>0)pelv.y-=ex*1.05}
 if(Mix.step===1)Mix.hips(pelv,pelQ);
 BONES[BI.pel].position.copy(pelv);BONES[BI.pel].quaternion.copy(pelQ);
 for(let k=0;k<2;k++){const s=k?-1:1;hip.set(s*LEN.hipX,LEN.hipY,0).applyQuaternion(pelQ).add(pelv);
  hint.set(s*(boarding?.12:.17+.19*Math.abs(phi)),Mix.up(lift?.8:.12+tk*.5),1).applyQuaternion(skQ[k]);ik2(hip,ank[k],LEN.th,LEN.sh,hint,knee,endP);
  tmpA.subVectors(knee,hip).normalize();tmpB.copy(hint).addScaledVector(tmpA,-hint.dot(tmpA));setBone(BI.th[k],hip,knee,tmpB,BONES);
  tmpA.subVectors(endP,knee).normalize();tmpB.copy(hint).addScaledVector(tmpA,-hint.dot(tmpA));setBone(BI.sh[k],knee,endP,tmpB,BONES);
  if(boarding){
   // Flexible outer cuff overlaps the boot and the bottom of the trouser mesh.
   const boot=bootGaiters[k],to=tmpA.subVectors(knee,ank[k]).normalize();
   boot.position.copy(ank[k]).addScaledVector(to,.075);
   boot.quaternion.setFromUnitVectors(UPV,to);boot.scale.y=.182
  }else{
   const c=SK.cuff[k];cufF.set(0,0,1).applyQuaternion(skQ[k]);
   frameMat(cufM,endP,cufD.subVectors(knee,endP),cufF);cufM.decompose(c.position,c.quaternion,cufS)
  }
  tv4.subVectors(endP,ank[k]);SK.ski[k].position.copy(skP[k]).add(tv4);SK.ski[k].quaternion.copy(skQ[k])}
 const breath=idle?Math.sin(time*1.7)*.025:0,push=P.pushPh<1?Math.sin(P.pushPh*PI):0;
 const rest=foot&&P.snowPause>0?Math.sin(PI*P.snowPause/1.8):0;
 const tPitch0=lift?(gear.board===2&&m!=='lift'?.38:-.08):.18+cr*.7+P.tuck*.28+tk*.38+gw*.3+push*.35+breath+ln*.4,tPitch=walking?.036+.18*rest+.05*AN.stride+.16*rn+clamp(gz,-.1,.5)*.35*AN.stride:air?Math.min(tPitch0+gw*.12,.95+.3*gw):tPitch0;
 torQ.setFromEuler(te.set(tPitch,walking?(.1+.05*rn)*Math.sin(AN.gait)*AN.stride:AN.ctr+wd*.55,-phi*.38+wb*.25,'ZYX'));
 if(boarding)torQ.multiply(tq1.setFromAxisAngle(UPV,.8*lead));
 if(dw>.01)torQ.multiply(tq1.setFromEuler(te.set(.06*dw*Math.cos(eb*2),-.34*dw*Math.sin(eb),-.12*dw*Math.sin(eb))));
 Mix.chest(torQ);
 lumP.set(0,LEN.lum,0).applyQuaternion(pelQ).add(pelv);
 const free=freeHands(actor.gear)&&!walking&&!lift&&!crashM&&!tow&&!Mix.step;if(free||AN.hand)SnowHand.look(actor,dt,free,torQ,lumP,gw);
 cheP.set(0,LEN.chest,0).applyQuaternion(torQ).add(lumP);
 BONES[BI.che].position.copy(cheP);BONES[BI.che].quaternion.copy(torQ);chM.compose(cheP,torQ,one);
 AN.look=damp(AN.look,idle?Math.sin(time*.45)*.7:air?-AN.ctr*.6:-P.steer*.28-wd*.4,3,dt);
 SK.head.rotation.set(-tPitch*.75+(air?.2:0)+(lift?.1:0)+AN.land*.15,-AN.ctr*.7-wd*.5+AN.look,phi*.22,'YXZ');

 if(ew>.01&&AN.emK===1)SK.head.rotation.x-=.3*AN.sipW*ew;if(dw>.01)SK.head.rotation.z+=.1*dw*Math.sin(eb);
 if(boarding)SK.head.rotation.y=-.8*lead-AN.ctr-wd*.55-P.steer*.08-AN.brakeYaw*.8;
 Mix.face(SK.head.rotation);
 const ain=Math.abs(phi);
 for(let k=0;k<2;k++){const s=k?-1:1,inside=Math.sign(phi)===s&&ain>.08?1:0;
  shw.set(s*LEN.shX,LEN.shY,-.01).applyMatrix4(chM);
  let hx=s*.26,hy=-.03-cr*.04,hz=.37;
  if(idle){hx=s*.3;hy=-.15;hz=.2}
  if(m==='ski'&&!idle){
   const carve=clamp(phi,-.82,.82);hx+=.043*carve;hz+=s*.114*carve;
   hy+=Math.sin(time*2.7+k*PI)*.012*(1-P.tuck)
  }
  if(m==='ski'){hz+=P.tuck*.06;hy+=P.tuck*.1;hx-=s*P.tuck*.056;hx+=s*Math.sin(time*6.5+k*PI)*.012*Math.min(1,sp/12);
   hy+=inside?-ain*.1:ain*.06;hz+=inside?ain*.06:-ain*.05;hx+=s*ain*.05;
   hz+=-s*wd*.22;hx+=s*Math.abs(wd)*.05;hy+=ln*.08;hy-=ch*.05;hz+=ch*.05}
  if(m==='ski'&&!walking&&!gear.board){
   // Leave the inside knee a corridor during heavy compression and banking.
   hx+=s*(.037+ain*.072+cr*.057);hy+=cr*.073;hz+=.04*cr
  }
  // Hands without poles: low and loose at the sides, together in front in the tuck, the outside arm up for balance.
  if(bare&&m==='ski'&&!walking&&!tow){
   const loose=idle?1:0;hx=s*lerp(.37+ain*.13,.27,loose);hy=lerp(-.13+(inside?-.09:.24)*ain+Math.sin(time*2.7+k*PI)*.014,-.27,loose)-ch*.05;hz=lerp(.23+s*.1*phi+s*-wd*.22,.07,loose);
   const t=P.tuck*(1-loose);hx=lerp(hx,s*.085,t);hy=lerp(hy,-.03,t);hz=lerp(hz,.36,t);
   if(push){const q=s*Math.cos(P.pushPh*PI);hz+=q*.26*push+.06*push;hy+=.09*push;hx-=s*.06*push}
  }else if(push){hz+=lerp(.22,-.3,P.pushPh)*1.2*push;hy+=lerp(.15,-.12,P.pushPh)}
  if(air){const spn=Math.min(1,Math.abs(P.spinV)/5);hx=lerp(hx,s*.42,.55*(1-spn));hy=lerp(hy,.13,.55*(1-spn));hz=lerp(hz,.18,.55);hx=lerp(hx,s*.16,Math.max(tk*.5,spn*.7));hz=lerp(hz,.34,Math.max(tk*.5,spn*.6));if(P.toGround<.3){hz=lerp(hz,.42,.6);hy=lerp(hy,-.02,.6)}}
  hy+=AN.land*-.06;hz+=AN.land*.08;
  if(grind){hx=s*.5;hy=.09+Math.sin(time*5+k)*.05;hz=.12}
  if(lift){hx=s*.2;hy=-.23;hz=.32}if(gear.board===2&&m!=='lift'){hx=s*.36;hy=.1;hz=.5}
  if(cab){hx=s*.18;hy=-.14;hz=.32}
  if(tow&&gear.board!==2){hx=s*.31;hy=-.025;hz=.32}
  hx+=s*AN.wob*.22*Math.abs(Math.sin(time*10+k));hy+=AN.wob*.16*Math.sin(time*8+k);
  if(boarding&&!lift){hx=s*.63;hy=.02-cr*.2;hz=.15+phi*s*.14}
  if(walking){const sw=Math.sin(AN.gait-.19)*AN.stride;const fw=-s*sw;hx=s*lerp(.25,.235-.05*fw,rn);hy=lerp(-.27+.03*Math.abs(sw),-.11+.1*fw,rn);hz=lerp(.05+.21*fw,.13+.23*fw,rn)}
  if(dw>.01){const up=.5+.5*s*Math.sin(eb);hx=lerp(hx,s*(.3+.1*up),dw);hy=lerp(hy,.12+.5*up,dw);hz=lerp(hz,.24,dw)}
  if(ew>.01&&s<0&&AN.emK!==2){const q=AN.emK===1?AN.sipW:0,cheer=AN.emK===3?1:0;hx=lerp(hx,lerp(-.17,-.07,q),ew);hy=lerp(hy,cheer?.5+.05*Math.sin(AN.emT*9):lerp(.08,.36,q),ew);hz=lerp(hz,cheer?.3:lerp(.36,.25,q),ew)}
  if(rest){hx=lerp(hx,s*.126,rest);hy=lerp(hy,-.34,rest);hz=lerp(hz,.155,rest)}
  hand.set(hx,hy,hz).applyMatrix4(chM);
  if(gear.board===2&&lift&&m!=='lift')sledGrip(s,AN.bar||0,hand);
  const pk=m==='ski'&&P.poleT<.45&&P.poleSide===s&&!bare?Math.sin(P.poleT/.45*PI):0;AN.pole[k]=pk;if(pk)hand.addScaledVector(tv4.set(0,-.05,.13).applyQuaternion(torQ),pk);
  if(gw>.01&&AN.grabK===3&&gp[0]!==s)hand.lerp(tv4.set(s*.55,.5,-.08).applyMatrix4(chM),gw);
  if(gw>.01&&gp[0]===s){const sk=gp[1];tv4.set(gp[2],gp[3],gp[4]).applyQuaternion(skQ[sk]).add(SK.ski[sk].position);hand.lerp(tv4,gw)}
  if(m==='ski'&&!walking&&!gear.board){
   const kneePos=BONES[BI.sh[k]].position,dy=hand.y-kneePos.y,dz=hand.z-kneePos.z;
   const need=Math.sqrt(Math.max(0,.255**2-dy*dy-dz*dz));
   if(need>0&&s*(hand.x-kneePos.x)<need)hand.x=kneePos.x+s*need
  }
  if(free)SnowHand.pull(actor,k,hand);
  Mix.grab(k,hand);
  ahint.set(s*(walking&&dw<.01?.22:.75+ain*.4),-.4,walking&&dw<.01?-.9:-.6).applyQuaternion(torQ);ik2(shw,hand,LEN.ua,LEN.fa,ahint,elb,endP);
  tmpA.subVectors(elb,shw).normalize();tmpB.copy(ahint).addScaledVector(tmpA,-ahint.dot(tmpA));setBone(BI.ua[k],shw,elb,tmpB,BONES);
  tmpA.subVectors(endP,elb).normalize();tmpB.copy(ahint).addScaledVector(tmpA,-ahint.dot(tmpA));setBone(BI.fa[k],elb,endP,tmpB,BONES);
  tmpA.subVectors(endP,elb).normalize();const gp0=tv4.copy(endP).addScaledVector(tmpA,.075);
  tip.set(s*.1,-.82,-.55).normalize().applyQuaternion(torQ).multiplyScalar(1.12).add(gp0);
  if(idle)tip.set(s*.44,0,.2);else if(pk)tip.lerp(tv3.set(s*.42,.02,.72),pk);
  if(push)tip.lerp(tv3.set(s*.3,0,lerp(.35,-.6,P.pushPh)),push);
  if(lift)tip.set(s*.32,-1.15,.55);if(air||grind)tip.set(s*.35,-.55,-.85).normalize().applyQuaternion(torQ).multiplyScalar(1.12).add(gp0);
  Mix.pole(k,tip);SK.pole[k].position.copy(gp0);tv3.subVectors(tip,gp0).normalize();SK.pole[k].quaternion.setFromUnitVectors(DOWNV,tv3)}}

const cufM=new T.Matrix4(),cufD=new V3(),cufF=new V3(),cufS=new V3();
const qT=new T.Quaternion();let liftYaw=0;
function placeRig(dt){
 const m=P.mode;
 for(const [kind,f] of Object.entries(fleet))f.player.visible=m==='lift'&&P.lift.kind===kind;
 if(m==='lift'){
  // Where the rider stands or sits in the vehicle, and the vehicle itself with its bar or doors: js/liftscene.js.
  const L=P.lift;liftYaw=Math.atan2(L.dx,L.dz);rig.position.copy(P.p);
  if(L.kind==='tow')rig.position.y+=P.rise||0,groundQuat(liftYaw,normalAt(P.p.x,P.p.z,tv4),rig.quaternion);
  LiftScene.place();spinner.quaternion.identity();AN.spinPitch=0;return
 }
 rig.position.copy(P.p);rig.position.y+=(P.rise||0)-(P.sink||0);
 if(m==='ski'&&(isFoot()||LiftScene.foot)){AN.nrm.copy(P.n);footSlope(AN,P.n,P.yaw,dt);P.back=P.v.x*Math.sin(P.yaw)+P.v.z*Math.cos(P.yaw)<-.2;qT.setFromAxisAngle(UPV,P.yaw);rig.quaternion.slerp(qT,1-Math.exp(-25*dt));AN.spinPitch=0;spinner.quaternion.identity()}
 else if(m==='ski'){AN.nrm.lerp(P.n,1-Math.exp(-14*dt)).normalize();groundQuat(P.yaw+(P.sw&&!gear.board?PI:0)+(gear.board?0:AN.brakeYaw),AN.nrm,qT);if(gear.board===1)qT.multiply(tq1.setFromAxisAngle(UPV,AN.brakeYaw));
  // Powder: weight back, the tips come up out of the snow.
  if(P.sink>.01&&gear.board!==2)qT.multiply(tq1.setFromAxisAngle(XAX,-Math.min(.15,P.sink*.7)*Math.cos(AN.brakeYaw)));
  rig.quaternion.slerp(qT,1-Math.exp(-20*dt));AN.spinPitch=damp(AN.spinPitch,0,11,dt);spinner.quaternion.setFromAxisAngle(XAX,AN.spinPitch)}
 else if(m==='air'){qT.setFromAxisAngle(UPV,P.yaw+P.spin+(P.sw&&!gear.board?PI:0));rig.quaternion.slerp(qT,1-Math.exp(-30*dt));AN.spinPitch=P.flip+P.pitch;spinner.quaternion.setFromAxisAngle(XAX,AN.spinPitch)}
 else if(m==='grind'){const r=P.grind;tv1.copy(r.dir);tv2.crossVectors(UPV,tv1).normalize();tv3.crossVectors(tv1,tv2).normalize();tm4.makeBasis(tv2,tv3,tv1);qT.setFromRotationMatrix(tm4);tq1.setFromAxisAngle(UPV,AN.slide+(P.sw?PI:0));qT.multiply(tq1);rig.quaternion.slerp(qT,1-Math.exp(-25*dt));spinner.quaternion.identity();AN.spinPitch=0}
 else if(m==='crash'){AN.nrm.copy(normalAt(P.p.x,P.p.z,tv4));groundQuat(P.yaw,AN.nrm,rig.quaternion);if(isFoot())rig.quaternion.slerp(qT.setFromAxisAngle(UPV,P.yaw),sstep(.55,.95,Tumble.up(BONES)));AN.spinPitch=0;spinner.quaternion.identity()}
 LiftScene.place()}

const fpQ=new T.Quaternion(),FPOFF=new T.Quaternion().setFromEuler(new T.Euler(-.2,PI,0,'YXZ'));let fpSnap=true;
let camShake=0,camSnap=true;const cs={yaw:0,look:new V3(),tri:new V3(),triOK:false,sl:0};
function specCam(dt){
 const p=peers.get(spec.id);
 if(!p||!p.s){const list=specList();if(list.length){spec.id=list[0];spec.snap=true;specBar()}else stopSpec();return}
 const s=p.s,hs=Math.hypot(s[3],s[5]),dir=hs>2?Math.atan2(s[3],s[5]):p.yaw;
 spec.yaw=spec.snap||spec.yaw==null?dir:spec.yaw+wrapA(dir-spec.yaw)*(1-Math.exp(-2.5*dt));
 const fx=Math.sin(spec.yaw),fz=Math.cos(spec.yaw),d=6.5+hs*.05;
 tv1.set(p.pos.x-fx*d,p.pos.y+2.6+hs*.02,p.pos.z-fz*d);
 const gy=hAt(tv1.x,tv1.z)+1;if(tv1.y<gy)tv1.y=gy;
 tv2.set(p.pos.x+fx*3,p.pos.y+1,p.pos.z+fz*3);
 if(spec.snap){cam.position.copy(tv1);spec.look.copy(tv2);spec.snap=false}
 else{cam.position.lerp(tv1,1-Math.exp(-6*dt));spec.look.lerp(tv2,1-Math.exp(-10*dt))}
 cam.lookAt(spec.look);cam.fov=damp(cam.fov,58+clamp(hs*.3,0,16),4,dt);cam.updateProjectionMatrix();partU.uScale.value=innerHeight*.5/Math.tan(cam.fov*PI/360)
}
// Camera distance from the settings menu: 0–10, 5 is the standard.
let camDist=clamp(Math.round(Number(store.get('fs3d_camdist',5))),0,10);if(!Number.isFinite(camDist))camDist=5;
const camFar=()=>camDist<5?.6+camDist*.08:1+(camDist-5)*.2;
function setCamDist(v){camDist=clamp(Math.round(v),0,10);store.set('fs3d_camdist',camDist)}
// Field of view in degrees (since 1.8.63), as seen in first person. The other cameras get wider or narrower with it, 40 is 40 there too
// while standing. Until then the camera distance did this in first person: whoever had changed it keeps their picture.
const FOV={min:40,max:80,step:2,std:62};
let camFov=Number(store.get('fs3d_fov',camMode===3?FOV.std+(camDist-5)*3:FOV.std));
function setCamFov(v){v=Number(v);camFov=clamp(Math.round((Number.isFinite(v)?v:FOV.std)/FOV.step)*FOV.step,FOV.min,FOV.max);store.set('fs3d_fov',camFov)}
setCamFov(camFov);
const fovK=()=>1+(camFov-FOV.std)*.0106;
// Getting on and off a lift is watched from the side of the station, the normal camera works on meanwhile.
function updateCam(dt){LiftScene.preCam();viewCam(dt);LiftScene.postCam(dt)}
function viewCam(dt){
 if(DBG.cam){cam.position.copy(P.p).add(DBG.cam);cam.lookAt(P.p.x,P.p.y+(DBG.ly??.75),P.p.z);cam.fov=DBG.fov||40;cam.updateProjectionMatrix();return}
 if(Welcome.cam())return;
 if(spec){specCam(dt);return}
 if(P.mode==='lift'){liftCamera(dt);return}
 const p=P.p,v=P.v,hs=Math.hypot(v.x,v.z),air=P.mode==='air'&&P.airT>.3;
 if(camMode===3){
 // Keep route guidance in travel coordinates. The eyes follow the skier's stance.
 const travel=hs>1&&!isFoot()?Math.atan2(v.x,v.z):P.yaw;
 cs.yaw=camSnap?travel:cs.yaw+wrapA(travel-cs.yaw)*(1-Math.exp(-14*dt));
 const riding=(P.mode==='ski'||P.mode==='air'||P.mode==='grind');
 const facing=riding&&!gear.board?P.yaw+(P.sw?PI:0):riding&&isSled()?P.yaw+P.steer*.05:travel;
 const slope=P.mode==='air'?Math.atan2(v.y*Math.cos(facing-travel),Math.max(12,hs)):Math.atan2(hAt(p.x+Math.sin(facing)*9,p.z+Math.cos(facing)*9)-p.y,9);
 cs.pitch=camSnap||!Number.isFinite(cs.pitch)?clamp(slope,-.93,.58):damp(cs.pitch,clamp(slope,-.93,.58),6,dt);
 cam.position.set(p.x,p.y+1.53-.23*P.tuck+(P.rise||0)-.75*(P.sink||0),p.z);const trick=P.mode==='air';
 // Compose the skier's yaw and somersault in local axes, keeping the horizon unlocked.
 const spin=trick?P.spin:0,flip=trick?P.flip:0;
 const eye=Tumble.eye();cs.roll=eye?damp(cs.roll||0,eye.roll*eye.w,9,dt):0;
 fpQ.setFromEuler(te.set(cs.pitch-.13-flip,facing+PI+spin,cs.roll-P.edge*(isSled()?.1:.055),'YXZ'));
 if(camSnap||fpSnap||trick)cam.quaternion.copy(fpQ);
 else cam.quaternion.slerp(fpQ,1-Math.exp(-19*dt));
 // Lying in the snow: the eyes are where the head is.
 if(eye){cam.position.x+=(eye.x-p.x)*eye.w*.7;cam.position.z+=(eye.z-p.z)*eye.w*.7;cam.position.y=Math.max(hAt(cam.position.x,cam.position.z)+.25,lerp(cam.position.y,eye.y,eye.w));}
 fpSnap=false;camSnap=false;cam.fov=camFov;cam.updateProjectionMatrix();return}
fpSnap=true;let ty=hs>1.5&&!isFoot()?Math.atan2(v.x,v.z):P.yaw+(P.mode==='ski'&&P.sw&&hs<1.5?0:0);
 if(camSnap)cs.yaw=ty;cs.yaw+=wrapA(ty-cs.yaw)*(1-Math.exp(-(air?1.4:P.mode==='crash'?.8:3)*dt));
 const fx=Math.sin(cs.yaw),fz=Math.cos(cs.yaw);let fov=60;const tp=tv1,la=tv2,far=camFar(),up=1+(far-1)*.7;let k=7;
 {const sb=P.mode==='air'?0:Math.max(0,(hAt(p.x-fx*6,p.z-fz*6)-hAt(p.x,p.z))/6);cs.sl=camSnap?sb:damp(cs.sl,Math.min(1.2,sb),2.5,dt)}
 if(camMode===0){const s=cs.sl,d=(5.3+hs*.06+(air?1.2:0))/(1+s*1.1)*far,hh=(1.9+hs*.02+(air?.9:0)+.78*(1-sstep(1,11,hs)))*up+s*d*.8;tp.set(p.x-fx*d,p.y+hh,p.z-fz*d);la.set(p.x+fx*3.5,p.y+.95-s*1.4,p.z+fz*3.5);fov=60+clamp(hs*.42,0,22)-s*8}
 else if(camMode===1){const s=cs.sl,d=(3.1+hs*.03)/(1+s*1.1)*far;tp.set(p.x-fx*d+fz*.7,p.y+.95*up+s*d*.85,p.z-fz*d-fx*.7);la.set(p.x+fx*2,p.y+.85-s*.9,p.z+fz*2);fov=66+clamp(hs*.4,0,22)-s*8;k=10}
 else if(camMode===2){const d=cs.tri.distanceTo(p),beh=(p.x-cs.tri.x)*fx+(p.z-cs.tri.z)*fz;if(!cs.triOK||d>70||beh>26){const sd=rnd()<.5?1:-1,ah=30+hs*1.1;let x=p.x+fx*ah+fz*sd*(8+rnd()*6),z=p.z+fz*ah-fx*sd*(8+rnd()*6);cs.tri.set(x,hAt(x,z)+1.4+rnd()*3,z);cs.triOK=true}
  tp.copy(cs.tri);la.set(p.x,p.y+.9,p.z);fov=clamp(2*Math.atan(3.6/Math.max(1,d))*180/PI,12,55);k=1e3}
 else{tp.set(0,.105,.1).applyMatrix4(SK.head.matrixWorld);SK.head.getWorldQuaternion(fpQ).multiply(FPOFF);la.set(tp.x+fx*10,tp.y-1.6,tp.z+fz*10);fov=80;k=70}
 if(camSnap){cam.position.copy(tp);cs.look.copy(la);camSnap=false}else{cam.position.lerp(tp,1-Math.exp(-k*dt));cs.look.lerp(la,1-Math.exp(-(camMode===3?40:12)*dt))}
 const gy=hAt(cam.position.x,cam.position.z)+(camMode===3?.2:.7);if(cam.position.y<gy)cam.position.y=gy;
 const sh=camShake+(P.mode==='ski'&&!isFoot()?P.road*Math.min(.05,hs*.0045):0)+(P.mode==='ski'?Math.max(0,hs-16)*.002+P.deep*hs*.0007+(P.stone||0)*Math.min(.06,hs*.006):0);camShake*=Math.exp(-5*dt);
 if(camMode===3){if(fpSnap){cam.quaternion.copy(fpQ);fpSnap=false}else cam.quaternion.slerp(fpQ,1-Math.exp(-(P.mode==='crash'?5:17)*dt))}else{cam.lookAt(cs.look);fpSnap=true}if(sh>0&&camMode!==2){cam.rotateX((noise(time*23,1)*sh)*.12);cam.rotateY(noise(time*19,7)*sh*.12)}
 cam.fov=damp(cam.fov,camMode===2?clamp(fov*.87,20,66):Math.max(FOV.min,clamp(fov*.87,20,66)*fovK()),camMode===2?20:4,dt);cam.updateProjectionMatrix();partU.uScale.value=innerHeight*.5/Math.tan(cam.fov*PI/360)}

