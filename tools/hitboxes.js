// Prüft die Hitboxen der Spielwelt: Was ist auf Körperhöhe sichtbar, und wo steht wirklich ein Hindernis?
//   TEST_SCRIPT=tools/hitboxes.js node tools/game-test.cjs            (MAP=zirbental für die zweite Karte)
// open: sichtbares Bauteil ohne Hitbox (man fährt hindurch), ghost: Hitbox, vor der nichts zu sehen ist (unsichtbare Wand).
globalThis.hitAudit=()=>{
 const S=.15,LO=.35,HI=1.6,half=typeof process==='undefined'?null:process.env.HALF,cells=new Map(),key=(x,z)=>Math.floor((x+4000)/S)*60000+Math.floor((z+4000)/S),V=[new V3(),new V3(),new V3()],nn=new V3(),e1=new V3(),e2=new V3();let mesh=0;const info=[];
 scene.updateMatrixWorld(true);
 // The rider is no part of this. What is hidden now is only too far away from the camera.
 const skip=o=>{for(let q=o;q;q=q.parent)if(q===rig||q===nearScene)return true;const m=o.material;return !m||m.isShaderMaterial||m.colorWrite===false||m.transparent&&m.opacity<.35};
 const mark=(o,mat,id)=>{const g=o.geometry,p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count;
  for(let f=0;f<n;f+=3){for(let k=0;k<3;k++)V[k].fromBufferAttribute(p,ix?ix.getX(f+k):f+k).applyMatrix4(mat);
   const [a,b,c]=V,cx=(a.x+b.x+c.x)/3,cz=(a.z+b.z+c.z)/3;if(Math.abs(cx)>WORLD||Math.abs(cz)>WORLD||half&&(half==='0')!==(cx<0))continue;
   const g0=gridH(cx,cz),lo=Math.min(a.y,b.y,c.y)-g0,hi=Math.max(a.y,b.y,c.y)-g0,w=Math.max(Math.hypot(a.x-b.x,a.z-b.z),Math.hypot(a.x-c.x,a.z-c.z),Math.hypot(b.x-c.x,b.z-c.z));if(lo>HI+w*.6||hi<LO-w*.6||w>120)continue;
   // Snow surfaces lie flat on the ground, that is no obstacle.
   nn.crossVectors(e1.subVectors(b,a),e2.subVectors(c,a));if(Math.abs(nn.y)>.8*nn.length())continue;
   const L=Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c)),N=Math.min(400,Math.max(1,Math.ceil(L/.12)));
   for(let i=0;i<=N;i++)for(let j=0;j<=N-i;j++){const u=i/N,v=j/N,s=1-u-v,x=a.x*s+b.x*u+c.x*v,y=a.y*s+b.y*u+c.y*v,z=a.z*s+b.z*u+c.z*v,h=y-hAt(x,z);if(h<LO||h>HI)continue;const k=key(x,z);if(!cells.has(k))cells.set(k,[x,z,id,h])}}};
 const land=new Set();for(const f of FEATS||[])if(f.mesh)land.add(f.mesh);
 scene.traverse(o=>{if(!o.isMesh||land.has(o)||skip(o))return;const g=o.geometry;if(!g.attributes.position)return;if(!g.boundingSphere)g.computeBoundingSphere();if(g.boundingSphere.radius>1200)return;
  const id=info.push({o,n:0})-1;mesh++;
  if(o.isInstancedMesh)return; // trees, fences and other small things in large numbers
  // Nothing of it reaches down to a rider.
  const c=e1.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld),R=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();if(R<60&&c.y-R>gridH(c.x,c.z)+HI+R*1.2)return;mark(o,o.matrixWorld,id)});
 const boxes=RAILS.map(r=>[r,Hitbox.railBox(r)]);
 const solid=(x,z,m)=>{if(boxes.some(([r,o])=>Math.abs(x-o.x)<o.r+1&&Math.abs(z-o.z)<o.r+1&&colDist(o,x,z)[0]<.5)||Hitbox.decks.some(d=>colDist(d.box,x,z)[0]<.7))return true;const g=hAt(x,z),i0=Math.floor(x/CBS),j0=Math.floor(z/CBS);for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){const a=COLB.get(ckey(i,j));if(a)for(const o of a)if(o.top>g+LO&&(!o.low||o.low<g+HI)&&colDist(o,x,z)[0]<m)return true}return false};
 // Clusters of visible cells without a hitbox.
 const open=new Map();for(const [k,c] of cells)if(!solid(c[0],c[1],.16)&&!TUNNELS.some(t=>tunnelHere(t,{x:c[0],z:c[1]})))open.set(k,c);
 const groups=[],seen=new Set();for(const [k,c] of open){if(seen.has(k))continue;const st=[k],g=[];seen.add(k);while(st.length){const q=st.pop();g.push(open.get(q));for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const w=q+i*60000+j;if(open.has(w)&&!seen.has(w)){seen.add(w);st.push(w)}}}groups.push(g)}
 const place=(x,z)=>{let best=['',1e9];for(const p of PISTES)for(let s=0;s<p.L;s+=12){const a=pisteAt(p,s),d=Math.hypot(a.x-x,a.z-z);if(d<best[1])best=[p.name+' '+s,d]}let st=['',1e9];for(const l of LIFTDATA)for(const [n,X,Z] of [['Tal',l.ax,l.az],['Berg',l.bx,l.bz]]){const d=Math.hypot(X-x,Z-z);if(d<st[1])st=[n+' '+l.name,d]}return best[0]+' ('+best[1].toFixed(0)+' m), '+st[0]+' ('+st[1].toFixed(0)+' m)'};
 const kindAt=(x,z)=>{for(const r of RAILS){const t=clamp((x-r.a.x)*r.dir.x+(z-r.a.z)*r.dir.z,0,r.len),l=Math.hypot(r.dir.x,r.dir.z)||1;if(Math.hypot(x-r.a.x-r.dir.x*t/l,z-r.a.z-r.dir.z*t/l)<1.6)return 'rail'}for(const b of BRIDGES)if(Math.hypot(x-(b.x??b.mid?.x??1e9),z-(b.z??b.mid?.z??1e9))<30)return 'bridge';return Math.hypot(x-VIL.sq[0],z-VIL.sq[1])<420?'village':''};
 const box=g=>{const xs=g.map(c=>c[0]),zs=g.map(c=>c[1]);return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]};
 const list=groups.map(g=>{const b=box(g),ids={};for(const c of g)ids[c[2]]=(ids[c[2]]||0)+1;const id=+Object.entries(ids).sort((a,b)=>b[1]-a[1])[0][0],o=info[id].o;return {n:g.length,x:(b[0]+b[1])/2,z:(b[2]+b[3])/2,w:b[1]-b[0],d:b[3]-b[2],lo:Math.min(...g.map(c=>c[3])),id,col:o.material.color?.getHexString?.()||'',par:o.parent===scene?'':'G',kind:kindAt((b[0]+b[1])/2,(b[2]+b[3])/2)}}).sort((a,b)=>b.n-a.n);
 // Outline of every hitbox: how far away is the next visible thing?
 const ghosts=[],done=new Set();for(const a of COLB.values())for(const o of a){if(done.has(o))continue;done.add(o);if(half&&(half==='0')!==(o.x<0)||!o.rect&&!o.poly&&o.r<.75&&!o.solid)continue;const g=hAt(o.x,o.z);let miss=0,all=0,worst=0;const R=Math.ceil(o.r/.3)+1;
  const pts=[];if(o.rect){const {hw,hd,c,s}=o.rect;for(let t=-1;t<=1.001;t+=.3/Math.max(hw,.3))for(const e of [-1,1])pts.push([t*hw,e*hd]);for(let t=-1;t<=1.001;t+=.3/Math.max(hd,.3))for(const e of [-1,1])pts.push([e*hw,t*hd]);for(const q of pts){const [x,z]=q;q[0]=o.x+x*c+z*s;q[1]=o.z-x*s+z*c}}else if(!o.poly)for(let t=0;t<6.28;t+=.3/o.r)pts.push([o.x+Math.cos(t)*o.r,o.z+Math.sin(t)*o.r]);else continue;
  for(const [x,z] of pts){if(hAt(x,z)+LO>o.top)continue;all++;let d=9;const I=Math.floor((x+4000)/S),J=Math.floor((z+4000)/S);for(let r=0;r<=10&&d>8;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(Math.max(Math.abs(i),Math.abs(j))===r&&cells.has((I+i)*60000+J+j)){d=Math.min(d,Math.hypot(i,j)*S)}if(d>.45){miss++;worst=Math.max(worst,d)}}
  if(all&&miss/all>.2)ghosts.push({x:o.x,z:o.z,r:o.r,hw:o.rect?.hw,hd:o.rect?.hd,share:miss/all,worst})}
 return {mesh,cells:cells.size,open:open.size,list,ghosts:ghosts.sort((a,b)=>b.r*b.share-a.r*a.share),place,colliders:done.size}
};
if(typeof process!=='undefined'){const t=performance.now(),A=hitAudit(),f=(v,d=1)=>v==null?'':v.toFixed(d);console.log('INFO',ZT?'Zirbental':'Risser-Tal',A.mesh+' meshes',A.cells+' visible cells',A.open+' without hitbox',A.colliders+' hitboxes',((performance.now()-t)/1000).toFixed(0)+' s');
 for(const q of A.list.slice(0,+process.env.TOP||45))console.log('open',q.n,f(q.w)+'x'+f(q.d),'from '+f(q.lo,2),q.kind||'-','mesh',q.id,q.col,q.par||'-',f(q.x),f(q.z),A.place(q.x,q.z));
 for(const q of A.ghosts.slice(0,+process.env.TOP||45))console.log('ghost',f(q.share*100,0)+'%',q.hw?f(q.hw*2)+'x'+f(q.hd*2):'r'+f(q.r,2),'gap '+f(q.worst,2),f(q.x),f(q.z),A.place(q.x,q.z))}
