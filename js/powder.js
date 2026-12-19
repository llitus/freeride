// Freeride · What is under the skis (since 1.8.19): how deep the powder lies, where bare rock shows, how high the road is.
// Powder.frame runs once per simulated frame and sets P.deep (0–1, how much powder), P.stone (0–1, bare rock) and P.rise
// (metres the street or its snowbank stands above the terrain). P.sink is how far the rider has sunk in, in metres.
const Powder=(()=>{
 const D=NOISETEX.image.data,cell=(i,j)=>D[(((j%256+256)%256)*256+(i%256+256)%256)*4]/255;
 // The same noise the snow shader reads, so rock is felt where it is seen.
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(cell(i,j),cell(i+1,j),u),lerp(cell(i,j+1),cell(i+1,j+1),u),v)};
 const N=new V3(),DEEP=[.44,.36,.25,.2];
 function stone(x,z){
  const gr=clamp(groomAt(x,z),0,1);if(gr>.9||Math.abs(x)>WORLD-8||Math.abs(z)>WORLD-8)return 0;
  const bare=1-sstep(.2,.78,bil(TCOL,x,z,3,2)),ny=normalAt(x,z,N,2).y,y=hAt(x,z);
  if(TEXU.texOn.value<.5)return sstep(.34,.6,bare-.16*sstep(.47,.86,ny))*(1-gr);
  const form=vn(x*.013+y*.021,z*.013+y*.021)*.6+vn(x*.047-y*.03,z*.047-y*.03)*.4,rocky=Math.max(bare,sstep(.17,.4,1-ny+(form-.5)*.34)*.66*(1-gr));
  if(rocky<.3)return 0;
  const b1=vn(x*.021+y*.013,z*.021+y*.013),b2=vn(z*.017-y*.019+40,x*.017-y*.019+40),X=x+(b2-.5)*17,Y=y+(b1-.5)*27.2,Z=z+(b1-.5)*17;
  const gully=sstep(.56,.78,vn(X*.052,Z*.052)*.65+vn(x*.15,z*.15)*.35),shelf=sstep(.55,.76,vn(Y*.085+b2*2,X*.008+Z*.011)*.7+.15);
  return sstep(.36,.5,rocky*.9-.22*sstep(.62,.95,ny)-(.5*gully+.46*shelf)*sstep(.12,.5,ny))*(1-gr)
 }
 // Where powder may lie at all (since 1.8.23): 0 on and beside runs, at lifts, stations, huts and in the village, 1 out in open
 // terrain. Right beside a run the snow is merely not groomed. A 10 m map of the distance to anything that belongs to the resort.
 const GRID=10,M=Math.ceil(2*WORLD/GRID)+1,FAR=60;let map=null;
 function survey(){
  map=new Float32Array(M*M).fill(FAR);
  // Everything within r metres counts as resort ground, distances are measured from there.
  const stamp=(x,z,r)=>{const i0=(x+WORLD)/GRID,j0=(z+WORLD)/GRID,q=(r+FAR)/GRID;
   for(let j=Math.max(0,Math.ceil(j0-q));j<=Math.min(M-1,j0+q);j++)for(let i=Math.max(0,Math.ceil(i0-q));i<=Math.min(M-1,i0+q);i++){const d=Math.hypot(i-i0,j-j0)*GRID-r,k=j*M+i;if(d<map[k])map[k]=d}};
  for(const p of PISTES)if(p.groom)for(let i=0;i<=p.n;i+=3)stamp(p.X[i],p.Z[i],p.w);
  for(const L of LIFTDATA){for(let s=0;s<L.len;s+=9)stamp(L.ax+L.dx*s,L.az+L.dz*s,5);stamp(L.ax,L.az,38);stamp(L.bx,L.bz,38)}
  // The whole village, with the meadows between its houses.
  for(let x=-420;x<=450;x+=30)for(let z=865;z<=1135;z+=30)stamp(x,z,26);
  for(const h of HUTS)stamp(h[0],h[1],24);
  stamp(hill.x,hill.z,40)
 }
 const wild=(x,z)=>{if(!map)survey();const a=clamp((x+WORLD)/GRID,0,M-1.001),b=clamp((z+WORLD)/GRID,0,M-1.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*M+i;
  return sstep(12,40,lerp(lerp(map[k],map[k+1],u),lerp(map[k+M],map[k+M+1],u),v))};
 // 0 on a run or on rock, 1 in the deepest powder. Steep faces hold less, hollows and woods more.
 const depth=(x,z,s=stone(x,z))=>{const pw=(1-clamp(groomAt(x,z),0,1))*wild(x,z);return pw<.02||streetAt(x,z)?0:pw*(1-s)*(.8+.3*noise(x*.037+9,z*.037-4))*(1-.4*sstep(.28,.52,1-normalAt(x,z,N,2).y))};
 // Resting depth for a board type at a speed: skis float up as they get faster and press in deeper in a turn.
 const goal=(board,deep,sp,press=0)=>Math.min(.6,(DEEP[board]||0)*deep*(1-(board===3?0:.62*sstep(3,17,sp)))*(1+press));
 // Height of the drawn street above the terrain, along a ski of length 2r.
 const C={c:.72,y:new Map()};
 function roadAt(x,z){
  const i=Math.floor(x/C.c),j=Math.floor(z/C.c),k=i*8192+j,a=C.y.get(k),b=C.y.get(k+1),c=C.y.get(k+8192),d=C.y.get(k+8193);
  if(a===undefined||b===undefined||c===undefined||d===undefined)return 0;
  const u=x/C.c-i,v=z/C.c-j;return Math.max(0,(u+v<1?a+(c-a)*u+(b-a)*v:d+(b-d)*(1-u)+(c-d)*(1-v))-hAt(x,z))
 }
 function road(x,z,yaw,r=0){
  if(!C.y.size||z<800||z>1200||Math.abs(x)>500)return 0;
  let h=roadAt(x,z);if(r){const X=Math.sin(yaw)*r,Z=Math.cos(yaw)*r;h=Math.max(h,roadAt(x+X,z+Z),roadAt(x-X,z-Z),.8*roadAt(x+X*.5,z+Z*.5),.8*roadAt(x-X*.5,z-Z*.5))}
  return h&&h+.012
 }
 function frame(dt){
  const on=P.mode==='ski'||P.mode==='air'||P.mode==='crash',x=P.p.x,z=P.p.z;
  P.stone=on?damp(P.stone||0,stone(x,z),18,dt):0;P.deep=on?damp(P.deep||0,depth(x,z,P.stone),14,dt):0;
  const want=on&&P.mode!=='air'?road(x,z,P.yaw,isFoot()?0:gear.board===1?.65:.8):0;P.rise=want>(P.rise||0)?lerp(P.rise||0,want,1-Math.exp(-45*dt)):damp(P.rise||0,want,16,dt);
  if(P.mode==='crash'||P.mode==='ski'&&isFoot())P.sink=damp(P.sink||0,P.mode==='crash'?.12*P.deep:goal(3,P.deep,0),10,dt);else if(P.mode!=='ski')P.sink=damp(P.sink||0,0,9,dt);
  if(P.mode!=='ski'||isFoot())P.sinkV=0
 }
 // Soft suspension while riding: it gives way under pressure, carries again and swings a little from turn to turn.
 function ride(h,sp,turned){
  if(turned&&sp>5)P.sinkV-=1.05*P.deep*Math.min(1,sp/15);
  const press=.75*Math.min(1,Math.abs(P.latA)/15)+.35*P.brake+.3*P.charge;
  P.sinkV+=((goal(gear.board,P.deep,sp,press)-P.sink)*58-P.sinkV*7.5)*h;P.sink+=P.sinkV*h;
  if(P.sink<0){P.sink=0;P.sinkV=Math.max(0,P.sinkV)}else if(P.sink>.72){P.sink=.72;P.sinkV=Math.min(0,P.sinkV)}
 }
 // ---------- the opening in the snow around skis and board (since 1.8.23) ----------
 // Riders sink into the snow, so the snow has to open: a small mesh follows the real skis and shows the trench they lie in.
 // Draw order does the rest: first trench and rider, then a lid that only writes depth, then the mountain, which the lid
 // keeps out of the opening. So the skis stay in sight at any depth, and nobody has to cut the terrain.
 const NX=MOBILE?20:34,NZ=MOBILE?26:44,HALF=1.15,BACK=-2.7,FRONT=1.6,pits=new Map();let tick=0;
 const skin=snowMat(false,false,true),lidMat=new T.MeshBasicMaterial({colorWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-12});
 function newPit(){
  const n=(NX+1)*(NZ+1),I=[];for(let j=1;j<=NZ;j++)for(let i=1;i<=NX;i++){const k=j*(NX+1)+i;I.push(k-NX-2,k-1,k-NX-1,k-NX-1,k-1,k)}
  const geo=()=>{const g=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(n*3),3);a.setUsage(T.DynamicDrawUsage);g.setAttribute('position',a);g.setIndex(I);return g};
  const g=geo(),l=geo(),c=new T.BufferAttribute(new Float32Array(n*3),3),nn=new T.BufferAttribute(new Float32Array(n*3),3);c.setUsage(T.DynamicDrawUsage);nn.setUsage(T.DynamicDrawUsage);{const d=new T.BufferAttribute(new Float32Array(n*3),3);d.setUsage(T.DynamicDrawUsage);g.setAttribute('aCord',d)}g.setAttribute('color',c);g.setAttribute('normal',nn);
  const pit=new T.Mesh(g,skin),lid=new T.Mesh(l,lidMat);pit.receiveShadow=true;pit.frustumCulled=lid.frustumCulled=false;pit.renderOrder=-6;lid.renderOrder=-4;scene.add(pit,lid);return {pit,lid}
 }
 const at=new V3(),ax=new V3(),Q=new T.Quaternion();
 // planks: the ski groups or the board, with their world matrices up to date. side 0–1: how far they are turned across the way.
 function open(key,planks,board,x,z,vx,vz){
  let e=pits.get(key);if(!e)pits.set(key,e=newPit());e.used=tick;e.pit.visible=e.lid.visible=true;
  const S=[];let hx=0,hz=0;
  for(const o of planks){o.getWorldPosition(at);ax.set(0,0,1).applyQuaternion(o.getWorldQuaternion(Q));const l=Math.hypot(ax.x,ax.z)||1;if(S.length&&ax.x*hx+ax.z*hz<0){ax.negate()}S.push([at.x,at.y,at.z,ax.x/l,ax.z/l,ax.y/l]);hx+=ax.x/l;hz+=ax.z/l}
  {let l=Math.hypot(hx,hz)||1;hx/=l;hz/=l;const sp=Math.hypot(vx,vz);
   // The long side of the opening lies behind the rider, also when riding switch.
   if(vx*hx+vz*hz<0){hx=-hx;hz=-hz;for(const s of S){s[3]=-s[3];s[4]=-s[4];s[5]=-s[5]}}
   e.flat=sp>.5?Math.abs(vx*hx+vz*hz)/sp:1;e.slide=sp>.5?Math.sign(vx*hz-vz*hx):0}
  const flat=e.flat,wide=1-flat,tail=.12+1.5*flat*flat,w0=board?.17:.085,wall=.1,n=(NX+1)*(NZ+1),P0=e.pit.geometry.attributes.position.array,L0=e.lid.geometry.attributes.position.array,C0=e.pit.geometry.attributes.color.array,N0=e.pit.geometry.attributes.normal.array,D0=e.pit.geometry.attributes.aCord.array,nose=board?.78:.98,heel=board?.78:.86;
  for(let j=0,k=0;j<=NZ;j++)for(let i=0;i<=NX;i++,k++){
   const u=(i/NX*2-1)*HALF,v=lerp(BACK,FRONT,j/NZ),X=x+hx*v+hz*u,Z=z+hz*v-hx*u,y=hAt(X,Z),fade=(1-sstep(HALF-.34,HALF-.08,Math.abs(u)))*(1-sstep(FRONT-.3,FRONT-.1,v))*sstep(BACK+.1,BACK+.35,v);let dig=0,rim=0;
   for(const s of S){
    const rx=X-s[0],rz=Z-s[2],t=rx*s[3]+rz*s[4],d=rx*s[4]-rz*s[3],up=e.slide*d<0?wide*.62:0,a=Math.abs(d)-up;
    const along=t>0?1-sstep(nose,nose+.16,t):1-sstep(heel+tail*.25,heel+tail,-t);if(along<=0)continue;
    const deep=(y-(s[1]+s[5]*t-.03))*along*fade;if(deep<=0)continue;
    dig=Math.max(dig,deep*(1-sstep(w0,w0+wall,a)));rim=Math.max(rim,Math.min(1,deep*7)*Math.exp(-(((a-w0-wall-.05)/.055)**2)))}
   // Snow that had to give way lies as a low, crumbly lip along the edge and runs out into the untouched surface.
   const c=k*3,lip=rim*(1-sstep(0,.03,dig))*(.022+.02*noise(X*4.1,Z*4.1)),on=Math.max(sstep(.002,.02,dig),sstep(.03,.2,rim));
   P0[c]=L0[c]=X;P0[c+2]=L0[c+2]=Z;P0[c+1]=y-.008*(1-on)+.012*on-dig+lip;L0[c+1]=on>0?y+.05+lip-.06*(1-on):y-.08;
   D0[c+2]=Math.min(1,dig/.36);for(let q=0;q<3;q++)C0[c+q]=Math.max(.74,bil(TCOL,X,Z,3,q))}
  const row=NX+1;for(let j=0,k=0;j<=NZ;j++)for(let i=0;i<=NX;i++,k++){const a=(i?k-1:k)*3,b=(i<NX?k+1:k)*3,f=(j?k-row:k)*3,g=(j<NZ?k+row:k)*3,ux=P0[b]-P0[a],uy=P0[b+1]-P0[a+1],uz=P0[b+2]-P0[a+2],wx=P0[g]-P0[f],wy=P0[g+1]-P0[f+1],wz=P0[g+2]-P0[f+2];
   let nx=wy*uz-wz*uy,ny=wz*ux-wx*uz,nz=wx*uy-wy*ux;const l=(Math.hypot(nx,ny,nz)||1)*(ny<0?-1:1);N0[k*3]=nx/l;N0[k*3+1]=ny/l;N0[k*3+2]=nz/l}
  for(const a of ['position','color','normal','aCord'])e.pit.geometry.attributes[a].needsUpdate=true;e.lid.geometry.attributes.position.needsUpdate=true
 }
 // After all riders are posed: the player's own opening, and the ones nobody used this frame close.
 function pitFrame(){
  if((P.mode==='ski'||P.mode==='crash'&&P.p.y<hAt(P.p.x,P.p.z)+.1)&&gear.board<2&&P.sink>.035)open('me',gear.board===1?[deck]:SK.ski,gear.board,P.p.x,P.p.z,P.v.x,P.v.z);
  for(const e of pits.values())if(e.used!==tick)e.pit.visible=e.lid.visible=false;tick++
 }
 const drawFirst=o=>o.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.renderOrder=-5});
 return {stone,depth,wild,goal,road,frame,ride,streets:C,open,pitFrame,drawFirst,pits}
})();
