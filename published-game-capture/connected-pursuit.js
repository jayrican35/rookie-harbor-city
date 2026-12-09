/* Optional connected-world incident. Uses the city frame, road fleet and save. */
window.ROOKIE_PURSUIT_FACTORY=function(io){
 'use strict';
 const {H,host,player,cruiser,fleet,blocked,district,saveState,save,available,release,respond,clearResponse,support}=io;
 const rules=Object.freeze({identify:175,signal:235,sight:565,lost:8,search:34,stop:5,surrender:18,sceneLimit:260,
  surrenderDistance:430,pitClosing:45,pitCooldown:4,arrest:50});
 const suspects=[
  {name:'Morgan Pike',pace:225,corner:86,accel:242,brake:280,headway:1.05,reaction:.65,turnBias:8,mistake:.20,grade:'Nervous'},
  {name:'Casey Vale',pace:298,corner:108,accel:295,brake:275,headway:.68,reaction:.30,turnBias:18,mistake:.30,grade:'Reckless'},
  {name:'Robin Shaw',pace:325,corner:116,accel:315,brake:345,headway:.86,reaction:.22,turnBias:10,mistake:.07,grade:'Skilled'}
 ];
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const hud=document.createElement('section');
 hud.id='hcPursuit';
 hud.setAttribute('aria-label','Stolen vehicle dispatch');
 hud.innerHTML='<button type="button" data-dispatch>Dispatch</button><div hidden><strong></strong><output role="status"></output><small></small><button type="button" data-backup hidden>Call Backup</button><button type="button" data-contain hidden>Contain</button><button type="button" data-close>Dismiss</button></div>';
 host.appendChild(hud);
 const panel=hud.querySelector('div'),title=panel.querySelector('strong'),message=panel.querySelector('output'),detail=panel.querySelector('small');
 const dispatch=hud.querySelector('[data-dispatch]'),close=hud.querySelector('[data-close]');
 const backupButton=hud.querySelector('[data-backup]'),containButton=hud.querySelector('[data-contain]');
 const state=(i,value)=>{i.behavior=value;i.car.aiState=value;};
 let owner,incident=null,summary=null,serial=0,lastPaint=-Infinity;
 function stats(){
  const raw=owner.connectedEvents?.pursuit;
  const counter=k=>Number.isSafeInteger(raw?.[k])?clamp(raw[k],0,999999):0;
  return {completed:counter('completed'),arrests:counter('arrests'),escaped:counter('escaped'),best:Math.min(100,counter('best'))};
 }
 function clean(){
  const c=incident?.car;
  if(c){
   release?.(c);delete c.pursuit;delete c.pursuitHold;delete c.pursuitPullOver;delete c.pursuitTracked;delete c.aiState;delete c.driveTrain;delete c.nextTurn;
   if(c.condition?.disabled)c.retiring=true;
  }
  clearResponse?.();incident=null;
 }
 function sync(){
  const state=saveState();
  if(owner!==state){clean();summary=null;owner=state;}
 }
 function announce(text){if(incident)incident.message=text;H.cityAudio?.play('pursuit_radio',.16,null,1,350);}
 function start(){
  sync();if(!available()||!cruiser.active()||incident)return false;
  const p=player();
  const eligible=fleet().filter(c=>c.kind!=='patrol'&&!c.impactState&&!c.recovery&&c.turn===null&&!c.condition?.disabled&&!c.retiring&&distance(c,p)>400&&distance(c,p)<2300);
  const moving=eligible.filter(c=>c.velocity>30&&!c.stopped);
  const candidates=(moving.length?moving:eligible)
   .sort((a,b)=>distance(a,p)-distance(b,p)).slice(0,7);
  if(!candidates.length){summary={title:'Dispatch',text:'No stolen car reports here. Suspiciously well-behaved street. Try again from another block.'};return false;}
  const c=candidates[serial%candidates.length],suspect=suspects[serial++%suspects.length];
  c.pursuitTracked=true;
  const description=window.ROOKIE_V135_WALL_KIT?.trafficDescription(c)||'civilian vehicle';
  incident={car:c,suspect,description,phase:'identify',last:{x:c.x,y:c.y},age:0,lost:0,search:0,still:0,pressure:0,
   pitAt:-Infinity,bumps:0,reckless:0,wrong:0,clock:0};
  state(incident,'CRUISING');summary=null;announce('Dispatch: A '+description+' went on an unapproved field trip near '+district(c)+'. Match the description and use Identify.');
  return true;
 }
 function nearest(){
  const p=player();
  let found=null,range=rules.identify;
  for(const c of fleet()){
   const d=distance(p,c);
   if(d<range){found=c;range=d;}
  }
  return found;
 }
 function caption(){
  if(!incident||!available())return null;
  const i=incident,p=player();
  if(i.phase==='identify'&&cruiser.active()&&nearest())return 'Identify';
  if(i.phase==='signal'&&cruiser.active()&&distance(p,i.car)<rules.signal)return 'Signal Stop';
  if(i.phase==='secured'&&!cruiser.active()&&i.actor&&distance(p,i.actor)<rules.arrest)return 'Arrest';
  return null;
 }
 function act(){
  const action=caption();
  if(!action)return false;
  const i=incident,c=i.car;
  if(action==='Identify'){
   if(nearest()!==c){i.wrong++;announce('Dispatch: Wrong plate. That civilian is clear. Same paint, different plot.');return true;}
   i.phase='signal';state(i,'ALERTED');announce('Dispatch: Plate confirmed. Pull close and use Signal Stop. Let’s see if they know that one.');return true;
  }
  if(action==='Signal Stop'){
   i.phase='pursuit';state(i,'FLEEING');i.age=0;i.fled=0;i.previous={x:c.x,y:c.y};
   c.pursuit={...i.suspect,threat:player};
   if(c.turn===null&&!c.recovery){release?.(c);delete c.nextTurn;}
   announce('Dispatch: They picked the dramatic exit. Follow the marker and watch the sharp turns.');
   return true;
  }
  const lines=[[i.suspect.name,'Okay, I’m done. Even the car is giving me side-eye. I’ll come with you.'],['DISPATCH','Suspect in custody. Nice work, Unit 9. The paperwork has been waiting for this moment.']];
  if(window.ROOKIE_COMIC?.sequence(lines,{actors:[i.actor]},()=>{if(incident===i&&owner===saveState())finish('arrest');}))i.phase='arresting';
  else finish('arrest');
  return true;
 }
 function finish(result){
  const i=incident;
  if(!i)return;
  const arrested=result==='arrest';
  const points=clamp((i.phase==='identify'?0:25)+(arrested?75:0)-i.wrong*8-i.bumps*8-Math.floor(i.reckless*2),0,100);
  const grade=points>=90?'A':points>=75?'B':points>=60?'C':'D';
  const progress=stats();
  progress.completed++;
  if(arrested){progress.arrests++;progress.best=Math.max(progress.best,points);}
  else if(result==='escaped')progress.escaped++;
  owner.connectedEvents={...owner.connectedEvents,pursuit:progress};
  const saved=save()!==false;
  if(result==='escaped')state(i,'ESCAPED');
  const heading={arrest:'Arrest confirmed',escaped:'Suspect escaped',discontinued:'Pursuit discontinued',transferred:'Pursuit transferred'}[result];
  summary={title:heading,result,
   text:grade+' · '+points+'/100 · '+i.bumps+' collateral contacts · '+progress.arrests+' career arrests'+(saved?'':' · Save unavailable')};
  clean();
 }
 function secure(i){
  i.phase='secured';i.age=0;if(i.behavior!=='DISABLED')state(i,'SURRENDERED');clearResponse?.();
  announce('Suspect stopped. Park safely, exit Unit 9, and approach to arrest. The chase has officially run out of plot.');
 }
 function surrender(i){
  const c=i.car,p=player();
  const spots=[Math.PI/2,-Math.PI/2,Math.PI,0].map(offset=>{
   const angle=c.angle+offset;
   return{x:c.x+Math.cos(angle)*65,y:c.y+Math.sin(angle)*65};
  }).filter(q=>!blocked(q.x,q.y,12)).sort((a,b)=>distance(a,p)-distance(b,p));
  const q=spots[0];
  if(q)i.actor={...q,id:'pursuit-surrender',name:i.suspect.name,dir:'down',head:58,civilianRole:'resident'};
  if(!q)i.message='Suspect stopped. Move Unit 9 aside so the driver has room to get out. Doors need personal space too.';
 }
 function hold(c){if(!c.pursuitHold){c.pursuitHold=true;release?.(c);}}
 function tick(dt){
  sync();const i=incident;
  if(!i||!available())return;
  if(i.phase==='arresting'){
   if(!H.speech.current())i.phase='secured';
   return;
  }
  i.clock+=dt;i.age+=dt;
  const c=i.car,p=player(),range=distance(c,p);
  if(i.age>rules.sceneLimit&&i.phase!=='secured'){finish('escaped');return;}
  if(i.phase==='secured'){
   if(!cruiser.active()&&!i.actor&&i.age>=(i.retryExit||0)){i.retryExit=i.age+1;surrender(i);}
   return;
  }
  if(i.phase==='identify'||i.phase==='signal'){
   if(i.phase==='identify'&&(range<330||i.clock>(i.nextReport||6))){
    i.last={x:c.x,y:c.y};i.nextReport=i.clock+8;
   }
   return;
  }
  const speed=c.impactState?c.impactSpeed||0:c.velocity||0;
  if(cruiser.active()&&Math.abs(cruiser.speed())>345&&range>250)i.reckless+=dt;
  if(range<rules.sight){
   i.last={x:c.x,y:c.y};i.lost=0;
   if(i.phase==='search'){i.phase='pursuit';i.search=0;announce('Dispatch: There they are. So much for a disappearing act.');}
  }else if(i.phase==='pursuit'&&(i.lost+=dt)>=rules.lost){
   i.phase='search';i.search=0;announce('Dispatch: Search the last known location. The car has declined to leave a forwarding address.');
  }
  if(i.phase==='search'&&(i.search+=dt)>=rules.search){
   finish(support?.().backup?'transferred':'escaped');return;
  }
  if(c.condition?.disabled){
   if(i.behavior!=='DISABLED'){state(i,'DISABLED');announce('Dispatch: Their car is out of ideas. Keep clear until it stops.');}
   if(speed<7){hold(c);secure(i);}
   return;
  }
  if(i.behavior==='FLEEING'&&i.age>3)state(i,'EVADING');
  if(!c.impactState&&speed>20)i.fled+=distance(c,i.previous);
  i.previous={x:c.x,y:c.y};
  i.pressure=range<245&&cruiser.active()&&i.fled>=rules.surrenderDistance?i.pressure+dt:Math.max(0,i.pressure-dt*.5);
  const boxed=c.stopReason==='player'&&range<175;
  if(i.pressure>=rules.surrender&&!c.impactState&&c.turn===null)c.pursuitPullOver=true;
  if(c.pursuitPullOver&&speed<7)hold(c);
  if(i.clock-i.pitAt<5&&boxed&&speed<7)hold(c);
  const held=c.pursuitHold||boxed;
  i.still=held&&range<250&&speed<7?i.still+dt:0;
  if(i.still>=rules.stop){hold(c);secure(i);}
 }
 function impact(e,a,b){
  const i=incident;
  if(!i||!['pursuit','search'].includes(i.phase)||!cruiser.active())return;
  const unit=a.id==='precinct-unit-9'?a:b.id==='precinct-unit-9'?b:null;
  if(!unit)return;
  const other=unit===a?b:a;
  if(other!==i.car){i.bumps++;return;}
  const c=i.car,dx=e.x-c.x,dy=(e.y-c.y)/(c.collisionScaleY||1),cs=Math.cos(c.angle),sn=Math.sin(c.angle);
  const rear=dx*cs+dy*sn,side=-dx*sn+dy*cs;
  if(i.clock-i.pitAt<rules.pitCooldown||e.closing<rules.pitClosing||rear>-(c.length||86)*.18||
     Math.abs(side)<(c.width||38)*.14||Math.cos(unit.angle-c.angle)<.72)return;
  const motion=e.a===c.id?e.after.a:e.after.b;
  if(Math.abs(motion[2])<.25)return;
  i.pitAt=i.clock;
  announce('Dispatch: That car’s doing an unplanned pirouette. Give it room to recover or stop.');
 }
 function obstacle(speed){if(incident?.phase==='pursuit'&&speed>22)incident.bumps++;}
 function marker(){
  if(!incident||!available())return null;
  const i=incident;
  if(i.phase==='secured')return i.actor||i.car;
  return ['identify','search'].includes(i.phase)?i.last:i.car;
 }
 function draw(g){
  const target=marker();if(!target)return;
  const i=incident;
  if(i.actor)window.ROOKIE_CIVILIANS?.draw(g,i.actor);
  if(!['identify','search'].includes(i.phase)){
   g.save();g.fillStyle='#f6cf79';g.strokeStyle='#182c40';g.lineWidth=3;
   g.beginPath();g.moveTo(target.x-9,target.y-57);g.lineTo(target.x+9,target.y-57);g.lineTo(target.x,target.y-45);g.closePath();g.fill();g.stroke();g.restore();
  }
 }
 function paint(force=false){
  const now=performance.now();
  if(!force&&now-lastPaint<100)return;
  lastPaint=now;
  sync();const i=incident,visible=available();
  hud.hidden=!visible||(!cruiser.active()&&!i&&!summary);
  dispatch.hidden=!!(i||summary)||!cruiser.active();panel.hidden=!(i||summary);
  close.textContent=i?'End pursuit':'Dismiss';
  const responding=support?.()||{};
  const live=i&&['pursuit','search'].includes(i.phase);
  backupButton.hidden=!live||!!responding.backup;
  containButton.hidden=!live||!responding.backup||!!i.containmentUsed;
  if(i){
   const headings={identify:'Stolen vehicle',signal:'Vehicle identified',pursuit:'Pursuit active',search:'Search area',secured:'Suspect stopped',arresting:'Arrest'};
   title.textContent=headings[i.phase];
   if(message.textContent!==i.message)message.textContent=i.message;
   const countdown=i.still>0&&i.phase==='pursuit'?' · Hold '+Math.max(1,Math.ceil(rules.stop-i.still))+'s':'';
   const supportLabel=responding.roadblock?' · Roadblock active':responding.backup?' · Backup responding':'';
   detail.textContent=i.suspect.grade+' · '+Math.round(distance(player(),marker()||i.last)/4)+' m'+countdown+supportLabel;
  }else if(summary){title.textContent=summary.title;message.textContent=summary.text;detail.textContent='';}
 }
 function request(contain){
  const i=incident;
  if(!i||!available()||!['pursuit','search'].includes(i.phase)||contain&&(!support?.().backup||i.containmentUsed))return false;
  if(!respond?.(()=>incident===i?i.car:null,contain)){
   announce('Dispatch: No clear approach for '+(contain?'containment':'backup')+'. Try again farther along. The road is being difficult.');return false;
  }
  if(contain)i.containmentUsed=true;
  announce(contain?'Dispatch: Temporary containment ahead. Keep the opposite lane clear. One traffic jam per episode, please.':'Dispatch: Unit 12 is on the way. Apparently they can hear the radio from the snack room.');
  paint(true);return true;
 }
 dispatch.onclick=()=>{start();paint(true);};
 close.onclick=()=>{if(incident)finish('discontinued');else summary=null;paint(true);};
 backupButton.onclick=()=>request(false);containButton.onclick=()=>request(true);
 return Object.freeze({start,caption,act,tick,paint,draw,marker,impact,obstacle,
  music:()=>['pursuit','search'].includes(incident?.phase),actor:()=>incident?.actor,
  inspect:()=>({phase:incident?.phase||null,behavior:incident?.behavior,lost:incident?.lost,pressure:incident?.pressure,support:support?.(),id:incident?.car.id,description:incident?.description,still:incident?.still,fled:incident?.fled,actor:incident?.actor&&{...incident.actor},stats:owner&&stats(),summary}),
  rules});
};
