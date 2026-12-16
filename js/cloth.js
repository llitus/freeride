// Freeride · Clothing in motion (since 1.8.4): fabric surface, flutter in the wind, and garment parts that lag behind the body
// How it works: every garment vertex knows how loose it is there (aCl.x), how much it creases (aCl.y) and where it sits on
// the limb (aRs). Big movements come from five extra bones (trouser legs, sleeves, jacket hem, hood) on damped springs: they
// feel the air flow, gravity, jumps, spins and landings. The fine flutter runs in the vertex shader; a seventh bone carries
// the wind to it, so every rider on screen has their own without needing their own materials.
const Cloth=(()=>{
 const U={clT:{value:0}};
 const vertexHead=`#include <common>
attribute vec4 aCl;attribute vec3 aRs;uniform float clT;varying vec3 vRs;varying vec4 vCl;`;
 const vertexMove=`#include <skinning_vertex>
#ifdef USE_SKINNING
{
 vec3 W=(bindMatrixInverse*getBoneMatrix(16.)*bindMatrix*vec4(0.,0.,0.,1.)).xyz;float s=length(W);
 vRs=aRs;vCl=vec4(0.,aCl.y,aCl.z,aCl.w);
 if(aCl.x>0.&&s>.01){
  vec3 D=W/s,sn=normalize(objectNormal);
  // Cloth is pressed on to the body where the wind hits it and lifts off on the far side.
  float amp=aCl.x*s*(.3+.7*smoothstep(-.6,.7,dot(sn,D)));
  float phase=clT*12.7+1.6*sin(.83*clT+aCl.z)+.49*sin(4.3*clT+aCl.z);
  float a=dot(aRs,vec3(16.,-23.,13.))+aCl.z+phase,b=dot(aRs,vec3(-29.,-41.,31.))+aCl.z*2.+phase*1.71;
  transformed+=sn*amp*(.006*sin(a)+.0027*sin(b)+.006)+D*amp*.006;vCl.x=amp;
 }
}
#endif`;
 const fragmentHead=`#include <common>
uniform float clT;varying vec3 vRs;varying vec4 vCl;
${GLSL_NOISE}
// Height of the folds in metres: tight rings where a limb bends, long soft drapes where the cloth hangs.
float clFold(vec2 q){
 float n=vn2(vec2(q.x*8.,q.y*31.)+vCl.z),m=vn2(vec2(q.x*17.,q.y*58.)+vCl.z+9.),d=vn2(vec2(q.x*30.,q.y*6.)+vCl.z+40.),e=vn2(vec2(q.x*13.,q.y*11.)+vCl.z+80.);
 float c=(1.-abs(2.*n-1.))*.7+m*.3;
 return mix(d*.55+e*.45,c,clamp(vCl.y*.85+.12,0.,1.));
}`;
 const fragmentColor=`#include <color_fragment>
float clH=0.,clD=length(vViewPosition);
if(vCl.w>0.&&clD<45.){
 vec2 w2=vRs.xz*vRs.xz+1e-6;w2/=w2.x+w2.y;
 clH=mix(clFold(vRs.zy),clFold(vRs.xy+vec2(3.,0.)),smoothstep(.2,.8,w2.y));
 float near=1.-smoothstep(16.,45.,clD);
 diffuseColor.rgb*=mix(1.,.74+.4*clH,near*vCl.w);
 // Fine ripstop grid, only close up
 float fine=1.-smoothstep(1.6,5.,clD);
 if(fine>0.){vec2 g=abs(fract(vec2(atan(vRs.x,vRs.z)*18.,vRs.y*150.))-.5);diffuseColor.rgb*=1.-.07*fine*smoothstep(.4,.5,max(g.x,g.y));}
 clH*=.012*near*vCl.w;
 clH+=vCl.x*(.003*sin(dot(vRs,vec3(16.,-23.,13.))+vCl.z+clT*12.7+sin(clT*.83+vCl.z))+.0014*sin(dot(vRs,vec3(-29.,-41.,31.))+vCl.z*2.+clT*21.73));
}`;
 const fragmentNormal=`#include <normal_fragment_maps>
if(vCl.w>0.&&clD<45.){
 vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);
 vec3 gr=sign(dt)*(dFdx(clH)*R1+dFdy(clH)*R2);
 normal=normalize(abs(dt)*normal-gr);
}`;
 const fragmentGlow=`#include <emissivemap_fragment>
 // A cool reflected sky rim gives fabric shape against the snow.
 float rimCloth=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 totalEmissiveRadiance+=vec3(.09,.15,.23)*rimCloth;`;
 function compile(s){
  s.uniforms.clT=U.clT;s.uniforms.noiseTex={value:NOISETEX};
  s.vertexShader=s.vertexShader.replace('#include <common>',vertexHead).replace('#include <skinning_vertex>',vertexMove);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',fragmentHead).replace('#include <color_fragment>',fragmentColor).replace('#include <normal_fragment_maps>',fragmentNormal).replace('#include <emissivemap_fragment>',fragmentGlow)
 }
 // base bone, pivot and tip in its space, spring, damping, air drag, longest swing
 const PARTS=[
  {i:10,base:3,pv:[0,0,0],tip:[0,.33,0],k:150,c:7.5,d:.0105,max:.1},{i:11,base:5,pv:[0,0,0],tip:[0,.33,0],k:150,c:7.5,d:.0105,max:.1},
  {i:12,base:7,pv:[0,0,0],tip:[0,.22,0],k:300,c:13,d:.007,max:.032},{i:13,base:9,pv:[0,0,0],tip:[0,.22,0],k:300,c:13,d:.007,max:.032},
  {i:14,base:0,pv:[0,.13,0],tip:[0,-.2,-.04],k:165,c:8,d:.0085,max:.075},{i:15,base:1,pv:[0,.3,-.05],tip:[0,.27,-.22],k:210,c:7,d:.012,max:.085}];
 for(const p of PARTS){p.pv=new V3(...p.pv);p.tip=new V3(...p.tip)}
 const WIND=16,states=new WeakMap(),A=new V3(),B=new V3(),Pv=new V3(),va=new V3(),f=new V3(),an=new V3(),d0=new V3(),d1=new V3(),qw=new T.Quaternion(),qi=new T.Quaternion(),qs=new T.Quaternion();
 // Runs after the body pose, for the own rider and for everyone else.
 function step(dt,BONES,speed,body){
  if(BONES.length<=WIND)return;
  const root=BONES[0].parent;let st=states.get(BONES);
  if(!st)states.set(BONES,st={p:PARTS.map(()=>({x:new V3(),v:new V3(),a:new V3(),off:new V3()})),wind:new V3(),first:true});
  U.clT.value=time%600;root.updateWorldMatrix(true,false);root.getWorldQuaternion(qw);qi.copy(qw).invert();
  const shelter=body?.mode==='walk'||body?.mode==='lift'&&body?.lift?.kind==='cabin';
  const weather=shelter?.035:1+.16*noise(time*.75+root.matrixWorld.elements[12]*.02,root.matrixWorld.elements[14]*.04)+.09*(snowing?1:0);
  const live=dt>.002,n=Math.min(6,Math.max(1,Math.ceil(dt/.011))),h=Math.min(dt,.066)/n;
  PARTS.forEach((p,j)=>{
   const s=st.p[j],base=BONES[p.base],bone=BONES[p.i];
   Pv.copy(p.pv).applyQuaternion(base.quaternion).add(base.position);A.copy(p.tip).applyQuaternion(base.quaternion).add(base.position);
   B.copy(A).applyMatrix4(root.matrixWorld);
   if(st.first||B.distanceToSquared(s.a)>16){s.x.copy(B);s.a.copy(B);s.v.set(0,0,0);s.off.set(0,0,0)}
   else if(live){
    va.subVectors(B,s.a).divideScalar(dt);
    const gust=weather*(.66+.21*noise(time*2.8,j*3)+.12*noise(time*5.2,j+15));
    for(let i=0;i<n;i++){
     an.lerpVectors(s.a,B,i/n);
     f.subVectors(an,s.x).multiplyScalar(p.k).addScaledVector(s.v,-p.c).addScaledVector(va,p.c).addScaledVector(s.v,-p.d*Math.min(45,s.v.length())*gust);f.y-=4.5;
     s.v.addScaledVector(f,h);s.x.addScaledVector(s.v,h)
    }
    s.off.subVectors(s.x,B);const l=s.off.length();
    if(l>p.max*2){s.off.multiplyScalar(p.max*2/l);s.x.copy(B).add(s.off);s.v.lerp(va,.3)}
    if(l>1e-5){const m=s.off.length();s.off.multiplyScalar(p.max*(j<2?.53:j<4?.41:.57)*Math.tanh(m/p.max)/m)}// the further out, the tighter the cloth
    s.a.copy(B)
   }
   d0.subVectors(A,Pv);d1.copy(s.off).applyQuaternion(qi).add(d0).normalize();d0.normalize();
   bone.quaternion.setFromUnitVectors(d0,d1).multiply(base.quaternion);
   bone.position.copy(p.pv).applyQuaternion(bone.quaternion).negate().add(Pv)
  });
  A.copy(speed);A.x+=weather*(noise(time*.87,35)*1.75+.3);A.z+=noise(time*.51,71)*.81;
  A.applyQuaternion(qi);const v=A.length();A.multiplyScalar(v>.01?-weather*Math.min(1,v/28)/v:0);
  if(live)st.wind.lerp(A,1-Math.exp(-9*dt));BONES[WIND].position.copy(st.wind);st.first=false
 }
 return {compile,step,COUNT:WIND+1,PARTS,BASE:{10:3,11:5,12:7,13:9,14:0,15:1}}
})();
