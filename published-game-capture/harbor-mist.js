/* Render-only staging for the main world's Harbor Mist Mystery opening. */
(function(){
 'use strict';
 if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;
 const waveCrest=1.67,jazzEntrance=5,titleAccent=38.06,total=50;
 // Camera centers and maximum frame spans are in existing world coordinates.
 const shots=[
  ['shore',0,5,[2180,4240,580,420],[2320,4200,790,560]],
  ['reveal',5,12.1,[-4090,3970,1160,820],[-1650,2510,7900,5100]],
  ['marina',12.1,19.4,[4950,3863,850,730],[5335,3785,960,760]],
  ['patrol',19.4,26.4,[3415,3744,1140,720],[4140,3744,1240,800]],
  ['north',26.4,31.4,[1900,-1250,2400,1400],[2560,-855,1500,950]],
  ['falls',31.4,34,[-2660,600,1170,790],[-2450,745,1250,850]],
  ['fort',34,37.5,[10150,2350,2100,1250],[10730,2350,1250,800]],
  ['alley',37.5,39.37,[5900,3670,620,520],[5855,3660,705,560]],
  ['arrival',39.37,42.55,[1770,1695,980,680],[1810,1500,1400,960]],
  ['title',42.55,total,[4780,2810,9300,5550],[3050,1790,16080,7900]]
 ];
 const paths={gulls:'v116-marina/marina-gulls.png',crates:'world-furniture-v1/crate90.png'};
 const surfCues=[[0,.24],[1.7,.28],[3.5,.21],[5,.15],[8,.068],[12,.058],[19,.045],
  [26.4,.030],[34,.019],[39,.015],[43,.048],[47,.044],[50,.010]];
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),lerp=(a,b,p)=>a+(b-a)*p;
 const ease=t=>{const p=clamp(t);return p*p*(3-2*p);};
 const tau=Math.PI*2;
 window.ROOKIE_HARBOR_MIST=function(){
  const artwork=new Map(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const patrol=window.ROOKIE_CRUISER_VISUAL,cast=[];
  const noir=window.ROOKIE_NOIR_MENU;
  let elapsed=0,preroll=0,musicOffset=null,lastFrame=null,live=false,finished=false,visual=null,previous=null,lastShot=null,idleStart=null;
  const hold=document.createElement('canvas');
  function load(path){
   if(!artwork.has(path)){const im=new Image();im.decoding='async';im.src='./assets/'+path;artwork.set(path,im);}
   return artwork.get(path);
  }
  function preload(){
   window.ROOKIE_ISLAND?.prewarm();
   for(const file of Object.values(paths))load(file);
   for(const [name,pack] of [['chicken',window.ROOKIE_CHICKEN_PACK],['banana',window.ROOKIE_BANANA_PACK]]){
    if(pack)for(const key of ['walk','argue','idle'])if(pack[key])load(name+'-npc/'+pack[key].file);
   }
   patrol?.load();
  }
  function start(){preload();elapsed=0;preroll=0;musicOffset=null;lastFrame=null;live=true;idleStart=null;noir?.tease(false);document.body.classList.add('harbor-mist-preroll');finished=false;lastShot=null;previous=null;visual=patrol?.create();}
  function stop(){live=false;idleStart=null;noir?.tease(false);document.body.classList.remove('harbor-mist-preroll');lastShot=null;previous=null;cast.length=0;hold.width=0;hold.height=0;visual=null;}
  function settle(){preload();live=false;idleStart=performance.now();if(!finished){elapsed=total;musicOffset=null;lastShot='title';previous=null;}}
  const idleTime=()=>idleStart===null||motion.matches?0:(performance.now()-idleStart)/1000;
  function cueTime(){return elapsed>=jazzEntrance?elapsed-(musicOffset??0):elapsed;}
 function find(){const time=cueTime();return shots.find(s=>time<s[2])||shots.at(-1);}
 function data(){const [id,from,to,a,b]=find(),age=Math.max(0,cueTime()-from);return {id,from,to,a,b,age,u:clamp(age/(to-from))};}
 function tick(dt,surfTime,musicTime){
   const now=performance.now(),step=lastFrame===null?dt:Math.min(.25,(now-lastFrame)/1000);
   lastFrame=now;
  // Hold black briefly for the surf decoder. Muted or blocked playback
  // never holds up the cinematic for more than the pre-roll allowance.
   if(elapsed===0&&surfTime==null&&preroll<.9){preroll+=step;return 0;}
   const before=elapsed;
   let next=before+step;
   if(before>=jazzEntrance&&musicTime!=null){
    if(musicOffset===null&&musicTime<1.3)musicOffset=clamp(before-jazzEntrance-musicTime,0,.65);
    if(musicOffset!==null){
     const synced=jazzEntrance+musicOffset+musicTime;
     // Follow the media clock when available, with a wall-clock fallback
     // if the listener pauses or mutes the score during the sequence.
     if(synced>=before-.12&&Math.abs(synced-next)<1.4)next=Math.max(before,synced);
    }
   }
   elapsed=Math.min(total,next);
  if(elapsed>=total-.05)finished=true;
   return Math.max(elapsed-before,finished ? .001 : 0);
 }
 function musicMix(){
  if(elapsed<jazzEntrance)return 0;
  return .04+.96*ease((elapsed-jazzEntrance)/3.6);
 }
  function ambience(){
   const t=cueTime();
   if(noir?.enabled&&t>=42.55)return {id:'ambience_city_traffic',level:.038};
   if(t<12.1||t>=49)return null;
   if(t>=26.4&&t<34)return {id:'ambience_forest_birds',level:.048*ease((t-26.4)/.65)};
   const fadeIn=t<26.4?12.1:34;
   return {id:'ambience_city_traffic',level:(t<19.4?.023:.038)*ease((t-fadeIn)/.7)*(1-ease((t-47)/2))};
  }
  function surfLevel(){
   if(noir?.enabled&&elapsed>=47)return .044;
   const next=surfCues.findIndex(([at])=>at>elapsed);
   if(next<1)return surfCues.at(-1)[1];
   const [from,low]=surfCues[next-1],[to,high]=surfCues[next];
   return lerp(low,high,ease((elapsed-from)/(to-from)));
  }
  function camera(width,height){
   const {id,a,b,u}=data(),at=motion.matches?.5:ease(u);
   const [x,y,spanX,spanY]=a.map((v,i)=>lerp(v,b[i],at));
   // Keep the same subject framed across desktop and phone. Track the car
   // directly for the long road shot while preserving the authored lens.
   const track=id==='patrol'&&!motion.matches?car(data()).x+62:x;
   const drift=idleTime();
   const panorama=id==='title';
   const zoom=panorama?Math.min(width/spanX,height/spanY):Math.max(width/spanX,height/spanY);
   const menuDrift=panorama?130:32;
   return {x:track+menuDrift*(1-Math.cos(drift*.11)),y:y+menuDrift/2*(1-Math.cos(drift*.079)),zoom};
  }
  function preparing(canvas){
   const id=find()[0];
   if(lastShot&&id!==lastShot&&!motion.matches){
    const scale=Math.min(1,960/canvas.width);
    hold.width=Math.round(canvas.width*scale);hold.height=Math.round(canvas.height*scale);
    hold.getContext('2d').drawImage(canvas,0,0,hold.width,hold.height);
    previous=id;
   }
   lastShot=id;
  }
  function image(g,key,x,y,w,h){const im=load(paths[key]);if(im.naturalWidth)g.drawImage(im,Math.round(x),Math.round(y),w,h);}
  function shadow(g,x,y,w,h,alpha=.27){
   g.fillStyle='rgba(10,27,37,'+alpha+')';g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
  }
  function line(g,points,color,width){
   g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.beginPath();
   points.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.stroke();
  }
  function actor(g,name,x,y,{dir='down',motion:walk=0,scale=1,tilt=0,pose=null}={}){
   const chicken=name==='chicken',sprite=chicken?window.ROOKIE_CHICKEN:window.ROOKIE_BANANA;
   g.save();g.translate(x,y);g.rotate(tilt);g.scale(scale,scale);
   sprite?.draw(g,{id:chicken?'npc_chicken':'npc_banana',x:0,y:0,dir,moving:walk!==0,distance:Math.abs(walk),stepLength:7,cinematicPose:pose},elapsed*1000);
   g.restore();
  }
  function car(s){
   if(s.id==='patrol')return {x:lerp(3280,4140,s.u),y:3758,angle:0,speed:92};
   const p=ease((s.age-.05)/3.12),curve=ease((p-.46)/.36);
   const x=lerp(1510,1920,ease(p/.69)),y=lerp(1784,1540,ease((p-.44)/.56));
   return {x,y,angle:-curve*Math.PI/2,speed:p<.99?90:0};
  }
  function cruiser(g,state){
   const pose={...state,engine:true,lightMode:'off'};
   if(visual){patrol.update(visual,pose,0);if(patrol.draw(g,visual,pose,{worldGround:true}))return;}
   window.ROOKIE_V135_WALL_KIT?.drawPilotVehicle(g,{...pose,dir:state.angle<-.5?'up':'right',kind:'patrol',length:96,width:48});
  }
  function exchange(g,x,y,s){
   const glance=ease((s.age-.2)/.55)*(1-ease((s.age-1.65)/.65));
   actor(g,'chicken',x-19-8*glance,y,{dir:'right',scale:.67,tilt:.11*glance});
   actor(g,'banana',x+23+6*glance,y-2,{dir:'left',scale:.69,tilt:-.13*glance});
   if(glance>.4){
    const slide=ease((s.age-.62)/.65),px=x-9+slide*19;
    g.fillStyle='#d5b393';g.fillRect(px,y-22,12,7);
    g.fillStyle='#6f2634';g.fillRect(px+5,y-20,2,2);
   }
   image(g,'crates',x-29,y-4,60,34);
  }
  function bird(g,x,y,i,t){
   const im=load(paths.gulls),frame=(i+Math.floor(t*7))%2;
   if(im.naturalWidth>=64)g.drawImage(im,frame*32,0,32,28,x-16,y-14,33,29);
   else line(g,[[x-8,y+3],[x-4,y],[x,y+4],[x+4,y],[x+8,y+3]],'#ece6d3',2);
  }
  function entries(){
   const s=data();cast.length=0;
   const add=(y,draw)=>cast.push({y,draw});
   if(s.id==='shore')add(4280,g=>{
    // Match V127's existing Coast Park beach edge. The moving highlights
    // belong to this shot and never replace the shoreline or its collision.
    for(let band=0;band<3;band++){
     const drift=(elapsed*.55+band/3)%1;
     for(let i=0;i<9;i++){
      const x=1900+i*94+band*7,shore=4238+Math.sin(x*.0018)*25;
      const y=shore+17+34*drift+Math.sin(i+elapsed*2)*5;
      line(g,[[x,y],[x+13,y+6],[x+28,y+5]],'rgba(208,238,230,'+((1-drift)*.34)+')',1.8);
     }
    }
   });
   if(s.id==='marina'){
    const ep=s.age-4.7;
    if(ep>0&&ep<2.55)add(3691,g=>exchange(g,5310,3670,{age:ep}));
    add(3900,g=>{
     for(let i=0;i<3;i++)bird(g,4880+s.u*380+i*48,3850-i*27+Math.sin(s.age*2+i)*18,i,s.age);
    });
   }
   if(s.id==='patrol'||s.id==='arrival'){
    const state=car(s);add(state.y,g=>cruiser(g,state));
   }
   if(s.id==='fort')add(2150,g=>{
    for(let i=0;i<3;i++)bird(g,10380+s.u*340+i*52,2110-i*28+Math.sin(s.age*2+i)*16,i,s.age);
   });
   if(s.id==='alley')add(3683,g=>{
    const peek=ease((s.age-.22)/.55)*(1-ease((s.age-1.18)/.51));
    actor(g,'chicken',5875-33*peek,3672,{tilt:-.14*peek,scale:.73,dir:'left'});
    actor(g,'banana',5882+15*peek,3672,{tilt:.12*peek,scale:.74,dir:'right'});
    image(g,'crates',5847,3660,63,43);
   });
   return cast;
  }
  function screen(g,w,h){
   if(elapsed<=waveCrest-0.24){g.fillStyle='#000';g.fillRect(0,0,w,h);return;}
   document.body.classList.remove('harbor-mist-preroll');
   const s=data(),warm=ease((elapsed-5)/34);
   const dissolve=s.id==='reveal'?1.15:.45;
   if(previous===s.id&&s.age<dissolve){
    g.save();g.globalAlpha=1-ease(s.age/dissolve);g.drawImage(hold,0,0,w,h);g.restore();
   }
   const tint=g.createLinearGradient(0,0,w*.52,h);
   tint.addColorStop(0,'rgba(34,63,89,'+lerp(.38,.13,warm)+')');
   tint.addColorStop(.64,'rgba(118,146,148,'+lerp(.13,.04,warm)+')');
   tint.addColorStop(1,'rgba(247,180,104,'+lerp(.02,.16,warm)+')');
   g.fillStyle=tint;g.fillRect(0,0,w,h);
   const mist=s.id==='title'&&noir?.enabled ? .10 : (s.id==='shore'||s.id==='reveal')*(.30-.19*ease(elapsed/12));
   for(let i=0;i<4&&mist;i++){
    const y=h*(.24+i*.16)+Math.sin(elapsed*.28+idleTime()*.12+i)*h*.04;
    const fog=g.createLinearGradient(0,y-h*.16,0,y+h*.16);
    fog.addColorStop(0,'#aacbd800');fog.addColorStop(.5,'rgba(181,205,214,'+mist*.65+')');fog.addColorStop(1,'#aacbd800');
    g.fillStyle=fog;g.fillRect(0,y-h*.16,w,h*.32);
   }
   const vignette=g.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.2,w*.5,h*.48,Math.hypot(w,h)*.55);
   vignette.addColorStop(0,'#07122200');vignette.addColorStop(1,'#071222a8');g.fillStyle=vignette;g.fillRect(0,0,w,h);
   if(s.id==='title'&&noir?.enabled){
    if(cueTime()>=jazzEntrance+titleAccent-.24)noir.tease(true);
   }else if(s.id==='title'){
    const accent=jazzEntrance+titleAccent,amount=ease((cueTime()-accent+.32)/.43),short=Math.min(w,h);
    g.save();g.globalAlpha=amount;
    const band=g.createLinearGradient(0,h*.30,0,h*.68);band.addColorStop(0,'#091c2900');band.addColorStop(.42,'#081725de');band.addColorStop(1,'#091c2900');
    g.fillStyle=band;g.fillRect(0,h*.30,w,h*.38);
    g.textAlign='center';g.fillStyle='#fff1cc';g.shadowColor='#06101c';g.shadowBlur=8;
    g.font='900 '+Math.min(short*.127,w*.18)+'px Georgia,serif';g.fillText('ROOKIE',w/2,h*.46,w*.87);
    g.fillStyle='#f2ce86';g.font='bold '+Math.max(18,Math.min(32,short*.05))+'px system-ui';g.fillText('H A R B O R   C I T Y',w/2,h*.515,w*.86);
    g.fillStyle='#e9ecdf';g.font='italic '+Math.max(15,Math.min(24,short*.046))+'px Georgia,serif';g.fillText('Every dock hides a story.',w/2,h*.57,w*.87);

    g.restore();
   }
   const fade=Math.max(1-ease((elapsed-waveCrest+.24)/1.24),noir?.enabled?0:ease((elapsed-49)/.98));
   if(fade>0){g.fillStyle='rgba(0,0,0,'+fade+')';g.fillRect(0,0,w,h);}
  }
  return Object.freeze({preload,start,stop,settle,idling:()=>idleStart!==null,tick,camera,preparing,entries,screen,surfLevel,surfOffset:()=>elapsed,musicMix,ambience,duration:total,active:()=>live,finished:()=>finished,
   inspect:()=>({shot:data().id,elapsed,musicOffset,titleCue:jazzEntrance+titleAccent+(musicOffset??0),ready:[...artwork.values()].filter(im=>im.naturalWidth).length,assets:artwork.size})});
 };
})();
