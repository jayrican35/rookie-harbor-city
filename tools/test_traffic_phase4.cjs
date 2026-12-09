'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const url=process.env.ROOKIE_TEST_URL||'http://127.0.0.1:18801/index.html?pilotQA=1';
const output=process.env.ROOKIE_TEST_OUTPUT||'../phase4-review';
const baseline=process.env.ROOKIE_TEST_BASELINE;
const pose=async(page,options)=>page.evaluate(({x,y,angle})=>{
 const a=HARBOR.seamlessCampusV115,v=a.cruiserQA();
 return v.stageForScene({x,y,angle})&&a.openAt(x+Math.sin(angle)*34,y-Math.cos(angle)*34,1)&&v.interact();
},options);
const spec=page=>page.evaluate(()=>HARBOR.pursuit.inspect());
async function boot(browser,phone,before){
 const page=await browser.newPage(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1152,height:800}});
 if(before)await page.route('**/*',async route=>{
  const name=path.basename(new URL(route.request().url()).pathname||'index.html');
  if(!/\.(js|html)$/.test(name))return route.continue();
  const previous=path.join(baseline,name);
  return fs.existsSync(previous)?route.fulfill({path:previous}):route.continue();
 });
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>HARBOR?.seamlessCampusV115&&ROOKIE_JAY?.ready());
 await page.locator('#familySelect .family-card').first().click();
 await page.waitForFunction(()=>HARBOR.mainOpening.active());
 await page.locator('#btnSkipCs').click();
 await page.waitForFunction(()=>!HARBOR.mainOpening.active()&&HARBOR.seamlessCampusV115.trafficQA()?.length===28);
 return page;
}
async function network(page){
 return page.evaluate(()=>{
  const a=HARBOR.seamlessCampusV115,T=ROOKIE_CITY_TRAFFIC,g=a.trafficGraphQA();
  const progress=new Set(),seams=new Set();
  let pairs=0,overlaps=0,offRoad=0,highest=0;
  const start=performance.now();
  for(let seconds=0;seconds<240;seconds++){
   const before=a.trafficQA();
   a.trafficAdvanceQA(1);
   const fleet=a.trafficQA();
   for(let i=0;i<fleet.length;i++){
    const c=fleet[i],old=before[i];progress.add(c.leg);
    const delta=Math.hypot(c.x-old.x,c.y-old.y),from=a.districtAt(old.x,old.y),to=a.districtAt(c.x,c.y);
    if(delta<155&&from!==to)seams.add(from+' to '+to);
    highest=Math.max(highest,delta<155?delta:0);
    if(T.corners(c,c.length,38).some(p=>!g.roads.some(r=>p.x>=r.x-.5&&p.x<=r.x+r.w+.5&&p.y>=r.y-.5&&p.y<=r.y+r.h+.5)))offRoad++;
    for(let j=i+1;j<fleet.length;j++){pairs++;if(T.overlap(c,fleet[j]))overlaps++;}
   }
  }
  const {rejected,...metrics}=a.trafficGraphQA().metrics;
  return {elapsedMs:performance.now()-start,simulatedSeconds:240,pairs,overlaps,offRoad,highest,visitedLegs:progress.size,seams:[...seams],metrics,rejected:rejected.length};
 });
}
async function frameSample(page){
 return page.evaluate(()=>new Promise(resolve=>{
  const samples=[];let last;
  requestAnimationFrame(function tick(now){
   if(last)samples.push(now-last);last=now;
   if(samples.length<120)requestAnimationFrame(tick);
   else{samples.sort((a,b)=>a-b);resolve({median:samples[60],p99:samples[118]});}
  });
 }));
}
async function emergency(browser){
 const page=await boot(browser,true,false);
 const fixture=await page.evaluate(()=>{
  const a=HARBOR.seamlessCampusV115,graph=a.trafficGraphQA();
  for(const c of a.trafficQA()){
   if(c.turn!==null||c.kind!=='civilian'||c.distance<135||graph.legs[c.leg].path.length-c.distance<430)continue;
   const x=c.x-Math.cos(c.angle)*145,y=c.y-Math.sin(c.angle)*145;
   if(a.drivingDebug.probe(x,y,c.angle)||a.test.blocked(x+Math.sin(c.angle)*34,y-Math.cos(c.angle)*34))continue;
   return {id:c.id,x,y,angle:c.angle};
  }
  return null;
 });
 assert(fixture&&await pose(page,fixture),'Stage behind a civilian on a clear through lane');
 const car=()=>page.evaluate(id=>HARBOR.seamlessCampusV115.trafficQA().find(c=>c.id===id),fixture.id);
 assert(!(await car()).yielding);
 const siren=page.locator('.drive-siren');
 await siren.tap();
 await page.waitForFunction(id=>HARBOR.seamlessCampusV115.trafficQA().some(c=>c.id===id&&c.yielding&&c.aiTarget<=32),fixture.id);
 const yieldState=await car();
 await siren.tap();
 await siren.tap();
 await page.waitForFunction(id=>HARBOR.seamlessCampusV115.trafficQA().some(c=>c.id===id&&!c.yielding),fixture.id);
 const released=await car();
 await page.close();
 return {id:fixture.id,responded:yieldState.yielding,targetSpeed:yieldState.aiTarget,released:!released.yielding};
}
async function nearSuspect(page){
 const spot=await page.evaluate(()=>{
  const a=HARBOR.seamlessCampusV115,v=a.cruiserQA(),wanted=HARBOR.pursuit.inspect().id;
  const car=a.trafficQA().find(c=>c.id===wanted);
  for(const [back,side] of [[120,0],[130,22],[115,-12],[105,16],[0,-90],[95,0]]){
   const x=car.x-Math.cos(car.angle)*back-Math.sin(car.angle)*side,y=car.y-Math.sin(car.angle)*back+Math.cos(car.angle)*side;
   if(!a.drivingDebug.probe(x,y,car.angle,true)&&!a.test.blocked(x+Math.sin(car.angle)*34,y-Math.cos(car.angle)*34))return {x,y,angle:car.angle};
  }
  return null;
 });
 assert(spot,'Clear approach to selected suspect');
 assert(await pose(page,spot),'Stage Unit 9 behind suspect');
}
async function beginPursuit(page){
 assert(await pose(page,{x:2390,y:1784,angle:0}));
 await page.locator('#hcPursuit [data-dispatch]').click();
 await page.waitForFunction(()=>HARBOR.pursuit.inspect().phase==='identify');
 await nearSuspect(page);
 const interact=page.locator('#v115CampusInteract');
 await page.waitForFunction(()=>HARBOR.pursuit.caption()==='Identify');
 await interact.click();
 assert.equal((await spec(page)).behavior,'ALERTED');
 await page.waitForFunction(()=>HARBOR.pursuit.caption()==='Signal Stop');
 await interact.click();
 assert.equal((await spec(page)).behavior,'FLEEING');
 await page.waitForFunction(()=>HARBOR.pursuit.inspect().behavior==='EVADING');
}
async function pursuit(page){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await beginPursuit(page);
 await page.locator('#hcPursuit [data-backup]').click();
 const backup=await spec(page);
 assert(backup.support.backup,'A single patrol unit responds');
 await page.locator('#hcPursuit [data-contain]').click();
 const containment=await spec(page);
 assert(containment.support.roadblock,'A temporary roadblock spawns on a validated lane');
 const active=await page.evaluate(()=>{
  const a=HARBOR.seamlessCampusV115;
  return a.trafficQA().filter(c=>c.backup||c.roadblock).map(({id,x,y,velocity,leg})=>({id,x,y,velocity,leg}));
 });
 await page.keyboard.press('F8');
 await page.screenshot({path:path.join(output,'pursuit-hud.png')});
 await page.keyboard.press('F8');
 await page.waitForTimeout(4300);
 const motion=await page.evaluate(()=>HARBOR.seamlessCampusV115.trafficQA().filter(c=>c.backup||c.roadblock).map(({id,x,y,velocity,leg})=>({id,x,y,velocity,leg})));
 assert(motion.some(c=>c.id===backup.support.backup&&Math.hypot(c.x-active[0].x,c.y-active[0].y)>30));
 for(const [name,id] of [['backup',backup.support.backup],['roadblock',containment.support.roadblock]]){
  await page.evaluate(id=>{
   const a=HARBOR.seamlessCampusV115,c=a.trafficQA().find(c=>c.id===id);
   a.qaCamera(c.x,c.y,1.07);
  },id);
  await page.screenshot({path:path.join(output,name+'.png')});
 }
 const contact=await page.evaluate(id=>{
  const collisions=HARBOR.cityCollisions,a=HARBOR.seamlessCampusV115;
  const unit=a.cruiserQA().physicsBody(),suspect=a.trafficQA().find(c=>c.id===id);
  const separation=(unit.length+suspect.length)/2-.8;
  const lateral=(unit.width*unit.collisionScaleY+(suspect.width||38)*(suspect.collisionScaleY||1))*.39;
  if(!collisions.fixture([
   {id:unit.id,x:2340,y:1769,angle:0,speed:248},
   {id,x:2340+separation,y:1769+lateral,angle:0,speed:52}
  ],5))return null;
  for(let i=0;i<16;i++)collisions.step(1/120);
  const hit=collisions.inspect().events.findLast(e=>[e.a,e.b].includes(id)&&[e.a,e.b].includes('precinct-unit-9'));
  if(!hit)return null;
  const delta=hit.after[hit.a===id?'a':'b'][2]-hit.before[hit.a===id?'a':'b'][2];
  return {hit,delta,message:document.querySelector('#hcPursuit output').textContent};
 },containment.id);
 assert(contact&&Math.abs(contact.delta)>.25,JSON.stringify(contact));
 await page.waitForFunction(()=>document.querySelector('#hcPursuit output').textContent.includes('Rear-quarter'));
 const expired=await page.evaluate(()=>{
  HARBOR.seamlessCampusV115.trafficAdvanceQA(26);
  return HARBOR.pursuit.inspect().support;
 });
 assert.equal(expired.roadblock,undefined,'Containment releases its lane after the time limit');
 await page.locator('#hcPursuit [data-close]').click();
 const stopped=await spec(page);
 assert.equal(stopped.summary.result,'discontinued');
 assert.equal(stopped.support.backup,undefined);
 assert.equal(stopped.support.roadblock,undefined);
 assert.deepEqual(errors,[]);
 return {backup,containment,active,motion,contact,expired,stopped};
}
async function outcomes(browser){
 const p=await boot(browser,false,false);
 await beginPursuit(p);
 const result=await p.evaluate(()=>{
  const a=HARBOR.seamlessCampusV115,v=a.cruiserQA(),pursuit=HARBOR.pursuit,id=pursuit.inspect().id;
  const unit=v.physicsBody();
  for(let i=0;i<2100;i++){
   const suspect=a.trafficQA().find(c=>c.id===id);
   if(i%8===0){
    for(const [back,side] of [[165,0],[195,30],[205,-30],[225,0]]){
     const x=suspect.x-Math.cos(suspect.angle)*back-Math.sin(suspect.angle)*side;
     const y=suspect.y-Math.sin(suspect.angle)*back+Math.cos(suspect.angle)*side;
     if(!a.drivingDebug.probe(x,y,suspect.angle)&&a.openAt(x,y,.85)){
      Object.assign(unit,{x,y,angle:suspect.angle});break;
     }
    }
   }
   a.trafficAdvanceQA(1/30);
   pursuit.tick(1/30);
   if(pursuit.inspect().phase==='secured')return {state:pursuit.inspect(),car:a.trafficQA().find(c=>c.id===id),seconds:i/30};
  }
  return {state:pursuit.inspect()};
 });
 assert.equal(result.state.behavior,'SURRENDERED',JSON.stringify(result.state));
 assert(result.car.velocity<7);
 await p.evaluate(()=>{
  const v=HARBOR.seamlessCampusV115.cruiserQA();v.interact();
 });
 await p.waitForFunction(()=>HARBOR.pursuit.inspect().actor);
 assert(await p.evaluate(()=>{
  const x=HARBOR.pursuit.inspect().actor;
  return HARBOR.seamlessCampusV115.openAt(x.x,x.y,.85);
 }));
 await p.waitForFunction(()=>HARBOR.pursuit.caption()==='Arrest');
 await p.locator('#v115CampusInteract').click();
 // The arrest takes the existing dialogue path when the comic system is available.
 for(let i=0;i<8&&(await spec(p)).phase==='arresting';i++){
  await p.evaluate(()=>ROOKIE_COMIC?.advance?.());
  await p.keyboard.press('e');
  await p.waitForTimeout(310);
 }
 const custody=await spec(p);
 assert.equal(custody.summary?.result,'arrest',JSON.stringify(custody));
 await p.close();
 const e=await boot(browser,false,false);
 await beginPursuit(e);
 const escape=await e.evaluate(()=>{
  const a=HARBOR.seamlessCampusV115,v=a.cruiserQA(),p=HARBOR.pursuit;
  v.stageForScene({x:2390,y:1784,angle:0});a.openAt(-2080,1740,.8);
  for(let i=0;i<50*30&&p.inspect().phase;i++){
   a.trafficAdvanceQA(1/30);p.tick(1/30);
  }
  return p.inspect();
 });
 assert.equal(escape.summary?.result,'escaped');
 await e.close();
 const d=await boot(browser,false,false);
 await beginPursuit(d);
 const disabled=await d.evaluate(()=>{
  const a=HARBOR.seamlessCampusV115,p=HARBOR.pursuit,solver=HARBOR.cityCollisions,id=p.inspect().id;
  const unit=a.cruiserQA().physicsBody(),suspect=a.trafficQA().find(c=>c.id===id);
  const separation=(unit.length+suspect.length)/2-.8;
  const poses=[
   {id:unit.id,x:2340,y:1780,angle:0,speed:300},
   {id,x:2340+separation,y:1780,angle:Math.PI,speed:145}
  ];
  for(let impact=0;impact<4;impact++){
   if(!solver.fixture(poses,10))return {fixture:false};
   for(let i=0;i<45;i++)solver.step(1/120);
   if(a.trafficQA().find(c=>c.id===id).condition?.disabled)break;
  }
  for(let i=0;i<840&&p.inspect().phase!=='secured';i++){
   solver.step(1/120);
   p.tick(1/120);
  }
  const stoppedCar=a.trafficQA().find(c=>c.id===id);
  return {state:p.inspect(),components:stoppedCar.condition?.components,velocity:stoppedCar.velocity,
   hits:solver.inspect().events.filter(e=>[e.a,e.b].includes(id)).length};
 });
 assert.equal(disabled.state?.behavior,'DISABLED',JSON.stringify(disabled));
 assert.equal(disabled.state.phase,'secured');
 assert(disabled.components.engine<=9&&disabled.velocity<7);
 await d.close();
 return {surrender:result.state,custody,escape,disabled};
}
(async()=>{
 fs.mkdirSync(output,{recursive:true});
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const results={};
  for(const name of process.env.ROOKIE_PURSUIT_ONLY?[]:baseline?['before','after']:['after']){
   const p=await boot(b,false,name==='before');
   results[name]=await network(p);
   assert.equal(results[name].overlaps,0);
   assert.equal(results[name].offRoad,0);
   assert(results[name].metrics.districts.includes('industrial')&&results[name].metrics.districts.includes('southbay'));
   assert(results[name].metrics.turnKinds.includes('left')&&results[name].metrics.turnKinds.includes('right'));
   await p.close();
   const mobile=await boot(b,true,name==='before');
   assert(await pose(mobile,{x:2390,y:1784,angle:0}));
   if(name==='after'){
    await mobile.locator('.drive-siren').tap();
    assert.equal(await mobile.locator('.drive-siren').getAttribute('data-mode'),'wail');
   }
   results[name].mobileEmulation=await frameSample(mobile);
   await mobile.close();
   console.log(name,JSON.stringify(results[name]));
   fs.writeFileSync(path.join(output,'browser-traffic.json'),JSON.stringify(results,null,2));
  }
  results.emergency=await emergency(b);
  console.log('PASS live mobile siren yielding and release');
  const p=await boot(b,false,false);
  results.pursuit=await pursuit(p);
  fs.writeFileSync(path.join(output,'browser-traffic.json'),JSON.stringify(results,null,2));
  await p.close();
  console.log('PASS live dispatch, suspect evasion, backup, containment and discontinuation');
  results.outcomes=await outcomes(b);
  fs.writeFileSync(path.join(output,'browser-traffic.json'),JSON.stringify(results,null,2));
  console.log('PASS surrender, arrest through the interaction, escape after lost contact, and collision-based disabling');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
