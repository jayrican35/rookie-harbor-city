/* Optional connected-world incident. Uses the city frame, road fleet and save. */
window.ROOKIE_PURSUIT_FACTORY=function(io){
 'use strict';
 const {H,host,player,cruiser,fleet,blocked,district,saveState,save,available,release}=io;
 const rules=Object.freeze({identify:175,signal:235,sight:565,lost:8,search:34,stop:5,surrender:18,sceneLimit:260,
  surrenderDistance:430,disableHits:3,pitClosing:45,pitCooldown:4,pitSpin:1.65,arrest:50});
 const suspects=[
  {name:'Morgan Pike',pace:262,corner:112,accel:300,reaction:.16,turnBias:8,grade:'Standard'},
  {name:'Casey Vale',pace:305,corner:132,accel:335,reaction:.10,turnBias:27,grade:'Advanced'},
  {name:'Robin Shaw',pace:340,corner:148,accel:375,reaction:.06,turnBias:13,grade:'Expert'}
 ];
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const hud=document.createElement('section');
 hud.id='hcPursuit';
 hud.setAttribute('aria-label','Stolen vehicle dispatch');
 hud.innerHTML='<button type="button" data-dispatch>Dispatch</button><div hidden><strong></strong><output role="status"></output><small></small><button type="button" data-close>Dismiss</button></div>';
 host.appendChild(hud);
 const panel=hud.querySelector('div'),title=panel.querySelector('strong'),message=panel.querySelector('output'),detail=panel.querySelector('small');
 const dispatch=hud.querySelector('[data-dispatch]'),close=hud.querySelector('[data-close]');
 let owner,incident=null,summary=null,serial=0,lastPaint=-Infinity;
 function stats(){
  const raw=owner.connectedEvents?.pursuit;
  const counter=k=>Number.isSafeInteger(raw?.[k])?clamp(raw[k],0,999999):0;
  return {completed:counter('completed'),arrests:counter('arrests'),escaped:counter('escaped'),best:Math.min(100,counter('best'))};
 }
 function clean(){
  const c=incident?.car;
  if(c){release?.(c);delete c.pursuit;delete c.pursuitHold;delete c.pursuitTracked;}
  incident=null;
 }
 function sync(){
  const state=saveState();
  if(owner!==state){clean();summary=null;owner=state;}
 }
 function announce(text){if(incident)incident.message=text;H.cityAudio?.play('pursuit_radio',.16,null,1,350);}
 function start(){
  sync();if(!available()||!cruiser.active()||incident)return false;
  const p=player();
  const eligible=fleet().filter(c=>c.kind!=='patrol'&&!c.impactState&&!c.recovery&&c.turn===null&&distance(c,p)>400&&distance(c,p)<2300);
  const moving=eligible.filter(c=>c.velocity>30&&!c.stopped);
  const candidates=(moving.length?moving:eligible)
   .sort((a,b)=>distance(a,p)-distance(b,p)).slice(0,7);
  if(!candidates.length){summary={title:'Dispatch',text:'No stolen vehicle report in this area. Try again from another street.'};return false;}
  const c=candidates[serial%candidates.length],suspect=suspects[serial++%suspects.length];
  c.pursuitTracked=true;
  const description=window.ROOKIE_V135_WALL_KIT?.trafficDescription(c)||'civilian vehicle';
  incident={car:c,suspect,description,phase:'identify',last:{x:c.x,y:c.y},age:0,lost:0,search:0,still:0,pressure:0,
   pitAt:-Infinity,hits:0,bumps:0,reckless:0,wrong:0,clock:0};
  summary=null;announce('Dispatch: Locate the '+description+' reported stolen near '+district(c)+'. Match the description, then identify it.');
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
   if(nearest()!==c){i.wrong++;announce('Dispatch: Plate mismatch. That civilian is clear.');return true;}
   i.phase='signal';announce('Dispatch: Plate confirmed. Pull close and use Signal Stop.');return true;
  }
  if(action==='Signal Stop'){
   i.phase='pursuit';i.age=0;i.fled=0;i.previous={x:c.x,y:c.y};
   c.pursuit={...i.suspect,threat:player};
   if(c.turn===null&&!c.recovery){release?.(c);delete c.nextTurn;}
   announce('Dispatch: Suspect took off. Follow the marker and watch for sharp turns.');
   return true;
  }
  const lines=[[i.suspect.name,'I surrender. I’ll come with you.'],['DISPATCH','Suspect in custody. Good work, Unit 9.']];
  if(window.ROOKIE_COMIC?.sequence(lines,{actors:[i.actor]},()=>{if(incident===i&&owner===saveState())finish('arrest');}))i.phase='arresting';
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
  else progress.escaped++;
  owner.connectedEvents={...owner.connectedEvents,pursuit:progress};
  const saved=save()!==false;
  summary={title:arrested?'Arrest confirmed':'Suspect escaped',
   text:grade+' · '+points+'/100 · '+i.bumps+' collateral contacts · '+progress.arrests+' career arrests'+(saved?'':' · Save unavailable')};
  clean();
 }
 function secure(i){
  i.phase='secured';i.age=0;
  announce('SUSPECT STOPPED. Park safely, exit Unit 9, and approach to arrest.');
 }
 function surrender(i){
  const c=i.car,p=player();
  const spots=[Math.PI/2,-Math.PI/2,Math.PI,0].map(offset=>{
   const angle=c.angle+offset;
   return{x:c.x+Math.cos(angle)*65,y:c.y+Math.sin(angle)*65};
  }).filter(q=>!blocked(q.x,q.y,12)).sort((a,b)=>distance(a,p)-distance(b,p));
  const q=spots[0];
  if(q)i.actor={...q,id:'pursuit-surrender',name:i.suspect.name,dir:'down',head:58,civilianRole:'resident'};
  if(!q)i.message='SUSPECT STOPPED. Move Unit 9 aside to leave room for the driver to exit.';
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
  if(i.age>rules.sceneLimit){finish('escaped');return;}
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
   if(i.phase==='search'){i.phase='pursuit';i.search=0;announce('Dispatch: Target reacquired.');}
  }else if(i.phase==='pursuit'&&(i.lost+=dt)>=rules.lost){
   i.phase='search';i.search=0;announce('Dispatch: Search near the last known location.');
  }
  if(i.phase==='search'&&(i.search+=dt)>=rules.search){finish('escaped');return;}
  if(!c.impactState&&speed>20)i.fled+=distance(c,i.previous);
  i.previous={x:c.x,y:c.y};
  i.pressure=range<245&&cruiser.active()&&i.fled>=rules.surrenderDistance?i.pressure+dt:Math.max(0,i.pressure-dt*.5);
  const boxed=c.stopReason==='player'&&range<175;
  if(i.pressure>=rules.surrender||i.hits>=rules.disableHits)hold(c);
  if(i.clock-i.pitAt<8&&range<200&&speed<9)hold(c);
  const held=c.pursuitHold||boxed||i.clock-i.pitAt<8;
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
  if(e.closing>65)i.hits++;
  const c=i.car,dx=e.x-c.x,dy=(e.y-c.y)/(window.ROOKIE_V135_WALL_KIT?.trafficGroundScale(c)||1),cs=Math.cos(c.angle),sn=Math.sin(c.angle);
  const rear=dx*cs+dy*sn,side=-dx*sn+dy*cs;
  if(i.clock-i.pitAt<rules.pitCooldown||e.closing<rules.pitClosing||rear>-(c.length||86)*.18||
     Math.abs(side)<(c.width||38)*.14||Math.cos(unit.angle-c.angle)<.72)return;
  i.pitAt=i.clock;
  announce('Dispatch: Target destabilized. Keep it stopped for five seconds.');
  return {target:c,spin:Math.sign(side)*rules.pitSpin};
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
  if(i){
   const headings={identify:'Stolen vehicle',signal:'Vehicle identified',pursuit:'Pursuit active',search:'Search area',secured:'Suspect stopped',arresting:'Arrest'};
   title.textContent=headings[i.phase];
   if(message.textContent!==i.message)message.textContent=i.message;
   const countdown=i.still>0&&i.phase==='pursuit'?' · Hold '+Math.max(1,Math.ceil(rules.stop-i.still))+'s':'';
   detail.textContent=i.suspect.grade+' · '+Math.round(distance(player(),marker()||i.last)/4)+' m'+countdown;
  }else if(summary){title.textContent=summary.title;message.textContent=summary.text;detail.textContent='';}
 }
 dispatch.onclick=()=>{start();paint(true);};close.onclick=()=>{if(incident)finish('escaped');else summary=null;paint(true);};
 return Object.freeze({start,caption,act,tick,paint,draw,marker,impact,obstacle,
  music:()=>['pursuit','search'].includes(incident?.phase),actor:()=>incident?.actor,
  inspect:()=>({phase:incident?.phase||null,id:incident?.car.id,description:incident?.description,still:incident?.still,fled:incident?.fled,actor:incident?.actor&&{...incident.actor},stats:owner&&stats(),summary}),
  rules});
};
