/**
 * Pack 4 — Class Ultimate ("Fúria do Eclipse")
 * - Eclipse Gauge (0..100%) fills from combat hits, crits, perfect dodges, and kills
 * - Glowing Ultimate button (Key X / U / 5) + Anime Diagonal Cut-In Banner
 * - 4 Spectacular Multi-Wave Class Ultimates rendered inside Brush (0 extra draw calls!)
 */
import { gameState as g } from '../core/gameState.js';
import { CLASSES, showFloatingText } from '../player/player.js';
import { cue, rankTone } from '../resonance/audio.js';
import { play } from '../resonance/effects.js';
import { duckMusic } from '../resonance/music.js';
import { hitstop, slowMo, shake, zoomPunch, screenFlash } from './juice.js';
import { registerHit } from './dopamine.js';
import { getRelicBonuses, addLightningArc } from './progression.js';
import { applyElement } from './forgeAndElements.js';
import { getActiveAnimeHero, getAnimeUltimateMeta, renderAnimeUltimateFX } from './animePowers.js';

const { sin, cos, max, min, hypot, PI } = Math;
const TAU = PI * 2;

export const ULTIMATES = {
    kn: {
        name: 'JULGAMENTO DO SOL',
        sub: 'LÂMINA SOBERANA · DANO EM ÁREA + ATORDOAMENTO',
        icon: '☀',
        hex: '#ffd24a',
        col: 0xffc83d,
        core: 0xfff8d6,
        radius: 4.8,
        waves: 3,
        mult: 1.95,
    },
    pa: {
        name: 'TEMPESTADE CELESTIAL',
        sub: 'CHUVA DIVINA · 3 ONDAS PERFURANTES + VELOCIDADE',
        icon: '✦',
        hex: '#68ffbe',
        col: 0x5effb8,
        core: 0xeafff6,
        radius: 5.8,
        waves: 3,
        mult: 1.85,
    },
    so: {
        name: 'CATACLISMO SOLAR',
        sub: 'METEOROS DO ECLIPSE · EXPLOSÃO MASSIVA + INCÊNDIO',
        icon: '☄',
        hex: '#ff6e38',
        col: 0xff5a26,
        core: 0xffe48a,
        radius: 5.4,
        waves: 3,
        mult: 2.25,
    },
    dr: {
        name: 'ZERO ABSOLUTO',
        sub: 'NEVASCA ANCESTRAL · CONGELA INIMIGOS + CURA 65%',
        icon: '❄',
        hex: '#69e2ff',
        col: 0x5cdbff,
        core: 0xe8fbff,
        radius: 5.6,
        waves: 3,
        mult: 1.75,
    },
};

let charge = 0; // 0..100
let wasReady = false;
let activeUlt = null; // { cls, meta, cx, cz, t, dur, waveIdx, seeds }
let cutinTimer = 0;
let dom = null;
let dealFn = null;
let sayFn = null;
let hudFn = null;

function ensureDOM() {
    if (dom) return dom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    // 1. Glowing Eclipse Ultimate Button
    const btn = document.createElement('button');
    btn.id = 'ultBtn';
    btn.type = 'button';
    btn.title = 'Ultimate do Eclipse (X)';
    btn.innerHTML = `
        <svg class="ult-ring" viewBox="0 0 44 44" aria-hidden="true">
            <circle class="ult-bg" cx="22" cy="22" r="19"/>
            <circle class="ult-arc" id="ultArc" cx="22" cy="22" r="19"/>
        </svg>
        <span class="ult-ico" id="ultIco">☀</span>
        <strong class="ult-pct" id="ultPct">0%</strong>
        <kbd>X</kbd>
    `;
    btn.onclick = (e) => {
        e.stopPropagation();
        triggerUltimate();
    };
    ov.appendChild(btn);

    // 2. Diagonal Anime Cut-In Banner
    const cutin = document.createElement('div');
    cutin.id = 'ultCutin';
    cutin.hidden = true;
    cutin.innerHTML = `
        <div class="uc-lines"></div>
        <div class="uc-inner">
            <span class="uc-ico" id="ucIco"></span>
            <div class="uc-text">
                <small id="ucSub"></small>
                <b id="ucName"></b>
            </div>
        </div>
    `;
    ov.appendChild(cutin);

    dom = {
        btn,
        arc: btn.querySelector('#ultArc'),
        ico: btn.querySelector('#ultIco'),
        pct: btn.querySelector('#ultPct'),
        cutin,
        ucIco: cutin.querySelector('#ucIco'),
        ucSub: cutin.querySelector('#ucSub'),
        ucName: cutin.querySelector('#ucName'),
    };
    syncUltUI();
    return dom;
}

export function initUltimate({ dealDamage, say, updateHUD } = {}) {
    dealFn = dealDamage || dealFn;
    sayFn = say || sayFn;
    hudFn = updateHUD || hudFn;
    ensureDOM();
    syncUltUI();
}

export function getUltimateCharge() {
    return charge;
}

export function addUltimateCharge(amount) {
    if (!g.P || activeUlt) return;
    charge = min(100, max(0, charge + amount));
    const ready = charge >= 100;
    if (ready && !wasReady) {
        wasReady = true;
        rankTone(6);
        showFloatingText(g.P, 'ULTIMATE PRONTA! [X]', ULTIMATES[g.P.cls]?.hex || '#ffd24a', 'counter');
    }
    syncUltUI();
}

export function resetUltimate() {
    activeUlt = null;
    charge = min(charge, 35);
    wasReady = false;
    syncUltUI();
}

export function syncUltUI() {
    const d = ensureDOM();
    if (!d || !g.P) return;
    const meta = getAnimeUltimateMeta(g.P) || ULTIMATES[g.P.cls] || ULTIMATES.kn;
    const ready = charge >= 100;
    const circ = 2 * PI * 19;
    d.btn.style.setProperty('--uc', meta.hex);
    d.btn.classList.toggle('ready', ready);
    d.arc.style.strokeDasharray = circ.toFixed(1);
    d.arc.style.strokeDashoffset = (circ * (1 - charge / 100)).toFixed(1);
    d.ico.textContent = meta.icon;
    d.pct.textContent = ready ? 'ULT' : Math.floor(charge) + '%';
    d.btn.title = `${meta.name} (${Math.floor(charge)}%) · Tecla X`;
}

function showCutIn(meta) {
    const d = ensureDOM();
    if (!d) return;
    d.cutin.style.setProperty('--uc', meta.hex);
    d.ucIco.textContent = meta.icon;
    d.ucSub.textContent = meta.sub;
    d.ucName.textContent = meta.name;
    d.cutin.hidden = false;
    d.cutin.classList.remove('uc-play');
    void d.cutin.offsetWidth;
    d.cutin.classList.add('uc-play');
    cutinTimer = 1.25;
}

/**
 * Activate the Hero's Class Ultimate!
 */
export function triggerUltimate() {
    const p = g.P;
    if (!p || !g.started || g.ccOpen || g.optionsOpen || g.journalOpen || activeUlt) return false;
    if (charge < 100) {
        cue('deny');
        const el = document.getElementById('verdict');
        if (el) {
            el.textContent = `Ultimate em ${Math.floor(charge)}% · Ataque ou esquive para carregar!`;
            g.hintUntil = g.t + 1.4;
        }
        return false;
    }

    const cls = p.cls;
    const animeHero = getActiveAnimeHero(p);
    const meta = animeHero?.ultimate || ULTIMATES[cls] || ULTIMATES.kn;
    charge = 0;
    wasReady = false;
    syncUltUI();

    // Center on targeted enemy if in range, otherwise on the hero
    const tgt = g.tgt && g.tgt.hp > 0 && hypot(g.tgt.x - p.x, g.tgt.z - p.z) <= 8.5 ? g.tgt : null;
    const rangedUlt = animeHero || cls === 'so' || cls === 'pa';
    const cx = rangedUlt ? (tgt ? tgt.x : p.x) : p.x;
    const cz = rangedUlt ? (tgt ? tgt.z : p.z) : p.z;

    p.at = 1;
    p.attackDuration = 0.65;
    p.action = 'skill';
    p.evade = max(p.evade || 0, 0.9); // Brief invulnerability during anime cast!
    if (tgt) p.mesh.rotation.y = Math.atan2(tgt.x - p.x, tgt.z - p.z);

    // Immediate class perks
    if (cls === 'kn') {
        p.b.guard = max(p.b.guard || 0, 6);
    } else if (cls === 'pa') {
        p.b.haste = max(p.b.haste || 0, 8);
        p.mana = min(p.mm, p.mana + Math.round(p.mm * 0.35));
    } else if (cls === 'so') {
        p.b.rage = max(p.b.rage || 0, 6);
    } else if (cls === 'dr') {
        const heal = Math.round(p.max * 0.65);
        p.hp = min(p.max, p.hp + heal);
        showFloatingText(p, '+' + heal, '#7dff9a', 'counter');
        play('dr1', p);
    }

    // Cinematic windup!
    duckMusic(2.2);
    showCutIn(meta);
    slowMo(0.32, 0.42);
    zoomPunch(-0.15);
    shake(0.34, 0.28);
    screenFlash('level', 0.72, 1.9);
    play(cls === 'kn' ? 'kn1' : cls === 'pa' ? 'pa2' : cls === 'so' ? 'so2' : 'dr2', p, { x: cx, z: cz }, meta.radius);
    sayFn?.(`<b>ULTIMATE:</b> ${meta.name}!`, 'npc');
    hudFn?.();

    activeUlt = {
        cls,
        animeId: animeHero?.id || null,
        meta,
        cx,
        cz,
        t: 0,
        dur: 1.55,
        waveIdx: 0,
        waveTimes: [0.24, 0.62, 1.02],
        seed: Math.random() * 1000,
    };
    return true;
}

function executeUltWave(u, wave) {
    const p = g.P;
    if (!p || !dealFn) return;
    const c = CLASSES[u.cls];
    const relic = getRelicBonuses();
    const baseDmg = (c.dmg[1] + p.lv * 1.4 + p.bonus) * u.meta.mult * (1 + relic.skillBonus) * (p.b.rage > 0 ? 1.4 : 1);
    const waveDmg = Math.max(4, Math.round(baseDmg * (wave === 2 ? 1.35 : 0.9)));

    // Center sound + shockwave
    const sfx = u.cls === 'kn' ? (wave === 2 ? 'kn0' : 'slash')
              : u.cls === 'pa' ? (wave === 2 ? 'pa0' : 'pa1')
              : u.cls === 'so' ? (wave === 2 ? 'so1' : 'so0')
              : (wave === 2 ? 'dr2' : 'dr0');
    play(sfx, p, { x: u.cx, z: u.cz }, u.meta.radius);
    hitstop(wave === 2 ? 0.08 : 0.042);
    shake(wave === 2 ? 0.42 : 0.26, wave === 2 ? 0.28 : 0.16);
    zoomPunch(wave === 2 ? -0.12 : -0.06);
    if (wave === 2) screenFlash('crit', 0.62, 2.4);

    let hitCount = 0;
    for (const m of g.ents.slice()) {
        if (m.kind !== 'm' || m.hp <= 0) continue;
        if (hypot(m.x - u.cx, m.z - u.cz) > u.meta.radius + 0.6) continue;
        hitCount++;
        if (u.cls === 'dr') {
            addLightningArc(u.cx, g.getHeightAt(u.cx, u.cz) + 1.8, u.cz, m.x, m.mesh.position.y + 0.9, m.z, 0x8ef4ff);
            m.st.slow = max(m.st.slow || 0, 6);
            if (wave === 2) m.st.stun = max(m.st.stun || 0, 2.5);
        } else if (u.cls === 'kn' && wave === 2) {
            m.st.stun = max(m.st.stun || 0, 3.0);
        } else if (u.cls === 'so') {
            m.st.burn = max(m.st.burn || 0, 6);
        }
        if (u.animeId === 'luffy' && wave === 2) {
            m.st.stun = max(m.st.stun || 0, 3.0);
        } else if (u.animeId === 'naruto') {
            m.st.slow = max(m.st.slow || 0, 5.0);
            if (wave === 2) m.st.stun = max(m.st.stun || 0, 2.0);
        } else if (u.animeId === 'goku') {
            m.st.slow = max(m.st.slow || 0, 5.0);
            if (wave === 2) m.st.stun = max(m.st.stun || 0, 3.2);
        } else if (u.animeId === 'zoro') {
            m.st.burn = max(m.st.burn || 0, 5.0);
            if (wave === 2) m.st.stun = max(m.st.stun || 0, 2.8);
        } else if (u.animeId === 'sasuke') {
            m.st.shred = max(m.st.shred || 0, 6.0);
            if (wave === 2) m.st.stun = max(m.st.stun || 0, 3.0);
        } else if (u.animeId === 'jotaro') {
            m.st.stun = max(m.st.stun || 0, 3.5);
        }
        dealFn(p, m, waveDmg, {
            heavy: true,
            proc: wave < 2, // Final wave triggers full crit & relic procs!
            tag: wave === 2 ? u.meta.icon : undefined,
            col: u.meta.hex,
        });
        const ultElem = u.meta.elem || (u.cls === 'so' ? 'pyro' : u.cls === 'dr' ? 'cryo' : 'electro');
        if (m.hp > 0) applyElement(p, m, ultElem, waveDmg);
    }
    if (hitCount > 0) registerHit('heavy');
}

export function updateUltimate(dt) {
    if (cutinTimer > 0) {
        cutinTimer -= dt;
        if (cutinTimer <= 0 && dom) dom.cutin.hidden = true;
    }

    if (!activeUlt) return;
    activeUlt.t += dt;
    while (activeUlt.waveIdx < activeUlt.waveTimes.length && activeUlt.t >= activeUlt.waveTimes[activeUlt.waveIdx]) {
        executeUltWave(activeUlt, activeUlt.waveIdx);
        activeUlt.waveIdx++;
    }
    if (activeUlt.t >= activeUlt.dur) {
        activeUlt = null;
    }
}

/**
 * Render towering multi-wave anime Ultimate VFX inside Brush (0 extra draw calls).
 */
export function renderUltimateFX(brush, t) {
    if (!activeUlt) return;
    const u = activeUlt;
    if (u.animeId && renderAnimeUltimateFX(brush, u, t)) return;
    const prog = min(1, u.t / u.dur);
    const fade = 1 - prog;
    const bell = sin(PI * prog);
    const { cx, cz, cls, meta } = u;
    const y0 = g.getHeightAt(cx, cz);
    const r = meta.radius;

    // Outer magic ritual ring & expanding sky pillar
    brush.arc(cx, cz, 0.1, r * (0.45 + 0.55 * min(1, prog * 2.2)), 0.09 * fade + 0.02, meta.col, fade * 0.92, t * 2.2, TAU, 0, 40, false, true);
    brush.arc(cx, cz, 0.14, r * 0.78, 0.04 * fade, meta.core, fade * 0.85, -t * 3.1, TAU, 0, 32, false, true);
    brush.pillar(cx, cz, r * 0.36 * (0.5 + 0.5 * fade), 7.5 * bell, meta.col, meta.core, fade * 0.78, t * 4.5);

    if (cls === 'kn') {
        // Giant crossed golden solar sword slashes + falling light blades
        for (let i = 0; i < 4; i++) {
            const ang = t * 5.2 + i * PI * 0.5;
            brush.slash(cx, cz, 0.85 + i * 0.28, r * 0.88, 0.42 * fade, meta.col, meta.core, fade * 0.95, ang, PI * 1.15, 0.7, (i % 2 ? 0.52 : -0.52), 24);
        }
        for (let i = 0; i < 6; i++) {
            const a = i * TAU / 6 + prog * 1.2;
            const bx = cx + cos(a) * r * 0.62, bz = cz + sin(a) * r * 0.62;
            brush.pillar(bx, bz, 0.22 * fade, 4.8 * bell, meta.col, meta.core, fade * 0.7, t * 3 + i);
        }
    } else if (cls === 'pa') {
        // Spiral wind storm + piercing emerald celestial arrow rain
        brush.ring(cx, y0 + 0.6 + prog * 2.2, cz, r * (0.3 + 0.75 * prog), 0.14 * fade, meta.col, fade * 0.9, 0.32, -0.22, 32, true);
        for (let i = 0; i < 16; i++) {
            const k = (prog * 2.6 + i * 0.19) % 1;
            const a = i * 2.4;
            const dist = r * (0.18 + 0.76 * ((i * 37 % 100) / 100));
            const ax = cx + cos(a) * dist, az = cz + sin(a) * dist;
            const ay = g.getHeightAt(ax, az) + (1 - k) * 5.2;
            brush.line(ax, ay, az, ax + 0.28, ay + 1.45, az + 0.14, 0.055, meta.col, (1 - k) * fade, 0.1, true);
            brush.line(ax, ay, az, ax + 0.14, ay + 0.72, az + 0.07, 0.024, meta.core, (1 - k) * fade, 0.2, true);
            if (k > 0.84) brush.star(ax, g.getHeightAt(ax, az) + 0.18, az, 0.45 * fade, meta.col, fade);
        }
    } else if (cls === 'so') {
        // Volcanic meteor impacts + triple blazing shockwaves
        brush.ring(cx, y0 + 0.35, cz, 0.5 + r * 1.15 * prog, 0.22 * fade, meta.col, fade, 0, 0, 36, true);
        brush.ring(cx, y0 + 1.1, cz, 0.4 + r * 0.95 * prog, 0.14 * fade, meta.core, fade * 0.9, 0.55, -0.4, 28, true);
        for (let i = 0; i < 5; i++) {
            const a = i * TAU / 5 + u.seed;
            const mx = cx + cos(a) * r * 0.58, mz = cz + sin(a) * r * 0.58;
            const fall = max(0, 1 - (prog * 1.8 - i * 0.12));
            const my = g.getHeightAt(mx, mz) + 0.35 + fall * 5.8;
            if (fall > 0.05) {
                brush.glow(mx, my, mz, 0.85, meta.col, 0.85 * fade);
                brush.line(mx, my, mz, mx + 0.75, my + 2.2, mz - 0.4, 0.18, meta.col, 0.8 * fade, 0.1, true);
            } else {
                brush.pillar(mx, mz, 0.48 * fade, 4.5 * fade, meta.col, meta.core, fade * 0.78, t * 5 + i);
            }
        }
    } else {
        // Absolute Zero crystal forest + blizzard rings + frost lightning
        brush.ring(cx, y0 + 0.25, cz, 0.4 + r * 1.1 * prog, 0.18 * fade, meta.col, fade, 0, 0, 36, true);
        for (let i = 0; i < 10; i++) {
            const a = i * TAU / 10 + prog * 0.4;
            const dist = r * (i % 2 ? 0.82 : 0.48);
            const ix = cx + cos(a) * dist, iz = cz + sin(a) * dist;
            const iy = g.getHeightAt(ix, iz);
            brush.spike(ix, iy + 0.1, iz, 0.28 * bell, (1.4 + (i % 2) * 0.9) * bell, cos(a) * 0.35, sin(a) * 0.35, 0x3b8ef2, meta.core, min(1, fade * 2));
            if (i % 2 === 0) brush.bolt(cx, y0 + 1.4, cz, ix, iy + 0.9, iz, 0.026, meta.col, fade * 0.85, 5, 0.2, u.seed + i * 11);
        }
    }

    if (prog < 0.7) {
        brush.speedLines(cx, y0 + 1.2, cz, 0.6 + prog * 1.2, r * 1.15, 16, meta.col, fade * 1.1, u.seed);
    }
}
