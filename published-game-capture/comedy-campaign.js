/* Recurring optional scenes use the existing pair, city tick and comic renderer. */
window.ROOKIE_COMEDY_CAMPAIGN=function(io){
 'use strict';
 const {H,player,goal,blocked,inside,visible,state,save}=io;
 const episodes=[
  ['m2','Snack patrol',[
   ['Chicken','I HAVE FORMED THE NEIGHBORHOOD SNACK PATROL!'],
   ['Banana','Membership is currently one.'],
   ['Chicken','YOU ARE THE VICE PRESIDENT!'],
   ['Banana','Then I move that we let the officer investigate.']]],
  ['m3','The witness chair',[
   ['Chicken','I AM READY TO GIVE MY STATEMENT.'],
   ['Banana','Did you see what happened?'],
   ['Chicken','NO. BUT I HAVE EXCELLENT DICTION.'],
   ['Banana','We can wait outside while the actual witnesses talk.']]],
  ['m4','Freight inspection',[
   ['Chicken','I COUNTED EVERY BOX ON THIS SIDE OF THE STREET.'],
   ['Banana','And the total?'],
   ['Chicken','SEVERAL.'],
   ['Banana','We brought a pencil for the second attempt.']]],
  ['m5','Harbor watch',[
   ['Chicken','HARBOR WATCH REPORTING. NO SUSPICIOUS SANDWICHES.'],
   ['Banana','We are watching the boats today.'],
   ['Chicken','A BOAT COULD CONTAIN A SANDWICH.'],
   ['Banana','We will keep the walkway clear.']]],
  ['arc0','A useful pair',[
   ['Chicken','WE BROUGHT A NOTEBOOK. FOR THE SUPPLY COUNT.'],
   ['Banana','He numbered the pages first.'],
   ['Chicken','I AM LEARNING TO START WITH THE FACTS.'],
   ['Banana','We will leave the checking to your team.']]],
  ['arc1','Public seating',[
   ['Chicken','I WOULD LIKE A CHAIR AT CITY HALL.'],
   ['Banana','You could start with the public benches.'],
   ['Chicken','I CAN LISTEN FROM A BENCH.'],
   ['Banana','A promising development.']]],
  ['arc2','Still here',[
   ['Chicken','DO YOU THINK THE OFFICER IS ALL RIGHT?'],
   ['Banana','We can ask without shouting.'],
   ['Chicken','We saved you a seat.'],
   ['Banana','No speech required.']]],
  ['arc3','Welcome committee',[
   ['Chicken','WE ARE THE WELCOME COMMITTEE.'],
   ['Banana','Water, a quiet place to sit, and directions.'],
   ['Chicken','NO MEMBERSHIP FEE.'],
   ['Banana','There never was a membership fee.']]],
  ['arc4','Clear the way',[
   ['Chicken','WE ARE KEEPING THIS WALKWAY OPEN.'],
   ['Banana','People need room to get through.'],
   ['Chicken','EVEN PEOPLE WHO DISAGREE WITH MY PARKING CLAIM.'],
   ['Banana','Especially them.']]],
  ['arc5','Radio manners',[
   ['Chicken','TESTING. ONE, TWO—'],
   ['Banana','That is a thermos.'],
   ['Chicken','THEN THE COFFEE HAS EXCELLENT RECEPTION.'],
   ['Banana','We will keep the real radio channel clear.']]],
  ['arc6','Head count',[
   ['Chicken','I CHECKED THAT EVERYONE IN OUR GROUP ARRIVED.'],
   ['Banana','Twice. He wrote the names down.'],
   ['Chicken','I DID NOT WANT TO MISS ANYBODY.'],
   ['Banana','Neither did I.']]],
  ['arc7','A place for everyone',[
   ['Chicken','WHEN THIS IS OVER, I HAVE ONE REQUEST.'],
   ['Banana','A parking space?'],
   ['Chicken','A PICNIC TABLE. WITH ROOM FOR EVERYONE.'],
   ['Banana','That is a request I can support.']]],
  ['dawn','The reserved place',[
   ['Chicken','I HAVE FINALLY RESERVED MY SPOT!'],
   ['Banana','At the picnic table.'],
   ['Chicken','AND THIS ONE IS YOURS.'],
   ['Banana','You do not even own a car.'],
   ['Chicken','FOR ONCE, THAT IS COMPLETELY RELEVANT.']]]
 ];
 let owner=null,active=null,playing=null,clock=0,homes=null;
 const pair=()=>[window.ROOKIE_CHICKEN?.actor(),window.ROOKIE_BANANA?.actor()];
 const adventures=window.ROOKIE_COMEDY_ACTIONS?.(io,pair,covered=>{
  if(playing)return false;
  if(active&&covered){restore();active=null;}
  return !active;
 });
 function stage(){
  const s=state(),arc=s.arc;
  if(arc?.done)return 'dawn';
  if(arc?.started&&Number.isInteger(arc.index)&&arc.index<8)return 'arc'+arc.index;
  if(arc?.index>0&&arc.index<8)return 'arc'+(arc.index-1);
  for(const id of ['m2','m3','m4','m5'])if(!s.camp?.[id]?.done)return id;
  return 'm5';
 }
 function rememberHomes(actors){
  if(homes)return;
  homes=actors.map(a=>({a,x:a.x,y:a.y,route:a.route.map(p=>p.slice()),speed:a.speed,stepLength:a.stepLength}));
 }
 function restore(){
  if(!homes)return;
  for(const h of homes){Object.assign(h.a,{x:h.x,y:h.y,route:h.route.map(p=>p.slice()),speed:h.speed,stepLength:h.stepLength,moving:false,targetIndex:0});}
  homes=null;
 }
 function enabled(){
  return window.ROOKIE_MAIN_CITY_ACTIVE&&H.seamlessCampusV115.isOpen()&&!H.academy.active()&&!H.outbreak.active();
 }
 function storyTick(dt){
  const s=state();
  if(owner!==s){restore();owner=s;active=null;playing=null;clock=0;}
  if(playing&&!H.speech.current())playing=null;
  if(active&&!playing&&(active.key!==stage()||s.connectedEvents?.comedyCampaign?.[active.key]||adventures?.tracked())&&
    !active.actors.some(visible)&&!homes?.some(visible)){restore();active=null;}
  if(adventures?.owns()||adventures?.tracked())return;
  if(!enabled()||!s.connectedEvents?.precinctParkingEncounter||H.pursuit?.inspect().phase||H.speech.current()||H.campaignScenes?.active()||window.ROOKIE_PARKING_ENCOUNTER?.locked())return;
  clock+=dt;if(clock<1)return;clock=0;
  const key=stage(),episode=episodes.find(e=>e[0]===key);
  if(!episode||s.connectedEvents?.comedyCampaign?.[key])return;
  if(active?.key===key)return;
  const actors=pair();if(actors.some(a=>!a)||actors.some(visible))return;
  const target=key==='dawn'?{x:948,y:1240}:goal();
  if(!target||inside(target.x,target.y)&&!target.doorway)return;
  const p=player(),distance=Math.hypot(target.x-p.x,target.y-p.y);
  if(distance<320||distance>2400)return;
  // Both actors enter the scene together from an off-camera, walkable spot.
  let seats=null;
  for(const radius of [110,160,210])for(let n=0;n<12&&!seats;n++){
   const x=target.x+Math.cos(n*Math.PI/6)*radius,y=target.y+Math.sin(n*Math.PI/6)*radius;
   const positions=[{x:x-28,y},{x:x+28,y}];
   if(positions.some(q=>visible(q)||inside(q.x,q.y)||blocked(q.x,q.y,15)))continue;
   let clear=true;
   for(let dx=-28;dx<=28;dx+=7)if(blocked(x+dx,y,15))clear=false;
   if(clear)seats=positions;
  }
  if(!seats)return;
  rememberHomes(actors);
  actors.forEach((a,i)=>{
   const q=seats[i];Object.assign(a,{...q,route:[[q.x,q.y],[q.x,q.y]],targetIndex:0,moving:false,dir:i?'left':'right'});
   if(a.interaction)Object.assign(a.interaction,q);
  });
  active={key,episode,actors};
 }
 function near(){
  if(!enabled()||!active||active.key!==stage()||state().connectedEvents?.comedyCampaign?.[active.key]||H.pursuit?.inspect().phase)return false;
  const p=player();return active.actors.some(a=>Math.hypot(a.x-p.x,a.y-p.y)<80);
 }
 function interact(){
  if(!near())return false;
  if(H.speech.current())return true;
  const scene=active;
  const read=state().connectedEvents?.comedyCampaign?.[scene.key];
  if(read)return false;
  const ok=window.ROOKIE_COMIC.sequence(scene.episode[2],{actors:scene.actors,styles:{Chicken:scene.key==='arc2'?'whisper':'excited',Banana:'normal'}},()=>{
   playing=null;
   if(state()!==owner||active!==scene)return;
   const events=owner.connectedEvents||{};
   owner.connectedEvents={...events,comedyCampaign:{...events.comedyCampaign,[scene.key]:true}};
   save();
  });
  if(ok)playing=scene;
  return ok;
 }
 return Object.freeze({tick(dt){storyTick(dt);adventures?.tick(dt);},near,interact:()=>interact()||adventures?.interact(),
  camera:()=>adventures?.camera(),departing:()=>adventures?.departing(),
  actionNear:()=>adventures?.canUse(),trafficLimit:car=>adventures?.trafficLimit(car)??Infinity,blocked:()=>adventures?.blocked(),
  drawActions:g=>adventures?.paint(g),drawDeparture:g=>adventures?.drawDeparture(g),drawActor:(g,a,draw)=>adventures?adventures.drawActor(g,a,draw):draw(),
  close:()=>adventures?.close(),dismiss:()=>adventures?.dismiss(),qa:()=>adventures?.qa(),stageAdventure:id=>adventures?.stage(id),
  occupied:()=>adventures?.owns()||!!playing,journal:()=>adventures?.journal(),
  holds:a=>(!!playing&&playing.actors.includes(a))||adventures?.holds(a),
  inspect:()=>({stage:stage(),goal:goal(),active:active?.key||null,title:active?.episode[1],actors:active?.actors.map(a=>({id:a.id,x:a.x,y:a.y})),episodes:episodes.map(e=>({id:e[0],title:e[1],lines:e[2]}))})
 });
};
