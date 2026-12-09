// Freeride Summit · Snowmobile: the third choice next to ski and snowboard (gear.board===2).
// Model under the rider's spinner (so it flips along in the air and is copied for other players),
// engine physics (called from stepSki), engine sound and a snow plume behind the track.
const SLED_VMAX=100/3.6,isSled=()=>gear.board===2;
const sledModel=(()=>{
 const g=new T.Group(),Y=-.95,M=(c,o={})=>new T.MeshStandardMaterial({color:lin(c),roughness:.45,metalness:.25,...o});
 const body=M(palette[gear.base]?palette[gear.base][1]:'#ff4735',{metalness:.35,roughness:.3}),trim=M(palette[gear.trim]?palette[gear.trim][1]:'#102741'),
  dark=M('#1b1e24',{roughness:.8,metalness:.1}),steel=M('#aeb6c0',{metalness:.8,roughness:.25});
 const box=(w,h,l,m,x,y,z,rx=0,ry=0,rz=0)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,l),m);b.position.set(x,Y+y,z);b.rotation.set(rx,ry,rz);b.castShadow=true;g.add(b);return b};
 const cyl=(r,l,m,x,y,z,rx=0,rz=0)=>{const c=new T.Mesh(new T.CylinderGeometry(r,r,l,10),m);c.position.set(x,Y+y,z);c.rotation.set(rx,0,rz);g.add(c);return c};
 // Track tunnel with tread blocks, running boards, seat.
 box(.62,.42,2.0,dark,0,.3,-.55);for(let i=0;i<9;i++)box(.64,.06,.1,trim,0,.08,-1.45+i*.22);
 box(.9,.08,1.05,trim,0,.44,-.2);box(.16,.12,1.0,body,.44,.5,-.2);box(.16,.12,1.0,body,-.44,.5,-.2);
 box(.48,.2,1.05,dark,0,.82,-.45);box(.5,.08,.5,trim,0,.94,-.75);
 // Hood: three stacked, tilted panels in the base colour with stripes in the trim colour, windshield, lamp.
 box(.86,.42,.9,body,0,.66,.55,-.12);box(.7,.3,.7,body,0,.62,1.12,-.42);box(.52,.18,.42,body,0,.5,1.48,-.7);
 box(.12,.44,.92,trim,0,.68,.55,-.12);box(.88,.06,.3,trim,0,.86,.22,-.12);
 box(.7,.36,.04,M('#9fd8ff',{transparent:true,opacity:.45,metalness:.1,roughness:.05}),0,1.05,.2,-.55);
 box(.3,.1,.05,new T.MeshBasicMaterial({color:0xfff6c8,toneMapped:false}),0,.66,1.68,-.4);
 // Handlebar and front skis on struts.
 cyl(.025,.9,steel,0,1.12,.38,0,PI/2);cyl(.03,.34,steel,.2,.98,.38,.3);cyl(.03,.34,steel,-.2,.98,.38,.3);
 for(const s of [1,-1]){box(.16,.05,1.35,steel,s*.5,.05,1.15);box(.16,.05,.3,steel,s*.5,.12,1.86,-.5);cyl(.035,.42,steel,s*.5,.25,1.05,.2);box(.1,.16,.5,dark,s*.5,.4,.95)}
 // Tail light, twin exhausts and a snow flap at the back.
 box(.4,.08,.04,new T.MeshBasicMaterial({color:0xff2a2a,toneMapped:false}),0,.62,-1.56);box(.6,.3,.03,dark,0,.2,-1.58);
 for(const s of [1,-1])cyl(.05,.36,steel,s*.24,.5,-1.5,PI/2);
 g.visible=false;spinner.add(g);return {g,body,trim}
})();
function showSled(){const on=isSled();sledModel.g.visible=on;
 if(palette[gear.base])sledModel.body.color.set(lin(palette[gear.base][1]));if(palette[gear.trim])sledModel.trim.color.set(lin(palette[gear.trim][1]))}
// Engine: full power to 100 km/h on the flat and downhill; uphill the reachable speed drops with the grade
// (about 75 km/h at 30 %, 55 km/h at 60 %). Without throttle the engine brakes gently.
function sledDrive(h,sp,fV,gt,vt,acc,thr){
 const up=Math.max(0,-gt.dot(fV))/G,vmax=SLED_VMAX*(1-clamp(up*.8,0,.5)),vtl=Math.max(.001,vt.length());
 if(thr)acc.addScaledVector(fV,(7+Math.max(0,-gt.dot(fV)))*clamp((vmax-sp)/4,0,1));else acc.addScaledVector(vt,-Math.min(1.1,vtl/h)/vtl);
 if(sp>SLED_VMAX)acc.addScaledVector(vt,-3*(sp-SLED_VMAX)/vtl);
 P.sledThr=thr?1:0
}
// Engine sound and snow plume.
let sledPlume=0,sledClock=0;
const _audioBase=audioUpdate;
audioUpdate=function(){_audioBase();sledEffects();const c=AC.ctx;if(!c)return;
 if(!AC.eng&&isSled()){const o=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=900;g.gain.value=0;
  o.connect(f);o2.connect(f);f.connect(g);g.connect(AC.master);o.start();o2.start();AC.eng={o,o2,f,g}}
 if(!AC.eng)return;const e=AC.eng,t=c.currentTime,sp=P.v.length(),on=isSled()&&started&&!picker&&!paused&&P.mode!=='lift',thr=P.sledThr||0;
 const rpm=48+sp*3.1+thr*22+(P.mode==='air'?thr*40:0);
 e.o.frequency.setTargetAtTime(rpm,t,.08);e.o2.frequency.setTargetAtTime(rpm*.5,t,.08);e.f.frequency.setTargetAtTime(500+thr*900+sp*12,t,.1);
 e.g.gain.setTargetAtTime(on?.05+thr*.06:0,t,.12)};
function sledEffects(){const now=performance.now()/1000,dt=Math.min(.1,now-sledClock);sledClock=now;if(!isSled()||P.mode!=='ski'||!P.sledThr)return;const sp=P.v.length();if(sp<3)return;
 sledPlume+=dt;if(sledPlume<(MOBILE?.09:.045))return;sledPlume=0;
 const bx=P.p.x-Math.sin(P.yaw)*1.6,bz=P.p.z-Math.cos(P.yaw)*1.6;burst(MOBILE?1:2,new V3(bx,P.p.y,bz),new V3(-P.v.x*.6,2+sp*.08,-P.v.z*.6),1.2,.5)}
