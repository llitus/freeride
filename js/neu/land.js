// Freeride Summit · Landform: one large mountain basin that opens to the south.
// The village lies at the basin mouth. The basin floor climbs north, and the mountains rise towards a horseshoe crest.
// Every slope is concave (gentle low down, steep near the crest), so each difficulty finds its band.
// Spurs and gullies come from large ridged noise. Fine roughness grows only with height, so the basin floor stays clean.
const LAND={village:[0,2150],spineN:-350,crest:2300,floor0:30};
const spineX=z=>260*Math.sin(z/1350)+120*Math.sin(z/610+1.3);
// Basin floor height along the spine (village 30 m, basin head about 380 m).
const floorAt=z=>LAND.floor0+.12*Math.max(0,LAND.village[1]-z)-.02*Math.max(0,z-LAND.village[1]);
function landShape(x,z){
 const wx=x+fbm(x*.00042+3,z*.00042,3)*380,wz=z+fbm(x*.00042,z*.00042+7,3)*380;
 // Distance to the spine: horizontal for the basin, radial around its northern head.
 const zs=Math.max(wz,LAND.spineN),dx=wx-spineX(zs),dz=wz-zs,d=Math.hypot(dx,dz);
 const R=LAND.crest+220*noise(wx*.00045+4,wz*.00045+.5)+100*noise(wx*.0011-2,wz*.0011+1.5);
 // Crest height above the floor: highest in the north, lower towards the southern mouth.
 const south=sstep(900,3000,wz);
 const Hc=(760+190*noise(wx*.0006+9,wz*.0006+3.1)+90*noise(wx*.0016,wz*.0016+7.7))*(1-.6*south);
 const u=d/R;
 let rel=u<1?Hc*Math.pow(u,1.75):Hc*(1-.55*sstep(1,1.7,u));
 // Spurs and gullies, strongest mid-slope, never on the basin floor.
 const sp=sstep(.18,.55,u)*(1-.45*sstep(.85,1.15,u));
 rel+=sp*(ridged(wx*.0009+1.7,wz*.0009-3.2,3)-.42)*170*(1-.5*south);
 return {h:floorAt(z)+rel,u,rel}}
function landH(x,z){
 const s=landShape(x,z);let h=s.h;
 // Roughness: rolling relief everywhere, rocky ribs only high up.
 const hi=sstep(.8,.97,s.u)*(1-sstep(1.05,1.35,s.u));
 h+=fbm(x*.0032+5,z*.0032-2,3)*(8+22*sstep(.25,.8,s.u));
 h+=(ridged(x*.0062-3,z*.0062+8,3)-.5)*95*hi;
 h+=fbm(x*.014+7,z*.014,2)*(1.2+5*hi);
 // Far outside the basin the land meets the distant ring of peaks.
 const R=Math.max(Math.abs(x),Math.abs(z));if(R>2650)h=lerp(h,Math.max(h,alpineHorizon(x,z)),sstep(2650,3000,R));
 return h}
// Distant ring of peaks around the world.
const spires=[
 [-3010,-690,1150,1590,1130],[-3120,580,905,1290,1070],[-2540,1650,645,1290,900],
 [-2130,-2040,920,1160,1620],[-1330,-3060,1370,1590,1680],[100,-2690,816,1340,1300],
 [1590,-3310,1610,1950,1660],[2850,-1890,1030,1330,1560],[3150,-520,1350,1470,1800],
 [2530,1140,770,1090,1310],[3210,2150,1020,1580,1500],[-1730,3140,791,1480,1350],
 [1440,3650,835,1470,1440],[210,4960,1190,2070,1790],[-3290,4400,1510,2200,1950],
 [-4670,2190,1560,1960,2650],[4500,3630,1780,2250,1850],[4910,-2800,1860,2520,2410],
 [-4720,-3940,1980,2370,2810],[-340,-5260,1900,2970,2170]
];
function alpineHorizon(x,z){
 const wx=x+fbm(x*.00068+14,z*.00068,3)*240,wz=z+fbm(x*.00063,z*.00063+27,3)*224;
 let mass=0;
 for(const [cx,cz,peak,w,d] of spires){
  const u=(wx-cx)/w,v=(wz-cz)/d;
  if(Math.abs(u)>1.65||Math.abs(v)>1.65)continue;
  const r=Math.sqrt(u*u+v*v);
  const relief=peak*Math.pow(Math.max(0,1-r*.78),1.42);
  mass=smax(mass,relief,38)
 }
 const valley=42+36*fbm(x*.0014,z*.0014,3);
 const angle=Math.atan2(wx,wz),range=Math.hypot(x,z);
 const distant=sstep(4350,6700,range)*(850+420*Math.sin(angle*7)+260*Math.cos(angle*13));
 const base=Math.max(mass,distant),rough=sstep(25,930,base);
 const ribs=ridged(wx*.00125,wz*.00125,4)-.63;
 const gullies=Math.abs(noise(wx*.0042+12,wz*.0042));
 return valley+base+(32+rough*188)*ribs-rough*78*gullies+fbm(wx*.006,wz*.006,3)*(16+rough*37)
}
