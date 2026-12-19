import {gameState as g} from '../core/gameState.js';
import {bank,RATE,renderSound} from './bank.js';
export const prefs={master:54,combat:82,world:47,ui:56,density:'normal'};
const cache=new Map(),loading=new Set(),active=new Set(),last=new Map();
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const gains={},levels={click:.30,open:.38,close:.36,save:.38,deny:.28,target:.28,slash:.46,ember:.42,frost:.44,bow:.48,impact:.62,grass:.32,stone:.30,wood:.30,sand:.34,stream:.36,cinder:.26,bird:.24,drop:.30,leaves:.20,forge:.36,warning:.66,level:.72,start:.64,defeat:.48};
let ctx,master,space,wet,sequence=0;
function loadAsset(key){
 if(!ctx||loading.has(key)||typeof fetch!=='function'||typeof ctx.decodeAudioData!=='function')return;
 loading.add(key);
 fetch('./assets/sfx/'+key+'.ogg')
  .then(r=>r.ok?r.arrayBuffer():null)
  .then(ab=>ab&&ctx?ctx.decodeAudioData(ab):null)
  .then(decoded=>{if(decoded)cache.set(key,decoded)})
  .catch(()=>{/* Keep procedural fallback if asset fails to decode. */});
}
function buffer(key){
 if(cache.has(key))return cache.get(key);
 loadAsset(key);
 const samples=renderSound(key),b=ctx.createBuffer(1,samples.length,RATE);
 b.copyToChannel(samples,0);cache.set(key,b);return b;
}
function preload(){
 const names=Object.keys(bank);
 const useAssets=typeof fetch==='function'&&typeof ctx?.decodeAudioData==='function';
 function next(){
  if(!names.length)return;
  const batch=useAssets?6:1;
  for(let i=0;i<batch&&names.length;i++){
   const key=names.shift();
   if(useAssets)loadAsset(key);
   else if(!cache.has(key))buffer(key);
  }
  schedule();
 }
 function schedule(){
  if(window.requestIdleCallback)window.requestIdleCallback(next,{timeout:260});
  else setTimeout(next,45);
 }
 schedule();
}
export function mix(){
 if(!ctx)return;
 const silent=!g.sound||document.hidden;
 const now=ctx.currentTime;
 master.gain.setTargetAtTime(silent?0:prefs.master/100,now,.012);
 if(silent)for(const voice of active)release(voice,now);
 for(const key in gains)gains[key].gain.setTargetAtTime(prefs[key]/100,now,.022);
}
export function enableSound(){
 if(!g.sound||!window.AudioContext)return;
 try{
  if(!ctx){
   ctx=new AudioContext({latencyHint:'interactive'});
   master=ctx.createGain();
   const limiter=ctx.createDynamicsCompressor();
   limiter.threshold.value=-8;limiter.knee.value=8;limiter.ratio.value=10;
   limiter.attack.value=.0025;limiter.release.value=.14;
   master.connect(limiter).connect(ctx.destination);
   space=ctx.createConvolver();wet=ctx.createGain();wet.gain.value=.13;
   const sr=ctx.sampleRate,irLen=Math.max(1,Math.floor(.95*sr)),preDelay=Math.floor(.012*sr);
   const ir=ctx.createBuffer(2,irLen,sr);
   for(let j=0;j<2;j++){
    const a=ir.getChannelData(j);
    let lp=0;
    for(let i=0;i<a.length;i++){
     if(i<preDelay){a[i]=0;continue}
     const t=(i-preDelay)/Math.max(1,a.length-preDelay);
     const raw=(2*Math.random()-1)*((1-t)**3.2);
     const damp=.18+.62*t;
     lp=lp+damp*(raw-lp);
     a[i]=lp;
    }
   }
   space.buffer=ir;space.connect(wet).connect(master);
   for(const key of ['combat','world','ui']){
    const bus=gains[key]=ctx.createGain();
    if(key==='combat'&&typeof ctx.createBiquadFilter==='function'){
     const low=ctx.createBiquadFilter();
     low.type='lowshelf';low.frequency.value=115;low.gain.value=2.5;
     const high=ctx.createBiquadFilter();
     high.type='highshelf';high.frequency.value=4800;high.gain.value=1.8;
     bus.connect(low).connect(high).connect(master);
     high.connect(space);
    }else{
     bus.connect(master);
     if(key!=='ui')bus.connect(space);
    }
   }
   mix();preload();
  }
  if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
 }catch{ /* Continue with visual feedback if the device refuses audio. */ }
}
// Four slots for alerts and rewards, plus up to four short release tails.
const priority = new Set(['warning','hurt','perfect','reward','level','revive','quest']);
const tails = new Set();
function release(v,now){
 active.delete(v);
 tails.add(v);
 v.level.gain.cancelScheduledValues(now);
 v.level.gain.setTargetAtTime(0,now,.009);
 v.source.stop(now+.046);
}
function spatial(v,now,initial){
 const at=v.at;
 let gain=v.volume,pan=0;
 if(at&&g.P){
  const dx=at.x-g.P.x,dz=at.z-g.P.z,d=Math.hypot(dx,dz);
  const right=dx*Math.cos(g.yaw)-dz*Math.sin(g.yaw);
  pan=clamp(right/(4+.65*d),-.86,.86);
  gain*=clamp((18-d)/5,0,1)/(1+.029*d*d);
 }
 v.score=v.rank+gain;
 if(initial){
  v.level.gain.value=gain;
  v.stereo.pan.value=pan;
 }else{
  v.level.gain.setTargetAtTime(gain,now,.045);
  v.stereo.pan.setTargetAtTime(pan,now,.038);
 }
}
let nextUpdate=0;
export function updateListener(){
 if(!ctx||ctx.currentTime<nextUpdate)return;
 nextUpdate=ctx.currentTime+.08;
 for(const v of active)if(v.at)spatial(v,ctx.currentTime,false);
}
export function cue(key,at,amp=1,delay=0){
 if(!g.sound||!ctx||document.hidden||!bank[key]||!prefs.master)return;
 const bus=bank[key].bus,now=ctx.currentTime;
 if(!prefs[bus]||active.size+tails.size>=28)return;
 if(now-(last.get(key)??-1)<(key==='warning'?.13:.036))return;
 const rank=priority.has(key)?6:bus==='world'?0:bus==='combat'?3:2;
 if(at&&g.P&&Math.hypot(at.x-g.P.x,at.z-g.P.z)>=18)return;
 const source=ctx.createBufferSource(),level=ctx.createGain(),stereo=ctx.createStereoPanner();
 const microGain=bus==='world'?(.92+.16*Math.abs(Math.sin(++sequence*1.618))):1;
 const voice={source,level,stereo,rank,at,volume:amp*microGain*(levels[key]??.67)};
 spatial(voice,now,true);
 if(active.size>=(rank===6?24:20)){
  let weakest;
  for(const v of active)if(!weakest||v.score<weakest.score)weakest=v;
  if(voice.score<=weakest.score+.045)return;
  release(weakest,now);
 }
 last.set(key,now);
 source.buffer=buffer(key);
 if(bus!=='ui'&&!['warning','perfect','revive','replay'].includes(key)){
  const spread=bus==='world'?.065:.042;
  source.playbackRate.value=1+spread*Math.sin(++sequence*2.39996);
 }
 source.connect(level).connect(stereo).connect(gains[bus]);
 active.add(voice);
 source.onended=()=>{
  active.delete(voice);tails.delete(voice);
  source.disconnect();level.disconnect();stereo.disconnect();
 };
 source.start(ctx.currentTime+delay);
}
export function setSound(on){
 g.sound=on;
 try{localStorage.setItem('hinaria.v10.sound',JSON.stringify(on))}catch{}
 for(const el of document.querySelectorAll('[data-mute]')){
  el.textContent=on?'Som ligado':'Som desligado';
  el.setAttribute('aria-pressed',String(on));
 }
 document.getElementById('sound').checked=on;
 if(on)enableSound();
 mix();
 if(on)cue('perfect',null,.62);
}
export function initAudio(){
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
 const settings=read('hinaria.v10.mix');
 for(const k of Object.keys(prefs)){
  const v=settings?.[k];
  if(k==='density'){if(['low','normal','high'].includes(v))prefs[k]=v}
  else if(Number.isFinite(v))prefs[k]=clamp(v,0,100);
  const input=document.getElementById('mix-'+k);
  input.value=prefs[k];
  function label(){if(k!=='density')input.nextElementSibling.textContent=input.value+'%'}
  label();
  input.oninput=()=>{
   prefs[k]=k==='density'?input.value:Number(input.value);label();mix();
   try{localStorage.setItem('hinaria.v10.mix',JSON.stringify(prefs))}catch{}
  };
  if(k!=='density')input.onchange=()=>cue(({combat:'kn2',world:'wood',ui:'save',master:'open'})[k]);
 }
 g.sound=(read('hinaria.v10.sound')??read('hinaria.v9.sound')??true)===true;
 const sound=document.getElementById('sound');
 sound.checked=g.sound;sound.onchange=()=>setSound(sound.checked);
 for(const el of document.querySelectorAll('[data-mute]')){
  el.onclick=()=>setSound(!g.sound);
  el.textContent=g.sound?'Som ligado':'Som desligado';
  el.setAttribute('aria-pressed',String(g.sound));
 }
 for(const k of ['keydown','pointerdown','pointerup','click'])addEventListener(k,enableSound,{capture:true,passive:true});
 addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='m'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){
   e.preventDefault();setSound(!g.sound);
   if(g.started&&!g.optionsOpen){document.getElementById('verdict').textContent=g.sound?'Som ligado':'Som desligado';g.hintUntil=g.t+1.2}
  }
 },true);
 document.addEventListener('visibilitychange',mix);
 document.getElementById('mixer').addEventListener('toggle',e=>{
  if(e.target.open)e.target.scrollIntoView({block:'nearest'});
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||b.hasAttribute('data-mute')||b.closest('#hot,#audition')||b.id==='qact')return;
  const id=b.id;
  cue(['play','gallery','help','qbtn','preview'].includes(id)?'open':['closeModels','done'].includes(id)?'close':
   ['go','resume'].includes(id)?'start':id==='saveNow'?'save':'click');
 },true);
}
let lastRoom=false;
export function getAudioGraph(){return {ctx,master}}
export function room(cave){
 if(!wet||lastRoom===cave)return;
 wet.gain.setTargetAtTime(cave?.39:.13,ctx.currentTime,.38);
 lastRoom=cave;
}
// Pentatonic D-major scale matching Hinaria's anime RPG chimes.
const PENTA=[587.33,659.25,739.99,880.0,987.77,1174.66,1318.51,1479.98,1760.0,1975.53,2349.32,2637.02];
let lastPickupTime=0;
export function pickupTone(step=0,kind='gold'){
 if(!g.sound||!ctx||document.hidden||!prefs.master||!prefs.ui||typeof ctx.createOscillator!=='function')return;
 const now=ctx.currentTime;
 if(now-lastPickupTime<.026)return;
 lastPickupTime=now;
 const idx=clamp(step,0,PENTA.length-1);
 const base=PENTA[idx]*(kind==='xp'?1.122:kind==='mana'?0.89:1);
 const osc=ctx.createOscillator(),over=ctx.createOscillator(),env=ctx.createGain();
 osc.type='triangle';over.type='sine';
 osc.frequency.setValueAtTime(base,now);
 osc.frequency.exponentialRampToValueAtTime(base*1.015,now+.08);
 over.frequency.setValueAtTime(base*2,now);
 env.gain.setValueAtTime(.0001,now);
 env.gain.linearRampToValueAtTime(kind==='gold'?.16:.12,now+.005);
 env.gain.exponentialRampToValueAtTime(.0001,now+.17);
 osc.connect(env);over.connect(env);env.connect(gains.ui);
 osc.start(now);over.start(now);
 osc.stop(now+.18);over.stop(now+.18);
 osc.onended=()=>{osc.disconnect();over.disconnect();env.disconnect()};
}
export function rankTone(rankIndex=1){
 if(!g.sound||!ctx||document.hidden||!prefs.master||!prefs.ui||typeof ctx.createOscillator!=='function')return;
 const now=ctx.currentTime;
 const start=clamp(rankIndex,0,6);
 [0,2,4].forEach((off,i)=>{
  const f=PENTA[clamp(start+off,0,PENTA.length-1)];
  const osc=ctx.createOscillator(),env=ctx.createGain();
  osc.type=i===2?'triangle':'sine';
  const t=now+i*.042;
  osc.frequency.setValueAtTime(f,t);
  env.gain.setValueAtTime(.0001,t);
  env.gain.linearRampToValueAtTime(.14,t+.006);
  env.gain.exponentialRampToValueAtTime(.0001,t+.28);
  osc.connect(env).connect(gains.ui);
  osc.start(t);osc.stop(t+.3);
  osc.onended=()=>{osc.disconnect();env.disconnect()};
 });
}
export function gachaCharge(tier=1){
 if(!g.sound||!ctx||document.hidden||!prefs.master||!prefs.ui||typeof ctx.createOscillator!=='function')return;
 const now=ctx.currentTime;
 const osc=ctx.createOscillator(),env=ctx.createGain();
 osc.type='sine';
 const f0=293.66*(1+tier*.12), f1=f0*(2+tier*.35);
 osc.frequency.setValueAtTime(f0,now);
 osc.frequency.exponentialRampToValueAtTime(f1,now+.38);
 env.gain.setValueAtTime(.0001,now);
 env.gain.linearRampToValueAtTime(.18,now+.32);
 env.gain.exponentialRampToValueAtTime(.0001,now+.42);
 osc.connect(env).connect(gains.ui);
 osc.start(now);osc.stop(now+.43);
 osc.onended=()=>{osc.disconnect();env.disconnect()};
}
