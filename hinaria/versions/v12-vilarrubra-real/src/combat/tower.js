/**
 * Pack 6 — Torre do Eclipse (Roguelike Infinito estilo Hades)
 * - Portal na Praça do Sol (30, 35) + Botão rápido no HUD (Tecla K)
 * - Arena vulcânica isolada (suspende monstros do mundo e restaura ao sair, 0 bugs de save/selos)
 * - Ondas infinitas com Elites + Guardião Boss a cada 5 andares
 * - 12 Cartas de Bênção acumuláveis (escolha 1 entre 3 ao limpar cada andar)
 * - Clone Explosivo na esquiva, Raios extras, Roubo de Vida, CDR, Alcance e Recorde persistente
 */
import * as THREE from 'three';
import { gameState as g } from '../core/gameState.js';
import { realms } from '../world/realms.js';
import { Form } from '../assets/sculpt.js';
import { showFloatingText, buildRig } from '../player/player.js';
import { cue, rankTone } from '../resonance/audio.js';
import { play } from '../resonance/effects.js';
import { duckMusic } from '../resonance/music.js';
import { hitstop, shake, zoomPunch, screenFlash } from './juice.js';
import { spawnLootFountain } from './dopamine.js';
import { dropRelicAt, addLightningArc, RARITIES } from './progression.js';
import { interrupt, removeMesh } from './cues.js';
import { distance } from './rhythm.js';
import { disposeActor } from '../player/characterModels.js';
import { computeAdaptiveScaling, isAnimeDuelActive, exitAnimeDuel } from './animeDuel.js';
import { TOWER_MIN_LEVEL, TOWER_REWARD_MULT, canEnterTower, scaleTowerReward } from './towerBalance.js';

const { sin, cos, max, min, hypot, PI } = Math;
const TAU = PI * 2;
const TOWER_UNLOCK_MESSAGE = 'Torre do Eclipse: desbloqueia no nível 25.';
const STORAGE_KEY = 'hinaria.v12.tower';
const PORTAL = { x: 30, z: 35 };

const BOSS_ROSTER = [
    { name: 'Sombra de Neril',   k: 'bandit',   col: '#60efdb' },
    { name: 'Espectro das Folhas', k: 'troll',  col: '#ffa568' },
    { name: 'Skeld do Abismo',   k: 'orc',      col: '#90dbff' },
    { name: 'Sárion Solar',      k: 'skeleton', col: '#ffd16f' },
    { name: 'Vhal, Senhor da Torre', k: 'orc',  col: '#ff6e6c' },
];

const BLESSINGS = [
    {
        id: 'dmg_boost', icon: '⚔', name: 'Lâmina do Eclipse',
        desc: (m) => `+${Math.round(20 * m)}% de dano total em ataques e habilidades`,
        apply: (b, m) => { b.dmgMult += 0.20 * m; },
    },
    {
        id: 'chain_bolt', icon: '⚡', name: 'Tempestade de Raios',
        desc: (m) => `+${Math.round(24 * m)}% de chance de raio encadeado nos golpes`,
        apply: (b, m) => { b.lightningChance += 0.24 * m; b.lightningPower += 0.45 * m; },
    },
    {
        id: 'dodge_clone', icon: '🌀', name: 'Clone Explosivo',
        desc: (m) => `Esquivar deixa um clone que explode (${Math.round(14 * m)} dano + atordoamento)`,
        apply: (b, m) => { b.dodgeClone += 14 * m; },
    },
    {
        id: 'crit_mastery', icon: '✦', name: 'Olho Letal',
        desc: (m) => `+${Math.round(10 * m)}% chance crítica e +${Math.round(26 * m)}% dano crítico`,
        apply: (b, m) => { b.critChance += 0.10 * m; b.critDmg += 0.26 * m; },
    },
    {
        id: 'vamp_strike', icon: '🩸', name: 'Pacto Carmesim',
        desc: (m) => `Cura ${Math.round(8 * m)}% do dano causado em cada acerto`,
        apply: (b, m) => { b.lifesteal += 0.08 * m; },
    },
    {
        id: 'cdr_boost', icon: '⏳', name: 'Pulso Temporal',
        desc: (m) => `-${Math.round(15 * m)}% recarga de skills/esquiva e +${Math.round(28 * m)}% regen de mana`,
        apply: (b, m) => { b.cdr = min(0.55, b.cdr + 0.15 * m); b.manaRegen += 0.28 * m; },
    },
    {
        id: 'aoe_boost', icon: '☄', name: 'Alcance Cósmico',
        desc: (m) => `+${Math.round(30 * m)}% raio nas skills em área e +${Math.round(18 * m)}% dano mágico`,
        apply: (b, m) => { b.aoeBonus += 0.30 * m; b.skillBonus += 0.18 * m; },
    },
    {
        id: 'armor_boost', icon: '🛡', name: 'Muralha Astral',
        desc: (m) => `-${Math.round(12 * m)}% dano recebido e reflete choque no atacante`,
        apply: (b, m) => { b.dmgReduce = min(0.50, b.dmgReduce + 0.12 * m); b.thorns += 0.32 * m; },
    },
    {
        id: 'ult_charge', icon: '☀', name: 'Fúria Solar',
        desc: (m) => `Ultimate carrega +${Math.round(40 * m)}% mais rápido (+35% carga agora)`,
        apply: (b, m) => { b.ultGain += 0.40 * m; },
        instant: () => { deps.addUltimateCharge?.(35); },
    },
    {
        id: 'speed_boost', icon: '💨', name: 'Passos do Relâmpago',
        desc: (m) => `+${Math.round(14 * m)}% velocidade e esquivar ativa Fúria por 3s`,
        apply: (b, m) => { b.moveSpeed += 0.14 * m; b.dodgeRage = true; },
    },
    {
        id: 'full_restore', icon: '💎', name: 'Fonte da Fênix',
        desc: (m) => `Cura ${Math.min(100, Math.round(55 * m))}% Vida, 100% Mana e +${Math.round(12 * m)}% dano`,
        apply: (b, m) => { b.dmgMult += 0.12 * m; },
        instant: (m) => {
            if (!g.P) return;
            const heal = Math.round(g.P.max * min(1, 0.55 * m));
            g.P.hp = min(g.P.max, g.P.hp + heal);
            g.P.mana = g.P.mm;
            showFloatingText(g.P, '+' + heal, '#7dff9a', 'counter');
            deps.updateHUD?.();
        },
    },
    {
        id: 'gold_rush', icon: '👑', name: 'Tesouro do Abismo',
        desc: (m) => `+${Math.round(35 * m)}% Ouro/XP na Torre e dropa 1 Relíquia agora`,
        apply: (b, m) => { b.lootMult += 0.35 * m; },
        instant: (_m, rarIdx) => {
            if (!g.P) return;
            dropRelicAt(g.P.x + 0.8, g.P.z + 0.4, min(3, max(1, rarIdx, currentAdapt?.minRelic || 1)));
        },
    },
];

const EMPTY_BONUSES = Object.freeze({
    dmgMult: 0, lightningChance: 0, lightningPower: 0, dodgeClone: 0,
    critChance: 0, critDmg: 0, lifesteal: 0, cdr: 0, manaRegen: 0,
    aoeBonus: 0, skillBonus: 0, dmgReduce: 0, thorns: 0, ultGain: 0,
    moveSpeed: 0, dodgeRage: false, lootMult: 0,
});

let deps = {};
let dom = null;
let bestFloor = 0;
let totalRuns = 0;

let active = false;
let floor = 0;
let draftOpen = false;
let draftChoices = [];
let pickedCards = [];
let cachedBonuses = null;
let returnPos = null;
let suspendedWorld = [];
let towerMobs = [];
let cloneBombs = []; // { x, z, t, dur, dmg }
let bannerTimer = 0;
let runStats = { kills: 0, gold: 0, xp: 0 };
let currentAdapt = null;
let portalPromptShown = false;

function arenaCenter() {
    const r = realms[4]; // Arena da Caldeira do Véu (flat circular arena with 8 obelisks)
    return { x: r.bx, z: r.bz };
}

function loadRecord() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (raw && Number.isFinite(raw.bestFloor)) bestFloor = raw.bestFloor;
        if (raw && Number.isFinite(raw.totalRuns)) totalRuns = raw.totalRuns;
    } catch {}
}

function saveRecord() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ bestFloor, totalRuns }));
    } catch {}
}

export function isTowerActive() { return active; }
export function isTowerBossFloor() { return active && floor > 0 && floor % 5 === 0; }
export function isTowerDraftOpen() { return draftOpen; }

export function getTowerBonuses() {
    if (!active || !pickedCards.length) return EMPTY_BONUSES;
    if (cachedBonuses) return cachedBonuses;
    const b = { ...EMPTY_BONUSES };
    for (const c of pickedCards) {
        const tpl = BLESSINGS.find(t => t.id === c.id);
        if (tpl) tpl.apply(b, c.mult);
    }
    cachedBonuses = b;
    return b;
}

function ensureDOM() {
    if (dom) return dom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    // 1. Entry button in HUD
    const entryBtn = document.createElement('button');
    entryBtn.id = 'towerBtn';
    entryBtn.type = 'button';
    entryBtn.title = 'Torre do Eclipse · Roguelike Infinito (Tecla K)';
    entryBtn.innerHTML = `<span>⛩</span><b>Torre</b><small id="towerRec"></small>`;
    entryBtn.onclick = (e) => {
        e.stopPropagation();
        toggleTower();
    };
    ov.appendChild(entryBtn);

    // 2. Active Tower HUD pill
    const hud = document.createElement('div');
    hud.id = 'towerHud';
    hud.hidden = true;
    hud.innerHTML = `
        <div class="th-main">
            <span class="th-ico">⛩</span>
            <div class="th-info">
                <b id="thFloor">ANDAR 1</b>
                <small id="thMeta">Inimigos: 0 · Recorde: 0</small>
            </div>
            <button id="thExit" type="button" title="Sair da Torre com seu loot">Sair</button>
        </div>
        <div class="th-boons" id="thBoons"></div>
    `;
    hud.querySelector('#thExit').onclick = (e) => {
        e.stopPropagation();
        exitTower('retreat');
    };
    ov.appendChild(hud);

    // 3. Floor Announcement Banner
    const banner = document.createElement('div');
    banner.id = 'towerBanner';
    banner.hidden = true;
    ov.appendChild(banner);

    // 4. Hades-Style 3-Card Blessing Draft Overlay
    const draft = document.createElement('div');
    draft.id = 'towerDraft';
    draft.hidden = true;
    draft.innerHTML = `
        <div class="td-shell">
            <header class="td-head">
                <small id="tdSub">ANDAR CONCLUÍDO</small>
                <h2>ESCOLHA UMA BÊNÇÃO DO ECLIPSE</h2>
                <p>Pressione 1, 2 ou 3 — ou toque em uma carta</p>
            </header>
            <div class="td-cards" id="tdCards"></div>
            <footer class="td-foot">
                <button id="tdLeave" type="button">Encerrar e voltar para Vilarrubra</button>
            </footer>
        </div>
    `;
    draft.querySelector('#tdCards').onclick = (e) => {
        const card = e.target.closest('[data-card]');
        if (!card) return;
        e.stopPropagation();
        pickBlessing(Number(card.dataset.card));
    };
    draft.querySelector('#tdLeave').onclick = (e) => {
        e.stopPropagation();
        exitTower('retreat');
    };
    ov.appendChild(draft);

    // 5. Run Summary Modal
    const summary = document.createElement('div');
    summary.id = 'towerSummary';
    summary.hidden = true;
    summary.onclick = (e) => {
        if (e.target === summary || e.target.closest('#tsClose')) {
            summary.hidden = true;
        }
    };
    ov.appendChild(summary);

    dom = {
        entryBtn,
        rec: entryBtn.querySelector('#towerRec'),
        hud,
        thFloor: hud.querySelector('#thFloor'),
        thMeta: hud.querySelector('#thMeta'),
        thBoons: hud.querySelector('#thBoons'),
        banner,
        draft,
        tdSub: draft.querySelector('#tdSub'),
        tdCards: draft.querySelector('#tdCards'),
        summary,
    };
    syncUI();
    return dom;
}

function syncTowerEntry(d = dom) {
    if (!d) return;
    const locked = !canEnterTower(g.P?.lv);
    d.entryBtn.disabled = locked;
    d.entryBtn.title = locked ? TOWER_UNLOCK_MESSAGE : 'Torre do Eclipse (Tecla K)';
    d.rec.textContent = locked ? 'Nv. ' + TOWER_MIN_LEVEL : bestFloor > 0 ? `Max ${bestFloor}` : 'Roguelike';
}

function syncUI() {
    const d = ensureDOM();
    if (!d) return;
    d.entryBtn.hidden = active;
    syncTowerEntry(d);
    d.hud.hidden = !active;
    if (active) {
        const isBoss = floor % 5 === 0;
        const alive = towerMobs.filter(m => m.hp > 0).length;
        const gradeLbl = currentAdapt?.grade?.label || 'GRAU C';
        d.thFloor.textContent = isBoss ? `♛ ANDAR ${floor} · GUARDIÃO` : `ANDAR ${floor} · ${gradeLbl}`;
        d.hud.classList.toggle('boss-floor', isBoss);
        d.thMeta.textContent = `Inimigos: ${alive} · Loot ×${((currentAdapt?.rewardMult || 1) * TOWER_REWARD_MULT).toFixed(2)} · Rec: ${max(bestFloor, floor)}`;
        d.thBoons.innerHTML = pickedCards.slice(-8).map(c =>
            `<span style="--bc:${c.rar.hex}" title="${c.tpl.name}: ${c.tpl.desc(c.mult)}">${c.tpl.icon}</span>`
        ).join('');
    }
}

function showBanner(title, sub, boss = false) {
    const d = ensureDOM();
    if (!d) return;
    d.banner.className = boss ? 'tb-boss tb-play' : 'tb-play';
    d.banner.innerHTML = `<small>${sub}</small><b>${title}</b>`;
    d.banner.hidden = false;
    void d.banner.offsetWidth;
    bannerTimer = 2.0;
}

export function initTower(callbacks = {}) {
    deps = callbacks;
    loadRecord();
    ensureDOM();
    syncUI();
}

export function toggleTower() {
    if (!g.started || g.ccOpen || g.optionsOpen || g.journalOpen) return;
    if (active) exitTower('retreat');
    else enterTower();
}

function clearProjectilesAndWindups() {
    for (const m of g.ents) interrupt(m);
    for (const shot of g.pr) removeMesh(shot.m);
    g.pr.length = 0;
}

function moveHeroTo(x, z) {
    const p = g.P;
    Object.assign(p, {
        x, z, tx: Math.round(x), tz: Math.round(z),
        vx: 0, vz: 0, spd: 0, stp: 0, path: [],
        pursue: false, queue: null, strike: null, dash: null, greet: false,
    });
    p.mesh.position.set(x, g.getHeightAt(x, z), z);
    g.L.copy(p.mesh.position);
    g.tgt = null;
}

/**
 * Enter the Infinite Eclipse Tower Roguelike!
 */
export function enterTower() {
    if (active || !g.P || !g.started) return;
    if (!canEnterTower(g.P.lv)) {
        deps.say?.(TOWER_UNLOCK_MESSAGE, 'sys');
        syncTowerEntry();
        return;
    }
    if (isAnimeDuelActive()) exitAnimeDuel('retreat');
    const p = g.P;
    const c = arenaCenter();
    currentAdapt = computeAdaptiveScaling(p);

    returnPos = { x: p.x, z: p.z, tx: p.tx, tz: p.tz };
    active = true;
    g.towerActive = true;
    floor = 0;
    draftOpen = false;
    g.towerDraftOpen = false;
    pickedCards = [];
    cachedBonuses = null;
    cloneBombs = [];
    runStats = { kills: 0, gold: 0, xp: 0 };
    totalRuns++;
    saveRecord();

    clearProjectilesAndWindups();

    // Suspend nearby open-world mobs cleanly so arena is 100% dedicated to Tower waves
    suspendedWorld = [];
    for (let i = g.ents.length - 1; i >= 0; i--) {
        const e = g.ents[i];
        if (e.kind === 'm' && hypot(e.x - c.x, e.z - c.z) < 22) {
            interrupt(e);
            e.mesh.visible = false;
            if (e.tag) e.tag.hidden = true;
            suspendedWorld.push(e);
            g.ents.splice(i, 1);
        }
    }

    // Refresh hero HP/mana for a crisp run start
    p.hp = p.max;
    p.mana = p.mm;
    moveHeroTo(c.x, c.z + 3);
    p.mesh.rotation.y = PI; // face north into arena

    play('replay', p, p, 1.5);
    screenFlash('level', 0.65, 2.0);
    zoomPunch(-0.12);
    deps.say?.(`<b>Torre do Eclipse (${currentAdapt.grade.label} · Poder ${currentAdapt.score}):</b> inimigos e loot (×${(currentAdapt.rewardMult * TOWER_REWARD_MULT).toFixed(2)}) escalados ao seu Nível, Relíquias, Forja e Passivas!`, 'npc');
    deps.updateHUD?.();

    startNextFloor();
}

function spawnTowerEnemy(kind, x, z, isBoss, bossMeta) {
    const adapt = currentAdapt || computeAdaptiveScaling(g.P);
    const floorHp = 1 + (floor - 1) * 0.24;
    const floorDmg = 1 + (floor - 1) * 0.14;
    const baseHp = Math.round((isBoss ? 145 : 38) * adapt.hpMult * floorHp);
    const rawDmg = Math.max(3, Math.round((isBoss ? 6 : 3.5) * adapt.dmgMult * floorDmg));
    const safeCap = Math.max(isBoss ? 8 : 6, Math.round((g.P?.max || 100) * (isBoss ? 0.24 : 0.18)));
    const baseDmg = min(rawDmg, safeCap);
    const spread = Math.max(2, Math.round(baseDmg * 0.30) + Math.floor(floor / 4));
    const lootScale = (1 + floor * 0.20) * adapt.rewardMult;
    const K = {
        name: isBoss ? bossMeta.name : ({
            bandit: 'Saqueador do Véu',
            skeleton: 'Espectro Lunar',
            troll: 'Colosso do Eclipse',
            orc: 'Executor das Cinzas',
        }[kind] || 'Guardião Menor'),
        hp: baseHp,
        dmg: [baseDmg, baseDmg + spread],
        xp: Math.round((isBoss ? 58 : 16) * lootScale),
        gold: [Math.round((isBoss ? 40 : 9) * lootScale), Math.round((isBoss ? 62 : 16) * lootScale)],
        sp: min(1.24, (isBoss ? 0.88 : kind === 'bandit' ? 1.04 : 0.88) * (1 + (1 - adapt.paceMult) * 0.30)),
        ag: 14,
        ac: max(1.08, (isBoss ? 1.52 : 1.82) * adapt.paceMult),
        rs: 999,
    };

    const mesh = buildRig({ role: kind, s: ({ bandit: 0.76, skeleton: 0.78, troll: 1.10, orc: 0.96 })[kind] || 0.74 });
    const c = arenaCenter();
    const tintHex = isBoss ? bossMeta.col : '#c78cff';
    const tintCol = new THREE.Color(tintHex).lerp(new THREE.Color(0xffffff), 0.45);
    mesh.traverse(o => { if (o.material?.vertexColors) o.material.color.copy(tintCol); });

    if (isBoss) {
        const rig = mesh.userData.r, crown = new Form();
        mesh.scale.multiplyScalar(1.32);
        if (rig) rig.height *= 1.32;
        for (let i = 0; i < 7; i++) {
            const a = i * TAU / 7;
            crown.gem(i % 2 ? 0xffdc79 : parseInt(bossMeta.col.slice(1), 16), .305 * cos(a), .55, .305 * sin(a), .087, .188, .084);
        }
        crown.ring(0xffcb5a, 0, .431, 0, .298, .036, PI / 2);
        if (rig?.head) {
            crown.mount(rig.head, new THREE.MeshBasicMaterial({ vertexColors: true }), 'Coroa');
            rig.height += .41;
        }
    }

    const elite = !isBoss && (floor >= 2) && (Math.random() < min(0.55, 0.18 + floor * 0.06));
    const enemy = {
        kind: 'm',
        tower: true,
        seedPose: x * 0.65 + z * 0.89 + floor,
        k: kind,
        K,
        name: K.name,
        x, z, tx: Math.round(x), tz: Math.round(z),
        mesh,
        hp: K.hp,
        max: K.hp,
        zd: {
            tower: true,
            boss: isBoss,
            region: { id: 11, name: `Torre · Andar ${floor}`, bx: c.x, bz: c.z, color: tintHex },
        },
        hz: 11,
        cd: 0.45,
        rp: 0,
        path: [],
        st: {},
        bn: 0,
        aggro: g.t + 60,
        bossPhase: isBoss ? 1 : 0,
    };

    if (elite) {
        enemy.elite = Math.random() < 0.35 ? 'gold' : 'violet';
        enemy.name = (enemy.elite === 'gold' ? '★ ' : '✦ ') + K.name;
        enemy.K.name = enemy.name;
        enemy.hp = enemy.max = Math.round(K.hp * 1.45);
        mesh.scale.multiplyScalar(1.16);
        enemy._baseScale = mesh.scale.x;
        if (mesh.userData.r) mesh.userData.r.height *= 1.16;
    }

    mesh.position.set(x, g.getHeightAt(x, z), z);
    mesh.userData.e = enemy;
    g.scene.add(mesh);

    const tag = document.createElement('div');
    tag.className = enemy.elite ? ('tag elite elite-' + enemy.elite) : isBoss ? 'tag boss' : 'tag';
    tag.innerHTML = enemy.name + '<u><s></s></u>';
    document.getElementById('ov').appendChild(tag);
    enemy.tag = tag;
    enemy.bar = tag.querySelector('s');

    g.ents.push(enemy);
    towerMobs.push(enemy);
    return enemy;
}

function findArenaTile(cx, cz, angle, radius) {
    for (let r = radius; r >= 1.5; r -= 0.7) {
        const tx = Math.round(cx + cos(angle) * r);
        const tz = Math.round(cz + sin(angle) * r);
        if (tx >= 1 && tz >= 1 && tx < g.W - 1 && tz < g.W - 1 && !g.B[tx][tz] &&
            !g.ents.some(e => e.tx === tx && e.tz === tz)) {
            return [tx, tz];
        }
    }
    return [cx, cz - 2];
}

function startNextFloor() {
    floor++;
    currentAdapt = computeAdaptiveScaling(g.P);
    if (floor > bestFloor) {
        bestFloor = floor;
        saveRecord();
    }
    towerMobs = [];
    const c = arenaCenter();
    const isBoss = floor % 5 === 0;

    if (isBoss) {
        const meta = BOSS_ROSTER[(Math.floor(floor / 5) - 1) % BOSS_ROSTER.length];
        const [bx, bz] = findArenaTile(c.x, c.z, -PI / 2, 2.2);
        spawnTowerEnemy(meta.k, bx, bz, true, meta);
        for (let i = 0; i < 2; i++) {
            const ang = -PI * 0.8 + i * PI * 0.6;
            const [mx, mz] = findArenaTile(c.x, c.z, ang, 4.0);
            spawnTowerEnemy(i === 0 ? 'bandit' : 'skeleton', mx, mz, false, null);
        }
        duckMusic(1.5);
        play('kn1', g.P, { x: c.x, z: c.z }, 3.5);
        shake(0.32, 0.25);
        showBanner(`♛ ${meta.name.toUpperCase()}`, `ANDAR ${floor} · ${currentAdapt.grade.label} · CHEFE DO ECLIPSE`, true);
    } else {
        const count = min(6, 2 + Math.floor((floor + 1) / 2));
        const pool = floor <= 2 ? ['bandit', 'skeleton'] : floor <= 4 ? ['bandit', 'skeleton', 'troll'] : ['bandit', 'skeleton', 'troll', 'orc'];
        for (let i = 0; i < count; i++) {
            const ang = -PI + (i + 0.5) * (TAU / count);
            const [mx, mz] = findArenaTile(c.x, c.z, ang, 3.8);
            const kind = pool[(floor + i) % pool.length];
            spawnTowerEnemy(kind, mx, mz, false, null);
        }
        play('discovery', g.P);
        showBanner(`ANDAR ${floor}`, `${currentAdapt.grade.label} (PODER ${currentAdapt.score}) · ${count} INIMIGOS`, false);
    }
    syncUI();
}

function rollBlessingChoices() {
    const pool = BLESSINGS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    const adapt = currentAdapt || computeAdaptiveScaling(g.P);
    const floorBonus = min(0.45, floor * 0.035 + max(0, adapt.score - 100) * 0.00045);
    return pool.map(tpl => {
        const rRoll = Math.random() - floorBonus;
        const rarIdx = rRoll < 0.08 ? 3 : rRoll < 0.28 ? 2 : rRoll < 0.62 ? 1 : 0;
        const rar = RARITIES[rarIdx];
        const mult = [1.0, 1.35, 1.75, 2.3][rarIdx];
        return { id: tpl.id, tpl, rarIdx, rar, mult };
    });
}

function openBlessingDraft() {
    const d = ensureDOM();
    if (!d) return;
    draftOpen = true;
    g.towerDraftOpen = true;
    draftChoices = rollBlessingChoices();
    rankTone(5);
    play('reward', g.P);

    // Bonus floor-clear gold & xp
    const adapt = currentAdapt || computeAdaptiveScaling(g.P);
    const bonusGold = scaleTowerReward((18 + floor * 12) * (1 + getTowerBonuses().lootMult) * adapt.rewardMult);
    const bonusXp = scaleTowerReward((16 + floor * 10) * (1 + getTowerBonuses().lootMult) * adapt.rewardMult);
    g.P.gold += bonusGold;
    runStats.gold += bonusGold;
    runStats.xp += bonusXp;
    spawnLootFountain(g.P.x, g.P.z, bonusGold, bonusXp, { maxGold: 10, maxXp: 8, spread: 2.2, lift: 4.2 });
    deps.grantXp?.(bonusXp);

    d.tdSub.textContent = `ANDAR ${floor} CONCLUÍDO · +${bonusGold} OURO · +${bonusXp} XP`;
    d.tdCards.innerHTML = draftChoices.map((c, idx) => `
        <button class="td-card tc-${c.rar.id}" data-card="${idx}" style="--cc:${c.rar.hex}">
            <span class="tc-rar">${c.rar.label}</span>
            <div class="tc-ico">${c.tpl.icon}</div>
            <b>${c.tpl.name}</b>
            <p>${c.tpl.desc(c.mult)}</p>
            <kbd>${idx + 1}</kbd>
        </button>
    `).join('');
    d.draft.hidden = false;
    syncUI();
}

export function pickBlessing(idx) {
    if (!draftOpen || !draftChoices[idx]) return false;
    const choice = draftChoices[idx];
    pickedCards.push(choice);
    cachedBonuses = null;
    choice.tpl.instant?.(choice.mult, choice.rarIdx);

    draftOpen = false;
    g.towerDraftOpen = false;
    if (dom) dom.draft.hidden = true;

    play('level', g.P);
    screenFlash('level', 0.45, 2.6);
    showFloatingText(g.P, `${choice.tpl.icon} ${choice.tpl.name}!`, choice.rar.hex, 'counter');
    deps.say?.(`<b>Bênção [${choice.rar.label}]:</b> ${choice.tpl.icon} ${choice.tpl.name} (${choice.tpl.desc(choice.mult)}).`, 'npc');

    startNextFloor();
    return true;
}

/**
 * Called by combat.js when a Tower enemy dies.
 */
export function onTowerEnemyKilled(enemy, goldEarned, xpEarned) {
    if (!active) return;
    runStats.kills++;
    runStats.gold += goldEarned || 0;
    runStats.xp += xpEarned || 0;
    if (enemy.zd?.boss && (currentAdapt?.minRelic || 0) >= 3) dropRelicAt(enemy.x + 0.4, enemy.z + 0.4, 3);
    const idx = towerMobs.indexOf(enemy);
    if (idx >= 0) towerMobs.splice(idx, 1);
    syncUI();

    if (towerMobs.length === 0 && !draftOpen) {
        if (floor > bestFloor) {
            bestFloor = floor;
            saveRecord();
        }
        setTimeout(() => {
            if (active && towerMobs.length === 0 && !draftOpen) openBlessingDraft();
        }, 680);
    }
}

/**
 * Trigger Explosive Eclipse Clone when player dodges with the Clone Blessing.
 */
export function triggerTowerDodge(x, z) {
    if (!active) return;
    const b = getTowerBonuses();
    if (b.dodgeRage && g.P) {
        g.P.b.rage = max(g.P.b.rage || 0, 3.0);
    }
    if (b.dodgeClone > 0) {
        cloneBombs.push({ x, z, t: 0, dur: 0.48, dmg: Math.round(b.dodgeClone + g.P.lv * 1.6) });
    }
}

/**
 * Exit the Tower cleanly (voluntarily or upon falling in battle) and restore the world.
 */
export function exitTower(reason = 'retreat') {
    if (!active) return;
    const reached = floor;
    const cardsCount = pickedCards.length;

    active = false;
    g.towerActive = false;
    draftOpen = false;
    g.towerDraftOpen = false;
    cloneBombs = [];
    clearProjectilesAndWindups();

    // Remove remaining Tower mobs cleanly
    for (const m of towerMobs) {
        interrupt(m);
        const i = g.ents.indexOf(m);
        if (i >= 0) g.ents.splice(i, 1);
        if (m.tag) m.tag.remove();
        g.scene.remove(m.mesh);
        disposeActor(m.mesh);
    }
    towerMobs = [];

    // Restore suspended open-world enemies
    for (const e of suspendedWorld) {
        e.mesh.visible = true;
        if (!g.ents.includes(e)) g.ents.push(e);
    }
    suspendedWorld = [];

    // Return hero safely with full HP & Mana
    const back = reason === 'defeat' ? { x: 34, z: 35 } : (returnPos || { x: 34, z: 35 });
    g.P.hp = g.P.max;
    g.P.mana = g.P.mm;
    g.P.b = {};
    moveHeroTo(back.x, back.z);
    play('revive', g.P);

    if (dom) {
        dom.draft.hidden = true;
        dom.banner.hidden = true;
        dom.summary.innerHTML = `
            <div class="ts-box">
                <small>${reason === 'defeat' ? 'VOCÊ CAIU NA TORRE · TODO O LOOT FOI MANTIDO!' : 'EXPEDIÇÃO ENCERRADA'} · ${currentAdapt?.grade?.label || 'GRAU C'} (PODER ${currentAdapt?.score || 100})</small>
                <h3>⛩ ANDAR ${reached} ALCANÇADO</h3>
                <div class="ts-grid">
                    <div><span>Recorde</span><b>Andar ${bestFloor}</b></div>
                    <div><span>Abates</span><b>${runStats.kills}</b></div>
                    <div><span>Bênçãos</span><b>${cardsCount}</b></div>
                    <div><span>Ouro ganho</span><b>+${runStats.gold}</b></div>
                </div>
                <div class="ts-actions">
                    <button id="tsAgain" type="button">Jogar de novo</button>
                    <button id="tsClose" type="button">Voltar a Vilarrubra</button>
                </div>
            </div>
        `;
        dom.summary.querySelector('#tsAgain').onclick = (e) => {
            e.stopPropagation();
            dom.summary.hidden = true;
            enterTower();
        };
        dom.summary.hidden = false;
    }

    pickedCards = [];
    cachedBonuses = null;
    deps.updateHUD?.();
    syncUI();
    deps.say?.(`<b>Torre do Eclipse:</b> você chegou ao <b>Andar ${reached}</b> (Recorde: Andar ${bestFloor}) e manteve todo o ouro, XP e Relíquias!`, 'npc');
}

let lastUnlockLevel = null;
export function updateTower(dt) {
    const unlockLevel = canEnterTower(g.P?.lv);
    if (lastUnlockLevel !== unlockLevel) {
        lastUnlockLevel = unlockLevel;
        syncTowerEntry();
        portalPromptShown = false;
    }
    if (bannerTimer > 0) {
        bannerTimer -= dt;
        if (bannerTimer <= 0 && dom) dom.banner.hidden = true;
    }

    // Proximity hint near the Eclipse Rift in Praça do Sol
    if (!active && g.P && g.started && !g.ccOpen) {
        const nearPortal = hypot(g.P.x - PORTAL.x, g.P.z - PORTAL.z) < 2.1;
        if (nearPortal && !portalPromptShown) {
            portalPromptShown = true;
            const v = document.getElementById('verdict');
            if (v) {
                v.textContent = !canEnterTower(g.P.lv) ? TOWER_UNLOCK_MESSAGE : 'Fenda da Torre do Eclipse · Toque em ⛩ Torre ou pressione K!';
                g.hintUntil = g.t + 2.2;
            }
        } else if (!nearPortal) {
            portalPromptShown = false;
        }
    }

    if (!active) return;

    // Keep player inside the circular arena boundary smoothly
    const c = arenaCenter();
    const dx = g.P.x - c.x, dz = g.P.z - c.z;
    const dist = hypot(dx, dz);
    if (dist > 6.2) {
        const k = 6.2 / dist;
        g.P.x = c.x + dx * k;
        g.P.z = c.z + dz * k;
        g.P.tx = Math.round(g.P.x);
        g.P.tz = Math.round(g.P.z);
        g.P.mesh.position.set(g.P.x, g.getHeightAt(g.P.x, g.P.z), g.P.z);
    }

    // Detonate Explosive Eclipse Clones
    for (let i = cloneBombs.length - 1; i >= 0; i--) {
        const cb = cloneBombs[i];
        cb.t += dt;
        if (cb.t >= cb.dur) {
            cloneBombs.splice(i, 1);
            play('so1', g.P, { x: cb.x, z: cb.z }, 2.8);
            shake(0.22, 0.16);
            for (const m of g.ents.slice()) {
                if (m.kind === 'm' && m.hp > 0 && distance(m, cb) <= 3.1) {
                    m.st.stun = max(m.st.stun || 0, 1.35);
                    interrupt(m);
                    deps.dealDamage?.(g.P, m, cb.dmg, { proc: true, tag: '🌀', col: '#d18cff' });
                }
            }
        }
    }
}

/**
 * Render the Vilarrubra Eclipse Rift Portal & Arena Ritual Boundary inside Brush (0 extra draw calls).
 */
export function renderTowerFX(brush, t) {
    const p = g.P;
    if (!p) return;

    // 1. Swirling Eclipse Rift Portal in Praça do Sol (30, 35)
    if (!active && hypot(p.x - PORTAL.x, p.z - PORTAL.z) < 16) {
        const y = g.getHeightAt(PORTAL.x, PORTAL.z);
        brush.pillar(PORTAL.x, PORTAL.z, 0.55, 3.6, 0xb85cff, 0xffe494, 0.58, t * 2.2);
        brush.arc(PORTAL.x, PORTAL.z, 0.10, 1.05, 0.042, 0xc975ff, 0.90, t * 1.6, PI * 1.6, 0, 24, true, true);
        brush.arc(PORTAL.x, PORTAL.z, 0.14, 0.78, 0.028, 0xffd564, 0.85, -t * 2.4, PI * 1.4, 0, 18, true, true);
        brush.star(PORTAL.x, y + 1.55 + sin(t * 2.8) * 0.14, PORTAL.z, 0.42, 0xffdf7a, 0.92);
    }

    if (!active) return;

    // 2. Arena Magic Boundary Ring
    const c = arenaCenter();
    const boss = floor % 5 === 0;
    const col = boss ? 0xff5a45 : 0xc472ff;
    brush.arc(c.x, c.z, 0.12, 6.25, 0.065, col, 0.72, t * 0.5, TAU, 0, 44, false, true);
    brush.arc(c.x, c.z, 0.16, 5.95, 0.025, 0xffdf80, 0.48, -t * 0.7, TAU, 0, 36, false, true);

    // 3. Explosive Clone Bombs ticking
    for (let i = 0; i < cloneBombs.length; i++) {
        const cb = cloneBombs[i];
        const u = min(1, cb.t / cb.dur);
        const y = g.getHeightAt(cb.x, cb.z);
        brush.pillar(cb.x, cb.z, 0.28 * (1 + u * 0.6), 1.6 * (1 - u * 0.25), 0xcb74ff, 0xffffff, 0.82, t * 6);
        brush.arc(cb.x, cb.z, 0.10, 0.4 + u * 2.6, 0.04, 0xe1a6ff, 1 - u * 0.3, t * 4, TAU, 0, 24, false, true);
        brush.star(cb.x, y + 0.9, cb.z, 0.35 + u * 0.3, 0xffffff, 0.95);
    }
}
