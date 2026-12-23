// Freeride · Game flow: modes, starting, racing and finishing
const order=PISTES.map((p,i)=>i);
const modes=[
 ['Downhill','Race for the best time. Yellow gates give an extra boost.'],
 ['Slalom','Alternate between red and blue gates. Every missed gate costs 3 penalty seconds.'],
 ['Trick session','Score points with jumps, grabs and rails all the way to the finish. Clean landings keep the combo.'],
 ['Avalanche escape','Stay ahead of the snow cloud! Yellow gates give a boost. At 0 m lead it is over.'],
 ['Free ride','M opens the map. Ride through a start gate for timing or explore the mountain your own way.']
];
let sel=0,mode=store.get("preferredMode",4),race=null,done=false,pin=0;
const current=()=>PISTES[order[sel]],keyOf=()=>current().key+'_'+mode,records=scoresFor('alpine_records'),valueOfRun=v=>mode===2?v.toLocaleString('en-US')+' pts':fmtT(v);
function clearRace(){
 if(race){const disposed=new Set();race.group.traverse(o=>{for(const v of [o.geometry,o.material])if(v&&!disposed.has(v)){v.dispose();disposed.add(v)}});scene.remove(race.group)}
 race=null;$('timer').style.display='none'
}
let waiting=true;
const STANDBAR='M map · G mode · I gear · N settings · 0 Après-Ski · H help';
const barText=()=>touchOn?'':STANDBAR; // key hints; an empty bar hides (touch.css)
function stand(name){hill.active=false;
 releaseAll();launch(0);waiting=true;P.idleT=1;P.v.set(0,0,0);
 $('trail').textContent=(name||current().name)+'  ·  '+modes[mode][0];
 $('ready').style.display='flex';
 $('racebar').textContent=barText()
}
function depart(){
 if(naming||!waiting||picker||paused||wardrobe||mapOn()||done||$('help').classList.contains('on'))return;
 waiting=false;$('ready').style.display='none';
 launch(isFoot()?0:race?13:11);if(!race)freeBar();if(current().jump)toast('Ride in straight · '+(touchOn?'let go of JUMP':'release Space')+' at the lip · K 120')
}

function freeBar(){$('racebar').textContent=OFFLINE||touchOn?barText():'M map · T chat · Z riders · H help'}
function go(){releaseAll();
 clearRace();done=false;paused=false;started=true;document.body.classList.add('playing');
 $('finish').style.display=$('pause').style.display='none';$('help').classList.remove('on');$('bp').classList.remove('on');buildOpen=false;
 const p=current(),a=pisteAt(p,startS(p));teleport(a.x,a.z,Math.atan2(a.dx,a.dz));
 Object.assign(P,{combo:0,comboT:0,steer:0,edge:0,skidT:0,brake:0,tuck:0,lastAir:0,pushT:0});
 stand();
 trickT=toastT=0;hudT=0;camShake=0;cs.triOK=false;
 $('racebar').style.display='block';if(mode===4)return;if(noTimes()){toast('Races only on ski or snowboard');return}
 const group=new T.Group();scene.add(group);
 race={id:Symbol(),p,group,s:startS(p),t:0,next:0,hit:0,marks:[],base:P.score,idx:3,miss:0,peak:0,lead:64};
 const r=race;
 const peg=new T.CylinderGeometry(.105,.14,3.4,7),flag=new T.BoxGeometry(1.25,.85,.09);
 const mats=[0xff344c,0x1589ff,0xffb300].map(color=>new T.MeshBasicMaterial({color,toneMapped:false}));
 const step=mode===1?55:118;
 for(let s=Math.max(startS(p)+(mode===1?50:69),(p._start||0)+12),i=0;s<Math.min(finS(p)-29,p.L-20);s+=step,i++){
  if(s<p.jump)continue;
  const a=pisteAt(p,s),side=i%2?1:-1,off=mode===1?side*Math.min(6.5,p.w*.41):0,w=mode===1?3.9:5.5;
  const g=new T.Group(),mat=mats[mode===1?i%2:2];
  for(const sign of [-1,1]){
   const x=a.x-a.dz*(off+w*sign),z=a.z+a.dx*(off+w*sign),y=hAt(x,z);
   const post=new T.Mesh(peg,mat),f=new T.Mesh(flag,mat);post.position.set(x,y+1.55,z);f.position.set(x+a.dz*.56*sign,y+2.59,z-a.dx*.56*sign);f.rotation.y=Math.atan2(a.dx,a.dz);g.add(post,f)
  }
  group.add(g);r.marks.push({s,a,off,w,g})
 }
 if(mode===3){
  const cloud=new T.Group(),geo=new T.IcosahedronGeometry(1,1),mat=new T.MeshLambertMaterial({color:0xe0f4ff});
  for(let i=0;i<18;i++){const b=new T.Mesh(geo,mat);b.position.set((i-9)*3,1+Math.sin(i)*2,-i%3*2);b.scale.setScalar(4+i%5);cloud.add(b)}
  group.add(cloud);r.cloud=cloud;cloud.visible=false
 }
 $('timer').style.display='block';$('tName').textContent=p.name+'  /  '+modes[mode][0];raceHUD()
}
function raceHUD(){
 const r=race;
 $('tTime').textContent=mode===2?valueOfRun(P.score-r.base):mode===3?Math.ceil(r.lead)+' m':fmtT(r.t+r.miss*3);
 $('tBest').textContent=mode===1?r.hit+' / '+r.marks.length+' gates   ·   +'+r.miss*3+' s':mode===3?'Lead  ·  '+fmtT(r.t):mode===2?'Trick points  ·  '+fmtT(r.t):r.hit+'× Turbo  ·  '+Math.round(r.peak)+' km/h';
 if(r.offLine){$('racebar').textContent='Left the Spiralgrat · '+(touchOn?'BACK TO RUN (+2 s)':'X back to the last line (+2 s)');return}
 const mark=r.marks[r.next],a=mark?mark.a:r.p._aim||pisteAt(r.p,finS(r.p)),o=mark?mark.off:0,dx=a.x-(a.dz||0)*o-P.p.x,dz=a.z+(a.dx||0)*o-P.p.z;
 const ahead=(mark?mark.s:finS(r.p))-r.s;
 const target=ahead>48?pisteAt(r.p,r.s+36):null;
 const angle=wrapA((target?Math.atan2(target.x-P.p.x,target.z-P.p.z):Math.atan2(dx,dz))-(waiting?P.yaw:cs.yaw));
 $('racebar').textContent=(Math.abs(angle)>1.8?(angle>0?'↶ Turn around':'↷ Turn around'):angle>.1?'◀ Left':angle<-.1?'Right ▶':'▲ Straight on')+'　'+Math.round(target?ahead:Math.hypot(dx,dz))+' m to '+(mark?'the gate':'the finish')+'　'
}
function finishRun(lost){
 const r=race,pts=P.score-r.base,score=mode===2?pts:r.t+r.miss*3,key=keyOf(),best=records[key],win=!lost&&!noTimes()&&(best==null||(mode===2?score>best:score<best));
 if(win){records[key]=score;store.set('alpine_records',records)}
 $('resultLabel').textContent=r.p.name+'  /  '+modes[mode][0];
 $('result').textContent=lost?'Caught!':valueOfRun(score);
 $('breakdown').textContent=(lost?Math.round(r.s)+' m made':win?'New record!':'Record  '+valueOfRun(best))+'  ·  '+(mode===1?r.hit+' gates, '+r.miss*3+' s penalty':mode===3&&!lost?Math.round(r.lead)+' m lead':Math.round(r.peak)+' km/h top speed');
 $('finish').style.display='flex';done=paused=true;if(!lost)sfx.chime(5);
 lbShow($('lbBox'),key,'Worldwide · '+r.p.name+' · '+LB_MODES[mode],lost?null:score)
}
function raceStep(dt){
 const r=race,p=r.p,x=P.p.x,z=P.p.z;r.t+=dt;
 if((ZT?p.woods:p.k===6)&&P.mode==='ski'&&P.v.length()>17){
  const near=COLB.get(ckey(Math.floor(x/CBS),Math.floor(z/CBS)));
  if(near)for(const o of near){
   const gap=colDist(o,x,z)[0]-.3;
   if(gap>.05&&gap<1.1&&o.lastRun!==r.id&&P.v.x*(x-o.x)+P.v.z*(z-o.z)>0){
    o.lastRun=r.id;scoreTrick('Close call!',125,'Just missed the tree');P.v.multiplyScalar(1.055)
   }
  }
 }r.peak=Math.max(r.peak,P.v.length()*3.6);
 let d=Infinity,idx=0;
 for(let i=0;i<=p.n;i++){const dd=(x-p.X[i])**2+(z-p.Z[i])**2;if(dd<d){d=dd;idx=i}}
 const progress=sOfI(p,idx)+(x-p.X[idx])*p.DX[idx]+(z-p.Z[idx])*p.DZ[idx];
 r.offLine=!ZT&&p.k===15&&(d>(p.w+12)**2||Math.abs(progress-r.s)>55);
 if(!r.offLine){r.idx=idx;r.s=progress}
 while(r.next<r.marks.length&&r.s>=r.marks[r.next].s){
  const m=r.marks[r.next++],a=m.a,lat=(z-a.z)*a.dx-(x-a.x)*a.dz-m.off;m.g.visible=false;
  if(Math.abs(lat)<=m.w&&P.mode!=='crash'){
   r.hit++;sfx.chime(2);
   if(mode!==1){const v=P.v.length();if(v>1)P.v.setLength(Math.min(v+4.6,Math.max(v,36)));toast('⚡ TURBO')}
   else toast('Gate '+r.hit+'  ✓')
  }else if(mode===1){r.miss++;toast('Gate missed  +3 s')}
 }
 if(mode===3){
  const front=-55+r.t*(p.pace||(p.high&&!ZT?25:21));r.lead=r.s-front;
  const a=pisteAt(p,front);r.cloud.visible=front>=0;r.cloud.position.set(a.x,hAt(a.x,a.z),a.z);r.cloud.rotation.y=Math.atan2(a.dx,a.dz);
  if(r.lead<45)burst(5,r.cloud.position,P.v,12,6);
  if(r.lead<=0){finishRun(true);return}
 }
 const end=p._goal||pisteAt(p,finS(p)),along=(x-end.x)*end.dx+(z-end.z)*end.dz,lat=Math.abs((z-end.z)*end.dx-(x-end.x)*end.dz);
 if(!r.offLine&&along>=0&&along<15&&lat<=(p._goal?p._goal.w:p.w+2)&&r.s>finS(p)-(p._goal?60:15)&&P.mode!=='crash'){finishRun(false);return}
 raceHUD()
}
function unlock(){if(!AC.ctx)audioInit();if(AC.ctx&&AC.ctx.state==='suspended')AC.ctx.resume()}
addEventListener('keydown',unlock,{once:true});

// Leave the finish screen without a restart: free riding from where the run ended (map, mode and gear work from here too).
function leaveFinish(){if(!done)return;clearRace();$('finish').style.display='none';done=false;mode=4;resumePlay();stand(zoneInfo()?.name||'Open terrain')}
