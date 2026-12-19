/**
 * Pack 7 — Forja +10 no Bram & Reações Elementais (Mobile-Optimized, 0 Extra Draw Calls)
 * 1. Bram's Forge (+1 to +10): Uses Gold + Essência do Eclipse for permanent weapon damage, crit & 3D weapon aura
 * 2. Weapon Elemental Infusion (Pura / Fogo / Gelo / Raio) swappable at the Forge so every class can combo solo
 * 3. Genshin-style Elemental Reactions:
 *    - Fogo + Gelo  = DERRETIMENTO (2× burst damage + steam flash)
 *    - Gelo + Raio  = SUPERCONDUTOR (AoE shock + -35% DEF por 7s)
 *    - Fogo + Raio  = SOBRECARGA (explosão em área + knockback + atordoamento)
 */
import * as THREE from 'three';
import { gameState as g } from '../core/gameState.js';
import { showFloatingText } from '../player/player.js';
import { findPath, occ } from '../world/world.js';
import { cue, rankTone } from '../resonance/audio.js';
import { play } from '../resonance/effects.js';
import { hitstop, shake, zoomPunch, screenFlash, knockback } from './juice.js';
import { addLightningArc } from './progression.js';
import { interrupt } from './cues.js';
import { distance } from './rhythm.js';

const { sin, cos, max, min, hypot, PI } = Math;
const TAU = PI * 2;
const STORAGE_KEY = 'hinaria.v12.forge';

// Forge +1..+10 progression table (index = target level 1..10)
export const FORGE_TIERS = [
    { lv: 0, dmg: 0,  crit: 0,    gold: 0,   ess: 0,  rank: 'Comum' },
    { lv: 1, dmg: 2,  crit: 0,    gold: 35,  ess: 0,  rank: 'Afiada' },
    { lv: 2, dmg: 4,  crit: 0,    gold: 70,  ess: 1,  rank: 'Temperada' },
    { lv: 3, dmg: 7,  crit: 0.01, gold: 115, ess: 2,  rank: 'Reforçada' },
    { lv: 4, dmg: 10, crit: 0.02, gold: 165, ess: 3,  rank: 'Magistral' },
    { lv: 5, dmg: 14, crit: 0.03, gold: 230, ess: 5,  rank: 'Brilhante' },
    { lv: 6, dmg: 18, crit: 0.05, gold: 310, ess: 7,  rank: 'Rúnica' },
    { lv: 7, dmg: 23, crit: 0.07, gold: 410, ess: 10, rank: 'Solar' },
    { lv: 8, dmg: 29, crit: 0.09, gold: 530, ess: 14, rank: 'Celestial' },
    { lv: 9, dmg: 36, crit: 0.12, gold: 670, ess: 18, rank: 'Soberana' },
    { lv: 10, dmg: 45, crit: 0.15, gold: 850, ess: 24, rank: 'ECLIPSE LENDÁRIA' },
];

export const ELEMENTS = {
    pyro:    { id: 'pyro',    label: 'FOGO',  icon: '🔥', hex: '#ff6e38', col: 0xff662b },
    cryo:    { id: 'cryo',    label: 'GELO',  icon: '❄',  hex: '#6ae8ff', col: 0x5ee4ff },
    electro: { id: 'electro', label: 'RAIO',  icon: '⚡', hex: '#c87cff', col: 0xc470ff },
};

const INFUSION_LIST = [
    { id: 'none',    label: 'Solar Pura', icon: '✦', hex: '#ffd559', col: 0xffd24a, note: 'Usa o elemento natural da sua classe' },
    { id: 'pyro',    label: 'Fogo',       icon: '🔥', hex: '#ff6e38', col: 0xff662b, note: 'Ataques aplicam Fogo (derrete Gelo / sobrecarrega Raio)' },
    { id: 'cryo',    label: 'Gelo',       icon: '❄',  hex: '#6ae8ff', col: 0x5ee4ff, note: 'Ataques aplicam Gelo (derrete Fogo / superconduz Raio)' },
    { id: 'electro', label: 'Raio',       icon: '⚡', hex: '#c87cff', col: 0xc470ff, note: 'Ataques aplicam Raio (sobrecarrega Fogo / superconduz Gelo)' },
];

let deps = {};
let forgeLv = 0;
let essence = 0;
let infusion = 'none';
let modalOpen = false;
let dom = null;
let nearBramPrev = false;
const reactionFX = []; // { type, x, z, y, t, dur, col, col2 }
const tmpPos = new THREE.Vector3();

function loadForge() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!raw) return;
        if (Number.isInteger(raw.forgeLv) && raw.forgeLv >= 0 && raw.forgeLv <= 10) forgeLv = raw.forgeLv;
        if (Number.isFinite(raw.essence) && raw.essence >= 0) essence = Math.floor(raw.essence);
        if (['none', 'pyro', 'cryo', 'electro'].includes(raw.infusion)) infusion = raw.infusion;
    } catch {}
}

function saveForge() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ forgeLv, essence, infusion }));
    } catch {}
}

export function getForgeLevel() { return forgeLv; }
export function getEssence() { return essence; }
export function getWeaponInfusion() { return infusion === 'none' ? null : infusion; }

export function getForgeBonuses() {
    const t = FORGE_TIERS[forgeLv] || FORGE_TIERS[0];
    return {
        level: forgeLv,
        dmg: t.dmg,
        crit: t.crit,
        infusion: infusion === 'none' ? null : infusion,
    };
}

export function addEssence(amount, entity = null) {
    if (!amount || amount <= 0) return;
    essence += amount;
    saveForge();
    if (entity) showFloatingText(entity, `+${amount} ✧ Essência`, '#e09eff');
    syncForgeUI();
}

export function getShredMult(target) {
    return target?.st?.shred > 0 ? 1.35 : 1.0;
}

function isNearBram() {
    return !!(g.P && g.N && hypot(g.P.x - g.N.x, g.P.z - g.N.z) <= 4.5);
}

/**
 * Apply an elemental aura to an enemy or detonate an Elemental Reaction!
 */
export function applyElement(attacker, target, elem, baseDamage = 8) {
    if (!target || target.kind !== 'm' || target.hp <= 0 || !ELEMENTS[elem]) return null;
    const prev = target.elem;

    // Refresh same element
    if (!prev || prev.left <= 0 || prev.type === elem) {
        target.elem = { type: elem, left: 6.5 };
        return null;
    }

    // Different element present -> TRIGGER ELEMENTAL REACTION!
    const pair = [prev.type, elem].sort().join('+');
    target.elem = null; // Consume aura on detonation

    const y = (target.mesh?.position.y ?? g.getHeightAt(target.x, target.z)) + 0.9;
    const dmgBase = max(5, Math.round(baseDamage + (g.P?.lv || 1) * 2.2 + getForgeBonuses().dmg * 0.45));

    if (pair === 'cryo+pyro') {
        // DERRETIMENTO (Melt): 2x burst damage!
        const burst = max(6, Math.round(dmgBase * 1.15));
        hitstop(0.052);
        shake(0.24, 0.18);
        zoomPunch(-0.075);
        screenFlash('crit', 0.44, 3.0);
        play('ember', target);
        play('critical', target);
        reactionFX.push({ type: 'melt', x: target.x, z: target.z, y, t: 0, dur: 0.65, col: 0xff8c42, col2: 0x9ef6ff });
        showFloatingText(target, '🔥❄ DERRETIMENTO!', '#ffe785', 'counter');
        deps.dealDamage?.(attacker, target, burst, { proc: true, tag: '×2', col: '#ffae47' });
        return 'melt';
    }

    if (pair === 'cryo+electro') {
        // SUPERCONDUTOR (Superconduct): AoE cryo-electro pulse + -35% DEF (shred 7s)
        const aoeDmg = max(5, Math.round(dmgBase * 0.85));
        hitstop(0.045);
        shake(0.22, 0.16);
        screenFlash('dodge', 0.40, 3.2);
        play('frost', target, target, 3.2);
        reactionFX.push({ type: 'superconduct', x: target.x, z: target.z, y, t: 0, dur: 0.72, col: 0x70efff, col2: 0xc97cff });
        showFloatingText(target, '❄⚡ SUPERCONDUTOR! -DEF', '#92f5ff', 'counter');
        for (const m of g.ents.slice()) {
            if (m.kind !== 'm' || m.hp <= 0 || distance(m, target) > 3.5) continue;
            m.st.shred = max(m.st.shred || 0, 7.0);
            m.st.slow = max(m.st.slow || 0, 3.0);
            if (m !== target) {
                addLightningArc(target.x, y, target.z, m.x, (m.mesh?.position.y ?? g.getHeightAt(m.x, m.z)) + 0.9, m.z, 0x8ef5ff);
            }
            deps.dealDamage?.(attacker, m, aoeDmg, { proc: true, tag: '❄⚡', col: '#90f2ff' });
        }
        return 'superconduct';
    }

    if (pair === 'electro+pyro') {
        // SOBRECARGA (Overload): Heavy explosion + AoE damage + knockback + 1.4s stun!
        const blast = max(7, Math.round(dmgBase * 1.1));
        hitstop(0.062);
        shake(0.34, 0.24);
        zoomPunch(-0.10);
        screenFlash('level', 0.54, 2.5);
        play('so1', attacker || g.P, target, 3.2);
        reactionFX.push({ type: 'overload', x: target.x, z: target.z, y, t: 0, dur: 0.75, col: 0xff5a36, col2: 0xd46bff });
        showFloatingText(target, '🔥⚡ SOBRECARGA!', '#ff85ff', 'counter');
        for (const m of g.ents.slice()) {
            if (m.kind !== 'm' || m.hp <= 0 || distance(m, target) > 3.3) continue;
            m.st.stun = max(m.st.stun || 0, 1.4);
            interrupt(m);
            m.path = [];
            knockback(m, target === m ? (attacker || g.P) : target, 0.65);
            deps.dealDamage?.(attacker, m, blast, { proc: true, tag: '💥', col: '#ff7ee6' });
        }
        return 'overload';
    }
    return null;
}

/**
 * Resolve natural elemental tag for a class skill or basic Eco finisher.
 */
export function elementForSkill(cls, skillIdx) {
    if (cls === 'so') return 'pyro';
    if (cls === 'dr') return 'cryo';
    if (cls === 'pa') return 'electro';
    if (cls === 'kn') return skillIdx === 1 ? 'electro' : 'pyro';
    return null;
}

export function elementForBasic(cls, isEcho) {
    if (infusion !== 'none') return infusion;
    if (cls === 'so') return isEcho || Math.random() < 0.45 ? 'pyro' : null;
    if (cls === 'dr') return isEcho || Math.random() < 0.45 ? 'cryo' : null;
    if (isEcho) return cls === 'pa' ? 'electro' : 'pyro';
    return null;
}

function ensureDOM() {
    if (dom) return dom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    // 1. Compact Forge HUD Button (below Tower button)
    const btn = document.createElement('button');
    btn.id = 'forgeBtn';
    btn.type = 'button';
    btn.title = 'Forja do Bram +10 & Infusão Elemental (Tecla B)';
    btn.innerHTML = `<span>⚒</span><b id="forgeBtnLv">Forja</b><small id="forgeBtnEss">✧0</small>`;
    btn.onclick = (e) => {
        e.stopPropagation();
        toggleForge();
    };
    ov.appendChild(btn);

    // 2. Forge +10 Modal
    const modal = document.createElement('div');
    modal.id = 'forgeModal';
    modal.hidden = true;
    modal.innerHTML = `
        <div class="fm-shell">
            <header class="fm-head">
                <div>
                    <small>FERRARIA DE BRAM · VILARRUBRA</small>
                    <h3>⚒ FORJA DO ECLIPSE</h3>
                </div>
                <button id="fmClose" type="button">✕</button>
            </header>

            <div class="fm-hero-bar">
                <div class="fm-tier">
                    <span id="fmLevel">+0</span>
                    <div>
                        <b id="fmRank">Arma Comum</b>
                        <small id="fmStats">+0 Dano · +0% Crítico</small>
                    </div>
                </div>
                <div class="fm-res">
                    <span id="fmGold">◈ 0 Ouro</span>
                    <span id="fmEss">✧ 0 Essência</span>
                </div>
            </div>

            <div class="fm-upgrade" id="fmUpgrade"></div>

            <div class="fm-section">
                <h4>INFUSÃO ELEMENTAL DA ARMA (REAÇÕES)</h4>
                <div class="fm-infusions" id="fmInfusions"></div>
                <div class="fm-recipes">
                    <span><b>🔥+❄</b> Derretimento (2× Dano)</span>
                    <span><b>❄+⚡</b> Supercondutor (-35% DEF)</span>
                    <span><b>🔥+⚡</b> Sobrecarga (Explosão + Stun)</span>
                </div>
            </div>
        </div>
    `;
    modal.onclick = (e) => {
        if (e.target === modal || e.target.closest('#fmClose')) {
            closeForge();
            return;
        }
        const infBtn = e.target.closest('[data-inf]');
        if (infBtn) {
            e.stopPropagation();
            setInfusion(infBtn.dataset.inf);
            return;
        }
        if (e.target.closest('#fmDoForge')) {
            e.stopPropagation();
            performForge();
            return;
        }
        if (e.target.closest('#fmWalkBram')) {
            e.stopPropagation();
            walkToBram();
        }
    };
    ov.appendChild(modal);

    dom = {
        btn,
        btnLv: btn.querySelector('#forgeBtnLv'),
        btnEss: btn.querySelector('#forgeBtnEss'),
        modal,
        fmLevel: modal.querySelector('#fmLevel'),
        fmRank: modal.querySelector('#fmRank'),
        fmStats: modal.querySelector('#fmStats'),
        fmGold: modal.querySelector('#fmGold'),
        fmEss: modal.querySelector('#fmEss'),
        fmUpgrade: modal.querySelector('#fmUpgrade'),
        fmInfusions: modal.querySelector('#fmInfusions'),
    };
    syncForgeUI();
    return dom;
}

function syncForgeUI() {
    const d = ensureDOM();
    if (!d) return;
    const cur = FORGE_TIERS[forgeLv];
    const next = FORGE_TIERS[forgeLv + 1];
    const nearB = isNearBram();
    const canAfford = next && g.P && g.P.gold >= next.gold && essence >= next.ess;

    d.btnLv.textContent = forgeLv > 0 ? `Arma +${forgeLv}` : 'Forja';
    d.btnEss.textContent = `✧${essence}`;
    d.btn.classList.toggle('can-forge', Boolean(canAfford));
    d.btn.classList.toggle('near-bram', nearB);

    if (!modalOpen) return;

    d.fmLevel.textContent = `+${forgeLv}`;
    d.fmLevel.className = forgeLv >= 10 ? 'lv-max' : forgeLv >= 5 ? 'lv-glow' : '';
    d.fmRank.textContent = cur.rank;
    d.fmStats.textContent = `+${cur.dmg} Dano · +${Math.round(cur.crit * 100)}% Crítico${forgeLv >= 5 ? ' · Aura 3D Ativa' : ''}`;
    d.fmGold.textContent = `◈ ${g.P?.gold ?? 0} Ouro`;
    d.fmEss.textContent = `✧ ${essence} Essência`;

    if (!next) {
        d.fmUpgrade.innerHTML = `<div class="fm-maxed">☀ ARMA NO NÍVEL MÁXIMO (+10 ECLIPSE LENDÁRIA) · AURA SUPREMA ATIVA!</div>`;
    } else {
        const hasG = (g.P?.gold ?? 0) >= next.gold;
        const hasE = essence >= next.ess;
        const auraHint = next.lv === 5 ? ' · ✨ Desbloqueia Aura Luminosa!'
            : next.lv === 8 ? ' · ✨ Desbloqueia Rastro Celestial!'
            : next.lv === 10 ? ' · ☀ Desbloqueia AURA +10 LENDÁRIA!' : '';
        d.fmUpgrade.innerHTML = `
            <div class="fm-next">
                <div>
                    <b>Próximo nível: +${next.lv} (${next.rank})</b>
                    <small>+${next.dmg} Dano (+${next.dmg - cur.dmg}) · +${Math.round(next.crit * 100)}% Crítico${auraHint}</small>
                </div>
                <div class="fm-costs">
                    <span class="${hasG ? 'ok' : 'no'}">◈ ${next.gold} Ouro</span>
                    <span class="${hasE ? 'ok' : 'no'}">✧ ${next.ess} Essência</span>
                </div>
            </div>
            <div class="fm-actions">
                ${nearB
                    ? `<button id="fmDoForge" type="button" ${hasG && hasE ? '' : 'disabled'}>⚒ FORJAR PARA +${next.lv} (100%)</button>`
                    : `<button id="fmDoForge" type="button" ${hasG && hasE ? '' : 'disabled'}>⚒ FORJAR PARA +${next.lv} (100%)</button>
                       <button id="fmWalkBram" type="button">🧭 Ir até Bram</button>`
                }
            </div>
            <p class="fm-tip">Essência do Eclipse cai de Elites (+2~3), Guardiões/Torre (+5), Baús (+2) e monstros comuns.</p>
        `;
    }

    d.fmInfusions.innerHTML = INFUSION_LIST.map(it => `
        <button class="fm-inf ${infusion === it.id ? 'on' : ''}" data-inf="${it.id}" style="--ic:${it.hex}" title="${it.note}">
            <span>${it.icon}</span><b>${it.label}</b>
        </button>
    `).join('');
}

function setInfusion(id) {
    if (!INFUSION_LIST.some(i => i.id === id)) return;
    infusion = id;
    saveForge();
    cue('click');
    const meta = INFUSION_LIST.find(i => i.id === id);
    if (g.P) showFloatingText(g.P, `${meta.icon} Infusão: ${meta.label}`, meta.hex);
    deps.say?.(`<b>Forja:</b> Infusão da arma alterada para <b>${meta.icon} ${meta.label}</b> (${meta.note}).`, 'npc');
    syncForgeUI();
}

function walkToBram() {
    if (!g.P || !g.N) return;
    closeForge();
    if (g.towerActive) return;
    const path = findPath(Math.round(g.P.x), Math.round(g.P.z), g.N.tx, g.N.tz, g.P);
    if (path) {
        if (occ(g.N.tx, g.N.tz, g.P)) path.pop();
        g.P.path = path;
        g.P.greet = true;
        deps.say?.('Indo até a <b>Ferraria de Bram</b>…', 'sys');
    }
}

function performForge() {
    const next = FORGE_TIERS[forgeLv + 1];
    if (!next || !g.P) return;
    if (g.P.gold < next.gold || essence < next.ess) {
        cue('deny');
        return;
    }

    g.P.gold -= next.gold;
    essence -= next.ess;
    forgeLv = next.lv;
    saveForge();

    // Epic blacksmith anvil feedback!
    cue('forge', g.P, 1.0);
    rankTone(min(6, Math.ceil(forgeLv / 2)));
    play(forgeLv >= 5 ? 'level' : 'reward', g.P);
    hitstop(forgeLv >= 5 ? 0.06 : 0.035);
    shake(forgeLv >= 5 ? 0.28 : 0.16, 0.20);
    zoomPunch(-0.08);
    screenFlash('level', forgeLv >= 8 ? 0.72 : 0.45, 2.2);

    showFloatingText(g.P, `⚒ ARMA +${forgeLv}!`, forgeLv >= 10 ? '#fff282' : '#ffd24a', 'counter');
    deps.say?.(`<b>Bram forjou sua arma para +${forgeLv} (${next.rank})!</b> (+${next.dmg} Dano, +${Math.round(next.crit * 100)}% Crítico)`, 'npc');
    deps.updateHUD?.();
    syncForgeUI();
}

export function openForge() {
    if (!g.started || g.ccOpen || g.journalOpen || g.towerDraftOpen) return;
    const d = ensureDOM();
    if (!d) return;
    modalOpen = true;
    g.forgeOpen = true;
    d.modal.hidden = false;
    cue('open');
    syncForgeUI();
}

export function closeForge() {
    modalOpen = false;
    g.forgeOpen = false;
    if (dom) dom.modal.hidden = true;
    cue('close');
}

export function toggleForge() {
    if (modalOpen) closeForge();
    else openForge();
}

export function initForgeAndElements(callbacks = {}) {
    deps = callbacks;
    loadForge();
    ensureDOM();
    syncForgeUI();
}

export function updateForgeAndElements(dt) {
    // 1. Decay elemental auras on enemies & update subtle tag class
    for (let i = 0; i < g.ents.length; i++) {
        const m = g.ents[i];
        if (m.kind !== 'm') continue;
        if (m.elem) {
            m.elem.left -= dt;
            if (m.elem.left <= 0) m.elem = null;
        }
        if (m.tag) {
            const el = m.elem?.type || '';
            m.tag.dataset.elem = el;
            m.tag.classList.toggle('shred', Boolean(m.st?.shred > 0));
        }
    }

    // 2. Reaction FX bursts
    for (let i = reactionFX.length - 1; i >= 0; i--) {
        reactionFX[i].t += dt;
        if (reactionFX[i].t >= reactionFX[i].dur) reactionFX.splice(i, 1);
    }

    // 3. Near-Bram highlight pulse on Forge button
    const nearB = isNearBram();
    if (nearB !== nearBramPrev) {
        nearBramPrev = nearB;
        syncForgeUI();
    }
}

/**
 * Render Weapon +1..+10 3D Aura, Primed Elemental Orbs on Enemies & Elemental Reaction Explosions inside Brush.
 */
export function renderForgeAndElementsFX(brush, t) {
    const p = g.P;

    // 1. Hero Forged Weapon Aura (+1..+10) directly tracked to the 3D weapon grip!
    if (p?.mesh && (forgeLv >= 1 || infusion !== 'none')) {
        const wep = p.mesh.userData?.r?.weapon;
        const infMeta = INFUSION_LIST.find(i => i.id === infusion) || INFUSION_LIST[0];
        const auraCol = infMeta.col;
        let wx = p.x, wy = p.mesh.position.y + 1.05, wz = p.z;
        if (wep) {
            wep.updateWorldMatrix(true, false);
            wep.getWorldPosition(tmpPos);
            wx = tmpPos.x; wy = tmpPos.y; wz = tmpPos.z;
        }

        if (forgeLv >= 5) {
            const tierK = (forgeLv - 4) / 6; // 0.16 at +5 .. 1.0 at +10
            brush.glow(wx, wy, wz, 0.16 + tierK * 0.14, auraCol, 0.16 + tierK * 0.12);
            brush.star(wx, wy, wz, 0.09 + tierK * 0.08, 0xffffff, 0.42 + tierK * 0.16);

            const sparks = forgeLv >= 10 ? 3 : forgeLv >= 8 ? 2 : 1;
            for (let i = 0; i < sparks; i++) {
                const ph = (t * 1.45 + i / sparks) % 1;
                const a = t * 4.2 + i * (TAU / sparks);
                const rad = 0.10 + tierK * 0.10;
                brush.diamond(
                    wx + cos(a) * rad,
                    wy + ph * (0.28 + tierK * 0.25) - 0.06,
                    wz + sin(a) * rad,
                    0.032 * (1 - ph * 0.5), 0.062 * (1 - ph * 0.5),
                    i % 2 ? auraCol : 0xffffff,
                    sin(ph * PI) * (0.48 + tierK * 0.22),
                    t * 3 + i, true
                );
            }
            // +10 Legendary subtle orbiting halo around hero feet & weapon
            if (forgeLv >= 10) {
                brush.arc(p.x, p.z, 0.09, 0.64, 0.018, auraCol, 0.42, t * 2.2, PI * 1.15, 0, 18, true, true);
                brush.ring(wx, wy, wz, 0.16 + 0.03 * sin(t * 5), 0.016, auraCol, 0.45, t * 2.5, t * 1.8, 16, true);
            }
        } else if (forgeLv >= 1 || infusion !== 'none') {
            brush.glow(wx, wy, wz, 0.15, auraCol, 0.16 + 0.05 * sin(t * 5));
        }
    }

    // 2. Primed Elemental Auras & Superconduct DEF-Shred Rings on Enemies
    if (p) {
        for (let i = 0; i < g.ents.length; i++) {
            const m = g.ents[i];
            if (m.kind !== 'm' || m.sleeping || m.hp <= 0 || hypot(m.x - p.x, m.z - p.z) > 16) continue;
            const my = m.mesh ? m.mesh.position.y : g.getHeightAt(m.x, m.z);
            const h = (m.mesh?.userData?.r?.height || 1.8);

            if (m.elem) {
                const em = ELEMENTS[m.elem.type];
                if (em) {
                    const a = t * 3.2 + m.x;
                    brush.star(m.x + cos(a) * 0.34, my + h * 0.75, m.z + sin(a) * 0.34, 0.20, em.col, 0.92);
                    brush.glow(m.x, my + h * 0.55, m.z, 0.45, em.col, 0.26);
                }
            }
            if (m.st?.shred > 0) {
                brush.arc(m.x, m.z, 0.13, 0.68, 0.032, 0x8ef5ff, 0.85, -t * 3.0, PI * 1.5, 0, 16, true, true);
            }
        }
    }

    // 3. Explosive Elemental Reaction Bursts
    for (let i = 0; i < reactionFX.length; i++) {
        const fx = reactionFX[i];
        const u = min(1, fx.t / fx.dur);
        const fade = 1 - u;
        if (fx.type === 'melt') {
            brush.ring(fx.x, fx.y, fx.z, 0.35 + u * 2.4, 0.14 * fade, fx.col, fade, 0.35, -0.25, 24, true);
            brush.pillar(fx.x, fx.z, 0.55 * fade, 3.6 * sin(u * PI), fx.col, fx.col2, fade * 0.8, t * 5);
            brush.star(fx.x, fx.y + 0.3, fx.z, 0.95 * fade, 0xfff5c2, fade);
        } else if (fx.type === 'superconduct') {
            brush.arc(fx.x, fx.z, 0.12, 0.4 + u * 3.4, 0.10 * fade, fx.col, fade, t * 4, TAU, 0, 32, false, true);
            brush.ring(fx.x, fx.y + 0.1, fx.z, 0.3 + u * 3.1, 0.08 * fade, fx.col2, fade * 0.9, 0.4, 0.3, 24, true);
            for (let k = 0; k < 6; k++) {
                const a = k * TAU / 6 + u * 1.1;
                brush.diamond(fx.x + cos(a) * u * 2.8, fx.y + 0.2, fx.z + sin(a) * u * 2.8, 0.10 * fade, 0.22 * fade, k % 2 ? fx.col : fx.col2, fade, a, true);
            }
        } else {
            // Overload massive violet-orange shockwave!
            brush.ring(fx.x, fx.y, fx.z, 0.4 + u * 3.4, 0.20 * fade, fx.col, fade, 0, 0, 32, true);
            brush.ring(fx.x, fx.y + 0.45, fx.z, 0.3 + u * 2.9, 0.14 * fade, fx.col2, fade * 0.92, 0.52, -0.42, 28, true);
            brush.speedLines(fx.x, fx.y + 0.2, fx.z, 0.4 + u * 1.1, 3.2 * (0.4 + u * 0.6), 14, fx.col2, fade * 1.1, fx.x * 13);
        }
    }
}
