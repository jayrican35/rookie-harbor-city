/* Maple Court's residential frontage and its connected neighborhood commons. */
(() => {
  'use strict';
  if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;

  const north={x:-1460,y:730,w:1430,h:530};
  const area={x:-1500,y:680,w:1500,h:1715};
  const inside=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
  const visible=(r,v)=>r.x<v.x+v.w&&r.x+r.w>v.x&&r.y<v.y+v.h&&r.y+r.h>v.y;
  const materials={
    brick:'precinct9-ground-phase5/paver_brick_var.png',
    stone:'precinct9-ground-phase5/paver_stone_var.png'
  };
  const style={
    bench:['foundry-row/street_reference_bench.png',86,42,59,13],
    lamp:['foundry-row/street_finish_lantern.png',24,84,13,12],
    bloom:['foundry-row/street_reference_bloomtree.png',96,120,17,12],
    tree:['community-walk/tree_round.png',98,108,20,14],
    shrub:['community-walk/shrub.png',55,36,30,12],
    flowers:['community-walk/flower_patch.png',53,24,0,0],
    rail:['downtown/flower-rail.png',122,25,110,10],
    bed:['foundry-row/street_reference_bed.png',92,38,66,17],
    planter:['foundry-row/street_finish_planter.png',84,28,71,14],
    fountain:['downtown/civic-fountain.png',140,118,92,52],
    pavilion:['midtown/garden-pavilion.png',205,167,0,0],
    bike:['foundry-row/street_bike_rack.png',67,54,53,12],
    bin:['foundry-row/street_reference_vending.png',24,43,15,12],
    sign:[null,152,68,140,16],
    raised:[null,91,48,86,30],
    swing:[null,116,94,0,0]
  };
  const placements=[
    // Corners of the central fountain court and neighborhood garden.
    ['fountain',-710,1041],['bed',-803,950],['bed',-617,950],['lamp',-831,962],['lamp',-578,962],
    ['bloom',-854,1087],['bloom',-549,1087],['bench',-796,1108],['bench',-625,1108],
    ['planter',-863,1125],['planter',-548,1125],['sign',-727,1144],['bin',-556,1031],
    ['bed',-790,822],['bed',-633,822],['tree',-750,799],['tree',-665,794],
    ['flowers',-772,858],['flowers',-642,859],['rail',-708,879],
    // Orchard canopy and a garden walk at the back of the commons.
    ['tree',-867,766],['bloom',-811,738],['tree',-604,771],['tree',-554,797],
    ['tree',-470,766],['bloom',-397,748],['tree',-287,738],['tree',-168,763],
    ['bloom',-86,829],['tree',-127,887],['tree',-217,853],['bloom',-293,858],
    ['tree',-376,856],['bench',-333,814],['bed',-247,794],['flowers',-248,862],
    ['lamp',-428,810],['lamp',-148,802],['rail',-518,863],['bed',-509,839],
    ['bed',-194,920],['flowers',-459,874],['flowers',-228,909],
    // Shared back gardens give the original homes a visible connection to the park.
    ['bloom',-908,1244],['tree',-841,1289],['flowers',-871,1287],
    ['raised',-726,1267],['bed',-638,1259],['shrub',-597,1308],
    ['rail',-753,1320],['bench',-669,1341],['lamp',-784,1352],
    ['bloom',-580,1382],['flowers',-620,1389],['bed',-907,1393],
    ['tree',-1402,1531],['flowers',-1362,1571],['flowers',-1150,1506],
    ['bloom',-1180,1532],['shrub',-907,1573],['flowers',-792,1602],
    ['bed',-773,1620],['flowers',-312,1538],['flowers',-200,1536],
    ['shrub',-126,1533],['bed',-421,1606],
    // Woodland pavilion and kitchen garden.
    ['pavilion',-1181,1133],['lamp',-1292,1160],['lamp',-1065,1149],
    ['bed',-1310,1077],['bed',-1032,1071],['bench',-1192,1203],['bike',-1096,1206],
    ['flowers',-1344,1146],['flowers',-1005,1156],['bloom',-1353,1221],['tree',-1006,1249],
    ['raised',-1410,1308],['raised',-1306,1308],['raised',-1160,1308],['raised',-1056,1308],
    ['raised',-1410,1360],['raised',-1306,1360],['raised',-1160,1360],['raised',-1056,1360],
    ['lamp',-1451,1370],['lamp',-1011,1370],['bed',-1293,1395],['bed',-1175,1395],
    // Play court, surrounded by shade and benches.
    ['swing',-303,1018],['tree',-454,1009],['bloom',-166,1002],
    ['rail',-401,1135],['rail',-205,1135],['bench',-405,1092],['bench',-203,1092],
    ['lamp',-473,1105],['lamp',-133,1119],['bed',-164,1178],['bin',-234,1091],
    ['tree',-106,1218],['bloom',-370,1209],['flowers',-137,1165],['flowers',-349,1156],
    ['raised',-337,1289],['raised',-234,1289],['raised',-131,1289],
    ['raised',-337,1337],['raised',-234,1337],['raised',-131,1337],
    ['lamp',-392,1300],['lamp',-78,1304],['bench',-201,1380],
    // Harbor Avenue frontage, doors and drive openings kept clear.
    ['flowers',-1409,1653],['flowers',-1182,1640],['bed',-1371,1688],['planter',-1167,1697],
    ['planter',-884,1694],['flowers',-665,1652],['bed',-636,1699],
    ['flowers',-391,1658],['bed',-372,1692],['planter',-116,1700],
    ['flowers',-1090,1694],['flowers',-465,1691],['lamp',-127,1673],
    // South of Harbor Avenue the collector separates homes from Oak Park.
    ['bench',-1117,1979],['lamp',-1108,1951],['raised',-1439,1988],['raised',-1353,1988],
    ['flowers',-1411,2049],['bed',-1149,2010],['bloom',-1421,2080],
    ['bed',-993,1912],['bench',-953,1975],['lamp',-1052,1942],['flowers',-928,2015],
    ['rail',-1405,2298],['planter',-1157,2291],['flowers',-1375,2287],
    ['rail',-739,2311],['flowers',-783,2289],
    ['sign',-349,1906],['lamp',-393,1993],['bench',-389,2021],
    ['bloom',-451,2057],['bed',-370,2075],['flowers',-232,1998],
    ['lamp',-71,1957],['flowers',-66,2049],['bed',-118,2006]
  ];
  const routes=[
    {id:'commons-1',name:'Valeria',style:2,route:[[-1015,1174],[-919,1174],[-814,1174],[-690,1174],[-545,1174]],line:'The walk behind the houses takes you all the way to the gardens.'},
    {id:'commons-2',name:'Mateo',style:3,route:[[-524,1207],[-485,1173],[-452,1158],[-313,1158],[-245,1158]],line:'We meet by the fountain after school.'},
    {id:'commons-3',name:'Lucia',style:2,route:[[-932,914],[-892,891],[-826,894],[-757,902],[-661,901],[-617,896]],line:'The gardens are open. Make yourself at home.'}
  ];
  const paths=[
    [31,[[-1420,1206],[-1334,1186],[-1229,1166],[-1118,1174],[-1015,1174],[-915,1174],[-814,1174],[-690,1174],[-545,1174],[-452,1158],[-314,1158],[-214,1158],[-132,1200],[-77,1285],[-63,1512],[-60,1702]]],
    [30,[[-1055,1694],[-1054,1579],[-1014,1518],[-1008,1404],[-1000,1303],[-1015,1174]]],
    [32,[[-467,1699],[-469,1573],[-476,1502],[-492,1405],[-497,1308],[-524,1207],[-545,1174]]],
    [29,[[-915,1174],[-913,1060],[-932,995],[-932,914],[-892,891],[-826,894],[-757,902],[-661,901],[-617,896],[-547,895],[-480,919],[-424,935],[-336,925],[-241,923],[-151,944],[-99,991]]],
    [25,[[-1409,1384],[-1409,1272],[-1420,1206],[-1441,1152],[-1388,1105],[-1339,1089],[-1319,1035],[-1282,1011],[-1179,1003],[-1107,958],[-1049,925],[-993,911],[-932,914]]],
    [24,[[-908,907],[-904,843],[-838,792],[-776,775],[-681,776],[-596,792],[-510,803],[-431,799],[-340,789],[-265,797],[-195,814],[-130,842],[-97,900],[-99,991]]],
    [22,[[-919,1174],[-879,1214],[-802,1230],[-747,1240],[-674,1229],[-600,1225],[-545,1174]]],
    [25,[[-394,1927],[-330,1947],[-255,1954],[-198,1955],[-128,1956],[-85,1930]]],
    [24,[[-1471,1903],[-1392,1919],[-1302,1959],[-1192,1960],[-1100,1991],[-1019,1987],[-961,1952],[-862,1920]]]
  ];
  const parcels=[
    {x:-887,y:914,w:361,h:242,r:50,type:'brick'},
    {x:-1317,y:1046,w:266,h:143,r:29,type:'stone'},
    {x:-1466,y:1268,w:465,h:146,r:18,type:'stone'},
    {x:-441,y:956,w:276,h:166,r:38,type:'play'},
    {x:-384,y:1251,w:303,h:151,r:20,type:'brick'},
    {x:-435,y:1931,w:305,h:121,r:34,type:'stone'},
    {x:-1473,y:1943,w:347,h:96,r:22,type:'stone'},
    {x:-1107,y:1927,w:216,h:111,r:23,type:'brick'},
    {x:-1496,y:1680,w:1462,h:39,r:2,type:'brick'},
    {x:-1497,y:1849,w:837,h:27,r:2,type:'brick'},
    {x:-497,y:1850,w:456,h:29,r:2,type:'brick'}
  ];
  const images=new Map(),patterns=new WeakMap();
  function load(file){
    if(!file)return null;
    if(!images.has(file)){const im=new Image();im.decoding='async';im.src='./assets/'+file;images.set(file,im);}
    return images.get(file);
  }
  const props=placements.map(([type,x,y],i)=>{
    const [file,w,h,cw,ch]=style[type];
    return {id:'maple-'+type+'-'+i,type,x:x-w/2,y:y-h,w,h,cx:x,depth:y,cw,ch,file};
  });
  const solids=props.flatMap(p=>{
    const box=(x,y,w,h)=>({id:p.id,x,y,w,h});
    if(p.type==='pavilion')return [-81,81].flatMap(x=>[-23,0].map(y=>box(p.cx+x-7,p.depth+y-6,14,13)));
    if(p.type==='swing')return [-46,46].flatMap(x=>[-24,0].map(y=>box(p.cx+x-6,p.depth+y-6,12,14)));
    return p.cw?[box(p.cx-p.cw/2,p.depth-p.ch+2,p.cw,p.ch)]:[];
  });
  const strips=paths.map(([w,points])=>{
    const path=new Path2D();path.moveTo(...points[0]);
    for(let i=1;i<points.length-1;i++){
      const a=points[i],b=points[i+1];
      path.quadraticCurveTo(...a,(a[0]+b[0])/2,(a[1]+b[1])/2);
    }
    path.lineTo(...points.at(-1));
    const x=Math.min(...points.map(p=>p[0]))-w,y=Math.min(...points.map(p=>p[1]))-w;
    return {w,points,path,bounds:{x,y,w:Math.max(...points.map(p=>p[0]))+w-x,h:Math.max(...points.map(p=>p[1]))+w-y}};
  });
  function pattern(g,type){
    const im=load(materials[type]);
    if(!im?.complete||!im.naturalWidth)return type==='brick'?'#bc9277':'#c9bd9f';
    let cache=patterns.get(g);if(!cache){cache={};patterns.set(g,cache);}
    return cache[type]??=g.createPattern(im,'repeat');
  }
  let grassAtlas=null;
  const grassExclusions=[],GRASS_CHUNK=256;
  const limit=n=>Math.max(0,Math.min(1,n));
  const fade=n=>{const t=limit(n);return t*t*(3-2*t);};
  function grassProfile(x,y,grid,turf){
    const woodland=fade((-845-x)/475)*fade((1250-y)/365);
    const orchard=fade((1110-y)/190)*fade((x+585)/345);
    const trimming=fade((y-1380)/160)*fade((1770-y)/95)+fade((y-1875)/115)*fade((2398-y)/115);
    const coarse=grid-.5,fine=turf-.5;
    const stripes=(Math.sin((y+x*.17)*.071)+.35*Math.sin((x-y*.14)*.038))*trimming;
    return [
      94+coarse*31+fine*16-woodland*24-orchard*8+stripes*3.8,
      141+coarse*31+fine*17-woodland*20-orchard*8+stripes*5.3,
      60+coarse*17+fine*13-woodland*9+orchard*6+stripes*2.3
    ];
  }
  function grassTile(x,y){
    const canvas=window.ROOKIE_V127_CITY.renderGrassTile(x,y,grassProfile,area);
    const c=canvas.getContext('2d');
    c.globalCompositeOperation='destination-out';
    for(const b of grassExclusions)if(visible(b,{x,y,w:GRASS_CHUNK,h:GRASS_CHUNK}))
      c.fillRect(Math.floor((b.x-x)/2),Math.floor((b.y-y)/2),Math.ceil(b.w/2)+1,Math.ceil(b.h/2)+1);
    return canvas;
  }
  function paintGrass(g,view){
    if(!window.ROOKIE_V127_CITY)return;
    if(!grassAtlas){
      grassAtlas=document.createElement('canvas');
      grassAtlas.width=Math.ceil(area.w/2);grassAtlas.height=Math.ceil(area.h/2);
      const c=grassAtlas.getContext('2d');
      for(let y=area.y;y<area.y+area.h;y+=GRASS_CHUNK)
        for(let x=area.x;x<area.x+area.w;x+=GRASS_CHUNK)
          c.drawImage(grassTile(x,y),(x-area.x)/2,(y-area.y)/2);
    }
    const x=Math.max(area.x,view.x),y=Math.max(area.y,view.y);
    const right=Math.min(area.x+area.w,view.x+view.w),bottom=Math.min(area.y+area.h,view.y+view.h);
    const w=right-x,h=bottom-y;
    if(w<=0||h<=0)return;
    g.imageSmoothingEnabled=false;
    g.drawImage(grassAtlas,(x-area.x)/2,(y-area.y)/2,w/2,h/2,x,y,w,h);
  }
  const trafficBoxes=[],houses=[],lights=[],castStamps=new Map(),glowStamps=new Map();
  function install(roads,district){
    trafficBoxes.splice(0,trafficBoxes.length,...roads.filter(r=>visible(r,area)));
    grassAtlas=null;grassExclusions.length=0;
    const city=window.ROOKIE_V127_CITY;
    for(const surface of district?.map.ground||[]){
      if(city?.colorKind(surface.c)!=='grass')grassExclusions.push({...surface,x:district.x+surface.x,y:district.y+surface.y});
    }
    houses.length=lights.length=0;
    for(const p of props)if(p.type==='lamp')lights.push([p.cx,p.depth-65,p.depth+3,58]);
    for(const d of district?.map.decors||[]){
      if(d.t==='mchouse'){
        const x=district.x+d.cx,y=district.y+d.dy;
        houses.push({x:x-134,y:y-102,w:268,h:124,cx:x,depth:y});
        lights.push([x+27,y-32,y+2,29]);
      }else if(d.t==='lamp'){
        const x=district.x+d.x,y=district.y+d.y;
        lights.push([x,y-52,y+2,48]);
      }
    }
    lights.push([-1249,1093,1128,40],[-1133,1093,1128,40],[-710,1022,1040,36]);
  }
  const shadowSizes={tree:[109,41,25],bloom:[105,36,26],pavilion:[211,59,50],lamp:[41,12,22],
    bench:[80,15,7],fountain:[132,35,13],raised:[91,22,10],wall:[125,19,9],rail:[119,12,7],
    planter:[78,14,8],bed:[88,16,10],sign:[141,19,13],swing:[104,21,22],bike:[67,16,10],shrub:[48,14,7],bin:[24,10,7]};
  function stamp(cache,key,w,h,paint){
    if(!cache.has(key)){
      const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));cache.set(key,c);
    }
    return cache.get(key);
  }
  function softStamp(key,stops){
    return stamp(glowStamps,key,80,80,c=>{
      const radial=c.createRadialGradient(40,40,0,40,40,40);
      for(const [at,color] of stops)radial.addColorStop(at,color);
      c.fillStyle=radial;c.fillRect(0,0,80,80);
    });
  }
  function shadow(g,p,size){
    const [w,h,drift]=size;
    const sprite=stamp(castStamps,'ground',80,48,c=>{
      c.translate(40,24);c.scale(38,20);
      const fade=c.createRadialGradient(0,0,.34,0,0,1.02);
      fade.addColorStop(0,'#192d32ad');fade.addColorStop(.62,'#1b2d3670');fade.addColorStop(1,'#28403600');
      c.fillStyle=fade;c.fillRect(-1,-1,2,2);
    });
    g.save();g.translate(p.cx+drift,p.depth+3);g.transform(1,.12,-.43,1,0,0);
    g.drawImage(sprite,-w/2,-h*.50,w,h);
    g.restore();
  }
  function paintShadows(g,view){
    if(!visible(area,view))return;
    for(const p of houses)if(visible(p,view)){
      g.fillStyle='#283d3c39';g.beginPath();
      g.moveTo(p.x,p.depth-32);g.lineTo(p.x+p.w,p.depth-32);
      g.lineTo(p.x+p.w+36,p.depth+25);g.lineTo(p.x+33,p.depth+25);g.closePath();g.fill();
      g.fillStyle='#162a2e39';g.fillRect(p.x+10,p.depth-6,p.w-17,12);
    }
    for(const p of props)if(shadowSizes[p.type]&&visible(p,view))shadow(g,p,shadowSizes[p.type]);
  }
  const details=[
    [-783,967,'drain'],[-560,1055,'drain'],[-1113,1169,'stone'],[-1048,1191,'leaves'],
    [-950,1228,'leaves'],[-680,1149,'stone'],[-704,977,'mosaic'],[-708,1078,'mosaic'],
    [-321,1047,'play'],[-283,1078,'play'],[-379,978,'leaves'],[-154,1210,'leaves'],
    [-1328,1337,'clay'],[-1188,1338,'clay'],[-290,1315,'clay'],[-95,1376,'stone'],
    [-1047,1699,'drain'],[-463,1682,'drain'],[-1443,1700,'leaves'],[-126,1708,'leaves'],
    [-1190,1863,'drain'],[-805,1863,'drain'],[-314,1865,'drain'],[-70,1871,'leaves'],
    [-287,1921,'stone'],[-177,1941,'leaves'],[-1337,1946,'clay'],[-1112,1970,'clay']
  ];
  function paintDetails(g,view){
    for(const [x,y,type] of details){
      if(!visible({x:x-18,y:y-12,w:36,h:24},view))continue;
      g.save();g.translate(x,y);
      if(type==='drain'){
        g.fillStyle='#857e6c';g.fillRect(-9,-3,18,8);
        g.fillStyle='#373f42';g.fillRect(-8,-2,16,5);
        g.fillStyle='#a6a397';for(let i=-6;i<8;i+=3)g.fillRect(i,-2,1,5);
      }else if(type==='mosaic'){
        for(const [dx,dy] of [[0,0],[-8,0],[8,0],[0,-5],[0,5]]){
          g.fillStyle=dx||dy?'#b69170':'#58796d';g.fillRect(dx-3,dy-2,6,4);
        }
      }else if(type==='play'){
        g.strokeStyle=x%2?'#edc17d':'#a5c5be';g.lineWidth=2;
        g.strokeRect(-10,-7,10,9);g.strokeRect(0,-7,10,9);g.strokeRect(-5,2,10,9);
      }else{
        const tones=type==='leaves'?['#796641','#d2a666','#637949','#a78349']:type==='clay'?['#b87c54','#d9ad7b','#96634c']:['#a98e71','#ece0b9','#9eaa92'];
        for(let i=0;i<12;i++){
          g.fillStyle=tones[i%tones.length];
          g.fillRect(((i*19+x+1800)%33)-16,((i*7+y)%15)-7,i%3+1,i%2+1);
        }
      }
      g.restore();
    }
  }
  function glow(g,view,zoom,phase){
    if(zoom<.24||!visible(area,view))return;
    const night=phase==='night',evening=night||phase==='dusk'||phase==='evening';
    const floor=softStamp('floor',[[0,'#ffd38a82'],[.46,'#ffb64c3b'],[1,'#ffbb5000']]);
    const bulb=softStamp('bulb',[[0,'#fff5bfff'],[.22,'#ffd87abf'],[.54,'#ffb35346'],[1,'#ffad4000']]);
    g.save();
    if(evening){
      const shade=softStamp('dusk',[[0,'#172c53c4'],[.65,'#23394e7d'],[1,'#24384f00']]);
      g.globalAlpha=night ? .48 : .29;
      g.drawImage(shade,area.x,area.y,area.w,area.h);
    }
    g.globalCompositeOperation='screen';
    for(const [x,y,base,r] of lights){
      if(!visible({x:x-r,y:y-28,w:r*2,h:base-y+72},view))continue;
      g.globalAlpha=evening ? .87 : .42;g.drawImage(floor,x-r,base-r*.43,r*2,r*.86);
      g.globalAlpha=evening ? .99 : .72;g.drawImage(bulb,x-14,y-13,28,26);
      g.globalAlpha=1;
      g.fillStyle=evening?'#fff0ad':'#ffe1a1';g.fillRect(x-1,y-2,3,3);
    }
    g.restore();
  }
  function ground(g,view){
    if(!visible(area,view))return;
    g.save();g.beginPath();g.rect(area.x,area.y,area.w,area.h);
    // Overlapping road strips may cancel in an even-odd mask. Avoid that by
    // clipping each intersecting strip in turn before painting.
    g.beginPath();g.rect(area.x,area.y,area.w,area.h);g.clip();
    for(const r of trafficBoxes)if(visible(r,view)){
      g.beginPath();g.rect(area.x,area.y,area.w,area.h);g.rect(r.x,r.y,r.w,r.h);g.clip('evenodd');
    }
    paintGrass(g,view);
    for(const p of parcels){
      if(!visible(p,view))continue;
      g.beginPath();g.roundRect(p.x,p.y+3,p.w,p.h,p.r);
      g.fillStyle='#34472966';g.fill();
      g.beginPath();g.roundRect(p.x,p.y,p.w,p.h,p.r);
      g.fillStyle=p.type==='play'?'#547d6a':pattern(g,p.type);g.fill();
      g.lineWidth=3;g.strokeStyle=p.type==='play'?'#dcc193':'#9b8166';g.stroke();
      if(p.type==='play'){
        g.beginPath();g.roundRect(p.x+10,p.y+10,p.w-20,p.h-20,p.r-7);
        g.strokeStyle='#e6c689ae';g.lineWidth=2;g.setLineDash([6,6]);g.stroke();g.setLineDash([]);
      }
    }
    const visibleStrips=strips.filter(({bounds})=>visible(bounds,view));
    g.lineJoin='round';g.lineCap='butt';
    for(const [extra,paint] of [[15,'#47593561'],[8,'#a78d5591'],[5,'#8f765c'],[0,pattern(g,'stone')]]){
      g.strokeStyle=paint;
      for(const {w,path} of visibleStrips){g.lineWidth=w+extra;g.stroke(path);}
    }
    paintDetails(g,view);
    g.restore();
  }
  function drawCustom(g,p){
    g.save();g.translate(p.cx,p.depth);
    if(p.type==='sign'){
      g.fillStyle='#1e2c2244';g.fillRect(-75,-5,151,9);
      g.fillStyle='#725b44';g.fillRect(-72,-15,144,14);
      g.fillStyle='#ddbc93';g.fillRect(-72,-17,144,5);
      for(const x of [-67,54]){g.fillStyle='#a98666';g.fillRect(x,-50,13,43);g.fillStyle='#e7c895';g.fillRect(x-3,-53,19,6);}
      g.fillStyle='#123338';g.beginPath();g.roundRect(-59,-56,118,41,8);g.fill();
      g.strokeStyle='#dcb579';g.lineWidth=3;g.stroke();
      g.textAlign='center';g.fillStyle='#f7e9bb';g.font='900 12px Georgia,serif';
      g.fillText(p.cx<-500?'MAPLE COMMONS':'OLD HARBOR OAK',0,-32);
      g.fillStyle='#cbab75';g.font='bold 7px system-ui';g.fillText('HARBOR CITY',0,-21);
    }else if(p.type==='raised'){
      g.fillStyle='#40382a55';g.fillRect(-45,-7,93,8);
      g.fillStyle='#735341';g.fillRect(-44,-29,88,29);
      g.fillStyle='#c59465';g.fillRect(-44,-30,88,5);g.fillRect(-44,-9,88,3);
      g.fillStyle='#573b2f';g.fillRect(-38,-25,76,14);
      for(let i=0;i<10;i++){
        const x=-36+i*8,y=-22+(i%3)*2;
        g.fillStyle='#294f30';g.fillRect(x,y,8,7);
        g.fillStyle=i%2?'#78a94a':'#4c8a42';g.fillRect(x+1,y-4,6,6);
        g.fillStyle=i%3?'#dabc49':'#bb5653';g.fillRect(x+3,y-3,2,2);
      }
    }else{
      g.strokeStyle='#243a3a5e';g.lineWidth=4;g.beginPath();g.moveTo(-50,3);g.lineTo(59,3);g.stroke();
      for(const x of [-44,44]){
        g.strokeStyle='#2c4260';g.lineWidth=7;g.beginPath();g.moveTo(x-6,0);g.lineTo(x,-63);g.lineTo(x+6,-24);g.stroke();
        g.strokeStyle='#54a4aa';g.lineWidth=3;g.beginPath();g.moveTo(x-7,-2);g.lineTo(x-1,-61);g.lineTo(x+6,-25);g.stroke();
      }
      g.fillStyle='#d97f4b';g.fillRect(-48,-66,96,7);
      g.fillStyle='#f5c478';g.fillRect(-48,-67,96,3);
      for(const x of [-29,12]){
        g.fillStyle='#b0beb7';g.fillRect(x,-58,2,33);g.fillRect(x+15,-58,2,33);
        g.fillStyle='#284454';g.fillRect(x-3,-27,22,5);g.fillStyle='#73909b';g.fillRect(x-3,-27,22,2);
      }
    }
    g.restore();
  }
  function paint(g,p){
    if(!p.file){drawCustom(g,p);return;}
    const im=load(p.file);
    if(im.complete&&im.naturalWidth){g.drawImage(im,p.x,p.y,p.w,p.h);return;}
    if(p.cw){g.fillStyle='#947556';g.fillRect(p.cx-p.cw/2,p.depth-p.ch,p.cw,p.ch);}
    else for(const b of solids)if(b.id===p.id){g.fillStyle='#947556';g.fillRect(b.x,b.y,b.w,b.h);}
  }
  function tireSurface(x,y){
    if(!inside(area,x,y))return null;
    for(const p of parcels)if(inside(p,x,y))return 'concrete';
    for(const s of strips)if(inside(s.bounds,x,y)){
      for(let i=1;i<s.points.length;i++){
        const [a,b]=[s.points[i-1],s.points[i]],dx=b[0]-a[0],dy=b[1]-a[1];
        const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
        if((x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2<(s.w/2)**2)return 'concrete';
      }
    }
    return null;
  }
  window.ROOKIE_MAPLE_ART=Object.freeze({
    install,ground,paint,paintShadows,glow,tireSurface,walks:routes,solids,
    containsNorth:(x,y)=>inside(north,x,y),
    points:view=>visible(area,view)?props.filter(p=>visible(p,view)):[]
  });
})();
