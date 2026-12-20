// Freeride · Update log (since 1.8.9): a small card shows once after every update what is new. It never stops the game
// and leaves by itself; Settings (N) → "What's new" brings it back. Newest entry first, English here, German in lang.js.
const News=(()=>{
 const LOG=[
  {v:'1.8.31',t:'Tracks right under the skis',l:['The two ski tracks were too far apart: they now lie exactly under the skis, on the run and in deep snow','In turns the track follows the edge the ski stands on','Trenches in deep snow are narrower, with a ridge of snow between the skis']},
  {v:'1.8.30',t:'Real tracks in deep snow',l:['The box-shaped hole around the rider in deep snow is gone: skis, board and snowmobile now press real tracks into the snow','Tracks stay behind you, with soft walls, snow pushed up at the edges and shadows inside','Braking clears a wide area, crossing tracks run into each other, and friends leave real tracks too','Falling snow slowly fills the tracks again']},
  {v:'1.8.29',t:'Clear snow in the tunnels',l:['The white, see-through film on the floor of the Kristallpass tunnels is gone: grooves, tracks and skis are clearly visible again','The lamps now light the snow itself, also in the rock tunnel of the Kupferkar','A bright line across the snow at the tunnel entrances is gone']},
  {v:'1.8.28',t:'Clear way to the lift',l:['Trees no longer stand in the way at the entrances of Bogenbahn, Kesselbahn and Steinbockbahn','The lane marked with arrows is now kept clear at every lift']},
  {v:'1.8.27',t:'On time at the lift',l:['On slow phones and computers the wait at the lift took too long: it now always lasts about 2.5 seconds','Friends in one chair or gondola set off together, even if one of the games runs slowly']},
  {v:'1.8.26',t:'Lifts that lead somewhere',l:['The Bachlift (66) no longer ends in the middle of the slope: it now climbs to the ridge beside Nordgratbahn and Kesselbahn','Gamskarbahn, Gletscherbahn, Hochkogelbahn and Steinbockbahn end above their runs, so nobody has to climb to a start','The valley stations of Nordgratbahn and Bogenbahn stand right where the runs arrive','19 runs share seven wide finish gates, for example four runs above the village; times and races work as before']},
  {v:'1.8.25',t:'Ride up together',l:['With others online, chairlifts and gondolas wait about 2.5 seconds, so friends can get on with you','Up to three riders share a chair, up to four a gondola, everybody on their own seat','T-bars leave at once, and alone on the mountain you never wait']},
  {v:'1.8.24',t:'The village grows back',l:['The ground in the village is natural again: houses adapt to the slope, not the other way round','The old net of winding paths and side streets is back, from the western houses to the far east','Houses stand in small groups along the paths, with their door to the path; the church faces the square']},
  {v:'1.8.23',t:'Deep snow',l:['Deep snow now lies out in open terrain, not beside runs, at lifts or in the village','You still sink in, but skis and board lie open in their own trench and stay in sight','Braking in deep snow sweeps one wide track and piles the snow up at its side']},
  {v:'1.8.22',t:'Grabs, tunnels and lifts',l:['Grabs: the skis stay clear of your body, legs and back bend the way they really do','Kristallpass tunnels: no more guard rails, exit signs and fans, timber walls on a stone base instead','Cabins and chairs coming the other way no longer vanish when they pass you']},
  {v:'1.8.21',t:'Village and Christmas market',l:['The village has moved together: houses line up along the streets, no more lonely ones in the snow','Every house stands on level ground, and all stairs reach down to the snow','Market stalls with proper gable roofs, real goods on the counter and glass baubles','Round baubles and candles on the branches of the Christmas tree, firewood stacked on the ground']},
  {v:'1.8.20',t:'Natural terrain',l:['No more steps and straight edges where the map was extended: the land now flows together','The three rock towers at the Nordbogen are real peaks now, with ridges and snowfields','Fewer bumps on the runs: long swells that follow the slope, far enough apart to ride them well','Mogul fields leave a smooth lane, powder runs have wind drifts instead of round bumps']},
  {v:'1.8.19',t:'Deep snow',l:['Deep snow gives way: you sink in, float up with speed and bounce from turn to turn','Skis always leave two separate tracks, deep trenches in powder','No more tracks on bare rock. Steel edges grate over the stone','Skis, boards and boots stand on the village streets instead of sinking in']},
  {v:'1.8.18',t:'New tunnels',l:['The four Kristallpass tunnels are rebuilt inside: concrete, lights, panels and a look of their own','Backlit advertising boxes with new artwork','The Ostbahn no longer runs through a tunnel','You glide along tunnel walls and no longer get stuck']},
  {v:'1.8.17',t:'Stance, walking and lifts',l:['First person on the snowboard now shows the real sideways stance','New walking and running movement. K takes your skis off and puts them back on','Space on a lift speeds up every lift together','Tracks under the T-bars, and J skips the song in the Gipfelstube again']},
  {v:'1.8.16',t:'Tunnels, gates and park',l:['Ice tunnels of real glacier ice, with glowing cracks and icicles','Rock tunnel carved from granite, with stone portals and warm lamps','New start and finish gates, blue lines and flags on the jumps','Suspension bridge with weathered planks, rope nets and snow']},
  {v:'1.8.15',t:'Rider and gear',l:['New helmet, mirrored goggles, gloves, boots and backpack','Skis and snowboard with real bindings, steel edges and lettering','New snowmobile with a flowing hood, spoked wheels and shiny paint','Paint and goggles mirror sky, mountains and snow']},
  {v:'1.8.14',t:'Village and lifts',l:['New chalets with balconies, shutters, icicles and thick snow on the roofs','Windows with curtains, warm rooms and lamps that light up the snow at night','Hotel, church, ski rental and Christmas market rebuilt','Brighter lift stations with trail maps, ski racks and benches']},
  {v:'1.8.13',t:'Sky and weather',l:['Clouds drift across the sky, lit by the sun','New time of day: sunset. Nights have a real moon and the Milky Way','New weather: snowstorm with gusts and drifting snow','New weather: a sea of fog in the valley. Choose it in Settings (N)']},
  {v:'1.8.12',t:'Forest in the wind',l:['Trees sway in the wind, gusts roll through the woods','Thicker groves with young firs between the big trees','Brush past a tree and snow falls off its branches','Trees no longer hide your rider']},
  {v:'1.8.11',t:'Tracks and powder',l:['Ski tracks are cut deep into the snow, with real shadows inside','Powder flies up in turns, when braking and on landing','Flying snow glows in the sun and turns blue in the shade','Friends close by leave a trail of powder too']},
  {v:'1.8.10',t:'Snow and rock',l:['Real rock faces with ledges, cracks and gullies full of snow','Deep corduroy on every groomed run','Wind-packed powder off the runs','Boulders with snow on their ledges']},
  {v:'1.8.9',t:'Light and picture',l:['Sun rays, glow and haze in the valley','Mountains, trees and houses cast long shadows','Snow keeps its detail in bright sun, cleaner tree edges','New in Settings (N): graphics from Low to Ultra']}
 ];
 const box=document.createElement('div');box.id='news';box.hidden=true;box.setAttribute('role','status');document.body.appendChild(box);
 let left=0;
 function show(seconds=18){
  const e=LOG[0],esc=s=>s.replace(/[&<>]/g,c=>'&#'+c.charCodeAt(0)+';');
  box.innerHTML='<small>UPDATE '+e.v+'</small><b>'+esc(e.t)+'</b><ul>'+e.l.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';box.hidden=false;left=seconds
 }
 function hide(){box.hidden=true;left=0}
 // Counts only while riding, so nobody misses it behind a menu.
 function tick(dt){if(left>0&&(left-=dt)<=0)hide()}
 // After signing in: riders who have been here before see what changed since their last visit.
 function greet(known){const seen=store.get('fs3d_news','');if(seen===LOG[0].v)return;store.set('fs3d_news',LOG[0].v);if(known||seen)show()}
 box.addEventListener('click',hide);
 return {LOG,show,hide,tick,greet,get open(){return left>0}}
})();
