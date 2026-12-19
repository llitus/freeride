// Freeride · Photo surfaces (since 1.8.10): real rock and snow for slopes and boulders, from graphics level Medium on.
// Photos: "Cliff Side" and "Snow 02" from polyhaven.com (CC0). Each material is one grey picture with four panels,
// brightness | bend sideways / bend downwards | height, so nothing is lost to colour compression.
// The shaders live in render.js (GLSL_SURF, snowMat) and world.js (rockMat). Until the pictures are there, and on Low,
// both draw their old calculated pattern. The pictures live only on GitHub, not in the local project folder: on
// localhost they come from the published page instead.
const Surface=(()=>{
 let state=0,want=false;
 function unpack(img){
  const n=img.naturalWidth>>1,c=document.createElement('canvas');c.width=c.height=2*n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
  const s=x.getImageData(0,0,2*n,2*n).data,d=new Uint8Array(n*n*4),W=2*n;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=(j*W+i)*4,b=((j+n)*W+i)*4,o=(j*n+i)*4;d[o]=s[a];d[o+1]=s[a+n*4];d[o+2]=s[b];d[o+3]=s[b+n*4]}
  const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t
 }
 const HOME=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'https://llitus.github.io/freeride/':'';
 const get=name=>new Promise((ok,no)=>{const i=new Image();if(HOME)i.crossOrigin='anonymous';i.onload=()=>{try{ok(unpack(i))}catch(e){no(e)}};i.onerror=()=>no(Error(name));i.src=HOME+'img/tex/'+name+'.jpg?v=1'});
 function use(on){
  want=on;TEXU.texOn.value=on&&state===2?1:0;if(!on||state)return;
  state=1;Promise.all([get('rock'),get('snow')]).then(([r,s])=>{TEXU.rockTex.value=r;TEXU.snowTex.value=s;state=2;TEXU.texOn.value=want?1:0})
   .catch(e=>{state=0;console.warn('Photo surfaces not loaded',e)})
 }
 return {use,get ready(){return state===2}}
})();
