// Freeride · Time of day and audio
const TOD=[
 {name:'Bluebird day',el:29,az:-51,sun:'#fff0d6',si:2.24,top:'#255ea4',hor:'#c4ddf7',hs:'#b6d6ff',hg:'#c1d5f3',hi:.79,exp:.83,fog:.000255,night:0,win:.12,lamp:0},
 {name:'Golden Hour',el:11,az:-96,sun:'#ffc792',si:2.29,top:'#426999',hor:'#ffcb9d',hs:'#a9c5ed',hg:'#f7ddcf',hi:.72,exp:.95,fog:.000242,night:.15,win:1.55,lamp:0},
 {name:'Moonlit night',el:40,az:30,sun:'#a6bfff',si:.55,top:'#030914',hor:'#15254a',hs:'#2b3e68',hg:'#47577a',hi:.38,exp:1.35,fog:.00032,night:1,win:3.2,lamp:1.8}];
const sunDir=new V3();
function applyTOD(){const d=TOD[tod],e=d.el*PI/180,a=d.az*PI/180;sunDir.set(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a));
 rimLight.color.copy(lin(d.sun)).lerp(new T.Color(1,1,1),.42);rimLight.intensity=d.night>.5?.5:2.15;nearHemi.intensity=d.night>.5?.5:1.08;sun.color.copy(lin(d.sun));sun.intensity=d.si*(snowing?.2:1);hemi.color.copy(lin(d.hs));hemi.groundColor.copy(lin(d.hg));hemi.intensity=d.hi*(snowing?d.night>.5?1.1:.8:1);
 const hor=lin(d.hor),top=lin(d.top);if(snowing){top.lerp(hor,.6);
  // A grey, heavy sky: the white flakes stand out against it.
  if(d.night<.5){const grey=new T.Color(.36,.41,.48);hor.lerp(grey,.62);top.lerp(grey,.7)}}
 snowU.uCol.value.copy(lin(d.night>.5?'#c3cfeb':'#ffffff'));
 skyU.top.value.copy(top);skyU.hor.value.copy(hor);skyU.sunDir.value.copy(sunDir);skyU.sunCol.value.copy(lin(d.sun));skyU.night.value=d.night;// A warm solar horizon and cooler distant terrain share the same daylight.
 scene.fog.color.copy(hor).lerp(lin('#adcaec'),d.night===.15?.16:d.night===0?.12:0);scene.fog.density=d.fog*(snowing?3.2:1);
 renderer.toneMappingExposure=d.exp;stars.visible=d.night>.5&&!snowing;WINMAT.emissiveIntensity=d.win;SK.lamp.intensity=d.lamp;SPARK.value=d.night?.4:1;// Flying snow gets the light of the snow below it: sun and sky on the bright side, only the sky on the other.
 partU.uCol.value.setRGB(.94,.96,1);partU.uShade.value.copy(hemi.color).multiplyScalar(hemi.intensity*1.05);partU.uLit.value.copy(sun.color).multiplyScalar(sun.intensity*.5).add(partU.uShade.value)}

const AC={ctx:null,on:store.get('fs3d_snd',true)};const sfx={pop(){},land(){},chime(){},grind(){}};
function audioInit(){if(AC.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext,ctx=new C();AC.ctx=ctx;const len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);let b=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;d[i]=w*.5+b*3}AC.noise=buf;
 const master=ctx.createGain();master.gain.value=volGain();master.connect(ctx.destination);AC.master=master;
 const mk=(type,f,q)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ctx.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(master);s.start(0,Math.random()*1.9);return{f:fl,g}};
 AC.wind=mk('lowpass',400,.6);AC.carve=mk('bandpass',2400,.9);AC.pow=mk('lowpass',700,.5);AC.grind=mk('bandpass',3600,7);AC.road=mk('bandpass',2900,.8);AC.rumble=mk('lowpass',170,.8);
 sfx.land=v=>{const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(38,t+.25);g.gain.setValueAtTime(Math.min(.9,.08+v*.05),t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g);g.connect(master);o.start(t);o.stop(t+.4);
  const s=ctx.createBufferSource();s.buffer=buf;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=900;const g2=ctx.createGain();g2.gain.setValueAtTime(Math.min(.8,.05+v*.04),t);g2.gain.exponentialRampToValueAtTime(.001,t+.3);s.connect(f);f.connect(g2);g2.connect(master);s.start(t,Math.random());s.stop(t+.35)};
 sfx.pop=()=>{const t=ctx.currentTime,s=ctx.createBufferSource();s.buffer=buf;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;const g=ctx.createGain();g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random());s.stop(t+.2)};
 sfx.chime=c=>{const t=ctx.currentTime;[0,4,7].forEach((st,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=523*Math.pow(2,(st+Math.min(c,8))/12);g.gain.setValueAtTime(0,t+i*.06);g.gain.linearRampToValueAtTime(.12,t+i*.06+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.06+.35);o.connect(g);g.connect(master);o.start(t+i*.06);o.stop(t+i*.06+.4)})};
 sfx.grind=on=>{AC.grindOn=on}}catch(e){AC.ctx=null}}
function audioUpdate(){const c=AC.ctx;if(!c)return;Apres.audio();const t=c.currentTime,sp=P.v.length(),gnd=P.mode==='ski',pw=1-P.snowG,on=started&&!Lodge.inside()&&!picker&&!paused&&!wardrobe&&!mapOn()&&P.mode!=='lift';
 AC.wind.g.gain.setTargetAtTime(on?Math.min(.5,sp*sp*.0007+(P.mode==='air'?.05:0)):(P.mode==='lift'?.05:0),t,.15);AC.wind.f.frequency.setTargetAtTime(300+sp*30,t,.2);
 AC.carve.g.gain.setTargetAtTime(on&&gnd?Math.min(.45,sp*.012*(.4+Math.abs(AN.phi)+P.skid*1.6+P.brake))*(1-pw*.7)*(1-.85*P.road):0,t,.06);AC.carve.f.frequency.setTargetAtTime(1600+sp*45+P.skid*900,t,.1);
 AC.pow.g.gain.setTargetAtTime(on&&gnd?Math.min(.5,sp*.03*pw):0,t,.1);AC.grind.g.gain.setTargetAtTime(on&&P.mode==='grind'?.18:0,t,.04);
 // Asphalt: a dry, gritty scrape over a low rumble; louder with speed, sharper when the skis stand sideways.
 const rd=on&&gnd&&!isFoot()&&sp>.4?P.road*Math.min(1,sp/13):0,grit=.75+.35*noise(time*17,3)+.2*noise(time*41,9);
 AC.road.g.gain.setTargetAtTime(rd*(.2+.16*P.skid+.1*P.brake)*grit*(isSled()?.7:1),t,.03);AC.road.f.frequency.setTargetAtTime((isSled()?1500:2300)+sp*42+P.skid*700,t,.08);
 AC.rumble.g.gain.setTargetAtTime(rd*.34,t,.06);AC.rumble.f.frequency.setTargetAtTime(120+sp*6,t,.1)}

