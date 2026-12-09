/* Main-campaign Unit 9 handling and its connected-world adapter.
 * The package builder embeds the vehicle-specific tuning at the marked default.
 */
(function(){
'use strict';
const H=window.HARBOR,SPAWN=Object.freeze({x:1760,y:1568,angle:Math.PI/2});
// Ground footprint calibrated to the approved cruiser. Sprite frames and art options
// never affect collision. The projection aligns physical corners with street space.
const UNIT_BODY=Object.freeze({kind:'patrol',length:84,width:38,collisionScaleY:.6560590289905073});
const HOME_BAYS=[SPAWN,{x:1918,y:1400,angle:-Math.PI/2},{x:1810,y:1390,angle:-Math.PI/2},{x:2018,y:1400,angle:-Math.PI/2}];
const damageSystem=window.ROOKIE_VEHICLE_CONDITION,drivetrain=window.ROOKIE_DRIVETRAIN;
const handlingProfiles=Object.freeze({"precinct-unit-9":{"stepHz":120,"maxFrameSeconds":0.1,"forwardLimit":265,"boostMultiplier":1.62,"reverseLimit":92,"acceleration":183,"torqueRolloff":0.47,"boostTorque":1.65,"reverseAcceleration":108,"serviceBrake":178,"stopBrake":225,"handbrakeBrake":48,"coastDrag":19,"speedDrag":0.12,"boostReleaseDrag":62,"wheelbase":39,"maxSteeringAngle":0.65,"steerKnee":108,"highSpeedSteer":0.29,"steerResponse":14,"steerCentering":11,"maxYawRate":1.55,"yawResponse":11,"slideYawResponse":7.5,"handbrakeYaw":2.05,"grip":15.5,"breakawayGrip":4.0,"handbrakeGrip":1.55,"countersteerGrip":23,"breakawaySpeed":128,"fullSlipSpeed":240,"cornerLoadStart":105,"cornerLoadFull":245,"gripBreakRate":6.3,"gripRecoverRate":4.1,"handbrakeMinSpeed":32,"maximumPivotSpeed":118,"countersteerThreshold":6,"rearSpinRise":11,"rearSpinFall":5,"launchSpinSpeed":85,"burnoutLimit":16,"burnoutExitSpeed":30,"burnoutCreep":21,"burnoutYaw":0.68,"minimumSpeed":0.45,"wallRestitution":0.18,"wallReboundLimit":53,"wallLockout":0.15,"highSpeedYawReduction":0.3,"wallFeedbackMinimum":18,"wallFeedbackGap":0.6,"engineProfile":"interceptor"},"precinct-cruiser-standard":{"engineProfile":"cruiser","forwardLimit":229,"acceleration":155,"boostMultiplier":1.43,"boostTorque":1.44,"reverseLimit":78,"serviceBrake":166,"stopBrake":215,"wheelbase":41,"steerResponse":12,"maxYawRate":1.43,"grip":16.6,"handbrakeYaw":1.76,"handbrakeGrip":1.88},"traffic":{"compact":{"pace":1.03,"accel":1.06,"brake":1.03,"corner":1.04,"engine":"sedan","mass":0.8},"sedan":{"pace":1,"accel":1,"brake":1,"corner":1,"engine":"sedan","mass":1},"suv":{"pace":0.98,"accel":0.89,"brake":0.94,"corner":0.91,"engine":"suv","mass":1.5},"pickup":{"pace":0.97,"accel":0.91,"brake":0.93,"corner":0.89,"engine":"pickup","mass":1.65},"van":{"pace":0.93,"accel":0.86,"brake":0.9,"corner":0.84,"engine":"van","mass":1.85},"cruiser":{"pace":1.05,"accel":1.1,"brake":1.06,"corner":1.02,"engine":"cruiser","mass":1.25},"interceptor":{"pace":1.09,"accel":1.14,"brake":1.1,"corner":1.04,"engine":"interceptor","mass":1.25},"sport":{"pace":1.1,"accel":1.15,"brake":1.08,"corner":1.06,"engine":"sport","mass":1.12}}});
const garageOptions={
 package:[['interceptor','Interceptor'],['standard','Standard cruiser']],
 trim:[['factory','Factory gold'],['silver','Satin silver']],
 wheels:[['factory','Factory wheels'],['machined','Machined rims']],
 lightPattern:[['alternating','Alternating'],['paired','Paired pulse']],
 siren:[['wail','Wail first'],['yelp','Yelp first']],
 badge:[['factory','Factory markings'],['traffic','Traffic unit']]
};
function cosmetics(saved){
 return Object.fromEntries(Object.entries(garageOptions).map(([key,choices])=>
  [key,choices.some(([value])=>value===saved?.[key])?saved[key]:choices[0][0]]));
}
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const fade=(value,low,high)=>{
 const t=clamp((value-low)/(high-low),0,1);
 return t*t*(3-2*t);
};
const approach=(value,target,rate,dt)=>value+(target-value)*(1-Math.exp(-rate*dt));
const scrub=(value,amount)=>Math.sign(value)*Math.max(0,Math.abs(value)-amount)||0;
const wrapped=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
function controllerFactory(car,keys,controls,collides,persist,feedback,tune=handlingProfiles[car.id],readSurface=()=> 'asphalt'){
 const h=1/tune.stepHz,boostLimit=tune.forwardLimit*tune.boostMultiplier;
 const powertrain=drivetrain?.create(tune.engineProfile||'interceptor');
 if(powertrain)car.powertrain=powertrain;
 let remainder=0,rebound=0,feedbackCooldown=0,surfaceClock=0;
 const tire={traction:1,grip:1,braking:1,drag:1};
 let targetSurface=tire;
 function sampleSurface(dt){
  if(!damageSystem)return;
  surfaceClock-=dt;
  if(surfaceClock<=0){
   surfaceClock=.08;
   const c=Math.cos(car.angle),s=Math.sin(car.angle);
   const a=readSurface(car.x+c*30,car.y+s*30),b=readSurface(car.x-c*30,car.y-s*30);
   car.tireSurface=a===b?a:readSurface(car.x,car.y);
   const first=damageSystem.surfaces[a]||damageSystem.surfaces.asphalt;
   const second=damageSystem.surfaces[b]||damageSystem.surfaces.asphalt;
   targetSurface={traction:(first.traction+second.traction)/2,grip:(first.grip+second.grip)/2,
    braking:(first.braking+second.braking)/2,drag:(first.drag+second.drag)/2};
  }
  for(const k of ['traction','grip','braking','drag'])tire[k]=approach(tire[k],targetSurface[k],6,dt);
  car.tireGrip=tire.grip;
 }
 function velocity(longitudinal,lateral){
  const c=Math.cos(car.angle),s=Math.sin(car.angle);
  car.speed=car.longitudinalSpeed=longitudinal;
  car.lateralSpeed=lateral;
  car.driveVelocityX=c*longitudinal-s*lateral;
  car.driveVelocityY=s*longitudinal+c*lateral;
  car.slipAngle=Math.atan2(lateral,Math.max(Math.abs(longitudinal),1));
 }
 function reset(){
  remainder=rebound=feedbackCooldown=surfaceClock=0;
  velocity(car.speed||0,0);
  car.steeringAngle=car.yawRate=car.tractionLoss=car.rearWheelSlip=0;
  car.rearWheelSpeed=Math.abs(car.speed);
  car.lateralGrip=tune.grip;
  car.drifting=car.burnout=false;
  if(powertrain)drivetrain.reset(powertrain,car.engine);
 }
 function recoverImpact(dt){
  if(!car.impactState)return false;
  const force=controls.__carSpace?tune.stopBrake:
   keys.down&&car.speed>0?tune.serviceBrake:keys.handbrake?tune.handbrakeBrake:0;
  car.speed=scrub(car.speed,force*dt);
  // The two-way impact solver owns position, rotation and world velocity.
  car.steeringAngle=approach(car.steeringAngle,0,tune.steerCentering,dt);
  car.drifting=car.burnout=false;
  car.rearWheelSlip=approach(car.rearWheelSlip,0,tune.rearSpinFall,dt);
  return true;
 }
 function substep(dt){
  rebound=Math.max(0,rebound-dt);
  feedbackCooldown=Math.max(0,feedbackCooldown-dt);
  if(recoverImpact(dt)){
   if(powertrain)drivetrain.step(powertrain,dt,{running:car.engine,speed:car.speed,throttle:0});
   return;
  }
  sampleSurface(dt);
  const mechanical=car.condition;
  if(mechanical?.disabled)car.engine=false;
  const brakeForce=tire.braking*(mechanical?.braking??1);
  const oldAngle=car.angle,c=Math.cos(oldAngle),s=Math.sin(oldAngle);
  const oldLateral=-s*car.driveVelocityX+c*car.driveVelocityY;
  // Scene fixtures may set signed speed directly. Retain lateral momentum.
  const vx=car.speed*c-oldLateral*s,vy=car.speed*s+oldLateral*c;
  const pace=Math.hypot(vx,vy),steer=Number(keys.right)-Number(keys.left);
  const stop=controls.__carSpace,brake=keys.down;
  const boost=keys.performance&&car.engine&&!brake&&!stop&&rebound===0;
  const gas=(keys.up||boost)&&car.engine&&rebound===0;
  const hand=keys.handbrake&&!stop&&rebound===0;
  const slideGate=fade(pace,tune.handbrakeMinSpeed,tune.maximumPivotSpeed);
  const burnoutSpeedLimit=car.burnout?tune.burnoutExitSpeed:tune.burnoutLimit;
  car.burnout=!!((boost||keys.burnoutRequest)&&car.engine&&!brake&&hand&&pace<burnoutSpeedLimit);

  const powerSlide=boost&&!hand?Math.abs(steer)*fade(pace,85,220):0;
  const spin=car.burnout?1:Math.max(powerSlide*.65,
   boost&&!hand?Math.max(0,1-pace/tune.launchSpinSpeed)*.54:0);
  car.rearWheelSlip=approach(car.rearWheelSlip,spin,
   spin>car.rearWheelSlip?tune.rearSpinRise:tune.rearSpinFall,dt);
  car.rearWheelSpeed=pace+car.rearWheelSlip*145;
  const reverse=brake&&!stop&&!hand&&car.speed<=.05;
  if(powertrain)drivetrain.step(powertrain,dt,{
   running:car.engine,speed:car.speed,direction:reverse?-1:gas&&!brake&&!stop&&!hand?1:0,
   throttle:car.burnout||reverse||gas&&!brake&&!stop&&!hand?1:0,
   boost,burnout:car.burnout,spin:car.rearWheelSlip,transmission:mechanical?.components.transmission
  });
  const transmissionTorque=powertrain?.torque??1;

  const ratio=pace/tune.steerKnee;
  const steerLimit=tune.highSpeedSteer+(1-tune.highSpeedSteer)/(1+ratio*ratio);
  const pull=(mechanical?.pull||0)*fade(pace,24,160);
  const demand=(steer*tune.maxSteeringAngle*steerLimit+pull)*(mechanical?.steering??1);
  car.steeringAngle=approach(car.steeringAngle,demand,
   (steer?tune.steerResponse:tune.steerCentering)*(mechanical?.steering??1),dt);
  const yawLimit=tune.maxYawRate*(1-tune.highSpeedYawReduction*fade(pace,145,275));
  const rollingYaw=clamp(car.speed*Math.tan(car.steeringAngle)/tune.wheelbase,-yawLimit,yawLimit);
  const handYaw=steer*Math.sign(car.speed)*tune.handbrakeYaw;
  if(car.burnout){
   const burnoutYaw=tune.burnoutYaw*car.steeringAngle/tune.maxSteeringAngle
    *fade(pace,0,tune.burnoutCreep)*car.rearWheelSlip;
   car.yawRate=approach(car.yawRate,burnoutYaw,tune.slideYawResponse,dt);
  }else{
   const yawTarget=(rollingYaw+(hand?slideGate*(handYaw-rollingYaw):0))*(1-.22*car.tractionLoss);
   car.yawRate=pace<tune.minimumSpeed?0:approach(car.yawRate,yawTarget,hand?tune.slideYawResponse:tune.yawResponse,dt);
  }
  const turn=wrapped(oldAngle+car.yawRate*dt);
  if(Math.abs(car.yawRate)>1e-5&&collides(car.x,car.y,turn)&&!collides(car.x,car.y,oldAngle))car.yawRate=0;
  else car.angle=turn;

  const nextCos=Math.cos(car.angle),nextSin=Math.sin(car.angle);
  let longitudinal=vx*nextCos+vy*nextSin,lateral=-vx*nextSin+vy*nextCos;
  if(car.burnout){
   const creep=tune.burnoutCreep*Math.min(1,tire.traction*(mechanical?.torque??1));
   longitudinal=approach(longitudinal,creep,tune.yawResponse*.5,dt);
  }else if(stop||hand){
   const force=stop?tune.stopBrake:tune.handbrakeBrake;
   const remaining=pace>0?Math.max(0,1-force*brakeForce*dt/pace):0;
   longitudinal*=remaining;lateral*=remaining;
  }else if(brake){
   longitudinal=longitudinal>0?scrub(longitudinal,tune.serviceBrake*brakeForce*dt):
    car.engine&&rebound===0?Math.max(-tune.reverseLimit,longitudinal-tune.reverseAcceleration*tire.traction*(mechanical?.torque??1)*transmissionTorque*dt):scrub(longitudinal,tune.coastDrag*dt);
  }else if(gas){
   const limit=boost?boostLimit:tune.forwardLimit;
   if(longitudinal<0)longitudinal=scrub(longitudinal,tune.serviceBrake*brakeForce*dt);
   else if(longitudinal<limit){
    const sputter=mechanical?.sputter ? .86+.14*Math.cos((car.wheelPhase||0)*.9) : 1;
    const torque=tune.acceleration*tire.traction*(mechanical?.torque??1)*transmissionTorque*sputter*(boost?tune.boostTorque*(1-.14*car.rearWheelSlip):1);
    longitudinal=Math.min(limit,longitudinal+torque*(1-tune.torqueRolloff*longitudinal/limit)*dt);
   }
  }else longitudinal=scrub(longitudinal,(tune.coastDrag+Math.abs(longitudinal)*tune.speedDrag)*(1+(powertrain?.engineBrake||0))*tire.drag*dt);
  if(!boost&&longitudinal>tune.forwardLimit)
   longitudinal=Math.max(tune.forwardLimit,longitudinal-tune.boostReleaseDrag*dt);

  const countersteer=steer*lateral>tune.countersteerThreshold;
  const corner=fade(pace,tune.breakawaySpeed,tune.fullSlipSpeed)
   *fade(Math.abs(rollingYaw)*pace,tune.cornerLoadStart,tune.cornerLoadFull);
  const loss=stop||car.burnout?0:hand?slideGate:
   countersteer?0:Math.max(corner,.72*powerSlide*car.rearWheelSlip);
  car.tractionLoss=approach(car.tractionLoss,loss,
   loss>car.tractionLoss?tune.gripBreakRate:tune.gripRecoverRate,dt);
  const traction=hand?tune.handbrakeGrip:tune.breakawayGrip;
  const grip=tune.grip+(traction-tune.grip)*car.tractionLoss;
  car.lateralGrip=(car.burnout?tune.slideYawResponse:countersteer&&!hand||stop?tune.countersteerGrip:grip)
   *tire.grip*(mechanical?.grip??1);
  // Let the rear step out while the front wheels lead the turn.
  const sideSpeed=car.burnout?-car.yawRate*tune.wheelbase*.5:0;
  lateral=approach(lateral,sideSpeed,car.lateralGrip,dt);
  if(!gas&&!brake&&Math.hypot(longitudinal,lateral)<tune.minimumSpeed)longitudinal=lateral=0;
  velocity(longitudinal,lateral);
  car.drifting=pace>45&&Math.abs(car.slipAngle)>.12&&car.tractionLoss>.16;

  car.wheelPhase=(car.wheelPhase||0)+Math.abs(longitudinal)*dt*.085;
  const dx=car.driveVelocityX*dt,dy=car.driveVelocityY*dt;
  if(!dx&&!dy)return;
  const collision=collides(car.x+dx,car.y+dy,car.angle,true);
  if(!collision){car.x+=dx;car.y+=dy;return;}
  // Use the physical heading for both candidate poses. A glancing blow
  // retains its clear tangent instead of rebounding into another solid.
  const clearX=dx!==0&&!collides(car.x+dx,car.y,car.angle);
  const clearY=dy!==0&&!collides(car.x,car.y+dy,car.angle);
  const slideX=clearX&&(!clearY||Math.abs(dx)>=Math.abs(dy));
  const slideY=clearY&&!slideX;
  if(slideX)car.x+=dx;
  if(slideY)car.y+=dy;
  const impact=Math.hypot(slideX?0:dx,slideY?0:dy)/dt;
  const bounce=v=>clamp(-v*tune.wallRestitution,-tune.wallReboundLimit,tune.wallReboundLimit);
  const outX=slideX?car.driveVelocityX*.79:bounce(car.driveVelocityX);
  const outY=slideY?car.driveVelocityY*.79:bounce(car.driveVelocityY);
  velocity(outX*nextCos+outY*nextSin,-outX*nextSin+outY*nextCos);
  car.yawRate*=.25;
  if(impact>3&&rebound===0)rebound=tune.wallLockout;
  if(impact>=tune.wallFeedbackMinimum&&feedbackCooldown===0){
   const mass=1.25;
   feedback(impact,{x:collision.point?.x??car.x+dx,y:collision.point?.y??car.y+dy,
    closing:impact,impulse:impact*mass*(1+tune.wallRestitution),relative:{x:dx/dt,y:dy/dt},
    normal:collision.normal||{x:slideX?0:-Math.sign(dx),y:slideY?0:-Math.sign(dy)},
    a:car.id,b:collision.id||'static-world',static:true});
   feedbackCooldown=tune.wallFeedbackGap;
  }
 }
 function step(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  remainder+=Math.min(dt,tune.maxFrameSeconds);
  const count=Math.floor((remainder+1e-10)/h);
  remainder=Math.max(0,remainder-count*h);
  const x=car.x,y=car.y;
  for(let i=0;i<count;i++)substep(h);
  if(car.x!==x||car.y!==y)persist();
 }
 reset();
 return {step,reset};
}
function valid(v){return !!v&&v.id==='precinct-unit-9'&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.angle)&&v.x>=-3100&&v.x<=9656&&v.y>=0&&v.y<=4680;}
function restored(v){return {...(valid(v)?{x:v.x,y:v.y,angle:v.angle}:SPAWN),id:'precinct-unit-9',map:'harbor-main',...UNIT_BODY,cosmetics:cosmetics(v?.cosmetics),speed:0,engine:false,lightMode:['off','red','blue','alternating'].includes(v?.lightMode)?v.lightMode:'off'};}
H.connectedCruiser={body:UNIT_BODY,trafficHandling:handlingProfiles?.traffic,install({campus,modal,blocked,actors,clearInput,roadContact,trackCollision,recordDriveContact,surfaceAt,tireSurfaceAt,districtName}){
 let owner=null,car=null,update=null,driving=false,lastSave=0,collisions=0,saveError=false,lastContact=null;
 let staticContact=null,service=null,confirmService=null,lastImpact=null;
 const serviceBay={x:1778,y:1324,w:285,h:136};
 const V=window.ROOKIE_CRUISER_VISUAL;let visual=V?.create(),lightHeld=false;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const artOptions={worldGround:true,candidate:new URLSearchParams(location.search).get('cruiserCandidate')==='1',legacy:new URLSearchParams(location.search).get('cruiserLegacy')==='1'};
 const input={up:false,down:false,left:false,right:false,performance:false,handbrake:false,burnoutRequest:false},proxy={__carSpace:false};
 const heldKeys=new Map(),heldPointers=new Map();
 function syncControl(action){
  const held=[...heldKeys.values(),...heldPointers.values()].includes(action);
  if(action==='performance'&&held&&!input.performance&&input.handbrake&&car?.engine&&
     !input.down&&!proxy.__carSpace&&Math.hypot(car.driveVelocityX||0,car.driveVelocityY||0)<handlingProfiles[car.id].burnoutLimit)
   input.burnoutRequest=true;
  if(action==='brake')proxy.__carSpace=held;else input[action]=held;
  if(!input.handbrake||input.down||proxy.__carSpace)input.burnoutRequest=false;
  controls.querySelector('[data-car="'+action+'"]')?.classList.toggle('held',held);
 }
 const image=new Image();let loading=false;
 const controls=document.createElement('div');controls.id='connectedDriveControls';controls.hidden=true;
 controls.setAttribute('role','group');
 controls.setAttribute('aria-label','Driving controls');
 controls.innerHTML=`
  <div class="drive-wordmark" aria-label="ROOKIE Harbor City"><strong>ROOKIE</strong><span>HARBOR CITY</span></div>
  <div class="drive-shell" aria-hidden="true"><span></span></div>
  <button class="drive-siren" type="button" aria-label="Siren off. Activate wail" aria-pressed="false">Siren</button>
  <div class="drive-condition" hidden></div>
  <button class="drive-service" type="button" hidden></button>
  <button class="drive-garage" type="button" hidden>Garage</button>
  <output aria-live="off">
   <span class="drive-keyboard"></span>
   <span class="drive-speed"><span><strong>0</strong> <small>MPH</small></span><small class="drive-gear" aria-label="Gear">N</small><small class="drive-rpm" aria-label="Engine RPM">0 RPM</small></span>
  </output>
  <div class="drive-secondary">
   <div class="drive-utility" role="group" aria-label="Vehicle functions">
    <button id="connectedCruiserLight" type="button">
     <span>Lights</span><small>Off</small>
    </button>
    <button type="button" class="drive-flash" aria-label="Flash" aria-pressed="false">Flash</button>
    <button type="button" data-car="brake" aria-label="Hold to stop">Stop</button>
    <button type="button" class="drive-exit" aria-label="Exit">Exit</button>
   </div>
   <div class="drive-performance" role="group" aria-label="Performance controls">
    <button type="button" data-car="handbrake" aria-label="Hold the handbrake">Handbrake</button>
    <button type="button" data-car="performance" aria-label="Hold for full acceleration"><span class="drive-touch-label">Boost</span><span class="drive-keyboard-label">Accelerator</span></button>
   </div>
  </div>
  <div class="drive-primary">
   <div class="drive-steering" role="group" aria-label="Steering">
    <button type="button" data-car="left" aria-label="Hold to steer left">‹</button>
    <button type="button" data-car="right" aria-label="Hold to steer right">›</button>
   </div>
   <div class="drive-pedals" role="group" aria-label="Pedals">
    <button type="button" data-car="down" aria-label="Hold to brake, then reverse"><span>Brake<small>Reverse</small></span></button>
    <button type="button" data-car="up" aria-label="Hold to accelerate">Gas</button>
   </div>
  </div>`;
 const serviceButton=controls.querySelector('.drive-service'),conditionBadge=controls.querySelector('.drive-condition');
 const garageButton=controls.querySelector('.drive-garage');
 const garage=document.createElement('dialog');garage.id='unit9Garage';
 garage.setAttribute('aria-labelledby','unit9GarageTitle');
 const fields={package:'Vehicle package',trim:'Livery trim',wheels:'Wheels',lightPattern:'Light pattern',siren:'Preferred siren',badge:'Hood markings'};
 garage.innerHTML=`<form><header><h2 id="unit9GarageTitle">Precinct 9 Garage</h2><p>Unit 9</p></header>
  <output class="garage-condition"></output><div class="garage-options">
  ${Object.entries(garageOptions).map(([name,choices])=>`<label>${fields[name]}<select name="${name}">${choices.map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}</select></label>`).join('')}
  </div><div class="garage-actions"><button type="button" data-garage-close>Cancel</button><button type="submit">Apply setup</button></div></form>`;
 modal.appendChild(garage);
 const garageForm=garage.querySelector('form');
 const lightButton=controls.querySelector('#connectedCruiserLight');
 const lightLabel=lightButton.querySelector('small');
 const keyboardLabel=controls.querySelector('.drive-keyboard');
 const speedLabel=controls.querySelector('.drive-speed strong');
 const gearLabel=controls.querySelector('.drive-gear');
 const rpmLabel=controls.querySelector('.drive-rpm'),sirenButton=controls.querySelector('.drive-siren');
 const sirenModes=['off','wail','yelp'];let siren='off',sirenHeld=false;
 function setSiren(mode){
  siren=mode;
  sirenButton.dataset.mode=mode;
  sirenButton.textContent=mode==='off'?'Siren':mode==='wail'?'Wail':'Yelp';
  const next=nextSiren(mode);
  sirenButton.setAttribute('aria-label','Siren '+mode+'. Switch to '+next);
  sirenButton.setAttribute('aria-pressed',String(mode!=='off'));
 }
 function nextSiren(mode){
  const order=car?.cosmetics?.siren==='yelp'?['off','yelp','wail']:sirenModes;
  return order[(order.indexOf(mode)+1)%order.length];
 }
 function cycleSiren(){setSiren(nextSiren(siren));}
 const flashButton=controls.querySelector('.drive-flash');
 const cockpitLayout=matchMedia('(max-width: 760px), (pointer: coarse) and (max-height: 550px), (min-width: 761px) and (pointer: fine)');
 function showLightMode(){
  const mode=car?.lightMode||'off';
  lightLabel.textContent=mode==='alternating'?'Flash':mode;
  lightButton.dataset.mode=mode;
  lightButton.setAttribute('aria-label','Lights. Current mode: '+mode);
  lightButton.setAttribute('aria-pressed',String(mode==='red'||mode==='blue'));
  flashButton.setAttribute('aria-pressed',String(mode==='alternating'));
 }
 function updateReadout(){
  const speed=String(Math.round(Math.hypot(car.driveVelocityX||0,car.driveVelocityY||0)*.22));
  const p=car.powertrain;
  const gear=p?.gear===-1?'R':p?.gear>0?String(p.gear):'N';
  const rpm=p?.rpm||0;
  const rpmText=(rpm>=1000?(rpm/1000).toFixed(1)+'k':String(Math.round(rpm/50)*50))+' RPM';
  if(speedLabel.textContent!==speed)speedLabel.textContent=speed;
  if(gearLabel.textContent!==gear)gearLabel.textContent=gear;
  if(rpmLabel.textContent!==rpmText)rpmLabel.textContent=rpmText;
  const boost=car.burnout||(input.performance&&!input.down&&!proxy.__carSpace&&car.engine);
  if((controls.dataset.boost==='on')!==boost)controls.dataset.boost=boost?'on':'off';
  const hint=speed+' mph · '+gear+' · '+rpmText+' · J: siren · E: exit'+(saveError?' · Save unavailable':'');
  if(keyboardLabel.textContent!==hint)keyboardLabel.textContent=hint;
 }
 modal.appendChild(controls);
 const style=document.createElement('style');style.textContent=`
 #connectedDriveControls {
  position:absolute;
  bottom:22px;
  left:max(20px,calc(50% - 270px));
  right:max(20px,calc(50% - 270px));
  z-index:18;
  display:grid;
  grid-template-columns:repeat(10,minmax(0,1fr));
  gap:6px;
  color:#fff0c5;
  font:700 13px system-ui;
  pointer-events:none;
 }
 #connectedDriveControls[hidden]{display:none}
 #connectedDriveControls :is(.drive-secondary,.drive-primary,.drive-utility,.drive-steering,.drive-pedals,.drive-performance){display:contents}
 #connectedDriveControls button {
  min-width:44px;
  min-height:44px;
  padding:4px;
  border:2px solid #d9bc77;
  border-radius:14px;
  background:#193c50ed;
  color:inherit;
  font:inherit;
  text-align:center;
  touch-action:none;
  pointer-events:auto;
  user-select:none;
  -webkit-tap-highlight-color:transparent;
 }
 #connectedDriveControls button.held {background:#b58b35;color:#102238}
 #connectedDriveControls button:focus-visible {outline:2px solid #e6f3ff;outline-offset:-4px}
 #connectedDriveControls output {grid-area:1/1/2/9;align-self:center;text-align:center;text-shadow:0 1px 3px #051220}
 #connectedDriveControls :is(.drive-speed,.drive-touch-label,.drive-flash,.drive-exit) {display:none}
 #connectedCruiserLight {grid-area:1/9/2/11}
 #connectedCruiserLight small {font:inherit;text-transform:uppercase}
 #connectedCruiserLight small::before {content:": "}
 #connectedDriveControls [data-car="left"] {grid-area:2/1/3/3}
 #connectedDriveControls [data-car="right"] {grid-area:2/3/3/5}
 #connectedDriveControls [data-car="brake"] {grid-area:2/5/3/7}
 #connectedDriveControls [data-car="down"] {grid-area:2/7/3/9}
 #connectedDriveControls [data-car="up"] {grid-area:2/9/3/11}
 #connectedDriveControls [data-car="performance"] {grid-area:3/1/4/6}
 #connectedDriveControls [data-car="handbrake"] {grid-area:3/6/4/11}
 #connectedDriveControls .drive-primary button {min-height:66px}
 #connectedDriveControls .drive-steering button {font-size:24px}
 #connectedDriveControls [data-car="down"] small {display:block;margin-top:3px}
 body.v116-play-mode #v115Campus.connected-cruiser-driving :is(#v115CampusPad,#v125CampusSprint) {display:none!important}
 body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract {top:auto!important;bottom:211px!important;right:16px!important;transform:none!important;z-index:30!important}
 @media (max-width:760px), (pointer:coarse) and (max-height:550px), (min-width:761px) and (pointer:fine) {
  #v115Campus.connected-cruiser-driving {
   --drive-edge-left:max(10px,env(safe-area-inset-left,0px));
   --drive-edge-right:max(10px,env(safe-area-inset-right,0px));
   --drive-bottom:calc(10px + env(safe-area-inset-bottom,0px));
   --drive-pedal-height:clamp(64px,10vh,88px);
   --drive-gold:#d3b572;
   --drive-glass:#152333f2;
   --drive-stroke:#9fb7ce62;
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract:not(.connected-pursuit-action) {display:none!important}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract.connected-pursuit-action {
   left:var(--drive-edge-left)!important;right:auto!important;
   bottom:calc(var(--drive-bottom) + var(--cockpit-height,var(--drive-pedal-height)) + 20px)!important;
   width:auto;min-width:78px;height:48px;min-height:48px!important;border-radius:13px;
  }
  #connectedDriveControls {
   left:var(--drive-edge-left);
   right:var(--drive-edge-right);
   bottom:var(--drive-bottom);
   isolation:isolate;
   display:flex;
   flex-direction:column;
   gap:8px;
   color:#f5f8ff;
  }
  #connectedDriveControls::before {
   content:"";
   position:absolute;
   inset:-26px calc(-1 * var(--drive-edge-right)) calc(-1 * var(--drive-bottom)) calc(-1 * var(--drive-edge-left));
   z-index:-1;
   background:linear-gradient(180deg,transparent,#0a131dcf 32%,#0a131dec 100%);
  }
  #connectedDriveControls button {
   border:1px solid var(--drive-stroke);
   border-radius:14px;
   background:linear-gradient(145deg,#243648f2,var(--drive-glass));
   box-shadow:inset 0 1px #ffffff1a,0 2px 8px #040d1a50;
   font-size:12px;
   font-weight:750;
  }
  #connectedDriveControls :is(.drive-keyboard,.drive-keyboard-label,#connectedCruiserLight small) {display:none}
  #connectedDriveControls :is(.drive-touch-label,.drive-flash,.drive-exit) {display:inline-block}
  #connectedDriveControls output {display:flex;width:100%;align-items:center;gap:8px;text-shadow:none}
  #connectedDriveControls output::before,
  #connectedDriveControls output::after {content:"";height:1px;flex:1;background:linear-gradient(90deg,transparent,var(--drive-gold))}
  #connectedDriveControls output::after {transform:scaleX(-1)}
  #connectedDriveControls .drive-speed {display:flex;align-items:center;gap:4px}
  #connectedDriveControls .drive-speed > span,
  #connectedDriveControls .drive-gear {box-sizing:border-box;border:1px solid var(--drive-gold);border-radius:999px;background:#132131;color:#f6f9ff}
  #connectedDriveControls .drive-speed > span {min-width:78px;padding:3px 10px;font-variant-numeric:tabular-nums}
  #connectedDriveControls .drive-speed strong {font-size:23px;line-height:1}
  #connectedDriveControls .drive-speed small {font-size:10px}
  #connectedDriveControls .drive-gear {min-width:26px;padding:5px 6px;font-size:11px;font-weight:800}
  #connectedDriveControls .drive-secondary {display:flex;gap:6px;justify-content:space-between}
  #connectedDriveControls .drive-utility {
   display:grid;
   grid-template-columns:repeat(4,minmax(44px,1fr));
   flex:1;
   border-radius:13px;
   background:var(--drive-glass);
   box-shadow:inset 0 0 0 1px var(--drive-stroke);
  }
  #connectedDriveControls .drive-utility button {
   grid-area:auto;
   border:0;
   border-radius:0;
   box-shadow:none;
   background:transparent;
   text-align:center;
   min-height:47px;
   font-size:11px;
  }
  #connectedDriveControls .drive-utility button + button {border-inline-start:1px solid #9fb7ce44}
  #connectedDriveControls .drive-utility button:first-child {border-radius:13px 0 0 13px}
  #connectedDriveControls .drive-utility button:last-child {border-radius:0 13px 13px 0}
  #connectedDriveControls .drive-utility button::before {
   display:block;
   font-size:16px;
   font-weight:500;
   line-height:1;
   margin-bottom:3px;
  }
  #connectedCruiserLight::before {content:"☼"}
  #connectedDriveControls .drive-flash::before {content:"✦"}
  #connectedDriveControls [data-car="brake"]::before {content:"□"}
  #connectedDriveControls .drive-exit::before {content:"↪"}
  #connectedDriveControls [aria-pressed="true"] {color:#b8dfff;background:#285078}
  #connectedDriveControls .drive-performance {display:flex;gap:4px}
  #connectedDriveControls .drive-performance button {min-height:47px;padding-inline:5px;font-size:11px}
  #connectedDriveControls [data-car="handbrake"] {min-width:66px;order:0}
  #connectedDriveControls [data-car="performance"] {order:1}
  #connectedDriveControls .drive-primary {display:grid;grid-template-columns:1fr 1fr;gap:12px}
  #connectedDriveControls :is(.drive-steering,.drive-pedals) {display:grid;grid-template-columns:1fr 1fr;gap:5px}
  #connectedDriveControls .drive-primary button {grid-area:auto;min-height:var(--drive-pedal-height);border-radius:18px}
  #connectedDriveControls .drive-steering {
   border-radius:19px;
   background:#172737aa;
   box-shadow:0 2px 7px #040c1644;
  }
  #connectedDriveControls .drive-steering button {font-size:43px;font-weight:350;line-height:1}
  #connectedDriveControls [data-car="down"] {
   background:linear-gradient(145deg,#593c54,#341f34);
   border-color:#c88daeb3;
   color:#fff2fa;
   font-size:clamp(13px,4vw,17px);
   text-transform:uppercase;
  }
  #connectedDriveControls [data-car="down"] small {color:#f4bbdf;font-size:9px;letter-spacing:.025em}
  #connectedDriveControls [data-car="up"] {
   background:linear-gradient(145deg,#b6ffda,#71e7b7);
   border-color:#d7ffec;
   color:#102d24;
   font-size:clamp(17px,5vw,23px);
   font-weight:850;
   text-transform:uppercase;
  }
  #connectedDriveControls button.held,
  #connectedDriveControls .drive-exit:active {background:#cde4fc;color:#142536;box-shadow:inset 0 0 0 2px #162f4840}
  #connectedDriveControls [data-car="down"].held small {color:#402339}
  #v115Campus.connected-cruiser-driving #v116Dialogue {bottom:calc(var(--drive-bottom) + var(--drive-pedal-height) + 102px);z-index:19}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready :is(.v116-identity,.v116-minimap) {
   border-color:#d3b572b5;
   background:#142436ee;
   box-shadow:inset 0 1px #fff2bf22,0 4px 12px #03142355;
  }
 }
 @media (orientation:landscape) and (max-height:550px) and (pointer:coarse) {
  #connectedDriveControls .drive-secondary {align-self:center;width:min(100%,410px)}
  #connectedDriveControls .drive-primary {grid-template-columns:repeat(2,minmax(0,170px));justify-content:space-between}
 }
 #connectedDriveControls .drive-wordmark {display:none}
 @media (orientation:portrait) and (max-width:760px), (min-width:761px) and (pointer:fine) {
  #v115Campus.connected-cruiser-driving {
   --cockpit-top:env(safe-area-inset-top,0px);
   --cockpit-header-x:max(8px,env(safe-area-inset-left,0px));
   --cockpit-width:clamp(176px,49vw,225px);
   --cockpit-height:clamp(214px,54vw,270px);
   --cockpit-silver:#a4c3dd;
  }
  #connectedDriveControls {display:block;top:0}
  #connectedDriveControls::before {content:none}
  #connectedDriveControls .drive-wordmark {
   position:absolute;top:calc(var(--cockpit-top) + 6px);left:0;display:grid;justify-items:center;
   color:#fff;font:950 clamp(24px,8vw,44px)/.83 system-ui,sans-serif;letter-spacing:-.065em;
   transform:rotate(-3deg);filter:drop-shadow(0 2px 2px #000);
  }
  #connectedDriveControls .drive-wordmark strong {-webkit-text-stroke:1px #121923;paint-order:stroke fill;text-shadow:0 2px #121923,2px 2px #121923,-2px 2px #121923}
  #connectedDriveControls .drive-wordmark span {
   padding:2px 12px 3px;background:linear-gradient(#fff296,#e6a42e 55%,#a65a16);color:#17151f;
   font:900 clamp(8px,2.4vw,13px)/1 system-ui,sans-serif;letter-spacing:.07em;
   clip-path:polygon(0 0,100% 0,95% 52%,100% 100%,0 100%,5% 52%);
  }
  #connectedDriveControls .drive-secondary,
  #connectedDriveControls .drive-primary {display:contents}
  #connectedDriveControls .drive-utility {
   position:absolute;top:calc(var(--cockpit-top) + 112px);left:0;width:var(--cockpit-width);
   grid-template-columns:repeat(4,minmax(44px,1fr));border-radius:13px;
   background:linear-gradient(170deg,#314f70,#091526 53%,#102941);
   border:1px solid #cad7dc;box-sizing:content-box;
   box-shadow:0 2px 0 #211816,0 3px 9px #020b18bd,inset 0 0 0 2px #60799550;
  }
  #connectedDriveControls .drive-utility button {min-height:44px;font-size:10px;text-shadow:0 1px 2px #000}
  #connectedDriveControls .drive-utility button::before {
   display:grid;place-items:center;box-sizing:border-box;width:19px;height:19px;margin:0 auto 2px;
   border:1px solid var(--utility-edge);border-radius:6px;background:var(--utility-fill);
   color:#fff9ed;text-shadow:0 0 5px #fff9;box-shadow:inset 0 1px #fff8,0 0 7px var(--utility-fill);
   font-size:13px;font-weight:900;
  }
  #connectedCruiserLight {--utility-fill:#ce4a1d;--utility-edge:#ffbd59}
  #connectedDriveControls .drive-flash {--utility-fill:#3a4ed3;--utility-edge:#9caaff}
  #connectedDriveControls [data-car="brake"] {--utility-fill:#b31832;--utility-edge:#f68484}
  #connectedDriveControls .drive-exit {--utility-fill:#1d628c;--utility-edge:#80dfff}
  #connectedDriveControls [aria-pressed="true"] {box-shadow:inset 0 -2px #bdeaff;background:#28608c}
  #connectedDriveControls .drive-shell {
   --shell-shape:polygon(0% 88%,1% 76%,3% 69%,6% 65%,34% 65%,36% 62%,38% 54%,41% 48%,46% 43%,50% 42%,55% 43%,59% 48%,62% 54%,64% 57%,66% 53%,73% 12%,75% 5%,79% 1%,95% 1%,98% 5%,100% 12%,100% 84%,99% 92%,96% 98%,92% 100%,7% 100%,3% 97%);
   position:absolute;inset:auto 0 0;height:var(--cockpit-height);z-index:-1;
   filter:drop-shadow(0 5px 6px #020918ef);
  }
  #connectedDriveControls .drive-shell::before,
  #connectedDriveControls .drive-shell::after {
   content:"";position:absolute;inset:0;clip-path:var(--shell-shape);
   background:linear-gradient(173deg,#d2e5f6 0%,#7789a3 28%,#2d4763 46%,#c8daee 68%,#637389 83%,#16192a 95%,#ba8951);
  }
  #connectedDriveControls .drive-shell::after {
   inset:3px;
   background:radial-gradient(ellipse at 50% 65%,#0d2749,transparent 48%),
              linear-gradient(175deg,#354a64,#101c2b 45%,#101e30 78%,#253f59 93%,#0a1427);
  }
  #connectedDriveControls .drive-shell span {
   position:absolute;z-index:1;left:12%;right:9%;bottom:0;height:3px;
   background:linear-gradient(90deg,transparent,#ffb43d 14%,transparent 35%,#91cfff 47%,transparent 58%,#ffb43d 82%,transparent);
   filter:drop-shadow(0 0 4px #ffd88b);
  }
  #connectedDriveControls output {
   position:absolute;left:48%;bottom:calc(var(--cockpit-height) * .07);translate:-50% 0;
   display:block;width:20%;height:calc(var(--cockpit-height) * .52);max-width:126px;aspect-ratio:auto;
   border-radius:50% 50% 28% 28%;box-shadow:inset 0 1px 5px #8bcfff6e,inset 0 -2px 5px #000c;
   background:radial-gradient(ellipse at 50% 60%,#071426,#102a4b 68%,#122036 82%);
  }
  #connectedDriveControls output::before {
   position:absolute;inset:7% 7% 18%;height:auto;border-radius:50%;
   background:conic-gradient(from 225deg,#13aef7 0deg,#41c8ff 215deg,#ff4449 222deg 270deg,transparent 271deg);
   mask:radial-gradient(ellipse,transparent 62%,#000 64%,#000 71%,transparent 73%);
   filter:drop-shadow(0 0 3px #2bc2ff);
  }
  #connectedDriveControls output::after {
   position:absolute;inset:13% 13% 22%;height:auto;border-radius:50%;transform:none;
   background:repeating-conic-gradient(from 225deg,#9bcfec 0deg 1.5deg,transparent 1.5deg 22.5deg);
   mask:radial-gradient(ellipse,transparent 62%,#000 65% 69%,transparent 72%);
   clip-path:polygon(0 0,100% 0,100% 78%,76% 75%,50% 47%,24% 75%,0 78%);
  }
  #connectedDriveControls .drive-speed {
   position:absolute;z-index:1;inset:23% 5% 4%;display:flex;flex-direction:column;gap:1px;
   justify-content:center;font-family:system-ui,sans-serif;
  }
  #connectedDriveControls .drive-speed > span {display:grid;justify-content:center;min-width:0;padding:0;border:0;background:none}
  #connectedDriveControls .drive-speed strong {font-size:clamp(22px,7.3vw,39px);line-height:.9;font-weight:900;text-shadow:0 2px 8px #83cfff30}
  #connectedDriveControls .drive-speed small {font-size:clamp(8px,2.5vw,13px);line-height:1.1;font-weight:850}
  #connectedDriveControls .drive-gear {
   min-width:57%;padding:2px 5px;margin-top:4px;border-color:#95c9f5;
   background:linear-gradient(#315985,#132943 48%,#080f22);box-shadow:inset 0 0 3px #9bdfff7d;
  }
  #connectedDriveControls .drive-steering {
   position:absolute;left:2%;bottom:10px;width:36%;height:calc(var(--cockpit-height) * .30);display:flex;gap:5px;
   border-radius:19px;background:none;box-shadow:none;
  }
  #connectedDriveControls .drive-steering button {
   flex:1;min-height:44px;font-size:clamp(40px,14vw,70px);font-weight:850;line-height:.65;padding:0 0 6px;
   background:linear-gradient(162deg,#42698d 0%,#1d3d63 30%,#08172d 55%,#173250);
   border:1px solid #c4e1fa;box-shadow:inset 0 0 6px #8dd9ff99,0 0 7px #1a80ba5e;
   text-shadow:0 0 7px #a2dcff88;
  }
  #connectedDriveControls [data-car="left"] {border-radius:23px 7px 7px 20px}
  #connectedDriveControls [data-car="right"] {border-radius:7px 20px 20px 7px}
  #connectedDriveControls :is(.drive-performance,.drive-pedals) {display:contents}
  #connectedDriveControls :is(.drive-performance,.drive-pedals) button {
   --bevel-angle:-12deg;
   position:absolute;right:4%;display:flex;align-items:center;justify-content:center;gap:7px;
   min-width:0;min-height:44px;padding:0 5px;border-radius:12px;transform:skewX(var(--bevel-angle));
   border:1px solid var(--pedal-edge);background:var(--pedal-fill);box-shadow:inset 0 0 6px var(--pedal-glow),0 0 6px var(--pedal-glow);
   color:#fff;font-size:clamp(9px,2.7vw,16px);font-weight:900;font-style:italic;text-transform:uppercase;
   text-shadow:0 1px 3px #071123;
  }
  #connectedDriveControls :is(.drive-performance,.drive-pedals) button::before {
   content:var(--pedal-symbol);font-size:1.35em;font-weight:950;font-style:normal;color:var(--pedal-edge);
  }
  #connectedDriveControls [data-car="performance"] {
   --pedal-edge:#94e6ff;--pedal-fill:linear-gradient(#146da6,#0b2850 46%,#112e56);--pedal-glow:#2e9cf495;--pedal-symbol:"ϟ";
   top:auto;bottom:calc(var(--cockpit-height) - 49px);width:24%;height:44px;
  }
  #connectedDriveControls [data-car="handbrake"] {
   --pedal-edge:#ffe5a2;--pedal-fill:linear-gradient(#5b412a,#201923 47%,#382414);--pedal-glow:#f1a83085;--pedal-symbol:"Ⓟ";
   bottom:calc(var(--cockpit-height) - 97px);width:28%;height:44px;
  }
  #connectedDriveControls [data-car="down"] {
   --pedal-edge:#ff9fb4;--pedal-fill:linear-gradient(#8f1a43,#420e26 52%,#6b1735);--pedal-glow:#f4497180;--pedal-symbol:"⊡";
   bottom:calc(var(--cockpit-height) - 145px);width:31%;height:44px;line-height:1;
  }
  #connectedDriveControls [data-car="down"] small {margin:0;color:#ffd8e4;font-size:8px}
  #connectedDriveControls [data-car="up"] {
   --pedal-edge:#c8ffe0;--pedal-fill:linear-gradient(#47d880,#087539 45%,#0d8e42);--pedal-glow:#7eff9cb0;--pedal-symbol:"▦";
   bottom:10px;width:36%;height:calc(var(--cockpit-height) - 159px);
   border-radius:18px;font-size:clamp(20px,6vw,31px);
  }
  #connectedDriveControls :is(.drive-steering,.drive-performance,.drive-pedals) button.held {
   background:linear-gradient(#dcf0ff,#81bada);color:#0a1b29;text-shadow:none;box-shadow:inset 0 0 12px #051f3e70;
  }
  #connectedDriveControls [data-car="down"].held small {color:#381e31}
  #v115Campus.connected-cruiser-driving #v116Dialogue {bottom:calc(var(--drive-bottom) + var(--cockpit-height) + 16px)}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-identity {
   top:calc(var(--cockpit-top) + 51px)!important;left:var(--cockpit-header-x)!important;
   width:calc(var(--cockpit-width) - 14px);height:55px;gap:6px;padding:4px 5px;
   border-radius:14px;background:linear-gradient(160deg,#1e3f62,#071526 57%,#132b44);
   border:1px solid #c4d4e1;box-shadow:inset 0 0 6px #96c6f269,0 3px 7px #051325c0;
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-identity img {width:42px;height:42px}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-identity small {
   align-self:start;padding:2px 5px;margin:2px 0 0;border-radius:4px;font-size:9px;font-weight:900;
   color:#1c1620;background:linear-gradient(#ffeb89,#e9b841);
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-minimap {
   top:calc(var(--cockpit-top) + 21px)!important;width:clamp(110px,30vw,162px);padding:3px;
   border:1px solid #d1dbe5;border-radius:17px;background:#0c2037;box-shadow:0 3px 8px #06132ac9,inset 0 0 0 2px #7897b87d;
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-minimap canvas {height:clamp(51px,14vw,75px)}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready #v125HudMenu {top:calc(var(--cockpit-top) + 107px);left:auto;right:var(--drive-edge-right)}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-actions {top:calc(var(--cockpit-top) + 156px)}

 #v115Campus.connected-cruiser-driving #hcPursuit {
   top:calc(var(--cockpit-top) + 107px);left:auto;right:calc(var(--drive-edge-right) + 71px);
 }
 @media (max-width:365px) {
   #v115Campus.connected-cruiser-driving #hcPursuit {top:calc(var(--cockpit-top) + 154px);right:var(--drive-edge-right)}
 }
   #connectedDriveControls .drive-pedals button[data-car="up"] {
   font-size:clamp(21px,6.2vw,36px);gap:10px;letter-spacing:.025em;
  }
  #connectedDriveControls .drive-pedals button[data-car="up"]::before {
   content:"⠿";display:grid;place-items:center;
   width:.68em;height:1.04em;padding-bottom:.06em;border:2px solid currentColor;border-radius:5px;
   font:800 1em/1 system-ui,sans-serif;
  }
  #connectedDriveControls .drive-steering button {font-size:0}
  #connectedDriveControls .drive-steering button::before {
   content:"";display:inline-block;width:19px;height:19px;border:solid #f5fbff;
   border-width:0 6px 6px 0;border-radius:3px;transform:rotate(-45deg);
   filter:drop-shadow(0 0 4px #72caffcc);
  }
  #connectedDriveControls .drive-steering [data-car="left"]::before {transform:rotate(135deg)}
  #connectedDriveControls .drive-steering button.held::before {border-color:#132943}
  #connectedDriveControls output::before {inset:7% 4% auto;aspect-ratio:1}
  #connectedDriveControls output::after {inset:13% 10% auto;aspect-ratio:1}
  #connectedDriveControls .drive-speed {inset:23% 5% 6%}

 }
 #connectedDriveControls .drive-condition,#connectedDriveControls .drive-service{
  position:fixed;left:max(12px,env(safe-area-inset-left));z-index:8;padding:8px 12px;
  color:#fff0cd;background:#102739e8;border:1px solid #aa8b54;border-radius:10px;font:700 13px system-ui,sans-serif;
 }
 body.rookie-main-city #v115Campus>#carModal{z-index:201;touch-action:auto}
 #connectedDriveControls .drive-rpm{font:700 9px system-ui,sans-serif;white-space:nowrap;color:#a7d9fb;font-variant-numeric:tabular-nums}
 #connectedDriveControls .drive-siren{
  position:fixed;left:max(12px,env(safe-area-inset-left));top:34%;z-index:8;pointer-events:auto;
  min-width:62px;min-height:44px;padding:7px 11px;border:1px solid #8cb7d1;border-radius:10px;
  color:#e2f5ff;background:#142e45e8;font:800 12px system-ui,sans-serif;cursor:pointer;
 }
 #connectedDriveControls .drive-siren[aria-pressed=true]{background:#244a77;border-color:#9edaff}
 #connectedDriveControls .drive-condition{top:43%;pointer-events:none}
 #connectedDriveControls .drive-service{top:49%;min-height:43px;pointer-events:auto;cursor:pointer}
 #connectedDriveControls .drive-garage{
  position:fixed;top:49%;right:max(12px,env(safe-area-inset-right));z-index:8;min-height:44px;
  padding:8px 13px;color:#fff1ce;background:#162f43;border:1px solid #b69355;
  border-radius:10px;pointer-events:auto;cursor:pointer;font:800 13px system-ui;
 }
 #connectedDriveControls[data-boost=on] [data-car=performance]{outline:2px solid #83dafa;outline-offset:-4px}
 #connectedDriveControls :is(.drive-condition,.drive-service,.drive-garage)[hidden]{display:none!important}
 /* The wide cockpit shares the portrait materials and controls, with a
    bounded dashboard at bottom center and utility controls at the edges. */
 @media (min-width:761px) and (pointer:fine) {
  #v115Campus.connected-cruiser-driving {
   --drive-edge-left:max(16px,env(safe-area-inset-left,0px));
   --drive-edge-right:max(16px,env(safe-area-inset-right,0px));
   --drive-bottom:max(14px,env(safe-area-inset-bottom,0px));
   --cockpit-width:216px;
   --cockpit-height:clamp(215px,32vh,254px);
   --cockpit-header-x:var(--drive-edge-left);
  }
  #connectedDriveControls {
   --desktop-deck:min(594px,calc(100% - 24px));
   --desktop-side:calc((100% - var(--desktop-deck)) / 2);
  }
  #connectedDriveControls .drive-wordmark {top:calc(var(--cockpit-top) + 13px);font-size:35px}
  #connectedDriveControls .drive-wordmark span {font-size:10px}
  #connectedDriveControls .drive-utility {top:calc(var(--cockpit-top) + 120px);width:216px}
  #connectedDriveControls .drive-utility button {font-size:11px;min-height:47px}
  #connectedDriveControls .drive-shell {left:var(--desktop-side);right:var(--desktop-side)}
  #connectedDriveControls output {
   left:calc(var(--desktop-side) + var(--desktop-deck) * .48);
   width:calc(var(--desktop-deck) * .20);max-width:none;
  }
  #connectedDriveControls .drive-speed strong {font-size:34px}
  #connectedDriveControls .drive-speed small {font-size:11px}
  #connectedDriveControls .drive-rpm {font-size:9px}
  #connectedDriveControls .drive-steering {
   left:calc(var(--desktop-side) + var(--desktop-deck) * .02);
   width:calc(var(--desktop-deck) * .36);gap:7px;
  }
  #connectedDriveControls :is(.drive-performance,.drive-pedals) button {
   right:calc(var(--desktop-side) + var(--desktop-deck) * .04);font-size:14px;
  }
  #connectedDriveControls button[data-car="performance"] {width:calc(var(--desktop-deck) * .24)}
  #connectedDriveControls button[data-car="handbrake"] {width:calc(var(--desktop-deck) * .28)}
  #connectedDriveControls button[data-car="down"] {width:calc(var(--desktop-deck) * .31)}
  #connectedDriveControls .drive-pedals button[data-car="up"] {width:calc(var(--desktop-deck) * .36);font-size:27px}
  #connectedDriveControls button {cursor:pointer}
  #connectedDriveControls button:hover:not(.held):not(:disabled) {filter:brightness(1.12)}
  #connectedDriveControls .drive-siren {
   position:absolute;top:calc(var(--cockpit-top) + 120px);left:228px;min-height:47px;
   border-color:#98b2ca;border-radius:12px;
   background:linear-gradient(165deg,#315472,#112741 54%,#0c192e);
   box-shadow:inset 0 1px #cce5ff40,0 3px 8px #101426aa;
  }
  #connectedDriveControls .drive-siren[aria-pressed=true] {background:#244a77;border-color:#9edaff}
  #connectedDriveControls .drive-condition {position:absolute;top:calc(var(--cockpit-top) + 179px);left:0}
  #connectedDriveControls .drive-service {position:absolute;top:calc(var(--cockpit-top) + 224px);left:0}
  #connectedDriveControls .drive-garage {position:absolute;top:calc(var(--cockpit-top) + 179px);right:0}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-identity {
   top:calc(var(--cockpit-top) + 58px)!important;width:204px;
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-minimap {
   top:calc(var(--cockpit-top) + 12px)!important;right:var(--drive-edge-right)!important;width:154px;
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-minimap canvas {height:70px}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready #v125HudMenu {
   top:calc(var(--cockpit-top) + 111px);
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-actions {
   left:auto!important;right:var(--drive-edge-right)!important;top:calc(var(--cockpit-top) + 161px);
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready :is(#v125HudSettings,#v125HudExit) {left:auto;right:calc(var(--drive-edge-right) + 7px)}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready.v125-menu-open #v125HudSettings {top:calc(var(--cockpit-top) + 364px)}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready.v125-menu-open #v125HudExit {top:calc(var(--cockpit-top) + 408px)}
  #v115Campus.connected-cruiser-driving #hcPursuit {
   top:calc(var(--cockpit-top) + 111px);right:calc(var(--drive-edge-right) + 84px);
  }
  #v115Campus.connected-cruiser-driving #hcPursuit button {
   min-height:44px;border:1px solid #9fb8d1;border-radius:12px;
   color:#f1f7ff;background:linear-gradient(153deg,#315775,#0a2038);box-shadow:0 3px 8px #041224b0;
  }
  @media (max-height:540px) {
   body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-actions {
    width:clamp(200px,35vw,335px);flex-direction:row;flex-wrap:wrap;
   }
   body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready .v116-actions button {width:calc(50% - 3px)!important}
   body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready.v125-menu-open #v125HudSettings {top:calc(var(--cockpit-top) + 266px)}
   body.v116-play-mode #v115Campus.connected-cruiser-driving #v116MarinaHUD.v125-ready.v125-menu-open #v125HudExit {top:calc(var(--cockpit-top) + 266px);right:calc(var(--drive-edge-right) + 124px)}
  }
 }
 #unit9Garage{
  width:min(440px,calc(100% - 24px));max-height:calc(100% - 24px);box-sizing:border-box;overflow:auto;margin:auto;
  background:#11283b;color:#f6ebd1;border:1px solid #ad8d58;border-radius:18px;padding:18px;
  font:600 14px/1.35 system-ui;box-shadow:0 18px 55px #010a14bd;touch-action:pan-y;
 }
 #unit9Garage::backdrop{background:#031020b3}
 #unit9Garage h2,#unit9Garage p{margin:0}
 #unit9Garage p{font-size:12px;color:#bbd4e4}
 #unit9Garage .garage-condition{display:block;margin:12px 0;padding:9px;border-radius:8px;background:#203d54}
 #unit9Garage .garage-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 #unit9Garage label{min-width:0}
 #unit9Garage select,#unit9Garage button{min-height:44px;box-sizing:border-box;border:1px solid #7391a3;border-radius:8px;background:#203f56;color:#fff4df;font:inherit}
 #unit9Garage select{display:block;width:100%;margin-top:4px;padding:0 5px}
 #unit9Garage .garage-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:14px}
 #unit9Garage button{padding:5px 12px;cursor:pointer}
 #unit9Garage button[type=submit]{background:#ebc675;color:#182c3a;border-color:#ebc675}
`;document.head.appendChild(style);
 function eligible(){return campus.open&&!H.academy?.active()&&!H.outbreak?.active();}
 function clearMotion(){update?.reset();}
 function reset(){lightHeld=sirenHeld=false;heldKeys.clear();heldPointers.clear();Object.keys(input).forEach(k=>input[k]=false);proxy.__carSpace=false;controls.querySelectorAll('button').forEach(b=>b.classList.remove('held'));}
 function ensure(){if(eligible()&&!loading){loading=true;V?.load();image.src='./assets/police-driving/cruiser-16-source.png';}if(owner===state)return;owner=state;car=restored(state.connectedCruiser);
 if(damageSystem){
  car.damage=damageSystem.clean(state.connectedCruiser?.damage);
  car.condition=damageSystem.condition(car.damage);
 }
 service=confirmService=lastImpact=null;setSiren('off');visual=V?.create();driving=false;
 if(garage.open)garage.close();
 reset();buildController();show();}
 function buildController(){
  const baseline=handlingProfiles[car.id];
  const tuning=car.cosmetics.package==='standard'?{...baseline,...handlingProfiles['precinct-cruiser-standard']}:baseline;
  update=controllerFactory(car,input,proxy,(x,y,a,contact)=>{
  const blockedAtPose=collides(x,y,a,contact&&trackCollision?.()?recordDriveContact:null,!!contact);
  return blockedAtPose&&(contact?staticContact||true:true);
 },()=>persist(false),(impact,event)=>{
  H.pursuit?.obstacle(impact);
  if(lastContact){window.ROOKIE_BANTER?.contact(lastContact,'vehicle-contact',performance.now());collisions++;return;}
  const damage=damageSystem?.hit(car,event,1.25);
  if(damage)car.condition=damageSystem.condition(car.damage);
  acceptImpact(event,damage);
 },tuning,tireSurfaceAt);}
 function persist(force=true){if(!owner||owner!==state||!eligible())return false;if(!force&&Date.now()-lastSave<700)return true;lastSave=Date.now();state.connectedCruiser={id:car.id,x:car.x,y:car.y,angle:car.angle,lightMode:car.lightMode,cosmetics:{...car.cosmetics},...(car.damage?{damage:{...car.damage}}:{})};saveError=H.save()===false;if(saveError)message('Your cruiser could not be saved. Keep this page open and export your save from Menu.');return !saveError;}
 function hitsRectangle(x,y,angle,box){
  return !!window.ROOKIE_WILD_ARCADE?.contact({...UNIT_BODY,x,y,angle},
   {x:box.x+box.w/2,y:box.y+box.h/2,angle:0,length:box.w,width:box.h});
 }
 function groundBlocked(x,y,angle,report,traceSample){
  const c=Math.cos(angle),s=Math.sin(angle),projection=UNIT_BODY.collisionScaleY,r=8;
  // Inset each sample from the projected edges by its radius.
  const halfLength=UNIT_BODY.length/2-r*Math.hypot(s,c*projection)/projection;
  const halfWidth=UNIT_BODY.width/2-r*Math.hypot(c,s*projection)/projection;
  for(const along of [-halfLength,-halfLength/2,0,halfLength/2,halfLength]){
   for(const across of [-halfWidth,0,halfWidth]){
    const px=x+along*c-across*s,py=y+(along*s+across*c)*projection;
    traceSample?.(px,py);
    if(blocked(px,py,r,true,true,!!H.cityCollisions,report))return true;
   }
  }
  return false;
 }
 function collides(x,y,angle,trace,remember=true){
  if(remember){lastContact=null;staticContact=null;}
  let px,py;
  const report=(trace||remember)?((kind,source,box)=>{
   const dx=x-car.x,dy=y-car.y;
   let nx=box?px-Math.max(box.x,Math.min(box.x+box.w,px)):0;
   let ny=box?py-Math.max(box.y,Math.min(box.y+box.h,py)):0;
   if(!nx&&!ny){nx=-dx;ny=-dy;}
   const n=Math.hypot(nx,ny)||1;
   if(remember)staticContact={id:box?.id||kind,normal:{x:nx/n,y:ny/n},
    point:box?{x:Math.max(box.x,Math.min(box.x+box.w,px)),y:Math.max(box.y,Math.min(box.y+box.h,py))}:{x:px,y:py}};
   trace?.({district:districtName?.(px,py),car:{x:car.x,y:car.y,angle:car.angle,speed:car.speed,vx:car.driveVelocityX||0,vy:car.driveVelocityY||0},
    attempted:{x,y,angle,dx,dy},probe:{x:px,y:py},surface:surfaceAt?.(px,py),
    collider:{kind,source,id:box?.id||kind,bounds:box||null},normal:{x:nx/n,y:ny/n},
    response:car.impactState||'static-contact'});
  }):undefined;
  // Physical samples follow the real heading, independently of the sprite.
  if(groundBlocked(x,y,angle,report,report?(x,y)=>{px=x;py=y;}:undefined))return true;
  for(const a of actors()){
   const box={x:a.x-11,y:a.y-11,w:22,h:22,id:a.id||a.name};
   if(hitsRectangle(x,y,angle,box)){
    if(remember)lastContact=a;px=a.x;py=a.y;report?.('pedestrian','connected actors',box);return true;
   }
  }
  return false;
 }
 function acceptImpact(event,damage){
  collisions++;
  lastImpact={...event,damage:damage||null};
  if(service&&event?.closing>=25){
   service=null;
   car.engine=driving&&!car.condition?.disabled;
   message('Repair interrupted. Stop in the service bay to try again.');
  }
  if(car.condition?.disabled)car.engine=false;
  if(event){
   H.cityAudio?.vehicleEvent?.('impact',event.closing,event);
   if(event.static&&visual)V?.impactEffect(visual,event);
  }
  if(damage)persist();
 }
 function stopped(){return Math.hypot(car.driveVelocityX||0,car.driveVelocityY||0)<2&&!car.impactState;}
 function inServiceBay(){
  return car.x>=serviceBay.x&&car.x<serviceBay.x+serviceBay.w&&car.y>=serviceBay.y&&car.y<serviceBay.y+serviceBay.h;
 }
 function garageAvailable(){
  return eligible()&&driving&&stopped()&&inServiceBay()&&!service&&!H.campaignScenes?.active()&&!H.pursuit?.music();
 }
 garageButton.onclick=()=>{
  if(!garageAvailable()||garage.open||window.ROOKIE_V116_HUD?.blocked())return;
  reset();clearInput();
  for(const name of Object.keys(garageOptions))garageForm.elements[name].value=car.cosmetics[name];
  const c=car.condition?.components;
  garage.querySelector('.garage-condition').textContent=c?
   'Condition '+car.condition.overall+'% · Engine '+c.engine+'% · Brakes '+c.brakes+'%'+(c.transmission<90?' · Transmission '+c.transmission+'%':''):'Condition 100%';
  garage.showModal();
 };
 garage.querySelector('[data-garage-close]').onclick=()=>garage.close();
 garageForm.onsubmit=event=>{
  event.preventDefault();
  if(!garageAvailable()){garage.close();return;}
  const selected=cosmetics(Object.fromEntries(new FormData(garageForm)));
  const changed=selected.package!==car.cosmetics.package;
  car.cosmetics=selected;
  if(changed)buildController();
  setSiren(siren);
  garage.close();
  if(persist())message('Unit 9 setup applied.');
 };
 function serviceAction(){
  if(!driving||!car.condition||!stopped()||service||H.campaignScenes?.active())return null;
  if(car.condition.overall>=100&&car.condition.stage===0)return null;
  return inServiceBay()?'repair':car.condition.disabled?'recovery':null;
 }
 function conditionDisplay(){
  const action=serviceAction(),condition=car.condition;
  conditionBadge.hidden=!driving||!condition||condition.overall>=100;
  const status=service?'Repairing…':condition?.disabled?'Engine stalled':condition?.components.engine<=26?'Engine damaged':condition?.components.transmission<=59?'Transmission damaged':'Condition '+(condition?.overall??100)+'%';
  if(conditionBadge.textContent!==status)conditionBadge.textContent=status;
  if(confirmService!==action)confirmService=null;
  serviceButton.hidden=!action;
  garageButton.hidden=!garageAvailable();
  if(garage.open&&!garageAvailable())garage.close();
  const label=action==='repair'?(confirmService?'Confirm repair':'Repair Unit 9'):(confirmService?'Confirm recovery':'Request recovery');
  if(serviceButton.textContent!==label)serviceButton.textContent=label;
 }
 serviceButton.onclick=()=>{
  if(!eligible()||window.ROOKIE_V116_HUD?.blocked())return;
  const action=serviceAction();
  if(!action)return;
  if(confirmService!==action){confirmService=action;conditionDisplay();return;}
  if(action==='recovery'){
   const stops=[[1918,1400],[1810,1390],[2018,1400],[1918,1488],[1918,1550]];
   const spot=stops.find(([x,y])=>!collides(x,y,-Math.PI/2)&&
    (H.cityCollisions?.clearAt(car,x,y,-Math.PI/2)??true));
   if(!spot){message('The service bays are occupied. Try recovery again in a moment.');return;}
   H.cityCollisions?.releaseUnit(car);
   [car.x,car.y]=spot;car.angle=-Math.PI/2;campus.x=car.x;campus.y=car.y;
   visual=V?.create();
  }
  confirmService=null;car.engine=false;car.speed=0;clearMotion();reset();
  service={elapsed:0,original:{...car.damage}};
  H.cityAudio?.vehicleEvent?.('repair',0,car);
  conditionDisplay();
 };
 function serviceStep(dt){
  service.elapsed+=Math.min(dt,.1);
  const amount=clamp(service.elapsed/2.4,0,1);
  for(const zone of damageSystem.zones)car.damage[zone]=service.original[zone]*(1-amount);
  car.condition=damageSystem.condition(car.damage);
  if(amount===1){service=null;car.engine=driving;persist();message('Unit 9 serviced.');}
 }
 function show(){if(!driving)setSiren('off');showLightMode();conditionDisplay();controls.hidden=!driving;modal.classList.toggle('connected-cruiser-driving',driving);}
 function door(){const s=Math.sin(car.angle),c=Math.cos(car.angle);return {x:car.x+s*42-c*8,y:car.y-c*42-s*8};}
 function near(){ensure();return eligible()&&!driving&&Math.hypot(campus.x-car.x,campus.y-car.y)<88;}
 function message(text){const d=modal.querySelector('#v116Dialogue');if(d){d.hidden=false;d.textContent=text;}}
 function exitSpot({x,y,angle}){
  const c=Math.cos(angle),s=Math.sin(angle);
  const candidates=[
   {x:x+s*42-c*8,y:y-c*42-s*8},{x:x-s*58,y:y+c*58},
   {x:x+s*66,y:y-c*66},{x:x-c*76,y:y-s*76},{x:x+c*76,y:y+s*76}
  ];
  return candidates.find(p=>!blocked(p.x,p.y,13,true)&&
   !hitsRectangle(x,y,angle,{x:p.x-12,y:p.y-12,w:24,h:24}));
 }
 function returnToPrecinct(){
  ensure();
  if(!eligible()||H.campaignScenes?.active())return false;
  const wasDriving=driving;
  let beside;
  const bay=HOME_BAYS.find(p=>{
   if(collides(p.x,p.y,p.angle)||!(H.cityCollisions?.clearAt(car,p.x,p.y,p.angle)??true))return false;
   // Do not place the parked car over a player who is already on foot.
   if(!wasDriving)return !hitsRectangle(p.x,p.y,p.angle,{x:campus.x-12,y:campus.y-12,w:24,h:24});
   beside=exitSpot(p);return !!beside;
  });
  if(!bay){message('The precinct bays are full. Apparently everyone had the same idea. Try returning Unit 9 again in a moment.');return false;}
  H.cityCollisions?.releaseUnit(car);
  Object.assign(car,bay,{speed:0,engine:false,lightMode:'off'});
  if(damageSystem){
   car.damage=damageSystem.clean();
   car.condition=damageSystem.condition(car.damage);
  }
  driving=false;service=confirmService=lastImpact=lastContact=null;
  recordDriveContact?.(null);
  clearMotion();clearInput();reset();visual=V?.create();
  if(wasDriving){campus.x=beside.x;campus.y=beside.y;campus.follow=true;campus.moved=false;}
  show();
  if(persist())message('Unit 9 is back at Precinct 9 and fully restored. Even the dents have been reassigned.');
  return true;
 }
 function interact(){ensure();if(!eligible()||garage.open)return false;
  if(driving){
   if(service){message('Repairs are in progress. The wrench is having its moment.');return true;}
   if(Math.max(Math.abs(car.speed),Math.hypot(car.driveVelocityX||0,car.driveVelocityY||0),car.impactState?car.impactSpeed||0:0)>6){message('Brake to a complete stop before getting out.');return true;}
   const spot=exitSpot(car);
   if(!spot){message('No room to step out. Move Unit 9 a little. The door needs elbow room.');return true;}
   driving=false;car.speed=0;car.engine=false;clearMotion();campus.x=spot.x;campus.y=spot.y;clearInput();reset();show();persist();return true;
  }
  if(!near())return false;
  driving=true;car.engine=!car.condition?.disabled;car.speed=0;clearMotion();clearInput();reset();campus.x=car.x;campus.y=car.y;campus.follow=true;show();persist();modal.querySelector('#v116Dialogue').hidden=true;return true;
 }
 for(const b of controls.querySelectorAll('[data-car]')){
  const action=b.dataset.car;
  b.addEventListener('pointerdown',e=>{
   if(!driving||garage.open||window.ROOKIE_V116_HUD?.blocked()||heldPointers.has(e.pointerId))return;
   e.preventDefault();
   heldPointers.set(e.pointerId,action);
   b.setPointerCapture?.(e.pointerId);syncControl(action);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>{
   if(heldPointers.get(e.pointerId)!==action)return;
   heldPointers.delete(e.pointerId);syncControl(action);
  });
 }
 function bayMark(g){g.save();g.fillStyle='#f5db98';g.textAlign='center';g.font='bold 14px system-ui';g.fillText('UNIT 9',1760,1641);g.restore();}
 function cycleLights(){const modes=['off','alternating','red','blue'];car.lightMode=modes[(modes.indexOf(car.lightMode)+1)%modes.length];showLightMode();persist();}
 function setLightMode(mode){
  if(!driving||window.ROOKIE_V116_HUD?.blocked())return;
  car.lightMode=mode;
  showLightMode();
  persist();
 }
 lightButton.onclick=()=>{
  if(!driving||window.ROOKIE_V116_HUD?.blocked())return;
  if(cockpitLayout.matches)setLightMode(car.lightMode==='red'||car.lightMode==='blue'?'off':'blue');
  else cycleLights();
 };
 flashButton.onclick=()=>{if(driving)setLightMode(car.lightMode==='alternating'?'off':'alternating');};
 controls.querySelector('.drive-exit').onclick=()=>{if(driving&&!window.ROOKIE_V116_HUD?.blocked())modal.querySelector('#v115CampusInteract').click();};
 sirenButton.onclick=()=>{if(driving&&eligible()&&!window.ROOKIE_V116_HUD?.blocked())cycleSiren();};
 const bindings={w:'up',arrowup:'up',s:'down',arrowdown:'down',a:'left',arrowleft:'left',d:'right',arrowright:'right',shift:'performance',' ':'handbrake'};
 function key(k,down){if(!driving||garage.open)return false;if(k==='j'){if(down&&!sirenHeld)cycleSiren();sirenHeld=down;return true;}if(k==='l'){if(down&&!lightHeld)cycleLights();lightHeld=down;return true;}
  const action=bindings[k];if(!action)return false;
  if(down)heldKeys.set(k,action);else heldKeys.delete(k);
  syncControl(action);return true;
 }
 function updateVisual(dt){if(visual)V.update(visual,car,dt,{up:input.up||input.performance,down:input.down,brake:proxy.__carSpace,handbrake:input.handbrake,roadContact});}
 let impactHeading=0;
 function step(dt){ensure();if(!eligible())return false;
  H.cityCollisions?.beforeControl(car);
  if(driving){if(service)serviceStep(dt);else update.step(dt);campus.x=car.x;campus.y=car.y;campus.moved=false;const d=modal.querySelector('#v116Dialogue');if(Math.abs(car.speed)<=6&&d.textContent==='Brake to a complete stop before getting out.')d.hidden=true;updateReadout();conditionDisplay();}
  H.cityCollisions?.afterControl(car);impactHeading=car.angle;
  if(!H.cityCollisions)updateVisual(dt);
  return driving;
 }
 function draw(g){ensure();if(!eligible())return;
  const premium=visual&&V.draw(g,visual,car,artOptions);
  if(!premium){
  const c=Math.cos(car.angle),s=Math.sin(car.angle);g.save();g.translate(car.x,car.y);g.rotate(car.angle);g.fillStyle='rgba(7,18,30,.32)';g.beginPath();g.ellipse(0,4,48,24,0,0,Math.PI*2);g.fill();g.restore();
  if(image.complete&&image.naturalWidth){
   // Eight genuine camera views selected from the existing local 16-pose sheet.
   // No screen-space rotation of the body art; only its footprint rotates.
   const heading=((Math.round(car.angle/(Math.PI/4))%8)+8)%8,index=[0,1,4,5,8,9,12,13][heading];
   const sx=(index%4)*362,sy=Math.round(Math.floor(index/4)*271.5),sh=Math.round((Math.floor(index/4)+1)*271.5)-sy;
   const w=362*.34,h=sh*.34,bottom=car.y+14*Math.abs(c)+34*Math.abs(s);g.save();g.imageSmoothingEnabled=false;g.drawImage(image,sx,sy,362,sh,car.x-w/2,bottom-h,w,h);g.restore();
  }else{const dir=Math.abs(c)>Math.abs(s)?(c>0?'right':'left'):(s>0?'down':'up');window.ROOKIE_V135_WALL_KIT?.drawPilotVehicle?.(g,{x:car.x,y:car.y,kind:'patrol',dir,length:96,width:48});}
  }
  if(near()){
   const d=door();g.save();g.fillStyle='#ffe3a0';g.strokeStyle='#17384a';g.lineWidth=3;g.beginPath();g.roundRect(d.x-29,d.y-40,58,26,9);g.fill();g.stroke();g.fillStyle='#17384a';g.textAlign='center';g.font='bold 15px system-ui';g.fillText('Drive',d.x,d.y-21);g.restore();
  }
 }
 window.addEventListener('blur',reset);window.addEventListener('pagehide',()=>persist());
 return Object.freeze({step,draw,drawGround:g=>{if(visual&&eligible())V.drawGround(g,visual);},bayMark,key,near,interact,reset,returnToPrecinct,groundBlocked,
  stageForScene:p=>{ensure();if(!p||collides(p.x,p.y,p.angle||0))return false;driving=false;service=confirmService=null;Object.assign(car,{x:p.x,y:p.y,angle:p.angle||0,speed:0,engine:false,lightMode:'alternating'});clearMotion();visual=V?.create();reset();show();persist();return true;},
  vehicleImpact:(event,damage)=>acceptImpact(event,damage),
  physicsBody:()=>{ensure();Object.assign(car,{driving});return car;},
  syncImpact:dt=>{
   if(driving){campus.x=car.x;campus.y=car.y;}
   const turn=wrapped(car.angle-impactHeading);
   car.longitudinalSpeed=car.speed;
   if(car.impactState||turn!==0)car.yawRate=dt>0?turn/dt:0;
   if(car.impactState)car.lateralGrip=0;
   updateVisual(dt);if(car.impactState)persist(false);
  },
  cameraVelocity:()=>{
   if(!driving)return null;
   if(reducedMotion.matches)return {x:0,y:0};
   const c=Math.cos(car.angle),s=Math.sin(car.angle);
   const launch=input.performance&&!input.handbrake&&car.speed>0&&car.speed<85
    ?Math.min(22,Math.max(0,(visual?.acceleration||0)*.12)):0;
   return{x:(car.driveVelocityX??car.speed*c)+c*launch,y:(car.driveVelocityY??car.speed*s)+s*launch};
  },
  audioState:()=>{ensure();return{x:car.x,y:car.y,speed:car.speed,engine:car.engine,driving,
   acceleration:visual?.acceleration||0,burnout:car.burnout,slip:visual?.slip||0,
   surface:car.tireSurface,siren,boost:input.performance&&!input.down&&!proxy.__carSpace,profile:car.powertrain?.profile,
   rpm:car.powertrain?.rpm||0,gear:car.powertrain?.gear||0,shift:car.powertrain?.shiftSerial||0,
   load:car.powertrain?.load||0,engineBrake:car.powertrain?.engineBrake||0,
   pace:Math.hypot(car.driveVelocityX||0,car.driveVelocityY||0),sputter:!!car.condition?.sputter,
   throttle:!proxy.__carSpace&&(car.speed<0?input.down&&!input.up:(input.up||input.performance)&&!input.down&&!input.handbrake)};},
  sirenActive:()=>siren!=='off',active:()=>driving,speed:()=>car?.speed||0,position:()=>{ensure();return {x:car.x,y:car.y};},
  blocksWalker:(x,y,r)=>{ensure();return !driving&&hitsRectangle(car.x,car.y,car.angle,{x:x-r,y:y-r,w:r*2,h:r*2});},
  overlapsTraffic:tc=>{ensure();if(Math.abs(car.x-tc.x)>180||Math.abs(car.y-tc.y)>180)return false;if(Number.isFinite(tc.angle))return !!window.ROOKIE_WILD_ARCADE?.contact(car,tc);const h=tc.dir==='left'||tc.dir==='right',w=h?(tc.kind==='delivery'?104:86):38,l=h?38:(tc.kind==='delivery'?104:86);return hitsRectangle(car.x,car.y,car.angle,{x:tc.x-w/2,y:tc.y-l/2,w,h:l});},
  yields:tc=>{ensure();const dx=car.x-tc.x,lateral=(Math.abs(Math.sin(car.angle))*UNIT_BODY.length/2+Math.abs(Math.cos(car.angle))*UNIT_BODY.width/2)*UNIT_BODY.collisionScaleY+19;return Math.abs(car.y-tc.y)<lateral&&Math.abs(dx)<165&&(tc.dir==='left'?dx<0:dx>0);},
  suspend:()=>{ensure();if(driving){car.speed=0;car.engine=false;clearMotion();interact();if(driving)return false;}reset();persist();return true;},
  snapshot:()=>{ensure();return {...car,siren,powertrain:car.powertrain&&{...car.powertrain},damage:car.damage&&{...car.damage},lastImpact,service:service?.elapsed??null,driving,collisions,saveError,assetReady:image.complete&&image.naturalWidth>0,count:1,visual:visual?V.inspect(visual):null,art:V?.status()};},
  collisionAt:(x,y,a,trace)=>{ensure();return collides(x,y,a,trace);}
 });
}};
})();
