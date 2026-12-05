/* Connected-world adapter. The builder inserts the ORIGINAL updateCar controller.
 * No campaign-car mutation, legacy map transitions, second clock or Zombie hooks.
 */
(function(){
'use strict';
const H=window.HARBOR,SPAWN=Object.freeze({x:1760,y:1568,angle:Math.PI/2});
const controllerFactory=function(car,keys,window,carCollidesAt,saveThrottled,feedback){
const driveKeys={},document={getElementById:()=>null},AC=null,traffic=[];
const syncPlayerToCar=()=>{},checkCarExits=()=>{},perfCollision=feedback,tone=()=>{},toast=()=>{};
const HANDLING=Object.freeze({"maxSpeed":265,"performanceSpeedMultiplier":1.62,"performanceTorque":1.85,"performanceReleaseDrag":72,"handbrakeDeceleration":58,"handbrakeYawRate":2.65,"handbrakeFullSpeed":135,"handbrakeLateralGrip":0.85,"handbrakeRecoveryRate":4,"burnoutMaxSpeed":16,"rearSpinResponse":11,"rearSpinRecovery":5,"rearLaunchSpinSpeed":85,"rearSpinSpeed":160,"rearPowerOversteer":0.42,"rearPowerGripLoss":0.85,"reverseSpeed":92,"acceleration":165,"accelerationRolloff":0.35,"serviceBrake":128,"emergencyBrake":140,"reverseAcceleration":115,"reverseToForwardBrake":140,"coastDeceleration":30,"steeringResponseSeconds":0.07,"steeringLength":37,"steeringSpeedKnee":105,"steeringSpeedExponent":2,"maxYawRate":1.32,"steeringMinSpeed":0.5,"normalLateralGrip":18,"slidingLateralGrip":3.5,"driftSpeedThreshold":145,"driftSpeedFade":45,"driftDemandStart":115,"driftDemandFull":205,"gripLossResponse":4,"gripRecoveryResponse":8,"countersteerGrip":22,"countersteerMinLateralSpeed":3,"countersteerRecoverySeconds":0.35,"handbrakeGripLoss":0.75,"maxSlipAngle":0.5,"driftDeceleration":50,"driftingSlipAngle":0.1});
const CAR_MAX=HANDLING.maxSpeed,CAR_REV=-HANDLING.reverseSpeed;
var connectedSteer=0;
var carReboundTime=0;
function updateCar(dt, tNow){
  carReboundTime=Math.max(0,carReboundTime-dt);
  var previousAngle=car.angle;
  // World velocity survives heading changes. A scalar speed adjustment by
  // the existing impact bridge changes only its longitudinal component.
  var oldCos=Math.cos(previousAngle),oldSin=Math.sin(previousAngle);
  var driveVX=Number.isFinite(car.driveVelocityX)?car.driveVelocityX:oldCos*car.speed;
  var driveVY=Number.isFinite(car.driveVelocityY)?car.driveVelocityY:oldSin*car.speed;
  var longitudinalCorrection=car.speed-(driveVX*oldCos+driveVY*oldSin);
  driveVX+=oldCos*longitudinalCorrection;driveVY+=oldSin*longitudinalCorrection;

  /* Stage A: the car cannot drive with its engine off. With the engine off
     the accelerator is dead and the car only rolls to a stop; steering,
     braking and the exit keys keep working. */
  var gas = (keys.up || driveKeys.up) && car.engine, brk = keys.down || driveKeys.down;
  var left = keys.left || driveKeys.left, right = keys.right || driveKeys.right;
  if(driveKeys.brake || window.__carSpace){ brk = true; }
  // Connected Sporty Arcade steering: continuous signed speed, reduced
  // high-speed yaw and a short input response. No stationary rotation.
  var steer = (right ? 1 : 0) - (left ? 1 : 0);
  var boost=!!keys.performance&&car.engine&&!brk&&carReboundTime<=0;
  var handbrake=!!keys.handbrake&&!car.impactState;
  var groundSpeed=Math.hypot(driveVX,driveVY);
  car.handbrakeDirection=handbrake?(car.handbrakeDirection||(car.speed<-4?-1:1)):0;
  car.burnout=boost&&handbrake&&groundSpeed<HANDLING.burnoutMaxSpeed;
  gas=gas||boost;
  connectedSteer += (steer-connectedSteer)*(1-Math.exp(-dt/HANDLING.steeringResponseSeconds));
  // Rear tire speed can exceed road speed while the front axle still steers.
  var powerSlide=boost&&!handbrake&&!car.impactState?Math.abs(connectedSteer)*Math.min(1,groundSpeed/120):0;
  var launchSlip=boost&&!handbrake&&!car.impactState?Math.max(0,1-groundSpeed/HANDLING.rearLaunchSpinSpeed)*.65:0;
  var spinTarget=car.burnout?1:Math.max(launchSlip,powerSlide*.8);
  var rearSpin=car.rearWheelSlip||0;
  rearSpin+=(spinTarget-rearSpin)*(1-Math.exp(-dt*(spinTarget>rearSpin?HANDLING.rearSpinResponse:HANDLING.rearSpinRecovery)));
  car.rearWheelSlip=rearSpin;
  car.rearWheelSpeed=groundSpeed+rearSpin*HANDLING.rearSpinSpeed;
  if(!car.impactState&&groundSpeed>HANDLING.steeringMinSpeed&&!car.burnout){
    var yaw=car.speed/HANDLING.steeringLength/(1+Math.pow(Math.abs(car.speed)/HANDLING.steeringSpeedKnee,HANDLING.steeringSpeedExponent));
    var turn=Math.max(-HANDLING.maxYawRate,Math.min(HANDLING.maxYawRate,yaw));
    if(steer*(-driveVX*oldSin+driveVY*oldCos)<=HANDLING.countersteerMinLateralSpeed)turn+=powerSlide*rearSpin*HANDLING.rearPowerOversteer;
    if(handbrake)turn=HANDLING.handbrakeYawRate*Math.min(1,groundSpeed/HANDLING.handbrakeFullSpeed)*car.handbrakeDirection;
    car.angle += connectedSteer*turn*dt;
  }
  if(carReboundTime>0){gas=false;brk=false;}
  if(carCollidesAt(car.x,car.y,car.angle,car.map)&&!carCollidesAt(car.x,car.y,previousAngle,car.map))car.angle=previousAngle;
  // The existing impact solver owns velocity/translation during contact.
  var impactOwned=!!car.impactState,driveCos=Math.cos(car.angle),driveSin=Math.sin(car.angle);
  if(!impactOwned)car.speed=driveVX*driveCos+driveVY*driveSin;
  // One mutually exclusive longitudinal integration per substep.
  var stop=!!(driveKeys.brake || window.__carSpace);
  var top=CAR_MAX*HANDLING.performanceSpeedMultiplier,target=boost?top:CAR_MAX;
  if(carReboundTime>0){gas=false;brk=false;}
  if(car.burnout){
    car.speed*=Math.exp(-12*dt);
  }else if(stop){
    car.speed=Math.sign(car.speed)*Math.max(0,Math.abs(car.speed)-HANDLING.emergencyBrake*dt) || 0;
  }else if(handbrake){
    car.speed*=Math.max(0,1-HANDLING.handbrakeDeceleration*dt/Math.max(groundSpeed,1));
  }else if(brk){
    car.speed=car.speed>0?Math.max(0,car.speed-HANDLING.serviceBrake*dt):Math.max(CAR_REV,car.speed-HANDLING.reverseAcceleration*dt);
  }else if(gas){
    if(car.speed<0)car.speed=Math.min(0,car.speed+HANDLING.reverseToForwardBrake*dt);
    else if(car.speed<target){
      var torque=HANDLING.acceleration*(boost?HANDLING.performanceTorque*(1-.15*rearSpin):1);
      car.speed=Math.min(target,car.speed+torque*(1-HANDLING.accelerationRolloff*car.speed/target)*dt);
    }
  }else{
    car.speed=Math.sign(car.speed)*Math.max(0,Math.abs(car.speed)-HANDLING.coastDeceleration*dt) || 0;
  }
  if(!boost&&car.speed>CAR_MAX)car.speed=Math.max(CAR_MAX,car.speed-HANDLING.performanceReleaseDrag*dt);
  // Preserve the longitudinal component through a rotating handbrake slide.
  if(!handbrake)car.speed=Math.max(CAR_REV,Math.min(top,car.speed));
  if(!impactOwned){
    var lateral=-driveVX*driveSin+driveVY*driveCos,absSpeed=Math.abs(car.speed);
    var yawRate=dt?(car.angle-previousAngle)/dt:0;
    var countersteer=steer*lateral>HANDLING.countersteerMinLateralSpeed;
    car.tractionRecovery=countersteer?HANDLING.countersteerRecoverySeconds:Math.max(0,(car.tractionRecovery||0)-dt);
    var speedLoad=Math.max(0,Math.min(1,(absSpeed-HANDLING.driftSpeedThreshold)/HANDLING.driftSpeedFade));
    var cornerLoad=Math.max(0,Math.min(1,(Math.abs(yawRate)*absSpeed-HANDLING.driftDemandStart)/(HANDLING.driftDemandFull-HANDLING.driftDemandStart)));
    var targetLoss=Math.max(speedLoad*cornerLoad,powerSlide*rearSpin*HANDLING.rearPowerGripLoss);
    if(handbrake)targetLoss=Math.max(targetLoss,HANDLING.handbrakeGripLoss*Math.min(1,groundSpeed/45));
    if(car.tractionRecovery>0&&!handbrake)targetLoss=0;
    var loss=car.tractionLoss||0,response=targetLoss>loss?HANDLING.gripLossResponse:HANDLING.gripRecoveryResponse;
    loss+=(targetLoss-loss)*(1-Math.exp(-response*dt));
    var grip=HANDLING.normalLateralGrip+(HANDLING.slidingLateralGrip-HANDLING.normalLateralGrip)*loss;
    if(handbrake)grip=HANDLING.normalLateralGrip+(HANDLING.handbrakeLateralGrip-HANDLING.normalLateralGrip)*Math.min(1,loss/HANDLING.handbrakeGripLoss);
    else if(car.tractionRecovery>0)grip=Math.max(grip,HANDLING.countersteerGrip);
    if(car.burnout)grip=18;
    lateral*=Math.exp(-grip*dt);
    // A pivot can pass through 90 degrees of slip. Clipping the lateral
    // component each substep there would erase the slide's momentum.
    var limit=handbrake?top:Math.max(absSpeed,HANDLING.driftSpeedFade)*Math.tan(HANDLING.maxSlipAngle);
    if(!handbrake&&car.wasHandbraking)car.slideRecovery=1;
    car.wasHandbraking=handbrake;
    car.slideRecovery=Math.max(0,(car.slideRecovery||0)-dt*HANDLING.handbrakeRecoveryRate);
    if(car.slideRecovery>0)limit=Math.max(limit,Math.abs(lateral)*car.slideRecovery);
    lateral=Math.max(-limit,Math.min(limit,lateral));
    car.speed=Math.sign(car.speed)*Math.max(0,absSpeed-HANDLING.driftDeceleration*loss*Math.min(1,Math.abs(lateral)/Math.max(absSpeed,1))*dt);
    var total=Math.hypot(car.speed,lateral),cap=car.speed<0&&!handbrake&&loss<.2?-CAR_REV:top;
    if(total>cap){car.speed*=cap/total;lateral*=cap/total;}
    car.driveVelocityX=car.speed*driveCos-lateral*driveSin;
    car.driveVelocityY=car.speed*driveSin+lateral*driveCos;
    car.lateralSpeed=lateral;car.slipAngle=Math.atan2(lateral,Math.max(Math.abs(car.speed),1));
    car.tractionLoss=loss;car.lateralGrip=grip;
    car.drifting=Math.abs(car.slipAngle)>HANDLING.driftingSlipAngle&&total>HANDLING.driftSpeedThreshold&&loss>.1;
  }
  car.wheelPhase = (car.wheelPhase || 0) + car.speed * dt * 0.085;
  if(Math.abs(car.speed) < 0.6 && !gas && !brk) car.speed = 0;
  if(car.speed !== 0 || Math.abs(car.lateralSpeed||0)>.01){
    var nx = car.x + (impactOwned?Math.cos(car.angle)*car.speed:car.driveVelocityX)*dt;
    var ny = car.y + (impactOwned?Math.sin(car.angle)*car.speed:car.driveVelocityY)*dt;
    if(!carCollidesAt(nx, ny, car.angle, car.map)){ car.x = nx; car.y = ny; }
    else {
      /* Stage C: a genuine at-speed impact is an avoidable collision and
         is scored (cooldown + minimum-speed guards live in perfCollision,
         so one bump can never drain the score and parking nudges are
         free). The bump itself still does no damage, ever. */
      perfCollision(Math.abs(car.speed));
      /* clear, gentle feedback when the blocker is a civilian car:
         a soft thud + toast, speed scrubbed — no damage, ever */
      var hitTraffic = false, myPts2 = carCorners(nx, ny, car.angle);
      for(var tbi=0; tbi<traffic.length; tbi++){
        var tbo = traffic[tbi];
        if(tbo.map !== car.map || !tbo.active) continue;
        if(obbHitsObb(myPts2, trafficCorners(tbo))){ hitTraffic = true; break; }
      }
      // Move a short, collision-tested distance away from impact. Reversing
      // the signed speed works for both front and rear bumps; a brief coast
      // prevents a held accelerator immediately cancelling the rebound.
      var impactSpeed=car.speed,away=impactSpeed>=0?-1:1;
      var clearStart=!carCollidesAt(car.x,car.y,car.angle,car.map);
      if(clearStart){
        for(var back=0;back<12;back+=2){
          var bx=car.x+Math.cos(car.angle)*away*2,by=car.y+Math.sin(car.angle)*away*2;
          if(carCollidesAt(bx,by,car.angle,car.map))break;
          car.x=bx;car.y=by;
        }
      } else {
        // A moving traffic car may have overlapped us. Only accept a nearby
        // fully clear position, never a distant spawn or an obstacle interior.
        var escaped=false;
        for(var radius=2;radius<=24&&!escaped;radius+=2){
          for(var ai=0;ai<16;ai++){
            var ra=car.angle+Math.PI+ai*Math.PI/8,rx=car.x+Math.cos(ra)*radius,ry=car.y+Math.sin(ra)*radius;
            if(!carCollidesAt(rx,ry,car.angle,car.map)){car.x=rx;car.y=ry;escaped=true;break;}
          }
        }
      }
      car.speed=away*Math.min(65,Math.max(28,Math.abs(impactSpeed)*.28));
      carReboundTime=.22;
      car.driveVelocityX=Math.cos(car.angle)*car.speed;car.driveVelocityY=Math.sin(car.angle)*car.speed;
      car.lateralSpeed=car.slipAngle=car.tractionLoss=car.tractionRecovery=0;car.drifting=false;

      tone(110,0.08,0,"square");
      if(hitTraffic && Date.now() - (window.__lastTrafficBump || 0) > 3200){
        window.__lastTrafficBump = Date.now();
        toast("Bump — no harm done. Steer around the other car.");
      }
    }
  }
  syncPlayerToCar();
  /* siren sound: alternating two-tone while on */
  if(car.siren && AC){
    sirenTimer -= dt;
    if(sirenTimer <= 0){ sirenTimer = 0.38; sirenHigh = !sirenHigh; tone(sirenHigh ? 950 : 700, 0.34, 0, "triangle"); }
  }
  var sv = document.getElementById("speedVal");
  if(sv) sv.textContent = Math.round(Math.abs(car.speed) * 0.22);
  var sg = document.getElementById("speedGear");
  if(sg) sg.textContent = !car.engine ? "ENGINE OFF \u00B7 UNIT 9" : (car.speed > 6 ? "DRIVE \u00B7 UNIT 9" : (car.speed < -6 ? "REVERSE \u00B7 UNIT 9" : "STOPPED \u00B7 UNIT 9"));
  if(car.speed !== 0) saveThrottled();
  checkCarExits();
}

return updateCar;};
function valid(v){return !!v&&v.id==='precinct-unit-9'&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.angle)&&v.x>=-3100&&v.x<=9656&&v.y>=0&&v.y<=4680;}
function restored(v){return {...(valid(v)?{x:v.x,y:v.y,angle:v.angle}:SPAWN),id:'precinct-unit-9',map:'harbor-main',speed:0,engine:false,lightMode:['off','red','blue','alternating'].includes(v?.lightMode)?v.lightMode:'off'};}
H.connectedCruiser={install({campus,modal,blocked,actors,clearInput,roadContact,trackCollision,recordDriveContact,surfaceAt,districtName}){
 let owner=null,car=null,update=null,driving=false,lastSave=0,collisions=0,saveError=false,lastContact=null;
 const V=window.ROOKIE_CRUISER_VISUAL;let visual=V?.create(),lightHeld=false;
 const artOptions={candidate:new URLSearchParams(location.search).get('cruiserCandidate')==='1',legacy:new URLSearchParams(location.search).get('cruiserLegacy')==='1'};
 const input={up:false,down:false,left:false,right:false,performance:false,handbrake:false},proxy={__carSpace:false};
 const heldKeys=new Map(),heldPointers=new Map();
 function syncControl(action){
  const held=[...heldKeys.values(),...heldPointers.values()].includes(action);
  if(action==='brake')proxy.__carSpace=held;else input[action]=held;
  controls.querySelector('[data-car="'+action+'"]')?.classList.toggle('held',held);
 }
 const image=new Image();let loading=false;
 const controls=document.createElement('div');controls.id='connectedDriveControls';controls.hidden=true;
 controls.setAttribute('role','group');
 controls.setAttribute('aria-label','Driving controls');
 controls.innerHTML=`
  <div class="drive-wordmark" aria-label="ROOKIE Harbor City"><strong>ROOKIE</strong><span>HARBOR CITY</span></div>
  <div class="drive-shell" aria-hidden="true"><span></span></div>
  <output aria-live="off">
   <span class="drive-keyboard"></span>
   <span class="drive-speed"><span><strong>0</strong> <small>MPH</small></span><small class="drive-gear" aria-label="Gear">D</small></span>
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
 const lightButton=controls.querySelector('#connectedCruiserLight');
 const lightLabel=lightButton.querySelector('small');
 const keyboardLabel=controls.querySelector('.drive-keyboard');
 const speedLabel=controls.querySelector('.drive-speed strong');
 const gearLabel=controls.querySelector('.drive-gear');
 const flashButton=controls.querySelector('.drive-flash');
 const touchLayout=matchMedia('(max-width: 760px), (pointer: coarse) and (max-height: 550px)');
 function showLightMode(){
  const mode=car?.lightMode||'off';
  lightLabel.textContent=mode==='alternating'?'Flash':mode;
  lightButton.dataset.mode=mode;
  lightButton.setAttribute('aria-label','Lights. Current mode: '+mode);
  lightButton.setAttribute('aria-pressed',String(mode==='red'||mode==='blue'));
  flashButton.setAttribute('aria-pressed',String(mode==='alternating'));
 }
 function updateReadout(){
  const speed=String(Math.round(Math.abs(car.speed)*.22));
  const reverse=car.speed<-3;
  if(speedLabel.textContent!==speed)speedLabel.textContent=speed;
  gearLabel.textContent=reverse?'R':'D';
  const hint=(reverse?'REVERSE · ':'UNIT 9 · ')+speed+' mph · E / Exit · Shift: accelerator · Space: handbrake'+(saveError?' · Save unavailable':'');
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
 @media (max-width:760px), (pointer:coarse) and (max-height:550px) {
  #v115Campus.connected-cruiser-driving {
   --drive-edge-left:max(10px,env(safe-area-inset-left,0px));
   --drive-edge-right:max(10px,env(safe-area-inset-right,0px));
   --drive-bottom:calc(10px + env(safe-area-inset-bottom,0px));
   --drive-pedal-height:clamp(64px,10vh,88px);
   --drive-gold:#d3b572;
   --drive-glass:#152333f2;
   --drive-stroke:#9fb7ce62;
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract {display:none!important}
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
 @media (orientation:portrait) and (max-width:760px) {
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
`;document.head.appendChild(style);
 function eligible(){return campus.open&&!H.academy?.active()&&!H.outbreak?.active();}
 function clearMotion(){if(car){car.driveVelocityX=car.driveVelocityY=car.lateralSpeed=car.slipAngle=car.tractionLoss=car.tractionRecovery=car.handbrakeDirection=car.slideRecovery=0;car.rearWheelSlip=car.rearWheelSpeed=0;car.drifting=car.burnout=car.wasHandbraking=false;}}
 function reset(){lightHeld=false;heldKeys.clear();heldPointers.clear();Object.keys(input).forEach(k=>input[k]=false);proxy.__carSpace=false;controls.querySelectorAll('button').forEach(b=>b.classList.remove('held'));}
 function ensure(){if(eligible()&&!loading){loading=true;V?.load();image.src='./assets/police-driving/cruiser-16-source.png';}if(owner===state)return;owner=state;car=restored(state.connectedCruiser);visual=V?.create();driving=false;reset();show();update=controllerFactory(car,input,proxy,(x,y,a)=>collides(x,y,a,trackCollision?.()?recordDriveContact:null),()=>persist(false),impact=>{collisions++;H.pursuit?.obstacle(impact);if(lastContact&&impact>3)window.ROOKIE_BANTER?.contact(lastContact,'vehicle-contact',performance.now());});}
 function persist(force=true){if(!owner||owner!==state||!eligible())return false;if(!force&&Date.now()-lastSave<700)return true;lastSave=Date.now();state.connectedCruiser={id:car.id,x:car.x,y:car.y,angle:car.angle,lightMode:car.lightMode};saveError=H.save()===false;if(saveError)message('Your cruiser could not be saved. Keep this page open and export your save from Menu.');return !saveError;}
 function collides(x,y,angle,trace){
  lastContact=null;
  const c=Math.cos(angle),s=Math.sin(angle);
  let px,py;
  const report=trace&&( (kind,source,box)=>{
   const dx=x-car.x,dy=y-car.y;
   let nx=box?px-Math.max(box.x,Math.min(box.x+box.w,px)):0;
   let ny=box?py-Math.max(box.y,Math.min(box.y+box.h,py)):0;
   if(!nx&&!ny){nx=-dx;ny=-dy;}
   const n=Math.hypot(nx,ny)||1;
   trace({district:districtName?.(px,py),car:{x:car.x,y:car.y,angle:car.angle,speed:car.speed,vx:car.driveVelocityX||0,vy:car.driveVelocityY||0},
    attempted:{x,y,angle,dx,dy},probe:{x:px,y:py},surface:surfaceAt?.(px,py),
    collider:{kind,source,id:box?.id||kind,bounds:box||null},normal:{x:nx/n,y:ny/n},
    response:car.impactState||'static-contact'});
  });
  // Physical samples follow the real heading, independently of the sprite.
  for(const lx of [-40,-20,0,20,40])for(const ly of [-16,0,16]){
   px=x+lx*c-ly*s;py=y+lx*s+ly*c;
   if(blocked(px,py,9,true,true,!!H.cityCollisions,report))return true;
  }
  for(const a of actors()){
   const box={x:a.x-11,y:a.y-11,w:22,h:22,id:a.id||a.name};
   if(obbHitsRect(x,y,angle,box)){
    lastContact=a;px=a.x;py=a.y;report?.('pedestrian','connected actors',box);return true;
   }
  }
  return false;
 }
 function show(){showLightMode();controls.hidden=!driving;modal.classList.toggle('connected-cruiser-driving',driving);}
 function door(){const s=Math.sin(car.angle),c=Math.cos(car.angle);return {x:car.x+s*42-c*8,y:car.y-c*42-s*8};}
 function near(){ensure();return eligible()&&!driving&&Math.hypot(campus.x-car.x,campus.y-car.y)<88;}
 function message(text){const d=modal.querySelector('#v116Dialogue');if(d){d.hidden=false;d.textContent=text;}}
 function interact(){ensure();if(!eligible())return false;
  if(driving){
   if(Math.max(Math.abs(car.speed),Math.hypot(car.driveVelocityX||0,car.driveVelocityY||0),car.impactState?car.impactSpeed||0:0)>6){message('Brake to a complete stop before getting out.');return true;}
   const c=Math.cos(car.angle),s=Math.sin(car.angle),tries=[door(),{x:car.x-s*58,y:car.y+c*58},{x:car.x+s*66,y:car.y-c*66},{x:car.x-c*76,y:car.y-s*76},{x:car.x+c*76,y:car.y+s*76}];
   const spot=tries.find(p=>!blocked(p.x,p.y,13,true)&&!obbHitsRect(car.x,car.y,car.angle,{x:p.x-12,y:p.y-12,w:24,h:24}));
   if(!spot){message('There is no clear place to step out. Move the cruiser slightly.');return true;}
   driving=false;car.speed=0;car.engine=false;clearMotion();campus.x=spot.x;campus.y=spot.y;clearInput();reset();show();persist();return true;
  }
  if(!near())return false;
  driving=true;car.engine=true;car.speed=0;clearMotion();clearInput();reset();campus.x=car.x;campus.y=car.y;campus.follow=true;show();persist();modal.querySelector('#v116Dialogue').hidden=true;return true;
 }
 for(const b of controls.querySelectorAll('[data-car]')){
  const action=b.dataset.car;
  b.addEventListener('pointerdown',e=>{
   if(!driving||window.ROOKIE_V116_HUD?.blocked()||heldPointers.has(e.pointerId))return;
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
  if(touchLayout.matches)setLightMode(car.lightMode==='red'||car.lightMode==='blue'?'off':'blue');
  else cycleLights();
 };
 flashButton.onclick=()=>{if(driving)setLightMode(car.lightMode==='alternating'?'off':'alternating');};
 controls.querySelector('.drive-exit').onclick=()=>{if(driving&&!window.ROOKIE_V116_HUD?.blocked())modal.querySelector('#v115CampusInteract').click();};
 const bindings={w:'up',arrowup:'up',s:'down',arrowdown:'down',a:'left',arrowleft:'left',d:'right',arrowright:'right',shift:'performance',' ':'handbrake'};
 function key(k,down){if(!driving)return false;if(k==='l'){if(down&&!lightHeld)cycleLights();lightHeld=down;return true;}
  const action=bindings[k];if(!action)return false;
  if(down)heldKeys.set(k,action);else heldKeys.delete(k);
  syncControl(action);return true;
 }
 function updateVisual(dt){if(visual)V.update(visual,car,dt,{up:input.up||input.performance,down:input.down,brake:proxy.__carSpace,roadContact});}
 function step(dt){ensure();if(!eligible())return false;
  H.cityCollisions?.beforeControl(car);
  if(driving){const n=Math.max(1,Math.ceil(dt/(1/120)));for(let i=0;i<n;i++)update(dt/n,performance.now());campus.x=car.x;campus.y=car.y;campus.moved=false;const d=modal.querySelector('#v116Dialogue');if(Math.abs(car.speed)<=6&&d.textContent==='Brake to a complete stop before getting out.')d.hidden=true;updateReadout();}
  H.cityCollisions?.afterControl(car);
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
 return Object.freeze({step,draw,bayMark,key,near,interact,reset,
  stageForScene:p=>{ensure();if(!p||collides(p.x,p.y,p.angle||0))return false;driving=false;Object.assign(car,{x:p.x,y:p.y,angle:p.angle||0,speed:0,engine:false,lightMode:'alternating'});clearMotion();visual=V?.create();reset();show();persist();return true;},
  vehicleImpact:()=>{collisions++;},
  physicsBody:()=>{ensure();Object.assign(car,{kind:'patrol',length:96,width:48,driving});return car;},
  syncImpact:dt=>{if(driving){campus.x=car.x;campus.y=car.y;}updateVisual(dt);if(car.impactState)persist(false);},
  cameraVelocity:()=>{
   if(!driving)return null;
   const c=Math.cos(car.angle),s=Math.sin(car.angle);
   const launch=input.performance&&!input.handbrake&&car.speed>0&&car.speed<85
    ?Math.min(22,Math.max(0,(visual?.acceleration||0)*.12)):0;
   return{x:(car.driveVelocityX??car.speed*c)+c*launch,y:(car.driveVelocityY??car.speed*s)+s*launch};
  },
  audioState:()=>{ensure();return{x:car.x,y:car.y,speed:car.speed,engine:car.engine,driving,
   acceleration:visual?.acceleration||0,burnout:car.burnout,slip:visual?.slip||0,
   throttle:!proxy.__carSpace&&(car.speed<0?input.down&&!input.up:(input.up||input.performance)&&!input.down&&!input.handbrake)};},
  active:()=>driving,speed:()=>car?.speed||0,position:()=>{ensure();return {x:car.x,y:car.y};},
  blocksWalker:(x,y,r)=>{ensure();return !driving&&obbHitsRect(car.x,car.y,car.angle,{x:x-r,y:y-r,w:r*2,h:r*2});},
  overlapsTraffic:tc=>{ensure();if(Math.abs(car.x-tc.x)>180||Math.abs(car.y-tc.y)>180)return false;if(Number.isFinite(tc.angle)&&window.ROOKIE_CITY_TRAFFIC)return window.ROOKIE_CITY_TRAFFIC.overlap({x:car.x,y:car.y,angle:car.angle,length:96,width:48},tc);const h=tc.dir==='left'||tc.dir==='right',w=h?(tc.kind==='delivery'?104:86):38,l=h?38:(tc.kind==='delivery'?104:86);return obbHitsRect(car.x,car.y,car.angle,{x:tc.x-w/2,y:tc.y-l/2,w,h:l});},
  yields:tc=>{ensure();const dx=car.x-tc.x,lateral=Math.abs(Math.sin(car.angle))*48+Math.abs(Math.cos(car.angle))*24+19;return Math.abs(car.y-tc.y)<lateral&&Math.abs(dx)<165&&(tc.dir==='left'?dx<0:dx>0);},
  suspend:()=>{ensure();if(driving){car.speed=0;car.engine=false;clearMotion();interact();if(driving)return false;}reset();persist();return true;},
  snapshot:()=>{ensure();return {...car,driving,collisions,saveError,assetReady:image.complete&&image.naturalWidth>0,count:1,visual:visual?V.inspect(visual):null,art:V?.status()};},
  collisionAt:(x,y,a,trace)=>{ensure();return collides(x,y,a,trace);}
 });
}};
})();
