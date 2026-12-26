/* Harbor Avenue's civic and retail frontage. Connected main world only. */
(() => {
  'use strict';
  if (!window.ROOKIE_MAIN_CITY_ACTIVE) return;

  const bounds={x:5056,y:1283,w:1500,h:1000};
  const frontage={...bounds,h:1185};
  const facades=new Map([[240,'quickmart'],[560,'cafe'],[1120,'municipal'],[280,'bank'],[1270,'books']]);
  const props=[],lightPools=[],bulbs=[],banners=[],rejected=[];
  const crossings=[
    {x:5711,y:1784,axis:'h',span:124},{x:5948,y:1784,axis:'h',span:124},
    {x:5829,y:1667,axis:'v',span:130},{x:5829,y:1901,axis:'v',span:130}
  ];
  const images=new Map(),paths=Object.freeze([
    {id:'civic-walk',name:'Civic visitor',x:6120,y:1672,x2:6230,y2:1672,line:'I’m headed to the Municipal Building.'},
    {id:'books-walk',name:'Bookshop visitor',x:6262,y:2240,x2:6380,y2:2240,line:'I always stop at Harbor Books before I head home.'}
  ]);
  const surfaces=[
    ['brick',5076,1578,652,116],['brick',5931,1568,602,126],
    ['brick',5065,1876,660,73],['brick',5927,1876,610,73],
    ['brick',5120,2156,578,104],['brick',5933,2156,604,104],
    ['stone',5264,1618,64,75],['stone',5587,1618,58,75],['stone',6125,1613,102,85],
    ['stone',5288,2154,96,88],['stone',6279,2154,99,89],
    ['brick',5474,1946,219,215],['brick',5932,1935,243,235],
    ['grass',5502,1964,162,168],['grass',5948,1956,209,160],
    ['stone',5520,1995,125,110],['stone',6013,2090,49,100],
    ['brick',5304,2238,64,201],['brick',6294,2238,64,201],
    ['stone',5330,2299,380,32],['stone',5894,2299,444,32],
    ['brick',5075,1290,647,44],['brick',5929,1290,601,45],
    ['brick',5090,2244,610,58],['brick',5928,2244,606,58],
    ['stone',5289,1633,47,53],['stone',5590,1633,54,53],
    ['brick',5441,1339,281,130],['setts',5513,1361,178,101],
    ['brick',5116,1912,105,220],['setts',5482,2071,217,89],
    ['brick',6340,1343,193,254],['stone',6383,1350,60,239]
  ];

  const kinds={
    planter:{file:'foundry-row/street_finish_planter.png',width:90,height:27,foot:[78,10]},
    flowerbed:{file:'foundry-row/street_reference_bed.png',width:71,height:31,foot:[55,11]},
    tree:{file:'foundry-row/street_reference_bloomtree.png',width:93,height:116,foot:[16,14]},
    flamboyan:{file:'foundry-row/street_reference_flamboyantree.png',width:110,height:99,foot:[18,14]},
    palm:{file:'foundry-row/street_reference_palm.png',width:76,height:109,foot:[20,15]},
    bench:{file:'foundry-row/street_reference_bench.png',width:78,height:38,foot:[64,13]},
    lantern:{file:'foundry-row/street_finish_lantern.png',width:22,height:79,foot:[10,12]},
    cafe:{file:'foundry-row/street_finish_cafe.png',width:66,height:66,foot:[43,19]},
    terrace:{file:'downtown/cafe-terrace.png',width:69,height:66,foot:[43,18]},
    pergola:{file:'downtown/cafe-pergola.png',width:158,height:137,foot:[[-60,13,12],[60,13,12],[0,67,26,13]]},
    gardenWall:{file:'downtown/civic-garden-wall.png',width:148,height:46,foot:[137,13]},
    alcove:{file:'downtown/garden-alcove.png',width:119,height:72,foot:[104,18]},
    rail:{file:'downtown/flower-rail.png',width:140,height:24,foot:[132,11]},
    railb:{file:'downtown/flower-rail-bougainvillea.png',width:140,height:24,foot:[132,11]},
    cityPlaque:{file:'downtown/city-plaque.png',width:143,height:46,foot:[121,12]},
    civicPlaque:{file:'downtown/civic-plaque.png',width:141,height:45,foot:[121,12]},
    shelter:{file:'foundry-row/street_reference_bus_stop.png',width:105,height:58,foot:[[-40,10,10],[40,10,10]]},
    menu:{file:'foundry-row/street_reference_menu.png',width:22,height:38,foot:[13,10]},
    flag:{file:'foundry-row/street_reference_pr_flag.png',width:24,height:43},
    kiosk:{file:'foundry-row/street_reference_vending.png',width:24,height:42,foot:[18,11]},
    pots:{file:'foundry-row/street_reference_pots.png',width:43,height:27,foot:[31,11]}
  };

  function intersects(a,b,pad=0){
    return a.x<b.x+b.w+pad&&a.x+a.w>b.x-pad&&a.y<b.y+b.h+pad&&a.y+a.h>b.y-pad;
  }
  function image(file){
    if(!images.has(file)){
      const sprite=new Image();sprite.decoding='async';sprite.src='./assets/'+file;images.set(file,sprite);
    }
    const sprite=images.get(file);
    return sprite.complete&&sprite.naturalWidth?sprite:null;
  }
  function draw(g,file,x,y,w,h){
    const sprite=image(file);
    if(!sprite)return false;
    g.save();g.imageSmoothingEnabled=false;g.drawImage(sprite,x,y,w,h);g.restore();return true;
  }

  function install(d,roads){
    if(!d||props.length)return;
    const source=d.map;
    // Replace the original civic planter with the foot of the stone monument.
    const replacedPlanter=o=>o.t==='dtProp'&&o.role==='planter'&&o.x===1378&&o.y===375;
    const oldFoot=b=>b.x===1341&&b.y===365&&b.w===74&&b.h===10;
    const replace=source.decors.some(replacedPlanter);
    // The legacy waterfront sign was placed inside the southbound lane.
    // Its vehicle-only post survives even when the road paint covers the sign.
    const retiredSign=o=>o.t==='sign'&&o.x===730&&o.y===640;
    const retireSign=source.decors.some(retiredSign);
    const streetSignFoot=b=>b.x===726&&b.y===636&&b.w===8&&b.h===8;
    const withoutOldFoot=list=>(list||[]).filter(b=>!(replace&&oldFoot(b))&&!(retireSign&&streetSignFoot(b)));
    const solids=withoutOldFoot(source.solids),pedSolids=withoutOldFoot(source.pedSolids||source.solids);
    const occupied=[...solids,...pedSolids]
      .map(b=>({...b,x:d.x+b.x,y:d.y+b.y}));
    const anchors=[...(source.spots||[]),...(source.npcs||[])].map(p=>({x:d.x+p.x-22,y:d.y+p.y-22,w:44,h:44}));
    const newBoxes=[];
    const canPlace=box=>{
      if(box.x<bounds.x||box.y<bounds.y||box.x+box.w>bounds.x+bounds.w||box.y+box.h>bounds.y+bounds.h)return 'district edge';
      if(roads.some(r=>intersects(box,r,18)))return 'road';
      if(anchors.some(r=>intersects(box,r)))return 'interaction';
      if(occupied.some(r=>intersects(box,r,5))||newBoxes.some(r=>intersects(box,r,5)))return 'solid';
      return '';
    };
    for(const [kind,cx,base] of [
      ['planter',5139,1674],['lantern',5144,1628],['kiosk',5484,1605],['menu',5716,1656],
      ['terrace',5553,1675],['cafe',5679,1675],['pergola',5609,1445],['flowerbed',5487,1392],
      ['planter',5992,1671],['planter',6371,1614],['lantern',6064,1678],['lantern',6277,1678],
      ['flag',6064,1616],['flag',6277,1616],['palm',6480,1526],['flowerbed',6420,1495],['civicPlaque',6461,1661],
      ['palm',5087,1327],['tree',5190,1322],['gardenWall',5290,1307],['tree',5385,1324],
      ['flowerbed',5455,1325],['tree',5536,1327],['flowerbed',5621,1320],['palm',5697,1320],
      ['palm',5955,1321],['tree',6014,1313],['gardenWall',6169,1307],['tree',6354,1318],['palm',6488,1326],['flowerbed',6415,1327],
      ['shelter',5585,1915],
      ['flamboyan',5525,2034],['flamboyan',5665,2060],['alcove',5591,2119],['lantern',5611,1986],
      ['flag',5611,1924],
      ['planter',5175,2190],['bench',5462,2184],['lantern',5515,2175],
      ['bench',5971,2131],['bench',6130,2108],['flamboyan',5958,2021],['flamboyan',6146,2032],
      ['lantern',5975,1954],['lantern',6175,1949],['planter',6070,2144],['pots',6161,2150],
      ['cafe',6198,1913],['planter',6359,1908],['palm',6465,1968],
      ['planter',6470,2244],['lantern',6214,2228],['pots',6191,2210],['flag',6214,2167],
      ['gardenWall',5205,2275],['railb',5451,2275],['cityPlaque',5605,2275],
      ['gardenWall',6000,2275],['railb',6150,2275],['gardenWall',6457,2275],
      ['palm',5104,1956],['lantern',5131,1965],['palm',5688,1978],['palm',5943,1947],
      ['flowerbed',5120,2152],['flowerbed',6510,2127]
    ]){
      const {file,width:w,height:h,foot}=kinds[kind];
      const p={kind,file,x:cx-w/2,y:base-h,w,h,depth:base+(kind==='flag'?60:0)};
      if(foot){
        const supports=Array.isArray(foot[0])?foot:[[0,...foot]];
        const boxes=supports.map(([ox,width,height,setback=0])=>({x:cx+ox-width/2,y:base-height-setback,w:width,h:height}));
        const reason=boxes.map(canPlace).find(Boolean);
        if(reason){rejected.push({kind,cx,base,reason});continue;}
        newBoxes.push(...boxes);
      }
      props.push(p);
      if(kind==='lantern'){
        lightPools.push([cx,base+2,77,42,.82]);
        bulbs.push([cx,base-61,22]);
      }
      if(kind==='pergola')lightPools.push([cx,base-3,92,45,.76]);
    }
    props.push({kind:'fountain',file:'downtown/civic-fountain.png',x:5972,y:1977,w:128,h:118,depth:2095});
    for(const [x,y] of [[5296,1650],[5616,1650],[6176,1650],[5336,2178],[6326,2178]])
      lightPools.push([x,y,100,42,.64]);
    const relative=newBoxes.map(b=>({...b,x:b.x-d.x,y:b.y-d.y}));
    const doors=source.decors.filter(o=>o.t==='dtBuilding');
    const coversDoor=o=>o.t==='planter'&&doors.some(b=>o.y===b.base+1&&[b.doorX-34,b.doorX+24].includes(o.x));
    for(const o of source.decors.filter(o=>o.t==='lamp')){
      const x=d.x+o.x,y=d.y+o.y;
      lightPools.push([x,y+2,82,41,.93]);
      bulbs.push([x,y-56,26]);
      if(o.y===410||o.y===590||o.y===920)banners.push([x,y-38]);
    }
    d.map={...source,decors:source.decors.filter(o=>o.t!=='fountain'&&!retiredSign(o)&&!coversDoor(o)&&!(replace&&replacedPlanter(o))),
      solids:[...solids,...relative],pedSolids:[...pedSolids,...relative]};
    for(const name of facades.values())image('downtown/'+name+'.png');
  }

  function shell(g,box,o){
    const key=facades.get(o.doorX);
    return !!key&&draw(g,'downtown/'+key+'.png',box.x,box.y,box.w,box.h);
  }

  const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const groundTiles={
    brick:{w:20,h:9,base:'#63504b',colors:['#ae8775','#a27a6d','#b18b78','#aa8274','#bb9882']},
    stone:{w:30,h:14,base:'#70655e',colors:['#b7a99a','#ac9e93','#b3a597','#ab9c8f','#c2b2a0']},
    setts:{w:14,h:9,base:'#514e4d',colors:['#84796c','#938677','#8b8075','#a19584','#7f7770']},
    grass:{w:16,h:16,base:'#365337',colors:['#425b39','#486543','#40593d','#4b6741','#405b3a']}
  };
  let groundLayer,lightLayer,eveningLayer,bulbGlow,reflectedLight;
  function groundTexture(g,kind){
    const {w,h,base,colors}=groundTiles[kind];
    const tile=makeCanvas(w*8,h*8),t=tile.getContext('2d');
    t.fillStyle=base;t.fillRect(0,0,tile.width,tile.height);
    for(let i=0;i<8;i++)for(let j=-1;j<8;j++){
      const n=((i*71+j*157+825)**2+19*i*j)>>>0;
      const x=j*w+(kind==='grass'?0:(i%2)*w/2),y=i*h;
      t.fillStyle=colors[n%colors.length];
      const line=kind==='grass'?0:1;
      t.fillRect(x+line,y+line,w-line,h-line);
      t.fillStyle=kind==='grass'?'#526b41':'#c1a08a';t.fillRect(x+3,y+2,2+n%5,1);
      t.fillStyle=kind==='grass'?'#334f37':'#867065';t.fillRect(x+7+n%5,y+h-3,2,1);
    }
    return g.createPattern(tile,'repeat');
  }

  function paintGround(){
    const layer=makeCanvas(frontage.w,frontage.h),g=layer.getContext('2d');
    g.translate(-frontage.x,-frontage.y);
    const patterns=Object.fromEntries(Object.keys(groundTiles).map(k=>[k,groundTexture(g,k)]));
    const fill=(kind,x,y,w,h)=>{
      const city=window.ROOKIE_V127_CITY;
      if(kind==='grass'&&city){city.bakeGrass(g,x,y,w,h);return;}
      g.fillStyle=patterns[kind];g.fillRect(x,y,w,h);
    };
    for(const r of surfaces)fill(...r);
    function garden(x,y,w,h){
      g.fillStyle='#4c413a';g.fillRect(x+1,y+3,w,h);
      g.fillStyle='#977d66';g.beginPath();g.roundRect(x,y,w,h,3);g.fill();
      g.fillStyle='#c7a88b';g.fillRect(x+3,y+1,w-6,2);
      g.save();g.beginPath();g.rect(x+4,y+4,w-8,h-9);g.clip();
      g.fillStyle='#2c4a35';g.fillRect(x+4,y+4,w-8,h-9);
      for(let i=6;i<w-4;i+=10)for(let j=5;j<h-4;j+=9){
        const n=((x+i*23+y+j*17)**2+49*i*j)>>>0,px=x+i+(n%5)-2,py=y+j+(n%3)-1;
        g.fillStyle='#21372a';g.fillRect(px-4,py+1,10,6);
        g.fillStyle=['#38603a','#446837','#536f39','#657945','#3f663d'][n%5];
        g.fillRect(px-4,py-3,9,7);g.fillRect(px-5,py-1,11,4);
        g.fillStyle='#77894c';g.fillRect(px-1,py-3,2+n%3,2);
        if(n%5<2){
          g.fillStyle=n%2?'#a53e58':'#b48949';g.fillRect(px-1,py-2,4,4);
          g.fillStyle=n%2?'#e68190':'#e5b477';g.fillRect(px,py-2,2,2);
        }
      }
      g.restore();
      g.fillStyle='#c7a88b';g.fillRect(x+2,y+h-4,w-4,2);
    }
    // Beds and paved walks shape the spaces behind the buildings and along the civic frontage.
    for(const r of [[5460,1350,46,98],[5695,1354,25,101],[5520,1346,160,22],
                    [6345,1352,35,197],[6448,1352,72,78],[6448,1457,68,89],
                    [5125,1974,56,137],[5489,2162,196,24],[6146,2170,34,86]])garden(...r);
    for(const [x,y,w,h] of [[5513,1361,178,101],[6383,1350,60,239],[5482,2071,217,89]]){
      g.lineWidth=2;g.strokeStyle='#d2ad89';g.strokeRect(x+.5,y+.5,w-1,h-1);
    }
    for(const [x,y,w,h] of [[5502,1964,162,168],[5948,1956,209,160],[5078,1295,632,26],[5938,1295,584,26]]){
      if(y===1295)fill('grass',x,y,w,h);
      g.strokeStyle='#776655';g.lineWidth=5;g.strokeRect(x,y,w,h);
      g.strokeStyle='#c3a487';g.lineWidth=2;g.strokeRect(x+2,y+2,w-4,h-4);
    }
    // Raised planting beds border the paving in the reference, with gates at the two walks.
    for(const [x,y,w] of [[5080,2254,207],[5391,2254,277],[5923,2254,363],[6374,2254,159]]){
      g.fillStyle='#665748';g.fillRect(x,y,w,27);
      fill('grass',x+4,y+3,w-8,19);
      g.fillStyle='#d0ad89';g.fillRect(x,y, w,2);g.fillRect(x,y+25,w,2);
      for(let n=11;n<w-5;n+=13){
        g.fillStyle=['#a95158','#d39670','#6e8548','#c46d75'][(n+x)%4];
        g.fillRect(x+n,y+4+n%11,3,3);
      }
    }
    g.save();g.beginPath();g.ellipse(6036,2038,107,92,0,0,Math.PI*2);g.clip();
    fill('stone',5929,1946,214,184);g.restore();
    for(const [rx,ry,color,w] of [[108,93,'#6e685c',6],[104,89,'#e4c19b',4],[95,80,'#866c5a',2]]){
      g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.ellipse(6036,2038,rx,ry,0,0,Math.PI*2);g.stroke();
    }
    // Broad, shallow civic steps visually join the unchanged doorway to the sidewalk.
    for(let i=0;i<4;i++){
      const w=98+i*8,x=6176-w/2,y=1629+i*5;
      g.fillStyle=i%2?'#bda38a':'#d3ba9f';g.fillRect(x,y,w,5);
      g.fillStyle='#857265';g.fillRect(x,y+4,w,1);
    }
    for(const [x,y,w] of [[5087,1688,608],[5943,1688,573],[5082,1880,628],[5940,1880,578]]){
      g.fillStyle='#755c50';g.fillRect(x,y,w,3);
      g.fillStyle='#d2ad91';g.fillRect(x,y+3,w,2);
      g.fillStyle='#654c43';for(let xx=x+18;xx<x+w-5;xx+=40)g.fillRect(xx,y+1,1,3);
    }
    return layer;
  }

  function paintLighting(){
    const c=makeCanvas(frontage.w,frontage.h),g=c.getContext('2d');
    const shade=g.createLinearGradient(0,0,c.width,0);
    shade.addColorStop(0,'rgba(19,26,46,0)');shade.addColorStop(.08,'rgba(19,26,46,.13)');
    shade.addColorStop(.92,'rgba(19,26,46,.13)');shade.addColorStop(1,'rgba(19,26,46,0)');
    g.fillStyle=shade;g.fillRect(0,0,c.width,1010);
    g.globalCompositeOperation='destination-in';
    const fade=g.createLinearGradient(0,0,0,1010);
    fade.addColorStop(0,'transparent');fade.addColorStop(.09,'black');
    fade.addColorStop(.91,'black');fade.addColorStop(1,'transparent');
    g.fillStyle=fade;g.fillRect(0,0,c.width,c.height);
    g.globalCompositeOperation='source-over';
    for(const [x,y,rx,ry,power] of lightPools){
      g.save();g.translate(x-frontage.x,y-frontage.y);g.scale(rx,ry);
      const glow=g.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,`rgba(255,189,87,${power*.44})`);
      glow.addColorStop(.43,`rgba(255,159,66,${power*.24})`);
      glow.addColorStop(1,'rgba(255,137,61,0)');
      g.fillStyle=glow;g.fillRect(-1,-1,2,2);g.restore();
    }
    return c;
  }

  function ground(g,view){
    if(!intersects(view,frontage))return;
    groundLayer??=paintGround();
    g.drawImage(groundLayer,frontage.x,frontage.y);
  }

  function streetDetails(g,view,kit,zoom){
    if(!intersects(view,bounds))return;
    for(const c of crossings){
      if(intersects(view,{x:c.x-84,y:c.y-84,w:168,h:168})){
        kit?.drawRoadDecal(g,'crosswalk',c.x,c.y,1,c.axis==='h'?Math.PI/2:0,[c.span,27]);
        if(zoom>.35)for(const side of [-1,1]){
          const x=(c.axis==='v'?c.x+88*side:c.x)-7,y=(c.axis==='h'?c.y+88*side:c.y)-6;
          g.save();g.fillStyle='#a17c4c';g.fillRect(x,y,14,12);
          g.fillStyle='#deba75';for(let row=0;row<2;row++)for(let col=0;col<3;col++)g.fillRect(x+2+col*4,y+2+row*5,2,2);
          g.restore();
        }
      }
    }
    if(zoom<.16)return;
    lightLayer??=paintLighting();
    g.drawImage(lightLayer,frontage.x,frontage.y);
  }

  function glow(g,view,zoom){
    if(zoom<.22||!intersects(view,bounds))return;
    if(!eveningLayer){
      eveningLayer=makeCanvas(bounds.w,bounds.h);
      const c=eveningLayer.getContext('2d');
      c.fillStyle='rgba(29,34,57,.22)';c.fillRect(0,0,bounds.w,bounds.h);
      c.globalCompositeOperation='destination-in';
      for(const [w,h,extent] of [[bounds.w,0,bounds.w],[0,bounds.h,bounds.h]]){
        const fade=c.createLinearGradient(0,0,w,h);
        fade.addColorStop(0,'transparent');fade.addColorStop(80/extent,'black');
        fade.addColorStop(1-80/extent,'black');fade.addColorStop(1,'transparent');
        c.fillStyle=fade;c.fillRect(0,0,bounds.w,bounds.h);
      }
      c.globalCompositeOperation='destination-out';
      for(const [x,y,w,h] of [[5296,1556,182,108],[5616,1583,103,71],[6176,1534,168,127],
        [5336,2071,137,100],[6326,2087,141,88],[6036,2042,86,80]]){
        c.save();c.translate(x-bounds.x,y-bounds.y);c.scale(w,h);
        const open=c.createRadialGradient(0,0,.12,0,0,1);open.addColorStop(0,'rgba(0,0,0,.86)');open.addColorStop(1,'transparent');
        c.fillStyle=open;c.fillRect(-1,-1,2,2);c.restore();
      }
    }
    g.drawImage(eveningLayer,bounds.x,bounds.y);
    for(const [x,y] of banners){
      if(!intersects(view,{x,y:y-8,w:22,h:36}))continue;
      g.save();g.translate(x,y);
      g.fillStyle='#b99b67';g.fillRect(0,-6,21,2);
      g.beginPath();g.moveTo(8,-3);g.lineTo(21,-3);g.lineTo(21,21);g.lineTo(14,27);g.lineTo(8,23);g.closePath();
      g.fillStyle='#153c64';g.fill();g.lineWidth=1;g.strokeStyle='#8eb0be';g.stroke();
      g.fillStyle='#d8b66e';g.fillRect(11,14,7,2);g.fillRect(13,8,3,6);g.restore();
    }
    if(!bulbGlow){
      bulbGlow=makeCanvas(48,48);
      const c=bulbGlow.getContext('2d'),halo=c.createRadialGradient(24,24,0,24,24,24);
      halo.addColorStop(0,'rgba(255,226,137,.67)');halo.addColorStop(.2,'rgba(255,188,78,.40)');
      halo.addColorStop(.48,'rgba(244,149,69,.20)');halo.addColorStop(1,'rgba(238,115,42,0)');
      c.fillStyle=halo;c.fillRect(0,0,48,48);
      reflectedLight=makeCanvas(80,80);
      const floor=reflectedLight.getContext('2d'),shine=floor.createRadialGradient(40,40,0,40,40,40);
      shine.addColorStop(0,'rgba(244,165,67,.25)');shine.addColorStop(.37,'rgba(254,147,52,.13)');
      shine.addColorStop(1,'rgba(245,111,40,0)');floor.fillStyle=shine;floor.fillRect(0,0,80,80);
    }
    g.save();g.globalCompositeOperation='screen';
    for(const [x,y,rx,ry] of lightPools)if(intersects(view,{x:x-rx,y:y-ry,w:2*rx,h:2*ry})){
      g.drawImage(reflectedLight,x-rx,y-ry,rx*2,ry*2);
    }
    for(const [x,y,r] of bulbs)if(intersects(view,{x:x-r,y:y-r,w:2*r,h:2*r})){
      g.drawImage(bulbGlow,x-r,y-r,r*2,r*2);
    }
    g.restore();
  }

  function ownsCrossing(c){
    return crossings.some(d=>d.axis===c.axis&&Math.abs(d.x-c.x)<105&&Math.abs(d.y-c.y)<96);
  }
  function skipsDash(axis,x,y){
    return crossings.some(c=>c.axis===axis&&(axis==='h'?Math.abs(c.x-x)<31&&Math.abs(c.y-y)<22:
      Math.abs(c.y-y)<31&&Math.abs(c.x-x)<22));
  }

  window.ROOKIE_DOWNTOWN_ART=Object.freeze({
    install,shell,ground,streetDetails,glow,ownsCrossing,skipsDash,paths,
    paintProp:(g,p)=>draw(g,p.file,p.x,p.y,p.w,p.h),
    points:(view,zoom)=>props.filter(p=>(zoom>=.16||p.h>=95||p.kind==='rail'||p.kind==='gardenWall')&&intersects(view,p)),
    qa:()=>({props:props.length,rejected:[...rejected],loaded:[...images].filter(([,im])=>im.naturalWidth).map(([file])=>file),
      failed:[...images].filter(([,im])=>im.complete&&!im.naturalWidth).map(([file])=>file)})
  });
})();
