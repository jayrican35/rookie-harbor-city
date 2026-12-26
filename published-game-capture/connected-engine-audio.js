/* Original cyclic PCM for the connected vehicle mix. Voice lifetimes and gain
 * stay with the existing city audio bus. No external samples or new context. */
(function(){
'use strict';
if(!window.ROOKIE_MAIN_CITY_ACTIVE)return;
const TAU=Math.PI*2;
const frequencies=Object.freeze({low:104,high:248,roar:176,coast:108});
const families=Object.freeze({v8:[.48,.31,.24,.10],v6:[.60,.19,.27,.13],diesel:[.39,.40,.19,.20]});
function render(context,seconds,sample){
 const count=Math.round(seconds*context.sampleRate);
 const buffer=context.createBuffer(1,count,context.sampleRate);
 const pcm=buffer.getChannelData(0);
 for(let i=0;i<count;i++)pcm[i]=sample(i/count,i,count);
 return buffer;
}
function motor(context,family,part){
 const [body,exhaust,upper,grit]=families[family]||families.v8;
 const cycles=frequencies[part]/2;
 return render(context,.5,u=>{
  const ring=TAU*u,t=ring*cycles;
  const fire=Math.sin(t+.24*Math.sin(ring*4));
  const pulse=Math.sin(t*2-.42)*exhaust+Math.sin(t*3+.36)*upper;
  const raspy=(Math.sin(t*4.0+.32)*.64+Math.sin(t*6.0)*.36)*grit;
  const uneven=.82+.13*Math.sin(ring*4)+.05*Math.sin(ring*11);
  if(part==='low')return uneven*(body*fire+pulse*.75+raspy*.35)*.67;
  if(part==='high')return uneven*(body*fire*.63+pulse+raspy)*.46;
  if(part==='coast')return (.55+.29*Math.cos(ring*8))*(fire*.57+raspy*.8)*.46;
  return uneven*(.31*fire+pulse*.72+raspy*1.5)*.50;
 });
}
function noise(context,kind){
 const seconds=.65,n=Math.round(seconds*context.sampleRate),buffer=context.createBuffer(1,n,context.sampleRate);
 const pcm=buffer.getChannelData(0);let filtered=0,darker=0;
 const loose=kind==='loose',wind=kind==='wind',cutoff=loose ? .17 : wind ? .058 : .089;
 for(let pass=0;pass<3;pass++){
  let seed=wind?631013:loose?24431:7741;
  for(let i=0;i<n;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const grain=seed/2147483648-1;
   filtered+=(grain-filtered)*cutoff;darker+=(filtered-darker)*.021;
   if(pass===2)pcm[i]=(filtered*(wind ? .78 : .55)+darker*.29+
    grain*(loose ? .18 : .035))*(loose ? .77+.23*Math.sin(TAU*19*i/n) : 1);
  }
 }
 return buffer;
}
function siren(context,mode){
 const wail=mode==='wail';
 const duration=wail?3.6:.50,center=wail?1080:1160,sweep=wail?408:470;
 return render(context,duration,u=>{
  const t=u*duration;
  // Integral of a periodic frequency sweep. End phase and instantaneous
  // frequency match the start, so the tone never clicks at the loop seam.
  const phase=TAU*center*t+sweep*duration*(1-Math.cos(TAU*u));
  return (.56*Math.sin(phase)+.18*Math.sin(phase*3)+.075*Math.sin(phase*5))*(.37+.052*Math.sin(TAU*u));
 });
}
function shift(context){
 return render(context,.135,(v,i,n)=>{
  const t=i/context.sampleRate;
  const env=Math.min(1,i/85)*(1-v)**2.7;
  return env*(.29*Math.sin(TAU*(104*t-155*t*t))+.09*Math.sin(TAU*420*t)*Math.cos(TAU*23*t));
 });
}
function get(context,id){
 if(id.startsWith('motor-')){
  const [,family,part]=id.split('-');
  return frequencies[part]?motor(context,family,part):null;
 }
 if(id.startsWith('rolling-'))return noise(context,id.slice(8));
 if(id==='siren-wail'||id==='siren-yelp')return siren(context,id.slice(6));
 if(id==='transmission-shift')return shift(context);
 return null;
}
window.ROOKIE_ENGINE_AUDIO=Object.freeze({frequencies,get});
})();
