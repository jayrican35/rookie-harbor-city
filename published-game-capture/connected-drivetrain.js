/* Main-city drivetrain. The connected controller advances it on its 120 Hz clock. */
(function(){
'use strict';
if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const follow=(x,target,rate,dt)=>x+(target-x)*(-Math.expm1(-rate*dt));
const profiles=Object.freeze({
 cruiser:{idle:780,redline:6400,cylinders:8,family:'v8',rpmPerSpeed:28,ratios:[3.12,2.10,1.54,1.16,.86,.54],reverse:2.42,
  up:.87,down:.30,shift:.145,throttleRate:12,braking:.13,curve:[.91,.99,1.04,1.02,.94],gain:.90},
 interceptor:{idle:870,redline:6900,cylinders:8,family:'v8',rpmPerSpeed:28,ratios:[3.04,2.16,1.60,1.22,.88,.56],reverse:2.28,
  up:.89,down:.32,shift:.13,throttleRate:15,braking:.15,curve:[.90,1.02,1.07,1.04,.97],gain:1},
 sedan:{idle:710,redline:6200,cylinders:6,family:'v6',rpmPerSpeed:29,ratios:[3.02,1.97,1.48,1.10,.79,.56],reverse:2.18,
  up:.77,down:.28,shift:.17,throttleRate:10,braking:.10,curve:[.87,.99,1.02,.96,.88],gain:.78},
 suv:{idle:730,redline:5700,cylinders:6,family:'v6',rpmPerSpeed:30,ratios:[3.36,2.28,1.63,1.22,.89,.61],reverse:2.55,
  up:.77,down:.31,shift:.185,throttleRate:9,braking:.15,curve:[1,1.08,1.02,.93,.82],gain:.92},
 sport:{idle:905,redline:7350,cylinders:6,family:'v6',rpmPerSpeed:34,ratios:[3.19,2.36,1.71,1.26,.92,.64],reverse:2.55,
  up:.91,down:.33,shift:.119,throttleRate:16,braking:.14,curve:[.84,.97,1.06,1.10,.99],gain:.84},
 pickup:{idle:690,redline:5500,cylinders:8,family:'v8',rpmPerSpeed:31,ratios:[3.58,2.40,1.63,1.19,.85,.59],reverse:2.7,
  up:.74,down:.31,shift:.205,throttleRate:8,braking:.17,curve:[1.06,1.10,.99,.89,.77],gain:.97},
 van:{idle:670,redline:4400,cylinders:4,family:'diesel',rpmPerSpeed:29,ratios:[3.52,2.26,1.61,1.20,.87,.60],reverse:2.66,
  up:.76,down:.29,shift:.235,throttleRate:7,braking:.20,curve:[1.08,1.11,.98,.81,.69],gain:.90}
});
for(const p of Object.values(profiles)){
 Object.freeze(p.ratios);Object.freeze(p.curve);Object.freeze(p);
}
function create(profile='interceptor'){
 return {profile,rpm:0,throttle:0,load:0,gear:0,shiftTime:0,shiftDuration:1,hold:0,shiftSerial:0,
  limiter:false,torque:1,engineBrake:0};
}
function reset(d,running){
 d.rpm=running?(profiles[d.profile]||profiles.cruiser).idle:0;
 d.throttle=d.load=d.shiftTime=d.hold=d.shiftSerial=0;d.gear=0;
 d.limiter=false;d.torque=1;d.engineBrake=0;
}
function change(d,gear,p,health,down){
 d.gear=gear;
 d.shiftDuration=p.shift*(1+.70*(1-health));
 d.shiftTime=d.shiftDuration;
 d.hold=.30+d.shiftDuration;
 d.shiftSerial++;
 d.downshift=down;
}
function step(d,dt,input){
 const p=profiles[d.profile]||profiles.cruiser;
 if(!input.running){reset(d,false);return d;}
 const pace=Math.abs(input.speed),direction=input.direction||0;
 const health=clamp((input.transmission??100)/100,0,1);
 const pedal=clamp(input.throttle||0,0,1);
 d.throttle=follow(d.throttle,pedal,p.throttleRate,dt);
 d.load=follow(d.load,d.throttle*(input.boost?1:.82),10,dt);
 d.shiftTime=Math.max(0,d.shiftTime-dt);d.hold=Math.max(0,d.hold-dt);
 if(pace<.55){
  const next=direction<0?-1:direction>0?1:0;
  if(d.gear!==next){d.gear=next;d.shiftTime=0;d.hold=.12;}
 }else if(input.speed<0)d.gear=(direction<0||d.gear===-1)?-1:0;
 else if(d.gear<1)d.gear=1;

 const span=p.redline-p.idle;
 if(d.gear>0&&pace>5&&d.shiftTime===0){
  const base=pace*p.rpmPerSpeed;
  const current=base*p.ratios[d.gear-1];
  const up=p.idle+span*(p.up-.19*(1-d.throttle)+(input.boost ? .025 : 0));
  const down=p.idle+span*(p.down+.13*d.throttle);
  if(d.gear<p.ratios.length&&current>=up&&d.rpm>=up-310&&(d.hold===0||d.limiter||current>up+span*.065))
   change(d,d.gear+1,p,health,false);
  else if(d.hold===0&&d.gear>1&&current<down&&base*p.ratios[d.gear-2]<up-span*.12)
   change(d,d.gear-1,p,health,true);
 }
 const ratio=d.gear<0?p.reverse:d.gear>0?p.ratios[d.gear-1]:0;
 const coupling=pace*p.rpmPerSpeed*ratio;
 const spin=clamp(input.spin||0,0,1);
 const launch=(1-clamp(pace/58,0,1))*d.throttle*680;
 const shaft=p.idle+Math.max(0,coupling-p.idle)+launch+spin*d.throttle*940;
 const free=p.idle+span*d.throttle*(input.burnout?1.04:.68);
 const target=input.burnout?free:d.gear===0?free:shaft;
 const shift=d.shiftTime>0?1-d.shiftTime/d.shiftDuration:1;
 const settled=target+(d.downshift?320:-180)*Math.sin(shift*Math.PI);
 d.rpm=follow(d.rpm||p.idle,clamp(settled,p.idle,p.redline+(input.burnout?0:130)),d.shiftTime>0?19:10,dt);
 d.rpm=clamp(d.rpm,p.idle,p.redline);
 d.limiter=d.limiter?d.rpm>p.redline-200:d.rpm>=p.redline-45;
 const n=clamp((d.rpm-p.idle)/span,0,1);
 const position=n*(p.curve.length-1),index=Math.min(p.curve.length-2,Math.floor(position));
 const curve=p.curve[index]+(p.curve[index+1]-p.curve[index])*(position-index);
 const shiftTorque=.85+.15*shift;
 d.torque=curve*(.88+.12*d.throttle)*shiftTorque*(.78+.22*health)*(d.limiter ? .72 : 1);
 d.engineBrake=d.gear!==0&&!pedal?p.braking*n*(1-clamp(spin,0,1)):0;
 return d;
}
window.ROOKIE_DRIVETRAIN=Object.freeze({profiles,create,reset,step});
})();
