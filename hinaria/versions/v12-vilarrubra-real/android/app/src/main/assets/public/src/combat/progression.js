/**
 * Pack 3 — Infinite Progression Systems (Mobile-Optimized, 0 Extra Draw Calls)
 * 1. Shiny / Corrupted Elite Mobs (pulsing Brush aura, 3x gold, 2.2x XP, guaranteed Relic)
 * 2. 4-Tier Droppable Relics (Common / Rare / Epic / Legendary) with Ground Light Pillars & Real Combat Passives
 * 3. Cinematic Boss Health Bar + Phase 2 Awakening at 50% HP
 * 4. Infinite Quick Bounties / Contracts with Instant Claim Explosion
 */
import { gameState as g } from '../core/gameState.js';
import { cue, pickupTone, rankTone } from '../resonance/audio.js';
import { play, effect } from '../resonance/effects.js';
import { hitstop, shake, zoomPunch, screenFlash } from './juice.js';
import { spawnLootFountain } from './dopamine.js';

const { sin, cos, max, min, hypot, PI } = Math;
const STORAGE_KEY = 'hinaria.v12.pack3';

export const RARITIES = [
    { id: 'common',    label: 'COMUM',    hex: '#cfd8e6', col: 0xcfd8e6, mult: 1.0, salvageGold: 14, salvageXp: 12 },
    { id: 'rare',      label: 'RARO',     hex: '#58deff', col: 0x58deff, mult: 1.45, salvageGold: 28, salvageXp: 24 },
    { id: 'epic',      label: 'ÉPICO',    hex: '#cb7bff', col: 0xcb7bff, mult: 2.0, salvageGold: 52, salvageXp: 42 },
    { id: 'legendary', label: 'LENDÁRIO', hex: '#ffd657', col: 0xffd657, mult: 2.8, salvageGold: 95, salvageXp: 75 },
];

export const RELIC_TEMPLATES = [
    // Slot: weapon (Ofensiva)
    {
        id: 'lightning_blade', slot: 'weapon', icon: '⚡', name: 'Lâmina Relâmpago',
        desc: (r) => `${Math.round(18 + r * 8)}% de chance de disparar raio encadeado ao atacar`,
        apply: (b, r) => { b.lightningChance += 0.18 + r * 0.08; b.lightningPower += 0.55 + r * 0.18; },
    },
    {
        id: 'phoenix_ember', slot: 'weapon', icon: '🔥', name: 'Chama da Fênix',
        desc: (r) => `Críticos explodem fogo em área (+${Math.round(35 + r * 20)}% dano + queimadura)`,
        apply: (b, r) => { b.critNova += 0.35 + r * 0.20; },
    },
    {
        id: 'eclipse_eye', slot: 'weapon', icon: '✦', name: 'Olho do Eclipse',
        desc: (r) => `+${Math.round(6 + r * 4)}% chance crítica e +${Math.round(20 + r * 12)}% dano crítico`,
        apply: (b, r) => { b.critChance += 0.06 + r * 0.04; b.critDmg += 0.20 + r * 0.12; },
    },
    // Slot: amulet (Sustento & Loot)
    {
        id: 'crimson_fang', slot: 'amulet', icon: '🩸', name: 'Presa Carmesim',
        desc: (r) => `Cura ${Math.round(10 + r * 5)}% do dano em críticos e +${Math.round(8 + r * 4)}% vida ao abater`,
        apply: (b, r) => { b.lifesteal += 0.10 + r * 0.05; b.killHeal += 0.08 + r * 0.04; },
    },
    {
        id: 'arcane_heart', slot: 'amulet', icon: '💎', name: 'Coração Arcano',
        desc: (r) => `+${Math.round(25 + r * 18)}% regeneração de mana e +${Math.round(10 + r * 6)}% dano mágico`,
        apply: (b, r) => { b.manaRegen += 0.25 + r * 0.18; b.skillBonus += 0.10 + r * 0.06; },
    },
    {
        id: 'midas_touch', slot: 'amulet', icon: '👑', name: 'Toque de Midas',
        desc: (r) => `+${Math.round(22 + r * 16)}% ouro extra em abates e baús`,
        apply: (b, r) => { b.goldMult += 0.22 + r * 0.16; },
    },
    // Slot: seal (Mobilidade & Defesa)
    {
        id: 'thunder_step', slot: 'seal', icon: '🌀', name: 'Eco Fantasma',
        desc: (r) => `Esquivar libera onda explosiva (${Math.round(6 + r * 5)} de dano + lentidão)`,
        apply: (b, r) => { b.dodgeNova += 6 + r * 5; },
    },
    {
        id: 'gale_stride', slot: 'seal', icon: '💨', name: 'Passo Sombrio',
        desc: (r) => `-${Math.round(14 + r * 7)}% recarga da esquiva e +${Math.round(7 + r * 4)}% velocidade`,
        apply: (b, r) => { b.dodgeCdReduce += 0.14 + r * 0.07; b.moveSpeed += 0.07 + r * 0.04; },
    },
    {
        id: 'solar_aegis', slot: 'seal', icon: '🛡', name: 'Égide Solar',
        desc: (r) => `-${Math.round(10 + r * 5)}% dano recebido e reflete luz no atacante`,
        apply: (b, r) => { b.dmgReduce += 0.10 + r * 0.05; b.thorns += 0.28 + r * 0.15; },
    },
];

const BOUNTY_POOL = [
    { type: 'kills',   title: 'Caçador Veloz',    goal: 4, desc: 'Derrote 4 monstros',           gold: 45, xp: 35, relicMin: -1 },
    { type: 'crits',   title: 'Golpe Preciso',    goal: 4, desc: 'Acerte 4 golpes críticos',     gold: 55, xp: 45, relicMin: -1 },
    { type: 'perfect', title: 'Reflexo de Anime', goal: 2, desc: 'Faça 2 Esquivas Perfeitas',    gold: 70, xp: 60, relicMin: 1 },
    { type: 'skills',  title: 'Mestre Arcano',    goal: 4, desc: 'Use 4 poderes em combate',     gold: 45, xp: 38, relicMin: -1 },
    { type: 'rank',    title: 'Estilo Supremo',   goal: 1, desc: 'Alcance Rank A em combate',    gold: 65, xp: 55, relicMin: 1 },
    { type: 'elite',   title: 'Caça ao Brilhante',goal: 1, desc: 'Derrote 1 Elite ou Guardião',  gold: 95, xp: 80, relicMin: 2 },
    { type: 'relic',   title: 'Colecionador',     goal: 1, desc: 'Colete 1 Relíquia no mapa',    gold: 50, xp: 45, relicMin: -1 },
];

const equipped = { weapon: null, amulet: null, seal: null };
const groundDrops = [];
const MAX_DROPS = 18;
const activeBounties = [];
let bountySeq = 0;
let cachedBonuses = null;
let relicToastTimer = 0;
let lightningFlashes = []; // Short-lived Brush lightning bolts
let dom = null;
let activeBoss = null;
let bossBarDirty = true;
let bossTrail = 100;
let bossHold = 0;
let bountiesCollapsed = false;

function savePack3() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            equipped,
            bounties: activeBounties,
            bountySeq,
        }));
    } catch {}
}

function loadPack3() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (data?.equipped) {
            for (const slot of ['weapon', 'amulet', 'seal']) {
                const it = data.equipped[slot];
                if (it && RELIC_TEMPLATES.some(t => t.id === it.id) && it.rarity >= 0 && it.rarity <= 3) {
                    equipped[slot] = it;
                }
            }
        }
        if (Array.isArray(data?.bounties) && data.bounties.length) {
            activeBounties.length = 0;
            for (const b of data.bounties.slice(0, 2)) {
                if (b && typeof b.type === 'string' && Number.isFinite(b.goal)) {
                    activeBounties.push({ ...b, progress: b.progress || 0 });
                }
            }
            bountySeq = data.bountySeq || activeBounties.length;
        }
    } catch {}
}

function fillBounties() {
    while (activeBounties.length < 2) {
        const used = new Set(activeBounties.map(b => b.type));
        const candidates = BOUNTY_POOL.filter(b => !used.has(b.type));
        const pick = candidates[Math.floor(Math.random() * candidates.length)] || BOUNTY_POOL[0];
        activeBounties.push({
            uid: ++bountySeq,
            ...pick,
            progress: 0,
        });
    }
}

function templateOf(relic) {
    return RELIC_TEMPLATES.find(t => t.id === relic.id);
}

export function getRelicBonuses() {
    if (cachedBonuses) return cachedBonuses;
    const b = {
        lightningChance: 0,
        lightningPower: 0,
        critNova: 0,
        critChance: 0,
        critDmg: 0,
        lifesteal: 0,
        killHeal: 0,
        manaRegen: 0,
        skillBonus: 0,
        goldMult: 0,
        dodgeNova: 0,
        dodgeCdReduce: 0,
        moveSpeed: 0,
        dmgReduce: 0,
        thorns: 0,
    };
    for (const slot of ['weapon', 'amulet', 'seal']) {
        const it = equipped[slot];
        if (!it) continue;
        const tpl = templateOf(it);
        if (tpl) tpl.apply(b, it.rarity);
    }
    cachedBonuses = b;
    return b;
}

function ensureDOM() {
    if (dom) return dom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    // 1. Cinematic Boss Health Bar
    const bossEl = document.createElement('div');
    bossEl.id = 'bossBar';
    bossEl.hidden = true;
    bossEl.innerHTML = `
        <div class="bb-head">
            <span class="bb-crown">♛</span>
            <div class="bb-titles">
                <b id="bbName"></b>
                <small id="bbSub"></small>
            </div>
            <span class="bb-phase" id="bbPhase">FASE I</span>
        </div>
        <div class="bb-track">
            <em class="hp-trail" id="bbTrail" style="width:100%"></em>
            <i id="bbFill"></i>
            <s class="bb-mark" title="Despertar Fase II"></s>
            <span id="bbHp"></span>
        </div>
    `;
    ov.appendChild(bossEl);

    // 2. Relic Equipment Bar (3 compact glowing slots)
    const relicBar = document.createElement('div');
    relicBar.id = 'relicBar';
    relicBar.innerHTML = `
        <button class="rl-slot" data-slot="weapon" title="Relíquia Ofensiva"></button>
        <button class="rl-slot" data-slot="amulet" title="Amuleto"></button>
        <button class="rl-slot" data-slot="seal" title="Selo"></button>
        <div id="relicTip" hidden></div>
    `;
    relicBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.rl-slot');
        if (!btn) return;
        e.stopPropagation();
        const slot = btn.dataset.slot;
        const tip = relicBar.querySelector('#relicTip');
        const it = equipped[slot];
        if (tip.dataset.open === slot && !tip.hidden) {
            tip.hidden = true;
            tip.dataset.open = '';
            return;
        }
        tip.dataset.open = slot;
        if (!it) {
            const labels = { weapon: 'Lâmina', amulet: 'Amuleto', seal: 'Selo' };
            tip.innerHTML = `<b>Slot ${labels[slot]} vazio</b><small>Derrote Elites brilhantes, Guardiões ou abra baús para dropar Relíquias!</small>`;
            tip.style.setProperty('--rc', '#8f9bb3');
        } else {
            const tpl = templateOf(it), rar = RARITIES[it.rarity];
            tip.innerHTML = `<span class="rt-rar">${rar.label}</span><b>${tpl.icon} ${tpl.name}</b><small>${tpl.desc(it.rarity)}</small>`;
            tip.style.setProperty('--rc', rar.hex);
        }
        tip.hidden = false;
    });
    ov.appendChild(relicBar);

    // 3. Relic Drop Pickup Toast
    const relicToast = document.createElement('div');
    relicToast.id = 'relicToast';
    relicToast.hidden = true;
    relicToast.onclick = () => { relicToastTimer = 0; relicToast.hidden = true; };
    ov.appendChild(relicToast);

    // 4. Quick Bounties Widget (collapsible on mobile, pulsing golden claim!)
    const bountyBox = document.createElement('div');
    bountyBox.id = 'bountyBox';
    bountyBox.innerHTML = `
        <button id="bountyToggle" type="button">
            <span>📜 Contratos</span>
            <strong id="bountyBadge" hidden>!</strong>
        </button>
        <div id="bountyList"></div>
    `;
    bountyBox.querySelector('#bountyToggle').onclick = (e) => {
        e.stopPropagation();
        bountiesCollapsed = !bountiesCollapsed;
        bountyBox.classList.toggle('collapsed', bountiesCollapsed);
    };
    bountyBox.querySelector('#bountyList').onclick = (e) => {
        const btn = e.target.closest('[data-claim]');
        if (!btn) return;
        e.stopPropagation();
        claimBounty(Number(btn.dataset.claim));
    };
    // Default collapsed on narrow mobile screens until a bounty is ready
    if (typeof window !== 'undefined' && window.innerWidth <= 760) {
        bountiesCollapsed = true;
        bountyBox.classList.add('collapsed');
    }
    ov.appendChild(bountyBox);

    dom = {
        bossEl,
        bbName: bossEl.querySelector('#bbName'),
        bbSub: bossEl.querySelector('#bbSub'),
        bbPhase: bossEl.querySelector('#bbPhase'),
        bbTrail: bossEl.querySelector('#bbTrail'),
        bbFill: bossEl.querySelector('#bbFill'),
        bbHp: bossEl.querySelector('#bbHp'),
        relicBar,
        relicToast,
        bountyBox,
        bountyBadge: bountyBox.querySelector('#bountyBadge'),
        bountyList: bountyBox.querySelector('#bountyList'),
    };
    renderRelicBar();
    renderBounties();
    return dom;
}

export function initProgression() {
    loadPack3();
    fillBounties();
    cachedBonuses = null;
    ensureDOM();
    renderRelicBar();
    renderBounties();
}

function renderRelicBar() {
    const d = ensureDOM();
    if (!d) return;
    const placeholders = { weapon: '⚔', amulet: '◈', seal: '◎' };
    for (const slot of ['weapon', 'amulet', 'seal']) {
        const btn = d.relicBar.querySelector(`[data-slot="${slot}"]`);
        if (!btn) continue;
        const it = equipped[slot];
        if (!it) {
            btn.className = 'rl-slot empty';
            btn.style.removeProperty('--rc');
            btn.innerHTML = `<span>${placeholders[slot]}</span>`;
        } else {
            const tpl = templateOf(it), rar = RARITIES[it.rarity];
            btn.className = 'rl-slot filled rl-' + rar.id;
            btn.style.setProperty('--rc', rar.hex);
            btn.innerHTML = `<span>${tpl.icon}</span><i></i>`;
        }
    }
}

function renderBounties() {
    const d = ensureDOM();
    if (!d) return;
    let readyCount = 0;
    d.bountyList.innerHTML = activeBounties.map(b => {
        const done = b.progress >= b.goal;
        if (done) readyCount++;
        const pct = Math.min(100, Math.round((b.progress / b.goal) * 100));
        return `
            <div class="bt-item ${done ? 'done' : ''}">
                <div class="bt-top"><b>${b.title}</b><span>${Math.min(b.progress, b.goal)}/${b.goal}</span></div>
                <small>${b.desc}</small>
                <div class="bt-bar"><i style="width:${pct}%"></i></div>
                ${done
                    ? `<button class="bt-claim" data-claim="${b.uid}">RESGATAR (+${b.gold}g${b.relicMin >= 0 ? ' + Relíquia' : ''})</button>`
                    : `<div class="bt-rw">◈ ${b.gold} ouro · ${b.xp} XP${b.relicMin >= 0 ? ' · ✦ Relíquia' : ''}</div>`
                }
            </div>
        `;
    }).join('');
    d.bountyBadge.hidden = readyCount === 0;
    d.bountyBadge.textContent = readyCount > 0 ? String(readyCount) : '';
    d.bountyBox.classList.toggle('has-ready', readyCount > 0);
}

/**
 * Advance matching quick bounties by `amount`.
 */
export function advanceBounty(type, amount = 1) {
    if (!activeBounties.length) fillBounties();
    let changed = false;
    let justCompleted = false;
    for (const b of activeBounties) {
        if (b.type !== type || b.progress >= b.goal) continue;
        b.progress = min(b.goal, b.progress + amount);
        changed = true;
        if (b.progress >= b.goal) justCompleted = true;
    }
    if (changed) {
        savePack3();
        renderBounties();
        if (justCompleted) {
            rankTone(4);
            // Uncollapse briefly or pulse badge
            const d = ensureDOM();
            if (d) {
                d.bountyBox.classList.remove('bt-flash');
                void d.bountyBox.offsetWidth;
                d.bountyBox.classList.add('bt-flash');
            }
        }
    }
}

export function claimReadyBounty() {
    const ready = activeBounties.find(b => b.progress >= b.goal);
    if (ready) {
        claimBounty(ready.uid);
        return true;
    }
    return false;
}

export function claimBounty(uid) {
    const idx = activeBounties.findIndex(b => b.uid === uid);
    if (idx < 0) return;
    const b = activeBounties[idx];
    if (b.progress < b.goal || !g.P) return;

    activeBounties.splice(idx, 1);
    g.P.gold += b.gold;
    g.P.xp += b.xp;
    play('reward', g.P);
    shake(0.18, 0.16);
    zoomPunch(-0.07);
    screenFlash('level', 0.52, 2.5);
    spawnLootFountain(g.P.x, g.P.z, b.gold, b.xp, { maxGold: 14, maxXp: 10, spread: 2.6, lift: 4.8 });

    if (b.relicMin >= 0) {
        dropRelicAt(g.P.x + 0.4, g.P.z + 0.4, b.relicMin);
    }

    // Trigger level check & HUD sync via callback if registered
    g._onBountyReward?.(b);
    fillBounties();
    savePack3();
    renderBounties();
}

/**
 * Roll whether a regular enemy spawns as a Shiny/Corrupted Elite.
 */
export function maybePromoteElite(enemy, K) {
    if (enemy.zd?.boss) return K;
    const roll = Math.random();
    if (roll >= 0.14) return K;

    const golden = roll < 0.045; // ~4.5% Golden Reluzente, ~9.5% Violet Corrompido
    enemy.elite = golden ? 'gold' : 'violet';
    const prefix = golden ? '★ ' : '✦ ';
    const title = golden ? ' Reluzente' : ' Corrompido';
    const multHp = golden ? 1.85 : 1.65;
    const multGold = golden ? 3.5 : 2.8;
    const multXp = golden ? 2.5 : 2.1;

    return {
        ...K,
        name: prefix + K.name + title,
        hp: Math.round(K.hp * multHp),
        dmg: [Math.round(K.dmg[0] * 1.22), Math.round(K.dmg[1] * 1.25)],
        gold: [Math.round(K.gold[0] * multGold), Math.round(K.gold[1] * multGold)],
        xp: Math.round(K.xp * multXp),
    };
}

/**
 * Spawn a glowing physical Relic loot pillar on the ground.
 */
export function dropRelicAt(x, z, minRarity = 0) {
    if (!g.scene) return null;
    // Weighted rarity roll above minRarity
    let r = minRarity;
    const roll = Math.random();
    if (roll < 0.09) r = max(r, 3);       // Legendary
    else if (roll < 0.28) r = max(r, 2);  // Epic
    else if (roll < 0.62) r = max(r, 1);  // Rare
    r = min(3, max(0, r));

    const tpl = RELIC_TEMPLATES[Math.floor(Math.random() * RELIC_TEMPLATES.length)];
    const relic = { id: tpl.id, slot: tpl.slot, rarity: r };

    if (groundDrops.length >= MAX_DROPS) groundDrops.shift();
    groundDrops.push({
        relic,
        x, z,
        age: 0,
        rar: RARITIES[r],
        tpl,
    });
    if (r >= 2) {
        cue('discovery', { x, z });
    }
    return relic;
}

function showRelicToast(tpl, rar, actionText, subText) {
    const d = ensureDOM();
    if (!d) return;
    d.relicToast.className = 'rt-' + rar.id;
    d.relicToast.style.setProperty('--rc', rar.hex);
    d.relicToast.innerHTML = `
        <div class="rt-badge">${rar.label} · ${actionText}</div>
        <div class="rt-main"><span>${tpl.icon}</span><b>${tpl.name}</b></div>
        <small>${subText}</small>
    `;
    d.relicToast.hidden = false;
    d.relicToast.classList.remove('rt-pop');
    void d.relicToast.offsetWidth;
    d.relicToast.classList.add('rt-pop');
    relicToastTimer = 3.2;
}

function collectRelic(drop) {
    const { relic, tpl, rar } = drop;
    const cur = equipped[relic.slot];
    advanceBounty('relic', 1);

    if (!cur || relic.rarity > cur.rarity || (relic.rarity === cur.rarity && cur.id !== relic.id)) {
        equipped[relic.slot] = relic;
        cachedBonuses = null;
        savePack3();
        renderRelicBar();
        play(relic.rarity >= 2 ? 'reward' : 'discovery', g.P);
        if (relic.rarity >= 2) {
            hitstop(0.055);
            shake(0.20, 0.18);
            screenFlash(relic.rarity === 3 ? 'level' : 'crit', 0.55, 2.4);
        }
        showRelicToast(tpl, rar, cur ? 'RELÍQUIA APRIMORADA!' : 'RELÍQUIA EQUIPADA!', tpl.desc(relic.rarity));
        g._onRelicLog?.(`<b>${rar.label}:</b> você equipou <b>${tpl.icon} ${tpl.name}</b> (${tpl.desc(relic.rarity)}).`);
    } else {
        // Auto-salvage duplicate/weaker relic into instant gold + XP!
        if (g.P) {
            g.P.gold += rar.salvageGold;
            g.P.xp += rar.salvageXp;
            spawnLootFountain(drop.x, drop.z, rar.salvageGold, rar.salvageXp, { maxGold: 8, maxXp: 6, spread: 1.9, lift: 3.8 });
            g._onBountyReward?.({ gold: rar.salvageGold, xp: rar.salvageXp });
        }
        pickupTone(8, 'gold');
        showRelicToast(tpl, rar, 'CONVERTIDO EM TESOURO', `+${rar.salvageGold} ouro · +${rar.salvageXp} XP (slot já tem relíquia melhor)`);
    }
}

/**
 * Trigger Relic chain-lightning visual bolt in Brush.
 */
export function addLightningArc(x0, y0, z0, x1, y1, z1, col = 0x7ef3ff) {
    lightningFlashes.push({ x0, y0, z0, x1, y1, z1, col, t: 0, dur: 0.24, seed: Math.random() * 999 });
}

/**
 * Check & trigger Boss Phase 2 Awakening at 50% HP.
 */
export function checkBossPhase2(boss) {
    if (!boss || !boss.zd?.boss || boss.bossPhase >= 2 || boss.hp <= 0) return false;
    if (boss.hp > boss.max * 0.5) return false;

    boss.bossPhase = 2;
    bossBarDirty = true;
    hitstop(0.09);
    shake(0.42, 0.36);
    zoomPunch(-0.13);
    screenFlash('hurt', 0.72, 1.8);
    play('kn1', boss, boss, 3.2);
    effect('so2', boss, boss, 2.5);
    g._onBossPhase2?.(boss);
    return true;
}

/**
 * Per-frame update for ground drops, boss bar, lightning arcs, and timers.
 */
export function updateProgression(dt) {
    // 1. Ground relic pickup check
    if (groundDrops.length && g.P) {
        const px = g.P.x, pz = g.P.z;
        for (let i = groundDrops.length - 1; i >= 0; i--) {
            const d = groundDrops[i];
            d.age += dt;
            if (d.age > 0.45 && hypot(px - d.x, pz - d.z) < 1.65) {
                groundDrops.splice(i, 1);
                collectRelic(d);
            } else if (d.age > 90) {
                groundDrops.splice(i, 1);
            }
        }
    }

    // 2. Lightning arc lifetimes
    for (let i = lightningFlashes.length - 1; i >= 0; i--) {
        lightningFlashes[i].t += dt;
        if (lightningFlashes[i].t >= lightningFlashes[i].dur) lightningFlashes.splice(i, 1);
    }

    // 3. Relic toast auto-hide
    if (relicToastTimer > 0) {
        relicToastTimer -= dt;
        if (relicToastTimer <= 0 && dom) dom.relicToast.hidden = true;
    }

    // 4. Cinematic Boss Health Bar tracking
    if (g.P && dom) {
        let boss = g.tgt?.zd?.boss && g.tgt.hp > 0 ? g.tgt : null;
        if (!boss) {
            let bestDist = 17;
            for (const e of g.ents) {
                if (e.kind !== 'm' || !e.zd?.boss || e.hp <= 0) continue;
                const dist = hypot(e.x - g.P.x, e.z - g.P.z);
                if (dist < bestDist) { bestDist = dist; boss = e; }
            }
        }
        if (boss !== activeBoss) {
            activeBoss = boss;
            bossBarDirty = true;
            bossTrail = boss ? max(0, min(100, (boss.hp / boss.max) * 100)) : 100;
            bossHold = 0;
        }
        if (!boss) {
            if (!dom.bossEl.hidden) dom.bossEl.hidden = true;
        } else {
            if (dom.bossEl.hidden) dom.bossEl.hidden = false;
            const p2 = boss.bossPhase >= 2;
            if (bossBarDirty) {
                bossBarDirty = false;
                dom.bbName.textContent = boss.name;
                dom.bbSub.textContent = 'Guardião · ' + (boss.zd.region?.name || 'Hinária');
                dom.bbPhase.textContent = p2 ? 'FASE II · DESPERTAR' : 'FASE I';
                dom.bossEl.classList.toggle('phase2', p2);
            }
            const pct = max(0, min(100, (boss.hp / boss.max) * 100));
            dom.bbFill.style.width = pct.toFixed(1) + '%';
            if (pct < bossTrail - 0.3) {
                if (bossHold <= 0) bossHold = 0.28;
            } else {
                bossTrail = pct;
                bossHold = 0;
            }
            if (bossHold > 0) bossHold -= dt;
            else if (bossTrail > pct) bossTrail = max(pct, bossTrail - dt * 46);
            if (dom.bbTrail) dom.bbTrail.style.width = bossTrail.toFixed(1) + '%';
            dom.bbHp.textContent = `${Math.max(0, boss.hp)} / ${boss.max}`;
        }
    }
}

/**
 * Render Elite auras, Boss Phase 2 rage auras, Relic Light Pillars, and Chain-Lightning bolts in Brush.
 */
export function renderProgressionFX(brush, t) {
    const p = g.P;

    // 1. Elite & Boss Phase 2 pulsing auras
    if (p) {
        for (let i = 0; i < g.ents.length; i++) {
            const m = g.ents[i];
            if (m.kind !== 'm' || m.sleeping || m.hp <= 0) continue;
            if (!m.elite && !(m.zd?.boss && m.bossPhase >= 2)) continue;
            if (hypot(m.x - p.x, m.z - p.z) > 18) continue;

            const isBoss2 = m.zd?.boss && m.bossPhase >= 2;
            const col = isBoss2 ? 0xff4c38 : m.elite === 'gold' ? 0xffd54f : 0xc974ff;
            const core = isBoss2 ? 0xffdf78 : 0xffffff;
            const rad = isBoss2 ? 1.15 : 0.72;
            const y = m.mesh ? m.mesh.position.y : g.getHeightAt(m.x, m.z);

            brush.arc(m.x, m.z, 0.08, rad, isBoss2 ? 0.055 : 0.036, col, 0.78, t * 2.1, PI * 1.45, 0, 16, true, true);
            brush.arc(m.x, m.z, 0.11, rad * 0.82, 0.022, core, 0.65, -t * 2.8, PI * 1.2, 0, 14, true, true);
            for (let k = 0; k < (isBoss2 ? 4 : 2); k++) {
                const ph = (t * 0.9 + k * 0.37 + m.x) % 1;
                const a = t * 2.4 + k * 2.1;
                brush.diamond(
                    m.x + cos(a) * rad * 0.85,
                    y + 0.25 + ph * (isBoss2 ? 2.3 : 1.5),
                    m.z + sin(a) * rad * 0.85,
                    0.075 * (1 - ph), 0.14 * (1 - ph),
                    k % 2 ? col : core,
                    sin(ph * PI) * 0.9, 0, true
                );
            }
        }
    }

    // 2. Ground Relic Light Pillars (Genshin / Diablo loot beam!)
    for (let i = 0; i < groundDrops.length; i++) {
        const d = groundDrops[i];
        const col = d.rar.col;
        const y = g.getHeightAt(d.x, d.z);
        const bob = 0.55 + sin(t * 4.2 + d.x) * 0.12;
        const beamH = 2.0 + d.relic.rarity * 1.15;

        brush.pillar(d.x, d.z, 0.16 + d.relic.rarity * 0.05, beamH, col, 0xffffff, 0.65, t * 1.8);
        brush.arc(d.x, d.z, 0.08, 0.48 + 0.06 * sin(t * 3), 0.032, col, 0.85, t * 2, PI * 2, 0, 20, false, true);
        brush.star(d.x, y + bob, d.z, 0.28 + d.relic.rarity * 0.06, col, 0.96);
    }

    // 3. Relic Chain-Lightning Bolts
    for (let i = 0; i < lightningFlashes.length; i++) {
        const l = lightningFlashes[i];
        const fade = 1 - l.t / l.dur;
        brush.bolt(l.x0, l.y0, l.z0, l.x1, l.y1, l.z1, 0.032, l.col, fade, 7, 0.24, l.seed);
    }
}
