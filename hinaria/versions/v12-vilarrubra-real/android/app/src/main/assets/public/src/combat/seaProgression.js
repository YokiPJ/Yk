/**
 * Pack 13 — Progressão Estilo Blox Fruits / Vox Seas (9 Mega-Ilhas · 36 Missões de Grind · Maestria 1–300)
 * 1. Curva Exponencial de Nível (Nv. 1 -> 100) + Penalidade anti-farm em mobs muito fracos
 * 2. 9 Mega-Ilhas com faixas de nível progressivas (Vilarrubra até Caldeira do Véu)
 * 3. 36 Missões Repetíveis de Grind (4 por ilha: Comum, Caçada Longa, Elites e Chefe) com 1-toque Repetir + Viagem
 * 4. Maestria (Nv. 1 -> 300) por Herói Anime / Classe — SEM travar skills!
 */
import { gameState as g } from '../core/gameState.js';
import { realms } from '../world/realms.js';
import { CLASSES, showFloatingText } from '../player/player.js';
import { getActiveAnimeHero } from './animePowers.js';
import { occ } from '../world/world.js';
import { cue, rankTone } from '../resonance/audio.js';
import { play } from '../resonance/effects.js';
import { shake, zoomPunch, screenFlash } from './juice.js';
import { spawnLootFountain } from './dopamine.js';
import { isTowerActive } from './tower.js';
import { isAnimeDuelActive } from './animeDuel.js';

const { max, min, floor, pow, round, PI, sin, cos } = Math;
const STORAGE_KEY = 'hinaria.v12.seaProg';

export const MAX_LEVEL = 100;
export const MAX_MASTERY = 300;

export function xpToNext(lv) {
    const n = max(1, floor(lv || 1));
    return floor(95 * pow(n, 1.45) + 45 * n);
}

export function masteryXpToNext(mLv) {
    const n = max(1, floor(mLv || 1));
    return floor(32 * pow(n, 1.32) + 18 * n);
}

export function scaleKillXp(rawXp, playerLv, mobLv) {
    const diff = (playerLv || 1) - (mobLv || 1);
    if (diff >= 10) return { xp: max(1, round(rawXp * 0.20)), pen: 'weak' };
    if (diff >= 6)  return { xp: max(1, round(rawXp * 0.42)), pen: 'low' };
    if (diff >= 3)  return { xp: max(1, round(rawXp * 0.72)), pen: 'mild' };
    if (diff <= -4) return { xp: max(1, round(rawXp * 1.20)), pen: 'high' };
    return { xp: max(1, round(rawXp)), pen: 'ok' };
}

// Ordered progression across all 9 Mega-Islands!
export const SEA_ISLANDS = [
    { id: 0,  name: 'Vilarrubra & Arredores', short: 'Ilha 1 · Capital',   minLv: 1,  maxLv: 10,  color: '#efca81', zones: [0, 1, 2, 4, 5, 6] },
    { id: 7,  name: 'Costa de Nácar',         short: 'Ilha 2 · Costa',     minLv: 1,  maxLv: 14,  color: '#60efdb', zones: [7] },
    { id: 12, name: 'Ilha de Ardu',           short: 'Ilha 3 · Ruínas',    minLv: 14, maxLv: 26,  color: '#58b8ff', zones: [12] },
    { id: 8,  name: 'Bosque de Âmbar',        short: 'Ilha 4 · Bosque',    minLv: 24, maxLv: 38,  color: '#ffa568', zones: [8] },
    { id: 9,  name: 'Coroa de Geada',         short: 'Ilha 5 · Geada',     minLv: 36, maxLv: 50,  color: '#90dbff', zones: [9] },
    { id: 13, name: 'Recife dos Ecos',        short: 'Ilha 6 · Ecos',      minLv: 48, maxLv: 62,  color: '#c47bff', zones: [13] },
    { id: 10, name: 'Areias de Ilyr',         short: 'Ilha 7 · Deserto',   minLv: 60, maxLv: 75,  color: '#ffd16f', zones: [10] },
    { id: 14, name: 'Fortaleza de Cinzas',    short: 'Ilha 8 · Bastilha',  minLv: 74, maxLv: 88,  color: '#ff8a47', zones: [14] },
    { id: 11, name: 'Caldeira do Véu',        short: 'Ilha 9 · Eclipse',   minLv: 86, maxLv: 100, color: '#ff786c', zones: [11] },
];

export function getIslandForZone(zoneId) {
    return SEA_ISLANDS.find(is => is.zones.includes(zoneId)) || SEA_ISLANDS[0];
}

export function enemyLevelForSpawn(kind, region, isBoss) {
    if (region) {
        if (isBoss) return region.bossLv || max(10, region.level * 8);
        return region.mobLv || max(5, region.level * 6);
    }
    return ({ rat: 1, bandit: 4, skeleton: 7, troll: 9, orc: 11 })[kind] || 1;
}

// ==================== 36 MISSÕES REPETÍVEIS DE GRIND (4 POR ILHA) ====================
export const GRIND_QUESTS = [
    // Ilha 1 — Vilarrubra & Arredores (Nv 1–10)
    { id: 'q0_1', islandId: 0, reqLv: 1,  title: 'Praga dos Campos',       desc: 'Derrote 5 Ratos nos campos de Vilarrubra',        match: { k: 'rat' },                    goal: 5,  xp: 150,   gold: 45,    ess: 0, mxp: 45 },
    { id: 'q0_2', islandId: 0, reqLv: 3,  title: 'Bando da Floresta',      desc: 'Derrote 5 Bandidos na floresta ao sul',           match: { k: 'bandit', zone: 2 },        goal: 5,  xp: 360,   gold: 95,    ess: 1, mxp: 75 },
    { id: 'q0_3', islandId: 0, reqLv: 6,  title: 'Ossos das Ruínas',       desc: 'Derrote 5 Esqueletos nas Ruínas de Ardu',         match: { k: 'skeleton', zone: 4 },      goal: 5,  xp: 720,   gold: 175,   ess: 1, mxp: 115 },
    { id: 'q0_4', islandId: 0, reqLv: 8,  title: 'Ameaça das Terras',      desc: 'Derrote 5 Trolls ou Orcs a sudeste da vila',      match: { zones: [5, 6] },               goal: 5,  xp: 1080,  gold: 260,   ess: 2, mxp: 150 },

    // Ilha 2 — Costa de Nácar (Nv 1–14)
    { id: 'q7_1', islandId: 7, reqLv: 4,  title: 'Corsários do Cais',      desc: 'Derrote 5 Corsários na Costa de Nácar',           match: { zone: 7, boss: false },        goal: 5,  xp: 620,   gold: 150,   ess: 1, mxp: 105 },
    { id: 'q7_2', islandId: 7, reqLv: 7,  title: 'Limpeza dos Recifes',    desc: 'Derrote 9 Corsários pelos recifes de Nácar',      match: { zone: 7, boss: false },        goal: 9,  xp: 1150,  gold: 270,   ess: 2, mxp: 165 },
    { id: 'q7_3', islandId: 7, reqLv: 9,  title: 'Caça aos Elites do Mar', desc: 'Derrote 2 Elites (ou 6 inimigos) em Nácar',       match: { zone: 7 },                     goal: 6,  xp: 1450,  gold: 340,   ess: 2, mxp: 195 },
    { id: 'q7_4', islandId: 7, reqLv: 10, title: '♛ Neril, o Náufrago',    desc: 'Derrote o Guardião da Costa de Nácar',            match: { zone: 7, boss: true },         goal: 1,  xp: 1900,  gold: 460,   ess: 3, mxp: 260 },

    // Ilha 3 — Ilha de Ardu (Nv 14–26)
    { id: 'q12_1', islandId: 12, reqLv: 14, title: 'Batedores Quebra-Presas', desc: 'Derrote 6 Saqueadores na Ilha de Ardu',        match: { zone: 12, boss: false },       goal: 6,  xp: 2600,  gold: 540,   ess: 2, mxp: 280 },
    { id: 'q12_2', islandId: 12, reqLv: 17, title: 'Vingança Garra Cinzenta', desc: 'Derrote 10 inimigos nas ruínas de Ardu',       match: { zone: 12 },                    goal: 10, xp: 4100,  gold: 840,   ess: 3, mxp: 390 },
    { id: 'q12_3', islandId: 12, reqLv: 20, title: 'Patrulha da Cratera',     desc: 'Derrote 8 Saqueadores perto da Cratera Azul',  match: { zone: 12, boss: false },       goal: 8,  xp: 4800,  gold: 980,   ess: 3, mxp: 440 },
    { id: 'q12_4', islandId: 12, reqLv: 22, title: '♛ Kragh, Quebra-Presas',  desc: 'Derrote o chefe Kragh na Arena de Ardu',       match: { zone: 12, boss: true },        goal: 1,  xp: 6200,  gold: 1320,  ess: 5, mxp: 560 },

    // Ilha 4 — Bosque de Âmbar (Nv 24–38)
    { id: 'q8_1', islandId: 8, reqLv: 24, title: 'Vigias de Âmbar',        desc: 'Derrote 6 Vigias no Bosque de Âmbar',             match: { zone: 8, boss: false },        goal: 6,  xp: 7200,  gold: 1420,  ess: 3, mxp: 520 },
    { id: 'q8_2', islandId: 8, reqLv: 28, title: 'Outono Interminável',    desc: 'Derrote 10 inimigos no Bosque de Âmbar',          match: { zone: 8 },                     goal: 10, xp: 10800, gold: 2100,  ess: 4, mxp: 680 },
    { id: 'q8_3', islandId: 8, reqLv: 31, title: 'Santuário das Lanternas',desc: 'Derrote 8 Vigias pelas trilhas douradas',         match: { zone: 8, boss: false },        goal: 8,  xp: 12200, gold: 2350,  ess: 4, mxp: 740 },
    { id: 'q8_4', islandId: 8, reqLv: 33, title: '♛ O Rei das Folhas',     desc: 'Derrote o Guardião do Bosque de Âmbar',           match: { zone: 8, boss: true },         goal: 1,  xp: 15500, gold: 3000,  ess: 6, mxp: 920 },

    // Ilha 5 — Coroa de Geada (Nv 36–50)
    { id: 'q9_1', islandId: 9, reqLv: 36, title: 'Exilados Glaciais',      desc: 'Derrote 6 Exilados na Coroa de Geada',            match: { zone: 9, boss: false },        goal: 6,  xp: 16200, gold: 3050,  ess: 4, mxp: 860 },
    { id: 'q9_2', islandId: 9, reqLv: 40, title: 'Muralha do Inverno',     desc: 'Derrote 10 inimigos na Coroa de Geada',           match: { zone: 9 },                     goal: 10, xp: 23000, gold: 4200,  ess: 5, mxp: 1080 },
    { id: 'q9_3', islandId: 9, reqLv: 43, title: 'Sinos Congelados',       desc: 'Derrote 8 Exilados Glaciais nos fiordes',         match: { zone: 9, boss: false },        goal: 8,  xp: 25500, gold: 4650,  ess: 5, mxp: 1180 },
    { id: 'q9_4', islandId: 9, reqLv: 46, title: '♛ Skeld, o Imóvel',      desc: 'Derrote o Guardião da Coroa de Geada',            match: { zone: 9, boss: true },         goal: 1,  xp: 31500, gold: 5800,  ess: 7, mxp: 1450 },

    // Ilha 6 — Recife dos Ecos (Nv 48–62)
    { id: 'q13_1', islandId: 13, reqLv: 48, title: 'Ecos Cristalinos',     desc: 'Derrote 6 Ecos Cristalinos no Recife dos Ecos',   match: { zone: 13, boss: false },       goal: 6,  xp: 29000, gold: 5200,  ess: 5, mxp: 1220 },
    { id: 'q13_2', islandId: 13, reqLv: 52, title: 'Tempestade de Fendas', desc: 'Derrote 10 inimigos no Recife dos Ecos',          match: { zone: 13 },                    goal: 10, xp: 39500, gold: 6900,  ess: 6, mxp: 1520 },
    { id: 'q13_3', islandId: 13, reqLv: 55, title: 'Altar Dimensional',    desc: 'Derrote 8 Ecos perto do Altar Dimensional',       match: { zone: 13, boss: false },       goal: 8,  xp: 43000, gold: 7500,  ess: 7, mxp: 1640 },
    { id: 'q13_4', islandId: 13, reqLv: 58, title: '♛ O Espelho Vivo',     desc: 'Derrote a anomalia na Arena dos Ecos',            match: { zone: 13, boss: true },        goal: 1,  xp: 52000, gold: 9200,  ess: 9, mxp: 1950 },

    // Ilha 7 — Areias de Ilyr (Nv 60–75)
    { id: 'q10_1', islandId: 10, reqLv: 60, title: 'Arautos Solares',      desc: 'Derrote 6 Arautos nas Areias de Ilyr',            match: { zone: 10, boss: false },       goal: 6,  xp: 45000, gold: 7800,  ess: 6, mxp: 1620 },
    { id: 'q10_2', islandId: 10, reqLv: 64, title: 'Dunas do Meio-Dia',    desc: 'Derrote 10 inimigos pelas dunas de Ilyr',         match: { zone: 10 },                    goal: 10, xp: 59000, gold: 10200, ess: 8, mxp: 1980 },
    { id: 'q10_3', islandId: 10, reqLv: 68, title: 'Guarda da Pirâmide',   desc: 'Derrote 8 Arautos perto do Templo Solar',         match: { zone: 10, boss: false },       goal: 8,  xp: 64000, gold: 11000, ess: 8, mxp: 2150 },
    { id: 'q10_4', islandId: 10, reqLv: 70, title: '♛ Sárion, o Eterno',   desc: 'Derrote o Guardião das Areias de Ilyr',           match: { zone: 10, boss: true },        goal: 1,  xp: 78000, gold: 13800, ess: 11, mxp: 2550 },

    // Ilha 8 — Fortaleza de Cinzas (Nv 74–88)
    { id: 'q14_1', islandId: 14, reqLv: 74, title: 'Forjadores das Cinzas',desc: 'Derrote 6 Forjadores na Fortaleza de Cinzas',     match: { zone: 14, boss: false },       goal: 6,  xp: 68000, gold: 11600, ess: 8, mxp: 2180 },
    { id: 'q14_2', islandId: 14, reqLv: 78, title: 'Sabotagem na Bastilha',desc: 'Derrote 10 inimigos na Fortaleza de Cinzas',      match: { zone: 14 },                    goal: 10, xp: 88000, gold: 15200, ess: 10, mxp: 2650 },
    { id: 'q14_3', islandId: 14, reqLv: 81, title: 'Ponte da Escória',     desc: 'Derrote 8 Forjadores ao redor da Bigorna',        match: { zone: 14, boss: false },       goal: 8,  xp: 94000, gold: 16200, ess: 11, mxp: 2850 },
    { id: 'q14_4', islandId: 14, reqLv: 83, title: '♛ Malakor, o Forjador',desc: 'Derrote o antigo mestre de Bram na Fortaleza',    match: { zone: 14, boss: true },        goal: 1,  xp: 115000, gold: 19800, ess: 14, mxp: 3400 },

    // Ilha 9 — Caldeira do Véu (Nv 86–100)
    { id: 'q11_1', islandId: 11, reqLv: 86, title: 'Guardiões de Cinzas',  desc: 'Derrote 6 Guardiões na Caldeira do Véu',          match: { zone: 11, boss: false },       goal: 6,  xp: 96000, gold: 16400, ess: 10, mxp: 2900 },
    { id: 'q11_2', islandId: 11, reqLv: 90, title: 'Assalto ao Olho',      desc: 'Derrote 10 inimigos na Caldeira do Véu',          match: { zone: 11 },                    goal: 10, xp: 124000, gold: 21500, ess: 13, mxp: 3500 },
    { id: 'q11_3', islandId: 11, reqLv: 93, title: 'Rios de Basalto',      desc: 'Derrote 8 Guardiões perto da Fenda do Eclipse',   match: { zone: 11, boss: false },       goal: 8,  xp: 132000, gold: 23000, ess: 14, mxp: 3800 },
    { id: 'q11_4', islandId: 11, reqLv: 95, title: '♛ Vhal, o Eclipse',    desc: 'Derrote o Soberano Final da Caldeira do Véu',     match: { zone: 11, boss: true },        goal: 1,  xp: 175000, gold: 32000, ess: 20, mxp: 4800 },
];

export const MASTERY_MILESTONES = [
    { lv: 25,  title: 'Iniciado',  perk: '+5% Vel. Ataque · -5% Recarga' },
    { lv: 60,  title: 'Mestre',    perk: '+10% Dano Skills · +15% Carga Ult' },
    { lv: 120, title: 'Lenda',     perk: '+15% Dano Crítico · -10% Dano Recebido' },
    { lv: 200, title: 'Imperador', perk: '+20% Dano Skills · -12% Recarga' },
    { lv: 300, title: 'DIVINO',    perk: '+25% Dano Total · Halo Dourado MAX' },
];

let deps = {};
let dom = null;
let menuOpen = false;
let activeTab = 'quests';
let lastIslandId = -1;
let islandBannerTimer = 0;
let weakWarnUntil = 0;

let state = {
    activeQuestId: null,
    activeProg: 0,
    lastQuestId: null,
    completedCount: 0,
    mastery: {},
};

function loadSeaState() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!raw) return;
        if (typeof raw.activeQuestId === 'string' && GRIND_QUESTS.some(q => q.id === raw.activeQuestId)) {
            state.activeQuestId = raw.activeQuestId;
            state.activeProg = max(0, floor(raw.activeProg || 0));
        }
        if (typeof raw.lastQuestId === 'string' && GRIND_QUESTS.some(q => q.id === raw.lastQuestId)) {
            state.lastQuestId = raw.lastQuestId;
        }
        if (Number.isFinite(raw.completedCount)) state.completedCount = floor(raw.completedCount);
        if (raw.mastery && typeof raw.mastery === 'object') {
            for (const [k, v] of Object.entries(raw.mastery)) {
                if (v && Number.isFinite(v.lv) && Number.isFinite(v.xp)) {
                    state.mastery[k] = {
                        lv: max(1, min(MAX_MASTERY, floor(v.lv))),
                        xp: max(0, floor(v.xp)),
                    };
                }
            }
        }
    } catch {}
}

function saveSeaState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
}

export function getMasteryKey(p = g.P) {
    if (!p) return 'kn';
    const anime = getActiveAnimeHero(p);
    return anime ? anime.id : (p.cls || 'kn');
}

export function getMasteryLabel(key) {
    const names = {
        naruto: 'Naruto (Shinobi)', luffy: 'Luffy (Gomu)', goku: 'Goku (Saiyajin)',
        zoro: 'Zoro (Santoryu)', sasuke: 'Sasuke (Sharingan)', jotaro: 'Jotaro (Stand)',
        kn: 'Cavaleiro', pa: 'Paladino', so: 'Feiticeiro', dr: 'Druida',
    };
    return names[key] || CLASSES[key]?.n || key;
}

export function getMasteryState(p = g.P) {
    const key = getMasteryKey(p);
    if (!state.mastery[key]) state.mastery[key] = { lv: 1, xp: 0 };
    const entry = state.mastery[key];
    return { key, label: getMasteryLabel(key), lv: entry.lv, xp: entry.xp, need: masteryXpToNext(entry.lv) };
}

export function getMasteryBonuses(p = g.P) {
    const { lv } = getMasteryState(p);
    const extra = max(0, lv - 1);
    const dmgMult = extra * 0.0035 + (lv >= 300 ? 0.25 : 0);
    const critChance = min(0.24, extra * 0.0008);
    const critDmg = lv >= 120 ? 0.15 : 0;
    const skillBonus = (lv >= 60 ? 0.10 : 0) + (lv >= 200 ? 0.20 : 0);
    const cdr = (lv >= 25 ? 0.05 : 0) + (lv >= 200 ? 0.12 : 0);
    const hasteBonus = lv >= 25 ? 0.05 : 0;
    const ultGain = lv >= 60 ? 0.15 : 0;
    const dmgReduce = lv >= 120 ? 0.10 : 0;
    return { lv, dmgMult, critChance, critDmg, skillBonus, cdr, hasteBonus, ultGain, dmgReduce };
}

export function grantMasteryXp(amount, entity = null) {
    if (!amount || amount <= 0 || !g.P) return;
    const key = getMasteryKey(g.P);
    if (!state.mastery[key]) state.mastery[key] = { lv: 1, xp: 0 };
    const entry = state.mastery[key];
    if (entry.lv >= MAX_MASTERY) return;

    entry.xp += floor(amount);
    let leveled = 0;
    while (entry.lv < MAX_MASTERY && entry.xp >= masteryXpToNext(entry.lv)) {
        entry.xp -= masteryXpToNext(entry.lv);
        entry.lv++;
        leveled++;
    }
    if (entry.lv >= MAX_MASTERY) entry.xp = 0;
    saveSeaState();

    if (leveled > 0) {
        rankTone(min(7, 3 + floor(entry.lv / 50)));
        play('discovery', g.P);
        const ms = MASTERY_MILESTONES.find(m => m.lv <= entry.lv && m.lv > entry.lv - leveled);
        showFloatingText(entity || g.P, ms ? `★ MAESTRIA ${entry.lv} · ${ms.title}!` : `★ MAESTRIA ${entry.lv}!`, '#ffe478', 'counter');
        if (ms) {
            screenFlash('level', 0.62, 2.0);
            deps.say?.(`<b>Maestria ${entry.lv} (${ms.title})</b> em <b>${getMasteryLabel(key)}</b>: ${ms.perk}!`, 'npc');
        }
    }
    syncUI();
}

export function isGrindMenuOpen() { return menuOpen; }

function ensureDOM() {
    if (dom) return dom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    const entryBtn = document.createElement('button');
    entryBtn.id = 'grindBtn';
    entryBtn.type = 'button';
    entryBtn.title = '9 Mega-Ilhas · 36 Missões de Grind & Maestria';
    entryBtn.innerHTML = `<span>🧭</span><b>Ilhas</b><small id="grindBtnTag">Mst.1</small>`;
    entryBtn.onclick = (e) => {
        e.stopPropagation();
        toggleGrindMenu();
    };
    ov.appendChild(entryBtn);

    const tracker = document.createElement('div');
    tracker.id = 'grindTracker';
    tracker.hidden = true;
    tracker.innerHTML = `
        <div class="gt-row">
            <span class="gt-ico">📜</span>
            <div class="gt-text">
                <b id="gtTitle"></b>
                <small id="gtProg"></small>
            </div>
            <button id="gtAct" type="button"></button>
        </div>
        <div class="gt-bar"><i id="gtFill"></i></div>
    `;
    tracker.onclick = (e) => {
        const btn = e.target.closest('#gtAct');
        if (btn) {
            e.stopPropagation();
            handleTrackerAction();
            return;
        }
        e.stopPropagation();
        openGrindMenu();
    };
    ov.appendChild(tracker);

    const banner = document.createElement('div');
    banner.id = 'islandBanner';
    banner.hidden = true;
    ov.appendChild(banner);

    const modal = document.createElement('div');
    modal.id = 'grindModal';
    modal.hidden = true;
    modal.innerHTML = `
        <div class="gm-shell">
            <header class="gm-head">
                <div>
                    <small id="gmSub">9 MEGA-ILHAS · 36 MISSÕES DE GRIND · MAESTRIA</small>
                    <h2>🧭 ARQUIPÉLAGO DE HINÁRIA · ILHAS & MAESTRIA</h2>
                </div>
                <button id="gmClose" type="button">Fechar</button>
            </header>
            <div class="gm-tabs">
                <button data-tab="quests" aria-pressed="true">📜 36 Missões de Ilha</button>
                <button data-tab="mastery" aria-pressed="false">★ Maestria (1–300)</button>
            </div>
            <div class="gm-body" id="gmBody"></div>
        </div>
    `;
    modal.onclick = (e) => {
        if (e.target === modal || e.target.closest('#gmClose')) {
            closeGrindMenu();
            return;
        }
        const tab = e.target.closest('[data-tab]');
        if (tab) {
            e.stopPropagation();
            activeTab = tab.dataset.tab;
            renderModal();
            return;
        }
        const acceptBtn = e.target.closest('[data-accept]');
        if (acceptBtn) {
            e.stopPropagation();
            acceptGrindQuest(acceptBtn.dataset.accept);
            return;
        }
        const travelBtn = e.target.closest('[data-island]');
        if (travelBtn) {
            e.stopPropagation();
            travelToIsland(Number(travelBtn.dataset.island));
            return;
        }
        if (e.target.closest('[data-abandon]')) {
            e.stopPropagation();
            state.activeQuestId = null;
            state.activeProg = 0;
            saveSeaState();
            syncUI();
            renderModal();
        }
    };
    ov.appendChild(modal);

    dom = {
        entryBtn,
        btnTag: entryBtn.querySelector('#grindBtnTag'),
        tracker,
        gtTitle: tracker.querySelector('#gtTitle'),
        gtProg: tracker.querySelector('#gtProg'),
        gtAct: tracker.querySelector('#gtAct'),
        gtFill: tracker.querySelector('#gtFill'),
        banner,
        modal,
        gmSub: modal.querySelector('#gmSub'),
        gmBody: modal.querySelector('#gmBody'),
    };
    syncUI();
    return dom;
}

function activeQuestMeta() {
    return state.activeQuestId ? GRIND_QUESTS.find(q => q.id === state.activeQuestId) : null;
}

function bestRecommendedQuest(lv) {
    let pick = GRIND_QUESTS[0];
    for (const q of GRIND_QUESTS) {
        if (q.reqLv <= lv) pick = q;
    }
    return pick;
}

function acceptGrindQuest(qid) {
    const q = GRIND_QUESTS.find(x => x.id === qid);
    if (!q || !g.P) return;
    if (g.P.lv < q.reqLv) {
        cue('deny');
        deps.say?.(`Você precisa de <b>Nível ${q.reqLv}</b> para aceitar <b>${q.title}</b>.`, 'sys');
        return;
    }
    state.activeQuestId = q.id;
    state.activeProg = 0;
    state.lastQuestId = q.id;
    saveSeaState();
    // If accepting a Boss Grind Quest and the island boss was already defeated, re-summon it cleanly!
    if (q.match?.boss && q.islandId >= 7) {
        deps.ensureIslandBoss?.(q.islandId);
    }
    cue('open');
    showFloatingText(g.P, `📜 ${q.title}`, '#ffe478');
    deps.say?.(`<b>Missão aceita:</b> ${q.title} — ${q.desc} (+<b>${q.xp.toLocaleString('pt-BR')} XP</b>, +<b>${q.gold.toLocaleString('pt-BR')} ouro</b>).`, 'npc');
    closeGrindMenu();
    syncUI();
}

function handleTrackerAction() {
    const q = activeQuestMeta();
    if (q) travelToIsland(q.islandId);
    else if (state.lastQuestId) acceptGrindQuest(state.lastQuestId);
    else openGrindMenu();
}

export function travelToIsland(islandId) {
    if (!g.P || !g.started || isTowerActive() || isAnimeDuelActive()) {
        cue('deny');
        return;
    }
    const p = g.P;
    if (p.dash || p.strike || g.t - (p.lastFight ?? -10) < 2.5) {
        cue('deny');
        deps.say?.('Aguarde 2 segundos fora de combate para viajar até a ilha.', 'sys');
        return;
    }
    const target = islandId === 0 ? { x: 34, z: 35 } : realms.find(r => r.id === islandId);
    if (!target) return;
    const dx = target.x, dz = islandId === 0 ? target.z : target.z + 1;
    let found = null;
    for (let rad = 0; rad <= 3 && !found; rad++) {
        for (let ux = dx - rad; ux <= dx + rad && !found; ux++) {
            for (let uz = dz - rad; uz <= dz + rad && !found; uz++) {
                if (ux > 0 && uz > 0 && ux < g.W - 1 && uz < g.W - 1 && g.RC[ux * g.W + uz] && !occ(ux, uz, p)) {
                    found = { x: ux, z: uz };
                }
            }
        }
    }
    if (!found) return;
    Object.assign(p, {
        x: found.x, z: found.z, tx: found.x, tz: found.z,
        vx: 0, vz: 0, spd: 0, stp: 0, path: [], pursue: false, queue: null, strike: null,
    });
    p.mesh.position.set(p.x, g.getHeightAt(p.x, p.z), p.z);
    g.L.copy(p.mesh.position);
    g.tgt = null;
    play('revive', p);
    closeGrindMenu();
    const is = SEA_ISLANDS.find(i => i.id === islandId);
    deps.say?.(`Viajou para <b>${is?.name || 'Ilha'}</b> (Nv. ${is?.minLv}–${is?.maxLv}).`, 'sys');
}

function renderModal() {
    const d = ensureDOM();
    if (!d || !g.P) return;
    const lv = g.P.lv;
    const mst = getMasteryState(g.P);
    const mstB = getMasteryBonuses(g.P);

    d.modal.querySelectorAll('[data-tab]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.tab === activeTab));
    });
    d.gmSub.textContent = `NÍVEL ${lv}/${MAX_LEVEL} · ${mst.label.toUpperCase()} · MAESTRIA ${mst.lv}/${MAX_MASTERY} · 9 MEGA-ILHAS`;

    if (activeTab === 'quests') {
        const curQ = activeQuestMeta();
        const recQ = bestRecommendedQuest(lv);
        d.gmBody.innerHTML = SEA_ISLANDS.map(island => {
            const qs = GRIND_QUESTS.filter(q => q.islandId === island.id);
            const tooHigh = lv < island.minLv;
            return `
                <section class="gm-island" style="--ic:${island.color}">
                    <div class="gmi-head">
                        <div>
                            <b>${island.name}</b>
                            <span class="gmi-range ${tooHigh ? 'danger' : ''}">Nv. ${island.minLv} – ${island.maxLv}${tooHigh ? ' ⚠' : ''}</span>
                        </div>
                        <button class="gmi-go" data-island="${island.id}" type="button">🧭 Ir à Ilha</button>
                    </div>
                    <div class="gmi-list">
                        ${qs.map(q => {
                            const active = curQ?.id === q.id;
                            const locked = lv < q.reqLv;
                            const isRec = !active && recQ?.id === q.id;
                            return `
                                <div class="gmq-card ${active ? 'on' : ''} ${locked ? 'locked' : ''} ${isRec ? 'rec' : ''}">
                                    <div class="gmq-info">
                                        <b>${q.title} ${isRec ? '<em>RECOMENDADA</em>' : ''}</b>
                                        <small>${q.desc}</small>
                                        <div class="gmq-rw">
                                            <span>+${q.xp.toLocaleString('pt-BR')} XP</span>
                                            <span>+${q.gold.toLocaleString('pt-BR')} Ouro</span>
                                            <span>+${q.mxp} Maestria</span>
                                            ${q.ess ? `<span>+${q.ess} ✧</span>` : ''}
                                        </div>
                                    </div>
                                    ${active
                                        ? `<div class="gmq-ctrl"><span>${state.activeProg}/${q.goal}</span><button data-abandon="1" type="button">Cancelar</button></div>`
                                        : `<button class="gmq-btn" data-accept="${q.id}" type="button" ${locked ? 'disabled' : ''}>${locked ? 'Nv. ' + q.reqLv : 'Aceitar'}</button>`
                                    }
                                </div>
                            `;
                        }).join('')}
                    </div>
                </section>
            `;
        }).join('');
    } else {
        const pct = mst.lv >= MAX_MASTERY ? 100 : min(100, round((mst.xp / mst.need) * 100));
        const allKeys = ['naruto', 'luffy', 'goku', 'zoro', 'sasuke', 'jotaro', 'kn', 'pa', 'so', 'dr'];
        d.gmBody.innerHTML = `
            <div class="gm-mst-hero">
                <div class="gmh-top">
                    <div>
                        <small>ESTILO ATIVO (TODAS AS SKILLS LIBERADAS)</small>
                        <h3>★ ${mst.label} · Maestria ${mst.lv} / ${MAX_MASTERY}</h3>
                    </div>
                    <span class="gmh-pct">${mst.lv >= MAX_MASTERY ? 'MAX' : `${mst.xp} / ${mst.need} MXP`}</span>
                </div>
                <div class="gmh-bar"><i style="width:${pct}%"></i></div>
                <div class="gmh-stats">
                    <span>+${round(mstB.dmgMult * 100)}% Dano Total</span>
                    <span>+${round(mstB.critChance * 100)}% Crít</span>
                    <span>+${round(mstB.skillBonus * 100)}% Dano Skills</span>
                    <span>-${round(mstB.cdr * 100)}% Recarga</span>
                    <span>+${round(mstB.ultGain * 100)}% Carga Ult</span>
                </div>
            </div>
            <div class="gm-milestones">
                ${MASTERY_MILESTONES.map(m => `
                    <div class="gmm-item ${mst.lv >= m.lv ? 'done' : ''}">
                        <b>Mst. ${m.lv} · ${m.title}</b>
                        <small>${m.perk}</small>
                    </div>
                `).join('')}
            </div>
            <div class="gm-roster-mst">
                <h4>MAESTRIA DE TODOS OS SEUS PERSONAGENS</h4>
                <div class="gmr-grid">
                    ${allKeys.map(k => {
                        const lvK = state.mastery[k]?.lv || 1;
                        return `<div class="${k === mst.key ? 'cur' : ''}"><span>${getMasteryLabel(k)}</span><b>Mst. ${lvK}</b></div>`;
                    }).join('')}
                </div>
            </div>
        `;
    }
}

function syncUI() {
    const d = ensureDOM();
    if (!d || !g.P) return;
    const mst = getMasteryState(g.P);
    d.btnTag.textContent = `Mst.${mst.lv}`;

    const q = activeQuestMeta();
    const hideTracker = !g.started || g.ccOpen || isTowerActive() || isAnimeDuelActive();
    if (hideTracker) {
        d.tracker.hidden = true;
        return;
    }

    if (q) {
        const pct = min(100, round((state.activeProg / q.goal) * 100));
        d.tracker.hidden = false;
        d.tracker.classList.remove('ready-repeat');
        d.gtTitle.textContent = q.title;
        d.gtProg.textContent = `${state.activeProg}/${q.goal} · +${q.xp.toLocaleString('pt-BR')} XP`;
        d.gtAct.textContent = '🧭 Ir';
        d.gtFill.style.width = pct + '%';
    } else if (state.lastQuestId) {
        const lastQ = GRIND_QUESTS.find(x => x.id === state.lastQuestId);
        if (lastQ && g.P.lv >= lastQ.reqLv) {
            d.tracker.hidden = false;
            d.tracker.classList.add('ready-repeat');
            d.gtTitle.textContent = lastQ.title;
            d.gtProg.textContent = `Concluída · Toque para repetir!`;
            d.gtAct.textContent = '↻ Repetir';
            d.gtFill.style.width = '100%';
        } else {
            d.tracker.hidden = true;
        }
    } else {
        d.tracker.hidden = true;
    }
}

export function openGrindMenu() {
    if (!g.started || g.ccOpen || g.optionsOpen || g.journalOpen) return;
    const d = ensureDOM();
    if (!d) return;
    menuOpen = true;
    g.grindMenuOpen = true;
    renderModal();
    d.modal.hidden = false;
    cue('open');
}

export function closeGrindMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    g.grindMenuOpen = false;
    if (dom) dom.modal.hidden = true;
    cue('close');
}

export function toggleGrindMenu() {
    if (menuOpen) closeGrindMenu();
    else openGrindMenu();
}

export function onSeaEnemyKilled(enemy, xpInfo) {
    if (!g.P) return;

    if (xpInfo?.pen === 'weak' && !enemy.tower && !enemy.animeDuel && g.t > weakWarnUntil) {
        weakWarnUntil = g.t + 14;
        const rec = bestRecommendedQuest(g.P.lv);
        const is = SEA_ISLANDS.find(i => i.id === rec.islandId);
        deps.say?.(`<b>XP reduzido (20%):</b> inimigo muito abaixo do Nv. ${g.P.lv}. Avance para <b>${is?.name}</b> e pegue <b>${rec.title}</b> em <b>🧭 Ilhas</b>!`, 'sys');
    }

    const q = activeQuestMeta();
    if (!q || enemy.tower || enemy.animeDuel) return;
    const m = q.match;
    const eZone = enemy.zd?.region?.id ?? enemy.hz;
    const isBoss = Boolean(enemy.zd?.boss);

    if (m.k && enemy.k !== m.k) return;
    if (m.zone !== undefined && eZone !== m.zone) return;
    if (m.zones && !m.zones.includes(eZone)) return;
    if (m.boss !== undefined && isBoss !== m.boss) return;

    state.activeProg = min(q.goal, state.activeProg + 1);
    saveSeaState();

    if (state.activeProg >= q.goal) {
        state.activeQuestId = null;
        state.activeProg = 0;
        state.lastQuestId = q.id;
        state.completedCount++;
        saveSeaState();

        g.P.gold += q.gold;
        deps.grantXp?.(q.xp);
        grantMasteryXp(q.mxp, g.P);
        if (q.ess > 0) deps.addEssence?.(q.ess, g.P);
        spawnLootFountain(g.P.x, g.P.z, q.gold, q.xp, { maxGold: 16, maxXp: 12, spread: 2.5, lift: 4.8 });
        rankTone(6);
        play('reward', g.P);
        shake(0.22, 0.18);
        zoomPunch(-0.08);
        screenFlash('level', 0.58, 2.2);
        showFloatingText(g.P, `📜 MISSÃO CONCLUÍDA! +${q.xp.toLocaleString('pt-BR')} XP`, '#ffe478', 'counter');
        deps.say?.(`<b>Missão concluída (${q.title}):</b> +<b>${q.xp.toLocaleString('pt-BR')} XP</b> · +<b>${q.gold.toLocaleString('pt-BR')} ouro</b> · +<b>${q.mxp} Maestria</b>! Toque em <b>↻ Repetir</b> no topo.`, 'npc');
        deps.updateHUD?.();
    } else {
        showFloatingText(enemy, `📜 ${state.activeProg}/${q.goal}`, '#ffe478');
    }
    syncUI();
}

function showIslandBanner(island) {
    const d = ensureDOM();
    if (!d || !g.P) return;
    const danger = g.P.lv < island.minLv;
    d.banner.style.setProperty('--ic', danger ? '#ff5d6c' : island.color);
    d.banner.innerHTML = `<small>${island.short.toUpperCase()} · NV. ${island.minLv}–${island.maxLv}${danger ? ' · ⚠ PERIGO' : ''}</small><b>${island.name}</b>`;
    d.banner.hidden = false;
    islandBannerTimer = 2.6;
}

export function initSeaProgression(callbacks = {}) {
    deps = callbacks;
    loadSeaState();
    ensureDOM();
    syncUI();
}

export function updateSeaProgression(dt) {
    if (islandBannerTimer > 0) {
        islandBannerTimer -= dt;
        if (islandBannerTimer <= 0 && dom) dom.banner.hidden = true;
    }
    if (!g.P || !g.started || g.ccOpen || isTowerActive() || isAnimeDuelActive()) return;

    const zone = g.ZN[g.P.tx]?.[g.P.tz] ?? 0;
    const island = getIslandForZone(zone);
    if (island.id !== lastIslandId) {
        lastIslandId = island.id;
        if (island.id >= 7) showIslandBanner(island);
    }
    syncUI();
}

export function renderSeaProgressionFX(brush, t) {
    if (!g.P || !g.started) return;
    const { lv } = getMasteryState(g.P);
    if (lv >= 300) {
        brush.arc(g.P.x, g.P.z, 0.14, 0.92, 0.024, 0xffe46b, 0.55, t * 2.4, PI * 1.4, 0, 20, true, true);
        brush.star(g.P.x + cos(t * 2.4) * 0.92, g.P.mesh.position.y + 0.35, g.P.z + sin(t * 2.4) * 0.92, 0.18, 0xfff5b8, 0.90);
    }
}
