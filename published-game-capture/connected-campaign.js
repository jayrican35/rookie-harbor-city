/* Adapt the ORIGINAL csPlay/csRunStep/updateCutscene to the one city canvas.
 * No additional cutscene scheduler, dialogue engine, world or animation loop. */
(function connectedCampaign(o){
 'use strict';const {H,api,campus}=o,originalPlay=csPlay,originalRun=csRunStep,originalBuild=buildIntroSteps;
 let scene=null,owner=null,replay=false,snapshot=null,pan=null,worldCamera=false,beat=null,presenting=false,starts=0,trafficOffset=null,planning=false;
 const introChoice=new URLSearchParams(location.search).get('intro'),classic=introChoice==='classic';
 const originalMist=introChoice==='mist-original';
 const mist=originalMist?window.ROOKIE_HARBOR_MIST_ORIGINAL?.():window.ROOKIE_HARBOR_MIST?.();
 const noir=window.ROOKIE_NOIR_MENU;
 let startupMenu=false,menuCamera=null,menuLane=null;
 const trace=[],names={jay:'JAY',rosa:'ROSA',kaleb:'KALEB',gigi:'GIGI',lingling:'LINGLING'};
 const actorRefs={officer:{},brooks:{},driver:{}};
 let commandFrame=null;
 const originalStages={locker:introStageLocker,briefing:introStageBriefing,corridor:introStageCorridor,officer:introOfficerIn};
 const trafficVehicle={id:'story-traffic-sedan',kind:'civilian',color:'#a66852',length:78,width:38,parked:true,angle:0,cos:1,sin:0,dir:'right'};
 function record(event,detail={}){trace.push({event,profile:H.profiles.current(),beat,world:'harbor-main',...detail});if(trace.length>140)trace.shift();}
 function safe(p){if(!api.test.blocked(p.x,p.y,12,true,false,true))return p;for(let r=8;r<=96;r+=8)for(const [dx,dy]of [[r,0],[-r,0],[0,r],[0,-r]])if(!api.test.blocked(p.x+dx,p.y+dy,12,true,false,true))return{x:p.x+dx,y:p.y+dy};throw Error('No clear opening position: '+JSON.stringify(p));}
 const locate=(map,x,y)=>{const p=api.legacyLocation(map,x,y);return p&&trafficOffset&&map===TS.map?{x:p.x+trafficOffset.x,y:p.y+trafficOffset.y}:p;};
 function planTraffic(){if(trafficOffset)return true;const graph=o.streetGraph();if(!graph)return false;planning=true;try{const anchor=api.legacyLocation(TS.map,TS.sedan.x,TS.sedan.y),choices=[];for(const id of graph.live){const l=graph.legs[id];if(Math.abs(l.angle)>.05||l.path.length<420)continue;const first=l.path.points[0],distance=Math.max(170,Math.min(l.path.length-100,anchor.x-first.x)),p=window.ROOKIE_CITY_TRAFFIC.pose(l.path,distance);choices.push({p,score:Math.hypot(p.x-anchor.x,p.y-anchor.y)});}choices.sort((a,b)=>a.score-b.score);
   for(const {p}of choices){let clear=true;for(const cx of [p.x,p.x-148])for(const dx of [-40,-20,0,20,40])for(const dy of [-16,0,16])if(api.test.blocked(cx+dx,p.y+dy,9,true,true,true))clear=false;if(!clear)continue;trafficOffset={x:p.x-anchor.x,y:p.y-anchor.y};record('traffic-location',{sedan:p,offset:trafficOffset});return true;}return false;
  }finally{planning=false;}}
 function stage(name,p){beat=name;pan=null;const q=safe(p);state.map='station';state.inCar=false;player.x=q.x-o.STX-player.w/2;player.y=q.y-o.STY-player.h/2;player.moving=false;campus.x=q.x;campus.y=q.y;campus.dir=player.dir;campus.moved=false;record('stage',{position:q});}
 function stageNative(name,fn){fn();stage(name,{x:o.STX+player.x+player.w/2,y:o.STY+player.y+player.h/2});}
 introStageDawn=()=>stage('dawn',{x:3585,y:4140});
 introStageLocker=()=>stageNative('locker',originalStages.locker);
 introOfficerIn=()=>{originalStages.officer();const a=INTRO_ACTORS.officer,p=safe(locate('station',a.x,a.y));a.x=p.x-o.STX;a.y=p.y-o.STY;};
 introStageBriefing=()=>{stageNative('briefing',originalStages.briefing);const n=o.npcActors.find(n=>n.storyStation&&/SGT\.?\s*BROOKS/i.test(n.name));const p=safe(n?{x:n.x,y:n.y}:{x:o.STX+1210,y:o.STY+220});INTRO_ACTORS.brooks.x=p.x-o.STX;INTRO_ACTORS.brooks.y=p.y-o.STY;};
 introStageCorridor=()=>stageNative('corridor',originalStages.corridor);
 introApplySetup=function(){const p=H.caper.openingSpawn();stage('handoff',locate('station',p.x,p.y));state.uniform=true;state.intro.setupApplied=true;H.caper.openingSetup();introActorsHide();};
 introRestore=function(){if(snapshot&&state===owner){state.map=snapshot.map;state.uniform=snapshot.uniform;state.inCar=snapshot.inCar;Object.assign(campus,snapshot.campus);player.x=snapshot.x;player.y=snapshot.y;player.dir=snapshot.dir;}introActorsHide();};
 const oldDawnStart=dawnPlatesStart,oldDawnEnd=dawnPlatesEnd;
 dawnPlatesStart=function(){if(!scene)return oldDawnStart();csPlate.on=false;};
 dawnPlatesEnd=function(){pan=null;if(!scene)return oldDawnEnd();csPlate.on=false;};
 function sourceSteps(isReplay){return originalBuild(isReplay).filter(st=>st.t!=='music').map(st=>{if(st.t!=='say')return st;const stale=st.lines.some(l=>l[1].includes('Case 001 \u2014 The Missing Drive'));
   const lines=stale?[H.caper.openingWelcome(),['SGT. BROOKS','Meet me in the briefing room. Look for the gold marker when you’re ready.']]:st.lines.filter(l=>!l[1].includes("A drive isn't where")&&!l[1].startsWith('Start there. Tell me'));
   const profile=H.profiles.current();
   return{...st,lines:lines.map(([speaker,text,button,metadata])=>[
    speaker==='JAY'?names[profile]:speaker,text.replace('tap INTERACT','tap Action'),button,
    speaker==='JAY'?{speakerId:profile}:speaker==='PAPI'?{speakerId:'jay'}:metadata
   ])};});}
 function begin(id){if(!api.isOpen()||H.academy.active()||H.outbreak.active())return false;scene=id;owner=state;pan=null;beat=id==='intro'?'opening':id;record('begin',{id});document.body.classList.add('connected-cinematic');o.clearInput();if(id==='intro')H.campaignMusic?.startIntro();return true;}
 function showMenu(){
  if(!noir?.enabled||!mist?.settle||H.academy.active()||H.outbreak.active())return false;
  startupMenu=true;menuCamera??=o.cameraState?.();
  mist.settle();noir.show();return true;
 }
 function dismissMenu(){
  if(!mist?.idling?.())return;
  mist.stop();
  if(menuCamera)o.restoreCamera?.(menuCamera);
  menuCamera=null;o.clearInput();H.campaignMusic?.sync();
 }
 function finish(){const id=scene,hadMist=mist?.active(),natural=mist?.finished();document.body.classList.remove('harbor-mist-active');restoreCommandFrame();scene=null;pan=null;worldCamera=false;document.body.classList.remove('connected-cinematic');H.caper.presenting=presenting;
  if(hadMist)H.campaignMusic?.sync();
  if(owner===state){if(id==='intro'&&!replay){state.intro={done:true,playing:false,setupApplied:true};state.connectedEvents={...state.connectedEvents,firstShiftComplete:true};}campus.follow=snapshot?.campus.follow??true;campus.zoom=snapshot?.campus.zoom||.9;if(hadMist&&!replay)o.restoreCamera?.({x:campus.x,y:campus.y,zoom:campus.zoom,follow:true,autoZoom:snapshot?.campus.autoZoom??true});campus.moved=false;o.clearInput();H.mainCity?.save();}
  if(hadMist&&!showMenu()){mist.stop();if(natural)queueMicrotask(()=>H.mainCity?.openNative('menu'));}
  record('finish',{id,replay});snapshot=null;owner=null;replay=false;}
 csPlay=function(id,steps,done){if(!api.isOpen()||H.academy.active()||H.outbreak.active())return originalPlay.apply(this,arguments);if(csActive)return false;begin(id);return originalPlay(id,steps,function(){try{done?.();}finally{finish();}});};
 function restoreCommandFrame(){
  if(!commandFrame)return;
  const {camera,actor,direction,dir}=commandFrame;
  if(actor)actor.dir=direction;
  if(owner===state){Object.assign(campus,camera);campus.dir=dir;}
  commandFrame=null;
 }
 function commandBeat(id,lines,done){
  if(!api.isOpen()||scene||csActive||o.cruiser?.active()||H.academy.active()||H.outbreak.active())return false;
  const isOrtiz=id==='command-ortiz';
  const actor=o.npcActors.find(a=>(isOrtiz?(a.talk==='marco'||a.source?.talk==='marco'||/\bORTIZ\b/i.test(a.name)):
   a.storyStation&&/^SGT\.?\s+BROOKS$/i.test(a.name))&&Math.hypot(a.x-campus.x,a.y-campus.y)<200);
  if(isOrtiz&&!actor)return false;
  const x=actor?(actor.x+campus.x)/2:campus.x;
  const y=actor?(actor.y+campus.y)/2:campus.y;
  const camera={zoom:campus.zoom,follow:campus.follow,camX:campus.camX,camY:campus.camY};
  commandFrame={camera,actor,direction:actor?.dir,dir:campus.dir};
  snapshot={campus:camera};
  presenting=!!H.caper.presenting;
  H.caper.presenting=true;
  if(actor){
   const dx=campus.x-actor.x,dy=campus.y-actor.y;
   const horizontal=Math.abs(dx)>Math.abs(dy);
   actor.dir=horizontal?(dx>0?'right':'left'):(dy>0?'down':'up');
   campus.dir=horizontal?(dx>0?'left':'right'):(dy>0?'up':'down');
  }
  const speech=!actor&&lines?lines.map(([name,line])=>[name==='SGT. BROOKS'?'SGT. BROOKS · RADIO':name,line]):lines;
  return csPlay(id,[
   {t:'letterbox',on:true},
   {t:'cam',world:true,x,y:y-35,zoom:Math.max(camera.zoom,1.05),dur:.45},
   speech?{t:'say',lines:speech}:{t:'wait',dur:.45}
  ],done);
 }
 csRunStep=function(st){if(!scene)return originalRun(st);if(st.t==='plate'){
   const shots={docks:[[3585,4020],[3760,3970],.8],street:[[2600,1790],[2820,1790],.85],precinct:[[948,1320],[948,1130],.85]},s=shots[st.src];
   if(s){beat=st.src;pan={from:s[0],to:s[1],zoom:s[2],start:performance.now(),dur:st.dur*1000};record('shot',{from:s[0],to:s[1]});}csNext();return;
  }if(scene.startsWith('traffic')){if(st.t==='cam')st={...st,x:(TS.sedan.x+TS.unit.x)/2,y:TS.sedan.y-28};if(st.t==='move'&&!st.connectedPath){const target=st.who==='jay'?(scene==='traffic-arrival'?TS.jayMark:TS.jayOut):(scene==='traffic-arrival'?TS.driverMark:TS.driverDoor);st={...st,x:target.x,y:target.y};}if(st.t==='caption')st={...st,text:st.text.replace(' &middot; <i>placeholder scene, in-game sprites</i>','')};}
  if(st.t==='cam'){worldCamera=!!st.world;}if(st.t==='camoff'){pan=null;worldCamera=false;}if(st.t==='move'&&!st.connectedPath)st=walkStep(st);if(st.t==='say')record('dialogue',{lines:st.lines});return originalRun(st);};
 function walkStep(st){const a=st.who==='jay'?{x:player.x+player.w/2,y:player.y+player.h/2}:st.who==='driver'?csDriver:INTRO_ACTORS[st.who],map=state.map,from=locate(map,a.x,a.y),target=safe(locate(map,st.x,st.y));if(!from)return st;
  const clear=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/6));for(let i=0;i<=n;i++)if(api.test.blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,12,true,false,true))return false;return true;};
  let route=[target];if(!clear(from,target)){
   const step=12,key=(x,y)=>x+','+y,start={x:0,y:0},queue=[start],seen=new Map([[key(0,0),null]]);let end=null;
   for(let i=0;i<queue.length&&i<2200;i++){const n=queue[i],p={x:from.x+n.x*step,y:from.y+n.y*step};if(Math.hypot(p.x-target.x,p.y-target.y)<18&&clear(p,target)){end=n;break;}for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const q={x:n.x+dx,y:n.y+dy},k=key(q.x,q.y);if(seen.has(k)||Math.abs(q.x)>40||Math.abs(q.y)>32)continue;const v={x:from.x+q.x*step,y:from.y+q.y*step};if(Math.hypot(v.x-target.x,v.y-target.y)>Math.hypot(from.x-target.x,from.y-target.y)+160||!clear(p,v))continue;seen.set(k,n);queue.push(q);}}
   if(!end)throw Error('Opening walk has no clear current-world route: '+st.who);route=[target];while(end&&seen.get(key(end.x,end.y))){route.unshift({x:from.x+end.x*step,y:from.y+end.y*step});end=seen.get(key(end.x,end.y));}
   // Collapse only collision-tested straight segments, then let the ORIGINAL
   // move command and csNext advance each remaining waypoint.
   const simple=[];let last=from;while(route.length){let j=route.length-1;while(j>0&&!clear(last,route[j]))j--;last=route[j];simple.push(last);route.splice(0,j+1);}route=simple;
  }
  const moves=route.map(p=>({...st,x:a.x+(p.x-from.x),y:a.y+(p.y-from.y),connectedPath:true}));record('walk',{who:st.who,from,target,waypoints:route});csScript.splice(csIdx,0,...moves.slice(1));return moves[0];
 }
 function progressed(s){return !!(s.closed||s.intro?.setupApplied||s.caper?.orientation||s.caper?.briefed||s.caper?.complete||Object.keys(s.caper?.clues||{}).length||Object.keys(s.evidence||{}).length||Object.keys(s.statements||{}).length||Object.keys(s.findings||{}).some(k=>s.findings[k])||Object.values(s.camp||{}).some(c=>c.done||c.brief)||Object.values(s.gear?.where||{}).some(v=>v==='inv'||v==='equipped')||s.cs?.traffic?.outcomeApplied||s.cs?.traffic?.stage&&s.cs.traffic.stage!=='idle'||s.chapter);}
 function start(isReplay=false,forceDialogue=false){if(window.__rookieDialogueReset){window.__rookieDialogueReset=false;forceDialogue=true;}if(scene||csActive||H.profiles.isOpen()||H.academy.active()||H.outbreak.active()||H.speech.current())return false;if(o.cruiser?.active()){toast('Step out of Unit 9 first, then replay the intro');return false;}closeMenuPage();closeInvPage();closeMap();if(!api.isOpen())H.mainCity?.resume();if(!api.isOpen())return false;
  introActorsHide();snapshot={map:state.map,x:player.x,y:player.y,dir:player.dir,uniform:state.uniform,inCar:state.inCar,campus:{x:campus.x,y:campus.y,dir:campus.dir,zoom:campus.zoom,follow:campus.follow,autoZoom:campus.autoZoom,camX:campus.camX,camY:campus.camY}};replay=isReplay;presenting=!!H.caper.presenting;H.caper.presenting=true;ensureAudio();if(!isReplay){state.intro={done:false,playing:true,setupApplied:false};H.mainCity.save();}starts++;
  if(forceDialogue||classic||!mist)return csPlay('intro',sourceSteps(isReplay),null);
  mist.start();document.body.classList.add('harbor-mist-active');
  return csPlay('intro',[{t:'wait',dur:mist.duration??50},{t:'call',fn:isReplay?introRestore:introApplySetup}],null);
 }
 function maybeStart(){if(!api.isOpen()||H.profiles.isOpen()||scene||csActive||H.speech.current())return;const s=state;s.intro=s.intro||{done:false,playing:false,setupApplied:false};if(s.intro.done){if(!startupMenu){startupMenu=true;showMenu();}return;}
  if(s.intro.playing){owner=state;introApplySetup();s.intro={done:true,playing:false,setupApplied:true};s.connectedEvents={...s.connectedEvents,firstShiftComplete:true};owner=null;H.mainCity.save();record('recovered');return;}
  if(progressed(s)){s.intro={done:true,playing:false,setupApplied:true};H.mainCity.save();record('existing-progress-preserved');return;}start(false);
 }
 function orient(){H.mainCity?.resume();maybeStart();return true;}
 function actors(){if(!api.isOpen())return[];const list=[];if(scene==='intro')for(const [id,a]of Object.entries(INTRO_ACTORS))if(a.on)list.push(Object.assign(actorRefs[id],{...a,id:'opening:'+id,x:a.x+o.STX,y:a.y+o.STY,moving:a.walking,distance:a.walkPhase*22,openingActor:true,source:a}));
  if(['encounter','arrival','outcome'].includes(tsStage())&&(csDriver.on||tsStage()==='encounter')){const a=tsDriverPos(),raw=locate(TS.map,a.x,a.y),p=raw&&safe(raw);if(p)list.push(Object.assign(actorRefs.driver,{id:'traffic:driver',name:'DANA COLE',...p,dir:a.dir,moving:csDriver.walking,distance:csDriver.walkPhase*22,openingActor:true,source:a,role:'office_worker',hat:false,color:'#a34a3a'}));}return list;}
 function syncTraffic(){if(!planTraffic())return;if(!scene&&!csActive){if(tsStage()==='arrival'){tsHandoff();record('traffic-recovered',{stage:'encounter'});}else if(tsStage()==='outcome'){applyTrafficOutcome();record('traffic-recovered',{stage:'done'});}}
  for(let i=o.worldSpots.length-1;i>=0;i--)if(o.worldSpots[i].campaignTraffic)o.worldSpots.splice(i,1);const start=o.worldSpots.find(s=>s.nativeId==='trafficStop');if(start){Object.assign(start,locate(TS.map,TS.sedan.x,TS.sedan.y-42));start.campaignHidden=tsStage()!=='idle';}if(tsStage()!=='encounter')return;for(const sp of TS_SPOTS){const p=safe(locate(TS.map,sp.x,sp.y));if(p)o.worldSpots.push({...sp,...p,id:'campaign:'+sp.id,nativeId:sp.id,nativeMap:TS.map,nativeX:sp.x,nativeY:sp.y,campaignTraffic:true});}}
 const menuVehicle={...trafficVehicle,id:'menu-marina-sedan',color:'#697989'};
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function menuVehicles(){
  if(reducedMotion.matches)return [];
  if(!menuLane){
   const graph=o.streetGraph();if(!graph)return [];
   menuLane=graph.live.map(id=>graph.legs[id]).filter(leg=>leg.path.length>160)
    .map(leg=>{const p=window.ROOKIE_CITY_TRAFFIC.pose(leg.path,leg.path.length/2);return {leg,score:Math.hypot(p.x-5320,p.y-3650)};})
    .sort((a,b)=>a.score-b.score)[0]?.leg;
  }
  if(!menuLane)return [];
  const span=menuLane.path.length,t=(performance.now()/1000)%(span/33+8);
  const distance=t*33;if(distance<23||distance>span-23)return [];
  const {x,y,angle}=window.ROOKIE_CITY_TRAFFIC.pose(menuLane.path,distance);
  const cos=Math.cos(angle),sin=Math.sin(angle);
  Object.assign(menuVehicle,{x,y,angle,cos,sin,dir:Math.abs(cos)>Math.abs(sin)?(cos>0?'right':'left'):(sin>0?'down':'up')});
  return [menuVehicle];
 }
 function vehicles(){if(mist?.idling?.())return menuVehicles();if(planning||!trafficOffset||!api.isOpen()||tsStage()==='done')return[];const p=locate(TS.map,TS.sedan.x,TS.sedan.y);if(!p)return[];Object.assign(trafficVehicle,p);return[trafficVehicle];}
 function abort(){mist?.stop();document.body.classList.remove('harbor-mist-active');if(replay&&owner===state)introRestore();restoreCommandFrame();csStopAll();introActorsHide();scene=null;pan=null;document.body.classList.remove('connected-cinematic');H.caper.presenting=presenting;snapshot=null;owner=null;replay=false;record('cancel');}
 function tick(dt){if(!scene){syncTraffic();return;}if(owner!==state||!csActive){abort();return;}if(mist?.active()){
   const advance=mist.tick(dt,H.cityAudio?.introSurfTime(),H.campaignMusic?.position());
   updateCutscene(advance??dt);H.campaignMusic?.sync();return;
  }const x=campus.x,y=campus.y;updateCutscene(dt);if(!scene||commandFrame)return;const raw=locate(state.map,player.x+player.w/2,player.y+player.h/2),p=raw&&(scene.startsWith('traffic')?safe(raw):raw);if(p){campus.x=p.x;campus.y=p.y;campus.dir=player.dir;campus.moved=!!player.moving;const distance=Math.hypot(p.x-x,p.y-y);if(campus.moved&&distance<30)campus.stride+=distance*.055;}syncTraffic();}
 function camera(){if(!scene){const nm=window.ROOKIE_NOIR_MENU;return nm&&nm.isOpen()&&nm.camera?nm.camera():null;}if(pan){const u=Math.min(1,Math.max(0,(performance.now()-pan.start)/pan.dur)),t=u*u*(3-2*u);return{x:pan.from[0]+(pan.to[0]-pan.from[0])*t,y:pan.from[1]+(pan.to[1]-pan.from[1])*t,zoom:pan.zoom,ease:6};}if(csCam.on){const p=worldCamera?{x:csCam.cx,y:csCam.cy}:locate(state.map,csCam.cx,csCam.cy);if(p)return{...p,zoom:csCam.zoom,ease:6};}return{x:campus.x,y:campus.y,zoom:campus.zoom,ease:9};}
 startIntro=isReplay=>start(!!isReplay);window.ROOKIE.cutscene.startIntro=startIntro;window.ROOKIE.cutscene.play=csPlay;const oldSkip=H.skipIntro;H.skipIntro=()=>scene?skipCutscene():oldSkip();
 H.mainOpening=Object.freeze({start,startDialogue:isReplay=>start(!!isReplay,true),maybeStart,orient,dismissMenu,active:()=>scene==='intro',inspect:()=>({active:scene==='intro',starts,beat,source:classic?'First Shift':originalMist?'Harbor Mist Mystery (previous cut)':'Harbor Mist Mystery',cinematic:mist?.active()?mist.inspect():null,trace:trace.slice()})});
 H.commandBeat=commandBeat;
 H.campaignScenes=Object.freeze({active:()=>!!scene,suspend:()=>{if(scene){snapshot=null;replay=false;abort();}},tick,camera,opening:()=>(mist?.active()||mist?.idling?.())?mist:null,actors,vehicles,resolve:name=>{const n=String(name).toUpperCase();const staged=commandFrame?.actor&&n===(scene==='command-ortiz'?'FOREMAN ORTIZ':'SGT. BROOKS')?commandFrame.actor:null;const a=staged||actors().find(a=>n===a.name.toUpperCase()||n.startsWith(a.name.toUpperCase()+' — '));return a?{ref:a,kind:'connected'}:null;},vehicleBlocks:(x,y,r)=>vehicles().some(v=>Math.max(0,Math.abs(x-v.x)-v.length/2)**2+Math.max(0,Math.abs(y-v.y)-v.width/2)**2<r*r),suppress:a=>!a.openingActor&&scene==='intro'&&INTRO_ACTORS.brooks.on&&/SGT\.?\s*BROOKS/i.test(a.name||''),drawActor:a=>{if(!a.openingActor)return false;if(!window.ROOKIE_CIVILIANS?.draw(g,a))o.paintActor(a);return true;},startTraffic:(sp,dispatch)=>{if(scene||H.speech.current()||!planTraffic())return false;if(tsStage()!=='idle'){dispatch();return true;}const p=locate(TS.map,TS.unit.x,TS.unit.y);if(!p||!o.cruiser.stageForScene({...p,angle:0})){record('traffic-staging-blocked',{point:p});toast('Move clear of the traffic-stop staging area first.');return false;}dispatch();return true;},inspect:()=>({scene,beat,starts,world:'harbor-main',trace:trace.slice()})});
})
