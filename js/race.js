// Freeride Summit · Game flow: modes, starting, racing and finishing
const order=PISTES.map((p,i)=>i);
const modes=[
 ['Abfahrt','Fahr auf Bestzeit. Gelbe Tore geben extra Schub.'],
 ['Slalom','Wechsle zwischen roten und blauen Toren. Pro verpasstem Tor gibt es 3 Strafsekunden.'],
 ['Trick-Session','Sammle bis ins Ziel Punkte mit Sprüngen, Grabs und Rails. Saubere Landungen halten die Combo.'],
 ['Lawinenflucht','Bleib vor der Schneewolke! Gelbe Tore geben Schub. Bei 0 m Vorsprung ist Schluss.'],
 ['Freies Fahren','M öffnet die Karte. Fahr durch ein Starttor zur Zeitmessung oder erkunde den Berg auf eigene Faust.']
];
let sel=0,mode=store.get("preferredMode",4),race=null,done=false,pin=0;
const current=()=>PISTES[order[sel]],keyOf=()=>current().key+'_'+mode,records=store.get('alpine_records',{}),valueOfRun=v=>mode===2?v.toLocaleString('de-DE')+' Pkt.':fmtT(v);
function clearRace(){
 if(race){const disposed=new Set();race.group.traverse(o=>{for(const v of [o.geometry,o.material])if(v&&!disposed.has(v)){v.dispose();disposed.add(v)}});scene.remove(race.group)}
 race=null;$('timer').style.display='none'
}
let waiting=true;
const STANDBAR='M Karte · G Modus · I Ausrüstung · T Chat · H Hilfe';
function stand(name){hill.active=false;
 releaseAll();launch(0);waiting=true;P.idleT=1;P.v.set(0,0,0);
 $('trail').textContent=(name||current().name)+'  ·  '+modes[mode][0];
 $('ready').style.display='flex';
 $('racebar').textContent=STANDBAR
}
function depart(){
 if(naming||!waiting||picker||paused||wardrobe||mapOn()||done||$('help').classList.contains('on'))return;
 waiting=false;$('ready').style.display='none';
 launch(race?13:11);if(!race)freeBar();if(current().k===20)toast('Gerade anfahren · Leertaste an der Kante lösen · K 120')
}

function freeBar(){$('racebar').textContent='M Karte · T Chat · Z Spieler · H Hilfe'}
function go(){releaseAll();
 clearRace();done=false;paused=false;started=true;document.body.classList.add('playing');
 $('finish').style.display=$('pause').style.display='none';$('help').classList.remove('on');$('bp').classList.remove('on');buildOpen=false;
 const p=current(),a=pisteAt(p,9);teleport(a.x,a.z,Math.atan2(a.dx,a.dz));
 Object.assign(P,{combo:0,comboT:0,steer:0,edge:0,skidT:0,brake:0,tuck:0,lastAir:0,pushT:0});
 stand();
 trickT=toastT=0;hudT=0;camShake=0;cs.triOK=false;
 $('racebar').style.display='block';if(mode===4)return;if(isSled()){toast('Rennen nur mit Ski oder Snowboard');return}
 const group=new T.Group();scene.add(group);
 race={id:Symbol(),p,group,s:9,t:0,next:0,hit:0,marks:[],base:P.score,idx:3,miss:0,peak:0,lead:64};
 const r=race;
 const peg=new T.CylinderGeometry(.105,.14,3.4,7),flag=new T.BoxGeometry(1.25,.85,.09);
 const mats=[0xff344c,0x1589ff,0xffb300].map(color=>new T.MeshBasicMaterial({color,toneMapped:false}));
 const step=mode===1?55:118;
 for(let s=mode===1?59:78,i=0;s<p.L-55;s+=step,i++){
  if(p.k===20&&s<390)continue;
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
 $('tBest').textContent=mode===1?r.hit+' / '+r.marks.length+' Tore   ·   +'+r.miss*3+' s':mode===3?'Vorsprung  ·  '+fmtT(r.t):mode===2?'Trickpunkte  ·  '+fmtT(r.t):r.hit+'× Turbo  ·  '+Math.round(r.peak)+' km/h';
 if(r.offLine){$('racebar').textContent='Spiralgrat verlassen · X zurück zur letzten Linie (+2 s)';return}
 const mark=r.marks[r.next],a=mark?mark.a:pisteAt(r.p,finS(r.p)),o=mark?mark.off:0,dx=a.x-a.dz*o-P.p.x,dz=a.z+a.dx*o-P.p.z;
 const ahead=(mark?mark.s:finS(r.p))-r.s;
 const target=ahead>48?pisteAt(r.p,r.s+36):null;
 const angle=wrapA((target?Math.atan2(target.x-P.p.x,target.z-P.p.z):Math.atan2(dx,dz))-(waiting?P.yaw:cs.yaw));
 $('racebar').textContent=(Math.abs(angle)>1.8?(angle>0?'↶ Umkehren':'↷ Umkehren'):angle>.1?'◀ Links':angle<-.1?'Rechts ▶':'▲ Geradeaus')+'　'+Math.round(target?ahead:Math.hypot(dx,dz))+' m bis '+(mark?'zum Tor':'ins Ziel')+'　'
}
function finishRun(lost){
 const r=race,pts=P.score-r.base,score=mode===2?pts:r.t+r.miss*3,key=keyOf(),best=records[key],win=!lost&&!isSled()&&(best==null||(mode===2?score>best:score<best));
 if(win){records[key]=score;store.set('alpine_records',records)}
 $('resultLabel').textContent=r.p.name+'  /  '+modes[mode][0];
 $('result').textContent=lost?'Eingeholt!':valueOfRun(score);
 $('breakdown').textContent=(lost?Math.round(r.s)+' m geschafft':win?'Neuer Rekord!':'Rekord  '+valueOfRun(best))+'  ·  '+(mode===1?r.hit+' Tore, '+r.miss*3+' s Strafe':mode===3&&!lost?Math.round(r.lead)+' m Vorsprung':Math.round(r.peak)+' km/h Spitze');
 $('finish').style.display='flex';done=paused=true;if(!lost)sfx.chime(5);
 lbShow($('lbBox'),key,'Weltweit · '+r.p.name+' · '+LB_MODES[mode],lost?null:score)
}
function raceStep(dt){
 const r=race,p=r.p,x=P.p.x,z=P.p.z;r.t+=dt;
 if(p.k===6&&P.mode==='ski'&&P.v.length()>17){
  const near=COLB.get(ckey(Math.floor(x/CBS),Math.floor(z/CBS)));
  if(near)for(const o of near){
   const gap=Math.hypot(x-o.x,z-o.z)-o.r-.3;
   if(gap>.05&&gap<1.1&&o.lastRun!==r.id&&P.v.x*(x-o.x)+P.v.z*(z-o.z)>0){
    o.lastRun=r.id;scoreTrick('Haarscharf!',125,'Knapp am Baum vorbei');P.v.multiplyScalar(1.055)
   }
  }
 }r.peak=Math.max(r.peak,P.v.length()*3.6);
 let d=Infinity,idx=0;
 for(let i=0;i<=p.n;i++){const dd=(x-p.X[i])**2+(z-p.Z[i])**2;if(dd<d){d=dd;idx=i}}
 const progress=idx*p.ds+(x-p.X[idx])*p.DX[idx]+(z-p.Z[idx])*p.DZ[idx];
 r.offLine=p.k===15&&(d>(p.w+12)**2||Math.abs(progress-r.s)>55);
 if(!r.offLine){r.idx=idx;r.s=progress}
 while(r.next<r.marks.length&&r.s>=r.marks[r.next].s){
  const m=r.marks[r.next++],a=m.a,lat=(z-a.z)*a.dx-(x-a.x)*a.dz-m.off;m.g.visible=false;
  if(Math.abs(lat)<=m.w&&P.mode!=='crash'){
   r.hit++;sfx.chime(2);
   if(mode!==1){const v=P.v.length();if(v>1)P.v.setLength(Math.min(v+4.6,Math.max(v,36)));toast('⚡ TURBO')}
   else toast('Tor '+r.hit+'  ✓')
  }else if(mode===1){r.miss++;toast('Tor verpasst  +3 s')}
 }
 if(mode===3){
  const front=-55+r.t*(p.k===4?12:p.k===3?16:p.high?25:21);r.lead=r.s-front;
  const a=pisteAt(p,front);r.cloud.visible=front>=0;r.cloud.position.set(a.x,hAt(a.x,a.z),a.z);r.cloud.rotation.y=Math.atan2(a.dx,a.dz);
  if(r.lead<45)burst(5,r.cloud.position,P.v,12,6);
  if(r.lead<=0){finishRun(true);return}
 }
 const end=pisteAt(p,finS(p)),along=(x-end.x)*end.dx+(z-end.z)*end.dz,lat=Math.abs((z-end.z)*end.dx-(x-end.x)*end.dz);
 if(!r.offLine&&along>=0&&along<15&&lat<=p.w+2&&r.s>p.L-40&&P.mode!=='crash'){finishRun(false);return}
 raceHUD()
}
function unlock(){if(!AC.ctx)audioInit();if(AC.ctx&&AC.ctx.state==='suspended')AC.ctx.resume()}
addEventListener('keydown',unlock,{once:true});

// Leave the finish screen without a restart: free riding from where the run ended (map, mode and gear work from here too).
function leaveFinish(){if(!done)return;clearRace();$('finish').style.display='none';done=false;mode=4;resumePlay();stand(zoneInfo()?.name||'Freies Gelände')}
