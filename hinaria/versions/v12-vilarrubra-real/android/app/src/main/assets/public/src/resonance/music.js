/**
 * Pack 4 — Dynamic Adaptive Anime RPG Soundtrack
 * Seamless crossfading between Village, Explore, Combat, and Guardian Boss themes.
 * Uses Web Audio API looping buffers routed through the game's master bus (auto-mutes on M / tab hide).
 */
import { gameState as g } from '../core/gameState.js';
import { getAudioGraph } from './audio.js';

const TRACKS = ['village', 'explore', 'combat', 'boss'];
const buffers = new Map();
const loading = new Set();
const voices = new Map(); // track -> { src, gain }

let musicBus = null;
let boundCtx = null;
let currentTrack = null;
let pendingTrack = null;
let musicVol = 42; // 0..100
let duckUntil = 0;
let stateTimer = 0;

function readSavedVol() {
    try {
        const v = JSON.parse(localStorage.getItem('hinaria.v12.music'));
        if (Number.isFinite(v)) return Math.min(100, Math.max(0, v));
    } catch {}
    return 42;
}

function ensureMusicBus() {
    const graph = getAudioGraph();
    if (!graph.ctx || !graph.master) return null;
    if (boundCtx !== graph.ctx) {
        boundCtx = graph.ctx;
        musicBus = boundCtx.createGain();
        musicBus.gain.value = (musicVol / 100) * 0.42;
        musicBus.connect(graph.master);
        // Reset voices if context recreated
        voices.clear();
        currentTrack = null;
    }
    return { ctx: boundCtx, bus: musicBus };
}

function loadTrack(name) {
    const gph = ensureMusicBus();
    if (!gph || buffers.has(name) || loading.has(name)) return;
    if (typeof fetch !== 'function' || typeof gph.ctx.decodeAudioData !== 'function') return;
    loading.add(name);
    fetch('./assets/music/' + name + '.ogg')
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .then(ab => (ab && boundCtx ? boundCtx.decodeAudioData(ab) : null))
        .then(buf => {
            loading.delete(name);
            if (!buf) return;
            buffers.set(name, buf);
            if (pendingTrack === name || (!currentTrack && name === desiredState())) {
                switchTo(name, 1.0);
            }
        })
        .catch(() => { loading.delete(name); });
}

function startVoice(name) {
    const gph = ensureMusicBus();
    const buf = buffers.get(name);
    if (!gph || !buf) return null;
    if (voices.has(name)) return voices.get(name);

    const src = gph.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = gph.ctx.createGain();
    gain.gain.value = 0.0001;
    src.connect(gain).connect(gph.bus);
    src.start(gph.ctx.currentTime + 0.02);
    const v = { src, gain, stopTimer: null };
    voices.set(name, v);
    return v;
}

function switchTo(name, fadeSec = 1.4) {
    const gph = ensureMusicBus();
    if (!gph) {
        pendingTrack = name;
        return;
    }
    if (!buffers.has(name)) {
        pendingTrack = name;
        loadTrack(name);
        return;
    }
    if (currentTrack === name && voices.has(name)) return;

    const now = gph.ctx.currentTime;
    const prev = currentTrack;
    currentTrack = name;
    pendingTrack = null;

    // Fade in target track
    const nextVoice = startVoice(name);
    if (nextVoice) {
        if (nextVoice.stopTimer) {
            clearTimeout(nextVoice.stopTimer);
            nextVoice.stopTimer = null;
        }
        nextVoice.gain.gain.cancelScheduledValues(now);
        nextVoice.gain.gain.setTargetAtTime(1.0, now, Math.max(0.15, fadeSec * 0.35));
    }

    // Fade out previous track & clean up after tail
    for (const [k, v] of voices) {
        if (k === name) continue;
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setTargetAtTime(0.0001, now, Math.max(0.12, fadeSec * 0.28));
        if (!v.stopTimer) {
            v.stopTimer = setTimeout(() => {
                if (currentTrack !== k && voices.get(k) === v) {
                    try { v.src.stop(); v.src.disconnect(); v.gain.disconnect(); } catch {}
                    voices.delete(k);
                }
            }, Math.round(fadeSec * 1500) + 400);
        }
    }

    // Preload likely next tracks lazily in background
    if (name === 'village') loadTrack('explore');
    else if (name === 'explore') { loadTrack('combat'); loadTrack('boss'); }
    else if (name === 'combat') loadTrack('boss');
    else if (prev === 'boss') loadTrack('explore');
}

function desiredState() {
    if (!g.P || !g.started) return 'village';
    if (g.towerActive) {
        const hasBoss = g.ents.some(e => e.kind === 'm' && e.tower && e.zd?.boss && e.hp > 0);
        return hasBoss ? 'boss' : 'combat';
    }
    const zone = g.ZN[g.P.tx]?.[g.P.tz] ?? 0;
    const inTown = zone === 0;
    if (inTown) return 'village';

    // Boss theme if boss is targeted or within 16 tiles
    for (const e of g.ents) {
        if (e.kind === 'm' && e.zd?.boss && e.hp > 0) {
            if (g.tgt === e || Math.hypot(e.x - g.P.x, e.z - g.P.z) < 16.5) {
                return 'boss';
            }
        }
    }

    // Combat theme if engaged, targeted, threatened, or fought within 6.5s
    const recentFight = g.t - (g.P.lastFight ?? -20) < 6.5;
    const threatened = g.ents.some(e => e.kind === 'm' && (e.wind || (e.aggro > g.t && Math.hypot(e.x - g.P.x, e.z - g.P.z) < 11)));
    if (g.tgt || recentFight || threatened) return 'combat';

    return 'explore';
}

/**
 * Briefly duck the soundtrack volume during cinematic Ultimates / Level Ups.
 */
export function duckMusic(duration = 1.4) {
    duckUntil = Math.max(duckUntil, (g.t || 0) + duration);
}

/**
 * Initialize music volume control inside the existing Sound & FX mixer (no breaking prefs changes).
 */
export function initMusic() {
    musicVol = readSavedVol();
    if (typeof document === 'undefined') return;
    const grid = document.getElementById('mixGrid');
    if (grid && !document.getElementById('mix-music')) {
        const label = document.createElement('label');
        label.innerHTML = `Música<input type="range" min="0" max="100" id="mix-music" value="${musicVol}"><output>${musicVol}%</output>`;
        grid.appendChild(label);
        const inp = label.querySelector('input');
        const out = label.querySelector('output');
        inp.oninput = () => {
            musicVol = Number(inp.value);
            out.textContent = musicVol + '%';
            try { localStorage.setItem('hinaria.v12.music', JSON.stringify(musicVol)); } catch {}
            applyMusicGain();
        };
    }
    const unlock = () => {
        if (!g.sound) return;
        const gph = ensureMusicBus();
        if (gph) {
            const want = desiredState();
            if (!currentTrack) switchTo(want, 0.9);
        }
    };
    for (const ev of ['pointerdown', 'keydown', 'click']) {
        addEventListener(ev, unlock, { capture: true, passive: true });
    }
}

function applyMusicGain() {
    if (!musicBus || !boundCtx) return;
    const silent = !g.sound || (typeof document !== 'undefined' && document.hidden);
    const ducked = (g.t || 0) < duckUntil ? 0.42 : 1.0;
    const target = silent ? 0 : (musicVol / 100) * 0.42 * ducked;
    musicBus.gain.setTargetAtTime(target, boundCtx.currentTime, 0.14);
}

/**
 * Per-frame adaptive soundtrack update (checked ~3x/sec, zero allocations).
 */
export function updateMusic(dt) {
    stateTimer -= dt;
    if (stateTimer > 0) return;
    stateTimer = 0.32;

    if (!g.sound) return;
    const gph = ensureMusicBus();
    if (!gph) return;

    applyMusicGain();
    const want = desiredState();
    if (want !== currentTrack && want !== pendingTrack) {
        const fast = want === 'boss' || want === 'combat';
        switchTo(want, fast ? 0.95 : 1.65);
    }
}
