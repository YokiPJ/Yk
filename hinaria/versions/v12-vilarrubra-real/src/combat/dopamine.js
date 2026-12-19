/**
 * Pack 2 — Dopamine Systems (Mobile-Optimized, 0 Extra Draw Calls)
 * 1. DMC/Anime Style Combo & Rank Meter (D -> C -> B -> A -> S -> SS -> SSS) with real combat bonuses
 * 2. Rapid Kill Streak Banner & Loot Multiplier
 * 3. Magnetic Gold Coins & XP/Mana Orbs rendered inside Brush with bouncy physics & ascending pentatonic chimes
 * 4. Gacha-style Treasure Chest Opening (anticipation shake -> burst -> rarity card + surprise bonus)
 */
import { gameState as g } from '../core/gameState.js';
import { pickupTone, rankTone, gachaCharge } from '../resonance/audio.js';
import { play } from '../resonance/effects.js';
import { hitstop, shake, zoomPunch, screenFlash } from './juice.js';
import { xpToNext, MAX_LEVEL, getMasteryState } from './seaProgression.js';

const { sin, cos, max, min, abs, hypot, PI } = Math;

export const RANKS = [
    { id: 'D',   min: 0,   label: 'DESPERTO',    crit: 0.00, haste: 1.00, loot: 1.00, col: '#9fb0c7' },
    { id: 'C',   min: 25,  label: 'CRESCENTE',   crit: 0.04, haste: 1.05, loot: 1.05, col: '#69d9ff' },
    { id: 'B',   min: 55,  label: 'BRILHANTE',   crit: 0.08, haste: 1.10, loot: 1.10, col: '#67f5a8' },
    { id: 'A',   min: 95,  label: 'ALUCINANTE',  crit: 0.12, haste: 1.15, loot: 1.20, col: '#ffe066' },
    { id: 'S',   min: 145, label: 'SUPREMO',     crit: 0.18, haste: 1.22, loot: 1.35, col: '#ff9d47' },
    { id: 'SS',  min: 205, label: 'SOBERANO',    crit: 0.24, haste: 1.28, loot: 1.50, col: '#ff5c7a' },
    { id: 'SSS', min: 280, label: 'DIVINO',      crit: 0.30, haste: 1.35, loot: 1.75, col: '#e285ff' },
];

const combo = {
    hits: 0,
    score: 0,
    rankIdx: 0,
    holdLeft: 0,
    streakKills: 0,
    streakLeft: 0,
    streakBannerLeft: 0,
    uiDirty: true,
};

// Magnetic loot particles (zero Three.js allocations — rendered via Brush)
const orbs = [];
const MAX_ORBS = 84;
let pickupChain = 0;
let pickupReset = 0;

// Pending visual counter amounts so HUD ticks up satisfyingly as each coin/orb hits the player
const hudPending = {
    gold: 0,
    xp: 0,
    goldPulse: 0,
    xpPulse: 0,
};

// Active Gacha chest anticipation queue
const chestAnim = [];
let gachaTimer = 0;
let dom = null;

function ensureDOM() {
    if (dom) return dom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    const meter = document.createElement('div');
    meter.id = 'styleMeter';
    meter.hidden = true;
    meter.innerHTML = `
        <div class="sm-head">
            <span class="sm-rank" id="smRank">D</span>
            <div class="sm-meta">
                <b id="smHits">0 HITS</b>
                <small id="smTitle">DESPERTO</small>
            </div>
        </div>
        <div class="sm-bar"><i id="smFill"></i></div>
        <div class="sm-bonus" id="smBonus"></div>
    `;
    ov.appendChild(meter);

    const streakEl = document.createElement('div');
    streakEl.id = 'killStreak';
    streakEl.hidden = true;
    ov.appendChild(streakEl);

    const gachaCard = document.createElement('div');
    gachaCard.id = 'gachaCard';
    gachaCard.hidden = true;
    gachaCard.innerHTML = `
        <div class="gc-shine"></div>
        <div class="gc-tier" id="gcTier">TESOURO RARO</div>
        <h3 class="gc-name" id="gcName"></h3>
        <div class="gc-loot" id="gcLoot"></div>
        <div class="gc-perk" id="gcPerk"></div>
    `;
    gachaCard.onclick = () => { gachaTimer = 0; gachaCard.hidden = true; };
    ov.appendChild(gachaCard);

    dom = {
        meter,
        rank: meter.querySelector('#smRank'),
        hits: meter.querySelector('#smHits'),
        title: meter.querySelector('#smTitle'),
        fill: meter.querySelector('#smFill'),
        bonus: meter.querySelector('#smBonus'),
        streak: streakEl,
        gacha: gachaCard,
        gcTier: gachaCard.querySelector('#gcTier'),
        gcName: gachaCard.querySelector('#gcName'),
        gcLoot: gachaCard.querySelector('#gcLoot'),
        gcPerk: gachaCard.querySelector('#gcPerk'),
    };
    return dom;
}

function rankIndexFor(score) {
    for (let i = RANKS.length - 1; i >= 0; i--) {
        if (score >= RANKS[i].min) return i;
    }
    return 0;
}

/**
 * Current combat bonuses granted by the live Combo Rank & Kill Streak.
 */
export function getComboBonuses() {
    const r = RANKS[combo.rankIdx] || RANKS[0];
    const streakMult = combo.streakKills >= 5 ? 1.35
                     : combo.streakKills >= 3 ? 1.20
                     : combo.streakKills >= 2 ? 1.10
                     : 1.0;
    return {
        rank: r.id,
        critBonus: combo.hits > 0 ? r.crit : 0,
        hasteMult: combo.hits > 0 ? r.haste : 1,
        lootMult: +(r.loot * streakMult).toFixed(2),
        hits: combo.hits,
    };
}

function bumpRankUI(promoted) {
    combo.uiDirty = true;
    const d = ensureDOM();
    if (!d) return;
    d.meter.classList.remove('sm-pop', 'sm-up');
    void d.meter.offsetWidth;
    d.meter.classList.add(promoted ? 'sm-up' : 'sm-pop');
}

/**
 * Register a player hit/skill/crit to build Style Rank.
 */
export function registerHit(kind = 'normal') {
    const gain = kind === 'counter' ? 42
               : kind === 'crit'    ? 26
               : kind === 'heavy'   ? 22
               : 12;
    combo.hits += kind === 'counter' ? 2 : 1;
    combo.score = min(350, combo.score + gain);
    combo.holdLeft = 3.2;

    const nextIdx = rankIndexFor(combo.score);
    const promoted = nextIdx > combo.rankIdx;
    combo.rankIdx = nextIdx;
    if (promoted) rankTone(nextIdx);
    if (nextIdx >= 3) g._onStyleRank?.(nextIdx);
    bumpRankUI(promoted);
}

/**
 * Register a Perfect Dodge — huge anime style boost!
 */
export function registerPerfectDodge() {
    combo.hits += 1;
    combo.score = min(350, combo.score + 36);
    combo.holdLeft = 4.0;
    const nextIdx = rankIndexFor(combo.score);
    const promoted = nextIdx > combo.rankIdx;
    combo.rankIdx = nextIdx;
    if (promoted) rankTone(nextIdx);
    if (nextIdx >= 3) g._onStyleRank?.(nextIdx);
    bumpRankUI(promoted);
}

/**
 * Register an enemy kill and update Kill Streak.
 */
export function registerKill(isBoss = false) {
    combo.hits += isBoss ? 5 : 2;
    combo.score = min(350, combo.score + (isBoss ? 90 : 32));
    combo.holdLeft = 4.2;

    const nextIdx = rankIndexFor(combo.score);
    const promoted = nextIdx > combo.rankIdx;
    combo.rankIdx = nextIdx;
    if (promoted) rankTone(nextIdx);
    if (nextIdx >= 3) g._onStyleRank?.(nextIdx);
    bumpRankUI(promoted);

    combo.streakKills = combo.streakLeft > 0 ? combo.streakKills + 1 : 1;
    combo.streakLeft = 7.5;

    if (combo.streakKills >= 2 || isBoss) {
        const d = ensureDOM();
        if (d) {
            const label = isBoss ? 'GUARDIÃO ABATIDO!'
                : combo.streakKills === 2 ? 'ABATE DUPLO · +10% LOOT'
                : combo.streakKills === 3 ? 'ABATE TRIPLO · +20% LOOT'
                : combo.streakKills === 4 ? 'IMPARÁVEL ×4 · +20% LOOT'
                : `SEQUÊNCIA LENDÁRIA ×${combo.streakKills} · +35% LOOT`;
            d.streak.textContent = label;
            d.streak.className = isBoss || combo.streakKills >= 5 ? 'ks-gold' : 'ks-hot';
            d.streak.hidden = false;
            d.streak.classList.remove('ks-pop');
            void d.streak.offsetWidth;
            d.streak.classList.add('ks-pop');
            combo.streakBannerLeft = 2.2;
        }
    }
}

/**
 * Player took damage: drop style score (less penalty if Iron Guard is active).
 */
export function registerPlayerHurt(guarded = false) {
    if (combo.score <= 0) return;
    combo.score = Math.floor(combo.score * (guarded ? 0.84 : 0.52));
    if (!guarded && combo.score < 12) {
        combo.score = 0;
        combo.hits = 0;
    }
    combo.rankIdx = rankIndexFor(combo.score);
    combo.uiDirty = true;
}

/**
 * Reset live combo/orbs cleanly (e.g. player respawn).
 */
export function resetDopamine() {
    combo.hits = 0;
    combo.score = 0;
    combo.rankIdx = 0;
    combo.holdLeft = 0;
    combo.streakKills = 0;
    combo.streakLeft = 0;
    combo.uiDirty = true;
    orbs.length = 0;
    hudPending.gold = 0;
    hudPending.xp = 0;
    syncHudCounter(true);
}

/**
 * Spawn bouncy physical gold coins & XP orbs that magnetically fly to the player.
 * Logical gold/xp can already be credited in gameState.P; visual HUD rolls up as each orb lands.
 */
export function spawnLootFountain(x, z, goldAmount = 0, xpAmount = 0, opts = {}) {
    if (!g.scene || g.reduce) return;
    const baseY = g.getHeightAt(x, z) + (opts.yOffset ?? 0.45);
    const goldCount = goldAmount > 0 ? min(opts.maxGold ?? 14, max(3, Math.ceil(goldAmount / (opts.coinStep ?? 5)))) : 0;
    const xpCount   = xpAmount > 0   ? min(opts.maxXp ?? 10, max(2, Math.ceil(xpAmount / 8))) : 0;
    const manaCount = opts.manaOrbs || 0;

    // Track visual pending counts so HUD rolls up on pickup without risking lost loot
    hudPending.gold += goldAmount;
    hudPending.xp   += xpAmount;

    const emitBatch = (count, kind, totalVal) => {
        if (!count) return;
        let rem = totalVal;
        for (let i = 0; i < count; i++) {
            if (orbs.length >= MAX_ORBS) {
                const dropped = orbs.shift();
                if (dropped.kind === 'gold') hudPending.gold = max(0, hudPending.gold - dropped.val);
                if (dropped.kind === 'xp')   hudPending.xp   = max(0, hudPending.xp   - dropped.val);
            }
            const share = i === count - 1 ? rem : Math.floor(totalVal / count);
            rem -= share;
            const ang = (PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
            const spd = (opts.spread ?? 2.3) * (0.55 + Math.random() * 0.75);
            orbs.push({
                kind,
                val: share,
                x, y: baseY, z,
                vx: cos(ang) * spd,
                vy: (opts.lift ?? 4.2) * (0.75 + Math.random() * 0.55),
                vz: sin(ang) * spd,
                age: 0,
                delay: (opts.magnetDelay ?? 0.36) + Math.random() * 0.24,
                spin: Math.random() * PI * 2,
                size: kind === 'gold' ? 0.145 : 0.13,
            });
        }
    };

    emitBatch(goldCount, 'gold', goldAmount);
    emitBatch(xpCount, 'xp', xpAmount);
    emitBatch(manaCount, 'mana', 0);
}

/**
 * Trigger Gacha-style anticipation & burst opening on a treasure chest.
 * Returns bonus summary so HUD can credit & log accurately.
 */
export function triggerGachaChest(chest, onReveal) {
    const tier = chest.g >= 100 ? 2 : chest.g >= 60 ? 1 : 0;
    const rarities = [
        { key: 'rare',      label: 'TESOURO RARO',     col: 0x58deff, flash: 'dodge', extraGold: 0,  xp: 20, coins: 10 },
        { key: 'epic',      label: 'TESOURO ÉPICO',    col: 0xc978ff, flash: 'crit',  extraGold: 15, xp: 40, coins: 16 },
        { key: 'legendary', label: 'TESOURO LENDÁRIO', col: 0xffd54f, flash: 'level', extraGold: 35, xp: 75, coins: 24 },
    ];
    const meta = rarities[tier];

    // Pick a fun Gacha surprise perk!
    const perks = [
        { id: 'restore', text: 'Bônus: Vida e Mana 100% restauradas!' },
        { id: 'rage',    text: 'Bônus: Fúria Dourada (+60% dano por 12s)!' },
        { id: 'haste',   text: 'Bônus: Bênção do Vento (Velocidade por 12s)!' },
        { id: 'jackpot', text: `Jackpot! +${20 + tier * 15} ouro extra!` },
    ];
    const perk = perks[Math.floor((chest.x * 7 + chest.z * 13 + chest.g) % perks.length)];
    const bonusGold = meta.extraGold + (perk.id === 'jackpot' ? 20 + tier * 15 : 0);

    // Apply logical rewards immediately so saves never lose chest loot
    if (g.P) {
        g.P.gold += chest.g + bonusGold;
        if (perk.id === 'restore') {
            g.P.hp = g.P.max;
            g.P.mana = g.P.mm;
        } else if (perk.id === 'rage') {
            g.P.b.rage = max(g.P.b.rage || 0, 12);
        } else if (perk.id === 'haste') {
            g.P.b.haste = max(g.P.b.haste || 0, 12);
        }
    }

    const totalGold = chest.g + bonusGold;
    const totalXp = meta.xp;

    if (g.reduce || !g.scene) {
        chest.openTime = 0;
        play('chest', chest);
        onReveal?.({ totalGold, totalXp, perk, meta });
        return;
    }

    // Phase 1: Anticipation tremor + rising chime + zoom-in tension
    gachaCharge(tier);
    zoomPunch(-0.08);
    chestAnim.push({
        chest,
        t: 0,
        dur: 0.42,
        tier,
        meta,
        perk,
        totalGold,
        totalXp,
        onReveal,
        baseX: chest.mesh?.position.x ?? chest.x,
        baseZ: chest.mesh?.position.z ?? chest.z,
    });
}

function showGachaCard(chest, meta, totalGold, totalXp, perk) {
    const d = ensureDOM();
    if (!d) return;
    d.gacha.className = 'gc-' + meta.key;
    d.gcTier.textContent = meta.label;
    d.gcName.textContent = chest.n;
    d.gcLoot.innerHTML = `<span class="gc-gold">+${totalGold} ouro</span><span class="gc-xp">+${totalXp} XP</span>`;
    d.gcPerk.textContent = perk.text;
    d.gacha.hidden = false;
    d.gacha.classList.remove('gc-in');
    void d.gacha.offsetWidth;
    d.gacha.classList.add('gc-in');
    gachaTimer = 3.4;
}

/**
 * Displayed HUD values (rolls smoothly toward logical g.P.gold / g.P.xp as orbs land).
 */
export function getDisplayedGold() {
    if (!g.P) return 0;
    return max(0, g.P.gold - hudPending.gold);
}
export function getDisplayedXp() {
    if (!g.P) return 0;
    return max(0, g.P.xp - hudPending.xp);
}

function syncHudCounter(force = false) {
    if (typeof document === 'undefined' || !g.P) return;
    const gdEl = document.getElementById('gd');
    if (gdEl) {
        const shown = force ? g.P.gold : getDisplayedGold();
        if (gdEl.textContent !== String(shown)) gdEl.textContent = shown;
    }
    const xpb = document.getElementById('xpb');
    const xpText = document.getElementById('xpText');
    if (xpb || xpText) {
        const shownXp = force ? g.P.xp : getDisplayedXp();
        const cap = xpToNext(g.P.lv);
        if (xpb) xpb.style.width = min(100, g.P.lv >= MAX_LEVEL ? 100 : (shownXp / cap) * 100) + '%';
        if (xpText) xpText.textContent = (g.P.lv >= MAX_LEVEL ? 'NV. MAX' : shownXp + '/' + cap + ' XP') + ' · Mst.' + getMasteryState(g.P).lv;
    }
}

function pulseHudMetric(kind) {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(kind === 'gold' ? 'gd' : 'xpText');
    if (!el) return;
    el.classList.remove('hud-pop');
    void el.offsetWidth;
    el.classList.add('hud-pop');
}

function renderStyleUI() {
    const d = ensureDOM();
    if (!d) return;
    const active = combo.score > 0 && combo.hits > 0;
    d.meter.hidden = !active;
    if (!active) return;

    const r = RANKS[combo.rankIdx];
    const next = RANKS[combo.rankIdx + 1];
    const frac = next
        ? min(1, max(0, (combo.score - r.min) / (next.min - r.min)))
        : min(1, max(0, (combo.score - r.min) / 70));

    d.meter.style.setProperty('--rc', r.col);
    d.meter.dataset.rank = r.id;
    d.rank.textContent = r.id;
    d.hits.textContent = combo.hits + (combo.hits === 1 ? ' HIT' : ' HITS');
    d.title.textContent = r.label;
    d.fill.style.width = (frac * 100).toFixed(1) + '%';

    const bonuses = [];
    if (r.crit > 0) bonuses.push(`+${Math.round(r.crit * 100)}% Crít`);
    if (r.haste > 1) bonuses.push(`+${Math.round((r.haste - 1) * 100)}% Vel`);
    if (r.loot > 1) bonuses.push(`+${Math.round((r.loot - 1) * 100)}% Loot`);
    d.bonus.textContent = bonuses.length ? bonuses.join(' · ') : 'Continue atacando!';
}

/**
 * Per-frame update called from main game loop.
 */
export function updateDopamine(dt) {
    // 1. Combo decay & rank meter UI
    if (combo.score > 0) {
        if (combo.holdLeft > 0) {
            combo.holdLeft = max(0, combo.holdLeft - dt);
        } else {
            const drain = 16 + combo.rankIdx * 7.5;
            combo.score = max(0, combo.score - drain * dt);
            combo.rankIdx = rankIndexFor(combo.score);
            if (combo.score <= 0) combo.hits = 0;
            combo.uiDirty = true;
        }
    }
    if (combo.streakLeft > 0) {
        combo.streakLeft = max(0, combo.streakLeft - dt);
        if (combo.streakLeft <= 0) combo.streakKills = 0;
    }
    if (combo.streakBannerLeft > 0) {
        combo.streakBannerLeft = max(0, combo.streakBannerLeft - dt);
        if (combo.streakBannerLeft <= 0 && dom) dom.streak.hidden = true;
    }
    if (combo.uiDirty) {
        combo.uiDirty = false;
        renderStyleUI();
    }

    // 2. Pickup pitch chain timer
    if (pickupReset > 0) {
        pickupReset -= dt;
        if (pickupReset <= 0) pickupChain = 0;
    }

    // 3. Magnetic orbs physics
    if (orbs.length && g.P) {
        const px = g.P.x, pz = g.P.z;
        const py = g.P.mesh ? g.P.mesh.position.y + 0.92 : g.getHeightAt(px, pz) + 0.92;
        let collectedGold = false, collectedXp = false;

        for (let i = orbs.length - 1; i >= 0; i--) {
            const o = orbs[i];
            o.age += dt;
            o.spin += dt * 11;

            const dx = px - o.x, dy = py - o.y, dz = pz - o.z;
            const dist = hypot(dx, dy, dz);

            // Magnetize once bounce delay completes (or instantly if very close)
            if (o.age >= o.delay || (o.age > 0.16 && dist < 2.2)) {
                const pull = min(22, 9.5 + (o.age - o.delay) * 18);
                const inv = 1 / max(0.05, dist);
                o.vx += (dx * inv * pull - o.vx) * min(1, dt * 11);
                o.vy += (dy * inv * pull - o.vy) * min(1, dt * 11);
                o.vz += (dz * inv * pull - o.vz) * min(1, dt * 11);
                o.x += o.vx * dt;
                o.y += o.vy * dt;
                o.z += o.vz * dt;
            } else {
                // Bouncy fountain arc on terrain
                o.vy -= 14.5 * dt;
                o.x += o.vx * dt;
                o.y += o.vy * dt;
                o.z += o.vz * dt;
                const floor = g.getHeightAt(o.x, o.z) + 0.14;
                if (o.y < floor) {
                    o.y = floor;
                    o.vy = abs(o.vy) * 0.48;
                    o.vx *= 0.72;
                    o.vz *= 0.72;
                }
            }

            // Collect on touch (or timeout fail-safe at 3.2s)
            if (dist < 0.62 || o.age > 3.2) {
                pickupTone(pickupChain++, o.kind);
                pickupReset = 0.75;
                if (o.kind === 'gold') {
                    hudPending.gold = max(0, hudPending.gold - o.val);
                    collectedGold = true;
                } else if (o.kind === 'xp') {
                    hudPending.xp = max(0, hudPending.xp - o.val);
                    collectedXp = true;
                } else if (o.kind === 'mana' && g.P) {
                    g.P.mana = min(g.P.mm, g.P.mana + 3);
                }
                orbs.splice(i, 1);
            }
        }

        if (collectedGold || collectedXp) {
            syncHudCounter(!orbs.length);
            if (collectedGold) pulseHudMetric('gold');
            if (collectedXp) pulseHudMetric('xp');
        }
    } else if (hudPending.gold > 0 || hudPending.xp > 0) {
        hudPending.gold = 0;
        hudPending.xp = 0;
        syncHudCounter(true);
    }

    // 4. Gacha chest anticipation -> burst
    for (let i = chestAnim.length - 1; i >= 0; i--) {
        const a = chestAnim[i];
        a.t += dt;
        const u = min(1, a.t / a.dur);
        const mesh = a.chest.mesh;
        if (mesh) {
            // Escalating tremor & squash anticipation
            const vib = sin(a.t * 62) * (0.045 + u * 0.065);
            mesh.position.x = a.baseX + vib;
            mesh.position.z = a.baseZ + cos(a.t * 53) * (0.03 + u * 0.04);
            const sxz = 1 + u * 0.16 + sin(a.t * 48) * 0.05;
            const sy  = 1 - u * 0.15;
            mesh.scale.set(sxz, sy, sxz);
        }
        if (a.t >= a.dur) {
            if (mesh) {
                mesh.position.x = a.baseX;
                mesh.position.z = a.baseZ;
                mesh.scale.set(1, 1, 1);
            }
            a.chest.openTime = 0;
            play('chest', a.chest);
            if (a.tier >= 1) play('reward', a.chest);
            hitstop(a.tier >= 2 ? 0.075 : 0.052);
            shake(0.22 + a.tier * 0.09, 0.24);
            zoomPunch(-0.10 - a.tier * 0.02);
            screenFlash(a.meta.flash, 0.55 + a.tier * 0.14, 2.2);

            spawnLootFountain(a.chest.x, a.chest.z, a.totalGold, a.totalXp, {
                maxGold: a.meta.coins,
                coinStep: max(3, Math.floor(a.totalGold / a.meta.coins)),
                spread: 3.1,
                lift: 5.2,
                magnetDelay: 0.48,
                manaOrbs: a.tier >= 1 ? 3 : 0,
            });
            showGachaCard(a.chest, a.meta, a.totalGold, a.totalXp, a.perk);
            g._onChestRelic?.(a.chest, a.tier);
            a.onReveal?.({ totalGold: a.totalGold, totalXp: a.totalXp, perk: a.perk, meta: a.meta });
            chestAnim.splice(i, 1);
        }
    }

    // 5. Gacha card auto-dismiss
    if (gachaTimer > 0) {
        gachaTimer -= dt;
        if (gachaTimer <= 0 && dom) dom.gacha.hidden = true;
    }
}

/**
 * Render magnetic coins, XP orbs, and Gacha chest anticipation glow inside Brush (0 extra draw calls).
 */
export function renderDopamineFX(brush, t) {
    for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        if (o.kind === 'gold') {
            const spinW = 0.055 + 0.095 * abs(cos(o.spin));
            // Outer warm halo + spinning solid gold coin facet + hot specular glint
            brush.glow(o.x, o.y, o.z, o.size * 2.1, 0xffc83d, 0.42);
            brush.diamond(o.x, o.y, o.z, spinW, o.size, 0xffd75e, 0.96, 0, true);
            brush.diamond(o.x, o.y, o.z, spinW * 0.52, o.size * 0.55, 0xfffbe0, 0.95, 0, true);
        } else if (o.kind === 'xp') {
            brush.glow(o.x, o.y, o.z, o.size * 2.4, 0x56f5ff, 0.48);
            brush.diamond(o.x, o.y, o.z, o.size * 0.95, o.size * 1.15, 0x9effe0, 0.95, o.spin * 0.4, true);
            // Motion trail when flying magnetically
            if (o.age >= o.delay) {
                brush.line(o.x, o.y, o.z, o.x - o.vx * 0.045, o.y - o.vy * 0.045, o.z - o.vz * 0.045, 0.036, 0x70f8ff, 0.72, 0, true);
            }
        } else {
            brush.glow(o.x, o.y, o.z, o.size * 2.2, 0x6baeff, 0.46);
            brush.diamond(o.x, o.y, o.z, o.size * 0.85, o.size * 0.85, 0xd8f0ff, 0.92, o.spin * 0.5, true);
        }
    }

    // Glowing anticipation aura & escaping light beam on shaking Gacha chests
    for (let i = 0; i < chestAnim.length; i++) {
        const a = chestAnim[i];
        const u = min(1, a.t / a.dur);
        const cx = a.chest.x, cz = a.chest.z;
        const cy = g.getHeightAt(cx, cz) + 0.48;
        brush.glow(cx, cy, cz, 0.65 + u * 1.15, a.meta.col, 0.35 + u * 0.55);
        brush.pillar(cx, cz, 0.14 + u * 0.38, 1.2 + u * 3.2, a.meta.col, 0xffffff, 0.25 + u * 0.65, t * 6);
        brush.ring(cx, cy, cz, 0.45 + (1 - u) * 0.95, 0.045 + u * 0.04, a.meta.col, 0.55 + u * 0.4, 0.2, -0.15, 22, true);
    }
}
