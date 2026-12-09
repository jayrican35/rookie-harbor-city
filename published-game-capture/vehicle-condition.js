/* Shared condition math for connected-city impacts, service and presentation. */
(function(){
'use strict';
if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;
const zones=Object.freeze(['front','rear','left','right']);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const profiles=Object.freeze({compact:{durability:.84,stages:[7,25,49]},suv:{durability:1.16,stages:[8,29,55]},pickup:{durability:1.20,stages:[9,31,57]},van:{durability:1.25,stages:[10,31,61]},sport:{durability:.96,stages:[7,26,52]},patrol:{durability:1.12,stages:[8,28,57]},civilian:{durability:1,stages:[7,25,52]},delivery:{durability:1.28,stages:[10,31,63]}});
const surfaces=Object.freeze({
 asphalt:{traction:1,grip:1,braking:1,drag:1},
 concrete:{traction:.97,grip:1.05,braking:.98,drag:1.04},
 dirt:{traction:.81,grip:.68,braking:.77,drag:1.38},
 gravel:{traction:.83,grip:.73,braking:.74,drag:1.29},
 grass:{traction:.70,grip:.58,braking:.65,drag:1.65},
 wood:{traction:.86,grip:.80,braking:.81,drag:1.15}
});
function clean(value){
 return Object.fromEntries(zones.map(k=>[k,Number.isFinite(value?.[k])?clamp(value[k],0,100):0]));
}
function zone(car,x,y){
 const dx=x-car.x,dy=(y-car.y)/(car.collisionScaleY||1),c=Math.cos(car.angle),s=Math.sin(car.angle);
 const along=(dx*c+dy*s)/((car.length||96)/2);
 const across=(-dx*s+dy*c)/((car.width||48)/2);
 return Math.abs(along)>=Math.abs(across)?along>=0?'front':'rear':across>=0?'right':'left';
}
function condition(damage,kind='patrol'){
 const {front=0,rear=0,left=0,right=0}=damage||{};
 const limits=(profiles[kind]||profiles.civilian).stages;
 const stage=n=>limits.filter(threshold=>n>=threshold).length;
 const health=damage=>Math.round(clamp(100-damage,0,100));
 const components={
  engine:health(front*1.04),transmission:health(front*.24+rear*.62+(left+right)*.16),steering:health(front*.39+(left+right)*.34),
  suspension:health((left+right)*.56+front*.14),
  leftTire:health(left*.97),rightTire:health(right*.97),
  brakes:health(rear*.42+(left+right)*.23),
  headlights:health(front*1.42),tailLights:health(rear*1.42)
 };
 const tire=Math.min(components.leftTire,components.rightTire)/100;
 const steering=components.steering/100;
 const engine=components.engine/100;
 return {
  overall:health(Math.max(front,rear,left,right)*.58+(front+rear+left+right)*.105),
  stage:stage(Math.max(front,rear,left,right)),
  zones:{front:stage(front),rear:stage(rear),left:stage(left),right:stage(right)},
  components,disabled:components.engine<=9,
  torque:.38+.62*engine, grip:.67+.23*tire+.10*components.suspension/100,
  steering:.68+.32*steering, braking:.67+.24*components.brakes/100+.09*tire,
  pull:clamp((right-left)*.0012,-.085,.085), sputter:engine<.26
 };
}
function hit(car,event,mass=1.25){
 if(!Number.isFinite(event.x+event.y+event.closing+event.impulse)||event.closing<25)return null;
 const impact=Math.min(event.closing,event.impulse/Math.max(.3,mass)*1.25);
 const energy=Math.max(0,impact-25);
 if(energy<2)return null;
 const kind=car.vehicleClass||car.kind||(car.id==='precinct-unit-9'?'patrol':'civilian');
 const d=car.damage||(car.damage=clean()),key=zone(car,event.x,event.y);
 const amount=Math.min(63,energy*.25/(profiles[kind]||profiles.civilian).durability);
 d[key]=clamp(d[key]+amount,0,100);
 return {zone:key,amount,closing:event.closing,impulse:event.impulse,x:event.x,y:event.y};
}
window.ROOKIE_VEHICLE_CONDITION=Object.freeze({zones,surfaces,clean,zone,condition,hit});
})();
