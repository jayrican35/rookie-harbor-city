/* The Great Harbor City Mystery · story controller for the separate mystery entry. */
window.Mystery=(()=>{
'use strict';
const leads={jay:'Jay',rosa:'Rosa',kaleb:'Kaleb',gigi:'Gigi',lingling:'Saritah'};
const sites=[
 ['Brooks has a Code Red!',1590,362,'Briefing room','Talk'],
 ['Check the fridge',2190,240,'Break room','Look'],
 ['Ask Rivera',1940,341,'Break room','Talk'],
 ['Ask Torres',936,326,'Precinct 9','Talk'],
 ['Find Maya',523,909,'Intake desk','Talk'],
 ['What’s in the cooler?',684,980,'Intake','Open'],
 ['Meet the driver',4450,1890,'Harbor Ave • bakery stop','Talk'],
 ['Find Mr. Pickles',5256,1484,'QuickMart','Look'],
 ['Check the bent sign',5211,1487,'QuickMart • back door','Look'],
 ['Find the parade truck',8450,1300,'Harbor Freight','Look'],
 ['Follow the first squeak',8430,1785,'Freight yard • south','Look'],
 ['Find the rattling duck',-3640,3920,'Las Palmas','Listen'],
 ['Join the map pieces',0,0,'Clue board','Solve'],
 ['Listen to the radio',0,0,'Radio 9','Listen'],
 ['Visit North Falls',2580,-790,'Falls Spur','Look'],
 ...laterSites()
];
const titles=['The Great Sandwich Caper','Dude, Where’s My Truck?','Duck, Duck… WHAT?!','The Monster of North Falls','The World’s Worst Villain','The Secret of La Fortaleza','The Heroes Nobody Asked For','The Runaway Parade','The Biggest Heroes in Harbor City'];
const facts=[
 [2,'fridge','A full fridge','There was no room for lunch.'],
 [3,'foot','Rivera’s foot','Brooks carried a cooler.'],
 [4,'coffee','Hot coffee','The cooler went to the front desk.'],
 [5,'cooler','Blue cooler','Maya put it by the boxes.'],
 [6,'feather','Yellow feather','Stuck in the lid. Who left it?'],
 [6,'ribbon','Missing ribbons','The cooler held parade ribbons.'],
 [7,'van','Delivery truck','A gold truck with a star.'],
 [8,'pickle','Mr. Pickles','The same ribbon caught on his arm!'],
 [9,'sign','Fake arrow','It covered the sign for the docks.'],
 [10,'duck','Duck delivery','The truck was full of squeaky ducks!'],
 [11,'map','Map piece 1','Two more pieces will show us where to go.'],
 [18,'📕','Notebook F','Bell, gull, bakery chime. F drew the speaker stops.'],
 [21,'📷','The photo','A stone arch, grass and the sea. The mustache was taped on!'],
 [22,'🏰','East wall','The photo matches La Fortaleza. Park at the gate and walk in.'],
 [25,'🛞','Two wheel marks','The head rolled one way. Both helpers ran the other way.'],
 [26,'🎭','The big plan','Chicken and Banana wanted to win by rescuing the parade.'],
 [29,'ribbon','Two promises kept','Omar has the arrows. Pip has the ribbons. Cleanup comes next.'],
 [30,'🧱','Missing blocks','The float rolled out without its wheel blocks!'],
 [33,'duck','Safe landing','We guided the float home. Nobody got left behind.'],
 [38,'⭐','All clear','The neighbors checked our work. Time for the parade!'],
 [40,'badge','Hero Award','You listened, solved the mystery and brought everyone home.']
];
let H,A,S,C,who,key,step=0,shown=false,busy=false,driving=false,near=false,clear=()=>{},bar,box,clicks=[],world,prev='',fault='',opening=false,sceneNo=0;
const $=s=>document.querySelector(s),img=(src,c='')=>'<img draggable="false" alt="" class="'+c+'" src="assets/'+src+'">';
const icons={fridge:'🧊',foot:'👞',coffee:'☕',cooler:'🧰',feather:'🪶',ribbon:'🎀',van:'🚚',pickle:'🥒',sign:'↗',duck:'🐤',map:'🗺️',lunch:'🥪',star:'⭐',hat:'🎩',box:'📦',tire:'🛞',bread:'🥖',key:'🔑',alarm:'🚨',badge:'🏅'};
const portrait=(name,mood)=>{
 let id=who;
 if(name==='Chicken'||name==='Banana'){id=name.toLowerCase();return img(id+'-npc/portraits/'+id+'_'+(mood||'talking')+'.png')}
 if(name===leads[who])return img('family-dialogue/'+id+'/'+id+'_'+(mood||'happy')+'.png');
 if(name==='Brooks')return img('mystery/gm_m01_brooks_portrait_'+(mood||'deadpan')+'.png');
 if(name==='Rivera')return img('portraits-v3/'+name.toLowerCase()+'.webp');
 return '<span>'+({Maya:'📋',Torres:'☕',Omar:'🥒',Pip:'🥖','Mr. Pickles':'🥒'}[name]||'🔍')+'</span>';
};
function sound(id){if(!S||S.muted||S.settings?.mute)return;let a=new Audio('assets/audio/comedy/'+id+'.wav');a.volume=.24;a.play().catch(()=>{});}
const starts=[0,6,10,14,18,22,26,30,33];
const caseAt=n=>starts.findLastIndex(first=>first<=n);
const mission=()=>caseAt(step);
function sceneHeading(place,index){
 const c=mission();
 if(index||step!==starts[c])return place;
 return '<span class="chapter"><small>DAY '+day()+' · CASE '+(c+1)+'　'+place+'</small>'+titles[c]+'</span>'
}
function init(){
 if(box)return;
 bar=document.createElement('div');bar.id='myHUD';bar.hidden=true;
 box=document.createElement('dialog');box.id='myScene';box.setAttribute('aria-label','Harbor City mystery');
 document.body.append(bar,box);
 bar.onclick=e=>{if(e.target.closest('[data-board]'))board();else if(e.target.closest('[data-go]'))near?use():travel()};
 box.onclick=e=>{const b=e.target.closest('[data-n]');if(b&&!b.disabled){e.stopPropagation();clicks[+b.dataset.n]?.()}};
 box.addEventListener('cancel',e=>{e.preventDefault();if(filming())shot.finish();else if(!opening)hide()});
}
// Separate records per lead. Only validated checkpoints may become backups.
let pendingSave=null;
function decodeCase(raw,version){
 const d=JSON.parse(raw),n=d?.step;
 if(d?.version!==version||!Number.isInteger(n)||!sites[n]||(version===2?n<15:n>15))throw Error('Unknown checkpoint');
 const bits=d.ducks??0;
 if(!Number.isInteger(bits)||bits<0||bits>7||n<11&&bits||n===11&&bits===7||n>=12&&bits!==7)throw Error('Missing duck');
 const w=d.casework??{};
 checkWork(n,w);
 return d
}
function loadCase(){
 let damagedKey=null;
 const main='campaign2:'+who,first='campaign:'+who;
 let found=false;
 for(const id of [main,main+':previous',first,first+':previous']){
  const raw=localStorage.getItem(id);
  if(raw===null)continue;
  found=true;
  try{
   const d=decodeCase(raw,id.startsWith(main)?2:1);
   step=d.step;resumeTrail(d);casework=d.casework??{};setErrands();
   key=id.replace(':previous','');
   if(damagedKey)fault='Earlier checkpoint restored';
   return raw
  }catch{if(!id.endsWith(':previous'))damagedKey=id}
 }
 if(found){
  opening=true;fault='No readable checkpoint';
  show('Case on hold','<h2>Your saves are still here.</h2><p>This case needs a compatible checkpoint.</p><a href="./index.html">Original game</a>');
  return false
 }
 step=0;resumeTrail({});return null
}
function advance(n,after){if(commit(n,()=>advance(n,after)))after()}
function commit(n,retry){
 if(n<step)return false;
 checkWork(n);
 const version=n>=15?2:1,id=(version===2?'campaign2:':'campaign:')+who;
 const next=JSON.stringify({version,step:n,day:day(n),ducks,route,badge:n>=6,...(version===2?{casework}:{})});
 const disk=localStorage;
 try{
  decodeCase(next,version);
  const old=disk.getItem(id);
  if(old!==null&&old!==next){
   let valid=true;
   try{decodeCase(old,version)}catch{valid=false}
   const backup=valid?id+':previous':id+':unreadable:'+Date.now();
   disk.setItem(backup,old);
   if(disk.getItem(backup)!==old)throw Error('Backup failed')
  }
  disk.setItem(id,next);
  if(disk.getItem(id)!==next)throw Error('Could not verify save')
 }catch{
  opening=true;fault='Progress not saved';pendingSave=retry;
  page('CHECKPOINT','<h2>We couldn’t save that step.</h2><p>Keep this game open. Free up some browser storage, then try again. Your earlier checkpoint is safe.</p>',
   [['Try again',()=>{const action=pendingSave;pendingSave=null;hide();action?.()}]],'prize');
  return false
 }
 key=id;step=n;fault='';prev='';near=false;
 if(step===11&&route===0)beachCast();
 if(step>=6&&S.gear?.where&&S.gear.where.carkeys==='locker'){S.gear.where.carkeys='inv';H.mainCity.save()}
 return true
}

function boot(h,a,s,c){
 if(who===h.profiles.current()&&S===s)return;
 leaveShot();init();if(box.open)box.close();H=h;A=a;S=s;C=c;who=H.profiles.current();key='campaign:'+who;
 shown=true;opening=false;busy=false;fault='';prev='';near=false;
 casework={};setErrands();pendingSave=null;
 const raw=loadCase();
 if(raw===false)return;
 s.intro={done:true,playing:false,setupApplied:true};s.uniform=true;
 document.body.classList.add('mysteryOn');
 if(!raw){intro(false)}else {prev='';if(!s.connectedWorld)move(step===12||step===13?11:step);if(step>=6&&s.gear?.where?.carkeys==='locker')s.gear.where.carkeys='inv'}
 unstick();
 const menuKey=$('#v125HudMenu');
 if(menuKey&&!menuKey.dataset.mystery){menuKey.dataset.mystery='on';menuKey.addEventListener('click',e=>{if(shown&&!busy){e.stopImmediatePropagation();menu()}},true)}
}
function hide(){
 leaveShot();
 sceneNo++;if(box.open)box.close();box.innerHTML='';opening=false;clear();prev='';
}
function btn(label,fn,cls=''){
 return '<button type="button" class="'+cls+'" data-n="'+(clicks.push(fn)-1)+'">'+label+'</button>'
}
function show(label,body,opts='',type=''){
 clear();sceneNo++;bar.hidden=true;box.className=type;
 box.innerHTML='<div class="myPanel"><div class="myTop"><b>'+label+'</b>'+(!opening?btn('Close',hide,'myClose'):'')+'</div>'+body+'<div class="myOptions">'+opts+'</div></div>';
 if(!box.open)box.showModal();box.scrollTop=0;
 const first=box.querySelector('.myOptions button')||box.querySelector('button');first?.focus({preventScroll:true});
}
function page(title,html,actions,type=''){
 clicks=[];show(title,html,actions.map(a=>btn(...a)).join(''),type)
}
// QuickMart • a temporary shot. Only the render queue sees these actor poses.
// Only Mystery's two approved interiors register new depth-sorted furniture.
const rooms=new Map();
function furnish(b){
 if(b.existing)return;
 if(b.map==='municipal')return furnishMunicipal(b);
 if(!['store','warehouse'].includes(b.map))return;
 const f=b.floor,shop=b.map==='store';
 if(Math.abs(f.w-(shop?269:303))>1||Math.abs(f.h-(shop?262:270))>1)return;
 const defs=shop?[
  ['checkout',35,75,78,21],['rack',119,9,44,19],['cooler',190,12,57,29],
  ['goods',9,106,20,84],['goods',240,91,20,122],['island',160,96,34,86],
  ['fruit',27,220,78,20],['plant',10,24,14,14],['plant',244,50,14,14]
 ]:[
  ['dispatch',14,19,75,27],['rack',119,15,76,29],['rack',199,15,74,29],
  ['rack',247,48,41,53],['bench',208,142,78,32],['cartons',208,224,53,24],
  ['trolley',267,220,22,28],['plant',279,21,14,14]
 ];
 b.furniture=defs.map(([kind,x,y,w,h])=>({kind,x:f.x+x,y:f.y+y,w,h,solid:true}));
 rooms.set(b.map,b)
}
// Municipal Hall V01 - Taco's authored furnishing package for the connected
// Downtown Municipal Building (concept 1, selected by Jay 2026-12-15).
// Anchors, draw sizes and collision rects are Placement-Manifest.json values
// in world units; the surveyed floor is verified before anything is placed.
// Solid pieces draw through the same depth queue as the QuickMart and Harbor
// Freight fixtures; the runner, seal and sconces are ground-pass dressing.
const MH_DIR='assets/municipal-hall/';
const mhImages={};
function mhImage(name){const im=mhImages[name]||(mhImages[name]=new Image());if(!im.src)im.src=MH_DIR+name;return im}
function furnishMunicipal(b){
 const f=b.floor;
 if(Math.abs(f.x-6034)>1||Math.abs(f.y-1340.5616)>1||Math.abs(f.w-284)>1||Math.abs(f.h-286.4384)>1)return;
 const P=(x,y,w,h,img,ax,ay,dw,dh)=>({kind:'mh',x,y,w,h,solid:true,img,ax,ay,dw,dh});
 b.furniture=[
  P(6180,1448,105,26,'MH-01-city-services-counter.png',6232,1474,108,75.57),
  {kind:'mhBlock',x:6180,y:1416,w:19,h:32,solid:true},
  P(6059,1437,66,13,'MH-02-teal-waiting-bench.png',6092,1450,70,40.25),
  P(6078,1527,40,41,'MH-03-forms-island.png',6098,1568,42,62.09),
  P(6075,1478,34,13,'MH-04-waiting-table.png',6092,1491,38,28.9),
  P(6134,1430,16,9,'MH-05-brochure-rack.png',6142,1439,19,48.73),
  P(6225,1389,40,11,'MH-06-records-cabinet.png',6245,1400,42,39.09),
  P(6052,1408,13,9,'MH-07-tropical-planter.png',6058,1417,26,39.76)
 ];
 rooms.set(b.map,b)
}
function roomQueue(entries,view){
 for(const b of rooms.values()){
  const r=b.floor;
  if(b.roof>=.995||view.x>r.x+r.w+50||view.x+view.w<r.x-50||view.y>r.y+r.h+50||view.y+view.h<r.y-50)continue;
  for(const object of b.furniture){if(object.kind==='mhBlock')continue;entries.push({y:object.ay??(object.y+object.h),fixture:object})}
 }
}
function light(g,x,y,r,color){
 const a=g.createRadialGradient(x,y,1,x,y,r);a.addColorStop(0,color);a.addColorStop(1,'rgba(255,181,62,0)');
 g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)
}
function dress(g,b){
 const r=b.floor;
 if(b.map==='municipal'){
  g.save();g.translate(r.x,r.y);g.beginPath();g.rect(0,0,r.w,r.h);g.clip();
  const D=(name,cx,by,dw,dh)=>{const im=mhImage(name);if(im.naturalWidth)g.drawImage(im,cx-dw/2,by-dh,dw,dh)};
  D('MH-10-entrance-runner.png',142,270.4384,32,59);
  D('MH-08-lighthouse-seal.png',158,29.4384,25,25.95);
  D('MH-09-brass-sconce.png',124,34.4384,8,16.64);
  D('MH-09-brass-sconce.png',186,34.4384,8,16.64);
  g.restore();return
 }
 g.save();g.translate(r.x,r.y);g.beginPath();g.rect(6,5,r.w-12,r.h-11);g.clip();
 if(b.map==='store'){
  g.fillStyle='#ffbe6844';g.fillRect(0,0,r.w,r.h);
  for(let y=6;y<r.h;y+=24)for(let x=6;x<r.w;x+=24){
   g.fillStyle=((x+y)/24|0)%2?'#ffe6b244':'#ffd99624';g.fillRect(x,y,23,23)
  }
  light(g,73,104,100,'#ffdf8b88');light(g,220,53,53,'#bdffff88')
  g.strokeStyle='#583426';g.lineWidth=1.4;g.beginPath();g.moveTo(13,6);g.quadraticCurveTo(65,22,121,6);g.stroke();
  for(let j=0;j<7;j++){
   const x=15+j*15,y=6+8*Math.sin((j+.4)*Math.PI/7);
   g.fillStyle=['#e9542d','#eaaa27','#138f93'][j%3];g.beginPath();g.moveTo(x,y);g.lineTo(x+14,y);g.lineTo(x+7,y+11);g.fill()
  }
 }else{
  for(let i=0;i<10;i++){g.fillStyle=i%2?'#303640':'#e4a739';g.fillRect(7,63+i*10,5,10)}
  for(const x of [55,158,236])light(g,x,48,70,'#ffd58865');
  light(g,248,161,76,'#ffc87781')
 }
 g.restore()
}
function makeFixture({kind,w,h}){
 const c=document.createElement('canvas');c.width=w+32;c.height=h+70;
 const g=c.getContext('2d');g.translate(16,54);
 const ink='#28212a',teal='#147476',metal='#47525c',tan='#ba7435',cream='#ffe9a6';
 function rect(x,y,a,b,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))}
 function rim(x,y,a,b,col,edge=ink){rect(x,y,a,b,edge);rect(x+1,y+1,a-2,b-2,col)}
 function box(x,y,a,b,face,top){
  rim(x,y,a,b,face);rect(x+2,y+1,a-4,2,top);rect(x+1,y+2,1,b-4,top);rect(x+a-3,y+3,2,b-4,'#120a2044');rect(x+1,y+b-3,a-2,2,'#160e2255')
 }
 function carton(x,y,a,b){
  box(x,y,a,b,'#ae622b','#e69e53');rect(x+2,y+3,a-4,b*.27,'#d98b42');
  rect(x+a*.44,y+1,3,b*.42,'#f9c781');rect(x+3,y+b*.53,5,4,'#fff0c5');rect(x+4,y+b*.53+1,3,1,'#654737')
 }
 const packs=['#e9522d','#f0b125','#73af39','#c5312b','#33a9bb','#fd8732','#e4d948','#9554a8'];
 function goods(x,y,a,row,drinks=false){
  for(let i=0;i<Math.floor(a/6);i++){
   const l=x+i*6,hue=packs[(row*3+Math.floor(i/2))%8];
   rect(l,y+2,5,9,'#462431');rect(l+1,y+1,4,8,hue);rect(l+1,y+4,4,2,'#fff1bd');rect(l+1,y+2,1,6,'#ffffff70');
   if(drinks)rect(l+2,y-1,2,2,'#daeced');else rect(l,y,5,1,'#fdeb8f')
  }
 }
 function flower(x,y){
  box(x-5,y-6,10,8,'#b34427','#ffab4c');
  for(let i=0;i<9;i++){
   const u=x+6*Math.cos(i*2.4),v=y-12+5*Math.sin(i*2.4);
   rect(u-3,v-3,6,7,'#19442c');rect(u-2,v-3,4,5,i%2?'#59982b':'#78ac2f');rect(u-1,v-3,2,2,'#b5cf36')
  }
 }
 function lamp(x,y){
  rect(x-1,y-11,2,12,ink);box(x-8,y-5,16,6,metal,'#989691');rect(x-6,y,12,2,'#ffcf56');rect(x-3,y+1,6,2,'#fffde0');light(g,x,y+10,25,'#ffbf478a')
 }
 function screen(x,y){
  rect(x-5,y+1,11,2,ink);rect(x-1,y-6,3,8,metal);rim(x-9,y-13,18,12,'#43516a');
  rect(x-7,y-11,14,7,'#154a62');rect(x-6,y-10,8,1,'#98f5e2');rect(x-6,y-8,4,2,'#69aac9');rect(x+4,y-6,2,1,'#ffee8e')
 }
 rect(-2,3,w+5,h,'#1c172c42');rect(1,h-2,w+1,5,'#251b244d');
 switch(kind){
 case 'island':case 'goods':{
  box(0,-16,w,h+16,'#713e29','#eba44c');
  for(let i=0,y=h-16;y>=-15;y-=16,i++){
   rim(1,y,w-2,16,'#513024');goods(3,y+1,w-4,i,i%3===1);rect(1,y+12,w-2,2,'#d78e39');rect(3,y+12,5,2,cream)
  }
  rect(0,-15,2,h+13,'#ffa939');rect(w-3,-15,2,h+13,'#f9b748');
  if(kind==='island'){box(0,h-15,w,15,'#bd3c24','#ff9023');goods(2,h-14,w-3,1);rect(4,h-4,w-8,2,'#ffcf5a')}
  break
 }
 case 'checkout':
  box(0,-9,w,h+9,teal,'#93d4ac');rim(17,4,44,15,'#583228');goods(20,5,40,3);
  box(-1,-15,w+2,18,'#b97849','#ffca78');rect(2,-12,w-4,10,'#eab678');
  box(15,-17,23,12,'#61696b','#c4c8b5');screen(26,-16);rect(19,-10,12,2,ink);
  flower(w-10,-7);lamp(6,-18);break;
 case 'cooler':
  box(0,-27,w,h+27,teal,'#7addd7');rim(3,-25,w-6,8,'#79d7d2');rect(10,-23,w-20,3,'#dfffe8');
  for(const x of [3,29]){rim(x,-16,25,41,'#294548');for(let j=0;j<3;j++){goods(x+1,-14+j*12,24,j+1,true);rect(x+1,-4+j*12,23,1,'#cff8eb')}
   rect(x+2,-15,4,38,'#c4ffff44');rect(x+19,-2,2,10,'#d8f3de')}
  break;
 case 'fruit':
  for(let i=0;i<3;i++){
   const x=i*26;box(x,-7,26,27,'#a05b2d','#ebb860');
   for(let j=0;j<12;j++){const u=x+2+j%4*5,v=-6+Math.floor(j/4)*5;rect(u,v,6,6,'#60321a');rect(u,v,5,5,['#d6351d','#8cbe35','#ff941a'][i]);rect(u+1,v,2,2,cream)}
   rect(x+1,9,24,3,'#e6a557');rect(x+1,14,24,2,'#c0793e')
  }flower(1,2);break;
 case 'plant':flower(7,8);flower(4,4);break;
 case 'rack':{
  const top=-Math.min(22,h);box(0,top,w,h-top,'#2f3642','#8d9aa1');
  for(let y=h-3,j=0;y>top+9;y-=19,j++){
   for(let i=4;i+12<w;i+=16){
    if((j+i)%5===0)box(i,y-12,14,12,'#3b6e87','#8eabb8');else carton(i,y-14,15,14)
   }
   rect(1,y,w-2,2,'#a5a5a0');rect(1,y+1,w-2,1,'#453934')
  }
  for(const x of [1,w-4]){rect(x,top,3,h-top,metal);for(let y=top+3;y<h;y+=6)rect(x,y,2,1,'#a9b6bd')}
  if(w>65)lamp(w/2,top+3);break
 }
 case 'dispatch':case 'bench':
  box(0,-8,w,h+8,'#504634','#c5a47a');for(let x=3;x<w-16;x+=19){box(x,9,17,h-10,metal,'#9a9c8e');rect(x+5,14,7,2,ink)}
  box(-1,-14,w+2,23,'#aa6531','#ecb266');rect(2,-10,w-4,15,'#c58647');
  if(kind==='dispatch'){
   screen(19,-7);rim(9,-3,22,6,'#7c8384');rect(11,-1,17,1,ink);rim(42,-7,13,11,cream);rect(44,-5,8,1,metal);
   box(21,12,20,14,'#27303a','#647287');box(20,20,22,7,'#242534','#586171');lamp(62,-16)
  }else{
   carton(6,-14,21,17);carton(30,-8,14,11);box(52,-9,21,13,metal,'#c0c9c6');rim(49,-12,26,7,'#a5a69f');rect(56,-3,10,3,'#82db71');lamp(64,-23)
  }break;
 case 'cartons':carton(19,-14,26,26);carton(0,1,21,22);carton(23,5,29,19);carton(3,-11,16,14);break;
 case 'trolley':
  for(const x of [3,16]){rect(x-1,-14,5,37,ink);rect(x,-13,3,34,'#de4220');rect(x,15,1,5,'#ffb23e');rim(x-2,20,7,8,metal)}
  for(const y of [-14,-2,9])rim(3,y,17,5,'#e94c29');rim(0,17,22,6,metal);break
 }
 return c
}
const fixtureArt=new Map();
function fixture(g,f){
 if(f.img){const im=mhImage(f.img);
  g.save();g.fillStyle='rgba(24,34,27,.32)';g.beginPath();g.ellipse(f.x+f.w/2,f.y+f.h-1,Math.max(6,f.w*.48),Math.max(2,f.h*.16),0,0,7);g.fill();
  if(im.naturalWidth)g.drawImage(im,f.ax-f.dw/2,f.ay-f.dh,f.dw,f.dh);
  g.restore();return}
 if(!fixtureArt.has(f))fixtureArt.set(f,makeFixture(f));
 g.drawImage(fixtureArt.get(f),f.x-16,f.y-54)
}

const brooksImages={};
for(const dir of ['s','n','e','w']){
 const im=brooksImages[dir]=new Image();im.src='assets/mystery/gm_m01_brooks_idle_'+dir+'.png'
}
const isBrooks=a=>a.storyStation&&/\bBROOKS\b/i.test(a.name);
function drawBrooks(g,a){
 if(!isBrooks(a))return false;
 const dx=shot?.ensemble?shot.x-a.x:filming()?(shot.time>=24.2&&shot.time<28.3?70:-26):C?C.x-a.x:0,dy=shot?.ensemble?shot.y-a.y:filming()?46:C?C.y-a.y:1;
 const dir=Math.hypot(dx,dy)>165?'s':Math.abs(dx)>Math.abs(dy)?dx>0?'e':'w':dy>=0?'s':'n';
 const im=brooksImages[dir],k=58/314;
 g.save();g.translate(a.x,a.y);g.fillStyle='#19142152';g.beginPath();g.ellipse(0,0,17,5,0,0,7);g.fill();
 if(im.naturalWidth)g.drawImage(im,-128*k,-316*k,256*k,342*k);
 g.restore();return true
}
// Cinematic marks are for the depth queue only. Leave navigation and saves alone.
function ensemble(rows,end,setup){
 settleView();
 const {zoom,camX,camY,dir}=C;
 const scene=step===11?11+route*.1:step;
 if(scene===38)preloadParade();
 // Dialogue pauses the building fade. Finish entry before the first camera move.
 const store=rooms.get('store');
 if(scene===7&&store)store.roof=0;
 const [x,y,title]=setup?.mark||({
  0:[1584,351,'Precinct 9 · Briefing'],1:[2150,240,'Break room'],2:[2023,350,'Break room'],
  3:[903,337,'Precinct 9 · Records'],4:[493,915,'Front desk'],5:[608,992,'Lost and found'],
  7:[5211,1496,'QuickMart'],10:[8391,1678,'Harbor Freight'],
  11:[-3658,3912,'Las Palmas · Duck Patrol'],11.1:[4730,3771,'Marina'],11.2:[3046,3661,'Southbay'],
  13:[C.x,C.y,'Dusk · Radio 9'],14:[2608,-768,'North Falls']
 })[scene];
 const f=shot={setup,ensemble:true,pip:true,x,y,scene,restore:{zoom,camX,camY,dir},age:0,last:0,
  reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
  after:scene===11?rows[0][3]==='key':scene===11.1?rows[0][0]==='Chicken':scene===11.2&&rows[0][1].startsWith('My hat')};
 f.duck=storyArt('duck','mystery/gm_m03_duck_base_right_f00.png');
 if(scene===25)storyArt('chickenWalk','chicken-npc/sprites/atlas/chicken_walk_4x4.png');
 f.paper=storyArt('mapPaper','mystery/gm_m03_map_piece01_board_f00.png');
 f.pickles=storyArt('pickle','mystery/gm_m02_mr_pickles_bow_down_v02.png');
 f.cooler=storyArt('cooler','harbor-operations-b/IN-COOLER.png');
 const finish=()=>{if(shot===f){leaveShot();end()}};
 function skip(){
  if(shot!==f)return;
  if(f.paradeGate)return finish();
  if(f.id==='?'){f.age=f.wait;return f.reveal()}
  const k=rows.findIndex((row,n)=>n>f.i&&row[0]==='?');
  if(k<0)return finish();
  line(k)
 }
 document.body.classList.add('inSignShot');
 function line(i){
  if(shot!==f)return;
  if(i===rows.length)return finish();
  if(scene===38&&i===10&&!f.paradeReady){
   // Readiness gate: hold the last complete plaza view (line index stays at 9)
   // and keep Skip working until the essential step-38 images have decoded.
   // No timed fallback: the parade opens only once the required art is usable
   // (paradeReadiness retries failed files and resolves on late arrivals too).
   if(!f.paradeGate){
    f.paradeGate=true;
    page(title,'<p>Getting the parade ready...</p>',[['Skip scene',skip,'quiet']],'take pipScene arriving');
    let gated=true;
    const go=()=>{if(!gated||shot!==f)return;gated=false;f.paradeGate=false;f.paradeReady=true;line(10)};
    paradeReadiness(f).then(ready=>{if(ready)go()})
   }
   return
  }
  const [id,words,mood,,cue]=rows[i];
  const name=id==='me'?leads[who]:id;
  const expression=id==='Brooks'?(step===5&&i===1?'flustered':step===0&&i===2?'suspicious':'deadpan'):mood;
  const face=id==='Sol'&&scene===11?img('mystery/sol-portrait.png'):['Brooks','Rivera','Chicken','Banana','me'].includes(id)?portrait(name,expression):'';
  let label=id==='Sol'&&scene!==11?'Sol · on the radio':id.startsWith('Voice')?'Radio · '+id:name;
  Object.assign(f,{i,id,age:0,caption:false,from:f.focus,targets:null,lit:null,drag:null});
  f.wait=f.reduced?0:i===0?(scene===14?2.1:scene===11.1&&!f.after?3.15:1.55):scene===5&&i===4?2.25:scene===7&&i===3?.53:0;
  if(scene===11){
   if(!i)f.wait=f.reduced?.01:f.after?.55:2.32;
   if(f.after&&i===2&&!f.reduced)f.wait=.78
  }
  f.reveal=()=>{
   if(shot!==f||f.i!==i||f.caption)return;
   if(scene===11&&id==='Sol'&&!beachCast().naturalWidth)label='Sol · on the radio';
   f.caption=true;
   if(cue)sound(cue);
   page(sceneHeading(parading(f)?'Precinct 9 · Grand Parade':title,i),'<div class="pipWords">'+(face?'<div class="pipFace">'+face+'</div>':'')+'<div><h3>'+label+'</h3><p>'+words+'</p></div></div>',[[i+1===rows.length?'Got it!':'Next  ›',()=>line(i+1)],['Skip scene',skip,'quiet']],'take pipScene')
  };
  if(setup){
   if(i===0)f.wait=f.reduced?0:setup.wait||1.65;
   else if(!f.reduced&&setup.holds?.[i])f.wait=setup.holds[i];
   if(id==='?')f.reveal=()=>{if(shot===f&&f.i===i&&!f.caption){f.caption=true;challenge(f,rows[i],()=>line(i+1))}};
  }
  if(f.wait)page(sceneHeading(parading(f)?'Precinct 9 · Grand Parade':title,i),'',[['Skip scene',skip,'quiet']],'take pipScene arriving');
  else f.reveal()
 }
 line(0)
}
function stageCam(w,h,f){
 const now=performance.now();
 // Wait for the entrance image, keeping Skip active on slow connections.
 if(f.scene===11&&!f.i&&!beachCast().complete)f.last=now;
 if(f.last&&!document.hidden)f.age+=Math.min(.12,(now-f.last)/1000);
 f.last=now;
 if(!f.caption&&f.age>=f.wait)requestAnimationFrame(f.reveal);
 const {scene:s,i,id,x,y,reduced:r,after}=f,t=r?10:f.age;
 if(f.setup)return lens(w,h,f,t);
 const jump=(delay,height)=>r?0:height*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-delay)/.55)));
 const actors=f.actors=[];
 function mark(name,u,v,enter=0,lift=0){
  const walk=enter?approach((t-.08)/(s===5&&i===4?1.84:Math.max(1.27,Math.abs(enter)/160))):1;
  actors.push({name,x:x+u+enter*(1-walk),y:y+v-lift-(walk<1?2*Math.abs(Math.sin(walk*12)):0),moving:walk<1,distance:Math.abs(enter)*walk})
 }
 let cx=32,cy=-29,width=184;
 switch(s){
  case 0:mark('Brooks',60,-13,i?0:48,i?0:jump(.93,7));break;
  case 1:cx=33;break;
  case 2:mark('Rivera',-68,-12,0,i===0?jump(1.18,17):i===3?jump(.12,8):0);cx=-30;break;
  case 3:mark('Torres',62,-12,i?0:50,jump(.86,5));break;
  case 4:mark('Maya',64,-13,i?0:-34);break;
  case 5:
   mark('Brooks',61,31,i?0:65);mark('Maya',-9,-73);
   if(i>=4){
    const entry=i===4?-Math.max(270,w*120/Math.max(1,h*.56)+30,w*.21):0;
    mark('Chicken',-53,-33,entry,i===4?jump(1.9,9):0);
    mark('Banana',-99,-43,entry);
   }
   cx=i<4?32:-12;cy=-44;width=i<4?228:272;break;
  case 7:mark('Omar',91,-9,i?0:36);cx=45;width=202;break;
  case 10:break;
  case 11:{
   const gag=after&&i===2;
   cx=gag?(w>=1000?94:117):64;cy=gag?-12:-26;width=gag?121:213;
   if(!i&&!after&&!r)f.solRun??=Math.max(215,w*139.5/690+20,w*66/(h-Math.min(h*.44,h<480?118:w<550?225:200))+15);
   f.solWalk=i||after||r?1:approach(t/2.08);
   break
  }
  case 11.1:
   mark('Chicken',53,0,i||after?0:430,i===1?jump(.18,9):0);mark('Banana',98,-5,i||after?0:445);
   cx=57;cy=23;width=260;break;
  case 11.2:mark('Rivera',after?90:81,-6,i||after?0:31,!after?jump(i?0:1.3,11):jump(.5,12));cx=47;cy=-44;width=208;break;
  case 13:cx=0;width=146;break;
  case 14:mark('Rivera',-55,-11,i?0:-45,i===2?jump(.18,8):0);cx=-31;cy=i===2?-105:-64;width=i===2?245:192;break;
 }
 if(s===0&&i===2){cx=43;width=158}
 if(s===2&&i===3){cx=-35;cy=-16;width=168}
 if(s===5&&i===3){cx=25;cy=-24;width=177}
 if(s===7&&i===3){cx=41;cy=-32;width=161}
 if(s===10&&i===1){cx=38;cy=-34;width=159}
 if(s===13&&i===3){width=122;cy=-36}
 const lead=actors.find(a=>a.name===id);
 const aim=id==='me'?0:lead&&!lead.moving?lead.x-x:cx;
 const target=[cx+(aim-cx)*.26,cy,width+(id==='me'?-12:0)];
 const start=f.from||[cx+(s===14?-15:32),cy-(s===14?90:19),width+66];
 const k=span(t,0,i===0?(s===14?2:1.48):i===4&&s===5?1.5:.65);
 const [u,v,size]=f.focus=target.map((n,j)=>start[j]+(n-start[j])*k);
 const free=h-Math.min(h*.44,h<480?118:w<550?225:200);
 const z=C.zoom=Math.min(3.45*200/size,w/size,free/(s===11.1||s===5?209:132));
 C.camX=x+u-w/(2*z);C.camY=y+v-free/(2*z);
 C.dir=s===13?'down':(lead?lead.x-x:cx)<0?'left':'right';
 f.clock=t
 return true
}
function stageCast(list,f){
 const cast=[];
 for(const m of f.actors||[]){
  const n=m.name;
  const a=list.find(a=>n==='Brooks'?isBrooks(a):n==='Omar'?a.storyRoom==='store'&&a.name==='OMAR':
   ['Chicken','Banana'].includes(n)?a.id==='npc_'+n.toLowerCase():a.storyStation&&a.name?.toUpperCase().includes(n.toUpperCase()));
  if(!a)continue;
  if(f.setup&&f.scene===25&&n==='Chicken')continue;
  const answersBanana=f.scene===25&&n==='Chicken'&&[2,3].includes(f.i);
  const dir=parading(f)?'down':answersBanana||m.x<f.x?'right':'left';
  cast.push({...a,x:m.x,y:m.y,dir,moving:m.moving,distance:m.distance,hideName:true,cinematicPose:'walk'})
 }
 return cast
}
function stageEntries(entries,drawOfficer,time,f){
 if(parading(f))return paradeEntries(entries,drawOfficer,time,f);
 const {x,y,i,scene:s,after,reduced:r}=f,t=f.clock||0;
 const push=(u,v,fn,late=0)=>entries.push({y:y+v+(f.targets&&[21,27,28,31,34,35,36].includes(s)?300:0)+late,openingItem:{draw:g=>{g.save();g.translate(x+u,y+v);fn(g);g.restore()}}});
 entries.push({y,openingItem:{draw:()=>drawOfficer({x,y,color:'#2b467a'},true,time)}});
 const bob=r?0:Math.sin(t*4)*2;
 if(f.setup){propsLate(f,{push,image,item,duck,carton,bob});actionArt(f,{push,image,item,duck,carton,bob});return}
 function image(im,u,v,w,h,angle=0){
  push(u,v,g=>{g.rotate(angle);if(im.naturalWidth)g.drawImage(im,-w/2,-h,w,h)})
 }
 function item(char,u,v,size=19,angle=0){
  push(u,v,g=>{g.rotate(angle);g.font=size+'px "Segoe UI Emoji"';g.textAlign='center';g.fillText(char,0,0)})
 }
 function duck(u,v,w,n){
  push(u,v,g=>{
   g.translate(0,bob);if(f.duck.naturalWidth)g.drawImage(f.duck,-w/2,-w*.86,w,w*.86);
   g.fillStyle='#143453';g.font='900 '+Math.floor(w*.26)+'px sans-serif';g.textAlign='center';g.fillText(n,-w*.09,-w*.21)
  })
 }
 function carton(u,v){
  push(u,v,g=>{
   g.fillStyle='#442e24';g.fillRect(-16,-26,32,26);
   g.fillStyle='#c18047';g.fillRect(-15,-25,30,23);
   g.fillStyle='#ffcf80';g.fillRect(-15,-25,30,4);
   g.fillStyle='#ebae63';g.fillRect(-4,-25,8,22);
   g.fillStyle='#fff7cf';g.fillRect(-13,-14,13,9);
   g.fillStyle='#42342a';for(const j of [-11,-9,-6,-4])g.fillRect(j,-12,1,5)
  })
 }
 const land=i?1:span(t,.2,1.28);
 switch(s){
  case 1:item('🧀',44,0,27);item('🥛',44,-19+(-40*(1-land)),25,bob*.06);break;
  case 2:if(i===0||i===2)image(f.cooler,-41,3-(1-land)*63,33,26,(1-land)*.6);break;
  case 3:
   item('☕',44,-23,17,i===1?.64:0);
   for(let j=0;j<5;j++)if(i||t>j*.28)push(47-j*10,3+j*5,g=>{g.fillStyle='#602f17';g.beginPath();g.ellipse(0,0,4,2,0,0,7);g.fill()});
   break;
  case 4:item(i===3?'🎀':'📋',43,-16+bob,20);break;
  case 5:
   image(f.cooler,30,11,40,30);
   item(i>=3?'🪶':'🥪',30,-19-8*land+bob,23);
   if(i>=3)item('🎀',42,-18,14);
   if(i>=4)push(-41,-31,g=>{g.font='15px "Segoe UI Emoji"';g.fillText('🍪',-9,-16)});
   break;
  case 7:{
   const pop=i<3?0:i>3?1:span(t,.18,.79);
   image(f.pickles,44,4-32*Math.sin(pop*Math.PI),40,72,(1-pop)*-.24+Math.sin(pop*Math.PI)*.45);
   break
  }
  case 10:duck(55+44*(1-land),3-16*Math.sin(land*Math.PI),46,1);
   image(f.paper,32,-23-26*span(t,.65,1.32),27,24,-.22);break;
  case 11:{
   const walk=f.solWalk??1, frame=walk<1?Math.floor(t*7)%4:0;
   const row=after&&i===2?0:1;
   push(126+(f.solRun||0)*(1-walk),-4,g=>{
    const atlas=beachCast();
    if(!atlas.naturalWidth)return;
    g.imageSmoothingEnabled=false;
    g.fillStyle='#1a223951';g.beginPath();g.ellipse(0,0,14,4,0,0,Math.PI*2);g.fill();
    g.drawImage(atlas,128*frame,160*row,128,160,-25.6,-60,51.2,64)
   });
   for(let j=0;j<3;j++)duck(37+j*29,6-j*7-(j===1?Math.abs(bob)*3:0),30,j+1);
   if(after)item('🔑',66,-28+bob,23);
   break
  }
  case 11.1:
   duck(after?69:122-30*land,after?89:111,91,2);
   if(after&&i===2)image(f.paper,26,73,32,28);
   if(!after&&i===1)item('💨',68,19,24);
   break;
  case 11.2:
   if(!after){for(let j=0;j<3;j++)carton(53+bob*j,9-25*j);item('🧢',54+bob*3,-68,23)}
   else{carton(53,8);item('🧢',55,-19+bob,23);if(i===1)image(f.paper,34,-10,24,22)}
   break;
  case 13:
   push(0,120,g=>{
    const grad=g.createLinearGradient(0,-310,0,0);grad.addColorStop(0,'#ed76465e');grad.addColorStop(1,'#281b6599');
    g.fillStyle=grad;g.fillRect(-2000,-2000,4000,4000);
    g.strokeStyle='#ffe58a';g.lineWidth=2;
    for(let j=0;j<3;j++){g.beginPath();g.arc(14,-156,11+j*7+bob,-.68,.68);g.stroke()}
   });break
 }
}

// Resolve an old save under a new fixture without moving anyone on normal entry.
function unstick(){
 if(!C||!A||!S.connectedWorld||A.snapshot().transport==='cruiser')return;
 for(const b of rooms.values()){
  if(!b.furniture.some(r=>C.x>r.x-12&&C.x<r.x+r.w+12&&C.y>r.y-12&&C.y<r.y+r.h+12))continue;
  for(let d=4;d<110;d+=4)for(let k=0;k<16;k++){
   const x=C.x+d*Math.cos(k*Math.PI/8),y=C.y+d*Math.sin(k*Math.PI/8);
   if(x>b.floor.x+17&&y>b.floor.y+17&&x<b.floor.x+b.floor.w-17&&y<b.door.y-15&&!A.test.blocked(x,y,13)){A.openAt(x,y,C.zoom);return}
  }
 }
}

let shot=null,returnView=null;
function settleView(){
 if(!returnView)return;
 const {zoom,camX,camY}=returnView.to;
 Object.assign(C,{zoom,camX,camY});returnView=null
}
function leaveShot(){
 if(shot?.movie)releaseFilm(shot);
 if(!shot)return;
 const {zoom,camX,camY}=C;
 returnView=shot.ensemble&&!shot.reduced&&!shot.paradeGate&&!parading(shot)&&shot.caption
   ?{zoom,camX,camY,to:shot.restore,x:C.x,y:C.y,at:performance.now()}:null;
 Object.assign(C,shot.restore);
 document.body.classList.remove('inSignShot');
 shot=null
}
function signShot(rows,end){
 settleView();
 const {zoom,camX,camY,dir}=C;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const f=shot={restore:{zoom,camX,camY,dir},mid:C.x,side:1,reduced,beat:-1,at:performance.now(),rows};
 document.body.classList.add('inSignShot');
 const finish=()=>{if(shot===f){leaveShot();end()}};
 function line(n){
  if(shot!==f)return;
  if(n===rows.length)return finish();
  f.beat=n;f.at=performance.now();
  const [s,text,mood]=rows[n],name=s==='me'?leads[who]:s;
  page('QUICKMART   /   THE BENT SIGN','<div class="myTalk"><div class="myFace">'+portrait(name,mood)+'</div><div><h3>'+name+'</h3><p>'+text+'</p></div></div>',
    [[n===2?'Follow the clue':'Next  ›',()=>line(n+1)],['Skip scene',finish,'quiet']],'take')
 }
 f.line=line;
 page('QUICKMART   /   THE BENT SIGN','<div class="cue">QuickMart · Back door</div>',[['Skip scene',finish,'quiet']],'take slate');
}
const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
function frameShot(w,h){
 if(!shot){
  const p=returnView;
  if(!p)return false;
  const k=span(performance.now()-p.at,0,420);
  const a=p.to,dx=p.camX-a.camX+w*.5*(1/p.zoom-1/a.zoom),dy=p.camY-a.camY+h*.5*(1/p.zoom-1/a.zoom);
  if(k>=1||C.x!==p.x||C.y!==p.y||Math.hypot(dx,dy)>205||driving||!shown){
   returnView=null;
   if(Math.hypot(C.x-p.x,C.y-p.y)<30)Object.assign(C,{zoom:a.zoom,camX:a.camX,camY:a.camY});
   return false
  }
  const z=C.zoom=p.zoom+(a.zoom-p.zoom)*k;
  C.camX=a.camX+dx*(1-k)+w*.5*(1/a.zoom-1/z);
  C.camY=a.camY+dy*(1-k)+h*.5*(1/a.zoom-1/z);
  return true
 }
 returnView=null;
 const f=shot;
 if(f.ensemble)return stageCam(w,h,f);
 if(f.pip)return pipCamera(f,w,h);
 if(f.movie)return direct(f,w,h);

 const elapsed=f.age=performance.now()-f.at;
 const line=f.beat;
 const push=f.reduced?1:line<0?smooth(elapsed/1150):1;
 const panel=Math.max(Math.min(h*.30,170),box.offsetHeight);
 const free=Math.max(h-panel-18,110);
 const twoShot=!f.reduced&&line===1&&Math.abs(f.bx-f.x)<80;
 const z=C.zoom=twoShot?Math.min(w/155,free/108,4.35):Math.min(w/205,free/132,2.85)*(.83+.17*push);
 const edge=twoShot&&w/z<170?5*f.side:0;
 C.camX=(twoShot?(f.x+f.bx)/2+edge:f.mid)-w/(2*z);
 C.camY=(twoShot?f.y-30:C.y-24)-(free/2+4)/z;
 C.dir=f.side>0?'right':'left';
 return true
}
function hidePair(){
 return shown&&step>=18&&step<26&&!H.outbreak.active()&&!H.academy.active()&&!H.comedyCampaign?.occupied?.()
}
function publicCast(list){
 return hidePair()?list.filter(a=>!['npc_chicken','npc_banana'].includes(a.id)):list
}
function cast(list){
 if(!shot)return publicCast(list);
 const f=shot;
 if(f.ensemble)return stageCast(list,f);
 if(f.pip)return pipCast(list,f);
 if(f.movie)return introCast(list,f);

 if(!f.marks){
  const others=list.filter(a=>!['npc_chicken','npc_banana'].includes(a.id));
  const clear=(x,y)=>!A.test.blocked(x,y,10)&&!others.some(a=>Math.hypot(a.x-x,a.y-y)<35);
  const plans=[];
  for(const side of [1,-1])for(const dy of [-8,12,-24,23,0])for(const gap of [59,50,68,43]){
   const x=C.x+side*gap,y=C.y+dy,bx=x+side*52,by=y+5;
   if(clear(x,y)&&clear(bx,by))plans.push({x,y,bx,by,side,mid:(C.x+bx)/2})
  }
  for(const side of [1,-1])for(const dy of [-10,14,-23,24]){
   const x=C.x+side*60,y=C.y+dy,bx=C.x-side*60,by=y+6;
   if(clear(x,y)&&clear(bx,by))plans.push({x,y,bx,by,side,mid:C.x})
  }
  if(!plans.length){
   // A three-shot across the clear counter aisle when both actors cannot fit on one side.
   for(const side of [1,-1])for(const gap of [47,44,51,40])for(const dy of [-5,10,22,-19,32]){
    const x=C.x+gap*side,bx=C.x-gap*side,y=C.y+dy,by=y-3;
    if(clear(x,y)&&clear(bx,by))plans.push({x,bx,y,by,side,mid:C.x})
   }
  }
  if(!plans.length){
   leaveShot();page('QUICKMART','<h2>Meet by the sign</h2><p>Let’s get a better look from the back door.</p>',[['Go to the sign',travel],['Close',hide,'quiet']]);return list
  }
  Object.assign(f,plans[0],{marks:true});
 }
 const facing=f.side>0?'left':'right',away=f.side>0?'right':'left';
 const turning=f.beat<0&&!f.reduced&&f.age<650;
 const sheepish=f.beat===1&&f.age>780&&!f.reduced;
 return list.filter(a=>a.id==='npc_chicken'||a.id==='npc_banana'||Math.hypot(a.x-f.mid,a.y-C.y)>135).map(a=>a.id==='npc_chicken'?{...a,x:f.x,y:f.y,moving:false,dir:turning?away:sheepish?'down':facing,cinematicPose:null}:
 a.id==='npc_banana'?{...a,x:f.bx,y:f.by,moving:false,dir:f.bx>f.x?'left':'right',mysteryMirror:f.bx>f.x&&f.beat===1&&!f.reduced,cinematicPose:f.beat===1&&!f.reduced?'talk':'walk'}:a)
}
function drawShot(g){
 const f=shot;
 if(!f.marks)return;
 const {x,y,side,beat,age}=f;
 const t=f.reduced?1:smooth((age-350)/620);
 // The paper is visibly upside down. Banana's line prompts a slow half turn.
 const turn=beat<1?0:beat===1?t:1;
 const hand=beat<0&&!f.reduced&&age<650?side:-side;
 g.save();g.translate(x+hand*26,y-16+(beat===1?turn*4:0));g.rotate(Math.PI*(1-turn)+hand*.12);
 g.fillStyle='#fff3bb';g.strokeStyle='#3a2c23';g.lineWidth=1.5;g.fillRect(-14,-10,28,20);g.strokeRect(-14,-10,28,20);
 g.fillStyle='#207567';g.fillRect(-11,-2,7,8);g.fillStyle='#d53d23';g.beginPath();g.moveTo(-13,-2);g.lineTo(-7,-8);g.lineTo(-2,-2);g.fill();
 g.strokeStyle='#a33726';g.beginPath();g.moveTo(1,0);g.lineTo(10,0);g.moveTo(6,-4);g.lineTo(10,0);g.lineTo(6,4);g.stroke();g.restore();
 if(beat===1&&turn===1){g.save();g.font='bold 15px sans-serif';g.fillStyle='white';g.strokeStyle='#132b3c';g.lineWidth=3;g.strokeText('…',x-6,y-67);g.fillText('…',x-6,y-67);g.restore()}
 if(beat<0&&(f.reduced||age>1250)&&!f.queued){
  f.queued=true;requestAnimationFrame(()=>{if(shot===f)f.line(0)})
 }
}

// Pip v01. Render-only marks use the normal feet-sorted queue.
const pipFrames={"idle_s":[0,0,256,280],"idle_e":[256,0,256,280],"idle_w":[512,0,256,280],"idle_n":[768,0,256,280],"walk_e_01":[0,280,256,280],"walk_e_02":[256,280,256,280],"walk_e_03":[512,280,256,280],"walk_e_04":[768,280,256,280],"walk_w_01":[0,560,256,280],"walk_w_02":[256,560,256,280],"walk_w_03":[512,560,256,280],"walk_w_04":[768,560,256,280],"shrug_e":[0,840,256,280],"point_e":[256,840,256,280]},pipUnit=0.200837;
const pipActive=()=>!!shot?.pip;
function storyArt(name,path){
 if(!cache[name]){const a=cache[name]=new Image();a.src='assets/'+path}
 return cache[name]
}
function pipScene(rows,end){
 settleView();
 const {zoom,camX,camY,dir}=C;
 const bakery=step===6,cargoBeat=!bakery&&rows[0][0]==='Chicken';
 const f=shot={pip:true,bakery,cargoBeat,restore:{zoom,camX,camY,dir},reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,age:0,last:0,index:0};
 f.atlas=storyArt('pipAtlas','mystery/pip-world-atlas.png');
 f.prop=bakery?storyArt('cart','mystery/gm_m02_bread_cart_idle_down_f00.png'):storyArt('truck','industrial-district/detail_truck_gold.png');
 f.duck=storyArt('duck','mystery/gm_m03_duck_base_right_f00.png');
 const finish=()=>{if(shot!==f)return;leaveShot();end()};
 document.body.classList.add('inSignShot');
 function line(i){
  if(shot!==f)return;
  if(i===rows.length)return finish();
  f.index=i;f.age=0;f.last=0;f.wait=0;f.caption=false;
  const [id,words,,prop,cue]=rows[i];
  f.speaker=id;
  const title=id==='me'?leads[who]:id==='Brooks'?'Radio 9 · Brooks':id==='Box'?'Inside the box':id;
  if(i===0)f.wait=cargoBeat?2.15:2.35;
  if(bakery&&id==='Banana')f.wait=1.65;
  if(f.reduced)f.wait=Math.min(f.wait,.35);
  const reveal=()=>{
   if(shot!==f||f.index!==i||f.caption)return;
   f.caption=true;
   if(cue)sound(cue);
   const face=id==='Pip'?img('mystery/pip_'+(bakery?'worried':'relieved')+'.png'):id==='Box'?'':portrait(title===leads[who]?title:id,rows[i][2]);
   page(sceneHeading(bakery?'HARBOR AVE · BAKERY':'HARBOR FREIGHT',i),'<div class="pipWords">'+(face?'<div class="pipFace">'+face+'</div>':'')+'<div><h3>'+title+'</h3><p>'+words+'</p></div></div>',[[i+1===rows.length?'Got it!':'Next  ›',()=>line(i+1)],['Skip scene',finish,'quiet']],'take pipScene')
  };
  f.reveal=reveal;
  if(f.wait)page(sceneHeading(bakery?'HARBOR AVE · BAKERY':'HARBOR FREIGHT',i),'',[['Skip scene',finish,'quiet']],'take pipScene arriving');
  else reveal()
 }
 line(0)
}
function approach(t){
 const x=Math.max(0,Math.min(1,t));
 return x<.8?x/.9:1-(1-x)*(1-x)/.36
}
function pipCamera(f,w,h){
 const now=performance.now();
 if(f.last&&!document.hidden&&f.atlas.naturalWidth&&f.prop.naturalWidth)f.age+=Math.min(.12,(now-f.last)/1000);
 f.last=now;
 const {bakery:b,cargoBeat:c,index:i,age:t,reduced:r}=f;
 const u=r||i>0?1:approach((t-.32)/1.48);
 const guest=b&&i===6;
 const v=r?1:approach((t-.1)/1.2);
 f.px=b?4474+105*(1-u):8505+(c?0:104*(1-u));
 f.py=b?1898:1331;
 f.walk=u<1&&!c;
 f.hero=b?[4500,1933]:[8451,1326];
 C.dir=b?'left':'right';
 if(b){
  f.pose=f.walk?'walk':i===0&&t<2.09&&!r?'idle_n':i===0&&t<3.65?'point_e':i===2?'shrug_e':i===4?'point_e':guest?'idle_w':'idle_e'
 }else f.pose=f.walk?'walk':'idle_w';
 const pan=r?1:span(t,.3,2.15);
 let cx,cy,wide,z;
 if(b){
  const close=i>0||r?1:pan;
  cx=4459+25*close;cy=1881+5*close;wide=205-56*close;z=2.08+close*1.04;
  if(guest){cx=4484-40*v;cy=1894;wide=149+58*v;z=3.12-.7*v}
 }else{
  cx=c?8513:8437+3*(i||r?1:pan);cy=1297;
  wide=c?233:268-48*(i||r?1:pan);z=c?2.37:1.86+.91*(i||r?1:pan)
 }
 const safe=h-Math.min(h*.43,h<480?112:178);
 C.zoom=Math.min(z,w/wide,Math.max(.74,safe/133));
 C.camX=cx-w/(2*C.zoom);C.camY=cy-(safe*.52)/C.zoom;
 if(!f.caption&&t>=f.wait&&!f.pending){
  f.pending=true;const reveal=f.reveal;
  requestAnimationFrame(()=>{f.pending=false;reveal()})
 }
 return true
}
function pipCast(list,f){
 const b=f.bakery,c=f.cargoBeat,t=f.age,r=f.reduced;
 const onSet=a=>a.id==='npc_chicken'||a.id==='npc_banana';
 const keep=list.filter(a=>!onSet(a)&&Math.hypot(a.x-f.px,a.y-f.py)>360);
 const guest=(id,x,y,dest,duration,delay,dir)=>{
  const a=list.find(n=>n.id===id);if(!a)return;
  const v=r||c&&f.index>0?1:approach((t-delay)/duration);
  const distance=Math.abs(dest-x)*v;
  const talking=b&&v===1&&f.caption&&!r;
  keep.push({...a,x:x+(dest-x)*v,y,dir:v<1?(dest<x?'left':'right'):dir,moving:v<1,distance,cinematicPose:talking?'talk':'walk',hideName:true})
 };
 if(b&&f.index===6)guest('npc_banana',4434,1940,4386,1.15,.1,'right');
 if(c){
  guest('npc_chicken',8606,1290,8549,1.35,.1,'left');
  guest('npc_banana',8608,1341,8591,.65,.65,'left')
 }
 return keep
}
function pipEntries(entries,drawOfficer,t){
 if(shot?.ensemble)return stageEntries(entries,drawOfficer,t,shot);
 const f=shot;
 const push=(y,draw)=>entries.push({y,openingItem:{draw}});
 const [x,y]=f.hero;
 push(y,()=>drawOfficer({x,y,color:'#2b467a'},true,t));
 push(f.py,g=>{
  if(!f.atlas.naturalWidth)return;
  const dist=(f.bakery?4579:8609)-f.px;
  const id=f.walk?'walk_w_0'+(1+Math.floor(dist/10)%4):f.pose;
  const rect=pipFrames[id];
  g.save();g.translate(f.px,f.py);g.imageSmoothingEnabled=false;
  g.fillStyle='#0c17294d';g.beginPath();g.ellipse(0,0,14,4,0,0,Math.PI*2);g.fill();
  g.drawImage(f.atlas,...rect,-128*pipUnit,-258*pipUnit,256*pipUnit,280*pipUnit);g.restore()
 });
 if(f.bakery){
  push(1896,g=>{if(f.prop.naturalWidth)g.drawImage(f.prop,4368,1851,60,45)})
 }else{
  push(1308,g=>{
   const truck=f.prop;if(!truck.naturalWidth)return;
   const h=90*truck.naturalHeight/truck.naturalWidth;g.save();g.drawImage(truck,8338,1308-h,90,h);
   g.font='22px sans-serif';g.fillText('⭐',8371,1300-h*.51);g.restore()
  });
  if(f.cargoBeat)push(1350,g=>{
   g.save();g.translate(8535,1350);g.fillStyle='#643528';g.fillRect(-18,-22,36,22);g.fillStyle='#de9946';g.fillRect(-16,-20,32,18);g.fillStyle='#ffe0a2';g.fillRect(-3,-20,6,18);
   if(f.index>=1&&f.duck.naturalWidth){
    const v=f.reduced||f.index>1?1:span(f.age,0,.62);
    g.drawImage(f.duck,-14, -39-Math.sin(v*Math.PI)*20,28,24)
   }
   g.restore()
  })
 }
}

function speak(rows,end=hide,i=0){
 if((step===6||step===9)&&!i)return pipScene(rows,end);
 if(step===8&&i===0)return signShot(rows,end);
 return ensemble(rows,end)
}
// Cold open. The same city camera, world depth queue and cast run the whole take.
const filming=()=>!!shot?.movie;
const atNight=()=>filming()&&shot.time<19.6;
const reel=[
 [2.3,4.3,'','Lift your side!',1],
 [4.45,6.6,'','I AM lifting my side!',2],
 [6.75,9.55,'','Then why am I walking backwards?!',1],
 [9.65,10.7,'','Uh-oh.',2],
 [10.85,11.95,'','RUN!',1],
 [12,13.18,'','THE OTHER WAY!',2],
 [13.24,14.05,'','CLANG!',3],
 [15.12,17.65,'','I think I broke my butt.',1],
 [21.25,23.08,'Brooks','Welcome, rookie!'],
 [23.1,25.3,'Brooks','We are brave. We are strong. We are—'],
 [25.35,27.98,'Maya','Your pants are on backwards.'],
 [29.15,31.32,'Brooks','We are also VERY busy.'],
 [31.45,32.86,'Brooks','CODE RED!']
];
const artRoll=['anonymous_shadow_a_side','anonymous_shadow_b_side','mayor_head_roll_front','trash_lid_loose_top'].map(id=>{
 const a=new Image();a.src='assets/mystery/gm_m00_'+id+'_f00.png';return a
});
const clueArt=['gm_m05_fortress_photo','gm_m05_landmark_east_gate','gm_m05_landmark_north_falls'].map(id=>{
 const a=new Image();a.src='assets/mystery/'+id+'.png';return a
});
const fallsProps=['gm_m04_leaf','gm_m04_valve'].map(id=>{
 const a=new Image();a.src='assets/mystery/'+id+'.png';return a
});
function intro(replay){
 settleView();
 leaveShot();clear();opening=true;bar.hidden=true;
 const {zoom,camX,camY,dir}=C;
 const f=shot={movie:true,restore:{zoom,camX,camY,dir},replay,time:0,prior:0,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
  paused:false,seen:new Set(),audio:[],stamp:0};
 const finish=f.finish=()=>{
  if(shot!==f)return;
  hide();
  if(!replay){move(0);advance(0,()=>H.mainCity.save())}
 };
 document.body.classList.add('inSignShot','openingFilm');
 clicks=[];
 const pause=()=>{
  if(shot!==f)return;
  f.paused=!f.paused;f.stamp=0;
  for(const a of f.audio)if(!a.ended){if(f.paused)a.pause();else if(!mutedFilm())a.play().catch(()=>{})}
  const button=box.querySelector('.moviePause');
  button.textContent=f.paused?'Play':'Pause';button.setAttribute('aria-pressed',String(f.paused))
 };
 box.className='take movie';
 box.innerHTML='<div class="movieLocation"></div><div class="movieCredits"><small>ROOKIE</small><strong>The Great<br>Harbor City Mystery</strong></div><div class="movieWords" aria-live="polite"><b></b><span></span></div><div class="movieControls">'+btn('Pause',pause,'moviePause')+btn(replay?'Back':'Skip intro',finish,'movieSkip quiet')+'</div><div class="movieProgress"></div>';
 f.caption=box.querySelector('.movieWords');f.place=box.querySelector('.movieLocation');f.title=box.querySelector('.movieCredits');
 if(!box.open)box.showModal();
 box.querySelector('.moviePause').focus({preventScroll:true});
 f.blur=()=>{f.stamp=0;if(document.hidden&&!f.paused)pause()};
 document.addEventListener('visibilitychange',f.blur)
}
function releaseFilm(f){
 document.removeEventListener('visibilitychange',f.blur);
 document.body.classList.remove('openingFilm');
 for(const a of f.audio)a.pause();
 f.audio.length=0
}
function mutedFilm(){return !S||S.muted||S.settings?.mute}
function cue(f,id,src,volume,loop=false){
 if(f.seen.has(id))return;
 f.seen.add(id);
 if(mutedFilm())return;
 const a=new Audio('assets/audio/'+src);
 a.volume=volume;a.loop=loop;f.audio.push(a);a.play().catch(()=>{});
 return a
}
function score(f,t){
 if(f.paused)return;
 if(t<19.6){
  if(!f.seen.has('sea'))f.sea=cue(f,'sea','ocean/ocean-surf.mp3',.14,true);
  if(f.sea)f.sea.volume=mutedFilm()?0:.14*(1-smooth((t-18)/1.5));
  if(t>.7)cue(f,'gull','city-ambient/audio/bird_gull_call.mp3',.14);
  if(t>9.7)cue(f,'slip','comedy/boing.wav',.17);
  if(t>11.1)cue(f,'feet','city-ambient/audio/footstep_run_pavement.mp3',.19);
  if(t>=13.24)cue(f,'hit','city-ambient/audio/car_door_close.mp3',.29);
  if(t>14.45)cue(f,'bounce','comedy/boing.wav',.16);
  if(t>17.35)cue(f,'duck','comedy/duck.wav',.16)
 }else{
  f.sea?.pause();
  if(t>19.85)cue(f,'dawn','city-ambient/audio/bird_chirp_01.mp3',.15);
  if(t>31.45)cue(f,'alarm','comedy/whistle.wav',.13)
 }
}
const span=(t,a,b)=>smooth((t-a)/(b-a));
function headAt(t){
 const u=Math.min(1,Math.max(0,(t-9.65)/3.59));
 const d=54*span(t,5.6,9.65)+335*(u*.19+.81*u*u);
 const recoil=span(t,13.24,13.97);
 return {x:4555+d-24*recoil,y:3734+d*.07,rotation:(d-24*recoil)/43,lift:13*span(t,3.4,4.2)-11*span(t,4.35,5.2)+9*span(t,5.3,6.2)-11*span(t,9.3,9.76)+16*Math.sin(Math.PI*recoil)}
}
function direct(f,w,h){
 const now=performance.now();
 if(!f.paused&&f.stamp&&!document.hidden)f.time+=Math.min(.14,(now-f.stamp)/1000);
 f.stamp=now;
 if(f.time>=33.65){if(!f.ending){f.ending=true;requestAnimationFrame(f.finish)}}
 const t=f.time,night=t<19.6,head=headAt(t);
 score(f,t);
 const line=reel.find(l=>l[0]<=t&&t<l[1]);
 if(f.line!==line){
  f.line=line;f.caption.firstChild.textContent=line?.[2]||'';f.caption.lastChild.textContent=line?.[3]||'';
  f.caption.dataset.voice=line?.[4]||0;f.caption.hidden=!line
 }
 const place=night?'Southbay Marina':'Precinct 9';
 if(f.place.dataset.name!==place){f.place.dataset.name=place;f.place.innerHTML='<b>'+place+'</b><small>'+(night?'Midnight':'The next morning')+'</small>'}
 f.place.style.opacity=night?String(1-span(t,3.5,4.2)):String(1-span(t,21.6,22.35));
 f.title.style.opacity=String(span(t,17.42,17.95)*(1-span(t,19.14,19.57)));
 box.style.setProperty('--progress',String(Math.min(1,t/33.65)));
 const pan=(a,b)=>f.reduced?.5:span(t,a,b);
 let x,y,zoom;
 if(t<9.65){
  const arrival=pan(0,3.65),lean=pan(4.8,9.58);
  x=head.x-(f.reduced?0:227*(1-arrival))+12*lean;y=head.y-38+(f.reduced?0:195*(1-arrival));
  zoom=f.reduced?1.6:.88+arrival*1.25+lean*.36
 }else if(t<13.24){
  x=f.reduced?(t<11.8?4655:4865):head.x+18*span(t,9.65,10.7)+24*Math.sin(Math.PI*span(t,10.6,13.24));
  y=head.y-35;zoom=f.reduced?1.32:2.49-1.13*pan(9.65,11.7)+.55*pan(12.45,13.24)
 }else if(t<19.6){
  const lid=pan(13.24,14.22),reaction=pan(14.22,15.45),pull=pan(16.75,19.6);
  x=4962+54*lid-98*reaction;y=3726-46*Math.sin(Math.PI*lid)+48*pull;
  zoom=1.91+.6*reaction-1.46*pull;
  if(f.reduced){x=4915;y=3720;zoom=1.4}
 }else if(t<25.3){
  const settle=pan(19.6,22.18);
  x=1578+(f.reduced?0:211*(1-settle));y=310-(f.reduced?0:145*(1-settle));zoom=1.17+1.56*settle
 }else if(t<28.12){
  x=1631+4*pan(25.3,25.85);y=287;zoom=2.93
 }else{
  const back=pan(31.9,33.65);
  const reaction=pan(28.12,28.77);
  x=1635-45*reaction-26*back;y=287-6*reaction+81*back;zoom=2.93+.72*reaction-1.55*back;
  if(f.reduced){x=1590;y=302;zoom=2.4}
 }
 // Keep the two opposite runs in one composition even on narrow phones.
 const wide=span(t,10.38,11.65)*(1-span(t,12.45,13.21));
 if(wide&&!f.reduced)x+=(4640+116*span(t,11.86,13.22)-x)*wide;
 const spanW=night?(f.reduced?440:245+245*wide):t<25.3?158:142;
 const z=Math.min(zoom,w/spanW,(h*.70)/(night?137:115));
 C.zoom=z;C.camX=x-w/(2*z);C.camY=y-h*.46/z;
 if(!night)C.dir='up';
 return true
}
function introCast(list,f){
 if(f.time<19.6)return [];
 const actors=[];
 for(const a of list){
  if(isBrooks(a))actors.push({...a,x:1590,y:316,hideName:true});
  if(a.storyStation&&a.name==='MAYA')actors.push({...a,x:1680,y:324,hideName:true,dir:'left',moving:false})
 }
 return actors
}
function introEntries(entries,drawOfficer,tick){
 const f=shot;
 if(!f||atNight())return;
 entries.push({y:362,openingItem:{draw:()=>drawOfficer({x:1564,y:362,color:'#2b467a'},true,tick)}})
}

function silhouette(g,id,x,y,t,f){
 const run=t>10.9&&t<14.7,phase=t*(run?18:7)+id*2.2;
 const stride=f.reduced?0:run?9:t>5.35&&t<9.5?4:0;
 const bend=f.reduced?0:span(t,2.9,3.42)-span(t,3.42,4.1);
 const jump=f.reduced?0:Math.abs(Math.sin(phase))*(run?5:1.4)+14*Math.sin(Math.PI*span(t,9.68,10.13));
 const fallen=id===0?span(t,14.1,14.65):0;
 g.save();g.translate(x,y);
 g.fillStyle='#030f20a6';g.beginPath();g.ellipse(0,1,21,5,0,0,7);g.fill();
 g.translate(0,6*bend-jump);
 if(fallen){g.translate(0,-5*fallen);g.rotate(-1.36*fallen)}
 g.fillStyle='#081426';g.lineWidth=6;g.strokeStyle='#081426';g.lineCap='round';
 for(const sign of [-1,1]){
  const sx=sign*(6+stride*Math.sin(phase)),sy=-Math.max(0,sign*stride*Math.cos(phase));
  g.beginPath();g.moveTo(sign*4,-18);g.lineTo(sx,sy-3);g.lineTo(sx+(id?4:-4),sy-3);g.stroke()
 }
 g.fillRect(-10,-25,20,13);
 g.drawImage(artRoll[id],-31,-53,62,42);
 if(t<9.8){
  const arm=id?-1:1;
  g.beginPath();g.moveTo(arm*11,-22);g.lineTo(arm*22,-16);g.lineTo(arm*32,-24-8*span(t,3.6,4.4));g.stroke()
 }
 g.restore()
}
function pierTake(g,f){
 const t=f.time,h=headAt(t);
 const hit=span(t,13.24,13.94);
 for(const x of [4354,4774,5074]){
  light(g,x,3598,89,'#ffaf409a');light(g,x,3598,21,'#ffe796ea');light(g,x,3665,90,'#ffc3644b')
 }
 light(g,4558,3720,156,'#e3c69052');light(g,4950,3730,152,'#ffd26e4a');
 // A separate bin, wheel rim, and tumbling lid. All pivots in street coordinates.
 g.save();g.translate(5005+27*hit,3763);g.rotate(hit*1.42);
 g.fillStyle='#0d202c';g.fillRect(-21,-51,42,51);
 for(let i=0;i<6;i++){g.fillStyle=i<3?'#506e78':'#385662';g.fillRect(-18+i*6,-47,4,44)}
 g.fillStyle='#8aaba5';g.fillRect(-21,-49,42,3);g.fillRect(-19,-6,38,2);g.restore();
 const lid=span(t,13.24,14.46),second=span(t,14.46,14.99);
 g.save();g.translate(5005+37*lid+11*second,3713+50*lid-114*4*lid*(1-lid)-16*4*second*(1-second));
 if(!f.reduced)g.rotate(Math.PI*(4*lid+.24*Math.sin(second*Math.PI)));
 g.drawImage(artRoll[3],-26,-11,52,23);g.restore();
 const a=span(t,10.85,11.64),b=span(t,11.0,11.92),chase=span(t,12,14.72);
 const base=4555+54*span(t,5.6,9.65);
 const feet=3734+(base-4555)*.07;
 const ax=base-62-88*a+402*chase,bx=base+62+312*span(t,9.88,12.94);
 silhouette(g,0,ax,feet-3+26*chase,t,f);
 silhouette(g,1,bx,feet+2+16*b-47*span(t,12.4,13.21)+24*span(t,14.1,15.2),t,f);
 if(t>14.5&&t<17.4){
  const angle=f.reduced?0:(t-14.5)*3;
  for(let j=0;j<3;j++){
   const q=angle+j*2.094;
   g.save();g.translate(ax-42+16*Math.cos(q),3719+4*Math.sin(q));g.rotate(q);
   g.fillStyle='#ffd464';g.beginPath();
   for(let k=0;k<10;k++){const r=k%2?2:5;g.lineTo(Math.cos(k*.628)*r,Math.sin(k*.628)*r)}
   g.fill();g.restore()
  }
 }
 g.save();g.translate(h.x,h.y);
 g.fillStyle='#030f20a0';g.beginPath();g.ellipse(0,0,42-h.lift*.45,8,0,0,7);g.fill();
 g.translate(0,-43-h.lift);
 if(!f.reduced)g.rotate(h.rotation);
 g.drawImage(artRoll[2],-48,-48,96,96);
 g.restore();
 if(t>13.24&&t<13.82&&!f.reduced){
  const p=span(t,13.24,13.82);
  for(let j=0;j<11;j++){
   const a=j*.57;g.fillStyle=['#ffcc5b','#eff6ff','#e98439'][j%3];g.fillRect(4984+Math.cos(a)*70*p,3723+Math.sin(a)*60*p+40*p*p,4,4)
  }
 }
}
function grade(g,v,f){
 const t=f.time;
 g.save();
 if(atNight()){
  g.fillStyle='rgba(5,17,55,.55)';g.fillRect(v.x,v.y,v.w,v.h);
  if(artRoll.every(a=>a.naturalWidth))pierTake(g,f)
 }else{
  light(g,1590,286,250,'#ffd47125');
  if(t>28.43&&t<29.1){
   g.fillStyle='#fff7cf';g.strokeStyle='#182330';g.lineWidth=2;g.font='bold 13px sans-serif';g.strokeText('…',1584,249);g.fillText('…',1584,249)
  }
 }
 const shade=g.createRadialGradient(v.x+v.w*.5,v.y+v.h*.45,0,v.x+v.w*.5,v.y+v.h*.45,Math.hypot(v.w,v.h)*.56);
 shade.addColorStop(.4,'#00000000');shade.addColorStop(1,atNight()?'#020718ce':'#12183175');
 g.fillStyle=shade;g.fillRect(v.x,v.y,v.w,v.h);
 const fade=Math.max(1-span(t,0,.6),span(t,19,19.6)*(1-span(t,19.6,20.16)));
 if(fade){g.fillStyle='rgba(2,10,24,'+fade+')';g.fillRect(v.x,v.y,v.w,v.h)}
 g.restore()
}

function art(k){
 if(k==='pickle')return img('mystery/gm_m02_mr_pickles_bow_down_v02.png','myPickleImg');
 if(k==='truck')return img('industrial-district/detail_truck_gold.png','myVan');
 if(k==='cooler')return img('harbor-operations-b/IN-COOLER.png','myCool');
 if(k==='ribbon')return img('mystery/gm_m02_mr_pickles_bow_down_v02.png','myBowImg');
 if(k==='map')return img('mystery/gm_m03_map_piece01_board_f00.png','myMapImg');
 if(k==='duck')return img('mystery/gm_m03_duck_base_right_f00.png','myDuckImg');
 return icons[k]||k;
}
function puzzle(question,choices,right,hint,win,prop){
 const offer=(miss=false)=>page('DETECTIVE TIME','<h2>'+question+'</h2>'+(prop?'<div class="myExhibit">'+art(prop)+'</div>':'')+'<p aria-live="polite">'+(miss?hint:'Pick one. You can try again.')+'</p>',choices.map(([k,v],i)=>['<span>'+art(k)+'</span>'+v,()=>i===right?win():offer(true),'answer']),'quiz');
 offer()
}
function done(n,headline,detail,k){
 if(!commit(n,()=>done(n,headline,detail,k)))return;
 page(n===6?'★  FIRST CASE BADGE':n===10?'★  TRUCK FOUND':n===11?'DUCK PATROL · THREE CALLS':'CLUE SAVED','<div class="myPrize">'+art(k)+'</div><h2>'+headline+'</h2><p>'+detail+'</p>',[[n===11?'Pick a call':n===6?'Case 2 · Meet Pip':n===10?'Case 3 · Find Duck 1':'Next  ›',n===11?dispatch:hide],['Clue board',board,'quiet']],'prize')
}
function move(n){
 settleView();
 if(driving||A.snapshot().transport==='cruiser')return false;
 const [,x,y]=sites[n];
 for(const d of [26,12,0,40,54])for(const [dx,dy]of [[0,d],[-d,0],[d,0],[0,-d]]){
  if(A.test.blocked(x+dx,y+dy,12))continue;
  if(A.openAt(x+dx,y+dy,1.15)){C.moved=false;C.dir='up';clear();near=true;H.mainCity.save();return true}
 }
 return false
}
function travel(){
 if(step===40)return board();if(step===12)return assemble([]);if(step===13)return radio();
 if(driving)return page('UNIT 9','<h2>Park first</h2><p>Stop and hop out before taking a ride.</p>',[['Okay',hide]]);
 if(!move(step))return page('PATH BUSY','<h2>Someone is in the way!</h2><p>Try again in a moment.</p>',[['Back',hide]]);
 hide()
}
function board(){casePage(mission())}
function casePage(c){
 const current=mission(),here=c===current;
 const back=()=>casePage(c);
 const cards=facts.filter(f=>step>=f[0]).map(([at,k,name,note])=>({
  // A reward saved on entry to the next case belongs to the case just solved.
  file:caseAt(at-1),icon:art(k),name,note
 }));
 if(step>=11){
  stops.forEach((s,i)=>{if(taskDone(i))cards.push({file:2,icon:art(i===0?'key':'duck'),name:prizes[i],note:notes[i]})});
  if(step>=13)cards.push({file:2,icon:'⛰️',name:'North Falls',map:true})
 }
 clicks=[];
 const pins=cards.filter(card=>card.file===c).map(({icon,name,note,map})=>btn('<span>'+icon+'</span>'+name,()=>{
  const body=map?'<div class="dtMap">'+[0,1,2].map(i=>'<div>'+scrap(i)+'</div>').join('')+'</div>':'<div class="myPrize">'+icon+'</div><h2>'+name+'</h2><p>'+note+'</p>';
  page('CASE '+(c+1)+' · '+(map?'THE TRAIL':'PINNED CLUE'),body,[['Back to board',back]])
 },'pin')).join('');
 const won=!here||step===40;
 const lead=step===40?'Explore Harbor City':sites[step][0]+' · '+sites[step][3];
 let html='<nav aria-label="Case files">'+(c?btn('‹ Earlier',()=>casePage(c-1)):'<span></span>')+
 '<strong>CASE '+(c+1)+(won?'　✓ SOLVED':'　• OPEN')+'</strong>'+(here?'<span></span>':btn('Later ›',()=>casePage(c+1)))+'</nav><h2>'+titles[c]+'</h2>';
 if(pins)html+='<div class="myPins">'+pins+'</div>';
 else html+='<div class="firstLead">'+['Who moved lunch?','Where did the truck go?','What’s inside the ducks?','What made those giant prints?','Who’s behind the voice?','Who made the plan?','How can we put things right?','Can we stop the float?','Is the parade ready?'][c]+'</div>';
 html+='<p class="nextLead"><strong>'+(step===40?'FREE ROAM':'NOW')+'</strong> '+lead+'</p>';
 const actions=here?(step===11?btn('Pick a call',dispatch):'')+(step<40?btn(step===12?'Join pieces':step===13?'Listen':step<6?'Show me where':'Ride to the clue',travel):''):btn(step===40?'Last case':'Current case',board);
 show('DAY '+day(starts[c])+' / CLUE BOARD · '+cards.length+' FOUND',html,actions+btn('Explore',hide,'quiet')+btn('Menu',menu,'quiet'),'board caseBook')
}

function menu(){
 if(!shown||box.open&&opening)return;
 page('ROOKIE   /   DAY '+day(),'<h2>The Great Harbor City Mystery</h2><p>'+leads[who]+' · '+(fault|| (window.mysteryTemporary?'Temporary session':'Case saved on this device'))+'</p>',
 [['Clue board',board],['City map',()=>{hide();H.mainCity.openNative('map')}],['Gear',()=>{hide();H.mainCity.openNative('gear')}],['Family',()=>{hide();H.mainCity.openNative('profiles')}],['Replay intro',()=>intro(true),'quiet'],['Original game',()=>location.assign('./index.html'),'quiet']],'board')
}
function cargo(miss=false){
 const open=()=>speak([
 ['Chicken','Whatever you do, don’t open the—','surprised'],
 ['Box','SQUEAK!','','duck','duck'],
 ['Banana','That was the box. Pip squeaks in a much lower voice.','confused'],
 ['Brooks','Rookie, why is the mayor asking me about ducks?'],
 ['me','How many?','worried','duck','duck'],
 ['Brooks','That’s a very bad answer.']
 ],()=>done(10,'Duck, Duck… WHAT?!','One rolled south. Find the duck with a number on it!','duck'));
 page('PIP’S TRUCK   /   TAP A BOX','<h2>Which box just moved?</h2><p>'+(miss?'That one’s full of napkins. Look for the little shake marks.':'Watch the boxes. One is trying to get out!')+'</p>',[1,2,3].map(i=>['<span>'+(i===2?'〃📦〃':'📦')+'</span>Box '+i,i===2?open:()=>cargo(true),'answer '+(i===2?'wiggle':'')]),'quiz')
}
// CP-003: the first map strip is already in the original step-11 save.
// Duck 1 still rattles. Help its owner before using the map.
const stops=[
 ['Find the rattling duck',-3640,3920,'Las Palmas','Listen'],
 ['Bring the big duck in',4715,3530,'Marina','Guide'],
 ['Unbox Officer Rivera',3045,3696,'Southbay','Stack']
];
const errands=['The missing key','The giant duck','Box mountain'];
const prizes=['A locker key','Map piece 2','Map piece 3'];
const notes=['Our first duck also held a key. Sol can open the beach lockers again.','The second map piece was under the big duck’s wing.','Rivera found piece three under his hat.'];
let ducks=0,route=0;
const day=(at=step)=>at>=30?3:at>=14?2:1;
const taskDone=i=>Boolean(ducks&(1<<i));
function beachCast(){
 storyArt('solPortrait','mystery/sol-portrait.png');
 return storyArt('solAtlas','mystery/sol-world-atlas.png')
}
function focusStop(i){
 if(step===11&&i===0)beachCast();
 route=i;sites[11]=stops[i];near=false;prev='';
}
function resumeTrail(data){
 ducks=data.ducks??0;
 focusStop(Number.isInteger(data.route)&&stops[data.route]&&!taskDone(data.route)?data.route:Math.max(0,stops.findIndex((_,i)=>!taskDone(i))));
}
function selectStop(i){focusStop(i);if(commit(11,()=>selectStop(i)))hide()}
function dispatch(){
 clicks=[];
 const rows=stops.map((s,i)=>taskDone(i)?
  btn('<b>✓ '+s[3]+'</b><span>'+prizes[i]+'</span>',()=>page('CLUE BOARD','<h2>'+prizes[i]+'</h2><p>'+notes[i]+'</p>',[['Back',dispatch]]),'dtDone'):
  btn('<b>'+s[3]+'</b><span>'+errands[i]+' ›</span>',()=>selectStop(i),'dtCall')
 ).join('');
 show('DAY 1  /  DUCK PATROL','<h2>Pick a call</h2><p>Help all three. You choose who goes first!</p><div class="dtCalls">'+rows+'</div>',btn('Back',hide,'quiet'),'duckPanel');
}
function completeStop(i){
 if(step!==11||taskDone(i))return;
 ducks|=1<<i;
 if(ducks!==7)focusStop(stops.findIndex((_,j)=>!taskDone(j)));
 if(!commit(ducks===7?12:11,()=>saveStop(i)))return;
 stopPrize(i)
}
function saveStop(i){if(commit(ducks===7?12:11,()=>saveStop(i)))stopPrize(i)}
function stopPrize(i){
 page('DUCK PATROL  /  '+stops.filter((_,j)=>taskDone(j)).length+' OF 3','<div class="dtPrize">'+art('duck')+'<strong>✓</strong></div><h2>'+prizes[i]+'</h2><p>'+notes[i]+'</p>',
 ducks===7?[['Put the map together',()=>assemble([])],['Later',hide,'quiet']]:[['Pick another call',dispatch],['Explore',hide,'quiet']],'duckPanel')
}
function beach(){
 speak([['Sol','Sol here! Dot swallowed my key! She’s the one with the map.'],['me','Did you see it?','thinking'],['Sol','No. But my key goes TINK TINK when I shake it. My socks are locked in there!']],()=>listen([], -1))
}
let keyAudio;
function keyRing(){
 if(!S||S.muted||S.settings?.mute||!window.AudioContext)return;
 try{
  const ctx=keyAudio??=new AudioContext();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const osc=ctx.createOscillator(),volume=ctx.createGain(),now=ctx.currentTime;
  osc.frequency.value=1568;volume.gain.setValueAtTime(.09,now);
  volume.gain.exponentialRampToValueAtTime(.0001,now+.23);
  osc.connect(volume).connect(ctx.destination);osc.start();osc.stop(now+.24)
 }catch{} // Captions work without audio.
}
function listen(heard,selected,tip='Shake each duck. Which one has two little rings?'){
 const beats=[['SQUEAK'],['SQUEAK','TINK','TINK'],['HIC!','BURP!']];
 const shake=i=>{
  sound(i===2?'boing':'duck');if(!heard.includes(i))heard.push(i);listen(heard,i);
  const scene=sceneNo;
  if(i===1)for(const delay of [360,720])setTimeout(()=>{if(scene===sceneNo&&box.open)keyRing()},delay);
 };
 clicks=[];
 const row=beats.map((b,i)=>btn(art('duck')+'<b>'+['Pipkin','Dot','Beans'][i]+'</b><small>'+ (heard.includes(i)?b.map((word,n)=>'<span style="animation-delay:'+n*360+'ms">'+word+'</span>').join(' '):'Shake')+'</small>',()=>shake(i),'dtToy '+(i===selected?'dtShake':''))).join('');
 show('LAS PALMAS  /  LOST & FOUND','<h2>Listen for the key</h2><p aria-live="polite">'+tip+'</p><div class="dtShelf">'+row+'</div>',
 selected<0?'':btn('Check '+['Pipkin','Dot','Beans'][selected],()=>{
 if(selected!==1)return listen(heard,-1,'No key. Try a duck that goes TINK twice.');
 speak([['Sol','My key! Dot, you’re a duck, not a backpack!','','key'],['me',({jay:'One case cracked. Two socks saved!',rosa:'Warm toes are a big deal.',kaleb:'A duck with pockets. I knew it!',gigi:'Two tiny rings. I heard them!',lingling:'I name you Dot, Keeper of Socks.'})[who],'laughing'],['Sol','Uh-oh. I’m wearing my socks.']],()=>completeStop(0))
 }),'duckPanel')
}
function pier(){
 speak([['Banana','That duck is as big as a bus!','surprised'],['Chicken','I’LL BLOW IT BACK TO THE PIER!','determined'],['Banana','Try the fans. Your face is turning purple.','annoyed']],()=>floatDuck(0))
}
const lanes=[0,1,2,5,8,7,6,9,12,13,14,15];
function floatDuck(pos,msg='Tap an arrow to blow the duck to the flag.'){
 if(pos===15)return speak([['Chicken','I saved it!','laughing'],['Banana','You were holding the fan backwards.','smug'],['me','There’s a piece of our map under its wing!','surprised','map']],()=>completeStop(1));
 const cells=Array.from({length:16},(_,i)=>'<div class="'+(lanes.includes(i)?'dtWave':'dtRock')+'">'+(i===pos?art('duck'):i===15?'⚑':lanes.includes(i)?'﹏':'◆')+'</div>').join('');
 function blow(d){
  const n=pos+d;
  if(!lanes.includes(n)||Math.abs(n%4-pos%4)>1){sound('boing');return floatDuck(pos,'Bonk! Stay on the blue water. Try another fan.')}
  sound('duck');floatDuck(n,'Keep going! Follow the water to the flag.')
 }
 page('MARINA  /  FAN CLUB','<h2>Duck to the rescue</h2><div class="dtPond">'+cells+'</div><p aria-live="polite">'+msg+'</p>',[['←',()=>blow(-1)],['↑',()=>blow(-4)],['↓',()=>blow(4)],['→',()=>blow(1)]],'duckPanel dtWind')
}
function boxes(){
 speak([['Rivera','Help! I can’t see past these boxes.','','box'],['me','Is that your hat on top?','surprised'],['Rivera','Yes. The rest of me is on the other side.']],()=>stack(0))
}
function stack(n,tip='Build a tower. Start with the widest box.'){
 if(n===3)return speak([['Rivera','My hat! My feet! I missed you both.'],['me','Wait. There’s a map scrap under your hat.','thinking','map'],['Rivera','Good. I thought my hair was making that noise.']],()=>completeStop(2));
 const crate=i=>'<strong style="width:'+([134,98,60][i])+'px">'+['WIDE','MID','S'][i]+'</strong>';
 let tower='';for(let i=n-1;i>=0;i--)tower+=crate(i);
 page('SOUTHBAY  /  SPECIAL DELIVERY','<h2>Free Rivera!</h2><div class="dtTower">'+(tower||'<span>Stack here</span>')+'</div><p aria-live="polite">'+tip+'</p>',
 [2,0,1].filter(i=>i>=n).map(i=>[crate(i),()=>{sound('boing');i===n?stack(n+1,'Now pick the widest box left.'):stack(n,'Wobble! A wider box goes under that one.')},'dtCrate']),'duckPanel')
}
// Each torn section continues the same trail across a different height.
function scrap(i){
 const line=['M0 39 Q32 103 57 65 T110 77','M0 77 Q26 65 44 51 T110 27','M0 27 Q25 8 65 59'][i];
 const landmark=['<path d="M15 23v36h27V23z" fill="#f07e48"/><path d="M9 24L28 8l20 16" fill="#963b2d"/>','<path d="M19 15l20 20H27v20H12V35H1z" fill="#237462"/>','<path d="M15 65L50 19l20 22 16-24 24 48" fill="#2c796e"/><path d="M62 35v45h18V35" fill="#50c9de" stroke="white" stroke-width="3"/>'][i];
 return '<svg viewBox="0 0 110 95" role="img" aria-label="'+['Start at the red roof','Middle trees','End at the falls'][i]+'"><rect width="110" height="95" fill="#ffe9ad"/>'+landmark+'<path d="'+line+'" fill="none" stroke="#a24034" stroke-width="5" stroke-dasharray="7 4"/></svg>'
}
function assemble(order,hint='Start at the red roof. Match the dotted trail.'){
 if(order.length===3){
  if(order.join('')!=='012')return assemble([],'The lines don’t meet. Try putting the trees in the middle.');
  return advance(13,radio)
 }
 const slots=[0,1,2].map((_,j)=>'<div>'+(j<order.length?scrap(order[j]):j+1)+'</div>').join('');
 page('DAY 1  /  THREE SCRAPS','<h2>Where does the trail go?</h2><div class="dtMap">'+slots+'</div><p aria-live="polite">'+hint+'</p>',
 [2,0,1].filter(i=>!order.includes(i)).map(i=>[scrap(i),()=>assemble([...order,i]),'dtPart']).concat(order.length?[['Undo',()=>assemble(order.slice(0,-1)),'quiet']]:[]),'duckPanel')
}
function radio(){
 page('DUSK  /  RADIO 9','<div class="dtMap">'+[0,1,2].map(i=>'<div>'+scrap(i)+'</div>').join('')+'</div><h2>North Falls!</h2><p>Something crackles on the radio…</p>',[['Listen',()=>speak([
 ['Voice 1','The ducks got out. I repeat, the ducks got out!'],
 ['Voice 2','That wasn’t part of the plan.'],
 ['Voice 1','Was the big head part of the plan?'],
 ['Voice 2','Turn. The radio. OFF.'],
 ['me','Hear that splash? Water! Let’s check the falls in the morning.','thinking']
 ],()=>advance(14,()=>page('DAY 2  /  THE MONSTER OF NORTH FALLS','<h2>GROOOOAN!</h2><p>Rivera heard a monster. He says it’s wearing a tie.</p>',[['Head to North Falls',travel],['Explore',hide,'quiet']],'duckPanel dtDawn')))]],'duckPanel dtDusk')
}
function overlook(){
 speak([['Rivera','A monster in a tie. What kind of monster wears a tie?'],['me','A business monster?','thinking'],['Rivera','Shhh. I think it heard you.']],()=>advance(15,hide))
}

function play(){
 const quip=(...lines)=>lines[Object.keys(leads).indexOf(who)]||lines[0];
 const line=(rows,n)=>speak(rows,()=>advance(n,hide));
 switch(step){
 case 0:return line([
 ['Brooks','CODE RED! My sandwich is missing!','', 'alarm'],
 ['me',quip('Sir, is the sandwich in danger?','When did you last see it?','Did it grow legs?','What kind of bread?','Does it have a name?'),'thinking'],
 ['Brooks',quip('It has extra bacon. Of course it is!','At breakfast. We were so happy.','I hope not. It knows too much.','Two slices. Very brave slices.','Sir Lunch-a-Lot. Please bring him home.'),'','lunch'],
 ['Brooks','Start at the fridge. And please… don’t eat the clues.']
 ],1);
 case 1:return puzzle('Where could a lunch fit?', [['fridge','On the full shelf'],['cooler','In a cooler'],['foot','In a boot']],1,'Every shelf is full. What else keeps food cold?',()=>speak([
 ['me','No space. Even the milk is sitting on the cheese!','laughing'],
 ['me','Rivera was right here. I’ll ask him.','thinking']
 ],()=>done(2,'No room for lunch','The fridge was full. Ask Rivera what he saw.','fridge')),'fridge');
 case 2:return speak([
 ['Rivera','Torres opened the fridge. Then… WHAM!','','foot','boing'],
 ['me','Did Torres take the sandwich?','surprised'],
 ['Rivera','I only saw him open the door. Brooks nearly dropped a blue cooler on my foot!'],
 ['Rivera','Now my toes hide when they see him.']
 ],()=>done(3,'A very close call','Brooks carried a cooler. What did Torres see?','foot'));
 case 3:return line([
 ['Torres','I was getting milk. Brooks zoomed past with a cooler.','','coffee'],
 ['Torres','I saved my coffee. My shirt was less lucky.'],
 ['me','Which way did he go?','thinking'],
 ['Torres','To Maya at the front desk. Follow the coffee drops.']
 ],4);
 case 4:return line([
 ['Maya','Let me guess. Two slices of bread? Answers to “Sir Lunch-a-Lot”?'],
 ['me','How did you know?','surprised'],
 ['Maya','Brooks called four times. He wants me to put up posters.'],
 ['Maya','His cooler is by the boxes. It should be full of parade ribbons.','','ribbon']
 ],5);
 case 5:return puzzle('Who moved the sandwich?', [['coffee','Torres'],['badge','Brooks'],['foot','Rivera']],1,'Rivera saw who carried the cooler. Torres only got milk.',()=>speak([
 ['me','There it is! But where are the ribbons?','happy','lunch','boing'],
 ['Brooks','Oh! I put lunch in here. The fridge was full.'],
 ['me',quip('Case closed. Lunch rescued.','I’ll call off the search party.','So it traveled by cooler!','Wait. Look under the lid.','Welcome home, Sir Lunch-a-Lot!'),'laughing'],
 ['me','A yellow feather! And just one scrap of ribbon.','thinking','feather'],
 ['Chicken','Is this where you sign up to be a hero?','talking'],
 ['Banana','He brought his own medal. It’s a cookie.','smug'],
 ['Chicken','Last year I saved Banana a seat on the float. They picked a flowerpot.'],
 ['Banana','It was a very nice flowerpot.'],
 ['Maya','Omar just called from QuickMart. The parade truck is missing!'],
 ['Brooks','Take the keys to Unit 9. Pip is by the bread cart on Harbor Ave.','','key']
 ],()=>done(6,'The Great Sandwich Caper','You earned your first badge! Drive to Pip or take a ride from your board.','badge')),'cooler');
 case 6:return line([
 ['Pip','My truck is gone! I parked it by the bakery.'],
 ['me','Which bakery?','thinking'],
 ['Pip','The one that smells like bread.','','bread'],
 ['me',quip('That narrows it down to… all of them.','Let’s go back one step.','How many bakeries did you visit?','There’s flour on both your shoes.','Let me guess. The bread was bread-shaped.'),'laughing'],
 ['Pip','Oh! I followed a funny arrow, parked by a second bakery and walked back here.'],
 ['Pip','Gold truck. Big star. I passed Mr. Pickles at QuickMart.','','truck'],
 ['Banana','The giant pickle costume. Even HE gets a seat on the float.','smug']
 ],7);
 case 7:return puzzle('What caught on Mr. Pickles?', [['ribbon','Striped ribbon'],['foot','A shoe'],['lunch','Lunch']],0,'Look for the red bow on his arm. It matches the cooler scrap.',()=>speak([
 ['Omar','His foam arm snagged the ribbon as the truck went past.','','pickle'],
 ['me','A match! Mr. Pickles, you’re a genius.','happy'],
 ['Omar','He’s also stuck. A little help?'],
 ['me','One… two… POP!','surprised','pickle','boing'],
 ['Omar','Thanks! Check that bent sign by the back door.']
 ],()=>done(8,'Pickles is free!','The truck carried our ribbons. Where did it go?','ribbon')),'pickle');
 case 8:return puzzle('Follow the paper arrow', [['map','Docks ←'],['box','Freight yard →']],1,'The real sign points left. Pip followed the paper one on top.',()=>speak([
 ['Chicken','The truck is EXACTLY where it might be!','determined'],
 ['Banana','Do you want to turn the map the right way up?','annoyed'],
 ['me','Someone taped a new arrow over “Docks.” Pip turned toward the freight yard!','thinking']
 ],()=>done(9,'A fake sign','Look for Pip’s gold truck with a big star at Harbor Freight.','sign')),'<small>DOCKS ←</small><strong>📦 FREIGHT →</strong>');
 case 9:return puzzle('Which truck belongs to Pip?', [['🚙','Blue with a star'],['truck','Gold with a star'],['🚛','Gold with a moon']],1,'Pip said gold AND a star. Check the truck clue on your board.',()=>speak([
 ['Pip','My truck! I knew I parked it somewhere!'],
 ['me','The ribbons are gone. What’s in all these boxes?','thinking','box']
 ],()=>cargo()),'truck');
 case 10:return speak([['me','Number one has a little map inside!','surprised','duck','duck'],['me','Piece one of three. Now where did the other ducks go?','thinking','map']],()=>done(11,'One piece found','Three calls just came in. Tap Clues to pick one, or follow the first duck!','map'));
 case 11:return [beach,pier,boxes][route]()
 case 12:return assemble([])
 case 13:return radio()
 case 14:return overlook()
 case 40:return board()
 default:return adventure()
 }
}
function use(){
 if(box?.open)return true;
 if(!shown||busy||driving||!near)return false;
 play();return true
}
function local(sp){
 if(!shown||busy||driving||!sp)return;
 const n=sites.findIndex((s,i)=>i<6&&Math.hypot(sp.x-s[1],sp.y-s[2])<35);
 if(n===step&&near)return play();
 page('AROUND TOWN','<h2>'+ (n>=0?['Brooks','The fridge','Rivera','Torres','Maya','The cooler'][n]:'Harbor City')+'</h2><p>'+ (n>=0&&n<step?['Brooks is keeping one eye on lunch.','Still full.','Rivera wiggles all ten toes.','Torres has a spare shirt.','Maya waves from the desk.','The cooler is safe.'][n]:step===40?'You’re free to explore!':'Next up · '+sites[step][0])+'</p>',[['Back',hide],['Clue board',board,'quiet']])
}
function frame(c,car,blocked,reset){
 if(!shown)return;
 clear=reset;driving=car;busy=blocked||H.profiles.isOpen()||!A.isOpen()||H.academy.active()||H.outbreak.active();
 const [title,x,y,place,verb]=sites[step],d=Math.hypot(c.x-x,c.y-y);
 near=(d<=73||step===12||step===13)&&!car&&step<40;
 
 const hidden=busy||box.open||(car&&matchMedia('(max-width:760px),(max-height:490px)').matches);
 if(bar.hidden!==hidden)bar.hidden=hidden;
 if(hidden)return;
 const arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(y-c.y,x-c.x)*4/Math.PI)+8)%8];
 const id=[step,near,car,arrow,fault].join('|');
 if(id!==prev){prev=id;bar.innerHTML='<button data-board aria-label="Clue board">✦<small>Clues</small></button><button data-go><small>'+(fault||(window.mysteryTemporary?'Temporary save':('DAY '+day()+'  •  CASE '+(mission()+1)+'  /  '+place)))+'</small><b>'+title+'</b><em>'+(step===40?'Board':near?verb:car?arrow:arrow+(step<6?' Go':' Ride'))+'</em></button>'}
 return near?verb:null
}
const props={5:'cooler',6:'bread',7:'pickle',8:'sign',9:'truck',10:'duck'};
const cache={};
function draw(g,v,t,c){
 if(pipActive())return;
 if(filming())return grade(g,v,shot);
 if(!shown||opening||H.profiles.isOpen())return;
 if(shot)return drawShot(g);
 if(step>=13){
  g.save();g.fillStyle=step===13?'rgba(205,76,52,.17)':'rgba(255,200,86,.065)';g.fillRect(v.x,v.y,v.w,v.h);g.restore()
 }
 if(step>=15)festival(g,v,t);
 if([12,13,40].includes(step))return;
 const [,x,y]=sites[step],scale=1/Math.max(.6,v.zoom||1);
 if(x<v.x-120||y<v.y-120||x>v.x+v.w+120||y>v.y+v.h+120)return;
 g.save();g.translate(x,y);
 const bob=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.sin(t/270)*3;
 g.strokeStyle='#153039';g.lineWidth=5*scale;g.beginPath();g.ellipse(0,0,20,10,0,0,Math.PI*2);g.stroke();g.strokeStyle='#ffcf46';g.lineWidth=2*scale;g.stroke();
 if(step>=6&&step<14&&step!==7&&step!==8){
  g.save();g.translate(-58,-89);g.strokeStyle='#564127';g.lineWidth=1.7;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(58,22,116,0);g.stroke();
  for(let j=0;j<7;j++){let px=7+j*16,py=44*px/116*(1-px/116);g.fillStyle=['#ee574e','#ffd259','#28c4bc'][j%3];g.beginPath();g.moveTo(px-7,py);g.lineTo(px+7,py);g.lineTo(px,py+15);g.fill()}
  g.restore()
 }
 if(step===8){
  g.fillStyle='#332939';g.fillRect(-2,-39,4,39);g.save();g.translate(0,-29);g.rotate(-.15);
  g.fillStyle='#144658';g.fillRect(-21,-10,42,20);g.fillStyle='#ffecaa';g.fillRect(-18,-8,36,16);
  g.font='bold 16px sans-serif';g.fillStyle='#aa3521';g.textAlign='center';g.fillText('→',0,5);g.restore()
 }
 if(step===9){
  const truck=cache.truck||(cache.truck=new Image());if(!truck.src)truck.src='assets/industrial-district/detail_truck_gold.png';
  if(truck.naturalWidth){const h=90*truck.naturalHeight/truck.naturalWidth;g.drawImage(truck,-112,-h+8,90,h);g.font='22px sans-serif';g.fillText('⭐',-79,-h*.51)}
 }
 if(step===7){
  const pk=cache.pickle||(cache.pickle=new Image());if(!pk.src)pk.src='assets/mystery/gm_m02_mr_pickles_bow_down_v02.png';
  if(pk.naturalWidth)g.drawImage(pk,-54,-48,32,60)
 }
 if(step===6){const ct=cache.cart||(cache.cart=new Image());if(!ct.src)ct.src='assets/mystery/gm_m02_bread_cart_idle_down_f00.png';if(ct.naturalWidth)g.drawImage(ct,-82,-39,60,45)}
 if(step===11&&route===2){
  g.font='25px sans-serif';g.fillText('📦📦',-88,-10);g.fillText('📦',-75,-34);g.fillText('🧢',-74,-56+bob)
 }
 if(step===10||step===11&&route!==2){const dk=cache.duck||(cache.duck=new Image());if(!dk.src)dk.src='assets/mystery/gm_m03_duck_base_right_f00.png';if(dk.naturalWidth){if(step===11&&route===1)g.drawImage(dk,-105,-58+bob,78,66);else g.drawImage(dk,-60,-22+bob,30,26);
  g.font='bold 13px sans-serif';g.fillStyle='#102537';g.fillText(step===11&&route===1?'2':'1',step===11&&route===1?-70:-46,-5+bob)}}
 const markerScale=step===0?1/Math.max(1,c.zoom):scale;
 g.translate(0,(step===0?-122:-64)+bob);g.scale(markerScale,markerScale);g.fillStyle='#ffce48';g.strokeStyle='#142834';g.lineWidth=3;g.beginPath();g.arc(0,0,16,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#102537';g.textAlign='center';g.textBaseline='middle';g.font='bold 20px sans-serif';g.fillText(icons[props[step]]||'!',0,0);g.restore()
}
// Operation Look at Us! • Acts II and III
let casework={};
function laterSites(){
 return [
 ['Follow the big prints',2645,-746,'North Falls','Look'],
 ['Shine a light',2700,-710,'Falls trail','Focus'],
 ['Unstick the monster',2700,-710,'Falls trail','Help'],
 ['Find the first broadcast',1310,1460,'Community plaza','Listen'],
 ['Find the second cape',4730,3750,'Marina','Look'],
 ['Catch the last echo',4450,1890,'Bakery','Look'],
 ['Match the photo',4450,1890,'Bakery','Solve'],
 ['Walk through the arch',10490,2250,'La Fortaleza','Look'],
 ['Check the north court',10665,2180,'North court','Search'],
 ['Compare the tracks',10680,2300,'South court','Search'],
 ['Find the two shadows',10680,2300,'La Fortaleza','Listen'],
 ['Talk by the bench',10683,2340,'La Fortaleza','Talk'],
 ['Call the first neighbor',10683,2340,'La Fortaleza','Call'],
 ['Call the other neighbor',10683,2340,'La Fortaleza','Call'],
 ['Check the bag',10683,2340,'La Fortaleza','Look'],
 ['Signal Rivera',4640,3750,'Marina crossing','Signal'],
 ['Guide Banana',4760,3750,'Marina walk','Play'],
 ['Park the float',4880,3750,'Marina stage','Guide'],
 ['Pick a cleanup job',4880,3750,'Marina stage','Pick'],
 ...[1,2,3].map(n=>['Help the parade · '+n,4880,3750,'Marina','Help']),
 ['Check in with everyone',4880,3750,'Marina','Call'],
 ['Join the Grand Parade',948,1540,'Community plaza','Join'],
 ['Meet Brooks at the fridge',2190,240,'Precinct 9 · Break room','Look'],
 ['Explore Harbor City',948,1540,'Parade day','Board']
 ]
}
function checkWork(n,w=casework){
 if(!w||typeof w!=='object'||Array.isArray(w))throw Error('Invalid case');
 if(n>=27&&![0,1].includes(w.first)||n>=28&&!w[w.first?'pip':'omar']||
   n>=29&&!(w.pip&&w.omar)||n>=30&&!w.promise||n>=33&&!w.safe||
   n>=34&&![0,1,2].includes(w.job)||n>=37&&!w.cleaned||n>=38&&!w.checked||n>=39&&!w.medal)
  throw Error('Incomplete case');
}
function setErrands(){
 [27,28].forEach((n,i)=>{
  sites[n]=(casework.first||0)!==i?['Return Pip’s ribbons',4450,1890,'Bakery','Help']:['Fix Omar’s signs',5210,1480,'QuickMart','Help']
 });
 const job=casework.job||0;
 for(let i=0;i<3;i++)sites[34+i]=[['Catch the ducks','Fix the bunting','Help Maya'][job]+' · '+(i+1)+'/3',4880,3750,'Marina','Help'];
}
function challenge(f,[,prompt,options,right,help,effect],advance){
 if(!options)return interactiveBeat(f,prompt,advance);
 const offer=miss=>{
  if(shot!==f)return;
  page(f.setup.mark[2],'<h3>'+(miss?'TRY THIS':'YOUR TURN')+'</h3><p aria-live="polite">'+(miss?help:prompt)+'</p>',
   options.map((label,j)=>[label,()=>{
    if(shot!==f)return;
    if(right!=null&&j!==right)return offer(true);
    effect?.(j);advance()
   },'pick']),'take pipScene playBeat')
 };
 offer(false)
}
function adventure(){
 const n=step,w=casework,[,X,Y,place]=sites[n];
 const act=name=>['?',name];
 const Q=(text,choices,answer,tip,act)=>['?',text,choices.split('|'),answer,tip,act];
 const me=(text,mood='thinking')=>['me',text,mood],ch=(t,m='talking')=>['Chicken',t,m],ba=(t,m='talking')=>['Banana',t,m];
 const family=(...lines)=>lines[Object.keys(leads).indexOf(who)];
 const duo=['Chicken','Banana'];
 function take(rows,cast=[],extra={},record=()=>{}){
  const setup={mark:[X-52+(n>=30&&n<=37?80:0),Y-(n===16||n===17?38:n>=30&&n<=37?16:0),place],cast,wait:cast.length?2.35:1.4,...extra};
  ensemble(rows,()=>{
   if(n!==step)return;
   record();setErrands();advance(n+1,()=>{hide();
   if(n===39)return credits();
   const dest=sites[step];
   if(Math.hypot(C.x-dest[1],C.y-dest[2])<=73&&n!==38)return adventure()
   })
  },setup)
 }
 switch(n){
 case 15:return take([
  ['Rivera','Two tiny feet. Two HUGE feet. And… a necktie?'],
  me('The big tracks squish the grass. Let’s follow those.'),
  Q('Which trail made the wide dents?', 'Little dots|Wide ovals',1,'Look for the big flat prints on the right.'),
  ['Rivera','You go first. My toes just voted.']
 ],['Rivera']);
 case 16:return take([
  me('Three spooky shadows. One flashlight. Here goes!'),
  act('leaves'),
  me('Just leaves. That one looks like a tongue.'),
  act('tie'),
  me('A tie! So what’s making that big round shadow?'),
  act('head'),
  me('It’s the mayor! Well, his giant balloon head.','surprised')
 ]);
 case 17:return take([
  ['Rivera','His nose is stuck in a tree. Please tell me he won’t sneeze.'],
  act('cap'),
  ['Rivera','Pfffffffffffft.'],
  me('Was that the balloon?'),
  ['Rivera','Let’s say yes.'],
  me('A notebook marked F. “Step one. Get EVERYONE to look.”'),
  me('Three drawings. A bell, a gull and a bun. Hey, what’s that sound?'),
  ['Loudspeaker','BONG! People of Harbor City! I am the Feathered Phan— Is this thing on?'],
  me('The plaza bell! Let’s go.')
 ],['Rivera'],{holds:{2:1.5}});
 case 18:case 19:case 20:{
  const j=n-18;
  return take([
   ['City speakers',['BONG! I have taken your parade! Please hold for my evil laugh.','SKRAAAWK! Mr. B, that bird stole my sandwich!','DING-DING! This is the Feathered Phantom. Fear my mighty… muffin?'][j]],
   Q('Match the sound to a place.', 'Marina|Bakery|Plaza', [2,0,1][j],['The plaza bell goes BONG.','The gulls live by the boats.','The bakery door goes DING-DING.'][j]),
   me('There! A red cape. Where did it go?'),
  act('cape'),
   ['City speakers',['Mr. B! You’re holding the microphone upside down!','My mustache! Nobody step on it!','Oops. That was my secret photo. Please don’t look.'][j]],
   me([family('That evil laugh needs a nap.','He sounds nervous.','Is the gull in charge?','I hear waves.','I name him Captain Feedback.')+' Next stop, the marina.','A stick-on mustache! I hear the bakery chime next.','A photo of a stone wall. Let’s turn it around.'][j])
  ],[],{mark:[[1274,1460],[4660,3754],[4465,1918]][j].concat(place)})
 }
 case 21:return take([
  me('A stone gate. A path. The ocean on the right.'),
  act('photo'),
  Q('Which place has a fort on the east coast?', 'North Falls|La Fortaleza|QuickMart',1,'Fortaleza means fort. Find the stone arch.'),
  me('La Fortaleza! Park outside. We can walk through the gate.')
 ],[],{mark:[4465,1918,place]});
 case 22:return take([
  me('Two trails go in. One has feathers. One has little wheels.'),
  ['Behind the gate','Did you use ALL the tape?'],
  ['Another whisper','No. There’s a bit stuck to my face.'],
  me('I’ll check the north courtyard.')
 ],[],{mark:[10472,2250,place]});
 case 23:return take([
  me('A red cape, a map and a drawing of a medal.'),
  act('coat'),
  act('map'),
  me('The map ends in the south court. So do those tracks.')
 ]);
 case 24:return take([
  me('That night by the docks… I know what happened!'),
  Q('What rolled away first?', 'A duck|A wheel|The head',2,'Remember the giant face rolling down the hill.'),
  Q('Which way did the two shadows run?', 'After it|Wrong way',1,'The head went right. The shadows went left.'),
  Q('What spun round and round?', 'Trash lid|The moon',0,'It flew off a trash can.'),
  ['Behind the wall','Quick! Put on your mustache!'],
  me('Those voices!','surprised')
 ]);
 case 25:return take([
  me('Chicken?'),
  ch('Yes?'),
  ba('You were supposed to say no.','annoyed'),
  ch('No?'),
  me('And Mr. B is…'),
  ba('Banana. His mustache is upside down. Mine is still in the car.'),
  me('The signs. The ribbons. The ducks. You did all that?'),
  ch('We made a plan. Operation Look at Us.'),
  ba('We’d hide the parade. Then we’d save it and win the Hero Award.'),
  me('And the F notebook?'),
  ba('I wrote it. He kept forgetting step one.'),
  ch('Step two was to remember step one.'),
  me('But why?')
 ],duo,{holds:{2:1}});
 case 26:return take([
  ba('Last year they picked me to hold a place in line.'),
  ch('I saved him a seat on the float. They said it was full.'),
  ba('That flowerpot got to ride twice. We just wanted to be picked for something.'),
  ch('Anything.'),
  me(family('I’d have saved you two seats.','I know how it feels to be left out.','Even the back seat would be nice, huh?','You kept that ticket all year?','You can sit by me. Nothing fancy. Just us.'),'happy'),
  me('But Pip thought he lost his truck. Omar had to close his shop.'),
  ba('Saying sorry won’t put the signs back. We will.'),
  Q('Who should we help first?', 'Omar|Pip',null,'',j=>w.first=j)
 ],duo,{holds:{4:1.9}});
 case 27:case 28:{
  const pip=(n===27?0:1)!==w.first;
  return pip?take([
   ch('Pip, we took your ribbons. We scared you. I’m sorry.'),
   ba('I’m sorry, too. Every last roll goes back.'),
   ['Pip','Even the one you’re wearing as a belt?'],
   ch('Especially that one.'),
  act('return'),
   ['Pip','All here! Thank you. Here, have a bun. One EACH.']
  ],duo,{pip:true,mark:[4468,1942,place]},()=>w.pip=true):take([
   ba('Omar, we put up fake signs. We’re sorry.'),
   ch('I’m sorry I got Mr. Pickles stuck. I’ll fix his bow, too.'),
   ['Omar','The docks are to the left. Can you put that back?'],
  act('turn'),
   ['Omar','Perfect. My customers are back! Mr. Pickles says thanks.'],
   ba('He talks?'),
   ['Omar','Only to me.']
  ],[...duo,'Omar'],{mark:[5208,1507,place],shop:true},()=>w.omar=true)
 }
 case 29:return take([
  ba('Last job. Tomorrow we’ll clean up after everyone. We promise.'),
  ch('I packed these heavy blocks to hold our fake signs up.'),
  me('Those blocks belong under the float’s wheels!'),
  ch('The float’s at the top of the ramp by the docks. What’s keeping it still?'),
  ['Next morning · Dock radio','Morning, team! Is the giant duck supposed to be rolling down the dock?'],
  ba('No. No, it is not.')
 ],duo,{holds:{2:1,4:1.2}},()=>w.promise=true);
 case 30:return take([
  ['Rivera','I’ve got the crossing. Keep the duck here until everyone is clear.'],
  Q('Which signal means wait?', 'Green GO|Red STOP',1,'Red means stop. Let Rivera check the path.'),
  ['Rivera','Everyone is safely behind me. The path is clear!'],
  Q('Send the float to the next stop.', 'Green GO|Red STOP',0,'Rivera says it’s clear. Green means go.'),
  ['Rivera','One duck coming through!']
 ],['Rivera'],{holds:{4:1.65}});
 case 31:return take([
  ba('I can guide it! Play my little marching song.'),
  ch('But the crowd is over there!'),
  ba('Go on. I’ll be okay.'),
  ch('Nope. Last time you got left out. This time I’m staying with you.'),
  act('first-note'),
  act('second-note'),
  act('last-note'),
  ba('You remembered my song.')
 ],duo,{holds:{7:1.6}});
 case 32:return take([
  me('The pier is too narrow. The stage is wide open.'),
  Q('Which way should Chicken guide it?', 'Pier|Stage',1,'We need a wide landing. Try the stage.'),
  ch('I’ve got the blocks! Where do they go?'),
  act('chock'),
  ba('It stopped. We did it!'),
  ch('Did you hear that? They’re cheering for US!'),
  ba('I heard. We still have a promise to keep.')
 ],duo,{holds:{4:1.7}},()=>w.safe=true);
 case 33:return take([
  ch('We’re on cleanup duty. You pick.'),
  Q('What shall we do together?', 'Gather ducks|Fix flags|Help Maya',null,'',j=>w.job=j)
 ],duo);
 case 34:case 35:case 36:{
  const j=n-34;
  return take([act(['ducks','bunting','sort'][w.job]),
   [ch('One down. Two to go!'),ba('Hey, we make a good team.'),ch('All done! Can we check on everybody?')][j]
  ],duo,{},()=>{if(j===2)w.cleaned=true})
 }
 case 37:return take([
  ['Omar · radio','Signs still pointing left. Customers still finding my shop!'],
  ['Pip · radio','Ribbons counted. Buns counted. One bun missing.'],
  ch('You said I could have one.'),
  ['Pip · radio','Right! All good here.'],
  ['Maya · radio',['Sol has all three ducks.','Every flag is back up.','Everything is sorted.'][w.job]+' Promise kept. Meet us at the plaza!']
 ],duo,{},()=>w.checked=true);
 case 38:return take([
  ['Brooks',leads[who]+', you solved the mystery. And you made sure nobody got left behind.'],
  ['Brooks','This Hero Award is yours!'],
  me('There’s room up here for two more.'),
  ['Brooks','Chicken and Banana, thank you for fixing what you broke. Want a ride?'],
  ba('You mean… you picked us?'),
  ch('I saved you a seat.'),
  ba('I saved you one, too.'),
  me('Then who’s driving?'),
  ['Brooks','Relax. It’s parked. I checked the blocks. Twice.'],
  Q('Ready for the parade?', 'All aboard!',0,''),
  ['Maya · radio','The route is clear. Let the parade begin!'],
  ba('Look, Chicken. They’re waving at us.'),
  ch('I know. For once I don’t know what to say.'),
  ch('HI EVERYBODY!'),
  ['Brooks','After the parade, meet me at the precinct fridge. I’ve got lunch!']
 ],[...duo,'Brooks'],{mark:[898,1540,place],holds:{2:1,6:1,10:5.4,11:.55,13:.45,14:1.2}},()=>w.medal=true);
 case 39:return take([
  ['Brooks','My sandwich!'],
  ch('This one? I bought it. Here’s my receipt.'),
  ba('Did you buy the whole bakery?'),
  ch('Yours is on the top shelf.'),
  ['Brooks','Oh. Then where’s my lunch bag?'],
  ch('I’ll get—'),
  ch('Wait. Can I help?'),
  ['Brooks','Absolutely. Here’s your net.'],
  ['Duck','SQUEAK!','','','duck']
 ],[...duo,'Brooks'],{mark:[2086,252,place],holds:{2:1.1,5:1,6:1,8:1}});
 }
}
function credits(){
 page('THE GREAT HARBOR CITY MYSTERY','<h2>Operation Look at Us!</h2><p>Hero of Harbor City · '+leads[who]+'</p><p>With Chicken, Banana and one very well-dressed duck.</p><p>Made for Jay’s family by Jay, Taco, Loko and Codex.</p>',[['Explore the island',hide],['Clue board',board,'quiet']],'prize')
}

// Camera and cast coordinates exist only for the duration of a take.
// [horizontal focus, vertical focus, width] in world units. Choices use the full stage.
function storyFrame(n,i){
 if(n===16&&i===6)return [59,-45,182];
 if(n===17&&i===2)return [79,-43,195];
 if(n===17&&i===5)return [50,-29,207];
 if(n>=18&&n<=20&&i===4)return [[69,79,39][n-18],-29,192];
 if(n===22&&i===1)return [69,-35,186];
 if(n===25&&i>=1&&i<=5)return [73,-43,182];
 if(n===25&&i===8)return [72,-42,206];
 if(n===26&&i<=3)return [64,-39,201];
 if(n===29&&i===2)return [48,-16,191];
 if(n===31&&i===3)return [60,-30,232];
 if(n===38&&i===1)return [6,-24,246];
 if(n===39&&i===2)return [45,-11,230];
 if(n===39&&i===6)return [27,-26,222];
 if(n===39&&i===8)return [42,0,226];
}
function lens(w,h,f,t){
 if(parading(f))return paradeLens(w,h,f,t);
 const {scene:n,i,id,setup:o,x,y,reduced:r}=f;
 if(o.shop&&rooms.has('store'))rooms.get('store').roof=0;
 const parade=n>=30&&n<=38,group=o.cast.length>=2,wide=parade||o.pip||o.shop;
 const base=n===38?355:o.pip?248:wide?286:group||n===17?242:218;
 const free=h-Math.min(h*.46,h<470?130:w<560?224:194);
 const focus=storyFrame(n,i);
 const spanW=focus&&id!=='?'?focus[2]:base;
 const prior=f.from?.[2]??base+(n===22?105:54);
 const width=prior+(spanW-prior)*span(t,0,i?.82:1.62);
 const zoom=C.zoom=Math.min(695/width,w/width,free/(wide?198:159));
 const actors=f.actors=[];
 let aim=0;
 const entrance=i||r?1:approach(t/2.04);
 const distance=Math.max(228,w/(2*zoom)+155);
 o.cast.forEach((name,j)=>{
  const rear=j===2;
  const u=rear?(o.shop?88:n===39?-45:-32):n===17?132:o.pip?43:o.shop?(j?85:43):j?104:55;
  const v=rear?(o.shop?-53:n===39?3:-56):o.pip?(j?-53:0):parade?-13:j?-13:0;
  const arrived=rear||o.shop||n===26||n===31||n===32||n>=33&&n<=37||n===39;
  const k=arrived?1:entrance;
  const hop=!r&&name===id&&[25,29,30,38].includes(n)?Math.sin(Math.PI*span(t,i?0:1.82,i?.5:2.32))*7:0;
  let a=u+(1-k)*(distance+j*38);
  if(n===31&&i>=4)a+=30*(f.guide||0);

  
  const b=v-hop-(k<1?Math.abs(Math.sin(34*k))*2:0);
  actors.push({name,x:x+a,y:y+b,moving:k<1,distance:k*distance});
  if(id===name)aim=u
 });
 if(n===38){
  for(const [name,a,b] of [['Rivera',-55,50],['Maya',145,-18],['Torres',149,48]]){
   actors.push({name,x:x+a,y:y+b+(r||i<2?0:Math.sin(t*5+a)*2),moving:false,distance:0})
  }
 }
 const center=o.pip?4:n===17?68:wide?46:group?50:47;
 if(id==='Pip')aim=0;
 const hit=id==='?'||!['Brooks','Rivera','Omar','Pip','me','Chicken','Banana'].includes(id);
 let target=[center+(hit?0:(aim-center)*.23),parade?-11:n===16||n===17?-50:-32];
 if(n===24&&i>0&&i<4)target=[54,-59];
 if(n===38&&i>=6)target=[54,-25];
 if(focus&&id!=='?')target=focus.slice(0,2);
 const start=f.from||[center+(n===22?85:34),target[1]-36];
 f.focus=target.map((v,j)=>start[j]+(v-start[j])*span(t,0,i?.7:1.56));
 f.focus[2]=width;
 C.camX=x+f.focus[0]-w/(2*zoom);C.camY=y+f.focus[1]-free/(2*zoom);
 C.dir=id==='Brooks'?'left':'right';
 f.clock=t;projectActions(f,w,h);return true
}
// Temporary street cast. Coordinates are feet/deck anchors on Harbor Avenue.
const paradeRoles='office_worker musician tourist vendor barista gardener beachgoer coach mechanic resident elder shopper'.split(' ');
const paradeCitizen=j=>storyArt('parade'+j,'civilian-corrected/atlases/'+paradeRoles[j]+'_walk.png');
// Taco V01. Destination rectangles relative to wheel contact, including transparent margins.
const paradeMounts={
 officer_balloon: [-68.0, -137.0, 94, 101],
 brass_lighthouse: [25.5, -122.0, 39, 86],
 palm_cluster: [-61.5, -114.0, 57, 80],
 navy_chassis: [-108.0, -44.0, 216, 44],
 tropical_chassis: [-92.0, -45.0, 184, 45],
 congas: [-18.0, -63.0, 36, 30]
};
const paradePart=name=>storyArt('parade_'+name,'mystery/gm_m09_parade_'+name+'.png');
const paradePrewarm=new Map();
function prewarmParade(path){
 if(!paradePrewarm.has(path)){const a=new Image();a.src='assets/'+path;paradePrewarm.set(path,a)}
 return paradePrewarm.get(path)
}
function preloadParade(){
 // Speakers, portraits, Pip and crowd start ahead of the six float layers:
 // six held float requests must not delay the artwork the dialogue needs first.
 storyArt('chickenWalk','chicken-npc/sprites/atlas/chicken_walk_4x4.png');
 storyArt('bananaWalk','banana-npc/sprites/atlas/banana_walk_4x4.png');
 prewarmParade('chicken-npc/portraits/chicken_talking.png');
 prewarmParade('banana-npc/portraits/banana_talking.png');
 prewarmParade('mystery/gm_m01_brooks_portrait_deadpan.png');
 prewarmParade('family-dialogue/'+who+'/'+who+'_happy.png');
 storyArt('pipAtlas','mystery/pip-world-atlas.png');
 paradeRoles.forEach((_,j)=>paradeCitizen(j));
 Object.keys(paradeMounts).forEach(paradePart)
}
function paradeImageReady(im){
 return new Promise(res=>{
  if(!im)return res(false);
  if(im.complete&&im.naturalWidth>0){if(im.decode)im.decode().then(()=>res(true),()=>res(true));else res(true);return}
  const ok=()=>{cleanup();res(true)},bad=()=>{cleanup();res(false)};
  const cleanup=()=>{im.removeEventListener('load',ok);im.removeEventListener('error',bad)};
  im.addEventListener('load',ok);im.addEventListener('error',bad);
  if(im.decode)im.decode().then(ok,bad)
 })
}
function paradeReadiness(f){
 const imgs=[storyArt('chickenWalk','chicken-npc/sprites/atlas/chicken_walk_4x4.png'),
  storyArt('bananaWalk','banana-npc/sprites/atlas/banana_walk_4x4.png'),
  storyArt('pipAtlas','mystery/pip-world-atlas.png'),
  ...paradeRoles.map((_,j)=>paradeCitizen(j)),
  ...Object.keys(paradeMounts).map(paradePart),
  ...paradePrewarm.values()];
 const check=()=>Promise.all(imgs.map(paradeImageReady));
 // Resolve only when every required image is usable. A failed image is
 // retried on its own (fresh cache-busted load of that one file) while the
 // gate keeps holding the plaza view; pending images are left to arrive.
 return check().then(async results=>{
  let failed=imgs.filter((_,j)=>!results[j]),attempt=0;
  while(failed.length){
   if(shot!==f)return false;
   attempt++;
   await new Promise(r=>setTimeout(r,Math.min(1000*attempt,5000)));
   if(shot!==f)return false;
   for(const im of failed)im.src=im.src.split('?')[0]+'?paradeRetry='+attempt+'-'+Date.now();
   const again=await check();
   failed=imgs.filter((_,j)=>!again[j])
  }
  return true
 })
}
function parading(f){return f.scene===38&&f.i>=10&&f.i<=13}
function paradeLens(w,h,f,t){
 const p=f.procession??={seconds:0,last:0,index:10};
 if(f.i!==p.index){p.index=f.i;p.last=0}
 if(!f.reduced)p.seconds+=Math.max(0,t-p.last);
 p.last=t;
 const a=p.seconds, sweep=f.reduced?1:span(a,.45,5.2);
 const close=f.reduced?0:span(a,5.5,9);
 p.distance=f.reduced?190:300*(1-Math.exp(-a/6));
 p.x=865+p.distance;
 const free=h-Math.min(h*.46,h<470?130:w<560?224:194);
 const tight=w/free<1;
 const z=C.zoom=Math.min(w/(tight?332-126*close:695-351*close),free/(650-267*sweep-137*close),2.6);
 const pan=tight?-135+285*span(a,.7,3.35)-150*span(a,3.35,5.3):47*(1-sweep);
 C.camX=p.x+(f.reduced?0:pan)-w/(2*z);
 C.camY=1490+237*sweep+15*close-free/(2*z);
 C.dir='down';
 f.actors=['Chicken','Banana'].map((name,j)=>({name,x:p.x+(j?16:-46),y:1784-(f.reduced||name!==f.id?0:7*Math.sin(Math.PI*span(t,0,.5))),moving:false,distance:0}));
 return true
}
function paradeEntries(entries,drawOfficer,time,f){
 const {x,seconds:t,distance}=f.procession, motion=!f.reduced;
 // Suppress passing cars in this camera shot only.
 for(let j=entries.length-1;j>=0;j--){
  const c=entries[j].trafficCar;
  if(c&&c.y>1660&&c.y<1900)entries.splice(j,1)
 }
 function layer(y,x0,y0,draw){
  entries.push({y,openingItem:{draw:g=>{
   g.save();g.translate(x0,y0);g.imageSmoothingEnabled=false;
   draw(g);g.restore()
  }}})
 }
 const ink='#101935',blue='#153e79',gold='#ffbd25',light='#fff29d',white='#fff9ec',red='#e33648';
 function box(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function oval(g,c,x,y,w,h,b=0){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();
  if(b){g.strokeStyle=ink;g.lineWidth=b;g.stroke()}
 }
 function poly(g,c,...v){
  g.fillStyle=c;g.beginPath();for(let k=0;k<v.length;k+=2)g.lineTo(v[k],v[k+1]);g.closePath();g.fill()
 }
 function star(g,x,y,r,c=gold){
  g.fillStyle=c;g.beginPath();
  for(let j=0;j<10;j++){let a=j*Math.PI/5,b=j%2?r*.48:r;g.lineTo(x+b*Math.sin(a),y-b*Math.cos(a))}g.fill()
 }
 function citizen(g,j,u,v,row=0,scale=.35,frame=0){
  const im=paradeCitizen(j%paradeRoles.length);
  if(im.naturalWidth)g.drawImage(im,frame*128,row*160,128,160,u-64*scale,v-150*scale,128*scale,160*scale)
 }
 function flag(g,u,v){
  box(g,ink,u-1,v-53,3,54);oval(g,gold,u,v-54,3,3,1);
  const d=motion?Math.sin(t*5+u)*3:0;
  for(let i=0;i<5;i++){
   const y=v-51+i*4;poly(g,i%2?white:red,u,y,u+30,y+d+4,u+30,y+d+8,u,y+4)
  }
  poly(g,'#1355c3',u,v-51,u+16,v-39,u,v-31);star(g,u+6,v-40,4,white)
 }
 for(let k=0;k<2;k++){
  const y=k?1895:1708;
  layer(y,0,y,g=>{
   for(let j=0;j<46;j++){
    const u=294+31*j+(j*13%7);
    if(u>=C.camX-45&&u<=C.camX+g.canvas.width/C.zoom+45){
     oval(g,'#21163666',u,0,13,4);
     const jump=motion?Math.max(0,Math.sin(t*4+j*5)-.4)*8:0;
     citizen(g,(7*j+k+Math.floor(j/4))%12,u,-jump,k?3:0,.32+j%3*.017);
     if(j%8===1)flag(g,u+10,-12)
    }
   }
   for(let u=281;u<1720;u+=80){
    box(g,ink,u,-17,80,3);box(g,ink,u,-1,80,3);
    for(let i=0;i<80;i+=5){box(g,'#50546b',u+i,-15,2,15);box(g,'#e7e1ce',u+i,-15,1,15)}
    box(g,white,u,-17,80,1);
    for(const [c,r]of [[red,18],[white,14],[blue,10]]){
     g.fillStyle=c;g.beginPath();g.arc(u+40,-16,r,0,Math.PI);g.fill()
    }
    star(g,u+40,-11,4,white)
   }
  })
 }
 function part(g,name){
  const img=paradePart(name);
  if(img.naturalWidth)g.drawImage(img,...paradeMounts[name])
 }
 // Separate foreground rail intersects the riders' feet, leaving the wave crest clear.
 function rail(g,left,right){
  for(let u=left;u<=right;u+=9){
   box(g,ink,u-1,-41,3,7);box(g,gold,u,-41,1,7)
  }
  box(g,ink,left-1,-42,right-left+3,3);box(g,light,left,-41,right-left+1,1);
  for(const u of [left,right])oval(g,gold,u,-42,2,2,1)
 }
 const second=x-168;
 for(const [u,r]of [[x,71],[second,63]])layer(1740,u,1818,g=>oval(g,'#0d102780',0,-2,r+3,10));
 layer(1770,x,1818,g=>{
  part(g,'navy_chassis');part(g,'officer_balloon');part(g,'brass_lighthouse')
 });
 layer(1818,x,1818,g=>rail(g,-59,31));
 layer(1770,second,1818,g=>{
  part(g,'tropical_chassis');part(g,'palm_cluster');
  const pip=storyArt('pipAtlas','mystery/pip-world-atlas.png');
  if(pip.naturalWidth)g.drawImage(pip,...pipFrames.idle_s,-27-128*pipUnit,-34-258*pipUnit,256*pipUnit,280*pipUnit);
  citizen(g,1,0,-34+(motion?2*Math.sin(t*7):0),0,.4)
 });
 layer(1784,0,0,()=>drawOfficer({x:second+32,y:1784,color:'#2b467a'},true,time));
 layer(1818,second,1818,g=>{
  part(g,'congas');rail(g,19,46)
 });
 for(let row=0;row<2;row++)layer(1767+row*51,x+94+row*15,1767+row*51,g=>{
  for(let j=0;j<6;j++){
   const u=36*j;
   oval(g,'#19152f73',u,1,13,4);
   citizen(g,row?1:0,u,0,2,.35,Math.floor(distance/6+j)%4);
   if(j===5||j===2&&!row)flag(g,u+9,-22);
   else if(j<2){
    box(g,red,u+1,-21,18,14);box(g,gold,u,-9,20,3);oval(g,white,u+10,-21,10,4,1)
   }else{
    box(g,gold,u+9,-25,15,3);poly(g,gold,u+17,-24,u+26,-32,u+26,-16);oval(g,'#af5418',u+26,-24,2,8)
   }
  }
 });

 layer(1830,x,1800,g=>{
  for(let j=1;j<=108;j++){
   let u=j*137%860-430,v=(j*83+t*39)%295-265;
   if(Math.abs(u)<99&&v>-130)continue;
   box(g,[light,red,'#51ebdb',white][j%4],u,v,2+j%3,4)
  }
 })
}

function pennants(g,x,y,count,gap,missing=-1){
 g.save();g.translate(x,y);g.strokeStyle='#533336';g.lineWidth=1.4;g.beginPath();g.moveTo(0,0);
 const colors=['#f9be32','#27c9e2','#fa5670'];
 for(let j=0;j<=count;j++)g.lineTo(j*gap,Math.sin(j*Math.PI/count)*9);
 g.stroke();
 for(let j=0;j<count;j++){
  if(j===missing)continue;
  g.fillStyle=colors[j%3];const u=j*gap,v=Math.sin((j+.5)*Math.PI/count)*9;
  g.beginPath();g.moveTo(u,v);g.lineTo(u+gap*.45,v+gap*.9);g.lineTo(u+gap*.9,v);g.fill()
 }
 g.restore()
}
function festival(g,v,t){
 if(step<18)return;
 const places=step<30?[[1310,1460],[4730,3750],[4450,1890]]:[[948,1540],[4730,3750],[4880,3750],[4450,1890],[2610,-740],[5210,1480]];
 for(const [x,y] of places){
  if(x<v.x-100||y<v.y-100||x>v.x+v.w+100||y>v.y+v.h+100)continue;
  g.save();g.translate(x,y);
  if(step>=30)pennants(g,-83,-106,9,18);
  else{g.fillStyle='#fbe9ad';g.fillRect(40,-18,28,20);g.fillStyle='#922038';g.font='bold 17px sans-serif';g.fillText('➜',45,-3)}
  g.restore()
 }
}
function propsLate(f,{push,image,item,duck,carton,bob}){
 const {scene:n,i,clock:t,reduced:r,setup:o,x,y}=f;
 const u=span(t,.06,1.4);
 const text=(label,a,b,size=14)=>push(a,b,g=>{
  g.font='900 '+size+'px sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#153140';g.strokeText(label,0,0);g.fillStyle='#fff3ac';g.fillText(label,0,0)
 });
 function arch(a,b,late=0){
  push(a,b,g=>{
   if(clueArt[0].naturalWidth){g.imageSmoothingEnabled=false;g.drawImage(clueArt[0],-40,-59,80,59);return}
   g.fillStyle='#362332';g.fillRect(-40,-59,80,59);g.fillStyle='#ffeab7';g.fillRect(-38,-57,76,54);
   g.fillStyle='#61cadc';g.fillRect(-34,-53,68,44);g.fillStyle='#699443';g.fillRect(-34,-33,51,24);
   for(let j=0;j<5;j++)for(let k=0;k<5;k++)if(j<2||k===0||k===4){
    g.fillStyle=['#b9613d','#df9861'][(j+k)%2];g.fillRect(-28+k*8,-46+j*7,8,7);g.strokeStyle='#7e4630';g.strokeRect(-28+k*8,-46+j*7,8,7)
   }
   g.fillStyle='#d1a766';g.fillRect(-20,-11,24,3)
  },late)
 }
 function cape(a,b){
  push(a,b,g=>{g.fillStyle='#83193b';g.beginPath();g.moveTo(-6,-43);g.lineTo(6,-43);g.lineTo(22+bob,0);g.lineTo(-14,0);g.fill();g.fillStyle='#fc4052';g.fillRect(-6,-42,11,40);g.fillStyle='#ffcd45';g.fillRect(-5,-40,9,5)})
 }
 function whiskers(a,b){
  push(a,b,g=>{g.fillStyle='#311927';for(const side of [-1,1]){g.beginPath();g.ellipse(side*6,0,7,3,side*.38,0,7);g.fill()}})
 }
 if(n===15||n===22){
  for(let j=0;j<5;j++)push(27+j*13,27-j*8,g=>{
   g.fillStyle='#422832be';g.beginPath();g.ellipse(0,0,8,4,-.5,0,7);g.fill();g.fillRect(-31,-8,4,4)
  })
 }
 if(n===16||n===17){
  const flat=n===17&&i>=2?(i===2?u:1):0;
  const light=n===17||i===6||f.lit===1;
  push(71,-3,g=>{
   g.save();g.translate(0,bob);
   g.lineWidth=1.6;g.strokeStyle='#583524';g.beginPath();g.moveTo(0,-17+flat*10);g.quadraticCurveTo(18,1,-3,8);g.stroke();
   g.fillStyle='#14273350';g.beginPath();g.ellipse(0,7,25,5,0,0,Math.PI*2);g.fill();
   if(!light){g.fillStyle='#fff4b35e';g.beginPath();g.moveTo(-65,-23);g.lineTo(-5,-92);g.lineTo(25,0);g.fill()}
   g.fillStyle='#182b3f';g.beginPath();g.arc(0,-49,32,0,Math.PI*2);if(!light)g.fill();
   if(light&&artRoll[2].naturalWidth)g.drawImage(artRoll[2],-40,-84+flat*64,80,80-flat*64);
   g.restore()
  });
  
  push(112,-10,g=>{g.fillStyle=i<4&&n===16?'#182b3f':'#f44652';g.translate(0,-63);g.rotate(-.17+bob*.038);g.fillRect(-2,0,13,9);g.beginPath();g.moveTo(3,9);g.lineTo(-1,48);g.lineTo(5,55);g.lineTo(11,48);g.lineTo(7,9);g.fill()});
  if(flat)text('Pfffft!',70,-47+bob);
  if(n===17&&i>=5){item('📕',36,3,26);text('F',36,-5,12)}
 }
 if(n>=18&&n<=20){
  const a=[75,119,31][n-18];
  cape(a,-9-(i>=4?16:0));
  for(const j of [31,75,119])carton(j,5);
  if(i>=4){item('🎤',a,-55,18,Math.PI);if(n===19)whiskers(36+(i===4?76*(1-u):0),20-(i===4?69*(1-u):0));if(n===20)arch(71,31)}
 }
 if(n===21)arch(i===1?39:37,i===1?51:-17,i===1?600:0);
 if(n===23){cape(55,2);image(f.paper,98,-2,39,34);item('🏅',36,13)}
 if(n===24){
  if(i>=1&&i<=3){
   push(0,-1,g=>{g.fillStyle='#07193880';g.fillRect(-600,-600,1200,1200)});
   const k=i===1?u:1;
   image(artRoll[2],22+89*k,-28,67,67,k*4);
   if(i>=2)for(let j=0;j<2;j++)image(artRoll[j],80-j*35-(i===2?u:1)*78,-65,57,42);
   if(i===3)image(artRoll[3],50,-24,45,22,7*u)
  }else for(let j=0;j<6;j++)for(let side of [0,20])push(j*16+22,side-6,g=>{g.fillStyle='#51302ab0';g.fillRect(0,0,11,4)})
 }
 if(n===25){
  const a=f.actors[0],im=storyArt('chickenWalk','chicken-npc/sprites/atlas/chicken_walk_4x4.png');
  if(a&&im.complete&&im.naturalWidth){
   const row=a.x<x||i===2||i===3?2:1,frame=a.moving?Math.floor(a.distance/5.1)%4:0;
   push(a.x-x,a.y-y,g=>{g.save();g.imageSmoothingEnabled=false;g.fillStyle='rgba(9,28,40,.26)';g.beginPath();g.ellipse(0,2,13,4,0,0,7);g.fill();g.drawImage(im,frame*112,row*120,112,120,-42,-82.5,84,90);g.restore()});
   if(i<6)push(a.x-x,a.y-y+1,g=>{g.fillStyle='#371c19';for(const d of [-1,1]){g.beginPath();g.ellipse((row===2?10:-10)+5*d,-29,6,2.8,-d*.42,0,7);g.fill()}})
  }
 }
 if(n===26){
  push(56,-32,g=>{for(let b of [-11,9]){g.fillStyle='#52332d';g.fillRect(b*3,-19,5,20)}for(let b=0;b<3;b++){g.fillStyle='#8d4729';g.fillRect(-44,-34+b*9,88,8);g.fillStyle='#e4a85a';g.fillRect(-44,-34+b*9,88,2)}});
 }
 if(o.pip){
  const atlas=storyArt('pipAtlas','mystery/pip-world-atlas.png');
  push(0,-54,g=>{if(atlas.naturalWidth)g.drawImage(atlas,...pipFrames.idle_e,-128*pipUnit,-258*pipUnit,256*pipUnit,280*pipUnit)});
  image(storyArt('cart','mystery/gm_m02_bread_cart_idle_down_f00.png'),-85,-37,60,45);
  item('🎀',i>=5?-85:33,i>=5?-68:18)
 }
 if(o.shop){image(f.pickles,75,41,28,50);text(i<4&&!f.flipped?'➜':'⬅',25,24,23)}
 if(n===29&&i>=4){text('DAY 3',48,-83,18)}
 if(n===29){
  item('🎒',29,16,23);
  if(i>=2)for(let j=0;j<2;j++)push(51+24*j,21-(i===2?1-u:0)*42,g=>{
   g.fillStyle='#603417';g.fillRect(-9,-12,18,12);g.fillStyle='#e9a247';g.fillRect(-7,-10,14,7)
  })
 }
 if(n>=30&&n<=38){
  push(0,-95,g=>pennants(g,-91,n===38?-43:-23,15,19,n>=34&&n<=36&&casework.job===1&&i===0?[5,6,7][n-34]:-1));
  const leg=n===30?4:n===31?7:n===32?4:99;
  const startProgress=f.guide||0;const k=i<leg?startProgress:i>leg?1:startProgress+(1-startProgress)*u;
  let a=n===38?76:n<=32?-35+120*k:145;
  if(n<=33||n===38&&i>=6&&i<10){
   push(a,n===38?55:52,g=>{
    g.fillStyle='#0b1d305c';g.beginPath();g.ellipse(0,0,66,7,0,0,7);g.fill();
    for(let b of [-35,35]){
     g.save();g.translate(b,-9);g.rotate(k*6);g.fillStyle='#102436';g.beginPath();g.arc(0,0,11,0,7);g.fill();g.fillStyle='#fcbd34';g.fillRect(-7,-2,14,4);g.fillRect(-2,-7,4,14);g.restore()
    }
    g.fillStyle='#142433';g.fillRect(-57,-39,114,29);g.fillStyle='#088796';g.fillRect(-55,-37,110,24);g.fillStyle='#ffb637';g.fillRect(-55,-37,110,5);
    pennants(g,-51,-34,8,13);
    if(f.duck.naturalWidth){

     g.drawImage(f.duck,-27,-83+bob,54,46)
    }
    if(n===32&&i>=4||n===33||n===38&&i>=7&&i<10){g.fillStyle='#a95223';g.fillRect(-57,-9,13,10);g.fillRect(44,-9,13,10)}
   })
  }
  if(n===30)text(i<2?'STOP':'GO',100,-28);
  if(n===31&&i>=4&&i<=6){
   for(let j=0;j<3;j++)push(29+26*j,-74,g=>{
    g.fillStyle=j===1?'#3ab0fa':'#ffd44e';g.fillRect(-11,-18,22,22);
    g.fillStyle='#112439';g.font='bold 16px sans-serif';g.fillText(j<i-4?'✓':'♫',-7,0)
   })
  }
  if(n>=34&&n<=36){
   if(casework.job===0)[2,1,3].forEach((v,j)=>{if(v>=n-33+(i?1:0))duck(13+j*37,44,32,v)});
   if(casework.job===2&&!i)item(['📰','🍌','🍾'][n-34],49,39,27)
  }
  if(n===38){
   if(i>=1)item('🏅',-6,-10,18);
   if(i>=2)push(0,115,g=>{for(let j=0;j<85;j++){g.fillStyle=['#ffce30','#ed497a','#35e7cc'][j%3];g.fillRect((j*89)%320-115,((j*23+(r?0:t*37))%219)-254,3,5)}})
  }
 }
 if(n===39){
  if(i>=1){item('🥪',38,-15,16);push(42,54,g=>{const h=i===1?65*u:65;g.fillStyle='#fcf2cf';g.fillRect(0,-65,13,h);g.fillStyle='#764849';for(let b=4;b<h;b+=5)g.fillRect(2,b-65,9,1)})}
  if(i>=5){const a=i===5?-82+89*u:i===8?7+89*u:7;duck(a,48,37,1);item('🛍️',a,24+bob,20)}
  if(i>=7)item('🥅',74,21,21)
 }
}

// Targets are projected from the exact world camera used by the scene.
function projectActions(f,w,h){
 if(!f.targets)return;
 for(const q of f.targets){
  const scaleX=innerWidth/w,scaleY=innerHeight/h;
  const x=(f.x+q.x-C.camX)*C.zoom*scaleX,y=(f.y+q.y-C.camY)*C.zoom*scaleY;
  const size=Math.max(43,Math.min(102,q.d*C.zoom*scaleX));
  if(q.el===f.drag)continue;
  const pos=[Math.round(x),Math.round(y),Math.round(size)].join(',');
  if(pos===q.pos)continue;
  q.pos=pos;q.el.style.left=x+'px';q.el.style.top=y+'px';
  q.el.style.width=q.el.style.height=size+'px'
 }
}
function interactiveBeat(f,cue,advance){
 const {scene:n,i,setup:o}=f;
 const target=(x,y,label,d=31)=>({x,y,label,d});
 const row=(xs,y,labels)=>xs.map((x,j)=>target(x,y,labels[j]));

 let spots,correct,task,hint,source=-1;
 if(n===16){
  spots=[target(27,-62,'Spiky shadow'),target(71,-45,'Round shadow',48),target(112,-43,'Thin shadow')];
  correct={leaves:0,tie:2,head:1}[cue];task=['Shine your light on the pointy shadow.','Find the long, wiggly shadow.','Light up the big round shadow.'][{leaves:0,tie:1,head:2}[cue]];
  hint=['Look left for the points.','Look right for the strip.','Try the middle.'][correct===2?1:correct===1?2:0]
 }else if(n===17){
  spots=[target(98,-48,'Air cap'),target(69,-38,'Nose')];correct=0;task='Tap the little gold cap to let the air out.';hint='The cap is by his right ear.'
 }else if(cue==='cape'){
  spots=row([31,75,119],-12,['First crate','Second crate','Last crate']);
  correct=[1,2,0][n-18];task='Find the cape. Tap the crate it’s hiding behind.';hint='Look for the red cloth.'
 }else if(n===23){
  spots=[target(55,-21,'Cape'),target(98,-20,'Map'),target(25,8,'Medal')];correct=cue==='coat'?0:1;
  task=cue==='coat'?'Inspect the clue you saw at all three stops.':'Find the clue that shows the ducks’ route.';hint=cue==='coat'?'Red cloth!':'Find the paper.'
 }else if(o.pip){
  source=0;spots=[target(33,6,'Striped ribbon'),target(-85,-53,'Bread cart',48)];correct=1;task='Give the ribbon back. Drag it to Pip’s bread cart.';hint='Tap the bow first, then the cart.'
 }else if(o.shop){
  spots=[target(25,14,'Turn the arrow',36)];correct=0;task='Turn the arrow so it points left to the docks.'
 }else if(n===31){
  spots=row([29,55,81],-82,['Gold note','Blue note','Gold note']);correct=['first-note','second-note','last-note'].indexOf(cue);
  task=['Tap gold, blue, gold. Start on the left!','Now tap blue.','Finish with the gold flag on the right.'][correct];hint='Tap the next note from left to right.'
 }else if(n>=34&&n<=36&&casework.job===0){
  const v=n-33;spots=[2,1,3].map((k,j)=>target(13+j*37,31,'Duck '+k)).filter(q=>+q.label.slice(-1)>=v);
  correct=spots.findIndex(q=>q.label==='Duck '+v);task='Catch duck '+v+' for Sol.';hint='Look for the number on its wing.'
 }else if(n>=34&&n<=36&&casework.job===1){
  source=0;spots=[target(45,20,'Loose pennant'),target(-91+([5,6,7][n-34]+.5)*19,-103,'Gap in the bunting')];
  correct=1;task='Hang the loose flag in the gap above you.';hint='Tap the flag, then the missing spot.'
 }else if(cue==='sort'){
  source=0;spots=[target(48,21,'Item'),...row([-24,45,113],-87,['Paper','Glass','Food'])];
  correct=[1,3,2][n-34];task='Sort the '+['newspaper','peel','bottle'][n-34]+'. Drag it to the right bin.';hint='Choose '+spots[correct].label+'.'
 }else if(cue==='chock'){
  source=0;spots=[target(87,35,'Wheel blocks'),target(-1,42,'Front wheel',34)];
  correct=1;task='Slide the blocks in front of the wheel.';hint='Pick up the blocks on the right, then tap the wheel.'
 }else if(cue==='photo'){
  source=0;spots=[target(39,23,'Stone gate photo'),target(91,-41,'East gate',45),target(-25,-54,'West waterfall')];
  correct=1;task='Line up the photo with the matching place.';hint='Find the stone arch to the east.'
 }else throw Error('Missing action '+cue);
 let held=false,done=false;
 page(o.mark[2],'<h3>YOUR TURN</h3><p aria-live="polite">'+task+'</p><div class="stepHint">'+(source>=0?'Drag or tap both spots.':'Tap a spot in the scene.')+'</div>',[],'take pipScene playBeat fieldPlay');
 f.targets=spots;
 const tip=box.querySelector('.stepHint');
 function choose(j){
  if(done||shot!==f||i!==f.i)return;
  if(j===source){held=true;tip.textContent='Now tap the matching spot.';spots[j].el.classList.add('guided');return}
  if(j!==correct||source>=0&&!held){
   tip.textContent=hint;spots[source>=0&&!held?source:correct].el.classList.add('guided');return
  }
  done=true;f.lit=j;if(o.shop)f.flipped=true;
  if(n===31){f.guide=(correct+1)/4;sound(j===1?'duck':'boing')}
  if(n>=34)sound(casework.job===0?'duck':'boing');
  spots[j].el.classList.add('guided');
  setTimeout(()=>{if(shot===f&&f.i===i)advance()},f.reduced?0:310)
 }
 spots.forEach((q,j)=>{
  const el=q.el=document.createElement('button');el.type='button';el.className='worldHit';el.setAttribute('aria-label',q.label);
  el.onclick=()=>choose(j);
  if(j===source){
   el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);f.drag=el;held=true;el.classList.add('dragging')};
   el.onpointermove=e=>{if(f.drag===el){el.style.left=e.clientX+'px';el.style.top=e.clientY+'px'}};
   el.onpointerup=e=>{
    const b=spots[correct].el.getBoundingClientRect();
    if(Math.hypot(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)<Math.max(34,b.width*.7))choose(correct);
    f.drag=null;q.pos='';el.classList.remove('dragging')
   };
   el.onpointercancel=()=>{f.drag=null;q.pos='';el.classList.remove('dragging')}
  }
  el.onfocus=el.onpointerenter=()=>{if(n===16)f.lit=j};
  box.append(el)
 });
 return true
}
function actionArt(f,{push,item,bob}){
 const n=f.scene,i=f.i;
 if(n===16&&f.targets){
  const q=f.targets[f.lit??0];
  push(0,25,g=>{
   const x=q.x,y=q.y-25;
   const glow=g.createRadialGradient(x,y,1,x,y,32);
   glow.addColorStop(0,'#fffbb094');glow.addColorStop(1,'#fff99e00');
   g.fillStyle=glow;g.fillRect(x-32,y-32,64,64);
   g.fillStyle='#fff3a634';g.beginPath();g.moveTo(11,-47);g.lineTo(x,y-18);g.lineTo(x,y+18);g.fill()
  })
 }
 if(n===16||n===17)push(27,-36,g=>{
  g.translate(0,-26);g.rotate(bob*.05);
  const dark=n===16&&i<2;
  if(fallsProps[0].naturalWidth){
   if(dark){
    if(!fallsProps[0]._dark){const cv=document.createElement('canvas');cv.width=fallsProps[0].naturalWidth;cv.height=fallsProps[0].naturalHeight;const cx=cv.getContext('2d');cx.drawImage(fallsProps[0],0,0);cx.globalCompositeOperation='source-in';cx.fillStyle='#13273a';cx.fillRect(0,0,cv.width,cv.height);fallsProps[0]._dark=cv}
    g.imageSmoothingEnabled=false;g.drawImage(fallsProps[0]._dark,-16,-16,32,32);return
   }
   g.imageSmoothingEnabled=false;g.drawImage(fallsProps[0],-16,-16,32,32);return}
  for(const side of [-1,0,1]){
   g.save();g.rotate(side*.88);
   g.fillStyle=dark?'#13273a':side?'#237345':'#69ad45';
   g.beginPath();g.moveTo(0,10);g.quadraticCurveTo(-11,2,0,-15);g.quadraticCurveTo(9,1,0,10);g.fill();
   if(!dark){g.fillStyle='#dce77c';g.fillRect(-.6,-7,1.2,15)}
   g.restore()
  }
 });
 if(n===17&&i<2)push(98,-2,g=>{
  g.translate(0,-46+bob);
  if(fallsProps[1].naturalWidth){g.imageSmoothingEnabled=false;g.drawImage(fallsProps[1],-8,-8,16,16);return}
  for(const [c,r] of [['#46200b',7],['#ffca39',5.5],['#9f5115',3]]){
   g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill()
  }
  g.fillStyle='#fff2a3';g.fillRect(-3,-4,6,2)
 });
 if(n>=34&&n<=36&&casework.job===1&&!i)push(45,32,g=>pennants(g,-11,-25,1,22));
 if(n===21&&i===1){
  push(91,-17,g=>{if(clueArt[1].naturalWidth){g.imageSmoothingEnabled=false;g.drawImage(clueArt[1],-20,-45,40,45);return}g.fillStyle='#885035';g.fillRect(-20,-45,40,45);g.fillStyle='#e5b46c';g.fillRect(-11,-28,22,28);g.fillStyle='#433033';g.fillRect(-7,-23,14,23)},600);
  if(clueArt[2].naturalWidth)push(-25,-54,g=>{g.imageSmoothingEnabled=false;g.drawImage(clueArt[2],-20,-45,40,45)},600);else item('🌊',-25,-43,28)
 }
 if(n===32&&i===3){
  push(87,45,g=>{g.fillStyle='#653522';g.fillRect(-19,-18,36,20);g.fillStyle='#ee9244';g.fillRect(-17,-16,15,16);g.fillRect(0,-16,15,16)})
 }
 if(n>=34&&n<=36&&casework.job===2&&!i){
  ['Paper','Glass','Food'].forEach((label,j)=>push([-24,45,113][j],-74,g=>{
   g.fillStyle='#0b2437';g.fillRect(-23,-27,46,29);g.fillStyle=['#8ee3f2','#ffc956','#8ee37b'][j];g.fillRect(-21,-25,42,24);
   g.fillStyle='#112534';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText(label,0,-9)
  }))
 }
 if(n===38){
  for(const side of [-1,1])push(50+side*148,32,g=>{
   g.fillStyle='#75472a';g.fillRect(-2,-107,5,109);g.fillStyle='#ffd847';g.fillRect(-4,-112,9,8);
   g.fillStyle=side===1?'#08a79d':'#df3851';g.fillRect(-16,-101,33,58);
   g.fillStyle='#ffe291';g.font='24px sans-serif';g.fillText('★',-11,-67+bob)
  })
 }
}

function goal(){const s=sites[step];return [12,13,40].includes(step)?null:{x:s[1],y:s[2],label:s[0]}}
function mapBrief(){
 const [task,,,place]=sites[step];
 return {name:leads[who],place,task,caseNo:mission()+1,free:step===40}
}
return {mapBrief,publicCast,hidePair,pipActive,pipEntries,filming,atNight,introEntries,furnish,dress,roomQueue,fixture,drawBrooks,frameShot,cast,boot,locked:()=>!!box?.open,ready:()=>shown,use,menu,local,frame,draw,goal,inspect:()=>({step,who,ducks,route,day:day(),near,busy,driving,scene:box?.open})}
})();
