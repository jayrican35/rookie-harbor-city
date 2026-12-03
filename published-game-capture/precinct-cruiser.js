/* Connected-world adapter. The builder inserts the ORIGINAL updateCar controller.
 * No campaign-car mutation, legacy map transitions, second clock or Zombie hooks.
 */
(function(){
'use strict';
const H=window.HARBOR,SPAWN=Object.freeze({x:1760,y:1568,angle:Math.PI/2});
const controllerFactory=/* CANONICAL_CONTROLLER */null;
function valid(v){return !!v&&v.id==='precinct-unit-9'&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.angle)&&v.x>=-3100&&v.x<=9656&&v.y>=0&&v.y<=4680;}
function restored(v){return {...(valid(v)?{x:v.x,y:v.y,angle:v.angle}:SPAWN),id:'precinct-unit-9',map:'harbor-main',speed:0,engine:false,lightMode:['off','red','blue','alternating'].includes(v?.lightMode)?v.lightMode:'off'};}
H.connectedCruiser={install({campus,modal,blocked,actors,clearInput,roadContact}){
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
  <div class="drive-meta">
   <output aria-live="off">
    <span class="drive-keyboard"></span>
    <span class="drive-speed"><strong>0</strong><small>MPH</small><small class="drive-reverse" hidden>R</small></span>
   </output>
   <button id="connectedCruiserLight" type="button">
    <span>Lights</span><small>Off</small>
   </button>
  </div>
  <div class="drive-primary">
   <button type="button" data-car="left" aria-label="Hold to steer left"><span class="drive-chevron" aria-hidden="true"></span><span class="drive-legacy-arrow" aria-hidden="true">◀</span></button>
   <button type="button" data-car="right" aria-label="Hold to steer right"><span class="drive-chevron" aria-hidden="true"></span><span class="drive-legacy-arrow" aria-hidden="true">▶</span></button>
   <button type="button" data-car="brake" aria-label="Hold to stop">Stop</button>
   <button type="button" data-car="down" aria-label="Hold to brake, then reverse">Brake<small>Reverse</small></button>
   <button type="button" data-car="up" aria-label="Hold to accelerate">Gas</button>
  </div>
  <div class="drive-performance">
   <button type="button" data-car="performance" aria-label="Hold for full acceleration"><span class="drive-touch-label">Boost</span><span class="drive-keyboard-label">Accelerator</span></button>
   <button type="button" data-car="handbrake" aria-label="Hold the handbrake">Handbrake</button>
  </div>`;
 const lightButton=controls.querySelector('#connectedCruiserLight');
 const lightLabel=lightButton.querySelector('small');
 const keyboardLabel=controls.querySelector('.drive-keyboard');
 const speedLabel=controls.querySelector('.drive-speed strong');
 const reverseBadge=controls.querySelector('.drive-reverse');
 function showLightMode(){
  const mode=car?.lightMode||'off';
  lightLabel.textContent=mode==='alternating'?'Flash':mode;
  lightButton.dataset.mode=mode;
  lightButton.setAttribute('aria-label','Cycle lights. Current mode: '+mode);
 }
 function updateReadout(){
  const speed=String(Math.round(Math.abs(car.speed)*.22));
  const reverse=car.speed<-3;
  if(speedLabel.textContent!==speed)speedLabel.textContent=speed;
  reverseBadge.hidden=!reverse;
  const hint=(reverse?'REVERSE · ':'UNIT 9 · ')+speed+' mph · E / Exit · Shift: accelerator · Space: handbrake'+(saveError?' · Save unavailable':'');
  if(keyboardLabel.textContent!==hint)keyboardLabel.textContent=hint;
 }
 modal.appendChild(controls);
 const style=document.createElement('style');style.textContent=`
 #connectedDriveControls{position:absolute;bottom:22px;left:20px;right:20px;pointer-events:none;z-index:18;color:#fff0c5;font:700 13px system-ui}
 #connectedDriveControls[hidden]{display:none}#connectedDriveControls output{display:block;text-align:center;text-shadow:1px 2px #102238;margin-bottom:12px}
 #connectedDriveControls>div{display:flex;gap:6px;justify-content:space-between}#connectedDriveControls button{pointer-events:auto;touch-action:none;flex:1;min-width:40px;min-height:66px;background:#193c50ed;color:#fff0c5;border:3px solid #d9bc77;border-radius:18px;font:800 12px system-ui;box-shadow:0 4px #0b2332}
 #connectedDriveControls .drive-meta{align-items:center;margin-bottom:10px}#connectedDriveControls .drive-meta output{flex:1;margin:0;font-size:11px}#connectedDriveControls #connectedCruiserLight{flex:0 0 96px;min-height:32px;border-width:2px;border-radius:10px;font-size:10px}
 #connectedDriveControls .drive-performance{margin-top:6px}#connectedDriveControls .drive-performance button{min-height:48px;font-size:clamp(11px,3.4vw,14px)}
 #connectedDriveControls button.held{background:#b58b35;color:#102238}body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusPad,body.v116-play-mode #v115Campus.connected-cruiser-driving #v125CampusSprint{display:none!important}
 body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract{top:auto!important;bottom:211px!important;right:16px!important;transform:none!important;z-index:30!important}
 @media(min-width:900px){#connectedDriveControls{left:calc(50% - 270px);right:calc(50% - 270px)}}
  #connectedDriveControls .drive-speed,#connectedDriveControls .drive-touch-label,#connectedDriveControls .drive-chevron{display:none}
 #connectedDriveControls .drive-primary small,#connectedDriveControls #connectedCruiserLight small{font:inherit}
 #connectedDriveControls #connectedCruiserLight{text-transform:uppercase}
 #connectedDriveControls #connectedCruiserLight small::before{content:": "}
 @media (max-width:760px), (pointer:coarse) and (max-height:550px) {
  #v115Campus.connected-cruiser-driving {
   --drive-edge-left:max(12px,env(safe-area-inset-left,0px));
   --drive-edge-right:max(12px,env(safe-area-inset-right,0px));
   --drive-bottom:calc(10px + env(safe-area-inset-bottom,0px));
   --drive-pedal-height:clamp(57px,9vh,70px);
   --drive-surface:#171f29f7;
   --drive-border:#d0e2ff33;
   --drive-text:#f4fbff;
   --drive-font:system-ui,sans-serif;
  }
  #connectedDriveControls {
   left:var(--drive-edge-left);
   right:var(--drive-edge-right);
   bottom:var(--drive-bottom);
   display:grid;
   grid-template-columns:repeat(2,minmax(0,1fr)) minmax(12px,4vw) repeat(2,minmax(0,1fr));
   grid-template-rows:44px 44px var(--drive-pedal-height);
   grid-template-areas:"lights lights speed hand hand" "stop . . . boost" "left right . down up";
   gap:6px;
   align-items:stretch;
   color:var(--drive-text);
   font-family:var(--drive-font);
  }
  #connectedDriveControls>div{display:contents}
  #connectedDriveControls output {
   grid-area:speed;
   place-self:center;
   padding:4px 9px;
   min-width:73px;
   border:1px solid var(--drive-border);
   border-radius:18px;
   background:var(--drive-surface);
   color:var(--drive-text);
   text-shadow:none;
  }
  #connectedDriveControls .drive-keyboard,#connectedDriveControls .drive-keyboard-label,#connectedDriveControls .drive-legacy-arrow{display:none}
  #connectedDriveControls .drive-speed{display:flex;align-items:baseline;justify-content:center;gap:4px;white-space:nowrap}
  #connectedDriveControls .drive-speed strong{font-size:24px;line-height:1;font-variant-numeric:tabular-nums}
  #connectedDriveControls .drive-speed small{font-size:10px;font-weight:700;color:#bdd7e0}
  #connectedDriveControls .drive-speed .drive-reverse{color:#ffd593}
  #connectedDriveControls button,
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract {
   min-width:44px;
   min-height:44px;
   margin:0;
   padding:4px;
   border:1px solid var(--drive-border);
   border-radius:14px;
   background:var(--drive-surface);
   color:var(--drive-text);
   font:700 14px/1 var(--drive-font);
   box-shadow:0 2px 8px #06131b50;
   -webkit-tap-highlight-color:transparent;
   user-select:none;
  }
  #connectedDriveControls button small{display:block;margin-top:4px;font-size:11px;color:#bdd7e0}
  #connectedDriveControls button:focus-visible,
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract:focus-visible{outline:2px solid #eafaff;outline-offset:2px}
  #connectedDriveControls #connectedCruiserLight{
   grid-area:lights;
   justify-self:start;
   align-self:start;
   display:flex;
   align-items:center;
   gap:6px;
   min-height:44px;
   padding:0 10px;
   border:1px solid var(--drive-border);
   border-radius:14px;
   font-size:13px;
   text-transform:none;
  }
  #connectedDriveControls #connectedCruiserLight small{
   margin:0;
   padding:4px 5px;
   color:#d1e0e7;
   border-radius:5px;
   background:#aacbd32b;
   text-transform:capitalize;
  }
  #connectedDriveControls #connectedCruiserLight small::before{content:none}
  #connectedDriveControls #connectedCruiserLight[data-mode="red"] small{color:#ffc7bf;background:#702b32}
  #connectedDriveControls #connectedCruiserLight:is([data-mode="blue"],[data-mode="alternating"]) small{color:#d5f2ff;background:#255b7e}
  #connectedDriveControls [data-car="brake"]{grid-area:stop}
  #connectedDriveControls [data-car="handbrake"]{grid-area:hand;justify-self:end;padding-inline:12px}
  #connectedDriveControls [data-car="performance"]{grid-area:boost}
  #connectedDriveControls .drive-touch-label{display:inline}
  #connectedDriveControls [data-car="left"]{grid-area:left}
  #connectedDriveControls [data-car="right"]{grid-area:right}
  #connectedDriveControls [data-car="down"]{grid-area:down}
  #connectedDriveControls [data-car="down"] small{font-size:11px;color:#f4c5be}
  #connectedDriveControls [data-car="up"]{grid-area:up}
  #connectedDriveControls .drive-chevron{display:inline-block;width:12px;height:12px;border:solid currentColor;border-width:0 3px 3px 0;transform:rotate(-45deg)}
  #connectedDriveControls [data-car="left"] .drive-chevron{transform:rotate(135deg)}
  #connectedDriveControls button.held{background:#b8e3f2;color:#10242e;border-color:#f2fbff}
  #connectedDriveControls [data-car="down"].held small{color:#193344}
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract{
   bottom:calc(var(--drive-bottom) + var(--drive-pedal-height) + 6px)!important;
   right:auto!important;
   left:calc(50% + (var(--drive-edge-left) - var(--drive-edge-right))/2);
   translate:-50% 0;
   width:auto;
   height:44px;
   min-height:44px!important;
   padding-inline:14px;
  }

  #connectedDriveControls button,
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract {
   --control-fill:var(--drive-surface);
   --control-stroke:var(--drive-border);
   --control-ink:#f2f6ff;
   --control-pressed:#dbe9ff;
   background:var(--control-fill);
   color:var(--control-ink);
   border:1px solid var(--control-stroke);
   box-shadow:0 3px 10px #080c1470,inset 0 1px #ffffff14;
   font-size:13px;
   font-weight:650;
   letter-spacing:.01em;
  }
  #connectedDriveControls .drive-primary button,
  #connectedDriveControls .drive-performance button {
   display:grid;
   align-content:center;
   justify-items:center;
  }
  #connectedDriveControls output {
   border-radius:999px;
   padding:6px 10px;
   background:#101721fa;
   box-shadow:0 3px 10px #080c1466;
  }
  #connectedDriveControls .drive-speed strong {font-size:25px;letter-spacing:-.06em}
  #connectedDriveControls .drive-speed small {color:#c5d3e8;font-size:9px;letter-spacing:.08em}
  #connectedDriveControls .drive-reverse {padding:2px 4px;border-radius:4px;background:#61432c}
  #connectedDriveControls #connectedCruiserLight,
  #connectedDriveControls [data-car="handbrake"],
  #connectedDriveControls [data-car="brake"],
  #connectedDriveControls [data-car="performance"],
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract {border-radius:999px}
  #connectedDriveControls #connectedCruiserLight {gap:5px;padding:0 9px}
  #connectedDriveControls #connectedCruiserLight small {
   color:#d4dbe7;
   background:#ffffff12;
   border-radius:999px;
   padding:3px 6px;
   font-size:10px;
  }
  #connectedDriveControls [data-car="left"],
  #connectedDriveControls [data-car="right"] {
   --control-fill:#212d3bee;
   --control-stroke:#c1d8ff55;
  }
  #connectedDriveControls [data-car="left"] {border-radius:20px 7px 7px 20px}
  #connectedDriveControls [data-car="right"] {border-radius:7px 20px 20px 7px}
  #connectedDriveControls .drive-chevron {
   width:15px;
   height:15px;
   margin-inline-start:-3px;
   border-width:0 2px 2px 0;
  }
  #connectedDriveControls [data-car="left"] .drive-chevron {margin-inline-start:3px}
  #connectedDriveControls [data-car="down"] {
   --control-fill:#311e2bf7;
   --control-stroke:#e3a3bc85;
   --control-ink:#fff3f7;
   --control-pressed:#ffd0df;
   border-radius:19px;
  }
  #connectedDriveControls [data-car="down"] small {margin-top:3px;color:#f9c7db;font-size:10px}
  #connectedDriveControls [data-car="up"] {
   --control-fill:#b7f6d4;
   --control-stroke:#d6ffe9;
   --control-ink:#0f3024;
   --control-pressed:#73ddaa;
   border-radius:19px;
   font-size:16px;
   font-weight:750;
  }
  #connectedDriveControls [data-car="down"]::before,
  #connectedDriveControls [data-car="up"]::before {
   content:"";
   width:17px;
   height:12px;
   margin-bottom:3px;
   border:1.5px solid currentColor;
   border-radius:3px;
   background:linear-gradient(currentColor,currentColor) 4px center/1px 6px no-repeat,
              linear-gradient(currentColor,currentColor) right 4px center/1px 6px no-repeat;
  }
  #connectedDriveControls [data-car="up"]::before {width:12px;height:17px}
  #connectedDriveControls [data-car="brake"] {--control-ink:#ffd8a8}
  #connectedDriveControls [data-car="performance"] {--control-fill:#202f51f7;--control-ink:#d7e4ff}
  #connectedDriveControls [data-car].held,
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract:active {
   background:var(--control-pressed);
   border-color:var(--control-pressed);
   color:#12212f;
   box-shadow:inset 0 0 0 2px #172c392a;
  }
  #connectedDriveControls [data-car="down"].held small {color:#48212c}
  #connectedDriveControls #connectedCruiserLight:active {box-shadow:inset 0 0 0 2px #dbe9ff80}
  #v115Campus.connected-cruiser-driving #v116Dialogue {
   bottom:calc(var(--drive-bottom) + var(--drive-pedal-height) + 108px);
   z-index:19;
  }
 }
 @media (orientation:landscape) and (max-height:550px) and (pointer:coarse) {
  #connectedDriveControls {
   grid-template-columns:repeat(2,86px) minmax(12px,1fr) repeat(2,86px);
   grid-template-areas:"lights lights speed hand hand" "stop . . . boost" "left right . down up";
  }
  body.v116-play-mode #v115Campus.connected-cruiser-driving #v115CampusInteract{
   left:calc(var(--drive-edge-left) + 86px + 6px);
   translate:none;
   width:86px;
  }
 }
`;document.head.appendChild(style);
 function eligible(){return campus.open&&!H.academy?.active()&&!H.outbreak?.active();}
 function clearMotion(){if(car){car.driveVelocityX=car.driveVelocityY=car.lateralSpeed=car.slipAngle=car.tractionLoss=car.tractionRecovery=car.handbrakeDirection=car.slideRecovery=0;car.rearWheelSlip=car.rearWheelSpeed=0;car.drifting=car.burnout=car.wasHandbraking=false;}}
 function reset(){lightHeld=false;heldKeys.clear();heldPointers.clear();Object.keys(input).forEach(k=>input[k]=false);proxy.__carSpace=false;controls.querySelectorAll('button').forEach(b=>b.classList.remove('held'));}
 function ensure(){if(eligible()&&!loading){loading=true;V?.load();image.src='./assets/police-driving/cruiser-16-source.png';}if(owner===state)return;owner=state;car=restored(state.connectedCruiser);visual=V?.create();driving=false;reset();show();update=controllerFactory(car,input,proxy,collides,()=>persist(false),impact=>{collisions++;if(lastContact&&impact>3)window.ROOKIE_BANTER?.contact(lastContact,'vehicle-contact',performance.now());});}
 function persist(force=true){if(!owner||owner!==state||!eligible())return false;if(!force&&Date.now()-lastSave<700)return true;lastSave=Date.now();state.connectedCruiser={id:car.id,x:car.x,y:car.y,angle:car.angle,lightMode:car.lightMode};saveError=H.save()===false;if(saveError)message('Your cruiser could not be saved. Keep this page open and export your save from Menu.');return !saveError;}
 function collides(x,y,angle){
  lastContact=null;
  const c=Math.cos(angle),s=Math.sin(angle);
  // Cover the complete 96×48 footprint, using the SAME solid/water/traffic gate.
  for(const lx of [-40,-20,0,20,40])for(const ly of [-16,0,16])if(blocked(x+lx*c-ly*s,y+lx*s+ly*c,9,true,true,!!H.cityCollisions))return true;
  for(const a of actors())if(obbHitsRect(x,y,angle,{x:a.x-11,y:a.y-11,w:22,h:22})){lastContact=a;return true;}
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
 lightButton.onclick=()=>{if(driving)cycleLights();};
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
  active:()=>driving,position:()=>{ensure();return {x:car.x,y:car.y};},
  blocksWalker:(x,y,r)=>{ensure();return !driving&&obbHitsRect(car.x,car.y,car.angle,{x:x-r,y:y-r,w:r*2,h:r*2});},
  overlapsTraffic:tc=>{ensure();if(Math.abs(car.x-tc.x)>180||Math.abs(car.y-tc.y)>180)return false;if(Number.isFinite(tc.angle)&&window.ROOKIE_CITY_TRAFFIC)return window.ROOKIE_CITY_TRAFFIC.overlap({x:car.x,y:car.y,angle:car.angle,length:96,width:48},tc);const h=tc.dir==='left'||tc.dir==='right',w=h?(tc.kind==='delivery'?104:86):38,l=h?38:(tc.kind==='delivery'?104:86);return obbHitsRect(car.x,car.y,car.angle,{x:tc.x-w/2,y:tc.y-l/2,w,h:l});},
  yields:tc=>{ensure();const dx=car.x-tc.x,lateral=Math.abs(Math.sin(car.angle))*48+Math.abs(Math.cos(car.angle))*24+19;return Math.abs(car.y-tc.y)<lateral&&Math.abs(dx)<165&&(tc.dir==='left'?dx<0:dx>0);},
  suspend:()=>{ensure();if(driving){car.speed=0;car.engine=false;clearMotion();interact();if(driving)return false;}reset();persist();return true;},
  snapshot:()=>{ensure();return {...car,driving,collisions,saveError,assetReady:image.complete&&image.naturalWidth>0,count:1,visual:visual?V.inspect(visual):null,art:V?.status()};},
  collisionAt:(x,y,a)=>{ensure();return collides(x,y,a);}
 });
}};
})();
