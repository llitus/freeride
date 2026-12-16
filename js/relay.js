// Shared transport for the game and the WebGL-free connection check.
// Server confirms membership with "hi". An open socket alone isn't a room.
const NET_SERVER='wss://freeride-mp.freeride-sumit.workers.dev';
const mountainApp=map=> (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?
 'freeride-summit-lokal-test':'freeride-summit-multiplayer-v1')+map;

function mountainLink({base=NET_SERVER,app,room,identity,status,system,radio=()=>{},forceHttps=false}){
 const suffix='/'+encodeURIComponent(app)+'/'+encodeURIComponent(room);
 const address=base.replace(/\/$/,'');
 const sync=address.replace(/^ws/,'http')+'/sync'+suffix;
 const members=new Set(),joins=[],leaves=[],handlers=new Map();
 let active=true,ws=null,mode='',failures=0,timer,watch,controller=null;
 let lastInput=0,lastRoster=0,sentPing=0,rtt=0,token='',state=null,next=null,chat=[];
 const now=()=>performance.now();

 function found(id){
  if(typeof id!=='string'||members.has(id))return;
  members.add(id);for(const cb of joins)cb({peerId:id})
 }
 function lost(id){
  if(members.delete(id))for(const cb of leaves)cb({peerId:id})
 }
 function roster(ids){
  const next=new Set(ids);
  for(const id of members)if(!next.has(id))lost(id);
  for(const id of next)found(id)
 }
 function receive(m,via){
  if(!active||!m)return;
  if(m.radio&&via==='ws')radio(m.radio,rtt);
  if(m.type==='hi'&&Array.isArray(m.peers)){
   mode=via;failures=0;lastRoster=now();roster(m.peers);status(mode);
  }else if(m.type==='sys'){
   if(m.kind==='full'){retry(true);return}
   system(m)
  }else if(mode){
   if(m.type==='join')found(m.id);
   else if(m.type==='leave')lost(m.id);
   else if(m.type==='roster'&&Array.isArray(m.peers))roster(m.peers);
   else if(handlers.has(m.a)&&typeof m.from==='string'){
    found(m.from);
    for(const cb of handlers.get(m.a))cb(m.d,{peerId:m.from})
   }
  }
 }
 function closeTransport(){
  clearTimeout(timer);clearInterval(watch);
  if(ws){
   const old=ws;ws=null;
   old.onclose=old.onerror=old.onmessage=null;
   try{old.close()}catch{}
  }
  controller?.abort();controller=null;
  if(token){
   // Best effort only. The room also expires clients whose last request was lost.
   fetch(sync,{method:'POST',body:JSON.stringify({token,leave:true}),keepalive:true,credentials:'omit',redirect:'error'}).catch(()=>{});
   token=''
  }
  mode='';rtt=0;state=next=null;chat=[];
  if(active)roster([]);else members.clear()
 }
 function retry(full=false){
  if(!active)return;
  closeTransport();
  const delay=full?15000:Math.min(12000,600*2**Math.min(failures++,5))+Math.random()*300;
  status(full?'full':'retry');
  timer=setTimeout(start,delay)
 }
 function fallback(socket){
  if(!active||ws!==socket)return;
  closeTransport();status('fallback');
  timer=setTimeout(exchange,100)
 }
 function write(data){
  if(!ws||ws.readyState!==1)return;
  try{ws.send(data)}catch{fallback(ws)}
 }
 function start(){
  if(!active)return;
  if(forceHttps){exchange();return}
  status('connecting');
  const url=address+'/room'+suffix+'?'+new URLSearchParams(identity());
  try{ws=new WebSocket(url)}catch{fallback(null);return}
  const socket=ws;
  lastInput=now();
  socket.onmessage=event=>{
   if(!active||socket!==ws)return;
   if(event.data==='pong'){
    if(mode){rtt=now()-sentPing;lastInput=now()}
    return
   }
   let msg;
   try{
    msg=JSON.parse(event.data);
    // Workers up to 1.8.4 broadcast a JSON string inside JSON. Accept only
    // the two ordinary game actions on this compatibility path.
    if(typeof msg==='string'){
     msg=JSON.parse(msg);
     if(!msg||msg.type||(msg.a!=='st'&&msg.a!=='chat'))return
    }
   }catch{return}
   if(mode||msg?.type==='hi')lastInput=now();
   receive(msg,'ws')
  };
  socket.onclose=socket.onerror=()=>fallback(socket);
  watch=setInterval(()=>{
   if(!active||socket!==ws)return;
   const t=now();
   if(t-lastInput>(mode?16000:8000)){fallback(socket);return}
   if(!mode)return;
   sentPing=t;write('ping');
   if(t-lastRoster>=12000){lastRoster=t;write('{"a":"roster"}')}
  },4000)
 }
 // Only one POST in flight. Drop superseded position frames and never replay chat
 // after an ambiguous failure. A stalled request cannot block the next connection.
 async function exchange(){
  if(!active)return;
  const ctl=new AbortController();controller=ctl;
  const deadline=setTimeout(()=>ctl.abort(),5500),before=now();
  const body=token?{token,state,next,chat:chat.splice(0,5)}:identity();
  state=next=null;
  try{
   const response=await fetch(sync,{method:'POST',body:JSON.stringify(body),credentials:'omit',
    redirect:'error',cache:'no-store',signal:ctl.signal});
   const data=await response.json();
   if(!active||controller!==ctl)return;
   if(response.status===503&&data?.events?.[0]?.kind==='full'){retry(true);return}
   if(!response.ok||!Array.isArray(data?.events))throw Error('Missing relay response');
   rtt=now()-before;radio(data.radio,rtt);
   token=data.token||'';
   for(const event of data.events){
    receive(event,'https');
    if(!active||controller!==ctl)return
   }
   if(!token||mode!=='https'||!Array.isArray(data.peers))throw Error('Missing room confirmation');
   roster(data.peers);
   // Save requests when the player is alone or in a background tab.
   const spacing=document.hidden?1800:members.size?220:1500;
   timer=setTimeout(exchange,Math.max(40,spacing-(now()-before)))
  }catch{
   if(active&&controller===ctl)retry()
  }finally{clearTimeout(deadline);if(controller===ctl)controller=null}
 }
 function wake(){
  if(!active||document.hidden)return;
  if(mode==='https'&&!controller){clearTimeout(timer);exchange()}
  else if(mode==='ws'){lastInput=sentPing=now();write('ping');write('{"a":"roster"}')}
  else if(!mode&&!controller&&!ws){clearTimeout(timer);start()}
 }
 addEventListener('online',wake);document.addEventListener('visibilitychange',wake);
 start();
 return {
  nextSong(d){
   if(mode==='ws')write(JSON.stringify({a:'next',d}));
   else if(mode==='https')next=d
  },
  makeAction(a){
   const callbacks=[];handlers.set(a,callbacks);
   return {
    onMessage(cb){callbacks.push(cb)},
    async send(d,options){
     if(!active)return;
     if(mode==='ws'){
      if(a==='st'&&ws?.bufferedAmount>32768)return;
      write(JSON.stringify({a,d,to:options?.target}))
     }else if(mode==='https'){
      if(a==='st')state=d;
      if(a==='chat'&&chat.length<10)chat.push(d)
     }
    }
   }
  },
  onPeerJoin(cb){joins.push(cb)},onPeerLeave(cb){leaves.push(cb)},
  getPeers(){return Object.fromEntries([...members].map(id=>[id,true]))},
  async ping(){return rtt?Math.round(rtt):undefined},
  async leave(){
   active=false;closeTransport();
   removeEventListener('online',wake);document.removeEventListener('visibilitychange',wake)
  }
 }
}
