// Freeride · The band of the Gipfelstube: party songs with singing, all written for this game (tunes and words).
// Everything is synthesised: stomping kick, claps, off-beat bass, brass, accordion, a lead singer and a choir that
// sings along in the chorus. A song is a list of sections, a bar has eight eighths.
// Tune lines: one token per eighth. "5Hüt-" = fifth note of the scale with that syllable, "_" holds, "." rests.
const Band=(()=>{
 let c=null,out=null,hiss=null,duck=null;
 const hz=m=>440*2**((m-69)/12),SCALE=[0,2,4,5,7,9,11];
 const deg=(d,root)=>{const k=d-1;return root+12*Math.floor(k/7)+SCALE[((k%7)+7)%7]};
 // Vowels as three resonances of the throat. Diphthongs glide from the first to the second.
 const VOW={a:[760,1250,2600],e:[440,1950,2600],'ä':[560,1800,2500],i:[300,2200,2950],o:[460,820,2550],u:[330,760,2400],'ö':[410,1500,2350],'ü':[300,1750,2300]};
 const GLIDE={ei:'ai',ai:'ai',au:'au',eu:'oi','äu':'oi',ie:'ii',aa:'aa',oo:'oo',ee:'ee'};
 const HISS={sch:[2700,.16,.09],ch:[3300,.1,.07],st:[4600,.13,.08],sp:[3600,.12,.07],s:[5600,.1,.06],z:[6000,.15,.07],'ß':[5800,.12,.08],f:[4200,.07,.07],v:[4200,.07,.07],t:[4300,.15,.03],k:[2100,.15,.03],ck:[2100,.12,.03],p:[1200,.14,.03],h:[1500,.06,.06]};
 const syllables={};
 function parse(word){
  if(syllables[word])return syllables[word];
  const w=word.toLowerCase().replace(/[^a-zäöüß]/g,''),m=w.match(/^([^aeiouäöüy]*)([aeiouäöüy]+)(.*)$/)||['','','a',''];
  const v=m[2].replace(/y/g,'ü'),g=GLIDE[v]||v[0]+v[0],pick=s=>Object.keys(HISS).find(k=>s.startsWith(k)),end=s=>Object.keys(HISS).find(k=>s.includes(k));
  return syllables[word]={on:pick(m[1]),soft:/[mnlrwbdgj]/.test(m[1]),a:VOW[g[0]]||VOW.a,b:VOW[g[1]]||VOW.a,off:end(m[3]),hum:/[mnl]/.test(m[3])}
 }
 const env=(g,t,v,a,d)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+d)};
 function note(f,t,dur,type,vol,cut=0,to=out){
  const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;env(g,t,vol,.012,dur);
  if(cut){const l=c.createBiquadFilter();l.type='lowpass';l.frequency.value=cut;o.connect(l);l.connect(g)}else o.connect(g);
  g.connect(to);o.start(t);o.stop(t+dur+.03)
 }
 function noise(t,vol,f,dur,q=1){
  const s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain();
  s.buffer=hiss;l.type='bandpass';l.frequency.value=f;l.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  s.connect(l);l.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+dur+.02)
 }
 function kick(t,vol){
  const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(47,t+.1);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+.24);o.connect(g);g.connect(out);o.start(t);o.stop(t+.26);noise(t,.16,3200,.014);
  // The chords breathe with the kick: that pumping is what makes it sound like a party tent.
  duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.34,t);duck.gain.linearRampToValueAtTime(1,t+.2)
 }
 const clap=(t,vol)=>{for(const d of [0,.011,.024])noise(t+d,vol,1500,d>.02?.15:.03,.8)};
 // One sung syllable. A choir is the same syllable from several throats, a little apart in time and pitch.
 function sing(m,t,dur,word,vol,throats){
  const s=parse(word),start=t+(s.on?.035:0),end=t+dur,mix=c.createGain();
  if(s.on){const [f,v,d]=HISS[s.on];noise(t-.012,v*vol*2.6,f,d,1.4)}
  if(s.off){const [f,v,d]=HISS[s.off];noise(Math.max(start+.07,end-.05),v*vol*1.9,f,d,1.4)}
  mix.gain.setValueAtTime(0,start);
  if(s.soft){mix.gain.linearRampToValueAtTime(vol*.3,start+.02);mix.gain.linearRampToValueAtTime(vol,start+.07)}else mix.gain.linearRampToValueAtTime(vol,start+.025);
  mix.gain.setValueAtTime(vol*.86,Math.max(start+.08,end-.07));mix.gain.linearRampToValueAtTime(.0001,end+.02);mix.connect(out);
  const bands=[1,.62,.3].map((v,k)=>{
   const l=c.createBiquadFilter(),g=c.createGain();l.type='bandpass';l.Q.value=[5,9,10][k];g.gain.value=v*3;
   l.frequency.setValueAtTime(s.soft&&!k?290:s.a[k],start);l.frequency.linearRampToValueAtTime(s.a[k],start+.05);
   if(s.b!==s.a){l.frequency.setValueAtTime(s.a[k],lerp(start,end,.45));l.frequency.linearRampToValueAtTime(s.b[k],lerp(start,end,.88))}
   if(s.hum)l.frequency.linearRampToValueAtTime([280,1100,2300][k],end);
   l.connect(g);g.connect(mix);return l
  });
  const chest=c.createBiquadFilter(),body=c.createGain();chest.type='lowpass';chest.frequency.value=420;body.gain.value=.34;chest.connect(body);body.connect(mix);
  for(const [cents,late,level] of throats){
   const o=c.createOscillator(),g=c.createGain(),wob=c.createOscillator(),dep=c.createGain(),f=hz(m)*2**(cents/1200),b=start+late;
   o.type='sawtooth';o.frequency.setValueAtTime(f*.965,b);o.frequency.exponentialRampToValueAtTime(f,b+.055);
   wob.frequency.value=5.1+late*20;dep.gain.setValueAtTime(0,b);dep.gain.linearRampToValueAtTime(f*(dur>.5?.011:.004),b+Math.min(.4,dur));wob.connect(dep);dep.connect(o.frequency);
   g.gain.value=level;o.connect(g);for(const l of bands)g.connect(l);g.connect(chest);
   o.start(b);wob.start(b);o.stop(end+.04);wob.stop(end+.04)
  }
 }
 const ONE=[[0,0,.2],[7,.006,.12]],ALL=[[0,0,.12],[-13,.014,.1],[15,.022,.1],[-1207,.01,.1],[9,.031,.08],[1194,.018,.05]],SOME=ALL.slice(0,4);
 // ---------- Songs ----------
 // sec: [kind, chords per bar, tune lines (two bars each), shouts {eighth: word}]
 const V='verse',P1='pre',C='chorus',H='hook',YAY={12:'Hey!',14:'Hey!',28:'Hey!',30:'Hey!',44:'Hey!',46:'Hey!',62:'Hey!'},CHU={12:'Tschu!',14:'Tschu!',28:'Tschu!',30:'Tschu!',60:'Hey!',62:'Hey!'};
 const twice={28:'Hey!',30:'Hey!',60:'Hey!',62:'Hey!'},ohoh={28:'Oh!',30:'Oh!',60:'Oh!',62:'Oh!'};
 const gPre=[P1,'4 5 6 5',['. 6Und 6al- 6le 6Hän- 6de 8in 8die 7Höh’ _ _ _ . . . .','. 8wir 8tan- 8zen 7heut 6im 7Pul- 8ver- 9schnee _ _ _ _ _ . .'],{}];
 const gC1=[C,'1 5 6 4 1 5 5 1',['8Hey _ 8hey _ . 8Hüt- 9ten- 10gau- 9di _ _ . . . . .','. . 8die 10gan- 10ze 10Hüt- 9te _ 8bebt _ _ . . . . .','8Hey _ 8hey _ . 8Hüt- 9ten- 10gau- 9di _ _ . . . . .','. . . 7so 9wird 9am 10Berg 9ge- 8lebt _ _ _ _ . . .'],YAY];
 const gC2=[C,'1 5 6 4 1 5 5 1',['10Oh _ 8oh 10oh _ 8oh 9oh _ 9oh _ _ . . . . .','10Oh _ 8oh 10oh _ 8oh 6oh _ 8oh _ _ . . . . .','8Hey _ 8hey _ . 8Hüt- 9ten- 10gau- 9di _ _ . . . . .','. . 7wir 7tan- 9zen 9bis 10zum 9Mor- 8gen- _ 8rot _ _ . . .'],YAY];
 const rPre=[P1,'4 5 6 5',['. 6Der 6Wirt 6der 6läu- 6tet 8schon 8die 7Glock’ _ _ _ . . . .','. 8auf 8ei- 8nem 7Bein 6da 7steht 8kein 9Bock _ _ _ _ _ . .'],{}];
 const rEnd=['9Und _ 9wer 9noch 9steht _ 10der 9singt 7mit _ 7mir _ _ . . .','9Schnee 9auf 9dem 9Dach _ 9und 10Schaum 9auf’m 8Bier _ _ _ . . . .'];
 const rC1=[C,'1 1 4 1 5 5 5 1',['8Run- _ 8de 8für 10al- _ 8le _ . . . . . . . .','8Run- _ 8de 8für 11al- _ 10le _ . . . . . . . .',...rEnd],{10:'Prost!',14:'Prost!',26:'Prost!',30:'Prost!',44:'Hey!',46:'Hey!',62:'Prost!'}];
 const rC2=[C,'1 1 4 1 5 5 5 1',['10La 10la 10la _ 8la 8la 10la _ 8la _ _ . . . . .','11La 11la 11la _ 8la 8la 11la _ 10la _ _ . . . . .',...rEnd],{...YAY,62:'Prost!'}];
 const jPre=[P1,'4 4 5 5',['8Drei! _ . . 8Zwei! _ . . 8Eins! _ . . . . . .','. . 9und 9los _ 9geht’s _ _ _ _ _ _ _ _ . .'],{}];
 const jEnd=['8Fährt 8heu- 8te 8Nacht _ 6ein 8letz- 6tes 8Mal _ _ . . . . .','. . 9und 9kei- 9ner 9will 10zu- 9rück 8ins _ 8Tal _ _ . . .'];
 const jC1=[C,'1 1 5 5 4 1 5 1',['5Hol- _ 8la- 10di- 10ri- _ 12o _ _ . 10der 9Jo- 8del _ . .','5Hol- _ 7la- 9di- 9ri- _ 11o _ _ . 9Ex- _ 7press _ . .',...jEnd],{44:'Hey!',46:'Hey!',62:'Hey!'}];
 const jC2=[C,'1 1 5 5 4 1 5 1',['5Hol- _ 8la- 10di- 10ri- _ 12o _ . . . . . . . .','5Hol- _ 7la- 9di- 9ri- _ 11o _ . . . . . . . .',...jEnd],{...YAY,12:'Tschu!',14:'Tschu!',28:'Tschu!',30:'Tschu!'}];
 const SONGS=[
  {name:'Hüttengaudi',bpm:136,root:55,sec:[
   [H,'1 5 6 4 1 5 4 1',['8 . 8 9 10 . 9 8 9 . 5 . 9 . . .','10 . 10 11 12 . 11 10 8 . 6 . 8 . . .','8 . 8 9 10 . 9 8 9 . 5 . 9 . . .','8 . 10 9 8 . 7 6 8 . 8 . 8 . . .'],{30:'Hey!',62:'Hey!'}],
   [V,'1 1 4 1 5 5 1 5',['. 3Die 5Ski 5steh’n 5vor 5der 6Hüt- 5ten- 3tür _ _ . . . . .','. 4der 6Wirt 6der 6zapft 6das 8näch- 6ste 5Bier _ _ . . . . .','. 5Der 7Schnee 7der 7glit- 7zert 9bis 7ins 5Tal _ _ . . . . .','. 5wir 8fah- 8ren 7mor- 7gen 6noch 6ein- 5mal _ _ . . . . .'],twice],gPre,gC1,gC2,
   [V,'1 1 4 1 5 5 1 5',['. 3Der 5Lift 5macht 5zu, 5wir 6ma- 5chen 3auf _ _ . . . . .','. 4und 6stei- 6gen 6auf 6die 8Bän- 6ke 5drauf _ _ . . . . .','. 5Wer 7heu- 7te 7noch 7nach 9Hau- 7se 5geht _ _ . . . . .','. 5der 8weiß 8nicht, 7wo 7die 6Stu- 6be 5steht _ _ . . . . .'],twice],gPre,[...gC1,2],[...gC2,2]]},
  {name:'Runde für alle',bpm:130,root:52,sec:[
   [H,'1 1 4 1 5 5 5 1',['5 . 8 . 10 . 8 10 12 . 10 . 8 . . .','11 . 10 9 8 . 6 8 10 . 8 . 5 . . .','9 . 9 10 11 . 10 9 7 . 9 . 5 . . .','9 . 11 10 9 . 8 7 8 . 8 . 8 . . .'],{30:'Prost!',62:'Prost!'}],
   [V,'1 1 4 1 5 5 5 1',['. 5Der 5letz- 5te 5Lift 5steht 3längst 2schon 1still _ _ . . . . .','. 6und 6kei- 6ner 6weiß 6wer 8heim- 6geh’n 5will _ _ . . . . .','. 5Die 7Stie- 7fel 7drü- 7cken, 6ganz 5e- 2gal _ _ . . . . .','. 5wir 5sin- 5gen 7laut 7durchs 9gan- 7ze 8Tal _ _ . . . . .'],ohoh],rPre,rC1,rC2,
   [V,'1 1 4 1 5 5 5 1',['. 5Der 5Schi- 5leh- 5rer 5tanzt 3auf 2dem 1Tisch _ _ . . . . .','. 6die 6Wan- 6der- 6grup- 6pe 8wird 6grad 5frisch _ _ . . . . .','. 5Und 7drau- 7ßen 7schneit 7es 6oh- 5ne 2Ruh’ _ _ . . . . .','. 5drum 5macht 5die 7Tür 7von 9in- 7nen 8zu _ _ . . . . .'],ohoh],rPre,[...rC1,2],[...rC2,2]]},
  {name:'Jodel-Express',bpm:142,root:50,sec:[
   [H,'1 1 5 5 4 1 5 1',['5 8 10 8 12 . 10 . 5 8 10 8 12 . . .','5 7 9 7 11 . 9 . 5 7 9 7 11 . . .','6 8 11 8 13 . 11 . 5 8 10 8 12 . . .','5 7 9 11 9 . 7 . 8 . 8 . 8 . . .'],{14:'Tschu!',30:'Tschu!',62:'Hey!'}],
   [V,'1 1 5 5 5 5 1 1',['. 5Ein 5Zug 5fährt 5durch 5den 8Son- 5nen- 3schein _ _ . . . . .','. 5der 7Schaff- 7ner 7ruft: 7Steigt 9al- 7le 5ein! _ _ . . . . .','. 5Der 7Kes- 7sel 7dampft, 7die 9Pfei- 7fe 5schreit _ _ . . . . .','. 5und 8bis 8ins 8Tal 8ist 10es 9noch 8weit _ _ . . . . .'],CHU],jPre,jC1,jC2,
   [V,'1 1 5 5 5 5 1 1',['. 5Die 5O- 5ma 5schwingt 5den 8Wan- 5der- 3stock _ _ . . . . .','. 5der 7O- 7pa 7tanzt 7im 9Fal- 7ten- 5rock _ _ . . . . .','. 5Im 7Spei- 7se- 7wa- 7gen 9ist 7was 5los _ _ . . . . .','. 5der 8Ap- 8fel- 8stru- 8del 10rie- 9sen- 8groß _ _ . . . . .'],CHU],jPre,[...jC1,2],[...jC2,2]]}];
 // Unfold every song into one list of eighths: {sec, bar, k, chord, up, d, w, len, shout, fill} plus its lines of words.
 for(const s of SONGS){
  s.ev=[];s.lines=[];
  for(const [kind,chords,tune,shout,up=0] of s.sec){
   const ch=chords.split(' ').map(Number),base=s.ev.length;
   tune.forEach((line,r)=>{
    const tk=line.split(' ');if(tk.length!==16)throw Error(s.name+': '+tk.length+' · '+line);
    const words=[];
    tk.forEach((x,j)=>{
     const i=base+r*16+j,m=x.match(/^(\d+)(.*)$/),e={kind,bar:r*2+(j>>3),k:j&7,chord:ch[r*2+(j>>3)],up,last:r===tune.length-1&&j>7};
     if(m&&m[2]!=='_'){e.d=+m[1];e.w=m[2];e.len=1;while(tk[j+e.len]==='_')e.len++;if(e.w)words.push([i,e.w])}
     if(shout[r*16+j])e.shout=shout[r*16+j];s.ev[i]=e
    });
    if(words.length){
     let full='';const marks=words.map(([i,w])=>{const at=full.length;full+=w.endsWith('-')?w.slice(0,-1):w+' ';return [i,full.length]});
     s.lines.push({from:base+r*16,to:base+r*16+16,text:full.trim(),marks})
    }
   })
  }
  s.len=s.ev.length
 }
 function play(song,i,t){
  const e=song.ev[i],x=30/song.bpm,k=e.k,root=song.root+e.up,tri=[0,2,4].map(n=>deg(e.chord+n,root));
  const low=deg(e.chord,root)-(e.chord>4?24:12),ch=e.kind===C,pre=e.kind===P1,hook=e.kind===H,roll=pre&&e.last;
  // Drums
  if(!(k&1)&&!(roll&&k>5))kick(t,ch?.78:.66);
  if((k===2||k===6)&&!pre)clap(t,ch?.3:.22);
  if(k&1)noise(t,ch?.13:.09,8200,.1);else noise(t,.04,9000,.035);
  if(ch)noise(t+x/2,.035,9500,.03);
  if(pre&&!e.last&&(k===2||k===6))clap(t,.18);
  if(roll){const v=.05+.16*((e.bar&1)*8+k)/16;noise(t,v,1900,.07);noise(t+x/2,v,1900,.07)}
  if(ch&&!k&&!(e.bar%8))noise(t,.2,6500,1.1,.4);
  // Bass jumps on the off-beats
  if(k&1)note(hz(low+(k===3||k===7?12:0)),t,x*.82,'sawtooth',.26,520);
  else if(!k)note(hz(low),t,x*.9,'triangle',.32,400);
  // Accordion and brass
  if(k&1)for(const n of tri)note(hz(n+12),t,x*.55,'sawtooth',ch||hook?.05:.036,ch?3200:2300,duck);
  if(!k)for(const n of tri){note(hz(n),t,x*7.7,'sawtooth',ch?.03:.018,ch?1900:1100,duck);if(ch)note(hz(n+12)*1.005,t,x*7.7,'sawtooth',.02,2400,duck)}
  // Tune
  if(e.d){
   const m=deg(e.d,root),d=x*e.len*(e.len>1?.97:.9);
   if(!e.w||ch){const v=hook?1:.5,f=hz(m+12);note(f,t,d,'sawtooth',.06*v,3800);note(f*1.007,t,d,'sawtooth',.05*v,3800);note(f*.5,t,d,'square',.04*v,2200)}
   if(e.w){sing(m,t,d,e.w,ch?.3:.36,ONE);if(ch)sing(m,t+.008,d,e.w,.3,MOBILE?SOME:ALL);else if(pre)sing(m,t+.01,d,e.w,.2,SOME)}
   // Second voice a third above in the chorus after the key change
   if(e.w&&ch&&e.up)sing(deg(e.d+2,root),t+.012,d,e.w,.13,SOME)
  }
  if(e.shout){sing(root+(e.shout==='Hey!'?9:7),t,x*1.15,e.shout,.42,[[-40,0,.1],[35,.012,.1],[310,.02,.08],[-520,.006,.1],[90,.03,.07]]);noise(t,.07,1700,.16,.7)}
 }
 return {SONGS,play,
  use(ctx,dest){
   c=ctx;out=dest;duck=c.createGain();duck.connect(out);
   hiss=c.createBuffer(1,c.sampleRate,c.sampleRate);const a=hiss.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  },
  // The line being sung at eighth i: [words sung so far, rest of the line, next line]
  line(song,i){
   const n=song.lines.findIndex(l=>i<l.to);if(n<0||i<song.lines[n].from-4)return null;
   const l=song.lines[n];let at=0;for(const [j,q] of l.marks)if(i>=j)at=q;
   return [l.text.slice(0,at),l.text.slice(at),song.lines[n+1]?.from===l.to?song.lines[n+1].text:'']
  }}
})();
