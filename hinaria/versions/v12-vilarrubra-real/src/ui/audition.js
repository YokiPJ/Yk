import * as T from 'three';
import {gameState as g} from '../core/gameState.js';
import {hero} from '../assets/catalogue.js';
import {bank,renderSound,RATE} from '../resonance/bank.js';
import {cue} from '../resonance/audio.js';
import {Effects,hues} from '../resonance/effects.js';
import {updateEntityAnimation} from '../player/characterAnimator.js';
import {disposeActor} from '../player/characterModels.js';
const id=k=>document.getElementById(k);
export const groups=[
 ['Druida','druid',['dr2','dr1','dr0','frost']],
 ['Cavaleiro','knight',['kn0','kn1','kn2','slash']],
 ['Paladino','ranger',['pa0','pa1','pa2','bow']],
 ['Feiticeiro','mage',['so0','so1','so2','ember']],
 ['Monstros','rat',['rat','bandit','skeleton','troll','orc']],
 ['Combate','knight',['impact','finisher','critical','dodge','perfect','hurt','block','replay','revive','defeat','warning']],
 ['Jornada','druid',['level','discovery','chest','quest','reward','start']],
 ['Ambiente','ranger',Object.keys(bank).filter(k=>bank[k].bus==='world')],
 ['Interface','mage',['open','close','click','target','save','deny']]
];
const basic=['bow','ember','frost'];
const targeted=['kn0','pa0','pa1','so0','so1','dr0','slash',...basic];
const waves=new Map();
function waveform(key){
 if(!waves.has(key)){
  const pcm=renderSound(key),w=Math.floor(pcm.length/82);
  let d='';
  for(let j=0;j<82;j++){
   let sum=0;for(let i=0;i<w;i++)sum+=pcm[j*w+i]**2;
   const v=Math.min(14,1+33*Math.sqrt(sum/w));
   d+='M'+(2+j*4)+' '+(15-v)+'v'+(2*v);
  }
  waves.set(key,{d,dur:pcm.length/RATE});
 }
 return waves.get(key);
}
export function initAudition(lighting,podium,release){
 const dialog=id('audition'),pick=id('fxGroup'),name=id('fxName'),stage=id('showcase'),label=id('castLabel');
 const scope=document.createElement('div');scope.id='wave';
 scope.innerHTML='<svg viewBox="0 0 328 30" preserveAspectRatio="none"><path/></svg><svg viewBox="0 0 328 30" preserveAspectRatio="none"><path/></svg>';
 label.after(scope);
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,3,-3,.1,60);
 const fx=new Effects(scene);
 lighting(scene);scene.add(podium(3.84));
 let actor,victim,key,elapsed=0,trigger=false,role,dur,wide=false,enemy=false;
 const actorAt=(kind,x,angle)=>{
  const mesh=hero(kind);scene.add(mesh);mesh.position.x=x;mesh.rotation.y=angle;
  return {mesh,x,z:0,kind:'p',hp:10,at:0,fl:0,spd:0};
 };
 function clear(){
  fx.clear();
  for(const e of [actor,victim])if(e){e.mesh.removeFromParent();disposeActor(e.mesh)}
  actor=victim=null;
 }
 function replay(){
  fx.clear();elapsed=0;trigger=false;
  actor.at=0;actor.fl=0;actor.hp=10;actor.dash=null;
  if(key==='dodge')actor.x=actor.mesh.position.x=-1.28;
  if(victim)victim.fl=0;
 }
 function select(){
  clear();
  key=name.value;enemy=pick.value==='4';role=enemy?key:groups[+pick.value][1];
  const targetedCast=targeted.includes(key)||enemy;
  wide=targetedCast;
  const gap=['kn0','slash'].includes(key)||enemy?1.68:3.47;
  actor=actorAt(role,wide?-gap/2:0,wide?1.29:-.28);
  if(wide)victim=actorAt(enemy?'knight':'bandit',gap/2,-1.32);
  const wave=waveform(key);dur=wave.dur;
  scope.querySelectorAll('path').forEach(p=>p.setAttribute('d',wave.d));
  label.firstElementChild.textContent=bank[key].label;
  label.lastElementChild.textContent=(hues[key]?'VFX + SFX':'SFX')+'　·　'+dur.toFixed(2).replace('.',',')+' s';
  dialog.style.setProperty('--ray','#'+(hues[key]||0xffd589).toString(16).padStart(6,'0'));
  replay();
 }
 function options(){
  name.replaceChildren();
  for(const key of groups[+pick.value][2])name.add(new Option(bank[key].label,key));
  select();
 }
 groups.forEach(([title],i)=>pick.add(new Option(title,String(i))));
 pick.onchange=options;name.onchange=select;
 id('again').onclick=replay;
 id('preview').disabled=false;
 id('preview').onclick=()=>{
  dialog.showModal();options();
 };
 id('endPreview').onclick=()=>dialog.close();
 dialog.onclose=clear;
 function frame(dt,width,height){
  if(!actor)return;
  const ratio=width/height,H=Math.max(2.84,(wide?4.23:3.98)/ratio);
  cam.top=H;cam.bottom=-H;cam.left=-H*ratio;cam.right=H*ratio;cam.updateProjectionMatrix();
  cam.position.set(0,9.5,13);cam.lookAt(0,.55,0);
  elapsed+=dt;
  if(id('repeatFx').checked&&elapsed>Math.max(2.15,dur+.75))replay();
  const u=elapsed-.22;
  if(u>=0&&!trigger){
   trigger=true;
   cue(key);
   const dest=key==='troll'?actor:victim||actor;
   const rad=({dr2:3,kn1:3,pa1:2,so1:2,troll:2.34})[key]||1;
   if(hues[key])fx.emit(key,actor,dest,rad,key==='dodge'?{follow:actor}:{});
   if(victim&&!basic.includes(key))victim.fl=.18;
   if(['hurt','impact','critical'].includes(key))actor.fl=.18;
  }
  if(victim&&basic.includes(key)&&u>=.29&&u-dt<.29)victim.fl=.18;
  scope.style.setProperty('--progress',Math.min(100,Math.max(0,100*u/dur))+'%');
  if(key==='dodge'){
   const v=Math.min(1,Math.max(0,u/.28));
   actor.mesh.rotation.y=Math.PI/2;
   actor.x=actor.mesh.position.x=-1.28+2.56*(1-(1-v)**2);
   actor.dash=v>0&&v<1?{t:.28*v}:null;
  }
  actor.hp=key==='defeat'&&u>=0&&u<1.24?0:10;
  actor.at=(wide||/^(kn|so|dr|pa)\d$/.test(key))?Math.max(0,1-elapsed/.55):0;
  for(const e of [actor,victim])if(e){
   e.reduced=g.reduce;e.fl=Math.max(0,e.fl-dt);
   updateEntityAnimation(e,dt);
  }
  fx.render(dt,cam,(b,t,n)=>{
   const tint=hues[key]||0xffcf97;
   b.arc(0,0,.024,3.08,.012,tint,.45,0,Math.PI*2,0,90);
   b.arc(0,0,.019,3.33,.024,0xeed194,.59,0,Math.PI*2,0,96);
   for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    b.arc(0,0,.026,3.207,.028,tint,.71,a+.036,.189,0,8,true);
    if(i%3===0)b.star(3.2*Math.sin(a),.04,3.2*Math.cos(a),.124,tint,.87);
   }
   if(basic.includes(key)&&u>0&&u<.36){
    const v=Math.min(1,u/.29),x=actor.x+3.47*v;
    b.line(x,1,0,x-.86,1.04,0,.058,tint,1,0);
    b.star(x,1,0,.36,tint);
   }
   if(n)for(let j=0;j<25;j++){
    const v=(Math.abs(Math.sin(j*8.197)*11.703)+t*.157)%1;
    b.glow(3.52*Math.sin(j*23),2.23*v,-2.76+.42*Math.cos(j*56),.077,tint,.78*Math.sin(v*Math.PI));
   }
  });
  g.renderer.render(scene,cam);
 }
 return {dialog,stage,frame,dispose(){clear();fx.dispose();release(scene)}};
}
