// Freeride · Gates, forests, tunnels with sponsor posters, piste dressing, ski jump and feature placement
const GATES=[];
function mountainWoods(kinds,mats){
 for(const p of PISTES.slice(15)){
  if(p.waldpark){waldWoods(p,kinds,mats);continue}
  if(p.k===20||p.ext)continue; // Keep the entire ski jump clear; new areas grow their own woods.
  const list=[];
  for(let i=0;i<p.n;i+=MOBILE?7:4){
   const s=i*p.ds;
   if(s<p.L*.35&&p.k!==17||Math.sin(i*.017)<-.35)continue;
   for(const d of [-1,1]){
    const off=d*(p.k===19?18+12*Math.sin(i*3+d):p.w+1+7*Math.sin(i*3+d)),x=p.X[i]-p.DZ[i]*off,z=p.Z[i]+p.DX[i]*off,y=hAt(x,z),size=1.25+.5*Math.cos(i*1.432);
    if(EDGE[vIdx(x,z)]<-1&&(p.k!==19||ZONE[vIdx(x,z)]!==19))continue;
    const M=new T.Matrix4().compose(new V3(x,y-.5,z),new T.Quaternion().setFromAxisAngle(UPV,i),new V3(size,size,size));
    list.push(M);TREES.push(addCol(x,z,size*.48,y+7*size))
   }
  }
  // Empty batches have no instanceColor buffer for the shared forest material.
  if(!list.length)continue;
  const mesh=new T.InstancedMesh(kinds[1],mats,list.length);
  list.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(1,1,1))});
  mesh.frustumCulled=false;scene.add(mesh)
 }
}
const sponsors=[['z0nexSMP','#112635','#78f8b8','SERVER  /  01'],['BlueBull','#0b2884','#ffcb3d','ALPINE SERIES'],['torion969','#340d4c','#ff76be','FREERIDE CLUB'],
 ['Blox.Net','#0a1f3d','#3fc4ff','SERVER HOSTING'],['QUEEPERS','#7a0d18','#ffd66b','CHRISTMAS MARKET'],['KONG STRONG','#151515','#ff8a1f','POWER DRINK']];
const panels=[];
function bannerMat(slot){
 if(!panels[slot]){
  const [name,bg,ink,line]=sponsors[slot],c=document.createElement('canvas');c.width=1024;c.height=256;
  const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,1024,256);
  x.fillStyle=ink;x.fillRect(0,0,1024,10);x.fillRect(0,246,1024,10);
  for(let i=0;i<3;i++){const a=26+42*i;x.beginPath();x.moveTo(a,66);x.lineTo(a+32,66);x.lineTo(a+89,128);x.lineTo(a+32,190);x.lineTo(a,190);x.lineTo(a+56,128);x.fill()}
  x.textAlign='left';x.font='bold 32px Arial';x.fillText(line,230,62);
  x.font='italic 900 142px Arial';x.fillStyle='white';x.fillText(name,219,201,770);
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  panels[slot]=new T.MeshBasicMaterial({map,toneMapped:false})
 }
 return panels[slot]
}
// Tunnel arch (see iceGalleries): half width 27 m, crown 15 m above a 3.5 m high wall line.
const ARCH={R:27,H:15,Y0:3.5};
const archY=la=>ARCH.Y0+ARCH.H*Math.sqrt(Math.max(0,1-(la/ARCH.R)**2));
// Banner hung across the tunnel from the crown on two chains, square to the run at that point.
const BANNER={W:12,H:3,bar:13.6,anchor:6.1};
let bannerGeo=null;
function bannerGeos(){
 if(bannerGeo)return bannerGeo;
 const {W,H}=BANNER,front=new T.PlaneGeometry(W,H,24,6),pos=front.attributes.position;
 // The cloth hangs from a stiff top bar and billows a little towards the middle of its lower edge.
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),t=(H/2-y)/H,u=1-(2*x/W)**2;pos.setY(i,y-H/2-.06*t*u);pos.setZ(i,.22*u*t*t+.05*Math.sin(PI*x/W*3)*t)}
 front.computeVertexNormals();
 // The back is the same cloth facing the other way, with the print mirrored so it reads correctly.
 const back=front.clone(),uv=back.attributes.uv,idx=back.index.array;
 for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
 for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}
 const bar=new T.CylinderGeometry(.06,.06,W+.36,8);bar.rotateZ(PI/2);
 const link=new T.TorusGeometry(.065,.019,5,10);link.scale(1,1.55,1);
 const plate=new T.BoxGeometry(.5,.08,.5);
 return bannerGeo={front,back,bar,link,plate}
}
function hangBanner(p,n,slot,parts){
 const g=bannerGeos(),x=p.X[n],z=p.Z[n],dx=p.DX[n],dz=p.DZ[n],g0=gridH(x,z);
 const yaw=Math.atan2(-dx,-dz),rx=Math.cos(yaw),rz=-Math.sin(yaw);
 const grp=new T.Group();grp.position.set(x,g0+BANNER.bar,z);grp.rotation.y=yaw;
 const mat=bannerMat(slot);
 grp.add(new T.Mesh(g.front,mat),new T.Mesh(g.back,mat),new T.Mesh(g.bar,parts.metal));scene.add(grp);
 // Two chains from the bar ends straight up to plates on the crown.
 for(const s of [-1,1]){
  const bx=x+rx*s*BANNER.W/2,bz=z+rz*s*BANNER.W/2,top=g0+archY(BANNER.W/2)-.12,bot=g0+BANNER.bar;
  const ax=x+rx*s*BANNER.anchor,az=z+rz*s*BANNER.anchor,len=Math.hypot(top-bot,BANNER.anchor-BANNER.W/2);
  const steps=Math.max(2,Math.round(len/.17));
  for(let j=0;j<=steps;j++){const t=j/steps,q=new T.Quaternion().setFromEuler(new T.Euler(0,yaw+(j%2?PI/2:0),0));
   parts.links.push(new T.Matrix4().compose(new V3(lerp(bx,ax,t),lerp(bot,top,t),lerp(bz,az,t)),q,new V3(1,1,1)))}
  parts.plates.push(new T.Matrix4().makeRotationY(yaw).setPosition(ax,top+.08,az))
 }
}
const TUNNELS=[];

function iceGalleries(){
 const p=PISTES[16],stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,side:T.DoubleSide,flatShading:true});
 const lights=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const sections=[[.045,123,0x60fbff],[.255,109,0x59ffb3],[.493,135,0xbf92ff],[.766,101,0xffb451]];
 const parts={links:[],plates:[],metal:new T.MeshStandardMaterial({color:lin('#9aa4ae'),metalness:.55,roughness:.38})};
 for(const [u,length,color] of sections){
  const count=Math.floor(length/3),s0=Math.round(u*p.n),v=[],c=[],ids=[],lv=[],lc=[],li=[],glow=lin(color);
  // Banners hang between the light rings (every 7th arch) and keep clear of the portals.
  const sec=sections.findIndex(q=>q[0]===u);
  for(let i=10,k=0;i<count-6;i+=12,k++)hangBanner(p,s0+i,(bannerMat.n=(bannerMat.n??-1)+1)%sponsors.length,parts);// one running count over all tunnels, so every sponsor hangs somewhere
  {let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(let i=0;i<=count;i++){const n=s0+i;x0=Math.min(x0,p.X[n]);x1=Math.max(x1,p.X[n]);z0=Math.min(z0,p.Z[n]);z1=Math.max(z1,p.Z[n])}
   TUNNELS.push({p,s0,count,bb:[x0-40,x1+40,z0-40,z1+40]})}
  const arch=(i,j,shrink=0)=>{
   const n=s0+i,x=p.X[n],z=p.Z[n],a=PI*j/16,r=(27-shrink)*Math.cos(a),y=gridH(x,z)+Math.sin(a)*(15-shrink)+(j===0||j===16?-3:3.5);
   return [x-p.DZ[n]*r,y,z+p.DX[n]*r]
  };
  for(let i=0;i<=count;i++){
   for(let j=0;j<=16;j++){
    v.push(...arch(i,j));const tint=lin([0x164361,0x215772,0x1d4968,0x326885][(i*3+j*7)%4]);c.push(tint.r,tint.g,tint.b);
    const k=i*17+j;if(i&&j)ids.push(k-18,k-17,k,k-18,k,k-1)
   }
   if(i%7===0||i===count){
    const start=lv.length/3;
    for(let j=0;j<=16;j++){
     const m=arch(i,j,.44);
     for(const t of [-.28,.28]){lv.push(m[0]+p.DX[s0+i]*t,m[1],m[2]+p.DZ[s0+i]*t);lc.push(glow.r,glow.g,glow.b)}
     const k=start+2*j;if(j)li.push(k-2,k-1,k,k,k-1,k+1)
    }
   }
   for(const j of [0,16]){const [x,y,z]=arch(i,j,.15);addCol(x,z,1.65,y+10)}
  }
  for(const [pos,col,index,mat] of [[v,c,ids,stone],[lv,lc,li,lights]]){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(index);g.computeVertexNormals();scene.add(new T.Mesh(g,mat))
  }
 }
 for(const [list,geo] of [[parts.links,bannerGeos().link],[parts.plates,bannerGeos().plate]]){
  const mesh=new T.InstancedMesh(geo,parts.metal,list.length);list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.frustumCulled=false;scene.add(mesh)
 }
 // Arrows mark bends and remaining distance, including on the free ride.
 for(const r of PISTES){
  if(r.natural)continue;
  const posts=[],arrows=[],boards=[];
  for(let s=42;s<r.L-50;s+=r.k===15?38:56){
   const a=pisteAt(r,s),b=pisteAt(r,s+42),mid=pisteAt(r,s+23);
   const lateral=t=>(t.x-a.x)*a.dz-(t.z-a.z)*a.dx;
   const bend=lateral(b),side=Math.sign(bend);
   if(Math.abs(bend)<2.4||side*lateral(mid)<.32)continue;
   for(const sd of [side]){
    const d=sd*(r.k===16?22:r.w-4),x=a.x-a.dz*d,z=a.z+a.dx*d;
    const y=hAt(x,z),yaw=Math.atan2(a.dx,a.dz);
    posts.push(new T.Matrix4().makeRotationY(yaw).setPosition(x,y+1.2,z));
    {
     boards.push(new T.Matrix4().makeRotationY(yaw).setPosition(x+.19*a.dx,y+2.7,z+.19*a.dz));
     for(const sep of [-1,1])for(const h of [-1,1]){
      const q=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,-h*side*.68,'YXZ'));
      arrows.push(new T.Matrix4().compose(new V3(x+sep*a.dz,y+2.7+h*.42,z-sep*a.dx),q,new V3(1,1,1)))
     }
    }
   }
  }
  for(const [list,geo,col] of [[posts,new T.BoxGeometry(.32,2.8,.32),r.col],[boards,new T.BoxGeometry(4.35,2.38,.13),'#152944'],[arrows,new T.BoxGeometry(1.63,.42,.21),'#ffae22']]){
   if(!list.length)continue;const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:lin(col),toneMapped:false}),list.length);
   list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.frustumCulled=false;scene.add(mesh)
  }
 }
}
// A horizontal strip proportioned for the actual gate width, so the lettering
// keeps its aspect ratio even on the widest groomed runs.
function gateCloth(p,finish,span){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 const h=128,w=Math.min(MOBILE?1024:2048,Math.max(768,Math.round(h*span/1.48)));
 c.width=w;c.height=h;
 ctx.fillStyle='#132437';ctx.fillRect(0,0,w,h);
 ctx.fillStyle=p.col;ctx.fillRect(0,5,w,118);
 const swoop=(x,dir,color)=>{
  ctx.fillStyle=color;ctx.beginPath();
  for(const [a,b] of [[0,0],[44,0],[88,64],[44,128],[0,128],[45,64]])ctx.lineTo(x+a*dir,b);
  ctx.closePath();ctx.fill()
 };
 ctx.save();ctx.translate(w/2,0);
 const panel=Math.min(w*.32,370);
 ctx.fillStyle='#132437';ctx.fillRect(-panel,0,2*panel,h);
 for(const dir of [-1,1]){
  for(let j=0;j<3;j++)swoop(dir*(panel+110+63*j),-dir,j===0?'#ffe098':'#f7f8fb');
  ctx.fillStyle='#ffe098';ctx.fillRect(dir*panel-4,9,8,h-18);
 }
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#fff';ctx.font='italic 800 70px "Barlow Condensed",Arial,sans-serif';
 ctx.fillText(finish?'FINISH':'START',0,42,panel*1.6);
 ctx.font='bold 33px Arial,sans-serif';ctx.fillStyle='#ffe098';ctx.fillText(p.name.toUpperCase(),0,101,panel*1.77);ctx.restore();
 const shade=ctx.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,'#0006');shade.addColorStop(.21,'#fff1');shade.addColorStop(.88,'#10172211');shade.addColorStop(1,'#0005');
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;return tex
}
function genPisteDressing(){
 const pole=new T.CylinderGeometry(.072,.048,2.12,8);pole.translate(0,1.06,0);paintFlat(pole,'#ffffff');let tot=0;PISTES.forEach(p=>tot+=Math.ceil(p.L/36)*2+2);
 const im=new T.InstancedMesh(pole,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}),tot);im.frustumCulled=false;im.castShadow=true;let c=0;const mtx=new T.Matrix4();
 PISTES.forEach(p=>{const col=new T.Color(p.diff==='gelb'?'#ff8a00':p.col).convertSRGBToLinear();for(let s=30;s<p.L-20;s+=36){const a=pisteAt(p,s);for(const sd of[1,-1]){const ww=p.diff==='gelb'?p.w*.45:p.w+1.5,x=a.x-a.dz*ww*sd,z=a.z+a.dx*ww*sd;if(featH(x,z)>.05)continue;mtx.makeTranslation(x,hAt(x,z)-.15,z);im.setMatrixAt(c,mtx);im.setColorAt(c++,col)}}});
 im.count=c;scene.add(im);
 const cap=new T.CylinderGeometry(.086,.086,.14,8);cap.translate(0,1.83,0);
 const reflectors=new T.InstancedMesh(cap,new T.MeshBasicMaterial({color:0xfff9ea}),c);
 reflectors.instanceMatrix=im.instanceMatrix;reflectors.frustumCulled=false;scene.add(reflectors);
 PISTES.forEach(p=>{
  if(p.natural){
   for(const [k,s] of [[0,22],[1,p.L-26]]){const a=pisteAt(p,s);GATES.push({p,k,x:a.x,z:a.z,dx:a.dx,dz:a.dz,w:p.w+2})}
   return
  }
  const s0=14,a=pisteAt(p,s0);
  const sg=new T.Group(),sx=a.x-a.dz*(p.w+3),sz=a.z+a.dx*(p.w+3),post=new T.Mesh(new T.CylinderGeometry(.06,.06,3.2,6),MAT_STEEL);post.position.y=1.6;sg.add(post);
  const plate=new T.Mesh(new T.PlaneGeometry(2.6,1.3),new T.MeshBasicMaterial({map:textTex([p.name,diffName(p)],p.col,p.diff==='gelb'?'#1a1404':'#fff',520,260),side:T.DoubleSide,toneMapped:false}));plate.position.y=3;sg.add(plate);
  sg.position.set(sx,hAt(sx,sz),sz);sg.rotation.y=Math.atan2(a.dx,a.dz)+PI;scene.add(sg);
  if(!p.timed)return;
  [gateS(p,22,1),finS(p)].forEach((s,k)=>{const g=pisteAt(p,s),ww=p.key==='powder'?14:p.w+1,hh=hAt(g.x,g.z);
   // Extend the padded posts to the same height as the actual banner on side slopes.
   const top=hh+5.25;
   for(const sd of[1,-1]){
    const x=g.x-g.dz*ww*sd,z=g.z+g.dx*ww*sd,foot=hAt(x,z)-.23,H=Math.max(.6,top-foot);
    const pm=new T.Mesh(new T.CylinderGeometry(.34,.42,H,12),new T.MeshStandardMaterial({color:lin(p.key==='black'?'#2b2f36':p.col),roughness:.5}));
    pm.position.set(x,foot+H/2,z);pm.castShadow=true;scene.add(pm);addCol(x,z,.43,foot+H)
   }
   const cloth=new T.PlaneGeometry(ww*2,1.48,24,2),a=cloth.attributes.position;
   for(let i=0;i<a.count;i++){const u=a.getX(i)/ww;a.setY(i,a.getY(i)-.23*(1-u*u));a.setZ(i,.065*Math.sin(u*19))}
   const ban=new T.Mesh(cloth,new T.MeshBasicMaterial({map:gateCloth(p,k,ww*2),side:T.DoubleSide,toneMapped:false}));
   ban.position.set(g.x,top-.8,g.z);ban.rotation.y=Math.atan2(g.dx,g.dz)+PI;scene.add(ban);GATES.push({p,k,x:g.x,z:g.z,dx:g.dx,dz:g.dz,w:ww+2})})})}

// The approach, take-off table and landing all share the terrain height sampler.
const hill={x:299,z:-65,active:false,best:store.get('adlerPB',0),last:0};
function buildHill(add){
 const {x,z}=hill;
 const ramp=orientFeat('jump',x,z,0,1,-57,2,10,(xx,zz)=>{
  const d=zz-z;if(d< -56||d>.1)return 0;
  const u=(d+56)/56;
  return 10.1*u*u*u*(1-sstep(5.6,9,Math.abs(xx-x)))
 },.32);
 add(ramp);
 const steel=new T.MeshStandardMaterial({color:0x233d57,roughness:.52});
 const red=new T.MeshBasicMaterial({color:0xef3344,toneMapped:false}),blue=new T.MeshBasicMaterial({color:0x1265b8,toneMapped:false});
 const pieces=new Map();
 function beam(a,b,w,h,mat){
  const center=a.clone().lerp(b,.5),q=new T.Quaternion().setFromUnitVectors(new V3(0,0,1),b.clone().sub(a).normalize());
  if(!pieces.has(mat))pieces.set(mat,[]);
  pieces.get(mat).push(new T.Matrix4().compose(center,q,new V3(w,h,a.distanceTo(b)+.03)))
 }
 function point(dx,d,h){return new V3(x+dx,hAt(x+dx,z+d)+h,z+d)}
 for(const side of [-1,1]){
  for(let d=-168;d<0;d+=3){
   const l=side*5.45;
   beam(point(l,d,.44),point(l,d+3,.44),.35,.96,d< -30?steel:red);
   beam(point(l,d,.97),point(l,d+3,.97),.38,.13,blue);
   for(const u of [.31,4.7])beam(point(side*u,d,.04),point(side*u,d+3,.04),u<1?.095:.18,.06,blue);
   if(d%6===0&&d>=-48)beam(point(l,d,.2),new V3(x+l,gridH(x+l,z+d)-.6,z+d),.55,.55,steel)
  }
  for(let d=40;d<=180;d+=5){
   const mat=d===120?red:blue,wide=d%20===0;
   beam(point(side*16,d,.1),point(side*(wide?9:13),d,.1),wide?.55:.24,.15,mat);
   if(wide){
    const flag=new T.Mesh(new T.PlaneGeometry(5.4,2.4),new T.MeshBasicMaterial({map:textTex([d===120?'K 120':d+' m'],d===120?'#e32239':'#103854','#ffffff',320,140),side:T.DoubleSide,toneMapped:false}));
    flag.position.copy(point(side*16,d,1.58));flag.rotation.y=PI;scene.add(flag);
    beam(point(side*16,d,0),point(side*16,d,1.4),.15,.15,steel)
   }
  }
 }
 for(const d of [100,120,140])for(let i=-14;i<14;i++)beam(point(i,d,.07),point(i+1,d,.07),.46,.12,d===120?red:blue);
 for(const [mat,items] of pieces){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,items.length);
  items.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.frustumCulled=false;scene.add(mesh)
 }
}
function genFeatures(){
 const add=f=>{regFeat(f);return f},all=[];
 buildHill(f=>all.push(add(f)));
 {const pp=PISTES.find(p=>p.name==='Gletscherpipe');if(pp){const a=pisteAt(pp,100),b=pisteAt(pp,pp.L-60),dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);HALFPIPE=add(mkPipe(a.x,a.z,dx/L,dz/L,L));all.push(HALFPIPE)}}
 const red=PISTES[1],blk=PISTES[2],blu=PISTES[0],park=PISTES[3],pow=PISTES[4];
 [.15,.36,.58,.8].forEach(u=>{const a=pisteAt(red,u*red.L);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,1.5,18,red.w)))});
 for(let s=90,i=0;s<red.L-80;s+=105,i++){const a=pisteAt(red,s),sd=i%2?1:-1,o=red.w-2.5,ang=sd*-.22,dx=a.dx*Math.cos(ang)-a.dz*Math.sin(ang),dz=a.dz*Math.cos(ang)+a.dx*Math.sin(ang);all.push(add(mkJump(a.x-a.dz*o*sd,a.z+a.dx*o*sd,dx,dz,1.15,5.5,0,0,2.2)))}
 [[.32,70,.6],[.74,55,.55]].forEach(([u,L,A])=>{const a=pisteAt(blk,u*blk.L);all.push(add(mkMoguls(a.x,a.z,a.dx,a.dz,L,blk.w,A)))});
 [.53].forEach(u=>{const a=pisteAt(blk,u*blk.L);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,2.4,22,blk.w)))});
 [.2,.45,.7,.88].forEach(u=>{const a=pisteAt(blu,u*blu.L);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,.9,24,blu.w)))});
 [[.2,16,4],[.42,-18,6.5],[.64,14,3.5],[.86,-16,5]].forEach(([u,o,kh])=>{const a=pisteAt(pow,u*pow.L);all.push(add(mkCliff(a.x-a.dz*o,a.z+a.dx*o,a.dx,a.dz,kh,7)))});
 for(let i=0;i<24;i++){const s=150+rnd()*(pow.L-220),a=pisteAt(pow,s),o=(rnd()*2-1)*24,x=a.x-a.dz*o,z=a.z+a.dx*o;all.push(add(mkPillow(x,z,1.2+rnd()*1.6,3.5+rnd()*3)))}
 const free=(x,z,r)=>EDGE[vIdx(x,z)]>r&&!nearLift(x,z,r)&&Math.abs(x)<WORLD-40&&Math.abs(z)<WORLD-40;
 [[-330,-560],[-250,-700],[-420,-640],[300,-560],[380,-690],[260,-760],[-480,120],[-150,260],[-540,420],[620,150],[640,420],[560,620],[-600,640],[-120,40],[330,-80],[-380,-260],[720,-520],[-700,-560]].forEach(([x,z],i)=>{
  if(!free(x,z,20))return;const y=downhillYaw(x,z),dx=Math.sin(y),dz=Math.cos(y);all.push(add(i%3===2?mkCliff(x,z,dx,dz,3+rnd()*3.5,8+rnd()*6):mkLip(x,z,dx,dz,1.6+rnd()*1.4,12+rnd()*6,6+rnd()*6)))});
 [[-300,-640,16],[340,-640,12],[600,300,8],[-620,300,8]].forEach(([cx,cz,n])=>{for(let i=0;i<n;i++){const x=cx+(rnd()-.5)*140,z=cz+(rnd()-.5)*140;if(free(x,z,8))all.push(add(mkPillow(x,z,1.1+rnd()*1.7,3.5+rnd()*3.5)))}});
 for(const p of PISTES.slice(5)){
  if(p.natural)continue;
  const at=s=>pisteAt(p,s*p.L);
  if(p.k===24)for(const u of [.31,.59]){const a=at(u);all.push(add(mkCliff(a.x,a.z,a.dx,a.dz,3.8,7)))}
  if(p.k===25)for(const [i,u] of [.16,.29,.43,.58,.7,.86].entries()){
   const a=at(u),o=i%2?7:-7;all.push(add(mkRoller(a.x-a.dz*o,a.z+a.dx*o,a.dx,a.dz,1.9,19,6)))
  }
  if(p.k===26)for(const u of [.21,.48,.73]){const a=at(u);all.push(add(mkJump(a.x,a.z,a.dx,a.dz,2.4,16,10,19,7)))}
  if(p.k===27)for(const [i,u] of [.17,.36,.53,.78].entries()){
   const a=at(u);all.push(add(i%2?mkMoguls(a.x,a.z,a.dx,a.dz,40,12,.56):mkJump(a.x-6*a.dz,a.z+6*a.dx,a.dx,a.dz,2.6,15,12,18,5)))
  }
  if(p.k===21)for(const u of [.23,.62,.78]){
   const a=at(u);all.push(add(mkMoguls(a.x,a.z,a.dx,a.dz,34,11,.49)))
  }
  if(p.k===23)for(const [i,u] of [.22,.44,.47,.74].entries()){
   const a=at(u);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,i===1?2.3:1.55,21,13)))
  }
  if(p.k===17){
   for(let i=0,s=130;s<p.L-150;i++,s+=205){
    const a=pisteAt(p,s),side=i%2?1:-1;
    if(i%4===1||i%4===3){
     for(const off of [-11,11])mkRail(off*side>0?'box':'rail',a.x-off*a.dz,a.z+off*a.dx,a.dx,a.dz,14+i%6,.7);
     all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,1.2,21,4)))
    }else if(i%4===0){
     for(const off of [-14,14]){all.push(add(mkJump(a.x-off*a.dz,a.z+off*a.dx,a.dx,a.dz,off*side>0?3.7:2.1,17,13,22,6)))}
    }else{all.push(add(mkJump(a.x,a.z,a.dx,a.dz,3.1+i%3*.45,19,16,25,10)))}
   }
  }
  if(p.k===18)for(const u of [.12,.37,.56,.7,.9]){
   const a=at(u);all.push(add(mkMoguls(a.x,a.z,a.dx,a.dz,66,16,.52)))
  }
  if(p.k===15){
   const stone=MOBILE?new T.MeshStandardMaterial({vertexColors:true,roughness:.94}):rockMat();
   // Keep the gates clear. The central outcrops offer two lines, the pairs alternate.
   for(const [i,[s,off]] of [[249,0],[411,-5],[526,5],[852,0],[1078,5],[1186,-5]].entries()){
    if(s>p.L-100)continue;
    const a=pisteAt(p,s);
    for(const delta of [0,off?Math.sign(off)*5:2.6]){
     const l=off+delta,x=a.x-a.dz*l,z=a.z+a.dx*l,y=hAt(x,z),r=delta?2.45:3.35;
     const rock=new T.Mesh(rockGeo(i+13+delta),stone);
     rock.scale.set(r,r*1.35,r);rock.position.set(x,y+.12,z);rock.castShadow=true;scene.add(rock);rock.updateMatrix();
     rockCol(rock.geometry,rock.matrix)
    }
   }
   for(const [s,l] of [[615,8],[962,-8]]){
    const a=pisteAt(p,s);all.push(add(mkJump(a.x-a.dz*l,a.z+a.dx*l,a.dx,a.dz,2.6,14,9,16,5.5)))
   }
   for(const s of [709,735,761]){
    const a=pisteAt(p,s);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,1.35,20,16)))
   }
  }
  if(p.k===12)for(const [i,u] of [.26,.53,.79].entries()){
   const a=at(u),l=i%2?4:-4;all.push(add(mkCliff(a.x-a.dz*l,a.z+a.dx*l,a.dx,a.dz,2.6+i,5)))}
  if(p.k===13)for(const [i,u] of [.14,.195,.39,.44,.62,.675,.82,.88].entries()){
   const a=at(u);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,i%2?1.1:1.9,23,16)))}
  if(p.k===14){
   for(const [i,u] of [.13,.52,.84].entries()){
    const a=at(u);mkRail(i===1?'rail':'box',a.x,a.z,a.dx,a.dz,11+i,.56)}
   for(const u of [.3,.68])for(const side of [-1,1]){
    const a=at(u),l=side*10;all.push(add(mkJump(a.x-a.dz*l,a.z+a.dx*l,a.dx,a.dz,side<0?1.85:3.35,14,10,18,4.5)))}
  }
  if(p.k===19)for(let s=150,i=0;s<p.L-120;s+=106,i++){
   const a=pisteAt(p,s),o=Math.sin(i*3.74)*19,x=a.x-a.dz*o,z=a.z+a.dx*o;
   all.push(add(i%4===0?mkCliff(x,z,a.dx,a.dz,4.5,8):mkPillow(x,z,2+i%3,7)))}
  if(p.k===7)for(const [i,u] of [.14,.37,.6,.82].entries()){
   const a=at(u);all.push(add(mkJump(a.x,a.z,a.dx,a.dz,i===1?10:2.3+i*.48,i===1?31:14+i*2,12,20,i===1?15:8)))}
  if(p.k===5||p.k===9||p.k===6)for(const u of (p.k===5?[.19,.26,.61,.68]:p.k===6?[.22,.52,.82]:[.14,.33,.5,.69,.84])){
   const a=at(u);all.push(add(mkRoller(a.x,a.z,a.dx,a.dz,p.k===5?1.8:1.1,25,p.w-2)))}
  if(p.k===8)for(const u of [.24,.56,.81]){const a=at(u);all.push(add(mkMoguls(a.x,a.z,a.dx,a.dz,43,13,.53)))}
  if(p.k===10)for(const u of [.27,.63]){const a=at(u);all.push(add(mkCliff(a.x,a.z,a.dx,a.dz,3.6,6)))}
 }
 const PJ={s:[1.6,7,6,9,4],m:[2.4,9.5,9,14,5],l:[3.4,13,13,20,6],xl:[4.6,16,18,26,7]};
 const items=[[34,'box',0,9,.45],[78,'rail',-7,12,.85],[78,'box',7,10,.45],[126,'j',-7,'s'],[126,'j',7,'m'],[182,'rail',0,16,.9],[232,'j',0,'l'],[296,'box',-8,11,.45],[296,'rail',8,13,.85],[360,'j',0,'xl'],[440,'j',-7,'m'],[440,'j',8,'s'],[505,'rail',0,14,.9],[560,'box',0,10,.45]];
 const ovs=[];all.forEach(f=>ovs.push(f));const pk=Math.min(1,(park.L-40)/600);
 items.forEach(([s0,t,o,a,b])=>{const s=s0*pk,c=pisteAt(park,s),x=c.x-c.dz*o,z=c.z+c.dx*o;if(t==='j'){const p=PJ[a];ovs.push(add(mkJump(x,z,c.dx,c.dz,p[0],p[1],p[2],p[3],p[4])))}else mkRail(t,x,z,c.dx,c.dz,a,b)});
 ovs.forEach(buildOverlay)}



const EXTF=[]; // New features hide their detail mesh in the distance (see treeLOD).
// Natural kickers, side hits, rollers, moguls, drops and pillows for the new areas.
// They draw from their own random stream, so every old placement stays where it was.
function genExtFeatures(){
 withSeed(60613,()=>{
  const all=[],add=f=>{f.ext=true;regFeat(f);all.push(f)};
  const out=(x,z)=>Math.max(Math.abs(x),Math.abs(z))>OW+40;
  const at=(p,u,o=0)=>{const a=pisteAt(p,u*p.L);return {x:a.x-a.dz*o,z:a.z+a.dx*o,dx:a.dx,dz:a.dz}};
  const side=(p,u,sd,kh)=>{const a=at(p,u,sd*(p.w-3));if(!out(a.x,a.z))return;const ang=sd*-.25,dx=a.dx*Math.cos(ang)-a.dz*Math.sin(ang),dz=a.dz*Math.cos(ang)+a.dx*Math.sin(ang);add(mkLip(a.x,a.z,dx,dz,kh,10,4.5))};
  const roll=(p,u,kh,L)=>{const a=at(p,u);if(out(a.x,a.z))add(mkRoller(a.x,a.z,a.dx,a.dz,kh,L,p.w-1))};
  const jump=(p,u,kh,o=0)=>{const a=at(p,u,o);if(out(a.x,a.z))add(mkJump(a.x,a.z,a.dx,a.dz,kh,kh*5.5,kh*3.8,kh*7,6))};
  const mog=(p,u,L)=>{const a=at(p,u);if(out(a.x,a.z))add(mkMoguls(a.x,a.z,a.dx,a.dz,L,p.w-1,.52))};
  const cliff=(p,u,kh,o=0)=>{const a=at(p,u,o);if(out(a.x,a.z))add(mkCliff(a.x,a.z,a.dx,a.dz,kh,6))};
  const pillow=(x,z,kh,r)=>{if(out(x,z))add(mkPillow(x,z,kh,r))};
  const P={};PISTES.forEach(p=>{if(p.ext)P[p.name]=p});
  // West: long blue cruiser with side hits, red valley run, powder bowl, steep gully.
  {const p=P['Murmeltier'];[.3,.55,.8].forEach(u=>roll(p,u,1.2,22));side(p,.42,1,1.6);side(p,.67,-1,1.6)}
  {const p=P['Westtal'];[.35,.6].forEach(u=>roll(p,u,1.4,20));side(p,.5,-1,1.8);side(p,.75,1,1.8)}
  {const p=P['Gamskar'];[[.25,16,4],[.5,-18,6],[.72,14,3.5]].forEach(([u,o,kh])=>cliff(p,u,kh,o));
   for(let i=0;i<22;i++){const a=at(p,.08+rnd()*.84,(rnd()*2-1)*24);pillow(a.x,a.z,1.2+rnd()*1.6,3.5+rnd()*3)}}
  {const p=P['Gamsrinne'];mog(p,.3,50);cliff(p,.5,3.5);mog(p,.7,45)}
  {const p=P['Hochtalweg'];[.2,.45,.7].forEach(u=>roll(p,u,1,24))}
  // North-west: couloir drops, wide glacier bends, steep open face.
  {const p=P['Weißgrat-Couloir'];cliff(p,.22,4);mog(p,.4,40);cliff(p,.55,3)}
  {const p=P['Gletscherweg'];[.15,.35,.55].forEach(u=>roll(p,u,1.3,24));side(p,.25,1,1.5);side(p,.45,-1,1.5);side(p,.65,1,1.5);jump(p,.75,2.2)}
  {const p=P['Firnhang'];mog(p,.2,40);jump(p,.4,2.6);mog(p,.6,40)}
  // East: red freeway with kickers, black mogul wall, narrow forest run.
  {const p=P['Ostgrat'];side(p,.8,1,1.6);side(p,.9,-1,1.6)}
  {const p=P['Hochkogel'];jump(p,.25,2.4);jump(p,.5,3);roll(p,.7,1.6,24);side(p,.38,-1,1.7);side(p,.62,1,1.7);side(p,.85,-1,1.7)}
  {const p=P['Ostwand'];mog(p,.2,45);cliff(p,.33,3,-6);mog(p,.45,50);mog(p,.7,40)}
  {const p=P['Kogelwald'];[.25,.5,.75].forEach(u=>roll(p,u,.9,18));side(p,.38,1,1.3);side(p,.62,-1,1.3)}
  // South-east: gentle rollers on the sunny slope, side hits on the narrow Fuchsweg.
  {const p=P['Sonnleiten'];[.08,.16,.24,.32].forEach(u=>roll(p,u,.8,26))}
  {const p=P['Fuchsweg'];[.15,.3,.45,.6,.75].forEach((u,i)=>side(p,u,i%2?1:-1,1.4))}
  // Off-piste: pillow fields and natural lips on open slopes.
  const free=(x,z,r)=>out(x,z)&&EDGE[vIdx(x,z)]>r&&!nearLift(x,z,r)&&Math.max(Math.abs(x),Math.abs(z))<WORLD-80;
  [[-2050,200],[-1520,-2080],[2560,-480],[2380,1380],[-2500,-1500]].forEach(([cx,cz])=>{for(let i=0;i<12;i++){const x=cx+(rnd()-.5)*180,z=cz+(rnd()-.5)*180;if(free(x,z,8))pillow(x,z,1.1+rnd()*1.7,3.5+rnd()*3.5)}});
  for(let i=0,n=0;i<300&&n<16;i++){const x=(rnd()*2-1)*(WORLD-100),z=(rnd()*2-1)*(WORLD-100);if(!free(x,z,25))continue;const s=normalAt(x,z,new V3()).y;if(s<.8||s>.97)continue;
   const y=downhillYaw(x,z);add(mkLip(x,z,Math.sin(y),Math.cos(y),1.6+rnd()*1.4,12+rnd()*6,6+rnd()*6));n++}
  all.forEach(buildOverlay);EXTF.push(...all.filter(f=>f.mesh))
 })
}
// Optional side kickers on runs that had no features: one per run (two on the long ones), placed where a turn
// opens into a straighter, steady section, on the outside edge of the run so the other half stays a clear bypass.
const SIDEKICK={Kristallpass:1,Mondbogen:1,Sichelgrat:1,Kupferkar:1,Murmeltier:2,Westtal:2};
function genSideKickers(){
 for(const [name,count] of Object.entries(SIDEKICK)){const p=PISTES.find(q=>q.name===name);if(!p||!p.X)continue;
  const hd=i=>Math.atan2(p.DX[i],p.DZ[i]),turn=(a,b)=>{let t=0;for(let i=a;i<b;i++){let d=hd(i+1)-hd(i);d=((d+PI)%TAU+TAU)%TAU-PI;t+=d}return t};
  const w=Math.round(40/p.ds),cand=[];
  for(let i=w+5;i<p.n-3*w;i+=2){const s=i*p.ds;if(s<120||s>p.L-140)continue;
   const tin=turn(i-w,i),tout=Math.abs(turn(i,i+w)),grade=(p.G[i]-p.G[Math.min(p.n,i+w)])/(w*p.ds);
   if(Math.abs(tin)>.45&&tout<.18&&grade>.08&&grade<.4)cand.push({i,s,side:tin>0?1:-1,score:Math.abs(tin)-tout})}
  cand.sort((a,b)=>b.score-a.score);const used=[];
  for(const c of cand){if(used.length>=count)break;if(used.some(u=>Math.abs(u.s-c.s)<p.L/(count+1)*.6))continue;
   const j=Math.min(p.n,c.i+Math.round(14/p.ds)),hw=3.2,o=c.side*(p.w-hw-1.8),x=p.X[j]-p.DZ[j]*o,z=p.Z[j]+p.DX[j]*o;
   if(featH(x,z)>.05||featH(x+p.DX[j]*20,z+p.DZ[j]*20)>.05||nearLift(x,z,12))continue;
   const f=regFeat(mkJump(x,z,p.DX[j],p.DZ[j],2.1,10,5,15,hw))||FEATS[FEATS.length-1];buildOverlay(f);if(f.mesh)EXTF.push(f);used.push(c)}
  p.kickers=used.length}
}
// Skicross: on every straight between the berms a whoop section or a full-width tabletop, plus a start hut with four gates.
function genSkicross(){
 const p=PISTES.find(q=>q.skicross);if(!p||!p.X)return;
 const put=f=>{regFeat(f);buildOverlay(f);if(f.mesh)EXTF.push(f)},hw=p.w-1.5;
 // Features sit at the inflections between two berms: whoops at the start, then alternating tabletops and whoops.
 const spots=[30];for(let i=1;i<p.n;i++){const s=i*p.ds;if(s<60||s>p.L-60)continue;if(Math.sign(p.CURV[i])!==Math.sign(p.CURV[i-1])&&s-spots[spots.length-1]>45)spots.push(s)}
 spots.forEach((s,k)=>{
  if(k%2===0){for(let r=-1;r<=1;r++){const b=pisteAt(p,s+r*9);put(mkRoller(b.x,b.z,b.dx,b.dz,1.1,9,hw))}}
  else{const a=pisteAt(p,s-8);put(mkJump(a.x,a.z,a.dx,a.dz,1.7,8,4,12,hw))}});
 p.sxSpots=spots;
 // Start hut and gates across the top of the course.
 const st=pisteAt(p,6),g=new T.Group(),wood=new T.MeshStandardMaterial({color:lin('#7a4e2d'),roughness:.8}),roof=new T.MeshStandardMaterial({color:lin('#c63a2b'),roughness:.6}),
  bar=new T.MeshStandardMaterial({color:lin('#f2f4f7'),metalness:.4,roughness:.3}),flag=[lin('#e5383b'),lin('#2a78ff'),lin('#1fae4b'),lin('#ffd23f')];
 const box=(w,h,l,m,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,l),m);b.position.set(x,y,z);b.castShadow=true;g.add(b)};
 box(2*p.w+2,.5,4,wood,0,.25,-3);box(2*p.w+2,.35,5,roof,0,3.6,-3.2);for(const x of [-p.w-.6,p.w+.6])box(.4,3.4,.4,wood,x,1.7,-1);
 for(let i=0;i<4;i++){const x=(i-1.5)*p.w*.45;box(.12,1.1,.12,bar,x-1.3,.55,0);box(.12,1.1,.12,bar,x+1.3,.55,0);box(2.6,.1,.1,bar,x,.85,0);
  box(1.2,.7,.05,new T.MeshStandardMaterial({color:flag[i],roughness:.6}),x,2.6,-1)}
 g.position.set(st.x,hAt(st.x,st.z),st.z);g.rotation.y=Math.atan2(st.dx,st.dz);scene.add(g)
}
// Adlerkante: orange safety nets on posts along the outside of every hairpin.
function genAdlerkante(){
 const p=PISTES.find(q=>q.switchback);if(!p||!p.X)return;
 const hd=i=>Math.atan2(p.DX[i],p.DZ[i]),K=Math.max(2,Math.round(5/p.ds)),pos=[],posts=[];
 const turn=i=>{const a=Math.max(0,i-K),b=Math.min(p.n,i+K);let d=hd(b)-hd(a);d=((d+PI)%TAU+TAU)%TAU-PI;return d/((b-a)*p.ds)};
 let run=[];const flush=()=>{if(run.length>3){for(let j=0;j<run.length;j++){const [x,z,y]=run[j];if(j%3===0)posts.push(run[j]);if(j){const [x0,z0,y0]=run[j-1];
   pos.push(x0,y0,z0,x,y,z,x,y+1.7,z, x0,y0,z0,x,y+1.7,z,x0,y0+1.7,z0)}}}run=[]};
 for(let i=0;i<=p.n;i+=Math.max(1,Math.round(1.6/p.ds))){const t=turn(i);if(Math.abs(t)<.035){flush();continue}
  const o=Math.sign(t)*(p.w+1.6),x=p.X[i]-p.DZ[i]*o,z=p.Z[i]+p.DX[i]*o;run.push([x,z,hAt(x,z)-.05])}
 flush();
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
 const net=new T.Mesh(g,new T.MeshStandardMaterial({color:lin('#ff6a13'),transparent:true,opacity:.72,side:T.DoubleSide,roughness:.8}));scene.add(net);
 const pm=new T.InstancedMesh(new T.BoxGeometry(.09,1.8,.09),new T.MeshStandardMaterial({color:lin('#2a2d33'),roughness:.6}),posts.length),m=new T.Matrix4();
 posts.forEach(([x,z,y],i)=>{m.makeTranslation(x,y+.9,z);pm.setMatrixAt(i,m)});scene.add(pm);p.nets=posts.length}
// Waldpark: two lines of wooden boxes, log rails, natural kickers and rollers between the trees, with a wooden entrance arch.
function genWaldpark(){
 const p=PISTES.find(q=>q.waldpark);if(!p||!p.X)return;
 const put=f=>{regFeat(f);buildOverlay(f);if(f.mesh)EXTF.push(f)};
 const WT=new T.MeshStandardMaterial({color:lin('#b08155'),roughness:.7});
 const K=p.L/600,at=(s,o)=>{const a=pisteAt(p,s*K);return {x:a.x-a.dz*o,z:a.z+a.dx*o,dx:a.dx,dz:a.dz}};
 const box=(s,o,len)=>{const a=at(s,o),r=mkRail('box',a.x,a.z,a.dx,a.dz,len,.5);r.mesh.children[0].material=[MAT_WOOD,MAT_WOOD,WT,MAT_WOOD,MAT_WOOD,MAT_WOOD]};
 const log=(s,o,len)=>{const a=at(s,o),r=mkRail('rail',a.x,a.z,a.dx,a.dz,len,.6),c=r.mesh.children;
  const g=new T.CylinderGeometry(.21,.24,r.len,10);g.rotateX(PI/2);c[0].geometry=g;c[0].material=MAT_WOOD2;c[0].position.y-=.21;
  for(let i=1;i<c.length;i++){c[i].material=MAT_WOOD;c[i].scale.set(2.5,1,2.5)}};
 const kick=(s,o,h,hw)=>{const a=at(s,o);put(mkJump(a.x,a.z,a.dx,a.dz,h,6,0,0,hw))};
 const roll=(s,o,hw)=>{const a=at(s,o);put(mkRoller(a.x,a.z,a.dx,a.dz,.8,8,hw))};
 const L=-4.6,R=4.6;
 box(55,L,8);kick(58,R,1.1,2.4);
 log(105,R,10);roll(108,L,3);
 roll(150,L,3);roll(150,R,3);
 kick(195,L,1.3,2.4);box(192,R,9);
 log(245,L,12);kick(248,R,1.2,2.4);
 roll(290,0,8);roll(302,0,8);
 box(340,L,10);log(338,R,9);
 kick(390,0,1.6,4.5);
 log(440,L,11);box(442,R,8);
 roll(490,0,8);
 // Entrance arch with sign.
 const a=at(14,0),yaw=Math.atan2(a.dx,a.dz),g=new T.Group(),y=hAt(a.x,a.z),hw=p.w+1;
 for(const d of [-1,1]){const post=new T.Mesh(new T.CylinderGeometry(.28,.32,5.4,8),MAT_WOOD2);post.position.set(d*hw,2.5,0);post.castShadow=true;g.add(post);
  const wx=a.x+Math.cos(yaw)*d*hw,wz=a.z-Math.sin(yaw)*d*hw;addCol(wx,wz,.5,hAt(wx,wz)+5)}
 const beam=new T.Mesh(new T.BoxGeometry(hw*2+1,.45,.45),MAT_WOOD);beam.position.y=5;g.add(beam);
 const sign=new T.Mesh(new T.PlaneGeometry(6,1.9),new T.MeshStandardMaterial({map:textTex(['WALDPARK','Holz · Kicker · Wellen'],'#5c3a22','#f3e2c4'),side:T.DoubleSide,roughness:.8}));sign.position.y=3.95;sign.rotation.y=PI;g.add(sign);
 g.position.set(a.x,y-.3,a.z);g.rotation.y=yaw;scene.add(g)}
// Waldpark woods: two to three rows of firs hugging both edges, and small islands in the middle that split the park into two lines.
function waldWoods(p,kinds,mats){
 const list=[],add=(x,z,size)=>{const y=hAt(x,z);list.push(new T.Matrix4().compose(new V3(x,y-.4,z),new T.Quaternion().setFromAxisAngle(UPV,x*7.1+z),new V3(size,size*(.9+.25*Math.sin(x*3.3)),size)));TREES.push(addCol(x,z,size*.48,y+7*size))};
 for(let s=6;s<p.L-30;s+=3.4)for(const d of [-1,1])for(let r=0;r<3;r++){const j=Math.sin(s*1.71+d*2.3+r*4.1),i=Math.round(s/p.ds),o=d*(p.w+2.2+r*5.5+2*j);
  if(r===2&&Math.sin(s*.37+d)<-.2)continue;const x=p.X[i]-p.DZ[i]*o,z=p.Z[i]+p.DX[i]*o;if(EDGE[vIdx(x,z)]<1.5||nearLift(x,z,9))continue;add(x+j,z-j,1.05+.4*Math.cos(s*.9+r))}
 for(const s0 of [128,172,222,268,365,415,465]){const s=s0*p.L/600,a=pisteAt(p,s);add(a.x,a.z,1.15);const b=pisteAt(p,s+3.5);add(b.x+.6,b.z-.4,.85)}
 const mesh=new T.InstancedMesh(kinds[1],mats,list.length);list.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(1,1,1))});mesh.frustumCulled=false;scene.add(mesh)}
// Felstunnel: a 70 m rock tunnel on the Kupferkar where the run traverses below a steep flank.
// The mantle dives into the slope on the mountain side and drops as a cliff on the valley side.
function felsTunnel(){
 const p=PISTES.find(q=>q.name==='Kupferkar');if(!p||!p.X)return;
 const A={R:21,H:8,Y0:3},s0=Math.round(144/p.ds),count=Math.round(70/p.ds),st=Math.max(1,Math.round(2.5/p.ds)),J=16;
 const nz=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s)};
 const pt=(n,la,y)=>[p.X[n]-p.DZ[n]*la,y,p.Z[n]+p.DX[n]*la];
 const rings=[];for(let i=0;i<=count;i+=st)rings.push(i);if(rings[rings.length-1]!==count)rings.push(count);
 const v=[],c=[],idx=[],rock=lin('#948d84'),rock2=lin('#b3aba0'),dark=lin('#6a655f'),snow=lin('#eef3f8');
 const vert=(q,col)=>{v.push(...q);c.push(col.r,col.g,col.b);return v.length/3-1};
 const IN=[],OUT=[];
 rings.forEach((i,ri)=>{const n=s0+i,g=gridH(p.X[n],p.Z[n]),end=i===0||i===count,inn=[],out=[];
  for(let j=0;j<=J;j++){const a=PI*j/J,cs=Math.cos(a),sn=Math.sin(a),k=nz(i,j);
   let la=A.R*cs*(1+.025*k),y=g+A.Y0+A.H*sn;if(j===0||j===J){const q=pt(n,la,0);y=gridH(q[0],q[2])-1.5}
   inn.push(vert(pt(n,la,y),dark.clone().lerp(rock,.35*k)));
   const Ro=(cs<0?A.R+13:A.R+5)+1.5*Math.sin(i*.7+j)*(end?.4:1);let lo=Ro*cs,yo=g+A.Y0+(A.H+5)*sn;
   if(j===0||j===J){const q=pt(n,lo,0);yo=gridH(q[0],q[2])-2}else{lo+=(nz(j,i)-.5)*2.4;yo+=(nz(i+7,j)-.5)*2.4}
   const sw=sstep(.55,.8,sn+.3*(nz(i,j+3)-.5));out.push(vert(pt(n,lo,yo),rock.clone().lerp(rock2,nz(i+3,j)).lerp(snow,end?sw*.6:sw)))}
  IN.push(inn);OUT.push(out)});
 const quad=(a,b,cc,d)=>idx.push(a,b,cc,a,cc,d);
 for(let r=0;r<rings.length-1;r++)for(let j=0;j<J;j++){quad(IN[r][j],IN[r+1][j],IN[r+1][j+1],IN[r][j+1]);quad(OUT[r][j],OUT[r][j+1],OUT[r+1][j+1],OUT[r+1][j])}
 for(const r of [0,rings.length-1])for(let j=0;j<J;j++)quad(IN[r][j],IN[r][j+1],OUT[r][j+1],OUT[r][j]);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(idx);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95,side:T.DoubleSide}));mesh.castShadow=true;scene.add(mesh);
 // Warm lamps on both walls every 10 m.
 const lamps=[],m4=new T.Matrix4();for(let i=4;i<count-2;i+=Math.round(10/p.ds))for(const j of [3,13]){const n=s0+i,g=gridH(p.X[n],p.Z[n]),a=PI*j/J,q=pt(n,A.R*Math.cos(a)*.97,g+A.Y0+A.H*Math.sin(a));
  lamps.push(new T.Matrix4().compose(new V3(...q),new T.Quaternion().setFromAxisAngle(UPV,Math.atan2(p.DX[n],p.DZ[n])),new V3(1,1,1)))}
 const lm=new T.InstancedMesh(new T.BoxGeometry(.35,.45,1.8),new T.MeshBasicMaterial({color:lin('#ffcf85'),toneMapped:false}),lamps.length);lamps.forEach((m,i)=>lm.setMatrixAt(i,m));scene.add(lm);
 // Sign above the upper portal, facing the riders coming down.
 {const n=s0,g=gridH(p.X[n],p.Z[n]),q=pt(n,0,g+A.Y0+A.H+2.6),sg=new T.Mesh(new T.PlaneGeometry(10,2.6),new T.MeshStandardMaterial({map:textTex(['ROCK TUNNEL','Kupferkar · lights on'],'#2b2f36','#ffd27a'),roughness:.7}));
  sg.position.set(q[0]-p.DX[n]*.6,q[1],q[2]-p.DZ[n]*.6);sg.rotation.y=Math.atan2(-p.DX[n],-p.DZ[n]);scene.add(sg)}
 // The rock mantle is solid from outside: a row of colliders along both flanks.
 for(let i=0;i<=count;i+=Math.max(1,Math.round(3.5/p.ds))){const n=s0+i,g=gridH(p.X[n],p.Z[n]);for(const la of [A.R+4,-(A.R+4)]){const q=pt(n,la,0);addCol(q[0],q[2],2.6,g+A.Y0+A.H+6)}}
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(let i=0;i<=count;i++){const n=s0+i;x0=Math.min(x0,p.X[n]);x1=Math.max(x1,p.X[n]);z0=Math.min(z0,p.Z[n]);z1=Math.max(z1,p.Z[n])}
 TUNNELS.push({p,s0,count,A,bb:[x0-40,x1+40,z0-40,z1+40]})}
// Hängebrücke: a 112 m suspension bridge across the gorge from the Lärchenweg to the Panorama.
// The deck is a feature, so riders ride on it like on snow; off the side they drop into the gorge.
const BRIDGES=[];
function haengebruecke(){
 const P0=[-394,-118],P1=[-283,-105],L=Math.hypot(P1[0]-P0[0],P1[1]-P0[1]),ux=(P1[0]-P0[0])/L,uz=(P1[1]-P0[1])/L,px=-uz,pz=ux;
 const h0=gridH(...P0),h1=gridH(...P1),hw=2.2,sag=2,deck=u=>lerp(h0,h1,u)-sag*Math.sin(PI*clamp(u,0,1));
 const fn=(x,z)=>{const rx=x-P0[0],rz=z-P0[1],al=rx*ux+rz*uz;if(al<0||al>L)return 0;const la=rx*px+rz*pz;if(Math.abs(la)>hw)return 0;return Math.max(0,deck(al/L)-gridH(x,z))};
 const f={kind:'bridge',fn,bb:[Math.min(P0[0],P1[0])-4,Math.max(P0[0],P1[0])+4,Math.min(P0[1],P1[1])-4,Math.max(P0[1],P1[1])+4]};regFeat(f);
 const yaw=Math.atan2(ux,uz),at=(al,la,y)=>new V3(P0[0]+ux*al+px*la,y,P0[1]+uz*al+pz*la),m4=new T.Matrix4();
 const wood=new T.MeshStandardMaterial({color:lin('#8a5a34'),roughness:.85}),steel=new T.MeshStandardMaterial({color:lin('#3b4148'),metalness:.5,roughness:.45});
 // Planks with small gaps, two stringers below.
 const np=Math.floor(L/1.05),planks=new T.InstancedMesh(new T.BoxGeometry(hw*2+.5,.16,.92),wood,np);
 for(let i=0;i<np;i++){const al=(i+.5)*L/np,u=al/L,sl=(deck(u+.005)-deck(u-.005))/(.01*L);
  m4.compose(at(al,0,deck(u)-.08),new T.Quaternion().setFromEuler(new T.Euler(-Math.atan(sl),yaw,0,'YXZ')),new V3(1,1,1+.04*Math.sin(i*1.7)));planks.setMatrixAt(i,m4)}
 planks.castShadow=planks.receiveShadow=true;scene.add(planks);
 const seg=(a,b,r,mat,list)=>{const d=b.clone().sub(a),len=d.length(),g=new T.CylinderGeometry(r,r,len,6);g.translate(0,len/2,0);g.rotateX(PI/2);const m=new T.Mesh(g,mat);m.position.copy(a);m.lookAt(b);m.castShadow=true;(list||scene).add(m);return m};
 const grp=new T.Group();scene.add(grp);
 for(const s of [-1,1]){const pts=[];for(let i=0;i<=40;i++){const u=i/40;pts.push(at(u*L,s*(hw+.05),deck(u)-.25))}for(let i=0;i<40;i++)seg(pts[i],pts[i+1],.12,wood,grp)}
 // Towers: a portal frame at each end, riders pass between the legs.
 const TH=11,tower=(al,g)=>{for(const s of [-1,1]){const b=at(al,s*(hw+.9),g-1),t=at(al,s*(hw+.6),g+TH);seg(b,t,.28,wood,grp);const c=at(al,s*(hw+.9),0);addCol(c.x,c.z,.6,g+TH)}
  seg(at(al,-(hw+.6),g+TH-.6),at(al,hw+.6,g+TH-.6),.24,wood,grp);seg(at(al,-(hw+.75),g+4.5),at(al,hw+.75,g+TH-1.2),.12,wood,grp);seg(at(al,hw+.75,g+4.5),at(al,-(hw+.75),g+TH-1.2),.12,wood,grp)};
 tower(-2,h0);tower(L+2,h1);
 // Main cables sag to just above the hand rails; hangers every 2.4 m; back stays to ground anchors.
 for(const s of [-1,1]){const top0=h0+TH,top1=h1+TH,cab=u=>lerp(top0,top1,u)-(lerp(top0,top1,.5)-deck(.5)-2.1)*4*u*(1-u);
  const cp=[];for(let i=0;i<=48;i++){const u=i/48;cp.push(at(-2+u*(L+4),s*(hw+.6),cab(u)))}for(let i=0;i<48;i++)seg(cp[i],cp[i+1],.07,steel,grp);
  for(let al=1.2;al<L;al+=2.4){const u=(al+2)/(L+4),cy=cab(u);if(cy-deck(al/L)<.6)continue;seg(at(al,s*(hw+.6),deck(al/L)-.2),at(al,s*(hw+.6),cy),.025,steel,grp)}
  // Hand rail rope along the posts.
  const rp=[];for(let i=0;i<=40;i++){const u=i/40;rp.push(at(u*L,s*(hw+.55),deck(u)+1.15))}for(let i=0;i<40;i++)seg(rp[i],rp[i+1],.04,steel,grp);
  for(let al=0;al<=L;al+=2.4)seg(at(al,s*(hw+.55),deck(al/L)-.2),at(al,s*(hw+.55),deck(al/L)+1.2),.05,wood,grp);
  for(const [al,g,dir] of [[-2,h0,-1],[L+2,h1,1]]){const a=at(al+dir*9,s*(hw+2.5),0);a.y=gridH(a.x,a.z)-.3;seg(at(al,s*(hw+.6),g+TH),a,.07,steel,grp);
   const blk=new T.Mesh(new T.BoxGeometry(1.4,.8,1.4),MAT_STONE);blk.position.copy(a);grp.add(blk)}
  // Prayer-flag style pennants along the cable.
  const cols=['#e3402d','#f2c230','#2f8fd8','#3fae5a','#f4f4f4'];for(let i=3;i<45;i+=2){const p=cp[i],fl=new T.Mesh(new T.PlaneGeometry(.5,.6),new T.MeshStandardMaterial({color:lin(cols[i%5]),side:T.DoubleSide,roughness:.9}));fl.position.set(p.x,p.y-.35,p.z);fl.rotation.y=yaw;grp.add(fl)}}
 // Sign at the Lärchenweg end.
 {const sg=new T.Mesh(new T.PlaneGeometry(4.6,1.4),new T.MeshStandardMaterial({map:textTex(['SUSPENSION BRIDGE','to Panorama · 112 m'],'#5c3a22','#f3e2c4'),roughness:.8}));const p=at(-2,0,h0+TH-1.9);sg.position.copy(p).addScaledVector(new V3(ux,0,uz),-.35);sg.rotation.y=yaw+PI;grp.add(sg)}
 BRIDGES.push({P0,L,ux,uz,px,pz,hw,deck})}
