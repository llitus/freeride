// Prüfungen für die zweite Karte (Zirbental): MAP=zirbental TEST_SCRIPT=tools/zirbental.js node tools/game-test.cjs [--mobile]
(async()=>{enterAs('Tester');retryAt=Infinity;waiting=false;
let bad=0;const test=(a,m)=>{if(!a){bad++;console.log('FAILED',m)}else console.log('PASS',m)};
const run=n=>PISTES.find(p=>p.name===n),wrap=d=>Math.atan2(Math.sin(d),Math.cos(d));
test(ZT&&MAP_ID==='-zt1'&&PISTES.length===10&&LIFTDATA.length===4,'the small map is loaded');
test(PISTES.every(p=>p.key.startsWith('z-')),'own keys for the records of this map');
test(Relief.info.left().length===0,'all runs agree about their heights');
{const o=[];for(const p of PISTES){let up=0,mx=0;for(let s=4;s<p.L-20;s+=4){const a=pisteAt(p,s),b=pisteAt(p,s+16),g=(gridH(a.x,a.z)-gridH(b.x,b.z))/16;mx=Math.max(mx,g);up=Math.min(up,g)}if(up<-.06)o.push(p.name+' climbs '+up.toFixed(2));if(mx>{gruen:.4,blau:.5,gelb:.62,rot:.72,pink:.72,lila:.88,schwarz:.95}[p.diff])o.push(p.name+' steep '+mx.toFixed(2))}test(!o.length,'runs lead down and are as steep as their colour '+o.join(', '))}
{const o=[];for(const p of PISTES){if(p.diff==='gelb')continue;for(let s=(p._start||6)+3;s<p.L-6;s+=2)for(const d of [-.75,-.4,0,.4,.75]){const a=pisteAt(p,s),x=a.x-a.dz*p.w*d,z=a.z+a.dx*p.w*d;if(solidNear(x,z,.35)&&featH(x,z)<.02)o.push(p.name+' '+[s,d,x|0,z|0].join('/'))}}test(!o.length,'nothing stands on the runs '+o.length+' '+o.slice(0,14).join(', '))}
{const p=run('Zauberwald'),o=[];for(let s=30;s<p.L-30;s+=2){const a=Zirbe.spot(p,s,Zirbe.lane(s));if(solidNear(a.x,a.z,1.6))o.push(s+'/'+(a.x|0)+'/'+(a.z|0))}test(!o.length,'the forest run has a clear line '+o.slice(0,12).join(', '))}
{const o=[];for(const L of LIFTDATA){const e=liftExit(L),y=hAt(e.x,e.z);const from=PISTES.filter(p=>{const a=pisteAt(p,p._start||9);return Math.hypot(a.x-e.x,a.z-e.z)<140});if(!from.length)o.push(L.name+' starts nowhere');for(const p of from){const a=pisteAt(p,p._start||9);if(hAt(a.x,a.z)>y+2.5)o.push(p.name+' '+(hAt(a.x,a.z)-y).toFixed(1)+' above '+L.name)}}
 for(const p of PISTES){const a=pisteAt(p,p.L-6),near=LIFTDATA.map(L=>[Math.hypot(L.ax-a.x,L.az-a.z),L]).sort((x,y)=>x[0]-y[0])[0];if(near[0]>170||hAt(near[1].ax,near[1].az)>hAt(a.x,a.z)+1.5)o.push(p.name+' ends '+near[0].toFixed(0)+' m from '+near[1].name+' '+(hAt(near[1].ax,near[1].az)-hAt(a.x,a.z)).toFixed(1))}test(!o.length,'no lift needs climbing '+o.join(', '))}
{const o=[];for(const h of VIL.plan.homes)if(roadInfo(h.x,h.z).e<0)o.push([h.x|0,h.z|0]);test(!o.length&&VIL.plan.homes.length>30,'no house stands on a street '+o.join(' '))}
// Ride every run from the start gate to the finish.
const steer=(p,s,off=0)=>{const v=P.v.length(),l=s+6+v*.7,a=p.diff==='gelb'?Zirbe.spot(p,l,Zirbe.lane(l)):Zirbe.spot(p,l,off),d=wrap(Math.atan2(a.x-P.p.x,a.z-P.p.z)-P.yaw);return d};
const ride=(p,top,board=0,off=0)=>{applyGear({...gear,board});const f=Zirbe.spot(p,p._start||9,p.diff==='gelb'?Zirbe.lane(9):off);teleport(f.x,f.z,Math.atan2(f.dx,f.dz));stand();mode=4;sel=order.indexOf(p.k);waiting=paused=false;if(sel<0)sel=0;let s=p._start||9,vmax=0,air=0,t=0;const C=[],real=crash;crash=r=>{C.push(r+' at '+Math.round(s)+' v'+Math.round(P.v.length()*3.6)+' '+[P.p.x|0,P.p.z|0]);real(r)};
 let still=0;for(;t<260&&s<p.L-14;t+=1/60){for(let k=0;k<14;k++){const q=pisteAt(p,s+1);if((P.p.x-q.x)*q.dx+(P.p.z-q.z)*q.dz>0)s+=1;else break}
  const v=P.v.length(),fly=P.mode==='air',d=fly?0:steer(p,s,off);K.KeyA=d>.05?1:0;K.KeyD=d<-.05?1:0;K.KeyS=!fly&&v>top?1:0;K.KeyW=!fly&&v<Math.min(top-2,11)?1:0;simulate(1/60);vmax=Math.max(vmax,v);if(fly)air+=1/60;still=v<.6&&P.mode==='ski'?still+1/60:0;if(still>9){C.push('stuck at '+Math.round(s)+' '+[P.p.x|0,P.p.z|0]);break}if(C.length>6)break}
 crash=real;for(const k of ['KeyA','KeyD','KeyS','KeyW'])K[k]=0;return{s:Math.round(s),L:Math.round(p.L),t:Math.round(t),v:Math.round(vmax*3.6),air:+air.toFixed(1),C}};
const part=process.env.PART;for(const p of PISTES.filter((_,i)=>!part||i%2===+part)){const tops=p.park||p.jump?[14]:p.diff==='gelb'?[11]:[13,22];for(const top of tops)for(const board of top>20?[0]:[0,1]){const r=ride(p,top,board);test(!r.C.length&&r.s>=r.L-16,p.name+' '+['ski','board'][board]+' '+r.t+' s, up to '+r.v+' km/h, air '+r.air+' s, '+r.s+'/'+r.L+' '+r.C.slice(0,4).join(' | '))}}
// The narrow ways between the runs: free of obstacles, always downhill, and they lead from the middle of one run into the other.
if(part!=='1')for(const p of Zirbe.LINKS){const o=[];for(let s=3;s<p.L-3;s+=2)for(const d of [-.85,0,.85]){const a=Zirbe.spot(p,s,d*p.w);if(solidNear(a.x,a.z,.35))o.push(s+'/'+d)}
 let up=0,mx=0;for(let s=2;s<p.L-10;s+=3){const a=Zirbe.spot(p,s),b=Zirbe.spot(p,s+8),g=(gridH(a.x,a.z)-gridH(b.x,b.z))/8;up=Math.min(up,g);mx=Math.max(mx,g)}
 const in_=(n,s)=>{const a=Zirbe.spot(p,s),r=run(n);return Zirbe.inWood(r,a.x,a.z).d<r.w};
 const r=ride(Object.assign(p,{_start:3}),13);test(!o.length&&up>-.03&&mx<.55&&in_(p.from,1)&&in_(p.to,p.L-1)&&!r.C.length&&r.s>=p.L-16,'way '+p.name+': '+r.t+' s, steepest '+mx.toFixed(2)+' '+o.slice(0,6).join(' ')+r.C.join(' | '))}
// Free, without braking: only the easy runs must forgive that.
for(const n of ['Bachweg','Almwiese','Sonnseite']){const r=ride(run(n),99);test(r.C.length<2,n+' without braking: '+r.v+' km/h '+r.C.join(' | '))}
{const M=Zirbe.TUNNEL,p=run(M.run);const a=pisteAt(p,M.from+40);teleport(a.x,a.z,0);test(Tunnels&&TUNNELS.length===1&&hAt(a.x,a.z)<gridH(a.x,a.z)+.5,'inside the tunnel one stands on the run')}
// Every lift carries the rider from the valley to the top and lets go beside a run that leads down.
if(part!=='1')for(const L of LIFTDATA){applyGear({...gear,board:0});releaseAll();boardLift(L);waiting=paused=false;let i=0;for(;i<20000&&P.mode==='lift';i++)simulate(.03);const e=liftExit(L);for(let k=0;k<60;k++)simulate(1/60);test(P.mode!=='lift'&&P.mode!=='crash'&&Math.hypot(P.p.x-e.x,P.p.z-e.z)<45&&P.p.y>L.lower.y+80,L.name+' reaches the top in '+(i*.03).toFixed(0)+' s')}
// Every race mode starts on every run.
if(part!=='0'){const o=[];applyGear({...gear,board:0});for(let k=0;k<PISTES.length;k++)for(let m=0;m<5;m++){sel=k;mode=m;try{go();waiting=paused=false;K.KeyW=1;for(let i=0;i<240;i++)simulate(1/60);releaseAll();if(!Number.isFinite(P.p.x+P.p.y+P.p.z)||P.mode==='crash')o.push(current().name+' '+m)}catch(e){o.push(current().name+' '+m+' '+e.message)}}mode=4;test(!o.length,'every mode starts on every run '+o.join(', '))}
// Both maps share one account, but each keeps to its own times.
{const keep=[{...BEST},{...records},hill.best];for(const k in BEST)delete BEST[k];for(const k in records)delete records[k];hill.best=0;
 acctApply({best:{'z-hirsch':50,Panorama:40},records:{'z-hirsch_0':51,'0_0':12,'z-hill_2':101},adler:140});
 test(BEST['z-hirsch']===50&&!('Panorama' in BEST)&&records['z-hirsch_0']===51&&!('0_0' in records)&&hill.best===101,'only times of this map come from the account');
 const c=acctCollect();test(c.adler===0&&c.records['z-hill_2']===101&&c.best['z-hirsch']===50,'the longest jump of this map is saved for itself');
 for(const k in BEST)delete BEST[k];for(const k in records)delete records[k];Object.assign(BEST,keep[0]);Object.assign(records,keep[1]);hill.best=keep[2]}
{setLang('de',true);const o=[...PISTES.map(p=>p.label),MAPS[1].sub,'Zauberwald','Alm slope'].filter(t=>t!=='Zauberwald'&&trS(t)===t);setLang('en',true);test(!o.length,'texts of this map in German '+o.join(' | '))}
{paused=false;let bad='';try{for(const [x,z] of [Zirbe.summit,[Zirbe.LAKE.x,Zirbe.LAKE.z],[60,990],Object.values(Zirbe.spot(run('Hirschsprung'),770)).slice(0,2)]){teleport(x,z,0);for(let i=0;i<40;i++){time+=.05;Zirbe.live(.05)}}}catch(e){bad=e.message}test(!bad,'birds, skaters, balloons and snow guns move '+bad)}
test(Zirbe.people===0,'only players on this mountain');
console.log('INFO',JSON.stringify(mapFacts()),Zirbe.counts);
if(bad)throw Error(bad+' checks failed')})()
