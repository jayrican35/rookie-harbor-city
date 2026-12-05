'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');

const root=path.resolve(process.env.ROOKIE_PACKAGE_ROOT||'published-game-capture');
const out=path.resolve(process.env.ROOKIE_DRIVE_OUT||'docs/citywide-driving');
const mime={html:'text/html',js:'text/javascript',json:'application/json',css:'text/css',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp3:'audio/mpeg',ogg:'audio/ogg'};

async function serve(){
 const server=http.createServer((req,res)=>{
  try{
   const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
   if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error('not a file');
   res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream','Cache-Control':'no-store'});
   fs.createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 return server;
}
async function boot(page,url){
 await page.goto(url);
 await page.waitForFunction(()=>window.HARBOR?.cityCollisions?.fixture&&window.ROOKIE_JAY?.ready());
 await page.locator('#familySelect .family-card').first().click();
 await page.waitForFunction(()=>HARBOR.mainOpening.active());
 await page.locator('#btnSkipCs').click();
 await page.waitForFunction(()=>!HARBOR.mainOpening.active()&&HARBOR.seamlessCampusV115.trafficGraphQA()?.roads.length);
 await page.evaluate(()=>{
  const city=HARBOR.seamlessCampusV115, v=city.cruiserQA(), car=v.physicsBody();
  if(!city.openAt(car.x+Math.sin(car.angle)*42-Math.cos(car.angle)*8,car.y-Math.cos(car.angle)*42-Math.sin(car.angle)*8,1))throw Error('Door unavailable');
 });
 const entry=page.locator('#v115CampusInteract');
 await entry.click();
 await page.waitForFunction(()=>HARBOR.seamlessCampusV115.cruiserQA().active());
}
function exercise(mode){
 const city=HARBOR.seamlessCampusV115, v=city.cruiserQA(), car=v.physicsBody(), solver=HARBOR.cityCollisions;
 const graph=city.trafficGraphQA(), districts=city.perspectiveQA(), debug=city.drivingDebug;
 const round=n=>Math.round(n*100)/100;
 const point=(x,y)=>({x,y});
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const dt=1/30;
 const motion=()=>({x:round(car.x),y:round(car.y),heading:round(car.angle),speed:round(car.speed),vx:round(car.driveVelocityX||0),vy:round(car.driveVelocityY||0),impactState:car.impactState||null});
 function reset(start,angle){
  v.reset();solver.reset();debug?.clear();
  Object.assign(car,start,{angle,speed:0,engine:true,driveVelocityX:0,driveVelocityY:0,lateralSpeed:0,slipAngle:0,tractionLoss:0,tractionRecovery:0,handbrakeDirection:0,slideRecovery:0,rearWheelSlip:0,rearWheelSpeed:0,drifting:false,burnout:false,wasHandbraking:false});
 }
 function classify(x,y,a){
  if(debug)return debug.probe(x,y,a);
  for(const lx of [-40,-20,0,20,40])for(const ly of [-16,0,16]){
   const px=x+lx*Math.cos(a)-ly*Math.sin(a),py=y+lx*Math.sin(a)+ly*Math.cos(a);
   if(city.test.blocked(px,py,9,true,true,true))return city.test.roadCollisionDiagnostic(px,py,9);
  }
  return null;
 }
 function run(points,{reverse=false,boost=false,turnSpeed=77}={}){
  const [start,first]=points;
  const base=Math.atan2(first.y-start.y,first.x-start.x);
  const heading=base+(reverse?Math.PI:0);
  if(v.collisionAt(start.x,start.y,heading)){
   const source=classify(start.x,start.y,heading);
   return {status:'blocked-start',start,target:points.at(-1),cause:source?.collider||source,probe:source?.probe||null,trace:[]};
  }
  reset(start,base+(reverse?Math.PI:0));const initial=motion(),trace=[start];
  const length=points.slice(1).reduce((sum,p,j)=>sum+dist(p,points[j]),0);
  const limit=Math.ceil((length/(reverse?62:68)+5)/dt);
  let index=1,previous=dist(car,points[1]),idle=0,steered=false,burnout=false,peak=0,slip=0,ended=false;
  for(let tick=0;tick<limit;tick++){
   const a=points[index-1],b=points[index],heading=Math.atan2(b.y-a.y,b.x-a.x);
   const longitudinal=(car.x-b.x)*Math.cos(heading)+(car.y-b.y)*Math.sin(heading);
   const cross=Math.abs((car.x-b.x)*Math.sin(heading)-(car.y-b.y)*Math.cos(heading));
   const distance=dist(car,b);
   if(distance<(index===points.length-1?10:24)||longitudinal>=0&&cross<18){
    if(index===points.length-1){ended=true;break;}
    index++;previous=dist(car,points[index]);idle=0;
   }
   const target=points[index],desired=Math.atan2(target.y-car.y,target.x-car.x)+(reverse?Math.PI:0);
   const delta=wrap(desired-car.angle);
   const throttle=boost||reverse||Math.abs(car.speed)<(points.length>2?turnSpeed:165);
   v.key(reverse?'s':boost?'shift':'w',throttle);
   v.key('a',reverse?delta>.08:delta<-.08);v.key('d',reverse?delta<-.08:delta>.08);
   v.step(dt);solver.step(dt);v.syncImpact(dt);
   peak=Math.max(peak,Math.abs(car.speed));slip=Math.max(slip,Math.abs(car.slipAngle||0));burnout||=!!car.burnout;steered||=Math.abs(delta)>.14;
   if(tick%7===0)trace.push(point(round(car.x),round(car.y)));
   const remaining=dist(car,points[index]);
   idle=remaining>=previous-.08?idle+1:0;previous=remaining;
   if(idle>44)break;
  }
  const end=motion(), hit=debug?.latest()||null, impact=solver.inspect().events.find(e=>e.a===car.id||e.b===car.id)||null;
  trace.push(point(end.x,end.y));v.reset();
  const cause=ended?null:hit?.collider||classify(car.x+Math.cos(car.angle)*(reverse?-6:6),car.y+Math.sin(car.angle)*(reverse?-6:6),car.angle);
  return {status:ended?'passed':impact?'dynamic-contact':cause?'contact':'no-progress',start,target:points.at(-1),initial,end,trace,peak:round(peak),slip:round(slip),steered,burnout,index,cause,hit,impact,district:city.districtAt(end.x,end.y)};
 }
 function stageFleetAway(){
  const staging=city.trafficQA().map((car,i)=>({id:car.id,
   x:6200+(i%7)*120,y:2890+Math.floor(i/7)*140,angle:0,speed:0}));
  return solver.fixture(staging,45);
 }
 function driveConnections(){
  const routes=[
   ['Westfield return',[[-2670,1784],[-3028,1784],[-3028,2304],[-1849,2304],[-1849,2048]]],
   ['Industrial return',[[9370,1784],[9600,1784],[9600,2496],[9168,2496],[9168,2220]]],
   ['Northgate west',[[5520,448],[5331,448],[5331,948],[5520,948]]],
   ['Northgate east',[[6250,448],[6441,448],[6441,948],[6250,948]]],
   ['Midtown north',[[4276,1500],[4276,1144],[4932,1144],[4932,1500]]],
   ['Midtown relief',[[4730,2540],[5795,2540],[5795,2780]]],
   ['Eastside to Midtown relief',[[6200,2536],[5795,2538],[5490,2540]]],
   ['Downtown waterfront bypass',[[4932,2820],[4932,3088],[5795,3088],[5795,2820]]],
   ['Bayview inland link',[[3500,3500],[3500,3272],[4051,3272],[4051,3490]]],
   ['Bayview marina bend',[[3800,3744],[4051,3744],[4051,3520]]]
  ];
  function roundCorners(coords){
   const points=coords.map(([x,y])=>point(x,y));
   const rounded=[points[0]];
   for(let i=1;i<points.length-1;i++){
    const a=points[i-1],b=points[i],c=points[i+1],r=Math.min(52,dist(a,b)/3,dist(b,c)/3);
    const nudge=(p)=>point(b.x+(p.x-b.x)*r/dist(b,p),b.y+(p.y-b.y)*r/dist(b,p));
    const p=nudge(a),q=nudge(c);
    rounded.push(p,point((p.x+2*b.x+q.x)/4,(p.y+2*b.y+q.y)/4),q);
   }
   return [...rounded,points.at(-1)];
  }
  const paved=city.roadPavementQA();
  const drive=coords=>{
   const attempt=run(roundCorners(coords),{turnSpeed:70});
   attempt.traceOnPavement=attempt.trace.every(p=>paved.some(r=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h));
   return attempt;
  };
  return {fleetStaged:stageFleetAway(),routes:routes.map(([id,coords])=>({id,out:drive(coords),back:drive(coords.toReversed())}))};
 }
 const targeted={bench:{position:{x:4051,y:2867},target:{x:4051,y:3010}},curb:{position:{x:7156,y:1784},target:{x:7156,y:1932}},building:{position:{x:7156,y:1934},target:{x:6770,y:1934}}};
 if(mode==='bench')return {bench:run([targeted.bench.position,targeted.bench.target])};
 if(mode==='connections')return driveConnections();
 if(mode==='east-freight'){
  const route=[[9440,2496],[9440,2283],[9454,2244],[9486,2231],[9600,2231]];
  const bay=[[9440,2496],[9440,2125]];
  const drive=(coords,options)=>run(coords.map(([x,y])=>point(x,y)),options);
  return {fleetStaged:stageFleetAway(),trials:{
   southToEast:drive(route,{turnSpeed:58}),eastToSouth:drive(route.toReversed(),{turnSpeed:58}),
   stage:drive(bay),backOut:drive(bay.toReversed(),{reverse:true}),
  },shed:drive([[9440,2160],[9440,2010]])};
 }
 if(mode==='expansion'){
  const plan=window.ROOKIE_STREET_EXPANSION;
  const directions={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]};
  // The full citywide mode exercises normal traffic. For the clearance
  // matrix, stage the fleet away from the new road pieces through the QA
  // fixture while leaving the production controller and solid map active.
  const fleetStaged=stageFleetAway();
  const pair=(id,a,b)=>({id,out:run([a,b]),back:run([b,a])});
  const streets=plan.roads.map(r=>{
   const h=r.w>r.h, length=h?r.w:r.h;
   const at=(along,off)=>point(r.x+(h?along:r.w/2+off),r.y+(h?r.h/2+off:along));
   return pair(r.id,at(100,0),at(length-100,0));
  });
  const streetWalks=plan.roads.filter(r=>r.id!=='westfield-edge-return').map(r=>{
   const h=r.w>r.h,length=h?r.w:r.h;
   const off=r.id.includes('eastside')||r.id==='industrial-edge-return'?-84:84;
   const at=along=>point(r.x+(h?along:r.w/2+off),r.y+(h?r.h/2+off:along));
   return pair(r.id+' sidewalk',at(length*.35),at(length*.67));
  });
  // The house-side Westfield sidewalk has a 24-unit clear foot corridor.
  // Verify pedestrian clearance there separately from vehicle bypasses.
  const westfieldFoot=[];
  for(let y=1920;y<=2180;y+=5){
   if(city.test.blocked(-2936,y,12,true,false,true))westfieldFoot.push(y);
  }
  const drivewayCrossings=plan.aprons.map(d=>{
   const [x,y]=directions[d.facing],at=k=>point(d.x+x*k,d.y+y*k);
   return pair(d.id,at(54),at(-72));
  });
  const curbCrossings=[
   ['A south curb',[-1040,2504],[-1040,2590]],
   ['A north curb',[-1370,2504],[-1370,2418]],
   ['C south curb',[7080,2536],[7080,2622]],
   ['C west curb',[7920,2260],[7834,2260]],
   ['D east curb',[9168,2255],[9254,2255]],
   ['D south curb',[8850,2496],[8850,2582]]
  ].map(([id,a,b])=>pair(id,point(...a),point(...b)));
  const turns=[];
  for(const j of plan.junctions){
   const cx=(j.left+j.right)/2,cy=(j.top+j.bottom)/2;
   // Keep the test car away from the active curbside pedestrian approach.
   const lane=j.id==='bayview-marina-gateway'?10:20;
   for(const entry of j.arms)for(const exit of j.arms){
    const u=directions[entry],v=directions[exit];
    if(u[0]*v[0]+u[1]*v[1]!==0)continue;
    const start=point(cx+u[0]*145+u[1]*lane,cy+u[1]*145-u[0]*lane);
    const end=point(cx+v[0]*145-v[1]*lane,cy+v[1]*145+v[0]*lane);
    const a=point(start.x-u[0]*54,start.y-u[1]*54),
     b=point(end.x-v[0]*54,end.y-v[1]*54);
    const c=point(u[0]?b.x:a.x,u[0]?a.y:b.y);
    const curve=[0,.25,.5,.75,1].map(t=>point((1-t)**2*a.x+2*t*(1-t)*c.x+t*t*b.x,
      (1-t)**2*a.y+2*t*(1-t)*c.y+t*t*b.y));
    turns.push({id:j.id,entry,exit,result:run([start,...curve,end],{turnSpeed:52})});
   }
  }
  return {fleetStaged,streets,streetWalks,westfieldFoot,drivewayCrossings,curbCrossings,turns};
 }

 if(mode==='bayview'){
  const world=([x,y])=>point(x+2800,y+1260);
  const drive=(coords,options)=>run(coords.map(world),options);
  const loop=[[735,2040],[735,1920],[772,1865],[827,1818],[839,1755],[814,1698],
    [758,1666],[694,1664],[624,1675],[571,1720],[559,1788],[591,1850],[665,1910],[667,2040]];
  const turnaround=drive(loop), oppositeTurnaround=drive(loop.toReversed());
  const parkFromAccess=[
   drive([[665,2040],[665,1940],[652,1893],[625,1856],[582,1833],[541,1807],[490,1789],[345,1789]]),
   drive([...loop.slice(0,10),[548,1749],[516,1777],[466,1789],[345,1789]])
  ];
  const departToStreet=[
   drive([[505,1789],[553,1814],[601,1850],[650,1901],[667,1952],[667,2040]]),
   drive([[505,1789],[550,1764],[580,1714],[624,1675],[694,1664],[758,1666],[814,1698],
    [839,1755],[827,1818],[772,1865],[735,1920],[735,2040]])
  ];
  const bays=[1737,1789,1841].map(y=>({y,entry:drive([[505,y],[345,y]]),
    exit:drive([[345,y],[505,y]],{reverse:true})}));
  const sedan=city.trafficQA().find(car=>car.kind==='civilian'&&car.length===86);
  const parked=world([345,1789]);
  const parkedFixture=!!sedan&&solver.fixture([{id:sedan.id,...parked,angle:Math.PI,speed:0}],45);
  const occupiedTurnaround=parkedFixture?[drive(loop),drive(loop.toReversed())]:[];
  const retailWalk=Array.from({length:103},(_,i)=>world([99+i*10,1620]))
    .every(p=>!city.test.blocked(p.x,p.y,12,true,false,true));
  const islandContact=drive([[698,1880],[698,1768]]);
  const buildingContact=drive([[375,1657],[375,1525]]);
  function solidAt(x,y){
   const p=world([x,y]);let collider=null;
   const blocked=city.test.blocked(p.x,p.y,1,true,true,true,(kind,source,bounds)=>{collider={kind,source,bounds};});
   return {blocked,collider};
  }
  const cafeFoot=solidAt(988,1724), underCanopy=solidAt(988,1693), islandCorner=solidAt(658,1755);
  return {turnaround,oppositeTurnaround,bays,parkFromAccess,departToStreet,parkedFixture,occupiedTurnaround,
   retailWalk,islandContact,buildingContact,cafeFoot,underCanopy,islandCorner};
 }

 if(mode==='target'){
  const targetedResults={};
  for(const [id,{position,target}] of Object.entries(targeted))targetedResults[id]=run([position,target]);
  targetedResults.water=approachWater();
  return targetedResults;
 }
 const roads=graph.roads.map(r=>{
  const flat=r.w>=r.h,length=flat?r.w:r.h,span=flat?r.h:r.w,pad=Math.min(52,length*.26);
  const parts=Math.max(1,Math.ceil((length-2*pad)/250)), trials=[];
  const p=(u,shift)=>point(r.x+(flat?u:span/2+shift),r.y+(flat?span/2+shift:u));
  for(let part=0;part<parts;part++)for(const dir of [1,-1]){
   const begin=pad+(length-2*pad)*part/parts,end=pad+(length-2*pad)*(part+1)/parts;
   const attempts=[];
   for(const shift of [0,-1,1,-2,2].map(f=>f*Math.max(0,Math.min(26,(span-50)/4)))){
    if(attempts.some(a=>a.shift===shift))continue;
    const result=run(dir===1?[p(begin,shift),p(end,shift)]:[p(end,shift),p(begin,shift)]);
    attempts.push({shift,...result});if(result.status==='passed')break;
   }
   trials.push({part,dir,attempts,passed:attempts.some(a=>a.status==='passed')});
  }
  const shoulder=[];
  if(span>=102&&length>=240){
   const start=length*.4,end=length*.6,offset=span*.5-27;
   for(const sign of [-1,1])shoulder.push({sign,...run([p(start,sign*offset),p(end,sign*offset)])});
  }
  return {road:r,trials,shoulder,passed:trials.every(t=>t.passed)};
 });
 const openPavement=districts.flatMap(d=>(d.ground||[]).map((r,i)=>({...r,x:r.x+d.x,y:r.y+d.y,id:d.id+':paving:'+i,district:d.id}))
  .filter(r=>['#b9bec4','#c2b8a4','#a9a49a','#9d988c','#b39b78','#a08c68'].includes(r.c)));
 const sidewalks=openPavement.map(r=>{
  const flat=r.w>=r.h,length=flat?r.w:r.h,span=flat?r.h:r.w,attempts=[];
  if(length<118||span<50)return {region:r,status:'insufficient-footprint',attempts};
  const offset=Math.max(0,Math.min(24,(span-50)/3));
  for(const shift of [0,-offset,offset]){
   if(attempts.some(a=>a.shift===shift))continue;
   for(const start of [0,.25,.5,.75,1].map(t=>50+t*Math.max(0,length-100-Math.min(190,length-100)))){
    const p=u=>point(r.x+(flat?u:span/2+shift),r.y+(flat?span/2+shift:u));
    const endpoint=p(start+Math.min(190,length-100)),begin=p(start);
    if(attempts.some(a=>a.shift===shift&&a.start.x===begin.x&&a.start.y===begin.y))continue;
    const f=run([begin,endpoint]);
    attempts.push({shift,...f});
    if(f.status==='passed'){const back=run([endpoint,begin],{reverse:false});attempts.push({shift,...back});if(back.status==='passed')return {region:r,status:'passed',attempts};}
   }
  }
  return {region:r,status:'incomplete',attempts};
 });
 const roadAt=(x,y)=>graph.roads.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);
 const turns=[], skippedTurns=[];
 for(const n of graph.nodes.filter(n=>n.junction)){
  const covering=graph.roads.filter(r=>n.x>=r.x&&n.x<=r.x+r.w&&n.y>=r.y&&n.y<=r.y+r.h);
  if(!covering.some(r=>r.w>=r.h)||!covering.some(r=>r.h>r.w))continue;
  for(const dir of [1,-1]){
   const points=[point(n.x-115,n.y),point(n.x-31,n.y),point(n.x+23,n.y+dir*31),point(n.x+23,n.y+dir*119)];
   const trial={node:n.id,x:n.x,y:n.y,direction:dir};
   if(!roadAt(points[0].x,points[0].y)||!roadAt(n.x,n.y+dir*119)){
    skippedTurns.push({...trial,reason:'missing road approach or exit'});
    continue;
   }
   turns.push({...trial,result:run(points)});
  }
 }
 function phaseOneRoads(){
  const originalTurns=[
   {key:'southbay-off-road',x:2722,y:3744,dir:1},
   {key:'northgate-east-center-south',x:5855,y:948,dir:1},
   {key:'northgate-east-center-north',x:5855,y:948,dir:-1},
   {key:'northgate-native-center-south',x:5829,y:948,dir:1},
   {key:'northgate-native-center-north',x:5829,y:948,dir:-1}
  ].map(({key,x,y,dir})=>({key,exitOnRoad:roadAt(x,y+dir*119),
    result:run([point(x-115,y),point(x-31,y),point(x+23,y+dir*31),point(x+23,y+dir*119)])}));
  const northgate=[
   ['west-to-south',[[5670,970],[5760,970],[5797,1007],[5806,1160]]],
   ['east-to-south',[[6040,925],[5900,925],[5830,965],[5806,1025],[5806,1160]]],
   ['south-to-west',[[5853,1160],[5853,1000],[5825,955],[5770,925],[5665,925]]],
   ['south-to-east',[[5853,1160],[5853,1000],[5880,965],[6050,965]]]
  ].map(([key,points])=>({key,result:run(points.map(([x,y])=>point(x,y)))}));
  const turnaround=run([[4932,2830],[4932,3036],[4945,3075],[4984,3088],[5743,3088],
    [5782,3075],[5795,3036],[5795,2830]].map(([x,y])=>point(x,y)),{turnSpeed:70});
  turnaround.traceOnRoad=turnaround.trace.every(p=>roadAt(p.x,p.y));
  const bayviewApproach=run([[3800,3744],[3999,3744],[4038,3731],[4051,3692],[4051,3570]].map(([x,y])=>point(x,y)),{turnSpeed:70});
  const walkingSeam=Array.from({length:21},(_,i)=>point(4310+i*9,3750));
  const marinaWalkClear=walkingSeam.every(p=>!city.test.blocked(p.x,p.y,12,true));
  const rail=classify(4417,3760,Math.PI/2);
  const midtownStubs=[4276,4932].map(x=>({x,arrival:run([point(x,1570),point(x,1320)]),
    departure:run([point(x,1320),point(x,1570)],{reverse:true})}));
  return {originalTurns,northgate,turnaround,bayviewApproach,marinaWalkClear,rail,midtownStubs};
 }
 function pavementFrontages(){
  const ids=new Set(['downtown:paving:6','downtown:paving:7','downtown:paving:8','downtown:paving:9',
   'eastside:paving:3','eastside:paving:5','industrial:paving:3','industrial:paving:4']);
  return sidewalks.filter(s=>ids.has(s.region.id)).map(entry=>{
   const region=entry.region, attempts=[];
   // A paved background may extend underneath a building. Probe the exposed
   // street-facing strips independently while keeping full-rectangle results.
   const northOfAvenue=region.y<1784, length=160;
   for(const inset of [32,44,60,78]){
    const y=northOfAvenue?region.y+region.h-inset:region.y+inset;
    for(let x=region.x+52;x+length<=region.x+region.w-52;x+=32){
     const pair=[point(x,y),point(x+length,y)];
     const forward=run(pair);
     if(forward.status!=='passed'){attempts.push({forward});continue;}
     const back=run(pair.toReversed());
     attempts.push({forward,back});
     if(back.status==='passed')return {region,status:'passed',attempts};
    }
   }
   return {region,status:'incomplete',attempts};
  });
 }
 function sidewalkBypass(){
  const fleet=city.trafficQA();
  const sedan=fleet.find(c=>c.kind==='civilian'&&c.length===86);
  if(!sedan)return {status:'no-fixture'};
  const candidates=[];
  for(const y of [1888,1900,1910])for(let x=6600;x<=8600;x+=110){
   const p=[point(x,1810),point(x+90,1811),point(x+200,y),point(x+375,y),point(x+485,1810),point(x+575,1810)];
   if(p.some((a,i)=>i<p.length-1&&Array.from({length:8},(_,j)=>{
    const b=p[i+1],t=j/7;
    return v.collisionAt(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,Math.atan2(b.y-a.y,b.x-a.x));
   }).some(Boolean)))continue;
   if(!solver.fixture([{id:sedan.id,x:x+282,y:1810,angle:0,speed:0}],45))continue;
   const result=run(p);
   candidates.push({points:p,fixture:{id:sedan.id,x:x+282,y:1810},...result});
   const wentOffRoad=result.trace.some(t=>t.y>=1880&&t.x>x+244&&t.x<x+330);
   if(result.status==='passed'&&wentOffRoad&&!result.impact)return {...candidates.at(-1),candidates:candidates.length};
  }
  return {status:'unresolved',candidates};
 }
 function handbrakeTurn(){
  const origin=point(7020,1790);
  reset(origin,0);v.key('w',true);
  for(let i=0;i<48&&car.speed<155;i++){v.step(dt);solver.step(dt);v.syncImpact(dt);}
  const entry=motion();v.key('w',false);v.key(' ',true);v.key('d',true);
  let maxSlip=0,drift=false;const trace=[point(entry.x,entry.y)];
  for(let i=0;i<18;i++){
   v.step(dt);solver.step(dt);v.syncImpact(dt);
   maxSlip=Math.max(maxSlip,Math.abs(car.slipAngle||0));drift||=!!car.drifting;
   trace.push(point(round(car.x),round(car.y)));
  }
  const end=motion();v.reset();
  return {status:Math.abs(wrap(end.heading-entry.heading))>.10&&maxSlip>.05?'passed':'no-drift',entry,end,trace,maxSlip,drift,hit:debug?.latest()};
 }
 function recovery(result){
  if(!result.end||!result.hit)return {status:'no-contact-to-recover-from'};
  const start={x:result.end.x,y:result.end.y},angle=result.end.heading;
  const target=point(start.x-Math.cos(angle)*64,start.y-Math.sin(angle)*64);
  return run([start,target],{reverse:true});
 }
 function approachWater(){
  const observations=[];
  for(const x of [-2900,-2650,-2350,-1900,-1500,-1100,-500,1000,2400,6200,7900]){
   const from=point(x,3950),to=point(x,4460);
   if(v.collisionAt(from.x,from.y,Math.PI/2)||!v.collisionAt(to.x,to.y,Math.PI/2))continue;
   const border=classify(to.x,to.y,Math.PI/2);
   if(border?.collider?.kind!=='water')continue;
   const result=run([from,to]);observations.push(result);
   if(result.hit?.collider.kind==='water')return result;
  }
  return {status:'unresolved',observations};
 }
 const scenarios={
  bench:run([targeted.bench.position,targeted.bench.target]),
  curb:run([targeted.curb.position,targeted.curb.target]),
  parkingEntrance:run([point(1760,1784),point(1760,1568)]),
  parkingExit:run([point(1760,1568),point(1760,1784)]),
  returnFromSidewalk:run([targeted.curb.target,targeted.curb.position],{reverse:false}),
  reverseCurb:run([targeted.curb.target,targeted.curb.position],{reverse:true}),
  water:approachWater(),
  building:run([targeted.building.position,targeted.building.target]),
  boost:run([point(6800,1790),point(7520,1790)],{boost:true}),
  handbrake:handbrakeTurn(),
  bypass:sidewalkBypass(),
 };
 scenarios.recovery=recovery(scenarios.building);
 const livePhaseOne=phaseOneRoads(), frontages=pavementFrontages();
 // Retry a traffic-obstructed interval after the other tests have finished.
 // This keeps both the original contact and the independent geometry checks.
 for(const row of roads){
  for(const trial of row.trials.filter(t=>!t.passed)){
   const traffic=trial.attempts.find(a=>a.status==='dynamic-contact');
   if(!traffic)continue;
   city.trafficAdvanceQA(4);
   const result=run([traffic.start,traffic.target]);
   trial.attempts.push({shift:traffic.shift,trafficRetry:true,...result});
   trial.passed=result.status==='passed';
  }
  row.passed=row.trials.every(t=>t.passed);
 }
 // Nearby traffic can push a vehicle into the fixture's building after
 // the curb crossing. Preserve that live attempt, then repeat the static
 // checks at the same coordinates after all live traffic trials finish.
 const eastsideKeys=['curb','returnFromSidewalk','reverseCurb','building','recovery'];
 const disturbed=eastsideKeys.some(k=>scenarios[k].impact||scenarios[k].hit?.response==='impact'||scenarios[k].end?.impactState);
 let liveEastside=null;
 if(disturbed&&stageFleetAway()){
  liveEastside=Object.fromEntries(eastsideKeys.map(k=>[k,scenarios[k]]));
  scenarios.curb=run([targeted.curb.position,targeted.curb.target]);
  scenarios.returnFromSidewalk=run([targeted.curb.target,targeted.curb.position]);
  scenarios.reverseCurb=run([targeted.curb.target,targeted.curb.position],{reverse:true});
  scenarios.building=run([targeted.building.position,targeted.building.target]);
  scenarios.recovery=recovery(scenarios.building);
 }
 // Preserve the live Phase 1 maneuvers separately. Traffic now has a
 // route along the Downtown approach through the new southern link.
 const phaseOne=stageFleetAway()?phaseOneRoads():livePhaseOne;
 return {roads,sidewalks,turns,skippedTurns,scenarios,phaseOne,livePhaseOne,frontages,liveEastside,districts:city.districts(),world:{x:-3100,y:0,w:12756,h:4680}};
}
async function playLive(page,mobile){
 const cdp=mobile?await page.context().newCDPSession(page):null;
 const dock=page.locator('#connectedDriveControls');
 const state=()=>page.evaluate(()=>{
  const b=HARBOR.seamlessCampusV115.cruiserQA().snapshot();
  return {x:b.x,y:b.y,speed:b.speed,angle:b.angle,slip:b.slipAngle,drifting:b.drifting,collisions:b.collisions};
 });
 async function place(x,y,angle=0){
  return page.evaluate(({x,y,angle})=>{
   const c=HARBOR.seamlessCampusV115,v=c.cruiserQA(),b=v.physicsBody();
   HARBOR.cityCollisions.reset();v.reset();c.drivingDebug?.clear();
   Object.assign(b,{x,y,angle,speed:0,engine:true,driveVelocityX:0,driveVelocityY:0,lateralSpeed:0,slipAngle:0,tractionLoss:0,tractionRecovery:0,handbrakeDirection:0,slideRecovery:0});
   if(!c.qaCamera(x,y,1))throw Error('Unable to set camera');
   return !v.collisionAt(x,y,angle);
  },{x,y,angle});
 }
 async function hold(actions,operation){
  const key={up:'w',down:'s',left:'a',right:'d',performance:'Shift',handbrake:'Space'};
  if(cdp){
   const points=[];
   for(const [i,action] of actions.entries()){
    const r=await dock.locator('[data-car="'+action+'"]').boundingBox();
    assert(r,'Button is visible: '+action);points.push({x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),id:i+1});
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  }else for(const action of actions)await page.keyboard.down(key[action]);
  try{return await operation();}
  finally{
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else for(const action of actions)await page.keyboard.up(key[action]);
  }
 }
 const each=[];
 assert(await place(4051,2802,Math.PI/2));
 await hold(['up'],()=>page.waitForFunction(()=>HARBOR.seamlessCampusV115.cruiserQA().snapshot().y>2990,null,{timeout:5500}));
 each.push({test:'Midtown feeder across former collider',end:await state()});
 await page.screenshot({path:path.join(out,'live-midtown-feeder.png')});
 assert(await place(7156,1784,Math.PI/2));
 await hold(['up'],()=>page.waitForFunction(()=>HARBOR.seamlessCampusV115.cruiserQA().snapshot().y>1912,null,{timeout:5500}));
 each.push({test:'Crosswalk and road-to-sidewalk transition',end:await state()});
 await page.screenshot({path:path.join(out,'live-sidewalk.png')});
 assert(await place(6800,1790,0));
 await hold(['performance'],()=>page.waitForFunction(()=>HARBOR.seamlessCampusV115.cruiserQA().snapshot().speed>320,null,{timeout:5500}));
 each.push({test:'Live boost on Harbor Avenue',end:await state()});
 assert(await place(7000,1790,0));
 await hold(['up'],()=>page.waitForFunction(()=>HARBOR.seamlessCampusV115.cruiserQA().snapshot().speed>125,null,{timeout:4000}));
 await hold(['handbrake','right'],()=>page.waitForFunction(()=>Math.abs(HARBOR.seamlessCampusV115.cruiserQA().snapshot().angle)>.25,null,{timeout:3000}));
 each.push({test:'Live steering plus handbrake',end:await state()});
 assert.equal(await dock.locator('.held').count(),0);
 const frameTiming=await page.evaluate(async()=>{
  const samples=[];let last;
  await new Promise(resolve=>requestAnimationFrame(function tick(t){
   if(last!==undefined)samples.push(t-last);last=t;
   if(samples.length>=240)resolve();else requestAnimationFrame(tick);
  }));
  samples.sort((a,b)=>a-b);
  return {samples:samples.length,medianMs:samples[120],p99Ms:samples[237],maxMs:samples.at(-1),viewport:[innerWidth,innerHeight]};
 });
 return {input:mobile?'Chromium emulated multi-touch':'Chromium keyboard',each,frameTiming};
}

(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=await serve(), url='http://127.0.0.1:'+server.address().port+'/index.html?pilotQA=1';
 const browser=await chromium.launch({channel:'chrome',headless:process.env.ROOKIE_HEADED!=='1'});
 try{
  const mobile=process.env.ROOKIE_DRIVE_MOBILE==='1';
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page,url);
  const mode=process.env.ROOKIE_DRIVE_MODE||'full';
  const results=mode==='live'?await playLive(page,mobile):await page.evaluate(exercise,mode);
  if(mode==='full'){
   const passed=results.roads.filter(r=>r.passed).length;
   console.log('Roads covered in every interval and both headings:',passed,'/',results.roads.length);
   console.log('Paved regions traversed:',results.sidewalks.filter(r=>r.status==='passed').length,'/',results.sidewalks.length);
  }
  if(mode==='bench'&&await page.evaluate(()=>!!HARBOR.seamlessCampusV115.drivingDebug)){
   await page.evaluate(()=>{
    const city=HARBOR.seamlessCampusV115;
    const b=city.cruiserQA().physicsBody();
    Object.assign(b,{speed:0,driveVelocityX:0,driveVelocityY:0});
    city.drivingDebug.toggle(true);city.qaCamera(4050,2895,1.25);
   });
   await page.waitForTimeout(650);
   await page.screenshot({path:path.join(out,'midtown-bench-overlay.png')});
   await page.keyboard.press('F8');
   assert.equal(await page.evaluate(()=>HARBOR.seamlessCampusV115.drivingDebug.overlay()),false);
   await page.screenshot({path:path.join(out,'midtown-bench-normal.png')});
   results.geometry=await page.evaluate(()=>{
    const city=HARBOR.seamlessCampusV115;
    const at=(x,y)=>{
     let source;
     const blocked=city.test.blocked(x,y,1,true,true,true,(kind,owner,bounds)=>{source={kind,owner,bounds};});
     return {x,y,blocked,source};
    };
    return {formerBench:at(4010,2946),relocatedBench:at(3744,2943)};
   });
   await page.evaluate(()=>{
    const city=HARBOR.seamlessCampusV115, car=city.cruiserQA().physicsBody();
    Object.assign(car,{x:4415,y:3725,angle:Math.PI/2,speed:0,driveVelocityX:0,driveVelocityY:0});
    city.drivingDebug.clear();city.drivingDebug.toggle(true);city.qaCamera(4430,3755,1.22);
   });
   await page.waitForTimeout(650);
   await page.screenshot({path:path.join(out,'bayview-waterfront-railing.png')});
   await page.evaluate(()=>{
    const city=HARBOR.seamlessCampusV115, car=city.cruiserQA().physicsBody();
    Object.assign(car,{x:5814,y:3350,speed:0,driveVelocityX:0,driveVelocityY:0});
    city.qaCamera(5800,3500,.94);
   });
   await page.waitForTimeout(650);
   await page.screenshot({path:path.join(out,'downtown-waterfront-solids.png')});
  }
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({mode,results,errors},null,2));
  assert.deepEqual(errors,[]);
  if(mode==='live')console.log('PASS live driving',results.input,results.frameTiming);
  if(mode==='bayview'){
   const clear=trial=>trial.status==='passed'&&trial.hit===null&&trial.impact===null;
   assert([results.turnaround,results.oppositeTurnaround].every(clear),'Drive the full turning loop both ways without contact');
   assert(results.bays.every(b=>clear(b.entry)&&clear(b.exit)),'Enter and reverse out of all three bays');
   assert(results.parkFromAccess.every(clear),'Drive from the access lane into the middle bay from both sides of the loop');
   assert(results.departToStreet.every(clear),'Return from the parking aisle to the street on both sides of the loop');
   assert.equal(results.parkedFixture,true,'Place a stopped sedan in a bay');
   assert.equal(results.occupiedTurnaround.length,2);
   assert(results.occupiedTurnaround.every(clear),'An occupied bay is clear of both directions of the loop');
   assert.equal(results.cafeFoot.blocked,true,'The café table and chairs still block at ground level');
   assert.equal(results.underCanopy.blocked,false,'The umbrella canopy has no invisible ground footprint');
   assert.equal(results.islandCorner.blocked,false,'The old square island corner is outside the new oval');
   assert.equal(results.retailWalk,true,'The footpath between the shop doors stays clear');
   assert.equal(results.islandContact.hit?.collider.kind,'district-solid','The raised island remains solid');
   assert.equal(results.buildingContact.hit?.collider.kind,'district-solid','Storefront walls remain solid');
  }
  if(mode==='expansion'){
   assert.equal(results.fleetStaged,true,'Isolate the clearance matrix from moving traffic');
   assert.deepEqual(results.westfieldFoot,[],'The narrow Westfield sidewalk remains open on foot');
   const clean=t=>t.status==='passed'&&!t.hit&&!t.impact;
   for(const k of ['streets','streetWalks','drivewayCrossings','curbCrossings']){
    const miss=results[k].filter(t=>!clean(t.out)||!clean(t.back));
    assert.equal(miss.length,0,k+': '+miss.map(t=>t.id).join(', '));
   }
   const failed=results.turns.filter(t=>!clean(t.result));
   assert.equal(failed.length,0,'Expansion turns: '+failed.map(t=>t.id+' '+t.entry+'→'+t.exit).join(', '));
   console.log('PASS A/C/D driving, all curb and driveway crossings, sidewalks and '+results.turns.length+' turns');
  }
  if(mode==='connections'){
   assert.equal(results.fleetStaged,true);
   const misses=results.routes.flatMap(r=>['out','back'].filter(key=>{
    const run=r[key];return run.status!=='passed'||run.hit||run.impact||!run.traceOnPavement;
   }).map(key=>[r.id,key,r[key].status,r[key].cause,r[key].traceOnPavement]));
   assert.deepEqual(misses,[],'Every new connection drives both ways on asphalt');
   console.log('PASS '+results.routes.length*2+' junction-to-junction driving trials on the new connections');
  }
  if(mode==='east-freight'){
   assert.equal(results.fleetStaged,true);
   for(const [name,trial] of Object.entries(results.trials)){
    assert.equal(trial.status,'passed',name);
    assert(!trial.hit&&!trial.impact,name+' stays clear of solids and other vehicles');
   }
   assert.equal(results.shed.hit?.collider.kind,'district-solid','The inspection shed still blocks the cruiser');
   console.log('PASS both freight gates, staging and reversing, and solid shed contact');
  }
  if(!['live','bayview','expansion','connections','east-freight'].includes(mode)&&process.env.ROOKIE_DRIVE_BASELINE!=='1'){
   const cases=mode==='full'?results.scenarios:results;
   assert.equal(cases.bench.status,'passed','Vehicle crosses the former Midtown phantom bench');
   if(cases.curb)assert.equal(cases.curb.status,'passed','Vehicle mounts the clear Eastside curb');
   if(mode==='bench'&&results.geometry){
    assert.equal(results.geometry.formerBench.blocked,false);
    assert.equal(results.geometry.relocatedBench.source?.kind,'district-solid');
   }
   if(mode==='full'){
    assert.equal(results.roads.length,58,'Expected connected-city road inventory after closing the street ends');
    assert(results.roads.every(r=>r.passed),'Every road rectangle is traversable in both directions');
    assert(results.sidewalks.filter(r=>r.status==='passed').length>=17,'At least 17 eligible paved rectangles traversed');
    const phase=results.phaseOne;
    assert(phase.originalTurns.filter(t=>t.exitOnRoad).every(t=>t.result.status==='passed'),'Valid historic turn approaches are clear');
    assert(phase.northgate.every(t=>t.result.status==='passed'),'All four Northgate T-junction approaches and exits are clear');
    assert.equal(phase.turnaround.status,'passed','Vehicle can turn back at the widened Downtown bypass bend');
    assert.equal(phase.turnaround.traceOnRoad,true,'Downtown maneuver stays on asphalt');
    assert.equal(phase.bayviewApproach.status,'passed');
    assert.equal(phase.marinaWalkClear,true,'Connected foot crossing into the marina is clear');
    assert.equal(phase.rail?.collider?.bounds.x,4400,'The marina railing still stops the cruiser');
    assert(!results.roads.some(r=>r.road.id==='bayview-link'),'Vehicle routing ends before the marina');
    assert(phase.midtownStubs.every(t=>t.arrival.status==='passed'&&t.departure.status==='passed'),'Both Midtown street ends remain accessible in both directions');
    assert.equal(cases.returnFromSidewalk.status,'passed');
    assert.equal(cases.reverseCurb.status,'passed');
    assert.equal(cases.boost.status,'passed');
    assert.equal(cases.building.hit?.collider.kind,'district-solid');
    assert.equal(cases.water.hit?.collider.kind,'water');
    assert.equal(cases.bypass.status,'passed','Real stopped sedan is bypassed on the sidewalk');
    assert.equal(cases.handbrake.status,'passed');
    assert.equal(cases.recovery.status,'passed');
    assert.equal(cases.parkingEntrance.status,'passed');
    assert.equal(cases.parkingExit.status,'passed');
   }
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
