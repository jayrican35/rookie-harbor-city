/* Main-world calls and learning activities use the campus movement and save loop. */
(function(){
 'use strict';
 if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;
 const learning=window.ROOKIE_HARBOR_LEARNING;
 const themes=[
  {id:'math',title:'Math Mystery House',district:'residential',subjects:['math','vocabulary','science','bible'],prize:'Brass Compass'},
  {id:'vocabulary',title:'Vocabulary Mansion',district:'midtown',subjects:['vocabulary','vocabulary','vocabulary'],prize:'Silver Quill'},
  {id:'science',title:'Science Laboratory',district:'eastside',subjects:['science','science','science'],prize:'Pocket Prism'},
  {id:'bible',title:'Bible Discovery House',district:'southbay',subjects:['bible','bible','bible'],prize:'Lamplight Token'}
 ];
 const calls=[
  {id:'dog',title:'Lost dog',icon:'◆',report:'A dog slipped its lead. The leash is still reporting for duty.',contact:'Check the dog tag',clue:'The tag matches a dog reported missing nearby. The dog is nervous and keeps backing away.',actions:[['Ask the owner to come and wait quietly','The owner arrived with a familiar toy. One reunion, zero heroic tackles.'],['Ask Animal Services to help','Animal Services reunited them. The dog declined to give a statement.']]},
  {id:'noise',title:'Noise complaint',icon:'♫',report:'Someone’s sound check has acquired three blocks of unpaid audience.',contact:'Talk to the neighbors',clue:'A band is rehearsing. They thought everyone had gone out, including the people asking for quiet.',actions:[['Agree on a lower volume with both sides','The neighbors agreed on a quieter rehearsal. The snare has been asked to reflect.'],['Pass the report to the neighborhood liaison','The liaison arranged a rehearsal time everyone could live with. Even the drummer.']]},
  {id:'motorist',title:'Stranded motorist',icon:'!',report:'A driver is waiting safely off the road. The engine quit before its shift ended.',contact:'Check on the driver',clue:'The driver is safe on the sidewalk. They have a phone and need help reaching roadside assistance.',actions:[['Help contact roadside assistance','A tow is on the way. The engine can continue its very dramatic silence.'],['Connect the driver with dispatch','Dispatch arranged a safe pickup. That car is going home on someone else’s wheels.']]},
  {id:'vehicle',title:'Suspicious vehicle',icon:'?',report:'A caller noticed a vehicle they don’t recognize. Apparently it skipped introductions.',contact:'Verify the report',clue:'The witness only remembers a color. Dispatch confirms a matching delivery is scheduled in this block.',actions:[['Confirm the delivery with dispatch','It’s the scheduled delivery. The most suspicious thing was how early it arrived.'],['Record the observation without accusing anyone','The report was logged as unconfirmed. A paint job is doing a lot of work in this story.']]},
  {id:'accident',title:'Traffic accident',icon:'!',report:'Two cars bumped. The drivers are on the sidewalk comparing extremely different versions.',contact:'Check on the drivers',clue:'Both drivers say they are okay. Their vehicles have been moved out of the active lane.',actions:[['Log both accounts and request assistance','Both accounts are recorded. Roadside assistance is handling the cars.'],['Ask the nearest unit to cover the scene','Another unit took over. The drivers can now agree on one thing: they’re blocking the conversation.']]},
  {id:'comedy',title:'Extremely unofficial snack report',icon:'★',report:'A report signed “Definitely Not Banana” concerns one missing snack.',contact:'Read the snack report',clue:'Chicken wrote “borrowed for evidence.” Banana circled “borrowed” seven times. The duo left for their next Chronicle.',actions:[['Return the snack to lost and found','Chicken: Fine. But I am filing a complaint with lunchtime.'],['Leave a note for the duo','Banana: A paper trail! Finally, a snack with documentation.']]}
 ];
 const fieldwork=[
  {id:'academy',title:'Academy practice desk',district:'precinct',subject:'math',index:0},
  {id:'evidence',title:'Detective observation exercise',district:'downtown',subject:'vocabulary',index:1},
  {id:'marina',title:'Southbay tide pool log',district:'southbay',subject:'science',index:0},
  {id:'freight',title:'Industrial measurement board',district:'industrial',subject:'math',index:1},
  {id:'ecosystem',title:'Coast Park field notebook',district:'coast-park',subject:'science',index:1},
  {id:'checkout',title:'Shopkeeper’s receipt',district:'midtown',subject:'math',index:2},
  {id:'scripture',title:'Neighborhood reading stand',district:'maple',subject:'bible',index:1}
 ];
 const outreach={dog:['maple','westfield','coast-park','southbay'],noise:['midtown','downtown','eastside'],motorist:['industrial','eastside','midtown'],vehicle:['downtown','industrial','midtown'],accident:['downtown','eastside','midtown']};
 const routines={
  shopper:{activity:'shopping',pause:4.5,line:'I’m comparing prices. Apparently “family size” includes the cashier’s family.'},
  store_clerk:{activity:'working',pause:5,line:'I’m on a stock check. The shelf and the clipboard are telling different stories.'},
  office_worker:{activity:'working',pause:4,line:'I’m on a break. The paperwork promised it wouldn’t miss me.'},
  construction:{activity:'working',pause:5,line:'I’m checking the delivery. For once the tape measure is the short one.'},
  dock_worker:{activity:'working',pause:5,line:'I’m checking the ropes. The tide has a very flexible attitude about appointments.'},
  resident:{activity:'socializing',pause:3.5,line:'I stopped to say hello. The neighborhood newsletter is still loading.'},
  elder:{activity:'resting',pause:5.5,line:'I’m taking a breather. The sidewalk will still be here in five minutes.'}
 };
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const subjectName={math:'Math',vocabulary:'Vocabulary',science:'Science',bible:'Bible'};
 const accents=['#f0cb77','#92dde3','#a5dc90','#e9a6c8'];
 window.ROOKIE_HARBOR_WORLD_FACTORY=function(io){
  const {H,host,player,available,open,indoor,rooms,enterHidden,indoorBlocked,sceneAnchors,anchorClear,area,time,saveState,save,clearInput}=io;
  const dialog=document.createElement('dialog');
  dialog.className='harbor-learning-dialog';dialog.setAttribute('aria-labelledby','harborLearningTitle');host.append(dialog);
  const dock=document.createElement('button');
  dock.type='button';dock.className='harbor-city-calls';dock.hidden=true;dock.textContent='City Calls';host.append(dock);
  let owner,profile,record,assignment,working=null,running=null,field=null,housePin=null,notice='';
  let clock=0,nextOffer=16,nextScan=0;
  let rewardFlash=null,hazard=null;

  function sync(){
   const state=saveState(),person=H.profiles.current();
   if(owner===state&&profile===person)return;
   close();owner=state;profile=person;assignment=null;working=null;running=null;field=null;housePin=null;notice='';rewardFlash=null;hazard=null;
   clock=0;nextOffer=16;nextScan=0;
   const raw=state.connectedEvents?.livingWorld;
   record=raw?.profile===person?raw:{profile:person,level:1,adaptive:false,results:{},discoveries:{},calls:{},count:0};
   const saved=record.active;
   const type=saved&&calls.find(c=>c.id===saved.id);
   if(type&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)&&anchorClear(saved))
    working={type,anchor:{x:saved.x,y:saved.y},phase:saved.phase==='responding'?'responding':'offered',age:0,spontaneous:!!saved.spontaneous};
  }
  function persist(){
   record.active=working&&{id:working.type.id,...working.anchor,phase:working.phase,spontaneous:working.spontaneous};
   owner.connectedEvents={...owner.connectedEvents,livingWorld:record};save();
  }
  function make(tag,text){const e=document.createElement(tag);e.textContent=text;return e;}
  function button(label,action,parent=dialog){const b=make('button',label);b.type='button';b.onclick=action;parent.append(b);return b;}
  function close(){if(dialog.open){dialog.close();clearInput();}}
  function panel(heading,kind,route='dashboard'){
   dialog.replaceChildren();dialog.dataset.view=kind;clearInput();
   const title=make('h2',heading);title.id='harborLearningTitle';dialog.append(title);
   if(!dialog.open)dialog.showModal();
   if(route!=='none')button(route==='house'?'Back to house':'Close',close).className='harbor-panel-close';
  }
  function paragraph(text){dialog.append(make('p',text));}
  function explain(text){const el=make('div',text);el.className='harbor-learning-feedback';el.setAttribute('role','status');dialog.append(el);return el;}
  function photoHint(icon){
   const clue=make('div',icon);clue.className='harbor-clue-card';clue.setAttribute('aria-hidden','true');dialog.append(clue);
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation();});
  dock.onclick=()=>dashboard();

  function catalog(){
   if(assignment)return assignment;
   const homes=rooms().filter(r=>r.type==='home'&&r.door);
   if(homes.length<4)return [];
   const used=new Set();
   assignment=themes.map(t=>{
    const room=homes.find(r=>!used.has(r.id)&&r.district.includes(t.district))||homes.find(r=>!used.has(r.id));
    used.add(room.id);return {...t,room};
   });
   return assignment;
  }
  function pace(){
   const results=Object.values(record.results).slice(-6);
   if(!record.adaptive||results.length<3)return record.level;
   const average=results.reduce((sum,r)=>sum+r.missed,0)/results.length;
   return Math.max(0,Math.min(2,record.level+(average<.2?1:average>1?-1:0)));
  }
  function keyFor(kind,index){return kind+'-'+index;}
  function showPuzzle(subject,index,level,complete,exit,fieldId){
   const q=learning.question(subject,level,index,fieldId),attempt=learning.session(q);
   panel(q.object,'question','none');
   paragraph(`${subjectName[subject]} · ${learning.levels[level]}`);
   const clue=make('blockquote',q.clue);dialog.append(clue);
   paragraph(q.question);
   const answers=make('div','');answers.className='harbor-learning-answers';dialog.append(answers);
   const feedback=explain('');
   function graded(result){
    if(!result)return;
    if(!result.correct){feedback.textContent='Give it another try. '+attempt.hint();return;}
    for(const control of answers.querySelectorAll('button,input'))control.disabled=true;
    feedback.textContent=q.explanation;
    if(q.reference){
     const link=make('a',q.reference);link.href=learning.referenceLink(q.reference);link.target='_blank';link.rel='noopener noreferrer';feedback.append(' ',link);
    }
    if(running&&running.stage===1&&record.count%2===0)feedback.append(make('p','Banana: You solved it without consulting my emergency clipboard. Bold.'));
    complete(result);
    button('Continue',close).focus();
   }
   if(q.tool==='type'||q.tool==='keypad'){
    const label=make('label',q.tool==='keypad'?'Lock code ':'Write your answer '),input=document.createElement('input');
    input.type='text';input.inputMode=q.tool==='keypad'?'numeric':'text';input.autocomplete='off';
    input.spellcheck=false;input.maxLength=30;label.append(input);answers.append(label);
    const verify=()=>graded(attempt.tryText(input.value));
    input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();verify();}});
    button(q.tool==='keypad'?'Test code':'Check spelling',verify,answers);
   }else{
    if(q.tool==='grid')answers.classList.add('harbor-evidence-grid');
    const choices=q.options.map((label,i)=>button(label,()=>graded(attempt.tryAnswer(i)),answers));
    if(q.tool==='experiment'){
     for(const choice of choices)choice.disabled=true;
     const observation=make('div','◆ Ice cube');observation.className='harbor-experiment';answers.prepend(observation);
     const warm=button('Warm the ice cube',()=>{
      observation.textContent='≈ Water pools under the shrinking cube.';
      observation.classList.add('melted');warm.disabled=true;
      for(const choice of choices)choice.disabled=false;
     },answers);
     answers.insertBefore(warm,choices[0]);
    }
   }
   button('Show hint',()=>{feedback.textContent=attempt.hint();});
   button(exit?'Exit Challenge':'Back',exit||close);
  }
  function addResult(key,subject,level,result){
   delete record.results[key];record.results[key]={subject,level,missed:result.missed};
   persist();
  }
  function journal(){
   sync();panel('Learning Journal','journal');
   const selected=make('label','Difficulty '),level=document.createElement('select');
   for(const [value,name] of learning.levels.entries())level.add(new Option(name,value));
   level.value=record.level;level.onchange=()=>{record.level=Number(level.value);persist();journal();};
   selected.append(level);dialog.append(selected);
   const adaptive=make('label',''),toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=record.adaptive;
   toggle.onchange=()=>{record.adaptive=toggle.checked;persist();journal();};adaptive.append(toggle,' Adjust difficulty using recent answers');dialog.append(adaptive);
   paragraph(`Current challenge level: ${learning.levels[pace()]}`);
   const list=make('ul','');
   for(const [subject,name] of Object.entries(subjectName)){
    const count=Object.values(record.results).filter(r=>r.subject===subject).length;
    list.append(make('li',`${name}: ${count} ${count===1?'discovery':'discoveries'}`));
   }
   for(const house of catalog()){
    const entry=make('li',`${house.title} · ${house.room.name}${record.discoveries[house.id]?' · '+house.prize:''} `);
    button('Track '+house.title,()=>{housePin=house;close();},entry);list.append(entry);
   }
   dialog.append(list);button('City Calls and fieldwork',dashboard);
  }

  function beginHouse(house){
   const active=indoor();if(active?.room.id!==house.room.id)return;
   const points=reachableStations(active,house.subjects.length+1);
   if(points.length<house.subjects.length+1){explain('The challenge space is unavailable. The door is open.');return;}
   running={id:house.id,house,points,stage:0,level:pace(),reveal:false};close();
  }
  function reachableStations(active,count){
   const {position:start,interior}=active,spacing=12;
   const queue=[{...start}],seen=new Set(['0,0']),floors=[];
   for(let i=0;i<queue.length;i++){
    const point=queue[i];
    if(distance(point,start)>38&&point.y<interior.h-35)floors.push(point);
    for(const [dx,dy] of [[spacing,0],[-spacing,0],[0,spacing],[0,-spacing]]){
     const candidate={x:point.x+dx,y:point.y+dy};
     const id=`${candidate.x-start.x},${candidate.y-start.y}`;
     if(seen.has(id)||indoorBlocked(candidate.x,candidate.y,12)||indoorBlocked(point.x+dx/2,point.y+dy/2,12))continue;
     seen.add(id);queue.push(candidate);
    }
   }
   const points=[];
   for(let i=0;i<count;i++){
    const goal={x:i%2===0?interior.w*.25:interior.w*.75,y:i<2?interior.h*.71:interior.h*.29};
    const valid=floors.filter(p=>points.every(other=>distance(p,other)>=37));
    if(!valid.length)break;
    points.push(valid.reduce((best,p)=>distance(p,goal)<distance(best,goal)?p:best));
   }
   return points;
  }
  function enterHouse(house){
   panel(house.title,'invitation');
   paragraph('Follow the glowing clues. Solve the puzzles to unlock the exit and find the hidden collectible. Exit Challenge is always available.');
   button('Start challenge',()=>beginHouse(house));
  }
  function exitChallenge(){running=null;close();}
  function exitNotice(){
   panel('Challenge in progress','locked','house');
   paragraph('The game lock opens after you recover the hidden collectible. You can end the challenge here at any time.');
   button('Exit Challenge',exitChallenge);
  }
  function houseAction(){
   const active=indoor();if(!active)return null;
   const p=active.parent?{x:active.interior.w/2,y:67}:running?.points[running.stage];
   if(running&&p&&distance(active.position,p)<25)return active.parent?'Open cache':running.reveal?'Open hidden passage':'Inspect clue';
   return null;
  }
  function useHouse(){
   const action=houseAction();if(!action)return false;
   const run=running;
   if(run.reveal){
    if(!indoor().parent){enterHidden('Hidden room · '+run.house.title);clearInput();return true;}
    record.discoveries[run.id]=run.house.prize;persist();running=null;
    rewardFlash={x:indoor().interior.w/2,y:67,until:performance.now()+650};
    panel('Secret cache discovered','reward');paragraph(`${run.house.prize} added to your Learning Journal. The exit is unlocked.`);
    H.cityAudio?.play('pursuit_radio',.12,null,1,350);return true;
   }
   const subject=run.house.subjects[run.stage],index=run.stage;
   showPuzzle(subject,index,run.level,result=>{
    addResult(keyFor(run.id,index),subject,run.level,result);
    run.stage++;run.reveal=run.stage===run.house.subjects.length;
   },exitChallenge);
   return true;
  }

  function neighborhood(){return area();}
  function atLocation(name){return neighborhood().includes(name);}
  function pickAnchor(range=950,near=null){
   const p=player();
   const natural=sceneAnchors().filter(a=>!a.storyInterior&&distance(p,a)>95&&distance(p,a)<range&&
     (!near||distance(near,a)<340)&&anchorClear(a)).sort((a,b)=>distance(near||p,a)-distance(near||p,b))[0];
   if(natural)return natural;
   for(const [dx,dy] of [[112,0],[-112,0],[0,112],[0,-112],[96,96],[-96,-96]]){
    const point={x:p.x+dx,y:p.y+dy};
    if((!near||distance(near,point)<340)&&area(point)===area()&&[point,{x:p.x+.75*dx,y:p.y+.75*dy},{x:p.x+.5*dx,y:p.y+.5*dy}].every(anchorClear))return point;
   }
   return null;
  }
  function offer(id=null,spontaneous=false,near=null){
   if(working||!available())return false;
   const anchor=pickAnchor(950,near);if(!anchor)return false;
   const preferred=calls.filter(c=>outreach[c.id]?.some(atLocation));
   const rotation=time()==='night'?[calls[1],...calls.filter(c=>c.id!=='noise')]:calls;
   const era=preferred.length&&record.count%3!==2?preferred:rotation;
   const candidates=era.filter(c=>c.id!=='comedy'||record.count>=3);
   const type=id?calls.find(c=>c.id===id):candidates[record.count%candidates.length];if(!type)return false;
   ++record.count;
   working={type,anchor:{x:anchor.x,y:anchor.y},actor:anchor,phase:'offered',age:0,spontaneous};
   notice=spontaneous?'Something’s happening nearby.':`Dispatch · ${type.title}`;
   if(!spontaneous)H.cityAudio?.play('pursuit_radio',.19,null,1,350);
   persist();return true;
  }
  function settle(outcome,index=null){
   const {type}=working;
   const answered=index!==null;
   const line=answered?type.actions[index][1]:outcome==='declined'?'Another unit accepted the call. You’re clear.':'Another unit checked in and closed the call.';
   record.calls[type.id]={outcome,credited:answered,choice:index};
   notice=(answered?'Commendation earned · ':'')+line;
   working=null;nextOffer=clock+95;persist();
   if(dialog.open){
    panel(type.title,'call-report');paragraph(notice);button('Back to City Calls',dashboard);
    if(type.id==='comedy'&&H.comedyCampaign?.journal)button('Open Chicken & Banana Chronicles',()=>{close();H.comedyCampaign.journal();});
   }
  }
  function callCard(){
   const incident=working;if(!incident)return;
   const {type}=incident;
   panel(type.title,'call');photoHint(type.icon);
   paragraph('Dispatch: '+type.report);
   if(incident.phase==='offered'){
    button('Accept call',()=>{incident.phase='responding';persist();close();});
    button('Decline call',()=>settle('declined'));
   }else{
    paragraph('Follow the amber contact marker and use Action to investigate.');
    button('Hand off to another unit',()=>settle('delegated'));
   }
  }
  function investigate(){
   const {type}=working;
   panel(type.title,'investigate');photoHint(type.icon);paragraph(type.clue);
   type.actions.forEach(([label],i)=>button(label,()=>settle(i?'assisted':'resolved',i)));
  }
  function dashboard(){
   sync();if(!open())return false;
   panel('City Calls','dashboard');paragraph(notice||'Dispatch is listening. Somebody put the coffee down for this.');
   if(working)button(working.phase==='offered'?`Review ${working.type.title.toLowerCase()}`:'Review active call',callCard);
   else button('Check for a nearby call',()=>{
    if(clock<nextOffer&&record.count){paragraph('Another unit just closed a call. Check again in a moment.');return;}
    if(offer())callCard();else paragraph('No calls with a clear approach nearby. Try another block.');
   });
   button('Learning Journal',journal);
   const local=fieldwork.find(f=>atLocation(f.district));
   if(local)button('Find '+local.title.toLowerCase(),()=>{
    const anchor=pickAnchor(730);
    if(!anchor){paragraph('No clear place to set up here. Try a nearby sidewalk.');return;}
    field={...local,x:anchor.x,y:anchor.y};close();
   });
   if(field)button('Stop tracking fieldwork',()=>{field=null;dashboard();});
   if(housePin)button('Stop tracking house',()=>{housePin=null;dashboard();});
   return true;
  }
  function bearing(target){
   const p=player(),dx=target.x-p.x,dy=target.y-p.y;
   if(Math.hypot(dx,dy)<45)return 'nearby';
   return Math.abs(dx)>Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'south':'north');
  }
  function tick(dt){
   sync();
   if(!open()){dock.hidden=true;close();running=null;return;}
   if(hazard&&(hazard.remaining-=dt)<=0)hazard=null;
   if(running&&indoor()?.room.id!==running.house.room.id){running=null;close();}
   const sameView=available();
   const house=indoor()&&!indoor().parent&&catalog().find(h=>h.room.id===indoor().room.id);
   dock.hidden=!sameView&&!house;
   if(running)dock.hidden=false;
   const label=running?'Exit Challenge':house?'Start House Challenge':working?.phase==='offered'?'City Calls · New':
    working?.phase==='responding'?'City Call · '+bearing(working.anchor):field?'Field clue · '+bearing(field):housePin?'House · '+bearing(housePin.room.door):'City Calls';
   if(dock.textContent!==label)dock.textContent=label;
   dock.onclick=running?exitChallenge:house?()=>enterHouse(house):dashboard;
   if(dialog.open||!sameView)return;
   clock+=dt;
   if(working){
    working.age+=dt;
    if(working.phase==='offered'&&working.age>75||working.phase==='responding'&&working.age>110&&distance(player(),working.anchor)>1300)settle('delegated');
   }else if(clock>=nextOffer&&clock>=nextScan){
    nextScan=clock+8;
    offer(null,record.count%3===1);
   }
  }
  function caption(){
   if(!available()||io.driving()||dialog.open)return null;
   const p=player();
   if(working&&distance(p,working.anchor)<=48)return working.type.contact;
   if(field&&distance(p,field)<=45)return 'Inspect field clue';
   return null;
  }
  function act(){
   const next=caption();if(!next)return false;
   if(next==='Inspect field clue'){
    const task=field,level=pace();
    showPuzzle(task.subject,task.index,level,result=>{addResult(task.id,task.subject,level,result);field=null;},null,task.id);
   }else investigate();
   return true;
  }
  function token(g,p,color,label){
   g.save();g.translate(p.x,p.y);g.fillStyle='#162b38';g.strokeStyle=color;g.lineWidth=2;
   g.beginPath();g.roundRect(-10,-25,20,20,5);g.fill();g.stroke();
   g.fillStyle=color;g.font='bold 13px system-ui';g.textAlign='center';g.fillText(label,0,-10);g.restore();
  }
  function draw(g,visible){
   if(!available())return;
   if(working&&(working.phase==='responding'||working.spontaneous)&&visible(working.anchor))token(g,working.anchor,accents[0],working.type.icon);
   if(field&&visible(field))token(g,field,accents[1],'?');
   if(housePin&&visible(housePin.room.door))token(g,housePin.room.door,accents[2],'⌂');
  }
  function drawHouse(g,active){
   if(active.parent){
    if(running)token(g,{x:active.interior.w/2,y:67},accents[0],'★');
    else if(rewardFlash&&rewardFlash.until>performance.now()&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const alpha=(rewardFlash.until-performance.now())/650,radius=8+(1-alpha)*22;
     g.save();g.strokeStyle=accents[0];g.globalAlpha=alpha;g.lineWidth=2;
     g.beginPath();g.arc(rewardFlash.x,rewardFlash.y-16,radius,0,Math.PI*2);g.stroke();g.restore();
    }
    return;
   }
   if(running){token(g,running.points[running.stage],accents[running.stage%4],running.reveal?'⌂':String(running.stage+1));return;}
   if(catalog().some(h=>h.room.id===active.room.id))token(g,{x:active.interior.w/2+24,y:active.interior.h-22},accents[0],'?');
  }
  return Object.freeze({tick,draw,drawHouse,caption,act,houseAction,useHouse,exitNotice,dashboard,journal,close,blocked:()=>dialog.open,
   locked:()=>!!running,engaged:()=>working?.phase==='responding',holds:a=>working?.actor===a&&working.phase==='responding'&&distance(a,working.anchor)<26,
   routine:(actor,at)=>{
    const plan=at>0&&routines[window.ROOKIE_CIVILIANS?.roleFor(actor)];
    return plan?{...plan,pause:time()==='night'?plan.pause*.65:plan.pause}:null;
   },
   hazardNear:(p,r)=>hazard&&distance(p,hazard)<r?hazard:null,
   trafficLimit:p=>hazard&&distance(p,hazard)<175?48:Infinity,
   reportImpact:e=>{
    if(e.closing<=36||distance(player(),e)>=680||!available())return;
    hazard={x:e.x,y:e.y,remaining:8};
    if(clock>=nextOffer&&!working)offer('accident',true,e);
   },
   qa:()=>({themes:catalog(),working:working&&{id:working.type.id,phase:working.phase,...working.anchor},running:running&&{id:running.id,stage:running.stage,points:running.points},field,record}),
   stage:id=>{sync();working=null;return offer(id,true);}
  });
 };
})();
