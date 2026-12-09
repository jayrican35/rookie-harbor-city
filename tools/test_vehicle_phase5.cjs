'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.env.ROOKIE_TEST_OUTPUT||'../phase5-review');
const url=process.env.ROOKIE_TEST_URL||'http://127.0.0.1:18801/index.html?pilotQA=1';
const setup={package:'standard',trim:'silver',wheels:'machined',lightPattern:'paired',siren:'yelp',badge:'traffic'};
fs.mkdirSync(root,{recursive:true});
async function boot(browser,{baseline=false,mobile=false,traffic=true}={}){
 const page=await browser.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1152,height:810}});
 if(baseline)await page.route('**/*',r=>{
  const file=path.join(root,'baseline',path.basename(new URL(r.request().url()).pathname));
  return /\.(html|js)$/.test(file)&&fs.existsSync(file)?r.fulfill({path:file}):r.continue();
 });
 await page.goto(url+(traffic?'':'&traffic=off'),{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>HARBOR?.seamlessCampusV115&&ROOKIE_JAY?.ready());
 await page.locator('#familySelect .family-card').first().click();
 await page.waitForFunction(()=>HARBOR.mainOpening.active());
 await page.locator('#btnSkipCs').click();
 await page.waitForFunction(()=>!HARBOR.mainOpening.active()&&ROOKIE_CRUISER_VISUAL.status().status==='ready');
 return page;
}
const unit=page=>page.evaluate(()=>HARBOR.seamlessCampusV115.cruiserQA().snapshot());
async function stage(page,x,y,angle){
 return page.evaluate(([x,y,angle])=>{
  const a=HARBOR.seamlessCampusV115,v=a.cruiserQA();
  return v.stageForScene({x,y,angle})&&a.openAt(x+Math.sin(angle)*36,y-Math.cos(angle)*36,1)&&v.interact();
 },[x,y,angle]);
}
async function benchmark(page){
 assert(await stage(page,2390,1784,0));
 await page.waitForTimeout(1900);
 return page.evaluate(async()=>{
  const a=HARBOR.seamlessCampusV115;
  const samples=[];
  await new Promise(done=>requestAnimationFrame(function tick(t){
   if(samples.last!==undefined)samples.push(t-samples.last);
   samples.last=t;
   if(samples.length<220)requestAnimationFrame(tick);else done();
  }));
  const ordered=samples.sort((a,b)=>a-b);
  const traffic=a.trafficGraphQA()?.metrics;
  return {medianMs:ordered[110],p99Ms:ordered[217],worstMs:ordered.at(-1),
   trafficP95Ms:traffic?.trafficP95Ms,collisionP95Ms:HARBOR.cityCollisions.inspect().stats.p95StepMs,
   cells:ROOKIE_CRUISER_VISUAL.status().damageTiles,actors:a.metrics().ambientPedestrians};
 });
}
async function atlas(page,after){
 const result=await page.evaluate(({after,setup})=>{
  const V=ROOKIE_CRUISER_VISUAL,m=V.manifest(),D=ROOKIE_VEHICLE_CONDITION;
  const render=document.createElement('canvas');render.width=8*192;render.height=3*128;
  const ctx=render.getContext('2d');
  const directionResults=[];
  const road={x:96,y:70,speed:0,engine:true,lightMode:'off',powertrain:{gear:0,load:0},condition:D.condition()};
  for(let i=0;i<128;i++){
   const angle=m.frames[i].angleRadians;
   for(const [row,damage,mods] of [[0,null,null],[1,{front:61,left:39,rear:30},null],[2,null,setup]]){
    const v=V.create(),car={...road,angle,cosmetics:mods,condition:D.condition(damage)};
    if(row===0&&after)car.angle+=.02;
    V.update(v,car,1/60);
    const cell=i%16===0;
    ctx.save();ctx.translate(cell?i/16*192:-1000,128*row);
    if(cell){ctx.fillStyle='#263849';ctx.fillRect(0,0,192,128);}
    V.draw(ctx,v,car);
    if(cell){ctx.fillStyle='#e8eef3';ctx.font='14px sans-serif';ctx.fillText(m.frames[i].angleDegrees+'°',7,119);}
    ctx.restore();
    const f=V.inspect(v).lastDraw;
    if(!f||f.index!==i||f.anchor[0]!==96||f.anchor[1]!==70)throw Error('Unexpected anchor or direction '+i);
    if(row===1&&f.damagePose!==i)throw Error('Damage drift at '+i);
    if(row===0)directionResults.push({i,angle,step:f.residual});
   }
  }
  const count=V.status().damageTiles;
  ctx.save();ctx.translate(-1000,0);
  const motion=V.create(),car={...road,angle:Math.PI*1.5,powertrain:{gear:1,load:.8}};
  V.update(motion,car,1/60);
  car.speed=120;car.x+=2;
  V.update(motion,car,1/60,{up:true});
  V.draw(ctx,motion,car);
  const accelerated=V.inspect(motion).lastDraw;
  car.speed=75;car.y-=2;
  V.update(motion,car,1/60,{down:true});
  V.draw(ctx,motion,car);
  const braked=V.inspect(motion).lastDraw;
  car.powertrain.gear=-1;car.speed=-50;
  V.update(motion,car,.05,{down:true});
  V.draw(ctx,motion,car);
  const reversed=V.inspect(motion).lastDraw;ctx.restore();
  return {sheet:render.toDataURL(),directionResults,count,accelerated,braked,reversed};
 },{after,setup});
 const {sheet,...measurements}=result;
 fs.writeFileSync(path.join(root,after?'angles-after.png':'angles-before.png'),Buffer.from(sheet.split(',')[1],'base64'));
 if(after){
  assert(result.directionResults.every(p=>Math.abs(p.step)>.001&&Math.abs(p.step)<.022));
  assert.equal(result.count,48);
  assert(result.braked.brake>0&&result.reversed.reverse>.1);
 }
 return measurements;
}
async function garage(browser){
 const p=await boot(browser,{mobile:true,traffic:false});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 assert(await stage(p,1918,1400,-Math.PI/2));
 const button=p.getByRole('button',{name:'Garage',exact:true});
 await button.tap();
 const dialog=p.getByRole('dialog',{name:'Precinct 9 Garage'});
 await dialog.waitFor();
 for(const [field,value] of Object.entries(setup))await dialog.locator('select[name="'+field+'"]').selectOption(value);
 await p.screenshot({path:path.join(root,'garage-mobile.png')});
 await dialog.getByRole('button',{name:'Apply setup'}).tap();
 assert.deepEqual((await unit(p)).cosmetics,setup);
 assert.equal((await unit(p)).powertrain.profile,'cruiser');
 await p.locator('.drive-siren').tap();
 assert.equal((await unit(p)).siren,'yelp');
 await p.reload();
 await p.waitForFunction(()=>HARBOR?.profiles&&ROOKIE_JAY?.ready());
 if(await p.locator('#familySelect').isVisible())await p.locator('#familySelect .family-card').first().click();
 await p.waitForFunction(()=>HARBOR?.seamlessCampusV115?.isOpen()&&!HARBOR.profiles.isOpen()&&ROOKIE_CRUISER_VISUAL.status().status==='ready');
 assert.deepEqual((await unit(p)).cosmetics,setup);
 await p.evaluate(setup=>{
  const state=structuredClone(ROOKIE.state());
  state.connectedCruiser={id:'precinct-unit-9',x:1918,y:1400,angle:-Math.PI/2,cosmetics:setup,damage:{front:62,rear:38,left:34,right:0}};
  HARBOR.importSave(state);
 },setup);
 assert(await stage(p,1918,1400,-Math.PI/2));
 assert((await unit(p)).condition.overall<100);
 const repair=p.locator('.drive-service');
 await repair.tap();
 await repair.tap();
 await p.waitForFunction(()=>{
  const v=HARBOR.seamlessCampusV115.cruiserQA().snapshot();
  return v.condition.overall===100&&v.service===null;
 });
 const repaired=await unit(p);
 assert.deepEqual(repaired.cosmetics,setup);
 assert.equal(repaired.powertrain.profile,'cruiser');
 await p.screenshot({path:path.join(root,'garage-repaired.png')});
 assert.deepEqual(errors,[]);
 await p.close();
 return {repaired:repaired.condition.overall,cosmetics:repaired.cosmetics,engine:repaired.powertrain.profile};
}
async function worldDrive(browser){
 const p=await boot(browser);
 const evidence=[];
 for(const focus of ['precinct-campus','downtown','eastside','industrial','southbay','bayview']){
  const points=await p.evaluate(focus=>{
   const a=HARBOR.seamlessCampusV115,T=ROOKIE_CITY_TRAFFIC,g=a.trafficGraphQA();
   if(focus==='precinct-campus')return [2150,2240,2390].map(x=>({x,y:1784,angle:0}));
   if(focus==='bayview')return [3480,3495,3510].map(x=>({x,y:3180,angle:-Math.PI/2}));
   const matches=[];
   for(const leg of g.legs){
    for(let at=55;at<leg.path.length-145;at+=60){
     const p=T.pose(leg.path,at);
     if(focus==='southbay'&&p.y<3530)continue;
     if(a.districtAt(p.x,p.y)!==focus||
        a.districtAt(p.x+Math.cos(p.angle)*65,p.y+Math.sin(p.angle)*65)!==focus)continue;
     if([0,40,80,120].some(d=>a.drivingDebug.probe(p.x+Math.cos(p.angle)*d,p.y+Math.sin(p.angle)*d,p.angle)))continue;
     matches.push(p);
    }
    if(matches.length>6)break;
   }
   return matches;
  },focus);
  const attempts=[];
  let completed=false;
  for(const point of points){
   if(!await stage(p,point.x,point.y,point.angle))continue;
   const before=await unit(p);
   await p.keyboard.down('w');
   try{
    await p.waitForFunction(({x,y})=>{
     const car=HARBOR.seamlessCampusV115.cruiserQA().physicsBody();
     return Math.hypot(car.x-x,car.y-y)>20;
    },before,{timeout:1150});
   }catch(error){
    if(error.name!=='TimeoutError')throw error;
   }finally{await p.keyboard.up('w');}
   const after=await unit(p),distance=Math.hypot(after.x-before.x,after.y-before.y);
   if(distance<=20){
    attempts.push({point,distance,contact:await p.evaluate(()=>HARBOR.seamlessCampusV115.drivingDebug.latest())});
    continue;
   }
   evidence.push({focus,distance,start:[before.x,before.y],end:[after.x,after.y],attempts});
   completed=true;break;
  }
  assert(completed,'Player drove through '+focus+' '+JSON.stringify(attempts));
 }
 await p.close();return evidence;
}
async function driveCapture(b,label){
 const p=await boot(b,{baseline:label==='before',traffic:false});
 assert(await stage(p,2390,1784,0));
 await p.keyboard.press('l');
 await p.keyboard.down('w');
 await p.waitForTimeout(690);
 const moving=await unit(p);
 assert(moving.speed>45);
 await p.screenshot({path:path.join(root,'driving-'+label+'.png')});
 await p.keyboard.up('w');
 await p.keyboard.down('s');
 await p.waitForTimeout(540);
 const braking=await unit(p);
 assert(braking.speed<moving.speed);
 if(label==='after')assert(braking.visual.brake>0);
 await p.waitForFunction(()=>HARBOR.seamlessCampusV115.cruiserQA().snapshot().speed < -8);
 const reverse=await unit(p);
 if(label==='after')assert(reverse.visual.lastDraw.reverse>.2);
 await p.keyboard.up('s');
 await p.close();
 return {moving:moving.speed,braking:braking.speed,reverse:reverse.speed};
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 const report={};
 try{
  if(process.env.ROOKIE_BENCH_ONLY){
   const frames={};
   for(const name of ['before','after']){
    const p=await boot(b,{baseline:name==='before',mobile:true});
    frames[name]=await benchmark(p);await p.close();
   }
   fs.writeFileSync(path.join(root,'phase5-benchmark.json'),JSON.stringify(frames,null,2));
   console.log(JSON.stringify(frames));return;
  }
  if(process.env.ROOKIE_WORLD_ONLY){
   const world=await worldDrive(b);
   fs.writeFileSync(path.join(root,'phase5-world.json'),JSON.stringify(world,null,2));
   console.log(world.map(({focus,distance})=>[focus,distance]));
   return;
  }
  for(const label of process.env.ROOKIE_GARAGE_ONLY?[]:['before','after']){
   const p=await boot(b,{baseline:label==='before',mobile:true});
   report[label]={bench:await benchmark(p),atlas:await atlas(p,label==='after')};
   await p.screenshot({path:path.join(root,'street-'+label+'.png')});
   await p.close();
   report[label].drive=await driveCapture(b,label);
   console.log(label,report[label].bench);
   fs.writeFileSync(path.join(root,'phase5-browser.json'),JSON.stringify(report,null,2));
  }
  report.garage=await garage(b);
  if(!process.env.ROOKIE_GARAGE_ONLY)report.world=await worldDrive(b);
  fs.writeFileSync(path.join(root,'phase5-browser.json'),JSON.stringify(report,null,2));
  console.log('PASS 128 angles, nested effects, touch garage, saved configuration, repair and siren selection');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
