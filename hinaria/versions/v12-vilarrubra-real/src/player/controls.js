import {cycle,engage,stopAttack,requestPower,dodge,hint,manualAttack,startAttackCharge,releaseAttackCharge,cancelAttackCharge} from '../combat/encounter.js';
import {claimReadyBounty} from '../combat/progression.js';
import {triggerUltimate} from '../combat/ultimate.js';
import {toggleTower,pickBlessing,isTowerDraftOpen} from '../combat/tower.js';
import {toggleAnimeDuel,closeAnimeDuelMenu} from '../combat/animeDuel.js';
import {closeGrindMenu} from '../combat/seaProgression.js';
import {interactNearbyIslandNPC} from '../quest/chronicles.js';
import {toggleForge,closeForge} from '../combat/forgeAndElements.js';
/**
 * Input Controls - Keyboard, Mouse, Touch, Virtual Joystick
 */

import * as THREE from 'three';
import { CONFIG, KEYS } from '../core/config.js';
import { gameState } from '../core/gameState.js';
import { setChat } from '../ui/hud.js';
import { replay } from '../combat/combat.js';
import { buildCharacterCreatorUI, setClass, spawnEffect } from '../player/player.js';
import { talk } from '../npc/npc.js';
import { findPath } from '../world/world.js';


let pd = null;
let pdist = 0;
const ptr = {};

const joy = document.getElementById('joy');
const knob = document.getElementById('knob');
const DZ = 0.14;
let jid = null;
let jx = 0;
let jz = 0;
let cvs = null; // Initialized by initControls; shared by pointer handlers

function jset(e) {
    // Magnitude must be computed BEFORE applying the deadzone. The old code
    // referenced `f` inside its own initializer and threw on every touch.
    const r = joy.getBoundingClientRect();
    const radius = Math.max(1, Math.min(r.width, r.height) / 2);
    const dxRaw = e.clientX - (r.left + r.width / 2);
    const dyRaw = e.clientY - (r.top + r.height / 2);
    const distance = Math.hypot(dxRaw, dyRaw);
    const normalized = Math.min(1, distance / radius);
    const clamped = Math.min(distance, radius);
    const unitX = distance > 1e-6 ? dxRaw / distance : 0;
    const unitZ = distance > 1e-6 ? dyRaw / distance : 0;
    knob.style.transform = `translate3d(${unitX * clamped}px,${unitZ * clamped}px,0)`;
    const magnitude = normalized <= DZ ? 0 : Math.min(1, (normalized - DZ) / (0.9 - DZ));
    jx = unitX * magnitude;
    jz = unitZ * magnitude;
    // The movement loop reads gameState, not these module-local variables.
    gameState.jx = jx;
    gameState.jz = jz;
}
function jreset() {
    jid = null;
    jx = jz = 0;
    gameState.jx = gameState.jz = 0;
    knob.style.transform = '';
    joy.classList.remove('on');
}

export function initControls() {
    // Keyboard
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', resetInput);
    
    // Virtual joystick
    joy.addEventListener('pointerdown', onJoyDown);
    joy.addEventListener('pointermove', onJoyMove);
    joy.addEventListener('pointerup', onJoyEnd);
    joy.addEventListener('pointercancel', onJoyEnd);
    joy.addEventListener('lostpointercapture', onJoyEnd);
    joy.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('visibilitychange', () => { if (document.hidden) resetInput(); });
    
    // Mouse / touch camera
    cvs = gameState.renderer.domElement;
    cvs.addEventListener('contextmenu', e => e.preventDefault());
    cvs.addEventListener('pointerdown', onPointerDown);
    cvs.addEventListener('pointermove', onPointerMove);
    cvs.addEventListener('pointerup', onPointerUp);
    cvs.addEventListener('pointercancel', onPointerCancel);
    cvs.addEventListener('lostpointercapture', onPointerCancel);
    cvs.addEventListener('pointerleave',()=>{gameState.hover=null;cvs.style.cursor=''});
    cvs.addEventListener('wheel', onWheel, { passive: false });
    
    // Chat input
    const inp = document.getElementById('say');
    inp.addEventListener('keydown', onChatKeyDown);
    
    // Chat button
    document.getElementById('chatb').onclick = () => setChat(document.getElementById('con').classList.contains('off'));
    
    // Skill buttons
    document.getElementById('s0').onclick = () => requestPower(0);
    document.getElementById('s1').onclick = () => requestPower(1);
    document.getElementById('s2').onclick = () => requestPower(2);
    document.getElementById('s3').onclick = () => replay();
    
    // Target & Dodge buttons
    document.getElementById('tg').onclick = () => cycle();
    const dash=document.getElementById('dash');
    if(dash)dash.onclick=dodge;

    // Dedicated Action-RPG Attack Button (Tap = 4-hit combo / Clash / Dash-Strike · Hold = Charged Guard-Break!)
    const atk=document.getElementById('atk');
    if(atk){
        let atkPtr=null;
        atk.addEventListener('pointerdown',e=>{
            e.preventDefault();e.stopPropagation();
            if(atkPtr!==null)return;
            atkPtr=e.pointerId;
            try{atk.setPointerCapture(e.pointerId);}catch(_){}
            if(typeof startAttackCharge==='function')startAttackCharge();
        });
        const endAtk=e=>{
            if(e.pointerId!==atkPtr)return;
            atkPtr=null;
            if(typeof releaseAttackCharge==='function')releaseAttackCharge();
        };
        const cancelAtk=e=>{
            if(e.pointerId!==atkPtr)return;
            atkPtr=null;
            if(typeof cancelAttackCharge==='function')cancelAttackCharge();
        };
        atk.addEventListener('pointerup',endAtk);
        atk.addEventListener('pointercancel',cancelAtk);
        atk.addEventListener('lostpointercapture',cancelAtk);
        atk.addEventListener('contextmenu',e=>e.preventDefault());
    }
    
    // Character button
    document.getElementById('chr').onclick = () => { resetInput(); stopAttack();gameState.ccOpen = true; document.getElementById('ccw').style.display = 'flex'; buildCharacterCreatorUI(); };
    
    // Class/skin selection
    document.getElementById('cc').onclick = onClassSkinClick;
    
    // Suggestion chips
    document.getElementById('chips').onclick = e => { const b = e.target.closest('button'); if (b) talk(b.textContent); };
}

function onKeyDown(e) {
    if (!gameState.started || gameState.optionsOpen || gameState.journalOpen || document.activeElement === document.getElementById('say') || gameState.ccOpen) return;
    
    const k = e.key && e.key.length > 1 ? e.key : (e.key || '').toLowerCase();
    
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(isTowerDraftOpen()){
        if(['1','2','3'].includes(k)){ e.preventDefault(); if(!e.repeat)pickBlessing(Number(k)-1); }
        return;
    }
    if(['Tab',' ','f','h','c','k','n','b','l','p','i','o','z','Shift','x','u','5','Escape','t','1','2','3','4','r','Enter'].includes(k)){
        e.preventDefault(); if(e.repeat)return;
        if(k==='Tab')return cycle(e.shiftKey);
        if(k===' ')return dodge();
        if(k==='l')return typeof startAttackCharge==='function'&&startAttackCharge();
        if(k==='h')return document.getElementById('help').click();
        if(k==='c')return claimReadyBounty()||hint('Nenhum contrato pronto');
        if(k==='k')return toggleTower();
        if(k==='n')return toggleAnimeDuel();
        if(k==='b')return toggleForge();
        if(k==='p')return gameState._toggleCamMode?.();
        if(k==='Shift')return gameState._toggleShiftLock?.();
        if(k==='i')return gameState._zoomStep?.(-1);
        if(k==='o')return gameState._zoomStep?.(1);
        if(k==='z')return gameState._toggleMount?.();
        if(k==='x'||k==='u'||k==='5')return triggerUltimate();
        if(k==='f'){if(interactNearbyIslandNPC())return;} if(k==='f'){
            const q=document.getElementById('qact');
            if(q.classList.contains('on'))q.click();
            else if(gameState.cn)gameState.openNPC?.()
            else hint('Aproxime-se de Bram ou Yoki');
            return;
        }
        if(k==='Escape'){
            if(gameState.forgeOpen){closeForge();return;}
            if(gameState.duelMenuOpen){closeAnimeDuelMenu();return;}
            if(gameState.grindMenuOpen){closeGrindMenu();return;}
            stopAttack();setChat(0);return;
        }
    }
    // Movement
    if (KEYS.MOVEMENT[k]) {
        e.preventDefault();
        if (gameState.P && gameState.P.path) gameState.P.path.length = 0;
        gameState.P.greet = false;
        gameState.keys[k] = 1;
        return;
    }
    
    // Actions
    const action = KEYS.ACTIONS[k];
    if (action) {
        e.preventDefault();
        switch (action) {
            case 'skill0': requestPower(0); break;
            case 'skill1': requestPower(1); break;
            case 'skill2': requestPower(2); break;
            case 'replay': replay(); break;
            case 'autoTarget': cycle(); break;
            case 'chat': resetInput();setChat(1); document.getElementById('say').focus(); break;
            case 'closeChat': document.getElementById('say').blur(); break;
            case 'camLeft': gameState.keys.q = 1; break;
            case 'camRight': gameState.keys.e = 1; break;
        }
        return;
    }
    
    // Camera rotation keys
    if (k === 'q' || k === 'e') gameState.keys[k] = 1;
}

function onKeyUp(e) {
    const k = e.key && e.key.length > 1 ? e.key : (e.key || '').toLowerCase();
    delete gameState.keys[k];
    if (k === 'l' && typeof releaseAttackCharge === 'function') releaseAttackCharge();
}

export function resetInput() {
    jreset();
    if (typeof cancelAttackCharge === 'function') cancelAttackCharge();
    gameState.hover=null;
    for (const k in gameState.keys) delete gameState.keys[k];
    for (const k in ptr) delete ptr[k];
    pd = null;
    pdist = 0;
    gameState.lastTime = performance.now();
}

function onJoyDown(e) {
    if (gameState.ccOpen || gameState.journalOpen || jid !== null) return;
    e.preventDefault();
    jid = e.pointerId;
    try { joy.setPointerCapture(e.pointerId); } catch (_) {}
    joy.classList.add('on');
    if (gameState.P) {
        gameState.P.greet = false;
        if (gameState.P.path) gameState.P.path.length = 0;
    }
    jset(e);
}

function onJoyMove(e) {
    if (e.pointerId === jid) jset(e);
}

function onJoyEnd(e) {
    if (e.pointerId === jid) jreset();
}

function onPointerDown(e) {
    if (!cvs || gameState.optionsOpen || gameState.ccOpen || gameState.journalOpen) return;
    try { cvs.setPointerCapture(e.pointerId); } catch (_) {}
    ptr[e.pointerId] = [e.clientX, e.clientY];
    pd = { x: e.clientX,y:e.clientY,button:e.button, m: Object.keys(ptr).length > 1 ? 2 : 0 };
    pdist = 0;
}

// Target small creatures by their projected torso or their overhead name.
// Always prefer a direct mesh hit when two silhouettes overlap.
function assistedPick(e){
    const g=gameState, box=cvs.getBoundingClientRect();
    let pick=null,best=e.pointerType==='touch'?25:17;
    for(const m of g.ents){
        if(m.kind!=='m'||m.hp<=0||Math.hypot(m.x-g.P.x,m.z-g.P.z)>14)continue;
        const v=m.mesh.position.clone();v.y+=(m.mesh.userData.r?.height||1.8)*.49;
        v.project(g.camera);
        if(v.z>1||v.z< -1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;
        const dx=e.clientX-box.left-(1+v.x)*box.width*.5;
        const dy=e.clientY-box.top-(1-v.y)*box.height*.5;
        if(!m.tag.hidden){
            const tagX=parseFloat(m.tag.style.left),tagY=parseFloat(m.tag.style.top);
            if(Math.abs(e.clientX-tagX)<26 && Math.abs(e.clientY-tagY+10)<12)return m;
        }
        const d=Math.hypot(dx,dy);
        if(d<best){pick=m;best=d}
    }
    return pick;
}

function onPointerMove(e) {
    if (typeof document !== 'undefined' && document.pointerLockElement === cvs) {
        gameState.yaw -= (e.movementX || 0) * 0.0042;
        gameState._onCamPitch?.((e.movementY || 0) * 0.0038);
        return;
    }
    if(!pd&&gameState.started&&e.pointerType==='mouse'){
        gameState.hover=assistedPick(e);
        cvs.style.cursor=gameState.hover?'crosshair':'';
    }
    if (ptr[e.pointerId]) ptr[e.pointerId] = [e.clientX, e.clientY];
    const ks = Object.keys(ptr);
    if (ks.length > 1) {
        const a = ptr[ks[0]], b = ptr[ks[1]];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pdist && d > 1) {
            if (gameState._onCamPinch) gameState._onCamPinch(pdist / d);
            else gameState.zoom = Math.min(1.7, Math.max(0.5, gameState.zoom * pdist / d));
        }
        pdist = d;
        if (pd) pd.m = 2;
        return;
    }
    if (!pd) return;
    if (!pd.m && Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>6) { pd.m = 1; pd.l = pd.x; pd.ly = pd.y; }
    if (pd.m === 1) {
        gameState.yaw -= (e.clientX - pd.l) * 0.008;
        gameState._onCamPitch?.((e.clientY - pd.ly) * 0.0065);
        pd.l = e.clientX;
        pd.ly = e.clientY;
    }
}

function onPointerUp(e) {
    delete ptr[e.pointerId];
    pdist = 0;
    if (typeof document !== 'undefined' && document.pointerLockElement === cvs) {
        if (e.button === 0) {
            gameState._pickCrosshairTarget?.();
            if (typeof manualAttack === 'function') manualAttack('tap', gameState.tgt);
        }
        else if (e.button === 2) requestPower(0, gameState.tgt);
        pd = null;
        return;
    }
    if (pd && !pd.m && pd.button!==1) onCanvasClick(e);
    pd = null;
}

function onPointerCancel(e) {
    delete ptr[e.pointerId];
    pdist = 0;
    pd = null;
}

function onCanvasClick(e) {
    if (gameState.ccOpen||gameState.journalOpen||gameState.optionsOpen) return;
    const r = gameState.renderer.domElement.getBoundingClientRect();
    const mv = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(mv, gameState.camera);
    
    const targets = [gameState.ground, ...gameState.ents.filter(q => q !== gameState.P).map(q => q.mesh)];
    const hs = ray.intersectObjects(targets, true);
    if (!hs.length) return;
    
    let o = hs[0].object;
    while (o.parent && !o.userData.e) o = o.parent;
    const E = o.userData.e || assistedPick(e);
    document.getElementById('say').blur();
    
    if(pd.button===2){
        requestPower(0,E?.kind==='m'?E:null);return;
    }
    if (E && E.kind === 'm') {
        engage(E);
    } else if (E) {
        stopAttack();
        const p = findPath(gameState.P.tx, gameState.P.tz, E.tx, E.tz, gameState.P);
        if (p) { p.pop(); gameState.P.path = p; gameState.P.greet = true; }
    } else {
        const g = hs.find(h => h.object === gameState.ground);
        if (!g) return;
        stopAttack();
        gameState.P.greet = false;
        const p = findPath(gameState.P.tx, gameState.P.tz, Math.round(g.point.x), Math.round(g.point.z), gameState.P);
        if (p) { gameState.P.path = p; spawnEffect({ x: Math.round(g.point.x), z: Math.round(g.point.z) }, 0xffffff, 0.25); }
    }
}

function onWheel(e) {
    if (gameState.ccOpen || gameState.journalOpen || gameState.forgeOpen || gameState.towerDraftOpen) return;
    if (gameState._onCamWheel) gameState._onCamWheel(e.deltaY);
    else gameState.zoom = Math.min(1.7, Math.max(0.5, gameState.zoom + e.deltaY * 0.001));
    e.preventDefault();
}

function onChatKeyDown(e) {
    e.stopPropagation();
    if (e.key === 'Enter') {
        const v = e.target.value.trim();
        e.target.value = '';
        if (v) talk(v);
    } else if (e.key === 'Escape') {
        e.target.blur();setChat(0);
    }
}

function onClassSkinClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.shelf) {
        gameState.shelf=b.dataset.shelf;
        buildCharacterCreatorUI();
        return;
    }
    if (b.id==='turnHero') {
        gameState.previewTurn=((gameState.previewTurn||0)+1)%4;
        return;
    }
    if(b.id==='go'){
        document.activeElement?.blur();
        gameState.previewTurn=0;
        gameState.P.mesh.rotation.y=gameState.yaw;
        gameState.shelf=undefined;
    }
    if (b.dataset.k) setClass(b.dataset.k, gameState.P.sk);
    else if (b.dataset.s) setClass(gameState.P.cls, +b.dataset.s);
    else if(b.id==='go') { gameState.ccOpen = false; gameState.started = true; document.getElementById('ccw').style.display = 'none'; }
    buildCharacterCreatorUI();
    if (b.dataset.s && e.detail===0)
        document.querySelector('#cc [data-s="'+b.dataset.s+'"]')?.focus({preventScroll:true});
}

// Export getters for camera
export function getYaw() { return gameState.yaw; }
export function getZoom() { return gameState.zoom; }
export function getJoystick() { return { x: jx, z: jz }; }
