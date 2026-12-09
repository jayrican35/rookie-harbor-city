'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=path.join(__dirname,'../published-game-capture');
const window={ROOKIE_MAIN_CITY_ACTIVE:true,HARBOR:{}};
const ctx=vm.createContext({window,performance,matchMedia:()=>({matches:false})});
for(const name of ['vehicle-condition.js','wild-arcade-collisions.js','precinct-cruiser.compiled.js']){
 const code=fs.readFileSync(path.join(base,name),'utf8').replace('function valid(v)','window.controller=controllerFactory;\nfunction valid(v)');
 vm.runInContext(code,ctx);
}
const model=window.ROOKIE_VEHICLE_CONDITION,solver=window.ROOKIE_WILD_ARCADE;
const make=(x,y,speed,angle,patrol=false)=>({id:patrol?'precinct-unit-9':'civilian',kind:patrol?'patrol':'civilian',
 x,y,speed,velocity:speed,angle,length:patrol?96:86,width:patrol?48:38,engine:true,driving:true});
function impact(name,target,attacker){
 const system=solver.create({unit:()=>target,fleet:()=>[attacker],blocked:()=>false,rejoin:()=>true});
 let maxOverlap=0;
 for(let i=0;i<150;i++){
  if(!system.owns(attacker)){
   attacker.x+=Math.cos(attacker.angle)*attacker.velocity/120;
   attacker.y+=Math.sin(attacker.angle)*attacker.velocity/120;
  }
  system.step(1/120);
  maxOverlap=Math.max(maxOverlap,solver.contact(target,attacker)?.depth||0);
 }
 const event=system.inspect().events[0];
 assert(maxOverlap<2.5,name);
 return {name,event,maxOverlap,condition:target.condition,damage:target.damage};
}
const collisions=[
 impact('gentle bumper',make(0,0,0,0,true),make(92,0,12,Math.PI)),
 impact('stationary front impact',make(0,0,0,0,true),make(105,0,305,Math.PI)),
 impact('stationary rear-end',make(0,0,0,0,true),make(-105,0,210,0)),
 impact('left sideswipe',make(0,0,0,0,true),make(-14,-65,175,Math.PI/2)),
 impact('right sideswipe',make(0,0,0,0,true),make(14,65,175,-Math.PI/2)),
 impact('rear-quarter angled hit',make(0,0,0,0,true),make(-115,-26,240,.04)),
];
const [soft,front,rear,left,right,pit]=collisions;
assert(!soft.condition);assert(front.damage.front>15&&front.condition.components.headlights<100);
assert(rear.damage.rear>0&&rear.condition.components.engine===100);
assert(left.damage.left>0&&right.damage.right>0);
assert(pit.event&&Math.max(Math.abs(pit.event.after.a[2]),Math.abs(pit.event.after.b[2]))>.25,JSON.stringify(pit));
assert(front.event&&front.event.before.a[0]!==front.event.after.a[0]&&front.event.before.b[0]!==front.event.after.b[0]);
const sample=make(0,0,0,0,true);
for(let i=0;i<3;i++)model.hit(sample,{x:48,y:0,impulse:340,closing:345},1.25);
sample.condition=model.condition(sample.damage);
assert(sample.condition.disabled);
assert.deepEqual(Object.values(model.clean({front:200,rear:-2,left:'bad',right:NaN})),[100,0,0,0]);
function testTire(surface,initial=0,damage,wall=()=>false){
 const car=make(0,0,initial,0,true), keys={up:false,down:false,left:false,right:false,performance:false,handbrake:false};
 const brakes={__carSpace:false},contacts=[];
 if(damage)car.condition=model.condition(damage);
 const controller=window.controller(car,keys,brakes,wall,()=>{},(impact,event)=>contacts.push(event),undefined,
  typeof surface==='function'?surface:()=>surface);
 function run(s,input={},stop=false){
  Object.assign(keys,{up:false,down:false,left:false,right:false,performance:false,handbrake:false,...input});
  brakes.__carSpace=stop;
  for(let i=0;i<Math.round(s*120);i++)controller.step(1/120);
 }
 return {car,run,contacts};
}
const surfaces={};
for(const surface of ['asphalt','concrete','dirt','gravel','grass']){
 const drive=testTire(surface);drive.run(2,{up:true});
 const wide=testTire(surface,169);wide.run(.9,{right:true,up:true});
 const stop=testTire(surface,220);stop.run(2,{},true);
 surfaces[surface]={acceleration:drive.car.speed,braking:stop.car.x,cornerSlip:Math.abs(wide.car.slipAngle),grip:drive.car.tireGrip};
}
assert(surfaces.asphalt.acceleration>surfaces.grass.acceleration+30);
assert(surfaces.grass.braking>surfaces.asphalt.braking+35);
assert(surfaces.gravel.braking>surfaces.concrete.braking);
const transition=testTire(x=>x<80?'asphalt':'grass');
const blends=[];
for(let i=0;i<140;i++){
 transition.run(1/60,{up:true});
 blends.push(transition.car.tireGrip);
}
assert(Math.min(...blends)<.66&&Math.max(...blends)===1);
assert(blends.slice(1).every((x,i)=>Math.abs(x-blends[i])<.045));
const damaged=testTire('asphalt',0,{front:65,left:75});
damaged.run(2,{up:true});
assert(damaged.car.speed<surfaces.asphalt.acceleration*.76);
const stalled=testTire('asphalt',0,sample.damage);
stalled.run(2,{up:true,performance:true});
assert.equal(stalled.car.x,0);
const stoppedHigh=testTire('asphalt',425,null,(x,y,angle)=>x+Math.abs(Math.cos(angle))*49+Math.abs(Math.sin(angle))*24>125);
for(let i=0;i<50;i++){
 stoppedHigh.run(1/120,{performance:true});
 assert(stoppedHigh.car.x+49<=125);
}
assert(stoppedHigh.contacts[0]?.closing>350);
const output={collisions,surfaces,transition:{before:blends[0],after:blends.at(-1)},damage:{acceleration:damaged.car.speed,disabled:sample.condition.disabled},boostContact:stoppedHigh.contacts[0]};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(output,null,2));
console.log('PASS Phase 2 contacts, localized damage, physical rear-quarter rotation, five surfaces, transition, disability and boost-speed obstacle');
