/* ROOKIE: Harbor City — V134: Reference-quality Precinct 9 architecture.
 * Art-directed from the owner's supplied front-elevation police precinct reference.
 * This is rendered in the ORIGINAL native 2D Canvas at the original world x/y.
 * Existing floors, walls, collision, door portals, camera, actor loop, HUD,
 * roads, missions, Academy and Zombie Outbreak remain the source of truth.
 * No parallel scene, image of the whole world, or fake building transitions.
 */
(function(){
'use strict';
if(window.ROOKIE_V134_PRECINCT||!window.HARBOR)return;
const STX=380,STY=96,FRONT={x:948,y:1124},GARAGE={x:1918,y:1256};
const TOP=377,WIDTH=1144,HEIGHT=650; // local roof face ends at STY+1027 (existing entry)
const M={facadeFrames:0,grounds:0,facadeBuilds:0,groundsBuilds:0,occluded:0};
const C={
 navy:'#17314d',navy2:'#214468',navy3:'#294f72',stone:'#cdbd9e',
 stoneDark:'#8e8e82',stoneLight:'#e4d7bd',gold:'#e6b454',warm:'#edbb6d',
 shadow:'#112539',pane:'#3a6984',olive:'#64804a'};
const px=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const visible=(v,r)=>!v||v.x<v.x+v.w+64&&v.y<v.y+v.h+64&&r.x<v.x+v.w+64&&r.y<v.y+v.h+64&&v.x<r.x+r.w+64&&v.y<r.y+r.h+64;
const seed=(a,b)=>((a*73856093)^(b*19349663))>>>0;
function warmLight(g,x,y,rx,ry,power){
 g.save();g.translate(x,y);g.scale(rx,ry);
 const glow=g.createRadialGradient(0,0,0,0,0,1);
 glow.addColorStop(0,`rgba(255,218,151,${power})`);
 glow.addColorStop(.42,`rgba(255,181,88,${power*.54})`);
 glow.addColorStop(.75,`rgba(241,143,55,${power*.15})`);
 glow.addColorStop(1,'rgba(241,143,55,0)');
 g.fillStyle=glow;g.fillRect(-1,-1,2,2);g.restore();
}
function bevel(g,x,y,w,h){
 px(g,x+9,y+11,w,h,'rgba(9,19,29,.4)');
 px(g,x,y,w,h,C.stoneDark);
 px(g,x+4,y+3,w-8,h-7,C.stoneLight);
 px(g,x+7,y+6,w-14,h-14,C.stone);
 px(g,x+7,y+h-10,w-14,6,'#908c7e');
 px(g,x+7,y+7,w-14,3,'#f3e6c9');
 if(frontageActive()&&w>=26&&h>=32){
  const shade=g.createLinearGradient(x+7,0,x+w-7,0);
  shade.addColorStop(0,'rgba(255,241,202,.19)');shade.addColorStop(.48,'rgba(255,241,202,0)');shade.addColorStop(1,'rgba(67,52,43,.23)');
  g.fillStyle=shade;g.fillRect(x+7,y+10,w-14,h-22);
  for(let yy=y+14;yy<y+h-12;yy+=7)for(let xx=x+10;xx<x+w-10;xx+=8){
   const grain=seed(xx,yy);
   if(grain%7<3)px(g,xx+grain%3,yy,1+grain%3,1,grain%2?'rgba(97,80,68,.27)':'rgba(252,234,197,.45)');
  }
 }
}
function bricks(g,x,y,w,h,dim=false){
 const main=dim?'#1b3555':'#23436c';
 px(g,x,y,w,h,main);
 const material=frontageActive()?frontageImage('precinct-navy-brick'):null;
 if(material){
  /* createPattern returns null while the texture is still decoding —
     naturalWidth is already non-zero by then, so frontageImage lets it
     through. Fall through to the vector bricks below instead of
     crashing the facade build on pattern.setTransform (Phase 3 fix,
     2026-12-10: intermittent preview boot failure, reload cleared it
     because the texture was cached by then). */
  const pattern=g.createPattern(material,'repeat');
  if(pattern){
   pattern.setTransform(new DOMMatrix().translate(x,y).scale(144/material.width,96/material.height));
   g.fillStyle=pattern;g.fillRect(x,y,w,h);
   const shade=g.createLinearGradient(x,y,x,y+h);
   shade.addColorStop(0,dim?'rgba(8,17,31,.30)':'rgba(8,17,31,.13)');
   shade.addColorStop(.22,'rgba(10,16,30,0)');
   shade.addColorStop(1,'rgba(7,15,26,.34)');
   g.fillStyle=shade;g.fillRect(x,y,w,h);
   return;
  }
 }
 for(let j=0,yy=y+3;yy<y+h-3;j++,yy+=12){
   px(g,x+2,yy,w-4,2,'rgba(4,17,40,.40)');
   const off=(j%2)*17;
   for(let xx=x+off+4;xx<x+w-5;xx+=35){
     px(g,xx,yy+3,2,7,'rgba(92,137,166,.23)');
     if((seed(xx,yy)%13)===0)px(g,xx+4,yy-2,13,3,'rgba(119,164,194,.17)');
   }
 }
}
function column(g,x,y,w,h){
 px(g,x+8,y+15,w,h,'rgba(5,18,29,.30)');
 bevel(g,x,y,w,h);
 for(let yy=y+32;yy<y+h-15;yy+=55){
   px(g,x+7,yy,w-14,3,'#8f8c7c');
   px(g,x+9,yy+4,w-18,2,'#efe2c9');
 }
 px(g,x-7,y+3,w+14,14,'#eadabd');
 px(g,x-8,y+17,w+16,5,'#8a8b7e');
 px(g,x-5,y+h-18,w+10,12,'#e3d4b7');
 px(g,x-8,y+h-7,w+16,8,'#948d7c');
}
function lamp(g,x,y,scale=1){
 g.save();g.translate(x,y);g.scale(scale,scale);
 px(g,-16,0,32,5,'rgba(9,26,39,.4)');
 px(g,-8,-57,16,57,'#18344b');
 px(g,-6,-55,4,48,'#7895a0');
 px(g,-19,-65,38,11,'#9c8051');
 px(g,-15,-83,30,22,'#e4ad5a');
 px(g,-10,-79,20,15,'#fff1b5');
 px(g,-20,-87,40,6,'#b9a16f');
 px(g,-14,-92,28,5,'#2b4054');
 px(g,-4,-98,8,8,'#e9c777');
 g.restore();
}
function windowPane(g,x,y,w,h){
 // This branch changes only the pane itself, inside the SAME cached V134
 // building sprite. Existing architectural bay coordinates, surrounding
 // masonry, stone pilasters and roof-alpha/collision stay authoritative.
 if(window.ROOKIE_V136_WINDOW_KIT_ACTIVE &&
    window.ROOKIE_V135_WALL_KIT?.drawFacadeWindow(g,x,y,w,h)){
  if(frontageActive()&&seed(x,y)%6){
   warmLight(g,x+w*.49,y+h*.55,w*.49,h*.42,.19);
   px(g,x-3,y+h-9,w+6,3,'rgba(47,25,20,.44)');
   px(g,x+4,y+h-12,w-9,1,'rgba(249,202,125,.39)');
  }
  return;
 }
 // Navy mullions, warm interior, actual pixel-scale venetian blinds and
 // stone lintels. Four depth planes; no full-screen source-image overlay.
 px(g,x+7,y+14,w,h,'rgba(4,17,24,.35)');
 bevel(g,x-6,y-7,w+12,h+15);
 px(g,x,y,w,h,'#0e263e');
 px(g,x+5,y+5,w-10,h-10,'#c89549');
 px(g,x+8,y+8,w-16,h-17,'#f2c77c');
 px(g,x+10,y+10,w-20,Math.floor(h*.31),'#5b7d89');
 px(g,x+10,y+14,w-20,Math.floor(h*.16),'#a7adb0');
 for(let yy=y+34;yy<y+h-9;yy+=13){
   px(g,x+10,yy,w-20,4,'#395169');
   px(g,x+10,yy+4,w-20,3,'#deaf67');
   px(g,x+10,yy+8,w-20,2,'#16314c');
 }
 px(g,x+w/2-4,y+5,8,h-10,'#1d344e');
 px(g,x+4,y+h/2-2,w-8,5,'#1d344e');
 px(g,x+3,y+4,5,h-8,'#9bb2b6');
 px(g,x+w-7,y+4,4,h-8,'#3c5264');
 px(g,x-9,y+h+3,w+18,9,'#e5d7bc');
 px(g,x-10,y+h+11,w+20,6,'#7d8989');
}
function finial(g,x,y){
 px(g,x-19,y-3,38,6,'#1b3c5b');px(g,x-15,y-11,30,8,'#e1c488');
 px(g,x-6,y-29,12,19,'#b98a3a');px(g,x-4,y-39,8,11,'#efdb93');
}
function crest(g,x,y,r){
 // Source-reference gold eight-point badge, wholly authored and reusable.
 g.save();g.translate(x,y);
 g.fillStyle='rgba(9,19,30,.35)';g.beginPath();
 for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,rr=i%2===0?r+5:r*.67;
  if(i===0)g.moveTo(Math.cos(a)*rr+5,Math.sin(a)*rr+7);
  else g.lineTo(Math.cos(a)*rr+5,Math.sin(a)*rr+7);}
 g.closePath();g.fill();
 function starPath(outer,inner){
  g.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2;
   const rr=(i%2===0)?outer:inner;
   if(i===0)g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);
   else g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
  g.closePath();
 }
 starPath(r,r*.68);g.fillStyle='#de9c2f';g.fill();g.lineWidth=5;g.strokeStyle='#f7dd7e';g.stroke();
 g.beginPath();g.arc(0,0,r*.62,0,Math.PI*2);g.fillStyle='#1e4466';g.fill();
 g.lineWidth=4;g.strokeStyle='#ffe1a0';g.stroke();
 g.beginPath();g.arc(0,0,r*.51,0,Math.PI*2);g.strokeStyle='#dca84c';g.lineWidth=3;g.stroke();
 g.beginPath();
 for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=(i%2===0)?r*.45:r*.19;
  if(i===0)g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);else g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
 g.closePath();g.fillStyle='#ffdc72';g.fill();g.strokeStyle='#a36925';g.lineWidth=2;g.stroke();
 g.restore();
}
function flag(g,x,y,dir=1){
 if(window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE){
  // Approved two modest flags; no oversized solid horizontal block strips.
  g.save();g.translate(x,y);g.imageSmoothingEnabled=false;
  const d=dir<0?-1:1;
  px(g,3,8,7,160,'rgba(7,22,32,.24)');
  px(g,-2,-9,6,158,'#b8c6c7');px(g,-2,-9,2,158,'#f0e9d6');
  px(g,-7,-15,16,6,'#d6bd7f');px(g,-3,-22,7,8,'#f8e6a3');
  for(let i=0;i<11;i++){
    const wave=Math.round(Math.sin(i*.61)*4),len=66+(i%3)*2;
    px(g,4+(d<0?-len:0)+wave*d,12+i*7,len,7,
       i%2?'#eee6d9':'#b82f46');
  }
  px(g,d<0?-29:4,12,33,35,'#264a76');
  for(let yy=0;yy<4;yy++)
    for(let xx=0;xx<4;xx++)
      px(g,(d<0?-26:9)+xx*7,17+yy*8,2,2,'#f8f2df');
  g.restore();return;
 }

 px(g,x+6,y+10,8,210,'rgba(6,16,25,.32)');
 px(g,x,y-12,7,228,'#d6ddce');
 px(g,x+2,y-12,3,228,'#667f8c');
 px(g,x-4,y-18,14,8,'#f8db97');
 for(let i=0;i<11;i++){
  const y1=y+13+i*8,aa=i<5?8:16;
  px(g,x+8,y1,dir*(77+((i%3)*4)),7,i%2?'#f0ebe0':'#b63442');
 }
 px(g,x+8,y+13,dir*36,44,'#244d80');
 for(let yy=0;yy<5;yy++)for(let xx=0;xx<4;xx++)
  px(g,x+12+xx*7*dir,y+19+yy*7,3,3,'#f2e7cf');
}
function blueCanopy(g){
 // Cross-section/folded roof at y=479: intentional 3D perspective.
 const x=410,y=470,w=325;
 px(g,x+8,y+27,w,72,'rgba(5,14,26,.4)');
 px(g,x-12,y+16,w+24,44,'#102a46');
 px(g,x-12,y,w+24,19,'#4f7bad');
 for(let xx=x-4;xx<x+w+4;xx+=52){
  px(g,xx,y+4,3,16,'#78a1bd');px(g,xx+4,y+8,2,8,'#24567c');
 }
 px(g,x-12,y+22,w+24,21,'#2e5e91');
 px(g,x-11,y+42,w+22,13,'#0e233c');
 px(g,x+46,y+33,w-92,33,'#1d344d');
 px(g,x+52,y+36,w-104,4,'#b99b69');
 g.textAlign='center';g.fillStyle='#f7df9f';
 g.font='900 27px Barlow Condensed, sans-serif';
 g.fillText('MAIN ENTRANCE',WIDTH/2,y+59,w-100);
 for(const xx of [x+34,x+w-37]){
  px(g,xx,y+58,17,72,'#e3d4b6');
  px(g,xx+3,y+60,4,65,'#b09d7c');
  px(g,xx-6,y+55,28,9,'#f3ddbd');
 }
 for(let xx=x+60;xx<x+w-56;xx+=28)px(g,xx,y+68,12,6,'#f8d793');
}
function doorway(g){
 const x=475,y=535,w=194,h=110;
 px(g,x-12,y-7,w+24,h+20,'#d0b996');
 px(g,x,y,w,h,'#101f31');
 // Warmly lit lobby (the same real portal underneath it).
 px(g,x+10,y+8,w-20,h-13,'#c28e43');
 px(g,x+15,y+12,w-30,h-20,'#285575');
 for(let yy=y+19;yy<y+82;yy+=18)px(g,x+15,yy,w-30,6,'rgba(248,187,103,.72)');
 px(g,x+w/2-4,y+8,8,h-13,'#aeb1aa');
 px(g,x+7,y+7,8,h-14,'#94a6b2');
 px(g,x+w-16,y+7,8,h-14,'#94a6b2');
 px(g,x+40,y+55,7,23,'#dcbf79');
 px(g,x+w-46,y+55,7,23,'#dcbf79');
 px(g,x-10,y+h, w+20,11,'#d7c5a5');
 px(g,x-21,y+h+11,w+42,9,'#a7a19a');
}
function cornice(g,y){
 px(g,0,y,WIDTH,11,'#7b7777');
 px(g,0,y+4,WIDTH,5,'#d8c6a4');
 px(g,0,y+10,WIDTH,15,'#eee0bd');
 px(g,0,y+25,WIDTH,9,'#8f9291');
 px(g,6,y+34,WIDTH-12,7,'#304c66');
 px(g,0,y+42,WIDTH,4,'#e7d8b3');
}
function renderArchitecture(){
 const cv=document.createElement('canvas');cv.width=WIDTH;cv.height=HEIGHT;
 const g=cv.getContext('2d');if(!g)return null;
 g.imageSmoothingEnabled=false;
 // Opaque façade cover eliminates the blue/grey V132 giant roof slab from
 // the frontal elevation while the true roof still exists farther north.
 px(g,0,39,WIDTH,HEIGHT-50,'#172d4a');
 bricks(g,8,105,WIDTH-16,HEIGHT-160);
 // Silhouette: raised central civic pediment, wing parapets and cupolas.
 px(g,8,31,330,67,'#173354');
 px(g,806,31,330,67,'#173354');
 px(g,0,55,WIDTH,13,'#ded0b2');
 px(g,0,68,WIDTH,7,'#77899b');
 px(g,0,76,WIDTH,5,'#f2dfbc');
 px(g,348,0,449,80,'#c8bb9e');
 px(g,353,6,439,69,'#294766');
 px(g,371,17,405,49,'#15365c');
 for(const [xx,ww]of [[0,352],[796,348]]){
  px(g,xx,92,ww,17,'#c0b299');
  px(g,xx,109,ww,14,'#8d8e88');
  px(g,xx,123,ww,13,'#e3d3b5');
 }
 for(let x=34;x<1126;x+=124){
  px(g,x,83,19,21,'#b1a48c');
  px(g,x+5,85,9,17,'#f3e1c4');
 }
 // Vertical stone pilasters at wing corners and paired central towers.
 for(const x of [8,337,779,1090])column(g,x,113,46,475);
 // Carved second-floor window courses — 3 bays per wing.
 for(const x of [86,193,258,861,951,1040]){
  windowPane(g,x,157,72,123);
  windowPane(g,x,361,72,150);
 }
 // A prominent civic second story rather than mere little roof panels.
 cornice(g,305);
 // Central entrance projection and strong contrast.
 bricks(g,388,76,358,530,true);
 px(g,376,91,13,510,'#b4a98f');px(g,743,91,13,510,'#9b9f95');
 px(g,380,97,372,14,'#e2d0af');
 px(g,383,111,365,9,'#6c8499');
 // Crest/logo and true integrated precinct sign, visibly above entrance.
 crest(g,WIDTH/2,154,52);
 px(g,412,218,321,93,'#0d2744');
 px(g,417,223,311,4,'#dfbd74');
 px(g,417,294,311,4,'#8d887b');
 g.textAlign='center';g.fillStyle='#091e33';g.font='900 55px Barlow Condensed,sans-serif';
 g.fillText('PRECINCT 9',WIDTH/2+3,279,307);
 g.fillStyle='#f7d891';g.fillText('PRECINCT 9',WIDTH/2,276,307);
 g.font='900 21px Barlow Condensed,sans-serif';
 g.fillStyle='#e9dabc';g.fillText('HARBOR CITY POLICE',WIDTH/2,300,300);
 // Central second-story illuminated atrium with visible mullions.
 for(const [x,w]of [[408,106],[520,105],[632,107]]){
  windowPane(g,x,351,w,100);
 }
 // Accent stone arches and dark iron under each window.
 for(const x of [74,181,246,849,938,1028]){
  px(g,x,133,89,12,'#e1cfae');px(g,x+5,129,79,6,'#f4e5c7');
  px(g,x,529,89,9,'#bdb59c');
 }
 // Real, scaled stars-and-stripes flags on central columns.
 flag(g,375,172,-1);flag(g,770,172,1);
 // Public ground-floor lobby and architectural entry canopy.
 px(g,392,460,358,137,'#17344e');
 // Preserve the exact original one-world entrance geometry, placing
 // assembled atlas components into THIS cached facade rather than overlaying
 // a full-window mural or building another renderer.
 const canopy=frontageActive()?frontageImage('precinct-canopy'):null;
 const entry=window.ROOKIE_V137_ENTRANCE_ACTIVE&&frontageActive()
   ?frontageImage('precinct-entry-doors'):null;
 if(entry){
   if(!canopy)blueCanopy(g);
 }else if(!(window.ROOKIE_V137_ENTRANCE_ACTIVE &&
      window.ROOKIE_V135_WALL_KIT?.drawEntranceStatic(g,WIDTH/2,!canopy))){
   blueCanopy(g);
   doorway(g);
 }
 if(frontageActive()&&!entry)for(const x of [459,658]){
  // Narrow raised-sill glazed panels flank the real glass doorway.
  px(g,x-4,546,31,66,'rgba(8,21,32,.58)');
  px(g,x,549,22,55,'#997b53');
  px(g,x+2,551,18,49,'#182f43');
  px(g,x+4,554,14,43,'#b46e31');
  for(let y=556;y<597;y+=10){
   px(g,x+4,y,14,5,'#e8a951');px(g,x+4,y+5,14,2,'#78502b');
  }
  px(g,x+10,554,2,43,'#4a413a');
  px(g,x-3,603,28,5,'#d6bb8f');
  warmLight(g,x+11,574,35,47,.25);
 }
 if(canopy){
  g.drawImage(canopy,WIDTH/2-163,450,326,78);
  g.save();g.textAlign='center';g.textBaseline='middle';
  g.font='900 21px Barlow Condensed,sans-serif';g.fillStyle='#fff1c7';
  g.lineWidth=2;g.strokeStyle='#13263c';
  g.strokeText('MAIN ENTRANCE',WIDTH/2,494,190);
  g.fillText('MAIN ENTRANCE',WIDTH/2,494,190);g.restore();
 }
 if(frontageActive()){
  for(const x of [22,344,799,1110]){
   const bulbY=486-72*.85;
   warmLight(g,x,bulbY+34,37,65,.32);
   warmLight(g,x,bulbY,25,27,.70);
  }
  // The canopy throws light below its lip, leaving the lettering and roof crisp.
  g.save();g.beginPath();g.rect(WIDTH/2-150,516,300,110);g.clip();
  warmLight(g,WIDTH/2,533,121,85,.42);
  for(const x of [447,697])warmLight(g,x,523,33,52,.47);
  g.restore();
 }
 for(const x of [22,344,799,1110])lamp(g,x,486,.85);
 // Reflected glints and deeply recessed warm-lit offices.
 for(const [x,y]of [[135,203],[253,402],[884,192],[1044,406]]){
   px(g,x,y,13,3,'rgba(247,220,148,.42)');
   px(g,x+8,y+10,5,2,'rgba(192,227,233,.52)');
 }
 // Stone ground datum and 3 shallow visual steps end at true door edge.
 px(g,0,615,WIDTH,9,'#e6d4b6');
 px(g,0,624,WIDTH,8,'#968e81');
 px(g,0,632,WIDTH,8,'#d6c5a5');
 px(g,0,640,WIDTH,10,'#887e72');
 if(entry)g.drawImage(entry,0,0,252,120,WIDTH/2-126,526,252,120);
 // x=568 local -> world x=948; y=647 local -> world y=1120.
 // Paint only: no collision rectangle or trigger created here.
 M.facadeBuilds++;
 return cv;
}
const GX=STX+1158,GY=STY+630,GW=754,GH=524;
function renderGarage(){
 const cv=document.createElement('canvas');cv.width=GW;cv.height=GH;
 const g=cv.getContext('2d');if(!g)return null;g.imageSmoothingEnabled=false;
 bricks(g,8,51,GW-16,GH-63,true);
 px(g,1,28,GW-2,15,'#d2c2a4');
 px(g,1,43,GW-2,9,'#6d818a');
 px(g,0,52,GW,8,'#f0dfbd');
 // Industrial garage at matching architectural resolution.
 for(const x of [7,239,507,706])column(g,x,84,37,393);
 for(const x of [94,334,573])windowPane(g,x,112,110,105);
 px(g,50,266,656,13,'#d8c6a7');
 px(g,50,279,656,9,'#7e8990');
 px(g,54,293,651,8,'#e8d4ad');
 // Three deep fleet bay recesses, matching reference navy + stone palette.
 for(const [x,w] of [[55,199],[283,192],[503,192]]){
   bevel(g,x-6,317,w+12,166);
   px(g,x,330,w,141,'#101f32');
   px(g,x+5,333,w-10,137,'#304f66');
   if(frontageActive()){
    for(let i=0;i<17;i++){
      const yy=336+i*7;
      px(g,x+7,yy,w-14,2,i%3===0?'#52788d':'#40637a');
      px(g,x+7,yy+4,w-14,2,'#20394d');
    }
   }else for(let i=0;i<7;i++){
     const yy=338+i*18;
     px(g,x+7,yy,w-14,5,i%2===0?'#476c7f':'#24445b');
     px(g,x+7,yy+5,w-14,3,'#10283f');
   }
   px(g,x+3,330,6,140,'#b0b6ad');
   px(g,x+w-9,330,6,140,'#9facaa');
   px(g,x+18,447,w-36,4,'#e5c57d');
 }
 // The real native garage exit at world x1918 is in CENTER BAY:
 // virtual artwork fades at exact existing garage approach and doorway.
 crest(g,GW/2,90,38);
 px(g,274,224,208,50,'#112b48');
 px(g,280,229,196,4,'#e8bd79');
 g.fillStyle='#f7dfaa';g.textAlign='center';
 g.font='900 30px Barlow Condensed,sans-serif';
 g.fillText('PRECINCT GARAGE',GW/2,255,194);
 px(g,0,482,GW,13,'#e2d0b1');
 px(g,0,495,GW,9,'#9a9890');
 px(g,0,504,GW,17,'#1c384e');
 // fleet curb safety stripes are visual and never block street traffic.
 for(let x=18;x<GW-22;x+=53){
   px(g,x,510,26,7,'#e1b35f');
 }
 for(const x of [35,GW-37])lamp(g,x,398,.8);
 if(frontageActive())for(const x of [155,379,599]){
   warmLight(g,x,365,65,77,.42);
   warmLight(g,x,324,30,26,.80);
   px(g,x-12,319,24,4,'#4a3e32');
   px(g,x-8,323,16,4,'#f6bd68');
   px(g,x-5,323,10,2,'#fff0b8');
 }
 return cv;
}
let face=null,garageFace=null;
let doorRatio=0,doorApproaches=0,doorWasNear=false,doorChanges=0;
function stepEntrance(player,dt){
 if(!window.ROOKIE_V137_ENTRANCE_ACTIVE||!player)return;
 const near=Math.abs(player.x-FRONT.x)<86 && player.y>960 && player.y<1240;
 if(near&&!doorWasNear)doorApproaches++;
 doorWasNear=near;
 // Sensor opens BEFORE Jay reaches the original 72px walkable threshold.
 // The existing simulation and collision response continue unchanged.
 const to=near?1:0,from=doorRatio;
 const speed=Math.min(.2,Math.max(0,Math.min(.05,dt))*4);
 doorRatio+=Math.sign(to-doorRatio)*Math.min(Math.abs(to-doorRatio),speed);
 if(Math.abs(from-doorRatio)>.0001)doorChanges++;
}
function entranceState(){
 return {open:doorRatio,near:doorWasNear,approaches:doorApproaches,
   updates:doorChanges,front:{x:FRONT.x,y:FRONT.y},worldSpace:true};
}
function drawEntranceLeaves(g,image,x,y){
 const slide=Math.round(47*doorRatio);
 // The leaves slide behind the fixed jambs, keeping the lit vestibule continuous.
 g.save();
 g.beginPath();g.rect(x-48,y,96,64);g.clip();
 g.drawImage(image,0,128,48,64,x-48-slide,y,48,64);
 g.drawImage(image,48,128,48,64,x+slide,y,48,64);
 g.restore();
}
function architecture(g,o){
 if(!o)return;
 const mainBox={x:STX,y:STY+TOP,w:WIDTH,h:HEIGHT};
 const garageBox={x:GX,y:GY,w:GW,h:GH};
 const mainVisible=o.section!=='garage'&&visible(o.view,mainBox);
 const garageVisible=o.section!=='main'&&visible(o.view,garageBox);
 if(!mainVisible&&!garageVisible)return;
 const alpha=Math.max(0,Math.min(.95,Number(o.alpha)||0));
 if(alpha<.025)return;
 g.save();g.globalAlpha*=alpha;g.imageSmoothingEnabled=false;
 if(mainVisible){
   if(!face)face=renderArchitecture();
   if(face){g.drawImage(face,STX,STY+TOP);M.facadeFrames++;}
   // Animated glass leaf poses drawn on the existing single Canvas with
   // the EXACT same fade as the roof; no duplicate animation tick.
   if(window.ROOKIE_V137_ENTRANCE_ACTIVE){
     const entry=frontageActive()?frontageImage('precinct-entry-doors'):null;
     if(entry)drawEntranceLeaves(g,entry,STX+WIDTH/2,STY+TOP+571);
     else window.ROOKIE_V135_WALL_KIT?.drawEntranceDoors(g,STX+WIDTH/2,
       STY+TOP+543,doorRatio);
   }
   // Phase-1 wall-kit smoke assembly: rendered in THIS existing V134 facade
   // layer and the SAME roofAlpha(), not a second precinct or render pass.
   // A single southwest 320×128 sample, outside the real lobby/garage door.
   if(!window.ROOKIE_V136_WINDOW_KIT_ACTIVE)
     window.ROOKIE_V135_WALL_KIT?.drawTest(g,{x:STX+32,y:STY+TOP+512});
 }
 if(garageVisible){
   if(!garageFace)garageFace=renderGarage();
   /* POLISH2 (Taco Batch 3 QA): at the interior cutaway alpha (.04) the legacy
      garage facade ghosted its oversized PRECINCT GARAGE title and shadow
      linework across the Motor Pool floor. Taco: stop blending the Garage
      exterior across the playable floor while inside. The exterior view
      (alpha .95) and the threshold fade (alpha >= .12) are unchanged. */
   if(garageFace&&alpha>=.1){g.drawImage(garageFace,GX,GY);M.facadeFrames++;}
 }
 g.restore();
}
function basket(g,x,y,w=120){
 px(g,x+5,y+9,w,19,'rgba(12,31,30,.26)');
 px(g,x,y,w,22,'#94745b');
 px(g,x+4,y+4,w-8,12,'#3e613f');
 px(g,x,y,w,5,'#c0ac84');
 for(let i=0;i<w-12;i+=16){
  const xx=x+8+i,yy=y-5-((i*17)%9);
  px(g,xx,yy,16,10,(i%3===0)?'#659b4a':'#437f49');
  px(g,xx+4,yy-2,5,5,(i%4===0)?'#ebc251':'#f6cc80');
  px(g,xx+10,yy+3,4,4,'#f1a057');
 }
}
function palm(g,x,y,sz=85){
 // Bright Florida palms at precisely the planted civic side, clear of
 // real entry trigger and walk route. World-distance scales naturally.
 px(g,x-19,y+8,52,9,'rgba(8,29,25,.22)');
 px(g,x-10,y-43,19,58,'#8c653c');
 for(let yy=y-40;yy<y+10;yy+=12){px(g,x-10,yy,19,4,'#c4995c');px(g,x-5,yy+3,8,3,'#73552c');}
 const roots=[[0,-1],[-1,-.45],[1,-.45],[-.72,.15],[.72,.15]];
 for(let i=0;i<roots.length;i++){
  const [dx,dy]=roots[i];
  const a=(i-2)*.66-Math.PI/2;
  for(let j=0;j<9;j++){
   const xx=x+Math.sin(a+j*.18)*sz*.12*j,yy=y-45-Math.cos(a+j*.18)*sz*.10*j;
   px(g,xx-10,yy-3,24,8,j%2?'#367642':'#68a149');
   px(g,xx-8,yy-5,16,4,'#a2c75d');
  }
 }
}
function bollard(g,x,y){
 px(g,x+6,y+4,10,7,'rgba(15,34,40,.28)');
 px(g,x-7,y-20,14,26,'#3a5263');
 px(g,x-8,y-21,16,6,'#e5d6b6');
 px(g,x-5,y-30,10,9,'#f7d988');
 px(g,x-2,y-27,4,5,'#fff2c9');
}
function plaque(g,x,y,w=257){
 px(g,x+7,y+8,w,64,'rgba(14,30,35,.31)');
 px(g,x,y,w,64,'#bdad90');
 px(g,x+6,y+5,w-12,50,'#294665');
 px(g,x+9,y+7,w-18,4,'#e4c17f');
 crest(g,x+35,y+30,21);
 g.fillStyle='#f3dfa7';g.textAlign='center';
 g.font='900 23px Barlow Condensed,sans-serif';
 g.fillText('PRECINCT 9',x+w*.60,y+29,w*.67);
 g.font='bold 12px Barlow Condensed,sans-serif';
 g.fillText('HARBOR CITY POLICE',x+w*.60,y+45,w*.67);
}
function plazaPavers(g,x,y,w,h){
  // Use the SAME existing PNG atlas loader and cached world-space V134
  // forecourt. Terrain remains underfoot, never over Jay or the entrances.
  if(window.ROOKIE_V139_GROUND_ACTIVE &&
      window.ROOKIE_V135_WALL_KIT?.fillGround?.(g,'paver_stone',x,y,w,h)){
    if(!window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE){
      px(g,x,y,w,4,'rgba(252,233,204,.83)');
      px(g,x,y+h-5,w,5,'rgba(99,107,116,.74)');
    }
    return;
  }
 // Native-world pixel-crafted civic forecourt; the formerly huge dark-blue
 // strip outside the main doorway becomes warm stone public paving.
 // Still entirely passable: this is a draw layer, NOT a collision surface.
 px(g,x+7,y+7,w,h,'rgba(6,29,37,.30)');
 px(g,x,y,w,h,'#c6bba3');
 px(g,x,y,w,5,'#e5d7b8');
 px(g,x,y+h-7,w,7,'#8f9792');
 for(let row=0,yy=y+8;yy<y+h-8;yy+=28,row++){
  px(g,x+5,yy,w-10,2,'#9f9c90');
  const shift=(row%2)*21;
  for(let xx=x+6+shift;xx<x+w-6;xx+=42){
    px(g,xx,yy+2,2,24,'rgba(99,104,98,.40)');
    if(seed(xx,yy)%7===0)px(g,xx+6,yy+7,10,3,'rgba(245,225,180,.55)');
    if(seed(xx,yy)%13===0)px(g,xx+19,yy+18,4,3,'rgba(112,115,98,.17)');
  }
 }
 // Two precisely bordered planting strips are off the 72px public walkway.
 px(g,x+10,y+h-19,246,9,'#a99d86');
 px(g,x+w-211,y+h-19,192,9,'#a99d86');
}
let grounds=null,groundAtlasWasReady=false;
function makeGround(){
 const cv=document.createElement('canvas');cv.width=1710;cv.height=647;
 const g=cv.getContext('2d');if(!g)return null;
 g.imageSmoothingEnabled=false;g.translate(-310,-1108);
 if(window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE){
   // The owner requested an entirely clear paved plaza. Keep the civic
   // marker, but no inherited lamps, posts, flower boxes, palms or shrubs.
   // V133 owns the continuous floor; this cache contributes no paving.
   plaque(g,488,1554,287);
   M.groundsBuilds++;return cv;
 }
 // Replace the under-designed dark asphalt band south of the main public
 // entrance. The original lobby remains at x=948,y=1124 and its passage is
 // exactly the same. Do not paint on the public parking/road to the east.
 plazaPavers(g,387,1127,931,169);
 basket(g,426,1256,210);
 basket(g,1108,1256,173);
 // Original central promenade and visitor parking remain real geography.
 // Public facing stone plaza between the physical station entry and road.
 // In 133, frontage tiles/roads already exist: this is fine detail atop them.
 for(const [x,y,w]of [[379,1320,360],[1060,1292,330]]){
  // Flower borders on each side; NOT across the central x948 path.
  basket(g,x,y,w);
 }
 const plantedBorders=window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE?
   [[462,1623,140],[646,1623,145],[1092,1623,170],[1340,1623,194]]:
   [[425,1480,131],[652,1540,97],[1085,1498,114],[1134,1625,176]];
 for(const [x,y,w]of plantedBorders)
  basket(g,x,y,w);
 // Matching original-reference palms and city bench/vantage boundaries.
 palm(g,422,1301,72);palm(g,1300,1340,77);
 plaque(g,488,1554,287);
 // Actual pavement edges retain original visual road alignment.
 for(const [x,y]of [[853,1288],[1036,1288],[853,1633],[1036,1633]])bollard(g,x,y);
 // Inviting central walk illuminated without obstructing the original portal.
 for(const [x,y]of [[820,1455],[1075,1455],[580,1619],[1250,1619]])lamp(g,x,y,1);
 // Secondary civic flags on the real pedestrian plaza, all presentation.
 // Retain two restrained facade-mounted flags; remove duplicate plaza poles.
 if(!window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE){
  flag(g,510,1411,1);flag(g,1306,1411,-1);
 }
 // Border to emphasize existing sidewalk to the road.
 for(let x=483;x<1415;x+=81){
  px(g,x,1659,63,3,'rgba(242,214,165,.35)');
 }
 // Keep the actual road crossing, crossing geometry and yellow dashes fully
 // untouched. Flowers and palms are static scenery, not colliders.
 M.groundsBuilds++;
 return cv;
}
function ground(g,o){
 if(window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE){
   if(window.ROOKIE_PERSPECTIVE_PILOT_ACTIVE&&visible(o?.view,{x:387,y:1124,w:1923,h:724})){
    // Reuse existing prop feet for restrained contact shadows; no height
    // transform, collider change or second actor/animation system.
    g.save();g.fillStyle='rgba(7,22,30,.18)';
    for(const p of communityLayout)if(/^(tree|lamp|monument)/.test(p.sprite)){
     g.beginPath();g.ellipse(p.x+5,p.y+2,p.w*.34,Math.max(3,p.w*.07),0,0,Math.PI*2);g.fill();
    }g.restore();
   }
   if(o?.zoom<.23)window.ROOKIE_V135_WALL_KIT?.drawCommunitySprite?.(g,'sign',948,1575);
   return;
 }
 if(!o||o.zoom<.23||!visible(o.view,{x:310,y:1108,w:1710,h:647}))return;
 const phase5Ready=!!(window.ROOKIE_V139_GROUND_ACTIVE &&
    window.ROOKIE_V135_WALL_KIT?.stats?.().groundAtlas);
 if(!grounds||phase5Ready!==groundAtlasWasReady){
   grounds=makeGround();groundAtlasWasReady=phase5Ready;
 }
 if(!grounds)return;
 g.save();g.imageSmoothingEnabled=false;g.drawImage(grounds,310,1108);g.restore();
 M.grounds++;
}
let forecourtArt=null,forecourtGroundReady=false;
const finishedFrontage={x:387,y:1127,w:1242,h:594};
const seat={sprite:'east-seating-planter',x:1444,y:1510,w:162,h:71,
 foot:{x:1370,y:1477,w:148,h:33}};
const landingProps=[
 ...[796,1100].map(x=>({sprite:'landing-planter',x,y:1197,w:107,h:44,foot:{x:x-49,y:1173,w:98,h:24}})),
 ...[862,1034].map(x=>({sprite:'landing-rail',x,y:1196,w:10,h:84,foot:{x:x-4,y:1145,w:8,h:51}})),
 {sprite:'palm',x:520,y:1275,w:106,h:145,foot:{x:509,y:1261,w:22,h:14}},
 {sprite:'palm',x:1180,y:1275,w:106,h:145,foot:{x:1169,y:1261,w:22,h:14}},
 ...[854,1042].map(x=>({sprite:'lamp',x,y:1683,w:30,h:117,foot:{x:x-6,y:1671,w:12,h:12}})),
 ...[800,1090].map(x=>({sprite:'precinct-pennant',x:x+16,y:1341,w:26,h:96}))
];
const flowerWalls=[
 {x:700,y:1275,w:190,h:60},
 {x:1355,y:1275,w:187,h:59},
 {x:1435,y:1403,w:171,h:54},
 {x:2205,y:1408,w:172,h:54},
 {x:624,y:1644,w:240,h:76}
].map(p=>({...p,sprite:'precinct-garden-bed',foot:{x:p.x-p.w/2+5,y:p.y-23,w:p.w-10,h:23}}));
const eastGarden=[seat,
 {sprite:'tree_round',x:1686,y:1357,w:72,h:123,foot:{x:1668,y:1342,w:36,h:15}},
 {sprite:'pot_square',x:1686,y:1393,w:45,h:52,foot:{x:1669,y:1380,w:34,h:13}},
 {sprite:'tree_flowering',x:1246,y:1465,w:68,h:118,foot:{x:1231,y:1453,w:30,h:12}},
 {sprite:'planter_small',x:1514,y:1588,w:63,h:48,foot:{x:1487,y:1575,w:54,h:13}},
 {sprite:'hedge',x:1274,y:1620,w:95,h:32,foot:{x:1233,y:1608,w:82,h:12}}
];
const gardenFeet=Object.freeze([...eastGarden,...landingProps,...flowerWalls].filter(p=>p.foot).map(p=>Object.freeze(p.foot)));
const frontageActive=()=>window.ROOKIE_MAIN_CITY_ACTIVE&&window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE;
const frontageFiles=new Map([
 ['precinct-navy-brick','community-walk/precinct-navy-brick.png'],
 ['precinct-garden-bed','community-walk/precinct-garden-bed.png'],
 ['precinct-canopy','community-walk/precinct-canopy.png'],
 ['precinct-entry-doors','community-walk/precinct-entry-doors.png'],
 ['landing-planter','community-walk/landing-planter.png'],
 ['east-seating-planter','community-walk/east-seating-planter.png'],
 ['palm','exterior/palm.webp']
]);
const frontageImages=new Map();
function frontageImage(key){
 if(!frontageImages.has(key)){
  const image=new Image();image.decoding='async';
  if(key==='precinct-canopy'||key==='precinct-navy-brick'||key==='precinct-entry-doors')image.onload=()=>{
   face=null;if(key==='precinct-navy-brick')garageFace=null;
  };
  image.src='./assets/'+frontageFiles.get(key);frontageImages.set(key,image);
 }
 const image=frontageImages.get(key);
 return image.naturalWidth?image:null;
}

function frontagePaving(g){
 const tile=(id,x,y,w,h,fallback)=>{
  if(!window.ROOKIE_V135_WALL_KIT?.fillGround?.(g,id,x,y,w,h))px(g,x,y,w,h,fallback);
 };
 function framed(x,y,w,h,material){
  px(g,x,y,w,h,'#8e8175');
  tile(material,x+2,y+2,w-4,h-4,'#baaa92');
  px(g,x+2,y+2,w-4,2,'#eed9b7');
  px(g,x+2,y+h-4,w-4,2,'#9a8776');
 }
 // Restore the sheltered east shoulder after the station's legacy apron.
 plazaPavers(g,1318,1127,220,169);
 plazaPavers(g,1538,1264,91,32);
 framed(861,1127,174,583,'paver_stone_var');
 framed(844,1127,208,25,'paver_stone');
 // Half-lap limestone treads and capped stringers finish the original approach.
 px(g,840,1150,216,47,'#817361');
 for(let i=0;i<5;i++){
  const y=1151+i*9,x=849-i*2,w=198+i*4;
  tile('paver_stone_var',x,y,w,9,'#b5a38a');
  px(g,x,y,w,1,'#f5dfb9');px(g,x,y+6,w,3,'#817361');
  for(let joint=x+27+(i%2)*17;joint<x+w-11;joint+=38)px(g,joint,y+2,1,4,'#988670');
 }
 for(const x of [840,1044]){
  tile('paver_stone',x,1133,12,64,'#bdab90');
  px(g,x,1133,12,2,'#efdbb5');px(g,x+10,1135,2,61,'#857560');
 }
 for(const x of [842,1042]){
  px(g,x,1207,14,7,'#686354');
  for(let i=2;i<13;i+=3)px(g,x+i,1208,1,5,'#b0a087');
 }
 warmLight(g,948,1143,110,34,.3);
 for(const x of [869,1023]){
  px(g,x,1151,4,526,'#998676');
  px(g,x+4,1151,2,526,'#e9cfaa');
 }
 for(const y of [1208,1314,1628]){
  tile('paver_brick',884,y,126,13,'#aa8e79');
  px(g,887,y+2,120,1,'#e9cfaa');
 }
 for(const x of [881,987]){
  px(g,x,1696,28,11,'#ba9353');
  px(g,x+1,1697,26,9,'#e0b66d');
  for(let i=0;i<6;i++)for(let j=0;j<2;j++)px(g,x+3+i*4,1699+j*4,2,2,'#9b783f');
 }
 // Planted edges around the lawn grow inwards from the existing curb.
 for(const [x,y,w,h] of [[491,1385,253,35],[491,1601,252,39],[492,1443,32,133],[728,1443,29,129]]){
  framed(x,y,w,h,'grass_var');
  for(let dx=8;dx<w-5;dx+=9)for(let dy=8;dy<h-5;dy+=8){
    const n=seed(x+dx,y+dy),c=['#41663f','#557943','#6b8746','#335f38'][n%4];
    px(g,x+dx,y+dy,7,4,c);
    if(n%4===0){px(g,x+dx+1,y+dy-2,3,3,'#c56b78');px(g,x+dx+2,y+dy-2,1,1,'#f7b29e');}
  }
 }
 // Flattened, walkable brass and navy police seal set into the stone.
 g.save();g.translate(948,1466);g.scale(1,.79);
 for(const [radius,color] of [[68,'#72665b'],[65,'#f1d098'],[61,'#263b55'],[44,'#d0a666'],[41,'#38556d']]){
  g.fillStyle=color;g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.fill();
 }
 g.strokeStyle='#ad8556';g.lineWidth=1;
 g.beginPath();g.arc(0,0,63,0,Math.PI*2);g.stroke();
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const angle=(i-2)*.15,x=side*Math.cos(angle)*49,y=Math.sin(angle)*49;
   g.save();g.translate(x,y);g.rotate(side*angle);
   g.fillStyle=i%2?'#b99360':'#e2be7d';g.beginPath();g.ellipse(0,0,3,1.4,.72*side,0,Math.PI*2);g.fill();g.restore();
  }
 }
 crest(g,0,1,23);
 g.fillStyle='#f3dfb8';g.textAlign='center';g.font='800 14px Barlow Condensed,sans-serif';
 g.fillText('HARBOR CITY',0,-43,84);g.fillText('POLICE',0,54,56);
 g.restore();
 framed(1197,1380,372,254,'paver_brick_var');
 framed(1214,1397,338,220,'paver_stone_var');
 for(const y of [1410,1596]){
  tile('paver_brick',1248,y,270,10,'#9a8377');
  for(let x=1258;x<1514;x+=37)px(g,x,y+2,10,3,'#dcc39e');
 }
 framed(1244,1440,279,98,'paver_stone');
 // Warm brick panel caps the terrace, with a straight walkway leading back to the plaza.
 framed(1216,1387,333,31,'paver_brick');
 for(let x=1227;x<1540;x+=23)px(g,x,1410,14,2,'#b59a7d');
 for(const [x,y,w,h] of [[1217,1417,65,70],[1474,1542,74,68],[1217,1570,109,46]]){
  framed(x,y,w,h,'grass_var');
  for(let xx=x+8;xx<x+w-8;xx+=10){
   const yy=y+h-11-(seed(xx,y)%10);
   px(g,xx,yy,5,3,(xx%3)?'#b25871':'#d5a555');
   px(g,xx+1,yy-2,2,2,'#e9aa96');
  }
 }
 // Long, flush terracotta edge meets the existing avenue sidewalk.
 tile('paver_brick',1172,1668,459,12,'#a98d7e');
 px(g,1172,1668,459,2,'#dac4a6');
 // Cool ambient shade feathers into the avenue and leaves the approach lit.
 g.save();
 const shade=g.createLinearGradient(0,1127,0,1686);
 shade.addColorStop(0,'rgba(20,38,63,.26)');
 shade.addColorStop(.34,'rgba(31,45,67,.18)');
 shade.addColorStop(.78,'rgba(31,45,67,.16)');
 shade.addColorStop(1,'rgba(31,45,67,0)');
 g.fillStyle=shade;g.fillRect(387,1127,1244,559);
 g.restore();
 // Underfoot pools use the same ground anchors as the depth-sorted lanterns.
 for(const [x,y,rx,ry,strength] of [[948,1150,124,93,.69],[800,1340,89,66,.56],[1090,1340,89,66,.56],
   [820,1600,65,43,.36],[1178,1590,86,59,.46]])warmLight(g,x,y,rx,ry,strength);
 for(const p of flowerWalls)for(const dx of [-p.w*.28,p.w*.28])warmLight(g,p.x+dx,p.y+7,p.w*.24,27,.37);
}

let crossingLight;
function promenadeLight(g,view){
 const bounds={x:462,y:1607,w:980,h:375};
 if(!visible(view,bounds))return;
 if(!crossingLight){
  crossingLight=Object.assign(document.createElement('canvas'),{width:bounds.w,height:bounds.h});
  const light=crossingLight.getContext('2d');
  light.translate(-bounds.x,-bounds.y);
  for(const x of [854,1042])warmLight(light,x,1683,88,68,.52);
  // The south lamps wash back toward the street from their own pavement.
  for(const x of [558,1338])warmLight(light,x,1924,80,57,.49);
 }
 g.drawImage(crossingLight,bounds.x,bounds.y);
}

function forecourt(g,o){
 // Station grounds render a shaded street apron AFTER the global ground
 // pass. Draw ONLY this underfoot civic paving after drawStation(), before
 // the existing depth-sorted actors. This prevents the original blank navy
 // entrance apron from obscuring the new architecture's pedestrian plaza.
 const approved=frontageActive();
 const bounds=approved?finishedFrontage:{x:387,y:1127,w:931,h:169};
 if(!o||o.zoom<.23)return;
 if(!visible(o.view,bounds)){
  if(approved)promenadeLight(g,o.view);
  return;
 }
 const phase5Ready=!!(window.ROOKIE_V139_GROUND_ACTIVE &&
    window.ROOKIE_V135_WALL_KIT?.stats?.().groundAtlas);
 if(!forecourtArt||forecourtGroundReady!==phase5Ready){
   forecourtGroundReady=phase5Ready;
  const cv=document.createElement('canvas');cv.width=bounds.w;cv.height=bounds.h;
  const art=cv.getContext('2d');if(!art)return;
  art.imageSmoothingEnabled=false;
  art.translate(-387,-1127);
  plazaPavers(art,387,1127,931,169);
  if(approved)frontagePaving(art);
  else if(!window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE){
    basket(art,426,1256,210);
    basket(art,1108,1256,173);
  }
  forecourtArt=cv;
 }
 g.save();g.imageSmoothingEnabled=false;
 g.drawImage(forecourtArt,bounds.x,bounds.y);
 if(approved)promenadeLight(g,o.view);
 if(window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE)
  window.ROOKIE_V135_WALL_KIT?.drawCommunitySprite?.(g,'sign',948,1575);
 g.restore();
}
// Owner-supplied furniture lives beside, never across, the x860..1035 walk.
// Coordinates are sprite feet in the same world/depth queue as Jay.
const communityLayout=Object.freeze([
 // Benches sit on the horizontal paved frontage, as in the reference;
 // there is no bench in the street-side sidewalk below the lawn.
 {sprite:'bench',x:650,y:1340,w:78,h:53},
 {sprite:'bench_small',x:1240,y:1340,w:75,h:38},
 {sprite:'lamp',x:800,y:1340,w:30,h:117},
 {sprite:'lamp',x:1090,y:1340,w:30,h:117},
 {sprite:'pot',x:830,y:1225,w:46,h:49},
 {sprite:'pot_square',x:1068,y:1225,w:45,h:52},
 {sprite:'tree',x:520,y:1275,w:89,h:121},
 {sprite:'planter',x:700,y:1275,w:188,h:52},
 {sprite:'tree_round',x:1180,y:1275,w:72,h:123},
 {sprite:'planter',x:1355,y:1275,w:188,h:52},
 // Planted west edge of the lawn: canopy, flowering shrub and inset bed.
 {sprite:'tree',x:432,y:1435,w:89,h:121},
 {sprite:'planter_small',x:432,y:1530,w:63,h:48},
 {sprite:'shrub_flowering',x:432,y:1580,w:50,h:39},
 {sprite:'shrub',x:432,y:1635,w:34,h:32},
 // The narrow planted divider immediately west of the main entrance walk.
 {sprite:'tree_round',x:818,y:1435,w:72,h:123},
 {sprite:'pot_square',x:818,y:1510,w:45,h:52},
 {sprite:'shrub',x:818,y:1560,w:34,h:32},
 {sprite:'planter_small',x:818,y:1635,w:63,h:48},
 {sprite:'lamp_short',x:820,y:1600,w:28,h:73},
 // Matching garden on the other side of the walk, outside the garage route.
 {sprite:'tree_flowering',x:1116,y:1435,w:68,h:118},
 {sprite:'hedge_corner',x:1120,y:1520,w:62,h:69},
 {sprite:'shrub',x:1094,y:1560,w:34,h:32},
 {sprite:'planter_corner',x:1116,y:1640,w:66,h:70},
 {sprite:'lamp',x:1178,y:1590,w:30,h:117},
 // Monument and low planting belong within the central grass square.
 {sprite:'monument',x:624,y:1570,w:230,h:110},
 {sprite:'hedge',x:556,y:1644,w:95,h:32},
 {sprite:'flower_patch',x:700,y:1644,w:62,h:34},
 {sprite:'flower_patch',x:700,y:1420,w:62,h:34},
 {sprite:'sign',x:948,y:1575,w:138,h:37,underfoot:true},
 {sprite:'tree_round',x:524,y:1440,w:72,h:123},
 // Small boundary posts echo the reference without crossing the main walk.
 {sprite:'bollard',x:460,y:1345,w:21,h:46},
 {sprite:'bollard',x:740,y:1345,w:21,h:46},
 {sprite:'bollard',x:830,y:1360,w:21,h:46},
 {sprite:'bollard',x:1130,y:1345,w:21,h:46},
 {sprite:'bollard',x:1320,y:1345,w:21,h:46},
 {sprite:'bollard',x:432,y:1705,w:21,h:46},
 {sprite:'bollard',x:818,y:1705,w:21,h:46},
 {sprite:'bollard',x:1085,y:1705,w:21,h:46}
].map(Object.freeze));
const decoratedCommunity=Object.freeze([
 ...communityLayout.filter(p=>!(p.y===1275&&[520,700,1180,1355].includes(p.x))&&p.y!==1644),
 ...eastGarden,...landingProps,...flowerWalls
]);
function communityProps(view){
 window.ROOKIE_V135_WALL_KIT?.prepareCommunityAssets?.();
 if(!window.ROOKIE_V140_APPROVED_CAMPUS_ACTIVE||!window.ROOKIE_V135_WALL_KIT?.stats?.().communityAtlas)return [];
 const props=frontageActive()?decoratedCommunity:communityLayout;
 return props.filter(p=>!p.underfoot&&visible(view,{x:p.x-p.w/2,y:p.y-p.h,w:p.w,h:p.h}));
}
let communityBulb;
function drawCommunityProp(g,p){
 if(frontageActive()&&(p.sprite==='lamp'||p.sprite==='lamp_short')){
  if(!communityBulb){
   communityBulb=Object.assign(document.createElement('canvas'),{width:72,height:72});
   warmLight(communityBulb.getContext('2d'),36,36,35,34,.57);
  }
  const radius=p.sprite==='lamp_short'?25:36;
  const bulbY=p.y-p.h*(p.sprite==='lamp_short'?.77:.81);
  g.drawImage(communityBulb,p.x-radius,bulbY-radius,radius*2,radius*2);
 }
 if(p.sprite==='landing-rail'){
  px(g,p.x-4,p.y-51,8,51,'rgba(33,34,40,.22)');
  for(const y of [p.y-51,p.y-25,p.y-2]){
   px(g,p.x-4,y,8,3,'#816d52');
   px(g,p.x-2,y-24,5,25,'#715a40');px(g,p.x-1,y-22,2,23,'#cca574');
  }
  px(g,p.x-3,p.y-75,7,52,'#48382f');
  px(g,p.x-2,p.y-75,4,50,'#b5864d');px(g,p.x-1,p.y-74,2,46,'#f2cf91');
  px(g,p.x-3,p.y-23,7,3,'#cda16a');
  return;
 }
 if(p.sprite==='precinct-pennant'){
  const y=p.y-89;
  px(g,p.x-24,y,40,3,'#c4a56e');
  px(g,p.x-10,y+3,23,52,'#172b45');
  px(g,p.x-9,y+4,21,46,'#224970');
  px(g,p.x-10,y+52,23,3,'#d4aa63');
  g.fillStyle='#f5e2b6';g.textAlign='center';g.font='800 11px Barlow Condensed,sans-serif';
  g.fillText('P9',p.x+1,y+18);crest(g,p.x+1,y+34,7);
  return;
 }
 if(!frontageFiles.has(p.sprite))return window.ROOKIE_V135_WALL_KIT?.drawCommunitySprite(g,p.sprite,p.x,p.y);
 const image=frontageImage(p.sprite);
 if(!image){
  if(p.sprite==='palm')return window.ROOKIE_V135_WALL_KIT?.drawCommunitySprite(g,'tree',p.x,p.y);
  basket(g,p.x-p.w/2,p.y-32,p.w);
  return;
 }
 g.save();g.imageSmoothingEnabled=false;
 g.fillStyle='rgba(42,42,42,.18)';g.beginPath();g.ellipse(p.x+3,p.y,p.w*.47,7,0,0,Math.PI*2);g.fill();
 g.drawImage(image,p.x-p.w/2,p.y-p.h,p.w,p.h);g.restore();
}
window.ROOKIE_V134_PRECINCT=Object.freeze({
 communityLayout,communityProps,drawCommunityProp,
 frontageSolids:()=>frontageActive()?gardenFeet:[],
 stepEntrance,entranceState,
 invalidateFacade:()=>{
   // Recreate approved V134 canvases once after the EXISTING atlas loader
   // finishes. Never add a scene or draw loop.
   face=null;garageFace=null;
 },
 version:'v134-reference-architectural-reconstruction',
 architecture,ground,forecourt,
 layout:Object.freeze({facade:{x:STX,y:STY+TOP,w:WIDTH,h:HEIGHT},
  garageFacade:{x:GX,y:GY,w:GW,h:GH},
  entrance:FRONT,garage:GARAGE,roadPreserved:true}),
 stats:()=>({...M,facadeReady:!!face,garageReady:!!garageFace,groundsReady:!!grounds}),
 scope:'Architectural and civic grounds art only; original 1:1 connected world, existing roof fade and no gameplay changes'
});
})();
