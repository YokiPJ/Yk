/**
 * Pack 10 — Sessão Anime: Poderes Exclusivos, Transformações & Ultimates
 * Personagens jogáveis na Sessão Anime:
 * - Naruto: [1] Rasengan · [2] Kage Bunshin · [3] Modo Kurama (KCM) · [X] Rasenshuriken
 * - Luffy:  [1] Red Hawk · [2] Gomu Gatling · [3] Gear 5 (Nika) · [X] Bajrang Gun
 * - Goku:   [1] Kamehameha · [2] Teletransporte · [3] Super Saiyajin · [X] Genki Dama
 * - Zoro:   [1] Oni Giri · [2] Tatsumaki · [3] Rei do Inferno (Asura) · [X] Sanzen Sekai
 * - Sasuke: [1] Chidori · [2] Amaterasu · [3] Susanoo · [X] Flecha de Indra
 * - Jotaro: [1] Star Finger · [2] Ora Ora Rush · [3] Star Platinum: The World · [X] Ora Supremo
 */
import { gameState as g } from '../core/gameState.js';
import { CLASSES, SKINS, showFloatingText } from '../player/player.js';
import { cue, rankTone } from '../resonance/audio.js';
import { play } from '../resonance/effects.js';
import { hitstop, slowMo, shake, zoomPunch, screenFlash, knockback } from './juice.js';
import { getRelicBonuses, advanceBounty, addLightningArc } from './progression.js';
import { getTowerBonuses } from './tower.js';
import { getForgeBonuses, applyElement } from './forgeAndElements.js';
import { getMasteryBonuses } from './seaProgression.js';
import { interrupt } from './cues.js';
import { distance, clearLine } from './rhythm.js';

const { sin, cos, max, min, hypot, PI } = Math;
const TAU = PI * 2;
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

// Custom SVG path glyphs for Anime skills (rendered inside #hot buttons)
export const ANIME_GLYPHS = {
    rasengan:   'M15 5a10 10 0 1 1-7.5 3.4M15 8a7 7 0 1 1-5 2.2M15 11.5a3.5 3.5 0 1 1-2.5 1M15 2l2 4M28 15l-4 2M15 28l-2-4M2 15l4-2',
    bunshin:    'M15 5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 0 1 0-7ZM9 26v-5a6 6 0 0 1 12 0v5M6 9a2.5 2.5 0 1 1 0 5M3 24v-4a4 4 0 0 1 4-4M24 9a2.5 2.5 0 1 0 0 5M27 24v-4a4 4 0 0 0-4-4',
    kurama:     'M5 6l5 7l5-3l5 3l5-7l-2 12l-8 8l-8-8ZM11 16l3 2M19 16l-3 2M15 20v3',
    redhawk:    'M4 21l8-4l5-8l8-4l-3 9l4 4l-9 3l-5 6ZM14 14l5-4',
    gatling:    'M5 10h9l3 2l-3 2H5ZM11 16h11l3 2l-3 2H11ZM7 22h10l3 2l-3 2H7ZM21 6l5 3l-5 3',
    gear5:      'M8 21a5 5 0 0 1 1-9.8A6.5 6.5 0 0 1 21 10a4.5 4.5 0 0 1 1 8.9ZM11 15l4-5l-1 4h4l-4 5l1-4Z',
    kame:       'M4 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0ZM11 12h16M11 15h17M11 18h16M23 9l4 6l-4 6',
    teleport:   'M15 3v6M15 21v6M3 15h6M21 15h6M7 7l4 4M19 19l4 4M23 7l-4 4M11 19l-4 4M15 11a4 4 0 1 0 .01 0',
    ssj:        'M15 3l4 8l6-3l-2 8l5 3l-6 4l-7 4l-7-4l-6-4l5-3l-2-8l6 3Z',
    onigiri:    'M4 24L26 6M6 6L24 24M15 3v24',
    tatsumaki:  'M6 8c6-3 18-3 18 2c0 4-14 3-14 7c0 4 12 3 12 7c0 3-8 4-13 3',
    asura:      'M5 24l9-9M25 24l-9-9M15 3v18M8 9l7-4l7 4M6 16l9 3l9-3',
    chidori:    'M18 2L8 14h6l-3 14 12-15h-7ZM6 8l3 2M24 20l-3-2M5 19l4-2M23 9l-4 2',
    amaterasu:  'M15 3c7 5 3 10 8 11l2-4c8 15-5 19-10 15Q4 20 9 11l2 3q4-4 4-11ZM12 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0Z',
    susanoo:    'M15 3v24M7 8c4 2 12 2 16 0M6 14c5 2 13 2 18 0M8 20c4 2 10 2 14 0M11 4l4-2 4 2',
    starfinger: 'M4 17l13-6 9-5-5 9-13 6ZM19 7l5-3M22 10l4-1M17 5l1-4',
    oraora:     'M5 9h8l3 2-3 2H5ZM12 15h10l3 2-3 2H12ZM6 21h9l3 2-3 2H6ZM21 6l5 3-5 3',
    theworld:   'M15 4a11 11 0 1 1 0 22a11 11 0 1 1 0-22ZM15 8v7l5 3M15 2v2M15 26v2M2 15h2M26 15h2',
};

/**
 * Registry of all playable Anime Section characters.
 */
export const ANIME_ROSTER = {
    naruto: {
        id: 'naruto',
        name: 'Naruto',
        fullName: 'Naruto Uzumaki',
        series: 'Shinobi · Sessão Anime',
        badge: '🦊 Modo Kurama',
        accent: '#ff9b2e',
        transformId: 'kcm',
        transformName: 'MODO KURAMA',
        transformSub: 'MANTO DE CHAKRA DA NOVE CAUDAS · +55% DANO · +35% VEL',
        transformIcon: '🦊',
        transformHex: '#ffae2b',
        transformDur: 15,
        skills: [
            {
                n: 'Rasengan',
                cd: 4.5, mp: 14, t: 'hit', r: 2.3, range: 4.8, m: 2.05,
                ico: 'rasengan', col: '#5ce8ff',
                desc: 'Avança com esfera espiral de chakra (205% dano + área + Raio)',
            },
            {
                n: 'Kage Bunshin',
                cd: 8.5, mp: 20, t: 'aoe', self: 1, r: 4.8, m: 1.55,
                ico: 'bunshin', col: '#ffad42',
                desc: 'Invoca 3 clones das sombras que cercam e explodem inimigos próximos',
            },
            {
                n: 'Modo Kurama',
                cd: 18, mp: 24, t: 'buff', b: 'kurama', s: 15,
                ico: 'kurama', col: '#ff7b1c',
                desc: 'Transformação KCM por 15 s (+55% dano, +35% vel, cura e Odama Rasengan)',
            },
        ],
        ultimate: {
            name: 'FUUTON: RASENSHURIKEN',
            sub: 'SHURIKEN ESPIRAL DE VENTO · VÓRTICE CORTANTE EM ÁREA',
            icon: '🌀', hex: '#63f0ff', col: 0x5ceeff, core: 0xffffff,
            radius: 5.6, waves: 3, mult: 2.35, elem: 'electro',
        },
    },
    luffy: {
        id: 'luffy',
        name: 'Luffy',
        fullName: 'Monkey D. Luffy',
        series: 'Pirata · Sessão Anime',
        badge: '☁ Gear 5 Nika',
        accent: '#ff4252',
        transformId: 'gear5',
        transformName: 'GEAR 5 · DEUS DO SOL',
        transformSub: 'TAMBORES DA LIBERTAÇÃO · +55% DANO · -30% DANO RECEBIDO',
        transformIcon: '☁',
        transformHex: '#e6f0ff',
        transformDur: 15,
        skills: [
            {
                n: 'Red Hawk',
                cd: 4.5, mp: 14, t: 'hit', r: 2.4, range: 5.6, m: 2.10,
                ico: 'redhawk', col: '#ff5d38',
                desc: 'Braço elástico em chamas à distância (210% dano + Queimadura + Fogo)',
            },
            {
                n: 'Gomu Gatling',
                cd: 8, mp: 20, t: 'aoe', self: 1, r: 4.0, m: 0.56,
                ico: 'gatling', col: '#ffba49',
                desc: 'Rajada de 5 ondas de socos ultrarrápidos em área + combo acelerado',
            },
            {
                n: 'Gear 5',
                cd: 18, mp: 24, t: 'buff', b: 'gear5', s: 15,
                ico: 'gear5', col: '#d9c4ff',
                desc: 'Desperta Nika por 15 s (+55% dano, +40% vel, -30% dano e Haki do Rei)',
            },
        ],
        ultimate: {
            name: 'GOMU GOMU NO BAJRANG GUN',
            sub: 'PUNHO COLOSSAL DO DEUS DO SOL · HAKI DO REI SUPREMO',
            icon: '☁', hex: '#ff5e6c', col: 0xff3b4e, core: 0xffffff,
            radius: 5.9, waves: 3, mult: 2.45, elem: 'pyro',
        },
    },
    goku: {
        id: 'goku',
        name: 'Goku',
        fullName: 'Son Goku',
        series: 'Saiyajin · Sessão Anime',
        badge: '⚡ Super Saiyajin',
        accent: '#ffd845',
        transformId: 'ssj',
        transformName: 'SUPER SAIYAJIN',
        transformSub: 'AURA DOURADA LENDÁRIA · +60% DANO · +40% VEL · +22% CRÍT',
        transformIcon: '⚡',
        transformHex: '#ffe14a',
        transformDur: 15,
        skills: [
            {
                n: 'Kamehameha',
                cd: 4.5, mp: 15, t: 'hit', r: 2.2, range: 6.6, m: 2.15,
                ico: 'kame', col: '#5ce8ff',
                desc: 'Feixe perfurante de Ki que atravessa inimigos em linha (215% dano + Raio)',
            },
            {
                n: 'Teletransporte',
                cd: 7, mp: 14, t: 'aoe', self: 1, r: 2.8, range: 8.5, m: 1.75,
                ico: 'teleport', col: '#ffe266',
                desc: 'Shunkan Idou instantâneo no alvo com choque, stun e próximo golpe 100% Crítico',
            },
            {
                n: 'Super Saiyajin',
                cd: 18, mp: 24, t: 'buff', b: 'ssj', s: 15,
                ico: 'ssj', col: '#ffd238',
                desc: 'Transformação SSJ por 15 s (cabelo dourado, +60% dano, +40% vel e Super Kamehameha)',
            },
        ],
        ultimate: {
            name: 'GENKI DAMA',
            sub: 'ESFERA DE ENERGIA DO PLANETA · IMPACTO COLOSSAL EM ÁREA',
            icon: '☄', hex: '#6ef2ff', col: 0x56dcff, core: 0xffffff,
            radius: 6.2, waves: 3, mult: 2.55, elem: 'electro',
        },
    },
    zoro: {
        id: 'zoro',
        name: 'Zoro',
        fullName: 'Roronoa Zoro',
        series: 'Santoryu · Sessão Anime',
        badge: '⚔ Rei do Inferno',
        accent: '#49e07c',
        transformId: 'asura',
        transformName: 'REI DO INFERNO · ENMA',
        transformSub: 'HAKI DO REI + CHAMAS ESMERALDA · +60% DANO · +25% CRÍT',
        transformIcon: '⚔',
        transformHex: '#5eff96',
        transformDur: 15,
        skills: [
            {
                n: 'Oni Giri',
                cd: 4.5, mp: 14, t: 'hit', r: 2.4, range: 5.2, m: 2.10,
                ico: 'onigiri', col: '#5eff96',
                desc: 'Avanço cortante Santoryu em X que rasga o alvo (210% dano + Fogo/Sangramento)',
            },
            {
                n: 'Tatsumaki',
                cd: 8, mp: 20, t: 'aoe', self: 1, r: 4.5, m: 0.68,
                ico: 'tatsumaki', col: '#a878ff',
                desc: 'Tornado do Dragão em 4 ondas cortantes ao redor do Zoro + lentidão/Gelo',
            },
            {
                n: 'Rei do Inferno',
                cd: 18, mp: 24, t: 'buff', b: 'asura', s: 15,
                ico: 'asura', col: '#47db78',
                desc: 'Desperta Enma + Haki do Rei por 15 s (+60% dano, +25% crít e Rengoku Oni Giri)',
            },
        ],
        ultimate: {
            name: 'SANTORYU: SANZEN SEKAI',
            sub: 'TRÊS MIL MUNDOS · CORTES SUPREMOS DE ENMA EM ÁREA',
            icon: '⚔', hex: '#5eff96', col: 0x3ee878, core: 0xc97cff,
            radius: 5.8, waves: 3, mult: 2.48, elem: 'pyro',
        },
    },
    sasuke: {
        id: 'sasuke',
        name: 'Sasuke',
        fullName: 'Sasuke Uchiha',
        series: 'Uchiha · Sessão Anime',
        badge: '👁 Susanoo',
        accent: '#a855f7',
        transformId: 'susanoo',
        transformName: 'SUSANOO · RINNEGAN',
        transformSub: 'COSTELAS ESPECTRAIS + AMATERASU · +60% DANO · -25% DANO RECEBIDO',
        transformIcon: '👁',
        transformHex: '#c084fc',
        transformDur: 15,
        skills: [
            {
                n: 'Chidori',
                cd: 4.5, mp: 14, t: 'hit', r: 2.3, range: 5.8, m: 2.15,
                ico: 'chidori', col: '#7dd3fc',
                desc: 'Investida relâmpago mil pássaros que perfura e atordoa (215% dano + Raio)',
            },
            {
                n: 'Amaterasu',
                cd: 8, mp: 20, t: 'aoe', self: 1, r: 4.4, m: 1.65,
                ico: 'amaterasu', col: '#d946ef',
                desc: 'Chamas negras inextinguíveis ao redor que queimam por 6 s e quebram defesa',
            },
            {
                n: 'Susanoo',
                cd: 18, mp: 24, t: 'buff', b: 'susanoo', s: 15,
                ico: 'susanoo', col: '#a855f7',
                desc: 'Desperta Rinnegan + Costelas e Garra 3D do Susanoo por 15 s (+60% dano e -25% dano)',
            },
        ],
        ultimate: {
            name: 'FLECHA DE INDRA',
            sub: 'RELÂMPAGO DIVINO DO SUSANOO · IMPACTO CATACLÍSMICO',
            icon: '⚡', hex: '#c084fc', col: 0xa855f7, core: 0x7dd3fc,
            radius: 6.0, waves: 3, mult: 2.55, elem: 'electro',
        },
    },
    jotaro: {
        id: 'jotaro',
        name: 'Jotaro',
        fullName: 'Jotaro Kujo',
        series: 'Stardust · Sessão Anime',
        badge: '⭐ Star Platinum',
        accent: '#6366f1',
        transformId: 'starplatinum',
        transformName: 'STAR PLATINUM: THE WORLD',
        transformSub: 'TEMPO PARADO + STAND 3D · +60% DANO · +35% CRÍT',
        transformIcon: '⭐',
        transformHex: '#818cf8',
        transformDur: 15,
        skills: [
            {
                n: 'Star Finger',
                cd: 4.5, mp: 14, t: 'hit', r: 2.2, range: 6.2, m: 2.10,
                ico: 'starfinger', col: '#38bdf8',
                desc: 'Estocada perfurante de longo alcance do Star Platinum (210% dano + Stun)',
            },
            {
                n: 'Ora Ora Rush',
                cd: 8, mp: 20, t: 'aoe', self: 1, r: 4.2, m: 0.58,
                ico: 'oraora', col: '#a855f7',
                desc: 'Rajada de 5 ondas ultrarrápidas de socos "ORA ORA ORA!" em área',
            },
            {
                n: 'The World',
                cd: 18, mp: 24, t: 'buff', b: 'starplatinum', s: 15,
                ico: 'theworld', col: '#818cf8',
                desc: 'Invoca Star Platinum em 3D e PARA O TEMPO por 3,5 s (+60% dano e +35% crít)',
            },
        ],
        ultimate: {
            name: 'STAR PLATINUM: ORA SUPREMO',
            sub: 'TEMPO PARADO · BARRAGEM DE PUNHOS E SMASH DE IMPACTO',
            icon: '⭐', hex: '#818cf8', col: 0x7c3aed, core: 0x38bdf8,
            radius: 5.8, waves: 3, mult: 2.52, elem: 'electro',
        },
    },
};

export const ANIME_IDS = Object.keys(ANIME_ROSTER);

let deps = {};
let activeForm = null; // { heroId, id, left, maxDur, healTick }
const activeFX = [];
let formDom = null;

export function getActiveAnimeHero(P = g.P) {
    if (!P) return null;
    const sk = SKINS[P.sk];
    if (!sk?.id || !ANIME_ROSTER[sk.id]) return null;
    return ANIME_ROSTER[sk.id];
}

export function getHeroPowers(P = g.P) {
    const hero = getActiveAnimeHero(P);
    return hero ? hero.skills : null;
}

export function getAnimeUltimateMeta(P = g.P) {
    const hero = getActiveAnimeHero(P);
    return hero ? hero.ultimate : null;
}

export function isTransformed(id = null) {
    if (!activeForm || activeForm.left <= 0) return false;
    return id ? activeForm.id === id : true;
}

export function getAnimeFormBonuses() {
    if (!activeForm || activeForm.left <= 0) {
        return { dmgMult: 0, moveSpeed: 0, critBonus: 0, dmgReduce: 0, emissive: 0, id: null };
    }
    // Rebalanced V12.5: distinct archetypes, single clean multiplier (no double-dipping!)
    if (activeForm.id === 'kcm') {
        return { dmgMult: 0.34, moveSpeed: 0.36, critBonus: 0.16, dmgReduce: 0.14, emissive: 0x1e0e00, id: 'kcm' };
    }
    if (activeForm.id === 'gear5') {
        return { dmgMult: 0.32, moveSpeed: 0.38, critBonus: 0.15, dmgReduce: 0.28, emissive: 0x000000, id: 'gear5' };
    }
    if (activeForm.id === 'ssj') {
        return { dmgMult: 0.42, moveSpeed: 0.38, critBonus: 0.20, dmgReduce: 0.16, emissive: 0x100b00, id: 'ssj' };
    }
    if (activeForm.id === 'asura') {
        return { dmgMult: 0.38, moveSpeed: 0.32, critBonus: 0.28, dmgReduce: 0.16, emissive: 0x05140a, id: 'asura' };
    }
    if (activeForm.id === 'susanoo') {
        return { dmgMult: 0.36, moveSpeed: 0.30, critBonus: 0.20, dmgReduce: 0.26, emissive: 0x140826, id: 'susanoo' };
    }
    if (activeForm.id === 'starplatinum') {
        return { dmgMult: 0.38, moveSpeed: 0.34, critBonus: 0.30, dmgReduce: 0.20, emissive: 0x0c0e29, id: 'starplatinum' };
    }
    return { dmgMult: 0, moveSpeed: 0, critBonus: 0, dmgReduce: 0, emissive: 0, id: null };
}

export function applyTransformToRig(r, formId) {
    if (!r?.tf) return;
    const on = Boolean(formId && r.tf.id === formId);
    if (r._appliedTf === on) return;
    r._appliedTf = on;

    // 1. Toggle base vs transformed 3D meshes
    for (const part of r.tf.hideParts) part.visible = !on;
    for (const part of r.tf.showParts) part.visible = on;

    // 2. Swap albedo colors cleanly
    for (const { mat, col } of r.tf.swapColor) {
        if (!mat) continue;
        mat.vertexColors = !on;
        mat.color.setHex(on ? col : 0xffffff);
        mat.needsUpdate = true;
    }

    // 3. Swap facial expression texture
    if (r.expression && r.expression.transformed) {
        r.expression.resting = on ? r.expression.transformed : r.expression.baseResting;
        r.expression.active = on ? r.expression.transformed : r.expression.baseActive;
        if (r.expression.face?.material) {
            r.expression.face.material.map = r.expression.resting;
            r.expression.face.material.needsUpdate = true;
        }
    }

    // 4. Luffy Straw Hat: sling cleanly onto his lower-mid back during Gear 5
    if (r.strawHat && r.head && r.chest) {
        if (on && r.strawHat.parent !== r.chest) {
            r.chest.add(r.strawHat);
            r.strawHat.scale.setScalar(0.62);
            r.strawHat.position.set(0, 0.25, -0.20);
            r.strawHat.rotation.set(-1.42, 0, 0);
        } else if (!on && r.strawHat.parent !== r.head) {
            r.head.add(r.strawHat);
            r.strawHat.scale.setScalar(1);
            r.strawHat.position.set(0, 0.186, -0.015);
            r.strawHat.rotation.set(-0.201, 0, 0);
        }
    }
}

function syncTransformMeshVisuals(formId) {
    const r = g.P?.mesh?.userData?.r;
    if (r) applyTransformToRig(r, formId);
}

function ensureFormDOM() {
    if (formDom) return formDom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    const pill = document.createElement('div');
    pill.id = 'animeFormBar';
    pill.hidden = true;
    pill.innerHTML = `
        <span class="af-ico" id="afIco">🦊</span>
        <div class="af-info">
            <b id="afName">MODO KURAMA</b>
            <div class="af-track"><i id="afFill"></i></div>
        </div>
        <strong id="afSec">15s</strong>
    `;
    ov.appendChild(pill);
    formDom = {
        pill,
        ico: pill.querySelector('#afIco'),
        name: pill.querySelector('#afName'),
        fill: pill.querySelector('#afFill'),
        sec: pill.querySelector('#afSec'),
    };
    return formDom;
}

function syncFormUI() {
    const d = ensureFormDOM();
    if (!d) return;
    if (!activeForm || activeForm.left <= 0) {
        d.pill.hidden = true;
        return;
    }
    const hero = ANIME_ROSTER[activeForm.heroId];
    d.pill.hidden = false;
    d.pill.style.setProperty('--ac', hero?.transformHex || '#ffd24a');
    d.pill.className = 'af-' + activeForm.id;
    d.ico.textContent = hero?.transformIcon || '✦';
    d.name.textContent = hero?.transformName || 'TRANSFORMAÇÃO';
    d.fill.style.width = max(0, min(100, (activeForm.left / activeForm.maxDur) * 100)).toFixed(1) + '%';
    d.sec.textContent = Math.ceil(activeForm.left) + 's';
}

export function clearAnimeTransform() {
    syncTransformMeshVisuals(null);
    activeForm = null;
    if (g.P?.b) {
        delete g.P.b.kurama;
        delete g.P.b.gear5;
        delete g.P.b.ssj;
        delete g.P.b.asura;
        delete g.P.b.susanoo;
        delete g.P.b.starplatinum;
    }
    syncFormUI();
}

export function initAnimePowers(callbacks = {}) {
    deps = callbacks;
    ensureFormDOM();
    syncFormUI();
}

function computeBaseDamage(mult) {
    const p = g.P;
    const c = CLASSES[p.cls];
    const relic = getRelicBonuses();
    const tw = getTowerBonuses();
    const fg = getForgeBonuses();
    const raw = ri(...c.dmg) + p.lv + p.bonus + fg.dmg;
    // Note: dealDamage() applies activeForm.dmgMult + tw.dmgMult once cleanly (fixes double-dipping!)
    const mst = getMasteryBonuses(p);
    return max(2, Math.round(raw * mult * (1 + relic.skillBonus + tw.skillBonus + mst.skillBonus) * (p.b.rage > 0 ? 1.4 : 1)));
}

function pointToSegmentDist(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az;
    const lenSq = dx * dx + dz * dz || 1e-6;
    const t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
    return hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function safeTeleportNear(p, tx, tz, preferBehindAng) {
    const candidates = [
        [tx + sin(preferBehindAng) * 1.15, tz + cos(preferBehindAng) * 1.15],
        [tx - sin(preferBehindAng) * 1.15, tz - cos(preferBehindAng) * 1.15],
        [tx + cos(preferBehindAng) * 1.15, tz - sin(preferBehindAng) * 1.15],
        [tx - cos(preferBehindAng) * 1.15, tz + sin(preferBehindAng) * 1.15],
    ];
    for (const [nx, nz] of candidates) {
        const rtx = Math.round(nx), rtz = Math.round(nz);
        if (rtx > 0 && rtz > 0 && rtx < g.W - 1 && rtz < g.W - 1 && !g.B[rtx][rtz]) {
            p.x = nx; p.z = nz; p.tx = rtx; p.tz = rtz;
            p.path = []; p.stp = 0; p.vx = p.vz = 0;
            p.mesh.position.set(p.x, g.getHeightAt(p.x, p.z), p.z);
            return true;
        }
    }
    return false;
}

/**
 * Cast an Anime Section Hero's exclusive power (slot 0, 1, or 2).
 */
export function castAnimeSkill(slotIdx) {
    const hero = getActiveAnimeHero();
    if (!hero) return false;
    const p = g.P;
    const sk = hero.skills[slotIdx];
    if (!sk || p.cds[slotIdx] > 0) return true;
    if (p.mana < sk.mp) {
        deps.say?.('Mana insuficiente.', 'sys');
        return true;
    }

    const tw = getTowerBonuses();
    let T = g.tgt;
    if (sk.t === 'hit') {
        const maxRng = sk.range || 5.0;
        if (!T || T.hp <= 0 || distance(p, T) > maxRng || !clearLine(p, T, g.B)) {
            T = g.ents
                .filter(e => e.kind === 'm' && e.hp > 0 && distance(p, e) <= maxRng && clearLine(p, e, g.B))
                .sort((a, b) => distance(p, a) - distance(p, b))[0] || null;
        }
        if (!T) {
            deps.say?.('Nenhum alvo ao alcance.', 'sys');
            cue('deny');
            return true;
        }
        g.tgt = T;
        p.mesh.rotation.y = Math.atan2(T.x - p.x, T.z - p.z);
    }

    p.mana -= sk.mp;
    p.cds[slotIdx] = max(0.8, sk.cd * (1 - tw.cdr - getMasteryBonuses(p).cdr));
    const sigAct = hero.id === 'goku' && slotIdx === 0 ? 'kame'
        : (hero.id === 'jotaro' || hero.id === 'luffy') && slotIdx === 1 ? 'ora'
        : slotIdx === 0 && ['naruto', 'zoro', 'sasuke', 'jotaro'].includes(hero.id) ? 'dashStrike'
        : 'skill';
    const sigDur = sigAct === 'ora' ? 0.88 : sigAct === 'kame' ? 0.64 : 0.44;
    Object.assign(p, { lock: 0.28, cd: max(0.32, p.cd), attackDuration: sigDur, action: sigAct, at: 1 });
    advanceBounty('skills', 1);

    const kcm = isTransformed('kcm');
    const g5 = isTransformed('gear5');
    const ssj = isTransformed('ssj');
    const asura = isTransformed('asura');
    const susanoo = isTransformed('susanoo');
    const starplat = isTransformed('starplatinum');

    // ==================== NARUTO UZUMAKI ====================
    if (hero.id === 'naruto') {
        if (slotIdx === 0) {
            const big = kcm;
            const dmg = computeBaseDamage(big ? sk.m * 1.25 : sk.m);
            const aoeR = (big ? 3.2 : sk.r) * (1 + tw.aoeBonus);
            const sx = p.x, sz = p.z, tx = T.x, tz = T.z;
            const ang = Math.atan2(tx - sx, tz - sz);
            if (distance(p, T) > 1.35) safeTeleportNear(p, tx, tz, ang + PI);
            play('pa2', p, T, aoeR);
            play('critical', T, T, 1.4);
            hitstop(big ? 0.08 : 0.058);
            shake(big ? 0.38 : 0.28, 0.24);
            zoomPunch(big ? -0.12 : -0.09);
            screenFlash('dodge', 0.46, 2.8);
            showFloatingText(p, big ? '🌀 ODAMA RASENGAN!' : '🌀 RASENGAN!', big ? '#ffe478' : '#6ef2ff', 'counter');

            for (const m of g.ents.slice()) {
                if (m.kind !== 'm' || m.hp <= 0) continue;
                const dm = m === T ? dmg : Math.round(dmg * 0.65);
                if (m === T || distance(m, T) <= aoeR) {
                    knockback(m, p, big ? 0.85 : 0.60);
                    m.st.slow = max(m.st.slow || 0, 2.5);
                    if (big) { m.st.stun = max(m.st.stun || 0, 1.2); interrupt(m); }
                    deps.dealDamage?.(p, m, dm, { heavy: true, tag: '🌀', col: big ? '#ffdf6b' : '#6ef2ff' });
                    if (m.hp > 0) applyElement(p, m, 'electro', dm);
                }
            }
            activeFX.push({ type: 'rasengan', sx, sz, x: tx, z: tz, t: 0, dur: 0.72, radius: aoeR, big, col: big ? 0xffcf4a : 0x5ceeff });
        } else if (slotIdx === 1) {
            const r = sk.r * (1 + tw.aoeBonus);
            const victims = g.ents.filter(m => m.kind === 'm' && m.hp > 0 && distance(m, p) <= r + 1.2).sort((a, b) => distance(p, a) - distance(p, b));
            play('replay', p, p, 1.6);
            shake(0.20, 0.16);
            showFloatingText(p, '💨 KAGE BUNSHIN!', '#ffbe55', 'counter');
            const clones = [];
            for (let c = 0; c < 3; c++) {
                const a = p.mesh.rotation.y + (c - 1) * 1.15;
                const tgt = victims.length ? victims[c % victims.length] : null;
                clones.push({
                    sx: p.x + sin(a) * 1.0, sz: p.z + cos(a) * 1.0,
                    tx: tgt ? tgt.x : p.x + sin(a) * 3.4, tz: tgt ? tgt.z : p.z + cos(a) * 3.4,
                    target: tgt, hitAt: 0.24 + c * 0.16, hitDone: false,
                });
            }
            activeFX.push({ type: 'bunshin', x: p.x, z: p.z, t: 0, dur: 1.05, clones, dmg: computeBaseDamage(kcm ? sk.m * 1.2 : sk.m), kcm });
        } else if (slotIdx === 2) {
            activateTransformation(hero);
        }
    }

    // ==================== MONKEY D. LUFFY ====================
    else if (hero.id === 'luffy') {
        if (slotIdx === 0) {
            const dmg = computeBaseDamage(g5 ? sk.m * 1.28 : sk.m);
            const aoeR = (g5 ? 3.2 : sk.r) * (1 + tw.aoeBonus);
            play('so0', p, T, aoeR);
            play('so1', p, T, aoeR * 0.8);
            hitstop(g5 ? 0.082 : 0.062);
            shake(g5 ? 0.40 : 0.30, 0.24);
            zoomPunch(-0.11);
            screenFlash('crit', 0.50, 2.8);
            showFloatingText(p, g5 ? '⚡🔥 RED ROC!' : '🔥 RED HAWK!', g5 ? '#ff70ff' : '#ff6b38', 'counter');

            for (const m of g.ents.slice()) {
                if (m.kind !== 'm' || m.hp <= 0) continue;
                const dm = m === T ? dmg : Math.round(dmg * 0.65);
                if (m === T || distance(m, T) <= aoeR) {
                    m.st.burn = max(m.st.burn || 0, 5);
                    knockback(m, p, 0.72);
                    if (g5) { m.st.stun = max(m.st.stun || 0, 1.4); interrupt(m); }
                    deps.dealDamage?.(p, m, dm, { heavy: true, tag: '🔥', col: '#ff7038' });
                    if (m.hp > 0) applyElement(p, m, 'pyro', dm);
                }
            }
            activeFX.push({ type: 'redhawk', sx: p.x, sz: p.z, x: T.x, z: T.z, t: 0, dur: 0.68, radius: aoeR, g5 });
        } else if (slotIdx === 1) {
            const r = sk.r * (1 + tw.aoeBonus);
            const facing = g.tgt && g.tgt.hp > 0 ? Math.atan2(g.tgt.x - p.x, g.tgt.z - p.z) : p.mesh.rotation.y;
            p.mesh.rotation.y = facing;
            showFloatingText(p, g5 ? '⚡ GOMU GATLING!' : '💥 GOMU GATLING!', g5 ? '#e6c2ff' : '#ffcf54', 'counter');
            activeFX.push({
                type: 'gatling', x: p.x, z: p.z, dir: facing, t: 0, dur: 0.96,
                radius: r, dmg: computeBaseDamage(g5 ? sk.m * 1.25 : sk.m),
                waves: [0.06, 0.22, 0.38, 0.54, 0.72], waveIdx: 0, g5,
            });
        } else if (slotIdx === 2) {
            activateTransformation(hero);
        }
    }

    // ==================== SON GOKU ====================
    else if (hero.id === 'goku') {
        if (slotIdx === 0) {
            const dmg = computeBaseDamage(ssj ? sk.m * 1.30 : sk.m);
            const sx = p.x, sz = p.z;
            const ang = Math.atan2(T.x - sx, T.z - sz);
            const beamLen = (ssj ? 8.2 : 7.0) * (1 + tw.aoeBonus * 0.5);
            const beamW = (ssj ? 1.85 : 1.35) * (1 + tw.aoeBonus * 0.4);
            const ex = sx + sin(ang) * beamLen, ez = sz + cos(ang) * beamLen;

            play('dr0', p, T, beamLen);
            play('so1', p, T, 2.8);
            hitstop(ssj ? 0.085 : 0.064);
            shake(ssj ? 0.42 : 0.32, 0.28);
            zoomPunch(ssj ? -0.13 : -0.10);
            screenFlash('dodge', 0.56, 2.6);
            showFloatingText(p, ssj ? '⚡ SUPER KAMEHAMEHA!' : '💙 KAMEHAMEHA!', ssj ? '#fff080' : '#6ef2ff', 'counter');

            for (const m of g.ents.slice()) {
                if (m.kind !== 'm' || m.hp <= 0) continue;
                const dLine = pointToSegmentDist(m.x, m.z, sx, sz, ex, ez);
                if (m === T || dLine <= beamW) {
                    knockback(m, p, ssj ? 0.90 : 0.65);
                    if (ssj) { m.st.stun = max(m.st.stun || 0, 1.4); interrupt(m); }
                    deps.dealDamage?.(p, m, dmg, { heavy: true, tag: '⚡', col: ssj ? '#fff085' : '#66f0ff' });
                    if (m.hp > 0) applyElement(p, m, 'electro', dmg);
                }
            }
            activeFX.push({ type: 'kame', sx, sz, ex, ez, dir: ang, t: 0, dur: 0.85, ssj });
        } else if (slotIdx === 1) {
            const ox = p.x, oz = p.z;
            const rng = sk.range || 8.5;
            let target = g.tgt && g.tgt.hp > 0 && distance(p, g.tgt) <= rng ? g.tgt : null;
            if (!target) {
                target = g.ents.filter(e => e.kind === 'm' && e.hp > 0 && distance(p, e) <= rng)
                    .sort((a, b) => distance(p, a) - distance(p, b))[0] || null;
            }
            if (target) {
                const ang = Math.atan2(target.x - ox, target.z - oz);
                safeTeleportNear(p, target.x, target.z, ang);
                p.mesh.rotation.y = Math.atan2(target.x - p.x, target.z - p.z);
                g.tgt = target;
            } else {
                const fwd = p.mesh.rotation.y;
                for (let step = 4.5; step >= 1.0; step -= 0.7) {
                    const nx = ox + sin(fwd) * step, nz = oz + cos(fwd) * step;
                    const rtx = Math.round(nx), rtz = Math.round(nz);
                    if (rtx > 0 && rtz > 0 && rtx < g.W - 1 && rtz < g.W - 1 && !g.B[rtx][rtz]) {
                        p.x = nx; p.z = nz; p.tx = rtx; p.tz = rtz;
                        p.mesh.position.set(p.x, g.getHeightAt(p.x, p.z), p.z);
                        break;
                    }
                }
            }
            p.evade = max(p.evade || 0, 0.85);
            p.b.counter = max(p.b.counter || 0, 4.5);
            play('perfect', p, p, 2.4);
            play('replay', { x: ox, z: oz }, p, 1.8);
            hitstop(0.05);
            shake(0.24, 0.18);
            zoomPunch(-0.09);
            screenFlash('dodge', 0.48, 3.0);
            showFloatingText(p, '⚡ TELETRANSPORTE!', '#ffe975', 'counter');

            const dmg = computeBaseDamage(ssj ? sk.m * 1.25 : sk.m);
            const hitR = sk.r * (1 + tw.aoeBonus);
            for (const m of g.ents.slice()) {
                if (m.kind !== 'm' || m.hp <= 0 || distance(m, p) > hitR) continue;
                m.st.stun = max(m.st.stun || 0, 1.4);
                interrupt(m);
                knockback(m, p, 0.55);
                deps.dealDamage?.(p, m, dmg, { heavy: true, tag: '⚡', col: '#ffe878' });
                if (m.hp > 0) applyElement(p, m, 'electro', dmg);
            }
            activeFX.push({ type: 'teleport', ox, oz, x: p.x, z: p.z, t: 0, dur: 0.62, ssj });
        } else if (slotIdx === 2) {
            activateTransformation(hero);
        }
    }

    // ==================== RORONOA ZORO ====================
    else if (hero.id === 'zoro') {
        if (slotIdx === 0) {
            const dmg = computeBaseDamage(asura ? sk.m * 1.30 : sk.m);
            const sx = p.x, sz = p.z, tx = T.x, tz = T.z;
            const ang = Math.atan2(tx - sx, tz - sz);
            safeTeleportNear(p, tx, tz, ang);
            p.mesh.rotation.y = ang;
            p.evade = max(p.evade || 0, 0.55);

            play('kn0', p, T, 2.8);
            play('finisher', T, T, 1.8);
            hitstop(asura ? 0.086 : 0.064);
            shake(asura ? 0.40 : 0.30, 0.24);
            zoomPunch(-0.12);
            screenFlash('crit', 0.52, 2.8);
            showFloatingText(p, asura ? '⚔ RENGOKU ONI GIRI!' : '⚔ ONI GIRI!', asura ? '#c87cff' : '#5eff96', 'counter');

            const hitR = (asura ? 2.6 : 2.0) * (1 + tw.aoeBonus);
            for (const m of g.ents.slice()) {
                if (m.kind !== 'm' || m.hp <= 0) continue;
                const dPath = pointToSegmentDist(m.x, m.z, sx, sz, p.x, p.z);
                if (m === T || dPath <= hitR) {
                    m.st.burn = max(m.st.burn || 0, 4.5);
                    if (asura) { m.st.stun = max(m.st.stun || 0, 1.3); interrupt(m); }
                    deps.dealDamage?.(p, m, dmg, { heavy: true, tag: '⚔', col: asura ? '#d482ff' : '#68ffa0' });
                    if (m.hp > 0) applyElement(p, m, 'pyro', dmg);
                }
            }
            activeFX.push({ type: 'onigiri', sx, sz, x: tx, z: tz, ex: p.x, ez: p.z, t: 0, dur: 0.72, asura });
        } else if (slotIdx === 1) {
            const r = sk.r * (1 + tw.aoeBonus);
            play('pa2', p, p, r);
            showFloatingText(p, asura ? '🐉 KOKUJO O-TATSUMAKI!' : '🌪 TATSUMAKI!', asura ? '#c87cff' : '#5eff96', 'counter');
            activeFX.push({
                type: 'tatsumaki', x: p.x, z: p.z, t: 0, dur: 1.05,
                radius: r, dmg: computeBaseDamage(asura ? sk.m * 1.28 : sk.m),
                waves: [0.06, 0.28, 0.52, 0.76], waveIdx: 0, asura,
            });
        } else if (slotIdx === 2) {
            activateTransformation(hero);
        }
    }

    // ==================== SASUKE UCHIHA ====================
    else if (hero.id === 'sasuke') {
        if (slotIdx === 0) {
            // [1] CHIDORI / CHIDORI KAGUTSUCHI (Lightning dash piercing straight through target!)
            const dmg = computeBaseDamage(susanoo ? sk.m * 1.30 : sk.m);
            const sx = p.x, sz = p.z, tx = T.x, tz = T.z;
            const ang = Math.atan2(tx - sx, tz - sz);
            safeTeleportNear(p, tx, tz, ang);
            p.mesh.rotation.y = ang;
            p.evade = max(p.evade || 0, 0.65);

            play('dr0', p, T, 2.8);
            play('critical', T, T, 1.6);
            hitstop(susanoo ? 0.085 : 0.064);
            shake(susanoo ? 0.40 : 0.30, 0.24);
            zoomPunch(-0.12);
            screenFlash('dodge', 0.54, 2.8);
            showFloatingText(p, susanoo ? '👁 CHIDORI KAGUTSUCHI!' : '⚡ CHIDORI!', susanoo ? '#d8b4fe' : '#7dd3fc', 'counter');

            const hitR = (susanoo ? 2.7 : 2.1) * (1 + tw.aoeBonus);
            for (const m of g.ents.slice()) {
                if (m.kind !== 'm' || m.hp <= 0) continue;
                const dPath = pointToSegmentDist(m.x, m.z, sx, sz, p.x, p.z);
                if (m === T || dPath <= hitR) {
                    m.st.stun = max(m.st.stun || 0, susanoo ? 1.8 : 1.3);
                    interrupt(m);
                    knockback(m, p, 0.65);
                    deps.dealDamage?.(p, m, dmg, { heavy: true, tag: '⚡', col: susanoo ? '#c084fc' : '#7dd3fc' });
                    if (m.hp > 0) applyElement(p, m, 'electro', dmg);
                    addLightningArc(sx, p.mesh.position.y + 1.0, sz, m.x, m.mesh.position.y + 0.9, m.z, susanoo ? 0xc084fc : 0x7dd3fc);
                }
            }
            activeFX.push({ type: 'chidori', sx, sz, x: tx, z: tz, ex: p.x, ez: p.z, t: 0, dur: 0.75, susanoo });
        } else if (slotIdx === 1) {
            // [2] AMATERASU (Inextinguishable black flames igniting all nearby enemies + DEF shred!)
            const r = sk.r * (1 + tw.aoeBonus);
            const dmg = computeBaseDamage(susanoo ? sk.m * 1.28 : sk.m);
            play('so1', p, p, r);
            hitstop(0.055);
            shake(0.28, 0.22);
            screenFlash('crit', 0.44, 2.6);
            showFloatingText(p, '👁 AMATERASU!', '#e879f9', 'counter');

            for (const m of g.ents.slice()) {
                if (m.kind !== 'm' || m.hp <= 0 || distance(m, p) > r) continue;
                m.st.burn = max(m.st.burn || 0, 6.5);
                m.st.shred = max(m.st.shred || 0, 6.0);
                deps.dealDamage?.(p, m, dmg, { heavy: true, tag: '🔥', col: '#e879f9' });
                if (m.hp > 0) applyElement(p, m, 'pyro', dmg);
            }
            activeFX.push({ type: 'amaterasu', x: p.x, z: p.z, t: 0, dur: 1.15, radius: r });
        } else if (slotIdx === 2) {
            activateTransformation(hero);
        }
    }

    // ==================== JOTARO KUJO ====================
    else if (hero.id === 'jotaro') {
        if (slotIdx === 0) {
            // [1] STAR FINGER (Long-range piercing Stand lance strike + stun!)
            const dmg = computeBaseDamage(starplat ? sk.m * 1.30 : sk.m);
            const sx = p.x, sz = p.z;
            const ang = Math.atan2(T.x - sx, T.z - sz);
            const reach = (starplat ? 7.2 : 6.2) * (1 + tw.aoeBonus * 0.4);
            const ex = sx + sin(ang) * reach, ez = sz + cos(ang) * reach;

            play('pa0', p, T, reach);
            play('critical', T, T, 1.5);
            hitstop(starplat ? 0.082 : 0.060);
            shake(starplat ? 0.36 : 0.26, 0.22);
            zoomPunch(-0.11);
            screenFlash('dodge', 0.48, 2.8);
            showFloatingText(p, '⭐ STAR FINGER!', '#38bdf8', 'counter');

            for (const m of g.ents.slice()) {
                if (m.kind !== 'm' || m.hp <= 0) continue;
                const dLine = pointToSegmentDist(m.x, m.z, sx, sz, ex, ez);
                if (m === T || dLine <= 1.35) {
                    m.st.stun = max(m.st.stun || 0, starplat ? 1.8 : 1.3);
                    interrupt(m);
                    knockback(m, p, 0.72);
                    deps.dealDamage?.(p, m, dmg, { heavy: true, tag: '⭐', col: '#38bdf8' });
                    if (m.hp > 0) applyElement(p, m, 'electro', dmg);
                }
            }
            activeFX.push({ type: 'starfinger', sx, sz, ex, ez, dir: ang, t: 0, dur: 0.68, starplat });
        } else if (slotIdx === 1) {
            // [2] ORA ORA RUSH (5 rapid waves of Star Platinum Stand punches!)
            const r = sk.r * (1 + tw.aoeBonus);
            const facing = g.tgt && g.tgt.hp > 0 ? Math.atan2(g.tgt.x - p.x, g.tgt.z - p.z) : p.mesh.rotation.y;
            p.mesh.rotation.y = facing;
            showFloatingText(p, '⭐ ORA ORA ORA!', '#a855f7', 'counter');
            activeFX.push({
                type: 'oraora', x: p.x, z: p.z, dir: facing, t: 0, dur: 0.96,
                radius: r, dmg: computeBaseDamage(starplat ? sk.m * 1.28 : sk.m),
                waves: [0.06, 0.22, 0.38, 0.54, 0.72], waveIdx: 0, starplat,
            });
        } else if (slotIdx === 2) {
            activateTransformation(hero);
        }
    }

    deps.updateHUD?.();
    deps.updateSkillUI?.();
    return true;
}

function activateTransformation(hero) {
    const p = g.P;
    activeForm = {
        heroId: hero.id,
        id: hero.transformId,
        left: hero.transformDur,
        maxDur: hero.transformDur,
        healTick: 0,
    };
    const buffKey = hero.id === 'naruto' ? 'kurama'
        : hero.id === 'luffy' ? 'gear5'
        : hero.id === 'goku' ? 'ssj'
        : hero.id === 'zoro' ? 'asura'
        : hero.id === 'sasuke' ? 'susanoo'
        : 'starplatinum';
    p.b[buffKey] = hero.transformDur;
    p.evade = max(p.evade || 0, 0.85);

    // Apply 3D mesh transformation & 3D GLSL aura
    syncTransformMeshVisuals(hero.transformId);
    if (hero.id === 'goku' || hero.id === 'sasuke') {
        p.mana = min(p.mm, p.mana + Math.round(p.mm * 0.30));
    }

    const burstHeal = Math.round(p.max * 0.25);
    p.hp = min(p.max, p.hp + burstHeal);

    rankTone(6);
    play(hero.id === 'naruto' || hero.id === 'goku' || hero.id === 'jotaro' ? 'level' : 'kn1', p, p, 3.8);
    slowMo(0.36, 0.34);
    shake(0.38, 0.32);
    zoomPunch(-0.14);
    screenFlash('level', 0.78, 1.8);
    showFloatingText(p, `${hero.transformIcon} ${hero.transformName}!`, hero.transformHex, 'counter');
    deps.say?.(`<b>DESPERTAR ANIME:</b> ${hero.fullName} ativou <b>${hero.transformName}</b> (${hero.transformSub})!`, 'npc');

    // Jotaro's STAR PLATINUM: THE WORLD freezes all enemies within 6.5 tiles for 3.5 seconds!
    const freezeRadius = hero.id === 'jotaro' ? 6.5 : 3.8;
    const stunDur = hero.id === 'jotaro' ? 3.5 : 1.4;
    for (const m of g.ents.slice()) {
        if (m.kind === 'm' && m.hp > 0 && distance(m, p) <= freezeRadius) {
            m.st.stun = max(m.st.stun || 0, stunDur);
            interrupt(m);
            if (hero.id !== 'jotaro') knockback(m, p, 0.88);
            if (hero.id === 'luffy' || hero.id === 'zoro' || hero.id === 'goku' || hero.id === 'sasuke') {
                const boltCol = hero.id === 'goku' ? 0xffe454 : hero.id === 'zoro' ? 0x5eff96 : hero.id === 'sasuke' ? 0xc084fc : 0xff3b58;
                addLightningArc(p.x, p.mesh.position.y + 1.1, p.z, m.x, m.mesh.position.y + 0.9, m.z, boltCol);
            }
        }
    }
    if (hero.id === 'jotaro') {
        activeFX.push({ type: 'timestop', x: p.x, z: p.z, t: 0, dur: 1.25, radius: freezeRadius });
    }
    const cols = {
        naruto: [0xffae24, 0xff5a14],
        luffy:  [0xeef4ff, 0xff3854],
        goku:   [0xffe44d, 0xffffff],
        zoro:   [0x49e87e, 0xb85cff],
        sasuke: [0xa855f7, 0x38bdf8],
        jotaro: [0x6366f1, 0xfacc15],
    }[hero.id] || [0xffd24a, 0xffffff];
    activeFX.push({ type: 'awaken', x: p.x, z: p.z, t: 0, dur: 0.95, col: cols[0], col2: cols[1] });
    syncFormUI();
}

/**
 * Update active transformations and multi-wave anime abilities every frame.
 */
export function updateAnimePowers(dt) {
    const p = g.P;
    if (!p) return;

    const curHero = getActiveAnimeHero(p);
    if (activeForm && (!curHero || curHero.id !== activeForm.heroId)) {
        clearAnimeTransform();
    }

    if (activeForm) {
        activeForm.left -= dt;
        syncTransformMeshVisuals(activeForm.id);
        if ((activeForm.id === 'kcm' || activeForm.id === 'ssj') && p.hp > 0 && p.hp < p.max) {
            activeForm.healTick += dt;
            if (activeForm.healTick >= 1.3) {
                activeForm.healTick = 0;
                const heal = max(2, Math.round(p.max * 0.038));
                p.hp = min(p.max, p.hp + heal);
                showFloatingText(p, '+' + heal, '#ffe27a');
                deps.updateHUD?.();
            }
        }
        if (activeForm.left <= 0) {
            const name = curHero?.transformName || 'Transformação';
            clearAnimeTransform();
            showFloatingText(p, `${name} encerrou`, '#d8cce8');
        } else {
            syncFormUI();
        }
    }

    for (let i = activeFX.length - 1; i >= 0; i--) {
        const fx = activeFX[i];
        fx.t += dt;

        if (fx.type === 'bunshin') {
            for (const cl of fx.clones) {
                if (!cl.hitDone && fx.t >= cl.hitAt) {
                    cl.hitDone = true;
                    const cx = cl.target && cl.target.hp > 0 ? cl.target.x : cl.tx;
                    const cz = cl.target && cl.target.hp > 0 ? cl.target.z : cl.tz;
                    cl.tx = cx; cl.tz = cz;
                    play('impact', { x: cx, z: cz }, { x: cx, z: cz }, 1.6);
                    shake(0.14, 0.10);
                    for (const m of g.ents.slice()) {
                        if (m.kind === 'm' && m.hp > 0 && hypot(m.x - cx, m.z - cz) <= 2.3) {
                            deps.dealDamage?.(p, m, fx.dmg, { heavy: true, tag: '💨', col: fx.kcm ? '#ffcf54' : '#ffad42' });
                            if (m.hp > 0 && fx.kcm) applyElement(p, m, 'pyro', fx.dmg);
                        }
                    }
                }
            }
        } else if (fx.type === 'gatling' || fx.type === 'oraora') {
            const isOra = fx.type === 'oraora';
            const empowered = isOra ? fx.starplat : fx.g5;
            fx.x = p.x; fx.z = p.z;
            if (g.tgt && g.tgt.hp > 0) fx.dir = Math.atan2(g.tgt.x - p.x, g.tgt.z - p.z);
            while (fx.waveIdx < fx.waves.length && fx.t >= fx.waves[fx.waveIdx]) {
                const w = fx.waveIdx++;
                p.at = 1; p.attackDuration = 0.22; p.action = w === 4 ? 'echo' : 'basic';
                play(w === 4 ? 'finisher' : 'slash', p, p, 1.4, {
                    flip: w % 2 === 1,
                    col: isOra ? (w % 2 ? 0x38bdf8 : 0xa855f7) : (fx.g5 ? 0xff4d68 : 0xffb84d),
                });
                shake(w === 4 ? 0.28 : 0.12, 0.09);
                const cx = p.x + sin(fx.dir) * 1.7;
                const cz = p.z + cos(fx.dir) * 1.7;
                for (const m of g.ents.slice()) {
                    if (m.kind === 'm' && m.hp > 0 && hypot(m.x - cx, m.z - cz) <= fx.radius * 0.74) {
                        const dm = w === 4 ? Math.round(fx.dmg * 1.48) : fx.dmg;
                        if (w === 4) {
                            knockback(m, p, 0.62);
                            if (empowered || isOra) { m.st.stun = max(m.st.stun || 0, isOra ? 1.3 : 1.0); interrupt(m); }
                        }
                        deps.dealDamage?.(p, m, dm, {
                            heavy: w === 4, proc: w < 4,
                            tag: isOra ? (w === 4 ? '⭐' : '👊') : (w === 4 ? '💥' : '👊'),
                            col: isOra ? '#a855f7' : (fx.g5 ? '#ff7092' : '#ffcb52'),
                        });
                        if (w === 4 && m.hp > 0) applyElement(p, m, isOra ? 'electro' : (fx.g5 ? 'electro' : 'pyro'), dm);
                    }
                }
            }
        } else if (fx.type === 'tatsumaki') {
            fx.x = p.x; fx.z = p.z;
            while (fx.waveIdx < fx.waves.length && fx.t >= fx.waves[fx.waveIdx]) {
                const w = fx.waveIdx++;
                p.at = 1; p.attackDuration = 0.26; p.action = 'echo';
                play(w === 3 ? 'finisher' : 'slash', p, p, fx.radius, { flip: w % 2 === 1, col: fx.asura ? 0xc874ff : 0x5eff96 });
                shake(w === 3 ? 0.28 : 0.14, 0.12);
                for (const m of g.ents.slice()) {
                    if (m.kind !== 'm' || m.hp <= 0 || distance(m, p) > fx.radius) continue;
                    const dm = w === 3 ? Math.round(fx.dmg * 1.4) : fx.dmg;
                    m.st.slow = max(m.st.slow || 0, 3.0);
                    if (w === 3 && fx.asura) { m.st.stun = max(m.st.stun || 0, 1.2); interrupt(m); }
                    deps.dealDamage?.(p, m, dm, {
                        heavy: w === 3, proc: w < 3,
                        tag: w === 3 ? '🐉' : '🌪', col: fx.asura ? '#d48cff' : '#6effa6',
                    });
                    if (w === 3 && m.hp > 0) applyElement(p, m, 'cryo', dm);
                }
            }
        }

        if (fx.t >= fx.dur) activeFX.splice(i, 1);
    }
}

/**
 * Render Anime Ultimate VFX inside Brush.
 */
export function renderAnimeUltimateFX(brush, u, t) {
    const prog = min(1, u.t / u.dur);
    const fade = 1 - prog;
    const bell = sin(PI * prog);
    const { cx, cz, meta } = u;
    const y0 = g.getHeightAt(cx, cz);
    const r = meta.radius;

    if (u.animeId === 'naruto') {
        const spin = t * 14.0;
        const grow = prog < 0.28 ? (0.4 + (prog / 0.28) * 1.4) : (1.8 + ((prog - 0.28) / 0.72) * r * 0.92);
        const h = y0 + 1.25;
        brush.glow(cx, h, cz, 1.4 * bell + 0.4, 0x7cf5ff, fade * 0.95);
        brush.ring(cx, h, cz, 0.85 * min(1.5, grow), 0.14 * fade, 0xffffff, fade, 0.5, t * 5, 28, true);
        brush.ring(cx, h, cz, 1.05 * min(1.5, grow), 0.11 * fade, 0x5ceeff, fade * 0.9, -0.6, -t * 6, 28, true);
        for (let i = 0; i < 4; i++) {
            const a = spin + i * (PI / 2);
            const tipX = cx + cos(a) * grow, tipZ = cz + sin(a) * grow;
            brush.line(cx, h, cz, tipX, h, tipZ, 0.24 * fade + 0.05, 0x8ef7ff, fade * 0.95, 0.1, true);
            brush.line(cx, h + 0.04, cz, tipX, h + 0.04, tipZ, 0.09 * fade + 0.02, 0xffffff, fade, 0.1, true);
            brush.slash(cx, cz, 1.25, grow * 0.88, 0.34 * fade, 0x5ceeff, 0xffffff, fade * 0.9, a, 0.85, 0.08, 0.08, 12);
        }
        brush.pillar(cx, cz, r * 0.42 * bell, 6.8 * bell, 0x5ceeff, 0xffffff, fade * 0.72, t * 7.5);
        brush.arc(cx, cz, 0.12, r * (0.35 + 0.65 * prog), 0.10 * fade, 0x8cf6ff, fade * 0.9, -t * 5, TAU, 0, 36, false, true);
        if (prog < 0.78) brush.speedLines(cx, h, cz, 0.6, r * 1.15, 18, 0xa6f9ff, fade * 1.2, u.seed);
        return true;
    }

    if (u.animeId === 'luffy') {
        const drop = max(0, 1 - prog * 2.2);
        const fy = y0 + 1.1 + drop * 8.5;
        brush.glow(cx, fy, cz, 2.35 * (0.7 + 0.3 * bell), 0xff2b44, fade * 0.92);
        brush.ring(cx, fy, cz, 1.85, 0.32 * fade + 0.08, 0x260814, fade * 0.92, 0, 0, 28, true);
        brush.ring(cx, fy + 0.55, cz, 1.55, 0.24 * fade + 0.05, 0xff3b52, fade * 0.9, 0.22, -0.2, 24, true);
        brush.pillar(cx, cz, 1.35 * (0.6 + 0.4 * fade), fy - y0 + 5.5, 0xff2e46, 0xfff5f5, fade * 0.68, t * 3.5);
        for (let i = 0; i < 8; i++) {
            const a = t * 2.6 + i * (TAU / 8), cr = 1.9 + sin(t * 4 + i) * 0.25;
            brush.glow(cx + cos(a) * cr, fy + 1.1 + sin(i * 2) * 0.5, cz + sin(a) * cr, 0.95 * fade, 0xf2f6ff, fade * 0.72);
        }
        if (prog > 0.25) {
            const imp = (prog - 0.25) / 0.75, ifd = 1 - imp;
            brush.arc(cx, cz, 0.14, 0.6 + r * 1.15 * imp, 0.22 * ifd, 0xff3b52, ifd, t * 2, TAU, 0, 40, false, true);
            brush.ring(cx, y0 + 0.4, cz, 0.5 + r * 1.05 * imp, 0.14 * ifd, 0xffffff, ifd * 0.85, 0.35, -0.25, 32, true);
            for (let i = 0; i < 6; i++) {
                const a = i * (TAU / 6) + u.seed;
                const bx = cx + cos(a) * r * 0.92, bz = cz + sin(a) * r * 0.92;
                brush.bolt(cx, y0 + 1.4, cz, bx, g.getHeightAt(bx, bz) + 0.4, bz, 0.055, i % 2 ? 0xff2944 : 0x1a0610, ifd, 7, 0.45, u.seed + i * 19);
            }
        }
        return true;
    }

    if (u.animeId === 'goku') {
        const descend = prog < 0.32 ? 1.0 : max(0, 1 - (prog - 0.32) / 0.36);
        const sy = y0 + 1.6 + descend * 6.8;
        const sphereR = prog < 0.32 ? (1.2 + (prog / 0.32) * 1.8) : (3.0 + ((prog - 0.32) / 0.68) * 1.4);

        if (prog < 0.55) {
            for (let i = 0; i < 10; i++) {
                const a = i * (TAU / 10) + t * 1.4;
                const k = (t * 2.2 + i * 0.17) % 1;
                const dist = r * 1.25 * (1 - k);
                const ox = cx + cos(a) * dist, oz = cz + sin(a) * dist;
                const oy = y0 + 0.5 + k * (sy - y0);
                brush.glow(ox, oy, oz, 0.32, i % 2 ? 0x7ef7ff : 0xffffff, (1 - k) * 0.9);
                brush.line(ox, oy, oz, cx, sy, cz, 0.035, 0x6ef0ff, 0.55 * (1 - k), 0.1, true);
            }
        }
        brush.glow(cx, sy, cz, sphereR * 1.9, 0x56dcff, fade * 0.96);
        brush.glow(cx, sy, cz, sphereR * 1.1, 0xffffff, fade);
        brush.ring(cx, sy, cz, sphereR * 0.92, 0.24 * fade + 0.06, 0x8ef7ff, fade * 0.95, t * 4, t * 3, 32, true);
        brush.ring(cx, sy, cz, sphereR * 0.85, 0.18 * fade + 0.05, 0xffffff, fade * 0.92, -t * 3.5, t * 5, 32, true);
        brush.ring(cx, sy, cz, sphereR * 0.98, 0.14 * fade, 0x3ab8ff, fade * 0.88, PI * 0.5, t * 2.5, 32, true);

        if (prog > 0.32) {
            const imp = (prog - 0.32) / 0.68, ifd = 1 - imp;
            brush.pillar(cx, cz, r * 0.52 * ifd, 8.2 * bell, 0x5eeeff, 0xffffff, ifd * 0.82, t * 5);
            brush.arc(cx, cz, 0.14, 0.6 + r * 1.18 * imp, 0.22 * ifd, 0x7ef7ff, ifd, t * 3, TAU, 0, 40, false, true);
            brush.ring(cx, y0 + 0.5, cz, 0.5 + r * 1.1 * imp, 0.15 * ifd, 0xffffff, ifd * 0.9, 0.3, -0.2, 32, true);
            if (imp < 0.7) brush.speedLines(cx, y0 + 1.5, cz, 0.8, r * 1.25, 20, 0x9efaff, ifd * 1.2, u.seed);
        }
        return true;
    }

    if (u.animeId === 'zoro') {
        for (let i = 0; i < 6; i++) {
            const a = t * 7.5 + i * (TAU / 6);
            const col = i % 3 === 0 ? 0x45f082 : i % 3 === 1 ? 0xc874ff : 0xffe26b;
            brush.slash(cx, cz, 0.75 + (i % 3) * 0.42, r * 0.92, 0.44 * fade, col, 0xffffff, fade * 0.95, a, PI * 1.25, 0.65, (i % 2 ? 0.55 : -0.55), 22);
        }
        brush.pillar(cx, cz, r * 0.38 * fade, 7.2 * bell, 0x45f082, 0xc874ff, fade * 0.78, t * 6.5);
        brush.arc(cx, cz, 0.12, r * (0.3 + 0.75 * prog), 0.14 * fade, 0x49f084, fade * 0.92, -t * 5, TAU, 0, 36, false, true);
        brush.ring(cx, y0 + 0.8, cz, 0.4 + r * 0.95 * prog, 0.12 * fade, 0xc874ff, fade * 0.9, 0.45, -0.35, 32, true);
        for (let i = 0; i < 5; i++) {
            const a = i * (TAU / 5) + u.seed;
            const bx = cx + cos(a) * r * 0.85, bz = cz + sin(a) * r * 0.85;
            brush.bolt(cx, y0 + 1.1, cz, bx, g.getHeightAt(bx, bz) + 0.6, bz, 0.04, i % 2 ? 0x5eff96 : 0xc874ff, fade, 6, 0.35, u.seed + i * 13);
        }
        return true;
    }

    if (u.animeId === 'sasuke') {
        // FLECHA DE INDRA — Colossal violet Susanoo lightning spear descending from the storm clouds!
        const drop = max(0, 1 - prog * 2.5);
        const topY = y0 + 9.5;
        const tipY = y0 + 0.3 + drop * 8.0;
        brush.bolt(cx, topY, cz, cx, tipY, cz, 0.16 * fade + 0.04, 0xc084fc, fade, 8, 0.55, u.seed);
        brush.bolt(cx + 0.25, topY, cz - 0.2, cx, tipY, cz, 0.09 * fade + 0.02, 0x7dd3fc, fade, 7, 0.42, u.seed + 7);
        brush.pillar(cx, cz, r * 0.48 * fade, 8.8 * bell, 0x9333ea, 0xe0f2fe, fade * 0.85, t * 7.5);
        brush.arc(cx, cz, 0.14, 0.5 + r * 1.15 * prog, 0.20 * fade, 0xc084fc, fade, t * 4, TAU, 0, 40, false, true);
        brush.ring(cx, y0 + 0.7, cz, 0.4 + r * 1.05 * prog, 0.14 * fade, 0x7dd3fc, fade * 0.92, 0.35, -0.25, 32, true);
        for (let i = 0; i < 7; i++) {
            const a = i * (TAU / 7) + u.seed;
            const bx = cx + cos(a) * r * 0.92, bz = cz + sin(a) * r * 0.92;
            brush.bolt(cx, y0 + 1.4, cz, bx, g.getHeightAt(bx, bz) + 0.3, bz, 0.045, i % 2 ? 0xc084fc : 0x38bdf8, fade, 6, 0.42, u.seed + i * 17);
        }
        if (prog < 0.72) brush.speedLines(cx, y0 + 1.6, cz, 0.7, r * 1.25, 20, 0xd8b4fe, fade * 1.2, u.seed);
        return true;
    }

    if (u.animeId === 'jotaro') {
        // STAR PLATINUM: ORA SUPREMO — Golden Time-Stop Clock Rings + Barrage of Spectral Violet Fists!
        brush.arc(cx, cz, 0.12, r * 0.95, 0.12 * fade, 0xfacc15, fade * 0.9, -t * 3.5, TAU, 0, 40, false, true);
        brush.arc(cx, cz, 0.16, r * 0.65, 0.08 * fade, 0x38bdf8, fade * 0.85, t * 4.5, TAU, 0, 32, false, true);
        for (let k = 0; k < 9; k++) {
            const ph = (t * 8.0 + k * 0.23) % 1;
            const a = k * (TAU / 9) + t * 2.5;
            const dist = r * 0.85 * (1 - ph * 0.7);
            const fx = cx + cos(a) * dist, fz = cz + sin(a) * dist;
            const fy = y0 + 2.6 * (1 - ph) + 0.4;
            const col = k % 2 ? 0x8b5cf6 : 0x38bdf8;
            brush.glow(fx, fy, fz, 0.55 * fade, col, fade * 0.92);
            brush.line(fx, fy + 0.9, fz, fx, fy, fz, 0.14 * fade, col, fade * 0.85, 0.05, true);
        }
        brush.pillar(cx, cz, r * 0.42 * bell, 7.6 * bell, 0x7c3aed, 0x38bdf8, fade * 0.80, t * 6);
        brush.ring(cx, y0 + 0.5, cz, 0.4 + r * 1.08 * prog, 0.16 * fade, 0xfacc15, fade * 0.92, 0, 0, 36, true);
        return true;
    }

    return false;
}

/**
 * Render Transformation Auras + Anime Skills in Brush.
 */
export function renderAnimePowersFX(brush, t, density = 1) {
    const p = g.P;

    // 1. Lightweight ground accent when 3D GLSL aura (`r.tfAura`) is active (prevents double-stacking)
    if (p?.mesh && activeForm && activeForm.left > 0) {
        const has3DAura = Boolean(p.mesh.userData?.r?.tfAura?.visible);
        if (!has3DAura) {
            const px = p.x, py = p.mesh.position.y, pz = p.z;
            const col = activeForm.id === 'kcm' ? 0xffa824
                : activeForm.id === 'gear5' ? 0xe6efff
                : activeForm.id === 'ssj' ? 0xffe14a
                : activeForm.id === 'susanoo' ? 0xa855f7
                : activeForm.id === 'starplatinum' ? 0x6366f1
                : 0x49f084;
            brush.arc(px, pz, 0.08, 0.84 + 0.05 * sin(t * 7), 0.026, col, 0.65, t * 3.0, TAU, 0, 24, false, true);
            if (density) {
                const a = t * 4.0;
                brush.diamond(px + cos(a) * 0.65, py + 0.4 + ((t * 1.4) % 1) * 1.4, pz + sin(a) * 0.65, 0.04, 0.10, col, 0.72, 0, true);
            }
        }
    }

    // 2. Active Anime Skill Animations
    for (let i = 0; i < activeFX.length; i++) {
        const fx = activeFX[i];
        const u = min(1, fx.t / fx.dur);
        const fade = 1 - u;

        if (fx.type === 'rasengan') {
            const y = g.getHeightAt(fx.x, fx.z) + 1.0;
            const rad = (fx.big ? 0.78 : 0.48) * (0.7 + 0.7 * sin(u * PI));
            if (u < 0.45) brush.line(fx.sx, y, fx.sz, fx.x, y, fx.z, 0.14 * fade, fx.col, fade * 0.9, 0.1, true);
            brush.glow(fx.x, y, fx.z, rad * 2.4, fx.col, fade * 0.95);
            brush.ring(fx.x, y, fx.z, rad * 1.15, 0.09 * fade, 0xffffff, fade, t * 14, t * 9, 24, true);
            brush.ring(fx.x, y, fx.z, rad * 1.35, 0.07 * fade, fx.col, fade * 0.92, -t * 12, t * 11, 24, true);
            brush.arc(fx.x, fx.z, 0.12, 0.4 + fx.radius * u, 0.10 * fade, fx.col, fade * 0.9, t * 8, TAU, 0, 28, false, true);
            brush.speedLines(fx.x, y, fx.z, 0.3, fx.radius * 1.1, 12, fx.col, fade * 1.2, fx.x * 11);
        } else if (fx.type === 'bunshin') {
            for (let c = 0; c < fx.clones.length; c++) {
                const cl = fx.clones[c], moveU = min(1, fx.t / cl.hitAt);
                const cx = cl.sx + (cl.tx - cl.sx) * moveU, cz = cl.sz + (cl.tz - cl.sz) * moveU, cy = g.getHeightAt(cx, cz);
                if (!cl.hitDone) {
                    brush.pillar(cx, cz, 0.28, 1.85, fx.kcm ? 0xffb824 : 0xff7b1c, 0xfff2b0, 0.85, t * 6 + c);
                    brush.line(cl.sx, cy + 0.9, cl.sz, cx, cy + 0.9, cz, 0.07, 0xffcf54, 0.72, 0.1, true);
                } else {
                    const boomU = min(1, (fx.t - cl.hitAt) / 0.45), bf = 1 - boomU;
                    if (bf > 0.02) {
                        brush.glow(cx, cy + 1.0, cz, 1.35 * (0.5 + boomU), 0xf0f4ff, bf * 0.78);
                        brush.arc(cx, cz, 0.12, 0.3 + 2.2 * boomU, 0.08 * bf, fx.kcm ? 0xffc83d : 0xff9238, bf, t * 5, TAU, 0, 20, false, true);
                        brush.star(cx, cy + 1.0, cz, 0.75 * bf, 0xffffff, bf);
                    }
                }
            }
        } else if (fx.type === 'redhawk') {
            const y0 = g.getHeightAt(fx.sx, fx.sz) + 1.05, y1 = g.getHeightAt(fx.x, fx.z) + 1.0;
            if (u < 0.65) {
                const armFade = 1 - u / 0.65;
                brush.line(fx.sx, y0, fx.sz, fx.x, y1, fx.z, 0.18 * armFade + 0.04, 0xff4c24, armFade, 0.05, true);
                brush.line(fx.sx, y0, fx.sz, fx.x, y1, fx.z, 0.08 * armFade + 0.02, 0xffe48a, armFade, 0.05, true);
                for (let k = 1; k <= 3; k++) {
                    const s = k * 0.26;
                    brush.ring(fx.sx + (fx.x - fx.sx) * s, y0 + (y1 - y0) * s, fx.sz + (fx.z - fx.sz) * s,
                        0.32 + 0.35 * u, 0.05 * armFade, fx.g5 ? 0xff4268 : 0xffa838, armFade * 0.9, PI * 0.5, Math.atan2(fx.x - fx.sx, fx.z - fx.sz), 18, true);
                }
            }
            brush.pillar(fx.x, fx.z, 0.55 * fade, 4.2 * sin(u * PI), 0xff4a1c, 0xffe478, fade * 0.85, t * 6);
            brush.arc(fx.x, fx.z, 0.12, 0.4 + fx.radius * u, 0.12 * fade, 0xff6b2b, fade, t * 4, TAU, 0, 26, false, true);
            if (fx.g5) brush.bolt(fx.sx, y0, fx.sz, fx.x, y1, fx.z, 0.032, 0xff2b52, fade, 6, 0.32, fx.x * 7);
        } else if (fx.type === 'gatling' || fx.type === 'oraora') {
            const isOra = fx.type === 'oraora';
            const py = g.getHeightAt(fx.x, fx.z) + 1.0;
            const fwdX = sin(fx.dir), fwdZ = cos(fx.dir), rightX = cos(fx.dir), rightZ = -sin(fx.dir);
            for (let k = 0; k < 7; k++) {
                const ph = (t * 9.5 + k * 0.31) % 1;
                const lat = sin(k * 2.7 + Math.floor(t * 14)) * 1.15, alt = cos(k * 1.9 + Math.floor(t * 12)) * 0.45;
                const dist = 0.6 + ph * (fx.radius * 0.85);
                const ax = fx.x + rightX * lat * 0.35 + fwdX * 0.3, az = fx.z + rightZ * lat * 0.35 + fwdZ * 0.3;
                const bx = fx.x + rightX * lat + fwdX * dist, bz = fx.z + rightZ * lat + fwdZ * dist;
                const col = isOra ? (k % 2 ? 0x38bdf8 : 0xa855f7) : (fx.g5 ? (k % 2 ? 0xffffff : 0xff3b58) : (k % 2 ? 0xffcf54 : 0xff6e38));
                brush.line(ax, py + alt * 0.4, az, bx, py + alt, bz, 0.075 * (1 - ph * 0.4), col, (1 - ph) * 0.92, 0.05, true);
                if (ph > 0.72) brush.star(bx, py + alt, bz, 0.28 * (1 - ph) * 3, col, 0.9);
            }
        } else if (fx.type === 'kame') {
            const y0 = g.getHeightAt(fx.sx, fx.sz) + 1.08, y1 = g.getHeightAt(fx.ex, fx.ez) + 1.08;
            const pulse = 0.85 + 0.15 * sin(t * 36);
            const outerCol = fx.ssj ? 0xffe44d : 0x3ec8ff;
            const coreW = (fx.ssj ? 0.56 : 0.40) * fade * pulse + 0.06;
            brush.glow(fx.sx, y0, fx.sz, (fx.ssj ? 1.45 : 1.1) * fade, outerCol, fade);
            brush.line(fx.sx, y0, fx.sz, fx.ex, y1, fx.ez, coreW * 1.6, outerCol, fade * 0.85, 0.05, true);
            brush.line(fx.sx, y0, fx.sz, fx.ex, y1, fx.ez, coreW * 0.72, 0xffffff, fade, 0.05, true);
            for (let k = 1; k <= 5; k++) {
                const s = (k * 0.19 + u * 0.35) % 1;
                const rx = fx.sx + (fx.ex - fx.sx) * s, rz = fx.sz + (fx.ez - fx.sz) * s;
                brush.ring(rx, y0, rz, (fx.ssj ? 0.92 : 0.68) * fade + 0.16, 0.07 * fade, k % 2 ? 0xffffff : outerCol, fade * 0.9, PI * 0.5, fx.dir, 20, true);
            }
            brush.glow(fx.ex, y1, fx.ez, 1.9 * fade, outerCol, fade * 0.92);
            brush.arc(fx.ex, fx.ez, 0.12, 0.5 + 2.6 * u, 0.12 * fade, outerCol, fade, t * 6, TAU, 0, 24, false, true);
        } else if (fx.type === 'teleport') {
            const y0 = g.getHeightAt(fx.ox, fx.oz) + 1.0, y1 = g.getHeightAt(fx.x, fx.z) + 1.0;
            const col = fx.ssj ? 0xffe44d : 0x7ef7ff;
            brush.line(fx.ox, y0, fx.oz, fx.x, y1, fx.z, 0.12 * fade, col, fade * 0.85, 0.05, true);
            brush.star(fx.ox, y0, fx.oz, 0.95 * fade, col, fade);
            brush.star(fx.x, y1, fx.z, 1.25 * fade, 0xffffff, fade);
            brush.arc(fx.x, fx.z, 0.12, 0.4 + 2.8 * u, 0.10 * fade, col, fade, t * 8, TAU, 0, 24, false, true);
        } else if (fx.type === 'onigiri') {
            const y = g.getHeightAt(fx.x, fx.z) + 1.05;
            const col = fx.asura ? 0xc874ff : 0x49f084;
            const col2 = fx.asura ? 0x49f084 : 0xffffff;
            brush.line(fx.sx, y, fx.sz, fx.ex, y, fx.ez, 0.22 * fade, col, fade * 0.92, 0.05, true);
            brush.line(fx.sx, y + 0.06, fx.sz, fx.ex, y + 0.06, fx.ez, 0.08 * fade, col2, fade, 0.05, true);
            brush.diamond(fx.x, y, fx.z, 2.5 * fade, 0.14 * fade, col, fade, PI * 0.25, true);
            brush.diamond(fx.x, y, fx.z, 2.5 * fade, 0.14 * fade, col2, fade, -PI * 0.25, true);
            brush.arc(fx.x, fx.z, 0.12, 0.4 + 2.6 * u, 0.10 * fade, col, fade, t * 7, TAU, 0, 24, false, true);
        } else if (fx.type === 'tatsumaki') {
            const col = fx.asura ? 0xc874ff : 0x45f082;
            const col2 = fx.asura ? 0x45f082 : 0x9efaff;
            const y = g.getHeightAt(fx.x, fx.z);
            brush.pillar(fx.x, fx.z, fx.radius * 0.34 * (0.6 + 0.4 * fade), 5.6 * sin(u * PI), col, col2, fade * 0.72, t * 9.5);
            for (let k = 0; k < 4; k++) {
                const ry = y + 0.35 + k * 0.95;
                const rad = fx.radius * (0.35 + k * 0.18) * (0.7 + 0.3 * sin(u * PI));
                brush.ring(fx.x, ry, fx.z, rad, 0.08 * fade + 0.02, k % 2 ? col : col2, fade * 0.9, 0.18 * sin(t * 6 + k), t * 8, 28, true);
            }
            brush.arc(fx.x, fx.z, 0.12, fx.radius * (0.4 + 0.6 * u), 0.11 * fade, col, fade * 0.9, -t * 7, TAU, 0, 32, false, true);
        } else if (fx.type === 'chidori') {
            const y0 = g.getHeightAt(fx.sx, fx.sz) + 1.05, y1 = g.getHeightAt(fx.x, fx.z) + 1.05;
            const col = fx.susanoo ? 0xc084fc : 0x38bdf8;
            brush.bolt(fx.sx, y0, fx.sz, fx.ex, y1, fx.ez, 0.055, col, fade, 7, 0.35, fx.x * 11);
            brush.bolt(fx.sx, y0 + 0.15, fx.sz, fx.ex, y1 - 0.1, fx.ez, 0.032, 0xffffff, fade, 6, 0.25, fx.z * 17);
            brush.glow(fx.x, y1, fx.z, 1.5 * fade, col, fade * 0.95);
            brush.arc(fx.x, fx.z, 0.12, 0.4 + 2.8 * u, 0.11 * fade, col, fade, t * 9, TAU, 0, 26, false, true);
        } else if (fx.type === 'amaterasu') {
            const y = g.getHeightAt(fx.x, fx.z);
            brush.arc(fx.x, fx.z, 0.12, fx.radius * (0.3 + 0.7 * u), 0.14 * fade, 0xd946ef, fade * 0.92, t * 4, TAU, 0, 32, false, true);
            brush.ring(fx.x, y + 0.3, fx.z, fx.radius * 0.75 * (0.5 + 0.5 * u), 0.11 * fade, 0x12061e, fade * 0.95, 0, 0, 28, true);
            for (let k = 0; k < 8; k++) {
                const a = k * (TAU / 8) + t * 2.2;
                const rad = fx.radius * (0.35 + (k % 3) * 0.22);
                const px = fx.x + cos(a) * rad, pz = fx.z + sin(a) * rad;
                brush.pillar(px, pz, 0.26 * fade, 2.6 * sin(u * PI), 0x12061e, 0xd946ef, fade * 0.88, t * 6 + k);
            }
        } else if (fx.type === 'starfinger') {
            const y0 = g.getHeightAt(fx.sx, fx.sz) + 1.12, y1 = g.getHeightAt(fx.ex, fx.ez) + 1.12;
            brush.line(fx.sx, y0, fx.sz, fx.ex, y1, fx.ez, 0.26 * fade, 0x6366f1, fade * 0.92, 0.05, true);
            brush.line(fx.sx, y0, fx.sz, fx.ex, y1, fx.ez, 0.10 * fade, 0x38bdf8, fade, 0.05, true);
            brush.star(fx.ex, y1, fx.ez, 1.3 * fade, 0xffffff, fade);
            brush.arc(fx.ex, fx.ez, 0.12, 0.4 + 2.4 * u, 0.11 * fade, 0x818cf8, fade, t * 7, TAU, 0, 24, false, true);
        } else if (fx.type === 'timestop') {
            // ZA WARUDO expanding golden/indigo time-inversion dome!
            const y = g.getHeightAt(fx.x, fx.z);
            const rad = fx.radius * sin(min(1, u * 1.4) * (PI * 0.5));
            brush.arc(fx.x, fx.z, 0.14, rad, 0.18 * fade, 0xfacc15, fade * 0.95, -t * 4, TAU, 0, 40, false, true);
            brush.ring(fx.x, y + 1.1, fx.z, rad * 0.92, 0.14 * fade, 0x6366f1, fade * 0.9, 0.35, -0.25, 32, true);
            brush.glow(fx.x, y + 1.2, fx.z, 2.2 * fade, 0x818cf8, fade * 0.85);
        } else if (fx.type === 'awaken') {
            const y = g.getHeightAt(fx.x, fx.z);
            brush.pillar(fx.x, fx.z, 0.9 * fade, 7.0 * sin(u * PI), fx.col, fx.col2, fade * 0.88, t * 5);
            brush.arc(fx.x, fx.z, 0.14, 0.4 + 4.2 * u, 0.14 * fade, fx.col, fade, t * 3, TAU, 0, 32, false, true);
            brush.ring(fx.x, y + 1.1, fx.z, 0.4 + 3.6 * u, 0.12 * fade, fx.col2, fade * 0.9, 0.4, -0.3, 28, true);
            brush.speedLines(fx.x, y + 1.2, fx.z, 0.5, 4.2, 16, fx.col, fade * 1.2, fx.x * 13);
        }
    }
}
