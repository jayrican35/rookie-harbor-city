/* Harbor City street connections and their curb and crossing details. */
(function(){
 'use strict';
 const standard=128,walk=40;
 const roads=[
  {id:'expansion-a-westfield-maple',x:-1849,y:2440,w:1271,h:standard},
  {id:'expansion-c-relief-east-west',x:5795,y:2472,w:2189,h:standard},
  {id:'expansion-c-eastside-spur',x:7856,y:1784,w:standard,h:816},
  {id:'expansion-d-industrial-west',x:8496,y:1784,w:standard,h:776},
  {id:'expansion-d-industrial-return',x:8496,y:2432,w:736,h:standard},
  {id:'expansion-d-industrial-east',x:9104,y:1784,w:standard,h:776},
  {id:'westfield-edge-return',x:-3100,y:1721,w:144,h:655},
  {id:'westfield-residential-loop',x:-3100,y:2232,w:1329,h:144},
  {id:'midtown-north-west',x:4192,y:1072,w:168,h:298},
  {id:'midtown-north-cross-street',x:4192,y:1072,w:824,h:144},
  {id:'midtown-north-east',x:4848,y:1072,w:168,h:298},
  {id:'midtown-downtown-relief',x:4848,y:2476,w:1022,h:128},
  {id:'downtown-waterfront-bypass',x:4848,y:3016,w:1022,h:144},
  {id:'bayview-inland-link',x:3423,y:3208,w:706,h:128},
  {id:'industrial-edge-return',x:9544,y:1706,w:112,h:854},
  {id:'industrial-depot-cross-street',x:9104,y:2432,w:552,h:128}
 ].map(r=>({...r,kind:'collector',newRoad:true}));
 const junctions=[
  {id:'a-west',left:-1927,right:-1771,top:2440,bottom:2568,arms:'nes'},
  {id:'a-east',left:-650,right:-506,top:2440,bottom:2568,arms:'nsw'},
  {id:'c-downtown',left:5720,right:5870,top:2472,bottom:2600,arms:'nes'},
  {id:'c-eastside',left:7856,right:7984,top:1721,bottom:1848,arms:'esw'},
  {id:'c-bend',left:7856,right:7984,top:2472,bottom:2600,arms:'nw'},
  {id:'d-west',left:8496,right:8624,top:1706,bottom:1862,arms:'esw'},
  {id:'d-east',left:9104,right:9232,top:1706,bottom:1862,arms:'esw'},
  {id:'d-west-bend',left:8496,right:8624,top:2432,bottom:2560,arms:'ne'},
  {id:'d-east-bend',left:9104,right:9232,top:2432,bottom:2560,arms:'new'},
  {id:'westfield-outer-north',left:-3100,right:-2956,top:1721,bottom:1848,arms:'es'},
  {id:'westfield-outer-south',left:-3100,right:-2956,top:2232,bottom:2376,arms:'ne'},
  {id:'westfield-inner',left:-1927,right:-1771,top:2232,bottom:2376,arms:'nsw'},
  {id:'midtown-north-west',left:4192,right:4360,top:1072,bottom:1216,arms:'es'},
  {id:'midtown-north-east',left:4848,right:5016,top:1072,bottom:1216,arms:'sw'},
  {id:'northgate-west-top',left:5253,right:5409,top:370,bottom:526,arms:'es'},
  {id:'northgate-west-bottom',left:5253,right:5409,top:870,bottom:1026,arms:'ne'},
  {id:'northgate-east-top',left:6363,right:6519,top:370,bottom:526,arms:'sw'},
  {id:'northgate-east-bottom',left:6363,right:6519,top:870,bottom:1026,arms:'nw'},
  {id:'midtown-relief',left:4848,right:5016,top:2476,bottom:2604,arms:'nesw'},
  {id:'downtown-relief',left:5720,right:5870,top:2472,bottom:2604,arms:'nesw'},
  {id:'downtown-bypass-west',left:4848,right:5016,top:3016,bottom:3160,arms:'ne'},
  {id:'downtown-bypass-east',left:5720,right:5870,top:3016,bottom:3160,arms:'nw'},
  {id:'bayview-inland-west',left:3423,right:3577,top:3208,bottom:3336,arms:'nes'},
  {id:'bayview-inland-east',left:3973,right:4129,top:3208,bottom:3336,arms:'nsw'},
  {id:'bayview-marina-gateway',left:3973,right:4129,top:3680,bottom:3808,arms:'nw'},
  {id:'industrial-outer-north',left:9544,right:9656,top:1706,bottom:1862,arms:'sw'},
  {id:'industrial-outer-south',left:9544,right:9656,top:2432,bottom:2560,arms:'nw'}
 ];
 const aprons=[
  {id:'a-north',x:-1158,y:2440,facing:'s'},
  {id:'a-south',x:-1250,y:2568,facing:'n'},
  {id:'c-east',x:7984,y:2080,facing:'w'},
  {id:'d-west',x:8496,y:2104,facing:'e'},
  {id:'east-freight-entry',x:9544,y:2231,facing:'e'},
  {id:'east-freight-exit',x:9440,y:2432,facing:'s'}
 ];
 const corners=['ne','se','sw','nw'];
 const opposite={n:'s',s:'n',e:'w',w:'e',ne:'sw',sw:'ne',nw:'se',se:'nw'};
 const dx={n:0,s:0,e:1,w:-1},dy={n:-1,s:1,e:0,w:0};
 const cuts=[],crossings=[],overlays=[],sidewalks=[];
 let fittedAprons=aprons;
 function opening(x,y,facing,width){
  const vertical=dx[facing]!==0;
  cuts.push({axis:vertical?'v':'h',at:vertical?x:y,from:(vertical?y:x)-width/2,to:(vertical?y:x)+width/2});
 }
 function returnCut(x,y,quadrant){
  const sx=quadrant.includes('e')?1:-1,sy=quadrant.includes('s')?1:-1;
  cuts.push({axis:'h',at:y,from:Math.min(x,x+sx*16),to:Math.max(x,x+sx*16)});
  cuts.push({axis:'v',at:x,from:Math.min(y,y+sy*16),to:Math.max(y,y+sy*16)});
 }
 function decorate(j){
  const {left,right,top,bottom,arms}=j,cx=(left+right)/2,cy=(top+bottom)/2;
  const cornerPoint=q=>[q.includes('e')?right:left,q.includes('s')?bottom:top];
  const linked=corners.filter(q=>[...q].every(d=>arms.includes(d)));
  if(arms.length===2){
   const inner=linked[0];
   for(const [type,q] of [['inside',inner],['outside',opposite[inner]]]){
    const [x,y]=cornerPoint(q);
    const direction=type==='inside'?q:inner;
    returnCut(x,y,direction);
    overlays.push({x,y,key:'roadway_curb_'+type+'_'+direction});
   }
   return;
  }
  for(const q of linked){
   const [x,y]=cornerPoint(q);
   overlays.push({x,y,key:'curb_ramp_corner_'+q});
  }
  for(const arm of arms){
   const vertical=dy[arm]!==0;
   const along=(arm==='n'?top:arm==='s'?bottom:arm==='e'?right:left)+(dx[arm]+dy[arm])*20;
   crossings.push({x:vertical?cx:along,y:vertical?along:cy,axis:vertical?'v':'h',
    span:(vertical?right-left:bottom-top)-16});
   const sides=vertical?
    [[left,along,arm+'w','e'],[right,along,arm+'e','w']]:
    [[along,top,'n'+arm,'s'],[along,bottom,'s'+arm,'n']];
   for(const [x,y,q,facing] of sides){
    opening(x,y,facing,48);
    if(!linked.includes(q))overlays.push({x,y,key:'curb_ramp_straight_'+facing});
   }
  }
 }
 function fitToPavement(edge=(_axis,at)=>at){
  cuts.length=crossings.length=overlays.length=sidewalks.length=0;
  const sidewalk=(x,y,w,h)=>{
   const left=Math.max(-3100,x),right=Math.min(9656,x+w);
   if(right>left)sidewalks.push({x:left,y,w:right-left,h});
  };
  for(const j of junctions){
   const cx=(j.left+j.right)/2,cy=(j.top+j.bottom)/2;
   decorate({...j,left:edge('v',j.left,cy,-1),right:edge('v',j.right,cy,1),
    top:edge('h',j.top,cx,-1),bottom:edge('h',j.bottom,cx,1)});
  }
  fittedAprons=aprons.map(a=>dx[a.facing]?
   {...a,x:edge('v',a.x,a.y,-dx[a.facing])}:{...a,y:edge('h',a.y,a.x,-dy[a.facing])});
  for(const a of fittedAprons){
   opening(a.x,a.y,a.facing,64);
   overlays.push({x:a.x,y:a.y,key:'driveway_apron_'+a.facing});
  }
  for(const r of roads){
   if(r.w>r.h){
    const top=edge('h',r.y,r.x+r.w/2,-1),bottom=edge('h',r.y+r.h,r.x+r.w/2,1);
    sidewalk(r.x-walk,top-walk,r.w+2*walk,walk);
    sidewalk(r.x-walk,bottom,r.w+2*walk,walk);
   }else{
    const left=edge('v',r.x,r.y+r.h/2,-1),right=edge('v',r.x+r.w,r.y+r.h/2,1);
    sidewalk(left-walk,r.y-walk,walk,r.h+2*walk);
    // The existing house sits close to the inward verge at the west edge.
    const insideWalk=r.id==='westfield-edge-return'?24:walk;
    sidewalk(right,r.y-walk,insideWalk,r.h+2*walk);
   }
  }
 }
 fitToPavement();
 const base='./assets/street-transitions/';
 let loaded=null,inFlight=false,error=null;
 function load(){
  if(inFlight)return;
  inFlight=true;
  fetch(base+'manifest.json').then(r=>{
   if(!r.ok)throw Error('Street transition manifest '+r.status);
   return r.json();
  }).then(m=>Promise.all(m.assets.map(a=>new Promise((resolve,reject)=>{
   const img=new Image();img.decoding='async';
   img.onload=()=>img.naturalWidth===a.width&&img.naturalHeight===a.height&&a.collision==='none'?
    resolve([a.file.split('/').at(-1).replace('.png',''),{img,anchor:a.anchor}]):reject(Error(a.file+' contract'));
   img.onerror=()=>reject(Error(a.file+' unavailable'));
   img.src=base+a.file;
  })))).then(entries=>{loaded=new Map(entries);}).catch(e=>{error=e.message;console.error(e);});
 }
 function visible(r,v,pad=0){
  return r.x+r.w>=v.x-pad&&r.y+r.h>=v.y-pad&&r.x<=v.x+v.w+pad&&r.y<=v.y+v.h+pad;
 }
 function drawSidewalks(g,view){
  const city=window.ROOKIE_V127_CITY,kit=window.ROOKIE_V135_WALL_KIT;
  for(const r of sidewalks)if(visible(r,view))city?.surface(g,r,'brick',view);
  for(const a of fittedAprons){
   const vertical=dy[a.facing]!==0;
   const x=vertical?a.x-32:a.x+(dx[a.facing]<0?walk:-walk-48);
   const y=vertical?a.y+(dy[a.facing]<0?walk:-walk-48):a.y-32;
   const r={x,y,w:vertical?64:48,h:vertical?48:64};
   // The walk stays brick across the throat. A stone landing beyond
   // the walk makes the narrow verge entrances read as connected paving.
   if(visible(r,view))city?.surface(g,r,'stone',view);
   const mouth=vertical?
    {x:a.x-32,y:a.y+(dy[a.facing]<0?0:-10),w:64,h:10}:
    {x:a.x+(dx[a.facing]<0?0:-10),y:a.y-32,w:10,h:64};
   if(visible(mouth,view)&&!kit?.fillRoadMaterial(g,mouth.x,mouth.y,mouth.w,mouth.h))city?.road(g,mouth,view);
  }
 }
 function drawDetails(g,view,kit){
  load();
  g.save();g.imageSmoothingEnabled=false;
  for(const c of crossings)if(visible({x:c.x,y:c.y,w:0,h:0},view,100)){
   kit?.drawRoadDecal(g,'crosswalk',c.x,c.y,1,c.axis==='h'?Math.PI/2:0,[c.span,26]);
  }
  if(loaded)for(const p of overlays){
   if(!visible({x:p.x,y:p.y,w:0,h:0},view,60))continue;
   const a=loaded.get(p.key);
   if(a)g.drawImage(a.img,p.x-a.anchor[0],p.y-a.anchor[1]);
  }
  g.restore();
 }
 window.ROOKIE_STREET_EXPANSION=Object.freeze({
  roads,junctions,aprons,sidewalks,finish:{cuts,crossings},fitToPavement,drawSidewalks,drawDetails,
  qa:()=>({ready:!!loaded,error,files:loaded?.size||0,crossings:crossings.length,overlays:overlays.map(p=>p.key)})
 });
})();
