import {travelers,travelerRig} from './anime.js';
import {portraits} from './portraits.js';
import {effect} from '../resonance/effects.js';
import {ANIME_ROSTER,ANIME_IDS} from '../combat/animePowers.js';
import {xpToNext} from '../combat/seaProgression.js';
/**
 * Player Entity & Character System
 * Classes, skills, stats, equipment, leveling, replay
 */

import * as THREE from 'three';
import { CONFIG, GAME_IDENTITY } from '../core/config.js';
import { gameState } from '../core/gameState.js';
import { buildImprovedRig, disposeActor } from './characterModels.js';

// Class definitions (Rebalanced V12.5: faster mana flow, distinct class scaling)
export const CLASSES = {
    kn: {
        n: 'Cavaleiro',
        d: 'Corpo a corpo, muita vida',
        hp: 115,
        up: 22,
        rng: 1,
        dmg: [5, 9],
        col: 0xd04a3a,
        cloth: 0x8a2f2f,
        cape: 0x6d1f1f,
        w: 'sword',
        sh: 'shield',
        mp: 55,
        mu: 7,
        mr: 2.6,
    },
    pa: {
        n: 'Paladino',
        d: 'Arco, alcance 5',
        hp: 92,
        up: 17,
        rng: 5,
        dmg: [4, 8],
        col: 0xe0b93f,
        cloth: 0x6b7a3a,
        sh: 'bow',
        sw: 1,
        pc: 0xd9c9a0,
        mp: 70,
        mu: 9,
        mr: 3.0,
    },
    so: {
        n: 'Feiticeiro',
        d: 'Fogo em área, frágil',
        hp: 75,
        up: 14,
        rng: 5,
        dmg: [6, 11],
        col: 0xff7a2a,
        cloth: 0x6a2fa8,
        w: 'fire',
        sw: 1,
        pc: 0xff7a2a,
        mp: 110,
        mu: 15,
        mr: 4.2,
    },
    dr: {
        n: 'Druida',
        d: 'Gelo e cura',
        hp: 86,
        up: 16,
        rng: 4,
        dmg: [4, 8],
        col: 0x7de8ff,
        cloth: 0x2f7a52,
        w: 'ice',
        sw: 1,
        pc: 0x7de8ff,
        mp: 100,
        mu: 13,
        mr: 3.8,
    },
};

// Powers: 3 per class (keys 1, 2, 3). t: hit | aoe | heal | buff
export const POWERS = {
    kn: [
        { n: 'Golpe brutal', cd: 5, mp: 14, t: 'hit', m: 2.15 },
        { n: 'Grito de guerra', cd: 10, mp: 18, t: 'aoe', self: 1, r: 3.4, m: 0.95, st: ['stun', 2.2] },
        { n: 'Escudo de ferro', cd: 16, mp: 20, t: 'buff', b: 'guard', s: 7 },
    ],
    pa: [
        { n: 'Tiro certeiro', cd: 4.5, mp: 14, t: 'hit', m: 2.15 },
        { n: 'Chuva de flechas', cd: 9, mp: 22, t: 'aoe', r: 2.6, m: 1.45 },
        { n: 'Passo veloz', cd: 12, mp: 14, t: 'buff', b: 'haste', s: 7 },
    ],
    so: [
        { n: 'Bola de fogo', cd: 4.5, mp: 14, t: 'hit', m: 1.85, st: ['burn', 4.5] },
        { n: 'Explosão', cd: 7.5, mp: 26, t: 'aoe', r: 2.8, m: 1.80 },
        { n: 'Fúria arcana', cd: 15, mp: 22, t: 'buff', b: 'rage', s: 9 },
    ],
    dr: [
        { n: 'Raio de gelo', cd: 4.5, mp: 14, t: 'hit', m: 1.85, st: ['slow', 4.5] },
        { n: 'Cura', cd: 7.5, mp: 22, t: 'heal', f: 0.45 },
        { n: 'Nova gélida', cd: 10, mp: 26, t: 'aoe', self: 1, r: 3.4, m: 1.25, st: ['slow', 4.5] },
    ],
};

// Skin tones
export const SKINS = [
    { n: 'Claro', s: 0xf0c8a0, h: 0x5a3b22 },
    { n: 'Moreno', s: 0xc58c5a, h: 0x1d1410 },
    { n: 'Escuro', s: 0x7a4a2e, h: 0x111111 },
    { n: 'Ruivo', s: 0xf3d2b8, h: 0xb5471f },
    { n: 'Orc', s: 0x6f9a55, h: null, sc: 1.08 },
    // Original Vilarrubra HTML portrait skins, stored locally under assets/ui/.
    ...['Shikamaru', 'Respira', 'Seios', 'Impostor', 'Turma 1', 'Turma 2', 'Turma 3', 'Turma 4']
      .map((n, f) => ({ n, s: 0xe0b890, h: 0x2b2019, f })),
    ...travelers,
];

// Armor tiers
export const ARMORS = [
    { n: 'Túnica', k: '', c: 0, def: 0, cost: 0 },
    { n: 'Couro', k: 'couro', c: 0x7a5230, def: 1, cost: 60 },
    { n: 'Cota de malha', k: 'malha', c: 0x9aa3ad, def: 3, cost: 160 },
    { n: 'Placas', k: 'placas', c: 0xd2d7de, def: 5, cost: 320 },
];

export function buildRig({s=1,...opts}) {
    return buildImprovedRig({...opts,scale:s});
}

/**
 * Create player entity
 */
export function createPlayer() {
    const P = {
        kind: 'p',
        name: 'Aventureiro',
        tx: 34,
        tz: 35,
        x: 34,  // Initialize actual position from target
        z: 35,  // Initialize actual position from target
        mesh: new THREE.Group(),
        cls: 'kn',
        sk: 0,
        ar: 0,
        cds: [0, 0, 0],
        b: {}, // buffs
        rl: 0, // replay learned
        rc: 0, // replay cooldown
        mana: CLASSES.kn.mp,
        mm: CLASSES.kn.mp,
        hp: CLASSES.kn.hp,
        max: CLASSES.kn.hp,
        lv: 1,
        xp: 0,
        gold: 0,
        bonus: 0, // weapon bonus damage
        reg: 0,
        at: 0,
        bt: 0,
        ph: 0,
        fl: 0,
        fv: 0,
        st: {},
        vx: 0,
        vz: 0,
        spd: 0,
        stp: 0,
        path: [],
        greet: false,
        rp: 0,
        cd: 0,
        kc: '',
        rk: 0,
        tag: null,
        bar: null,
    };
    return P;
}

/**
 * Apply class and skin to player
 */
export function applyAppearance(P) {
    const c = CLASSES[P.cls];
    const s = SKINS[P.sk];
    const y = P.mesh.rotation.y;
    gameState.scene.remove(P.mesh);
    disposeActor(P.mesh);
    
    const role=({kn:'knight',pa:'ranger',so:'mage',dr:'druid'})[P.cls];
    P.mesh = s.id ? travelerRig(s,role,P.ar) : buildRig({
        skin: s.s,
        hair: s.h,
        cloth: c.cloth,
        pants: 0x3d3a52,
        cape: c.cape,
        armor: P.ar,
        w: P.cls === 'pa' ? 'bow' : (P.cls === 'so' || P.cls === 'dr') ? 'staff' : c.w,
        sh: P.cls === 'pa' ? null : c.sh,
        role,
        sw: c.sw,
        s: s.sc,
        face: s.f,
    });
    const worldScale = s.id ? 0.54 : 0.72;
    P.mesh.scale.multiplyScalar(worldScale);
    if (P.mesh.userData.r) P.mesh.userData.r.height *= worldScale;
    P.mesh.userData.e = P;
    P.mesh.rotation.y = y;
    P.mesh.position.set(P.x, gameState.getHeightAt(P.x, P.z), P.z);
    P.fv = 0;
    gameState.scene.add(P.mesh);
    P.g = P.mesh; // Store mesh reference as 'g' like original
    
    // Update animator rig reference if animator exists
    if (P.animator && P.mesh.userData.r) {
        P.animator.bindRig(P.mesh.userData.r, P);
    }
}

/**
 * Update skill UI
 */
export function updateSkillUI() {
    gameState.refreshSkills?.();
}

/**
 * Set player class and skin
 */
export function setClass(cls, sk) {
    const P = gameState.P;
    if (gameState.started && P.cls === cls) {
        P.sk = sk;
        applyAppearance(P);
        updateSkillUI();
        gameState._syncUltUI?.();
        return;
    }
    const health = P.hp / P.max, energy = P.mana / P.mm;
    P.cls = cls;
    P.sk = sk;
    const c = CLASSES[cls];
    P.max = c.hp + (P.lv - 1) * c.up;
    P.hp = gameState.started ? Math.max(1, Math.floor(health * P.max)) : P.max;
    P.mm = c.mp + (P.lv - 1) * c.mu;
    P.mana = gameState.started ? energy * P.mm : P.mm;
    if (P.tag) P.tag.firstChild.nodeValue = c.n;
    applyAppearance(P);
    updateSkillUI();
    updateHUD();
    gameState._syncUltUI?.();
}

/**
 * Update HUD
 */
export function updateHUD() {
    const P = gameState.P;
    const c = CLASSES[P.cls];
    document.getElementById('hpt').textContent = Math.max(0, P.hp) + ' / ' + P.max;
    document.getElementById('hpb').style.width = Math.max(0, P.hp / P.max * 100) + '%';
    document.getElementById('lv').textContent = P.lv;
    document.getElementById('gd').textContent = P.gold;
    document.getElementById('xpb').style.width = Math.min(100, (P.xp / xpToNext(P.lv)) * 100) + '%';
    document.getElementById('arm').textContent = ARMORS[P.ar].n + ' (+' + ARMORS[P.ar].def + ')';
    document.getElementById('mpb').style.width = (P.mana / P.mm) * 100 + '%';
}

/**
 * Character creator UI
 */
export function buildCharacterCreatorUI() {
    const clsContainer = document.getElementById('cls');
    clsContainer.innerHTML = Object.entries(CLASSES).map(([k, c]) => 
        `<button data-k='${k}' class='${k === gameState.P.cls ? 'on' : ''}'><b>${c.n}</b><br>${c.d}</button>`
    ).join('');
    
    const cls=CLASSES[gameState.P.cls];
    const active=SKINS[gameState.P.sk], start=SKINS.length-travelers.length;
    const animeMeta=active?.id?ANIME_ROSTER[active.id]:null;
    if(animeMeta){
      document.getElementById('loadout').innerHTML=
        `<b style="color:${animeMeta.accent}">⚡ ${animeMeta.fullName}</b> · ${gameState.P.max} vida · ${gameState.P.mm} mana<br>`+
        animeMeta.skills.map(a=>a.n).join(' · ')+` · <b>Ult: ${animeMeta.ultimate.name.split(':').pop().trim()}</b>`;
    }else{
      document.getElementById('loadout').innerHTML='<b>'+cls.n+'</b> · '+gameState.P.max+' de vida · '+gameState.P.mm+' de mana<br>'+POWERS[gameState.P.cls].map(a=>a.n).join(' · ');
    }
    const sknContainer = document.getElementById('skn');
    const defaultShelf=animeMeta?'shonen':(gameState.started && !active.id ? 'classic' : 'shonen');
    const shelf=gameState.shelf ?? defaultShelf;
    document.querySelectorAll('[data-shelf]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.shelf===shelf)));
    const row=document.getElementById('travelers');
    row.hidden=shelf==='classic';
    row.classList.toggle('shonen-grid',shelf==='shonen');
    sknContainer.hidden=shelf!=='classic';
    if(shelf==='shonen'){
      const shonenList=travelers.filter(v=>ANIME_IDS.includes(v.id));
      row.innerHTML=shonenList.map(v=>{
        const i=travelers.indexOf(v), meta=ANIME_ROSTER[v.id];
        return `
        <button class="shonen-card" data-s="${start+i}" aria-pressed="${active===v}" style="--ac:${meta.accent}" title="${meta.fullName} · Poderes Exclusivos">
          <img src="${portraits[i]}" width="58" height="58" alt="" draggable="false">
          <div class="sc-info">
            <b>${v.n}</b>
            <span class="sc-badge">${meta.badge}</span>
            <small>${meta.skills.map(s=>s.n).join(' · ')}</small>
          </div>
        </button>`;
      }).join('');
    }else if(shelf==='anime'){
      const hinariaList=travelers.filter(v=>!ANIME_IDS.includes(v.id));
      row.innerHTML=hinariaList.map(v=>{
        const i=travelers.indexOf(v);
        return `
        <button data-s="${start+i}" aria-pressed="${active===v}" title="${v.title}">
          <img src="${portraits[i]}" width="54" height="54" alt="" draggable="false">${v.n}
        </button>`;
      }).join('');
    }
    document.getElementById('costume').textContent=animeMeta
      ? `${animeMeta.fullName} · ${animeMeta.series} (Poderes & Transformação ativos!)`
      : active.id ? active.n+' · '+active.title : 'Visual clássico · '+active.n;
    document.getElementById('go').textContent=gameState.started?'Voltar ao jogo':'Jogar';
    sknContainer.innerHTML = SKINS.slice(0,start).map((s, i) =>
        `<button data-s='${i}' aria-label='${s.n}' aria-pressed='${i===gameState.P.sk}' title='${s.n}' class='sw ${i === gameState.P.sk ? 'on' : ''}' style='${s.f != null ? 'background:var(--p' + s.f + ') center/cover' : 'background:linear-gradient(135deg,#' + s.s.toString(16).padStart(6, '0') + ' 55%,#' + (s.h ?? s.s).toString(16).padStart(6, '0') + ' 55%)'}'></button>`
    ).join('');
}

/**
 * Floating damage/heal text
 */
export function showFloatingText(entity, text, color, kind = 'normal') {
    const d = document.createElement('div');
    d.className = kind && kind !== 'normal' ? 'fl ' + kind : 'fl';
    d.textContent = text;
    d.style.color = color;
    document.getElementById('ov').appendChild(d);
    const big = kind === 'crit' || kind === 'counter';
    gameState.fl.push({
        d, x: entity.x, z: entity.z, t: 0,
        dur: big ? 1.25 : 1.05,
        kind,
        h: (entity.mesh?.userData.r?.height || 1.35) + .42,
        side: (gameState.fl.length % 2 ? 1 : -1) * (0.7 + (gameState.fl.length % 3) * 0.25),
        vx: (gameState.fl.length % 2 ? 1 : -1) * (big ? 34 : 24),
        vy: big ? 132 : 96,
    });
}

// Navigation feedback shares the dynamic effects batch.
export function spawnEffect(point){effect('click',point)}
