// Freeride Summit · Shared helpers, random numbers and noise
window.onerror=(m,u,l)=>{const d=document.createElement('div');d.className='err';d.textContent='Error: '+m+' (line '+l+')';document.body.appendChild(d)};
const T=THREE,PI=Math.PI,TAU=PI*2,$=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),wrapA=a=>a-TAU*Math.floor((a+PI)/TAU);
const MOBILE=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
// MAP_ID names the map. Records, builds and online rooms that only make sense on one map carry it in their key.
const MAPID=typeof MAP_ID==='string'?MAP_ID:'',MAPKEYS=['fs3d_best','alpine_records','fs3d_build','adlerPB'],mk=k=>MAPKEYS.includes(k)?k+MAPID:k;
const store={get(k,d){try{const v=localStorage.getItem(mk(k));return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(mk(k),JSON.stringify(v))}catch(e){}}};
// Touch controls are an option (B). They start on only for phones and tablets without a mouse.
const TOUCH_DEFAULT=navigator.maxTouchPoints>0&&(matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<900);
let touchOn=!!store.get('fs3d_touch2',TOUCH_DEFAULT);
document.body.classList.toggle('touch',touchOn);
const V3=T.Vector3,UPV=new V3(0,1,0),DOWNV=new V3(0,-1,0),XAX=new V3(1,0,0);
const tv1=new V3(),tv2=new V3(),tv3=new V3(),tv4=new V3(),tq1=new T.Quaternion(),tq2=new T.Quaternion(),tm4=new T.Matrix4(),te=new T.Euler();
const lin=hex=>new T.Color(hex).convertSRGBToLinear();
let RS=987654321;const rnd=()=>(RS=(RS*16807)%2147483647)/2147483647;
// New areas draw from their own seeded stream, so the old world keeps every random placement.
function withSeed(seed,fn){const keep=RS;RS=seed;try{return fn()}finally{RS=keep}}

const PERM=new Uint8Array(512);
{const p=[];for(let i=0;i<256;i++)p[i]=i;for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1)),t=p[i];p[i]=p[j];p[j]=t}for(let i=0;i<512;i++)PERM[i]=p[i&255]}
const NGX=[1,-1,1,-1,1,-1,0,0],NGZ=[1,1,-1,-1,0,0,1,-1];
function grd(h,x,y){h&=7;return NGX[h]*x+NGZ[h]*y}
function noise(x,y){const X=Math.floor(x),Y=Math.floor(y),xf=x-X,yf=y-Y,xi=X&255,yi=Y&255,u=xf*xf*xf*(xf*(xf*6-15)+10),v=yf*yf*yf*(yf*(yf*6-15)+10),a=PERM[xi]+yi,b=PERM[xi+1]+yi;
 return lerp(lerp(grd(PERM[a],xf,yf),grd(PERM[b],xf-1,yf),u),lerp(grd(PERM[a+1],xf,yf-1),grd(PERM[b+1],xf-1,yf-1),u),v)}
function fbm(x,y,o){let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*noise(x*f,y*f);f*=2.03;a*=.5}return s}
function ridged(x,y,o){let s=0,a=.55,f=1,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise(x*f,y*f));n*=n;s+=n*a*w;w=clamp(n*1.7,0,1);f*=2.1;a*=.5}return s}

const RIDGES=[
 {w:400,p:[[-1480,-545,489],[-1000,-430,641],[-560,-380,515],[-290,-300,410],[0,-250,610],[280,-320,430],[540,-350,560],[984,-354,652],[1480,-470,490]]},
 {w:280,p:[[0,-250,610],[30,20,420],[70,300,250],[110,580,90],[130,900,10]]},
 {w:280,p:[[540,-350,560],[700,40,400],[800,420,220],[860,800,60]]},
 {w:280,p:[[-560,-380,515],[-690,0,360],[-770,380,200],[-830,800,50]]},
 {w:270,p:[[0,-250,610],[-50,-560,390],[-80,-950,210]]},
 {w:300,p:[[540,-350,560],[600,-650,380],[640,-1000,260]]},
 {w:345,p:[[-1000,-430,641],[-1010,-26,446],[-925,320,273],[-987,760,78]]},
 {w:315,p:[[984,-354,652],[1040,-26,459],[982,312,258],[1090,742,82]]},
 {w:246,p:[[-1000,-430,641],[-821,-606,471],[-500,-905,274],[-265,-1100,183]]},
 {w:218,p:[[984,-354,652],[893,-676,463],[633,-963,286],[362,-1120,197]]},
 {w:252,p:[[-560,-380,515],[-413,-65,350],[-385,245,219],[-486,588,86]]}];
RIDGES.forEach(r=>{r.s=[];for(let i=0;i<r.p.length-1;i++){const[a,b,c]=r.p[i],[d,e,f]=r.p[i+1],dx=d-a,dz=e-b,l2=dx*dx+dz*dz;r.s.push([a,b,c,dx,dz,f-c,1/l2,Math.min(a,d)-3*r.w,Math.max(a,d)+3*r.w,Math.min(b,e)-3*r.w,Math.max(b,e)+3*r.w])}});
const floorH=(x,z)=>20+.1*(820-clamp(z,-1350,1350))+.000028*x*x;
const smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25};
