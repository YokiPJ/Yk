import {updateCombat,updateThreat} from '../combat/encounter.js';
import {advanceDodge,distance} from '../combat/rhythm.js';
import {stepJuice,updateJuiceBodies,getZoomKick,applyCameraShake} from '../combat/juice.js';
import {updateDopamine} from '../combat/dopamine.js';
import {updateProgression,getRelicBonuses} from '../combat/progression.js';
import {updateUltimate} from '../combat/ultimate.js';
import {updateTower,getTowerBonuses} from '../combat/tower.js';
import {updateAnimeDuel} from '../combat/animeDuel.js';
import {updateSeaProgression} from '../combat/seaProgression.js';
import {updateChronicles,getCodexBonuses} from '../quest/chronicles.js';
import {updateForgeAndElements} from '../combat/forgeAndElements.js';
import {updateAnimePowers,getAnimeFormBonuses} from '../combat/animePowers.js';
import {updateLivingWorld,getMountSpeedMult} from '../world/livingWorld.js';
import {updateMusic} from '../resonance/music.js';
import {updateCues} from '../resonance/world.js';
import {refreshBar} from '../ui/battle.js';
/**
 * Main Game Loop
 */

import * as THREE from 'three';
import { DIRECTIONS_8 } from './config.js';
import { gameState } from './gameState.js';
import { showPlayer, updateWorld, getHeightAt, findPath, near, inSafeZone, stepEntity, ri } from '../world/world.js';
import { updateNPCs } from '../npc/npc.js';
import { questTick } from '../quest/questUI.js';
import { updateProjectiles, updateEffects, dealDamage } from '../combat/combat.js';
import { updateWorldUI, updateFloatingText, updateTags, updateMana, say, updateHUD as updateHUDFromUI } from '../ui/hud.js';
import { CLASSES } from '../player/player.js';
import { updateEntityAnimation } from '../player/characterAnimator.js';
import { updateRobloxCamera } from '../player/robloxCamera.js';

// Target ring
let targetRing = null;

export function initLoop() {
    // Create target ring
    targetRing = new THREE.Mesh(
        new THREE.RingGeometry(0.38, 0.46, 20),
        new THREE.MeshBasicMaterial({ color: 0xffde68, transparent: true, opacity: 0.8 })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.visible = false;
    gameState.scene.add(targetRing);
    
    // Initial HUD
    updateWorldUI(0);
    
    gameState.lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

function gameLoop(now) {
    const d0 = Math.max(0, Math.min(0.05, (now - gameState.lastTime) / 1000));
    gameState.lastTime = now;

    
    if (gameState.optionsOpen || gameState.journalOpen || document.hidden || gameState.dom.cover.isConnected) {
        requestAnimationFrame(gameLoop);
        return;
    }
    if (gameState.ccOpen) {
        updateEntityAnimation(gameState.P,d0);
        updateCamera(d0);
        showPlayer(d0);
        gameState.renderer.render(gameState.scene, gameState.camera);
        requestAnimationFrame(gameLoop);
        return;
    }

    const dt = stepJuice(d0);
    // During a micro hitstop freeze (dt === 0), keep camera shake & rendering crisp.
    if (dt === 0) {
        updateCamera(0);
        applyCameraShake(gameState.camera);
        gameState.camera.updateMatrixWorld();
        updateFloatingText(d0 * 0.35);
        updateTags();
        gameState.renderer.render(gameState.scene, gameState.camera);
        requestAnimationFrame(gameLoop);
        return;
    }

    gameState.t += dt;
    // Cooldowns
    gameState.P.cd -= dt;
    for (let i = 0; i < 3; i++) gameState.P.cds[i] = Math.max(0, gameState.P.cds[i] - dt);
    for (const k in gameState.P.b) if ((gameState.P.b[k] -= dt) <= 0) delete gameState.P.b[k];
    
    // Mana regen (boosted by Arcane Heart relic + Tower blessings)
    const c = CLASSES[gameState.P.cls];
    gameState.P.mana = Math.min(gameState.P.mm, gameState.P.mana + c.mr * (1 + getRelicBonuses().manaRegen + getTowerBonuses().manaRegen) * dt);
    
    updateMana();
    // Input movement - get joystick values from controls
    let mx = (gameState.keys.d || gameState.keys.ArrowRight ? 1 : 0) - (gameState.keys.a || gameState.keys.ArrowLeft ? 1 : 0) + (gameState.jx || 0);
    let mz = (gameState.keys.s || gameState.keys.ArrowDown ? 1 : 0) - (gameState.keys.w || gameState.keys.ArrowUp ? 1 : 0) + (gameState.jz || 0);
    const q = Math.hypot(mx, mz);
    if (q > 1) { mx /= q; mz /= q; }
    if (gameState.ccOpen || gameState.towerDraftOpen || gameState.forgeOpen || gameState.duelMenuOpen || gameState.grindMenuOpen) mx = mz = 0;
    const man = mx !== 0 || mz !== 0;
    
    updateCombat(dt,man);
    
    // Greet NPCs
    if (gameState.P && gameState.P.greet && gameState.P.path && (near(gameState.P, gameState.N) <= 2 || near(gameState.P, gameState.Y) <= 2) && !gameState.P.path.length) {
        gameState.P.greet = false;
        gameState.openNPC?.();
    }
    
    // Update all entities
    for (const e of gameState.ents) {
        if (e === gameState.P) {
            movePlayer(dt, mx, mz);
        } else if (e.kind === 'm') {
            e.sleeping=!e.wind&&distance(e,gameState.P)>26;
            e.mesh.visible=!e.sleeping;
            if(e.sleeping)continue;
            if(!e.wind&&!e.st.stun&&!e._air)stepEntity(e, dt, 3.2 * e.K.sp * (e.st.slow > 0 ? 0.5 : 1));
        }
        animateEntity(e, dt);
    }
    
    // Enemy AI
    updateEnemyAI(dt);
    
    const hero=gameState.P;
    if(gameState.t-(hero.lastFight??-10)>4){
        hero.reg+=dt;
        if(hero.reg>=1){
            hero.reg=0;
            hero.hp=Math.min(hero.max,hero.hp+Math.max(1,Math.round(hero.max*.045)));
            updateHUDFromUI();
        }
    }else hero.reg=0;

    // Camera & juice bodies
    updateJuiceBodies(dt);
    updateCamera(dt);
    applyCameraShake(gameState.camera);
    showPlayer(dt);
    
    // Replay history
    gameState.hT += dt;
    if (gameState.hT >= 0.25) { 
        gameState.hT = 0; 
        if (gameState.hist && gameState.P) gameState.hist.push({ x: gameState.P.tx, z: gameState.P.tz, hp: gameState.P.hp }); 
        if (gameState.hist && gameState.hist.length > 16) gameState.hist.shift(); 
    }
    
    // Replay cooldown
    gameState.P.rc = Math.max(0, gameState.P.rc - dt);
    // Enemy status effects
    for (const m of gameState.ents.slice()) if (m.kind === 'm') {
        for (const k in m.st) if ((m.st[k] -= dt) <= 0) delete m.st[k];
        if (m.st.stun) m.path = [];
        if (m.st.burn) { m.bn = (m.bn || 0) + dt; if (m.bn >= 0.6) { m.bn = 0; dealDamage(null, m, 2 + gameState.P.lv); } }
    }
    
    // World & UI
    updateWorld(dt);
    updateDopamine(dt);
    updateProgression(dt);
    updateUltimate(dt);
    updateTower(dt);
    updateAnimeDuel(dt);
    updateSeaProgression(dt);
    updateChronicles(dt);
    updateForgeAndElements(dt);
    updateAnimePowers(dt);
    updateMusic(dt);
    updateWorldUI(dt);
    updateLivingWorld(dt);
    updateProjectiles(dt);
    updateEffects(dt);
    updateCues(dt);
    refreshBar();
    gameState.camera.updateMatrixWorld();
    updateFloatingText(dt);
    updateNPCs(dt);
    questTick(dt);
    updateTags();
    
    // Target ring
    targetRing.visible = !!gameState.tgt;
    if(gameState.tgt)targetRing.scale.setScalar((gameState.tgt.k==="troll"?1.9:1.32)+(gameState.reduce?0:Math.sin(gameState.t*5)*.086));
    if (gameState.tgt) targetRing.position.set(gameState.tgt.x, gameState.tgt.mesh.position.y + 0.05, gameState.tgt.z);
    
    // Render
    gameState.renderer.render(gameState.scene, gameState.camera);
    requestAnimationFrame(gameLoop);
}

function movePlayer(dt, mx, mz) {
    const P = gameState.P;
    P.vx = P.vx || 0; P.vz = P.vz || 0; P.spd = P.spd || 0;
    
    if (gameState.ccOpen || dt <= 0) { P.vx = P.vz = 0; P.spd = 0; P.stp = 0; return; }
    
    if(P.dash){
        advanceDodge(P,dt,checkPlayerBlock);
        P.mesh.position.set(P.x,getHeightAt(P.x,P.z),P.z);
        P.spd=0;return;
    }
    const vmax = 4.6 * (P.b.haste > 0 ? 1.6 : 1) * (1 + getRelicBonuses().moveSpeed + getTowerBonuses().moveSpeed + getAnimeFormBonuses().moveSpeed + getCodexBonuses().moveSpeed) * getMountSpeedMult();
    const ox = P.x, oz = P.z;
    const mg = Math.hypot(mx, mz);
    let tvx = 0, tvz = 0;
    
    if (mg > 0.001) {
        if (P.path && P.path.length) P.path.length = 0;
        const s = Math.sin(gameState.yaw), c = Math.cos(gameState.yaw);
        const k = Math.min(1, mg) / mg * vmax;
        tvx = (mx * c + mz * s) * k;
        tvz = (-mx * s + mz * c) * k;
    }
    
    if (mg > 0.001 || P.vx || P.vz) {
        P.stp = 0;
        const dx = tvx - P.vx, dz = tvz - P.vz, dl = Math.hypot(dx, dz);
        const ac = (mg > 0.001 ? 30 : 34) * dt;
        if (dl <= ac || dl < 1e-4) { P.vx = tvx; P.vz = tvz; }
        else { P.vx += dx / dl * ac; P.vz += dz / dl * ac; }
        if (mg <= 0.001 && Math.abs(P.vx) + Math.abs(P.vz) < 0.05) P.vx = P.vz = 0;
        
        let nx = P.x + P.vx * dt;
        if (!checkPlayerBlock(nx, P.z)) P.x = nx; else { P.vx = 0; }
        let nz = P.z + P.vz * dt;
        if (!checkPlayerBlock(P.x, nz)) P.z = nz; else { P.vz = 0; }
        
        P.tx = Math.round(P.x); P.tz = Math.round(P.z);
        
        if (P.vx * P.vx + P.vz * P.vz > 0.16 && !gameState._isShiftLocked?.()) {
            let da = Math.atan2(P.vx, P.vz) - P.mesh.rotation.y;
            da = Math.atan2(Math.sin(da), Math.cos(da));
            P.mesh.rotation.y += da * Math.min(1, dt * 14);
        }
        P.mesh.position.set(P.x, getHeightAt(P.x, P.z), P.z);
    } else if (P.path && P.path.length || P.stp) {
        P.stp = 1;
        stepEntity(P, dt, vmax);
        if (!P.path.length && Math.hypot(P.tx - P.x, P.tz - P.z) < 0.001) P.stp = 0;
    }
    
    if(gameState.tgt&&(P.at>0||P.strike)){
        const theta=Math.atan2(gameState.tgt.x-P.x,gameState.tgt.z-P.z)-P.mesh.rotation.y;
        P.mesh.rotation.y+=Math.atan2(Math.sin(theta),Math.cos(theta))*Math.min(1,dt*24);
    }
    P.spd += (Math.hypot(P.x - ox, P.z - oz) / dt - P.spd) * Math.min(1, dt * 18);
    if (P.spd < 0.02) P.spd = 0;
}

function checkPlayerBlock(x, z) {
    const PR = 0.28;
    const x0 = Math.floor(x - PR + 0.5), x1 = Math.floor(x + PR + 0.5);
    const z0 = Math.floor(z - PR + 0.5), z1 = Math.floor(z + PR + 0.5);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        if (cx < 0 || cz < 0 || cx >= gameState.W || cz >= gameState.W || gameState.B[cx][cz]) return true;
        for (let i = 0; i < gameState.ents.length; i++) {
            const e = gameState.ents[i];
            if (e !== gameState.P && e.tx === cx && e.tz === cz && !(Math.abs(gameState.P.x - cx) < 0.5 + PR && Math.abs(gameState.P.z - cz) < 0.5 + PR)) return true;
        }
    }
    return false;
}

function animateEntity(e, dt) {
    // Apply each pose before advancing the attack timer.
    e.reduced=gameState.reduce;
    e.mounted=e===gameState.P&&Boolean(gameState.mounted);
    updateEntityAnimation(e, dt);
    e.at = Math.max(0, (e.at || 0) - dt / (e.attackDuration||.35));
    e.fl = Math.max(0, (e.fl || 0) - dt);

    // Status effect & Anime Transformation emissive tinting
    const bf = e.b || {}, st = e.st || {};
    const formGlow = e === gameState.P ? getAnimeFormBonuses().emissive : 0;
    const v = e.fl > 0 ? 0x882222 : st.stun > 0 ? 0x666600 : st.shield > 0 ? 0x1e5c8a : st.burn > 0 ? 0x662200 : st.slow > 0 ? 0x113a66 : formGlow ? formGlow : bf.guard > 0 ? 0x223a77 : bf.rage > 0 ? 0x772200 : 0;
    if (v !== e.fv) { 
        e.fv = v; 
        e.mesh.traverse(o => { 
            const m = o.material; 
            if (m && !m.userData.g && m.emissive) m.emissive.setHex(v); 
        }); 
    }
}

function updateCamera(dt) {
    updateRobloxCamera(dt);
}

function updateEnemyAI(dt) {
    for (const m of gameState.ents.slice()) if (m.kind === 'm' ) {
        if(m.sleeping)continue;
        if(m.zd.boss&&!m.wind){
            const {bx,bz}=m.zd.region;
            if(Math.hypot(gameState.P.x-bx,gameState.P.z-bz)>10){
                if(!m.path.length&&(m.tx!==bx||m.tz!==bz))m.path=findPath(m.tx,m.tz,bx,bz,m)||[];
                m.cd=0;continue;
            }
        }
        m.cd -= dt;
        if(updateThreat(m,dt))continue;
        const d=distance(m,gameState.P);
        if (d <= m.K.ag+.45 || (m.aggro>gameState.t && d<10)) {
            m.rp -= dt;
            if (m.rp <= 0) {
                m.rp = 0.45;
                const p = findPath(m.tx, m.tz, gameState.P.tx, gameState.P.tz, m);
                if (p) {
                    p.pop();
                    const gate=p.findIndex(([x,z])=>inSafeZone(x,z));
                    m.path=gate<0?p:p.slice(0,gate);
                }
            }
        } else if (!m.zd.boss && m.path && !m.path.length && Math.random() < dt * 0.5) {
            const q = DIRECTIONS_8[ri(0, 3)];
            const wx = m.tx + q[0], wz = m.tz + q[1];
            if (!inSafeZone(wx,wz) && gameState.ZN[wx] && gameState.ZN[wx][wz] === m.hz) m.path = [[wx, wz]];
        }
    }
}
