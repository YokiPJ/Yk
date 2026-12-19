/**
 * Pack 3 — Arena de Duelo Anime (1v1 Boss Battles & Boss Rush vs os 6 Heróis da Sessão Anime)
 * - Dificuldade 100% Adaptativa: escala HP, dano, ritmo dos golpes e recompensas com base no seu
 *   Nível, Relíquias equipadas, Forja +10/Infusão Elemental, Armadura e Passivas do Herói!
 * - Enfrente Naruto, Luffy, Zoro, Sasuke, Jotaro e Goku como chefes 3D completos com Transformação Fase II
 * - Golpes assinatura distintos por chefe (Clones, Gatling, Tatsumaki, Amaterasu, Za Warudo, Kamehameha)
 * - Sem perda de ouro ao perder · Recordes salvos em localStorage
 */
import { gameState as g } from '../core/gameState.js';
import { realms } from '../world/realms.js';
import { travelers, travelerRig } from '../player/anime.js';
import { portraits } from '../player/portraits.js';
import { applyTransformToRig, getActiveAnimeHero } from './animePowers.js';
import { ARMORS, showFloatingText } from '../player/player.js';
import { cue, rankTone } from '../resonance/audio.js';
import { play } from '../resonance/effects.js';
import { duckMusic } from '../resonance/music.js';
import { hitstop, slowMo, shake, zoomPunch, screenFlash, knockback } from './juice.js';
import { spawnLootFountain, registerPerfectDodge } from './dopamine.js';
import { addLightningArc, getRelicBonuses } from './progression.js';
import { getForgeBonuses } from './forgeAndElements.js';
import { getMasteryBonuses } from './seaProgression.js';
import { interrupt, signal, progress, removeMesh } from './cues.js';
import { distance, impact, clearLine } from './rhythm.js';
import { disposeActor } from '../player/characterModels.js';
import { isTowerActive, exitTower } from './tower.js';

const { sin, cos, atan2, hypot, max, min, PI } = Math;
const TAU = PI * 2;
const STORAGE_KEY = 'hinaria.v12.animeDuels';

export const ANIME_BOSSES = [
    {
        id: 'naruto', name: 'Naruto Uzumaki', title: 'Sétimo Hokage', tfId: 'kcm',
        formName: 'MODO KURAMA', diff: '★☆☆☆☆', accent: '#ff9b2e', hex: 0xff9b2e,
        hp: 205, dmg: 6, gold: 120, xp: 110, essence: 3, sp: 1.06, ac: 1.72,
        sigName: 'RASENGAN!', rangedName: 'CLONES DAS SOMBRAS!', burstName: 'ONDA KURAMA!',
        sigAct: 'dashStrike', burstAct: 'echo', shotCol: 0xffaa33,
    },
    {
        id: 'luffy', name: 'Monkey D. Luffy', title: 'Rei dos Piratas', tfId: 'gear5',
        formName: 'GEAR 5 · NIKA', diff: '★★☆☆☆', accent: '#ff4252', hex: 0xff4252,
        hp: 245, dmg: 7, gold: 155, xp: 145, essence: 4, sp: 1.02, ac: 1.66,
        sigName: 'GOMU GATLING!', rangedName: 'GOMU PISTOL!', burstName: 'BAJRANG IMPACT!',
        sigAct: 'ora', burstAct: 'charged', shotCol: 0xff5a3c,
    },
    {
        id: 'zoro', name: 'Roronoa Zoro', title: 'Rei do Inferno', tfId: 'asura',
        formName: 'REI DO INFERNO', diff: '★★★☆☆', accent: '#49e07c', hex: 0x49e07c,
        hp: 285, dmg: 8, gold: 195, xp: 185, essence: 5, sp: 1.04, ac: 1.58,
        sigName: 'ONI GIRI!', rangedName: 'TATSUMAKI!', burstName: 'CORTE ASURA!',
        sigAct: 'dashStrike', burstAct: 'charged', shotCol: 0x45ff8e,
    },
    {
        id: 'sasuke', name: 'Sasuke Uchiha', title: 'Sombra do Sharingan', tfId: 'susanoo',
        formName: 'SUSANOO PERFEITO', diff: '★★★★☆', accent: '#a855f7', hex: 0xa855f7,
        hp: 325, dmg: 9, gold: 240, xp: 230, essence: 6, sp: 1.08, ac: 1.54,
        sigName: 'CHIDORI!', rangedName: 'AMATERASU!', burstName: 'FLECHA DE INDRA!',
        sigAct: 'dashStrike', burstAct: 'echo', shotCol: 0xa855f7,
    },
    {
        id: 'jotaro', name: 'Jotaro Kujo', title: 'Estrela de Platina', tfId: 'starplatinum',
        formName: 'STAR PLATINUM', diff: '★★★★☆', accent: '#818cf8', hex: 0x818cf8,
        hp: 365, dmg: 10, gold: 290, xp: 280, essence: 7, sp: 0.98, ac: 1.50,
        sigName: 'ORA ORA RUSH!', rangedName: 'STAR FINGER!', burstName: 'ZA WARUDO!',
        sigAct: 'ora', burstAct: 'charged', shotCol: 0x818cf8,
    },
    {
        id: 'goku', name: 'Son Goku', title: 'Lenda Saiyajin', tfId: 'ssj',
        formName: 'SUPER SAIYAJIN', diff: '★★★★★', accent: '#ffe14a', hex: 0xffe14a,
        hp: 415, dmg: 11, gold: 380, xp: 360, essence: 9, sp: 1.12, ac: 1.44,
        sigName: 'TELETRANSPORTE!', rangedName: 'KAMEHAMEHA!', burstName: 'SUPERNOVA SSJ!',
        sigAct: 'kame', burstAct: 'echo', shotCol: 0x5ce8ff,
    },
];

const ADAPTIVE_GRADES = [
    { min: 0,   id: 'C',       label: 'GRAU C',       col: '#94a3b8' },
    { min: 135, id: 'B',       label: 'GRAU B',       col: '#60efdb' },
    { min: 195, id: 'A',       label: 'GRAU A',       col: '#7dd3fc' },
    { min: 275, id: 'S',       label: 'GRAU S',       col: '#c084fc' },
    { min: 380, id: 'SS',      label: 'GRAU SS',      col: '#ffb84d' },
    { min: 510, id: 'ECLIPSE', label: 'GRAU ECLIPSE', col: '#ff5d7a' },
];

let deps = {};
let dom = null;
let active = false;
let menuOpen = false;
let rushMode = false;
let currentIdx = 0;
let currentBoss = null;
let returnPos = null;
let suspendedWorld = [];
let bannerTimer = 0;
let duelClock = 0;
let playerBurn = null; // { left, tick, dmg, from }
let record = { beaten: [], rushBest: 0, wins: 0 };

function arenaCenter() {
    const r = realms[3]; // Areias de Ilyr (wide, bright sunlit desert temple arena)
    return { x: r.bx, z: r.bz };
}

/**
 * Compute real-time Adaptive Difficulty Scaling from the hero's Level, Relics, Forge & Passives.
 */
export function computeAdaptiveScaling(p = g.P) {
    const lv = max(1, p?.lv || 1);
    const relic = getRelicBonuses();
    const fg = getForgeBonuses();
    const armorDef = ARMORS[p?.ar || 0]?.def || 0;
    const weaponBonus = p?.bonus || 0;
    const hasAnimeKit = Boolean(p && getActiveAnimeHero(p));

    // 1. Level scaling (baseline 1.0 at Lv 1)
    const lvOff = (lv - 1) * 0.16;
    const lvDef = (lv - 1) * 0.11;

    // 2. Relics power (offensive procs/crits + sustain/defensive passives)
    const relicOff =
        (relic.lightningChance * (0.45 + relic.lightningPower * 0.5)) +
        (relic.critNova * 0.35) +
        (relic.critChance * 1.65) +
        (relic.critDmg * 0.48) +
        (relic.skillBonus * 0.90) +
        (relic.dodgeNova * 0.014);

    const relicDef =
        (relic.dmgReduce * 1.15) +
        (relic.lifesteal * 0.95) +
        (relic.killHeal * 0.35) +
        (relic.thorns * 0.22) +
        (relic.manaRegen * 0.18) +
        (relic.dodgeCdReduce * 0.45) +
        (relic.moveSpeed * 0.30);

    // 3. Forge +1..+10 & Elemental Infusion passives
    const forgeOff = (fg.dmg * 0.026) + (fg.crit * 1.8) + (fg.infusion ? 0.14 : 0);

    // 4. Character Passives & Gear (Anime Hero kit + Transformations, Weapon Bonus, Armor Tier, Replay)
    const mst = getMasteryBonuses(p);
    const passiveOff = (hasAnimeKit ? 0.16 : 0) + (weaponBonus * 0.028) + (p?.rl ? 0.05 : 0) + (mst.dmgMult * 0.85) + (mst.skillBonus * 0.45);
    const passiveDef = (armorDef * 0.065) + (hasAnimeKit ? 0.08 : 0) + (mst.dmgReduce * 0.90);

    // Combine into balanced multipliers
    const hpMult = 1 + lvOff + (relicOff * 0.95) + (relicDef * 0.35) + (forgeOff * 0.92) + passiveOff;
    const dmgMult = 1 + lvDef + (relicDef * 0.72) + passiveDef + (fg.level * 0.025);

    // Pace tightens smoothly as player power climbs, while keeping Clash/Parry windows responsive
    const totalPowerBoost = (hpMult - 1) * 0.65 + (dmgMult - 1) * 0.45;
    const paceMult = max(0.76, 1 - totalPowerBoost * 0.085);

    // Rewards scale up generously with adaptive difficulty!
    const rewardMult = 1 + totalPowerBoost * 0.58;
    const score = Math.round(100 * (1 + totalPowerBoost));

    let grade = ADAPTIVE_GRADES[0];
    for (const gr of ADAPTIVE_GRADES) {
        if (score >= gr.min) grade = gr;
    }

    const minRelic = score >= 460 ? 3 : score >= 250 ? 2 : 1;

    return {
        score,
        grade,
        hpMult,
        dmgMult,
        paceMult,
        rewardMult,
        minRelic,
        breakdown: {
            lv,
            relicPct: Math.round((relicOff + relicDef) * 100),
            forgeLv: fg.level,
            infusion: fg.infusion,
            passivePct: Math.round((passiveOff + passiveDef) * 100),
            armorDef,
            hasAnimeKit,
        },
    };
}

function loadRecord() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (raw && Array.isArray(raw.beaten)) record.beaten = raw.beaten;
        if (raw && Number.isFinite(raw.rushBest)) record.rushBest = raw.rushBest;
        if (raw && Number.isFinite(raw.wins)) record.wins = raw.wins;
    } catch {}
}

function saveRecord() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch {}
}

function isBlocked(x, z) {
    const rx = Math.round(x), rz = Math.round(z);
    return rx <= 0 || rz <= 0 || rx >= g.W - 1 || rz >= g.W - 1 || !!g.B?.[rx]?.[rz];
}

function ri(a, b) {
    return Math.floor(Math.random() * (b - a + 1)) + a;
}

export function isAnimeDuelActive() { return active; }
export function isAnimeDuelMenuOpen() { return menuOpen; }

function ensureDOM() {
    if (dom) return dom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    // 1. Entry button
    const entryBtn = document.createElement('button');
    entryBtn.id = 'duelBtn';
    entryBtn.type = 'button';
    entryBtn.title = 'Arena de Duelo Anime · Dificuldade Adaptativa (Tecla N)';
    entryBtn.innerHTML = `<span>⚡</span><b>Duelos</b><small id="duelRec">0/6</small>`;
    entryBtn.onclick = (e) => {
        e.stopPropagation();
        toggleAnimeDuel();
    };
    ov.appendChild(entryBtn);

    // 2. Active Duel HUD pill
    const hud = document.createElement('div');
    hud.id = 'duelHud';
    hud.hidden = true;
    hud.innerHTML = `
        <div class="dh-main">
            <span class="dh-ico">⚡</span>
            <div class="dh-info">
                <b id="dhTitle">DUELO ANIME</b>
                <small id="dhMeta">Fase I · 00:00</small>
            </div>
            <button id="dhExit" type="button" title="Sair da Arena de Duelo">Sair</button>
        </div>
    `;
    hud.querySelector('#dhExit').onclick = (e) => {
        e.stopPropagation();
        exitAnimeDuel('retreat');
    };
    ov.appendChild(hud);

    // 3. Duel Announcement Banner
    const banner = document.createElement('div');
    banner.id = 'duelBanner';
    banner.hidden = true;
    ov.appendChild(banner);

    // 4. Anime Boss Selection Modal
    const modal = document.createElement('div');
    modal.id = 'duelModal';
    modal.hidden = true;
    modal.innerHTML = `
        <div class="dm-shell">
            <header class="dm-head">
                <div>
                    <small>HINÁRIA · PACK 3 · ESCALA ADAPTATIVA</small>
                    <h2>⚡ ARENA DE DUELO ANIME</h2>
                    <p>Os chefes se adaptam automaticamente ao seu Nível, Relíquias, Forja e Passivas!</p>
                </div>
                <button id="dmClose" type="button">Fechar</button>
            </header>
            <div class="dm-adapt" id="dmAdapt"></div>
            <div class="dm-grid" id="dmGrid"></div>
            <footer class="dm-foot">
                <button id="dmRush" type="button">🔥 BOSS RUSH (1 → 6 SEGUIDOS)</button>
                <span id="dmStat"></span>
            </footer>
        </div>
    `;
    modal.onclick = (e) => {
        if (e.target === modal || e.target.closest('#dmClose')) {
            closeAnimeDuelMenu();
            return;
        }
        const card = e.target.closest('[data-boss]');
        if (card) {
            e.stopPropagation();
            startAnimeDuel(Number(card.dataset.boss), false);
            return;
        }
        if (e.target.closest('#dmRush')) {
            e.stopPropagation();
            startAnimeDuel(0, true);
        }
    };
    ov.appendChild(modal);

    // 5. Post-Duel Summary Modal
    const summary = document.createElement('div');
    summary.id = 'duelSummary';
    summary.hidden = true;
    summary.onclick = (e) => {
        if (e.target === summary || e.target.closest('#dsClose')) {
            summary.hidden = true;
        }
    };
    ov.appendChild(summary);

    dom = {
        entryBtn,
        rec: entryBtn.querySelector('#duelRec'),
        hud,
        dhTitle: hud.querySelector('#dhTitle'),
        dhMeta: hud.querySelector('#dhMeta'),
        banner,
        modal,
        dmAdapt: modal.querySelector('#dmAdapt'),
        dmGrid: modal.querySelector('#dmGrid'),
        dmStat: modal.querySelector('#dmStat'),
        summary,
    };
    syncUI();
    return dom;
}

function renderBossGrid() {
    const d = ensureDOM();
    if (!d) return;
    const adapt = computeAdaptiveScaling(g.P);
    const bk = adapt.breakdown;
    const lootPct = Math.round((adapt.rewardMult - 1) * 100);
    const relLabel = adapt.minRelic >= 3 ? 'Lendária' : adapt.minRelic === 2 ? 'Épica+' : 'Rara+';

    d.dmAdapt.style.setProperty('--gc', adapt.grade.col);
    d.dmAdapt.innerHTML = `
        <span class="dma-badge">${adapt.grade.label} · PODER ${adapt.score}</span>
        <div class="dma-pills">
            <span>Nv. ${bk.lv}</span>
            <span>Relíquias +${bk.relicPct}%</span>
            <span>Forja +${bk.forgeLv}${bk.infusion ? ' · Elem.' : ''}</span>
            <span>Passivas +${bk.passivePct}%</span>
            <b>Loot ${lootPct > 0 ? '+' + lootPct + '%' : 'Base'} · Relíquia ${relLabel}</b>
        </div>
    `;

    d.dmGrid.innerHTML = ANIME_BOSSES.map((b, idx) => {
        const tvIdx = travelers.findIndex(v => v.id === b.id);
        const img = tvIdx >= 0 ? portraits[tvIdx] : '';
        const won = record.beaten.includes(b.id);
        const scaledHp = Math.round(b.hp * adapt.hpMult);
        const scaledGold = Math.round(b.gold * adapt.rewardMult);
        const scaledXp = Math.round(b.xp * adapt.rewardMult);
        return `
            <button class="dm-card ${won ? 'won' : ''}" data-boss="${idx}" style="--ac:${b.accent}">
                <img src="${img}" alt="" width="54" height="54" draggable="false">
                <div class="dm-info">
                    <div class="dm-top"><b>${b.name}</b><span class="dm-diff">${b.diff}</span></div>
                    <small class="dm-sub">HP ${scaledHp} · Fase II: ${b.formName}</small>
                    <div class="dm-loot"><span>+${scaledGold} ouro</span><span>+${scaledXp} XP</span>${won ? '<em class="dm-win">🏆 Vencido</em>' : '<em>Desafiar</em>'}</div>
                </div>
            </button>
        `;
    }).join('');
    d.dmStat.textContent = `Chefes vencidos: ${record.beaten.length}/6 · Boss Rush recorde: ${record.rushBest}/6`;
}

function syncUI() {
    const d = ensureDOM();
    if (!d) return;
    d.entryBtn.hidden = active;
    d.rec.textContent = `${record.beaten.length}/6`;
    d.hud.hidden = !active;
    if (active && currentBoss) {
        const meta = ANIME_BOSSES[currentIdx];
        const gradeLbl = currentBoss.adapt?.grade?.label || 'GRAU C';
        const phaseTxt = currentBoss.bossPhase >= 2 ? `FASE II · ${meta.formName}` : 'FASE I';
        const mm = String(Math.floor(duelClock / 60)).padStart(2, '0');
        const ss = String(Math.floor(duelClock % 60)).padStart(2, '0');
        d.dhTitle.textContent = rushMode ? `BOSS RUSH ${currentIdx + 1}/6 · ${meta.name}` : `VS ${meta.name} · ${gradeLbl}`;
        d.dhMeta.textContent = `${phaseTxt} · ${mm}:${ss}`;
        d.hud.style.setProperty('--ac', meta.accent);
        d.hud.classList.toggle('phase2', currentBoss.bossPhase >= 2);
    }
}

function showBanner(title, sub, col = '#ffe14a') {
    const d = ensureDOM();
    if (!d) return;
    d.banner.style.setProperty('--ac', col);
    d.banner.className = 'db-play';
    d.banner.innerHTML = `<small>${sub}</small><b>${title}</b>`;
    d.banner.hidden = false;
    void d.banner.offsetWidth;
    bannerTimer = 2.1;
}

export function initAnimeDuel(callbacks = {}) {
    deps = callbacks;
    loadRecord();
    ensureDOM();
    syncUI();
}

export function openAnimeDuelMenu() {
    if (!g.started || g.ccOpen || g.optionsOpen || g.journalOpen || active) return;
    const d = ensureDOM();
    if (!d) return;
    renderBossGrid();
    menuOpen = true;
    g.duelMenuOpen = true;
    d.modal.hidden = false;
    cue('open');
}

export function closeAnimeDuelMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    g.duelMenuOpen = false;
    if (dom) dom.modal.hidden = true;
    cue('close');
}

export function toggleAnimeDuel() {
    if (!g.started || g.ccOpen || g.optionsOpen || g.journalOpen) return;
    if (active) exitAnimeDuel('retreat');
    else if (menuOpen) closeAnimeDuelMenu();
    else openAnimeDuelMenu();
}

function clearProjectilesAndWindups() {
    for (const m of g.ents) interrupt(m);
    for (const shot of g.pr) removeMesh(shot.m);
    g.pr.length = 0;
    playerBurn = null;
}

function moveHeroTo(x, z) {
    const p = g.P;
    Object.assign(p, {
        x, z, tx: Math.round(x), tz: Math.round(z),
        vx: 0, vz: 0, spd: 0, stp: 0, path: [],
        pursue: false, queue: null, strike: null, dash: null, lunge: null, greet: false,
    });
    p.mesh.position.set(x, g.getHeightAt(x, z), z);
    g.L.copy(p.mesh.position);
    g.tgt = null;
}

function spawnAnimeBoss(meta) {
    const c = arenaCenter();
    const adapt = computeAdaptiveScaling(g.P);

    const hp = Math.round(meta.hp * adapt.hpMult);
    // Scale boss damage with level, armor & defensive passives, with an anti-one-shot cap
    const rawDmg = max(4, Math.round(meta.dmg * adapt.dmgMult));
    const safeCeiling = max(8, Math.round((g.P?.max || 100) * 0.24));
    const baseDmg = min(rawDmg, safeCeiling);
    const dmgSpread = max(3, Math.round(baseDmg * 0.35));

    const tv = travelers.find(v => v.id === meta.id) || travelers[6];
    const mesh = travelerRig(tv, 'knight', 0);
    mesh.scale.setScalar(0.66);
    if (mesh.userData.r) mesh.userData.r.height *= 0.66;

    const bx = c.x, bz = c.z - 2.6;
    const K = {
        name: meta.name,
        hp,
        dmg: [baseDmg, baseDmg + dmgSpread],
        xp: Math.round(meta.xp * adapt.rewardMult),
        gold: [Math.round(meta.gold * 0.9 * adapt.rewardMult), Math.round(meta.gold * 1.15 * adapt.rewardMult)],
        sp: min(1.26, meta.sp * (1 + (1 - adapt.paceMult) * 0.35)),
        ag: 16,
        ac: max(1.05, meta.ac * adapt.paceMult),
        rs: 999,
    };

    const boss = {
        kind: 'm',
        animeDuel: true,
        animeMeta: meta,
        adapt,
        seedPose: 1.7,
        k: 'orc',
        K,
        name: meta.name,
        x: bx, z: bz, tx: Math.round(bx), tz: Math.round(bz),
        mesh,
        hp, max: hp,
        _baseScale: 0.66,
        zd: {
            duel: true,
            boss: true,
            region: { id: 10, name: `Arena Anime · ${adapt.grade.label}`, bx: c.x, bz: c.z, color: meta.accent },
        },
        hz: 10,
        cd: 1.0,
        rp: 0,
        path: [],
        st: {},
        bn: 0,
        aggro: g.t + 999,
        bossPhase: 1,
        _sigCd: g.t + 3.0 * adapt.paceMult,
        _rangedCd: g.t + 4.2 * adapt.paceMult,
        _burstCd: g.t + 7.2 * adapt.paceMult,
    };

    mesh.position.set(bx, g.getHeightAt(bx, bz), bz);
    mesh.rotation.y = 0; // face south toward hero
    mesh.userData.e = boss;
    g.scene.add(mesh);

    const tag = document.createElement('div');
    tag.className = 'tag boss';
    tag.innerHTML = `⚡ ${meta.name} [${adapt.grade.id}]<u><s></s></u>`;
    document.getElementById('ov').appendChild(tag);
    boss.tag = tag;
    boss.bar = tag.querySelector('s');

    g.ents.push(boss);
    g.tgt = boss;
    currentBoss = boss;
    return boss;
}

export function startAnimeDuel(idx = 0, isRush = false) {
    if (!g.P || !g.started) return;
    if (isTowerActive()) exitTower('retreat');
    closeAnimeDuelMenu();
    if (dom) dom.summary.hidden = true;

    const c = arenaCenter();
    if (!active) {
        returnPos = { x: g.P.x, z: g.P.z };
        active = true;
        g.duelActive = true;
        suspendedWorld = [];
        for (let i = g.ents.length - 1; i >= 0; i--) {
            const e = g.ents[i];
            if (e.kind === 'm' && hypot(e.x - c.x, e.z - c.z) < 24) {
                interrupt(e);
                e.mesh.visible = false;
                if (e.tag) e.tag.hidden = true;
                suspendedWorld.push(e);
                g.ents.splice(i, 1);
            }
        }
    } else if (currentBoss) {
        interrupt(currentBoss);
        const i = g.ents.indexOf(currentBoss);
        if (i >= 0) g.ents.splice(i, 1);
        if (currentBoss.tag) currentBoss.tag.remove();
        g.scene.remove(currentBoss.mesh);
        disposeActor(currentBoss.mesh);
        currentBoss = null;
    }

    rushMode = isRush;
    currentIdx = max(0, min(ANIME_BOSSES.length - 1, idx));
    duelClock = 0;
    clearProjectilesAndWindups();

    // Full hero restore before each duel
    g.P.hp = g.P.max;
    g.P.mana = g.P.mm;
    g.P.cds = [0, 0, 0];
    g.P.b = {};
    moveHeroTo(c.x, c.z + 3.2);
    g.P.mesh.rotation.y = PI;

    const meta = ANIME_BOSSES[currentIdx];
    const boss = spawnAnimeBoss(meta);
    const adapt = boss.adapt;

    duckMusic(1.6);
    play('kn1', g.P, { x: c.x, z: c.z }, 3.4);
    screenFlash('level', 0.62, 2.1);
    zoomPunch(-0.12);
    showBanner(
        `⚡ ${meta.name.toUpperCase()}`,
        rushMode
            ? `BOSS RUSH ${currentIdx + 1}/6 · ${adapt.grade.label} (PODER ${adapt.score})`
            : `${adapt.grade.label} (PODER ${adapt.score}) · ${meta.title.toUpperCase()}`,
        meta.accent
    );
    deps.say?.(
        `<b>Arena Anime (${adapt.grade.label}):</b> <b>${meta.name}</b> ajustado ao seu poder (${boss.max} HP · Loot ×${adapt.rewardMult.toFixed(2)}).`,
        'npc'
    );
    deps.updateHUD?.();
    syncUI();
}

function triggerBossPhase2Transform(boss) {
    if (boss.bossPhase >= 2) return;
    boss.bossPhase = 2;
    const meta = boss.animeMeta;
    const rig = boss.mesh?.userData?.r;
    if (rig) applyTransformToRig(rig, meta.tfId);

    // Heal scales subtly with grade (10%..15%) on dramatic Phase II awakening
    const healPct = boss.adapt?.score >= 275 ? 0.14 : 0.10;
    const heal = Math.round(boss.max * healPct);
    boss.hp = min(boss.max, boss.hp + heal);
    boss.cd = 0.85;
    boss.at = 1;
    boss.attackDuration = 0.55;
    boss.action = meta.burstAct || 'echo';
    interrupt(boss);

    rankTone(7);
    duckMusic(2.0);
    play('so1', boss, boss, 3.6);
    slowMo(0.28, 0.42);
    hitstop(0.08);
    shake(0.42, 0.30);
    zoomPunch(-0.14);
    screenFlash('crit', 0.72, 2.0);
    showFloatingText(boss, `⚡ ${meta.formName}!`, meta.accent, 'counter');
    showBanner(meta.formName, `${meta.name.toUpperCase()} DESPERTOU A FASE II!`, meta.accent);
    deps.say?.(`<b>${meta.name}</b> ativou <b>${meta.formName}</b>! Cuidado com ataques duplos e explosões de aura!`, 'dmg');
    syncUI();
}

function fireBossShot(m, p, meta, shotDmg, p2) {
    deps.fireProjectile?.(m, p, meta.shotCol, () => {
        if (!active || !p || p.hp <= 0) return;
        if (p.evade > 0) {
            p.mana = min(p.mm, p.mana + 5);
            p.b.counter = 4.0;
            registerPerfectDodge();
            deps.addUltimateCharge?.(16);
            showFloatingText(p, 'ESQUIVOU!', '#7effda', 'heavy');
            play('perfect', p);
        } else if (distance(m, p) <= 11.5) {
            play(p.b.guard ? 'block' : 'hurt', p);
            deps.dealDamage?.(m, p, shotDmg);
            if (meta.id === 'luffy' && p.hp > 0) knockback(p, m, 0.45);
            if (meta.id === 'sasuke' && p.hp > 0) {
                playerBurn = { left: 2.4, tick: 0.75, dmg: max(2, Math.round(shotDmg * 0.35)), from: m };
                showFloatingText(p, '🔥 AMATERASU!', '#c084fc');
            }
        }
    });
}

/**
 * Custom AI & Signature Moves for Anime Duel Bosses — scales rhythm & extra volleys with Adaptive Grade!
 */
export function updateAnimeBossThreat(m, dt) {
    const p = g.P;
    const meta = m.animeMeta;
    if (!meta || !p) return true;

    if (m.st.stun || m._air) {
        interrupt(m);
        m.path = [];
        return true;
    }

    // Trigger 3D Transformation at 55% HP!
    if (m.bossPhase < 2 && m.hp > 0 && m.hp <= m.max * 0.55) {
        triggerBossPhase2Transform(m);
        return true;
    }

    const p2 = m.bossPhase >= 2;
    const pace = m.adapt?.paceMult || 1;
    const highTier = (m.adapt?.score || 100) >= 200;
    // Keep Clash/Parry windows always fair (>= 0.50s) even at Grade ECLIPSE!
    const windScale = max(0.70, pace * (p2 ? 0.84 : 1.0));

    // 1. Resolve active telegraphed strike (Clash/Parry & Perfect Dodge ready!)
    if (m.wind) {
        const w = m.wind;
        w.left -= dt;
        progress(w);
        if (w.left <= 0) {
            const hit = impact(w, p);
            const isBurst = !!w.isBurst;
            const dmgMult = w.dmgMult || 1.0;
            const act = w.bossAct || 'basic';
            interrupt(m);
            m.at = 1;
            m.attackDuration = act === 'ora' ? 0.62 : act === 'kame' ? 0.52 : 0.42;
            m.action = act;
            // High-tier Phase II combo follow-up on close hits
            if (p2 && highTier && !isBurst && !m._p2Chain && distance(m, p) <= 2.6) {
                m._p2Chain = true;
                m.cd = 0.36;
            } else {
                m._p2Chain = false;
                m.cd = m.K.ac * (p2 ? 0.68 : 0.88);
            }
            play(isBurst ? 'so1' : 'finisher', m, { x: w.x, z: w.z }, w.radius, { col: meta.hex });
            if (isBurst) {
                shake(0.32, 0.22);
                if (meta.id === 'sasuke' || meta.id === 'goku' || meta.id === 'jotaro') {
                    addLightningArc(m.x, m.mesh.position.y + 1.1, m.z, w.x, g.getHeightAt(w.x, w.z) + 0.5, w.z, meta.hex);
                }
            }
            if (hit === 'hit') {
                play(p.b.guard ? 'block' : 'hurt', p);
                deps.dealDamage?.(m, p, max(3, Math.round(ri(...m.K.dmg) * dmgMult)));
                // Unique boss hit effects on telegraphed bursts
                if (isBurst && meta.id === 'jotaro' && p.hp > 0) {
                    slowMo(0.35, 0.45);
                    screenFlash('dodge', 0.55, 2.2);
                    showFloatingText(p, '⏱ ZA WARUDO!', '#a5b4fc', 'heavy');
                } else if (isBurst && meta.id === 'sasuke' && p.hp > 0) {
                    playerBurn = { left: 2.6, tick: 0.75, dmg: max(2, Math.round(m.K.dmg[0] * 0.4)), from: m };
                }
            } else if (hit === 'dodge' || (p.dash && w.evaded)) {
                p.mana = min(p.mm, p.mana + 6);
                p.b.counter = 4.5;
                registerPerfectDodge();
                deps.addUltimateCharge?.(24);
                slowMo(0.26, 0.50);
                zoomPunch(-0.10);
                shake(0.14, 0.14);
                screenFlash('dodge', 0.70, 2.1);
                showFloatingText(p, 'ESQUIVA PERFEITA!', '#7effda', 'counter');
                play('perfect', p);
            } else {
                showFloatingText(m, 'Errou', '#fff0c7');
            }
        }
        return true;
    }

    const gap = distance(m, p);
    const ang = atan2(p.x - m.x, p.z - m.z);

    // 2. Phase II / Periodic Signature Burst AoE (big Clash/Dodge opportunity!)
    if (m.cd <= 0 && (m._burstCd || 0) <= g.t && gap <= 4.6) {
        m._burstCd = g.t + (p2 ? 6.0 : 9.0) * pace;
        m.path = [];
        m.mesh.rotation.y = ang;
        const time = max(0.56, 0.88 * windScale);
        m.wind = {
            label: meta.burstName,
            time,
            left: time,
            radius: (p2 ? 3.55 : 2.95) + (meta.id === 'luffy' ? 0.35 : 0),
            x: m.x,
            z: m.z,
            isBurst: true,
            dmgMult: p2 ? 1.40 : 1.20,
            bossAct: meta.burstAct,
        };
        signal(m.wind);
        cue('warning', m);
        showFloatingText(m, `⚡ ${meta.burstName}`, meta.accent, 'heavy');
        return true;
    }

    // 3. Signature Gap-Closer / Teleport / Flurry (2.0..6.2 tiles)
    if (m.cd <= 0 && (m._sigCd || 0) <= g.t && gap >= 2.0 && gap <= 6.2 && clearLine(m, p, g.B)) {
        m._sigCd = g.t + (p2 ? 4.3 : 5.9) * pace;
        m.path = [];
        m.mesh.rotation.y = ang;
        if (meta.id === 'goku') {
            const sideAng = ang + PI * (Math.random() < 0.5 ? 0.35 : -0.35);
            const nx = p.x - sin(sideAng) * 1.75;
            const nz = p.z - cos(sideAng) * 1.75;
            if (!isBlocked(nx, nz)) {
                m.x = nx; m.z = nz; m.tx = Math.round(nx); m.tz = Math.round(nz);
                m.mesh.position.set(m.x, g.getHeightAt(m.x, m.z), m.z);
                m.mesh.rotation.y = atan2(p.x - m.x, p.z - m.z);
            }
            play('dodge', m, p, 1.5);
        } else {
            const step = min(2.6, gap - 1.25);
            const nx = m.x + sin(ang) * step, nz = m.z + cos(ang) * step;
            if (!isBlocked(nx, nz)) {
                m.x = nx; m.z = nz; m.tx = Math.round(nx); m.tz = Math.round(nz);
                m.mesh.position.set(m.x, g.getHeightAt(m.x, m.z), m.z);
            }
            play('dodge', m, p, 1.3);
        }
        if (meta.id === 'sasuke') {
            addLightningArc(m.x, m.mesh.position.y + 1.0, m.z, p.x, p.mesh.position.y + 1.0, p.z, meta.hex);
        }
        const newAng = atan2(p.x - m.x, p.z - m.z);
        const time = max(0.52, 0.74 * windScale);
        m.wind = {
            label: meta.sigName,
            time,
            left: time,
            radius: 2.15,
            x: m.x + sin(newAng) * 1.25,
            z: m.z + cos(newAng) * 1.25,
            dmgMult: 1.18,
            bossAct: meta.sigAct,
        };
        signal(m.wind);
        cue('warning', m);
        showFloatingText(m, meta.sigName, meta.accent, 'heavy');
        return true;
    }

    // 4. Ranged Signature Attack (Twin volley in Phase II / High Grade for Naruto, Zoro & Goku!)
    if (m.cd <= 0 && (m._rangedCd || 0) <= g.t && gap >= 2.8 && gap <= 7.5 && clearLine(m, p, g.B)) {
        m._rangedCd = g.t + (p2 ? 3.8 : 5.2) * pace;
        m.path = [];
        m.mesh.rotation.y = ang;
        m.at = 1;
        m.attackDuration = meta.id === 'goku' ? 0.56 : 0.44;
        m.action = meta.id === 'goku' ? 'kame' : 'skill';
        m.cd = m.K.ac * (p2 ? 0.85 : 1.05);
        play('so0', m, p, 1.6, { col: meta.hex });
        showFloatingText(m, meta.rangedName, meta.accent);
        const shotDmg = max(3, Math.round(ri(...m.K.dmg) * (p2 ? 1.10 : 0.92)));
        fireBossShot(m, p, meta, shotDmg, p2);
        if ((p2 || highTier) && ['naruto', 'zoro', 'goku'].includes(meta.id)) {
            setTimeout(() => {
                if (active && currentBoss === m && m.hp > 0 && p.hp > 0) {
                    fireBossShot(m, p, meta, max(2, Math.round(shotDmg * 0.75)), p2);
                }
            }, 260);
        }
        return true;
    }

    // 5. Standard Close-Range Anime Combo Telegraph
    if (gap <= 2.35 && clearLine(m, p, g.B)) {
        m.path = [];
        if (m.cd <= 0) {
            m.mesh.rotation.y = ang;
            const time = max(0.50, 0.66 * windScale);
            m.wind = {
                label: 'Golpe Anime',
                time,
                left: time,
                radius: 1.78,
                x: m.x + sin(ang) * min(gap, 1.35),
                z: m.z + cos(ang) * min(gap, 1.35),
                dmgMult: 1.0,
                bossAct: 'basic',
            };
            signal(m.wind);
            cue('warning', m);
        }
        return true;
    }

    return false;
}

/**
 * Called by combat.js when the Anime Duel Boss is defeated!
 */
export function onAnimeBossKilled(enemy, goldEarned, xpEarned) {
    if (!active || enemy !== currentBoss) return;
    const meta = ANIME_BOSSES[currentIdx];
    const adapt = enemy.adapt || computeAdaptiveScaling(g.P);
    currentBoss = null;
    playerBurn = null;

    if (!record.beaten.includes(meta.id)) record.beaten.push(meta.id);
    record.wins++;
    if (rushMode && currentIdx + 1 > record.rushBest) record.rushBest = currentIdx + 1;
    saveRecord();

    // Adaptive Victory Rewards: Scaled Essence + Guaranteed Grade-Tier Relic!
    const essGain = Math.round(meta.essence * max(1, adapt.rewardMult * 0.85));
    deps.addEssence?.(essGain, enemy);
    deps.dropRelicAt?.(enemy.x, enemy.z, max(adapt.minRelic, currentIdx >= 3 ? 2 : 1));
    const bonusGold = Math.round(meta.gold * 0.5 * adapt.rewardMult);
    g.P.gold += bonusGold;
    spawnLootFountain(enemy.x, enemy.z, bonusGold, Math.round(meta.xp * 0.4 * adapt.rewardMult), { maxGold: 16, maxXp: 10 });
    deps.updateHUD?.();

    rankTone(7);
    play('reward', g.P);
    screenFlash('level', 0.78, 1.7);

    const hasNext = currentIdx + 1 < ANIME_BOSSES.length;
    const nextMeta = hasNext ? ANIME_BOSSES[currentIdx + 1] : null;
    const mm = String(Math.floor(duelClock / 60)).padStart(2, '0');
    const ss = String(Math.floor(duelClock % 60)).padStart(2, '0');

    setTimeout(() => {
        if (!active) return;
        if (rushMode && hasNext) {
            showBanner(`🏆 ${meta.name.toUpperCase()} DERROTADO!`, `PRÓXIMO: ${nextMeta.name.toUpperCase()}...`, '#ffe46b');
            setTimeout(() => {
                if (active) startAnimeDuel(currentIdx + 1, true);
            }, 1900);
            return;
        }
        showVictorySummary(meta, goldEarned + bonusGold, essGain, `${mm}:${ss}`, nextMeta, adapt);
    }, 900);
}

function showVictorySummary(meta, totalGold, essGain, timeStr, nextMeta, adapt) {
    const d = ensureDOM();
    if (!d) return;
    const completedRush = rushMode && !nextMeta;
    d.summary.innerHTML = `
        <div class="ds-box" style="--ac:${meta.accent}">
            <small>${completedRush ? '👑 CAMPEÃO DO BOSS RUSH ANIME (6/6)!' : `🏆 VITÓRIA · ${adapt.grade.label} (PODER ${adapt.score})`}</small>
            <h3>⚡ ${meta.name.toUpperCase()} DERROTADO!</h3>
            <div class="ds-grid">
                <div><span>Tempo</span><b>${timeStr}</b></div>
                <div><span>Ouro</span><b>+${totalGold}</b></div>
                <div><span>Essência</span><b>+${essGain} ✦</b></div>
                <div><span>Vencidos</span><b>${record.beaten.length}/6</b></div>
            </div>
            <div class="ds-actions">
                ${nextMeta ? `<button id="dsNext" type="button">Próximo: ${nextMeta.name.split(' ')[0]}</button>` : ''}
                <button id="dsRematch" type="button">Revanche</button>
                <button id="dsLeave" type="button">Voltar a Vilarrubra</button>
            </div>
        </div>
    `;
    const nextBtn = d.summary.querySelector('#dsNext');
    if (nextBtn) nextBtn.onclick = (e) => { e.stopPropagation(); d.summary.hidden = true; startAnimeDuel(currentIdx + 1, false); };
    d.summary.querySelector('#dsRematch').onclick = (e) => { e.stopPropagation(); d.summary.hidden = true; startAnimeDuel(currentIdx, rushMode); };
    d.summary.querySelector('#dsLeave').onclick = (e) => { e.stopPropagation(); d.summary.hidden = true; exitAnimeDuel('victory'); };
    d.summary.hidden = false;
}

export function exitAnimeDuel(reason = 'retreat') {
    if (!active) return;
    const meta = ANIME_BOSSES[currentIdx];
    active = false;
    g.duelActive = false;
    clearProjectilesAndWindups();

    if (currentBoss) {
        interrupt(currentBoss);
        const i = g.ents.indexOf(currentBoss);
        if (i >= 0) g.ents.splice(i, 1);
        if (currentBoss.tag) currentBoss.tag.remove();
        g.scene.remove(currentBoss.mesh);
        disposeActor(currentBoss.mesh);
        currentBoss = null;
    }

    for (const e of suspendedWorld) {
        e.mesh.visible = true;
        if (!g.ents.includes(e)) g.ents.push(e);
    }
    suspendedWorld = [];

    const back = reason === 'defeat' ? { x: 34, z: 35 } : (returnPos || { x: 34, z: 35 });
    g.P.hp = g.P.max;
    g.P.mana = g.P.mm;
    g.P.b = {};
    moveHeroTo(back.x, back.z);
    play('revive', g.P);

    if (dom) {
        dom.banner.hidden = true;
        if (reason === 'defeat') {
            dom.summary.innerHTML = `
                <div class="ds-box" style="--ac:${meta.accent}">
                    <small>VOCÊ CAIU NO DUELO · SEM PERDA DE OURO!</small>
                    <h3>⚡ ${meta.name.toUpperCase()} VENCEU</h3>
                    <p class="ds-tip">Dica: aperte Atacar quando o botão piscar <b>CLASH!</b> para atordoar e virar a luta.</p>
                    <div class="ds-actions">
                        <button id="dsRematch" type="button">Revanche agora</button>
                        <button id="dsPick" type="button">Escolher outro chefe</button>
                        <button id="dsClose" type="button">Voltar</button>
                    </div>
                </div>
            `;
            dom.summary.querySelector('#dsRematch').onclick = (e) => { e.stopPropagation(); dom.summary.hidden = true; startAnimeDuel(currentIdx, rushMode); };
            dom.summary.querySelector('#dsPick').onclick = (e) => { e.stopPropagation(); dom.summary.hidden = true; openAnimeDuelMenu(); };
            dom.summary.hidden = false;
        }
    }

    deps.updateHUD?.();
    syncUI();
}

export function updateAnimeDuel(dt) {
    if (bannerTimer > 0) {
        bannerTimer -= dt;
        if (bannerTimer <= 0 && dom) dom.banner.hidden = true;
    }
    if (!active) return;

    duelClock += dt;

    // Amaterasu dark-fire DoT on player (pauses on hitstop/menu, clears on duel end)
    if (playerBurn && g.P && g.P.hp > 0) {
        playerBurn.left -= dt;
        playerBurn.tick -= dt;
        if (playerBurn.tick <= 0) {
            playerBurn.tick = 0.80;
            deps.dealDamage?.(playerBurn.from, g.P, playerBurn.dmg, { proc: true, tag: '🔥', col: '#c084fc' });
        }
        if (playerBurn.left <= 0) playerBurn = null;
    }

    // Keep hero & boss cleanly inside the sunlit circular duel arena
    const c = arenaCenter();
    for (const ent of [g.P, currentBoss]) {
        if (!ent || ent.hp <= 0) continue;
        const dx = ent.x - c.x, dz = ent.z - c.z;
        const dist = hypot(dx, dz);
        if (dist > 6.2) {
            const k = 6.2 / dist;
            ent.x = c.x + dx * k;
            ent.z = c.z + dz * k;
            ent.tx = Math.round(ent.x);
            ent.tz = Math.round(ent.z);
            ent.mesh.position.set(ent.x, g.getHeightAt(ent.x, ent.z) + (ent._air?.y || 0), ent.z);
        }
    }
    syncUI();
}

/**
 * Render Anime Duel Arena Glowing Ring & Phase II Ground Surge (0 extra draw calls via Brush).
 */
export function renderAnimeDuelFX(brush, t) {
    if (!active) return;
    const c = arenaCenter();
    const meta = ANIME_BOSSES[currentIdx];
    const col = meta?.hex || 0xffe14a;
    const p2 = currentBoss && currentBoss.bossPhase >= 2;
    brush.arc(c.x, c.z, 0.12, 6.28, 0.07, col, p2 ? 0.90 : 0.72, t * (p2 ? 1.1 : 0.55), TAU, 0, 44, false, true);
    brush.arc(c.x, c.z, 0.16, 5.92, 0.03, 0xffffff, 0.50, -t * 0.85, TAU, 0, 36, false, true);
    if (currentBoss && currentBoss.hp > 0 && p2) {
        brush.arc(currentBoss.x, currentBoss.z, 0.14, 1.35, 0.045, col, 0.85, t * 3.2, PI * 1.5, 0, 20, true, true);
    }
}
