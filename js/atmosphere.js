// Freeride · Time of day and audio
const TOD=[
 {name:'Bluebird day',el:29,az:-51,sun:'#fff0d6',si:2.24,top:'#255ea4',hor:'#c4ddf7',hs:'#b6d6ff',hg:'#c1d5f3',hi:.79,exp:.83,fog:.000255,night:0,win:.12,lamp:0},
 {name:'Golden Hour',el:11,az:-96,sun:'#ffc792',si:2.29,top:'#426999',hor:'#ffcb9d',hs:'#a9c5ed',hg:'#f7ddcf',hi:.72,exp:.95,fog:.000242,night:.15,win:1.55,lamp:0},
 {name:'Moonlit night',el:40,az:30,sun:'#a6bfff',si:.55,top:'#030914',hor:'#15254a',hs:'#2b3e68',hg:'#47577a',hi:.38,exp:1.35,fog:.00032,night:1,win:3.2,lamp:1.8},
 {name:'Sunset',el:4.2,az:-104,sun:'#ff9c58',si:2.1,top:'#3c4f8e',hor:'#ffa983',hs:'#a3abe0',hg:'#e8bdb8',hi:.66,exp:.98,fog:.00025,night:.3,win:2.3,lamp:.5}];
// The order in the settings. New times of day go to the end of TOD, because the admin page sends their number.
const TODORDER=[0,1,3,2];
const sunDir=new V3();
// Weather (since 1.8.13). weather is the choice, WX how much of it is there right now: it rolls in and leaves slowly.
const WEATHERS=['Clear','Snowfall','Snowstorm','Valley fog'],WX={snow:0,storm:0,mist:0,gust:1,top:168,fog:0,veil:.5,rise:13};let weather=0;
function setWeather(n){weather=clamp(n|0,0,WEATHERS.length-1);snowing=weather===1||weather===2;applyTOD()}
function applyTOD(){const d=TOD[tod],e=d.el*PI/180,a=d.az*PI/180,w=WX.snow,st=WX.storm,dark=d.night>.5;sunDir.set(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a));
 rimLight.color.copy(lin(d.sun)).lerp(new T.Color(1,1,1),.42);rimLight.intensity=(dark?.5:2.15)*lerp(1,.5,w);nearHemi.intensity=dark?.5:1.08;
 sun.color.copy(lin(d.sun));sun.intensity=d.si*lerp(1,.2,w)*lerp(1,.35,st);hemi.color.copy(lin(d.hs));hemi.groundColor.copy(lin(d.hg));hemi.intensity=d.hi*lerp(1,dark?1.1:.8,w)*lerp(1,1.12,st);
 const hor=lin(d.hor),top=lin(d.top);top.lerp(hor,.6*w);
 // A grey, heavy sky: the white flakes stand out against it.
 if(!dark){const grey=new T.Color(.36,.41,.48);hor.lerp(grey,.62*w);top.lerp(grey,.7*w)}
 snowU.uCol.value.copy(lin(dark?'#c3cfeb':'#ffffff'));
 skyU.top.value.copy(top);skyU.hor.value.copy(hor);skyU.sunDir.value.copy(sunDir);skyU.sunCol.value.copy(lin(d.sun));skyU.night.value=d.night;
 skyU.cover.value=lerp(dark?.36:d.night?.48:.42,1,w);WX.veil=lerp(.5,1,w);WX.rise=lerp(lerp(13,5,w),.35,st);skyU.veil.value.set(WX.veil,WX.rise);
 // A warm solar horizon and cooler distant terrain share the same daylight.
 scene.fog.color.copy(hor).lerp(lin('#adcaec'),dark?0:d.night?.16:.12);WX.fog=d.fog*lerp(1,3.2,w)*lerp(1,6.5,st);scene.fog.density=WX.fog;
 renderer.toneMappingExposure=d.exp;WINMAT.emissiveIntensity=d.win;SK.lamp.intensity=d.lamp;SPARK.value=(d.night?.4:1)*(1-.6*w);
 // Flying snow gets the light of the snow below it: sun and sky on the bright side, only the sky on the other.
 partU.uCol.value.setRGB(.94,.96,1);partU.uShade.value.copy(hemi.color).multiplyScalar(hemi.intensity*1.05);partU.uLit.value.copy(sun.color).multiplyScalar(sun.intensity*.5).add(partU.uShade.value);Houses.light()}
let driftAcc=0;
function updateWeather(dt){
 skyU.uT.value=(skyU.uT.value+dt*(1+3*WX.storm))%36000;
 const want={snow:snowing?1:0,storm:weather===2?1:0,mist:weather===3?1:0};let moved=false;
 for(const k in want)if(WX[k]!==want[k]){const v=damp(WX[k],want[k],1.3,dt);WX[k]=Math.abs(v-want[k])<.004?want[k]:v;moved=true}
 if(moved&&dt>0)applyTOD();
 // Gusts thicken and thin the storm. On Low, where no fog sea is drawn, the valley fog is plain fog below its top.
 WX.gust=1+.55*noise(time*.33,41)+.25*noise(time*1.1,7);
 const inFog=WX.mist&&!Look.on?WX.mist*(1-sstep(WX.top-45,WX.top+25,cam.position.y)):0;
 scene.fog.density=WX.fog*lerp(1,WX.gust,.5*WX.storm)+.0052*inFog;skyU.veil.value.set(lerp(WX.veil,1,inFog),lerp(WX.rise,.6,inFog));
 if(WX.storm<.2||dt<=0||P.mode==='walk')return;
 // Spindrift: snow races along the ground in the wind.
 driftAcc+=dt*(MOBILE?24:70)*WX.storm*WX.gust;
 for(;driftAcc>=1;driftAcc--){const a=rnd()*TAU,r=3+rnd()*26,x=P.p.x+Math.sin(a)*r-5,z=P.p.z+Math.cos(a)*r-3.5;if(!snowHere(x,z))continue;
  emit(x,hAt(x,z)+.12,z,9.5,.15,6.6,1.6,.8+rnd()*.9,1.1,1,.15)}
}

const AC={ctx:null,on:store.get('fs3d_snd',true)};const sfx={pop(){},land(){},chime(){},grind(){}};
function audioInit(){if(AC.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext,ctx=new C();AC.ctx=ctx;const len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);let b=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;d[i]=w*.5+b*3}AC.noise=buf;
 const master=ctx.createGain();master.gain.value=volGain();master.connect(ctx.destination);AC.master=master;
 const mk=(type,f,q)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ctx.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(master);s.start(0,Math.random()*1.9);return{f:fl,g}};
 AC.wind=mk('lowpass',400,.6);AC.carve=mk('bandpass',2400,.9);AC.pow=mk('lowpass',700,.5);AC.grind=mk('bandpass',3600,7);AC.road=mk('bandpass',2900,.8);AC.rumble=mk('lowpass',170,.8);AC.stone=mk('bandpass',3100,2.4);AC.hiss=mk('highpass',5200,.7);
 sfx.land=v=>{const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(38,t+.25);g.gain.setValueAtTime(Math.min(.9,.08+v*.05),t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g);g.connect(master);o.start(t);o.stop(t+.4);
  const s=ctx.createBufferSource();s.buffer=buf;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=900;const g2=ctx.createGain();g2.gain.setValueAtTime(Math.min(.8,.05+v*.04),t);g2.gain.exponentialRampToValueAtTime(.001,t+.3);s.connect(f);f.connect(g2);g2.connect(master);s.start(t,Math.random());s.stop(t+.35)};
 sfx.pop=()=>{const t=ctx.currentTime,s=ctx.createBufferSource();s.buffer=buf;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;const g=ctx.createGain();g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random());s.stop(t+.2)};
 sfx.chime=c=>{const t=ctx.currentTime;[0,4,7].forEach((st,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=523*Math.pow(2,(st+Math.min(c,8))/12);g.gain.setValueAtTime(0,t+i*.06);g.gain.linearRampToValueAtTime(.12,t+i*.06+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.06+.35);o.connect(g);g.connect(master);o.start(t+i*.06);o.stop(t+i*.06+.4)})};
 sfx.grind=on=>{AC.grindOn=on}}catch(e){AC.ctx=null}}
function audioUpdate(){const c=AC.ctx;if(!c)return;Apres.audio();const t=c.currentTime,sp=P.v.length(),gnd=P.mode==='ski',stone=gnd?P.stone||0:0,pw=(1-P.snowG)*(1-stone),on=started&&!Lodge.inside()&&!picker&&!paused&&!wardrobe&&!mapOn()&&P.mode!=='lift';
 const howl=WX.storm*.2*WX.gust;AC.wind.g.gain.setTargetAtTime(on?Math.min(.5,sp*sp*.0007+(P.mode==='air'?.05:0)+howl):(P.mode==='lift'?.05+howl*.7:0),t,.15);AC.wind.f.frequency.setTargetAtTime(300+sp*30+WX.storm*260*WX.gust,t,.2);
 AC.carve.g.gain.setTargetAtTime(on&&gnd?Math.min(.45,sp*.012*(.4+Math.abs(AN.phi)+P.skid*1.6+P.brake))*(1-pw*.82)*(1-.85*P.road)*(1-.7*stone):0,t,.06);AC.carve.f.frequency.setTargetAtTime(1600+sp*45+P.skid*900,t,.1);
 // Powder: a deep, soft rush that swells when the skis press in; no hard edges in it.
 AC.pow.g.gain.setTargetAtTime(on&&gnd?Math.min(.6,sp*.028*pw*(.65+1.6*(P.sink||0)+.5*Math.abs(AN.phi))):0,t,.1);AC.pow.f.frequency.setTargetAtTime(lerp(700,430,P.deep||0)+sp*16,t,.12);
 // Bare rock: steel edges grate and chatter over the stone, with a hard rattle below.
 const sn=on&&!isFoot()&&sp>.4?stone*Math.min(1,.25+sp/10):0,chat=Math.max(.12,.5+1.1*noise(time*31,21)+.7*noise(time*73,5));
 AC.stone.g.gain.setTargetAtTime(sn*(.5+.2*P.skid+.16*P.brake)*chat,t,.014);AC.stone.f.frequency.setTargetAtTime(2500+1500*noise(time*23,14)+sp*34,t,.02);AC.hiss.g.gain.setTargetAtTime(sn*.1*chat,t,.02);
 AC.grind.g.gain.setTargetAtTime(on&&P.mode==='grind'?.18:0,t,.04);
 // Asphalt: a dry, gritty scrape over a low rumble; louder with speed, sharper when the skis stand sideways.
 const rd=on&&gnd&&!isFoot()&&sp>.4?P.road*Math.min(1,sp/13):0,grit=.75+.35*noise(time*17,3)+.2*noise(time*41,9);
 AC.road.g.gain.setTargetAtTime(rd*(.2+.16*P.skid+.1*P.brake)*grit*(isSled()?.7:1),t,.03);AC.road.f.frequency.setTargetAtTime((isSled()?1500:2300)+sp*42+P.skid*700,t,.08);
 AC.rumble.g.gain.setTargetAtTime(Math.max(rd*.34,sn*.5*chat),t,.05);AC.rumble.f.frequency.setTargetAtTime(120+sp*6,t,.1)}

