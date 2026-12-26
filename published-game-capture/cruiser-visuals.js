/* One render-only adapter shared by Unit 9 and its angle inspector.
 * Reads vehicle position/heading; never owns input, physics, collision or camera.
 */
(function(){
'use strict';
const TAU=Math.PI*2,HYST=Math.PI/180*.7;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const assets={status:'idle',manifest:null,image:null,error:null};let pending=null,trafficAtlas=null;
const damageTiles=new Map(),WORK_SLOTS=48;
const PREVIOUS='./assets/police-driving/interceptor/',IMPORTED='./assets/police-driving/interceptor-true/',PATROL='./assets/police-driving/interceptor-puerto-rico/',ILLUSTRATED='./assets/police-driving/interceptor-illustrated/',RIGID='./assets/police-driving/interceptor-rigid/';
function loadAtlas(root){
 return fetch(root+'manifest.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Cruiser manifest '+r.status);return r.json();}).then(m=>{
  const count=m.directionCount,step=360/count;
  if(![16,32,128].includes(count)||m.frames.length!==count||m.vehicleId!=='precinct-unit-9'||!m.frames.every((f,i)=>
   f.index===i&&f.angleDegrees===i*step&&Math.abs(f.angleRadians-i*TAU/count)<1e-6&&
   f.rect[2]===m.cellSize[0]&&f.rect[3]===m.cellSize[1]&&f.anchor[0]===m.anchor[0]&&f.anchor[1]===m.anchor[1]))throw Error('Invalid cruiser atlas geometry');
  return new Promise((resolve,reject)=>{const im=new Image();im.decoding='async';im.onload=()=>{if(!m.frames.every(f=>f.rect[0]>=0&&f.rect[1]>=0&&f.rect[0]+f.rect[2]<=im.naturalWidth&&f.rect[1]+f.rect[3]<=im.naturalHeight))return reject(Error('Cruiser atlas dimensions do not match its manifest'));resolve({m,im});};im.onerror=()=>reject(Error('Cruiser atlas unavailable'));im.src=root+m.atlas+(m.atlasSha256?'?v='+m.atlasSha256:'');});
 });
}
function load(root){
 if(pending)return pending;
 assets.status='loading';
 const choice=window.location&&new URLSearchParams(window.location.search).get('cruiserArt');
 const selected=root||(choice==='previous'?PREVIOUS:choice==='imported'?IMPORTED:choice==='flag-blue'?PATROL:choice==='illustrated'?ILLUSTRATED:RIGID);
 const request=loadAtlas(selected).catch(error=>{
  if(root||selected===PREVIOUS)throw error;
  assets.error=error.message;
  const fallbacks=[RIGID,ILLUSTRATED,PATROL,IMPORTED,PREVIOUS];
  return fallbacks.slice(fallbacks.indexOf(selected)+1).reduce(
   (request, fallback)=>request.catch(()=>loadAtlas(fallback)),Promise.reject(error));
 });
 pending=request.then(({m,im})=>{assets.manifest=m;assets.image=im;trafficAtlas=Object.freeze({manifest:m,image:im});assets.status='ready';return true;})
  .catch(error=>{assets.status='fallback';assets.error=error.message;return false;});
 return pending;
}
function create(){
 return {angle:null,index:null,directions:0,time:0,pitch:0,roll:0,brake:0,acceleration:0,slip:0,
  draws:0,frameChanges:0,jolt:0,joltAge:0,reverse:0,exhaustClock:0,dustClock:0,effects:[],pool:[],previous:null,rear:null,fxTime:0,hazeClock:0,puffSide:0,lastDraw:null};
}
function emit(v,kind,a,b,load,road,life){
 const e=v.pool.pop()||(v.effects.length>=72?v.effects.shift():{});
 Object.assign(e,{kind,a,b,load,road,life,max:life});
 v.effects.push(e);
}
function approach(value,target,rate,dt){return value+(target-value)*(1-Math.exp(-dt*rate));}
function rear(car,side){
 const m=assets.manifest,[back,track]=m?.rearTire||[30,19];
 const c=Math.cos(car.angle),s=Math.sin(car.angle),lateral=side*track;
 return {x:car.x-c*back-s*lateral,y:car.y+(-s*back+c*lateral)*(m?.groundScaleY||1)};
}
function update(v,car,dt,input={}){
 dt=clamp(dt||0,0,.05);v.time+=dt;
 const c=Math.cos(car.angle),s=Math.sin(car.angle);
 const vx=car.driveVelocityX??car.speed*c,vy=car.driveVelocityY??car.speed*s;
 const speed=Math.hypot(vx,vy),prior=v.previous;
 const displaced=prior&&Math.hypot(car.x-prior.x,car.y-prior.y)>18+dt*360;
 const continuous=dt>0&&prior&&!displaced;
 if(v.angle===null||displaced)v.angle=car.angle;
 v.angle+=wrap(car.angle-v.angle)*(1-Math.exp(-dt/.025));
 const manifest=assets.manifest;
 const fixed=manifest?.projection==='fixed-orthographic';
 if(fixed)v.angle=car.angle;
 const count=manifest?.directionCount||32,step=TAU/count;
 if(v.directions!==count){v.index=null;v.directions=count;}
 if(fixed||v.index===null||Math.abs(wrap(v.angle-v.index*step))>step/2+HYST){
  const i=((Math.round(v.angle/step)%count)+count)%count;
  if(v.index!==null&&i!==v.index)v.frameChanges++;
  v.index=i;
 }
 const longitudinal=continuous?(car.speed-prior.forward)/dt:0;
 const lateral=continuous?(-(vx-prior.vx)*s+(vy-prior.vy)*c)/dt:0;
 const deceleration=continuous?(prior.speed-speed)/dt:0;
 const braking=input.brake||(input.down&&car.speed>.1)||(input.up&&car.speed<-.1)||input.handbrake&&speed>6;
 v.reverse=approach(v.reverse,car.powertrain?.gear===-1||car.speed<-1?1:0,20,dt);
 v.joltAge+=dt;v.jolt*=Math.exp(-8*dt);
 v.acceleration=approach(v.acceleration,clamp(-deceleration,-240,220),12,dt);
 v.pitch=approach(v.pitch,clamp(longitudinal/155,-1,1),11,dt);
 v.roll=approach(v.roll,clamp(-lateral/205,-1,1),9,dt);
 v.brake=approach(v.brake,braking?clamp(.24+deceleration/165,.24,1):0,22,dt);
 const rearSpin=car.rearWheelSlip||0;
 v.slip=car.burnout?1:Math.max(rearSpin,clamp((Math.abs(car.lateralSpeed||0)-12)/35,0,1));
 (v.previous??={}).x=car.x;
 Object.assign(v.previous,{y:car.y,vx,vy,speed,forward:car.speed});
 if(displaced){v.pool.push(...v.effects);v.effects.length=0;v.rear=null;v.fxTime=0;}
 for(let i=v.effects.length-1;i>=0;i--){
  v.effects[i].life-=dt;
  if(v.effects[i].life<=0)v.pool.push(v.effects.splice(i,1)[0]);
 }
 if(car.condition?.zones.front>=2){
  v.hazeClock+=dt;
  const cadence=car.condition.zones.front===3 ? .19 : .42;
  if(v.hazeClock>=cadence){
   v.hazeClock=0;
   const y=(manifest?.groundScaleY||1);
   emit(v,'steam',{x:car.x+c*33,y:car.y+s*33*y-12},null,car.condition.disabled ? .8 : .48,true,1.15);
  }
 }
 if(car.engine&&car.condition?.zones.front<2){
  v.exhaustClock+=dt;
  const load=car.powertrain?.load||0;
  if(v.exhaustClock>.45-.22*load&&(load>.65||car.condition?.sputter)){
   v.exhaustClock=0;
   emit(v,'exhaust',{x:car.x-c*37,y:car.y-s*37*(manifest?.groundScaleY||1)-3},null,.24+.26*load,true,.56);
  }
 }
 if(continuous&&speed>50&&['dirt','gravel'].includes(car.tireSurface)){
  v.dustClock+=dt;
  if(v.dustClock>.14){
   v.dustClock=0;v.puffSide=1-v.puffSide;
   emit(v,'puff',rear(car,v.puffSide?1:-1),null,clamp(speed/210,.26,.72),false,.72);
  }
 }
 const brakeScrub=braking?clamp((deceleration-90)/100,0,.5):0;
 const load=car.burnout?1:Math.max(rearSpin*.8,Math.max(v.slip,brakeScrub)*clamp((speed-30)/80,0,1));
 if(load<.12||!continuous){v.rear=null;v.fxTime=0;return;}
 v.fxTime+=dt;
 if(v.rear&&v.fxTime<.05)return;
 const wheels=[rear(car,-1),rear(car,1)];
 if(v.rear){
  v.puffSide=1-v.puffSide;
  for(let i=0;i<2;i++){
  const a=v.rear[i],b=wheels[i],distance=Math.hypot(b.x-a.x,b.y-a.y);
  const road=!input.roadContact||input.roadContact(b.x,b.y);
  if(distance>=1&&distance<=25&&road&&(!input.roadContact||input.roadContact(a.x,a.y)))emit(v,'skid',a,b,load,road,4.5);
  if(load>.24&&i===v.puffSide&&(rearSpin>.35||car.burnout||distance>=1&&distance<=25))emit(v,'puff',b,null,load,road,road?.65:.90);
  }
 }
 v.rear=wheels;v.fxTime=0;
}
function impactEffect(v,event){
 if(event.closing<32)return;
 v.jolt=Math.min(1.5,event.closing/110);v.joltAge=0;
 const n=Math.min(8,Math.floor(event.closing/27));
 for(let i=0;i<n;i++){
  const angle=Math.atan2(event.normal.y,event.normal.x)+(i/n-.5)*1.65;
  const distance=11+i*2;
  emit(v,'impact',{x:event.x,y:event.y},
   {x:Math.cos(angle)*distance,y:Math.sin(angle)*distance},Math.min(1,event.closing/140),true,.26+i*.014);
 }
}
function effects(g,v,ground){
 g.save();for(const e of v.effects){
  if((e.kind==='skid')!==ground)continue;
  const a=e.life/e.max;
  if(e.kind==='skid'){g.strokeStyle='rgba(14,20,27,'+(a*e.load*.58)+')';g.lineWidth=1.4+e.load;g.beginPath();g.moveTo(e.a.x,e.a.y);g.lineTo(e.b.x,e.b.y);g.stroke();}
  else if(e.kind==='impact'){
   g.fillStyle='rgba(255,213,131,'+(a*e.load)+')';
   g.fillRect(Math.round(e.a.x+e.b.x*(1-a)),Math.round(e.a.y+e.b.y*(1-a)),2,1);
  }
  else if(e.kind==='steam'){
   g.fillStyle='rgba(191,201,204,'+(a*e.load*.42)+')';g.beginPath();
   g.ellipse(e.a.x+(1-a)*5,e.a.y-(1-a)*21,2+(1-a)*9,2+(1-a)*6,0,0,TAU);g.fill();
  }
  else if(e.kind==='exhaust'){
   g.fillStyle='rgba(161,176,186,'+(a*e.load*.18)+')';g.beginPath();
   g.ellipse(e.a.x,e.a.y-(1-a)*6,1+(1-a)*5,1+(1-a)*3,0,0,TAU);g.fill();
  }
  else{g.fillStyle=(e.road?'rgba(222,228,216,':'rgba(207,184,139,')+(a*e.load*.32)+')';g.beginPath();g.ellipse(e.a.x,e.a.y-(1-a)*8,2+(1-a)*5,1.5+(1-a)*3,0,0,TAU);g.fill();}
 }g.restore();
}
// Body-local paintwork projects through the same lens, angle and anchor as
// the original atlas. A cached silhouette mask hides all off-body fragments.
function project(m,f,x,y,z){
 const c=Math.cos(f.angleRadians),s=Math.sin(f.angleRadians),tilt=m.groundScaleY||.66;
 return [(x*c-y*s)/m.renderScale,((x*s+y*c)*tilt-z*Math.sqrt(1-tilt*tilt))/m.renderScale];
}
function bodyDetail(car,m,f){
 const d=car.condition,cosmetics=car.cosmetics;
 const trim=cosmetics?.trim==='silver',wheels=cosmetics?.wheels==='machined',badge=cosmetics?.badge==='traffic';
 if(!d?.stage&&!trim&&!wheels&&!badge)return null;
 const k=[f.index,d?.stage||0,d?.zones.front||0,d?.zones.rear||0,d?.zones.left||0,d?.zones.right||0,
  d?.components.headlights<53,d?.components.tailLights<53,trim,wheels,badge].join(':');
 if(damageTiles.has(k)){
  const tile=damageTiles.get(k);damageTiles.delete(k);damageTiles.set(k,tile);
  return tile;
 }
 const [w,h]=m.cellSize,[ax,ay]=f.anchor;
 // Recycle the oldest overlay canvas, keeping memory bounded during a full turn.
 let layer;
 if(damageTiles.size>=WORK_SLOTS){
  const old=damageTiles.keys().next().value;
  layer=damageTiles.get(old);damageTiles.delete(old);
 }else layer=Object.assign(document.createElement('canvas'),{width:w,height:h});
 const ctx=layer.getContext('2d');ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);
 const theta=f.angleRadians,c=Math.cos(theta),s=Math.sin(theta);
 function pt([x,y,z]){
  const [px,py]=project(m,f,x,y,z);
  return [Math.round(ax+px),Math.round(ay+py)];
 }
 function stroke(points,color,width){
  ctx.beginPath();
  points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...pt(p)));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 function dent(points,fill){
  ctx.beginPath();
  points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...pt(p)));
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
 }
 const visibleSide=c>0?1:-1;
 if(Math.abs(c)>.12){
  const edge=visibleSide*18;
  if(trim)stroke([[-34,edge,9],[-16,edge,10],[15,edge,10],[32,edge,11]],'#c3ccd1',1.8);
  if(wheels)for(const x of [-23,23]){
   const [px,py]=pt([x,edge,7]);
   ctx.strokeStyle='#aeb9c0';ctx.lineWidth=1.35;
   ctx.beginPath();ctx.ellipse(px,py,Math.max(.75,Math.abs(c)*4.7),4.3,theta*.08,0,TAU);ctx.stroke();
  }
 }
 if(badge){
  dent([[18,-6,24],[24,-6,24],[24,6,24],[18,6,24]],'#253b54');
  stroke([[19,-3,24],[19,3,24]],'#eac373',1.8);
 }
 for(const [key,level] of Object.entries(d?.zones||{})){
  if(!level)continue;
  if(key==='front'||key==='rear'){
   const sign=key==='front'?1:-1;
   const q=(x,y,z)=>[x*sign,y,z];
   const seam=[q(32,-13,21),q(37,-10,21),q(35,-3,23),q(39,2,21),q(34,11,22)];
   stroke(seam,'#132237',level===1?1.5:3.2);
   stroke(seam.map(([x,y,z])=>[x,y,z+.8]),'#b9c0be',level===1?1:1.9);
   if(level>=2){
    dent([q(37,-15,22),q(43,-12,17),q(42,8,17),q(34,6,24),q(31,-7,23)],'rgba(21,30,42,.69)');
    stroke([q(27,-12,29),q(21,-7,31),q(23,-3,31),q(18,2,34),q(24,8,31)],'rgba(208,224,222,.78)',1.25);
    stroke([q(23,-3,31),q(27,1,30),q(27,7,28)],'rgba(220,231,225,.68)',1.15);
   }
   if(level>=3){
    dent([q(39,-18,17),q(45,-9,11),q(41,3,13),q(43,15,14),q(34,13,23),q(30,-7,24)],'#252e3b');
    stroke([q(39,-17,17),q(42,-13,13),q(37,-2,12),q(42,3,16),q(40,13,15)],'#8d8079',2);
    stroke([q(34,-12,23),q(30,-2,22),q(35,5,22),q(32,15,22)],'#071824',2.5);
   }
   if((key==='front'?d.components.headlights:d.components.tailLights)<53&&s*sign>=-.15){
    const y=s*sign<0?(c>0?13:-13):13;
    dent([q(40,y-4,14),q(44,y-3,12),q(44,y+4,12),q(40,y+4,15)],'#20232d');
    stroke([q(42,y,14),q(44,y+2,12)],level>=3?'#a7a49d':'#d3a576',1.3);
   }
  }else{
   const sign=key==='right'?1:-1;
   if(c*sign<=.08)continue;
   const yy=sign*18;
   const crease=[[-23,yy,14],[-16,yy,14],[-11,yy,12],[-4,yy,14],[8,yy,13]];
   stroke(crease,'#192736',level===1?2:3.6);
   stroke(crease.map(([x,y,z])=>[x,y,z-.7]),'#b0b4b2',1.6);
   if(level>=2){
    dent([[-24,yy,15],[-14,yy,21],[5,yy,18],[14,yy,11],[3,yy,9],[-16,yy,10]],'rgba(20,30,43,.75)');
    stroke([[-23,yy,16],[-10,yy,18],[-4,yy,15],[8,yy,14]],'#b2a7a0',2);
   }
   if(level>=3){
    dent([[21,yy,18],[30,yy,12],[31,yy,5],[23,yy,3],[17,yy,8]],'#18232d');
    stroke([[18,yy,17],[24,yy,15],[29,yy,7]],'#898685',2.2);
   }
  }
 }
 ctx.globalCompositeOperation='destination-in';
 ctx.drawImage(assets.image,...f.rect,0,0,w,h);
 damageTiles.set(k,layer);
 return layer;
}
function lensPath(g,lens,anchor){
 g.beginPath();
 lens.polygon.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x-anchor[0],y-anchor[1]));
 g.closePath();
}
function cap(g,lens,color,anchor){
 if(!lens)return;const c=lens.center;
 g.save();g.fillStyle=color==='red'?'rgba(255,50,40,.13)':'rgba(55,150,255,.13)';g.beginPath();g.ellipse(c[0]-anchor[0],c[1]-anchor[1],12,9,0,0,TAU);g.fill();
 lensPath(g,lens,anchor);
 g.shadowColor=color==='red'?'#ff3029':'#429cff';g.shadowBlur=5;g.fillStyle=color==='red'?'rgba(255,92,60,.65)':'rgba(85,178,255,.68)';g.fill();
 g.clip();g.shadowBlur=0;g.fillStyle='#fff5de';g.fillRect(c[0]-anchor[0]-2,c[1]-anchor[1]-2,4,2);g.restore();
}
function draw(g,v,car,options={}){
 const m=assets.manifest;
 if(assets.status!=='ready'||!m||!m.reviewed&&!options.candidate||options.legacy)return false;
 if(v.index===null||v.directions!==m.directionCount)update(v,car,0);
 if(!options.worldGround)effects(g,v,true);
 // The same continuous physical footprint supplies every pose's shadow.
 g.save();g.translate(car.x+2,car.y+4);g.scale(1,m.groundScaleY||1);g.rotate(car.angle);
 g.fillStyle='rgba(7,18,30,.07)';g.beginPath();g.ellipse(0,0,49,25,0,0,TAU);g.fill();
 g.fillStyle='rgba(7,18,30,.22)';g.beginPath();g.ellipse(0,v.roll*1.4,43,17,0,0,TAU);g.fill();g.restore();
 const fixed=m.projection==='fixed-orthographic';
 const f=m.frames[v.index],a=f.anchor,scale=m.renderScale;
 // Fill part of the angle between authored perspectives while retaining a
 // single opaque silhouette. The bounded correction never rotates a full pose.
 const limit=Math.min(.125,TAU/m.directionCount*(fixed?.43:.34));
 const residual=options.subframe===false?0:clamp(wrap(v.angle-f.angleRadians)*(fixed?.84:.60),-limit,limit);
 const c=Math.cos(car.angle),s=Math.sin(car.angle);
 const x=fixed?car.x:car.x-v.pitch*c*1.6-v.roll*s*1.3;
 const y=fixed?car.y:car.y+(m.renderOffsetY||0)-v.pitch*s*1.3+v.roll*c*.9;
 const groundY=m.groundScaleY||1;
 g.save();g.translate(x,y);g.scale(1,groundY);g.rotate(residual);g.scale(scale,scale/groundY);g.imageSmoothingEnabled=false;
 // Small screen-space lean around the ground anchor. Collision and tire
 // marks remain on the unchanged physical footprint underneath the body.
 const settle=Math.cos(v.joltAge*26)*v.jolt;
 g.transform(1,-v.pitch*c*.018+v.roll*s*.009,
  v.roll*c*.026+v.pitch*s*.018,1+v.pitch*s*.016+settle*.018,0,0);
 g.drawImage(assets.image,...f.rect,-a[0],-a[1],m.cellSize[0],m.cellSize[1]);
 const detail=bodyDetail(car,m,f);
 if(detail)g.drawImage(detail,-a[0],-a[1]);
 if(v.brake>.05&&!(car.condition?.components.tailLights<53))for(const [lx,ly,w,h] of f.brakeLamps||[]){
  g.fillStyle='rgba(255,68,43,'+(v.brake*.24)+')';
  g.beginPath();g.ellipse(lx-a[0],ly-a[1],w*.69,h*.65,0,0,TAU);g.fill();
  g.fillStyle='rgba(255,185,136,'+(v.brake*.82)+')';
  g.beginPath();g.ellipse(lx-a[0],ly-a[1],w*.34,h*.33,0,0,TAU);g.fill();
 }
 if(v.brake>.05&&!(car.condition?.components.tailLights<53))for(const lamp of f.brakeLights||[]){
  lensPath(g,lamp,a);g.shadowColor='#ff3735';g.shadowBlur=3*v.brake;
  g.fillStyle='rgba(255,122,104,'+(v.brake*.82)+')';g.fill();g.shadowBlur=0;
 }
 if(v.reverse>.07&&!(car.condition?.components.tailLights<53)&&fixed&&Math.sin(f.angleRadians)<-.26){
  g.fillStyle='rgba(232,245,255,'+v.reverse*.84+')';
  for(const side of [-1,1]){
   const [px,py]=project(m,f,-39,side*7,9);
   g.fillRect(px-1.5,py-1,3,2);
  }
 }
 const mode=car.lightMode||'off',dual=mode==='alternating'&&car.cosmetics?.lightPattern==='paired';
 const active=mode==='alternating'?(Math.floor(v.time/.32)%2?'blue':'red'):mode;
 if(dual){if(Math.floor(v.time/.18)%2===0)for(const color of ['red','blue'])cap(g,f.lighting[color],color,a);}
 else if(active==='red'||active==='blue')cap(g,f.lighting[active],active,a);
 g.restore();effects(g,v,false);v.draws++;
 v.lastDraw={index:v.index,angle:car.angle,visualAngle:v.angle,residual,anchor:[car.x,car.y],
  imageOrigin:[x,y],damageStage:car.condition?.stage||0,damagePose:car.condition?.stage&&detail?v.index:null,jolt:v.jolt,reverse:v.reverse,pitch:v.pitch,roll:v.roll,brake:v.brake,lightMode:mode,activeLight:active,shadow:{center:[car.x+2,car.y+4],radii:[49,25],angle:car.angle}};
 return true;
}
window.ROOKIE_CRUISER_VISUAL=Object.freeze({load,create,update,draw,drawGround:(g,v)=>effects(g,v,true),impactEffect,wrap,
 status:()=>({status:assets.status,error:assets.error,reviewed:!!assets.manifest?.reviewed,directionCount:assets.manifest?.directionCount||0,atlas:assets.manifest?.atlas||null,damageTiles:damageTiles.size}),
 inspect:v=>({index:v.index,draws:v.draws,frameChanges:v.frameChanges,effectCount:v.effects.length,pitch:v.pitch,roll:v.roll,brake:v.brake,slip:v.slip,lastDraw:v.lastDraw}),
 manifest:()=>assets.manifest,trafficAtlas:()=>trafficAtlas});
})();
