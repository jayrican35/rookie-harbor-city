'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const game=path.resolve(__dirname,'../published-game-capture');
const window={ROOKIE_MAIN_CITY_ACTIVE:true};
for(const name of ['connected-drivetrain.js','connected-traffic.js','vehicle-condition.js','wild-arcade-collisions.js'])
 vm.runInNewContext(fs.readFileSync(path.join(game,name),'utf8'),{window,Math,Map,Set,performance});
const nav=window.ROOKIE_CITY_TRAFFIC;
const roads=[
 {x:-700,y:-78,w:2100,h:156},
 {x:-78,y:-700,w:156,h:1400},
 {x:622,y:-700,w:156,h:1400}
];
const safe=(fleet,c)=>nav.corners(c,c.length,38).every(p=>fleet.graph.inside(p.x,p.y));
function drive(fleet,seconds,monitor=()=>{}){
 for(let j=0;j<Math.round(seconds*30);j++){
  fleet.step(1/30);
  monitor();
 }
}
function setup(patch={}){
 const fleet=nav.create({roads:[{x:-1500,y:-78,w:2900,h:156},...roads.slice(1)],blocked:()=>false,districtAt:()=> 'downtown',count:1,...patch});
 const leg=fleet.graph.legs.find(l=>l.path.length>=510&&Math.abs(l.angle)<.01);
 assert(leg);
 const c=fleet.cars[0],distance=85;
 Object.assign(c,{...nav.pose(leg.path,distance),leg:leg.id,turn:null,distance,velocity:95,
  kind:'civilian',length:86,personality:'normal',speed:100});
 return {fleet,c};
}

const parked=[];
const brakes=setup({parked:()=>parked});
const {fleet,c}=brakes;
parked.push({x:c.x+189,y:c.y,angle:c.angle,length:86,width:38});
let sawBrakes=false,minimum=Infinity;
drive(fleet,3,()=>{
 assert(safe(fleet,c));
 assert(!nav.overlap(c,parked[0]));
 if(c.aiBrake)sawBrakes=true;
 minimum=Math.min(minimum,parked[0].x-c.x);
});
assert(sawBrakes&&c.velocity<1&&minimum>=86);
const speedBeforeRelease=c.velocity;
parked.length=0;
drive(fleet,1);
assert(c.velocity>speedBeforeRelease+35);

let signal=null,forbidShoulder=false;
const yieldCase=setup({emergency:()=>signal,blocked:(x,y)=>forbidShoulder&&y>47});
const body=yieldCase.c;
const laneStart=body.y;
signal={x:body.x-120,y:body.y,angle:body.angle};
drive(yieldCase.fleet,1.2,()=>{assert(safe(yieldCase.fleet,body));});
assert(body.yielding&&body.y>laneStart+14&&body.velocity<34);
const shifted=body.y;
signal=null;
drive(yieldCase.fleet,2.8,()=>{assert(safe(yieldCase.fleet,body));});
assert(!body.yielding&&Math.abs(body.y-laneStart)<.1&&body.velocity>40);
const tight=setup({emergency:()=>signal,blocked:(x,y)=>forbidShoulder&&y>47});
forbidShoulder=true;
signal={x:tight.c.x-120,y:tight.c.y,angle:tight.c.angle};
drive(tight.fleet,.9);
assert(tight.c.yielding&&tight.c.y<laneStart+8,'Yielding slows without steering into a solid curbside obstruction');

const personas={};
for(const profile of ['cautious','normal','impatient']){
 const demo=setup();
 Object.assign(demo.c,{personality:profile,velocity:0});
 drive(demo.fleet,1.4);
 personas[profile]=demo.c.velocity;
}
assert(personas.cautious<personas.normal&&personas.normal<personas.impatient);
const run=nav.create({roads,blocked:()=>false,districtAt:()=> 'downtown',count:10});
let checks=0;
drive(run,600,()=>{
 for(let i=0;i<run.cars.length;i++){
  const car=run.cars[i];assert(safe(run,car));
  for(let j=i+1;j<run.cars.length;j++){checks++;assert(!nav.overlap(car,run.cars[j]));}
 }
});
const report=run.metrics();
assert(report.maxWait<30&&report.turnKinds.includes('left')&&report.turnKinds.includes('right'));
console.log(JSON.stringify({braking:{minimum,sawBrakes},yield:{laneStart,shifted,clearance:tight.c.y},personas,checks,report}));
