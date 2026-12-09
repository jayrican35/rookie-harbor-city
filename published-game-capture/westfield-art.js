/* Westfield Garden District. All placements are in the connected campaign's world coordinates. */
(function(){
  'use strict';
  if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;

  const bounds={x:-3100,y:1100,w:1600,h:1300};
  const houses=[
    {file:'mint-veranda',x:-2918,y:1555,w:213,h:188},
    {file:'terracotta-lodge',x:-2618,y:1580,w:229,h:177},
    {file:'courtyard-villa',x:-2318,y:1546,w:222,h:184},
    {file:'coral-gallery',x:-2018,y:1570,w:224,h:195},
    {file:'gold-bungalow',x:-1726,y:1556,w:209,h:169},
    {file:'courtyard-villa',x:-2856,y:2073,w:220,h:182},
    {file:'slate-duplex',x:-2495,y:2054,w:239,h:191}
  ];
  const walks=[
    {id:'sweep',name:'MRS. QUINT',role:'gardener',style:3,route:[[-2858,1288],[-2694,1288],[-2530,1288],[-2424,1288]],stops:[0,2]},
    {id:'overlook',name:'ELENA',role:'hiker',style:2,route:[[-1870,1288],[-1870,1480],[-1870,1660],[-1975,1660]],stops:[0,3]},
    {id:'square',name:'MATEO',role:'gardener',style:3,route:[[-2228,2168],[-2116,2168],[-2080,2149],[-2080,2110]],stops:[0,3]}
  ];
  const paths=[
    [-2934,1266,1264,48],[-2934,1305,152,82],[-2498,1216,294,112],
    [-2814,1314,41,354],[-2185,1314,43,352],[-1894,1314,43,352],[-1894,1676,40,19],[-2185,1676,40,19],[-2814,1676,40,19],
    [-3060,1640,1488,42],[-1585,1542,53,174],
    [-2966,2133,1020,50],[-2187,1898,219,286],[-2224,2129,271,55],
    [-2101,1848,42,63]
  ].map(([x,y,w,h])=>({x,y,w,h}));
  for(const [i,{x,y}] of houses.entries()){
    const south=i>=5,foot=south?2139:1653;
    const entrances=i===6?[x-50,x+50]:[x+(i===0?-8:i===4?6:0)];
    for(const entry of entrances)paths.push({x:entry-18,y:y-3,w:36,h:foot-y+5});
  }
  function gardenSegments(x,w,top,bottom){
    let spans=[[x,x+w]];
    for(const path of paths){
      if(top>=path.y+path.h||bottom<=path.y)continue;
      const start=path.x-6,end=path.x+path.w+6;
      spans=spans.flatMap(([left,right])=>{
        if(start>=right||end<=left)return [[left,right]];
        return [[left,Math.min(start,right)],[Math.max(end,left),right]].filter(([a,b])=>b-a>=14);
      });
    }
    return spans.map(([left,right])=>[left,right-left]);
  }
  const ponds=[{x:-2370,y:1266,rx:50,ry:30},{x:-2080,y:2019,rx:39,ry:27}];
  const beds=[
    [-2908,1328,90,31],[-2735,1338,172,34],[-2546,1338,139,34],[-2324,1344,119,38],
    [-2116,1328,173,38],[-1836,1334,145,34],
    [-3032,1582,64,30],[-2867,1596,89,25],[-2709,1609,58,26],[-2559,1601,68,29],
    [-2409,1577,67,32],[-2257,1585,65,32],[-2102,1597,60,29],[-1951,1608,65,30],
    [-1799,1582,45,23],[-1661,1585,62,25],
    [-2925,2092,44,24],[-2817,2091,84,25],[-2629,2080,66,34],[-2395,2096,97,24],
    [-2168,1922,53,28],[-2044,1922,53,28],[-2165,2070,54,26],[-2046,2070,56,27]
  ].flatMap(([x,y,w,h])=>gardenSegments(x,w,y,y+h).map(([left,width])=>({x:left,y,w:width,h})));
  const treeRows=[
    [-3036,1304,116],[-2980,1398,108],[-2833,1422,90],[-2719,1390,78],[-2576,1398,92],
    [-2230,1402,109],[-2091,1398,110],[-1947,1413,84],[-1740,1400,106],[-1583,1416,106],
    [-2787,1523,74],[-2479,1539,84],[-2170,1519,72],[-1813,1539,87],[-1614,1478,90],
    [-2919,1981,104],[-2712,1998,94],[-2692,2202,84],[-2272,1981,103],[-2257,2201,95]
  ];
  const files={
    tree:'exterior/shade_tree.webp',
    bench:'exterior/bench.webp',lamp:'exterior/lamp.webp',fountain:'exterior/fountain.webp',
    pavilion:'midtown/garden-pavilion.png'
  };
  const fences=[
    [-3006,1623,102],[-2893,1623,63],[-2711,1629,63],[-2592,1629,87],
    [-2406,1619,64],[-2284,1619,81],[-2122,1627,64],[-1979,1627,56],
    [-1799,1620,45],[-1697,1620,65],
    [-2933,2121,53],[-2824,2121,85],[-2615,2119,58],[-2419,2119,84]
  ].flatMap(([x,y,w])=>gardenSegments(x,w,y-3,y+4).map(([left,width])=>[left,y,width]));
  const images=new Map(),props=[],solids=[],vehicleSolids=[],rooms=[];
  let installed=false,groundLayers=null,riverLayer=null;
  const within=(x,y,b)=>x>=b.x&&y>=b.y&&x<b.x+b.w&&y<b.y+b.h;
  const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const visible=(b,v)=>!v||overlaps({x:b.x-28,y:b.y-28,w:b.w+56,h:b.h+56},v);
  function art(file){
    if(!images.has(file)){
      const im=new Image();im.decoding='async';im.src='./assets/'+file;images.set(file,im);
    }
    return images.get(file);
  }
  function mark(id,b,roads){
    if(!roads.some(r=>overlaps(r,b)))solids.push({...b,id:'westfield:'+id});
  }
  function prop(file,x,y,w,h,kind){
    art(file);
    const item={file,x,y,w,h,kind,depth:y};
    props.push(item);return item;
  }
  function install(d,roads){
    if(!d||installed)return;
    installed=true;
    const legacy=d.map.decors.filter(o=>['house','bench','bigtree','tree','mailbox','sign','flowerbed','planter'].includes(o.t)||o.worldBuilding?.house);
    const retired=legacy.flatMap(o=>{
      if(o.t==='house'||o.t==='bench'||o.worldBuilding?.house)return [{x:o.x,y:o.y,w:o.w,h:o.h}];
      if(o.t==='tree'||o.t==='bigtree')return [{x:o.x-8,y:o.y-6,w:16,h:14}];
      if(o.t==='mailbox')return [{x:o.x-10,y:o.y-8,w:20,h:16}];
      if(o.t==='sign')return [{x:o.x-4,y:o.y-4,w:8,h:8}];
      return [];
    });
    const keep=b=>!retired.some(o=>o.x===b.x&&o.y===b.y&&o.w===b.w&&o.h===b.h);
    d.map={...d.map,decors:d.map.decors.filter(o=>!legacy.includes(o)).map(o=>o.t==='car'?{...o,x:1510,y:325}:o),
      solids:d.map.solids?.filter(keep).map(b=>b.x===1368&&b.y===197?{...b,x:1510,y:325}:b),
      pedSolids:d.map.pedSolids?.filter(keep).map(b=>b.x===1368&&b.y===197?{...b,x:1510,y:325}:b)};
    for(const [i,h] of houses.entries()){
      const sprite=prop('westfield/'+h.file+'.webp',h.x,h.y,h.w,h.h,'house');
      const body={x:h.x-h.w*.43,y:h.y-h.h*.77,w:h.w*.86,h:h.h*.77,id:'westfield:house-'+i};
      sprite.rooms=window.ROOKIE_WESTFIELD_INTERIORS?.build(h,i);
      if(sprite.rooms){
        vehicleSolids.push(body);rooms.push(...sprite.rooms);
      }else mark('house-'+i,body,roads);
    }
    for(const [i,[x,y,w]] of treeRows.entries()){
      prop(files.tree,x,y,w,w*.93,'tree');mark('tree-'+i,{x:x-9,y:y-9,w:18,h:14},roads);
    }
    for(const [i,[x,y]] of [[-2894,1355],[-2547,1329],[-2220,1329],[-1785,1305],[-3001,1630],
      [-2738,1630],[-1812,1630],[-2164,2050],[-1999,2050],[-2180,2200],[-2014,2200]].entries()){
      prop(files.bench,x,y,55,26,'bench');mark('bench-'+i,{x:x-23,y:y-11,w:46,h:12},roads);
    }
    for(const [i,[x,y]] of [[-2928,1315],[-2700,1318],[-2480,1317],[-2260,1317],[-2060,1317],[-1840,1317],[-1690,1317],
      [-3038,1632],[-2770,1630],[-2462,1630],[-2153,1630],[-1838,1632],[-2168,2114],[-1989,2126]].entries()){
      prop(files.lamp,x,y,19,54,'lamp');mark('lamp-'+i,{x:x-4,y:y-7,w:8,h:10},roads);
    }
    for(const [i,[x,y,w]] of fences.entries())mark('fence-'+i,{x,y:y-2,w,h:5},roads);
    mark('district-sign',{x:-2819,y:1259,w:156,h:10},roads);
    for(const [i,b] of beds.entries())mark('planter-'+i,{x:b.x+2,y:b.y+3,w:b.w-4,h:b.h-5},roads);
    for(const [i,p] of ponds.entries()){
      prop(files.fountain,p.x,p.y+17,p.rx*1.52,p.rx*1.16,'fountain');
      mark('fountain-'+i,{x:p.x-p.rx*.74,y:p.y-p.ry*.63,w:p.rx*1.48,h:p.ry*1.36},roads);
    }
    prop(files.pavilion,-2886,1404,151,105,'pavilion');
    mark('pavilion-post-west',{x:-2946,y:1376,w:12,h:22},roads);
    mark('pavilion-post-east',{x:-2836,y:1376,w:12,h:22},roads);
  }

  const pixel=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function seed(x,y){
    let n=Math.imul(x,374761393)^Math.imul(y,668265263);
    n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;
  }
  function canvas(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function paved(g,b,brick){
    const {x,y,w,h}=b;
    pixel(g,'#776e62',x-2,y+1,w+4,h+3);
    pixel(g,'#d2c5a9',x,y,w,h);
    pixel(g,brick?'#bb9f88':'#bdb5a1',x+2,y+2,w-4,h-4);
    g.save();g.beginPath();g.rect(x+2,y+2,w-4,h-4);g.clip();
    const step=brick?9:17,span=brick?19:32;
    for(let yy=Math.floor(y/step)*step;yy<y+h;yy+=step){
      for(let xx=Math.floor(x/span)*span-span+(Math.floor(yy/step)%2)*Math.floor(span/2);xx<x+w;xx+=span){
        const n=seed(xx,yy);
        pixel(g,(brick?['#b79780','#c5a991','#bd9e86','#c2a58d']:['#c0b8a4','#b7ae9b','#c9bea7','#c2baa6'])[n%4],xx,yy,span-1,step-1);
        if(n%6===0)pixel(g,'#d5c8b4',xx+3,yy+2,5,1);
      }
    }
    g.restore();
  }
  function garden(g,b,index){
    const {x,y,w,h}=b;
    pixel(g,'#273b2d77',x+5,y+7,w,h);
    pixel(g,'#726150',x,y,w,h);
    pixel(g,'#dcb998',x+1,y+1,w-2,h-2);
    pixel(g,'#464637',x+4,y+4,w-8,h-8);
    const bloom=[['#c34375','#ed739a','#ffc2c5'],['#a36231','#ed9d53','#ffe2a1'],['#74508c','#ad79cb','#e4b5ef']][index%3];
    for(let yy=y+7;yy<y+h-5;yy+=7)for(let xx=x+7;xx<x+w-5;xx+=7){
      const n=seed(xx,yy);
      pixel(g,['#344b31','#4a6133','#536a36','#738747'][n%4],xx-2,yy-2,6,5);
      if(n%5<3){
        pixel(g,bloom[0],xx,yy-3,4,4);pixel(g,bloom[1],xx+1,yy-4,3,2);
        if(n%2)pixel(g,bloom[2],xx+1,yy-3,1,1);
      }
    }
    pixel(g,'#e9cbac',x+2,y+h-4,w-4,2);
  }
  function gardenSign(g){
    const x=-2820,y=1243;
    pixel(g,'#253b32',x-3,y+14,164,15);
    pixel(g,'#8b7e67',x,y-15,158,39);
    pixel(g,'#d3b686',x+3,y-12,152,31);
    pixel(g,'#193634',x+6,y-9,146,25);
    g.textAlign='center';g.fillStyle='#fff0bd';g.font='bold 13px Georgia';g.fillText('WESTFIELD',x+79,y+2);
    g.font='bold 8px sans-serif';g.fillText('GARDEN DISTRICT',x+79,y+12);
  }
  function buildGround(region){
    const c=canvas(region.w,region.h),g=c.getContext('2d');
    g.translate(-region.x,-region.y);
    if(region.y<1300){
      const trail=new Path2D();
      trail.moveTo(-2550,1288);trail.bezierCurveTo(-2500,1220,-2482,1184,-2392,1180);
      trail.bezierCurveTo(-2300,1177,-2233,1151,-2153,1151);
      trail.bezierCurveTo(-2041,1150,-2011,1231,-1910,1274);
      g.save();g.lineCap='butt';g.lineJoin='round';
      for(const [width,color] of [[34,'#7a7657'],[29,'#c3ac83'],[24,'#ae9973']]){
        g.strokeStyle=color;g.lineWidth=width;g.stroke(trail);
      }
      g.restore();
      paved(g,{x:-2202,y:1118,w:104,h:63},false);
    }
    for(const [i,r] of paths.entries())if(overlaps(r,region))paved(g,r,i%3===0);
    for(const [i,b] of beds.entries())if(overlaps(b,region))garden(g,b,i);
    for(const p of ponds){
      g.beginPath();g.ellipse(p.x,p.y,p.rx+3,p.ry+4,0,0,Math.PI*2);g.fillStyle='#817261';g.fill();
      g.beginPath();g.ellipse(p.x,p.y-2,p.rx,p.ry,0,0,Math.PI*2);g.fillStyle='#dbc19b';g.fill();
      g.beginPath();g.ellipse(p.x,p.y-3,p.rx-7,p.ry-6,0,0,Math.PI*2);g.fillStyle='#317a81';g.fill();
    }
    for(const [x,y,w] of fences){
      if(!within(x,y,region))continue;
      pixel(g,'#253a3377',x-1,y,w+5,5);
      pixel(g,'#2e493b',x,y-9,w,2);pixel(g,'#415a44',x,y-4,w,2);
      for(let at=x;at<=x+w;at+=7)pixel(g,'#365041',at,y-13,2,15);
      for(const at of [x,x+w-2]){
        pixel(g,'#79776a',at-2,y-17,6,19);pixel(g,'#c4b595',at-3,y-18,8,3);
      }
    }
    for(const p of props){
      if(p.kind!=='lamp'||!within(p.x,p.y,region))continue;
      const lamp=g.createRadialGradient(p.x,p.y,2,p.x,p.y,30);
      lamp.addColorStop(0,'rgba(255,218,130,.31)');lamp.addColorStop(1,'rgba(255,218,130,0)');
      pixel(g,lamp,p.x-30,p.y-30,60,60);
    }
    if(region.y<1300)gardenSign(g);
    return {c,region};
  }
  function paintLayer(g,c,b,view){
    const x=Math.max(b.x,Math.floor(view?.x??b.x));
    const y=Math.max(b.y,Math.floor(view?.y??b.y));
    const right=Math.min(b.x+b.w,view?Math.ceil(view.x+view.w):b.x+b.w);
    const bottom=Math.min(b.y+b.h,view?Math.ceil(view.y+view.h):b.y+b.h);
    const w=right-x,h=bottom-y;
    if(w>0&&h>0)g.drawImage(c,x-b.x,y-b.y,w,h,x,y,w,h);
  }
  function ground(g,view){
    if(!installed||!visible(bounds,view))return;
    groundLayers??=[{x:-3080,y:1098,w:1561,h:636},{x:-2970,y:1847,w:1030,h:372}].map(buildGround);
    for(const {c,region:r} of groundLayers)if(visible(r,view))paintLayer(g,c,r,view);
  }
  function points(view){
    if(!installed||!visible(bounds,view))return [];
    return props.filter(p=>visible({x:p.x-p.w/2,y:p.y-p.h,w:p.w,h:p.h},view));
  }
  function paint(g,p){
    const im=art(p.file);
    if(im.naturalWidth){
      g.imageSmoothingEnabled=false;
      const left=Math.round(p.x-p.w/2);
      if(!p.rooms?.some(room=>room.roof<.995)){
        g.drawImage(im,left,p.y-p.h,p.w,p.h);
        return;
      }
      const part=p.w/p.rooms.length,source=im.naturalWidth/p.rooms.length;
      g.save();
      for(const [i,room] of p.rooms.entries()){
        g.globalAlpha=room.roof;
        g.drawImage(im,i*source,0,source,im.naturalHeight,left+i*part,p.y-p.h,part,p.h);
      }
      g.restore();
    }
  }
  function shadows(g,view){
    for(const p of points(view)){
      if(!['house','tree','pavilion'].includes(p.kind))continue;
      g.fillStyle='rgba(15,33,24,.20)';g.beginPath();
      g.ellipse(p.x+9,p.y-3,p.w*.49,Math.min(p.h*.14,21),-.07,0,Math.PI*2);g.fill();
    }
  }

  const creek=[[-3100,570],[-2930,625],[-2780,704],[-2600,775],[-2460,811],[-2330,844],
    [-2210,896],[-2080,980],[-1955,997],[-1825,1040],[-1705,1042]];
  const creekBounds={x:-3100,y:272,w:1500,h:884};
  function channel(points){
    const line=new Path2D();line.moveTo(...points[0]);for(const p of points.slice(1))line.lineTo(...p);return line;
  }
  function rock(g,x,y,size,n){
    const path=new Path2D();
    path.moveTo(x-size,y+size*.26);path.lineTo(x-size*.78,y-size*.31);
    path.lineTo(x-size*.21,y-size*.61);path.lineTo(x+size*.42,y-size*.52);
    path.lineTo(x+size*.91,y-size*.08);path.lineTo(x+size*.53,y+size*.4);path.closePath();
    g.fillStyle=['#64746a','#7a8070','#778471','#8c8972'][n%4];g.fill(path);
    g.strokeStyle='#425c51';g.lineWidth=2;g.stroke(path);
    pixel(g,'#a6a38b',x-size*.55,y-size*.32,size*.64,2);
    pixel(g,'#75854c',x+size*.15,y+size*.20,size*.52,3);
  }
  function buildCreek(){
    const c=canvas(creekBounds.w,creekBounds.h),g=c.getContext('2d');
    g.translate(-creekBounds.x,-creekBounds.y);g.lineCap=g.lineJoin='round';
    const path=channel(creek);
    for(const [w,color] of [[190,'#33594c'],[172,'#6a7860'],[146,'#426c67'],[126,'#225a6c'],[104,'#237c88'],[62,'#388e91']]){
      g.lineWidth=w;g.strokeStyle=color;g.stroke(path);
    }
    for(let i=1;i<creek.length;i++){
      const [ax,ay]=creek[i-1],[bx,by]=creek[i],dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy);
      for(let at=9;at<len;at+=13){
        const n=seed(i,at),x=ax+dx*at/len,y=ay+dy*at/len;
        for(const side of [-1,1]){
          const offset=side*(67+n%22);
          rock(g,x-offset*dy/len,y+offset*dx/len,6+n%14,n);
        }
        pixel(g,['#5aa9a6','#3c909a','#61b4b3','#327580'][n%4],x+n%19-13,y+n%69-32,7+n%17,2+n%3);
      }
    }
    // Stepped rock shelves and a narrow whitewater fall at the original landmark.
    for(let row=0;row<11;row++)for(let col=0;col<8;col++){
      const n=seed(row+10,col+3);
      rock(g,-2810+col*42+row*2+n%9,-.76*row*row+369+row*38,19+n%18,n);
    }
    const falls=channel([[-2595,400],[-2592,484],[-2600,559],[-2610,654],[-2600,750]]);
    for(const [w,color] of [[107,'#306362'],[92,'#2d91a2'],[69,'#5ec6ce'],[43,'#a0e0da'],[17,'#ccebec']]){
      g.strokeStyle=color;g.lineWidth=w;g.stroke(falls);
    }
    for(let k=0;k<146;k++){
      const n=seed(k,71),y=406+n%340,x=-2632+(n>>>10)%65-Math.floor((y-404)/21);
      pixel(g,k%3?'#c2e7de':'#60b8c3',x,y,2+(n%5),4+((n>>>7)%25));
    }
    for(let k=0;k<166;k++){
      const n=seed(k,43),x=-2680+n%181,y=731+(n>>>10)%80;
      if(((x+2594)/91)**2+((y-769)/41)**2<1)pixel(g,['#a4d8d1','#64b8ba','#78c5c7','#ccdcd3'][n%4],x,y,6+n%15,2+n%3);
    }
    return c;
  }
  function waterfall(g,opt){
    if(!installed)return false;
    if(visible(creekBounds,opt.view)){
      riverLayer??=buildCreek();
      paintLayer(g,riverLayer,creekBounds,opt.view);
    }
    return true;
  }
  function waterAt(x,y,r=0){
    if(!installed)return false;
    if(ponds.some(p=>((x-p.x)/(p.rx-7+r))**2+((y-(p.y-3))/(p.ry-6+r))**2<1))return true;
    if(x<creekBounds.x||x>creekBounds.x+creekBounds.w||y<335||y>1130)return false;
    if(x>=-2643-r&&x<=-2551+r&&y>=398-r&&y<=733+r)return true;
    for(let i=1;i<creek.length;i++){
      const [ax,ay]=creek[i-1],[bx,by]=creek[i],dx=bx-ax,dy=by-ay;
      const t=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      if((x-ax-t*dx)**2+(y-ay-t*dy)**2<(60+r)**2)return true;
    }
    return false;
  }
  function tireSurface(x,y){return installed&&paths.some(p=>within(x,y,p))?'concrete':null;}
  function reservesScenery(x,y){
    return installed&&(paths.some(p=>x>p.x-26&&x<p.x+p.w+26&&y>p.y-26&&y<p.y+p.h+26)
      ||props.some(p=>Math.abs(x-p.x)<p.w*.55+20&&y>p.y-p.h-18&&y<p.y+30));
  }
  window.ROOKIE_WESTFIELD_ART=Object.freeze({install,ground,points,paint,shadows,walks,solids,vehicleSolids,rooms,waterAt,waterfall,tireSurface,reservesScenery,
    qa:()=>({houses:houses.length,props:props.length,solids:solids.length,images:[...images].map(([file,im])=>({file,ready:!!im.naturalWidth}))})});
})();
