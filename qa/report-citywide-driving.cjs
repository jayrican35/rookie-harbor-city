'use strict';
const fs=require('node:fs');
const path=require('node:path');
const input=process.argv[2];
if(!input)throw Error('Pass the full results.json path.');
const report=JSON.parse(fs.readFileSync(input,'utf8')).results;
const out=path.dirname(path.resolve(input));
const width=1500,height=650,scale=.11,pad=45;
const tx=x=>pad+(x-report.world.x)*scale;
const ty=y=>96+y*scale;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const num=n=>Number(n.toFixed(1));
const svg=[];
function rect(r,fill,stroke='none',opts=''){
 svg.push(`<rect x="${num(tx(r.x))}" y="${num(ty(r.y))}" width="${num(r.w*scale)}" height="${num(r.h*scale)}" fill="${fill}" stroke="${stroke}" ${opts}/>`);
}
function line(trace,color,width){
 if(trace.length<2)return;
 svg.push(`<polyline points="${trace.map(p=>num(tx(p.x))+','+num(ty(p.y))).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`);
}
function label(x,y,s,size=13,color='#e9f1ff'){
 svg.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-family="Segoe UI,Arial,sans-serif">${esc(s)}</text>`);
}
function mark(p,color,title,r=3.4){
 if(!p)return;
 svg.push(`<circle cx="${num(tx(p.x))}" cy="${num(ty(p.y))}" r="${r}" fill="${color}" stroke="#142335"><title>${esc(title)}</title></circle>`);
}

svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>Citywide driving coverage</title><rect width="100%" height="100%" fill="#102132"/>`);
const roadPassed=report.roads.filter(r=>r.passed).length;
const roadTrials=report.roads.flatMap(r=>r.trials);
const sampled=report.sidewalks.filter(r=>r.status!=='insufficient-footprint');
const pavedPassed=sampled.filter(r=>r.status==='passed').length;
label(28,35,'ROOKIE · Harbor City driving coverage',25);
label(28,60,`${roadPassed}/${report.roads.length} road rectangles complete · ${roadTrials.filter(t=>t.passed).length}/${roadTrials.length} interval directions complete · ${pavedPassed}/${sampled.length} eligible paved rectangles traversed in both directions`,14,'#bbd3e5');
rect(report.world,'#213748','#698899');
for(const district of report.districts){
 rect(district,'#283f4f','#648492','stroke-opacity=".45"');
}
for(const row of report.sidewalks)rect(row.region,row.status==='passed'?'#2b9b89':row.status==='incomplete'?'#896740':'#405769');
for(const row of report.roads)rect(row.road,row.passed?'#324c53':'#614c4b','none');
for(const row of report.roads)for(const trial of row.trials){
 const pass=trial.attempts.find(r=>r.status==='passed');
 if(pass)line(pass.trace,trial.dir>0?'#85eebb':'#48b596',1.4);
 else for(const a of trial.attempts){
  const p=a.hit?.probe||a.probe||a.end||a.start;
  mark(p,'#ff9a6a',row.road.id+' '+a.status+' '+(a.cause?.id||a.cause?.kind||'unclassified'));
 }
}
for(const turn of report.turns){
 const r=turn.result;
 if(r.status==='passed')line(r.trace,'#a6c7f7',1.1);
 else mark(r.hit?.probe||r.probe||r.end||r.start,'#ff9a6a','Junction '+turn.node+' '+r.status);
}
for(const r of report.sidewalks)if(r.status==='passed')for(const a of r.attempts)if(a.status==='passed')line(a.trace,'#55ecd8',1.5);
for(const [key,result] of Object.entries(report.scenarios))if(result.trace?.length)line(result.trace,key==='bypass'?'#d9baff':key==='bench'?'#f0e49c':'#9cbcec',key==='bypass'?3:1.4);
for(const district of report.districts)label(num(tx(district.x)+5),num(ty(district.y)+16),district.id.toUpperCase(),11,'#cedfeb');
mark({x:3977.2+32.8,y:2946},'#fff0a0','Confirmed stale bench collider repaired · 3977.2, 2940',5);
label(num(tx(4007)+8),num(ty(2946)-8),'Midtown bench repair',11,'#fff0a0');
label(28,632,'Green roads  ·  Teal pavement  ·  Blue turns  ·  Orange incomplete attempts  ·  Purple stopped-traffic bypass  ·  Gold confirmed repair',13,'#bbd3e5');
svg.push('</svg>');
fs.writeFileSync(path.join(out,'citywide-coverage.svg'),svg.join('\n'));
const totals={roads:report.roads.length,roadComplete:roadPassed,intervalDirections:roadTrials.length,intervalDirectionsComplete:roadTrials.filter(t=>t.passed).length,
 shoulderAttempts:report.roads.flatMap(r=>r.shoulder||[]).length,shouldersPassed:report.roads.flatMap(r=>r.shoulder||[]).filter(t=>t.status==='passed').length,
 pavingInventory:report.sidewalks.length,pavingEligible:sampled.length,pavingComplete:pavedPassed,
 turns:report.turns.length,turnsPassed:report.turns.filter(t=>t.result.status==='passed').length,
 incompleteRoads:report.roads.filter(r=>!r.passed).map(r=>r.road.id),scenarios:Object.fromEntries(Object.entries(report.scenarios).map(([k,r])=>[k,r.status]))};
fs.writeFileSync(path.join(out,'coverage-summary.json'),JSON.stringify(totals,null,2)+'\n');
console.log(totals);
