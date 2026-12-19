import {initTown} from './ui/town.js';
import {initAtlas} from './ui/atlas.js';
import {initBattle} from './ui/battle.js';
import {initGallery} from './ui/gallery.js';
import { initJourney } from './core/journey.js';
/**
 * HINÁRIA - Main Entry Point
 * Um Mundo Além dos Sonhos
 */

import * as THREE from 'three';
import { CONFIG, GAME_IDENTITY } from './core/config.js';
import { gameState } from './core/gameState.js';
import { generateWorld, buildWorldMeshes, updateWorld, getHeightAt, findPath } from './world/world.js';
import { initAssets, MATERIALS, OBJECT_GEOMETRIES, TYPE_MATERIALS } from './assets/procedural.js';
import { installV6Diagnostics } from './world/v6CollisionDebug.js';
import { initUI, say, updateHUD, updateWorldUI, updateFloatingText, updateTags, setChat, chipsUI, autoTarget } from './ui/hud.js';
import { buildCharacterCreatorUI } from './player/player.js';
import { createPlayer, applyAppearance, setClass, updateSkillUI, CLASSES, SKINS, ARMORS, POWERS, showFloatingText, spawnEffect } from './player/player.js';
import { initControls } from './player/controls.js';
import { initRobloxCamera } from './player/robloxCamera.js';
import { initQuestUI } from './quest/questUI.js';
import { initLoop } from './core/loop.js';
import { createBram, createYoki, setNPCRefs, updateNPCs, talk } from './npc/npc.js';
import { spawnEnemy, ensureIslandBoss, dealDamage, fireProjectile, killEnemy, castSkill, replay, updateProjectiles, updateEffects, grantXp, ENEMY_KINDS, SPAWN_ZONES } from './combat/combat.js';
import { initProgression, advanceBounty, dropRelicAt } from './combat/progression.js';
import { initUltimate, addUltimateCharge, syncUltUI } from './combat/ultimate.js';
import { initTower } from './combat/tower.js';
import { initAnimeDuel } from './combat/animeDuel.js';
import { initSeaProgression } from './combat/seaProgression.js';
import { initChronicles } from './quest/chronicles.js';
import { initForgeAndElements, addEssence } from './combat/forgeAndElements.js';
import { initAnimePowers } from './combat/animePowers.js';
import { initLivingWorld } from './world/livingWorld.js';
import { initMusic } from './resonance/music.js';

// Make gameState globally accessible for debugging
window.gameState = gameState;

// Initialize Three.js
function initThreeJS() {
    const MOBILE = navigator.maxTouchPoints > 0;
    
    gameState.renderer = new THREE.WebGLRenderer({
        alpha: true, antialias: !MOBILE,
        powerPreference: 'high-performance'
    });
    gameState.renderer.outputColorSpace = THREE.SRGBColorSpace;
    gameState.renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? CONFIG.MOBILE_PIXEL_RATIO : CONFIG.DESKTOP_PIXEL_RATIO_MAX));
    document.getElementById('wrap').appendChild(gameState.renderer.domElement);
    
    gameState.scene = new THREE.Scene();
    gameState.scene.background = new THREE.Color(CONFIG.COLORS.BACKGROUND);
    gameState.scene.fog = new THREE.Fog(CONFIG.COLORS.FOG_DEFAULT, 15, 32);
    
    gameState.camera = new THREE.PerspectiveCamera(CONFIG.CAMERA_FOV, 1, CONFIG.CAMERA_NEAR, CONFIG.CAMERA_FAR);
    
    // Lights
    const hemi = new THREE.HemisphereLight(0xeaf3ff, CONFIG.COLORS.HEMI_GROUND, CONFIG.COLORS.HEMI_INTENSITY * .91);
    gameState.scene.add(hemi);
    const sun = new THREE.DirectionalLight(CONFIG.COLORS.SUN_COLOR, CONFIG.COLORS.SUN_INTENSITY * 1.12);
    sun.position.set(7, 11, 6);
    gameState.scene.add(sun);
    const rim = new THREE.DirectionalLight(0xffe2b0, .82);
    rim.position.set(-6,4,-8);
    gameState.scene.add(rim);
    gameState.lights = { hemi, sun, rim };
    
    // Camera look-at target
    gameState.L = new THREE.Vector3();
    
    // Resize handler
    function handleResize() {
        const wrap = document.getElementById('wrap');
        const vw = wrap.clientWidth;
        const vh = wrap.clientHeight;
        gameState.renderer.setSize(vw, vh, false);
        gameState.camera.aspect = vw / vh;
        gameState.camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', handleResize);
    handleResize(); // Initial resize
}

// Initialize all systems
async function init() {
    // Set document title
    document.title = `${GAME_IDENTITY.NAME} — ${GAME_IDENTITY.SUBTITLE}`;
    
    // Init Three.js
    initThreeJS();
    
    // Generate world
    generateWorld();
    
    // Build world meshes
    buildWorldMeshes();
    
    // V6 diagnostics are opt-in (window.HINARIA_V6.toggleCollision()).
    installV6Diagnostics();

    // Create player
    gameState.P = createPlayer();
    applyAppearance(gameState.P);
    gameState.ents.push(gameState.P);
    
    // Create NPCs
    gameState.N = createBram();
    gameState.Y = createYoki();
    setNPCRefs(gameState.N, gameState.Y);
    
    // Spawn enemies
    for (const zone of SPAWN_ZONES) {
        for (let i = 0; i < zone.n; i++) spawnEnemy(zone.k, zone);
    }
    
    // Initialize UI
    initUI();
    initQuestUI();
    
    // Initialize controls
    initControls();
    initRobloxCamera();
    initBattle();
    initMusic();
    initProgression();
    initUltimate({ dealDamage, say, updateHUD });
    initTower({ dealDamage, say, updateHUD, grantXp, addUltimateCharge });
    initAnimeDuel({ dealDamage, fireProjectile, say, updateHUD, grantXp, addUltimateCharge, addEssence, dropRelicAt });
    initSeaProgression({ say, updateHUD, grantXp, addEssence, ensureIslandBoss });
    initChronicles({ say, updateHUD, grantXp, addEssence, dropRelicAt });
    initForgeAndElements({ dealDamage, say, updateHUD });
    initAnimePowers({ dealDamage, say, updateHUD, updateSkillUI });
    initLivingWorld();
    gameState._syncUltUI = syncUltUI;
    gameState._onBountyReward = (b) => {
        if (b?.xp) grantXp(0);
        updateHUD();
        if (b?.title) say(`<b>Contrato concluído:</b> ${b.title} (+<b>${b.gold} ouro</b>, +<b>${b.xp} XP</b>)!`, 'npc');
    };
    gameState._onRelicLog = (msg) => say(msg, 'npc');
    gameState._onBossPhase2 = (boss) => {
        addUltimateCharge(25);
        showFloatingText(boss, 'FASE II · DESPERTAR!', '#ff6e54', 'counter');
        say(`<b>${boss.name}</b> entrou em <b>FASE II</b>! Cuidado com o Pulso do Eclipse!`, 'dmg');
    };
    gameState._onStyleRank = () => advanceBounty('rank', 1);
    gameState._onChestRelic = (chest, tier) => {
        addEssence(tier >= 2 ? 3 : 2, gameState.P);
        if (tier >= 1 || Math.random() < 0.55) dropRelicAt(chest.x + 0.35, chest.z + 0.35, tier >= 2 ? 2 : 1);
    };
    
    // Initialize main loop
    gameState.L.copy(gameState.P.mesh.position);
    updateSkillUI();
    initLoop();
    
    // Welcome messages
    say(`${GAME_IDENTITY.NAME}. Toque no chão ou use setas/WASD pra andar. Toque num monstro pra atacar. Teclas 1 a 3: poderes. Q/E ou arrastar: girar a câmera.`, 'sys');
    say(`Use V para visitar a vila. Bram fica a nordeste do chafariz. Use J para escolher uma missão e F para interagir.`, 'sys');
    say(`Use G ou toque no minimapa para viajar. Encontre os cinco selos do Eclipse.`, 'sys');
    
    initJourney();
    initAtlas();
    initTown();
    initGallery();
    console.log(`[${GAME_IDENTITY.NAME}] Initialized v${GAME_IDENTITY.VERSION}`);
}

// Start
init().catch(error => {
    console.error(error);
    document.getElementById('slot').textContent = 'Falha ao iniciar. Verifique o suporte a WebGL e recarregue a página.';
});
