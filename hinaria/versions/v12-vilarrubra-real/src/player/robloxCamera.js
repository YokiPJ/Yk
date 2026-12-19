/**
 * Pack 8 — Roblox-Style 3rd/1st Person Orbit Camera + Shift-Lock + Poppercam
 * - Full 360° Yaw + Vertical Pitch orbit (PC mouse drag / pointer-lock & Mobile 1-finger touch drag)
 * - Smooth zoom from First-Person (0.15) to Wide 3rd-Person (15.5) via Mouse Wheel, Pinch, or Keys I / O
 * - Authentic Shift-Lock (Shift key or HUD toggle): over-the-right-shoulder offset, center crosshair,
 *   hero always faces camera aim, Pointer Lock on desktop, one-tap toggle on Mobile
 * - Smart Poppercam anti-clipping against terrain & walls + Classic/Roblox camera mode switch
 */
import * as THREE from 'three';
import { CONFIG } from '../core/config.js';
import { gameState as g } from '../core/gameState.js';
import { getZoomKick } from '../combat/juice.js';
import { cue } from '../resonance/audio.js';
import { engage } from '../combat/encounter.js';

const { sin, cos, max, min, abs, hypot, PI } = Math;
const STORAGE_KEY = 'hinaria.v12.camera';

const MIN_DIST = 0.15;
const MAX_DIST = 15.5;
const FIRST_PERSON_THRESHOLD = 1.15;
const MIN_PITCH = -0.34;
const MAX_PITCH = 1.24;

let mode = 'roblox'; // 'roblox' | 'classic'
let shiftLock = false;
let targetDist = 5.4;
let curDist = 5.4;
let smoothDist = 5.4;
let targetPitch = 0.34;
let curPitch = 0.34;
let shoulderLerp = 0;
let curFov = 56;
let dom = null;

function loadPrefs() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!raw) return;
        if (raw.mode === 'roblox' || raw.mode === 'classic') mode = raw.mode;
        if (Number.isFinite(raw.dist)) {
            targetDist = curDist = smoothDist = max(MIN_DIST, min(MAX_DIST, raw.dist));
        }
        if (Number.isFinite(raw.pitch)) {
            targetPitch = curPitch = max(MIN_PITCH, min(MAX_PITCH, raw.pitch));
        }
    } catch {}
}

function savePrefs() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            mode,
            dist: Number(targetDist.toFixed(2)),
            pitch: Number(targetPitch.toFixed(3)),
        }));
    } catch {}
}

export function getCameraMode() { return mode; }
export function isShiftLocked() { return mode === 'roblox' && (shiftLock || smoothDist < FIRST_PERSON_THRESHOLD); }

function ensureDOM() {
    if (dom) return dom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    // 1. Compact Camera Mode + Shift-Lock Bar (right side below Forge button)
    const bar = document.createElement('div');
    bar.id = 'camBar';
    bar.innerHTML = `
        <button id="camModeBtn" type="button" title="Alternar Câmera Roblox / Clássica (P)">
            <span>📷</span><b id="camModeTxt">Roblox</b>
        </button>
        <button id="shiftLockBtn" type="button" title="Ativar/Desativar Shift-Lock (Shift)">
            <span>🔒</span><b>Shift</b>
        </button>
    `;
    bar.querySelector('#camModeBtn').onclick = (e) => {
        e.stopPropagation();
        toggleCameraMode();
    };
    bar.querySelector('#shiftLockBtn').onclick = (e) => {
        e.stopPropagation();
        toggleShiftLock();
    };
    ov.appendChild(bar);

    // 2. Crisp Roblox-Style Center Shift-Lock Crosshair
    const cross = document.createElement('div');
    cross.id = 'rbxCrosshair';
    cross.hidden = true;
    cross.innerHTML = `<i></i>`;
    ov.appendChild(cross);

    dom = {
        bar,
        modeBtn: bar.querySelector('#camModeBtn'),
        modeTxt: bar.querySelector('#camModeTxt'),
        slBtn: bar.querySelector('#shiftLockBtn'),
        cross,
    };
    syncCamUI();
    return dom;
}

function syncCamUI() {
    const d = ensureDOM();
    if (!d) return;
    const isRbx = mode === 'roblox';
    d.modeTxt.textContent = isRbx ? 'Roblox' : 'Clássica';
    d.modeBtn.classList.toggle('on', isRbx);
    d.slBtn.hidden = !isRbx;
    d.slBtn.classList.toggle('on', shiftLock);
    const showReticle = isRbx && !g.ccOpen && !g.journalOpen && !g.optionsOpen && !g.forgeOpen && !g.towerDraftOpen && (shiftLock || smoothDist < FIRST_PERSON_THRESHOLD);
    d.cross.hidden = !showReticle;
    d.cross.classList.toggle('fp', smoothDist < FIRST_PERSON_THRESHOLD);
}

function tryPointerLock(enable) {
    if (typeof document === 'undefined' || !g.renderer?.domElement) return;
    const isTouch = navigator.maxTouchPoints > 0 && window.innerWidth <= 900;
    if (isTouch) return; // Mobile uses touch-drag Shift-Lock without browser pointer lock
    const cvs = g.renderer.domElement;
    try {
        if (enable) {
            if (document.pointerLockElement !== cvs && typeof cvs.requestPointerLock === 'function') {
                const res = cvs.requestPointerLock();
                if (res && typeof res.catch === 'function') res.catch(() => {});
            }
        } else if (document.pointerLockElement === cvs && typeof document.exitPointerLock === 'function') {
            document.exitPointerLock();
        }
    } catch {}
}

export function setShiftLock(next) {
    if (mode !== 'roblox') {
        shiftLock = false;
        tryPointerLock(false);
        syncCamUI();
        return;
    }
    shiftLock = Boolean(next);
    g.shiftLock = shiftLock;
    tryPointerLock(shiftLock);
    cue('click');
    const v = document.getElementById('verdict');
    if (v) {
        v.textContent = shiftLock ? '🔒 Shift-Lock ATIVADO · Personagem segue a câmera' : '🔓 Shift-Lock desativado';
        g.hintUntil = g.t + 1.4;
    }
    syncCamUI();
}

export function toggleShiftLock() {
    if (!g.started || g.ccOpen || g.optionsOpen || g.journalOpen || g.forgeOpen || g.towerDraftOpen) return;
    if (mode !== 'roblox') {
        mode = 'roblox';
        g.camMode = mode;
        savePrefs();
    }
    setShiftLock(!shiftLock);
}

export function toggleCameraMode() {
    mode = mode === 'roblox' ? 'classic' : 'roblox';
    g.camMode = mode;
    if (mode === 'classic') {
        shiftLock = false;
        g.shiftLock = false;
        tryPointerLock(false);
        if (g.P?.mesh) g.P.mesh.visible = true;
    }
    savePrefs();
    cue('click');
    const v = document.getElementById('verdict');
    if (v) {
        v.textContent = mode === 'roblox'
            ? '📷 Câmera Roblox ativa · Arraste 360° · Shift-Lock [Shift] · Zoom [Scroll / I / O]'
            : '📷 Câmera Clássica RPG ativa';
        g.hintUntil = g.t + 2.0;
    }
    syncCamUI();
}

export function adjustCameraZoom(deltaY) {
    if (mode !== 'roblox') {
        g.zoom = min(1.7, max(0.5, g.zoom + deltaY * 0.001));
        return;
    }
    const step = deltaY * 0.0075;
    targetDist = max(MIN_DIST, min(MAX_DIST, targetDist + step));
    if (targetDist < 0.85 && deltaY < 0) targetDist = MIN_DIST; // Snap cleanly into 1st-person like Roblox
    else if (curDist <= MIN_DIST + 0.05 && deltaY > 0) targetDist = max(targetDist, 1.85); // Snap cleanly out
    g.camDist = targetDist;
    savePrefs();
    syncCamUI();
}

export function stepZoom(dir) {
    adjustCameraZoom(dir * 160);
}

export function adjustPitch(delta) {
    if (mode !== 'roblox') return;
    targetPitch = max(MIN_PITCH, min(MAX_PITCH, targetPitch + delta));
    g.pitch = targetPitch;
}

export function adjustPinchDist(ratio) {
    if (mode !== 'roblox') {
        g.zoom = min(1.7, max(0.5, g.zoom * ratio));
        return;
    }
    targetDist = max(MIN_DIST, min(MAX_DIST, targetDist * ratio));
    g.camDist = targetDist;
    syncCamUI();
}

/**
 * When clicking while pointer-locked in Shift-Lock, pick the closest enemy near the center reticle.
 */
function pickCrosshairTarget() {
    if (!g.P || !g.camera) return null;
    let best = null, bestScore = 0.24;
    const v = new THREE.Vector3();
    for (const m of g.ents) {
        if (m.kind !== 'm' || m.hp <= 0) continue;
        const d = hypot(m.x - g.P.x, m.z - g.P.z);
        if (d > 14) continue;
        v.copy(m.mesh.position);
        v.y += (m.mesh.userData.r?.height || 1.8) * 0.55;
        v.project(g.camera);
        if (v.z < -1 || v.z > 1) continue;
        const screenDist = hypot(v.x, v.y);
        if (screenDist < bestScore) {
            bestScore = screenDist;
            best = m;
        }
    }
    if (best) engage(best);
    return best;
}

/**
 * Lightweight Roblox Poppercam raymarch against terrain height & solid building/wall tiles.
 */
function resolvePopperDistance(ax, ay, az, dx, dy, dz, desired) {
    if (desired <= MIN_DIST + 0.05) return MIN_DIST;
    const steps = Math.min(28, Math.max(4, Math.ceil(desired / 0.42)));
    let limit = desired;

    for (let i = 1; i <= steps; i++) {
        const d = (desired * i) / steps;
        const rx = ax + dx * d;
        const ry = ay + dy * d;
        const rz = az + dz * d;
        const tx = Math.round(rx), tz = Math.round(rz);
        if (tx < 0 || tz < 0 || tx >= g.W || tz >= g.W) {
            limit = max(MIN_DIST, d - 0.35);
            break;
        }
        const groundH = g.getHeightAt(rx, rz);
        // Prevent dipping beneath hills or water surface
        if (ry < groundH + 0.48) {
            limit = max(MIN_DIST, d - 0.28);
            break;
        }
        // Pop forward on tall solid obstacles (skip low ground clutter & player's own tile)
        if (d > 1.1 && g.B[tx]?.[tz] && g.G[tx]?.[tz] !== 3 && (tx !== g.P.tx || tz !== g.P.tz)) {
            if (ry < groundH + 2.35) {
                limit = max(MIN_DIST, d - 0.42);
                break;
            }
        }
    }
    return limit;
}

export function initRobloxCamera() {
    loadPrefs();
    g.camMode = mode;
    g.shiftLock = shiftLock;
    g.pitch = targetPitch;
    g.camDist = targetDist;

    g._toggleShiftLock = toggleShiftLock;
    g._toggleCamMode = toggleCameraMode;
    g._onCamWheel = adjustCameraZoom;
    g._onCamPitch = adjustPitch;
    g._onCamPinch = adjustPinchDist;
    g._zoomStep = stepZoom;
    g._isShiftLocked = isShiftLocked;
    g._pickCrosshairTarget = pickCrosshairTarget;

    if (typeof document !== 'undefined') {
        document.addEventListener('pointerlockchange', () => {
            const cvs = g.renderer?.domElement;
            if (shiftLock && document.pointerLockElement !== cvs) {
                // If user pressed Esc to release pointer lock on desktop, turn off Shift-Lock cleanly
                const isDesktop = !(navigator.maxTouchPoints > 0 && window.innerWidth <= 900);
                if (isDesktop) {
                    shiftLock = false;
                    g.shiftLock = false;
                    syncCamUI();
                }
            }
        });
    }

    ensureDOM();
    syncCamUI();
}

/**
 * Update camera transform every frame (replaces legacy fixed top-down camera when in Roblox mode).
 */
export function updateRobloxCamera(dt) {
    const P = g.P;
    const camera = g.camera;
    if (!P || !camera) return;

    // 1. Character Creator & Classic RPG Camera Mode (preserves original behavior 100%)
    if (g.ccOpen || mode === 'classic') {
        if (P.mesh && !P.mesh.visible) P.mesh.visible = true;
        if (abs(camera.fov - CONFIG.CAMERA_FOV) > 0.1) {
            camera.fov = CONFIG.CAMERA_FOV;
            camera.updateProjectionMatrix();
        }
        if (dom && !dom.cross.hidden) dom.cross.hidden = true;

        g.L.lerp(new THREE.Vector3(P.x, P.mesh.position.y, P.z), 1 - Math.pow(0.85, dt * 60));
        g.Z += ((g.ccOpen ? 1 : 0) - g.Z) * min(1, dt * 5);
        g.yaw += ((g.keys.e ? 1 : 0) - (g.keys.q ? 1 : 0)) * dt * 1.8;
        g.arrival = max(0, (g.arrival || 0) - dt);
        const panorama = g.reduce || g.ccOpen ? 0 : min(1, g.arrival / 1.6);
        const townView = g.ZN[P.tx]?.[P.tz] === 0 && !g.ccOpen;
        const target = townView ? 1 : 0;
        const grand = townView ? max(0, min(1, 1.4 - hypot(P.x - 34, P.z - 15) * 0.135)) : 0;
        g.palace = (g.palace || 0) + (grand - (g.palace || 0)) * min(1, dt * 2.4);
        g.wide = (g.wide ?? target) + (target - (g.wide ?? target)) * min(1, dt * 4);
        const effZoom = max(0.45, g.zoom + getZoomKick());
        const zm = 1 + (effZoom - 1) * (1 - g.Z) + panorama * max(0, 1.68 - effZoom) + g.wide * (1 - g.Z) * (0.73 + g.palace * 0.31) * effZoom;
        g.scene.fog.near = 15 + max(0, zm - 1) * 14;
        g.scene.fog.far = 32 + max(0, zm - 1) * 14;
        const hd = (8.5 - 4.9 * g.Z) * zm;
        camera.position.set(
            g.L.x + sin(g.yaw) * hd,
            g.L.y + (10.5 - 7.9 * g.Z) * zm,
            g.L.z + cos(g.yaw) * hd
        );
        camera.lookAt(g.L.x, g.L.y + 0.9 * g.Z + 2.1 * panorama + g.wide * (1 - g.Z) * (2.29 + g.palace * 2.22), g.L.z);

        if (g.ccOpen) {
            const panel = g.dom.cc.getBoundingClientRect();
            const w = innerWidth, h = innerHeight, side = panel.left > w * 0.36;
            const freeHeight = side ? h : max(120, panel.top);
            const fit = min(1.018, 1.132 * freeHeight / h);
            camera.zoom = !side && P.mesh.userData.r?.locks ? fit * 0.9 : fit;
            camera.setViewOffset(w, h, side ? (w - panel.left) / 2 : 0, (h - freeHeight) / 2, w, h);
            P.mesh.rotation.y = g.yaw + (g.previewTurn || 0) * PI / 2 + (g.reduce ? 0 : sin(performance.now() / 1400) * 0.21);
        } else if (camera.view?.enabled) {
            camera.zoom = 1;
            camera.clearViewOffset();
        }
        return;
    }

    // 2. ROBLOX 3RD/1ST-PERSON ORBIT CAMERA
    if (camera.view?.enabled) {
        camera.zoom = 1;
        camera.clearViewOffset();
    }
    g.Z = 0;
    g.arrival = max(0, (g.arrival || 0) - dt);

    // Smooth Q/E keyboard camera orbit (and ArrowLeft/Right if preferred? Keep Q/E matching controls)
    g.yaw += ((g.keys.e ? 1 : 0) - (g.keys.q ? 1 : 0)) * dt * 2.2;
    if (Number.isFinite(g.pitch)) targetPitch = max(MIN_PITCH, min(MAX_PITCH, g.pitch));

    // Smoothly track player position (tighter X/Z, buttery Y)
    const followK = 1 - Math.exp(-dt * 18);
    const followY = 1 - Math.exp(-dt * 11);
    g.L.x += (P.x - g.L.x) * followK;
    g.L.y += (P.mesh.position.y - g.L.y) * followY;
    g.L.z += (P.z - g.L.z) * followK;

    // Smooth FOV (wider immersive Roblox 58° FOV, slight zoom punch on crits/ultimates)
    const kick = getZoomKick();
    const wantFov = 58 + kick * 24;
    curFov += (wantFov - curFov) * min(1, dt * 12);
    if (abs(camera.fov - curFov) > 0.05) {
        camera.fov = curFov;
        camera.updateProjectionMatrix();
    }

    // Smooth zoom & pitch interpolation
    const zoomK = 1 - Math.exp(-dt * 14);
    curDist += (targetDist - curDist) * zoomK;
    curPitch += (targetPitch - curPitch) * min(1, dt * 22);

    // Over-the-right-shoulder offset in Shift-Lock (disappears smoothly in 1st-person)
    const wantShoulder = shiftLock && curDist >= FIRST_PERSON_THRESHOLD ? 0.56 : 0;
    shoulderLerp += (wantShoulder - shoulderLerp) * min(1, dt * 12);

    // Head-height anchor matched to proportional world scale
    const rigH = P.mesh.userData.r?.height || 1.3;
    const anchorY = g.L.y + min(1.38, rigH * 0.78);
    const sinY = sin(g.yaw), cosY = cos(g.yaw);
    const cosP = cos(curPitch), sinP = sin(curPitch);

    // Shoulder-shifted focus point
    const fx = g.L.x + cosY * shoulderLerp;
    const fy = anchorY;
    const fz = g.L.z - sinY * shoulderLerp;

    // Unit direction from focus to camera
    const dirX = sinY * cosP;
    const dirY = sinP;
    const dirZ = cosY * cosP;

    // Apply Poppercam anti-clip (fast snap-in on collision, smooth ease-out when clear)
    const effDist = max(MIN_DIST, curDist + kick * 3.5);
    const allowed = resolvePopperDistance(fx, fy, fz, dirX, dirY, dirZ, effDist);
    if (allowed < smoothDist) smoothDist += (allowed - smoothDist) * min(1, dt * 28);
    else smoothDist += (allowed - smoothDist) * min(1, dt * 10);

    // Compute final camera position & guarantee safe clearance above terrain
    let camX = fx + dirX * smoothDist;
    let camY = fy + dirY * smoothDist;
    let camZ = fz + dirZ * smoothDist;
    const floorAtCam = g.getHeightAt(camX, camZ) + 0.42;
    if (camY < floorAtCam && smoothDist > FIRST_PERSON_THRESHOLD) camY = floorAtCam;

    camera.position.set(camX, camY, camZ);

    // First-Person Look-Forward vs 3rd-Person Look-At Focus
    const isFP = smoothDist < FIRST_PERSON_THRESHOLD;
    if (isFP) {
        camera.lookAt(fx - dirX * 10, fy - dirY * 10, fz - dirZ * 10);
    } else {
        camera.lookAt(fx, fy, fz);
    }

    // Hide hero mesh in 1st-Person mode so hair/head never obstructs view (exact Roblox behavior!)
    if (P.mesh) P.mesh.visible = !isFP;

    // Shift-Lock / 1st-Person: Hero smoothly faces forward along camera look direction!
    if ((shiftLock || isFP) && !P.dash && !(g.tgt && (P.at > 0 || P.strike))) {
        const aimYaw = g.yaw + PI;
        let da = aimYaw - P.mesh.rotation.y;
        da = Math.atan2(sin(da), cos(da));
        P.mesh.rotation.y += da * min(1, dt * 22);
    }

    // Push fog back in Roblox horizon camera so Vilarrubra & sea look epic!
    g.scene.fog.near = 24 + smoothDist * 0.9;
    g.scene.fog.far = 56 + smoothDist * 1.8;

    // Keep reticle visibility synced with 1st-person zoom transitions
    if (dom) {
        const showReticle = !g.journalOpen && !g.optionsOpen && !g.forgeOpen && !g.towerDraftOpen && (shiftLock || isFP);
        if (dom.cross.hidden === showReticle) dom.cross.hidden = !showReticle;
        dom.cross.classList.toggle('fp', isFP);
    }
}
