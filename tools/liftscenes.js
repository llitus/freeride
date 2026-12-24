// Ein- und Aussteigen an jedem Lift (js/liftscene.js): TEST_SCRIPT=tools/liftscenes.js node tools/game-test.cjs, fürs Zirbental mit MAP=zirbental.
// Fährt an jeder Linie an den Einstieg, mit wechselnder Ausrüstung (GEAR=0 bis 3 legt eine fest), und prüft den ganzen Weg bis oben.
{
 enterAs('Tester');waiting=paused=naming=false;const DT=1/60,kit=process.env.GEAR,lines=liftLines().filter(L=>!L.curve&&!L.isLand&&Stations.boards.some(b=>b.L===L)),fails=[];let n=0;
 const chest=()=>{BONES[0].parent.updateWorldMatrix(true,false);BONES[BI.che].updateWorldMatrix(false,false);return new V3().setFromMatrixPosition(BONES[BI.che].matrixWorld)};
 for(const [i,L] of lines.entries()){
  const g=kit?+kit:i%4,b=Stations.boards.find(q=>q.L===L),bad=m=>{const t=L.name+(L.down===L?' down':'')+' '+SPORTS[g]+': '+m;if(!fails.includes(t))fails.push(t)};
  applyGear({...gear,board:g});teleport(b.x+b.ux*3+b.vx*9,b.z+b.uz*3+b.vz*9,Math.atan2(-b.vx,-b.vz));waiting=false;P.v.set(-b.vx*4,0,-b.vz*4);
  let on=0,off=0,last=null,move=null,t=0,led=0,shut=null;K.KeyW=true;
  for(;t<200;t+=DT){
   const was=P.mode;K.Space=P.mode==='lift'&&P.liftS>40;simulate(DT);time+=DT;updateChairs(LiftClock.frame(DT));placeRig(DT);poseSkier(DT);
   if(was!=='lift'&&P.mode==='lift')on++;if(was==='lift'&&P.mode!=='lift'){off++;K.KeyW=false}
   if(LiftScene.led)led+=DT;else if(off)break;if(P.mode==='crash'||on>1)break;
   const near=LiftScene.led||P.mode==='lift'&&(P.liftS<16||!P.lift.curve&&P.lift.len-P.liftS<30)&&LiftClock.boost<1.3,c=chest();
   if(!(c.x+c.y+c.z<1e9)){bad('no place');break}
   // Nobody jumps: from one picture to the next the speed changes by a few metres per second at most.
   if(near&&last){const m=c.clone().sub(last);if(move&&m.distanceTo(move)/DT>7)bad('jump of '+(m.distanceTo(move)/DT).toFixed(1)+' m/s at '+(P.mode==='lift'?P.liftS.toFixed(1):LiftScene.own?.phase));move=m}else move=null;last=c;
   if(LiftScene.led&&solidNear(P.p.x,P.p.z,.2))bad('walks into something '+LiftScene.own.phase);
   if(P.mode==='lift'){const r=LiftScene.info(),v=r.kind==='chair'?r.bar:r.kind==='cabin'?1-r.doors:null,e=P.lift.isLand?0:P.lift.len-P.liftS;if(v!=null){if(was!=='lift'&&v>.02)bad('closed while getting on');if(P.liftS>45&&e>45&&!P.lift.curve&&P.lift.down!==P.lift){shut=Math.min(shut??1,v)}}}
  }
  K.KeyW=K.Space=false;n++;
  if(on!==1||off!==1||P.mode!=='ski'||LiftScene.led)bad('does not arrive ('+on+' '+off+' '+P.mode+')');else{
   if(shut!=null&&shut<.99)bad('open during the ride');if(led<2||led>16)bad('scene of '+led.toFixed(1)+' s');
   if(!(L.down===L&&L.thru)){const e=liftExit(L.down===L?L.land||L:L),d=Math.hypot(P.p.x-e.x,P.p.z-e.z);if(d>1)bad(d.toFixed(1)+' m from the exit')}
   vkey('KeyW',true);const x=P.p.x,z=P.p.z;for(let k=0;k<120&&P.mode!=='lift';k++)simulate(DT);vkey('KeyW',false);if(Math.hypot(P.p.x-x,P.p.z-z)<1.5)bad('stuck at the top')
  }
 }
 if(fails.length)throw Error('FAILED '+fails.length+'\n'+fails.join('\n'));
 console.log('PASS '+n+' lines: on and off without a jump, bars and doors closed on the way')
}
