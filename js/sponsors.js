// Freeride · Sponsors (since 1.8.18): printed artwork and the backlit boxes it hangs in. Used in the tunnels.
// Every partner has a layout of its own, drawn once in 2048 x 512 and drawn again as soon as the fonts have arrived.
const Sponsors=(()=>{
 const W=2048,H=512,COND='"Barlow Condensed","Arial Narrow",Arial,sans-serif',TEXT='Barlow,Arial,sans-serif';
 const wash=(x,stops,x1=W,y1=H)=>{const g=x.createLinearGradient(0,0,x1,y1);stops.forEach(([t,c])=>g.addColorStop(t,c));x.fillStyle=g;x.fillRect(0,0,W,H)};
 const glow=(x,cx,cy,r,c)=>{const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(cx-r,cy-r,2*r,2*r)};
 const word=(x,s,px,py,size,fill,style='italic 800',max=1200)=>{x.font=style+' '+size+'px '+COND;x.textAlign='left';x.textBaseline='alphabetic';x.fillStyle=fill;x.fillText(s,px,py,max);return Math.min(max,x.measureText(s).width)};
 const line=(x,s,px,py,fill,size=58)=>{x.font='500 '+size+'px '+TEXT;x.textAlign='left';x.textBaseline='alphabetic';x.fillStyle=fill;x.fillText(s,px,py,1150)};
 const rnd2=k=>{const r=Math.sin(k*127.1+11.7)*43758.5453;return r-Math.floor(r)};
 // A drinks can, tilted, with light from the left. paint(x) draws the label in a 220 x 400 field.
 const can=(x,cx,cy,scale,tilt,paint)=>{x.save();x.translate(cx,cy);x.rotate(tilt);x.scale(scale,scale);x.translate(-110,-215);
  const body=()=>{x.beginPath();x.moveTo(28,12);x.lineTo(192,12);x.quadraticCurveTo(200,30,220,48);x.lineTo(220,382);x.quadraticCurveTo(204,404,190,418);x.lineTo(30,418);x.quadraticCurveTo(16,404,0,382);x.lineTo(0,48);x.quadraticCurveTo(20,30,28,12);x.closePath()};
  x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=46;x.shadowOffsetX=20;x.shadowOffsetY=26;x.fillStyle='#8d99a6';body();x.fill();x.restore();
  x.save();body();x.clip();x.fillStyle='#c7d0d9';x.fillRect(0,0,220,430);x.save();x.beginPath();x.rect(0,46,220,338);x.clip();paint(x);x.restore();
  const g=x.createLinearGradient(0,0,220,0);[[0,'rgba(0,0,0,.55)'],[.12,'rgba(255,255,255,.12)'],[.24,'rgba(255,255,255,.62)'],[.34,'rgba(255,255,255,.08)'],[.7,'rgba(0,0,0,.1)'],[.9,'rgba(0,0,0,.5)'],[1,'rgba(0,0,0,.72)']].forEach(([t,c])=>g.addColorStop(t,c));x.fillStyle=g;x.fillRect(0,0,220,430);
  x.restore();x.fillStyle='#dfe6ec';x.beginPath();x.ellipse(110,13,82,10,0,0,TAU);x.fill();x.fillStyle='#98a4b0';x.beginPath();x.ellipse(110,14,68,7,0,0,TAU);x.fill();
  // Cold drops on the metal.
  for(let i=0;i<46;i++){const a=rnd2(i)*204+8,b=rnd2(i+99)*320+56,r=1.5+4*rnd2(i+37)**2;x.fillStyle='rgba(255,255,255,.5)';x.beginPath();x.arc(a,b,r,0,TAU);x.fill();x.fillStyle='rgba(0,20,50,.28)';x.beginPath();x.arc(a+r*.3,b+r*.35,r*.7,0,TAU);x.fill()}
  x.restore()};
 const cube=(x,px,py,s,top,left,right)=>{const a=s*.866,b=s*.5,f=(c,...q)=>{x.fillStyle=c;x.beginPath();q.forEach(([u,v],i)=>i?x.lineTo(px+u,py+v):x.moveTo(px+u,py+v));x.closePath();x.fill();x.strokeStyle=c;x.lineWidth=.8;x.stroke()};
  f(top,[0,-s],[a,-b],[0,0],[-a,-b]);f(left,[-a,-b],[0,0],[0,s],[-a,b]);f(right,[a,-b],[0,0],[0,s],[a,b])};
 const horns=(x,cx,cy,s,c)=>{x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle=c;for(const d of [1,-1]){x.save();x.scale(d,1);x.beginPath();x.moveTo(0,-6);x.bezierCurveTo(26,-12,52,-20,58,-56);x.bezierCurveTo(80,-16,60,18,24,22);x.lineTo(14,52);x.lineTo(0,62);x.closePath();x.fill();x.restore()}x.restore()};
 const LIST=[
  {name:'z0nexSMP',draw(x){
   wash(x,[[0,'#06131b'],[.55,'#0c2f33'],[1,'#13524a']]);glow(x,1560,250,560,'rgba(120,248,184,.3)');
   // An island of blocks: water, sand, grass, stone and a few trees.
   const s=34,ox=1560,oy=250,n=13,h=(i,j)=>{const r=Math.hypot(i-6,j-6);return Math.round(3.4*Math.exp(-((i-4)**2+(j-4)**2)/9)+1.5+.8*Math.sin(i*.9+j*.5)-(r>5?(r-5)*1.5:0))};
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){const r=Math.hypot(i-6,j-6);if(r>7.2)continue;const k=h(i,j),px=ox+(i-j)*s*.866,py=oy+(i+j-12)*s*.5;
    if(k<1){cube(x,px,py+s*1.2,s,'#3fb6d8','#1d7ea6','#176a90');continue}
    for(let q=0;q<=k;q++){const t=q===k,rock=k>4&&q>2;cube(x,px,py+s-q*s,s,rock?t?'#eef6f6':'#8e9a9d':t?k===1?'#e3d59a':'#62c96b':'#8a6542',rock?'#78858a':'#6d4d31',rock?'#5c686d':'#543a25')}
    if(k===2&&(i*7+j*5)%9===1){const y=py+s-k*s;for(let q=1;q<3;q++)cube(x,px,y-q*s,s*.55,'#7a5635','#5d4027','#452f1d');for(const [a,b,c] of [[0,0,3],[0,0,4]])cube(x,px+a,y-c*s*.95+b,s*(c===4?.8:1.15),'#3fa052','#2c7a3d','#215f30')}}
   x.fillStyle='#78f8b8';x.fillRect(120,118,14,286);
   const w=word(x,'z0nex',176,318,250,'#ffffff');x.font='italic 800 250px '+COND;const m=x.measureText('SMP').width;x.fillStyle='#78f8b8';x.beginPath();x.roundRect?.(204+w,128,m+62,206,20);x.fill();word(x,'SMP',232+w,318,250,'#07212a');
   line(x,'Survival multiplayer',180,402,'#c9f5e2')}},
  {name:'BlueBull',draw(x){
   wash(x,[[0,'#06124a'],[.6,'#1238a8'],[1,'#2f7be8']]);x.save();x.globalCompositeOperation='lighter';for(let i=0;i<7;i++){x.fillStyle='rgba(120,180,255,'+(.04+.018*i)+')';x.beginPath();x.moveTo(1000+i*120,512);x.lineTo(1240+i*150,0);x.lineTo(1330+i*150,0);x.lineTo(1060+i*120,512);x.fill()}x.restore();glow(x,1600,260,430,'rgba(160,210,255,.5)');
   const label=x=>{x.fillStyle='#0d2c93';x.fillRect(0,0,220,430);x.fillStyle='#e9eef5';x.beginPath();x.moveTo(0,250);x.lineTo(220,170);x.lineTo(220,430);x.lineTo(0,430);x.fill();x.fillStyle='#ffcb3d';x.beginPath();x.arc(110,176,64,0,TAU);x.fill();horns(x,110,176,.86,'#0b2884');x.save();x.translate(110,330);x.rotate(-.05);x.textAlign='center';x.font='italic 800 58px '+COND;x.fillStyle='#0b2884';x.fillText('BLUE',0,0);x.fillText('BULL',0,46);x.restore()};
   can(x,1745,276,.98,.16,label);can(x,1505,268,1.1,-.1,label);
   word(x,'BLUE BULL',120,300,236,'#ffffff','italic 800',1060);x.fillStyle='#ffcb3d';x.fillRect(128,334,300,10);line(x,'Alpine Series',128,420,'#dbe8ff',62)}},
  {name:'Blox.Net',draw(x){
   wash(x,[[0,'#050d1c'],[.6,'#0a2345'],[1,'#0d3a66']]);glow(x,1600,240,520,'rgba(63,196,255,.32)');
   // Racks as glowing blocks, joined by a net.
   const P=[[1290,330],[1450,180],[1480,400],[1640,290],[1800,150],[1830,390],[1960,270]];x.strokeStyle='rgba(99,212,255,.55)';x.lineWidth=5;for(const [a,b] of [[0,1],[0,2],[1,3],[2,3],[1,4],[3,4],[3,5],[4,6],[5,6],[2,5]]){x.beginPath();x.moveTo(...P[a]);x.lineTo(...P[b]);x.stroke()}
   P.forEach(([a,b],i)=>{const s=i===3?92:54+8*(i%3);glow(x,a,b,s*1.7,'rgba(63,196,255,.4)');cube(x,a,b,s,'#8fe3ff','#1f7fb8','#12507f');for(let q=0;q<4;q++){x.fillStyle=q%2?'#c9f4ff':'#78f8b8';x.beginPath();x.arc(a-s*.62,b+s*(-.1+q*.2),s*.045,0,TAU);x.fill()}});
   const w=word(x,'Blox',120,304,240,'#ffffff','800');word(x,'.Net',120+w,304,240,'#3fc4ff','800');line(x,'Server hosting',128,404,'#c4e9ff',62)}},
  {name:'QUEEPERS',draw(x){
   wash(x,[[0,'#3d0610'],[.5,'#7a0d18'],[1,'#a81f22']]);for(let i=0;i<46;i++){const a=1020+rnd2(i)*1000,b=rnd2(i+50)*330,r=16+46*rnd2(i+80);x.fillStyle='rgba(255,'+(170+60*rnd2(i+5)|0)+',90,'+(.06+.16*rnd2(i+9))+')';x.beginPath();x.arc(a,b,r,0,TAU);x.fill()}
   // Market stalls below a string of lamps.
   for(let k=0;k<4;k++){const a=1110+k*235,b=512,t=k%2?196:228;x.fillStyle='#2a0a0c';x.fillRect(a,b-t+58,186,t);x.fillStyle='#ffcf73';x.fillRect(a+16,b-t+92,154,66);x.fillStyle='#5b1a12';x.fillRect(a+6,b-t+158,174,14);x.fillStyle='#f6ecdf';x.beginPath();x.moveTo(a-22,b-t+64);x.lineTo(a+93,b-t-22);x.lineTo(a+208,b-t+64);x.closePath();x.fill();x.fillStyle='#8c1a1e';x.beginPath();x.moveTo(a-22,b-t+64);x.lineTo(a+93,b-t-4);x.lineTo(a+208,b-t+64);x.closePath();x.fill()}
   x.strokeStyle='#2a0a0c';x.lineWidth=5;x.beginPath();x.moveTo(1010,60);x.quadraticCurveTo(1500,250,2048,50);x.stroke();for(let k=1;k<15;k++){const t=k/15,a=(1-t)**2*1010+2*t*(1-t)*1500+t*t*2048,b=(1-t)**2*60+2*t*(1-t)*250+t*t*50+16;glow(x,a,b,44,'rgba(255,214,107,.75)');x.fillStyle='#fff3cf';x.beginPath();x.arc(a,b,10,0,TAU);x.fill()}
   word(x,'QUEEPERS',120,300,232,'#fff4e2','800',860);x.fillStyle='#ffd66b';x.fillRect(128,334,220,10);line(x,'Christmas market',128,418,'#ffdf9b',62)}},
  {name:'KONG STRONG',draw(x){
   wash(x,[[0,'#060606'],[.6,'#17120e'],[1,'#3a1c08']]);glow(x,1620,270,520,'rgba(255,138,31,.5)');x.fillStyle='#ff8a1f';for(let i=0;i<4;i++){const a=1120+i*74;x.beginPath();x.moveTo(a+210,-10);x.quadraticCurveTo(a+90,240,a-30,522);x.quadraticCurveTo(a+150,260,a+236,-10);x.fill()}
   const label=x=>{x.fillStyle='#111';x.fillRect(0,0,220,430);x.fillStyle='#ff8a1f';x.beginPath();x.moveTo(0,120);x.lineTo(220,60);x.lineTo(220,96);x.lineTo(0,156);x.fill();x.textAlign='center';x.font='italic 800 190px '+COND;x.fillText('K',104,300);x.fillStyle='#fff';x.font='italic 800 44px '+COND;x.fillText('STRONG',110,352)};
   can(x,1790,274,1.02,.2,label);can(x,1580,268,1.12,-.06,label);
   word(x,'KONG',120,258,216,'#ffffff','italic 800',900);word(x,'STRONG',120,420,172,'#ff8a1f','italic 800',900);line(x,'Power drink',690,252,'#e8dccf',50)}}
 ];
 const sheets=[];
 function mat(k){
  k%=LIST.length;if(sheets[k])return sheets[k].m;
  const c=document.createElement('canvas');c.width=MOBILE?1024:W;c.height=MOBILE?256:H;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;
  const draw=()=>{x.setTransform(c.width/W,0,0,c.height/H,0,0);LIST[k].draw(x);x.font='500 24px '+TEXT;x.textAlign='right';x.textBaseline='alphabetic';x.fillStyle='rgba(255,255,255,.6)';x.fillText('Advertisement',W-28,H-22);
   // Light tubes behind the cloth: a touch brighter in the middle than at the rim.
   const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(0,0,0,.2)');g.addColorStop(.18,'rgba(0,0,0,0)');g.addColorStop(.82,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.2)');x.fillStyle=g;x.fillRect(0,0,W,H);t.needsUpdate=true};
  draw();sheets[k]={m:new T.MeshBasicMaterial({map:t,toneMapped:false}),draw};return sheets[k].m
 }
 try{Promise.all(['italic 800 60px "Barlow Condensed"','800 60px "Barlow Condensed"','500 40px Barlow'].map(f=>document.fonts?.load?.(f))).then(()=>sheets.forEach(s=>s&&s.draw())).catch(()=>{})}catch(e){}
 // Frame of a light box, w x h metres, print side towards +z (and -z when hung free): parts for mergeGeos.
 function frame(M,w,h,depth=.34,both=false){
  const B=new T.BoxGeometry(),at=(x,y,z,a,b,c)=>M.clone().multiply(M4(x,y,z,a,b,c)),out=[[B,'#2b3138',at(0,0,0,w+.1,h+.1,depth-.06)]],e=.13;
  for(const s of [1,-1])out.push([B,'#aeb8c1',at(0,s*(h/2+e/2),0,w+2*e,e,depth+.05)],[B,'#aeb8c1',at(s*(w/2+e/2),0,0,e,h,depth+.05)]);
  if(!both)for(const s of [-.36,0,.36]){out.push([B,'#3b434b',at(s*w,h/2+.3,.42,.07,.07,.95)],[B,'#1d2228',at(s*w,h/2+.28,.9,.5,.12,.2)])}
  return out
 }
 const face=(w,h)=>new T.PlaneGeometry(w,h);
 return {LIST,mat,frame,face}
})();
