/* Jay's single locomotion renderer: shared by campaign and connected city.
   Frame preparation belongs in tools/, never in the animation loop. */
(function(){
 'use strict';
 const rows={down:0,left:1,right:2,up:3},actors=new Map(),images={};
 for(const mode of ['walk','run']){const im=new Image();im.src='./assets/jay-v117/jay-'+mode+'.webp?v=1';images[mode]=im;}
 // V126: isolated pre-cleaned RUN art for connected-city Jay only. Original campaign sheets remain intact.
 const connectedRun=new Image();connectedRun.src='./assets/v126-jay/jay-run-clean.png?v=run-clean-1';
 const optionC=new Image();
 const starter=new Image();
 const approvedRun=new Image(),approvedWalk=new Image(),approvedIdle=new Image();
 if(window.ROOKIE_MAIN_CITY_ACTIVE){
  optionC.src='./assets/jay-option-c/locomotion.png';
  starter.src='./assets/jay-option-c/starter-locomotion.png?v=a01b2aa35faa';
  approvedRun.src='./assets/jay-option-c/run-approved.png';
  approvedWalk.src='./assets/jay-option-c/walk-approved.png';
  approvedIdle.src='./assets/jay-option-c/idle-highres.png';
 }
 const compass=['down','down-right','right','up-right','up','up-left','left','down-left'];
 // Source-space pelvis X, ground Y, and reference body height in atlas row order.
 // Loko 2026-12-09: run-approved.png is now the REGISTERED Option C atlas —
 // every frame was re-measured, scaled to a uniform 292px body, grounded on
 // y=316 and centred on x=128, so all rows share one anchor. Do not re-derive
 // per-row values from the old unregistered art (that spread caused the bobbing).
 const runAnchors=[
  [128,316,292],[128,316,292],[128,316,292],[128,316,292],
  [128,316,292],[128,316,292],[128,316,292],[128,316,292]
 ];
 const optionHeights=[
  [121,121,121,121,121,121,121,121],
  [111,110,113,115,115,115,113,114],
  [111,104,107,100,115,109,109,112],
  [131,131,132,132]
 ];
 // Offline-measured actor bounds exclude adjacent-row bleed.
 const frameClips={"walk":[[25,15,77,109],[25,15,78,109],[25,15,77,109],[26,15,76,109],[25,15,77,109],[26,15,76,109],[26,15,78,109],[26,15,76,109],[27,15,75,109],[26,13,75,111],[26,13,76,111],[26,15,76,109],[26,15,76,109],[26,15,75,109],[26,15,76,109],[26,15,76,109],[27,15,75,109],[27,15,75,109],[26,14,76,110],[25,15,77,109],[26,15,76,109],[26,15,76,109],[26,15,76,109],[25,15,77,109],[26,15,76,109],[26,15,76,109],[26,15,76,109],[25,10,78,114],[26,11,76,113],[25,11,77,113],[25,11,77,113],[26,11,76,113],[25,11,77,113],[25,11,77,113],[26,12,76,112],[26,11,76,113]],"run":[[32,31,64,93],[43,30,66,94],[31,32,68,92],[31,30,65,94],[32,32,66,92],[31,32,67,92],[31,31,67,93],[32,31,65,93],[30,23,69,101],[30,23,75,101],[30,24,75,100],[30,25,77,99],[30,24,74,100],[29,25,78,99],[29,24,74,100],[29,24,72,100],[31,12,65,101],[37,12,72,101],[36,11,73,102],[30,13,79,99],[24,12,74,102],[23,12,76,101],[24,12,76,102],[27,13,72,101],[32,20,64,104],[31,21,65,103],[32,24,65,100],[33,28,63,96],[31,21,64,103],[31,23,65,101],[31,21,67,103],[31,21,65,103]]};
 let shift=false,toggle=false;
 function excluded(){const h=window.HARBOR;return !!(h?.outbreak?.active()||h?.academy?.active());}
 function eligible(){return !excluded()&&(!window.HARBOR?.profiles||window.HARBOR.profiles.current()==='jay');}
 function controls(){document.querySelectorAll('[data-jay-run]').forEach(b=>{b.setAttribute('aria-pressed',String(toggle));b.textContent=toggle?'WALK':'RUN';});}
 function resetInput(){shift=false;toggle=false;controls();for(const a of actors.values()){a.moving=false;a.mode='idle';}}
 window.addEventListener('keydown',e=>{if(e.key==='Shift'&&eligible())shift=true;});
 window.addEventListener('keyup',e=>{if(e.key==='Shift')shift=false;});
 window.addEventListener('blur',resetInput);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput();});
 function update(id,input,dt){
  dt=Math.max(0,Math.min(.05,dt||0));let a=actors.get(id);
  const step=a?Math.hypot(input.x-a.x,input.y-a.y):0;
  if(!a||a.map!==input.map||step>Math.max(36,dt*1300)){a={...input,phase:0,mode:'idle',moving:false};actors.set(id,a);return a;}
  const moving=dt>0&&step>.015,connected=id==='connected-jay';
  // V126: don't flicker between walk/run under acceleration or near collisions.
  // Source eight-frame running art was rushing by ~15fps at full speed;
  // ~10.5fps makes complete leg swing/foot plants readable at phone scale.
  const mode=moving?(input.run&&step/dt>(connected?155:235)?'run':'walk'):'idle';
  const heading=moving?compass[(Math.round((Math.PI/2-Math.atan2(input.y-a.y,input.x-a.x))/(Math.PI/4))+8)%8]:a.heading;
  if(moving)a.phase+=step/(mode==='run'?(connected?31:22):18);
  Object.assign(a,input,{mode,moving,heading});return a;
 }
 function pose(a){const row=rows[a.dir]??0;return {mode:a.mode==='run'?'run':'walk',row,col:a.mode==='idle'?0:Math.floor(a.phase||0)%8+(a.mode==='run'?0:1)};}
 function draw(g,id,input){
  const prior=actors.get(id),a={...(prior?.map===input.map?prior:{mode:'idle',phase:0}),...input};
  if(window.ROOKIE_MAIN_CITY_ACTIVE&&!excluded()&&starter.naturalWidth){
   const facing=Math.max(0,compass.indexOf(a.heading||a.dir));
   const run=a.mode==='run';
   g.save();
   g.imageSmoothingEnabled=false;
   g.fillStyle='rgba(6,15,24,.28)';
   g.beginPath();g.ellipse(a.x,a.y+2,14,5,0,0,Math.PI*2);g.fill();
   const walk=a.mode==='walk';
   const highRes=id==='connected-jay'?(run?approvedRun:walk?approvedWalk:approvedIdle):null;
   if(highRes?.naturalWidth){
    const [anchorX,anchorY,height]=run?runAnchors[facing]:[128,316,292],scale=54/height;
    const phase=a.phase||0;
    const frame=run?Math.floor(phase*1.1625)%6:walk?Math.floor(phase*1.12)%8:facing;
    const row=run||walk?facing:0;
    const x=Math.round(a.x*2)/2,y=Math.round(a.y*2)/2;
    g.drawImage(highRes,frame*256,row*342,256,342,x-anchorX*scale,y+1-anchorY*scale,256*scale,342*scale);
   }else{
    const step=Math.floor((a.phase||0)*(run?2.325:1.12))%(run?12:8);
    const frame=run?9+step:a.mode==='walk'?1+step:0;
    g.drawImage(starter,frame*96,facing*96,96,96,Math.round(a.x)-48,Math.round(a.y)-75,96,96);
   }
   g.restore();
   return true;
  }
  if(window.ROOKIE_MAIN_CITY_ACTIVE&&!excluded()&&optionC.naturalWidth){
   const dir=Math.max(0,compass.indexOf(a.heading||a.dir)),step=Math.floor(a.phase||0);
   const row=a.mode==='run'?2:a.mode==='walk'?(dir===0?3:1):0,col=row===3?step%4:dir;
   const height=optionHeights[row][col],scale=(row===2?52:54)/height,span=144*scale;
   const left=a.x-span/2,top=a.y+1-height*scale,sx=col*144,sy=row*144+140-height;
   g.save();g.imageSmoothingEnabled=false;g.fillStyle='rgba(6,15,24,.28)';
   g.beginPath();g.ellipse(a.x,a.y+2,14,5,0,0,Math.PI*2);g.fill();
   if(row===1||row===2){
    // The direction board has one stride per facing. Articulate the loaded
    // silhouette in place, keeping the ground contact independent of stride.
    const stride=Math.sin((a.phase||0)*Math.PI*.9),split=Math.round(height*.62);
    g.drawImage(optionC,sx,sy,144,split,left,top-Math.abs(stride),span,split*scale+Math.abs(stride));
    g.drawImage(optionC,sx,sy+split,144,height-split,left+stride*1.7,top+split*scale,span,(height-split)*scale);
   }else g.drawImage(optionC,sx,sy,144,height,left,top,span,height*scale);
   g.restore();return true;
  }
  let p=pose(a),im=(p.mode==='run'&&id==='connected-jay'&&connectedRun.complete&&connectedRun.naturalWidth)?connectedRun:images[p.mode];
  if(!im.complete||!im.naturalWidth){p={mode:'walk',row:rows[a.dir]??0,col:0};im=images.walk;}
  // Claim the player slot while decoding: never switch Jay's identity to a legacy sprite.
  if(!im.complete||!im.naturalWidth)return true;
  const w=im.naturalWidth/(p.mode==='walk'?9:8),h=im.naturalHeight/4;
  g.save();g.imageSmoothingEnabled=false;g.fillStyle='rgba(6,15,24,.28)';g.beginPath();g.ellipse(a.x,a.y+2,14,5,0,0,Math.PI*2);g.fill();
  const clip=frameClips[p.mode][p.row*(p.mode==='walk'?9:8)+p.col];
  const [cx,cy,cw,ch]=clip,sx=64/w,sy=64/h;
  // V128: the cleaned connected-city RUN atlas has a visibly smaller painted
  // silhouette inside each 128px cell (roughly 93px high versus 109px walking).
  // Normalize *only* connected-city RUN artwork around the grounded foot anchor.
  // The world/camera zoom, player collision and original campaign render remain
  // unchanged; no mode switch may cause a shrinking character or a bouncing foot.
  const isConnectedRun=id==='connected-jay'&&p.mode==='run'&&im===connectedRun;
  const scaleX=isConnectedRun?1.18:1,scaleY=isConnectedRun?1.17:1;
  const destX=a.x+(-32+cx*sx)*scaleX;
  const destY=a.y+1+(-62+cy*sy)*scaleY;
  g.drawImage(im,p.col*w+cx,p.row*h+cy,cw,ch,destX,destY,cw*sx*scaleX,ch*sy*scaleY);
  g.restore();return true;
 }
 function advanceSpeed(speed,target,dt){dt=Math.max(0,Math.min(.05,dt||0));const e=Math.exp(-dt/.10);return {speed:target+(speed-target)*e,distance:target*dt+(speed-target)*.10*(1-e)};}
 function addButton(parent,id){if(!parent||document.getElementById(id))return;const b=document.createElement('button');b.type='button';b.id=id;b.dataset.jayRun='';b.textContent='RUN';b.setAttribute('aria-label','Toggle running');b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{toggle=!toggle;controls();});parent.appendChild(b);if(id==='v117CampaignRun')b.hidden=true;}
 function ready(){addButton(document.querySelector('.v115-campus-tools'),'v117ConnectedRun');addButton(document.getElementById('walkJoystick')?.parentElement,'v117CampaignRun');}
 document.addEventListener('DOMContentLoaded',ready);
 window.ROOKIE_JAY={eligible,excluded,requestRun:()=>eligible()&&(shift||toggle),update,draw,pose,advanceSpeed,
  control(id,show){let b=document.getElementById(id);if(!b){ready();b=document.getElementById(id);}if(b)b.hidden=!show;},reset:resetInput,
  snapshot:id=>actors.has(id)?{...actors.get(id)}:null,
  ready:()=>Object.values(images).every(im=>im.complete&&im.naturalWidth),setup:ready};
})();
