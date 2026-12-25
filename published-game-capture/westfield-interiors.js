/* Westfield home layouts, cutaway artwork and cached indoor lighting. */
(function(){
  'use strict';
  if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;

  // Plan coordinates are scaled once to the existing building footprint.
  // Each plan sets its own partitions, floor finishes, furniture and lights.
  const veranda={
    zones:[['woven',8,74,69,56],['tile',111,9,73,58]],
    walls:[[7,64,52,6],[109,8,6,31]],
    items:[['bed',15,22,53,35],['sink',121,19,56,24],['fridge',161,45,17,23],
      ['sofa',15,89,50,26],['coffee',27,119,33,17],['case',129,67,48,19],['palm',164,116,18,24]],
    spots:[[85,38],[128,107]], lamps:[[142,80,61],[35,106,52]],windows:[35,142]
  };
  const lodge={
    zones:[['tile',8,9,68,58],['brick',8,69,60,67],['woven',116,74,68,62]],
    walls:[[7,66,43,6],[116,8,6,32]],
    items:[['range',13,20,49,25],['fridge',54,42,17,24],['bed',130,23,48,35],
      ['dining',12,88,54,35],['sofa',131,83,46,26],['coffee',142,115,35,17],['palm',166,60,16,20]],
    spots:[[92,37],[113,108]],lamps:[[35,92,62],[153,103,59]],windows:[54,151]
  };
  const villa={
    zones:[['mosaic',8,9,63,51],['mosaic',121,72,63,62],['brick',8,67,65,69]],
    walls:[[7,60,44,6],[71,7,6,26],[113,66,71,5]],
    items:[['bath',13,20,46,20],['vanity',14,44,25,14],['toilet',48,43,16,15],
      ['bed',127,21,49,35],['sofa',14,83,48,26],['coffee',24,114,34,16],
      ['sink',135,77,43,22],['fridge',163,111,17,25]],
    spots:[[96,39],[130,113]],lamps:[[40,95,59],[150,91,59]],windows:[49,145]
  };
  const gallery={
    zones:[['herringbone',8,9,73,69],['tile',121,8,63,48],['woven',114,65,70,66]],
    walls:[[7,75,42,5],[120,8,6,21]],
    items:[['bed',15,20,57,36],['case',15,54,48,18],['range',136,18,42,24],
      ['dining',129,60,49,32],['sofa',15,100,48,27],['palm',159,108,19,29]],
    spots:[[94,37],[117,106]],lamps:[[36,105,64],[144,69,61]],windows:[48,146]
  };
  const bungalow={
    zones:[['tile',7,8,69,52],['woven',114,70,69,65]],
    walls:[[115,8,5,24],[124,62,60,5]],
    items:[['sink',13,19,49,23],['fridge',13,47,18,23],['bed',130,21,46,37],
      ['dining',17,88,44,30],['sofa',129,77,47,25],['coffee',139,110,31,16],['palm',165,117,15,23]],
    spots:[[91,36],[112,103]],lamps:[[154,97,62],[33,91,51]],windows:[45,153]
  };
  const garden={
    zones:[['tile',121,8,63,53],['mosaic',8,81,64,53],['woven',119,78,65,56]],
    walls:[[7,64,47,5],[7,80,38,5],[119,8,6,25]],
    items:[['bed',14,19,49,37],['sink',130,18,48,23],['fridge',161,46,18,25],
      ['vanity',14,87,22,17],['toilet',15,111,16,17],['sofa',133,80,43,25],
      ['coffee',138,112,31,17],['palm',160,120,17,21]],
    spots:[[86,37],[117,108]],lamps:[[33,91,53],[151,101,59]],windows:[42,147]
  };
  const duplexA={
    width:102,zones:[['tile',64,8,30,57],['woven',8,79,33,50]],
    walls:[[7,61,24,5]],
    items:[['bed',12,22,34,32],['range',72,20,22,28],['fridge',76,53,16,20],
      ['sofa',11,84,24,25],['coffee',14,114,23,14],['palm',75,112,18,24]],
    spots:[[55,45],[59,84]],lamps:[[25,104,53],[83,38,46]],windows:[31,78]
  };
  const duplexB={
    width:102,zones:[['mosaic',8,8,31,55],['tile',66,74,28,62]],
    walls:[[7,61,23,5],[71,72,24,4]],
    items:[['vanity',10,22,22,19],['toilet',11,46,17,15],['bed',62,22,32,33],
      ['case',13,80,22,19],['sink',71,85,23,22],['palm',77,115,16,22],['sofa',12,108,24,21]],
    spots:[[47,41],[48,90]],lamps:[[24,100,54],[77,45,43]],windows:[28,76]
  };

  // [walls, trim, shade, highlight, floor, seams, textile]
  const finishes=[
    ['#729486','#eadaba','#3d6059','#f8edd2','#bc936b','#836448','#335e5a'],
    ['#9b6850','#dabc8c','#653c33','#f7dfa9','#936746','#583b2d','#693c31'],
    ['#769098','#dfccaf','#3e606c','#f2e2c8','#cb9b77','#9b6b50','#345c72'],
    ['#984f69','#efc9a0','#633751','#ffdfb2','#a87863','#774e41','#743852'],
    ['#778451','#e6cd9b','#4b613e','#f7dfac','#b3915c','#7d623f','#4c6037'],
    ['#68837e','#e2cbb1','#3a5d57','#fae7ca','#c49d76','#8b674a','#3f665c'],
    ['#647887','#ddc59f','#3b5169','#f5deb2','#9f795d','#654a3c','#3e5171'],
    ['#a27666','#efd5af','#714b43','#ffe6c2','#c59579','#94674e','#705149']
  ];
  const plans=[veranda,lodge,villa,gallery,bungalow,garden,duplexA,duplexB];
  const names=['Mint Veranda','Terracotta Lodge','Courtyard Villa','Coral Gallery','Gold Bungalow','Garden Villa','Slate Duplex A','Slate Duplex B'];
  const kinds=['bed','sofa','dining','sink','range','vanity','toilet','bath','case','palm','coffee','fridge'];
  const images=Object.fromEntries(kinds.map(kind=>{
    const image=new Image();
    image.decoding='async';image.src='./assets/westfield-interiors/'+kind+'.webp';
    return [kind,image];
  }));
  const oldImages={};
  for(const type of ['bed','sofa','coffee','dining']){
    const image=new Image();image.decoding='async';
    image.src='./assets/world-furniture-v1/'+type+'.png';oldImages[type]=image;
  }
  const pixel=(g,color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  const hash=(x,y)=>(Math.imul(x+89,73856093)^Math.imul(y+76,19349663))>>>0;

  function build(h,index){
    const total=Math.round(h.w*.86),left=Math.round(h.x-total/2);
    const y=h.y-Math.round(h.h*.77),height=h.y-y,duplex=index===6;
    const offsets=duplex?[-50,50]:[index===0?-8:index===4?6:0];
    return offsets.map((offset,unit)=>{
      const plan=plans[index+unit],name=names[index+unit];
      const w=duplex?(unit?total-Math.floor(total/2):Math.floor(total/2)):total;
      const x=left+(duplex&&unit?Math.floor(total/2):0),sx=w/(plan.width||192),sy=height/144;
      const floor={x,y,w,h:height},door={x:h.x+offset,y:h.y,w:duplex?36:42};
      const right=x+w,end=h.y,gap=door.w/2;
      const scale=([a,b,c,d])=>({x:x+Math.round(a*sx),y:y+Math.round(b*sy),w:Math.round(c*sx),h:Math.round(d*sy)});
      const walls=[
        scale([0,0,plan.width||192,9]),{x,y,w:7,h:height},{x:right-7,y,w:7,h:height},
        {x,y:end-7,w:door.x-gap-x,h:7},{x:door.x+gap,y:end-7,w:right-door.x-gap,h:7},
        ...plan.walls.map(scale)
      ];
      const fixtures=plan.items.map(([type,...box])=>({...scale(box),type}));
      const furniture=fixtures.map(({x,y,w,h,type})=>{
        const tall=type==='palm'||type==='fridge'||type==='case';
        return {type,solid:true,x:x+(tall?3:1),y:y+(tall?Math.floor(h*.42):3),w:w-(tall?6:2),h:h-(tall?Math.floor(h*.42)+1:4)};
      });
      return {home:true,map:'westfield-home-'+(index+1)+(duplex?'-'+(unit?'b':'a'):''),
        label:name,floor,door,walls,furniture,fixtures,roof:1,plan,sx,sy,finish:finishes[index+unit],paint,
        walkChecks:plan.spots.map(([a,b])=>[x+Math.round(a*sx),y+Math.round(b*sy)])};
    });
  }

  function material(g,type,x,y,w,h,finish){
    const [,trim,,rim,base,seam,fabric]=finish;
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
    if(type==='wood'||type==='herringbone'){
      pixel(g,base,x,y,w,h);
      for(let py=y;py<y+h;py+=6){
        const stagger=(py*11)%31;
        for(let px=x-30+stagger;px<x+w;px+=31){
          const n=hash(px,py);
          pixel(g,n%3===0?'#eac29b28':'#41292123',px,py,30,5);
          pixel(g,seam,px,py+5,31,1);
          pixel(g,seam,px,py,1,5);
          pixel(g,n%2?'#ead3ad46':'#ead3ad26',px+5,py+1,10+n%10,1);
          if(n%4===0)pixel(g,'#4d372a35',px+9,py+3,8,1);
        }
      }
      if(type==='herringbone'){
        g.strokeStyle='#d5ad7a45';g.lineWidth=1;g.beginPath();
        for(let px=x-20;px<x+w;px+=11)for(let py=y;py<y+h;py+=11){
          g.moveTo(px,py);g.lineTo(px+5,py+5);g.lineTo(px+10,py);
        }
        g.stroke();
      }
    }else if(type==='woven'){
      pixel(g,'#543e334a',x+2,y+2,w,h);
      pixel(g,fabric,x+3,y+3,w-6,h-6);
      g.strokeStyle=rim;g.globalAlpha=.7;g.strokeRect(x+6.5,y+6.5,w-13,h-13);
      g.globalAlpha=.42;
      for(let py=y+9;py<y+h-7;py+=5)for(let px=x+9;px<x+w-7;px+=7){
        pixel(g,trim,px+((py%2)*2),py,2,1);
      }
    }else{
      const colors=type==='mosaic'?['#7a9a9d','#bfa985','#479293','#dbc7ab']:
        type==='brick'?['#aa7963','#b3876e','#bd967b','#a77963']:['#ccc2a6','#a5ada4','#ded1b2','#b4b19c'];
      pixel(g,type==='brick'?'#90735c':'#828c81',x,y,w,h);
      const step=type==='brick'?6:9,width=type==='brick'?13:9;
      for(let py=y,row=0;py<y+h;py+=step,row++)for(let px=x-(row%2)*(type==='brick'?6:0),col=0;px<x+w;px+=width,col++){
        const n=hash(px,py);
        pixel(g,colors[type==='brick'?n%4:(row+col)%4],px+1,py+1,width-1,step-1);
        if(type==='mosaic')pixel(g,'#e1d8ab',px+4,py+4,2,2);
        if(type==='brick'&&n%2)pixel(g,'#f5c8a554',px+2,py+2,6,1);
      }
    }
    g.restore();
  }
  function wallArt(g,b,room){
    const {floor:f,finish:[coat,trim,shade,rim]}=room;
    const x=b.x-f.x,y=b.y-f.y;
    pixel(g,'rgba(20,14,12,.29)',x+2,y+3,b.w,b.h+3);
    pixel(g,shade,x,y,b.w,b.h);
    pixel(g,coat,x+1,y+1,b.w-2,Math.max(2,b.h-3));
    pixel(g,trim,x,y,b.w,2);
    pixel(g,rim,x+1,y,b.w-2,1);
  }
  function windows(g,room,night){
    const {plan,sx,floor:f,finish:[coat,trim,shade,rim]}=room;
    pixel(g,shade,7,2,f.w-14,17);
    pixel(g,coat,7,3,f.w-14,13);
    pixel(g,trim,7,2,f.w-14,2);pixel(g,'#42362f',7,17,f.w-14,2);
    for(const wx of plan.windows){
      const x=Math.round(wx*sx);
      pixel(g,trim,x-10,3,20,14);
      pixel(g,night?'#384d71':'#95c2ce',x-8,5,16,9);
      pixel(g,night?'#637b9e':'#d1edf0',x-7,6,14,2);
      pixel(g,shade,x-1,5,2,9);pixel(g,shade,x-8,9,16,1);
      pixel(g,rim,x-11,15,22,2);
    }
    const x=Math.round(f.w/2)-6;
    pixel(g,'#5f4140',x,5,12,9);pixel(g,trim,x+1,6,10,7);
    pixel(g,'#385d60',x+3,7,6,4);pixel(g,'#c99868',x+7,7,2,2);
  }
  function renderFixture(g,item,room){
    const {type,w,h}=item,x=item.x-room.floor.x,y=item.y-room.floor.y;
    const im=images[type]?.naturalWidth?images[type]:oldImages[type];
    g.fillStyle='rgba(23,17,16,.22)';g.beginPath();
    g.ellipse(x+w*.53,y+h-2,Math.max(2,w*.46),Math.max(2,h*.13),0,0,Math.PI*2);g.fill();
    if(im?.naturalWidth)g.drawImage(im,x,y,w,h);
    else{
      pixel(g,'#4c3a36',x,y,w,h);
      pixel(g,room.finish[1],x+1,y+1,w-2,h*.57);
      pixel(g,room.finish[2],x+1,y+h*.6,w-2,h*.32);
    }
  }
  function windowLight(g,room,phase){
    if(phase==='night')return;
    const evening=phase==='dusk'||phase==='evening';
    for(const wx of room.plan.windows){
      const x=Math.round(wx*room.sx),depth=54+wx%12;
      const light=g.createLinearGradient(x,16,x+19,depth+17);
      light.addColorStop(0,evening?'rgba(255,193,121,.31)':'rgba(255,235,183,.34)');
      light.addColorStop(1,'rgba(255,221,166,0)');
      for(const side of [-1,1]){
        const offset=side*4;
        g.beginPath();g.moveTo(x+offset-4,16);g.lineTo(x+offset+3,16);
        g.lineTo(x+offset+29,depth+17);g.lineTo(x+offset+12,depth+17);g.closePath();
        g.fillStyle=light;g.fill();
      }
    }
  }
  function lampLight(g,room,phase){
    const f=room.floor,night=phase==='night',dusk=phase==='dusk'||phase==='evening';
    if(night||dusk)pixel(g,night?'rgba(23,30,65,.37)':'rgba(60,42,57,.13)',0,0,f.w,f.h);
    for(const [lx,ly,radius] of room.plan.lamps){
      const left=lx*room.sx<f.w/2,mount=left?6:f.w-7;
      const x=mount+(left?13:-13),y=Math.round(ly*room.sy);
      const glow=g.createRadialGradient(x,y,2,x,y,radius);
      glow.addColorStop(0,night?'rgba(255,201,111,.66)':dusk?'rgba(255,202,109,.49)':'rgba(255,218,140,.25)');
      glow.addColorStop(.56,night?'rgba(249,155,77,.29)':'rgba(250,169,90,.13)');
      glow.addColorStop(1,'rgba(255,164,73,0)');
      pixel(g,glow,x-radius,y-radius,radius*2,radius*2);
      pixel(g,'#514039',mount-3,y-7,6,8);
      pixel(g,'#bd8a59',mount-3,y-8,6,3);
      pixel(g,night||dusk?'#ffe6ad':'#e2ce9d',mount-2,y-5,4,4);
      pixel(g,'#8a6147',mount-2,y-1,4,2);
    }
  }
  function makeRoom(room,phase){
    const c=document.createElement('canvas'),f=room.floor;
    c.width=f.w;c.height=f.h+4;
    const g=c.getContext('2d');
    g.imageSmoothingEnabled=false;
    material(g,'wood',0,0,f.w,f.h,room.finish);
    for(const [type,x,y,w,h] of room.plan.zones){
      material(g,type,Math.round(x*room.sx),Math.round(y*room.sy),Math.round(w*room.sx),Math.round(h*room.sy),room.finish);
    }
    const dx=room.door.x-f.x;
    material(g,'woven',dx-13,f.h-25,26,24,room.finish);
    windowLight(g,room,phase);
    for(const wall of room.walls)wallArt(g,wall,room);
    windows(g,room,phase==='night');
    for(const fixture of room.fixtures)renderFixture(g,fixture,room);
    lampLight(g,room,phase);
    pixel(g,'#644c39',dx-room.door.w/2,f.h-4,room.door.w,3);
    pixel(g,'#c8a779',dx-room.door.w/2+2,f.h-4,room.door.w-4,1);
    return c;
  }
  function paint(g,room,phase){
    const light=phase==='night'?'night':phase==='dusk'||phase==='evening'?'dusk':'day';
    const ready=Object.values(images).map(im=>im.naturalWidth?'1':'0').join('');
    if(!room.cache||room.cacheReady!==ready){
      room.cache={};room.cacheReady=ready;
    }
    room.cache[light]??=makeRoom(room,light);
    g.drawImage(room.cache[light],room.floor.x,room.floor.y);
  }
  window.ROOKIE_WESTFIELD_INTERIORS=Object.freeze({build});
})();
