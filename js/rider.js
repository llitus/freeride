// Freeride · Outfits, gear, rider skeleton, skis, snowboard and first-person parts
const OUTFITS=[
 {name:'Ember',jacket:'#d8432a',yoke:'#20283a',acc:'#ffc93a',pants:'#232a38',helmet:'#f1efea',ski:'#15181e',skiAcc:'#ffc93a',boot:'#2b303a',pack:'#20283a',glove:'#1b1e24',gaiter:'#2e3747',frame:'#16181d'},
 {name:'Glacier',jacket:'#1597b2',yoke:'#eef3f8',acc:'#0f2238',pants:'#e9eef4',helmet:'#0f2238',ski:'#f2f2f0',skiAcc:'#1597b2',boot:'#e6ebf1',pack:'#0f2238',glove:'#0f2238',gaiter:'#0f2238',frame:'#eef3f8'},
 {name:'Moss',jacket:'#5f7a35',yoke:'#e6decb',acc:'#ee8a2d',pants:'#3b3229',helmet:'#ee8a2d',ski:'#2c2520',skiAcc:'#ee8a2d',boot:'#3b3229',pack:'#e6decb',glove:'#2a241e',gaiter:'#e6decb',frame:'#2a241e'}];
[
 ['Summit Red','#eb202c','#fff4e1','#cf1726','#f53339','#fff4e1'],
 ['Cobalt','#1757ed','#111e42','#0c183f','#256ef4','#f5aa27'],
 ['Aurora','#101827','#b4ed25','#141720','#101722','#b4ed25']
].forEach(([name,jacket,yoke,pants,helmet,acc])=>OUTFITS.push({...OUTFITS[0],name,jacket,yoke,pants,helmet,acc,pack:yoke,skiAcc:acc,frame:helmet,ski:pants}));
// Unlockable outfits: worn only once the rider has collected 'need' Steez (since 1.7.17). Since 1.7.37 each one
// has its own cut ('form'): which add-on parts it wears and which standard parts it leaves off.
[
 ['Park Rat','#e2a72e','#2b2f3a','#5d6b3a','#1f2430','#ff5a36',10000,{noPack:1,beanie:1,hood:1,baggy:1,loose:1}],
 ['Speed Suit','#e8112d','#ffffff','#e8112d','#ffffff','#111827',50000,{noPack:1,chin:1,bib:1}],
 ['Expedition','#f26b1d','#2a2f36','#2a2f36','#f4f4f2','#ffd23f',100000,{coat:1,fur:1,bigpack:1}],
 ['Blue Bull Helmet','#1d2a5a','#ffcb3d','#14193a','#0b2884','#ffcb3d',500000,{noPack:1,baggy:1,loose:1}],
 ['JAKO Jacket Neon','#ff3b1f','#111111','#1a1a1a','#111111','#ff7a1a',1000000,{noPack:1}],
 ['Jesper Tjäder','#1166dd','#1166dd','#f3f6fa','#18233f','#13233f',5000000,{noPack:1,baggy:1,anorak:1,blueLens:1}]
].forEach(([name,jacket,yoke,pants,helmet,acc,need,form])=>OUTFITS.push({...OUTFITS[0],name,jacket,yoke,pants,helmet,acc,pack:yoke,skiAcc:acc,frame:helmet,ski:pants,need,form}));
OUTFITS.find(o=>o.name==='Park Rat').glove='#2b2f3a';OUTFITS.find(o=>o.name==='Speed Suit').gaiter='#e8112d';
OUTFITS.find(o=>o.name==='Expedition').pack='#3f4a3a';
Object.assign(OUTFITS.find(o=>o.name==='Jesper Tjäder'),{glove:'#12161f',gaiter:'#0e1219',frame:'#e9eef5',boot:'#161a21',ski:'#11151d'});
// Colours of the single pieces (since 1.8.4). What an outfit does not name follows from its main colours.
{const tone=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString(),own={
  Ember:{side:'#20283a',slvs:'#20283a',stripe:'#d8432a',zip:'#ffc93a'},Glacier:{side:'#0f2238',slvs:'#eef3f8',stripe:'#1597b2',knee:'#c9d3de',hem:'#0f2238'},
  Moss:{side:'#4a612a',elbow:'#e6decb',stripe:'#5f7a35',zip:'#ee8a2d',cargof:'#e6decb'},'Summit Red':{side:'#a5101c',slvs:'#fff4e1',stripe:'#fff4e1',zip:'#20242c',knee:'#8e0f1a'},
  Cobalt:{slvs:'#111e42',stripe:'#1757ed',zip:'#f5aa27',hem:'#111e42'},Aurora:{side:'#b4ed25',slvs:'#b4ed25',stripe:'#b4ed25',shoulder:'#101827',hem:'#b4ed25'},
  'Park Rat':{yoke:'#e2a72e',shoulder:'#e2a72e',slvs:'#e2a72e',hem:'#2b2f3a',collar:'#c98f20',flapk:'#c98f20',stripe:'#5d6b3a'},Expedition:{side:'#2a2f36',elbow:'#2a2f36',stripe:'#f26b1d',flapk:'#d95a12'},
  'Blue Bull Helmet':{slvs:'#ffcb3d',stripe:'#ffcb3d',zip:'#ffcb3d',hem:'#ffcb3d',flapk:'#162046'},'JAKO Jacket Neon':{side:'#111111',slvs:'#111111',stripe:'#ff3b1f',zip:'#ffffff',hem:'#111111'},
  'Jesper Tjäder':{slvs:'#1166dd',shoulder:'#1166dd',elbow:'#0f5ccb',cuffj:'#12161f',stripe:'#e4eaf2',cargo:'#e9eef5',cargof:'#dbe3ed',knee:'#e6ecf4',cuffp:'#13233f'}};
 for(const o of OUTFITS){Object.assign(o,own[o.name]||{});
  const d={side:tone(o.jacket,.72),collar:tone(o.jacket,.85),hem:tone(o.jacket,.6),zip:o.acc,flapk:tone(o.jacket,.86),shoulder:o.yoke,slv:o.jacket,slvs:tone(o.jacket,.82),elbow:tone(o.jacket,.78),cuffj:tone(o.jacket,.5),
   stripe:o.acc,knee:tone(o.pants,.72),cargo:tone(o.pants,.9),cargof:tone(o.pants,.8),cuffp:tone(o.pants,.6)};
  for(const k in d)o[k]??=d[k]}}
const kitLocked=o=>!!o&&!!o.need&&steez<o.need,kitNeed=o=>o.name+' · unlocks at '+o.need.toLocaleString(LANG)+' Steez';
// The saved outfit is kept by name since 1.7.37 (the list changed); older saves are translated from the old order.
let OUT=(()=>{const old=['Ember','Glacier','Moss','Summit Red','Cobalt','Raspberry','Sunbeam','Retro','Aurora','Blue Bull Helmet','JAKO Jacket Neon','Jesper Tjäder'],
 name=store.get('fs3d_kitname',null)||old[store.get('fs3d_kit',0)]||'Ember';return OUTFITS.find(o=>o.name===(name==="Jesper Tjäden"?"Jesper Tjäder":name))||OUTFITS[0]})();
// Which outfit parts are worn: 'pack' (small avalanche pack), 'straps' (its shoulder straps, also on the big pack),
// 'helmet' (shell, vents, ear pads) and the add-ons named in the outfit's form.
function kitShows(k,kit){const f=kit.form||{};return k==='pack'?!f.noPack&&!f.bigpack:k==='straps'?!f.noPack:k==='helmet'?!f.beanie:k==='stdLens'?!f.blueLens:
 k==='tight'?!!f.bib:k==='jkt'?!(f.bib||f.anorak||f.coat||f.loose):k==='slv'?!(f.bib||f.anorak||f.loose):k==='trs'?!(f.bib||f.baggy):!!f[k]}
function kitOn(o,kit=OUT){return !o.userData.kp||kitShows(o.userData.kp,kit)}
const KPARTS=[],SKINX=[];
function applyKitForm(kit=OUT,map=o=>o){for(const o of KPARTS){const t=map(o);if(t)t.visible=kitShows(o.userData.kp,kit)}}
const BODY=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.02}),SKIN=new T.MeshStandardMaterial({color:lin('#d79f82'),roughness:.72}),
 SHELL=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.05}),
 CLOTH=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:0,skinning:true}),
 LENS=new T.MeshStandardMaterial({color:lin('#ff9d2e'),roughness:.08,metalness:.85,emissive:lin('#6a2c00'),emissiveIntensity:.5}),POLEM=new T.MeshStandardMaterial({color:lin('#cfd5dc'),roughness:.3,metalness:.5});
CLOTH.onBeforeCompile=Cloth.compile;// js/cloth.js
LENS.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 vec3 mirrorRay=reflect(-normalize(vViewPosition),normal);
 float ridge=.11*sin(mirrorRay.x*11.)+.04*sin(mirrorRay.x*26.);
 totalEmissiveRadiance+=mix(vec3(.12,.025,.014),vec3(.92,.44,.09),smoothstep(ridge-.06,ridge+.08,mirrorRay.y))+.44*vec3(1.,.73,.35)*smoothstep(.93,.99,mirrorRay.y);`)
};
const LENSB=LENS.clone();LENSB.color=lin('#1f5fff');LENSB.emissive=lin('#04206a');
LENSB.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 vec3 mirrorRay=reflect(-normalize(vViewPosition),normal);
 float ridge=.11*sin(mirrorRay.x*11.)+.04*sin(mirrorRay.x*26.);
 totalEmissiveRadiance+=mix(vec3(.01,.03,.16),vec3(.03,.2,.95),smoothstep(ridge-.06,ridge+.08,mirrorRay.y))+.5*vec3(.7,.85,1.)*smoothstep(.93,.99,mirrorRay.y);`)
};
const palette=[['Midnight','#102741'],['Glacier','#31e5e2'],['Ember','#ff4735'],['Lemon','#ffda32'],['Violet','#9653fa'],['Snow','#f4f9ff'],['Pink','#ff3986'],['Moss','#5ed38d']];
palette.push(['Tangerine','#ff8525'],['Lagoon','#018ba0'],['Charcoal','#262634'],['Lilac','#c7adff'],['Lime','#baf529'],['Cherry','#96113c'],['Sand','#f4c996'],['Ice Blue','#86c4ff']);
const patterns=['Racing stripe','Color block','Lightning','Zigzag','Zebra','Double edge','Checker','Wave'];
function safeGear(g){
 const pick=(key,len,fallback=0)=>Number.isInteger(g?.[key])&&g[key]>=0&&g[key]<len?g[key]:fallback;
 return {board:pick('board',4),base:pick('base',palette.length),trim:pick('trim',palette.length,3),style:pick('style',patterns.length)}
}
const SPORTS=['Ski','Snowboard','Snowmobile','On foot'];
let gear=safeGear(store.get('alpinGear7',{}));
function cycleGear(dir){
 if(row===4){kitDraft.outfit=(kitDraft.outfit+OUTFITS.length+dir)%OUTFITS.length;return}
 const key=['board','base','trim','style'][row],n=[SPORTS.length,palette.length,palette.length,patterns.length][row];
 do{kitDraft[key]=(kitDraft[key]+n+dir)%n}while((row===1||row===2)&&kitDraft.base===kitDraft.trim)
}
function gearHint(){
 return ['Ski with two edges, snowboard with a sideways stance, a snowmobile at 100 km/h, or on foot: W walk, Shift run, Space jump. Races only on ski or snowboard.','Pick the base color. It stays when you change outfits.','The accent color shows on the base and the tips.','The graphic is visible from both camera views.','Your outfit. A D or 1–9 to switch, O shows all outfits large.'][row]
}
function design(u,t,k){
 switch(k.style){
  case 0:return t>.65||t>.49&&t<.55;
  case 1:return t>.38;
  case 2:return t+u*.094>.53||t+u*.094>.32&&t+u*.094<.4;
  case 3:return (t+.079*Math.abs(u))%.21<.094;
  case 4:return (t+u*.069+.024*Math.cos(4*u+t*17))%.145<.065;
  case 5:return Math.abs(u)>.57||t>.73;
  case 6:return (Math.floor(t*9)+Math.floor((u+1)*2))%2===0;
  case 7:return Math.cos(13*t+2.25*u)>.08
 }
}
function gearPreview(){
 const k=kitDraft,a=palette[k.base],b=palette[k.trim],o=OUTFITS[k.outfit]||OUT,names=[SPORTS[k.board],a[0],b[0],patterns[k.style],(k.outfit+1)+' · '+o.name+(kitLocked(o)?(LANG==='de'?' · ab ':' · from ')+o.need.toLocaleString(LANG)+' Steez':'')];
 const slab=(y,h,i)=>{
  let ink='';
  for(let j=0;j<20;j++){
   let start=-1;
   for(let q=0;q<=180;q++){
    const on=q<180&&design((j+.5)/10-1,Math.abs((q+.5)/90-1)*(k.board?.79:.87),k);
    if(on&&start<0)start=q;
    if(!on&&start>=0){ink+='M'+start+' '+j+'h'+(q-start)+'v1h-'+(q-start)+'Z';start=-1}
   }
  }
  return '<g transform="translate(24 '+y+')"><clipPath id="deck'+i+'"><rect width="452" height="'+h+'" rx="'+h/2+'"/></clipPath><g clip-path="url(#deck'+i+')"><rect width="452" height="'+h+'" fill="'+a[1]+'"/><path shape-rendering="crispEdges" fill="'+b[1]+'" transform="scale(2.5112 '+h/20+')" d="'+ink+'"/>'+[160,292].map((x,j)=>'<rect x="'+(x-12)+'" y="'+h*.12+'" width="24" height="'+h*.76+'" rx="5" fill="#142030" stroke="#bfcbd8" stroke-width="2" transform="rotate('+(k.board?(j?15:-15):0)+' '+x+' '+h/2+')"/>').join('')+'</g></g>'
 };
 let top=row===4||k.board===3?'<div class="kitshot"><img alt="" src="'+outfitShot(k.outfit)+'"><span>'+[o.jacket,o.yoke,o.pants,o.helmet].map(c=>'<i style="background:'+c+'"></i>').join('')+'</span></div>':'<svg viewBox="0 0 500 122">'+(k.board===2?sledSvg(a[1],b[1]):k.board?slab(22,78,0):slab(21,32,0)+slab(69,32,1))+'</svg>';
 if(row!==4&&k.board===2){const shot=typeof sledShot==='function'?sledShot(k.base,k.trim):'';if(shot)top='<div class="sledshot"><img alt="Snowmobile" src="'+shot+'"></div>'}
 return top+['Sport','Base color','Accent','Design','Outfit'].map((name,i)=>'<div class="pickrow '+(row===i?'on':'')+'"><b>'+name+'</b><em>'+(i===1||i===2?'<i class="chip" style="background:'+palette[i===1?k.base:k.trim][1]+'"></i>':i===4?'<i class="chip" style="background:'+o.jacket+'"></i>':'')+'‹　'+names[i]+'　›</em></div>').join('')
}
function deckColor(x,y,z,kit,gear){
 if(y<-.009)return '#101923';
 return palette[design(x/(gear.board?.15:.051),Math.abs(z),gear)?gear.trim:gear.base][1]
}
const PAINTS=[];
const okey=(k,o)=>k[0]==='#'?k:o[k];
function paint(g,fn,kit=OUT,equipment=gear){const p=g.attributes.position,old=g.attributes.color,c=old?old.array:new Float32Array(p.count*3),col=new T.Color();for(let i=0;i<p.count;i++){col.set(okey(fn(p.getX(i),p.getY(i),p.getZ(i),kit,equipment),kit)).convertSRGBToLinear();c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b}if(old)old.needsUpdate=true;else g.setAttribute('color',new T.BufferAttribute(c,3))}
function part(g,fn,mat=BODY){paint(g,fn);PAINTS.push([g,fn]);const m=new T.Mesh(g,mat);m.castShadow=true;return m}
const SKINKEYS=[];let skinGeo=null;
function repaint(){PAINTS.forEach(([g,fn])=>paint(g,fn));applyKitForm();for(const x of SKINX){const a=x.geo.attributes.color,col=new T.Color();x.keys.forEach((k,i)=>{col.set(okey(k,OUT)).convertSRGBToLinear();a.setXYZ(i,col.r,col.g,col.b)});a.needsUpdate=true}if(skinGeo){const a=skinGeo.attributes.color,col=new T.Color();SKINKEYS.forEach((k,i)=>{col.set(okey(k,OUT)).convertSRGBToLinear();a.setXYZ(i,col.r,col.g,col.b)});a.needsUpdate=true}}
function skiGeo(){const g=new T.BoxGeometry(.105,.022,1.74,8,1,104),p=g.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const u=z/.87;x*=.84+.16*u*u;if(u>.7){const t=(u-.7)/.3;y+=t*t*.12;x*=1-t*t*.5}if(u<-.82){const t=(-u-.82)/.18;y+=t*t*.06;x*=1-t*t*.4}p.setXYZ(i,x,y,z)}
 g.computeVertexNormals();return g}

// Share fixed components and draw their steel, carbon and rubber in a single pass.
const hardwareMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.42,roughness:.36});
function hardware(parent,items){
 const mesh=new T.Mesh(mergeGeos(items),hardwareMat);mesh.castShadow=true;parent.add(mesh);return mesh
}
function skiBinding(parent){
 const b=new T.BoxGeometry(),steel='#c1cbd2',black='#1c2531',graphite='#3e4853',items=[];
 const box=(c,...a)=>items.push([b,c,M4(...a)]);
 // Steel edges follow the same sidecut and rocker as the topsheet.
 const rim=skiGeo(),p=rim.attributes.position;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),z=p.getZ(i),u=z/.87;
  const h=u>.7?.12*((u-.7)/.3)**2:u<-.82?.06*((u+.82)/.18)**2:0;
  p.setXYZ(i,1.055*p.getX(i),h+.006+(y-h)*.27,z)
 }
 items.push([rim,steel]);
 box(black,0,.03,0,.091,.012,.59);
 for(const d of [-1,1]){
  box(graphite,0,.047,d*.207,.09,.024,.122);
  box(black,0,.066,d*.196,.073,.043,.076,0,d*.19);
  for(const a of [-1,1]){
   box(steel,a*.038,.067,.165*d,.014,.028,.049,a*d*.28);
   items.push([new T.CylinderGeometry(.007,.007,.006,8),steel,M4(a*.031,.06,d*.252)])
  }
 }
 box(graphite,0,.09,-.232,.057,.073,.045,0,-.39);
 box(steel,0,.119,-.256,.063,.01,.04,0,-.32);
 for(let i=0;i<6;i++)box(steel,0,.038,-.271+.009*i,.056,.003,.003);
 hardware(parent,items)
}
const rig=new T.Group(),spinner=new T.Group(),skel=new T.Group();rig.add(spinner);spinner.position.y=.95;spinner.add(skel);skel.position.y=-.95;scene.add(rig);
const SK={},BONES=[],BINV=[],LEN={th:.43,sh:.42,ua:.29,fa:.27,ank:.11,hipX:.095,hipY:-.05,lum:.1,chest:.09,shX:.185,shY:.24,neck:.36};
const BI={pel:0,che:1,th:[2,4],sh:[3,5],ua:[6,8],fa:[7,9],cl:[10,11],ca:[12,13],hem:14,hood:15,wind:16};
const fx1=new V3(),fy1=new V3(),fz1=new V3(),fm1=new T.Matrix4();
function frameMat(out,a,dir,hint){fy1.copy(dir).normalize();fz1.copy(hint).addScaledVector(fy1,-hint.dot(fy1));if(fz1.lengthSq()<1e-8)fz1.set(0,0,1).addScaledVector(fy1,-fy1.z);fz1.normalize();fx1.crossVectors(fy1,fz1);return out.makeBasis(fx1,fy1,fz1).setPosition(a)}
function setBone(i,a,b,hint,BONES){frameMat(fm1,a,tv4.subVectors(b,a),hint);const B=BONES[i];B.position.copy(a);B.quaternion.setFromRotationMatrix(fm1)}
{
 const seg=MOBILE?12:16,v=new V3(),tagKp=(m,k)=>(m.userData.kp=k,m);let P3=[],KEY=[],SI=[],SW=[],IDX=[],CL=[],RS=[];
 const tube=(prof,bind,ns,wfn,cfn,capA,capB)=>{const base=P3.length/3,R=prof.length;
  for(let r=0;r<R;r++){const[y,rx,rz,zc,pe]=prof[r],[b0,b1,w]=wfn(y);for(let i=0;i<ns;i++){const a=i/ns*TAU,sa=Math.sin(a),ca=Math.cos(a),e=2/(pe||2);
   const px=Math.sign(sa)*Math.pow(Math.abs(sa),e)*rx,pz=Math.sign(ca)*Math.pow(Math.abs(ca),e)*rz+(zc||0);v.set(px,y,pz).applyMatrix4(bind);P3.push(v.x,v.y,v.z);KEY.push(cfn(y,px,pz,r));SI.push(b0,b1,0,0);SW.push(1-w,w,0,0);RS.push(px,y,pz);CL.push(.05,.2,ns,.45)}}
  for(let r=0;r<R-1;r++)for(let i=0;i<ns;i++){const a=base+r*ns+i,b=base+r*ns+(i+1)%ns,c=a+ns,d=b+ns;IDX.push(a,b,c,b,d,c)}
  const cap=(r,up)=>{const[y,,,zc]=prof[r],[b0,b1,w]=wfn(y),ci=P3.length/3;v.set(0,y+(up?.004:-.004),zc||0).applyMatrix4(bind);P3.push(v.x,v.y,v.z);KEY.push(cfn(y,0,0,r));SI.push(b0,b1,0,0);SW.push(1-w,w,0,0);RS.push(0,y,0);CL.push(0,0,0,0);
   for(let i=0;i<ns;i++){const a=base+r*ns+i,b=base+r*ns+(i+1)%ns;up?IDX.push(ci,a,b):IDX.push(ci,b,a)}};
  if(capA)cap(0,false);if(capB)cap(R-1,true)};
 for(let i=0;i<Cloth.COUNT;i++){const b=new T.Bone();skel.add(b);BONES.push(b)}
 const M=new T.Matrix4(),UPd=new V3(0,1,0),DN=new V3(0,-1,0),FW=new V3(0,0,1),BK=new V3(0,0,-1),O=new V3();
 const bindOf=(i,m)=>{BINV[i]=m.clone().invert()};
 bindOf(BI.pel,new T.Matrix4());bindOf(BI.che,new T.Matrix4().makeTranslation(0,LEN.lum+LEN.chest,0));

 tube([[-.15,.07,.06,-.01,2],[-.11,.15,.115,-.01,2.2],[-.075,.168,.126,-.008,2.3],[-.075,.186,.14,-.006,2.4],[-.055,.186,.14,-.005,2.4],[-.055,.186,.14,-.005,2.4],[.03,.188,.138,0,2.4],[.12,.176,.13,.003,2.4],[.25,.178,.132,.006,2.5],[.35,.188,.136,.005,2.6],[.425,.2,.132,0,2.8],[.425,.2,.132,0,2.8],[.47,.204,.126,-.006,2.9],[.505,.186,.114,-.01,2.6],[.535,.14,.1,-.006,2.2],[.56,.088,.088,.004,2],[.615,.08,.082,.008,2]],
  M.identity(),seg+4,y=>[BI.pel,BI.che,sstep(.08,.27,y)],(y,x,z,r)=>r<3?'pants':r<5?'acc':r<11?'jacket':'yoke',true,false);
 const arms=[],legs=[];
 for(const s of[1,-1]){const a=new V3(s*LEN.shX,LEN.lum+LEN.chest+LEN.shY,-.01),bm=frameMat(new T.Matrix4(),a,DN,BK);
  const iu=BI.ua[s>0?0:1],ifa=BI.fa[s>0?0:1];bindOf(iu,bm);bindOf(ifa,bm.clone().multiply(new T.Matrix4().makeTranslation(0,LEN.ua,0)));
  arms.push(()=>tube([[-.035,.042,.042,0,2],[0,.064,.066,0,2],[.07,.064,.064,0,2],[.11,.062,.062,0,2],[.11,.062,.062,0,2],[.135,.061,.061,0,2],[.135,.061,.061,0,2],[.17,.058,.058,0,2],[.27,.052,.053,0,2],[.33,.053,.052,0,2],[.43,.049,.048,0,2],[.5,.05,.049,0,2],[.5,.054,.053,0,2],[.55,.057,.056,0,2]],
   bm,seg,y=>y<.1?[BI.che,iu,sstep(-.035,.09,y)]:[iu,ifa,sstep(.22,.36,y)],(y,x,z,r)=>r>=12?'glove':r<4?'yoke':r<6?'acc':'jacket',true,true))}
 for(const s of[1,-1]){const a=new V3(s*LEN.hipX,LEN.hipY,0),bm=frameMat(new T.Matrix4(),a,DN,FW);
  const it=BI.th[s>0?0:1],is=BI.sh[s>0?0:1];bindOf(it,bm);bindOf(is,bm.clone().multiply(new T.Matrix4().makeTranslation(0,LEN.th,0)));
  legs.push(()=>tube([[-.05,.066,.066,-.01,2],[0,.084,.086,-.005,2],[.1,.096,.1,0,2],[.25,.089,.093,.004,2],[.37,.078,.084,.01,2],[.43,.075,.083,.012,2],[.5,.071,.076,.006,2],[.6,.073,.077,0,2],[.64,.077,.08,0,2],[.64,.077,.08,0,2],[.66,.078,.081,0,2],[.66,.078,.081,0,2],[.72,.084,.087,0,2],[.745,.082,.085,0,2]],
   bm,seg,y=>y<.14?[BI.pel,it,sstep(-.05,.14,y)]:[it,is,sstep(.33,.52,y)],(y,x,z,r)=>r<9?'pants':r<11?'acc':'gaiter',true,true))}
 // Cloth bones start out exactly like the bone they hang from; the last one only carries the wind.
 for(const [i,b] of Object.entries(Cloth.BASE))BINV[i]=BINV[b].clone();BINV[BI.wind]=new T.Matrix4();
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P3,3));g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(P3.length),3));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(SW,4));g.setAttribute('aCl',new T.Float32BufferAttribute(CL,4));g.setAttribute('aRs',new T.Float32BufferAttribute(RS,3));g.setIndex(IDX);g.computeVertexNormals();
 skinGeo=g;KEY.forEach(k=>SKINKEYS.push(k));
 const body=new T.SkinnedMesh(g,CLOTH);body.frustumCulled=false;body.castShadow=true;skel.add(body);body.bind(new T.Skeleton(BONES,BINV),new T.Matrix4());SK.body=body;
 const che=BONES[BI.che],hoodB=BONES[BI.hood];
 const pk=new T.SphereGeometry(1,12,10);pk.scale(.14,.19,.065);pk.translate(0,.16,-.185);const pack=part(pk,(x,y,z)=>y>.3?'acc':'pack');che.add(tagKp(pack,'pack'));
 const hd=new T.Group();hd.position.set(0,LEN.neck-.015,.012);che.add(hd);SK.head=hd;
 const face=new T.Mesh(new T.SphereGeometry(.086,16,12).scale(.9,1.12,1),SKIN);face.position.set(0,.105,.018);face.castShadow=true;hd.add(face);
 const buff=new T.CylinderGeometry(.084,.072,.1,18,1,false);buff.translate(0,.045,.012);hd.add(part(buff,()=>'gaiter'));
 const hel=new T.SphereGeometry(.128,22,14,0,TAU,0,PI*.52);hel.scale(1,1,1.13);hel.translate(0,.118,-.006);
 hd.add(tagKp(part(hel,(x,y,z)=>Math.abs(x)<.018&&y>.2?'acc':(y>.235&&Math.abs(x)<.06&&z>-.02&&z<.07&&Math.abs(Math.abs(x)-.035)<.009)?'#1a1d22':'helmet',SHELL),'helmet'));
 const skirt=new T.CylinderGeometry(.13,.122,.075,20,1,true,.95,TAU-1.9);skirt.scale(1,1,1.13);skirt.translate(0,.087,-.006);hd.add(tagKp(part(skirt,(x,y,z)=>y<.056?'#1a1d22':'helmet',SHELL),'helmet'));
 const brim=new T.CylinderGeometry(.134,.132,.018,18,1,true,-1.05,2.1);brim.scale(1,1,1.13);brim.translate(0,.128,-.004);hd.add(tagKp(part(brim,()=>'helmet',SHELL),'helmet'));
 const fr=new T.CylinderGeometry(.137,.134,.062,22,1,true,-1.2,2.4);fr.scale(1,1,1.13);fr.translate(0,.093,-.004);hd.add(part(fr,()=>'frame',SHELL));
 const ln=new T.CylinderGeometry(.1395,.1365,.046,22,1,true,-1.08,2.16);ln.scale(1,1,1.13);ln.translate(0,.094,-.004);const lens=new T.Mesh(ln,LENS);hd.add(tagKp(lens,'stdLens'),tagKp(new T.Mesh(ln,LENSB),'blueLens'));
 const st=new T.CylinderGeometry(.133,.131,.032,20,1,true,1.15,TAU-2.3);st.scale(1,1,1.13);st.translate(0,.094,-.006);hd.add(part(st,(x,y,z)=>Math.abs(y-.094)<.005?'#f4f6f8':'acc'));
 const lamp=new T.SpotLight(0xfff2d8,0,70,.45,.55,1.3);lamp.position.set(0,.22,.14);const lt=new T.Object3D();lt.position.set(0,-.6,8);hd.add(lamp,lt);lamp.target=lt;SK.lamp=lamp;
 SK.hand=[],SK.pole=[],SK.ski=[],SK.cuff=[];
 for(const s of[1,-1]){
  const fa=BONES[BI.fa[s>0?0:1]],gl=new T.Group();gl.position.set(0,LEN.fa,0);fa.add(gl);SK.hand.push(gl);
  const cuff=new T.CylinderGeometry(.058,.05,.085,12);cuff.translate(0,.005,0);gl.add(part(cuff,()=>'glove'));
  const mit=new T.SphereGeometry(1,12,10);mit.scale(.044,.066,.038);mit.translate(0,.08,.006);gl.add(part(mit,()=>'glove'));
  const th=new T.CylinderGeometry(.016,.019,.06,8);th.rotateZ(s*.6);th.translate(s*-.035,.065,.022);gl.add(part(th,()=>'glove'));
  const pg=new T.Group(),shaft=part(new T.CylinderGeometry(.011,.005,1.16,12,52).translate(0,-.58,0),(x,y)=>y< -1.09?'#aab8ca':y<-.22&&y>-.265||y<-.32&&y>-.35?'acc':y<-.35?'#394657':'#1a202c',SHELL);
  const grip=part(new T.CylinderGeometry(.021,.016,.155,16,16).translate(0,-.02,0),(x,y)=>y>.038?'acc':'#16181d');
  const basket=part(new T.TorusGeometry(.042,.006,6,16).rotateX(PI/2).translate(0,-1.045,0),()=>'#232936');
  const hub=part(new T.CylinderGeometry(.016,.011,.022,12).translate(0,-1.045,0),()=>'#323942');
  const sling=new T.CatmullRomCurve3([new V3(0,.045,0),new V3(s*.062,.03,.03),new V3(s*.054,-.074,.039),new V3(0,-.065,.01)]);
  pg.add(shaft,grip,basket,hub,part(new T.TubeGeometry(sling,14,.005,6,false),()=>'gaiter'));const spokes=[];
  for(let i=0;i<6;i++)spokes.push(rod([0,-1.045,0],[.041*Math.sin(i*PI/3),-1.045,.041*Math.cos(i*PI/3)],.004,'#6c737a',5));
  spokes.push([new T.ConeGeometry(.006,.039,8),'#bccbd2',M4(0,-1.174,0,1,1,1,0,PI)]);
  hardware(pg,spokes);skel.add(pg);SK.pole.push(pg);
  const sg=new T.Group();skel.add(sg);SK.ski.push(sg);
  const sk=part(skiGeo(),deckColor,SHELL);sk.position.y=.013;sg.add(sk);skiBinding(sg);const beforeBoot=sg.children.length;
  const shell=new T.CylinderGeometry(.5,.5,1,12,1);shell.rotateX(PI/2);shell.scale(.118,.12,.315);shell.translate(0,.088,-.005);sg.add(part(shell,(x,y,z)=>y<.045?'#16181d':'boot',SHELL));
  const b0=new T.BoxGeometry(),panels=[[b0,'#1c2431',M4(0,.026,0,.117,.032,.311)]];
  for(const z of [-.118,-.08,-.042,-.004,.034,.072,.11,.14])panels.push([b0,'#303a43',M4(0,.01,z,.123,.016,.018)]);
  for(const z of [.052,.108])panels.push([b0,'#313b47',M4(0,.147,z,.108,.013,.024)],[b0,'#d0d7dc',M4(s*.037,.157,z,.047,.01,.014)]);
  hardware(sg,panels);
  for(const section of sg.children.slice(beforeBoot))section.userData.boot=true;
  // The upper cuff hinges at the ankle and follows the shin, so the leg always stays inside the boot.
  const cu=new T.Group();skel.add(cu);SK.cuff.push(cu);
  const cf=new T.CylinderGeometry(.075,.086,.25,14);cf.translate(0,.085,-.006);cu.add(part(cf,()=>'boot',SHELL));
  const strap=new T.CylinderGeometry(.08,.082,.032,14,1,true);strap.translate(0,.18,-.004);cu.add(part(strap,()=>'acc'));
  const straps=[];
  for(const y of [.022,.079,.135]){
   straps.push([b0,'#242f39',M4(0,y,.07,.111,.023,.02)],[b0,'#ccd5de',M4(s*.023,y,.082,.084,.013,.008)],[b0,'#8797a0',M4(s*.065,y,.059,.014,.022,.054,0,0,-.1*s)])
  }
  hardware(cu,straps)
 }
 // Padded shell seams, dual shoulder straps and an avalanche pack.
 const detail=(parent,g,key,x,y,z,rot=0,material=BODY)=>{
  const mesh=part(g,()=>key,material);mesh.position.set(x,y,z);mesh.rotation.z=rot;parent.add(mesh);return mesh
 };
 for(const side of [-1,1]){
  tagKp(detail(che,new T.BoxGeometry(.023,.307,.035),'acc',side*.096,.16,-.229,side*.07),'pack');
  tagKp(detail(che,new T.SphereGeometry(1,16,10).scale(.044,.109,.045),'gaiter',side*.126,.125,-.188),'pack');
  const pad=tagKp(detail(hd,new T.CylinderGeometry(.056,.051,.036,20),'gaiter',side*.112,.071,-.014),'helmet');pad.rotation.z=PI/2;
  tagKp(detail(hd,new T.BoxGeometry(.012,.017,.065),'acc',side*.132,.071,-.015),'helmet');
  for(let j=0;j<3;j++)tagKp(detail(hd,new T.SphereGeometry(1,10,6).scale(.009,.006,.023),'#192137',side*.052,.237,-.054+j*.045),'helmet')
 }
 tagKp(detail(che,new T.BoxGeometry(.013,.31,.013),'acc',0,.17,.147),'tight');
 tagKp(detail(che,new T.SphereGeometry(1,22,12).scale(.106,.102,.036),'yoke',0,.135,-.244),'pack');
 for(let j=0;j<2;j++)tagKp(detail(che,new T.BoxGeometry(.077,.015,.013),'acc',0,.112+j*.044,-.281),'pack');
 tagKp(detail(che,new T.TorusGeometry(.136,.026,10,32),'yoke',0,.291,-.025),'tight').rotation.x=PI/2;
 for(const [i,sg] of SK.ski.entries()){
  const side=i?1:-1;
  for(const sign of [-1,1]){
   const path=new T.CatmullRomCurve3(Array.from({length:36},(_,k)=>{const z=-.82+k*.0475,u=z/.87,t=Math.max(0,(u-.7)/.3);
    return new V3(sign*.052*(.84+.16*u*u)*(1-t*t*.49),.013+.12*t*t,z)}));
   detail(sg,new T.TubeGeometry(path,36,.004,6,false),'#c7d8e9',0,0,0,0,SHELL)
  }
  for(let j=0;j<4;j++)detail(sg,new T.BoxGeometry(.083,.004,.025),j%2?'acc':'#f3f6fa',0,.026,.39+j*.052,0,SHELL).rotation.y=side*.22;
  detail(sg,new T.BoxGeometry(.031,.005,.20),'yoke',0,.028,.32,0,SHELL);
  detail(sg,new T.BoxGeometry(.079,.028,.057),'acc',0,.067,.242,0,SHELL)
 }
 // Outfit cuts (since 1.7.37): extra skinned layers and add-on parts that only some outfits wear (see kitShows).
 const CLOTH2=CLOTH.clone();CLOTH2.side=T.DoubleSide;CLOTH2.skinning=true;CLOTH2.onBeforeCompile=CLOTH.onBeforeCompile;
 const layer=(k,build,mat=CLOTH2,uv=null)=>{P3=[];KEY=[];SI=[];SW=[];IDX=[];CL=[];RS=[];build();
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P3,3));g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(P3.length),3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(SW,4));g.setAttribute('aCl',new T.Float32BufferAttribute(CL,4));g.setAttribute('aRs',new T.Float32BufferAttribute(RS,3));g.setIndex(IDX);g.computeVertexNormals();
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const m=new T.SkinnedMesh(g,mat);m.frustumCulled=false;m.castShadow=true;skel.add(m);m.bind(body.skeleton,new T.Matrix4());SKINX.push({geo:g,keys:KEY.slice(),mesh:m});return tagKp(m,k)};
 layer('tight',()=>{for(const f of [...arms,...legs])f()},CLOTH);
 // Garments since 1.8.4: cut as real pieces. garment() describes a tube of cloth by its rings [height, half width, half depth,
 // centre, squareness]; shell() sews it, patch() puts a padded panel, pocket or seam on it, band() a ring around it.
 const NS=MOBILE?14:26,STEP=MOBILE?.07:.034;
 const garment=o=>{const pr=o.prof,val=(j,i)=>pr[i][j]??(j===3?0:2);
  const tan=(j,i)=>{const p=pr[i-1],q=pr[i+1],y=pr[i][0];return !p||!q||y-p[0]<1e-4||q[0]-y<1e-4?0:(val(j,i+1)-val(j,i-1))/(q[0]-p[0])};
  o.ring=y=>{let i=0;while(i<pr.length-2&&pr[i+1][0]<y)i++;const y0=pr[i][0],d=pr[i+1][0]-y0,t=d<1e-4?0:clamp((y-y0)/d,0,1),t2=t*t,t3=t2*t;
   return [1,2,3,4].map(j=>(2*t3-3*t2+1)*val(j,i)+(t3-2*t2+t)*d*tan(j,i)+(3*t2-2*t3)*val(j,i+1)+(t3-t2)*d*tan(j,i+1))};
  o.ys=[pr[0][0]];for(let i=1;i<pr.length;i++){const y0=pr[i-1][0],d=pr[i][0]-y0,n=Math.max(1,Math.ceil(d/STEP-.01));if(d<1e-4)continue;for(let k=1;k<=n;k++)o.ys.push(y0+d*k/n)}
  o.at=(y,a,off)=>{const [rx,rz,zc,pe]=o.ring(y),sa=Math.sin(a),ca=Math.cos(a),e=2/pe,x=Math.sign(sa)*Math.abs(sa)**e*rx,z=Math.sign(ca)*Math.abs(ca)**e*rz,c=o.crease(y),q=o.seed,
   f=o.fold*(c*(.65*noise(ca*1.7+q,y*23+sa*1.9)+.3*noise(sa*3.1+q,y*39+ca))+(1-c)*.7*noise(sa*4.1+q,ca*4.1+y*3.4)),k=1+(f+off)/(Math.hypot(x,z)||1);return [x*k,y,z*k+zc]};
  return o};
 const put=(o,y,a,off,key)=>{const p=o.at(y,a,off);v.set(...p).applyMatrix4(o.bind);P3.push(v.x,v.y,v.z);KEY.push(key);RS.push(...p);CL.push(o.flap(y,a),Math.min(1,o.crease(y)),o.seed*3.7,o.fabric??1);
  const w=o.w(y,p[0],p[2]).filter(q=>q[1]>1e-4).sort((m,n)=>n[1]-m[1]).slice(0,4),t=w.reduce((m,n)=>m+n[1],0);for(let i=0;i<4;i++){SI.push(w[i]?w[i][0]:0);SW.push(w[i]?w[i][1]/t:0)}};
 const weave=(base,R,C,wrap)=>{const cols=wrap?C:C-1,n=C;for(let r=0;r<R-1;r++)for(let i=0;i<cols;i++){const p=base+r*n+i,q=base+r*n+(i+1)%n,c=p+n,d=q+n;IDX.push(p,q,c,q,d,c)}};
 const between=(o,y0,y1)=>[y0,...o.ys.filter(y=>y>y0+.004&&y<y1-.004),y1];
 const shell=(o,key)=>{const base=P3.length/3;for(const y of o.ys)for(let i=0;i<NS;i++)put(o,y,i/NS*TAU,0,key);weave(base,o.ys.length,NS,true)};
 const band=(o,y0,y1,h,key)=>{const base=P3.length/3,ys=between(o,y0,y1);ys.unshift(y0);ys.push(y1);ys.forEach((y,r)=>{for(let i=0;i<NS;i++)put(o,y,i/NS*TAU,r&&r<ys.length-1?h:-.002,key)});weave(base,ys.length,NS,true)};
 const patch=(o,y0,y1,a0,a1,h,key)=>{const base=P3.length/3,ys=between(o,y0,y1),fn=typeof a0==='function',mid=fn?0:(a0+a1)/2,g=TAU/NS,as=[];
  if(fn)as.push(-a1,-a1,-a1*.4,a1*.4,a1,a1);else{as.push(a0,a0);for(let k=Math.ceil(a0/g);k*g<a1;k++)if(k*g>a0+.03&&k*g<a1-.03)as.push(k*g);as.push(a1,a1)}
  ys.unshift(y0);ys.push(y1);ys.forEach((y,r)=>as.forEach((q,i)=>put(o,y,(fn?a0(y):0)+q,r&&r<ys.length-1&&i&&i<as.length-1?h:-.002,key)));weave(base,ys.length,as.length,false)};
 const bump=(y,c,w)=>Math.exp(-(((y-c)/w)**2));
 // Weights: cloth parts take over toward the loose end. The front of a trouser leg rests on the shin, the back swings free.
 const legW=(s,sway)=>(y,x,z)=>{const it=BI.th[s>0?0:1],is=BI.sh[s>0?0:1],hip=1-sstep(-.05,.14,y),k=sstep(.33,.52,y),c=sway*sstep(.28,.72,y)*(1-.55*clamp(z/.1,0,1));return [[BI.pel,hip],[it,(1-hip)*(1-k)],[is,(1-hip)*k*(1-c)],[BI.cl[s>0?0:1],(1-hip)*k*c]]};
 const armW=(s,sway)=>y=>{const u=sstep(-.035,.09,y),k=sstep(.22,.36,y),c=sway*sstep(.22,.44,y);return [[BI.che,1-u],[BI.ua[s>0?0:1],u*(1-k)],[BI.fa[s>0?0:1],u*k*(1-c)],[BI.ca[s>0?0:1],u*k*c]]};
 // A jacket hem hangs over the thighs and moves with them, so the trousers never poke through.
 const torsoW=sway=>(y,x,z)=>{const ch=sstep(.06,.27,y),w=sstep(.03,.2,-y)*lerp(.25,.8,sstep(-.05,.09,z)),q=sstep(-.07,.07,x),c=sway*sstep(.14,-.16,y);
  return [[BI.che,ch],[BI.pel,(1-ch)*(1-w)*(1-c)],[BI.hem,(1-ch)*(1-w)*c],[BI.th[0],w*q],[BI.th[1],w*(1-q)]]};
 const legBind=s=>frameMat(new T.Matrix4(),new V3(s*LEN.hipX,LEN.hipY,0),DN,FW),armBind=s=>frameMat(new T.Matrix4(),new V3(s*LEN.shX,LEN.lum+LEN.chest+LEN.shY,-.01),DN,BK);
 const sides=fn=>{for(const s of[1,-1])fn(s)};
 // Regular ski trousers: straight over the boots, reinforced knees, side stripe, cargo pockets.
 layer('trs',()=>sides(s=>{const o=garment({seed:3+s,fold:.011,bind:legBind(s),w:legW(s,.85),flap:y=>.1+.5*sstep(.3,.72,y),crease:y=>.25+.75*Math.max(bump(y,.43,.1),bump(y,.7,.06)*.9),
   prof:[[-.075,.088,.092,-.004],[0,.1,.108,0],[.1,.112,.12,.002],[.25,.109,.116,.004],[.37,.102,.111,.01],[.44,.101,.11,.013],[.53,.102,.108,.005],[.63,.108,.113,-.003],[.71,.113,.118,-.008],[.745,.114,.119,-.008],[.757,.107,.112,-.008]]}),out=-s*PI/2;
  shell(o,'pants');patch(o,.33,.53,-.72,.72,.005,'knee');patch(o,.15,.735,()=>out,.13,.0035,'stripe');band(o,.7,.744,.004,'cuffp');
  patch(o,.2,.32,out-.5,out+.5,.011,'cargo');patch(o,.182,.224,out-.54,out+.54,.016,'cargof')}));
 // Baggy trousers: wide legs that stack over the boots and swing with every move.
 layer('baggy',()=>sides(s=>{const o=garment({seed:7+s,fold:.026,bind:legBind(s),w:legW(s,1),flap:y=>.25+.75*sstep(.18,.68,y),crease:y=>.2+.75*Math.max(bump(y,.44,.1)*.8,bump(y,.72,.075)),
   prof:[[-.08,.088,.092,-.004],[0,.104,.112,0],[.09,.121,.13,.002],[.18,.138,.146,.003],[.25,.143,.151,.003],[.37,.141,.15,.008],[.46,.143,.152,.008],[.57,.151,.159,0],[.67,.158,.167,-.008],[.75,.162,.171,-.012],[.785,.158,.167,-.012],[.797,.15,.158,-.012]]}),out=-s*PI/2;
  shell(o,'pants');patch(o,.17,.77,()=>out,.085,.004,'stripe');band(o,.752,.784,.004,'cuffp');
  patch(o,.27,.41,out-.46,out+.46,.012,'cargo');patch(o,.25,.295,out-.5,out+.5,.017,'cargof');patch(o,.33,.54,-.55,.55,.005,'knee')}));
 const torsoCut=(prof,sway,fold,seed)=>garment({seed,fold,bind:new T.Matrix4(),w:torsoW(sway),flap:y=>.1+.7*sstep(.2,-.2,y),crease:y=>.15+.6*Math.max(bump(y,.04,.07),bump(y,-.16,.05)*.6),prof});
 const JKT=[[-.222,.194,.172,.006,2.3],[-.208,.212,.188,.008,2.3],[-.17,.216,.188,.008,2.3],[-.08,.212,.173,.004,2.35],[.03,.205,.158,0,2.4],[.13,.201,.151,.002,2.45],[.25,.203,.151,.004,2.5],[.35,.208,.151,.003,2.6],[.44,.207,.141,-.002,2.8],[.495,.192,.125,-.008,2.6],[.53,.15,.11,-.005,2.2],[.552,.114,.104,.002,2],[.6,.109,.103,.006,2],[.628,.105,.1,.008,2]];
 const trims=(o,hem,wide=1)=>{ // what every jacket has: yoke, side panels, storm flap and zip, pockets, hem, collar
  band(o,.372,.535,.004,'yoke');patch(o,hem+.05,.366,PI/2-.42,PI/2+.42,.0035,'side');patch(o,hem+.05,.366,-PI/2-.42,-PI/2+.42,.0035,'side');
  band(o,hem+.004,hem+.046,.005,'hem');band(o,.553,.622,.004,'collar');
  patch(o,hem+.008,.615,-.15,.15,.0065,'jacket');patch(o,hem+.01,.62,-.035,.035,.011,'zip');
  for(const s of[1,-1]){patch(o,-.085,.06,y=>s*(.62+.9*(y+.085)),.085,.011,'flapk');patch(o,-.08,.052,y=>s*(.66+.9*(y+.08)),.016,.0135,'zip')}
  patch(o,.19,.35,()=>.5,.022,.0075,'zip')};
 const sleeves=(G,sway,fold)=>sides(s=>{const o=garment({seed:13+s,fold,bind:armBind(s),w:armW(s,sway),flap:y=>.1+.42*sstep(.12,.42,y)*sway,crease:y=>.25+.7*Math.max(bump(y,.29,.08),bump(y,.45,.05)*.8),prof:G}),out=s*PI/2;
  shell(o,'slv');patch(o,-.02,.13,out-1.15,out+1.15,.0045,'shoulder');patch(o,.135,.47,()=>out,.14,.0035,'slvs');patch(o,.22,.37,-.75,.75,.0045,'elbow');band(o,.452,.492,.005,'cuffj');patch(o,.458,.488,out-.35,out+.35,.011,'acc')});
 const SLV=[[-.05,.05,.052],[-.012,.072,.079],[.06,.08,.083],[.15,.075,.078],[.24,.069,.072],[.29,.071,.072],[.36,.067,.067],[.43,.066,.066],[.485,.063,.063],[.502,.058,.058],[.508,.05,.05]];
 const widen=(G,k,kz=k)=>G.map(([y,x,z,...r])=>[y,x*k,z*kz,...r]);
 layer('jkt',()=>{const o=torsoCut(JKT,.8,.011,21);shell(o,'jacket');trims(o,-.222)});
 layer('slv',()=>sleeves(SLV,.7,.009));
 // Oversized hoodie cut: dropped, roomy, long.
 const LOO=[[-.275,.205,.186,.004,2.3],[-.26,.236,.216,.006,2.3],[-.21,.244,.222,.006,2.3],[-.1,.238,.2,.004,2.35],[.03,.231,.186,0,2.4],[.14,.227,.178,0,2.45],[.26,.225,.172,.002,2.5],[.36,.223,.165,.002,2.6],[.44,.216,.15,-.003,2.8],[.495,.196,.13,-.008,2.6],[.53,.153,.113,-.005,2.2],[.552,.118,.108,.002,2],[.6,.113,.107,.006,2],[.622,.109,.104,.008,2]];
 layer('loose',()=>{const o=torsoCut(LOO,1,.021,27);shell(o,'jacket');band(o,-.272,-.222,.005,'hem');band(o,.553,.616,.004,'collar');band(o,.395,.535,.004,'yoke');
  patch(o,-.268,.61,-.03,.03,.009,'zip');
  for(const s of[1,-1])patch(o,-.16,.03,y=>s*(.55-.9*(y+.06)),.22,.012,'flapk');sleeves(widen(SLV,1.16),1,.014)});
 // Long expedition parka down to mid-thigh, with a drawcord waist and quilting lines.
 const COA=[[-.305,.232,.206,-.008,2.1],[-.29,.25,.222,-.008,2.1],[-.2,.243,.212,-.006,2.1],[-.08,.228,.19,-.002,2.2],[.02,.217,.172,0,2.35],[.06,.212,.164,0,2.4],[.13,.215,.164,.002,2.45],[.25,.216,.162,.004,2.5],[.36,.217,.159,.002,2.6],[.44,.212,.147,-.003,2.8],[.495,.195,.128,-.008,2.6],[.53,.152,.112,-.005,2.2],[.552,.116,.106,.002,2],[.6,.111,.105,.006,2],[.628,.107,.102,.008,2]];
 layer('coat',()=>{const o=torsoCut(COA,1,.014,33);shell(o,'jacket');trims(o,-.305);band(o,.048,.07,.006,'hem');
  for(const s of[1,-1])for(const b of[0,PI])patch(o,-.25,-.11,b+s*.72-.3,b+s*.72+.3,.013,'flapk')});
 // Straps of the pack run over the jacket and follow it.
 layer('straps',()=>{const o=torsoCut(widen(COA,.985),0,0,33);o.flap=()=>0;o.fabric=.3;for(const s of[1,-1]){patch(o,.1,.5,y=>s*(.66-.35*(y-.1)),.105,.02,'pack');patch(o,.3,.33,y=>s*.6,.14,.027,'acc')}patch(o,.262,.282,-.6,.6,.022,'acc')});
 // Jesper Tjäder (redone in 1.8.1, cut new in 1.8.4): a long, roomy blue anorak with a navy chest band, hood, face mask and camera.
 const AN0=[[-.245,.212,.19,.03,2.3],[-.23,.236,.214,.032,2.3],[-.18,.241,.217,.03,2.3],[-.08,.234,.199,.016,2.4],[.03,.228,.183,.003,2.45],[.145,.222,.174,0,2.5],[.245,.22,.17,0,2.55],[.36,.218,.163,-.002,2.7],[.45,.212,.147,-.006,2.8],[.5,.196,.131,-.01,2.6],[.535,.146,.113,-.008,2.2],[.555,.108,.104,0,2],[.6,.106,.102,.004,2]];
 const ano=torsoCut(AN0,1,.013,41);
 layer('anorak',()=>{const o=ano;shell(o,'jacket');band(o,.145,.245,.004,'acc');band(o,-.242,-.2,.005,'#0c47a3');band(o,.553,.596,.004,'#0c47a3');patch(o,.25,.59,-.03,.03,.01,'#0b1220');
  patch(o,-.13,.12,-.62,.62,.012,'jacket');patch(o,.085,.128,-.64,.64,.018,'#0c47a3');
  sleeves(widen(SLV,1.12),1,.014)});
 // The print follows the cloth: band lettering and a peak above it, on the chest and on the back.
 {const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');
  // Upper half: front, lower half: back. Each shows the jacket from 14 to 36 cm above the hips.
  const peak=(cx,cy,h)=>{x.beginPath();x.moveTo(cx,cy-h);x.lineTo(cx+h*.62,cy+h*.1);x.lineTo(cx+h*.16,cy-h*.12);x.lineTo(cx-h*.1,cy+h*.28);x.lineTo(cx-h*.05,cy-h*.18);x.lineTo(cx-h*.5,cy+h*.05);x.closePath();x.fill()};
  x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  const word=(y,size,gap)=>{x.font='700 '+size+'px "Barlow Condensed",Arial';const t='FREERIDE',w=[...t].map(q=>x.measureText(q).width+gap);let at=512-w.reduce((a,b)=>a+b,0)/2;[...t].forEach((q,i)=>{x.fillText(q,at+w[i]/2,y);at+=w[i]})};
  word(195,88,24);peak(590,104,74);
  word(451,92,30);peak(512,340,86);
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  const PR=CLOTH.clone();PR.skinning=true;PR.map=map;PR.transparent=true;PR.depthWrite=false;PR.alphaTest=.08;PR.polygonOffset=true;PR.polygonOffsetFactor=-2;PR.onBeforeCompile=Cloth.compile;
  const uv=[];
  layer('anorak',()=>{for(const back of[0,1]){const base=P3.length/3,NX=24,YS=between(ano,.145,.36);
   for(const y of YS)for(let i=0;i<=NX;i++){put(ano,y,(back?PI:0)+(i/NX-.5)*1.9,y<.246?.0065:.005,'#ffffff');uv.push(i/NX,(back?0:.5)+(y-.145)/.215*.5)}
   weave(base,YS.length,NX+1,false)}},PR,uv).castShadow=false}
 // Only the race suit shows the slim body underneath; every other outfit hides its arms and legs.
 // Big hood resting on the back, black mask up to the goggles, small peak on the thigh.
 const ah=new T.SphereGeometry(1,20,14);ah.scale(.158,.125,.1);ah.rotateX(.42);ah.translate(0,.29,-.165);hoodB.add(tagKp(part(ah,(x,y,z)=>z>-.1&&y>.36?'#0c47a3':'jacket'),'anorak'));
 const ac=new T.TorusGeometry(.112,.034,10,28);ac.rotateX(PI/2);ac.scale(1,1,1.02);ac.translate(0,.302,-.016);che.add(tagKp(part(ac,()=>'jacket'),'anorak'));
 const mk=new T.SphereGeometry(.0905,20,12,0,TAU,PI*.45,PI*.55);mk.scale(.93,1.13,1.06);mk.translate(0,.106,.019);hd.add(tagKp(part(mk,()=>'gaiter'),'anorak'));
 const th0=new T.CircleGeometry(.024,3,PI/2);th0.rotateZ(PI);th0.translate(.018,.17,.139);BONES[BI.th[0]].add(tagKp(part(th0,()=>'acc'),'anorak'));
 // Helmet: silver sides, sun and bull lettering on the forehead, camera on top.
 for(const s of[1,-1]){const sd=new T.SphereGeometry(.1292,12,8,s>0?PI*.72:-PI*.12,PI*.4,PI*.2,PI*.3);sd.scale(1,1,1.13);sd.translate(0,.118,-.006);hd.add(tagKp(part(sd,(x,y)=>y>.188?'#ffc62b':'#b9c4d2',SHELL),'anorak'))}
 {const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#ffc62b';x.beginPath();x.arc(256,112,82,0,TAU);x.fill();
  x.textAlign='center';x.textBaseline='middle';x.font='italic 900 104px "Barlow Condensed",Arial';x.lineWidth=16;x.lineJoin='round';x.strokeStyle='#f4f7fb';x.strokeText('BLUE BULL',256,150);x.fillStyle='#1c49b8';x.fillText('BLUE BULL',256,150);
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  const g=new T.SphereGeometry(.1305,16,8,PI/2-.62,1.24,.62,.62);g.scale(1,1,1.13);g.translate(0,.118,-.006);hd.add(tagKp(new T.Mesh(g,new T.MeshStandardMaterial({map,transparent:true,alphaTest:.1,roughness:.4})),'anorak'))}
 const cm=new T.BoxGeometry(.052,.038,.032);cm.translate(0,.272,.03);hd.add(tagKp(part(cm,()=>'#14171d',SHELL),'anorak'));
 const cl=new T.CylinderGeometry(.012,.012,.008,14);cl.rotateX(PI/2);cl.translate(.012,.276,.049);hd.add(tagKp(part(cl,()=>'#5d6b80',SHELL),'anorak'));
 const cf0=new T.BoxGeometry(.026,.02,.03);cf0.translate(0,.25,.022);hd.add(tagKp(part(cf0,()=>'#22262e'),'anorak'));
 // Knit beanie with a turned-up cuff and a pompom.
 const bn=new T.SphereGeometry(.117,22,12,0,TAU,0,PI*.56);bn.scale(1,1.14,1.1);bn.translate(0,.12,-.012);
 hd.add(tagKp(part(bn,(x,y,z,kit)=>Math.sin(Math.atan2(x,z)*18)>.6?'#'+new T.Color(kit.helmet).multiplyScalar(.8).getHexString():'helmet'),'beanie'));
 const bc=new T.CylinderGeometry(.122,.12,.052,24,3,true);bc.scale(1,1,1.1);bc.translate(0,.122,-.012);hd.add(tagKp(part(bc,(x,y)=>Math.abs(y-.122)<.01?'acc':'helmet'),'beanie'));
 const pom=new T.IcosahedronGeometry(.043,2),pp=pom.attributes.position;for(let i=0;i<pp.count;i++){const q=new V3(pp.getX(i),pp.getY(i),pp.getZ(i)),n=1+.22*noise(q.x*90+3,q.y*90+q.z*70);pp.setXYZ(i,q.x*n,q.y*n,q.z*n)}
 pom.computeVertexNormals();pom.translate(0,.27,-.014);hd.add(tagKp(part(pom,()=>'acc'),'beanie'));
 // Hoodie hood lying on the shoulders, with drawstrings.
 const hood=new T.SphereGeometry(1,18,12);hood.scale(.15,.1,.085);hood.rotateX(.35);hood.translate(0,.3,-.155);hoodB.add(tagKp(part(hood,(x,y,z)=>z>-.08&&y>.33?'yoke':'jacket'),'hood'));
 for(const s of[1,-1]){const ds=new T.CylinderGeometry(.006,.006,.12,6);ds.translate(s*.045,.2,.186);che.add(tagKp(part(ds,(x,y)=>y<.15?'acc':'#f2f2f2'),'hood'))}
 // Downhill race helmet: chin guard and a dark vent grill.
 const chin=new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>{const a=-1.18+i*2.36/8;return new V3(Math.sin(a)*.13,.03+.018*(1-Math.cos(a)),Math.cos(a)*.148)}));
 hd.add(tagKp(part(new T.TubeGeometry(chin,26,.025,10,false),(x,y,z)=>Math.abs(x)<.035&&z>.12?'#1a1d22':'helmet',SHELL),'chin'));
 // Race bib with a start number, front and back.
 const bibC=document.createElement('canvas');bibC.width=128;bibC.height=128;{const x=bibC.getContext('2d');x.fillStyle='#f6f7f9';x.fillRect(0,0,128,128);x.fillStyle='#e8112d';x.fillRect(0,0,128,26);
  x.fillStyle='#fff';x.font='bold 17px sans-serif';x.textAlign='center';x.fillText('FREERIDE',64,19);x.fillStyle='#111827';x.font='bold 74px sans-serif';x.fillText('27',64,104)}
 const bibM=new T.MeshStandardMaterial({map:new T.CanvasTexture(bibC),roughness:.75,side:T.DoubleSide});bibM.map.encoding=T.sRGBEncoding;
 for(const s of[1,-1]){const b=new T.Mesh(new T.CylinderGeometry(.205,.205,.19,16,1,true,-.5,1),bibM);b.scale.set(1,1,.78);b.rotation.y=s>0?0:PI;b.position.set(0,.1,-s*.003);
  b.castShadow=true;che.add(tagKp(b,'bib'))}
 // Fur ruff around the collar.
 const fur=new T.TorusGeometry(.142,.05,10,40),fp=fur.attributes.position;
 for(let i=0;i<fp.count;i++){const x=fp.getX(i),y=fp.getY(i),z=fp.getZ(i),a=Math.atan2(y,x),cx=Math.cos(a)*.142,cy=Math.sin(a)*.142,n=1+.45*Math.max(0,noise(x*60+1,y*60+z*80));fp.setXYZ(i,cx+(x-cx)*n,cy+(y-cy)*n,z*n)}
 fur.computeVertexNormals();fur.rotateX(PI/2);fur.scale(1,1,1.12);fur.translate(0,.3,-.022);che.add(tagKp(part(fur,(x,y,z)=>noise(x*70,z*70+y*50)>.25?'#c9b996':'#eee5d2'),'fur'));
 // Big expedition pack with a lid, a rolled sleeping mat and an ice axe.
 const bp=new T.SphereGeometry(1,18,14);bp.scale(.172,.27,.118);bp.translate(0,.15,-.252);che.add(tagKp(part(bp,(x,y,z)=>y>.36?'acc':z<-.355&&Math.abs(x)<.09&&y<.2&&y>-.02?'yoke':'pack'),'bigpack'));
 const lid=new T.SphereGeometry(1,16,8);lid.scale(.16,.065,.125);lid.translate(0,.39,-.25);che.add(tagKp(part(lid,()=>'acc'),'bigpack'));
 const roll=new T.CylinderGeometry(.062,.062,.42,18,6);roll.rotateZ(PI/2);roll.translate(0,.47,-.245);che.add(tagKp(part(roll,x=>Math.abs(Math.abs(x)-.13)<.016?'#20262e':'#4fb0c6'),'bigpack'));
 const axe=new T.CylinderGeometry(.012,.014,.44,8);axe.rotateZ(.12);axe.translate(.165,.13,-.29);che.add(tagKp(part(axe,(x,y)=>y>.31?'#c9ced6':'#20262e',SHELL),'bigpack'));
 const pick=new T.BoxGeometry(.17,.024,.03);pick.rotateZ(.12);pick.translate(.19,.345,-.29);che.add(tagKp(part(pick,()=>'#c9ced6',SHELL),'bigpack'));

}

spinner.traverse(o=>{if(o.userData.kp)KPARTS.push(o)});
// Near-field perspective pass uses the same curved ski meshes and materials as the skier.
const nearScene=new T.Scene(),nearCam=new T.PerspectiveCamera(62,1,.025,6);
// One curved twin-tip deck with steel edges and two angled boot bindings.
const deck=new T.Group(),bindings=[],ankleSockets=[],bootGaiters=[];skel.add(deck);
function boardShape(w,h){
 const g=new T.BoxGeometry(w,h,1.58,16,1,112),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const z=p.getZ(i),t=Math.abs(z)/.79,r=Math.max(0,(t-.81)/.19);
  p.setXYZ(i,p.getX(i)*(.87+.16*t*t)*Math.sqrt(1-.99*r*r),p.getY(i)+r*r*.105,z)
 }
 g.computeVertexNormals();return g
}
const basePlate=part(boardShape(.335,.017),()=>'#a5bacd',SHELL);basePlate.position.y=.011;deck.add(basePlate);
const topPlate=part(boardShape(.326,.012),deckColor,SHELL);topPlate.position.y=.025;deck.add(topPlate);
// Bindings, boot sockets and the inverse-kinematics targets use one local frame.
for(let k=0;k<2;k++){
 const boot=new T.Group(),side=k?-1:1;
 boot.position.set(0,.031,-side*.254);boot.rotation.y=PI/2+side*(k?.29:.22);
 deck.add(boot);bindings.push(boot);
 function piece(g,key,y,z=0,rx=0){
  const m=part(g,(_x,_y,_z,_o,e)=>key==="trim"?palette[e.trim][1]:key,SHELL);m.position.set(0,y,z);m.rotation.x=rx;boot.add(m);return m
 }
 piece(new T.BoxGeometry(.152,.023,.292),'#18202d',.012);
 const sole=new T.CylinderGeometry(1,1,.031,20);sole.scale(.075,1,.149);
 piece(sole,'#0e1520',.037);
 const toe=new T.SphereGeometry(1,18,12);toe.scale(.073,.064,.144);piece(toe,'boot',.091,.002);
 const upper=new T.CylinderGeometry(.076,.071,.152,18);upper.scale(.94,1,1.08);piece(upper,'boot',.145,-.047,.17);
 const heel=new T.CylinderGeometry(.086,.08,.146,14,1,true,PI*.56,PI*.88);heel.scale(1,1,.91);
 piece(heel,'#202938',.125,-.059,.18);
 for(const [z,y,angle] of [[.082,.141,.32],[-.008,.173,.58]]){
  const band=new T.CylinderGeometry(.078,.078,.04,16,1,true,-1.45,2.9);
  piece(band,'#293849',y-.065,z,angle-PI/2);
  piece(new T.BoxGeometry(.086,.018,.037),"trim",y,z,angle)
 }
 const b=new T.BoxGeometry(),clips=[];
 for(const a of [-1,1]){
  clips.push([b,'#2d3743',M4(a*.069,.134,-.102,.021,.205,.048,0,.255)],
   [new T.CylinderGeometry(.013,.013,.014,12),'#d0dce1',M4(a*.079,.093,-.061,1,1,1,0,0,PI/2)]);
  for(const [z,y] of [[.078,.117],[-.012,.148]]){
   clips.push([b,'#a8b5bc',M4(a*.066,y,z,.023,.026,.037,0,.42)],[b,'#38404c',M4(a*.074,y+.009,z,.012,.011,.052,0,.42)])
  }
 }
 for(const y of [.17,.206,.24])clips.push([b,'#343f49',M4(0,y,-.134+.26*(y-.15),.137,.022,.022,0,.265)]);
 hardware(boot,clips);
 const socket=new V3(0,.151,-.044);ankleSockets.push(socket);
 const gaiter=part(new T.CylinderGeometry(.087,.071,1,16),(_x,y)=>y<-.24?'boot':'gaiter',BODY);
 skel.add(gaiter);bootGaiters.push(gaiter)
}
const nearBoard=new T.Group();nearBoard.add(basePlate.clone(),topPlate.clone(),...bindings.map(b=>{const m=b.clone();m.children.splice(3);return m}));nearScene.add(nearBoard);
// The sled stays at the station during a chairlift or gondola ride; walkers never have skis on.
function bootsOnly(sk,on){
 for(const group of sk.ski)for(const m of group.children)if(!m.userData.boot)m.visible=!on
}
let bootDisplay=false;
function showEquipment(){
 const cab=P.mode==='lift'&&P.lift?.kind==='cabin';
 const standing=cab||gear.board===3||gear.board===2;
 if(bootDisplay!==standing){bootsOnly(SK,standing);bootDisplay=standing}
 deck.visible=nearBoard.visible=gear.board===1&&!cab;bootGaiters.forEach(m=>m.visible=gear.board===1&&!cab);if(typeof showSled==="function")showSled();
 for(let i=0;i<2;i++){SK.ski[i].visible=SK.cuff[i].visible=!gear.board||standing;blades[i].visible=!gear.board}
 for(const m of SK.pole)m.visible=!gear.board&&!cab
}
function applyGear(k){
 const outfit=k.outfit,g=safeGear(k),want=OUTFITS[outfit]&&OUTFITS[outfit]!==OUT,changed=want&&wearKit(outfit),locked=want&&!changed;

 const same=Object.keys(g).every(key=>g[key]===gear[key]);
 gear=g;store.set('alpinGear7',gear);trackReset('me');
 if(!same){repaint();showEquipment();photos.length=0;shots.length=0}
 toast(locked?kitNeed(OUTFITS[outfit]):SPORTS[gear.board]+(gear.board===3?' · W walk · Shift run · Space jump':' · '+patterns[gear.style])+(changed?' · '+OUT.name:''))
}
const blades=SK.ski.map(ski=>{const copy=ski.clone(false);for(const item of ski.children)if(!item.userData.boot)copy.add(item.clone());nearScene.add(copy);return copy});
const rimLight=new T.DirectionalLight(0xffdfbd,2.15);rimLight.position.set(-2,3,-2);
const nearHemi=new T.HemisphereLight(0xe0f3ff,0x849abe,1.08);nearScene.add(rimLight,nearHemi);
// The close camera has its own articulated sleeves, boots and pole grips.
const povHands=[];
function closePart(parent,g,key,x=0,y=0,z=0,material=BODY){
 const m=part(g,()=>key,material);m.position.set(x,y,z);parent.add(m);return m
}
for(const side of [-1,1]){
 const hand=new T.Group(),pole=new T.Group();nearScene.add(hand);hand.add(pole);povHands.push({hand,pole,side});
 const path=new T.CatmullRomCurve3([new V3(.18*side,-.23,.37),new V3(.084*side,-.084,.18),new V3(.03*side,-.029,.064)]);
 closePart(hand,new T.TubeGeometry(path,16,.077,18,false),'jacket');
 for(const [z,r,key,w] of [[.11,.079,'yoke',.054],[.077,.077,'acc',.013],[.057,.068,'gaiter',.032]]){
  const ring=closePart(hand,new T.CylinderGeometry(r,r*.97,w,20),key,side*z*.45,-z*.43,z);
  ring.quaternion.setFromUnitVectors(UPV,new V3(side*.45,-.43,1).normalize())
 }
 const oval=(x,y,z,rx,ry,rz,key)=>closePart(hand,new T.SphereGeometry(1,18,12).scale(rx,ry,rz),key,x*side,y,z);
 // The knuckles sit on the outside of the grip. Fingers curl forward, then inward.
 oval(.023,-.003,.009,.048,.061,.061,'glove').rotation.z=side*.19;
 oval(.026,.019,.027,.039,.037,.04,'gaiter');
 const tube=(parent,points,r,key,seg=14)=>{
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new V3(side*x,y,z)));
  return closePart(parent,new T.TubeGeometry(path,seg,r,9,false),key)
 };
 for(let i=0;i<4;i++){
  const y=.035-.023*i,short=i===3?.008:0,r=.013-i*.00047;
  const x=-.027+short;
  tube(hand,[[.041,y,.008],[.039,y+.004,-.027],[.024,y,-.051+short],[.002,y-.002,-.059+short],[x,y-.006,-.043+short],[x-.003,y-.008,-.027]],r,'glove');
  oval(x-.003,y-.008,-.027,r,r,r,'glove');
  tube(hand,[[.051,y+.004,-.015],[.047,y+.004,-.036+short],[.033,y+.002,-.053+short]],.0022,'gaiter',7)
 }
 tube(hand,[[.019,-.02,.052],[-.012,-.009,.033],[-.032,.021,.007],[-.036,.039,-.019],[-.023,.04,-.037]],.018,'glove');
 oval(-.023,.04,-.037,.018,.018,.018,'glove');
 tube(hand,[[-.033,.001,.031],[-.045,.019,.012],[-.052,.035,-.008]],.002,'gaiter');
 tube(hand,[[.054,.031,-.018],[.062,.019,.008],[.061,-.008,.034],[.057,-.024,.048]],.0033,'acc');
 closePart(hand,new T.BoxGeometry(.046,.026,.008),'gaiter',side*.034,-.025,.072).rotation.z=side*.32;
 closePart(hand,new T.BoxGeometry(.029,.006,.009),'acc',side*.035,-.024,.074).rotation.z=side*.32;
 closePart(pole,new T.CylinderGeometry(.019,.016,.155,18),'#162130',0,-.006,-.025);
 closePart(pole,new T.CylinderGeometry(.023,.021,.013,18),'acc',0,.068,-.025);
 closePart(pole,new T.SphereGeometry(1,16,8).scale(.022,.008,.022),'#28333d',0,.076,-.025);
 closePart(pole,new T.CylinderGeometry(.009,.005,1.04,12),'#394455',0,-.599,-.025,SHELL);
 for(const d of [.104,.135,.285])closePart(pole,new T.CylinderGeometry(.01,.01,.014,14),'acc',0,-d,-.025);
 const strap=new T.CatmullRomCurve3([new V3(0,.06,-.02),new V3(side*.058,.048,.014),new V3(side*.086,.008,.075),new V3(side*.055,-.075,.07),new V3(0,-.064,-.02)]);
 closePart(pole,new T.TubeGeometry(strap,22,.006,6,false),'#182330');
}
function renderSkis(){
 if(camMode!==3||spec||P.mode==='lift'&&P.lift.kind!=='tow'||P.mode==='crash')return;
 nearCam.aspect=cam.aspect;nearCam.updateProjectionMatrix();
 const edge=P.edge,air=P.mode==='air',speed=clamp(P.v.length()/32,0,1),lean=clamp(AN.phi,-1,1);
 const bounce=AN.land*.047+Math.sin(time*8)*AN.wob*.014;
 const bob=.0035*Math.sin(time*10)*speed+bounce+.032*P.charge+.025*P.tuck;
 const brake=air?0:AN.brakeYaw,turn=clamp(edge*.51+lean*.49,-1,1),fold=AN.tuck;
 const square=Math.abs(Math.sin(brake)),rail=P.mode==='grind'?AN.slide:0;
 nearBoard.visible=gear.board===1;
 nearBoard.position.set(.03-turn*.083,-.565+bob+.064*fold-.047*square,-.49-.55*square-.2*Math.abs(rail));
 nearBoard.rotation.set(.025-.12*fold+AN.land*.074,PI+.115*(1-square)+turn*.235+brake+rail,turn*.38+brake*.145,'YXZ');
 blades.forEach((ski,i)=>{
  const sign=i?1:-1,inside=Math.max(0,sign*turn),push=P.pushPh<1?Math.sin(PI*P.pushPh):0;
  ski.visible=!gear.board;
  ski.position.set(sign*(.142+fold*.058+P.brake*.053)-turn*.059,-.565+bob+inside*.043+fold*.064+sign*.003*Math.sin(time*14)*speed,-.47-sign*turn*.095-sign*push*.061-.18*square);
  ski.rotation.set(.008-.095*fold+.065*AN.land+speed*.006*Math.cos(time*9+i),PI-sign*(hill.active?.21:.045)+turn*.19+brake*.44+rail*.56+sign*AN.grabW*.15,-turn*.55+sign*.035,'YXZ')
 });
 const driving=isSled()&&P.mode!=='lift';nearCam.fov=cam.fov;nearCam.updateProjectionMatrix();Cockpit.show(driving);
 if(!driving)for(let i=0;i<2;i++){
  const {hand,pole,side}=povHands[i],plant=AN.pole[i],swing=Math.sin(time*5+i*PI)*speed;
  const jog=gear.board===3?(AN.stride||0):0;
  hand.visible=!gear.board||gear.board===1||gear.board===3;pole.visible=!gear.board;
  const reach=gear.board?.466:.447;
  hand.position.set(side*nearCam.aspect*reach-.049*turn,-(gear.board?.447:.389)+bob*.55+.025*swing+.069*plant+.045*side*turn-.067*P.tuck,-.91-.11*plant+.035*swing);
  hand.rotation.set(.12+.21*plant,side*.18,-side*(gear.board?.69:.29)+turn*.3,'YXZ');
  if(gear.board===3){
   const push=side*Math.sin(AN.gait||0)*jog;
   hand.position.set(side*(nearCam.aspect*.432-.113*jog),-.57+.173*jog+.077*push+bob,-.91-.17*push);
   hand.rotation.set(-.31+.3*push,side*.41,-side*.54)
  }
  if(gear.board===1){hand.position.y+=side*.119*lean+.05*fold;hand.rotation.y=side*.63}
  pole.rotation.set(.28+plant*.62,-side*.1,side*.31+turn*.16);
 }
 // With picture effects on, the depth of the world is still needed afterwards: skis and hands get the nearest slice instead.
 const g=Look.on?renderer.getContext():null;
 renderer.autoClear=false;try{if(g)g.depthRange(0,.004);else renderer.clearDepth();renderer.render(nearScene,nearCam)}finally{renderer.autoClear=true;if(g)g.depthRange(0,1)}

}
const footprint=new T.Mesh(new T.PlaneGeometry(1.6,2.7),new T.ShaderMaterial({
 transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-2,
 uniforms:{power:{value:.28}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;uniform float power;void main(){vec2 p=v-.5;gl_FragColor=vec4(.047,.105,.19,power*(1.-smoothstep(.015,.245,dot(p,p))));}'
}));
footprint.geometry.rotateX(-PI/2);scene.add(footprint);
function contactShade(){
 const x=P.p.x,z=P.p.z,y=hAt(x,z),above=Math.max(0,P.p.y-y);
 footprint.visible=above<3&&P.mode!=='lift'&&camMode!==3;
 if(!footprint.visible)return;
 footprint.position.set(x,y+.045,z);groundQuat(P.yaw,normalAt(x,z,tv4),footprint.quaternion);
 footprint.material.uniforms.power.value=(Look.level>1?.13:.33)*(1-sstep(.04,3,above));footprint.scale.setScalar(1+above*.3)
}
// Side view of the snowmobile for the gear picker, in the chosen base and accent colours.
function sledSvg(base,trim){
 const treads=Array.from({length:14},(_,i)=>'<rect x="'+(78+i*16)+'" y="104" width="8" height="5" rx="1" fill="#0c1118"/>').join('');
 return '<g stroke-linejoin="round">'
  +'<rect x="70" y="80" width="238" height="30" rx="15" fill="#1b2330" stroke="#7d8a9c" stroke-width="2"/>'+treads
  +[92,152,212,282].map(x=>'<circle cx="'+x+'" cy="95" r="'+(x===92||x===282?11:8)+'" fill="#3a4656" stroke="#596678" stroke-width="2"/>').join('')
  +'<path d="M372 76 L392 104" stroke="#9aa8ba" stroke-width="7" stroke-linecap="round"/>'
  +'<path d="M318 108 H446 Q474 108 478 90" fill="none" stroke="#c4cfdc" stroke-width="7" stroke-linecap="round"/>'
  +'<path d="M58 84 L66 60 L196 58 L236 46 L306 40 Q402 36 458 70 L448 86 L58 86 Z" fill="'+base+'" stroke="#dbe6f2" stroke-width="2.5"/>'
  +'<path d="M214 64 L306 52 Q384 50 438 72 L430 79 L220 76 Z" fill="'+trim+'"/>'
  +'<path d="M66 72 L196 70" stroke="'+trim+'" stroke-width="6" stroke-linecap="round"/>'
  +'<rect x="88" y="42" width="132" height="18" rx="9" fill="#151a22" stroke="#7d8a9c" stroke-width="2"/>'
  +'<path d="M296 42 L322 12 L350 16 L328 44 Z" fill="#a9dcff" fill-opacity=".75" stroke="#e6f6ff" stroke-width="2"/>'
  +'<path d="M300 40 L314 22 M306 24 H324" stroke="#151a22" stroke-width="5" stroke-linecap="round"/>'
  +'<ellipse cx="447" cy="68" rx="7" ry="5" fill="#fff4b8" stroke="#0f1722" stroke-width="2"/>'
  +'</g>'
}
