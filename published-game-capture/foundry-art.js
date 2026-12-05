(() => {
  'use strict';
  if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;

  const art='./assets/foundry-row/';
  const industrial='./assets/industrial-district/';
  const images=new Map();
  const props=[];
  const boxes=[];
  const patches=[];
  const walks=[];
  const lights=[];
  let installed=false;
  const limits={x:6556,y:1260,w:1600,h:1188};
  const buildings=new Map([
    [330,['foundry_no_2','FOUNDRY No. 2']],
    [1110,['machine_works','HARBOR MACHINE WORKS']],
    [340,['tire_muffler','TIRE & MUFFLER']],
  ]);

  function overlaps(a,b,pad=0){
    return a.x<b.x+b.w+pad&&a.x+a.w>b.x-pad&&a.y<b.y+b.h+pad&&a.y+a.h>b.y-pad;
  }
  function get(name){
    if(!images.has(name)){
      const im=new Image();
      im.decoding='async';
      im.src=name.includes('/')?'./assets/'+name:(/^(facade_|street_)/.test(name)?art:industrial)+name+'.png';
      images.set(name,im);
    }
    const img=images.get(name);
    return img.complete&&img.naturalWidth?img:null;
  }
  function draw(g,name,x,y,w,h,alpha=1){
    const im=get(name);
    if(!im)return false;
    g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=alpha;
    g.drawImage(im,x,y,w,h);g.restore();
    return true;
  }
  function prop(name,x,y,w,h,foot=null,emit=false){
    const p={name,x,y,w,h,depth:y+h,emit};
    p.boxes=(foot?(Array.isArray(foot[0])?foot:[foot]):[]).map(([dx,dy,bw,bh])=>({x:x+dx,y:y+dy,w:bw,h:bh}));
    boxes.push(...p.boxes);
    props.push(p);
    return p;
  }
  function lamp(x,y){
    prop('yard_floodlight_mast',x-13,y-115,26,115,[8,101,10,12],true);
    lights.push([x,y+1,110,62,.75]);
  }
  function lantern(x,y){
    prop('street_finish_lantern',x-11,y-80,22,79,[6,66,10,12]);
    lights.push([x,y-1,79,39,.82]);
  }
  function planter(x,y){
    prop('exterior/flower_planter.webp',x-29,y-25,58,25,[3,13,52,12]);
  }
  function painted(name,x,y,w,h){patches.push({name,x,y,w,h});}

  function install(d,roads){
    if(installed||!d)return;
    installed=true;
    const m=d.map;
    const ghosts=[
      ['crates',620,300,100,56],['crates',1450,290,100,56],
      ['crates',700,770,100,56],['forklift',980,290,70,46],
    ];
    const oldFoot=(p)=>ghosts.some(([,x,y,w,h])=>p.x===x&&p.y===y&&p.w===w&&p.h===h);
    const oldDecor=(p)=>ghosts.some(([t,x,y])=>p.t===t&&p.x===x&&p.y===y);
    for(const [kind,x,y,w,h] of ghosts){
      const site=kind==='forklift'?[7458,1628]:x===620?[7077,1419]:x===700?[7083,2202]:[d.x+x,d.y+y];
      prop(kind==='forklift'?'yard_forklift_e':'industrial_crate_cage',site[0],site[1]-28,w,h+29,[0,28,w,h]);
    }

    // Keep the four original shells and driveway openings. Yard fixtures
    // sit against the building edges, clear of the public approaches.
    for(const [x,y,w,h] of [[6633,1396,561,273],[7431,1396,463,270],
                            [6638,1925,548,271],[7420,1923,401,274]])
      painted('yard_concrete_32',x,y,w,h);

    prop('silo_hopper_gray',6674,1410,68,100,[17,71,37,24]);
    prop('refinery_pipe_rack',6656,1505,70,65,[[7,49,10,12],[52,49,10,12]]);
    prop('detail_drums',6657,1568,59,53,[6,28,45,21]);
    prop('detail_pallet_stack',6691,1603,59,46,[7,24,45,18]);
    prop('detail_ground_flowers',6745,1650,79,17);
    prop('detail_shelf',7028,1512,62,77,[8,42,45,28]);
    prop('yard_container_ew_blue',7051,1550,117,63,[7,27,102,31]);
    prop('detail_pallet_stack',7060,1611,64,49,[7,25,47,20]);

    prop('detail_service_canopy',7429,1489,95,72,[[3,58,11,10],[81,58,11,10]]);
    prop('yard_transformer',7481,1535,44,50,[6,28,31,18]);
    prop('detail_dock_bollards',7718,1641,55,18,[[2,10,8,7],[16,10,8,7],[30,10,8,7],[44,10,8,7]]);
    prop('detail_drums',7800,1440,47,56,[6,28,33,24]);

    prop('detail_cable_reels',6655,2056,64,53,[7,29,49,19]);
    prop('detail_shelf',6697,2075,61,74,[7,43,45,25]);
    prop('detail_pallet_stack',7037,2072,53,49,[6,26,40,18]);
    prop('yard_forklift_w',7040,2123,64,50,[6,23,51,23]);
    prop('detail_ground_flowers',6720,2184,156,18);

    prop('yard_container_ew_amber',7434,2022,105,66,[7,28,88,32]);
    prop('detail_shelf',7464,2102,54,69,[7,38,41,26]);
    prop('detail_drums',7451,2141,53,50,[7,25,38,21]);
    prop('detail_pallet_stack',7702,2172,57,49,[6,27,43,17]);
    prop('chainlink_panel_ew',7457,2156,70,38,[0,30,70,5]);
    prop('detail_ground_flowers',7718,2182,74,18);
    prop('foundry_sign',6611,1867,146,57,[[15,46,10,9],[121,46,10,9]]);

    for(const [x,y] of [[6676,1637],[7139,1634],[7440,1661],[7767,1628],
                        [6657,2144],[7055,2200],[7434,2153],[7752,2137]])lamp(x,y);
    for(const [x,y] of [[6755,1683],[7016,1678],[7446,1691],[7770,1683],
                        [6659,1902],[7009,1893],[7455,1916],[7739,1902]])planter(x,y);

    for(const [x,y,w,h] of [[6823,1636,144,56],[7576,1642,158,48],[6764,2180,193,64],[7570,2174,164,54]])
      painted('yard_loading_bay_marks',x,y,w,h);
    for(const [x,y,w,h] of [[6650,1548,94,92],[7029,1555,136,112],[7422,1563,83,71],
                            [6649,2042,106,108],[7424,2066,120,120]])
      painted('yard_hatched_safety_zone',x,y,w,h);
    for(const [x,y] of [[6814,1642],[6871,1642],[6934,1642],[7597,1642],[7676,1642],
                        [6829,2160],[6910,2160],[7582,2160],[7652,2160],[7722,2160]])
      painted('detail_threshold',x,y,49,17);
    for(const [x,y] of [[6970,1663],[7699,1674],[6654,1946],[7445,2029]])
      painted('precinct9-ground-phase5/drain_grate.png',x,y,38,16);

    for(const [x,y,r,s,a] of [[6825,1665,68,39,.75],[6942,1665,65,38,.72],[7601,1665,57,36,.68],
      [7721,1667,69,38,.7],[6824,2179,69,38,.79],[6950,2180,68,36,.7],
      [7591,2185,64,35,.68],[7667,2185,65,37,.75],[7753,2187,62,34,.67],
      [6636,1720,71,42,.55],[6976,1720,71,42,.55],[7316,1720,71,42,.55],
      [7656,1720,71,42,.55],[7996,1720,71,42,.55]])lights.push([x,y,r,s,a]);

    extendNeighborhood();
    finishBlockEdges();
    applyReferenceFrontage();
    for(const b of boxes){
      const hit=roads.find(r=>overlaps(b,r,14));
      if(hit)throw Error('Foundry Row solid is too close to '+hit.id+': '+JSON.stringify(b));
    }
    const relative=boxes.map(b=>({...b,x:b.x-d.x,y:b.y-d.y}));
    d.map={...m,decors:m.decors.filter(p=>!oldDecor(p)&&!(p.t==='sign'&&p.text==='FOUNDRY ROW')),
      solids:m.solids.filter(p=>!oldFoot(p)).concat(relative),
      pedSolids:(m.pedSolids||m.solids).filter(p=>!oldFoot(p)).concat(relative)};
  }

  function extendNeighborhood(){
    for(const [x,y,w,h] of [[6619,1267,323,133],[7484,1266,214,138],[7751,1280,217,141],
      [6656,2216,407,126],[7352,2213,191,129],[7587,2220,190,120],[7202,1358,153,148],
      [7201,1524,234,160],[7192,1916,234,229],[7155,2268,164,48],[7042,1307,120,35]])
      painted('terrace_stone',x,y,w,h);
    for(const [x,y,w,h] of [[6990,1278,459,96],[7114,2232,219,109],[7750,2228,73,110]])
      painted('garden_ground',x,y,w,h);

    for(const [name,x,y,w,h,foot] of [
      ['workers_houses',6634,1268,244,121,[5,20,233,98]],
      ['workers_hall',7204,1360,131,130,[4,31,123,96]],
      ['lunch_canteen',7228,1524,153,125,[5,23,143,98]],
      ['corner_market',7220,1956,174,128,[5,25,164,99]],
      ['utility_works',7505,1275,148,111,[4,25,140,83]],
      ['dispatch_office',7362,2216,169,122,[5,25,159,93]],
      ['mill_apartments',6686,2235,225,109,[5,20,215,86]]
    ])prop('facade_'+name,x,y,w,h,foot);

    // Courtyard furniture uses the low ground footprint. Bus shelters
    // only block at their supports, leaving the covered middle open.
    for(const [name,x,y,w,h,foot] of [
      ['umbrella_red',7178,1603,68,78,[17,53,35,20]],
      ['umbrella_green',7360,1610,65,72,[15,49,40,20]],
      ['umbrella_red',7351,2110,64,68,[14,44,34,22]],
      ['bike_rack',7180,2050,52,35,[5,17,43,16]],
      ['bench',7393,1998,54,37,[4,22,45,12]],
      ['reference_bench',7184,2265,54,37,[4,22,45,12]],
      ['reference_bench',7270,2285,54,37,[4,22,45,12]],
      ['flywheel',7226,2246,45,65,[6,49,33,13]],
      ['bike_rack',7001,1344,55,32,[6,16,43,14]],
      ['reference_bus_stop',7307,1654,98,51,[[6,38,7,11],[84,38,7,11]]],
      ['reference_bus_stop',7302,1875,98,51,[[6,38,7,11],[84,38,7,11]]],
      ['gate_booth',7799,1355,62,70,[5,35,51,32]],
      ['equipment_shed',7892,1315,65,71,[5,31,54,36]],
      ['equipment_shed',7602,2236,73,71,[5,31,63,36]],
      ['freight_dolly',7568,2280,63,47,[5,26,53,18]],
      ['freight_dolly',7327,2317,59,44,[5,24,49,17]],
      ['gate_booth',6944,2245,60,69,[5,36,50,30]],
      ['freight_dolly',7435,1374,58,42,[5,22,48,17]]
    ])prop('street_'+name,x,y,w,h,foot);
    prop('yard_container_ew_amber',7524,2209,98,58,[5,23,88,31]);
    prop('detail_cable_reels',6987,2310,64,48,[5,27,53,19]);

    for(const [x,y,w,h] of [[6914,1291,78,89],[7053,1270,81,97],[7154,1277,78,91],[7330,1267,88,106],
      [7450,1308,69,80],[7704,1283,74,84],[7982,1339,75,90],[7140,1578,75,87],
      [7400,1555,66,80],[7420,1943,76,91],[7021,2240,76,83],[7129,2244,72,82],
      [7280,2225,67,83],[7550,2251,73,86],[7745,2271,64,79]])
      prop('street_tree_planter',x,y,w,h,[w*.22,h*.70,w*.57,h*.27]);
    for(const [x,y,w] of [[6974,1370,91],[7057,1353,137],[7316,1362,97],[7631,1386,79],
      [7166,1664,67],[7370,1665,55],[7200,2137,94],[7141,2324,46],[7264,2324,66],[7546,2316,88]])
      prop('street_flower_rail',x,y,w,27,[3,14,w-6,10]);
    for(const [x,y,w] of [[6679,1390,195],[7041,1343,136],[7302,1350,90],[7523,1396,132],
      [7166,1634,70],[7384,1639,56],[7256,2116,88],[7136,2310,171],[7450,2340,94],[7651,2331,111]])
      painted('detail_ground_flowers',x,y,w,19);
    for(const [x,y] of [[7192,1438],[7421,1394],[7128,1665],[7426,1676],
      [7210,2044],[7398,2156],[7138,2317],[7514,2348]])lamp(x,y);
    for(const [x,y,rx,ry,a] of [[7275,1497,83,45,.62],[7305,1651,87,43,.84],
      [7308,2090,89,47,.78],[7267,2125,68,37,.59],[7381,2150,66,36,.60],
      [6806,1385,110,43,.57],[7571,1392,77,39,.58],[7446,2340,82,36,.55],
      [7730,2312,61,39,.44],[7222,2318,82,37,.59]])lights.push([x,y,rx,ry,a]);
  }

  function finishBlockEdges(){
    const path=(kind,x,y,w,h)=>walks.push({kind,x,y,w,h});
    // Main-street curb and furnishing strips. Leave the spur crossings
    // and their existing curb ramps outside the art pass.
    for(const [x,y,w,h] of [[6560,1686,1255,33],[8035,1686,118,33],
      [6560,1849,1253,34],[8028,1849,125,34]])
      path('sidewalk',x,y,w,h);
    // Town paths meet front steps, the café terraces and bus stops.
    for(const [x,y,w,h] of [[7260,1486,39,49],[7190,1500,239,29],[7257,1646,78,40],
      [7218,1877,52,86],[7207,2083,171,73],[7170,2145,257,37],[7242,2175,37,60],[7161,2261,153,44],
      [7244,2213,37,73],[6776,2196,35,52],[6780,2320,81,35],[7401,2319,83,30],
      [7610,2182,71,40],[7847,1421,54,66],[7201,2341,49,103],
      [7124,2385,98,28],[7238,2385,123,28],[6780,2347,66,75]])
      path('setts',x,y,w,h);
    for(const [x,y,w,h] of [[6829,1650,99,31],[7565,1650,166,32],[6780,2159,177,28],
      [7586,2160,154,30],[7269,1646,94,21],[7252,2082,111,22],
      [7202,2151,179,52],[7744,2204,49,115]])
      path('apron',x,y,w,h);
    for(const [x,y,w,h] of [[7001,1280,438,20],[7143,2332,176,16],[7770,2230,37,97],
      [6734,1268,166,10],[6619,1322,19,96],[7343,1269,78,22],
      [6629,2372,145,19],[6875,2374,225,22],[6923,2414,248,16],[7271,2421,281,19],
      [7402,2378,152,19],[7587,2379,186,21]])
      path('planted_edge',x,y,w,h);

    // Break the rail runs at actual footpaths and service gates.
    for(const [axis,line,a,b] of [
      ['h',1286,7004,7202],['h',1286,7259,7425],['v',7439,1300,1362],
      ['h',2356,7127,7190],['h',2356,7260,7340],['v',7121,2258,2322],['v',7340,2248,2321],
      ['h',1401,6638,6700],['h',1401,6744,6810],['h',1401,6874,6935],
      ['v',6624,1279,1362],['h',2355,6671,6752],['h',2355,6860,6922],
    ])fence('iron',axis,line,a,b);
    for(const [axis,line,a,b] of [
      ['h',1296,7770,7951],['v',7970,1300,1404],['v',7770,1312,1397],
      ['h',1431,7770,7825],['h',1431,7925,7970],
      ['h',2348,7550,7670],['h',2348,7750,7760],['v',7764,2225,2340],['h',2220,7560,7606],['h',2220,7689,7756],
      ['v',6641,1415,1522],['h',1467,6653,6728],['v',7436,1965,2032],
    ])fence('chain',axis,line,a,b);
  }

  function applyReferenceFrontage(){
    const path=(kind,x,y,w,h)=>walks.push({kind,x,y,w,h});
    // Three businesses share the same block. The pedestrian court uses
    // warm brick, and only the two work aprons carry safety markings.
    path('market_brick',7035,1889,513,314);
    path('market_brick',7139,2178,219,256);
    path('market_brick',6645,2329,1022,109);
    path('market_brick',7759,2331,87,107);
    path('setts',7028,2085,119,34);
    path('driveway',7667,2335,92,137);
    painted('yard_hatched_safety_zone',7672,2420,82,38);
    for(const [x,y,w,h] of [[6990,1902,97,21],[7140,1905,63,22],
      [7402,1887,116,22],[7494,1927,48,31],[7103,2212,105,22],[7326,2194,81,20],
      [6643,2359,158,24],[6907,2355,75,22],[7366,2354,103,27],[7533,2366,108,25],
      [7770,2363,55,19]])path('planted_edge',x,y,w,h);

    for(const [name,x,y,w,h,foot] of [
      ['reference_tires',6685,2139,70,55,[7,30,57,22]],
      ['reference_tires',7001,2186,61,50,[7,29,47,18]],
      ['reference_vending',7148,2003,31,57,[4,39,24,15]],
      ['reference_produce',7223,2081,46,34,[4,14,37,16]],
      ['reference_produce',7350,2080,49,34,[5,14,38,16]],
      ['reference_menu',7176,2122,24,44,[5,30,14,10]],
      ['reference_pots',7409,2141,43,28,[4,15,34,10]],
      ['reference_bench',7278,2183,76,36,[5,22,64,12]],
      ['reference_palm',7040,1912,100,145,[39,125,23,15]],
      ['reference_palm',7467,1843,94,134,[35,111,22,17]],
      ['reference_bloomtree',7107,1959,103,125,[41,108,16,14]],
      ['reference_bloomtree',7369,2136,88,98,[35,80,15,14]],
      ['reference_bed',6986,2160,96,37,[5,21,87,13]],
      ['reference_bed',7110,2162,81,32,[7,18,68,11]],
      ['reference_bed',7423,2091,71,31,[5,18,59,10]],
      ['reference_bed',7055,2336,88,32,[5,18,76,6]],
      ['reference_gatehouse',7621,2273,55,67,[6,34,43,29]],
      ['reference_gate',7666,2295,96,67,[[4,54,11,11],[81,54,11,11]]],
      ['reference_pots',7509,2331,40,27,[4,12,30,11]]
    ])prop('street_'+name,x,y,w,h,foot);
    prop('street_finish_cafe',7210,2074,68,67,[13,45,40,22]);
    for(const [x,y,w,h] of [[6744,1873,121,35],[6909,2327,70,29],[7386,2336,90,28]])
      prop('street_finish_planter',x,y,w,h,[6,h-12,w-12,11]);
    prop('eastside_plaque',7060,2299,146,57,[[15,46,10,9],[121,46,10,9]]);

    for(const [x,y,w,h] of [[7384,2026,34,60],[7094,1849,23,49],[7515,1895,26,50],
                            [6949,2160,28,53],[7489,2176,25,48]])
      prop('street_reference_pr_flag',x,y,w,h);
    for(const [x,y] of [[7090,2200],[7170,2152],[7397,2203],[7520,2160],[7541,2338]])lantern(x,y);
    for(const [x,y,rx,ry,a] of [[6886,2178,101,41,.87],[7267,2101,66,38,.91],
      [7347,2102,61,38,.92],[7261,2173,91,40,.71],[7657,2191,76,42,.84],
      [7760,2184,67,40,.79],[7470,2334,92,41,.83],[7683,2381,58,33,.74]])
      lights.push([x,y,rx,ry,a]);
  }

  function fence(style,axis,line,start,end){
    const sections=Math.ceil((end-start)/69);
    for(let i=0;i<sections;i++){
      const a=Math.round(start+(end-start)*i/sections);
      const b=Math.round(start+(end-start)*(i+1)/sections);
      const n=b-a;
      const p=axis==='h'?prop('parcel_fence',a,line-35,n,38,[0,29,n,6]):
        prop('parcel_fence',line-7,a-30,14,n+31,[3,30,8,n]);
      p.fence={style,axis,terminal:i===sections-1};
    }
  }

  function railSprite(p){
    if(p.canvas)return p.canvas;
    const {style,axis,terminal}=p.fence;
    const c=document.createElement('canvas');c.width=p.w;c.height=p.h;
    const g=c.getContext('2d');
    const iron=style==='iron';
    const steel=iron?'#252d30':'#595c58', shine=iron?'#666a62':'#b0b1a0';
    if(axis==='h'){
      const w=p.w;
      g.fillStyle='rgba(18,23,26,.26)';g.fillRect(0,32,w,4);
      if(iron){
        g.fillStyle='#5e5550';g.fillRect(0,27,w,5);
        g.fillStyle='#b59d7d';g.fillRect(0,26,w,2);
        for(let x=4;x<w;x+=8){
          g.fillStyle=steel;g.fillRect(x,8,2,19);
          g.fillStyle=shine;g.fillRect(x,9,1,15);
          g.fillStyle='#929185';g.fillRect(x,7,2,2);
        }
      }else{
        g.save();g.beginPath();g.rect(1,8,w-2,21);g.clip();
        g.fillStyle='rgba(31,41,43,.27)';g.fillRect(0,8,w,22);
        g.strokeStyle='#b0afa24d';g.lineWidth=1;
        for(let x=-24;x<w+24;x+=7){
          g.beginPath();g.moveTo(x,8);g.lineTo(x+21,28);g.stroke();
          g.beginPath();g.moveTo(x,8);g.lineTo(x-21,28);g.stroke();
        }
        g.restore();
      }
      for(const y of [8,26]){
        g.fillStyle=steel;g.fillRect(0,y,w,3);
        g.fillStyle=shine;g.fillRect(0,y,w,1);
      }
      for(const x of terminal?[0,w-5]:[0]){
        g.fillStyle=iron?'#756457':'#333c3c';g.fillRect(x,4,5,31);
        g.fillStyle=iron?'#bfa78a':'#aaaa94';g.fillRect(x,3,5,3);
        g.fillStyle=shine;g.fillRect(x+1,7,1,24);
      }
    }else{
      g.fillStyle='rgba(18,23,26,.22)';g.fillRect(8,30,4,p.h-31);
      g.fillStyle=steel;g.fillRect(4,6,6,p.h-12);
      g.fillStyle=shine;g.fillRect(5,6,1,p.h-12);
      g.fillStyle=iron?'#a28c70':'#72756e';g.fillRect(6,29,4,p.h-30);
      for(let y=8;y<p.h-15;y+=9){
        g.fillStyle=iron?'#242c30':'#9a9c8e';g.fillRect(6,y,3,2);
        g.fillStyle='#383b39';g.fillRect(8,y+1,2,11);
      }
      for(const y of terminal?[1,p.h-32]:[1]){
        g.fillStyle=iron?'#7d6955':steel;g.fillRect(2,y+1,9,29);
        g.fillStyle=iron?'#bfa78a':shine;g.fillRect(2,y,9,3);
        g.fillStyle=shine;g.fillRect(3,y+4,1,23);
      }
    }
    p.canvas=c;return c;
  }

  function shell(g,b,o){
    if(o.worldBuilding?.map!=='eastside')return false;
    const entry=o.doorX===1110&&o.y>500?['storage_depots','STORAGE DEPOTS']:buildings.get(o.doorX);
    if(!entry)return false;
    return draw(g,'facade_'+entry[0],b.x,b.y,b.w,b.h);
  }

  function paintProp(g,p){
    if(p.fence){
      g.drawImage(railSprite(p),p.x,p.y);
      return;
    }
    for(const b of p.boxes){
      g.save();g.fillStyle='rgba(10,17,25,.31)';
      g.beginPath();g.ellipse(b.x+b.w/2,b.y+b.h*.90,b.w*.56,Math.max(3,b.h*.36),0,0,Math.PI*2);g.fill();
      g.restore();
    }
    if(p.name==='foundry_sign'||p.name==='eastside_plaque'){
      const eastside=p.name==='eastside_plaque';
      g.save();g.translate(p.x,p.y);
      g.fillStyle='#2d3736';g.fillRect(15,34,10,21);g.fillRect(121,34,10,21);
      g.fillStyle='#7f7971';g.fillRect(17,40,3,14);g.fillRect(123,40,3,14);
      g.beginPath();g.roundRect(0,1,146,40,6);g.fillStyle=eastside?'#172a3d':'#19443c';g.fill();
      g.strokeStyle='#b9ab7f';g.lineWidth=2;g.stroke();
      g.fillStyle='#f6ddac';g.textAlign='center';g.font='800 16px system-ui';g.fillText(eastside?'HARBOR CITY':'FOUNDRY ROW',73,19);
      g.font='700 9px system-ui';g.fillText(eastside?'EASTSIDE DISTRICT':'EASTSIDE',73,32);g.restore();return;
    }
    if(!draw(g,p.name,p.x,p.y,p.w,p.h)){
      g.fillStyle='#48494b';
      for(const b of p.boxes)g.fillRect(b.x,b.y,b.w,b.h);
    }
    if(p.emit)draw(g,'yard_floodlight_emit',p.x,p.y,p.w,p.h,.84);
  }

  function concrete(p,img){
    if(p.canvas)return p.canvas;
    const c=document.createElement('canvas');c.width=p.w;c.height=p.h;
    const g=c.getContext('2d');
    g.beginPath();g.roundRect(0,0,p.w,p.h,Math.min(13,p.h*.22));g.clip();
    g.fillStyle=g.createPattern(img,'repeat');g.fillRect(0,0,p.w,p.h);
    if(p.name==='garden_ground'){
      g.fillStyle='rgba(32,78,48,.83)';g.fillRect(0,0,p.w,p.h);
    }else if(p.name==='terrace_stone'){
      g.fillStyle='rgba(151,122,91,.32)';g.fillRect(0,0,p.w,p.h);
    }
    const tone=g.createLinearGradient(0,0,0,p.h);
    tone.addColorStop(0,'rgba(20,27,35,.31)');tone.addColorStop(1,'rgba(99,69,53,.18)');
    g.fillStyle=tone;g.fillRect(0,0,p.w,p.h);
    g.lineWidth=1;g.strokeStyle='rgba(26,32,32,.24)';
    const course=p.name==='terrace_stone'?29:p.name==='garden_ground'?p.h+1:54;
    for(let y=13;y<p.h;y+=course){
      g.beginPath();g.moveTo(0,y);g.lineTo(p.w,y);g.stroke();
      for(let x=20+(y%4)*7;x<p.w;x+=64){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+course);g.stroke();}
    }
    let seed=p.x*23+p.y;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<p.w*p.h/280;i++){
      g.fillStyle=i%3?'rgba(32,35,35,.17)':'rgba(217,183,130,.18)';
      g.fillRect(rand()*p.w,rand()*p.h,1+rand()*7,1+rand()*3);
    }
    g.beginPath();g.roundRect(2,2,p.w-4,p.h-4,Math.min(11,p.h*.18));
    g.lineWidth=3;g.strokeStyle='rgba(177,152,108,.35)';g.stroke();
    p.canvas=c;return c;
  }

  let pavingTone;
  function walkSprite(p){
    if(p.canvas)return p.canvas;
    const c=document.createElement('canvas');c.width=p.w;c.height=p.h;
    const g=c.getContext('2d');
    const {w,h,kind}=p;
    let seed=(p.x*729+p.y*149)>>>0;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    if(kind==='driveway'){
      g.fillStyle='#44484a';g.fillRect(0,0,w,h);
      for(let i=0;i<w*h/6;i++){
        g.fillStyle=i%2?'#4f5354':'#393e40';
        g.fillRect(rand()*w,rand()*h,1+rand()*2,1);
      }
      for(const x of [0,w-7]){
        g.fillStyle='#69635a';g.fillRect(x,0,7,h);
        g.fillStyle='#b4a18b';g.fillRect(x+2,0,3,h);
        g.fillStyle='#61594f';for(let y=12;y<h;y+=16)g.fillRect(x,y,7,1);
      }
    }else if(kind==='planted_edge'){
      const radius=Math.min(8,h*.35);
      g.save();g.beginPath();g.roundRect(0,0,w,h,radius);g.clip();
      g.fillStyle='#263e2a';g.fillRect(0,0,w,h);
      for(let x=3;x<w;x+=5+rand()*8){
        for(let row=0;row<2;row++){
          const y=h*(row?.66:.36)+(rand()-.5)*4,r=2+rand()*4;
          g.fillStyle='#203a29';
          g.beginPath();g.ellipse(x+1,y+1,r+1,Math.min(5,r),0,0,Math.PI*2);g.fill();
          g.fillStyle=['#3c5936','#566b36','#627849','#738349'][Math.floor(rand()*4)];
          g.beginPath();g.ellipse(x,y,r,Math.min(4,r),0,0,Math.PI*2);g.fill();
          if(rand()<.2){
            g.fillStyle=rand()<.6?'#d28e60':'#dcbb77';
            g.fillRect(Math.round(x),Math.round(y)-1,2,2);
          }
        }
      }
      g.beginPath();g.roundRect(.5,.5,w-1,h-1,radius);g.strokeStyle='#7e6d53';g.stroke();
      g.restore();
    }else{
      const warm=kind==='market_brick';
      const sett=kind==='setts'||warm,apron=kind==='apron';
      const cw=sett?16:apron?36:33;
      const ch=sett?9:apron?19:15;
      const colors=warm?['#a48876','#ae8b79','#b29580','#9c8776','#ac927d']:
        sett?['#828482','#8f8e82','#8a8580','#a09a87','#797e7b']:
        apron?['#6e7473','#747875','#757876','#7c7d79','#686e6c']:
          ['#a39c89','#b0a58f','#b5ab97','#a9a08c','#a8a291'];
      g.fillStyle=warm?'#75625a':sett?'#555b57':'#777169';g.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=ch){
        for(let x=(Math.floor(y/ch)%2)*Math.floor(cw/2)-cw;x<w;x+=cw){
          g.fillStyle=colors[Math.floor(rand()*colors.length)];
          g.fillRect(x+1,y+1,cw-1,ch-1);
          g.fillStyle='rgba(246,222,178,.13)';g.fillRect(x+2,y+1,cw-2,1);
          for(let i=0;i<(sett?2:6);i++){
            g.fillStyle=i%2?'rgba(35,39,38,.16)':'rgba(238,216,181,.16)';
            g.fillRect(x+2+rand()*(cw-4),y+2+rand()*(ch-4),1+rand()*3,1);
          }
        }
      }
      if(kind==='sidewalk'){
        const edge=p.y<1800?h-5:1;
        g.fillStyle='#686560';g.fillRect(0,edge,w,4);
        g.fillStyle='#c0b5a0';g.fillRect(0,edge+1,w,2);
        for(let x=12;x<w;x+=31){
          g.fillStyle='#898172';g.fillRect(x,edge,1,4);
          g.fillStyle='#aaa18f';g.fillRect(x+7,p.y<1800?2:h-4,3,1);
        }
      }else{
        g.strokeStyle=apron?'#a19b83':'#9d8d73';g.strokeRect(.5,.5,w-1,h-1);
        if(apron&&w>90){
          g.fillStyle='rgba(205,170,104,.56)';
          g.fillRect(3,3,w-6,1);g.fillRect(3,h-4,w-6,1);
        }
      }
    }
    p.canvas=c;return c;
  }

  function districtTone(){
    if(pavingTone)return pavingTone;
    const {w,h}=limits;
    pavingTone=document.createElement('canvas');pavingTone.width=w;pavingTone.height=h;
    const g=pavingTone.getContext('2d');
    g.fillStyle='rgba(10,23,39,.24)';g.fillRect(0,0,w,h);
    g.globalCompositeOperation='destination-in';
    for(const [dx,dy,e] of [[w,0,w],[0,h,h]]){
      const blend=g.createLinearGradient(0,0,dx,dy);
      blend.addColorStop(0,'transparent');blend.addColorStop(110/e,'black');
      blend.addColorStop(1-75/e,'black');blend.addColorStop(1,'transparent');
      g.fillStyle=blend;g.fillRect(0,0,w,h);
    }
    return pavingTone;
  }

  function ground(g,view){
    if(!installed||!overlaps(view,limits))return;
    const surfaceTypes=['yard_concrete_32','terrace_stone','garden_ground'];
    for(const patch of patches){
      if(!surfaceTypes.includes(patch.name)||!overlaps(view,patch))continue;
      const img=get('yard_concrete_32');
      if(img)g.drawImage(concrete(patch,img),patch.x,patch.y);
    }
    for(const p of walks)if(overlaps(view,p))g.drawImage(walkSprite(p),p.x,p.y);
    for(const p of patches)if(!surfaceTypes.includes(p.name)&&overlaps(view,p))draw(g,p.name,p.x,p.y,p.w,p.h);
    g.drawImage(districtTone(),limits.x,limits.y);
    for(const [x,y,w,h,a] of lights){
      if(overlaps(view,{x:x-w,y:y-h,w:w*2,h:h*2})){
        draw(g,'yard_floodlight_pool',x-w,y-h,w*2,h*2,a);
        g.save();g.globalCompositeOperation='screen';
        draw(g,'yard_floodlight_pool',x-w*.61,y-h*.53,w*1.22,h*1.06,a*.83);
        g.restore();
      }
    }
  }

  window.ROOKIE_FOUNDRY_ART=Object.freeze({
    expanded:true,
    edgeDetail:true,
    referenceFrontage:true,
    streetscapeAssets:true,
    walks:Object.freeze([
      Object.freeze({id:'shift-worker',name:'Foundry worker',x:6990,y:1317,x2:7062,y2:1317,
        line:'The Shift Break kitchen opens before the first foundry shift.'}),
      Object.freeze({id:'lunch-customer',name:'Canteen customer',x:7244,y:1699,x2:7296,y2:1699,
        line:'I take my lunch outside when there is a table free.'}),
      Object.freeze({id:'market-shopper',name:'Market shopper',x:7201,y:2243,x2:7318,y2:2243,
        line:'I stop at the market on my way home.'}),
      Object.freeze({id:'bus-rider',name:'Bus rider',x:7215,y:1907,x2:7274,y2:1907,
        line:'The bus stops right in front of the market.'})
    ]),
    install,shell,ground,paintProp,points:view=>props.filter(p=>overlaps(view,p,24)),
    qa:()=>new URLSearchParams(location.search).get('pilotQA')==='1'?{
      fences:props.filter(p=>p.fence).length, walkSurfaces:walks.length,streetscapeAssets:true,
      boxes:boxes.map(b=>({...b})),loaded:[...images].filter(([,im])=>im.complete&&im.naturalWidth).map(([n])=>n),
      failed:[...images].filter(([,im])=>im.complete&&!im.naturalWidth).map(([n])=>n)
    }:null
  });
})();
