/* Connected Midtown garden court and Harbor Avenue storefront details. */
(() => {
  'use strict';
  if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;

  const greenway={zone:'precinct-greenway',x:2296,y:1132,w:922,h:603};
  // Paths, real pedestrian routes and the tire surface use the same curves.
  function walk(start,curves,width){
    const shape=new Path2D(),points=[start];
    let [x,y]=start;
    shape.moveTo(x,y);
    for(const [a,b,c,d,endX,endY] of curves){
      shape.bezierCurveTo(a,b,c,d,endX,endY);
      const steps=Math.ceil((Math.hypot(a-x,b-y)+Math.hypot(c-a,d-b)+Math.hypot(endX-c,endY-d))/13);
      for(let n=1;n<=steps;n++){
        const t=n/steps,q=1-t;
        points.push([q*q*q*x+3*q*q*t*a+3*q*t*t*c+t*t*t*endX,
          q*q*q*y+3*q*q*t*b+3*q*t*t*d+t*t*t*endY]);
      }
      x=endX;y=endY;
    }
    return {shape,points,width};
  }
  const heart=walk([2538,1354],[
    [2489,1284,2412,1267,2366,1307],
    [2333,1337,2329,1371,2338,1410],
    [2353,1485,2447,1554,2538,1618],
    [2629,1554,2723,1485,2738,1410],
    [2748,1354,2726,1311,2676,1290],
    [2626,1269,2573,1301,2538,1354]
  ],64);
  heart.shape.closePath();
  const south=walk([2538,1618],[
    [2547,1636,2557,1650,2567,1660],[2589,1679,2607,1691,2607,1725]
  ],57);
  const precinctEntry=walk([2300,1640],[
    [2399,1640,2479,1640,2567,1660]
  ],49);
  const storeEntry=walk([2567,1660],[
    [2660,1678,2758,1683,2860,1699],[2913,1711,2960,1707,3019,1707]
  ],50);
  const gardenEntry=walk([2676,1290],[
    [2734,1285,2708,1327,2760,1317],[2829,1300,2910,1275,2960,1278],
    [2991,1266,3009,1221,3038,1204],[3093,1179,3150,1193,3183,1229]
  ],44);
  const cafeEntry=walk([2738,1410],[
    [2741,1431,2747,1454,2770,1467],[2781,1474,2783,1514,2781,1538]
  ],42);
  const westBench=walk([2338,1410],[[2373,1418,2395,1436,2433,1436]],33);
  const eastBench=walk([2738,1410],[[2709,1419,2689,1436,2656,1436]],33);
  const greenwayPaths=[heart,south,precinctEntry,storeEntry,gardenEntry,cafeEntry,westBench,eastBench];
  const terraces=[
    {x:2402,y:1383,w:99,h:64},{x:2580,y:1383,w:100,h:64},{x:2748,y:1438,w:135,h:202}
  ];
  const greenwayLayout=[
    ['canopy',2344,1263],['flamboyan',2412,1235],['bed',2409,1252],['bed',2652,1245],
    ['roundTree',2730,1259],['flowers',2590,1244],['flowers',2491,1260],
    ['lantern',2313,1586],['flamboyan',2307,1510],['bed',2325,1543],['flowers',2317,1563],
    ['bench',2452,1420],['bench',2630,1420],['pot',2404,1434],['pot',2679,1431],
    ['lantern',2412,1381],['lantern',2601,1447],['flowers',2466,1455],['flowers',2602,1455],
    ['bed',2500,1501],['bed',2576,1501],['shrub',2513,1531],['shrub',2564,1531],
    ['lantern',2468,1589],['lantern',2617,1584],['flowers',2504,1578],['flowers',2570,1578],
    ['rail',2391,1679],['bed',2389,1696],['lantern',2473,1686],['lantern',2642,1645],
    ['coffee',2841,1489],['menu',2856,1515],['pot',2757,1556],['umbrella',2831,1550],
    ['umbrella',2793,1605],['bench',2843,1622],['lantern',2865,1580],['bike',2814,1651],
    ['bed',2828,1449],['flowers',2776,1444],['flamboyan',2870,1395],
    ['canopy',2804,1248],['roundTree',2909,1217],['bed',2836,1267],
    ['shrub',2809,1360],['bed',2898,1340],['roundTree',2940,1219],
    ['bed',2994,1341],['flowers',3023,1158],['roundTree',3072,1150],
    ['shrub',3177,1266],['lantern',3112,1252]
  ];
  const parcels=[greenway,
    {zone:'cafe',x:3506,y:1270,w:225,h:395},
    {zone:'terraces',x:3106,y:2257,w:830,h:198},
    {zone:'garden',x:4162,y:2634,w:653,h:458},
    {zone:'north-shops',x:2850,y:1262,w:660,h:170},
    {zone:'greenway',x:3048,y:1058,w:785,h:236},
    {zone:'market',x:2860,y:1860,w:1290,h:396},
    {zone:'transit',x:4369,y:2339,w:465,h:125},
    {zone:'promenade',x:4162,y:3084,w:657,h:74},
    {zone:'north-aprons',x:2844,y:1570,w:1277,h:141},
    {zone:'repair-apron',x:4369,y:1639,w:462,h:72}
  ];
  const tiles={
    brick:'precinct9-ground-phase5/paver_brick.png',
    stone:'precinct9-ground-phase5/paver_stone_var.png'
  };
  const furnishing={
    pavilion:['midtown/garden-pavilion.png',184,151,[[-74,11,9],[74,11,9],[-38,11,9,15],[38,11,9,15],[0,51,11,14]]],
    fountain:['downtown/civic-fountain.png',114,100,[[0,86,39,2]]],
    wall:['downtown/civic-garden-wall.png',136,42,[[0,120,11]]],
    rail:['downtown/flower-rail.png',119,22,[[0,111,10]]],
    bloom:['foundry-row/street_reference_bloomtree.png',88,105,[[0,15,12]]],
    flamboyan:['foundry-row/street_reference_flamboyantree.png',110,99,[[0,18,14]]],
    bed:['foundry-row/street_reference_bed.png',75,33,[[0,62,11]]],
    planter:['foundry-row/street_finish_planter.png',75,22,[[0,65,10]]],
    bench:['foundry-row/street_reference_bench.png',73,35,[[0,57,11]]],
    lantern:['foundry-row/street_finish_lantern.png',22,77,[[0,10,11]]],
    umbrella:['downtown/cafe-terrace.png',63,62,[[0,40,18]]],
    pot:['foundry-row/street_reference_pots.png',43,27,[[0,31,11]]],
    marketSign:['downtown/city-plaque.png',147,43,[[0,119,13]]],
    gate:['midtown/greenway-gate.png',177,91,[[-69,26,14],[69,26,14]]],
    market:['midtown/market-awning.png',204,83,[[0,171,25,5]]],
    transit:['midtown/transit-shelter.png',196,95,[[-87,11,10],[87,11,10],[0,86,14,10],[-63,22,16,12]]],
    produce:['foundry-row/street_reference_produce.png',59,36,[[0,47,15]]],
    menu:['foundry-row/street_reference_menu.png',22,37,[[0,13,10]]],
    bin:['foundry-row/street_reference_vending.png',24,42,[[0,15,11]]],
    flag:['foundry-row/street_reference_pr_flag.png',23,43,[]],
    canopy:['exterior/shade_tree.webp',103,112,[[0,17,13,2]]],
    roundTree:['community-walk/tree_round.png',82,88,[[0,16,12,2]]],
    shrub:['community-walk/shrub.png',38,27,[[0,26,9]]],
    flowers:['community-walk/flower_patch.png',48,22,[]],
    coffee:['foundry-row/street_market_cart.png',76,78,[[0,62,19]]],
    bike:['foundry-row/street_bike_rack.png',65,43,[[0,55,13]]],
    water:[null,26,34,[[0,18,13]]]
  };
  const placements=[
    ['wall',2975,1323],['bloom',3070,1341],['bed',3120,1308],
    ['lantern',3179,1331],['bench',3235,1328],['bed',3398,1300],
    ['bloom',3437,1330],['wall',3357,1348],['pot',3465,1367],
    ['gate',3618,1302],['lantern',3544,1334],['bloom',3680,1368],
    ['bench',3630,1468],['umbrella',3670,1578],['bed',3690,1634],
    ['pot',3537,1474],['planter',3671,1502],
    ['lantern',3177,2410],['bloom',3222,2414],['rail',3304,2412],
    ['bench',3380,2430],['planter',3471,2428],['lantern',3567,2418],
    ['bed',3703,2426],['bloom',3811,2379],['bench',3844,2426],['bed',3903,2376],
    ['pot',3410,2265],['umbrella',3565,2349],['lantern',3890,2303],
    ['pavilion',4649,2774],['fountain',4567,2953],
    ['wall',4490,2670],['bed',4597,2678],['bloom',4736,2688],
    ['lantern',4498,2721],['lantern',4770,2757],
    ['planter',4465,2755],['bench',4770,2846],['bed',4785,2867],
    ['bench',4519,2850],['umbrella',4341,2950],['umbrella',4410,2960],
    ['pot',4268,2965],['bed',4223,2999],['lantern',4405,3010],
    ['bloom',4749,2956],['bench',4738,3020],['planter',4770,3059],
    ['lantern',4646,3006],['bed',4630,3034],
    ['rail',4227,3068],['marketSign',4702,3075],
    ['market',3200,1941],['produce',3084,1933],['menu',3308,1907],
    ['lantern',3075,1908],['flag',3075,1862],['pot',3389,1927],
    ['rail',3498,1946],['lantern',3547,1968],['flag',3547,1921],
    ['bed',3835,1926],['bloom',3877,1958],['menu',3895,2263],
    ['transit',4602,2411],['lantern',4477,2425],['flag',4477,2378],
    ['bin',4748,2421],['pot',4777,2430],
    ['rail',4272,3146],['rail',4410,3146],['lantern',4503,3140],
    ['wall',4620,3147],['rail',4747,3147],
    ['flag',2969,1646],['flag',3525,1645],['flag',4094,1645],
    ['canopy',3134,1132],['roundTree',3220,1094],['shrub',3093,1171],
    ['flowers',3165,1110],['flowers',3144,1236],['roundTree',3095,1243],
    ['canopy',3334,1189],['roundTree',3453,1188],['flowers',3295,1203],
    ['bench',3460,1220],['flowers',3437,1236],['shrub',3381,1247],
    ['canopy',3538,1186],['flowers',3555,1224],['lantern',3601,1145],
    ['canopy',3748,1111],['roundTree',3778,1197],['shrub',3729,1234],
    ['canopy',3720,1261],['flowers',3744,1210],['flowers',3677,1250]
  ];
  function shuttle(id,name,style,line,route,role,rest){
    return {id,name,style,line,route,role,stops:{0:1,[route.length-1]:rest}};
  }
  const uTurn=heart.points.findIndex(([x,y])=>x===2538&&y===1618);
  const northBranch=heart.points.findIndex(([x,y])=>x===2676&&y===1290);
  const junction=south.points.findIndex(([x,y])=>x===2567&&y===1660);
  const paths=Object.freeze([
    shuttle('greenway-shopper','Market shopper',3,'I cut through the heart walk after picking up groceries.',
      storeEntry.points.slice().reverse().concat(south.points.slice(junction+1).filter(([,y])=>y<=1697)),'shopper',1.4),
    shuttle('precinct-patrol','Patrol officer',0,'I’m taking the heart walk back to the precinct.',
      precinctEntry.points.slice(3).concat(south.points.slice(0,junction).reverse(),heart.points.slice(uTurn+1,northBranch+1),gardenEntry.points.slice(1)),null,1.8),
    shuttle('greenway-coffee','Coffee customer',2,'I stop here for coffee before work.',
      cafeEntry.points.slice(1),'office_worker',4.5),

    {id:'market-walk',name:'Market shopper',x:3164,y:1974,x2:3242,y2:1974,line:'I always pick up something fresh on Harbor Avenue.'},
    {id:'garden-walk',name:'Garden visitor',x:4360,y:3114,x2:4498,y2:3114,line:'I’m taking the garden walk down toward Bayview.'}
  ]);
  const signs=new Map([
    ['HARBOR MART',[3019,1577,132,'HARBOR MART']],
    ['HARBOR CAFÉ',[3383,1478,134,'HARBOR CAFÉ']],
    ['HARBOR AUTO REPAIR',[4620,1506,210,'HARBOR AUTO REPAIR']],
    ['HARBOR PIZZA',[3750,2096,150,'HARBOR PIZZA',true]],
    ['NEIGHBORHOOD DELI',[4298,2765,126,'NEIGHBORHOOD DELI',true]]
  ]);
  // Use the full width of the original wide facades rather than the taller
  // atlas substitutes. Crop the visible art before scaling the world box.
  const nativeFacades={
    motel:{file:'midtown/motel.webp',crop:[114,94,1311,798],door:.50,caption:'MIDTOWN MOTEL'},
    garage:{file:'midtown/repair_garage.webp',crop:[172,85,1188,795],door:.89,caption:'HARBOR AUTO REPAIR'}
  };
  const streetBlock={x:2850,y:862,w:2015,h:1620};
  const frontages=[],streetLamps=[],frontageQA=[],frontageByBuilding=new WeakMap();
  const imageCache=new Map(),props=[],rejected=[],lights=[],greenwaySolids=[];
  const overlaps=(a,b,pad=0)=>a.x<b.x+b.w+pad&&a.x+a.w>b.x-pad&&a.y<b.y+b.h+pad&&a.y+a.h>b.y-pad;

  function load(file){
    if(!imageCache.has(file)){
      const image=new Image();
      image.decoding='async';
      image.src='./assets/'+file;
      imageCache.set(file,image);
    }
    return imageCache.get(file);
  }

  // Keep furniture feet outside the paved clear width. Broad artwork can
  // overhang the edge, and flush trim remains walkable.
  function crossesWalk(box){
    return greenwayPaths.some(({width,points})=>points.some(([x,y])=>
      overlaps(box,{x:x-width/2+5,y:y-width/2+5,w:width-10,h:width-10})));
  }

  function install(district,roads){
    if(!district||props.length)return;
    const {x,y}=district;
    const map=alignFrontages(district);
    for(const o of map.decors){
      if(![o.role,o.img].includes('lamp')&&o.file!=='community-walk/lamp.png')continue;
      const lamp={x:x+o.x+(o.t==='mtprop'?12:0),y:y+(o.dy??o.y)};
      if(inStreetBlock(lamp.x,lamp.y)&&!streetLamps.some(p=>Math.hypot(p.x-lamp.x,p.y-lamp.y)<21))
        streetLamps.push(lamp);
    }
    const toWorld=b=>({...b,x:b.x+x,y:b.y+y});
    const occupied=[...(map.solids||[]),...(map.pedSolids||[])].map(toWorld);
    const entrances=(map.spots||[]).map(p=>({x:x+p.x-29,y:y+p.y-27,w:58,h:54}));
    const additions=[];
    for(const placement of [...placements,...greenwayLayout]){
      const [kind,cx,base]=placement,entry=greenwayLayout.includes(placement);
      const [file,w,h,supports]=furnishing[kind];
      const boxes=supports.map(([ox,bw,bh,offset=0])=>({x:cx+ox-bw/2,y:base-bh-offset,w:bw,h:bh}));
      const reason=boxes.some(b=>roads.some(r=>overlaps(b,r,24)))?'road':
        boxes.some(b=>entrances.some(e=>overlaps(b,e)))?'entrance':
        boxes.some(b=>occupied.some(o=>overlaps(b,o,3))||additions.some(o=>overlaps(b,o,3))||greenwaySolids.some(o=>overlaps(b,o,3)))?'solid':'';
      if(reason){rejected.push({kind,cx,base,reason});continue;}
      if(entry&&boxes.some(crossesWalk)){rejected.push({kind,cx,base,reason:'walk'});continue;}
      (entry?greenwaySolids:additions).push(...boxes);
      props.push({kind,file,x:cx-w/2,y:base-h,w,h,depth:base,boxes,greenway:entry});
      if(['lantern','pavilion','gate','market','transit'].includes(kind))lights.push({x:cx,y:base,rx:w>=170?88:54,ry:33});
      if(file)load(file);
    }
    Object.values(tiles).forEach(load);
    const local=additions.map(b=>({...b,x:b.x-x,y:b.y-y}));
    district.map={...map,solids:[...map.solids,...local],pedSolids:[...(map.pedSolids||map.solids),...local]};
  }

  function inStreetBlock(x,y){
    return overlaps(streetBlock,{x,y,w:1,h:1});
  }

  function alignFrontages(district){
    const {map,x,y}=district,buildings=new Map(),colliders=new Map();
    for(const o of map.decors){
      if(o.t!=='mtbldg'||o.dy>1100)continue;
      const spec=nativeFacades[o.img];
      let building=o;
      if(spec){
        const matches=b=>Math.abs(b.x-o.bx-4)<.01&&Math.abs(b.y-o.btop-4)<.01&&
          Math.abs(b.w-o.bw+8)<.01&&Math.abs(b.h-o.bh+4)<.01;
        const matchesByLayer=[map.solids,map.pedSolids].map(layer=>layer.filter(matches));
        if(matchesByLayer.every(layer=>layer.length===1)){
          const bh=Math.round(o.bw*spec.crop[3]/spec.crop[2]);
          const bx=o.doorX-o.bw*spec.door,btop=o.dy-bh;
          building={...o,bx,bh,btop,cx:bx+o.bw/2};
          buildings.set(o,building);
          for(const [wall] of matchesByLayer)
            colliders.set(wall,{...wall,x:bx+4,y:btop+4,w:o.bw-8,h:bh-4});
          frontageByBuilding.set(building,spec);
          frontageQA.push({name:o.name,previous:{x:o.bx,y:o.btop,w:o.bw,h:o.bh},
            current:{x:bx,y:btop,w:o.bw,h:bh},entrance:{x:x+o.doorX,y:y+o.dy}});
          load(spec.file);
        }else frontageQA.push({name:o.name,matches:matchesByLayer.map(layer=>layer.length)});
      }
      frontages.push({x:x+building.bx,y:y+building.btop,w:building.bw,h:building.bh,
        doorX:x+building.doorX,base:y+building.dy,key:building.img});
    }
    return {...map,decors:map.decors.map(o=>buildings.get(o)||o),
      solids:map.solids.map(b=>colliders.get(b)||b),pedSolids:map.pedSolids.map(b=>colliders.get(b)||b)};
  }

  const duskFacades=new WeakMap();
  function paintBuilding(g,o,b,atlas){
    if(o.t!=='mtbldg'||o.dy>1100)return false;
    const spec=frontageByBuilding.get(o),image=spec?load(spec.file):atlas;
    if(!image||(spec&&(!image.complete||!image.naturalWidth)))return false;
    const w=Math.round(b.w),h=Math.round(b.h);
    let canvas=duskFacades.get(o);
    if(!canvas){
      canvas=Object.assign(document.createElement('canvas'),{width:w,height:h});
      const paint=canvas.getContext('2d');
      paint.imageSmoothingEnabled=false;
      if(spec)paint.drawImage(image,...spec.crop,0,0,w,h);
      else paint.drawImage(image,0,0,w,h);
      paint.globalCompositeOperation='source-atop';
      const shade=paint.createLinearGradient(0,0,0,h);
      shade.addColorStop(0,'rgba(12,27,49,.39)');shade.addColorStop(.52,'rgba(19,31,52,.28)');
      shade.addColorStop(1,'rgba(14,22,39,.16)');
      paint.fillStyle=shade;paint.fillRect(0,0,w,h);
      paint.globalCompositeOperation='screen';
      const accent=(x,y,rx,ry)=>drawGlow(paint,x,y,rx,ry);
      if(o.img==='garage'){
        for(const fraction of [.23,.60]){
          const x=w*fraction,y=h*.665;
          accent(x,y+11,w*.19,h*.25);
          paint.fillStyle='#ffd293';paint.fillRect(Math.round(x)-5,Math.round(y),10,2);
          paint.fillStyle='#ffad5b';paint.fillRect(Math.round(x)-3,Math.round(y)+2,6,1);
        }
        accent(w*.89,h*.84,w*.09,h*.13);
      }else if(o.img==='motel'){
        for(const x of [.29,.50,.71]){accent(w*x,h*.58,w*.09,h*.09);accent(w*x,h*.86,w*.10,h*.10);}
      }else{
        for(const x of [.23,.50,.77])accent(w*x,h*.87,w*.20,h*.15);
      }
      duskFacades.set(o,canvas);
    }
    g.save();g.imageSmoothingEnabled=false;g.drawImage(canvas,b.x,b.y,b.w,b.h);
    if(spec){
      const width=o.img==='garage'?183:129,x=b.x+b.w*(o.img==='garage'?.46:.5);
      const y=b.y+b.h*(o.img==='garage'?.55:.49);
      g.fillStyle='#18262d';g.fillRect(x-width/2,y-10,width,24);
      g.strokeStyle='#a27c4a';g.lineWidth=1;g.strokeRect(x-width/2+.5,y-9.5,width-1,23);
      g.font='800 15px "Barlow Condensed",sans-serif';g.textAlign='center';
      g.fillStyle='#ffdea1';g.textBaseline='middle';g.fillText(spec.caption,x,y+2,width-14);
    }
    g.restore();return true;
  }

  let warmGlow,duskLayer,courtLayer;
  const serviceCourts=[
    {x:3754,y:1392,w:331,h:58,parking:false},
    {x:4438,y:1359,w:304,h:107,parking:true}
  ];

  // Ground markings occupy the recovered space behind the shallower facades.
  // They use the road kit's visual convention and require no solid geometry.
  function serviceGround(g,view){
    const lotBounds={x:3754,y:1359,w:988,h:107};
    if(!overlaps(view,lotBounds))return;
    if(!courtLayer){
      const asphalt=load('roadway/asphalt_worn.png');
      if(!asphalt.complete)return;
      courtLayer=Object.assign(document.createElement('canvas'),{width:lotBounds.w,height:lotBounds.h});
      const paint=courtLayer.getContext('2d');
      paint.translate(-lotBounds.x,-lotBounds.y);
      for(const {x,y,w,h,parking} of serviceCourts){
        paint.fillStyle='#8a7e6d';paint.fillRect(x,y,w,h);
        paint.fillStyle='#aca08b';paint.fillRect(x+2,y+2,w-4,2);
        paint.fillStyle=asphalt.naturalWidth?paint.createPattern(asphalt,'repeat'):'#46494a';
        paint.fillRect(x+4,y+4,w-8,h-8);
        paint.strokeStyle=parking?'#ae955e':'#877f65';paint.lineWidth=2;
        if(parking){
          for(let stall=x+19;stall<x+w-45;stall+=67){
            paint.beginPath();paint.moveTo(stall,y+h-10);paint.lineTo(stall,y+11);
            paint.lineTo(stall+54,y+11);paint.lineTo(stall+54,y+h-10);paint.stroke();
            paint.fillStyle='#978e7e';paint.fillRect(stall+13,y+16,28,3);
          }
        }else{
          for(let i=0;i<6;i++)paint.strokeRect(x+12+i*53,y+7,35,5);
          paint.fillStyle='#5b5b53';paint.fillRect(x+8,y+h-10,w-16,4);
        }
      }
    }
    g.drawImage(courtLayer,lotBounds.x,lotBounds.y);
  }
  function drawGlow(g,x,y,rx,ry){
    if(!warmGlow){
      warmGlow=Object.assign(document.createElement('canvas'),{width:96,height:96});
      const ctx=warmGlow.getContext('2d'),glow=ctx.createRadialGradient(48,48,0,48,48,48);
      glow.addColorStop(0,'rgba(255,184,88,.58)');
      glow.addColorStop(.19,'rgba(245,155,52,.41)');
      glow.addColorStop(.52,'rgba(220,109,28,.15)');
      glow.addColorStop(1,'rgba(171,86,24,0)');
      ctx.fillStyle=glow;ctx.fillRect(0,0,96,96);
    }
    g.drawImage(warmGlow,x-rx,y-ry,rx*2,ry*2);
  }

  function dusk(g,view){
    if(!overlaps(view,streetBlock))return;
    serviceGround(g,view);
    const {x,y,w,h}=streetBlock;
    if(!duskLayer){
      duskLayer=Object.assign(document.createElement('canvas'),{width:Math.ceil(w/4),height:Math.ceil(h/4)});
      const layer=duskLayer.getContext('2d');
      layer.scale(duskLayer.width/w,duskLayer.height/h);
      const grade=layer.createLinearGradient(0,0,0,h);
      for(const [at,alpha] of [[0,0],[.13,.40],[.35,.39],[.58,.28],[.80,.30],[1,0]])
        grade.addColorStop(at,`rgba(12,24,42,${alpha})`);
      layer.fillStyle=grade;layer.fillRect(0,0,w,h);
      layer.globalCompositeOperation='destination-in';
      const edge=layer.createLinearGradient(0,0,w,0);
      for(const [at,alpha] of [[0,0],[.10,1],[.89,1],[1,0]])
        edge.addColorStop(at,`rgba(0,0,0,${alpha})`);
      layer.fillStyle=edge;layer.fillRect(0,0,w,h);
    }
    g.save();
    g.imageSmoothingEnabled=true;g.drawImage(duskLayer,x,y,w,h);
    for(const f of frontages){
      if(!overlaps(view,f,95))continue;
      // All structures cast in the same direction as the storefront light.
      g.beginPath();g.moveTo(f.x+f.w*.47,f.y+3);g.lineTo(f.x+f.w+47,f.y-25);
      g.lineTo(f.x+f.w+64,f.base+17);g.lineTo(f.x+f.w*.14,f.base+15);g.closePath();
      g.fillStyle='rgba(9,17,29,.24)';g.fill();
      g.fillStyle='rgba(11,18,23,.32)';g.fillRect(f.x+3,f.base-3,f.w-1,10);
      drawGlow(g,f.doorX,f.base+11,f.key==='garage'?54:66,34);
      if(f.key==='garage')for(const fraction of [.23,.60])drawGlow(g,f.x+f.w*fraction,f.base+6,82,36);
      if(f.key==='motel')for(const fraction of [.23,.75])drawGlow(g,f.x+f.w*fraction,f.base+6,65,33);
    }
    for(const lamp of streetLamps){
      if(!overlaps(view,{...lamp,w:1,h:1},95))continue;
      g.fillStyle='rgba(11,18,29,.20)';g.beginPath();g.ellipse(lamp.x+15,lamp.y+3,22,5,-.24,0,Math.PI*2);g.fill();
      drawGlow(g,lamp.x,lamp.y+2,73,39);
    }
    for(const lamp of lights)if(inStreetBlock(lamp.x,lamp.y)&&overlaps(view,{...lamp,w:1,h:1},95))
      drawGlow(g,lamp.x,lamp.y,lamp.rx*1.24,lamp.ry*1.25);
    g.restore();
  }

  function paintProp(g,p){
    if(p.kind==='water'){
      g.save();g.translate(p.x,p.y);
      for(const [x,y,w,h,c] of [[4,26,18,8,'#403a37'],[5,11,16,18,'#496473'],[7,12,4,15,'#87a9b0'],[2,7,22,7,'#213949'],[3,5,20,6,'#8aa5a3'],[6,6,12,3,'#355362'],[15,1,4,6,'#ddbf7e'],[14,4,2,3,'#b2dde3']]){
        g.fillStyle=c;g.fillRect(x,y,w,h);
      }
      g.restore();return;
    }
    const image=load(p.file);
    if(!image.complete||!image.naturalWidth)return;
    g.save();
    g.imageSmoothingEnabled=false;
    if(inStreetBlock(p.x+p.w/2,p.depth)){
      g.fillStyle='rgba(9,17,27,.24)';g.beginPath();
      g.ellipse(p.x+p.w*.62,p.depth-4,p.w*.42,Math.max(3,p.w*.085),-.13,0,Math.PI*2);g.fill();
    }
    if(['gate','market','transit'].includes(p.kind)){
      g.fillStyle='rgba(37,31,32,.17)';
      g.beginPath();g.ellipse(p.x+p.w/2+3,p.depth-4,p.w*.44,9,0,0,Math.PI*2);g.fill();
    }
    g.drawImage(image,p.x,p.y,p.w,p.h);
    if(p.kind==='coffee'){
      const x=p.x,y=p.y;
      g.fillStyle='#24513e';g.fillRect(x+7,y+8,57,14);
      g.fillStyle='#dab476';g.fillRect(x+7,y+21,57,1);
      g.font='800 11px "Barlow Condensed", sans-serif';g.fillStyle='#fff0cb';
      g.textAlign='center';g.fillText('COFFEE',x+36,y+18);
      g.fillStyle='#70492c';g.fillRect(x+6,y+31,58,17);
      g.fillStyle='#b37b42';g.fillRect(x+6,y+44,58,4);
      g.fillStyle='#293a40';g.fillRect(x+29,y+29,20,13);
      g.fillStyle='#9eafb1';g.fillRect(x+29,y+30,20,3);
      g.fillStyle='#eef0cb';
      for(const cup of [x+13,x+20,x+54])g.fillRect(cup,y+38,4,6);
    }
    if(p.kind==='marketSign'){
      const x=p.x+p.w/2,y=p.y+16;
      g.fillStyle='#152635';g.fillRect(x-43,y-4,86,16);
      g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffe9bc';
      g.font='800 11px "Barlow Condensed", sans-serif';g.fillText('MIDTOWN',x,y,80);
      g.font='700 8px "Barlow Condensed", sans-serif';g.fillText('MARKET GARDEN',x,y+9,80);
    }
    if(p.kind==='gate'||p.kind==='transit'){
      g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffebc8';
      g.font='800 12px "Barlow Condensed", sans-serif';
      const gate=p.kind==='gate';
      g.fillText(gate?'GREENWAY':'HARBOR AVE STOP',p.x+p.w/2,p.y+p.h*(gate?.20:.37),gate?32:91);
    }
    g.restore();
  }

  function sign(g,building,dx,dy){
    if(frontageByBuilding.has(building))return;
    const spec=signs.get(building.name);
    if(!spec)return;
    const [x,y,width,label,backing]=spec;
    g.save();
    if(backing){g.fillStyle='#244a4c';g.fillRect(x-dx-width/2,y-dy-9,width,18);}
    g.font='800 19px "Barlow Condensed", sans-serif';
    g.fillStyle='#ffe8b8';
    g.textAlign='center';
    g.textBaseline='middle';
    g.shadowColor='#172f32';
    g.shadowOffsetY=1;
    g.fillText(label,x-dx,y-dy,width);
    g.restore();
  }

  const gravelPath=new Path2D();
  {
    const path=gravelPath;
    path.moveTo(3618,1293);path.lineTo(3618,1242);
    path.bezierCurveTo(3617,1180,3667,1174,3698,1154);
    path.bezierCurveTo(3755,1113,3640,1096,3530,1101);
    path.bezierCurveTo(3396,1107,3354,1138,3268,1138);
    path.bezierCurveTo(3169,1138,3139,1194,3182,1231);
    path.bezierCurveTo(3204,1252,3233,1264,3233,1295);
  }
  let materialProbe;
  function tireSurface(x,y){
    if(x>=3120&&x<=3750&&y>=1080&&y<=1312){
      materialProbe||=document.createElement('canvas').getContext('2d');
      materialProbe.lineWidth=35;materialProbe.lineJoin='round';materialProbe.lineCap='butt';
      if(materialProbe.isPointInStroke(gravelPath,x,y))return 'gravel';
    }
    if(x<greenway.x||x>greenway.x+greenway.w||y<greenway.y||y>greenway.y+greenway.h)return null;
    if(terraces.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h))return 'concrete';
    materialProbe||=document.createElement('canvas').getContext('2d');
    materialProbe.lineJoin='round';materialProbe.lineCap='butt';
    for(const {shape,width} of greenwayPaths){
      materialProbe.lineWidth=width;
      if(materialProbe.isPointInStroke(shape,x,y))return 'concrete';
    }
    return null;
  }
  const surfaceLayers=new Map();
  function paintParcel(parcel){
    const canvas=Object.assign(document.createElement('canvas'),{width:parcel.w,height:parcel.h});
    const g=canvas.getContext('2d');
    g.translate(-parcel.x,-parcel.y);
    const patterns=Object.fromEntries(Object.entries(tiles).map(([key,file])=>[key,g.createPattern(load(file),'repeat')]));
    function paved(x,y,w,h,kind){
      g.fillStyle='#86705d';
      g.fillRect(x,y,w,h);
      g.fillStyle=patterns[kind];
      g.fillRect(x+2,y+2,w-4,h-4);
      g.fillStyle='#d9c1a1';
      g.fillRect(x+3,y+2,w-6,2);
    }
    function bed(x,y,w,h){
      g.fillStyle='#74604e';
      g.fillRect(x,y,w,h);
      g.fillStyle='#b6a084';
      g.fillRect(x+1,y+1,w-2,3);
      g.fillStyle='#314b35';
      g.fillRect(x+4,y+5,w-8,h-10);
      for(let j=8;j<h-8;j+=8)for(let i=7;i<w-7;i+=9){
        const n=(i*13+j*17+x*29+y*31)>>>0;
        g.fillStyle=['#3b6137','#648044','#4b6f3e','#76924e'][n%4];
        g.fillRect(x+i+n%3,y+j,5,3);
        if(n%11<3){
          g.fillStyle=n%2?'#c8707c':'#e2ab62';
          g.fillRect(x+i+1,y+j-1,2,2);
        }
      }
    }
    function trim(x,y,w,h){
      g.strokeStyle='#9f7c60';
      g.lineWidth=2;
      g.strokeRect(x+.5,y+.5,w-1,h-1);
      g.strokeStyle='#dcc4a4';
      g.strokeRect(x+4,y+4,w-8,h-8);
    }
    function drain(cx,y,w){
      g.fillStyle='#7c6b5e';g.fillRect(cx-w/2-1,y-1,w+2,8);
      g.fillStyle='#463f3a';g.fillRect(cx-w/2,y,w,5);
      g.fillStyle='#9b8c78';
      for(let x=cx-w/2+2;x<cx+w/2-1;x+=4)g.fillRect(x,y+1,1,3);
    }
    function trail(){
      const gravel=Object.assign(document.createElement('canvas'),{width:48,height:48});
      const grit=gravel.getContext('2d');
      grit.fillStyle='#afa185';grit.fillRect(0,0,48,48);
      for(let i=0;i<190;i++){
        const n=(i*2119+i*i*31)>>>0;
        grit.fillStyle=['#bdae8e','#90866f','#cab89a','#a99a7d','#a09275'][n%5];
        grit.fillRect(n%48,(n>>>7)%48,1+n%3,1+(n>>>5)%2);
      }
      g.save();
      g.lineJoin='round';g.lineCap='butt';
      for(const [width,color] of [[48,'rgba(72,79,47,.26)'],[42,'#7b7961'],[36,'#baad90'],[28,g.createPattern(gravel,'repeat')]]){
        g.lineWidth=width;g.strokeStyle=color;g.stroke(gravelPath);
      }
      for(const [x,y,w,h] of [[3458,1150,81,13],[3310,1175,91,13],[3168,1101,70,12],[3735,1194,59,12],[3548,1227,44,11]]){
        for(let i=0;i<w;i+=7){
          const n=(x+i*13+y*7)%9;
          g.fillStyle=['#577041','#679052','#446632','#354f2f'][n%4];
          g.fillRect(x+i,y+n%h,4,3);
          if(n%4===1){g.fillStyle='#c89961';g.fillRect(x+i+1,y+n%h,2,2);}
        }
      }
      g.restore();
    }
    if(parcel===greenway){
      g.save();g.lineJoin='round';g.lineCap='butt';
      // Paint each material across all joins before adding the next inset,
      // so the border follows the junction instead of bisecting the path.
      for(const [inset,paint] of [[-7,'#283e3379'],[0,'#6f5845'],[4,'#d8c49f'],
        [12,'#a86c52'],[18,'#94846d'],[21,patterns.stone]]){
        for(const {x,y,w,h} of terraces){
          const margin=inset/2;
          g.beginPath();g.roundRect(x+margin,y+margin,w-inset,h-inset,18-margin/2);
          g.fillStyle=inset===21?patterns.brick:paint;g.fill();
        }
        for(const {shape,width} of greenwayPaths){
          g.strokeStyle=paint;g.lineWidth=width-inset;g.stroke(shape);
        }
      }
      // Curbstone joints rotate with the ring. Skip intersecting spokes.
      g.strokeStyle='#796453bd';g.lineWidth=1.25;
      for(let n=2;n<heart.points.length-1;n+=2){
        const [x,y]=heart.points[n],[sx,sy]=heart.points[n-1],[tx,ty]=heart.points[n+1];
        const length=Math.hypot(tx-sx,ty-sy),nx=(sy-ty)/length,ny=(tx-sx)/length;
        for(const sign of [-1,1]){
          const edgeX=x+sign*nx*28,edgeY=y+sign*ny*28;
          if(greenwayPaths.slice(1).some(({points,width})=>points.some(([px,py])=>Math.hypot(px-edgeX,py-edgeY)<width/2+4)))continue;
          g.beginPath();g.moveTo(edgeX-sign*nx*2,edgeY-sign*ny*2);
          g.lineTo(edgeX+sign*nx*2,edgeY+sign*ny*2);g.stroke();
        }
      }
      g.restore();

      // Low flower beds in the center leave the heart's inner outline clear.
      for(const [offset,fill] of [[0,'#5c5140'],[2,'#c6a681'],[6,'#52693d']]){
        g.beginPath();g.ellipse(2538,1498,85-offset,35-offset,0,0,Math.PI*2);
        g.fillStyle=fill;g.fill();
      }
      for(const [x,y,w,h] of [[2362,1661,84,15],[2802,1415,64,18],[2747,1644,57,18]]){
        bed(x,y,w,h);
      }
      const curbX=2585,curbY=1701;
      g.fillStyle='#675742';g.fillRect(curbX-4,curbY-3,47,18);
      g.fillStyle='#c49b45';g.fillRect(curbX,curbY,39,11);
      g.fillStyle='#f4d079';
      for(let x=curbX+2;x<curbX+39;x+=4)for(let y=curbY+2;y<curbY+10;y+=3)g.fillRect(x,y,2,2);
    }else if(parcel.zone==='cafe'){
      paved(3512,1274,212,26,'brick');
      paved(3531,1300,189,310,'stone');
      bed(3691,1301,25,150);
      bed(3537,1313,27,113);
      paved(3558,1532,154,102,'brick');
      paved(3560,1611,42,45,'stone');
    }else if(parcel.zone==='terraces'){
      paved(3116,2384,806,51,'stone');
      paved(3470,2262,130,125,'brick');
      paved(3776,2288,120,101,'brick');
      bed(3200,2390,132,29);
      bed(3670,2400,115,27);
      bed(3883,2396,34,28);
    }else if(parcel.zone==='garden'){
      paved(4176,2648,620,424,'brick');
      paved(4186,2913,233,130,'stone');
      paved(4420,2662,363,356,'stone');
      paved(4434,2811,342,113,'brick');
      paved(4434,2888,342,98,'stone');
      paved(4380,2990,286,70,'stone');
      paved(4644,2982,143,64,'stone');
      bed(4427,2665,117,36);
      bed(4758,2704,25,48);
      bed(4777,2834,15,83);
      bed(4690,2920,91,44);
      bed(4454,3047,149,16);
      bed(4632,3042,143,27);
      g.beginPath();
      g.ellipse(4567,2929,72,52,0,0,Math.PI*2);
      g.fillStyle=patterns.brick;
      g.fill();
      g.strokeStyle='#c8af91';
      g.lineWidth=4;
      g.stroke();
    }else if(parcel.zone==='north-shops'){
      paved(2868,1301,625,51,'stone');
      paved(3030,1348,77,61,'stone');
      paved(3412,1344,61,76,'stone');
      bed(2885,1284,160,25);
      bed(3068,1294,83,24);
      bed(3215,1287,97,24);
      bed(3374,1281,101,28);
      paved(3213,1273,41,58,'stone');
    }else if(parcel.zone==='greenway'){
      trail();
    }else if(parcel.zone==='market'){
      paved(2891,1875,1014,33,'stone');
      paved(3062,1909,289,79,'brick');
      trim(3064,1911,286,76);
      paved(3353,1909,268,37,'stone');
      paved(3623,1914,294,63,'brick');
      trim(3625,1916,289,60);
      paved(3164,1984,84,166,'stone');
      paved(3520,1960,71,213,'stone');
      paved(3091,2186,123,66,'brick');
      paved(3507,2191,127,62,'brick');
      bed(2887,1925,135,30);
      bed(3832,1939,52,26);
      drain(3069,1896,27);drain(3492,1896,27);drain(3850,1896,23);
    }else if(parcel.zone==='transit'){
      paved(4392,2391,411,65,'brick');
      paved(4464,2403,292,40,'stone');
      trim(4466,2404,289,38);
      paved(4551,2347,77,57,'stone');
      for(let yy=2356;yy<2388;yy+=6){
        g.fillStyle='rgba(224,214,181,.66)';g.fillRect(4557,yy,64,2);
      }
      drain(4405,2444,26);drain(4781,2444,26);
    }else if(parcel.zone==='promenade'){
      paved(4170,3085,641,70,'brick');
      paved(4176,3102,630,29,'stone');
      for(const x of [4310,4483,4710])paved(x,3117,52,39,'stone');
      drain(4378,3095,24);drain(4655,3095,24);
    }else if(parcel.zone==='north-aprons'){
      paved(2857,1692,1251,16,'brick');
      paved(2974,1665,83,34,'stone');
      paved(3349,1603,70,99,'stone');
      paved(3881,1665,79,37,'stone');
      drain(3126,1697,26);drain(3689,1697,26);drain(4026,1697,26);
    }else if(parcel.zone==='repair-apron'){
      paved(4380,1686,442,21,'brick');
      paved(4497,1654,188,46,'stone');
      trim(4500,1667,181,34);
      const amber='#ad884d';
      for(const x of [4507,4668]){
        g.fillStyle=amber;g.fillRect(x,1682,3,14);
        g.fillRect(x+(x<4600?0:-10),1694,13,2);
      }
      drain(4442,1694,25);drain(4787,1694,25);
    }
    for(const light of lights){
      if(!overlaps(parcel,{x:light.x-light.rx,y:light.y-light.ry,w:light.rx*2,h:light.ry*2}))continue;
      g.save();
      g.translate(light.x,light.y);
      g.scale(light.rx,light.ry);
      const glow=g.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,'rgba(255,179,84,.23)');
      glow.addColorStop(1,'rgba(255,179,84,0)');
      g.fillStyle=glow;
      g.fillRect(-1,-1,2,2);
      g.restore();
    }
    return canvas;
  }

  function ground(g,view){
    if(!Object.values(tiles).every(file=>{const image=load(file);return image.complete&&image.naturalWidth;}))return;
    for(const parcel of parcels){
      if(!overlaps(view,parcel))continue;
      if(!surfaceLayers.has(parcel))surfaceLayers.set(parcel,paintParcel(parcel));
      g.drawImage(surfaceLayers.get(parcel),parcel.x,parcel.y);
    }
  }

  window.ROOKIE_MIDTOWN_ART=Object.freeze({
    install,ground,dusk,paintBuilding,paintProp,sign,paths,tireSurface,points:view=>props.filter(p=>overlaps(view,p)),
    greenwaySolids:()=>greenwaySolids,
    greenwayHit:(x,y,r,hits)=>x+r>=greenway.x&&x-r<=greenway.x+greenway.w&&
      y+r>=greenway.y&&y-r<=greenway.y+greenway.h?greenwaySolids.find(b=>hits(x,y,r,b)):null,
    containsGreenway:(x,y)=>x>=3048&&x<3833&&y>=1058&&y<1260,
    qa:()=>new URLSearchParams(location.search).get('pilotQA')==='1'?{
      props,rejected,greenway:greenwayPaths.map(({points,width})=>({points,width})),frontages:frontageQA,streetLamps,failed:[...imageCache].filter(([,image])=>image.complete&&!image.naturalWidth).map(([name])=>name),
      loaded:[...imageCache].filter(([,image])=>image.complete&&image.naturalWidth).map(([name])=>name)
    }:null
  });
})();
