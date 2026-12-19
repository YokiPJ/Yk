/**
 * Combat Juice Core — Anime Impact Feel (Mobile-Optimized, 0 per-frame allocations)
 * - Hitstop (micro freeze-frames on crits, finishers, heavy skills & kills)
 * - Witch-Time Slow-Mo (Perfect Dodge time dilation + cyan edge flash)
 * - Trauma Camera Shake & Micro Zoom Punch
 * - Collision-Safe Knockback & Scale-Preserving Squash & Stretch
 * - Lightweight GPU Screen-Edge Flash Overlay
 */
import { gameState as g } from '../core/gameState.js';

const { sin, cos, max, min, abs, exp } = Math;

const state = {
    stopLeft: 0,
    slowLeft: 0,
    slowTotal: 0.5,
    slowScale: 1,
    shakeLeft: 0,
    shakeDur: 0.15,
    shakeMag: 0,
    shakePhase: 0,
    zoomKick: 0,
    zoomVel: 0,
    flashEl: null,
    flashAlpha: 0,
    flashFade: 3.5,
    flashKind: '',
};

const activeBodies = new Set();

function ensureFlashEl() {
    if (state.flashEl) return state.flashEl;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;
    let el = document.getElementById('fxFlash');
    if (!el) {
        el = document.createElement('div');
        el.id = 'fxFlash';
        ov.appendChild(el);
    }
    state.flashEl = el;
    return el;
}

/**
 * Trigger a crisp anime freeze-frame (hitstop).
 */
export function hitstop(duration = 0.045) {
    if (g.reduce) return;
    state.stopLeft = max(state.stopLeft, min(0.11, duration));
}

/**
 * Trigger smooth anime time dilation (e.g. Perfect Dodge Witch-Time).
 */
export function slowMo(scale = 0.28, duration = 0.52) {
    if (g.reduce) return;
    state.slowScale = max(0.15, min(1, scale));
    state.slowTotal = max(0.1, duration);
    state.slowLeft = max(state.slowLeft, duration);
}

/**
 * Trigger directional trauma camera shake.
 */
export function shake(intensity = 0.18, duration = 0.16) {
    if (g.reduce) return;
    state.shakeMag = max(state.shakeMag, min(0.55, intensity));
    state.shakeDur = max(state.shakeDur, duration);
    state.shakeLeft = max(state.shakeLeft, duration);
}

/**
 * Trigger a snappy temporary camera zoom kick (negative = punch in, positive = pull out).
 */
export function zoomPunch(amount = -0.08) {
    if (g.reduce) return;
    state.zoomKick = max(-0.22, min(0.16, state.zoomKick + amount));
    state.zoomVel = 0;
}

/**
 * Trigger a lightweight screen-edge anime vignette flash ('dodge' | 'crit' | 'hurt' | 'level').
 */
export function screenFlash(kind = 'crit', alpha = 0.65, fadeSpeed = 3.2) {
    if (g.reduce) return;
    const el = ensureFlashEl();
    if (!el) return;
    if (state.flashKind !== kind) {
        el.className = 'fx-' + kind;
        state.flashKind = kind;
    }
    state.flashAlpha = max(state.flashAlpha, min(1, alpha));
    state.flashFade = fadeSpeed;
    el.style.opacity = state.flashAlpha.toFixed(3);
}

/**
 * Apply collision-safe knockback impulse to an entity away from `from`.
 */
export function knockback(entity, from, distance = 0.38) {
    if (!entity || !from || entity.kind !== 'm' || g.reduce) return;
    const dx = entity.x - from.x;
    const dz = entity.z - from.z;
    const len = Math.hypot(dx, dz) || 1;
    const resisted = entity.zd?.boss ? 0.42 : entity.k === 'troll' ? 0.55 : entity.k === 'orc' ? 0.7 : 1;
    const dist = distance * resisted;
    entity._kb = {
        vx: (dx / len) * (dist / 0.13),
        vz: (dz / len) * (dist / 0.13),
        left: 0.13,
    };
    activeBodies.add(entity);
}

/**
 * Launch an enemy into the air (Anime Juggle physics!) with optional pushback.
 */
export function launchAir(entity, vy = 6.2, backDist = 0.55, from = null) {
    if (!entity || entity.kind !== 'm' || g.reduce) return;
    const resist = entity.zd?.boss ? 0.48 : entity.k === 'troll' ? 0.68 : entity.k === 'orc' ? 0.78 : 1.0;
    const impulse = vy * resist;
    if (impulse < 2.2) return;
    if (!entity._air) entity._air = { y: 0.02, vy: impulse };
    else entity._air.vy = max(entity._air.vy, impulse);
    if (from && backDist > 0) knockback(entity, from, backDist);
    activeBodies.add(entity);
}

/**
 * Keep an already airborne enemy suspended briefly when juggled mid-air!
 */
export function juggleLift(entity, vy = 4.2) {
    if (!entity || !entity._air || entity._air.y <= 0.08 || g.reduce) return false;
    const resist = entity.zd?.boss ? 0.55 : 1.0;
    entity._air.vy = max(entity._air.vy, vy * resist);
    activeBodies.add(entity);
    return true;
}

export function isAirborne(entity) {
    return Boolean(entity?._air && entity._air.y > 0.14);
}

/**
 * Apply a snappy squash-and-stretch hit deform (preserves boss / mob base scale).
 */
export function squash(entity, amount = 0.22) {
    if (!entity || !entity.mesh || g.reduce) return;
    if (entity._baseScale == null) entity._baseScale = entity.mesh.scale.x || 1;
    entity._sq = {
        amt: min(0.36, max(entity._sq?.amt || 0, amount)),
        t: 0,
        dur: 0.22,
    };
    activeBodies.add(entity);
}

/**
 * Advance juice timers with real (unscaled) dt and return effective simulation dt.
 */
export function stepJuice(rawDt) {
    // 1. Update screen flash (always ticks smoothly even during hitstop)
    if (state.flashAlpha > 0 && state.flashEl) {
        state.flashAlpha = max(0, state.flashAlpha - rawDt * state.flashFade);
        state.flashEl.style.opacity = state.flashAlpha > 0.004 ? state.flashAlpha.toFixed(3) : '0';
    }

    // 2. Update camera shake
    if (state.shakeLeft > 0) {
        state.shakeLeft = max(0, state.shakeLeft - rawDt);
        state.shakePhase += rawDt * 68;
        if (state.shakeLeft === 0) state.shakeMag = 0;
    }

    // 3. Spring back zoom punch
    if (abs(state.zoomKick) > 0.0005 || abs(state.zoomVel) > 0.0005) {
        const k = 140, damp = 18;
        const acc = -k * state.zoomKick - damp * state.zoomVel;
        state.zoomVel += acc * rawDt;
        state.zoomKick += state.zoomVel * rawDt;
        if (abs(state.zoomKick) < 0.0008 && abs(state.zoomVel) < 0.002) {
            state.zoomKick = 0;
            state.zoomVel = 0;
        }
    }

    // 4. Hitstop freeze check (freezes gameplay sim dt, camera shake stays responsive)
    if (state.stopLeft > 0) {
        state.stopLeft = max(0, state.stopLeft - rawDt);
        return 0;
    }

    // 5. Time dilation (Perfect Dodge slow-mo with smooth recovery ramp)
    let timeScale = 1;
    if (state.slowLeft > 0) {
        state.slowLeft = max(0, state.slowLeft - rawDt);
        const progress = 1 - state.slowLeft / state.slowTotal;
        // Hold crisp slow-mo for first 62%, then ease smoothly back to 1.0
        const ramp = progress < 0.62 ? 0 : (progress - 0.62) / 0.38;
        timeScale = state.slowScale + (1 - state.slowScale) * (ramp * ramp);
    }

    return rawDt * timeScale;
}

/**
 * Update knockback sliding and squash-and-stretch springs on affected entities.
 */
export function updateJuiceBodies(dt) {
    if (!activeBodies.size || dt <= 0) return;
    const W = g.W;
    for (const e of activeBodies) {
        const deadOrGone = !e.mesh || !g.ents.includes(e);
        if (deadOrGone) {
            e._kb = null;
            e._sq = null;
            e._air = null;
            activeBodies.delete(e);
            continue;
        }

        // Knockback slide with strict tile collision check
        if (e._kb) {
            const kb = e._kb;
            const step = min(dt, kb.left);
            kb.left -= step;
            const decay = kb.left / 0.13;
            const nx = e.x + kb.vx * step * (0.4 + 0.6 * decay);
            const nz = e.z + kb.vz * step * (0.4 + 0.6 * decay);
            const cx = Math.round(nx), cz = Math.round(nz);
            if (cx >= 1 && cz >= 1 && cx < W - 1 && cz < W - 1 && !g.B[cx]?.[cz]) {
                e.x = nx;
                e.z = nz;
                e.tx = cx;
                e.tz = cz;
                e.mesh.position.set(e.x, g.getHeightAt(e.x, e.z) + (e._air?.y || 0), e.z);
            } else {
                kb.left = 0;
            }
            if (kb.left <= 0) e._kb = null;
        }

        // Airborne launch & juggle gravity
        if (e._air) {
            const air = e._air;
            air.vy -= 18.5 * dt;
            air.y += air.vy * dt;
            if (air.y <= 0) {
                air.y = 0;
                e._air = null;
                e.mesh.position.set(e.x, g.getHeightAt(e.x, e.z), e.z);
                squash(e, 0.24);
            } else {
                e.mesh.position.set(e.x, g.getHeightAt(e.x, e.z) + air.y, e.z);
            }
        }

        // Squash & stretch elastic spring
        if (e._sq) {
            const sq = e._sq;
            sq.t += dt;
            const base = e._baseScale || 1;
            if (sq.t >= sq.dur) {
                e.mesh.scale.set(base, base, base);
                e._sq = null;
            } else {
                const u = sq.t / sq.dur;
                // Compress on impact, overshoot stretch slightly, settle cleanly
                const wave = -sin(u * Math.PI * 1.65) * exp(-u * 3.8) * sq.amt;
                const sy = base * (1 + wave);
                const sxz = base * (1 - wave * 0.58);
                e.mesh.scale.set(sxz, sy, sxz);
            }
        }

        if (!e._kb && !e._sq && !e._air) activeBodies.delete(e);
    }
}

/**
 * Current camera zoom multiplier delta from zoomPunch.
 */
export function getZoomKick() {
    return g.reduce ? 0 : state.zoomKick;
}

/**
 * Apply decaying camera shake offset after updateCamera() sets camera.position.
 */
export function applyCameraShake(camera) {
    if (g.reduce || state.shakeLeft <= 0 || !camera) return;
    const t = state.shakeLeft / max(0.01, state.shakeDur);
    const amp = state.shakeMag * t * t;
    const p = state.shakePhase;
    camera.position.x += sin(p * 1.13) * amp;
    camera.position.y += cos(p * 1.71) * amp * 0.65;
    camera.position.z += sin(p * 0.89 + 1.4) * amp;
}
