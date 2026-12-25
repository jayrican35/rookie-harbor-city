/* Action scenes for the connected comedy campaign. Uses its single actor pair,
   native speech, simulation clock and save lifecycle. */
window.ROOKIE_COMEDY_ACTIONS=function(io,pair,mayClaim){
 'use strict';
 const {H,host,player,blocked,inside,visible,state,save,free,road,clearInput,bystander,driving,cameraState,frameCamera,restoreCamera}=io;
 const adventures=window.ROOKIE_COMEDY_ADVENTURES||[],qa=new URLSearchParams(location.search).get('pilotQA')==='1';
 const sightings=[
  ['Chicken','🍿','Rude. This vending machine is keeping my audition fee.'],['Banana','📸','The parking meter said yes to a selfie. It has range.'],
  ['Chicken','🧢','My hat dumped me. In public.'],['Banana','🟢','Chicken put a pool noodle in charge. Honestly, an upgrade.'],
  ['Both','♫','One, two, PEEL! You missed your cue, Chicken.'],['Chicken','🛍','My invisible merch sold out. Prove it didn’t.'],
  ['Banana','📦','Chicken says the box fits if we turn the building. I’m taking a break.'],['Chicken','📄','I meant to land like that. Did you get my good side?']
 ];
 const reactions={
  recruits:'Do they issue parking tickets to shopping carts?',traffic:'I still have three napkin permits.',
  marina:'I never knew a fishing rod could be a belt.',parcel:'Does next-day duck delivery cost extra?',
  smoothie:'The pickle one really does have a kick.',olympics:'I’ve never seen someone fall that competitively.',
  detectives:'I knew the gnome was innocent.',party:'That cake has an emergency exit, right?'
 };
 const outcomes={cart:'🛒',tape:'⚠',hat:'🧢',duck:'🐤',splash:'🥤',leaves:'🍂',bike:'🚲',cake:'🎂'};
 const departures={
  recruits:'skate',traffic:'burger',marina:'balloon',parcel:'skate',
  smoothie:'burger',olympics:'skate',detectives:'burger',party:'balloon'
 };
 const sendoffs={
  skate:[[['Chicken','This is a limo if you squint.'],['Banana','Your limo has a shoelace for a seat belt.']],'whistle'],
  burger:[[['Banana','Hold the pickles. Also hold on.'],['Chicken','Easy. I passed my fry-ving test.']],'trombone'],
  balloon:[[['Chicken','I said a grand exit! I did not say altitude!'],['Banana','Too late. Wave at the roof.']],'boing']
 };
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const fit=(u)=>Math.max(0,Math.min(1,u));
 const ease=(u)=>{const t=fit(u);return t*t*(3-2*t);};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const safe=(x,y)=>!inside(x,y)&&!road(x,y)&&!blocked(x,y,15);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 let owner=null,profile=null,track=null,travel=null,run=null,ambient=null,wait=0,clock=0,gag=null,menu=false,panel=null,meetup=null;
 const button=document.createElement('button'),status=document.createElement('div'),box=document.createElement('section');
 button.type='button';button.textContent='Chronicles';button.id='comedyChronicles';button.hidden=true;
 status.id='comedyAdventureStatus';status.hidden=true;status.setAttribute('aria-live','polite');
 box.id='comedyAdventurePanel';box.hidden=true;box.setAttribute('role','region');box.setAttribute('aria-label','Chicken and Banana adventures');
 const curtain=document.createElement('div');
 curtain.id='comedyArrival';curtain.hidden=true;curtain.setAttribute('aria-live','polite');
 const departureControls=document.createElement('div'),departureLine=document.createElement('div');
 const skipDeparture=document.createElement('button');
 departureControls.id='comedyDeparture';departureControls.hidden=true;
 departureLine.setAttribute('aria-live','polite');skipDeparture.type='button';
 skipDeparture.textContent='Skip';skipDeparture.setAttribute('aria-label','Skip comedy exit');
 departureControls.append(departureLine,skipDeparture);
 skipDeparture.onclick=dismissDeparture;
 host.append(button,status,box,curtain,departureControls);
 const make=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node;};
 function remark(speaker,line){
  const text=make('p','');
  text.className='comedy-remark';
  text.append(make('b',speaker),document.createTextNode(' '+line));
  return text;
 }
 function action(label,fn){
  const el=make('button',label);el.type='button';el.onclick=fn;box.append(el);return el;
 }
 function show(title,description){
  box.replaceChildren(make('h2',title),make('p',description));box.hidden=false;clearInput();
 }
 function hide(){box.hidden=true;box.replaceChildren();panel=null;menu=false;clearInput();}
 function data(){return state().connectedEvents?.chronicles||{};}
 function write(change){
  const s=state();
  if(s!==owner)return;
  s.connectedEvents={...s.connectedEvents,chronicles:{...data(),...change}};
  save();
 }
 function restore(scene){
  for(const item of scene?.saved||[]){
   const {actor,original}=item;
   Object.assign(actor,original,{comedyHidden:false});
   if(actor.interaction)Object.assign(actor.interaction,{x:actor.x,y:actor.y});
  }
 }
 // The pair can be picked up and set down only while both origin and
 // destination are off screen. A running scene never teleports on camera.
 function assign(points){
  const actors=pair();
  const saved=actors.map(actor=>({actor,original:{
   x:actor.x,y:actor.y,dir:actor.dir,route:actor.route,targetIndex:actor.targetIndex,
   speed:actor.speed,stepLength:actor.stepLength,moving:actor.moving,pause:actor.pause,distance:actor.distance
  }}));
  actors.forEach((a,i)=>{
   const {x,y}=points[i];
   Object.assign(a,{x,y,dir:i?'left':'right',route:[[x,y],[x,y]],targetIndex:0,moving:false,pause:0});
   if(a.interaction)Object.assign(a.interaction,{x,y});
  });
  return {actors,saved};
 }
 function release(scene,force=false){
  if(!scene)return true;
  if(!force&&(scene.actors.some(a=>!a.comedyHidden&&visible(a))||scene.saved.some(item=>visible(item.original))))return false;
  restore(scene);return true;
 }
 function cancel(force=false){
  if(run?.phase==='departure')finishDeparture(run,false);
  if(run&&!release(run,force)){
   run.phase='retire';run.index=run.adventure.steps.length;
  }else run=null;
  if(ambient&&release(ambient,force))ambient=null;
  travel=null;meetup=null;curtain.hidden=true;panel&&hide();
 }
 function segment(a,b,clear=safe){
  const count=Math.ceil(distance(a,b)/13);
  for(let i=0;i<=count;i++){
   const t=count?i/count:0;
   if(!clear(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;
  }
  return true;
 }
 const layouts=new Map();
 function validLayout(adventure){
  if(layouts.has(adventure.id))return layouts.get(adventure.id);
  const [x,y]=adventure.at;
  const offsets=[[0,0]];
  for(const r of [38,74,118,170,222,296,370])for(let i=0;i<16;i++)offsets.push([Math.round(Math.cos(i*Math.PI/8)*r),Math.round(Math.sin(i*Math.PI/8)*r)]);
  for(const [dx,dy] of offsets){
   const center={x:x+dx,y:y+dy};
   for(const sign of [1,-1]){
    const pos=(a,b)=>({x:center.x+a*sign,y:center.y+b});
    const actors=[pos(-27,-12),pos(27,-12)],stations=[pos(-48,43),pos(4,64),pos(56,36),pos(0,16)];
    const points=[center,...actors,...stations];
    if(points.every(p=>segment(center,p))){
     const result={center,actors,stations};layouts.set(adventure.id,result);return result;
    }
   }
  }
  return null;
 }
 function journal(){
  if(!free()||panel||H.speech?.current())return false;
  if(menu){hide();return true;}
  const completed=data().completed||{},number=Object.keys(completed).length;
  show('Chicken & Banana Chronicles',number+' of '+adventures.length+' adventures completed');
  menu=true;
  for(const a of adventures){
   action((completed[a.id]?'✓ ':track===a.id?'› ':'')+a.district+' · '+a.title,()=>{
    if(track!==a.id||run?.adventure.id!==a.id)cancel();
    track=a.id;write({tracked:a.id});hide();
   });
  }
  const finds=data().discoveries||[];
  if(finds.length)box.append(make('small','Discoveries: '+finds.join(' · ')));
  if(data().medal)box.append(make('small','Chicken Olympics medal: '+data().medal));
  if(number===adventures.length)action('Watch the victory parade',()=>{
   hide();reward();
  });
  action('Close',hide);
  return true;
 }
 button.onclick=journal;
 function speak(lines,scene,callback){
  return window.ROOKIE_COMIC.sequence(lines,{actors:scene?.actors||pair(),
   styles:{Chicken:'excited',Banana:'normal'}},callback);
 }
 function reward(){
  const p=player();gag={at:{x:p.x,y:p.y},until:clock+3.2,kind:'🏆',confetti:true};
  H.comicDialogue?.pop?.();
  speak([['Chicken','Our victory parade is going to be huge.'],
   ['Banana','The route is one circle around my shoe.'],
   ['Chicken','Huge for your shoe.']],run);
 }
 function trackedLayout(){
  const adventure=adventures.find(a=>a.id===track);
  const layout=adventure&&validLayout(adventure);
  return layout?{adventure,layout}:null;
 }
 function activePoint(){
  return run?.phase==='intro'?run.layout.center:run?.phase==='play'?run.layout.stations[run.index]:null;
 }
 function canUse(){
  const point=activePoint();
  return !!point&&free()&&!menu&&!panel&&!meetup&&distance(player(),point)<36;
 }
 function completeStep(){
  if(!run||run.phase!=='play')return;
  const {adventure,index}=run;
  H.comicDialogue?.pop?.();
  gag={at:{...run.layout.stations[index]},until:clock+1.4,kind:adventure.steps[index].icon,scene:run};
  if(adventure.id==='recruits'&&index===0){
   run.actors[0].dir='left';run.actors[1].dir='down';
  }
  run.index++;
  if(run.index===adventure.steps.length){
   run.phase='gag';run.until=clock+2.8;
   for(const a of run.actors)a.comedyHidden=false;
   gag={at:{...run.layout.center},until:run.until,kind:outcomes[adventure.prop],confetti:['cake','splash','leaves'].includes(adventure.prop),scene:run,finale:true};
   const effect=({parcel:'duck',olympics:'whistle',traffic:'trombone'})[adventure.id]||'boing';
   H.cityAudio?.play('comedy-'+effect,.32,run.layout.center,1,1000);
   if(adventure.id==='traffic')H.cityAudio?.horn?.(run.layout.center);
  }
 }
 function challenge(puzzle){
  const scene=run;
  show(scene.adventure.title,puzzle.question);
  box.querySelector('p').className='comedy-puzzle-question';
  const progress=make('small',puzzle.subject+' · '+(scene.index+1)+' of '+scene.adventure.steps.length);
  progress.className='comedy-puzzle-progress';
  box.insertBefore(progress,box.querySelector('p'));
  const feedback=make('div','');
  feedback.className='comedy-puzzle-feedback';feedback.setAttribute('role','status');
  const current={type:'puzzle',subject:puzzle.subject,solved:false};
  panel=current;
  const attempt=window.ROOKIE_HARBOR_LEARNING?.session(puzzle);
  const buttons=puzzle.options.map((label,i)=>action(label,event=>{
   if(panel!==current||current.solved)return;
   if(!(attempt?.tryAnswer(i)?.correct??(i===puzzle.answer))){
    buttons[i].disabled=true;
    buttons[i].classList.add('comedy-puzzle-retry');
    showHint('Try another answer. ');
    if(event.detail===0)buttons.find(button=>!button.disabled)?.focus({preventScroll:true});
    return;
   }
   current.solved=true;
   scene.choices.push(label);
   for(const button of buttons)button.disabled=true;
   buttons[i].classList.add('comedy-puzzle-correct');
   hint.hidden=true;back.hidden=true;
   feedback.classList.add('comedy-puzzle-solved');
   feedback.replaceChildren(make('strong',puzzle.explanation));
   for(const [speaker,line] of puzzle.banter)feedback.append(remark(speaker,line));
   const next=action(scene.index+1===scene.adventure.steps.length?'See what happens':'Next clue',continuePuzzle);
   next.className='comedy-puzzle-next';
   if(event.detail===0)next.focus({preventScroll:true});
  }));
  box.append(feedback);
  const hint=action('Show hint',()=>showHint(''));
  hint.className='comedy-puzzle-secondary';
  const back=action('Back',hide);
  back.className='comedy-puzzle-secondary';
  function showHint(prefix){
   hint.hidden=true;
   feedback.textContent=prefix+'Hint: '+(attempt?.hint()??puzzle.hint);
  }
 }
 function continuePuzzle(){
  if(!panel?.solved)return false;
  hide();completeStep();return true;
 }
 function interact(){
  if(!canUse())return false;
  if(run.phase==='intro'){
   const scene=run;
   const opener=data().completed?.[run.adventure.id]?
    [['Banana','You came back. Chicken’s confidence is now a group project.'],...scene.adventure.open]:scene.adventure.open;
   if(speak(opener,scene,()=>{if(run===scene&&owner===state()){run.phase='play';run.playStarted=clock;}}))run.phase='opening';
   return true;
  }
  const step=run.adventure.steps[run.index];
  challenge(step);
  return true;
 }
 function finish(scene){
  if(run!==scene||owner!==state())return;
  const info=data(),id=scene.adventure.id,completed={...info.completed,[id]:true};
  const history=(info.history||[]).slice(-23).concat(id);
  const discoveries=[...new Set([...(info.discoveries||[]),scene.adventure.prop])];
  const medal=id==='olympics'?'Gold':info.medal;
  write({completed,history,discoveries,choices:{...info.choices,[id]:scene.choices.slice()},tracked:null,medal});
  track=null;wait=clock+18;
  startDeparture(scene,Object.keys(completed).length===adventures.length);
 }
 // Include the full sprite and the outermost part of the prop. Check the
 // rendered camera as well as its target before removing the actors.
 function beyondFrame(frame,x,y,kind,margin=0){
  const w=frame.width/(2*frame.zoom),h=frame.height/(2*frame.zoom);
  return x+62<frame.x-w-margin||x-62>frame.x+w+margin||
   y+24<frame.y-h-margin||y-(kind==='balloon'?133:78)>frame.y+h+margin;
 }
 const exitDirections=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]];
 function groundExit(from,frame,kind,allowRoad){
  const spacing=44,limit=24,gap=kind==='skate'?29:21;
  const pointCache=new Map();
  const clear=(x,y)=>{
   const key=x+':'+y;
   if(!pointCache.has(key))pointCache.set(key,!inside(x,y)&&!blocked(x,y,15)&&(allowRoad||!road(x,y)));
   return pointCache.get(key);
  };
  const follows=(a,b)=>[-gap,0,gap].every(dx=>segment({x:a.x+dx,y:a.y},{x:b.x+dx,y:b.y},clear));
  const queue=[{...from,col:0,row:0,parent:null}],visited=new Set(['0:0']);
  for(let i=0;i<queue.length&&i<560;i++){
   const node=queue[i];
   if(beyondFrame(frame,node.x,node.y,kind,30)){
    const route=[];
    for(let point=node;point;point=point.parent)route.push({x:point.x,y:point.y});
    route.reverse();
    // Keep the turns that clear buildings. Merge open runs so the prop
    // follows a street or walk rather than changing heading every tile.
    const streamlined=[route[0]];
    for(let j=1;j<route.length-1;j++){
     if(!follows(streamlined.at(-1),route[j+1]))streamlined.push(route[j]);
    }
    return streamlined.concat(route.at(-1));
   }
   for(const [dx,dy] of exitDirections){
    const col=node.col+dx,row=node.row+dy,key=col+':'+row;
    if(visited.has(key)||Math.max(Math.abs(col),Math.abs(row))>limit)continue;
    const next={x:from.x+col*spacing,y:from.y+row*spacing,col,row,parent:node};
    if(!follows(node,next))continue;
    visited.add(key);queue.push(next);
   }
  }
  return null;
 }
 function departurePath(scene,kind,prior){
  const [first,second]=scene.actors;
  const from={x:(first.x+second.x)/2,y:(first.y+second.y)/2};
  const gap=kind==='skate'?29:21;
  // This is the shot the pair leaves. After the opening move the view
  // stays with the player instead of chasing the prop to its destination.
  const focus=distance(prior,from)>180?player():prior;
  const frame=reducedMotion.matches?prior:frameCamera(
   lerp(focus.x,from.x,.32),lerp(focus.y,from.y-20,.32),
   Math.max(1.15,Math.min(1.56,prior.zoom*1.14))
  );
  let route,maxLift=0;
  if(kind==='balloon'){
   const flip=from.x<frame.x?-1:1;
   route=[from,{x:from.x+flip*152,y:from.y-36}];
   maxLift=Math.max(150,route[1].y-(frame.y-frame.height/(2*frame.zoom))+61);
  }else{
   route=groundExit(from,frame,kind,false)||groundExit(from,frame,kind,true);
   if(!route)return null;
  }
  const to=route.at(-1),flip=route[1].x<from.x?-1:1;
  const board=[{x:from.x-gap*flip,y:from.y},{x:from.x+gap*flip,y:from.y}];
  if(kind!=='balloon'&&!scene.actors.every((actor,i)=>segment(actor,board[i])))return null;
  const lengths=route.slice(1).map((point,i)=>distance(route[i],point));
  const length=lengths.reduce((sum,d)=>sum+d,0);
  return {from,to,board,flip,route,lengths,length,frame,maxLift};
 }
 function exitPosition(exit,progress){
  let remaining=exit.length*progress;
  for(const [i,length] of exit.lengths.entries()){
   if(remaining<=length){
    const a=exit.route[i],b=exit.route[i+1],fraction=remaining/length;
    return {x:lerp(a.x,b.x,fraction),y:lerp(a.y,b.y,fraction)};
   }
   remaining-=length;
  }
  return exit.to;
 }
 function startDeparture(scene,parade){
  const prior=cameraState();
  let kind=departures[scene.adventure.id],path=departurePath(scene,kind,prior);
  if(!path){kind='balloon';path=departurePath(scene,kind,prior);}
  const [lines,sound]=sendoffs[kind];
  H.cityAudio?.load('comedy-'+sound);
  scene.exit={kind,...path,prior,parade,started:clock,shotStarted:clock,lift:0,roll:0,sound,reply:lines[1],
   duration:kind==='balloon'?4.7:Math.max(4.1,Math.min(7.3,path.length/113)),
   x:path.from.x,y:path.from.y,original:scene.actors.map(a=>({x:a.x,y:a.y}))};
  scene.phase='departure';
  departureLine.replaceChildren(remark(...lines[0]));departureControls.hidden=false;
  clearInput();
 }
 function finishDeparture(scene,allowReward=true){
  const exit=scene.exit;
  scene.phase='retire';scene.departed=true;scene.exit=null;
  for(const actor of scene.actors)actor.comedyHidden=true;
  departureControls.hidden=true;clearInput();
  if(!reducedMotion.matches)restoreCamera(exit.prior);
  if(allowReward&&exit.parade&&free())reward();
 }
 function dismissDeparture(){
  if(run?.phase!=='departure')return false;
  const exit=run.exit;
  if(!exit.returning){
   exit.returnFrom=departureCamera();
   exit.returning=clock;exit.returnDuration=.58;
   for(const actor of run.actors)actor.comedyHidden=true;
   departureControls.hidden=true;
  }
  return true;
 }
 function advanceDeparture(scene){
  const exit=scene.exit;
  if(!free()){finishDeparture(scene,false);return;}
  if(exit.returning){
   if(clock-exit.returning>=exit.returnDuration)finishDeparture(scene);
   return;
  }
  const elapsed=clock-exit.started;
  if(exit.reply&&clock-exit.shotStarted>=1.65){
   departureLine.replaceChildren(remark(...exit.reply));exit.reply=null;
  }
  const load=ease(elapsed/.58),p=fit((elapsed-.58)/exit.duration);
  const travel=p*p*(2-p);
  const lastX=exit.x,lastY=exit.y;
  const next=exitPosition(exit,travel);
  exit.lift=exit.maxLift*travel;
  exit.roll=reducedMotion.matches?0:Math.sin(elapsed*9)*Math.min(1,p*8);
  exit.x=next.x;exit.y=next.y;
  const dx=exit.x-lastX,dy=exit.y-lastY;
  if(Math.hypot(dx,dy)>.01)exit.dir=Math.abs(dx)>=Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
  if(elapsed>.48&&!exit.played){
   exit.played=true;
   H.cityAudio?.play('comedy-'+exit.sound,.27,exit.from,1,1000);
  }
  scene.actors.forEach((actor,i)=>{
   const to=exit.board[i],from=exit.original[i];
   const x=lerp(from.x,to.x,load)+exit.x-exit.from.x,y=lerp(from.y,to.y,load)+exit.y-exit.from.y;
   actor.distance=(actor.distance||0)+Math.hypot(x-actor.x,y-actor.y);
   actor.x=x;actor.y=y;
   actor.dir=exit.dir||(exit.flip<0?'left':'right');
   if(actor.interaction)Object.assign(actor.interaction,{x:actor.x,y:actor.y});
  });
  const current=cameraState();
  if(p===1&&(current.width!==exit.frame.width||current.height!==exit.frame.height)){
   // A device rotation can widen the shot in the middle of the exit.
   // Continue from the current pose against the new viewport.
   if(exit.kind==='balloon'){
    exit.maxLift=Math.max(exit.maxLift,exit.y-current.y+current.height/(2*current.zoom)+62);
    exit.frame={...exit.frame,width:current.width,height:current.height};
   }else{
    const frame=reducedMotion.matches?current:frameCamera(exit.frame.x,exit.frame.y,exit.frame.zoom);
    const route=groundExit({x:exit.x,y:exit.y},frame,exit.kind,true);
    if(route){
     exit.route=route;exit.from=route[0];exit.to=route.at(-1);
     exit.lengths=route.slice(1).map((point,i)=>distance(route[i],point));
     exit.length=exit.lengths.reduce((sum,d)=>sum+d,0);
     exit.board=scene.actors.map(a=>({x:a.x,y:a.y}));exit.original=exit.board;
     exit.started=clock-.58;exit.duration=Math.max(2.6,exit.length/113);
    }
    exit.frame=frame;
   }
   return;
  }
  if(p>.45&&beyondFrame(current,exit.x,exit.y-exit.lift,exit.kind)){
   exit.offscreen=true;
   exit.returnFrom=departureCamera();
   exit.returning=clock;exit.returnDuration=.88;
   for(const actor of scene.actors)actor.comedyHidden=true;
   departureControls.hidden=true;
  }else if(p===1&&elapsed>exit.duration+3){
   // Release input if an unrelated camera takeover prevents the last shot.
   finishDeparture(scene);
  }
 }
 function departureCamera(){
  const exit=run?.exit;
  if(!exit||reducedMotion.matches)return null;
  const {prior}=exit;
  if(exit.returning){
   const t=ease((clock-exit.returning)/exit.returnDuration),from=exit.returnFrom||prior;
   return {x:lerp(from.x,prior.x,t),y:lerp(from.y,prior.y,t),zoom:lerp(from.zoom,prior.zoom,t),ease:13};
  }
  const intro=ease((clock-exit.shotStarted)/.86),frame=exit.frame;
  return {x:lerp(prior.x,frame.x,intro),y:lerp(prior.y,frame.y,intro),
   zoom:lerp(prior.zoom,frame.zoom,intro),ease:10};
 }
 function arrival(adventure,layout){
  const effect=({parcel:'duck',olympics:'whistle',traffic:'trombone'})[adventure.id]||'boing';
  H.cityAudio?.load('comedy-'+effect);
  const owned=assign(layout.actors);
  if(adventure.id==='party'){
   owned.actors[0].comedyHidden=true;
  }
  run={...owned,adventure,layout,index:0,phase:'intro',choices:[],started:clock};
  travel=null;
 }
 function trackedArrival(){
  if(meetup){
   if(!free()||track!==meetup.adventure.id){
    meetup=null;curtain.hidden=true;return;
   }
   if(!meetup.staged&&clock>=meetup.at){
    // A scene change covers any relocation of the existing pair, including
    // a destination that came into view before the off-screen handoff.
    if(!mayClaim(true)){meetup=null;curtain.hidden=true;return;}
    if(run)release(run,true);
    if(ambient)release(ambient,true);
    run=ambient=null;
    for(const actor of pair())actor.comedyHidden=false;
    arrival(meetup.adventure,meetup.layout);
    meetup.staged=true;meetup.at=clock+.32;
   }else if(meetup.staged&&clock>=meetup.at){
    meetup=null;curtain.hidden=true;interact();
   }
   return;
  }
  if(!track||!free()||menu||panel||H.speech?.current())return;
  const target=trackedLayout();
  if(!target||distance(player(),target.layout.center)>=36)return;
  if(run?.adventure.id===track&&run.phase!=='retire'){
   if(run.phase==='intro')interact();
   return;
  }
  if(pair().some(a=>!a))return;
  meetup={...target,at:clock+.24,staged:false};
  curtain.textContent=target.adventure.title;curtain.hidden=false;
  clearInput();
 }
 function activeTick(){
  if(!run)return;
  if(run.phase==='departure'){advanceDeparture(run);return;}
  if(run.phase==='retire'){
   if(!run.departed)for(const a of run.actors)a.comedyHidden=false;
   if(release(run))run=null;
   return;
  }
  if(!free()&&!H.speech?.current()){if(run.phase!=='intro'){hide();run.phase='retire';}return;}
  const d=distance(player(),run.layout.center);
  const abandoned=run.phase==='intro'?d>2400||clock-run.started>130:d>375;
  if(abandoned&&!H.speech?.current()){hide();run.phase='retire';wait=clock+8;return;}
  if(run.phase==='gag'&&!run.reaction&&clock>=run.until-2.15){
   const witness=bystander?.(run.layout.center);
   if(witness)run.reaction=window.ROOKIE_COMIC.reaction(witness,reactions[run.adventure.id],'laughter',false,2);
  }
  if(run.phase==='gag'&&clock>=run.until){
   const scene=run;
   for(const a of run.actors)a.comedyHidden=false;
   if(speak(run.adventure.end,scene,()=>finish(scene)))run.phase='ending';
  }
 }
 function ambientTick(adventure,layout){
  if(!layout||data().completed?.[adventure.id]!==true||clock<wait||!free()||!mayClaim())return;
  if(pair().some(a=>!a)||pair().some(visible)||layout.actors.some(visible))return;
  const index=adventures.indexOf(adventure);
  ambient={...assign(layout.actors),index,seen:false,at:layout.center,until:clock+40};
  for(const a of ambient.actors)a.comedyHidden=sightings[index][0]!=='Both'&&a.name!==sightings[index][0];
  wait=clock+60;
 }
 function renderUI(){
  const available=free(),behindWheel=!!driving?.();
  button.hidden=!available||!!H.speech?.current()||!!meetup||!!panel||run?.phase==='departure';
  let text='';
  if(run&&['intro','play'].includes(run.phase)&&(!track||track===run.adventure.id)&&!behindWheel){
   const p=activePoint(),d=distance(player(),p);
   const instruction=run.phase==='intro'?'Meet Chicken and Banana':run.adventure.steps[run.index].objective;
   text=instruction+(d>36?' · '+Math.round(d)+' away':'');
  }else if(track){
   const target=trackedLayout();
   if(target){
    const p=player(),c=target.layout.center,dx=c.x-p.x,dy=c.y-p.y,d=distance(p,c);
    const arrow=Math.abs(dx)>Math.abs(dy)?dx<0?'←':'→':dy<0?'↑':'↓';
    text=d<90&&behindWheel?'Park and walk to the gold marker':
     'Meet Chicken and Banana · '+arrow+' '+Math.round(d)+' away';
   }
  }
  status.hidden=(!available&&!behindWheel)||!text||!box.hidden||!!meetup||!!H.speech?.current();
  if(status.textContent!==text)status.textContent=text;
 }
 function tick(dt){
  clock+=dt;
  if(owner!==state()||profile!==H.profiles.current()){
   for(const a of pair())if(a)a.comedyHidden=false;
   cancel(true);hide();owner=state();profile=H.profiles.current();track=data().tracked||null;wait=0;gag=null;
  }
  if((menu||panel)&&!free())hide();
  activeTick();
  trackedArrival();
  if(ambient){
   if(!ambient.seen&&free()&&distance(player(),ambient.at)<135){
    const [name,icon,line]=sightings[ambient.index],actor=ambient.actors.find(a=>a.name===name)||ambient.actors[0];
    if(window.ROOKIE_COMIC.reaction(actor,line,'confusion',false,3)){
     ambient.seen=true;gag={at:ambient.at,until:clock+3,kind:icon,scene:ambient};
     const info=data();write({discoveries:[...new Set([...(info.discoveries||[]),line])]});
    }
   }
   if(clock>ambient.until||track||!free()){
    if(release(ambient)){
     for(const a of ambient.actors)a.comedyHidden=false;
     ambient=null;
    }
   }
  }
  if(!run&&!ambient&&!meetup&&free()&&mayClaim()&&!menu&&clock>=wait){
   const p=player();
   const nearest=adventures.map(a=>({a,d:distance(p,{x:a.at[0],y:a.at[1]})})).filter(o=>o.d<2400).sort((a,b)=>a.d-b.d);
   const adventure=track?nearest.find(o=>o.a.id===track)?.a:nearest.find(o=>!data().completed?.[o.a.id])?.a;
   const layout=adventure&&validLayout(adventure);
   if(layout&&pair().every(a=>a&&!visible(a))&&!layout.actors.some(visible)){
    if(travel?.id!==adventure.id)travel={id:adventure.id,arrival:clock+4.5};
    if(clock>=travel.arrival)arrival(adventure,layout);
   }else if(!adventure&&nearest.length)ambientTick(nearest[0].a,validLayout(nearest[0].a));
  }
  renderUI();
 }
 const dot=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
 function finale(g,kind,x,y,t){
  const p=Math.min(1,t/1.25);
  g.save();g.translate(x,y);g.lineWidth=3;
  if(kind==='cart'||kind==='bike'){
   g.translate((p-.5)*64,0);
   for(const dx of [-17,17]){
    dot(g,dx,0,kind==='bike'?10:5,'#20344a');dot(g,dx,0,kind==='bike'?7:2,'#bccdd3');
   }
   g.strokeStyle='#7ab9d3';g.beginPath();g.moveTo(-17,0);g.lineTo(2,-18);g.lineTo(17,0);g.lineTo(-17,0);g.stroke();
   if(kind==='cart'){
    g.fillStyle='#a6b8bc';g.fillRect(-25,-22,49,15);g.strokeStyle='#506477';g.strokeRect(-25,-22,49,15);
    dot(g,14,-25,5,t%0.3<.15?'#ec545c':'#5fb9ef');
   }
  }else if(kind==='tape'){
   g.rotate(Math.sin(t*9)*.16);
   for(let i=-25;i<26;i+=7){
    g.fillStyle=i%2?'#f5c453':'#26373b';g.fillRect(i,-19,7,7);g.fillRect(-i,-8,7,6);
   }
  }else if(kind==='duck'){
   g.fillStyle='#af7548';g.fillRect(-24,-16,48,23);g.fillStyle='#e4b77b';g.fillRect(-24,-21,48,6);
   dot(g,0,-14-p*17,11,'#ffdb60');dot(g,6,-20-p*17,8,'#fff081');dot(g,13,-18-p*17,4,'#f1903e');
   dot(g,8,-24-p*17,1.6,'#313348');
  }else if(kind==='cake'){
   for(const [w,h,y,c] of [[47,15,-10,'#e5a1b4'],[36,14,-23,'#f4e0bc'],[24,12,-35,'#edabc8']]){
    g.fillStyle=c;g.fillRect(-w/2,y,w,h);g.fillStyle='#fff0d9';g.fillRect(-w/2,y,w,3);
   }
   for(let i=-8;i<=8;i+=8){g.fillStyle='#bf4f73';g.fillRect(i,-43,2,8);dot(g,i+1,-44,2,'#ffd470');}
  }else if(kind==='hat'){
   g.strokeStyle='#d1decf';g.beginPath();g.moveTo(-27,0);g.quadraticCurveTo(-9,-51,37,-17);g.stroke();
   g.fillStyle='#3c79ad';g.fillRect(20,-24,20,8);g.fillStyle='#eac790';g.fillRect(16,-16,29,3);
  }else{
   for(let i=0;i<13;i++){
    const theta=i*.64,travel=9+(i%4)*6+p*20;
    dot(g,Math.cos(theta)*travel,-8+Math.sin(theta)*travel*.5,2+i%3,kind==='splash'?['#ff668b','#a3e283','#f3c567'][i%3]:['#af7a39','#eabe51','#a24b42'][i%3]);
   }
  }
  g.restore();
 }
 function trafficLimit(car){
  if(run?.adventure.id!=='traffic'||run.phase!=='play'||run.index>=3||clock-run.playStarted>10||!free())return Infinity;
  if(Math.abs(car.y-1784)>52)return Infinity;
  const heading=Math.cos(car.angle);
  if(Math.abs(heading)<.8)return Infinity;
  const distance=(5820-car.x)*Math.sign(heading);
  if(distance<86||distance>220)return Infinity;
  return Math.max(0,(distance-101)*.75);
 }
 function departureProp(g,exit){
  if(exit.returning)return;
  g.save();g.globalAlpha=ease((clock-exit.started)/.24);
  g.translate(exit.x,exit.y);
  if(exit.kind==='balloon'){
   g.fillStyle='rgba(11,26,40,.22)';g.beginPath();
   g.ellipse(0,6,Math.max(7,41-exit.lift*.15),7,0,0,Math.PI*2);g.fill();
   g.translate(0,-exit.lift);
   for(const [x,y,rx,ry,color] of [
    [-25,-82,22,26,'#df4e58'],[25,-82,21,26,'#48a5d5'],[0,-99,23,27,'#eab443']
   ]){
    g.strokeStyle='#f5dbb1';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y+ry-1);g.lineTo(x*.88,-5);g.stroke();
    g.fillStyle='#243044';g.beginPath();g.ellipse(x,y,rx+1.5,ry+1.5,0,0,Math.PI*2);g.fill();
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
    g.fillStyle='#fff3d65c';g.beginPath();g.ellipse(x-7,y-7,4.5,9,-.28,0,Math.PI*2);g.fill();
   }
   g.fillStyle='#4f382a';g.beginPath();g.roundRect(-37,-13,74,25,6);g.fill();
   g.fillStyle='#a56c3b';g.fillRect(-34,-8,68,15);g.fillStyle='#dfa962';g.fillRect(-36,-12,72,5);
   for(let row=0;row<3;row++)for(let i=-29+row%2*4;i<31;i+=9){
    g.fillStyle=row%2?'#bc8049':'#805433';g.fillRect(i,-5+row*5,7,2);
   }
  }else if(exit.kind==='burger'){
   g.scale(exit.flip,1);
   g.fillStyle='#1a2530';g.beginPath();g.ellipse(0,8,47,8,0,0,Math.PI*2);g.fill();
   for(const x of [-29,30]){dot(g,x,5,8,'#202734');dot(g,x,5,4,'#aeb7bd');}
   g.fillStyle='#5b392c';g.beginPath();g.roundRect(-44,-16,88,23,7);g.fill();
   g.fillStyle='#d98c38';g.beginPath();g.roundRect(-42,-8,84,12,6);g.fill();
   g.fillStyle='#7c4634';g.fillRect(-42,-14,84,6);
   g.fillStyle='#9e5a31';g.beginPath();g.moveTo(-44,-16);
   g.bezierCurveTo(-38,-51,38,-51,44,-16);g.closePath();g.fill();
   g.fillStyle='#e8a451';g.beginPath();g.moveTo(-42,-18);
   g.bezierCurveTo(-31,-45,31,-45,42,-18);g.closePath();g.fill();
   g.fillStyle='#ffe5ab';
   for(let x=-28;x<=28;x+=9)g.fillRect(x,-31+Math.abs(x)*.33,3,2);
   g.fillStyle='#bf4e3a';g.fillRect(-42,-16,84,3);
   g.fillStyle='#9dac4b';
   for(let x=-41;x<39;x+=8)g.fillRect(x,-14+(x%3+2),8,4);
   g.fillStyle='#ffdab0';g.fillRect(41,-9,4,4);
  }else{
   g.scale(exit.flip,1);
   g.strokeStyle='#f9da82';g.lineWidth=2.5;g.beginPath();
   g.moveTo(-22,-18);g.quadraticCurveTo(0,-6+exit.roll*2,22,-19);g.stroke();
   g.translate(-29,5);g.rotate(exit.roll*.06);
   g.fillStyle='#412736';g.beginPath();g.roundRect(-23,-5,46,9,4);g.fill();
   g.fillStyle='#ed7771';g.fillRect(-20,-5,40,3);
   for(const x of [-15,15]){dot(g,x,5,4,'#253245');dot(g,x,5,1.6,'#a1c8ca');}
  }
  g.restore();
 }
 function paint(g){
  if(!free()&&!driving?.()&&!H.speech?.current())return;
  const point=activePoint();
  const stagingPoint=track&&(!run||run.phase==='retire'||run.adventure.id!==track)?trackedLayout()?.layout.center:null;
  const P=stagingPoint||point;
  g.save();
  if(P){
   const icon=stagingPoint||run.phase==='intro'?'!':run.adventure.steps[run.index].icon;
   g.strokeStyle='#ffe384';g.lineWidth=2;g.beginPath();g.ellipse(P.x,P.y+4,14,7,0,0,Math.PI*2);g.stroke();
   g.font='bold 22px system-ui';g.textAlign='center';g.fillStyle='#fff1a0';g.fillText(icon,P.x,P.y-12);
  }
  if(gag&&clock<gag.until){
   const {x,y}=gag.at,phase=Math.min(1,(gag.until-clock)/.4),rise=10+Math.sin(clock*8)*8;
   if(gag.finale)finale(g,gag.scene.adventure.prop,x,y,2.8-(gag.until-clock));
   g.globalAlpha=phase;g.textAlign='center';g.font='bold 38px system-ui';g.fillStyle='#fff5da';
   g.fillText(gag.kind,x,y-16-rise);
   if(gag.confetti)for(let i=0;i<22;i++){
    g.fillStyle=['#ffd94a','#ff6286','#5ce9fa'][i%3];
    g.fillRect(x+Math.sin(i*3.18+clock*2)*(18+i*2),y-28-(i*7+clock*116)%69,4,3);
   }
  }
  g.restore();
 }
 function drawActor(g,a,draw){
  if(a.comedyHidden)return true;
  if(run?.exit&&run.actors.includes(a)){
   const exit=run.exit;
   g.save();
   const rocking=exit.kind==='skate'?exit.roll*(a===run.actors[0]?3:1.5):exit.roll*.75;
   g.translate(a.x,a.y-exit.lift-rocking);g.translate(-a.x,-a.y);
   const moving=a.moving;
   a.moving=exit.kind==='skate'&&a===run.actors[1]&&clock-exit.started>.38;
   const drawn=draw();
   a.moving=moving;g.restore();return drawn;
  }
  const wearing=run?.actors.includes(a)&&['recruits','marina'].includes(run.adventure.id)&&run.phase!=='retire';
  const animated=gag&&clock<gag.until&&gag.scene?.actors.includes(a);
  if(!wearing&&!animated)return draw();
  g.save();
  if(animated){
   const t=gag.until-clock,k=Math.min(1,t*6),phase=clock*11+(a.name==='Banana'?1:0);
   const chicken=a.name==='Chicken',kind=gag.scene?.adventure?.prop;
   const reveal=gag.finale&&kind==='cake'&&chicken?Math.max(0,1-Math.max(0,2.8-t-.30)/1.38):0;
   const jump=reveal?27*Math.sin(Math.min(1,Math.max(0,2.8-t)/.48)*Math.PI/2):Math.abs(Math.sin(phase))*15*k;
   g.translate(a.x+(gag.at.x-a.x)*reveal,a.y+(gag.at.y-a.y)*reveal-jump);
   const roll=gag.finale&&kind==='leaves'&&chicken;
   g.rotate(roll?phase*.40:Math.sin(phase)*.25*k);g.translate(-a.x,-a.y);
  }
  const handled=draw();
  if(wearing&&!(gag?.finale&&run.adventure.id==='marina')){
   const y=a.y-(a.head||60)+6;
   g.fillStyle='#325e98';g.fillRect(a.x-12,y-7,24,8);
   g.fillStyle='#b4cbe0';g.fillRect(a.x-14,y,29,3);
   g.fillStyle='#f6cc60';g.fillRect(a.x-2,y-5,4,3);
  }
  g.restore();return handled;
 }
 return {tick,canUse,interact,paint,drawActor,drawDeparture:g=>{if(run?.exit)departureProp(g,run.exit);},trafficLimit,journal,tracked:()=>track,camera:departureCamera,departing:()=>run?.phase==='departure',blocked:()=>!!panel||menu||!!meetup||run?.phase==='departure',owns:()=>!!run||!!ambient||!!meetup,
  holds:a=>!!run?.actors.includes(a)||!!ambient?.actors.includes(a),
  close:()=>{for(const a of pair())if(a)a.comedyHidden=false;cancel(true);hide();button.hidden=true;},
  dismiss:()=>{if(dismissDeparture()||continuePuzzle())return true;if(!menu&&!panel)return false;hide();return true;},
  qa:()=>qa?{run:run&&{id:run.adventure.id,index:run.index,phase:run.phase,layout:run.layout,exit:run.exit&&{kind:run.exit.kind,from:run.exit.from,to:run.exit.to,x:run.exit.x,y:run.exit.y,lift:run.exit.lift,duration:run.exit.duration,length:run.exit.length,offscreen:!!run.exit.offscreen,returning:!!run.exit.returning}},portfolio:adventures.map(a=>({id:a.id,layout:validLayout(a)})),track,travel,meetup:meetup?.adventure.id,panel:panel?.type,
   ambient:ambient&&{index:ambient.index,at:ambient.at,seen:ambient.seen,cast:ambient.actors.filter(a=>!a.comedyHidden).map(a=>a.id)},
   puzzle:panel?.type==='puzzle'?{subject:panel.subject,solved:panel.solved}:null,data:data()}:null,
  stage:id=>{
   if(!qa||!mayClaim())return false;
   const adventure=adventures.find(a=>a.id===id),layout=adventure&&validLayout(adventure);
   if(!layout||pair().some(a=>!a))return false;
   cancel(true);arrival(adventure,layout);return true;
  }};
};
