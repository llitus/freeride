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
 // 0 on a run or on rock, 1 in the deepest powder. Steep faces hold less, hollows and woods more.
 const depth=(x,z,s=stone(x,z))=>{const pw=1-clamp(groomAt(x,z),0,1);return pw<.02||streetAt(x,z)?0:pw*(1-s)*(.8+.3*noise(x*.037+9,z*.037-4))*(1-.4*sstep(.28,.52,1-normalAt(x,z,N,2).y))};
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
 return {stone,depth,goal,road,frame,ride,streets:C}
})();
