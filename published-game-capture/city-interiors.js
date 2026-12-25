/* Connected-city neighborhood interiors. Passage uses the existing campus
   walking controls; the player's outdoor coordinates stay at the doorway. */
(function(){
 'use strict';
 if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;

 const SOLID_TYPES=new Set(['house','mchouse','worldBuilding','dtBuilding','mtbldg','bldg','shed','lighthouse','sbart']);
 const COAST_NAMES=[
  [/bayview_inn/,'Bayview Inn'],[/house_12/,'Marina Villa'],[/house_8/,'Bayview Cottage'],
  [/boat_shed/,'Southbay Boat Shed'],[/marina_office/,'Southbay Harbor Office'],
  [/seafood_shop/,'Southbay Seafood'],[/cafe/,'Southbay CafÃƒÆ’Ã‚Â©']
 ];
 const FOUNDRY={
  facade_workers_houses:'Workers’ Houses',facade_workers_hall:'Workers’ Hall',facade_lunch_canteen:'Lunch Canteen',
  facade_corner_market:'Corner Market',facade_utility_works:'Utility Works',facade_dispatch_office:'Freight Dispatch',
  facade_mill_apartments:'Mill Apartments',street_gate_booth:'Gate Booth',street_equipment_shed:'Equipment Shed',
  street_reference_gatehouse:'Yard Gatehouse'
 };
 const INDUSTRIAL={
  auto_tech:'Auto Tech & Service',eastside_supply:'Eastside Supply Co.',fleet_maintenance:'Fleet Maintenance',
  depot:'Harbor City Depot',depot_gatehouse:'Depot Gatehouse',east_inspection_shed:'Inspection Shed',east_weigh_office:'Weigh Office',
  'southbay/house_12_peach.webp':'Industrial Cottages'
 };
 const FINISHES={
  home:['#795b4d','#b58d6a','#dfc5a4','#577568','#e3a862'],
  cafe:['#744b3f','#be936f','#efd0ad','#923e47','#f1b46d'],
  shop:['#485c56','#c1b399','#ded7b4','#456f62','#dfbb7a'],
  pharmacy:['#567470','#adbcb2','#e6e4cd','#397b71','#d6cb92'],
  civic:['#365268','#a5987e','#e1d5ad','#405877','#edc17d'],
  bank:['#374659','#9e8772','#e9d0a2','#2d4b45','#edc06d'],
  industrial:['#35474f','#7d7d73','#b6b3a0','#536469','#e3a05c'],
  cold:['#34566a','#819da7','#ccdddc','#456b81','#e1cb91'],
  ocean:['#375763','#a69070','#dac69f','#347481','#e5ae64'],
  laundry:['#45606c','#b3bdaf','#e0d9b6','#287682','#ddd7a1']
 };
 const assetPaths={
  bed:'westfield-interiors/bed.webp',sofa:'westfield-interiors/sofa.webp',dining:'westfield-interiors/dining.webp',
  sink:'westfield-interiors/sink.webp',stove:'westfield-interiors/range.webp',vanity:'westfield-interiors/vanity.webp',
  bath:'westfield-interiors/bath.webp',case:'westfield-interiors/case.webp',plant:'westfield-interiors/palm.webp',
  coffee:'westfield-interiors/coffee.webp',fridge:'westfield-interiors/fridge.webp',
  rack:'world-furniture-v1/shelf120.png',pallet:'world-furniture-v1/crate120.png',bench:'world-furniture-v1/workbench.png',
  cafeTable:'world-furniture-v1/cafeA.png',produce:'foundry-row/street_reference_produce.png',
  tires:'foundry-row/street_reference_tires.png',barrel:'industrial-district/detail_drums.png',
  reel:'industrial-district/detail_cable_reels.png',forklift:'industrial-district/yard_forklift_e.png'
 };

 const images=new Map(),rooms=[],cells=new Map();
 const CELL=128,clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 let active=null,initialized=false,reentry=null,revision=0;
 const cellKey=(x,y)=>Math.floor(x/CELL)+':'+Math.floor(y/CELL);
 const rect=(x,y,w,h)=>({x,y,w,h});
 const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 const within=(b,x,y)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
 const pixel=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 function image(type){
  if(!assetPaths[type])return null;
  if(!images.has(type)){
   const im=new Image();im.decoding='async';im.addEventListener('load',()=>revision++);
   im.src='./assets/'+assetPaths[type];images.set(type,im);
  }
  return images.get(type);
 }
 function profile(name,isHouse){
  if(isHouse||/apartments|houses|villa|cottage|hillcrest$|maple court/i.test(name))return 'home';
  if(/cafÃƒÆ’Ã‚Â©|pizza|deli|canteen/i.test(name))return 'cafe';
  if(/clinic/i.test(name))return 'clinic';
  if(/pharmacy/i.test(name))return 'pharmacy';
  if(/laundry/i.test(name))return 'laundry';
  if(/library|books/i.test(name))return 'library';
  if(/bank/i.test(name))return 'bank';
  if(/motel|inn$/i.test(name))return 'inn';
  if(/lighthouse/i.test(name))return 'lighthouse';
  if(/cold storage/i.test(name))return 'cold';
  if(/foundry|machine|utility works/i.test(name))return 'factory';
  if(/auto|tire|maintenance|inspection shed/i.test(name))return 'repair';
  if(/boat shed|equipment shed/i.test(name))return 'workshop';
  if(/depot|warehouse/i.test(name))return 'freight';
  if(/seafood/i.test(name))return 'seafood';
  if(/mart|market|supply/i.test(name))return 'shop';
  if(/booth|gatehouse|weigh office/i.test(name))return 'booth';
  return 'office';
 }
 const plans={
  home:{size:[286,216],finish:'home',board:'',items:[
   ['bed',17,30,61,44],['vanity',91,26,34,26],['sink',181,29,66,43],['fridge',248,29,22,45],
   ['sofa',20,119,64,38],['coffee',35,162,42,29],['case',182,102,67,39],['plant',239,165,27,36]
  ],dividers:[[8,86,90,7],[165,9,7,61]],zones:[[173,10,105,78,'tile'],[14,112,102,85,'rug']]},
  secret:{size:[218,154],finish:'civic',board:'HIDDEN COLLECTION',items:[
   ['case',17,33,51,46],['cabinet',151,34,48,43],['plant',22,102,27,30],['plant',164,102,27,30]
  ],zones:[[58,45,102,80,'rug']]},
  cafe:{size:[340,252],finish:'cafe',board:'KITCHEN',items:[
   ['stove',16,28,62,48],['fridge',84,28,26,47],['counter',15,86,122,30],
   ['sink',243,29,71,43],['dining',220,98,82,48],['cafeTable',213,171,45,32],['cafeTable',59,167,45,34],['plant',286,185,28,43]
  ],zones:[[10,9,319,78,'tile'],[191,88,138,137,'rug']]},
  shop:{size:[345,248],finish:'shop',board:'CHECKOUT',items:[
   ['counter',16,31,103,43],['rack',230,25,93,43],['rack',17,103,84,40],
   ['rack',237,110,86,39],['produce',21,180,72,39],['rack',241,177,81,39]
  ],zones:[[9,9,327,233,'tile']]},
  pharmacy:{size:[338,239],finish:'pharmacy',board:'PRESCRIPTIONS',items:[
   ['rack',15,24,91,44],['cabinet',111,29,55,37],['counter',202,43,107,34],
   ['rack',16,94,88,40],['rack',234,113,85,35],['sofa',21,172,68,33],['plant',280,171,26,39]
  ],zones:[[9,9,320,223,'tile']]},
  clinic:{size:[328,235],finish:'pharmacy',board:'PATIENT RECEPTION',items:[
   ['counter',15,35,88,37],['exam',216,29,58,41],['cabinet',281,25,27,41],
   ['vanity',253,97,52,31],['desk',18,103,78,33],['sofa',17,168,70,34],['plant',271,172,32,44]
  ],dividers:[[187,8,7,70]],zones:[[197,9,121,118,'tile'],[10,143,105,79,'rug']]},
  library:{size:[350,250],finish:'civic',board:'READING ROOM',items:[
   ['case',17,25,98,53],['case',234,25,97,53],['case',16,116,93,39],
   ['case',242,116,91,41],['dining',20,170,81,47],['desk',246,173,75,39]
  ],zones:[[99,78,145,127,'rug']]},
  laundry:{size:[330,222],finish:'laundry',board:'WASH ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢ DRY ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢ FOLD',items:[
   ['washer',20,35,107,53],['washer',199,35,110,53],
   ['counter',17,123,76,38],['counter',215,123,94,29],['sofa',19,177,62,29],['cabinet',274,164,35,36]
  ],zones:[[10,10,310,202,'tile']]},
  bank:{size:[347,255],finish:'bank',board:'TELLERS',items:[
   ['vault',21,23,64,56],['counter',116,45,109,36],['counter',251,45,75,36],
   ['desk',25,121,80,39],['sofa',240,129,76,36],['plant',29,190,28,40],['plant',284,186,28,40]
  ],zones:[[12,9,322,232,'tile'],[91,82,162,133,'rug']]},
  office:{size:[319,229],finish:'civic',board:'RECEPTION',items:[
   ['desk',18,30,80,38],['case',225,24,70,45],['counter',202,92,96,27],
   ['sofa',23,114,68,38],['coffee',33,165,43,23],['plant',253,164,25,42]
  ],zones:[[16,105,93,93,'rug']]},
  inn:{size:[358,251],finish:'ocean',board:'GUEST RECEPTION',items:[
   ['counter',18,35,101,35],['case',20,82,90,37],['bed',263,25,68,49],
   ['vanity',283,91,47,32],['sofa',29,142,75,42],['coffee',268,170,52,35],['plant',18,198,24,37]
  ],dividers:[[237,8,7,72]],zones:[[245,10,104,120,'tile'],[14,134,114,102,'rug']]},
  freight:{size:[375,247],finish:'industrial',board:'SHIPPING & RECEIVING',items:[
   ['rack',19,28,110,44],['pallet',22,84,55,40],['pallet',90,96,45,35],
   ['rack',246,29,105,45],['pallet',268,100,64,43],['forklift',237,166,72,43],['desk',22,164,69,40]
  ],zones:[[15,72,126,147,'loading'],[235,73,124,147,'loading']]},
  cold:{size:[352,222],finish:'cold',board:'COLD STORAGE',items:[
   ['cooler',15,25,111,49],['cooler',219,25,113,49],['rack',18,91,74,44],
   ['pallet',26,157,65,40],['cooler',257,108,76,50],['desk',252,171,79,33]
  ],zones:[[9,9,334,203,'tile']]},
  factory:{size:[367,248],finish:'industrial',board:'PRODUCTION FLOOR',items:[
   ['machine',19,26,91,60],['machine',248,26,94,62],['bench',21,110,69,44],['reel',26,175,57,44],
   ['barrel',265,109,61,46],['bench',264,175,70,43]
  ],zones:[[15,19,120,205,'loading'],[231,19,120,205,'loading']]},
  repair:{size:[366,241],finish:'industrial',board:'SERVICE BAYS',items:[
   ['bench',19,28,93,46],['rack',248,27,97,47],['tires',19,108,73,43],
   ['lift',245,97,96,65],['barrel',22,181,55,35],['desk',255,188,74,33]
  ],zones:[[224,76,126,118,'loading']]},
  workshop:{size:[300,217],finish:'ocean',board:'WORKSHOP',items:[
   ['bench',16,27,83,45],['rack',199,20,82,48],['reel',24,92,62,45],
   ['pallet',218,98,59,42],['barrel',223,155,55,41]
  ],zones:[[13,12,100,183,'loading']]},
  seafood:{size:[329,230],finish:'ocean',board:'FRESH CATCH',items:[
   ['cooler',17,37,100,46],['counter',195,39,109,38],['sink',228,94,73,39],
   ['rack',17,113,81,42],['dining',21,166,79,44],['pallet',231,165,67,40]
  ],zones:[[9,10,311,205,'tile']]},
  booth:{size:[203,164],finish:'industrial',board:'SITE OFFICE',items:[
   ['desk',14,31,65,39],['case',130,24,58,35],['cabinet',145,91,39,43],['plant',16,112,23,36]
  ]},
  lighthouse:{size:[249,213],finish:'ocean',board:'LIGHTHOUSE',items:[
   ['machine',94,21,60,46],['desk',16,79,68,41],['case',170,66,60,39],
   ['sofa',16,153,66,43],['pallet',177,145,52,40]
  ],zones:[[10,10,230,193,'tile']]}
 };
 function layout(room){
  const p=plans[room.type],index=room.seed%3;
  const [w,h]=p.size,flip=room.seed%2===1;
  const place=(x,y,a,b)=>rect(flip?w-x-a:x,y,a,b);
  const props=p.items.map(([art,x,y,a,b])=>({art,...place(x,y,a,b)}));
  const walls=(p.dividers||[]).map(a=>place(...a));
  const zones=(p.zones||[]).map(([x,y,a,b,type])=>({type,...place(x,y,a,b)}));
  const solids=walls.concat(props.map(p=>rect(p.x+3,p.y+p.h*.34,p.w-6,p.h*.64)));
  const physical={w,h,props,walls,zones,solids,finish:FINISHES[p.finish],board:p.board,index};
  for(const o of props)image(o.art);
  return physical;
 }

 function descriptor(d,o,box){
  if(!SOLID_TYPES.has(o.t)||!box)return null;
  let name=o.name||o.label||o.worldBuilding?.label;
  if(o.t==='sbart'&&!name&&/patio|pier|boat_blue|motorboat|rowboat|seawall|rocks|surfboard/.test(o.path||''))return null;
  if(o.t==='sbart'&&!name)name=COAST_NAMES.find(([pattern])=>pattern.test(o.path))?.[1];
  if(o.t==='mchouse')name=o.num+' Maple Court';
  if(o.t==='lighthouse')name='Harbor Lighthouse';
  if(o.t==='sbart'&&!name)return null;
  const house=!!o.worldBuilding?.house||o.t==='house'||o.t==='mchouse';
  if(!name)name=o.t==='shed'?'Service Shed':house?'Harbor House':'Harbor Building';
  return {district:d.id,name,house,box:{...box,x:d.x+box.x,y:d.y+box.y},
   doorX:d.x+(o.doorX??o.cx??box.x+box.w/2),doorY:d.y+(o.dy||box.y+box.h)};
 }
 function chooseDoor(b,blocked,roads,reserved){
  const {box:r,doorX,doorY}=b;
  // Hillcrest's curbside parking lane reaches the library's front steps.
  // The pedestrian entrance uses the side walk, away from parked traffic.
  const west=[r.x,r.y+r.h*.77,-1,0,Math.max(20,r.h*.24),48];
  const sides=[
   ...(b.name==='HILLCREST LIBRARY'?[west]:[]),
   [doorX,doorY,0,1,Math.min(58,r.w*.40),56],
   [r.x+r.w/2,r.y+r.h,0,1,Math.min(84,r.w*.43),55],
   west,
   [r.x+r.w,r.y+r.h*.77,1,0,Math.max(20,r.h*.24),48],
   [r.x+r.w*.5,r.y,0,-1,Math.min(75,r.w*.40),45]
  ];
  for(const [x,y,nx,ny,maxAcross,maxOut] of sides){
   for(let across=0;across<=maxAcross;across+=8)for(const sign of across?[-1,1]:[1]){
    for(let out=10;out<=maxOut;out+=5){
     const dx=x+nx*out-ny*across*sign,dy=y+ny*out+nx*across*sign;
     const ax=dx+nx*21,ay=dy+ny*21;
     if(roads.some(r=>within(r,dx,dy)||within(r,ax,ay))||reserved.some(d=>Math.hypot(d.x-dx,d.y-dy)<44))continue;
     if(!blocked(dx,dy,12)&&!blocked((dx+ax)/2,(dy+ay)/2,12)&&!blocked(ax,ay,12)){
      return {x:Math.round(dx),y:Math.round(dy),nx,ny};
     }
    }
   }
  }
  return null;
 }
 function install(districts,buildingBox,blocked,roads,story){
  if(initialized)return;
  initialized=true;
  const candidates=[];
  const marina=window.ROOKIE_V116_MARINA;
  for(const d of districts){
   if(d.id==='westfield')continue;
   for(const o of d.map.decors||[]){
    if(!SOLID_TYPES.has(o.t)||marina?.ownsDecor(d.id,o))continue;
    const desc=descriptor(d,o,buildingBox(o));
    if(desc)candidates.push(desc);
   }
  }
  const view={x:-3100,y:0,w:12756,h:4680};
  for(const [district,source,names] of [
   ['eastside',window.ROOKIE_FOUNDRY_ART,FOUNDRY],['industrial',window.ROOKIE_INDUSTRIAL_ART,INDUSTRIAL]
  ]){
   for(const o of source?.points(view)||[]){
    const name=names[o.name||o.file];
    if(name)candidates.push({district,name,box:rect(o.x,o.y,o.w,o.h),doorX:o.x+o.w/2,doorY:o.depth||o.y+o.h});
   }
  }
  const marinaRooms=marina?.interiors||[];
  for(const b of marinaRooms){
   rooms.push({id:b.id,name:b.label,district:'waterfront',box:b.exterior,door:b.door,authored:true});
  }
  for(const o of marina?.objects||[]){
   if(o.type==='kiosk')candidates.push({district:'waterfront',name:'Marina Information Booth',
    box:rect(o.x,o.y,o.w,o.h),doorX:o.x+o.w/2,doorY:o.y+o.h});
  }
  const authored=marinaRooms.map(r=>r.floor);
  const occupied=(r)=>[0,.33,.66].some(t=>story?.roomAt(r.x+r.w*.5,r.y+r.h*(.35+t*.6)));
  const claimed=marinaRooms.map(r=>r.door);
  for(const b of candidates){
   const {box,name,district}=b;
   if(authored.some(a=>overlaps(box,a)))continue;
   const id='interior:'+district+':'+Math.round(box.x)+':'+Math.round(box.y);
   if(occupied(box)){
    rooms.push({id,district,name,box,authored:true});continue;
   }
   const door=chooseDoor(b,blocked,roads,claimed);
   const room={id,district,name,box,door,type:profile(name,b.house),seed:hash(Math.round(box.x),Math.round(box.y))};
   rooms.push(room);
   if(!door)continue;
   claimed.push(door);
   const key=cellKey(door.x,door.y);
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(room);
  }
 }
 function hash(x,y){return (Math.imul(x,374761393)^Math.imul(y,668265263))>>>0;}
 function nearby(x,y,radius=33){
  const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL);
  let best=null,distance=radius;
  for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){
   for(const room of cells.get(i+':'+j)||[]){
    const d=Math.hypot(x-room.door.x,y-room.door.y);
    if(d<distance){best=room;distance=d;}
   }
  }
  return best;
 }
 function enter(room){
  if(!room?.door)return false;
  const interior=layout(room);
  active={room,interior,position:{x:interior.w/2,y:interior.h-22}};
  reentry=null;return true;
 }
 function reset(){active=null;reentry=null;}
 function enterHidden(name){
  if(!active||active.parent)return false;
  const room={...active.room,name,type:'secret'},interior=layout(room);
  active={room,interior,position:{x:interior.w/2,y:interior.h-22},parent:active};
  return true;
 }
 function exit(blocked){
  if(!active)return null;
  if(active.parent){active=active.parent;return {inside:true};}
  const {door}=active.room;
  for(const lateral of [0,-14,14,-23,23]){
   for(const offset of [21,29,13,35,7]){
    const x=door.x+door.nx*offset-door.ny*lateral,y=door.y+door.ny*offset+door.nx*lateral;
    if(blocked(x,y,12)||blocked((x+door.x)/2,(y+door.y)/2,12))continue;
    reentry=active.room.id;active=null;return {x,y,dir:door.nx<0?'left':door.nx>0?'right':door.ny<0?'up':'down'};
   }
  }
  return null;
 }
 function threshold(x,y,dx,dy){
  const room=nearby(x,y);
  if(!room||room.id!==reentry)reentry=null;
  if(!room||room.id===reentry)return null;
  const {door}=room,along=(x-door.x)*door.nx+(y-door.y)*door.ny;
  const across=(x-door.x)*door.ny-(y-door.y)*door.nx;
  return along>=-8&&along<=8&&Math.abs(across)<=19&&dx*door.nx+dy*door.ny<-.35?room:null;
 }
 function exitNear(){
  if(!active)return false;
  const {position:p,interior:m}=active;
  return Math.abs(p.x-m.w/2)<=23&&p.y>=m.h-31;
 }
 function blocked(x,y,r){
  const m=active.interior;
  if(x<8+r||x>m.w-8-r||y<20+r||y>m.h-8-r)return true;
  return m.solids.some(b=>{
   const dx=x-clamp(x,b.x,b.x+b.w),dy=y-clamp(y,b.y,b.y+b.h);
   return dx*dx+dy*dy<r*r;
  });
 }

 function tile(g,x,y,w,h,style,finish){
  const [,base,trim,accent]=finish;
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  pixel(g,base,x,y,w,h);
  if(style==='rug'){
   pixel(g,accent,x,y,w,h);g.strokeStyle=trim;g.strokeRect(x+4,y+4,w-8,h-8);
   for(let py=y+10;py<y+h-8;py+=7)for(let px=x+10;px<x+w-8;px+=9)
    pixel(g,'#f3dcb761',px+py%3,py,2,1);
  }else if(style==='loading'){
   g.strokeStyle='#e5b35a93';g.lineWidth=2;g.strokeRect(x+2,y+2,w-4,h-4);
   for(let n=0;n<w+h;n+=11){
    g.beginPath();g.moveTo(x+n,y);g.lineTo(x+n-h,y+h);g.stroke();
   }
  }else if(style==='tile'){
   for(let row=0;row<h;row+=14)for(let col=0;col<w;col+=14){
    pixel(g,(row+col)%28?'#f3ead535':'#352f3c27',x+col+1,y+row+1,13,13);
    pixel(g,'#f4e2ba35',x+col+2,y+row+2,7,1);
   }
  }else{
   for(let row=0;row<h;row+=8)for(let col=-33+row%29;col<w;col+=34){
    const n=hash(col,row);
    pixel(g,n%2?'#411f1625':'#f4c68c26',x+col,y+row,33,7);
    pixel(g,'#38272548',x+col,y+row+7,34,1);
    pixel(g,'#f6d6a32c',x+col+3,y+row+2,8+n%9,1);
   }
  }
  g.restore();
 }
 function builtIn(g,o,f){
  const {x,y,w,h,art}=o;
  const metal=['washer','machine','cooler','vault','lift','exam'].includes(art);
  pixel(g,'#1a202478',x+3,y+4,w,h);
  pixel(g,metal?'#354a56':'#5b4332',x,y,w,h);
  pixel(g,metal?'#8e9da1':f[1],x+2,y+2,w-4,h*.52);
  pixel(g,metal?'#586d77':f[0],x+2,y+h*.56,w-4,h*.41);
  pixel(g,f[2],x+2,y+2,w-4,2);
  if(art==='exam'){
   pixel(g,'#2c5d69',x+4,y+1,w-8,h*.56);
   pixel(g,'#65a9a8',x+5,y+3,w-11,h*.48);
   pixel(g,'#d6e8da',x+7,y+4,14,h*.4);
   pixel(g,'#d6e8da',x+w-11,y+4,4,h*.4);return;
  }
  const slots=art==='washer'?3:art==='counter'?4:2;
  for(let i=0;i<slots;i++){
   const px=x+(i+.5)*w/slots;
   if(art==='washer'){
    g.fillStyle='#283e52';g.beginPath();g.arc(px,y+h*.60,Math.min(11,w/slots*.34),0,Math.PI*2);g.fill();
    pixel(g,'#90bcbe',px-5,y+h*.58,10,3);
   }else{
    pixel(g,metal?'#283e49':'#3d382f',px-7,y+h*.38,14,h*.27);
    pixel(g,metal?'#b9d6c8':f[2],px-4,y+h*.42,8,2);
   }
  }
  if(art==='desk'||art==='counter'){
   pixel(g,'#202b35',x+w*.72,y+6,15,9);pixel(g,'#6f9ca1',x+w*.72+2,y+7,10,5);
   pixel(g,'#ebdbc0',x+12,y+7,12,8);pixel(g,'#8c775c',x+14,y+9,7,1);
  }
 }
 function prop(g,p,finish){
  const im=image(p.art);
  if(im?.naturalWidth){
   g.fillStyle='#18221b50';g.beginPath();g.ellipse(p.x+p.w/2,p.y+p.h-1,p.w*.46,Math.max(2,p.h*.12),0,0,Math.PI*2);g.fill();
   g.drawImage(im,p.x,p.y,p.w,p.h);
  }else builtIn(g,p,finish);
 }
 function glow(g,x,y,r,color){
  const halo=g.createRadialGradient(x,y,2,x,y,r);
  halo.addColorStop(0,color);halo.addColorStop(1,'rgba(244,172,90,0)');
  pixel(g,halo,x-r,y-r,r*2,r*2);
 }
 function buildLayer(state,light){
  const {w,h,zones,finish:f,index,board,walls,props}=state.interior;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  tile(g,0,0,w,h,'wood',f);
  for(const z of zones)tile(g,z.x,z.y,z.w,z.h,z.type,f);
  const night=light==='night',dusk=light==='dusk';
  for(const wx of [w*.27,w*.73]){
   if(!night){
    const beam=g.createLinearGradient(wx,13,wx+30,105);
    beam.addColorStop(0,dusk?'#ffd19469':'#fff1c260');beam.addColorStop(1,'#ffe0a800');
    g.fillStyle=beam;g.beginPath();g.moveTo(wx-12,18);g.lineTo(wx+12,18);
    g.lineTo(wx+55,105);g.lineTo(wx+19,105);g.closePath();g.fill();
   }
  }
  for(const b of [rect(0,0,w,21),rect(0,0,8,h),rect(w-8,0,8,h),
   rect(0,h-8,w/2-25,8),rect(w/2+25,h-8,w/2-25,8),...walls]){
   pixel(g,'#1c201a46',b.x+2,b.y+3,b.w,b.h+4);
   pixel(g,f[0],b.x,b.y,b.w,b.h);pixel(g,f[2],b.x,b.y,b.w,2);
   pixel(g,'#36403680',b.x,b.y+b.h-3,b.w,3);
  }
  for(const x of [w*.27,w*.73]){
   pixel(g,f[2],x-14,4,28,12);pixel(g,night?'#293f61':'#8bb8cb',x-12,6,24,8);
   pixel(g,'#c3e3d6',x-10,7,20,1);pixel(g,f[0],x-1,5,2,10);
  }
  if(board){
   const bw=Math.min(120,w*.38);
   pixel(g,'#20323b',w/2-bw/2,4,bw,13);
   g.textAlign='center';g.font='bold 8px sans-serif';g.fillStyle=f[2];g.fillText(board,w/2,13,bw-4);
  }
  g.save();g.translate(w/2-24,h-24);
  pixel(g,f[3],0,0,48,15);g.strokeStyle=f[2];g.strokeRect(3,3,42,9);g.restore();
  for(const o of props)prop(g,o,f);
  if(night||dusk)pixel(g,night?'#151d424b':'#56314a20',0,0,w,h);
  for(const x of [8,w-9]){
   const y=h*(index===0?.46:index===1?.55:.64);
   glow(g,x,y,88,night?'#ffc172a6':dusk?'#ffc07664':'#ffd19a38');
   pixel(g,'#76523f',x-3,y-6,6,10);pixel(g,'#f9e0a5',x-2,y-5,4,5);
  }
  pixel(g,f[4],w/2-25,h-6,50,3);
  return c;
 }
 function paint(g,phase){
  const light=phase==='night'?'night':phase==='dusk'||phase==='evening'?'dusk':'day';
  if(active.revision!==revision||active.light!==light){
   active.layer=buildLayer(active,light);active.revision=revision;active.light=light;
  }
  g.drawImage(active.layer,0,0);
 }
 function marker(g,x,y,zoom){
  if(zoom<.4)return;
  const room=nearby(x,y,78);
  if(!room)return;
  const {door:d}=room;
  g.save();g.fillStyle='rgba(22,39,48,.85)';g.strokeStyle='#e0c78c';g.lineWidth=1;
  g.beginPath();g.roundRect(d.x-9,d.y-14,18,13,3);g.fill();g.stroke();
  g.fillStyle='#e9d7a5';g.fillRect(d.x-3,d.y-11,6,7);g.fillStyle='#54442b';g.fillRect(d.x+1,d.y-8,1,1);
  g.restore();
 }
 window.ROOKIE_CITY_INTERIORS=Object.freeze({install,nearby,enter,enterHidden,exit,threshold,exitNear,blocked,paint,marker,reset,
  current:()=>active,ready:()=>initialized,inspection:()=>rooms.map(({id,district,name,type,door,box,authored})=>({id,district,name,type,door,box,authored}))});
})();
