// Freeride Summit · Height grid, feature registry, piste and lift definitions (new terrain system)
// The grid is uniform over the whole resort (±CORE) and only grows coarser in a thin rim to the world edge.
// Runs therefore get the same fine detail everywhere. Their routes come from tools/resort-planner.js (stored in resort-data.js).
const rawH=landH,OW=-1e4; // OW: no protected old area any more (old code paths treat everything as "new").
const WORLD=3000,CORE=2640,INNER=MOBILE?976:1464,BAND=MOBILE?24:36,N=INNER+2*BAND,CELL=2*CORE/INNER,NV=N+1,NN=NV*NV;
const BDL=(2*(WORLD-CORE)/BAND-2*CELL)/(BAND-1),bandD=j=>CELL*j+BDL*j*(j-1)/2;
function bandG(d){let j=Math.floor((-(CELL-BDL/2)+Math.sqrt((CELL-BDL/2)**2+2*BDL*d))/BDL);j=clamp(j,0,BAND-1);if(j<BAND-1&&bandD(j+1)<=d)j++;else if(j>0&&bandD(j)>d)j--;return j+(d-bandD(j))/(CELL+BDL*j)}
const gxOf=x=>x<-CORE?BAND-bandG(-CORE-x):x>CORE?N-BAND+bandG(x-CORE):BAND+(x+CORE)/CELL;
const axis=Float64Array.from({length:NV},(_,i)=>i<BAND?-CORE-bandD(BAND-i):i>N-BAND?CORE+bandD(i-N+BAND):-CORE+(i-BAND)*CELL);
const HB=new Float32Array(NN),HG=new Float32Array(NN),TGX=new Float32Array(NN),TGZ=new Float32Array(NN),GROOM=new Float32Array(NN),ZONE=new Int8Array(NN).fill(-1),EDGE=new Float32Array(NN).fill(1e9),CORD=new Float32Array(NN*3),TCOL=new Float32Array(NN*3),DENS=new Float32Array(NN);
function gridH(x,z){let gx=gxOf(x),gz=gxOf(z);gx=clamp(gx,0,N-1e-4);gz=clamp(gz,0,N-1e-4);const ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*NV+ix,ha=HG[i],hb=HG[i+1],hc=HG[i+NV],hd=HG[i+NV+1];
 return fx+fz<=1?ha+(hb-ha)*fx+(hc-ha)*fz:hd+(hc-hd)*(1-fx)+(hb-hd)*(1-fz)}
function bil(A,x,z,st=1,o=0){let gx=gxOf(x),gz=gxOf(z);gx=clamp(gx,0,N-1e-4);gz=clamp(gz,0,N-1e-4);const ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*NV+ix;
 return lerp(lerp(A[i*st+o],A[(i+1)*st+o],fx),lerp(A[(i+NV)*st+o],A[(i+NV+1)*st+o],fx),fz)}
const vIdx=(x,z)=>clamp(Math.round(gxOf(z)),0,N)*NV+clamp(Math.round(gxOf(x)),0,N);

const FEATS=[],FBIN=new Map(),FBS=24,bkey=(i,j)=>(i+200)*1000+(j+200);
function regFeat(f){f.bins=[];const i0=Math.floor(f.bb[0]/FBS),i1=Math.floor(f.bb[1]/FBS),j0=Math.floor(f.bb[2]/FBS),j1=Math.floor(f.bb[3]/FBS);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=bkey(i,j);let a=FBIN.get(k);if(!a)FBIN.set(k,a=[]);a.push(f);f.bins.push(k)}FEATS.push(f);return f}
function unregFeat(f){for(const k of f.bins){const a=FBIN.get(k),i=a.indexOf(f);if(i>=0)a.splice(i,1)}const i=FEATS.indexOf(f);if(i>=0)FEATS.splice(i,1);if(f.mesh){scene.remove(f.mesh);f.mesh.geometry.dispose()}}
function featH(x,z){const a=FBIN.get(bkey(Math.floor(x/FBS),Math.floor(z/FBS)));if(!a)return 0;let h=0;for(let i=0;i<a.length;i++)h+=a[i].fn(x,z);return h}
const hAt=(x,z)=>gridH(x,z)+featH(x,z);
function normalAt(x,z,out,e=.35){const hx=hAt(x+e,z)-hAt(x-e,z),hz=hAt(x,z+e)-hAt(x,z-e);return out.set(-hx,2*e,-hz).normalize()}
const groomAt=(x,z)=>bil(GROOM,x,z);
function downhillYaw(x,z){const gx=hAt(x+1.5,z)-hAt(x-1.5,z),gz=hAt(x,z+1.5)-hAt(x,z-1.5);return Math.atan2(-gx,-gz)}

// Runs: names, themes and widths stay; the routes come from the planner (RESORT.routes).
const PISTES=[
 {key:'blue',name:'Panorama',label:'Blue piste · south-west valley',col:'#2a78ff',w:22,groom:1,timed:1,pts:[[-70,-215],[-160,-175],[-250,-115],[-300,-20],[-260,80],[-330,180],[-400,280],[-340,400],[-250,500],[-300,620],[-200,720],[-110,800]]},
 {key:'red',name:'Ridge Run',label:'Red piste · east valley',col:'#e5383b',w:16,groom:1,timed:1,pts:[[500,-300],[460,-200],[500,-90],[430,20],[470,130],[400,240],[440,360],[370,470],[400,580],[320,690],[230,790]]},
 {key:'black',name:'North Couloir',label:'Black piste · north face',col:'#15171c',w:13,groom:1,timed:1,pts:[[20,-295],[60,-380],[40,-460],[100,-540],[80,-630],[140,-720],[150,-810]]},
 {key:'park',name:'Snowpark',label:'Snowpark',col:'#ff9f1c',w:30,groom:1,timed:0,pts:[[180,250],[205,380],[215,510],[195,640],[165,770]]},
 {key:'powder',name:'West Face',label:'Freeride route',col:'#ffd23f',w:30,groom:0,timed:1,pts:[[-600,-345],[-680,-300],[-760,-210],[-800,-90],[-760,40],[-820,160],[-790,290],[-850,410],[-800,540],[-850,690]]}];
PISTES[3].timed=1;
[
 ['Falkensturz','Schwarz · Steilhang und Doppelwellen','#22293b',15,[[-85,-306],[-113,-417],[-183,-519],[-180,-620],[-241,-746],[-280,-878]]],
 ['Tannenrausch','Wald · Engstellen und Bauminseln','#08785f',16,[[-554,-235],[-522,-87],[-565,60],[-533,220],[-602,380],[-569,510],[-623,656],[-576,800]]],
 ['Flugschule','Big Air · 10-m-Megarampe an zweiter Stelle','#da491b',25,[[22,-120],[38,64],[64,245],[72,425],[45,600],[32,760]]],
 ['Eisbrecher','Schwarz · Buckelfelder und Steilkurven','#26354c',14,[[509,-404],[458,-515],[386,-606],[404,-700],[345,-790],[322,-892]]],
 ['Donnergrat','Speed · Lange Schussfahrt mit Bodenwellen','#be1942',21,[[628,-255],[666,-92],[731,116],[742,284],[805,473],[810,618],[859,800]]],
 ['Wolfszahn','Schwarz · Felsinseln und Klippensprünge','#201c34',15,[[-560,-445],[-506,-558],[-440,-651],[-461,-755],[-410,-890]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,groom:1,timed:1,key:'extra'+i}));
['Blau · Weite Kurven und sanfte Wellen','Rot · Wellen und seitliche Kicker','Schwarz · Steile Buckelpiste','Park · Rails, Boxen und Kicker','Freeride · Tiefschnee und Felsstufen'].forEach((s,i)=>PISTES[i].label=s);
[
 ['Gletscherpipe','Halfpipe · runde Wände bis in die Senkrechte','#773ec4',22,[[676,-394],[723,-509],[771,-625],[818,-740],[866,-856]]],
 ['Adlerklamm','Schwarz · Steilrinne mit drei Felsstufen','#191c2b',14,[[-736,-462],[-796,-555],[-820,-658],[-873,-759],[-846,-892]]],
 ['Wellenritt','Ski-Cross · Wellenpaare und Steilkurven','#d33b39',19,[[-87,-61],[-117,80],[-81,201],[-125,330],[-101,458],[-155,565],[-122,670]]],
 ['Polarstern','Slopestyle · Boxen, Rails und zwei Sprunglinien','#b54e08',23,[[268,-379],[260,-487],[238,-602],[253,-729],[228,-881]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,groom:1,timed:1,key:'line'+i}));
// Continuous west bowl, east ridge, north switchbacks and village runout.
// The waypoints are corridors. The snowfield determines the exact route and gradient.
[
 ['Spiralgrat','Felsgassen · Wellen · Spitzkehren','#5237af',18,[[-1002,-382],[-923,-254],[-962,-175],[-1062,-104],[-1050,-4],[-931,87],[-907,180],[-1015,285],[-1015,384],[-927,477],[-921,597],[-980,755]]],
 ['Kristallpass','Vier Eistunnel am Ostgrat','#007499',26,[[962,-308],[906,-175],[982,-47],[924,68],[967,181],[914,333],[1013,467],[961,590],[974,767]]],
 ['Skyline Park','Sprunglinien am Westhang','#c14913',26,[[-1090,-308],[-1135,-143],[-1110,49],[-1152,201],[-1092,372],[-1122,558],[-1043,711],[-887,815]]],
 ['Drachenrücken','Nordgrat · Felsrücken und Buckel','#a42249',19,[[-940,-480],[-952,-635],[-809,-713],[-685,-664],[-587,-779],[-589,-912],[-446,-984],[-301,-936],[-182,-1034],[4,-1020]]],
 ['Wildbruch','Ostflanke · Tiefschnee und Drops','#276a39',24,[[1062,-294],[1140,-167],[1093,-14],[1162,119],[1080,225],[1141,348],[1102,482],[1151,607],[1078,767],[971,848]]],
 ['Adlerschanze','K 120 · Leertaste an der Kante lösen','#ce2937',19,[[299,-264],[299,-155],[299,-65],[299,95],[299,206],[328,335],[281,461],[317,598],[242,743]]],
 ['Steinbock','Enge Nordost-Traverse · kurze Schwünge','#383552',15,[[1000,-436],[1071,-567],[950,-644],[961,-788],[809,-820],[705,-947],[552,-920],[454,-1043],[273,-1069],[121,-967]]],
 ['Lärchenweg','Waldkehren am Sonnenhang','#16816c',14,[[-488,-286],[-383,-183],[-443,-72],[-370,59],[-473,172],[-478,289],[-425,407],[-495,532],[-446,694],[-278,804]]],
 ['Falkengrat','Steile Rinne · Doppelkante','#ad3048',15,[[588,-274],[553,-112],[621,23],[561,158],[637,254],[579,385],[625,527],[511,641],[534,777],[372,848]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,key:'massiv'+i,groom:1,timed:1,high:true}));
[
 ['Schattengrat','Felsrinne · Doppeldrop im Nordwesten','#623397',14,[[-461,-369],[-386,-475],[-326,-541],[-369,-664],[-286,-746],[-354,-853],[-235,-963],[-98,-1026]]],
 ['Silberwald','Waldslalom · versetzte Kuppen','#117165',15,[[-657,-259],[-615,-139],[-701,-8],[-654,118],[-708,224],[-647,357],[-701,477],[-657,599],[-757,768]]],
 ['Sonnenbogen','Breite Carvinglinie · Wellen und Sprungtore','#216bcb',19,[[150,-233],[206,-94],[153,39],[192,144],[129,253],[137,398],[143,541],[98,659],[166,811]]],
 ['Nordstern','Steilhang · versetzte Kicker und Buckel','#b83258',14,[[155,-317],[113,-432],[189,-538],[139,-659],[198,-752],[186,-851],[104,-929],[3,-987]]]
].forEach(([name,label,col,w,pts],i)=>PISTES.push({name,label,col,w,pts,key:'summit7_'+i,groom:1,timed:1,high:true}));
PISTES.push(
 {name:'Abendrot',key:'abendrot',natural:true,high:true,timed:1,groom:1,w:15,col:'#b83258',label:'Westflanke · Steilstart und weite Bögen',pts:[[-840,-260],[-885,-165],[-852,-83],[-879,17],[-848,106],[-882,188],[-900,270],[-954,352],[-1020,460],[-1033,548],[-985,638],[-977,733]]},
 {name:'Morgenlicht',key:'morgenlicht',natural:true,high:true,timed:1,groom:1,w:17,col:'#1974ba',label:'Ostflanke · S-Kurven am Waldrand',pts:[[750,-260],[733,-169],[781,-82],[811,7],[855,89],[827,176],[862,277],[826,364],[871,457],[913,547],[881,645],[914,739]]}
);
PISTES.push(
 {name:'Mondbogen',key:'arcWest2',high:true,timed:1,groom:1,w:17,grade:[.1,.28],bank:28,anchor:1,col:'#7337a7',label:'Nordbogen · lange Westtraverse unter dem Westgipfel',pts:[[-8,-1590],[-60,-1570],[-102,-1534],[-131,-1487],[-149,-1433],[-157,-1378],[-173,-1325],[-215,-1300],[-251,-1266],[-263,-1212],[-250,-1162],[-200,-1170],[-150,-1195],[-108,-1180],[-100,-1148]]},
 {name:'Sichelgrat',key:'arcIce2',high:true,timed:1,groom:1,w:13,grade:[.28,.5],bank:28,anchor:1,col:'#1c344f',label:'Nordbogen · steile Falllinie durch die Mitte',pts:[[-12,-1593],[-34,-1542],[-27,-1487],[-12,-1433],[7,-1381],[30,-1340],[19,-1284],[21,-1228],[30,-1173],[64,-1145],[84,-1150]]},
 {name:'Kupferkar',key:'arcEast2',high:true,timed:1,groom:1,w:19,grade:[.14,.36],bank:28,anchor:1,col:'#cd4936',label:'Nordbogen · weite Kurven um den Ostgipfel',pts:[[8,-1590],[50,-1553],[85,-1500],[124,-1460],[160,-1420],[205,-1395],[245,-1360],[262,-1320],[265,-1283],[277,-1235],[305,-1205],[322,-1170],[304,-1140],[270,-1105],[225,-1096],[180,-1112],[165,-1138]]}
);
// Difficulty colours: green, blue, red, purple, black. Yellow = ungroomed, pink = snowpark.
const DIFF={gruen:['#1fae4b','Grün','leicht'],blau:['#2a78ff','Blau','mittel'],rot:['#e5383b','Rot','schwer'],lila:['#8e44d6','Lila','sehr schwer'],schwarz:['#15171c','Schwarz','Experten'],gelb:['#f2c514','Gelb','ungespurt'],pink:['#ff4fa3','Pink','Snowpark']};
const DIFFORDER=Object.keys(DIFF);
const RATING={Panorama:'gruen','Lärchenweg':'gruen',Sonnenbogen:'gruen',
 Wellenritt:'blau',Kristallpass:'blau',Silberwald:'blau',Morgenlicht:'blau',Mondbogen:'blau',Kupferkar:'blau',
 'Ridge Run':'rot',Tannenrausch:'rot',Donnergrat:'rot',Steinbock:'rot',Nordstern:'rot',Abendrot:'rot',Sichelgrat:'rot',
 Spiralgrat:'lila','Drachenrücken':'lila',Schattengrat:'lila',
 'North Couloir':'schwarz',Falkensturz:'schwarz',Eisbrecher:'schwarz',Wolfszahn:'schwarz',Adlerklamm:'schwarz',Falkengrat:'schwarz',
 'West Face':'gelb',Wildbruch:'gelb',
 Snowpark:'pink',Flugschule:'pink',Gletscherpipe:'pink',Polarstern:'pink','Skyline Park':'pink',Adlerschanze:'pink'};
// New areas beyond the old ±1720 m box, each with its own character:
// West (Gamskar) long traverses and powder, north-west (Weißgrat) glacier bowls and couloirs,
// east (Hochkogel) big red and black lines plus a forest run, south-east (Sonnleiten) gentle sunny valleys.
// Routes come from a grade-limited path search over the terrain. Valley connectors link every area to the old core.
[
 ['Murmeltier','Lange Westtraverse vom Kesselgrat','blau',20,0,[[-1040,-440],[-1097,-480],[-1098,-540],[-1137,-584],[-1221,-602],[-1293,-615],[-1360,-628],[-1419,-602],[-1482,-600],[-1557,-633],[-1620,-630],[-1657,-573],[-1680,-507],[-1702,-440],[-1737,-383],[-1737,-324],[-1707,-260],[-1678,-189],[-1640,-140],[-1580,-77],[-1540,-17],[-1502,58],[-1482,127],[-1480,193],[-1480,260],[-1487,325],[-1503,387],[-1512,460],[-1518,538],[-1529,607],[-1560,678],[-1602,738],[-1653,780],[-1702,820],[-1760,860]]],
 ['Westtal','Talabfahrt vom Gamskar zur Kesselbahn','rot',18,0,[[-2300,-380],[-2227,-378],[-2142,-403],[-2096,-448],[-2042,-507],[-1998,-572],[-1947,-634],[-1918,-690],[-1853,-696],[-1801,-639],[-1782,-555],[-1744,-480],[-1680,-417],[-1640,-357],[-1600,-282],[-1560,-215],[-1520,-155],[-1480,-95],[-1440,-33],[-1402,38],[-1382,107],[-1378,180],[-1364,260],[-1340,338],[-1313,407],[-1287,478],[-1258,545],[-1220,607],[-1180,671],[-1140,727],[-1097,777],[-1037,802],[-1000,800]]],
 ['Gamskar','Tiefschnee im Westkar','gelb',30,0,[[-2290,-330],[-2257,-247],[-2243,-172],[-2232,-103],[-2230,-32],[-2230,37],[-2230,101],[-2230,186],[-2230,250],[-2230,310],[-2230,372],[-2230,441],[-2230,523],[-2227,605],[-2205,663],[-2150,710],[-2092,750],[-2028,810],[-1974,843],[-1910,870],[-1845,887],[-1783,881],[-1750,870]]],
 ['Gamsrinne','Steile Rinne unter der Gamsspitze','schwarz',13,0,[[-2380,-300],[-2360,-222],[-2331,-160],[-2282,-107],[-2240,-51],[-2202,18],[-2173,87],[-2149,151],[-2131,209],[-2100,280],[-2069,360],[-2051,440],[-2019,520],[-1973,591],[-1922,649],[-1880,711],[-1840,760],[-1780,829],[-1760,860]]],
 ['Hochtalweg','Höhenweg vom Gamskar zum Weißgrat','blau',16,0,[[-2330,-430],[-2277,-471],[-2243,-525],[-2219,-585],[-2210,-670],[-2217,-732],[-2228,-810],[-2230,-888],[-2228,-957],[-2217,-1023],[-2217,-1092],[-2225,-1162],[-2190,-1228],[-2150,-1270],[-2087,-1306],[-2027,-1332],[-1950,-1321],[-1877,-1297],[-1815,-1279],[-1755,-1284],[-1690,-1299],[-1630,-1330],[-1567,-1363],[-1492,-1383],[-1432,-1390],[-1347,-1408],[-1272,-1414],[-1203,-1410],[-1130,-1410],[-1050,-1412],[-977,-1421],[-915,-1417],[-850,-1405],[-795,-1365],[-770,-1290]]],
 ['Weißgrat-Couloir','Steilrinne vom Gletscherkamm','schwarz',12,0,[[-1350,-2400],[-1279,-2384],[-1223,-2342],[-1165,-2300],[-1112,-2255],[-1081,-2180],[-1078,-2105],[-1030,-2060],[-977,-2011],[-933,-1942],[-910,-1873],[-888,-1800],[-859,-1729],[-843,-1640],[-823,-1573],[-792,-1500],[-772,-1427],[-770,-1367],[-770,-1280]]],
 ['Gletscherweg','Weite Bögen unter dem Weißgrat','blau',22,0,[[-1184,-2412],[-1128,-2446],[-1070,-2468],[-1012,-2490],[-962,-2527],[-914,-2564],[-844,-2554],[-792,-2502],[-723,-2510],[-672,-2565],[-590,-2588],[-532,-2616],[-490,-2662],[-445,-2703],[-393,-2672],[-352,-2603],[-310,-2526],[-279,-2457],[-271,-2397],[-292,-2308],[-323,-2239],[-337,-2150],[-370,-2092],[-437,-2030],[-488,-1990],[-550,-1930],[-597,-1890],[-648,-1850],[-710,-1790],[-750,-1741],[-783,-1672],[-801,-1603],[-796,-1537],[-783,-1470],[-772,-1403],[-770,-1330],[-770,-1290]]],
 ['Firnhang','Offener Steilhang mit Wellen','lila',18,0,[[-1450,-2440],[-1485,-2382],[-1548,-2331],[-1610,-2260],[-1659,-2203],[-1714,-2178],[-1747,-2131],[-1722,-2058],[-1707,-1997],[-1721,-1922],[-1720,-1853],[-1687,-1782],[-1630,-1722],[-1572,-1673],[-1530,-1622],[-1490,-1571],[-1441,-1509],[-1370,-1461],[-1290,-1429],[-1219,-1420],[-1134,-1420],[-1068,-1420],[-990,-1418],[-917,-1404],[-850,-1375],[-792,-1317],[-770,-1280]]],
 ['Weißbach','Verbindung von der Adlerklamm ins Becken','gruen',12,1,[[-846,-890],[-846,-977],[-853,-1050],[-859,-1121],[-808,-1192],[-766,-1250]]],
 ['Ostgrat','Vom Ostgipfel hinüber ins Kogeltal','rot',16,0,[[1062,-372],[1141,-411],[1198,-459],[1274,-443],[1342,-437],[1414,-432],[1453,-484],[1488,-551],[1554,-520],[1594,-460],[1627,-404],[1657,-338],[1701,-269],[1752,-211],[1792,-140],[1812,-62],[1814,5],[1816,67],[1827,133],[1834,195],[1832,255],[1812,313],[1794,340]]],
 ['Hochkogel','Große Ostabfahrt in weiten Kurven','rot',20,0,[[2448,-990],[2459,-940],[2469,-889],[2527,-820],[2571,-771],[2604,-709],[2653,-660],[2680,-640],[2681,-577],[2666,-508],[2659,-439],[2630,-381],[2590,-317],[2557,-255],[2528,-191],[2468,-155],[2385,-182],[2330,-150],[2252,-127],[2186,-90],[2130,-50],[2070,-10],[2012,30],[1963,70],[1912,119],[1870,190],[1830,263],[1790,330]]],
 ['Ostwand','Direkte Falllinie vom Hochkogel','schwarz',14,0,[[2390,-1060],[2359,-987],[2350,-920],[2350,-853],[2350,-787],[2352,-725],[2363,-665],[2360,-598],[2330,-520],[2290,-442],[2250,-380],[2210,-317],[2170,-240],[2130,-160],[2090,-80],[2050,-7],[2010,60],[1970,127],[1930,191],[1890,240],[1830,300],[1790,340]]],
 ['Kogelwald','Enge Waldschneise am Kogelkopf','blau',13,0,[[2590,170],[2550,99],[2510,48],[2470,-10],[2430,-74],[2388,-127],[2319,-161],[2257,-145],[2210,-70],[2188,3],[2150,72],[2103,134],[2045,172],[1992,212],[1943,263],[1892,312],[1850,363],[1830,390]]],
 ['Ostbach','Talweg zurück zur Ostbahn','gruen',14,0,[[1590,523],[1550,570],[1490,630],[1423,690],[1363,730],[1299,777],[1250,828],[1201,868],[1137,885],[1068,877],[1030,870]]],
 ['Kogeltal','Talweg nach Sonnleiten','gruen',16,0,[[1790,330],[1750,388],[1701,430],[1639,472],[1590,523],[1550,577],[1512,635],[1483,697],[1459,768],[1451,835],[1470,918],[1477,977],[1470,1057],[1468,1123],[1457,1192],[1450,1268],[1450,1328],[1450,1350]]],
 ['Sonnleiten','Breiter Sonnenhang bis zur Ostbahn','gruen',24,0,[[2200,1960],[2220,1898],[2237,1820],[2231,1740],[2200,1667],[2169,1607],[2160,1531],[2160,1462],[2151,1393],[2129,1320],[2120,1242],[2118,1173],[2098,1102],[2063,1033],[2040,960],[2018,880],[1980,800],[1940,723],[1891,663],[1822,632],[1762,643],[1711,678],[1640,705],[1562,725],[1493,747],[1420,780],[1340,820],[1267,860],[1198,891],[1127,898],[1067,887],[1040,880]]],
 ['Fuchsweg','Schmale Kurven durch den Südhang','rot',11,0,[]]
].forEach(([name,label,diff,w,nat],i)=>{RATING[name]=diff;const p={name,label,w,pts:[],key:'ext'+i,col:'#fff',groom:1,timed:1,high:true,ext:true};if(nat)p.natural=true;PISTES.push(p)});
PISTES.forEach(p=>{p.diff=RATING[p.name]||'rot';p.col=DIFF[p.diff][0];if(p.diff==='gelb')p.groom=0;p.label=p.label.replace(/^(Blau|Rot|Schwarz|Park|Freeride) · /,'')});
const diffName=p=>DIFF[p.diff][1]+' · '+DIFF[p.diff][2];
// Lifts: same names and kinds as before, new lines from the planner.
const LIFTS=RESORT.lifts.map(l=>({...l}));
Object.assign(PISTES.find(p=>p.name==='Gletscherpipe'),{grade:[.22,.58],bank:46});
// Routes and the remaining special flags. Banked traverses of the old north arc now get soft banks like every run.
PISTES.forEach(p=>{const r=RESORT.routes[p.name];p.pts=r?r.map(([x,z])=>[x,z]):[[0,2100],[0,2140]];if(p.bank&&p.name!=='Gletscherpipe')delete p.bank;delete p.anchor});
function smoothArr(a,r){const b=Float32Array.from(a),n=a.length;for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.max(0,i-r);j<=Math.min(n-1,i+r);j++){s+=b[j];c++}a[i]=s/c}}
function monotone(a,d){for(let i=1;i<a.length;i++)if(a[i]>a[i-1]-d)a[i]=a[i-1]-d}
function pisteG(pi,s){const f=clamp(s/pi.ds,0,pi.n),i=Math.min(pi.n-1,f|0);return lerp(pi.G[i],pi.G[i+1],f-i)}
function pisteAt(pi,s){const i=clamp(Math.round(s/pi.ds),0,pi.n);return{x:pi.X[i],z:pi.Z[i],dx:pi.DX[i],dz:pi.DZ[i]}}

