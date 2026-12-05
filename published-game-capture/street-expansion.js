/* Harbor City connected street expansions A, C and D. Terrain and paint only. */
(function(){
 'use strict';
 const standard=128,walk=40;
 const roads=[
  {id:'expansion-a-westfield-maple',x:-1849,y:2440,w:1271,h:standard},
  {id:'expansion-c-relief-east-west',x:5795,y:2472,w:2189,h:standard},
  {id:'expansion-c-eastside-spur',x:7856,y:1784,w:standard,h:816},
  {id:'expansion-d-industrial-west',x:8496,y:1784,w:standard,h:776},
  {id:'expansion-d-industrial-return',x:8496,y:2432,w:736,h:standard},
  {id:'expansion-d-industrial-east',x:9104,y:1784,w:standard,h:776}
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
  {id:'d-east-bend',left:9104,right:9232,top:2432,bottom:2560,arms:'nw'}
 ];
 const aprons=[
  {id:'a-north',x:-1158,y:2440,facing:'s'},
  {id:'a-south',x:-1250,y:2568,facing:'n'},
  {id:'c-east',x:7984,y:2080,facing:'w'},
  {id:'d-west',x:8496,y:2104,facing:'e'}
 ];
 const corners=['ne','se','sw','nw'];
 const opposite={n:'s',s:'n',e:'w',w:'e',ne:'sw',sw:'ne',nw:'se',se:'nw'};
 const dx={n:0,s:0,e:1,w:-1},dy={n:-1,s:1,e:0,w:0};
 const cuts=[],crossings=[],overlays=[];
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
 for(const j of junctions)decorate(j);
 for(const a of aprons){
  opening(a.x,a.y,a.facing,64);
  overlays.push({x:a.x,y:a.y,key:'driveway_apron_'+a.facing});
 }
 const sidewalks=roads.flatMap(r=>r.w>r.h?
  [{x:r.x-walk,y:r.y-walk,w:r.w+2*walk,h:walk},{x:r.x-walk,y:r.y+r.h,w:r.w+2*walk,h:walk}]:
  [{x:r.x-walk,y:r.y-walk,w:walk,h:r.h+2*walk},{x:r.x+r.w,y:r.y-walk,w:walk,h:r.h+2*walk}]);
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
  for(const a of aprons){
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
  roads,junctions,aprons,sidewalks,finish:{cuts,crossings},drawSidewalks,drawDetails,
  qa:()=>({ready:!!loaded,error,files:loaded?.size||0,crossings:crossings.length,overlays:overlays.map(p=>p.key)})
 });
})();
