/**
 * Pack 9 + Visual Polish — Mundo Vivo:
 * 1. Single-Draw-Call GLSL Skydome (Sun, Moon, Twinkling Stars, Drifting Anime Clouds & Horizon Blend)
 * 2. Day / Sunset / Night Cycle & Dynamic Weather (Limpo / Brisa / Chuva / Tempestade / Nevasca)
 * 3. Montaria Arcana (Prancha do Eclipse: +75% speed out of combat, 3D hoverboard & glowing trail)
 * 4. Collapsible Right-Side Quick Dock (#quickDock) grouping Tower, Forge, Camera & Living World controls
 */
import * as THREE from 'three';
import { gameState as g } from '../core/gameState.js';
import { Form, animePaint } from '../assets/sculpt.js';
import { showFloatingText } from '../player/player.js';
import { cue } from '../resonance/audio.js';
import { play } from '../resonance/effects.js';
import { screenFlash, shake, zoomPunch } from '../combat/juice.js';

const { sin, cos, max, min, abs, hypot, PI } = Math;
const TAU = PI * 2;
const STORAGE_KEY = 'hinaria.v12.living';
const DOCK_KEY = 'hinaria.v12.quickdock';

// 1 full in-game day = 360 seconds (6 min real time)
const DAY_DURATION_SEC = 360;

const WEATHERS = [
    { id: 'clear', label: 'Limpo',      icon: '☀', dur: [85, 130] },
    { id: 'wind',  label: 'Brisa',      icon: '🍃', dur: [65, 100] },
    { id: 'rain',  label: 'Chuva',      icon: '🌧', dur: [65, 105] },
    { id: 'storm', label: 'Tempestade', icon: '⛈', dur: [50, 80] },
];

const TIME_PRESETS = [
    { hour: 10.5, label: 'Manhã' },
    { hour: 17.7, label: 'Pôr do Sol' },
    { hour: 22.5, label: 'Noite' },
    { hour: 6.1,  label: 'Amanhecer' },
];

// Reusable THREE.Color objects (0 per-frame allocations!)
const cSunDay     = new THREE.Color(0xfff1cf);
const cSunDusk    = new THREE.Color(0xff8e42);
const cSunNight   = new THREE.Color(0x7ca2f0);
const cHemiDay    = new THREE.Color(0xeaf3ff);
const cHemiDusk   = new THREE.Color(0xffb580);
const cHemiNight  = new THREE.Color(0x3a4d82);
const cGrndDay    = new THREE.Color(0x9875a0);
const cGrndDusk   = new THREE.Color(0x6e425c);
const cGrndNight  = new THREE.Color(0x181c36);
const cRimDay     = new THREE.Color(0xffe2b0);
const cRimNight   = new THREE.Color(0x68c4ff);
const cSkyDusk    = new THREE.Color(0xc46148);
const cSkyNight   = new THREE.Color(0x0b1024);
const cSkyStorm   = new THREE.Color(0x1e283b);
const cSkyRain    = new THREE.Color(0x334659);

// Skydome palette colors
const cZenDay     = new THREE.Color(0x1a5cb8);
const cZenDusk    = new THREE.Color(0x2a2359);
const cZenNight   = new THREE.Color(0x050817);
const cHorDay     = new THREE.Color(0x8fd1f2);
const cHorDusk    = new THREE.Color(0xf28554);
const cHorNight   = new THREE.Color(0x142042);
const cCloudDay   = new THREE.Color(0xfff9f0);
const cCloudDusk  = new THREE.Color(0xffbe88);
const cCloudNight = new THREE.Color(0x28365c);
const cCloudStorm = new THREE.Color(0x384359);

const cWorkSun    = new THREE.Color();
const cWorkHemi   = new THREE.Color();
const cWorkGrnd   = new THREE.Color();
const cWorkRim    = new THREE.Color();
const cWorkSky    = new THREE.Color();
const cWorkZen    = new THREE.Color();
const cWorkHor    = new THREE.Color();
const cWorkCloud  = new THREE.Color();
const vSunDir     = new THREE.Vector3(0.45, 0.72, 0.38).normalize();
const vSkySun     = new THREE.Vector3(0.45, 0.72, 0.38).normalize();

const SKY_VERT = /* glsl */ `
    precision highp float;
    varying vec3 vDir;
    void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const SKY_FRAG = /* glsl */ `
    precision highp float;
    uniform vec3 uZenith;
    uniform vec3 uHorizon;
    uniform vec3 uFogCol;
    uniform vec3 uCloudCol;
    uniform vec3 uSunDir;
    uniform float uTime;
    uniform float uNight;
    uniform float uDusk;
    uniform float uCloudCover;

    varying vec3 vDir;

    float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
    }

    float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
            v += a * vnoise(p);
            p = p * 2.04 + vec2(17.1, 31.7);
            a *= 0.5;
        }
        return v;
    }

    void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);

        // 1. Anime zenith-to-horizon sky gradient
        vec3 col = mix(uHorizon, uZenith, pow(h, 0.58));

        // Warm sunset band hugging horizon
        float duskBand = exp(-h * 5.2) * uDusk;
        col += vec3(0.45, 0.16, 0.05) * duskBand;

        // 2. Twinkling Starfield at night
        if (uNight > 0.04 && d.y > 0.04) {
            vec2 sUv = d.xz / (d.y + 0.35);
            vec2 cell = floor(sUv * 54.0);
            vec2 f = fract(sUv * 54.0) - 0.5;
            float rnd = hash21(cell);
            if (rnd > 0.962) {
                float dist = length(f);
                float twinkle = 0.62 + 0.38 * sin(uTime * (2.4 + rnd * 4.5) + rnd * 62.0);
                float star = smoothstep(0.24, 0.02, dist) * twinkle;
                vec3 starHue = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.94, 0.78), fract(rnd * 17.0));
                col += starHue * star * uNight * (1.0 - uCloudCover * 0.82) * smoothstep(0.04, 0.25, d.y);
            }
        }

        // 3. Sun Disc + Golden Halo
        float sunVis = smoothstep(-0.14, 0.08, uSunDir.y) * (1.0 - uCloudCover * 0.62);
        if (sunVis > 0.01) {
            float sDot = max(dot(d, uSunDir), 0.0);
            float sunDisc = smoothstep(0.9965, 0.9988, sDot);
            float sunHalo = pow(sDot, 16.0) * 0.42 + pow(sDot, 120.0) * 0.75;
            vec3 sunHue = mix(vec3(1.0, 0.96, 0.84), vec3(1.0, 0.62, 0.28), uDusk);
            col += sunHue * sunHalo * sunVis;
            col = mix(col, vec3(1.0, 0.99, 0.92), sunDisc * sunVis);
        }

        // 4. Moon Disc + Silver Lunar Halo (opposite the sun)
        vec3 moonDir = normalize(-uSunDir);
        float moonVis = smoothstep(-0.10, 0.14, moonDir.y) * smoothstep(0.10, 0.45, uNight) * (1.0 - uCloudCover * 0.55);
        if (moonVis > 0.01) {
            float mDot = max(dot(d, moonDir), 0.0);
            float moonDisc = smoothstep(0.9974, 0.9989, mDot);
            float moonHalo = pow(mDot, 22.0) * 0.34 + pow(mDot, 140.0) * 0.62;
            col += vec3(0.62, 0.80, 1.0) * moonHalo * moonVis;
            col = mix(col, vec3(0.94, 0.97, 1.0), moonDisc * moonVis);
        }

        // 5. Stylized Drifting Anime Clouds
        if (d.y > 0.02) {
            vec2 cUv = d.xz / (d.y + 0.26);
            float c1 = fbm(cUv * 1.15 + vec2(uTime * 0.012, uTime * 0.006));
            float c2 = fbm(cUv * 2.10 + vec2(-uTime * 0.008, uTime * 0.011));
            float cloudN = c1 * 0.65 + c2 * 0.35;
            float thresh = mix(0.56, 0.34, uCloudCover);
            float cloudMask = smoothstep(thresh, thresh + 0.22, cloudN) * smoothstep(0.02, 0.24, d.y);
            // Anime cloud rim lighting from sun/moon
            float rimLight = pow(max(dot(d, uSunDir), 0.0), 4.0) * (1.0 - uNight * 0.7);
            vec3 cCol = uCloudCol + vec3(0.28, 0.20, 0.10) * rimLight;
            col = mix(col, cCol, cloudMask * mix(0.62, 0.88, uCloudCover));
        }

        // 6. Seamless Horizon-to-Fog Blend (zero harsh seam!)
        float fogFade = smoothstep(0.14, -0.05, d.y);
        col = mix(col, uFogCol, fogFade);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
    }
`;

let hour = 10.5;          // 0..24
let weatherIdx = 0;       // index into WEATHERS
let weatherTimer = 95;
let weatherBlend = 0;     // 0 = clear, 1 = active precipitation
let lightningTimer = 14;
let lightningBolt = null; // { x, z, t, dur, seed }
let rainCueTimer = 1.5;
let nightAmount = 0;      // 0..1
let duskAmount = 0;       // 0..1

// Skydome state
let skyMesh = null;
let skyUniforms = null;

// Arcane Mount state
let mounted = false;
let mountMesh = null;
let mountHover = 0;
let mountRoll = 0;
const mountTrail = []; // { x, y, z, age }
let trailAccum = 0;
let lanternList = null;
let uiTimer = 0;
let dockOpen = false;
let dom = null;

function clamp(v, a, b) { return max(a, min(b, v)); }
function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

function loadState() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (raw) {
            if (Number.isFinite(raw.hour)) hour = ((raw.hour % 24) + 24) % 24;
            if (Number.isInteger(raw.weatherIdx) && raw.weatherIdx >= 0 && raw.weatherIdx < WEATHERS.length) {
                weatherIdx = raw.weatherIdx;
            }
        }
        const savedDock = JSON.parse(localStorage.getItem(DOCK_KEY));
        if (typeof savedDock === 'boolean') dockOpen = savedDock;
    } catch {}
}

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            hour: Number(hour.toFixed(2)),
            weatherIdx,
        }));
    } catch {}
}

function saveDock() {
    try { localStorage.setItem(DOCK_KEY, JSON.stringify(dockOpen)); } catch {}
}

export function isMounted() { return mounted; }
export function getMountSpeedMult() { return mounted ? 1.75 : 1.0; }
export function getNightFactor() { return nightAmount; }

/**
 * Drive the live Vilarrubra Skydome, fog & lights during the Title Screen (smoothly lerped per hero mood).
 */
export function syncCoverSky(camPos, mood, t, dt = 0.016) {
    if (!g.scene) return;
    const sky = ensureSkyDome();
    const k = min(1, dt * 3.2);
    const dusk = mood?.dusk ?? 0.78;
    const night = mood?.night ?? 0.12;
    const clouds = mood?.clouds ?? 0.34;

    if (sky && skyUniforms) {
        sky.visible = true;
        if (camPos) sky.position.copy(camPos);
        cWorkZen.copy(cZenDay).lerp(cZenDusk, dusk * 0.92).lerp(cZenNight, night);
        cWorkHor.copy(cHorDay).lerp(cHorDusk, dusk * 0.90).lerp(cHorNight, night);
        cWorkCloud.copy(cCloudDay).lerp(cCloudDusk, dusk * 0.92).lerp(cCloudNight, night);
        if (mood?.tint) {
            cWorkSky.setHex(mood.tint);
            cWorkZen.lerp(cWorkSky, 0.22);
            cWorkHor.lerp(cWorkSky, 0.16);
        }
        skyUniforms.uZenith.value.lerp(cWorkZen, k);
        skyUniforms.uHorizon.value.lerp(cWorkHor, k);
        skyUniforms.uFogCol.value.lerp(cWorkHor, k);
        skyUniforms.uCloudCol.value.lerp(cWorkCloud, k);
        vSkySun.set(mood?.sunX ?? -0.25, mood?.sunY ?? 0.16, -0.92).normalize();
        skyUniforms.uSunDir.value.lerp(vSkySun, k).normalize();
        skyUniforms.uTime.value = t;
        skyUniforms.uNight.value += (night - skyUniforms.uNight.value) * k;
        skyUniforms.uDusk.value += (dusk - skyUniforms.uDusk.value) * k;
        skyUniforms.uCloudCover.value += (clouds - skyUniforms.uCloudCover.value) * k;
    }

    if (g.scene.fog) {
        g.scene.fog.near = 26;
        g.scene.fog.far = 68;
        if (skyUniforms) g.scene.fog.color.copy(skyUniforms.uFogCol.value);
    }
    if (g.scene.background && skyUniforms) {
        g.scene.background.copy(skyUniforms.uFogCol.value);
    }

    const lights = g.lights;
    if (lights) {
        cWorkSun.copy(cSunDay).lerp(cSunDusk, dusk * 0.90).lerp(cSunNight, night);
        cWorkHemi.copy(cHemiDay).lerp(cHemiDusk, dusk * 0.72).lerp(cHemiNight, night * 0.85);
        cWorkGrnd.copy(cGrndDay).lerp(cGrndDusk, dusk * 0.65).lerp(cGrndNight, night * 0.80);
        cWorkRim.setHex(mood?.rim ?? 0xffe2b0);
        lights.sun.position.set(mood?.sunX ? mood.sunX * 12 : -5, 9 - dusk * 2.5, 8);
        lights.sun.color.lerp(cWorkSun, k);
        lights.sun.intensity += ((2.15 * (1 - night * 0.45)) - lights.sun.intensity) * k;
        lights.hemi.color.lerp(cWorkHemi, k);
        lights.hemi.groundColor.lerp(cWorkGrnd, k);
        lights.hemi.intensity += ((1.82 * (1 - night * 0.35)) - lights.hemi.intensity) * k;
        lights.rim.color.lerp(cWorkRim, k);
        lights.rim.intensity += (1.18 - lights.rim.intensity) * k;
        if (g._waterUniforms?.uSunDir) {
            g._waterUniforms.uSunDir.value.copy(vSkySun);
            if (g._seaUniforms?.uSunDir) g._seaUniforms.uSunDir.value.copy(vSkySun);
        }
    }
}

function ensureSkyDome() {
    if (skyMesh || !g.scene) return skyMesh;
    skyUniforms = {
        uZenith:     { value: cZenDay.clone() },
        uHorizon:    { value: cHorDay.clone() },
        uFogCol:     { value: cHorDay.clone() },
        uCloudCol:   { value: cCloudDay.clone() },
        uSunDir:     { value: vSkySun.clone() },
        uTime:       { value: 0 },
        uNight:      { value: 0 },
        uDusk:       { value: 0 },
        uCloudCover: { value: 0.25 },
    };
    const mat = new THREE.ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
    });
    skyMesh = new THREE.Mesh(new THREE.SphereGeometry(62, 24, 16), mat);
    skyMesh.name = 'Skydome';
    skyMesh.renderOrder = -10;
    skyMesh.frustumCulled = false;
    g.scene.add(skyMesh);
    return skyMesh;
}

/**
 * Build the sculpted 3D Arcane Eclipse Hoverboard (1 draw call, cel-shaded!).
 */
function buildArcaneBoard() {
    const root = new THREE.Group();
    root.name = 'MontariaArcana';
    const f = new Form();
    const obs = 0x1b1530, deck = 0x2c2248, gold = 0xffcf5a, cyan = 0x6ef2ff, violet = 0xc574ff;

    f.loft(obs, [
        [0.00, 0.30, 0.72, 0, 0, gold],
        [0.05, 0.34, 0.78, 0, 0, deck],
        [0.09, 0.28, 0.68, 0, 0, obs],
    ], 12);
    f.gem(gold, 0, 0.055, 0.86, 0.16, 0.05, 0.24)
     .gem(cyan, 0, 0.075, 0.56, 0.11, 0.04, 0.22);
    for (const s of [-1, 1]) {
        f.gem(gold, s * 0.26, 0.05, -0.58, 0.10, 0.05, 0.32, s * 0.22)
         .gem(violet, s * 0.22, 0.04, -0.78, 0.07, 0.06, 0.16);
        f.rod(cyan, [s * 0.22, 0.085, 0.45], [s * 0.24, 0.085, -0.45], 0.016, 0.014, 6);
    }
    f.ring(gold, 0, 0.095, 0.02, 0.22, 0.018, PI / 2, 0, 20)
     .gem(cyan, 0, 0.095, 0.02, 0.09, 0.03, 0.14);

    f.mount(root, animePaint(), 'PranchaEclipse');
    root.visible = false;
    return root;
}

function ensureMountMesh() {
    if (!mountMesh && g.scene) {
        mountMesh = buildArcaneBoard();
        g.scene.add(mountMesh);
    }
    return mountMesh;
}

export function dismount(silent = false) {
    if (!mounted) return;
    mounted = false;
    g.mounted = false;
    if (mountMesh) mountMesh.visible = false;
    if (!silent) cue('close');
    syncLivingUI();
}

export function toggleMount() {
    if (!g.P || !g.started || g.ccOpen || g.optionsOpen || g.journalOpen || g.forgeOpen || g.towerDraftOpen) return;
    if (mounted) {
        dismount(false);
        showFloatingText(g.P, 'A pé', '#e6dcfa');
        return;
    }
    const inRecentFight = g.t - (g.P.lastFight ?? -20) < 2.5;
    if (g.towerActive) {
        cue('deny');
        const v = document.getElementById('verdict');
        if (v) { v.textContent = 'Montaria indisponível dentro da Torre do Eclipse'; g.hintUntil = g.t + 1.5; }
        return;
    }
    if (inRecentFight || g.tgt || g.P.dash) {
        cue('deny');
        const v = document.getElementById('verdict');
        if (v) { v.textContent = 'Saia de combate para invocar a Montaria Arcana!'; g.hintUntil = g.t + 1.5; }
        return;
    }

    ensureMountMesh();
    mounted = true;
    g.mounted = true;
    mountHover = 0.42;
    if (mountMesh) mountMesh.visible = true;
    play('replay', g.P, g.P, 1.0);
    zoomPunch(-0.06);
    shake(0.10, 0.10);
    showFloatingText(g.P, '✦ MONTARIA ARCANA (+75% VEL)', '#7cf5ff', 'heavy');
    syncLivingUI();
}

function cycleTimeOfDay() {
    let next = TIME_PRESETS.find(p => p.hour > hour + 0.6) || TIME_PRESETS[0];
    hour = next.hour;
    saveState();
    cue('click');
    const v = document.getElementById('verdict');
    if (v) {
        v.textContent = `⏳ Período alterado para ${next.label} (${formatClock(hour)})`;
        g.hintUntil = g.t + 1.6;
    }
    syncLivingUI();
}

function cycleWeather() {
    weatherIdx = (weatherIdx + 1) % WEATHERS.length;
    const w = WEATHERS[weatherIdx];
    weatherTimer = w.dur[0] + Math.random() * (w.dur[1] - w.dur[0]);
    saveState();
    cue('click');
    const v = document.getElementById('verdict');
    if (v) {
        v.textContent = `${w.icon} Clima alterado para ${effectiveWeatherLabel()}`;
        g.hintUntil = g.t + 1.6;
    }
    syncLivingUI();
}

function formatClock(h) {
    const hh = Math.floor(h) % 24;
    const mm = Math.floor((h - Math.floor(h)) * 60);
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function currentZone() {
    return g.P && g.ZN[g.P.tx] ? g.ZN[g.P.tx][g.P.tz] : 0;
}

function effectiveWeatherLabel() {
    const w = WEATHERS[weatherIdx];
    const z = currentZone();
    if ((w.id === 'rain' || w.id === 'storm') && z === 9) return 'Nevasca';
    if ((w.id === 'rain' || w.id === 'storm') && z === 10) return 'Temp. Areia';
    if ((w.id === 'rain' || w.id === 'storm') && z === 11) return 'Chuva Brasas';
    return w.label;
}

function timeIcon() {
    if (hour >= 19.2 || hour < 5.3) return '🌙';
    if ((hour >= 16.8 && hour < 19.2) || (hour >= 5.3 && hour < 7.2)) return '🌇';
    return '☀';
}

function ensureDOM() {
    if (dom) return dom;
    if (typeof document === 'undefined') return null;
    const ov = document.getElementById('ov');
    if (!ov) return null;

    // 1. Living World controls
    const box = document.createElement('div');
    box.id = 'livingBar';
    box.innerHTML = `
        <button id="timeBtn" type="button" title="Avançar período do dia (Manhã / Pôr do Sol / Noite)">
            <span id="timeIco">☀</span><b id="timeTxt">10:30</b>
        </button>
        <button id="weatherBtn" type="button" title="Trocar clima dinâmico (Limpo / Brisa / Chuva / Tempestade)">
            <span id="weatherIco">☀</span><b id="weatherTxt">Limpo</b>
        </button>
        <button id="mountBtn" type="button" title="Invocar/Guardar Montaria Arcana (+75% Velocidade · Tecla Z)">
            <span>✦</span><b id="mountTxt">Montaria</b>
        </button>
    `;
    box.querySelector('#timeBtn').onclick = (e) => { e.stopPropagation(); cycleTimeOfDay(); };
    box.querySelector('#weatherBtn').onclick = (e) => { e.stopPropagation(); cycleWeather(); };
    box.querySelector('#mountBtn').onclick = (e) => { e.stopPropagation(); toggleMount(); };

    // 2. Collapsible Right-Side Quick Dock grouping Tower, Forge, Camera & Living World!
    const dock = document.createElement('div');
    dock.id = 'quickDock';
    dock.classList.toggle('open', dockOpen);
    dock.innerHTML = `
        <button id="quickDockToggle" type="button" aria-expanded="${dockOpen}" title="Abrir/Recolher menu rápido (Torre, Forja, Câmera, Clima e Montaria)">
            <span class="qd-ico" id="qdSky">☀</span>
            <b id="qdClock">10:30</b>
            <i class="qd-dot" id="qdAlert" hidden></i>
            <span class="qd-lbl">Menu</span>
            <em class="qd-chev">▾</em>
        </button>
        <div id="quickDockBody">
            <div class="qd-row" id="qdRowMain"></div>
        </div>
    `;
    const toggleBtn = dock.querySelector('#quickDockToggle');
    const body = dock.querySelector('#quickDockBody');
    const rowMain = dock.querySelector('#qdRowMain');

    toggleBtn.onclick = (e) => {
        e.stopPropagation();
        dockOpen = !dockOpen;
        dock.classList.toggle('open', dockOpen);
        toggleBtn.setAttribute('aria-expanded', String(dockOpen));
        saveDock();
        cue('click');
    };

    // Adopt Tower, Anime Duels, Island Quests & Forge cleanly inside #quickDockBody
    for (const id of ['towerBtn', 'duelBtn', 'grindBtn', 'forgeBtn']) {
        const el = document.getElementById(id);
        if (el) rowMain.appendChild(el);
    }
    const camBar = document.getElementById('camBar');
    if (camBar) body.appendChild(camBar);
    body.appendChild(box);
    ov.appendChild(dock);

    dom = {
        dock,
        toggleBtn,
        qdSky: dock.querySelector('#qdSky'),
        qdClock: dock.querySelector('#qdClock'),
        qdAlert: dock.querySelector('#qdAlert'),
        box,
        timeIco: box.querySelector('#timeIco'),
        timeTxt: box.querySelector('#timeTxt'),
        weatherIco: box.querySelector('#weatherIco'),
        weatherTxt: box.querySelector('#weatherTxt'),
        mountBtn: box.querySelector('#mountBtn'),
        mountTxt: box.querySelector('#mountTxt'),
    };
    syncLivingUI();
    return dom;
}

function syncLivingUI() {
    const d = ensureDOM();
    if (!d) return;
    const w = WEATHERS[weatherIdx];
    const z = currentZone();
    const tIco = timeIcon();
    const clk = formatClock(hour);
    d.timeIco.textContent = tIco;
    d.timeTxt.textContent = clk;
    d.qdSky.textContent = tIco;
    d.qdClock.textContent = clk;
    d.weatherIco.textContent = (w.id === 'rain' || w.id === 'storm') && z === 9 ? '❄' : w.icon;
    d.weatherTxt.textContent = effectiveWeatherLabel();
    d.mountBtn.classList.toggle('on', mounted);
    d.mountTxt.textContent = mounted ? 'Planando' : 'Montaria';

    // Show subtle indicator dot on collapsed toggle if Forge can upgrade or Mount/Shift-Lock is active
    const forgeReady = document.getElementById('forgeBtn')?.classList.contains('can-forge');
    d.qdAlert.hidden = !(forgeReady || mounted || g.shiftLock);
    d.dock.classList.toggle('has-alert', Boolean(forgeReady));
}

export function initLivingWorld() {
    loadState();
    ensureSkyDome();
    ensureMountMesh();
    ensureDOM();
    g._toggleMount = toggleMount;
    g._dismount = dismount;
    syncLivingUI();
}

/**
 * Update Day/Night lighting, Skydome, Dynamic Weather, and Arcane Mount hover physics every frame.
 */
export function updateLivingWorld(dt) {
    if (!g.scene) return;

    // 1. Advance Day/Night clock (paused only in Character Creator)
    if (g.started && !g.ccOpen) {
        hour = (hour + (dt / DAY_DURATION_SEC) * 24) % 24;
    }

    // Compute smooth Day / Dusk / Night weights
    const sunElev = sin(((hour - 6) / 24) * TAU); // +1 at 12:00, 0 at 6:00 & 18:00, -1 at 0:00
    nightAmount = smoothstep(0.12, -0.22, sunElev);
    duskAmount = max(0, 1 - abs(sunElev - 0.04) / 0.34) * (1 - nightAmount * 0.55);

    // 2. Dynamic Weather state timer
    if (g.started && !g.ccOpen) {
        weatherTimer -= dt;
        if (weatherTimer <= 0) {
            const roll = Math.random();
            weatherIdx = roll < 0.44 ? 0 : roll < 0.68 ? 1 : roll < 0.88 ? 2 : 3;
            const w = WEATHERS[weatherIdx];
            weatherTimer = w.dur[0] + Math.random() * (w.dur[1] - w.dur[0]);
            syncLivingUI();
        }
    }

    const wId = WEATHERS[weatherIdx].id;
    const targetWet = wId === 'storm' ? 1.0 : wId === 'rain' ? 0.65 : 0;
    weatherBlend += (targetWet - weatherBlend) * min(1, dt * 0.9);

    // 3. Modulate Scene Lights (Sun / Moon orbit + Hemisphere + Rim)
    const az = ((hour - 6) / 24) * TAU;
    vSkySun.set(cos(az) * cos(sunElev * 0.65), sunElev, sin(az * 0.5) * 0.48 + 0.32).normalize();

    const lights = g.lights;
    if (lights) {
        const elevY = max(2.8, abs(sunElev) * 13.5 + 2.2);
        const dirSign = sunElev >= -0.05 ? 1 : -1;
        lights.sun.position.set(cos(az) * 11 * dirSign, elevY, sin(az * 0.5) * 7 + 4);

        cWorkSun.copy(cSunDay).lerp(cSunDusk, duskAmount * 0.92).lerp(cSunNight, nightAmount);
        cWorkHemi.copy(cHemiDay).lerp(cHemiDusk, duskAmount * 0.72).lerp(cHemiNight, nightAmount * 0.88);
        cWorkGrnd.copy(cGrndDay).lerp(cGrndDusk, duskAmount * 0.7).lerp(cGrndNight, nightAmount * 0.85);
        cWorkRim.copy(cRimDay).lerp(cRimNight, nightAmount);

        const stormDim = 1 - weatherBlend * 0.24;
        lights.sun.color.copy(cWorkSun);
        lights.sun.intensity = ((1.92 * (1 - nightAmount * 0.56)) + duskAmount * 0.18) * stormDim;

        lights.hemi.color.copy(cWorkHemi);
        lights.hemi.groundColor.copy(cWorkGrnd);
        lights.hemi.intensity = (1.76 * (1 - nightAmount * 0.44)) * (1 - weatherBlend * 0.15);

        lights.rim.color.copy(cWorkRim);
        lights.rim.intensity = 0.82 + nightAmount * 0.35 + duskAmount * 0.25;

        if (g._waterUniforms?.uSunDir) {
            vSunDir.copy(lights.sun.position).normalize();
            g._waterUniforms.uSunDir.value.copy(vSunDir);
            if (g._seaUniforms?.uSunDir) g._seaUniforms.uSunDir.value.copy(vSunDir);
        }
    }

    // 4. Modulate Sky & Fog color cleanly over current biome color (skip deep Cave)
    const zone = currentZone();
    if (zone !== 6 && g.scene.background && g.scene.fog) {
        cWorkSky.copy(g.scene.background);
        if (duskAmount > 0.02) cWorkSky.lerp(cSkyDusk, duskAmount * 0.58);
        if (nightAmount > 0.02) cWorkSky.lerp(cSkyNight, nightAmount * 0.76);
        if (weatherBlend > 0.02) {
            cWorkSky.lerp(wId === 'storm' ? cSkyStorm : cSkyRain, weatherBlend * 0.42);
        }
        g.scene.background.copy(cWorkSky);
        g.scene.fog.color.copy(cWorkSky);
    }

    // 5. Sync 1-Draw-Call GLSL Skydome (centered on camera, hidden inside Cave)
    const sky = ensureSkyDome();
    if (sky && skyUniforms) {
        sky.visible = zone !== 6;
        if (sky.visible) {
            if (g.camera) sky.position.copy(g.camera.position);
            cWorkZen.copy(cZenDay).lerp(cZenDusk, duskAmount * 0.92).lerp(cZenNight, nightAmount);
            cWorkHor.copy(cHorDay).lerp(cHorDusk, duskAmount * 0.90).lerp(cHorNight, nightAmount);
            cWorkCloud.copy(cCloudDay).lerp(cCloudDusk, duskAmount * 0.92).lerp(cCloudNight, nightAmount);
            if (weatherBlend > 0.02) {
                cWorkZen.lerp(cSkyStorm, weatherBlend * 0.62);
                cWorkHor.lerp(wId === 'storm' ? cSkyStorm : cSkyRain, weatherBlend * 0.58);
                cWorkCloud.lerp(cCloudStorm, weatherBlend * 0.65);
            }
            skyUniforms.uZenith.value.copy(cWorkZen);
            skyUniforms.uHorizon.value.copy(cWorkHor);
            skyUniforms.uFogCol.value.copy(g.scene.fog ? g.scene.fog.color : cWorkHor);
            skyUniforms.uCloudCol.value.copy(cWorkCloud);
            skyUniforms.uSunDir.value.copy(vSkySun);
            skyUniforms.uTime.value = g.t;
            skyUniforms.uNight.value = nightAmount;
            skyUniforms.uDusk.value = duskAmount;
            skyUniforms.uCloudCover.value = wId === 'storm' ? 0.92 : wId === 'rain' ? 0.72 : wId === 'wind' ? 0.44 : 0.26;
        }
    }

    // 6. Storm Lightning & Rain Audio Cues
    if (wId === 'storm' && zone !== 6 && g.started && !g.ccOpen) {
        lightningTimer -= dt;
        if (lightningTimer <= 0 && g.P) {
            lightningTimer = 9 + Math.random() * 14;
            const ang = Math.random() * TAU;
            const d = 8 + Math.random() * 7;
            lightningBolt = {
                x: g.P.x + cos(ang) * d,
                z: g.P.z + sin(ang) * d,
                t: 0,
                dur: 0.38,
                seed: Math.random() * 999,
            };
            screenFlash('dodge', 0.42, 3.6);
            shake(0.14, 0.16);
            cue('kn1', { x: lightningBolt.x, z: lightningBolt.z }, 0.38);
        }
    }
    if (lightningBolt) {
        lightningBolt.t += dt;
        if (lightningBolt.t >= lightningBolt.dur) lightningBolt = null;
    }

    if ((wId === 'rain' || wId === 'storm') && zone !== 6 && zone !== 9 && g.started && !g.ccOpen) {
        rainCueTimer -= dt;
        if (rainCueTimer <= 0 && g.P) {
            rainCueTimer = wId === 'storm' ? 0.85 : 1.45;
            cue('drop', { x: g.P.x + (Math.random() - 0.5) * 6, z: g.P.z + (Math.random() - 0.5) * 6 }, wId === 'storm' ? 0.45 : 0.28);
        }
    }

    // 7. Arcane Mount auto-dismount on combat + smooth 3D hoverboard tracking
    const p = g.P;
    if (mounted && p) {
        if (g.towerActive || g.tgt || p.at > 0 || p.dash || (g.t - (p.lastFight ?? -20) < 0.25)) {
            dismount(true);
        } else {
            const groundY = g.getHeightAt(p.x, p.z);
            const bob = 0.40 + sin(g.t * 4.4) * 0.065;
            mountHover += (bob - mountHover) * min(1, dt * 12);
            p.mesh.position.y = groundY + mountHover;

            const bm = ensureMountMesh();
            if (bm) {
                bm.visible = p.mesh.visible;
                bm.position.set(p.x, groundY + mountHover - 0.08, p.z);
                bm.rotation.y = p.mesh.rotation.y;
                const tiltGoal = clamp((p.spd || 0) * 0.032, 0, 0.22);
                mountRoll += (tiltGoal - mountRoll) * min(1, dt * 8);
                bm.rotation.x = mountRoll;
            }

            trailAccum += dt;
            if ((p.spd || 0) > 0.35 && trailAccum >= 0.035) {
                trailAccum = 0;
                mountTrail.push({ x: p.x, y: groundY + mountHover - 0.05, z: p.z, age: 0 });
                if (mountTrail.length > 22) mountTrail.shift();
            }
        }
    }

    for (let i = mountTrail.length - 1; i >= 0; i--) {
        mountTrail[i].age += dt;
        if (mountTrail[i].age > 0.58) mountTrail.splice(i, 1);
    }

    // 8. Refresh HUD clock & dock badge 2x per second
    uiTimer -= dt;
    if (uiTimer <= 0) {
        uiTimer = 0.5;
        syncLivingUI();
    }
}

/**
 * Render Night Lantern Halos, Fireflies, Dynamic Rain/Snow/Wind/Lightning & Arcane Mount Trail in Brush (0 draw calls!).
 */
export function renderLivingWorldFX(brush, t, density = 1) {
    const p = g.P;
    if (!p) return;
    const zone = currentZone();
    const wId = WEATHERS[weatherIdx].id;

    // 1. Warm Night Lantern Halos across Vilarrubra & roads!
    if (nightAmount > 0.14 || duskAmount > 0.25) {
        lanternList ??= g.OB.filter(o => o.t === 'lantern' || o.t === 'lamp' || o.t === 'torch' || o.t === 'fire');
        const strength = max(nightAmount, duskAmount * 0.65);
        for (let i = 0; i < lanternList.length; i++) {
            const o = lanternList[i];
            if (abs(o.x - p.x) > 13 || abs(o.z - p.z) > 13) continue;
            const y = g.getHeightAt(o.x, o.z) + (o.t === 'fire' ? 0.52 : o.t === 'torch' ? 1.52 : 1.85);
            const pulse = 0.88 + 0.12 * sin(t * 5.2 + o.x * 1.7);
            brush.glow(o.x, y, o.z, (0.95 + strength * 0.85) * pulse, 0xffaa38, 0.34 * strength);
            brush.star(o.x, y, o.z, 0.22 * strength * pulse, 0xfff0b0, 0.78 * strength);
        }

        // Drifting Night Fireflies (Vaga-lumes)
        if (density && nightAmount > 0.2 && (wId === 'clear' || wId === 'wind') && zone !== 6 && zone !== 9) {
            const count = Math.round(16 * density);
            for (let i = 0; i < count; i++) {
                const seed = i * 7.13 + 1.9;
                const a = t * 0.45 + seed;
                const rad = 2.2 + (i % 6) * 1.35;
                const fx = p.x + cos(a) * rad + sin(t * 1.4 + i) * 0.9;
                const fz = p.z + sin(a * 0.83) * rad + cos(t * 1.2 + i) * 0.9;
                const fy = g.getHeightAt(fx, fz) + 0.55 + (i % 4) * 0.45 + sin(t * 2.5 + seed) * 0.3;
                const blink = max(0, sin(t * 3.1 + seed * 2.3)) * nightAmount;
                if (blink < 0.08) continue;
                brush.glow(fx, fy, fz, 0.16, i % 3 ? 0xc8ff68 : 0xffe478, blink * 0.85);
            }
        }
    }

    // 2. Dynamic Weather Particles
    if (density && zone !== 6) {
        if (wId === 'rain' || wId === 'storm') {
            const storm = wId === 'storm';
            const snow = zone === 9;
            const sand = zone === 10;
            const ember = zone === 11;
            const count = Math.round((storm ? 42 : 24) * density);
            const speed = snow ? 0.55 : storm ? 2.5 : 1.85;
            const windX = storm ? 1.45 : snow ? 0.65 : 0.55;

            for (let i = 0; i < count; i++) {
                const seed = i * 19.37 + 3.1;
                const ph = (t * speed + abs(sin(seed)) * 13) % 1;
                const ox = sin(seed * 2.7) * 9.5;
                const oz = cos(seed * 3.1) * 9.5;
                const x = p.x + ox + (1 - ph) * windX;
                const z = p.z + oz + (1 - ph) * 0.35;
                const gy = g.getHeightAt(x, z);
                const y = gy + (1 - ph) * 7.2;
                const alpha = sin(ph * PI) * (storm ? 0.82 : 0.62);

                if (snow) {
                    brush.diamond(x + sin(t * 3 + i) * 0.3, y, z, 0.065, 0.065, 0xf2fbff, alpha, t * 2 + i, true);
                } else if (sand) {
                    brush.line(x, gy + 0.3 + ph * 3.2, z, x + 0.75, gy + 0.4 + ph * 3.2, z + 0.25, 0.032, 0xf2c272, alpha * 0.7, 0.1);
                } else if (ember) {
                    const ey = gy + 0.2 + ph * 5.2;
                    brush.diamond(x, ey, z, 0.045, 0.095, i % 2 ? 0xff6b2b : 0xffd25a, alpha, 0, true);
                } else {
                    brush.line(x, y, z, x + windX * 0.22, y + (storm ? 0.78 : 0.56), z + 0.08, storm ? 0.018 : 0.014, 0xb8e6ff, alpha, 0.05);
                    if (ph > 0.86 && i % 3 === 0) {
                        const sp = (ph - 0.86) / 0.14;
                        brush.arc(x, z, 0.06, 0.06 + sp * 0.32, 0.014, 0xc9f0ff, (1 - sp) * 0.65, 0, TAU, 0, 10);
                    }
                }
            }
        } else if (wId === 'wind') {
            const count = Math.round(14 * density);
            for (let i = 0; i < count; i++) {
                const seed = i * 11.7;
                const ph = (t * 0.55 + abs(sin(seed)) * 7) % 1;
                const x = p.x - 6 + ph * 12;
                const z = p.z + sin(seed * 2.1) * 7 + sin(ph * 6 + i) * 0.6;
                const y = g.getHeightAt(x, z) + 0.5 + (i % 4) * 0.65 + sin(ph * PI * 2) * 0.28;
                const a = sin(ph * PI) * 0.72;
                if (i % 3 === 0) {
                    brush.line(x, y, z, x - 0.95, y - 0.06, z - 0.2, 0.022, 0xd8f6ff, a * 0.6, 0.15, true);
                } else {
                    brush.diamond(x, y, z, 0.065, 0.04, zone === 0 ? 0xffa6c4 : 0xffe48c, a, t * 4 + i, true);
                }
            }
        }
    }

    // 3. Storm Lightning Bolt in Sky
    if (lightningBolt) {
        const u = lightningBolt.t / lightningBolt.dur;
        const fade = 1 - u;
        const gy = g.getHeightAt(lightningBolt.x, lightningBolt.z);
        brush.bolt(lightningBolt.x, gy + 11.5, lightningBolt.z, lightningBolt.x, gy + 0.2, lightningBolt.z, 0.09, 0xd6f4ff, fade, 9, 0.65, lightningBolt.seed);
        brush.glow(lightningBolt.x, gy + 0.8, lightningBolt.z, 2.2 * fade, 0x9ceeff, fade * 0.65);
    }

    // 4. Arcane Mount Hover Thruster & Luminous Trail
    if (mounted) {
        const y = p.mesh.position.y - 0.06;
        brush.arc(p.x, p.z, 0.10, 0.68 + 0.06 * sin(t * 7), 0.032, 0x6ef2ff, 0.78, t * 3.2, PI * 1.5, 0, 18, true, true);
        brush.glow(p.x, y, p.z, 0.55, 0xc574ff, 0.42);
    }
    if (mountTrail.length >= 2) {
        for (let i = 1; i < mountTrail.length; i++) {
            const a = mountTrail[i - 1], b = mountTrail[i];
            const fade = max(0, 1 - b.age / 0.58);
            if (fade <= 0.02) continue;
            brush.line(a.x, a.y, a.z, b.x, b.y, b.z, 0.075 * fade, i % 2 ? 0x6ef2ff : 0xc574ff, fade * 0.78, 0.05, true);
            brush.line(a.x, a.y + 0.02, a.z, b.x, b.y + 0.02, b.z, 0.026 * fade, 0xffffff, fade * 0.65, 0.05, true);
        }
    }
}
