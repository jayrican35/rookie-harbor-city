/* Render-only staging for the main world's Harbor Mist Mystery opening. */
(function(){
 'use strict';
 if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;
 const shots=[
  ['mist',0,6,[5210,4450,940,540],[5260,4340,1010,585]],
  ['reveal',6,12,[5240,4160,2100,1320],[5220,3910,1670,1080]],
  ['marina',12,18,[4720,3990,570,465],[4760,3935,605,510]],
  ['patrol',18,25,[3520,3744,1050,680],[4110,3750,985,610]],
  ['falls',25,26.9,[-2660,610,1180,760],[-2450,745,1220,790]],
  ['park',26.9,28,[1240,3195,1060,740],[1280,3250,1020,740]],
  ['flock',28,31,[2910,1650,720,515],[3120,1660,840,580]],
  ['suspects',31,35,[5900,3690,760,570],[5845,3695,660,500]],
  ['arrival',35,39.6,[1770,1680,920,680],[1810,1510,1340,910]],
  ['bench',39.6,42,[1152,1320,610,560],[1100,1250,1000,760]],
  ['title',42,50,[4620,4020,2170,1330],[4640,3910,2590,1560]]
 ];
 const paths={
  boat:'southbay-addon/rowboat.webp',gulls:'v116-marina/marina-gulls.png',
  bench:'community-walk/bench.png',crates:'world-furniture-v1/crate90.png'
 };
 const surfCues=[[0,.052],[6,.059],[15,.056],[20,.042],[25,.018],[31,.014],[34,.033],
  [39,.015],[42,.028],[44,.052],[48,.052],[50,.008]];
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),lerp=(a,b,p)=>a+(b-a)*p;
 const ease=t=>{const p=clamp(t);return p*p*(3-2*p);};
 const tau=Math.PI*2;
 window.ROOKIE_HARBOR_MIST_ORIGINAL=function(){
  const artwork=new Map(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const patrol=window.ROOKIE_CRUISER_VISUAL,cast=[];
  let elapsed=0,live=false,finished=false,visual=null,previous=null,lastShot=null;
  const hold=document.createElement('canvas');
  function load(path){
   if(!artwork.has(path)){const im=new Image();im.decoding='async';im.src='./assets/'+path;artwork.set(path,im);}
   return artwork.get(path);
  }
  function preload(){
   for(const file of Object.values(paths))load(file);
   for(const [name,pack] of [['chicken',window.ROOKIE_CHICKEN_PACK],['banana',window.ROOKIE_BANANA_PACK]]){
    if(pack)for(const key of ['walk','argue','idle'])if(pack[key])load(name+'-npc/'+pack[key].file);
   }
   patrol?.load();
  }
  function start(){preload();elapsed=0;live=true;finished=false;lastShot=null;previous=null;visual=patrol?.create();}
  function stop(){live=false;lastShot=null;previous=null;cast.length=0;hold.width=0;hold.height=0;visual=null;}
  function find(){return shots.find(s=>elapsed<s[2])||shots.at(-1);}
  function data(){const [id,from,to,a,b]=find();return {id,from,to,a,b,age:elapsed-from,u:clamp((elapsed-from)/(to-from))};}
  function tick(dt){elapsed=Math.min(50,elapsed+dt);if(elapsed>=49.95)finished=true;}
  function surfLevel(){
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
   return {x:track,y,zoom:Math.max(width/spanX,height/spanY)};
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
   if(s.id==='patrol')return {x:lerp(3440,4050,ease(s.u)),y:3758,angle:0,speed:93};
   if(s.id==='suspects')return {x:lerp(5560,6020,ease(s.u)),y:3744,angle:0,speed:115};
   const p=ease((s.age-.25)/4.2),curve=ease((p-.46)/.36);
   const x=lerp(1510,1920,ease(p/.69)),y=lerp(1784,1540,ease((p-.44)/.56));
   return {x,y,angle:-curve*Math.PI/2,speed:p<.99?90:0};
  }
  function cruiser(g,state){
   const pose={...state,engine:true,lightMode:'off'};
   if(visual){patrol.update(visual,pose,0);if(patrol.draw(g,visual,pose,{worldGround:true}))return;}
   window.ROOKIE_V135_WALL_KIT?.drawPilotVehicle(g,{...pose,dir:state.angle<-.5?'up':'right',kind:'patrol',length:96,width:48});
  }
  function scooter(g,x,y){
   shadow(g,x,y+6,38,5);
   for(const cx of [-30,29]){g.fillStyle='#142733';g.beginPath();g.ellipse(x+cx,y+2,9,9,0,0,tau);g.fill();g.fillStyle='#b0bbba';g.fillRect(x+cx-3,y-1,6,6);}
   g.fillStyle='#c3473b';g.beginPath();g.roundRect(x-36,y-15,65,16,5);g.fill();
   line(g,[[x-25,y-2],[x-32,y-23],[x-27,y-29]],'#debd92',3);
   g.fillStyle='#272c32';g.fillRect(x-5,y-17,27,5);g.fillStyle='#ffe09b';g.fillRect(x-36,y-12,5,5);
  }
  const chaseProgress=age=>ease((age-.7)/1.9);
  function fishing(g,x,y,s){
   const tug=ease((s.age-2.5)/.72),drag=ease((s.age-3.2)/1.45);
   const ax=x+33-20*drag,ay=y-74+133*drag;
   line(g,[[x+13,y-44],[x+34,y-69],[x+48,y-74-16*tug]],'#d8b684',2);
   const endx=lerp(x+93,ax, tug),endy=lerp(y+23,ay-30,tug);
   g.strokeStyle='#dad8bc';g.lineWidth=1;g.beginPath();g.moveTo(x+48,y-74-16*tug);
   g.quadraticCurveTo(x+77,y-28+18*drag,endx,endy);g.stroke();
   actor(g,'chicken',x,y,{dir:'right',pose:tug>0&&drag<1?'argue':null,tilt:-.12*tug});
   actor(g,'banana',ax,ay,{dir:'left',pose:tug>0&&drag<1?'argue':null,tilt:-.58*drag*(1-ease((s.age-4.65)/.7))});
   if(drag>.05&&drag<.98)line(g,[[ax+15,ay+3],[ax+48,ay+1]],'#a6977c',2);
  }
  function bird(g,x,y,i,t){
   const im=load(paths.gulls),frame=(i+Math.floor(t*7))%2;
   if(im.naturalWidth>=64)g.drawImage(im,frame*32,0,32,28,x-16,y-14,33,29);
   else line(g,[[x-8,y+3],[x-4,y],[x,y+4],[x+4,y],[x+8,y+3]],'#ece6d3',2);
  }
  function entries(){
   const s=data();cast.length=0;
   const add=(y,draw)=>cast.push({y,draw});
   if(s.id==='mist'||s.id==='reveal'){
    const drift=s.id==='mist'?ease(s.u):1+s.u*.7,x=5140+110*drift,y=4470-64*drift+2*Math.sin(elapsed*3);
    add(y,g=>{
     for(let i=0;i<3;i++)line(g,[[x-57-i*12,y+10+i*6],[x-37,y+18+i*6],[x+10,y+15+i*5]],'rgba(181,230,230,.23)',1);
     image(g,'boat',x-58,y-35,116,56);
     const stroke=Math.sin(s.age*4);
     line(g,[[x-18,y-17],[x-36+stroke*22,y+23]],'#c3a67d',3);
     actor(g,'chicken',x-21,y-4,{dir:'left',scale:.72,tilt:stroke*.20});
     actor(g,'banana',x+24,y-4,{dir:'up',scale:.70,tilt:-.13});
     line(g,[[x+20,y-30],[x+31,y-36],[x+38,y-46]],'#f5d15b',3);
    });
   }
   if(s.id==='marina')add(4015,g=>fishing(g,4687,3948,s));
   if(s.id==='patrol'||s.id==='suspects'||s.id==='arrival'){
    const state=car(s);add(state.y,g=>cruiser(g,state));
   }
   if(s.id==='patrol'){
    const x=car(s).x+90-172*ease((s.age-1.4)/4.8),y=car(s).y+56;
    add(y,g=>{scooter(g,x,y);actor(g,'chicken',x-14,y-12,{dir:'left',scale:.7,tilt:.08});actor(g,'banana',x+11,y-13,{dir:'left',scale:.71,tilt:-.08});});
   }
   if(s.id==='flock'){
    const chase=chaseProgress(s.age),x=2885+chase*235,y=1691;
    add(y,g=>{
     actor(g,'banana',x+19,y,{dir:'right',tilt:.14*chase,motion:chase*320});
     actor(g,'chicken',x-24,y+15,{dir:'right',tilt:.24*chase,motion:chase*370});
     for(let i=0;i<3;i++){g.fillStyle='#dfb970';g.fillRect(2916+i*7,1704-i*3,3,2);}
     for(let i=0;i<(s.age<.65?1:9);i++)bird(g,x-12-i*13-24*chase,y+5+i%3*8+Math.sin(s.age*8+i)*12,i,s.age);
    });
   }
   if(s.id==='suspects'){
    const peek=ease((s.age-.35)/1.2)*(1-ease((s.age-2.45)/.52));
    add(3682,g=>{
     actor(g,'chicken',5850-23*peek,3675,{tilt:-.28*peek,scale:.9,dir:'left'});
     actor(g,'banana',5877+20*peek,3672,{tilt:.24*peek,scale:.87,dir:'right'});
     image(g,'crates',5836,3659,61,41);
    });
   }
   if(s.id==='bench')add(1354,g=>{
    image(g,'bench',1103,1300,107,64);
    const glance=Math.sin(s.age*1.4)*ease(s.age/1.5)*.12;
    actor(g,'chicken',1137,1346,{scale:.76,tilt:glance,dir:'down'});
    actor(g,'banana',1174,1347,{scale:.73,tilt:-glance,dir:'down'});
   });
   return cast;
  }
  function screen(g,w,h){
   const s=data(),warm=ease((elapsed-5)/33);
   if(previous===s.id&&s.age<.45){
    g.save();g.globalAlpha=1-ease(s.age/.45);g.drawImage(hold,0,0,w,h);g.restore();
   }
   const tint=g.createLinearGradient(0,0,w*.52,h);
   tint.addColorStop(0,'rgba(34,63,89,'+lerp(.38,.13,warm)+')');
   tint.addColorStop(.64,'rgba(118,146,148,'+lerp(.13,.04,warm)+')');
   tint.addColorStop(1,'rgba(247,180,104,'+lerp(.02,.16,warm)+')');
   g.fillStyle=tint;g.fillRect(0,0,w,h);
   const mist=(s.id==='mist'||s.id==='reveal')*(.30-.19*ease(elapsed/12));
   for(let i=0;i<4&&mist;i++){
    const y=h*(.24+i*.16)+Math.sin(elapsed*.28+i)*h*.04;
    const fog=g.createLinearGradient(0,y-h*.16,0,y+h*.16);
    fog.addColorStop(0,'#aacbd800');fog.addColorStop(.5,'rgba(181,205,214,'+mist*.65+')');fog.addColorStop(1,'#aacbd800');
    g.fillStyle=fog;g.fillRect(0,y-h*.16,w,h*.32);
   }
   const vignette=g.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.2,w*.5,h*.48,Math.hypot(w,h)*.55);
   vignette.addColorStop(0,'#07122200');vignette.addColorStop(1,'#071222a8');g.fillStyle=vignette;g.fillRect(0,0,w,h);
   if(s.id==='title'){
    const amount=ease(s.age/.75)*(1-ease((s.age-6.9)/.6)),short=Math.min(w,h);
    g.save();g.globalAlpha=amount;
    const band=g.createLinearGradient(0,h*.30,0,h*.68);band.addColorStop(0,'#091c2900');band.addColorStop(.42,'#081725de');band.addColorStop(1,'#091c2900');
    g.fillStyle=band;g.fillRect(0,h*.30,w,h*.38);
    g.textAlign='center';g.fillStyle='#fff1cc';g.shadowColor='#06101c';g.shadowBlur=8;
    g.font='900 '+Math.min(short*.127,w*.18)+'px Georgia,serif';g.fillText('ROOKIE',w/2,h*.46,w*.87);
    g.fillStyle='#f2ce86';g.font='bold '+Math.max(18,Math.min(32,short*.05))+'px system-ui';g.fillText('H A R B O R   C I T Y',w/2,h*.515,w*.86);
    g.fillStyle='#e9ecdf';g.font='italic '+Math.max(15,Math.min(24,short*.046))+'px Georgia,serif';g.fillText('Every dock hides a story.',w/2,h*.57,w*.87);
    g.shadowBlur=0;
    const peek=ease((s.age-2.8)/.48)*(1-ease((s.age-5.5)/.42));
    if(peek>0){actor(g,'chicken',lerp(-50,31,peek),h-26,{scale:1.25,tilt:.29,dir:'right'});actor(g,'banana',lerp(w+54,w-30,peek),h-26,{scale:1.25,tilt:-.27,dir:'left'});}
    g.restore();
   }
   const fade=Math.max(1-ease(elapsed/1.35),ease((elapsed-49)/.98));
   if(fade>0){g.fillStyle='rgba(1,6,14,'+fade+')';g.fillRect(0,0,w,h);}
  }
  return Object.freeze({preload,start,stop,tick,camera,preparing,entries,screen,surfLevel,active:()=>live,finished:()=>finished,
   inspect:()=>({shot:data().id,elapsed,ready:[...artwork.values()].filter(im=>im.naturalWidth).length,assets:artwork.size})});
 };
})();
