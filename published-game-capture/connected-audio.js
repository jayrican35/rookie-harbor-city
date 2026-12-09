/* Supplied city samples on the engine's shared AudioContext and SFX gain.
 * The existing city frame drives every trigger; no new clock or music player. */
window.ROOKIE_CITY_AUDIO_FACTORY=function cityAudio(o){
 'use strict';
 const synthesis=window.ROOKIE_ENGINE_AUDIO,drivetrain=window.ROOKIE_DRIVETRAIN;
 const pack=window.ROOKIE_CITY_AUDIO_PACK||{clips:[]},spec=new Map(pack.clips.map(c=>[c.id,c]));
 const gt500=window.ROOKIE_MAIN_CITY_ACTIVE===true,tireRecording='tire-drift-recorded',surfRecording='ocean-surf';
 if(gt500)spec.set(tireRecording,{path:'./assets/audio/tires/tire-drift.wav'});
 if(gt500)spec.set(surfRecording,{path:'./assets/audio/ocean/ocean-surf.mp3'});
 if(gt500)spec.set('footstep_run_recorded',{path:'./assets/audio/footsteps/running-pavement-loop.wav'});
 if(gt500)spec.set('footstep_dirt_recorded',{path:'./assets/audio/footsteps/walk-dirt-step.wav'});
 if(gt500)for(const i of [1,2,3])spec.set('footstep_pavement_rec_0'+i,{path:'./assets/audio/footsteps/walk-pavement-step-0'+i+'.wav'});
 if(gt500)for(const i of [1,2,3])spec.set('footstep_grass_rec_0'+i,{path:'./assets/audio/footsteps/walk-grass-step-0'+i+'.wav'});
 // Centers tune the recorded timbres to Unit 9's gauge. The source has no tachometer telemetry.
 const bands=[[870,'idle'],[1650,'low'],[2710,'mid'],[3875,'high-mid'],[5550,'upper']];
 const gt500Layers=[...bands.map(([,name])=>name),'coast'];
 const gt500Clips=[...gt500Layers,'ignition','load','lift'].map(name=>'gt500-'+name);
 if(gt500)for(const id of gt500Clips)spec.set(id,{path:'./assets/audio/mustang-gt500/'+id.slice(6)+'.wav'});
 if(gt500)for(const id of ['duck','whistle','boing','trombone'])spec.set('comedy-'+id,{path:'./assets/audio/comedy/'+id+'.wav'});
 let engineRunning=false,startUntil=-Infinity,startAt=-Infinity,shiftAt=-Infinity,previousLoad=0;
 const loopStarts=new WeakMap();
 const buffers=new Map(),loads=new Map(),failed=new Map(),jobs=[],voices=new Set(),loops=new Map(),cooldowns=new Map(),passes=new WeakMap();
 let unlocked=false,focused=true,warmed=false,decoding=0,bus=null,bound=null,lastStep=null,nextScan=0,nextDrive=0,nextBird=0,nextPass=0,previousDrive=null,lastShift=0,now=0;
 let listener={x:0,y:0},environment={zone:'city',indoors:false},vehicle=null;
 let introMix=false;
 const history=[],counts={played:0,dropped:0,failed:0,maxVoices:0,maxLoops:0,decoded:0},probe=document.createElement('audio');
 const preferred=probe.canPlayType?.('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const smooth=(x,a,b)=>{const n=clamp((x-a)/(b-a),0,1);return n*n*(3-2*n);};
 const movingLayers=['idle','low','high','roar','coast','road','wind','siren'];
 const speedOf=v=>Math.max(0,v?.pace??Math.abs(v?.speed||0));
 const voiceRate=(id,rate)=>id.startsWith('motor-')?clamp(rate,.34,3.35):clamp(rate,.65,1.8);
 function generated(id){
  if(buffers.has(id))return true;
  if(!synthesis||!bound)return false;
  const buffer=synthesis.get(bound,id);
  if(!buffer)return false;
  buffers.set(id,buffer);return true;
 }
 const allowed=()=>unlocked&&focused&&!document.hidden&&o.allowed()&&o.context()?.state==='running'&&o.gain()>0;
 function record(id,detail){history.push({id,at:now,...detail});if(history.length>64)history.shift();}
 function sharedBus(){const c=o.context();if(!c)return null;if(bound!==c){stop();for(const id of buffers.keys())if(/^(motor-|rolling-|siren-|transmission-)/.test(id))buffers.delete(id);bound=c;bus=c.createGain();bus.gain.value=0;bus.connect(c.destination);
  // The city audio pack has no tire-squeal sample. Cache one short seamless
  // tone with a lightly modulated harmonic on the existing audio bus.
  const n=Math.round(c.sampleRate*.25),sample=c.createBuffer(1,n,c.sampleRate),data=sample.getChannelData(0);
  for(let i=0;i<n;i++){const a=2*Math.PI*i/n;data[i]=.22*Math.sin(194*a+1.2*Math.sin(7*a))+.075*Math.sin(389*a);}
  buffers.set('car_tire_squeal',sample);
  const gravel=c.createBuffer(1,n,c.sampleRate),crunch=gravel.getChannelData(0);
  let seed=517,noise=0;
  for(let i=0;i<n;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   noise+=(seed/2147483648-1-noise)*.19;
   crunch[i]=noise*(.31+.24*Math.sin(2*Math.PI*12*i/n))*Math.min(1,i/48,(n-i-1)/48);
  }
  buffers.set('car_tire_grit',gravel);

 }return bus;}
 function preparePursuitAudio(){
  if(buffers.has('pursuit_radio'))return;
  const rate=bound.sampleRate;
  for(const [id,length,notes,beat] of [
   ['pursuit_radio',.24,[740,560],.12],
   ['pursuit_music',2.88,[110,110,165,131,110,147,165,98,110,110,165,131,110,147,196,98],.18]
  ]){
   const n=Math.round(rate*length),buffer=bound.createBuffer(1,n,rate),data=buffer.getChannelData(0);
   for(let i=0;i<n;i++){
    const time=i/rate,step=Math.floor(time/beat),age=time-step*beat;
    const phase=2*Math.PI*(notes[step]||notes[0])*age;
    data[i]=Math.min(1,age*180)*Math.max(0,1-age/beat)*(.48*Math.sin(phase)+.13*Math.sin(phase*2));
   }
   buffers.set(id,buffer);
  }
 }
 // Crossfade loop joins in decoded PCM, with no second playback voice.
 function finishDecode(id,buffer){
  const surf=id===surfRecording;
  const seam=surf ? .8 : id==='car_engine_idle_loop' ? .022 : id===tireRecording ? .12 : 0;
  if(!seam)return buffer;
  const n=Math.min(Math.round(buffer.sampleRate*seam),Math.floor(buffer.length/4));
  if(!n)return buffer;
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
   const pcm=buffer.getChannelData(ch);
   for(let i=0;i<n;i++){
    const u=i/(n-1||1),blend=u*u*(3-2*u),t=pcm.length-n+i;
    if(surf){
     const angle=blend*Math.PI/2;
     pcm[t]=pcm[t]*Math.cos(angle)+pcm[i]*Math.sin(angle);
    }else pcm[t]=pcm[t]*(1-blend)+pcm[i]*blend;
   }
  }
  loopStarts.set(buffer,n/buffer.sampleRate);
  return buffer;
 }
 function pump(){const c=o.context();if(!c||!unlocked||!o.allowed())return;
  while(decoding<2&&jobs.length){const {id,resolve}=jobs.shift(),entry=spec.get(id);decoding++;
   const formats=entry.path?[null]:[preferred,preferred==='ogg'?'mp3':'ogg'];
   async function decode(){let error;for(const format of formats){try{const response=await fetch(entry.path||'./assets/audio/city-ambient/'+entry.files[format]);if(!response.ok)throw Error('Missing '+id);return await c.decodeAudioData(await response.arrayBuffer());}catch(e){error=e;}}throw error;}
   decode().then(buffer=>{buffers.set(id,finishDecode(id,buffer));counts.decoded++;resolve(true);}).catch(()=>{failed.set(id,now+30000);counts.failed++;resolve(false);}).finally(()=>{decoding--;loads.delete(id);pump();});
  }
 }
 function load(id){if(buffers.has(id))return Promise.resolve(true);if(loads.has(id))return loads.get(id);if(!spec.has(id)||!o.context()||!unlocked||now<(failed.get(id)||0))return Promise.resolve(false);
  const promise=new Promise(resolve=>jobs.push({id,resolve}));loads.set(id,promise);pump();return promise;
 }
 function warm(){if(warmed||!o.context())return;warmed=true;if(gt500){load(tireRecording);for(const id of gt500Clips)load(id);}for(const id of spec.keys())if(id.startsWith('footstep_')||['ambience_city_traffic','ambience_forest_birds','car_engine_idle_loop','car_horn_short','car_door_close'].includes(id))load(id);}
 function unlock(event){if(!o.allowed()||event&&event.isTrusted===false)return;o.unlock();unlocked=true;sharedBus();warm();}
 function dispose(v){if(!voices.has(v))return;voices.delete(v);for(const n of v.nodes)try{n.disconnect();}catch{}if(loops.get(v.slot)===v)loops.delete(v.slot);}
 function stopVoice(v,fade=0){if(!v||v.stopping)return;v.stopping=true;try{const c=o.context();v.gain.gain.cancelScheduledValues(c.currentTime);v.gain.gain.setTargetAtTime(0,c.currentTime,Math.max(.005,fade/4));v.source.stop(c.currentTime+fade);}catch{dispose(v);}}
 function stop(){for(const v of [...voices])stopVoice(v);loops.clear();if(bus&&bound)bus.gain.setValueAtTime(0,bound.currentTime);lastStep=null;introMix=false;}
 function spatial(origin,radius=320){if(!origin)return{gain:1,pan:0};const dx=origin.x-listener.x,dy=origin.y-listener.y,d=Math.hypot(dx,dy);return{gain:d>radius*1.5?0:1/(1+(d/radius)**2),pan:clamp(dx/radius,-.85,.85)};}
 function makeVoice(id,volume,origin,rate=1,slot=null){
  if(!allowed()||!sharedBus()||!buffers.has(id))return null;
  if(!slot&&[...voices].filter(v=>!v.slot&&!v.stopping).length>=6){counts.dropped++;return null;}
  const c=o.context(),s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner?.(),position=spatial(origin);
  if(position.gain<=.001)return null;
  s.buffer=buffers.get(id);s.loop=!!slot;
  if(s.loop&&loopStarts.has(s.buffer)){s.loopStart=loopStarts.get(s.buffer);s.loopEnd=s.buffer.duration;}
  s.playbackRate.value=voiceRate(id,rate);
  g.gain.value=slot?0:volume*position.gain;
  if(slot)g.gain.setTargetAtTime(volume*position.gain,c.currentTime,.055);
  const nodes=[s,g];s.connect(g);if(p){p.pan.value=position.pan;g.connect(p);p.connect(bus);nodes.push(p);}else g.connect(bus);
  const v={id,source:s,gain:g,pan:p,nodes,slot,volume,origin,startedAt:c.currentTime,stopping:false};voices.add(v);s.onended=()=>dispose(v);if(slot)loops.set(slot,v);
  if(id===surfRecording&&s.loop){
   const cue=introMix?o.introSurfOffset?.():undefined;
   const offset=cue===undefined?s.loopStart:cue<s.loopEnd?cue:s.loopStart+(cue-s.loopEnd)%(s.loopEnd-s.loopStart);
   s.start(0,offset);
  }else s.start();
  counts.played++;counts.maxVoices=Math.max(counts.maxVoices,voices.size);counts.maxLoops=Math.max(counts.maxLoops,[...voices].filter(v=>v.slot).length);record(id,{loop:!!slot,volume,rate});return v;
 }
 function play(id,volume=.15,origin=null,rate=1,gap=0){if(!allowed()||now<(cooldowns.get(id)||0))return false;if(!buffers.has(id)){load(id);return false;}const voice=makeVoice(id,volume,origin,rate);if(!voice)return false;if(gap)cooldowns.set(id,now+gap);return true;}
 function loop(slot,id,volume,origin=null,rate=1){const old=loops.get(slot);if(!id||volume<=.001){if(old){loops.delete(slot);stopVoice(old,.35);}return;}
  if(old&&old.id!==id){loops.delete(slot);stopVoice(old,.35);}const v=loops.get(slot);
  if(!v){if(!generated(id)){load(id);return;}makeVoice(id,volume,origin,rate,slot);return;}
  const c=o.context(),p=spatial(origin);v.volume=volume;v.origin=origin;v.gain.gain.setTargetAtTime(volume*p.gain,c.currentTime,.12);if(v.pan)v.pan.pan.setTargetAtTime(p.pan,c.currentTime,.12);v.source.playbackRate.setTargetAtTime(voiceRate(id,rate),c.currentTime,.080);
 }
 function footstep(p){const index=Math.floor(p.stride/Math.PI);if(lastStep===null){lastStep=index;return;}if(index===lastStep)return;lastStep=index;
  if(!p.moved||vehicle?.driving||environment.paused)return;const material=o.surface(),running=p.speed>250;
  if(running&&material!=='wood'&&material!=='grass'&&material!=='earth'&&material!=='sand')return;
  const ids=material==='wood'?['footstep_wood_01','footstep_wood_02']:material==='grass'||material==='earth'||material==='sand'?(material==='grass'?['footstep_grass_rec_01','footstep_grass_rec_02','footstep_grass_rec_03']:material==='sand'||material==='earth'?['footstep_dirt_recorded']:['footstep_grass_01','footstep_grass_02','footstep_grass_03']):running?['footstep_run_pavement']:['footstep_pavement_rec_01','footstep_pavement_rec_02','footstep_pavement_rec_03'];
  const id=ids[Math.abs(index)%ids.length];play(id,.18,null,running?1.04:1,90);
 }
 function engineLoop(slot,profile,part,frequency,level,origin){
  const base=synthesis.frequencies[part];
  loop(slot,'motor-'+profile.family+'-'+part,level*profile.gain,origin,frequency/base);
 }
 function stopGT500(){
  for(const name of gt500Layers)loop('gt500-'+name,null,0);
  for(const voice of voices)if(!voice.slot&&voice.id.startsWith('gt500-'))stopVoice(voice,.12);
 }
 function updateGT500(t,load,shifting){
  const rpm=vehicle.rpm||870,focus=vehicle.siren==='off'?1:.74;
  if(t<startUntil&&play('gt500-ignition',.48*focus,vehicle,1,700)){startAt=t;startUntil=-Infinity;}
  if(shifting)shiftAt=t;
  if(previousLoad<.34&&load>=.34&&rpm>1000&&rpm<3050&&t-shiftAt>300)
   play('gt500-load',.15*focus,vehicle,1,1700);
  if(previousLoad>.53&&load<=.53&&rpm>1650&&t-shiftAt>300)
   play('gt500-lift',.108*focus,vehicle,1,1500);
  const engineBrake=(1-smooth(.10,.48,load))*smooth(.022,.13,vehicle.engineBrake||0);
  // Give the recorded starter its own space. Bring the engine bed in sooner if the player takes off.
  const elapsed=t-startAt;
  const bed=Math.max(smooth(elapsed,720,1530),smooth(load,.28,.70)*smooth(elapsed,80,580));
  const launch=.08+.92*bed;
  const shift=.67+.33*smooth(t-shiftAt,0,260);
  const strength=(.285+.285*load+.0675*smooth(rpm,850,4800))*focus*launch*shift;
  let hi=bands.findIndex(([center])=>rpm<=center);
  if(hi<0)hi=bands.length-1;
  const lo=Math.max(0,hi-1);
  const blend=lo===hi?0:smooth(Math.log(rpm),Math.log(bands[lo][0]),Math.log(bands[hi][0]));
  for(const [i,[center,name]] of bands.entries()){
   const weight=i===lo?Math.cos(blend*Math.PI/2):i===hi?Math.sin(blend*Math.PI/2):0;
   const id='gt500-'+name;
   loop(id,id,strength*weight*(1-.34*engineBrake),vehicle,clamp(rpm/center,.78,1.25));
  }
  loop('gt500-coast','gt500-coast',.18*focus*engineBrake*launch,vehicle,clamp(rpm/1740,.78,1.25));
 }
 function updateCruiser(t){
  if(t<nextDrive)return;
  nextDrive=t+50;vehicle=o.vehicle();
  const active=!!vehicle?.driving,running=active&&vehicle.engine;
  if(gt500&&running&&!engineRunning)startUntil=t+850;
  if(gt500&&engineRunning&&!running){startUntil=startAt=-Infinity;stopGT500();}
  engineRunning=running;
  if(previousDrive!==null&&previousDrive!==active)play('car_door_close',gt500&&running?.085:.20,vehicle,1,600);
  if(previousDrive!==active)lastShift=0;
  previousDrive=active;
  if(!active){
   previousLoad=0;
   for(const slot of movingLayers)loop(slot,null,0);
   loop('tires',null,0);return;
  }
  const profile=drivetrain?.profiles[vehicle.profile]||drivetrain?.profiles.cruiser;
  const pace=speedOf(vehicle),load=clamp(vehicle.load||0,0,1);
  const shifting=vehicle.shift!==lastShift&&vehicle.shift>0;
  const recorded=gt500&&bands.every(([,name])=>buffers.has('gt500-'+name));
  if(running&&recorded){
   for(const slot of ['idle','low','high','roar','coast'])loop(slot,null,0);
   updateGT500(t,load,shifting);
  }else if(running&&profile&&synthesis){
   const n=clamp((vehicle.rpm-profile.idle)/(profile.redline-profile.idle),0,1);
   const firing=Math.max(profile.idle,vehicle.rpm)*profile.cylinders/120;
   const lift=smooth(n,.12,.64),idle=1-smooth(n,.04,.27),focus=vehicle.siren==='off'?1:.74;
   loop('idle','car_engine_idle_loop',.115*focus*idle*(1-.63*load),vehicle,.93+.30*n);
   engineLoop('low',profile,'low',firing,focus*(1-lift)*(.036+.095*load+.018*n),vehicle);
   engineLoop('high',profile,'high',firing,focus*lift*(.026+.115*load),vehicle);
   engineLoop('roar',profile,'roar',firing,focus*(vehicle.boost?.111:.094)*smooth(load,.57,.98)*smooth(n,.22,.75),vehicle);
   engineLoop('coast',profile,'coast',firing,.044*smooth(n,.11,.58)*(1-load)*smooth(vehicle.engineBrake||0,.018,.11),vehicle);
   if(shifting&&generated('transmission-shift'))
    play('transmission-shift',.075+load*.041,vehicle,1,125);
  }else{
   for(const slot of ['idle','low','high','roar','coast'])loop(slot,null,0);
  }
  lastShift=running?vehicle.shift:0;
  previousLoad=running?load:0;
  if(running&&vehicle.sputter&&vehicle.throttle)vehicleEvent('rattle',0,vehicle);
  const scrub=vehicle.burnout?1:vehicle.slip||0;
  const loose=['grass','dirt','gravel'].includes(vehicle.surface);
  const recordedSkid=!loose&&gt500&&buffers.has(tireRecording);
  const skid=loose?'car_tire_grit':recordedSkid?tireRecording:'car_tire_squeal';
  const cutoff=recordedSkid&&loops.get('tires')?.id===skid?.17:.23;
  const tireGain=recordedSkid?.27*scrub*smooth(scrub,.13,.44):.107*scrub;
  loop('tires',scrub>cutoff?skid:null,tireGain,vehicle,recordedSkid?.96+.10*scrub:.85+.31*scrub);
  const roadLevel=gt500?(loose ? .043 : .019):(loose ? .065 : .031);
  const windLevel=gt500 ? .018 : .057;
  loop('road',loose?'rolling-loose':'rolling-paved',smooth(pace,14,215)*roadLevel,vehicle,.72+Math.min(1,pace/390)*.7);
  loop('wind','rolling-wind',windLevel*smooth(pace,158,402),vehicle,.82+Math.min(1,pace/435)*.20);
  loop('siren',vehicle.siren==='wail'||vehicle.siren==='yelp'?'siren-'+vehicle.siren:null,
   (vehicle.siren==='yelp'?.105:.115),vehicle,1);
 }
 const trafficProfiles=new WeakMap(),trafficPower=new WeakMap();
 function trafficProfile(car){
  if(trafficProfiles.has(car))return trafficProfiles.get(car);
  const label=window.ROOKIE_V135_WALL_KIT?.trafficDescription?.(car)||'';
  const key=car.handling?.engine||(car.kind==='patrol'?'cruiser':/pickup/i.test(label)?'pickup':
   /suv/i.test(label)?'suv':car.kind==='delivery'||/van/i.test(label)?'van':'sedan');
  trafficProfiles.set(car,key);return key;
 }
 function trafficSound(c){
  if(!c){loop('traffic-motor',null,0);return;}
  const key=trafficProfile(c);
  const profile=drivetrain?.profiles[key];
  if(!profile||!synthesis){loop('traffic-motor','car_engine_idle_loop',.037,c,1);return;}
  let motor=trafficPower.get(c);
  if(!motor){motor=drivetrain.create(key);trafficPower.set(c,motor);}
  const speed=Math.abs(c.velocity||0);
  drivetrain.step(motor,.25,{running:true,speed,direction:1,throttle:c.stopped ? .12 : .46});
  engineLoop('traffic-motor',profile,'low',motor.rpm*profile.cylinders/120,.04,c);
 }
 function tick(t){now=t;const p=o.player();listener={x:p.x,y:p.y};
  const introSurf=gt500?o.introSurf?.():undefined;
  if(o.allowed()&&o.context()?.state==='running'){
   unlocked=true;
   if(introSurf===undefined)warm();
   else if(o.gain()>0&&!buffers.has(surfRecording)&&!loads.has(surfRecording))load(surfRecording);
   pump();
  }
  if(!allowed()){stop();return;}sharedBus();
  if(introSurf!==undefined){
   if(!introMix){
    const restartSurf=o.introSurfOffset?.()!==undefined;
    for(const v of voices)if(v.slot!=='coastal-surf'||restartSurf){
     if(loops.get(v.slot)===v)loops.delete(v.slot);
     stopVoice(v,v.slot==='coastal-surf'?0:.2);
    }
    introMix=true;lastStep=null;nextScan=0;
   }
   bus.gain.setTargetAtTime(o.gain(),bound.currentTime,.10);
   if(t>=nextScan){
    nextScan=t+250;loop('coastal-surf',surfRecording,introSurf);
    const ambience=o.introAmbience?.();
    loop('ambience',ambience?.id,ambience?.level??0);
   }
   return;
  }
  if(introMix){introMix=false;nextScan=0;}
  environment=o.environment();
  if(environment.paused){stop();return;}
  bus.gain.setTargetAtTime(o.gain()*(environment.dialogue?.3:1),bound.currentTime,.10);
  updateCruiser(t);footstep(p);
  const runRec=p.moved&&p.speed>250&&!vehicle?.driving&&!['wood','grass','earth','sand'].includes(o.surface());
  loop('run-steps',runRec?'footstep_run_recorded':null,runRec?.34:0);
  if(o.pursuit?.()){preparePursuitAudio();loop('pursuit','pursuit_music',.085);}
  else loop('pursuit',null,0);
  if(t<nextScan)return;nextScan=t+250;
  const forest=environment.zone==='forest',coast=environment.zone==='coast',outside=!environment.indoors;
  const streetVolume=coast ? .075 : .10;
  const ambienceLevel=forest ? .12 : streetVolume*(gt500&&vehicle?.driving ? .38 : 1);
  loop('ambience',outside?(forest?'ambience_forest_birds':'ambience_city_traffic'):null,ambienceLevel);
  if(gt500){
   const surfLevel=(.020+.052*smooth(p.y,2400,4100))*(vehicle?.driving ? .7 : 1);
   loop('coastal-surf',outside?surfRecording:null,surfLevel);
  }
  const traffic=o.traffic();
  const responder=outside&&traffic.find(c=>c.backup&&Math.hypot(c.x-p.x,c.y-p.y)<500);
  loop('backup-siren',responder?'siren-yelp':null,vehicle?.siren&&vehicle.siren!=='off'?.055:.108,responder||null);
  let engine=null,nearest=130;
  if(outside&&!vehicle?.driving)for(const c of traffic){
   const d=Math.hypot(c.x-p.x,c.y-p.y);
   if(c.velocity>8&&d<nearest){engine=c;nearest=d;}
  }
  trafficSound(engine);
  if(outside&&t>=nextBird){const id=coast?'bird_gull_call':'bird_chirp_0'+(1+Math.floor(Math.random()*4));if(forest||coast){play(id,coast?.10:.13,{x:p.x+(Math.random()-.5)*240,y:p.y-80},1,4000);}nextBird=t+7000+Math.random()*9000;}
  for(const c of traffic){const d=Math.hypot(c.x-p.x,c.y-p.y),old=passes.get(c);if(outside&&c.velocity>40&&old&&old.distance<100&&d>old.distance+3&&t>=nextPass){const id=c.id.endsWith('0')?'car_passby_01':'car_passby_02';if(play(id,.10,c,1,8000))nextPass=t+8000;}passes.set(c,{distance:d});}
 }
 const foley={touch:[.08,112,.65],scrape:[.17,440,.82],hit:[.18,84,.85],crash:[.26,62,1],repair:[.38,285,.28],rattle:[.16,128,.48]};
 function vehicleEvent(event,closing,place){
  if(!allowed()||!sharedBus())return false;
  const type=event==='repair'?'repair':event==='rattle'?'rattle':
   Math.abs(place?.relative?.tangent||0)>closing*.9&&closing<110?'scrape':
   closing>=155?'crash':closing>=65?'hit':'touch';
  const id='connected-vehicle-'+type;
  if(!buffers.has(id)){
   const [seconds,hz,noise]=foley[type];
   const n=Math.round(bound.sampleRate*seconds),buffer=bound.createBuffer(1,n,bound.sampleRate),samples=buffer.getChannelData(0);
   let rand=224,filtered=0;
   for(let i=0;i<n;i++){
    const t=i/bound.sampleRate,u=i/n;
    rand=(Math.imul(rand,1664525)+1013904223)>>>0;
    filtered+=(rand/2147483648-1-filtered)*(type==='scrape' ? .49 : .23);
    const pulse=type==='repair' ? .45+.55*Math.max(0,Math.cos(t*48)) : 1;
    samples[i]=Math.min(1,i/32)*(1-u)**2*pulse*(filtered*noise*.42+Math.sin(t*hz*6.283)*.47);
   }
   buffers.set(id,buffer);
  }
  const volume=type==='repair' ? .21 : type==='rattle' ? .09 : clamp(.065+closing/840,.075,.38);
  return play(id,volume,place,1,type==='rattle'?650:150);
 }
 function horn(origin){if(!allowed()||environment.indoors||environment.paused)return false;return play('car_horn_short',.20,origin,1,12000);}
 document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);
 window.addEventListener('blur',()=>{focused=false;stop();});window.addEventListener('focus',()=>focused=true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);
 return Object.freeze({tick,stop,horn,load,vehicleEvent,introSurfTime:()=>{
  const voice=introMix&&loops.get('coastal-surf');
  return voice?bound.currentTime-voice.startedAt:null;
 },play(id,...args){
   if(id==='pursuit_radio'&&allowed()&&sharedBus())preparePursuitAudio();
   return play(id,...args);
  },
  stats:()=>({unlocked,contextState:o.context()?.state||'none',sharedContext:bound===o.context(),preferred,loaded:[...buffers.keys()],loading:[...loads.keys()],failed:[...failed.keys()],voices:voices.size,loops:[...loops.values()].map(v=>({id:v.id,slot:v.slot,volume:v.volume,rate:v.source.playbackRate.value,loopStart:v.source.loopStart,loopEnd:v.source.loopEnd})),decodedBytes:[...buffers.values()].reduce((n,b)=>n+b.length*b.numberOfChannels*4,0),counts:{...counts},recent:history.slice(),gain:bus?.gain.value||0})});
};
