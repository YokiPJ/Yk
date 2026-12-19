import {gameState as g} from '../core/gameState.js';
import {CLASSES,POWERS} from '../player/player.js';
import {resetInput} from '../player/controls.js';
import {DODGE_CD,distance} from '../combat/rhythm.js';
import {inReach} from '../combat/encounter.js';
import {getDisplayedXp} from '../combat/dopamine.js';
import {xpToNext,MAX_LEVEL,getMasteryState} from '../combat/seaProgression.js';
import {ANIME_GLYPHS,getActiveAnimeHero,getHeroPowers} from '../combat/animePowers.js';
import {initAudio} from '../resonance/audio.js';
const id=s=>document.getElementById(s);
const forms={
 sword:'M7 19 25 2l-1 7L10 22M4 16l10 10M3 27l6-6M2 24l4 4M15 5 7 11M12 3 3 9',
 shield:'M15 2 26 6v8q0 8-11 14Q4 22 4 14V6ZM15 6v17M9 12h12',
 roar:'M11 12 23 5v18l-12-6H5v-5ZM8 18l3 8h4l-3-8M27 11v6M5 6l3 3M2 21l3-2',
 arrow:'M4 26 25 5M16 7l10-3-3 10M5 20l5-5v5h5l-5 5H5ZM5 7Q20 8 23 24',
 rain:'M25 3 16 14m4-1-5 2 1-6M14 3 5 14m4-1-5 2 1-6M24 15 15 26m5-1-6 2 1-6',
 wind:'M3 10h11c8 0 6-10 1-6M6 15h17c7 0 6-9 1-6M2 20h13c8 0 6 10 1 6',
 flame:'M12 2c9 5 3 11 9 11l2-5c10 18-6 23-13 18Q0 22 6 11l3 4q5-4 3-13ZM14 27q-5-5 1-11l4 9',
 star:'M15 2l3 9 9-4-6 8 6 8-9-4-3 9-3-9-9 4 6-8-6-8 9 4Z',
 bolt:'M17 2 5 17h8l-2 11 14-16h-9Z',
 ice:'M15 2v26M4 9l22 12M4 21 26 9M11 5l4 4 4-4M11 25l4-4 4 4M5 14l5-2-1-5M25 16l-5 2 1 5',
 heal:'M11 4h8v7h7v8h-7v7h-8v-7H4v-8h7ZM4 5l3 2m16 16 3 2',
 wave:'M3 19q12 10 24 0M7 16l8-13 8 13-8 5ZM15 3v18M4 6l2 4M26 6l-2 4',
 target:'M15 2v7m0 12v7M2 15h7m12 0h7M15 5a10 10 0 1 0 .01 0M13 15l2-2 2 2-2 2Z',
 dash:'M3 8h8L5 15h6l-8 8M14 5l11 10-11 10 5-10ZM2 15h1',
 replay:'M4 5v8h8M5 12a11 11 0 1 1 2 11M15 9v7l5 3'
};
const glyph=k=>'<svg viewBox="0 0 30 30" aria-hidden="true"><path d="'+(forms[k]||ANIME_GLYPHS[k]||forms.sword)+'"/></svg>';
const sets={kn:['sword','roar','shield'],pa:['arrow','rain','wind'],so:['flame','star','bolt'],dr:['ice','heal','wave']};
const colors={kn:['#ff956d','#ffce62','#80cfff'],pa:['#ffe592','#ffac71','#6df5c6'],so:['#ff9c6c','#ffe383','#e7a2ff'],dr:['#87ecff','#8fffba','#aeaaff']};
const desc={
 kn:['Dano de 230% no alvo','Atordoa por 2 s em volta do herói','Reduz o dano recebido por 6 s'],
 pa:['Dano de 230% no alvo','Dano de 140% em volta do alvo','Acelera o movimento por 6 s'],
 so:['Incendeia o alvo por 4 s','Dano de 180% em volta do alvo','Aumenta o dano por 8 s'],
 dr:['Desacelera por 4 s','Restaura 40% da vida máxima','Desacelera inimigos próximos por 4 s']
};
const stateNames={counter:'Contra-ataque',rage:'Fúria',guard:'Guarda',haste:'Veloz',burn:'Queimando',slow:'Lento',stun:'Atordoado',shield:'Escudo',shred:'Vulnerável',kurama:'Modo Kurama',gear5:'Gear 5',ssj:'Super Saiyajin',asura:'Rei do Inferno',susanoo:'Susanoo',starplatinum:'Star Platinum'};
function states(o){
 return Object.keys(o).filter(k=>o[k]>0).map(k=>stateNames[k]+' '+Math.ceil(o[k])+'s').join(' · ');
}
function text(key,v){const el=id(key);if(el.textContent!==String(v))el.textContent=v}
function slot(el,ico,color,key,name,info){
 el._s=null;el._k=null;el.style.setProperty('--tint',color);
 el.innerHTML=glyph(ico)+'<span>'+name+'</span><kbd>'+key+'</kbd><strong></strong>';
 el.title=name+' • '+info;
 el.setAttribute('aria-label',name+' • '+key+' • '+info);
 el.dataset.info=info;
}
const ATTACK_META = {
 naruto: { name: 'Taijutsu', ico: 'bunshin', col: '#ffad42' },
 luffy:  { name: 'Gomu Punch', ico: 'gatling', col: '#ff5d38' },
 goku:   { name: 'Golpe Ki', ico: 'kame', col: '#ffe266' },
 zoro:   { name: 'Santoryu', ico: 'onigiri', col: '#5eff96' },
 sasuke: { name: 'Kusanagi', ico: 'chidori', col: '#c084fc' },
 jotaro: { name: 'Ora Strike', ico: 'oraora', col: '#818cf8' },
};
let builtSig='';
function build(){
 const {cls}=g.P, anime=getActiveAnimeHero(g.P);
 builtSig=cls+':'+(anime?anime.id:'base');
 text('heroName',anime?anime.name:CLASSES[cls].n);
 id('crest').innerHTML=glyph(anime?anime.skills[0].ico:sets[cls][0]);
 if(anime){
  anime.skills.forEach((a,i)=>slot(id('s'+i),a.ico,a.col,i+1,a.n,
   a.desc+' · '+a.mp+' mana · '+a.cd+' s'));
  id('powers').innerHTML=anime.skills.map((a,i)=>'<div><b>'+(i+1)+'　'+a.n+'</b><span>'+a.desc+' · '+a.mp+' mana · '+a.cd+' s</span></div>').join('')+
   '<div><b>X　'+anime.ultimate.name+'</b><span>'+anime.ultimate.sub+'</span></div>';
 }else{
  POWERS[cls].forEach((a,i)=>slot(id('s'+i),sets[cls][i],colors[cls][i],i+1,a.n,
   desc[cls][i]+' · '+a.mp+' mana · '+a.cd+' s'));
  id('powers').innerHTML=POWERS[cls].map((a,i)=>'<div><b>'+(i+1)+'　'+a.n+'</b><span>'+desc[cls][i]+' · '+a.mp+' mana · '+a.cd+' s</span></div>').join('');
 }
 const atk=id('atk');
 if(atk){
  const am=anime?ATTACK_META[anime.id]:{name:'Atacar',ico:sets[cls][0],col:'#ffd24a'};
  const info='Toque: Combo 4 hits em arco · Segure: Quebra-Guarda · Timing: CLASH!';
  atk.style.setProperty('--tint',am.col);
  atk.innerHTML=
   '<svg class="atk-ring" viewBox="0 0 60 60" aria-hidden="true"><circle class="atk-bg" cx="30" cy="30" r="27"/><circle class="atk-arc" cx="30" cy="30" r="27"/></svg>'+
   glyph(am.ico)+'<span>'+am.name+'</span><kbd>L</kbd><em class="atk-step"></em>';
  atk.title=am.name+' • '+info;
  atk.setAttribute('aria-label',am.name+' • L • '+info);
  atk.dataset.info=info;
 }
 slot(id('tg'),'target','#ffcc78','Tab','Alvo','Alterna entre inimigos próximos');
 slot(id('dash'),'dash','#70ebda','Espaço','Esquiva','Cancela golpe e esquiva · 2,4 s (ataque logo após = Investida!)');
 slot(id('s3'),'replay','#acb8ff','R','Replay','Volta no tempo · 20 mana · 30 s');
 id('s3').style.display=g.P.rl?'':'none';
}
function cooldown(el,v,cap,low){
 const n=Math.max(0,v||0),k=Math.ceil(100*n/cap);
 if(k!==el._k){el._k=k;el.style.setProperty('--cool',k+'%');el.classList.toggle('cooling',n>0)}
 const s=!n?'':n>1?Math.ceil(n):n.toFixed(1);
 if(s!==el._s){el._s=s;el.querySelector('strong').textContent=s}
 el.classList.toggle('nm',!!low);
}
export function initBattle(){
 g.refreshSkills=()=>{
  const anime=getActiveAnimeHero(g.P), sig=g.P.cls+':'+(anime?anime.id:'base');
  if(builtSig!==sig||!id('s3').querySelector('strong'))build();
 };
 build();
 // Inject delayed damage-trail bars behind Player HP and Target Enemy HP
 const hpBar=id('hpb')?.parentElement;
 if(hpBar&&!hpBar.querySelector('.hp-trail')){
  const tr=document.createElement('em');tr.className='hp-trail';tr.id='hpbTrail';tr.style.width='100%';
  hpBar.insertBefore(tr,id('hpb'));
 }
 const foeBar=id('foeHp')?.parentElement;
 if(foeBar&&!foeBar.querySelector('.hp-trail')){
  const tr=document.createElement('em');tr.className='hp-trail';tr.id='foeHpTrail';tr.style.width='100%';
  foeBar.insertBefore(tr,id('foeHp'));
 }
 const help=id('manual');
 function close(){
  if(help.open)help.close();
  resetInput();g.optionsOpen=false;
 }
 id('done').onclick=close;
 help.oncancel=e=>{e.preventDefault();close()};
 help.onkeydown=e=>{e.stopPropagation();if(e.key.toLowerCase()==='h'&&!e.repeat)close()};
 id('help').onclick=()=>{
  if(g.ccOpen||g.journalOpen||g.optionsOpen)return;
  resetInput();g.optionsOpen=true;help.showModal();
 };
 initAudio();
 for(const key of ['reduce','large']){
  let v=key==='reduce'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  try{v=JSON.parse(localStorage.getItem('hinaria.v9.'+key))??v}catch{}
  const el=id(key);
  function sync(){g[key]=el.checked;document.body.classList.toggle(key,g[key])}
  el.checked=v;sync();
  el.onchange=()=>{
   sync();
   try{localStorage.setItem('hinaria.v9.'+key,JSON.stringify(g[key]))}catch{}
  };
 }

 for(const b of id('hot').children){
  b.onpointerenter=e=>{if(e.pointerType==='mouse')text('moveTip',b.title)};
  b.onpointerleave=()=>text('moveTip','');
 }
}
let tick=-1,pTrail=100,pHold=0,fTrail=100,fHold=0,fTarget=null;
export function refreshBar(){
 if(g.t<tick)return;
 const step=tick<0?0.043:Math.min(0.12,g.t-tick+0.043);
 tick=g.t+.043;
 const p=g.P,t=g.tgt;
 const anime=getActiveAnimeHero(p), sig=p.cls+':'+(anime?anime.id:'base');
 if(builtSig!==sig||!id('s3').querySelector('strong'))build();
 if(g.hover&&(!g.ents.includes(g.hover)||distance(p,g.hover)>14)){
  g.hover=null;g.renderer.domElement.style.cursor='';
 }
 const sk=getHeroPowers(p)||POWERS[p.cls];
 sk.forEach((s,i)=>cooldown(id('s'+i),p.cds[i],s.cd,p.mana<s.mp));
 cooldown(id('dash'),p.dodgeCd,DODGE_CD,false);
 cooldown(id('s3'),p.rc,30,p.mana<20);
 const atk=id('atk');
 if(atk){
  const charging=p.chargeStart>0;
  const chargePct=charging?Math.min(100,Math.round(((g.t-p.chargeStart)/0.34)*100)):0;
  atk.classList.toggle('charging',charging);
  atk.classList.toggle('charged',chargePct>=100);
  atk.style.setProperty('--chg',chargePct+'%');
  const st=atk.querySelector('strong');
  if(st)st.textContent=charging?(chargePct>=100?'MAX':chargePct+'%'):(p.comboUntil>g.t&&p.comboStep>0?p.comboStep+'/4':'');
 }
 const mstSt=getMasteryState(p);
 text('xpText',(p.lv>=MAX_LEVEL?'NV. MAX':getDisplayedXp()+'/'+xpToNext(p.lv)+' XP')+' · Mst.'+mstSt.lv);
 text('effects',states(p.b));
 const pPct=Math.max(0,Math.min(100,100*p.hp/p.max));
 const hpb=id('hpb');
 if(hpb){
  hpb.classList.toggle('hp-high',pPct>55);
  hpb.classList.toggle('hp-mid',pPct>25&&pPct<=55);
  hpb.classList.toggle('hp-low',pPct<=25);
 }
 if(pPct<pTrail-0.4){
  if(pHold<=0)pHold=0.28;
 }else{
  pTrail=pPct;pHold=0;
 }
 if(pHold>0)pHold-=step;
 else if(pTrail>pPct)pTrail=Math.max(pPct,pTrail-step*52);
 const pTrEl=id('hpbTrail');
 if(pTrEl)pTrEl.style.width=pTrail.toFixed(1)+'%';

 id('hud').classList.toggle('weak',p.hp/p.max<.3);
 id('focus').hidden=!t;
 if(t){
  text('focusName',t.name);
  text('focusLife',t.hp+' / '+t.max);
  const fPct=Math.max(0,Math.min(100,100*t.hp/t.max));
  id('foeHp').style.width=fPct+'%';
  if(t!==fTarget){fTarget=t;fTrail=fPct;fHold=0;}
  else if(fPct<fTrail-0.4){if(fHold<=0)fHold=0.26;}
  else{fTrail=fPct;fHold=0;}
  if(fHold>0)fHold-=step;
  else if(fTrail>fPct)fTrail=Math.max(fPct,fTrail-step*58);
  const fTrEl=id('foeHpTrail');
  if(fTrEl)fTrEl.style.width=fTrail.toFixed(1)+'%';
  const range=inReach(t)?'Ao alcance':p.pursue?'Aproximando':'Fora de alcance';
  text('foeState',[range,states(t.st)].filter(Boolean).join(' · '));
  text('combo',p.chainTarget===t&&p.chainUntil>g.t?['','◆ ◇ ◇','◆ ◆ ◇','◆ ◆ ◆'][p.chain]:'◇ ◇ ◇');
 }else{fTarget=null;}
 let threat=null;
 for(const e of g.ents)if(e.wind&&(!threat||e.wind.left<threat.left))threat=e.wind;
 id('alertHit').hidden=!threat;
 if(threat){
  text('threat',threat.label+' · '+(p.evade>0?'Esquivando':distance(p,threat)<=threat.radius?'Esquive!':'Fora da área'));
  id('clockBar').style.width=100*(1-threat.left/threat.time)+'%';
 }
 if(g.t>g.hintUntil)text('verdict','');
 document.body.classList.toggle('engaged',!!(t||threat));
}
