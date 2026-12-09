// Region names on the new map: the area of the nearest lift line, the village around its centre.
function regionName(x,z){
 const [vx,vz]=RESORT.village;if(Math.hypot(x-vx,z-vz)<420)return 'Dorf';
 let best='Bergland',bd=1e9;
 for(const L of RESORT.lifts){const [ax,az]=L.a,[bx,bz]=L.b,dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))),d=Math.hypot(x-ax-dx*t,z-az-dz*t);if(d<bd){bd=d;best=L.area}}
 return best}
