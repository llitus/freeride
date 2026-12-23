// Nimmt Bilder der lokalen Testseite an (tools/measure.js, tools/photos.js) und legt sie in den angegebenen Ordner,
// am besten außerhalb des Projekts: node tools/receive.cjs <Ordner>. Endet nach zwei Stunden von selbst.
const fs=require('fs'),path=require('path'),dir=process.argv[2];fs.mkdirSync(dir,{recursive:true});
const serve=(q,r)=>{r.setHeader('Access-Control-Allow-Origin','http://localhost:8765');let b='';q.on('data',d=>b+=d);q.on('end',()=>{
 const n=path.basename(q.url).replace(/[^\w.-]/g,'');if(b&&/\.(png|jpg)$/.test(n))fs.writeFileSync(path.join(dir,n),Buffer.from(b.slice(b.indexOf(',')+1),'base64'));r.end('ok')})};
for(const h of ['127.0.0.1','::1'])require('http').createServer(serve).listen(8767,h);setTimeout(()=>process.exit(),72e5);
