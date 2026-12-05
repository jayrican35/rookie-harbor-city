'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('published-game-capture/cruiser-visuals.js','utf8');
const imported=process.argv.includes('--import'),legacy=process.argv.includes('--legacy'),count=legacy?16:32,step=Math.PI*2/count;
const root='published-game-capture/assets/police-driving/'+(legacy?'turning':imported?'interceptor-true':'interceptor');
const manifest=JSON.parse(fs.readFileSync(root+'/manifest.json','utf8'));
assert(!/requestAnimationFrame|setInterval|setTimeout|localStorage|Math\.random/.test(source),'Visual adapter owns no clock, saves or randomness');
assert.equal(manifest.directionCount,count);
assert.equal(manifest.frames.length,count);
const atlas=fs.readFileSync(root+'/'+manifest.atlas);
assert.equal(require('node:crypto').createHash('sha256').update(atlas).digest('hex'),manifest.atlasSha256);
manifest.frames.forEach((f,i)=>{
 assert.equal(f.angleDegrees,i*360/count);assert.deepEqual(f.anchor,manifest.anchor);
 const lenses=[...Object.values(f.lighting),...f.brakeLights||[]];
 for(const lens of lenses)if(lens)assert(lens.polygon.length>=3&&lens.polygon.every(([x,y])=>x>=0&&y>=0&&x<=manifest.cellSize[0]&&y<=manifest.cellSize[1]));
});
assert.equal(new Set(manifest.frames.map(f=>f.rect.join(','))).size,count);
if(!legacy){
 assert.deepEqual(manifest.anchor,imported?[96,82]:[72,88]);
 if(imported)assert.deepEqual([0,8,16,24].map(i=>manifest.frames[i].sourceIndex),[3,27,19,11]);
 assert(manifest.frames.every(f=>f.lighting.red&&f.lighting.blue));
 const span=lamp=>Math.max(...lamp.polygon.map(p=>p[1]))-Math.min(...lamp.polygon.map(p=>p[1]));
 assert(manifest.frames[8].brakeLights.every(lamp=>span(lamp)<=1),'Only the top strip of the rear lens is visible from the front');
 assert.equal(manifest.frames[24].brakeLights.length,2,'Rear view has two visible tail lamps');
}
let fetches=0;const window={};
class FakeImage{set src(v){this.naturalWidth=atlas.readUInt32BE(16);this.naturalHeight=atlas.readUInt32BE(20);this.complete=true;queueMicrotask(()=>this.onload());}}
vm.runInNewContext(source,{window,Image:FakeImage,fetch:async()=>{fetches++;return {ok:true,json:async()=>manifest};},Math,Number,Promise,Object,Error});
const V=window.ROOKIE_CRUISER_VISUAL;
const calls=[];const g=new Proxy({drawImage(...args){calls.push(args);}}, {get:(o,k)=>o[k]||(()=>{})});
const pose=(angle,lightMode='off',speed=0)=>Object.freeze({x:120.25,y:80.75,angle,speed,lightMode});
(async()=>{
 const p=V.load();assert.equal(V.load(),p);await p;assert.equal(fetches,1);
 for(let i=0;i<count;i++){
  const v=V.create(),car=pose(i*step);V.update(v,car,1/60);calls.length=0;
  assert(V.draw(g,v,car,{candidate:true}));const s=V.inspect(v);
  assert.equal(s.index,i);assert.equal(calls.length,1,'One opaque body draw, no silhouette crossfade');
  assert.deepEqual(Array.from(calls[0].slice(1,5)),manifest.frames[i].rect);
  assert.deepEqual(Array.from(s.lastDraw.anchor),[car.x,car.y]);
  assert.deepEqual(Array.from(s.lastDraw.shadow.center),[car.x+2,car.y+4]);
  assert.deepEqual(Array.from(s.lastDraw.shadow.radii),[49,25]);
  assert.equal(s.lastDraw.activeLight,'off');assert.equal(car.angle,i*step);
 }
 // A very small boundary wobble must not alternate between adjacent images.
 const v=V.create();V.update(v,pose(0),.05);
 for(let i=0;i<200;i++)V.update(v,pose(step/2+(i%2?.25:-.25)*Math.PI/180),1/60);
 assert.equal(V.inspect(v).index,0);
 for(let i=0;i<30;i++)V.update(v,pose(step/2+1.75*Math.PI/180),1/60);assert.equal(V.inspect(v).index,1);
 for(let i=0;i<200;i++)V.update(v,pose(step/2+(i%2?.25:-.25)*Math.PI/180),1/60);
 assert.equal(V.inspect(v).index,1,'Tolerance is stable on both sides of the boundary');
 for(const sign of [1,-1]){
  const s=V.create(),seen=new Set();let previous=null,previousAngle=null;
  for(let i=0;i<900;i++){
   const car=pose(sign*i*Math.PI/180,'off',-60);V.update(s,car,1/60);V.draw(g,s,car,{candidate:true});
   const t=V.inspect(s);seen.add(t.index);if(previous!==null)assert([0,1,count-1].includes((t.index-previous+count)%count),'Seam selects only adjacent poses');
   const displayed=t.index*step+t.lastDraw.residual;
   if(previousAngle!==null)assert(Math.abs(V.wrap(displayed-previousAngle))<(legacy?.20:.115),'Bounded pose changes including wrap');
   assert(Math.abs(t.lastDraw.residual)<=Math.min(.125,step*.34)+1e-9);previous=t.index;previousAngle=displayed;
  }assert.equal(seen.size,count,'CW, CCW and reverse motion visit all poses');
 }
 const lit=V.create(),colors=new Set();
 for(let i=0;i<80;i++){const car=pose(0,'alternating');V.update(lit,car,.02);V.draw(g,lit,car,{candidate:true});colors.add(V.inspect(lit).lastDraw.activeLight);}
 assert(colors.has('red')&&colors.has('blue'));
 for(const mode of ['off','red','blue'])for(let i=0;i<40;i++){const car=pose(0,mode);V.update(lit,car,.02);V.draw(g,lit,car,{candidate:true});assert.equal(V.inspect(lit).lastDraw.activeLight,mode);}
 const fx=V.create();
 for(let i=0;i<120;i++)V.update(fx,{...pose(0,'off',180),x:i*3},1/60);
 assert.equal(V.inspect(fx).effectCount,0,'A clean straight cruise leaves no marks');
 for(let i=120;i<240;i++)V.update(fx,{...pose(0,'off',180),x:i*3,y:80+(i-120)*.7,driveVelocityX:180,driveVelocityY:42,lateralSpeed:42},1/60);
 assert(V.inspect(fx).effectCount>0&&V.inspect(fx).effectCount<=72);
 const brake=V.create();
 for(let i=0;i<14;i++)V.update(brake,{...pose(0,'off',185-i*3),x:i*2.8},1/60,{brake:true});
 assert(V.inspect(brake).brake>.7&&V.inspect(brake).pitch<-.5,'Measured deceleration activates dive and lamp feedback');
 for(let i=0;i<240;i++)V.update(fx,pose(0),1/60);assert.equal(V.inspect(fx).effectCount,0,'Cosmetic effects expire and stay bounded');
 assert.equal(V.draw(g,V.create(),pose(0),{legacy:true,candidate:true}),false,'Reversible legacy branch remains available');
 const bad=JSON.parse(JSON.stringify(manifest));bad.frames[0].rect[2]=100;const other={};vm.runInNewContext(source,{window:other,Image:FakeImage,fetch:async()=>({ok:true,json:async()=>bad}),Math,Number,Promise,Object,Error});assert.equal(await other.ROOKIE_CRUISER_VISUAL.load(),false);assert.equal(other.ROOKIE_CRUISER_VISUAL.status().status,'fallback','A malformed atlas falls back instead of slicing the car incorrectly');
 console.log('PASS '+count+' distinct poses, constant anchors/shadows, no body crossfade, jitter tolerance, CW/CCW/wrap/reverse, four light states, bounded cosmetics and unchanged frozen vehicles');
})().catch(e=>{console.error(e);process.exitCode=1});
