import {gates,realms} from '../world/realms.js';
import {play} from '../resonance/effects.js';
import {getDisplayedGold,getDisplayedXp,triggerGachaChest} from '../combat/dopamine.js';
import {getHeroPowers} from '../combat/animePowers.js';
import {grantXp} from '../combat/combat.js';
import {xpToNext} from '../combat/seaProgression.js';
import {onChronicleDiscover} from '../quest/chronicles.js';
/**
 * UI System - HUD, Minimap, Chat, Character Creator, Floating Text, Toasts
 */

import { Q, questMarkers } from '../quest/quests.js';
import * as THREE from 'three';
import { CONFIG, GAME_IDENTITY, KEYS, DIRECTIONS_8 } from '../core/config.js';
import { gameState } from '../core/gameState.js';
import { CLASSES, SKINS, ARMORS, POWERS, setClass, updateSkillUI, showFloatingText, buildCharacterCreatorUI } from '../player/player.js';

const ZNM = CONFIG.ZONE_NAMES;
const ATG = CONFIG.ATMOSPHERE_COLORS.map(c => new THREE.Color(c));
const ATc = new THREE.Color(CONFIG.COLORS.FOG_DEFAULT);

// Minimap
let mmBig = false, mmOff = false, mmT = 1, lc = -1, lz = -1, zc = -1, exT = 0;
let mmB, fogC, mmc, mmx, mmw;

/**
 * Initialize UI
 */
export function initUI() {
    cacheDOM();
    buildMinimap();
    buildFogOfWar();
    setupMinimapInteraction();
    resizeMinimap();
    setupResponsive();
    setChat(0);
    updateHUD();
    buildCharacterCreatorUI();
    
    // Ensure character creator is visible initially
    if (gameState.ccOpen) {
        document.getElementById('ccw').style.display = 'flex';
    }
    
    chipsUI();
}

function cacheDOM() {
    gameState.dom = {
        hud: document.getElementById('hud'),
        con: document.getElementById('con'),
        log: document.getElementById('log'),
        say: document.getElementById('say'),
        chatb: document.getElementById('chatb'),
        toast: document.getElementById('toast'),
        joy: document.getElementById('joy'),
        knob: document.getElementById('knob'),
        mmw: document.getElementById('mmw'),
        mmc: document.getElementById('mm'),
        mmx: document.getElementById('mmx'),
        hot: document.getElementById('hot'),
        chips: document.getElementById('chips'),
        ccw: document.getElementById('ccw'),
        cc: document.getElementById('cc'),
        cls: document.getElementById('cls'),
        skn: document.getElementById('skn'),
        cover: document.getElementById('cover'),
        play: document.getElementById('play'),
        cv: document.getElementById('cv'),
    };
    mmc = gameState.dom.mmc;
    mmx = mmc.getContext('2d');
    mmw = gameState.dom.mmw;
}

/**
 * Say - add message to chat log
 */
export function say(html, cls) {
    if (!gameState.dom || !gameState.dom.log) return;
    const p = document.createElement('p');
    if (cls) p.className = cls;
    p.innerHTML = html;
    gameState.dom.log.appendChild(p);
    while (gameState.dom.log.children.length > 60) gameState.dom.log.firstChild.remove();
    gameState.dom.log.scrollTop = 1e9;
    if (gameState.dom.con && gameState.dom.con.classList.contains('off')) {
        const t = gameState.dom.toast;
        if (t && cls!=='dmg') {
            t.innerHTML = html;
            t.style.opacity = 1;
            clearTimeout(say.t);
            say.t = setTimeout(() => t.style.opacity = 0, 3500);
        }
    }
}

/**
 * Update HUD
 */
export function updateHUD() {
    const P = gameState.P;
    if (!P) return;
    document.getElementById('hpt').textContent = Math.max(0, P.hp) + ' / ' + P.max;
    document.getElementById('hpb').style.width = Math.max(0, P.hp / P.max * 100) + '%';
    document.getElementById('lv').textContent = P.lv;
    document.getElementById('gd').textContent = getDisplayedGold();
    document.getElementById('xpb').style.width = Math.min(100, (getDisplayedXp() / xpToNext(P.lv)) * 100) + '%';
    document.getElementById('arm').textContent = ARMORS[P.ar].n + ' (+' + ARMORS[P.ar].def + ')';
    updateMana();
}

export function updateMana() {
    const P = gameState.P;
    const label = Math.floor(P.mana) + ' / ' + P.mm;
    const el = document.getElementById('mpt');
    if (el.textContent === label) return;
    el.textContent = label;
    document.getElementById('mpb').style.width = P.mana / P.mm * 100 + '%';
    const pws = getHeroPowers(P) || POWERS[P.cls];
    pws.forEach((p, i) => document.getElementById('s'+i).classList.toggle('nm', P.mana < p.mp));
}

/**
 * Build minimap base texture
 */
function buildMinimap() {
    mmB = document.createElement('canvas');
    mmB.width = mmB.height = gameState.W * 4;
    const x = mmB.getContext('2d');
    const MC = CONFIG.BIOME_MINIMAP_COLORS;
    for (let i = 0; i < gameState.W; i++) for (let j = 0; j < gameState.W; j++) {
        let c = MC[gameState.G[i][j]];
        if (gameState.G[i][j] === 0 && gameState.ZN[i][j] === 1) c = [70, 108, 50];
        if (gameState.B[i][j] && gameState.G[i][j] !== 3 && gameState.G[i][j] !== 4) c = c.map(v => v * 0.72);
        x.fillStyle = `rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;
        x.fillRect(i * 4, j * 4, 4, 4);
    }
    // City walls
    x.strokeStyle = 'rgba(255,215,100,.9)';
    x.lineWidth = 2;
    x.setLineDash([6, 4]);
    x.beginPath();
    x.rect(4*4,4*4,62*4,62*4);
    x.stroke();
}

/**
 * Build fog of war canvas
 */
function buildFogOfWar() {
    fogC = document.createElement('canvas');
    fogC.width = fogC.height = gameState.W;
    const fogX = fogC.getContext('2d');
    fogX.fillStyle = 'rgba(6,6,10,.94)';
    fogX.fillRect(0, 0, gameState.W, gameState.W);
}

/**
 * Reveal fog around position
 */
export function revealFog(x, z, r) {
    if (!isFinite(x) || !isFinite(z) || !isFinite(r)) return;
    const fogX = fogC.getContext('2d');
    fogX.globalCompositeOperation = 'destination-out';
    const g = fogX.createRadialGradient(x + 0.5, z + 0.5, r * 0.55, x + 0.5, z + 0.5, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    fogX.fillStyle = g;
    fogX.fillRect(x - r, z - r, r * 2 + 1, r * 2 + 1);
}

/**
 * Draw minimap
 */
export function drawMinimap() {
    if (mmOff) return;
    const s = mmc.width;
    const ww = mmBig ? gameState.W : 30;
    const u0 = mmBig ? 0 : Math.min(gameState.W - ww, Math.max(0, gameState.P.x + 0.5 - ww / 2));
    const v0 = mmBig ? 0 : Math.min(gameState.W - ww, Math.max(0, gameState.P.z + 0.5 - ww / 2));
    const k = s / ww;
    
    mmx.imageSmoothingEnabled = false;
    mmx.drawImage(mmB, u0 * 4, v0 * 4, ww * 4, ww * 4, 0, 0, s, s);
    mmx.imageSmoothingEnabled = true;
    mmx.drawImage(fogC, u0, v0, ww, ww, 0, 0, s, s);
    
    // Landmarks
    for (const l of gameState.LM) if (l.f || l.n === 'Vila de Vilarrubra' || l.n === 'Ferraria de Bram') {
        const a = (l.x + 0.5 - u0) * k, b = (l.z + 0.5 - v0) * k;
        mmx.fillStyle = '#ffd24a';
        mmx.beginPath();
        mmx.moveTo(a, b - 4);
        mmx.lineTo(a + 3.5, b);
        mmx.lineTo(a, b + 4);
        mmx.lineTo(a - 3.5, b);
        mmx.fill();
    }
    
    // Entities
    for (const e of gameState.ents) {
        if (e === gameState.P) continue;
        const d = Math.max(Math.abs(gameState.P.tx - e.tx), Math.abs(gameState.P.tz - e.tz));
        if (e.kind === 'npc' ? d > 14 : (e.kind !== 'm' || d > 12)) continue;
        mmx.fillStyle = e.kind === 'npc' ? '#6ab0ff' : '#ff5a4a';
        mmx.beginPath();
        mmx.arc((e.x + 0.5 - u0) * k, (e.z + 0.5 - v0) * k, e.kind === 'npc' ? 3 : 2.4, 0, 7);
        mmx.fill();
    }
    
    // Player
    for (const m of questMarkers()) {
        const a = (m.x + 0.5 - u0) * k, b = (m.z + 0.5 - v0) * k;
        if (a < -8 || b < -8 || a > s + 8 || b > s + 8) continue;
        mmx.strokeStyle = '#ffd24a'; mmx.lineWidth = 2; mmx.beginPath(); mmx.arc(a, b, 6 + Math.sin(gameState.t * 6) * 1.5, 0, 7); mmx.stroke();
        mmx.fillStyle = '#ffd24a'; mmx.font = 'bold 10px sans-serif'; mmx.textAlign = 'center'; mmx.fillText(m.k === 'go' ? '>' : '!', a, b + 3.5);
    }
    if(gameState.P.path.length){
        mmx.save();mmx.strokeStyle='#7bf4ff';mmx.lineWidth=2;mmx.setLineDash([3,3]);mmx.beginPath();
        mmx.moveTo((gameState.P.x+.5-u0)*k,(gameState.P.z+.5-v0)*k);
        for(const [x,z] of gameState.P.path)mmx.lineTo((x+.5-u0)*k,(z+.5-v0)*k);
        mmx.stroke();mmx.restore();
    }
    for(const r of gates){
        const x=(r.x+.5-u0)*k,y=(r.z+.5-v0)*k;
        mmx.fillStyle=r.color;mmx.strokeStyle='#151322';mmx.lineWidth=2;
        mmx.beginPath();mmx.arc(x,y,4,0,Math.PI*2);mmx.fill();mmx.stroke();
    }
    for(const r of realms)if(!gameState.seals.includes(r.id)){
        mmx.fillStyle='#ffb994';mmx.textAlign='center';mmx.font='bold 15px serif';
        mmx.fillText('♛',(r.bx+.5-u0)*k,(r.bz+.5-v0)*k+4);
    }
    mmx.save();
    mmx.translate((gameState.P.x + 0.5 - u0) * k, (gameState.P.z + 0.5 - v0) * k);
    mmx.rotate(Math.PI - gameState.P.mesh.rotation.y);
    mmx.fillStyle = '#fff';
    mmx.strokeStyle = '#000';
    mmx.lineWidth = 1;
    mmx.beginPath();
    mmx.moveTo(0, -6);
    mmx.lineTo(4.5, 5);
    mmx.lineTo(-4.5, 5);
    mmx.closePath();
    mmx.fill();
    mmx.stroke();
    mmx.restore();
}

function setupMinimapInteraction() {
    // The atlas handles clicks on the minimap.
    gameState.dom.mmx.onclick = e => { e.stopPropagation(); mmOff = !mmOff; resizeMinimap(); };
}

function resizeMinimap() {
    const m = Math.min(innerWidth, innerHeight);
    const mobile = m <= 540 || matchMedia?.('(pointer:coarse)')?.matches;
    const s = mmBig
        ? Math.round(Math.min(200, m * 0.52))
        : mobile
            ? Math.round(Math.min(72, Math.max(58, m * 0.16)))
            : Math.round(Math.min(120, Math.max(86, m * 0.22)));
    mmc.width = mmc.height = s;
    mmc.style.width = mmc.style.height = s + 'px';
    mmw.classList.toggle('off', !!mmOff);
    mmT = 1;
}

function setupResponsive() {
    window.addEventListener('resize', () => {
        resizeMinimap();
        gameState.renderer.setSize(window.innerWidth, window.innerHeight, false);
        gameState.camera.aspect = window.innerWidth / window.innerHeight;
        gameState.camera.updateProjectionMatrix();
    });
}

/**
 * Set chat visibility
 */
export function setChat(v, auto) {
    gameState.dom.con.classList.toggle('off', !v);
    gameState.dom.chatb.classList.toggle('on', !!v);
    gameState.chatAuto = !! (v && auto);
    if (v) gameState.dom.toast.style.opacity = 0;
}

/**
 * Chips UI - suggestion buttons for NPC dialogue
 */
export function chipsUI() {
    const n = Math.max(Math.abs(gameState.P.tx - (gameState.Y?.tx ?? 999)), Math.abs(gameState.P.tz - (gameState.Y?.tz ?? 999))) <= 3 ? gameState.Y :
              gameState.P && Math.max(Math.abs(gameState.P.tx - (gameState.N?.tx ?? 999)), Math.abs(gameState.P.tz - (gameState.N?.tz ?? 999))) <= 3 ? gameState.N : null;
    if (n === gameState.cn) return;
    gameState.cn = n;
    const KW = {
        N: ['hi', 'forja', 'missao', 'sim', 'nao', 'job', 'name', 'trade', 'couro', 'malha', 'placas', 'bye'],
        Y: ['hi', 'missao', 'sim', 'nao', 'name', 'job', 'tribo', 'espelho', 'replay', 'de novo', 'bye'],
    };
    gameState.dom.chips.innerHTML = n ? (n === gameState.Y ? KW.Y : KW.N).map(k => `<button>${k}</button>`).join('') : '';

}

/**
 * Auto-target nearest enemy
 */
export function autoTarget() {
    if (!gameState.P) return;
    const ms = gameState.ents.filter(q => q.kind === 'm' && Math.max(Math.abs(gameState.P.tx - q.tx), Math.abs(gameState.P.tz - q.tz)) <= 9)
        .sort((a, b) => Math.max(Math.abs(gameState.P.tx - a.tx), Math.abs(gameState.P.tz - a.tz)) - Math.max(Math.abs(gameState.P.tx - b.tx), Math.abs(gameState.P.tz - b.tz)));
    if (!ms.length) { say('Nenhum monstro por perto.', 'sys'); return; }
    gameState.tgt = ms[(ms.indexOf(gameState.tgt) + 1) % ms.length];
    gameState.P.rp = 0;
    gameState.P.greet = false;
}

/**
 * World update (called each frame)
 */
export function updateWorldUI(dt) {
    if (!gameState.P) return;
    const px = gameState.P.tx, pz = gameState.P.tz;
    if (px !== lc || pz !== lz) { lc = px; lz = pz; revealFog(px, pz, CONFIG.FOG_REVEAL_RADIUS); }
    
    chipsUI();
    const zi = gameState.ZN[px] ? gameState.ZN[px][pz] : 0;
    if (zi !== zc) { zc = zi; if (ZNM[zi]) say(`<b>${ZNM[zi]}</b>`, 'sys'); }
    
    ATc.lerp(ATG[zi], 1 - Math.exp(-dt * 1.6));
    gameState.scene.background.copy(ATc);
    gameState.scene.fog.color.copy(ATc);
    
    // Exploration discoveries
    exT += dt;
    if (exT > 0.2) {
        exT = 0;
        for (const l of gameState.LM) if (!l.f && Math.hypot(gameState.P.x - l.x, gameState.P.z - l.z) < l.r) {
            l.f = 1;
            if(realms.some(r=>r.site===l.n)){
                gameState.arrival=3.2;
                document.getElementById('qb')?.classList.remove('on');
            }
            if(gameState.started)play('discovery',gameState.P);
            gameState.P.gold += 5;
            say(`Você descobriu: <b>${l.n}</b> (+5 de ouro)`, 'npc');
            updateHUD();
            Q.emit('discover', { n: l.n });
            onChronicleDiscover(l.n);
            revealFog(Math.round(l.x), Math.round(l.z), CONFIG.FOG_REVEAL_EXPLORE_RADIUS);
        }
        for (const c of gameState.CH) if (!c.o && Math.hypot(gameState.P.x - c.x, gameState.P.z - c.z) < 1.8) {
            c.o = 1;
            triggerGachaChest(c, ({ totalGold, totalXp, perk, meta }) => {
                if (totalXp > 0) grantXp(totalXp);
                say(`<b>${meta.label}:</b> você abriu <b>${c.n}</b> (+<b>${totalGold} ouro</b>, +<b>${totalXp} XP</b>). ${perk.text}`, 'npc');
                updateHUD();
            });
        }
    }
    
    mmT += dt;
    if (mmT > 0.1) { mmT = 0; drawMinimap(); }
}

/**
 * Update floating damage numbers
 */
export function updateFloatingText(dt) {
    for (let i = gameState.fl.length - 1; i >= 0; i--) {
        const f = gameState.fl[i];
        f.t += dt;
        const dur = f.dur || 1.1;
        const [x, y] = project(f.x, gameState.getHeightAt(f.x, f.z) + f.h, f.z);
        f.d.hidden = !Number.isFinite(x);
        if (!f.d.hidden) {
            if (gameState.reduce) {
                f.d.style.left = x + 'px';
                f.d.style.top = (y - 12 - f.t * 16) + 'px';
                f.d.style.transform = 'translate(-50%,-50%)';
            } else {
                const u = Math.min(1, f.t / dur);
                const vx = f.vx ?? (f.side * 24);
                const vy = f.vy ?? 96;
                // Parabolic pop arc with snappy anime elastic impact scale
                const arcX = vx * (1 - Math.exp(-f.t * 3.1)) * 0.95;
                const arcY = -(vy * f.t - 95 * f.t * f.t * 0.62);
                const big = f.kind === 'crit' || f.kind === 'counter';
                const peak = f.kind === 'counter' ? 1.85 : f.kind === 'crit' ? 1.65 : f.kind === 'heavy' ? 1.38 : 1.25;
                const pop = f.t < 0.09 ? 0.6 + (peak - 0.6) * (f.t / 0.09)
                          : f.t < 0.24 ? peak - (peak - 1.0) * ((f.t - 0.09) / 0.15)
                          : 1.0 - Math.max(0, (u - 0.72) / 0.28) * 0.14;
                const tilt = big ? (f.side > 0 ? 4 : -4) * (1 - u) : 0;
                f.d.style.left = (x + arcX) + 'px';
                f.d.style.top = (y + arcY) + 'px';
                f.d.style.transform = `translate(-50%,-50%) scale(${pop.toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`;
            }
            f.d.style.opacity = Math.min(1, (dur - f.t) * 3.0);
        }
        if (f.t > dur) { f.d.remove(); gameState.fl.splice(i, 1); }
    }
}

/**
 * Update entity tags (names above heads)
 */
export function updateTags() {
    for (const e of gameState.ents) {
        if (!e.tag) continue;
        if(e.sleeping||e.kind==='m'&&gameState.arrival>1.6&&Math.hypot(e.x-gameState.P.x,e.z-gameState.P.z)>6){e.tag.hidden=true;continue;}
        const h = (e.mesh.userData.r?.height || 1.8) + .06;
        const [x, y] = project(e.x, h + e.mesh.position.y, e.z);
        e.tag.hidden = !Number.isFinite(x) || !Number.isFinite(y);
        if (e.tag.hidden) continue;
        e.tag.style.left = x + 'px';
        e.tag.style.top = y + 'px';
        e.tag.classList.toggle('hovered',gameState.hover===e);
        e.tag.classList.toggle('locked',gameState.tgt===e);
        e.tag.classList.toggle('danger',!!e.wind);
        if (e.bar) e.bar.style.width = Math.max(0, e.hp / e.max * 100) + '%';
    }
}

/**
 * Project 3D to screen
 */
function project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(gameState.camera);
    if (v.z < -1 || v.z > 1 || Math.abs(v.x)>1.05 || Math.abs(v.y)>1.15) return [NaN, NaN];
    const canvas = gameState.renderer.domElement;
    return [(v.x * 0.5 + 0.5) * canvas.clientWidth, (-v.y * 0.5 + 0.5) * canvas.clientHeight];
}

// Store just the alpha channel of the exploration mask.
export function readFog() {
    const size = gameState.W;
    const pixels = fogC.getContext('2d').getImageData(0, 0, size, size).data;
    const alpha = new Uint8Array(size * size);
    for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[4*i + 3];
    let bin = '';
    for (let i = 0; i < alpha.length; i += 8192) bin += String.fromCharCode(...alpha.subarray(i, i + 8192));
    return btoa(bin);
}

export function restoreFog(bytes) {
    const size = gameState.W, ctx = fogC.getContext('2d');
    const img = ctx.getImageData(0, 0, size, size);
    for (let i = 0; i < bytes.length; i++) {
        img.data.set([6, 6, 10, bytes.charCodeAt(i)], 4*i);
    }
    ctx.putImageData(img, 0, 0);
    lc = lz = zc = -1;
    mmT = 1;
}
