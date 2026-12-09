'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.join(__dirname,'../published-game-capture');
const t=1/120,window={ROOKIE_MAIN_CITY_ACTIVE:true,HARBOR:{}};
const ctx=vm.createContext({window});
for(const file of ['vehicle-condition.js','connected-drivetrain.js','connected-engine-audio.js','precinct-cruiser.compiled.js']){
 const code=fs.readFileSync(path.join(root,file),'utf8').replace('function valid(v)','window.controller=controllerFactory;\nfunction valid(v)');
 vm.runInContext(code,ctx);
}
const D=window.ROOKIE_DRIVETRAIN,A=window.ROOKIE_ENGINE_AUDIO,C=window.ROOKIE_VEHICLE_CONDITION;
const neutral=()=>({up:false,down:false,left:false,right:false,performance:false,handbrake:false});
function make({surface='asphalt',damage,start={}}={}){
 const keys=neutral(),brake={__carSpace:false};
 const car={id:'precinct-unit-9',kind:'patrol',engine:true,x:0,y:0,angle:0,speed:0,...start};
 if(damage)car.condition=C.condition(damage);
 const ctl=window.controller(car,keys,brake,()=>false,()=>{},()=>{},undefined,()=>surface);
 function run(seconds,input={},fn=()=>{},schedule=[t]){
  Object.assign(keys,neutral(),input);brake.__carSpace=!!input.stop;
  let elapsed=0,index=0;
  while(elapsed<seconds-1e-10){
   const dt=Math.min(seconds-elapsed,schedule[index++%schedule.length]);
   ctl.step(dt);elapsed+=dt;fn(car,elapsed);
   assert(Number.isFinite(car.speed+car.powertrain.rpm+car.powertrain.torque));
  }
 }
 return {car,run};
}
const main=make(),gears=[],profile=D.profiles.interceptor;
main.run(.5);assert.equal(main.car.powertrain.gear,0);assert.equal(main.car.powertrain.rpm,profile.idle);
let time200=null,last=0,preShiftRpm=0,firstDrop=null;
main.run(5,{up:true},(c,s)=>{
 const p=c.powertrain;
 if(p.gear!==last){gears.push(p.gear);last=p.gear;if(p.gear===2)preShiftRpm=p.rpm;}
 if(p.gear===2&&firstDrop===null&&p.rpm<preShiftRpm-125)firstDrop=preShiftRpm-p.rpm;
 if(time200===null&&c.speed>=200)time200=s;
});
assert.deepEqual(gears,[1,2,3,4,5,6]);assert(firstDrop>125,JSON.stringify({gears,preShiftRpm,firstDrop,time200}));assert(time200<1.65);
assert.equal(main.car.speed,265);
main.run(.8);
const coasting=main.car.speed;
assert(coasting<246&&main.car.powertrain.engineBrake>0);
main.run(2,{stop:true});
assert.equal(main.car.powertrain.gear,0);assert.equal(main.car.speed,0);
main.run(1.4,{down:true});
assert.equal(main.car.powertrain.gear,-1);assert(main.car.speed<-70);
const rebound=make({start:{speed:-53}});rebound.run(.25);assert.equal(rebound.car.powertrain.gear,0);
main.run(1.6,{up:true});assert(main.car.speed>110&&main.car.powertrain.gear>=2);
const boost=make();boost.run(7,{performance:true});
assert(boost.car.speed>405&&boost.car.powertrain.rpm<=profile.redline);
const burnout=make();burnout.run(3,{performance:true,handbrake:true});
assert(burnout.car.burnout&&burnout.car.powertrain.limiter&&burnout.car.powertrain.rpm<=profile.redline&&burnout.car.x===0);
const drift=make({start:{speed:214}});
drift.run(.7,{right:true,handbrake:true});
const slip=Math.abs(drift.car.slipAngle);
drift.run(.45,{left:true});assert(slip>.3&&Math.abs(drift.car.slipAngle)<.14);
const stop=make({start:{speed:220}});stop.run(1.5,{stop:true});assert(Math.abs(stop.car.x-106.64)<.1);

const classes={},shiftComparison={};
for(const key of Object.keys(D.profiles)){
 const motor=D.create(key);
 for(let i=0;i<120;i++)D.step(motor,t,{speed:42,running:true,direction:1,throttle:.51});
 classes[key]={rpm:motor.rpm,torque:motor.torque,redline:D.profiles[key].redline,
  firingFrequency:motor.rpm*D.profiles[key].cylinders/120};
}
assert.equal(new Set(Object.values(classes).map(k=>Math.round(k.rpm))).size,Object.keys(D.profiles).length);
for(const damaged of [false,true]){
 const sample=make({damage:damaged?{rear:89,left:60}:undefined});
 let firstShift=null,previous=0;
 sample.run(2,{up:true},c=>{
  if(c.powertrain.shiftSerial>previous&&firstShift===null)firstShift=c.powertrain.shiftDuration;
  previous=c.powertrain.shiftSerial;
 });
 shiftComparison[damaged?'damaged':'healthy']={shift:firstShift,speed:sample.car.speed,transmission:sample.car.condition?.components.transmission??100};
}
assert(shiftComparison.damaged.shift>shiftComparison.healthy.shift+.04);
assert(shiftComparison.damaged.speed<shiftComparison.healthy.speed);
const weak=make({damage:{front:72}});weak.run(2,{up:true});assert(weak.car.speed<235);
const grass=make({surface:'grass'});grass.run(2,{up:true});assert(grass.car.speed<240&&grass.car.tireSurface==='grass');
const hunting=D.create('interceptor');
for(let i=0;i<600;i++)D.step(hunting,t,{speed:84+Math.sin(i*.15)*3,running:true,direction:1,throttle:.66});
assert(hunting.shiftSerial<=2);
const downshift=D.create('interceptor');downshift.gear=6;
for(let i=0;i<480;i++)D.step(downshift,t,{speed:56,running:true,direction:0,throttle:0});
assert(downshift.gear<=3&&downshift.shiftSerial>=3);
function trajectory(schedule){
 const f=make();
 f.run(2.5,{up:true},()=>{},schedule);
 f.run(.7,{right:true,handbrake:true},()=>{},schedule);
 f.run(1,{left:true},()=>{},schedule);
 return [f.car.x,f.car.y,f.car.angle,f.car.speed,f.car.powertrain.rpm,f.car.powertrain.gear];
}
const nominal=trajectory([t]);
for(const schedule of [[1/60],[1/30],[.010,.025,.015,.013]]){
 assert.deepEqual(trajectory(schedule),nominal);
}


const buffers=[];
for(const sampleRate of [44100,48000]){
 const context={sampleRate,createBuffer(c,n,r){const data=new Float32Array(n);return {sampleRate:r,length:n,getChannelData:()=>data};}};
 for(const name of [...['v8','v6','diesel'].flatMap(f=>['low','high','roar','coast'].map(k=>'motor-'+f+'-'+k)),
  'siren-wail','siren-yelp','rolling-paved','rolling-loose','rolling-wind','transmission-shift']){
  const buffer=A.get(context,name),s=buffer.getChannelData(0);
  let peak=0,delta=0;
  for(let i=0;i<s.length;i++){peak=Math.max(peak,Math.abs(s[i]));if(i)delta=Math.max(delta,Math.abs(s[i]-s[i-1]));}
  const seam=Math.abs(s[0]-s.at(-1));
  assert(Number.isFinite(peak)&&peak<.98&&peak>.01&&seam<=delta*1.1);
  buffers.push({name,sampleRate,bytes:s.byteLength,peak,seam,delta});
 }
}
assert(buffers.filter(k=>k.sampleRate===48000).reduce((n,b)=>n+b.bytes,0)<2.6e6);
const output={gears,time200,firstDrop,coasting,boost:boost.car.speed,peakBurnoutRPM:burnout.car.powertrain.rpm,
 driftSlip:slip,stopDistance:stop.car.x,classes,shiftComparison,huntingShifts:hunting.shiftSerial,coastDownshifts:downshift.shiftSerial,frameSchedulesMatch:true,grassSpeed:grass.car.speed,buffers};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(output,null,2));
console.log(JSON.stringify({gears,time200,firstDrop,coasting,boost:output.boost,shiftComparison,verifiedBuffers:buffers.length}));
