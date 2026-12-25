(() => {
  'use strict';
  if (!window.ROOKIE_MAIN_CITY_ACTIVE) return;

  const artPath = './assets/industrial-district/';
  const images = new Map();
  const points = [];
  const ground = [];
  const solids = [];
  let industrial;
  const lot = {x:8662,y:1910,w:404,h:474};
  const reviewBox = {x:8004,y:992,w:1650,h:1720};
  const mountainWindow = {x:7420,y:110,w:2210,h:950};
  const plotEdges = [];
  const bayLights = [];
  const litBays = [];
  const apronMaterials = [
    {x:8350,y:1438,w:408,h:185,kind:'warehouse'},
    {x:8760,y:1405,w:221,h:142,kind:'service'},
    {x:9030,y:1443,w:309,h:171,kind:'warehouse'},
    {x:9333,y:1287,w:291,h:310,kind:'refinery'},
    {x:8040,y:2060,w:399,h:241,kind:'service'},
    {x:8673,y:2194,w:376,h:183,kind:'warehouse'},
    {x:9260,y:2065,w:259,h:304,kind:'service'}
  ];

  function overlaps(a,b,pad=0) {
    return a.x < b.x+b.w+pad && a.x+a.w > b.x-pad &&
      a.y < b.y+b.h+pad && a.y+a.h > b.y-pad;
  }
  function image(name) {
    if (!images.has(name)) {
      const pic=new Image();
      pic.decoding='async';
      pic.src=name.includes('/') ? './assets/'+name : artPath+name+'.png';
      images.set(name,pic);
    }
    const pic=images.get(name);
    return pic.complete && pic.naturalWidth ? pic : null;
  }
  function draw(g,name,x,y,w,h,alpha=1) {
    const pic=image(name);
    if (!pic) return false;
    g.save();
    g.imageSmoothingEnabled=false;
    g.globalAlpha*=alpha;
    g.drawImage(pic,x,y,w,h);
    g.restore();
    return true;
  }
  function object(name,x,y,w,h,box=null,extras={}) {
    const item={name,x,y,w,h,depth:y+h,...extras};
    if (box) {
      item.boxes=(Array.isArray(box[0])?box:[box]).map(([ox,oy,bw,bh])=>({x:x+ox,y:y+oy,w:bw,h:bh}));
      solids.push(...item.boxes);
    }
    points.push(item);
    return item;
  }
  function paint(name,x,y,w,h) {ground.push({name,x,y,w,h});}
  function building(name,x,y,w,h) {
    object(name,x,y,w,h,[0,0,w,h],{building:true});
  }
  function lamp(x,y) {
    object('yard_floodlight_mast',x-14,y-122,28,122,[9,108,10,11],{emit:'yard_floodlight_emit'});
    bayLights.push([x,y+3,112,62,.64,'pole']);
  }
  function plant(x,y) {
    object('exterior/flower_planter.webp',x-26,y-22,52,26,[2,11,48,13],{depth:y});
  }
  function fence(x,y,n) {
    for (let i=0;i<n;i++)object('chainlink_panel_ew',x+i*64,y-43,64,43,[0,36,64,5]);
  }

  function install(d,roads) {
    if (!d || industrial) return;
    industrial=d;
    const m=d.map;
    // Retain or move each legacy solid together with its newly visible prop.
    const oldProps=[
      ['crates',90,480,100,56],['crates',560,480,100,56],
      ['crates',1250,480,100,56],['crates',1330,200,100,56],
      ['forklift',900,520,70,46]
    ];
    const legacyBox=b=>oldProps.some(([,x,y,w,h])=>b.x===x&&b.y===y&&b.w===w&&b.h===h);
    const legacyDecor=o=>oldProps.some(([t,x,y])=>o.t===t&&o.x===x&&o.y===y);
    for (const [kind,lx,ly,w,h] of oldProps) {
      // Put the mission crate stack beside the marker, with interaction space.
      const x=d.x+lx+(lx===560?73:kind==='forklift'?-38:0), y=d.y+ly-(lx===560?21:0);
      object(kind==='crates'?'industrial_crate_cage':'yard_forklift_e',x,y-30,w,h+31,[0,30,w,h]);
    }
    // North frontage. The mission buildings remain owned by the story
    // system. All new structures sit inside currently unused yard space.
    building('auto_tech',8747,1208,244,190);
    object('silo_hopper_gray',8510,1048,75,118,[20,86,35,29]);
    object('silo_corrugated_silver',8610,1038,79,127,[11,85,54,38]);
    object('tank_small',8735,1080,68,108,[9,70,50,35]);
    object('silo_corrugated_silver',8895,1049,68,114,[12,80,45,30]);
    object('lattice_radio_mast',8988,1028,38,160,[13,139,12,18],{emit:'radio_beacon_glow'});
    object('harbor_water_tower',9185,1007,115,148,[[24,124,15,19],[72,124,15,19]],{nameplate:true});
    object('refinery_stack_red_white',9360,1068,41,163,[13,137,17,21],{steam:true});
    object('refinery_stack_red_white',9430,1055,41,168,[12,141,17,22],{steam:true});
    object('silo_refinery_cream',9495,1098,75,135,[12,91,52,37]);
    object('silo_refinery_cream',9573,1105,67,127,[10,87,46,34]);
    object('refinery_pipe_rack',9378,1203,124,81,[[10,65,15,14],[100,65,15,14]]);
    object('refinery_catwalk',9495,1222,120,58,[[8,44,14,11],[98,44,14,11]]);
    object('yard_pump',9536,1390,74,51,[9,29,55,19]);
    object('yard_transformer',9384,1318,74,59,[11,29,53,27]);
    object('yard_container_ew_blue',9445,1450,133,62,[8,28,117,29],{stack:true});
    fence(9349,1546,4);
    // Southern annexes fit outside both road legs, and the depot occupies
    // the open center of the existing service loop without moving its curbs.
    building('eastside_supply',8041,1888,190,157);
    building('fleet_maintenance',8256,1900,194,157);
    building('depot',8680,2008,350,186);
    object('depot_gatehouse',8975,2292,62,67,[7,34,49,30]);
    object('depot_barrier_arm_raised',9030,2330,56,31,[1,19,9,9]);
    object('yard_box_truck_n',8790,2211,55,109,[7,13,41,89]);
    object('yard_box_truck_n',8911,2211,55,109,[7,13,41,89]);
    object('yard_box_truck_s',8276,2147,47,94,[7,13,34,75]);
    object('yard_box_truck_s',8344,2147,47,94,[7,13,34,75]);
    object('yard_forklift_w',8058,2120,58,53,[7,27,45,23]);
    object('industrial_crate_cage',8172,2113,64,64,[7,28,48,32]);
    object('yard_container_ew_blue',8128,2193,113,60,[8,28,98,27],{stack:true});
    fence(8051,2297,6);
    object('industrial_gateway_sign',9510,1590,131,54,[[16,44,9,8],[106,44,9,8]]);
    for (const [x,y] of [[8385,1637],[8694,1644],[9030,1640],[9335,1639],[9570,1617],
                           [8092,2182],[8227,2230],[8271,2171],[8425,2218],[8683,2141],[9036,2152]])
      lamp(x,y);
    for (const [x,y] of [[8433,1489],[8693,1482],[8793,1418],[8955,1418],[9301,1484],
                           [9374,1597],[8080,1883],[8219,2088],[8325,2072],[8403,2068],
                           [8727,1972],[8842,1972],[8960,1972],[8720,2303],[9011,2370]])
      plant(x,y);
    for (const [x,y,h] of [[8239,1587,105],[9320,1583,108],[8629,1569,96],
                             [8238,1910,100],[8390,2276,99],[8688,1943,93],[9043,1980,98],
                             [8702,2380,94],[9050,2380,106]]) {
      object('exterior/palm.webp',x-46,y-h,92,h,[39,h-9,14,9],{depth:y});
    }
    for (const [x,y,w,h] of [[8216,1114,248,510],[8464,1114,272,510],[8736,1139,279,480],
                              [9015,1114,314,523],[9329,1114,304,486],
                              [8030,1882,210,455],[8240,1882,220,455],
                              [lot.x,lot.y,lot.w,lot.h]]) {
      paint('yard_concrete_32',x,y,w,h);
      plotEdges.push([x,y,w,h]);
    }
    for (const [x,y,w,h] of [[8058,2093,152,132],[8257,2152,163,118],[8747,2197,240,142]]) {
      paint('yard_loading_bay_marks',x,y,w,h);
    }
    for (const [x,y,n] of [[8230,1070,11],[8744,1080,6],[9273,1070,8],
                           [8068,2323,6],[8218,2638,21]]) {
      for(let i=0;i<n;i++){
        const ox=x+i*64,oy=y+((i*23)%34);
        object('landscape-v1/shrub.webp',ox,oy,50,35,[7,23,36,11]);
      }
    }
    paint('yard_hatched_safety_zone',8921,2313,141,64);
    paint('yard_hatched_safety_zone',8245,2264,172,46);
    paint('harbor_avenue_wordmark',8750,1767,300,29);
    addReferenceDetail();
    addStreetFrontage();
    addEastFreightYard();
    for (let i=0;i<solids.length;i++) {
      const b=solids[i];
      const road=roads.find(r=>overlaps(b,r,17));
      if (road) throw new Error('Industrial solid overlaps road '+road.id+' '+JSON.stringify(b));
    }
    const relative=solids.map(b=>({...b,x:b.x-d.x,y:b.y-d.y}));
    const decors=m.decors.filter(o=>!legacyDecor(o)&&!(o.t==='gate'&&o.x===1150&&o.y===960));
    d.map={...m,decors:decors.map(o=>o.t==='sign'&&o.x===1150&&o.y===920?
      {...o,x:9378-d.x,y:1898-d.y}:o),
      solids:m.solids.filter(b=>!legacyBox(b)).concat(relative),
      pedSolids:(m.pedSolids||m.solids).filter(b=>!legacyBox(b)).concat(relative)};
  }

  function addEastFreightYard(){
    // The old verge becomes a single working parcel. The southeast driveway
    // and east gate remain open across the marked inspection aisle.
    const plot=[9257,1895,262,492];
    paint('yard_concrete_32',...plot);
    plotEdges.push(plot);
    paint('yard_concrete_32',9390,2330,106,112);
    paint('yard_concrete_32',9410,2177,136,104);

    object('east_inspection_shed',9281,1938,212,131,[7,15,198,113],{building:true});
    object('east_weigh_office',9282,2137,90,91,[5,11,79,74],{building:true});
    object('east_utility_skid',9290,2085,72,45,[5,24,62,18]);
    object('yard_container_ew_blue',9282,2264,108,60,[8,29,92,27]);
    object('industrial_crate_cage',9287,2332,64,53,[7,27,49,23]);
    object('detail_pallet_stack',9367,2196,35,29,[4,16,28,10]);
    object('detail_drums',9375,2103,31,32,[4,15,24,14]);
    object('depot_barrier_arm_raised',9474,2341,26,29,[1,19,8,8]);
    object('detail_dock_bollards',9288,2064,75,16,[[2,9,7,7],[22,9,7,7],[43,9,7,7],[63,9,7,7]]);
    fence(9283,2380,2);
    object('chainlink_panel_ew',9478,2338,28,43,[0,36,28,5]);
    for(const [x,y] of [[9473,2076],[9473,2332]])
      object('chainlink_panel_ns',x,y,24,79,[10,1,4,76]);

    for(const [x,y] of [[9280,1919],[9376,2171],[9474,2158],[9375,2344]])lamp(x,y);
    for(const [x,y] of [[9489,1911],[9313,1907]])plant(x,y);
    object('community-walk/shrub_flowering.png',9256,1891,44,30,[6,19,32,10]);
    paint('yard_hatched_safety_zone',9275,2071,102,31);
    paint('yard_loading_bay_marks',9265,2123,110,54);
    paint('yard_hatched_safety_zone',9268,2316,108,47);
    paint('yard_loading_bay_marks',9389,2315,111,71);
    paint('detail_ground_flowers',9259,1904,161,19);
    paint('detail_ground_flowers',9472,2343,42,16);
    for(const [x,y] of [[9327,2074],[9455,2075],[9311,2265]])bayLights.push([x,y,66,40,.86,'bay']);
  }

  function addStreetFrontage(){
    // The dwelling marks the transition from the adjoining neighborhood.
    // Its wall box sits fully beyond the trolley route and apron openings.
    object('southbay/house_12_peach.webp',8107,1400,119,143,[11,29,97,111],{building:true});
    object('exterior/palm.webp',8086,1480,72,114,[30,103,11,10]);
    object('community-walk/shrub_flowering.png',8165,1546,45,30,[6,16,31,12]);
    object('exterior/flower_planter.webp',8188,1571,53,26,[3,13,47,10]);
    object('yard_tractor_trailer_ew',9503,1323,137,61,[5,23,123,34]);
    object('chainlink_panel_ns',9602,1498,24,79,[10,1,4,76]);
    object('chainlink_panel_ns',9602,1419,24,79,[10,1,4,76]);
    object('chainlink_post',9597,1561,18,63,[6,50,7,9]);
    object('detail_drums',9351,1445,51,52,[7,27,38,22]);
    object('detail_pallet_stack',8227,1430,62,54,[7,26,47,22]);
    object('community-walk/shrub_flowering.png',8715,1613,46,34,[5,19,32,12]);
    object('community-walk/shrub_flowering.png',8940,1599,45,33,[5,18,32,12]);
    object('community-walk/shrub_flowering.png',9275,1606,43,31,[5,16,30,12]);
    paint('yard_concrete_32',8194,1020,1440,102);
    for(const [x,y,w] of [[8166,1585,67],[8379,1582,75],[8688,1621,70],[8922,1609,75],
                          [9255,1614,77],[9395,1610,71],[8740,2364,71],[9004,2361,49]])
      paint('detail_ground_flowers',x,y,w,24);
    for(const [x,y,rx,ry,a] of [[8216,1700,89,52,.66],[8616,1698,92,50,.65],
      [9016,1701,92,50,.65],[9416,1698,88,50,.62],[8216,1885,87,48,.61],
      [8816,1885,83,49,.61],[9516,1885,84,45,.56],[8150,1560,69,44,.69]])
      bayLights.push([x,y,rx,ry,a,'pole']);
  }

  function addReferenceDetail(){
    for(const [x,y,w] of [[8168,2681,108],[8248,2664,113],[8332,2694,99],[8398,2671,110],
      [8490,2701,102],[8614,2680,116],[8751,2698,104],[8927,2673,111],[9016,2700,114],
      [9198,2679,110],[9322,2698,105],[9413,2670,114],[9526,2693,103]]){
      object('exterior/shade_tree.webp',x-w/2,y-113,w,113,[w/2-7,105,14,8],{depth:y});
    }
    // Freight is clustered against building fronts, behind the fence and
    // beside marked stalls. The surrounding circulation lanes stay open.
    object('detail_pallet_stack',8330,1377,82,66,[8,36,64,24]);
    object('detail_shelf',8270,1271,65,92,[7,52,50,32]);
    object('detail_drums',8244,1378,63,59,[8,32,46,22]);
    object('detail_pallet_stack',8733,1453,58,54,[7,29,44,20]);
    object('detail_shelf',8957,1497,57,72,[6,40,42,25]);
    object('detail_cable_reels',9439,1340,72,60,[7,34,58,19]);
    object('detail_drums',9571,1430,63,62,[8,36,46,21]);
    object('detail_pallet_stack',9501,1512,75,58,[9,33,57,20]);
    object('detail_shelf',8055,2190,57,76,[6,42,45,28]);
    object('detail_cable_reels',8107,2251,59,45,[7,22,43,18]);
    object('detail_drums',8196,2240,49,58,[6,33,36,20]);
    object('detail_pallet_stack',8367,2253,52,46,[7,24,38,18]);
    object('detail_pallet_stack',8734,2187,49,47,[7,21,35,20]);
    object('detail_pallet_stack',8970,2250,53,48,[7,22,38,20]);
    object('detail_shelf',8400,2190,49,66,[6,36,36,24]);
    object('detail_drums',8405,2243,43,46,[6,24,31,18]);
    object('detail_concrete_barrier',9476,1398,55,26,[4,15,47,9]);
    object('detail_service_canopy',8231,1284,113,76,[[1,60,10,12],[99,60,11,12]]);
    object('detail_dock_bollards',8722,2188,43,16,[[0,9,7,5],[12,9,7,5],[24,9,7,5],[37,9,6,5]]);
    // Vehicles in recessed bays are inside existing building footprints.
    // They use the same shell alpha as their parent during the story cutaway.
    litBays.push(['detail_car_gold',8799,1359,35,40],
      ['detail_car_red',8938,1359,35,40],['detail_car_gold',8303,2020,33,37]);
    for(const [x,y,rx,ry,a] of [
      [8481,1459,66,34,.76],[8566,1456,58,28,.73],[8664,1458,58,31,.72],
      [8797,1403,54,33,.79],[8870,1404,53,31,.53],[8941,1404,54,32,.72],
      [9055,1459,67,35,.55],[9240,1459,68,36,.60],[9445,1301,67,48,.63],
      [9518,1284,70,48,.54],[8090,2052,70,42,.63],[8182,2053,60,37,.57],
      [8762,2205,66,37,.59],[8858,2206,64,41,.83],[8947,2206,55,34,.81],
      [8298,2073,66,37,.67],[8402,2073,53,37,.65],[9012,2356,61,39,.67],
      [8252,1683,71,43,.59],[8616,1682,66,42,.60],[9016,1682,59,37,.56],
      [9416,1685,58,40,.58],[8816,1879,54,30,.45],[9325,1880,58,30,.53]
    ])bayLights.push([x,y,rx,ry,a]);
    for(const [x,y,w,h] of [[8290,1490,52,18],[8485,1530,46,15],[8978,1525,52,19],
                            [9360,1475,47,16],[9541,1390,48,16],[8173,2176,41,17],
                            [8958,2269,37,13],[8350,2253,40,18]])
      paint('precinct9-ground-phase5/drain_grate.png',x,y,w,h);
    for(const [x,y,w,h] of [[8288,1406,96,80],[8925,1501,92,70],[9434,1308,156,93],
                            [8044,2229,100,46],[8318,2259,94,36]])
      paint('yard_hatched_safety_zone',x,y,w,h);
    for(const [x,y] of [[8460,1431],[8538,1431],[8636,1431],[8746,2190],[8835,2190],[8925,2190]])
      paint('detail_threshold',x,y,52,19);
    for(const [x,y,w] of [[8282,1109,102],[8473,1112,110],[9044,1144,95],[9251,1121,78],
                          [8050,2322,143],[8196,2322,88],[8318,2322,128],[9289,2052,264],
                          [8728,1943,95],[8870,1943,133],[8742,2399,123],[8890,2399,95]])
      paint('detail_ground_flowers',x,y,w,17);
  }

  function visible(view,p) {return overlaps(view,p,8);}
  function warmGround(g,view) {
    if (!industrial||!overlaps(view,reviewBox)) return;
    for(const p of ground) {
      if(!visible(view,p)) continue;
      if(p.name==='yard_concrete_32') {
        const tile=image(p.name);
        if(!tile) continue;
        if(!p.surface){
          const surface=document.createElement('canvas');surface.width=p.w;surface.height=p.h;
          const ctx=surface.getContext('2d');
          ctx.fillStyle=ctx.createPattern(concreteTexture(tile),'repeat');
          ctx.fillRect(0,0,p.w,p.h);
          ctx.strokeStyle='rgba(23,29,31,.24)';
          ctx.beginPath();
          for(let x=48;x<p.w;x+=80){ctx.moveTo(x,0);ctx.lineTo(x,p.h);}
          for(let y=48;y<p.h;y+=82){ctx.moveTo(0,y);ctx.lineTo(p.w,y);}
          ctx.stroke();
          weatherPlot(ctx,p);
          p.surface=surface;
        }
        g.drawImage(p.surface,p.x,p.y);
      } else draw(g,p.name,p.x,p.y,p.w,p.h);
    }
    const detail=staticYardMarks();
    g.drawImage(detail,reviewBox.x,reviewBox.y);
    g.drawImage(duskGrade(),reviewBox.x,reviewBox.y);
    for(const [x,y,rx,ry,a,kind] of bayLights)
      if(visible(view,{x:x-rx,y:y-ry,w:rx*2,h:ry*2})){
        draw(g,'yard_floodlight_pool',x-rx,y-ry,rx*2,ry*2,a);
        g.save();g.globalCompositeOperation='screen';g.globalAlpha*=a*.72;
        g.drawImage(practicalGlow(),x-rx*.74,y-ry*.66,rx*1.48,ry*1.32);
        if(kind==='pole'){
          g.globalAlpha*=.75;
          g.drawImage(practicalGlow(),x-16,y-92,32,30);
        }
        g.restore();
      }
  }
  let glow;
  function practicalGlow(){
    if(glow)return glow;
    glow=document.createElement('canvas');glow.width=128;glow.height=96;
    const ctx=glow.getContext('2d');
    ctx.setTransform(1,0,0,.75,0,0);
    const light=ctx.createRadialGradient(64,64,0,64,64,64);
    light.addColorStop(0,'rgba(255,196,100,.74)');
    light.addColorStop(.24,'rgba(255,165,65,.47)');
    light.addColorStop(.63,'rgba(227,127,33,.15)');
    light.addColorStop(1,'rgba(227,127,33,0)');
    ctx.fillStyle=light;ctx.fillRect(0,0,128,128);
    return glow;
  }
  function weatherPlot(ctx,p){
    let seed=p.x*17+p.y*43;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<p.w*p.h/480;i++){
      const x=rand()*p.w,y=rand()*p.h,r=rand();
      ctx.fillStyle=r>.83?'#bcaa8a24':r>.56?'#38373831':'#5548342a';
      ctx.fillRect(x,y,1+rand()*7,1+rand()*4);
    }
    for(let i=0;i<p.w*p.h/19000;i++){
      const x=rand()*p.w,y=rand()*p.h,l=9+rand()*19;
      ctx.strokeStyle='rgba(26,30,33,.24)';
      ctx.beginPath();
      ctx.moveTo(x,y);ctx.lineTo(x+l*.28,y+4);
      ctx.lineTo(x+l*.52,y-1);ctx.lineTo(x+l,y+6);ctx.stroke();
    }
  }
  let marks,grade;
  function staticYardMarks(){
    if(marks)return marks;
    const {x,y,w,h}=reviewBox;
    marks=document.createElement('canvas');marks.width=w;marks.height=h;
    const ctx=marks.getContext('2d');
    ctx.translate(-x,-y);
    stampVerge(ctx);
    for(const m of apronMaterials)stampWorkSurface(ctx,m);
    for(const [px,py,pw,ph] of plotEdges){
      ctx.strokeStyle='rgba(48,42,35,.34)';
      ctx.strokeRect(px+.5,py+.5,pw-1,ph-1);
      ctx.strokeStyle='rgba(205,185,149,.22)';
      ctx.strokeRect(px+2.5,py+2.5,pw-5,ph-5);
    }
    const buildings=points.filter(p=>p.building).concat([
      {x:8407,y:1143,w:319,h:300},{x:9027,y:1143,w:319,h:300}]);
    for(const p of buildings){
      const y=p.y+p.h;
      const shadow=ctx.createLinearGradient(0,y,0,y+29);
      shadow.addColorStop(0,'rgba(14,20,26,.58)');shadow.addColorStop(1,'rgba(14,20,26,0)');
      ctx.fillStyle=shadow;ctx.fillRect(p.x+1,y,p.w+5,29);
    }
    ctx.lineWidth=2;
    ctx.strokeStyle='rgba(216,168,64,.72)';
    for(const [left,top,width,height] of [[8450,1468,228,68],[8757,1418,218,69],
      [9358,1514,230,64],[8802,2217,162,104],[8259,2145,173,111]]){
      for(const xx of [left,left+width/3,left+2*width/3,left+width]){
        ctx.beginPath();ctx.moveTo(xx,top);ctx.lineTo(xx,top+height);ctx.stroke();
      }
      ctx.beginPath();ctx.moveTo(left,top+height);ctx.lineTo(left+width,top+height);ctx.stroke();
    }
    ctx.strokeStyle='rgba(189,192,176,.37)';
    ctx.lineWidth=3;
    for(const [px,py,heading] of [[8541,2121,Math.PI/2],[9187,2210,-Math.PI/2],
                                 [8813,2482,Math.PI],[8972,2508,0]]){
      ctx.save();ctx.translate(px,py);ctx.rotate(heading);
      ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(17,0);
      ctx.moveTo(8,-8);ctx.lineTo(17,0);ctx.lineTo(8,8);ctx.stroke();ctx.restore();
    }
    ctx.font='bold 13px system-ui';
    ctx.textAlign='center';
    ctx.fillStyle='rgba(220,198,153,.72)';
    for(const [title,px,py] of [['LOADING ONLY',8566,1558],['SERVICE',8871,1506],
      ['AUTHORIZED VEHICLES',9473,1590],['KEEP CLEAR',8890,2390],['SERVICE PARKING',8350,2311]])
      ctx.fillText(title,px,py);
    return marks;
  }
  function stampVerge(ctx){
    ctx.fillStyle='#344f3b';
    ctx.fillRect(8099,1478,136,111);
    ctx.strokeStyle='#766b54';ctx.lineWidth=3;
    ctx.strokeRect(8100.5,1479.5,133,108);
    ctx.fillStyle='#a59276';ctx.fillRect(8153,1522,22,65);
    ctx.fillStyle='#36503a';ctx.fillRect(8194,1005,1438,28);
    ctx.strokeStyle='#726b57';ctx.lineWidth=2;
    ctx.strokeRect(8194,1032,1438,6);
    ctx.save();
    ctx.beginPath();
    ctx.rect(8101,1481,130,103);
    ctx.rect(8194,1005,1438,26);
    ctx.clip();
    let seed=730;
    for(let i=0;i<1400;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const x=8099+seed%1530;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const y=x<8235&&i%4===0?1480+seed%106:1005+seed%27;
      if(x>=8153&&x<=8175&&y>1522)continue;
      ctx.fillStyle=i%5?'rgba(143,158,73,.19)':'rgba(14,34,28,.38)';
      ctx.fillRect(x,y,2+i%8,1+i%4);
    }
    ctx.restore();
  }
  function stampWorkSurface(ctx,m){
    const {x,y,w,h,kind}=m;
    ctx.save();
    ctx.beginPath();ctx.roundRect(x,y,w,h,kind==='refinery'?7:13);ctx.clip();
    ctx.fillStyle=kind==='refinery'?'rgba(31,36,42,.28)':'rgba(137,111,83,.16)';
    ctx.fillRect(x,y,w,h);
    ctx.strokeStyle='rgba(27,33,37,.25)';
    ctx.lineWidth=1;
    for(let yy=12;yy<h;yy+=36){
      ctx.beginPath();ctx.moveTo(x,y+yy);ctx.lineTo(x+w,y+yy);ctx.stroke();
      for(let xx=19+(yy%2)*18;xx<w;xx+=52){
        ctx.beginPath();ctx.moveTo(x+xx,y+yy);ctx.lineTo(x+xx,y+yy+36);ctx.stroke();
      }
    }
    ctx.strokeStyle='rgba(218,177,112,.31)';ctx.lineWidth=3;
    ctx.strokeRect(x+2,y+2,w-4,h-4);
    ctx.restore();
  }
  function duskGrade(){
    if(grade)return grade;
    const {w,h}=reviewBox;
    grade=document.createElement('canvas');grade.width=w;grade.height=h;
    const ctx=grade.getContext('2d');
    ctx.fillStyle='rgba(10,22,39,.32)';ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='destination-in';
    for(const [width,height,end] of [[w,0,w],[0,h,h]]){
      const fade=ctx.createLinearGradient(0,0,width,height);
      fade.addColorStop(0,'transparent');fade.addColorStop(105/end,'black');
      fade.addColorStop(1-80/end,'black');fade.addColorStop(1,'transparent');
      ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
    }
    return grade;
  }
  let concreteCache;
  function concreteTexture(tile){
    if(!concreteCache){
      const surface=document.createElement('canvas');surface.width=surface.height=256;
      const ctx=surface.getContext('2d'),pattern=ctx.createPattern(tile,'repeat');
      ctx.fillStyle=pattern;ctx.fillRect(0,0,256,256);
      let seed=31;
      const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      for(let i=0;i<280;i++){
        const x=rand()*256,y=rand()*256;
        ctx.fillStyle=i%4?'rgba(29,35,37,.10)':'rgba(214,189,137,.12)';
        ctx.fillRect(x,y,1+rand()*7,1+rand()*3);
      }
      concreteCache=surface;
    }
    return concreteCache;
  }
  let backdropCache;
  let panoramaReady=false;
  function mountainReplacement(view){
    if(!industrial||!overlaps(view,mountainWindow,80))return null;
    return image('north_peaks_combined')?mountainWindow:null;
  }
  function backdrop(g,view) {
    if (!industrial || !overlaps(view,mountainWindow,80))return;
    const panorama=mountainReplacement(view);
    if(!backdropCache||(!panoramaReady&&panorama)){
      const sources=['north_peaks_ridge_detail','north_peaks_conifer_edge','north_peaks_warm_rock_shelf','north_peaks_waterfall_overlay','exterior/shade_tree.webp'];
      if(!panorama&&sources.map(image).some(pic=>!pic))return;
      const surface=document.createElement('canvas');surface.width=mountainWindow.w;surface.height=mountainWindow.h;
      const ctx=surface.getContext('2d');
      ctx.translate(-mountainWindow.x,-mountainWindow.y);
      if(panorama){
        const {x,y,w,h}=mountainWindow;
        const fill=ctx.createLinearGradient(0,y,0,y+310);
        fill.addColorStop(0,'rgba(25,51,42,0)');
        fill.addColorStop(.45,'rgba(24,47,43,.85)');
        fill.addColorStop(1,'#132b2c');
        ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
        draw(ctx,'north_peaks_combined',x,y+83,w,h-116);
        panoramaReady=true;
      }else stampBackdrop(ctx);
      backdropCache=surface;
    }
    g.drawImage(backdropCache,mountainWindow.x,mountainWindow.y);
  }
  function stampBackdrop(g){
    const shade=g.createLinearGradient(8000,0,8460,0);
    shade.addColorStop(0,'rgba(20,53,43,0)');
    shade.addColorStop(1,'#1f483c');
    g.fillStyle=shade;
    g.fillRect(8000,220,1630,757);
    let seed=1402;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let y=182;y<858;y+=54)for(let x=8010;x<9625;x+=138){
      const jitter=rand()*83-40;
      draw(g,'north_peaks_conifer_edge',x+jitter,y+(rand()-.5)*71,158+rand()*97,121+rand()*81,.87+rand()*.13);
    }
    draw(g,'north_peaks_warm_rock_shelf',8050,408,669,240);
    draw(g,'north_peaks_ridge_detail',8530,230,1100,495);
    draw(g,'north_peaks_waterfall_overlay',8696,490,166,298);
    for(let y=850;y<944;y+=42)for(let x=8040;x<9625;x+=126)
      draw(g,'north_peaks_conifer_edge',x+(rand()-.5)*106,y+(rand()-.5)*53,152+rand()*91,100+rand()*65);
    for(let i=0;i<27;i++){
      const x=8020+i*65+(rand()-.5)*45,y=874+rand()*107;
      draw(g,'exterior/shade_tree.webp',x,y-66,65+rand()*67,78+rand()*63,.87);
    }
  }
  function paintProp(g,p,t) {
    if(p.boxes&&!p.building){
      g.save();g.fillStyle='rgba(12,20,28,.30)';
      for(const b of p.boxes){
        g.beginPath();
        g.ellipse(b.x+b.w*.54,b.y+b.h*.84,b.w*.56,Math.max(3,b.h*.42),0,0,Math.PI*2);
        g.fill();
      }
      g.restore();
    }
    const ok=draw(g,p.name,p.x,p.y,p.w,p.h);
    if(!ok&&p.boxes) {
      // Keep solid ground contact visible even while the texture is decoding.
      g.fillStyle='#4b4f51';
      for(const b of p.boxes)g.fillRect(b.x,b.y,b.w,b.h);
    }
    if(p.stack)draw(g,'yard_container_ew_amber',p.x,p.y-30,p.w,p.h);
    if(p.emit==='radio_beacon_glow')draw(g,p.emit,p.x+p.w/2-10,p.y+2,20,20,.55+.45*Math.sin(t/400)**2);
    else if(p.emit)draw(g,p.emit,p.x,p.y,p.w,p.h,.84);
    if(p.nameplate)draw(g,'water_tower_name',p.x+21,p.y+29,p.w-42,29);
    if(p.building)paintBayDetails(g,p);
    if(p.steam) {
      const pic=image('refinery_steam_sheet');
      const frame=Math.floor(t/155)%8;
      if(pic)g.drawImage(pic,frame*64,0,64,96,p.x+p.w/2-34,p.y-76,68,99);
    }
  }
  function paintBayDetails(g,b){
    for(const [name,x,y,w,h] of litBays)
      if(x>b.x&&x<b.x+b.w&&y>b.y&&y<=b.y+b.h)
        draw(g,name,x-w/2,y,w,h);
    if(b.name==='depot'||b.name==='auto_tech'||b.name==='fleet_maintenance')
      numberBays(g,b,b.name==='auto_tech'?[.22,.50,.78]:[.37,.63],.773);
  }
  function numberBays(g,b,anchors,at){
    g.save();
    g.textAlign='center';g.font='800 12px system-ui';g.textBaseline='middle';
    anchors.forEach((u,i)=>{
      const x=Math.round(b.x+b.w*u),y=Math.round(b.y+b.h*at);
      g.fillStyle='#34363c';g.fillRect(x-8,y-5,16,12);
      g.fillStyle='#f5dec2';g.fillText(String(i+1),x,y+1);
    });
    g.restore();
  }

  function paintMissionShell(g,b,o) {
    if(o.worldBuilding?.map!=='industrial')return false;
    const facade=o.doorX===410?['logistics','harbor_freight_sign',.603]:
      o.doorX===1030?['manufacturing','cold_storage_sign',.625]:null;
    if(!facade||!draw(g,facade[0],b.x,b.y,b.w,b.h))return false;
    draw(g,facade[1],b.x+b.w*.25,b.y+b.h*facade[2],b.w*.50,b.h*.067);
    if(facade[0]==='logistics'){
      numberBays(g,b,[.22,.50,.78],.75);
      for(const [name,u] of [['detail_car_gold',.235],['detail_car_red',.50],['detail_truck_gold',.772]])
        draw(g,name,b.x+b.w*u-17,b.y+b.h*.867,34,b.h*.125);
    }
    return true;
  }

  window.ROOKIE_INDUSTRIAL_ART=Object.freeze({
    install,backdrop,mountainReplacement,warmGround,points:view=>points.filter(p=>visible(view,p)),
    containsYards:(x,y)=>x>=8018&&x<9656&&y>=1880&&y<2710,
    paintProp,paintMissionShell,
    qa:()=>new URLSearchParams(location.search).get('pilotQA')==='1'?{
      lot,solids:solids.map(b=>({...b})),props:points.map(p=>({...p})),
      loaded:[...images].filter(([,im])=>im.complete&&im.naturalWidth).map(([name])=>name),
      failed:[...images].filter(([,im])=>im.complete&&!im.naturalWidth).map(([name])=>name)
    }:null
  });
})();
