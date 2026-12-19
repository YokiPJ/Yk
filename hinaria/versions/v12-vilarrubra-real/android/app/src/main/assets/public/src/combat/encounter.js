import {cue, rankTone} from '../resonance/audio.js';
import {play, primary} from '../resonance/effects.js';
import {gameState as g} from '../core/gameState.js';
import {CLASSES, POWERS, SKINS, showFloatingText} from '../player/player.js';
import {findPath, inSafeZone, still, ri} from '../world/world.js';
import {dealDamage, fireProjectile, castSkill} from './combat.js';
import {interrupt, signal, progress} from './cues.js';
import {DODGE_CD, profiles, direction, warning, impact, distance, reach, clearLine} from './rhythm.js';
import {hitstop, slowMo, shake, zoomPunch, screenFlash, knockback, launchAir} from './juice.js';
import {getComboBonuses, registerPerfectDodge, registerHit} from './dopamine.js';
import {getRelicBonuses, advanceBounty, addLightningArc} from './progression.js';
import {addUltimateCharge} from './ultimate.js';
import {getTowerBonuses, triggerTowerDodge} from './tower.js';
import {getForgeBonuses, applyElement, elementForBasic} from './forgeAndElements.js';
import {getHeroPowers, getActiveAnimeHero, isTransformed} from './animePowers.js';
import {updateAnimeBossThreat} from './animeDuel.js';
import {getMasteryBonuses} from './seaProgression.js';

const {sin, cos, atan2, hypot, max, min, PI} = Math;
const CHARGE_FULL = 0.30;
const CHARGE_MIN = 0.22;
const COMBO_WINDOW = 1.85;

// Anime hero basic-attack visual palette & extra blade reach
const ANIME_BASIC_STYLE = {
 naruto: {col: 0xffa824, fin: 0xffe46b, heavyCol: 0xffc83d, extraReach: 0.25, tag: '🌀'},
 luffy:  {col: 0xff5a3c, fin: 0xff2e52, heavyCol: 0xff7043, extraReach: 0.55, tag: '👊'},
 goku:   {col: 0x5ce8ff, fin: 0xffe14a, heavyCol: 0xffe454, extraReach: 0.35, tag: '⚡'},
 zoro:   {col: 0x45ff8e, fin: 0xc866ff, heavyCol: 0x5eff96, extraReach: 0.65, tag: '⚔'},
 sasuke: {col: 0x7dd3fc, fin: 0xc084fc, heavyCol: 0xa855f7, extraReach: 0.50, tag: '⚡'},
 jotaro: {col: 0x8b5cf6, fin: 0x38bdf8, heavyCol: 0xa855f7, extraReach: 0.45, tag: '⭐'},
};

function isBlocked(x, z) {
 const rtx = Math.round(x), rtz = Math.round(z);
 return rtx <= 0 || rtz <= 0 || rtx >= g.W - 1 || rtz >= g.W - 1 || !!g.B?.[rtx]?.[rtz];
}

function angleDiff(a, b) {
 return Math.abs(atan2(sin(a - b), cos(a - b)));
}

function getHeroBasicStyle(p) {
 const sk = SKINS[p.sk];
 return sk?.id ? ANIME_BASIC_STYLE[sk.id] || null : null;
}

export function hint(message){
 const el=document.getElementById('verdict');
 if(!el)return;
 if(/recarga|insuficiente|bloqueado|distante|cheia|Nenhum/.test(message))cue('deny');
 el.textContent=message;g.hintUntil=g.t+1.52;
}

export function stopAttack(){
 const p=g.P;
 g.tgt=null;p.pursue=false;p.queue=null;p.strike=null;p.at=0;
 p.lunge=null;p.atkBuf=null;p.charging=false;p.chargeT=0;
 p.path=[];p.stp=0;p.greet=false;p.tx=Math.round(p.x);p.tz=Math.round(p.z);
 syncAttackButtonUI();
}

export function engage(target,chase=true){
 if(!target||target.hp<=0)return;
 const p=g.P;
 if(g.tgt!==target||chase){p.queue=null;p.path=[];p.rp=0}
 if(g.tgt!==target)cue('target');
 g.tgt=target;p.greet=false;p.pursue=false;
 // Clicking/tapping a monster on canvas immediately performs a snappy manual attack toward it!
 if(chase){
  const gap=distance(p,target);
  const cls=CLASSES[p.cls];
  const maxLungeEngage=cls.rng===1?4.6:reach(cls)+1.2;
  if(gap<=maxLungeEngage){
   manualAttack('tap',target);
  }else{
   p.pursue=true;
  }
 }
}

export function cycle(reverse=false){
 const list=g.ents.filter(e=>e.kind==='m'&&e.hp>0&&distance(e,g.P)<=12)
  .sort((a,b)=>distance(a,g.P)-distance(b,g.P));
 if(!list.length)return hint('Nenhum inimigo próximo');
 const i=list.indexOf(g.tgt);
 const next=list[i===-1?0:(i+(reverse?-1:1)+list.length)%list.length];
 if(g.tgt!==next)cue('target');
 g.tgt=next;g.P.greet=false;g.P.pursue=false;
 g.P.mesh.rotation.y=atan2(next.x-g.P.x,next.z-g.P.z);
}

export function dodge(){
 const p=g.P;
 if(!g.started||g.journalOpen||g.ccOpen||g.optionsOpen||p.dash)return;
 if(p.dodgeCd>0)return hint('Esquiva em recarga');
 const attacker=g.tgt||g.ents.find(e=>e.wind&&distance(e.wind,p)<=e.wind.radius);
 const dir=direction({P:p,keys:g.keys,yaw:g.yaw,jx:g.jx,jz:g.jz,tgt:attacker});
 p.path=[];p.pursue=false;p.greet=false;p.strike=null;p.queue=null;p.lunge=null;
 p.charging=false;p.chargeT=0;
 for(const e of g.ents)if(e.wind&&distance(e.wind,p)<=e.wind.radius)e.wind.evaded=true;
 const relic=getRelicBonuses(), tw=getTowerBonuses();
 const origin={x:p.x,z:p.z};
 p.at=0;p.dash={...dir,t:0};p.evade=.265;
 p.dashStrikeUntil=g.t+1.10; // Window to trigger high-speed Dash-Strike!
 p.dodgeCd=Math.max(0.85,DODGE_CD*(1-relic.dodgeCdReduce)*(1-tw.cdr-getMasteryBonuses(p).cdr));
 p.vx=p.vz=p.stp=0;p.mesh.rotation.y=atan2(dir.x,dir.z);
 play('dodge',p,p,1,{follow:p});
 triggerTowerDodge(origin.x,origin.z);
 if(relic.dodgeNova>0){
  play('frost',origin,origin,2.2);
  for(const m of g.ents.slice()){
   if(m.kind==='m'&&m.hp>0&&distance(m,origin)<=2.9){
    m.st.slow=Math.max(m.st.slow||0,2.2);
    const dNova=Math.round(relic.dodgeNova+p.lv);
    dealDamage(p,m,dNova,{proc:true,tag:'🌀',col:'#7cf5ff'});
    if(m.hp>0)applyElement(p,m,'cryo',dNova);
   }
  }
 }
 syncAttackButtonUI();
}

export function inReach(target){
 return target&&distance(g.P,target)<=reach(CLASSES[g.P.cls])&&clearLine(g.P,target,g.B);
}

/**
 * Find any enemy currently inside the Clash / Parry timing window!
 */
export function findClashEnemy(p = g.P) {
 if (!p || !g.ents) return null;
 let best = null, bestLeft = Infinity;
 for (const m of g.ents) {
  if (m.kind !== 'm' || m.hp <= 0 || !m.wind) continue;
  const w = m.wind;
  const windowSec = min(0.60, max(0.35, w.time * 0.78));
  if (w.left <= windowSec && w.left > 0.01) {
   const d = distance(p, m);
   if (d <= max(4.5, w.radius + 2.2) && w.left < bestLeft) {
    best = m;
    bestLeft = w.left;
   }
  }
 }
 return best;
}

/**
 * Pick the best soft-lock enemy in front of player/joystick/camera for magnetic action attacks.
 */
function pickMagneticTarget(p, maxDist, preferred = null) {
 if (preferred && preferred.kind === 'm' && preferred.hp > 0 && distance(p, preferred) <= maxDist && clearLine(p, preferred, g.B)) {
  return preferred;
 }
 const mx = Number(!!(g.keys?.d || g.keys?.ArrowRight)) - Number(!!(g.keys?.a || g.keys?.ArrowLeft)) + (g.jx || 0);
 const mz = Number(!!(g.keys?.s || g.keys?.ArrowDown)) - Number(!!(g.keys?.w || g.keys?.ArrowUp)) + (g.jz || 0);
 const hasInput = hypot(mx, mz) > 0.12;
 const aimYaw = hasInput ? (atan2(mx, mz) + (g.yaw || 0)) : p.mesh.rotation.y;

 let best = null, bestScore = Infinity;
 for (const m of g.ents) {
  if (m.kind !== 'm' || m.hp <= 0) continue;
  const d = distance(p, m);
  if (d > maxDist || !clearLine(p, m, g.B)) continue;
  const toAng = atan2(m.x - p.x, m.z - p.z);
  const angPen = angleDiff(aimYaw, toAng);
  const lockBonus = m === g.tgt ? -0.85 : 0;
  const score = d + angPen * (hasInput ? 2.1 : 1.05) + lockBonus;
  if (score < bestScore) {
   bestScore = score;
   best = m;
  }
 }
 return best;
}

function getAimYaw(p, target) {
 if (target) return atan2(target.x - p.x, target.z - p.z);
 const mx = Number(!!(g.keys?.d || g.keys?.ArrowRight)) - Number(!!(g.keys?.a || g.keys?.ArrowLeft)) + (g.jx || 0);
 const mz = Number(!!(g.keys?.s || g.keys?.ArrowDown)) - Number(!!(g.keys?.w || g.keys?.ArrowUp)) + (g.jz || 0);
 if (hypot(mx, mz) > 0.12) return atan2(mx, mz) + (g.yaw || 0);
 return p.mesh.rotation.y;
}

function startLunge(p, yaw, dist, dur = 0.13, target = null) {
 if (dist <= 0.05) return;
 // Keep a small personal margin so the player glides right up to the enemy without clipping inside
 let actualDist = dist;
 if (target) {
  const gap = distance(p, target);
  actualDist = max(0, min(dist, gap - 0.92));
 }
 if (actualDist <= 0.04) return;
 p.lunge = { dx: sin(yaw), dz: cos(yaw), dist: actualDist, dur, t: 0 };
}

function advanceLunge(p, dt) {
 const l = p.lunge;
 if (!l) return;
 const prevU = l.t / l.dur;
 l.t = min(l.dur, l.t + dt);
 const nextU = l.t / l.dur;
 // Smooth ease-out glide
 const delta = l.dist * ((1 - (1 - nextU) ** 2) - (1 - (1 - prevU) ** 2));
 const steps = max(1, Math.ceil(delta / 0.08));
 for (let i = 0; i < steps; i++) {
  const nx = p.x + l.dx * (delta / steps);
  const nz = p.z + l.dz * (delta / steps);
  if (isBlocked(nx, nz)) { p.lunge = null; break; }
  p.x = nx; p.z = nz;
 }
 p.tx = Math.round(p.x);
 p.tz = Math.round(p.z);
 p.mesh.position.set(p.x, g.getHeightAt(p.x, p.z), p.z);
 if (nextU >= 1) p.lunge = null;
}

/**
 * Execute an Anime CLASH / PARRY counter!
 */
function executeClash(p, m) {
 interrupt(m);
 m.path = [];
 m.st.stun = max(m.st.stun || 0, 2.3);
 m.st.shred = max(m.st.shred || 0, 4.0);
 m.cd = max(m.cd || 0, 1.4);

 const yaw = atan2(m.x - p.x, m.z - p.z);
 p.mesh.rotation.y = yaw;
 g.tgt = m;
 p.path = []; p.pursue = false; p.dash = null; p.strike = null; p.atkBuf = null;
 p.evade = max(p.evade || 0, 0.58);
 p.b.counter = 4.5;
 p.mana = min(p.mm, p.mana + 8);
 p.at = 1; p.attackDuration = 0.42; p.action = 'echo'; p.cd = 0.24;
 startLunge(p, yaw, 0.85, 0.11, m);

 const cls = CLASSES[p.cls];
 const dm = max(3, Math.round((ri(...cls.dmg) + p.lv + p.bonus + getForgeBonuses().dmg) * 1.95 * (p.b.rage ? 1.5 : 1)));

 rankTone(6);
 play('perfect', p);
 play('finisher', m, m, 1.8, { col: 0xffe866 });
 slowMo(0.24, 0.34);
 hitstop(0.085);
 shake(0.38, 0.25);
 zoomPunch(-0.13);
 screenFlash('crit', 0.72, 2.6);
 knockback(m, p, 0.72);
 addUltimateCharge(25);
 registerPerfectDodge();
 advanceBounty('perfect', 1);
 showFloatingText(p, '⚔ CLASH!', '#fff37a', 'counter');
 hint('CLASH PERFEITO! +25% Ultimate · +8 Mana · Inimigo atordoado!');

 dealDamage(p, m, dm, { heavy: true, guardBreak: true, tag: '⚔', col: '#fff176' });
 if (m.hp > 0) {
  launchAir(m, 5.4, 0.72, p);
  applyElement(p, m, 'electro', dm);
 }
 addLightningArc(p.x, p.mesh.position.y + 1.05, p.z, m.x, m.mesh.position.y + 1.0, m.z, 0xffe866);
}

/**
 * Trigger a manual Action-RPG Attack (tap combo, Dash-Strike, Clash/Parry, or Charged Guard-Break!).
 */
export function manualAttack(kind = 'tap', preferredTarget = null) {
 const p = g.P;
 if (!p || !g.started || g.ccOpen || g.journalOpen || g.optionsOpen) return false;
 p.greet = false;
 p.path = [];
 p.pursue = false;

 // 1. Priority #1: Anime CLASH / PARRY if an enemy is about to land a telegraphed strike!
 if (kind === 'tap') {
  const clashFoe = findClashEnemy(p);
  if (clashFoe) {
   executeClash(p, clashFoe);
   return true;
  }
 }

 // 2. Mid-dash or post-dodge window -> instant high-speed DASH-STRIKE!
 const inDashWindow = kind === 'tap' && ((p.dash && p.dash.t >= 0.08) || (p.dashStrikeUntil && g.t <= p.dashStrikeUntil));
 if (inDashWindow) {
  p.dash = null;
  p.dashStrikeUntil = 0;
  p.cd = 0;
  p.lock = 0;
  kind = 'dash';
 }

 // 3. Input Buffer if still mid-swing or on short cooldown
 if (p.dash || p.cd > 0 || p.lock > 0 || p.strike) {
  p.atkBuf = { kind, until: g.t + 0.34, target: preferredTarget };
  return true;
 }
 p.atkBuf = null;

 const cls = CLASSES[p.cls];
 const isMelee = cls.rng === 1 || Boolean(getActiveAnimeHero(p));
 const style = getHeroBasicStyle(p);
 const extraR = style?.extraReach || 0;
 const softRange = kind === 'charged' ? 6.0 : kind === 'dash' ? 6.2 : isMelee ? 4.8 : (reach(cls) + 1.4);
 const tgt = pickMagneticTarget(p, softRange, preferredTarget);
 if (tgt) g.tgt = tgt;

 const yaw = getAimYaw(p, tgt);
 p.mesh.rotation.y = yaw;

 const haste = getComboBonuses().hasteMult + getMasteryBonuses(p).hasteBonus;
 const baseDmg = ri(...cls.dmg) + p.lv + p.bonus + getForgeBonuses().dmg;
 const rageMult = p.b.rage > 0 ? 1.55 : 1;

 // Advance 4-hit combo step
 let step = 1;
 if (kind === 'charged') {
  step = 4;
  p.comboStep = 0;
  p.comboUntil = 0;
 } else if (kind === 'dash') {
  step = 2;
  p.comboStep = 2;
  p.comboUntil = g.t + COMBO_WINDOW;
 } else {
  step = (p.comboUntil && g.t <= p.comboUntil) ? ((p.comboStep || 0) % 4) + 1 : 1;
  p.comboStep = step;
  p.comboUntil = g.t + COMBO_WINDOW;
 }
 // Keep legacy p.chain synced so characterAnimator.js plays Hit 1 cleave / Hit 2 uppercut / Hit 4 360° spin!
 p.chain = step === 2 ? 2 : step === 4 ? 3 : 1;
 p.chainTarget = tgt || p.chainTarget;
 p.chainUntil = p.comboUntil;

 let mult, cd, dur, arcHalf, hitR, lungeDist, action, heavy;
 if (kind === 'charged') {
  mult = 1.92; cd = 0.50; dur = 0.48; arcHalf = PI * 0.72; hitR = 3.15 + extraR * 0.6; lungeDist = 1.65; action = 'charged'; heavy = true;
  showFloatingText(p, '💥 QUEBRA-GUARDA!', '#ffe46b', 'counter');
 } else if (kind === 'dash') {
  mult = 1.38; cd = 0.32; dur = 0.36; arcHalf = PI * 0.56; hitR = 2.75 + extraR * 0.5; lungeDist = 2.25; action = 'dashStrike'; heavy = true;
  showFloatingText(p, '⚡ INVESTIDA!', '#7cf5ff', 'heavy');
 } else if (step === 1) {
  mult = 0.85; cd = 0.27; dur = 0.32; arcHalf = PI * 0.44; hitR = 2.35 + extraR; lungeDist = 0.55; action = 'basic'; heavy = false;
 } else if (step === 2) {
  mult = 0.96; cd = 0.29; dur = 0.34; arcHalf = PI * 0.48; hitR = 2.48 + extraR; lungeDist = 0.65; action = 'basic'; heavy = false;
 } else if (step === 3) {
  mult = 1.12; cd = 0.32; dur = 0.36; arcHalf = PI * 0.55; hitR = 2.68 + extraR; lungeDist = 0.82; action = 'basic'; heavy = true;
 } else {
  // HIT 4 — 360° ECO FINISHER + AIR LAUNCH!
  mult = 1.52; cd = 0.50; dur = 0.48; arcHalf = PI + 0.1; hitR = 3.15 + extraR; lungeDist = 1.05; action = 'echo'; heavy = true;
 }

 p.cd = cd / haste;
 p.at = 1;
 p.attackDuration = dur / haste;
 p.action = action;

 // Forward magnetic glide into battle!
 if (isMelee || kind === 'dash' || kind === 'charged') {
  startLunge(p, yaw, lungeDist, kind === 'dash' ? 0.15 : 0.12, tgt);
 }

 const dm = max(2, Math.round(baseDmg * mult * rageMult));
 p.strike = {
  t: tgt,
  yaw,
  c: p.cls,
  step,
  kind,
  last: step === 4 || kind === 'charged',
  heavy,
  arcHalf,
  hitR,
  isMelee,
  left: p.attackDuration * 0.30,
  dm,
 };
 syncAttackButtonUI();
 return true;
}

/**
 * Hold-to-charge handlers for Attack button (`#atk`) and keyboard `L`.
 */
export function startAttackCharge() {
 const p = g.P;
 if (!p || !g.started || g.ccOpen || g.journalOpen || g.optionsOpen) return;
 // Instant Clash if a parry window is active right on press!
 const clashFoe = findClashEnemy(p);
 if (clashFoe) {
  p.charging = false;
  p.chargeT = 0;
  executeClash(p, clashFoe);
  syncAttackButtonUI();
  return;
 }
 p.charging = true;
 p.chargeT = 0;
 p._chargeCueDone = false;
 syncAttackButtonUI();
}

export function releaseAttackCharge() {
 const p = g.P;
 if (!p || !p.charging) return;
 const held = p.chargeT || 0;
 p.charging = false;
 p.chargeT = 0;
 p._chargeCueDone = false;
 syncAttackButtonUI();
 manualAttack(held >= CHARGE_MIN ? 'charged' : 'tap');
}

export function cancelAttackCharge() {
 const p = g.P;
 if (!p) return;
 p.charging = false;
 p.chargeT = 0;
 p._chargeCueDone = false;
 syncAttackButtonUI();
}

export function requestPower(i,target){
 const p=g.P,animeSet=getHeroPowers(p),power=(animeSet||POWERS[p.cls])[i];
 if(!power||!g.started||g.ccOpen||g.journalOpen||g.optionsOpen)return;
 if(p.cds[i]>.23)return hint(power.n+' em recarga');
 if(power.t==='heal'&&p.hp===p.max)return hint('Vida cheia');
 if(p.mana<power.mp)return hint('Mana insuficiente');
 const maxRng=power.range||reach(CLASSES[p.cls]);
 const canHit=t=>t&&distance(p,t)<=maxRng&&clearLine(p,t,g.B);
 const aimed=power.t==='hit'||(power.t==='aoe'&&!power.self);
 if(aimed){
  const t=target||g.tgt||g.ents.filter(e=>e.kind==='m'&&canHit(e)).sort((a,b)=>distance(p,a)-distance(p,b))[0];
  if(!t)return hint('Escolha um inimigo ao alcance');
  if(!canHit(t)){
   if(target&&distance(t,p)<12){
    g.tgt=t;p.pursue=true;p.queue={i,cls:p.cls,t,until:g.t+3.5};hint('Aproximando para '+power.n);return;
   }
   return hint('Alvo distante ou obstruído');
  }
  if(g.tgt!==t){cue('target');g.tgt=t;p.pursue=false;}
 }
 if(p.strike||p.dash||p.cds[i]>0||p.lock>0){
  p.queue={i,cls:p.cls,t:aimed?g.tgt:null,until:g.t+.44};return;
 }
 p.queue=null;castSkill(i);
}

function resolveStrike(p){
 const st = p.strike;
 p.strike = null;
 if (!st || p.cls !== st.c) return;
 const cls = CLASSES[st.c];
 const style = getHeroBasicStyle(p);
 const tfActive = isTransformed();
 const slashCol = st.kind === 'charged'
  ? (style?.heavyCol || 0xffe46b)
  : st.last
   ? (style?.fin || 0xffcb5a)
   : tfActive && style
    ? style.fin
    : (style?.col || 0xfff5dc);

 const hitPoint = { x: p.x + sin(st.yaw) * 1.35, z: p.z + cos(st.yaw) * 1.35 };

 // Ranged classic classes (Paladino / Feiticeiro / Druida without Anime skin) fire projectiles!
 if (!st.isMelee && st.kind !== 'charged') {
  const targets = g.ents
   .filter(m => m.kind === 'm' && m.hp > 0 && distance(p, m) <= reach(cls) + 1.2 && clearLine(p, m, g.B))
   .sort((a, b) => distance(p, a) - distance(p, b));
  const shots = st.last ? targets.slice(0, 3) : (st.t && targets.includes(st.t) ? [st.t] : targets.slice(0, 1));
  cue(primary[st.c], p);
  if (!shots.length) {
   // Free-aim visual shot even if no enemy in range
   play('slash', p, hitPoint, 1, { flip: st.step === 2, col: cls.pc });
   return;
  }
  for (const m of shots) {
   fireProjectile(p, m, st.last ? 0xffdf7b : cls.pc, () => {
    if (m.hp <= 0 || !g.ents.includes(m)) return;
    dealDamage(p, m, st.dm, { heavy: st.heavy });
    play(st.last ? 'finisher' : 'impact', m, m, 1, { col: st.last ? 0xffd257 : cls.col });
    if (st.last && m.hp > 0) { m.st.slow = max(m.st.slow || 0, 1.4); showFloatingText(m, 'Eco', '#ffe46e', 'heavy'); }
    const el = elementForBasic(st.c, st.last);
    if (el && m.hp > 0) applyElement(p, m, el, st.dm);
   });
  }
  return;
 }

 // Melee & Anime Hero Arc Cleave (hits ALL enemies inside the directional arc or 360° finisher!)
 play('slash', p, st.t || hitPoint, st.last ? 1.55 : st.kind === 'dash' ? 1.35 : 1.15, {
  flip: st.step === 2,
  col: slashCol,
 });
 if (st.kind === 'charged' || st.step === 4) {
  play('finisher', p, hitPoint, 1.65, { col: slashCol });
 }

 let hitCount = 0;
 for (const m of g.ents.slice()) {
  if (m.kind !== 'm' || m.hp <= 0) continue;
  const d = distance(p, m);
  if (d > st.hitR) continue;
  const toAng = atan2(m.x - p.x, m.z - p.z);
  const inCone = st.arcHalf >= PI || d <= 1.25 || angleDiff(st.yaw, toAng) <= st.arcHalf;
  if (!inCone || !clearLine(p, m, g.B)) continue;

  hitCount++;
  const tag = st.kind === 'charged' ? '💥' : st.step === 4 ? (style?.tag || '✦') : undefined;
  dealDamage(p, m, st.dm, { heavy: st.heavy, guardBreak: st.kind === 'charged', tag });
  play(st.last ? 'finisher' : 'impact', m, m, 1, { col: slashCol });

  if (m.hp > 0) {
   if (st.kind === 'charged') {
    m.st.shred = max(m.st.shred || 0, 5.0);
    m.st.stun = max(m.st.stun || 0, 1.4);
    interrupt(m);
    launchAir(m, 6.8, 0.80, p);
    showFloatingText(m, 'QUEBRA!', '#ffe46b', 'heavy');
   } else if (st.kind === 'dash') {
    m.st.slow = max(m.st.slow || 0, 1.8);
    knockback(m, p, 0.50);
   } else if (st.step === 4) {
    m.st.slow = max(m.st.slow || 0, 1.6);
    launchAir(m, 5.6, 0.62, p);
    showFloatingText(m, 'ECO 4×', '#ffe46e', 'heavy');
   }
   const el = elementForBasic(st.c, st.last || st.kind === 'charged');
   if (el) applyElement(p, m, el, st.dm);
   // Sasuke/Goku/Jotaro spark visual on Hit 4 & Charged
   if ((st.step === 4 || st.kind === 'charged') && style && ['sasuke', 'goku', 'jotaro'].includes(SKINS[p.sk]?.id)) {
    addLightningArc(p.x, p.mesh.position.y + 1.0, p.z, m.x, m.mesh.position.y + 0.9, m.z, slashCol);
   }
  }
 }

 // Action-RPG Mana-on-Hit: landing manual attacks fuels skills & transformations!
 if (hitCount > 0) {
  const manaGain = st.kind === 'charged' || st.step === 4 ? 4 : 2;
  p.mana = min(p.mm, p.mana + manaGain);
 }

 if (st.kind === 'charged') {
  hitstop(hitCount > 0 ? 0.08 : 0.03);
  shake(0.32, 0.22);
  zoomPunch(-0.10);
  screenFlash('crit', 0.45, 3.0);
  if (hitCount > 0) addUltimateCharge(12);
 } else if (st.step === 4 && hitCount > 0) {
  hitstop(0.062);
  shake(0.26, 0.18);
  zoomPunch(-0.08);
  registerHit('heavy');
 } else if (st.kind === 'dash' && hitCount > 0) {
  hitstop(0.045);
  shake(0.20, 0.15);
  zoomPunch(-0.07);
 }
}

/**
 * Sync the dedicated #atk button's radial charge ring, combo badge & CLASH highlight.
 */
function syncAttackButtonUI() {
 if (typeof document === 'undefined') return;
 const btn = document.getElementById('atk');
 const p = g.P;
 if (!btn || !p) return;

 const clashReady = Boolean(findClashEnemy(p));
 const dashReady = Boolean(p.dashStrikeUntil && g.t <= p.dashStrikeUntil);
 const chgPct = p.charging ? min(1, (p.chargeT || 0) / CHARGE_FULL) : 0;

 btn.classList.toggle('clash-ready', clashReady);
 btn.classList.toggle('dash-ready', !clashReady && dashReady);
 btn.classList.toggle('charging', p.charging && chgPct > 0.08);
 btn.classList.toggle('charged', p.charging && chgPct >= CHARGE_MIN / CHARGE_FULL);

 const arc = btn.querySelector('.atk-arc');
 if (arc) {
  const circ = 2 * PI * 27;
  arc.style.strokeDasharray = circ.toFixed(1);
  arc.style.strokeDashoffset = (circ * (1 - chgPct)).toFixed(1);
 }
 const badge = btn.querySelector('.atk-step');
 if (badge) {
  if (clashReady) badge.textContent = 'CLASH!';
  else if (p.charging && chgPct >= CHARGE_MIN / CHARGE_FULL) badge.textContent = 'SOLTE!';
  else if (dashReady) badge.textContent = 'DASH';
  else if (p.comboUntil && g.t <= p.comboUntil && p.comboStep) badge.textContent = `${p.comboStep}/4`;
  else badge.textContent = '';
 }
}

export function updateCombat(dt,moving){
 const p=g.P,cls=CLASSES[p.cls];
 for(const k of ['evade','dodgeCd','lock'])p[k]=Math.max(0,(p[k]||0)-dt);
 if(p.lunge)advanceLunge(p,dt);
 if(p.strike&&(p.strike.left-=dt)<=0)resolveStrike(p);

 // Hold-to-charge timer
 if(p.charging){
  p.chargeT=min(CHARGE_FULL,(p.chargeT||0)+dt);
  if(!p._chargeCueDone&&p.chargeT>=CHARGE_MIN){
   p._chargeCueDone=true;
   cue('target',null,.45);
  }
 }

 if(moving){p.pursue=false;p.greet=false;if(p.queue?.t&&!inReach(p.queue.t))p.queue=null}
 const t=g.tgt;
 if(t&&(distance(p,t)>15||t.hp<=0||!g.ents.includes(t))){
  g.tgt=null;p.pursue=false;if(p.queue?.t===t)p.queue=null;
 }

 // Process buffered Skill queue
 const q=p.queue;
 if(q){
  if(q.until<g.t||q.cls!==p.cls||(q.t&&g.tgt!==q.t))p.queue=null;
  else if(!p.dash&&!p.strike&&!p.lock&&p.cds[q.i]<=0&&(!q.t||inReach(q.t))){
   p.queue=null;castSkill(q.i);syncAttackButtonUI();return;
  }
 }

 // Process buffered Manual Attack (super snappy combo chaining!)
 if(p.atkBuf){
  if(p.atkBuf.until<g.t){
   p.atkBuf=null;
  }else if(!p.dash&&p.cd<=0&&!p.lock&&!p.strike){
   const b=p.atkBuf;p.atkBuf=null;
   manualAttack(b.kind,b.target);
   syncAttackButtonUI();
   return;
  }
 }

 // Optional pursuit ONLY when walking toward a distant clicked monster or queued skill
 if(g.tgt&&p.pursue&&!p.dash){
  const maxRng=cls.rng===1?2.35:reach(cls);
  if(distance(p,g.tgt)>maxRng||!clearLine(p,g.tgt,g.B)){
   if(!moving&&(p.rp-=dt)<=0){
    p.rp=.27;
    const path=findPath(p.tx,p.tz,g.tgt.tx,g.tgt.tz,p);
    if(path&&path.length>1){path.pop();p.path=path}
    else if(still(p)){p.pursue=false;hint('Caminho bloqueado')}
   }
  }else{
   p.pursue=false;p.path=[];p.stp=0;p.tx=Math.round(p.x);p.tz=Math.round(p.z);
   manualAttack('tap',g.tgt);
  }
 }

 syncAttackButtonUI();
}

export function updateThreat(m,dt){
 const p=g.P;
 if(m.animeDuel)return updateAnimeBossThreat(m,dt);
 if(m.st.stun||m._air||inSafeZone(m.tx,m.tz)||inSafeZone(p.tx,p.tz)){
  interrupt(m);m.path=[];return true;
 }
 if(m.wind){
  const w=m.wind;
  w.left-=dt;
  progress(w);
  if(w.left<=0){
   const hit=impact(w,p);
   const phase2=m.zd?.boss&&m.bossPhase>=2;
   interrupt(m);m.at=1;m.attackDuration=.39;
   // Orc Berserker Double-Strike below 55% HP!
   if(m.k==='orc'&&m.hp<=m.max*0.55&&!m._combo2){
    m._combo2=true;
    m.cd=0.28;
    showFloatingText(m,'🔥 FÚRIA!','#ff7b4a','heavy');
   }else{
    m._combo2=false;
    m.cd=m.K.ac*(phase2?.54:.76);
   }
   play(m.k,m,{x:w.x,z:w.z},w.radius);
   if(phase2){
    m.bossHits=(m.bossHits||0)+1;
    if(m.bossHits%2===0){
     play('so1',m,m,2.6);
     if(distance(m,p)<=3.1&&p.evade<=0&&hit!=='hit'){
      play(p.b.guard?'block':'hurt',p);
      dealDamage(m,p,Math.max(2,Math.round(ri(...m.K.dmg)*0.75)));
     }
    }
   }
   if(hit==='hit'){play(p.b.guard?'block':'hurt',p);dealDamage(m,p,ri(...m.K.dmg))}
   else if(hit==='dodge'||(p.dash&&w.evaded)){
    p.mana=Math.min(p.mm,p.mana+5);
    p.b.counter=4.5;
    registerPerfectDodge();
    addUltimateCharge(22);
    advanceBounty('perfect',1);
    slowMo(0.26,0.54);
    zoomPunch(-0.10);
    shake(0.14,0.14);
    screenFlash('dodge',0.72,2.1);
    showFloatingText(p,'ESQUIVA PERFEITA!','#7effda','counter');
    hint('Esquiva perfeita · +5 mana · Contra-ataque 100% Crítico!');
    play('perfect',p);
   }else showFloatingText(m,'Errou','#fff0c7');
  }
  return true;
 }
 const gap=distance(m,p);
 // ==================== VARIED ENEMY ARCHETYPES (PACK 2) ====================
 // 1. TROLL BRUTE: Stone Shield (shatter with Charged Attack, Clash or Heavy!)
 if(m.k==='troll'&&!m.st.shield&&gap<=5.8&&(m._shieldCd||0)<=g.t&&m.cd<=0.4){
  m.st.shield=5.5;
  m._shieldCd=g.t+13;
  m.path=[];
  play('kn2',m,m,1.4);
  showFloatingText(m,'🛡 ESCUDO!','#7dd3fc','heavy');
  return true;
 }
 // 2. SKELETON DARK ARCHER: Dodgeable mid-range shadow orb (2.8..6.6 tiles)
 if(m.k==='skeleton'&&m.cd<=0&&gap>2.8&&gap<=6.6&&clearLine(m,p,g.B)){
  m.path=[];
  m.mesh.rotation.y=atan2(p.x-m.x,p.z-m.z);
  m.at=1;m.attackDuration=.42;
  m.cd=m.K.ac*1.18;
  play('skeleton',m,p,1.6);
  showFloatingText(m,'🏹 DISPARO!','#c084fc');
  const shotDmg=ri(...m.K.dmg);
  fireProjectile(m,p,0xb874ff,()=>{
   if(!p||p.hp<=0)return;
   if(p.evade>0){
    p.mana=Math.min(p.mm,p.mana+4);
    p.b.counter=3.5;
    registerPerfectDodge();
    addUltimateCharge(14);
    showFloatingText(p,'ESQUIVOU!','#7effda','heavy');
    play('perfect',p);
   }else if(distance(m,p)<=9.5){
    play(p.b.guard?'block':'hurt',p);
    dealDamage(m,p,shotDmg);
   }
  });
  return true;
 }
 // 3. BANDIT ASSASSIN: Rapid forward lunge into telegraphed strike!
 if(m.k==='bandit'&&m.cd<=0&&(m._dashCd||0)<=g.t&&gap>2.4&&gap<=5.0&&clearLine(m,p,g.B)){
  m._dashCd=g.t+5.5;
  m.path=[];
  const ang=atan2(p.x-m.x,p.z-m.z);
  m.mesh.rotation.y=ang;
  const stepDist=min(2.1,gap-1.15);
  const nx=m.x+sin(ang)*stepDist, nz=m.z+cos(ang)*stepDist;
  if(!isBlocked(nx,nz)&&!inSafeZone(Math.round(nx),Math.round(nz))){
   m.x=nx;m.z=nz;m.tx=Math.round(nx);m.tz=Math.round(nz);
   m.mesh.position.set(m.x,g.getHeightAt(m.x,m.z),m.z);
  }
  play('dodge',m,p,1.2);
  showFloatingText(m,'⚡ BOTE!','#ffb866');
  m.wind=warning(m,p);signal(m.wind);cue('warning',m);
  return true;
 }
 const adjacent=Math.max(Math.abs(p.tx-m.tx),Math.abs(p.tz-m.tz))<=1;
 if((gap<=profiles[m.k][3]||adjacent&&gap<=2.13)&&clearLine(m,p,g.B)){
  if(!still(m))return true;
  m.path=[];
  if(m.cd<=0){
   m.mesh.rotation.y=atan2(p.x-m.x,p.z-m.z);
   m.wind=warning(m,p);signal(m.wind);cue('warning',m);
  }
  return true;
 }
 return false;
}
