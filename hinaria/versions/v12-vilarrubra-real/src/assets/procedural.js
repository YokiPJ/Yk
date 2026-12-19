/**
 * Procedural Assets - Textures, Geometries, Materials
 * All generated at runtime, no external assets needed
 */

import * as THREE from 'three';
import { buildEnvironment } from './v6Environment.js';
import { CONFIG } from '../core/config.js';
import { gameState } from '../core/gameState.js';

// Texture cache
const textureCache = new Map();

// Create a procedural canvas texture
function createCanvasTexture(name, width, height, drawFn) {
    // Support calling with (name, width, drawFn) where height defaults to width
    if (typeof height === 'function') {
        drawFn = height;
        height = width;
    }
    if (textureCache.has(name)) return textureCache.get(name);
    
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    // Opaque base prevents unpainted texels from turning black on solid meshes.
    ctx.fillStyle = '#e8e4dc';
    ctx.fillRect(0, 0, width, height);
    drawFn(ctx, width, height);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    textureCache.set(name, texture);
    return texture;
}

// Grayscale helper
const gy = (v) => `rgb(${v},${v},${v})`;
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const rnd = (a, b) => a + Math.random() * (b - a);

// Speckle noise
function speckle(ctx, w, count, minVal, maxVal) {
    for (let i = 0; i < count; i++) {
        ctx.fillStyle = gy(ri(minVal, maxVal));
        ctx.fillRect(ri(0, w - 1), ri(0, w - 1), ri(1, 3), ri(1, 3));
    }
}

// Lines
function lines(ctx, w, count, color, horizontal) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
        if (horizontal) ctx.fillRect(0, ri(0, w - 1), w, 1);
        else ctx.fillRect(ri(0, w - 1), 0, 1, w);
    }
}

// Initialize all procedural textures
export function initTextures() {
    const W = 64;
    
    // Grass/ground base
    gameState.TXM[0x8b6b4a] = createCanvasTexture('wood', 64, (ctx, w) => {
        for (let j = 0; j < 8; j++) {
            ctx.fillStyle = gy(ri(205, 250));
            ctx.fillRect(0, j * 8, w, 8);
            ctx.fillStyle = 'rgba(0,0,0,.5)';
            ctx.fillRect(0, j * 8 + 7, w, 1);
            ctx.fillRect(ri(0, w), j * 8, 1, 7);
        }
        speckle(ctx, w, 300, 150, 230);
    });
    
    // Roof tiles
    gameState.TXM[0x7a2e24] = createCanvasTexture('roof', 64, (ctx, w) => {
        for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) {
            const o = j % 2 * 4;
            ctx.fillStyle = gy(ri(175, 255));
            ctx.fillRect(i * 8 + o, j * 8, 7, 7);
            ctx.fillStyle = 'rgba(0,0,0,.4)';
            ctx.fillRect(i * 8 + o, j * 8 + 7, 8, 1);
        }
    });
    
    // Stone bricks
    gameState.TXM[0x5a3b22] = createCanvasTexture('stone', 64, (ctx, w) => {
        lines(ctx, w, 40, 'rgba(0,0,0,.28)');
        lines(ctx, w, 25, 'rgba(255,255,255,.3)');
        speckle(ctx, w, 200, 150, 230);
    });
    
    // Leaves
    gameState.TXM[0x2f6a2f] = gameState.TXM[0x3a7d36] = gameState.TXM[0x4a9444] = gameState.TXM[0x3f7a35] = 
        createCanvasTexture('leaves', 64, (ctx, w) => {
            for (let i = 0; i < 110; i++) {
                ctx.fillStyle = gy(ri(140, 255));
                ctx.beginPath();
                ctx.arc(ri(0, w), ri(0, w), ri(2, 5), 0, 7);
                ctx.fill();
            }
        });
    
    // Stone wall
    gameState.TXM[0x77736a] = gameState.TXM[0x6b625a] = gameState.TXM[0x7d7a72] = 
        createCanvasTexture('stonewall', 64, (ctx, w) => {
            for (let j = 0; j < 4; j++) {
                let i = -ri(0, 10);
                while (i < w) {
                    const b = ri(12, 24);
                    ctx.fillStyle = gy(ri(175, 245));
                    ctx.fillRect(i, j * 16, b, 16);
                    ctx.strokeStyle = 'rgba(0,0,0,.5)';
                    ctx.strokeRect(i + 0.5, j * 16 + 0.5, b, 16);
                    i += b;
                }
            }
            speckle(ctx, w, 200, 120, 220);
        });
    
    // Light stone
    gameState.TXM[0x7a5230] = createCanvasTexture('lightstone', 64, (ctx, w) => {
        speckle(ctx, w, 480, 192, 240);
        lines(ctx, w, 10, 'rgba(0,0,0,.2)', true);
        lines(ctx, w, 10, 'rgba(0,0,0,.2)', false);
    });
    
    // Metal
    gameState.TXM[0x9aa3ad] = createCanvasTexture('metal', 64, (ctx, w) => {
        ctx.strokeStyle = 'rgba(0,0,0,.55)';
        for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) {
            ctx.beginPath();
            ctx.arc(i * 6 + j % 2 * 3, j * 6 + 3, 2.4, 0, 7);
            ctx.stroke();
        }
    });
    
    // Planks
    gameState.TXM[0xd2d7de] = createCanvasTexture('planks', 64, (ctx, w) => {
        lines(ctx, w, 30, 'rgba(255,255,255,.35)', true);
        lines(ctx, w, 20, 'rgba(0,0,0,.18)', true);
        ctx.fillStyle = 'rgba(0,0,0,.4)';
        for (let j = 0; j < 4; j++) ctx.fillRect(0, j * 16, w, 1);
        ctx.fillRect(0, 0, 1, w);
    });
    
    // Cloth
    gameState.TXM[0x8a2f2f] = gameState.TXM[0x6b7a3a] = gameState.TXM[0x6a2fa8] = gameState.TXM[0x2f7a52] = 
        createCanvasTexture('cloth', 64, (ctx, w) => {
            ctx.fillStyle = 'rgba(0,0,0,.14)';
            for (let i = 0; i < w; i += 2) {
                ctx.fillRect(i, 0, 1, w);
                ctx.fillRect(0, i, w, 1);
            }
            speckle(ctx, w, 200, 200, 255);
        });
    
    // Fern/grass
    gameState.TXM[0x6d625a] = gameState.TXM[0x7a6e65] = 
        createCanvasTexture('fern', 64, (ctx, w) => {
            for (let i = 0; i < 260; i++) {
                ctx.strokeStyle = gy(ri(120, 255));
                const a = ri(0, w), b = ri(0, w);
                ctx.beginPath();
                ctx.moveTo(a, b);
                ctx.lineTo(a + ri(-1, 1), b + ri(3, 6));
                ctx.stroke();
            }
        });
    
    // Default grass
    gameState.GR = createCanvasTexture('grass', 64, (ctx, w) => speckle(ctx, w, 500, 170, 255));
    
    // Water texture
    gameState.WTX = createCanvasTexture('water', 64, (ctx, w) => {
        for (let i = 0; i < 40; i++) {
            ctx.strokeStyle = gy(ri(150, 255));
            ctx.beginPath();
            ctx.arc(ri(0, w), ri(0, w), ri(3, 9), 0, 3);
            ctx.stroke();
        }
    });
    gameState.WTX.repeat.set(1, 1);
    
    // Face textures for character portraits
    const PH = [
        '/assets/ui/portrait_01.jpg',
        '/assets/ui/portrait_02.jpg',
        '/assets/ui/portrait_03.jpg',
        '/assets/ui/portrait_04.jpg',
        '/assets/ui/portrait_05.jpg',
        '/assets/ui/portrait_06.jpg',
        '/assets/ui/portrait_07.jpg',
        '/assets/ui/portrait_08.jpg'
    ];
    
    const PN = ['Retrato 1','Retrato 2','Retrato 3','Retrato 4','Retrato 5','Retrato 6','Retrato 7','Retrato 8'];
    
    PH.forEach((u, i) => {
        document.documentElement.style.setProperty('--p' + i, 'url(' + u + ')');
    });
    
    gameState.FT = PH.map(u => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 128;
        const texture = new THREE.CanvasTexture(canvas);
        const img = new Image();
        img.onload = () => {
            const ctx = canvas.getContext('2d');
            ctx.save();
            ctx.beginPath();
            ctx.arc(64, 64, 62, 0, 7);
            ctx.clip();
            ctx.drawImage(img, 0, 0, 128, 128);
            ctx.restore();
            ctx.lineWidth = 5;
            ctx.strokeStyle = '#e8dcc0';
            ctx.beginPath();
            ctx.arc(64, 64, 61, 0, 7);
            ctx.stroke();
            texture.needsUpdate = true;
        };
        img.src = u;
        return texture;
    });
    
    // Skin tone options
    gameState.SK = [
        { n: 'Claro', s: 0xf0c8a0, h: 0x5a3b22 },
        { n: 'Moreno', s: 0xc58c5a, h: 0x1d1410 },
        { n: 'Escuro', s: 0x7a4a2e, h: 0x111111 },
        { n: 'Ruivo', s: 0xf3d2b8, h: 0xb5471f },
        { n: 'Orc', s: 0x6f9a55, h: null, sc: 1.08 },
    ].concat(PH.map((u, i) => ({ n: PN[i], s: 0xe0b890, h: 0x2b2019, f: i })));
    
    // Armor options
    gameState.AR = [
        { n: 'Túnica', k: '', c: 0, def: 0, cost: 0 },
        { n: 'Couro', k: 'couro', c: 0x7a5230, def: 1, cost: 60 },
        { n: 'Cota de malha', k: 'malha', c: 0x9aa3ad, def: 3, cost: 160 },
        { n: 'Placas', k: 'placas', c: 0xd2d7de, def: 5, cost: 320 },
    ];
}

export const OBJECT_GEOMETRIES = buildEnvironment();

// Materials (lazy-initialized after textures)
let _MATERIALS = null;

export function getMaterials() {
    if (!_MATERIALS) {
        _MATERIALS = {
            vertexColor: new THREE.MeshLambertMaterial({ vertexColors: true }),
            flame: new THREE.MeshBasicMaterial({ color: 0xff9a2a }),
            lamp: new THREE.MeshBasicMaterial({ color: 0xffd36a }),
        };
    }
    return _MATERIALS;
}

// Material map for object types (lazy)
let _TYPE_MATERIALS = null;

export function getTypeMaterials() {
    if (!_TYPE_MATERIALS) {
        const M = getMaterials();
        _TYPE_MATERIALS = {
            lamph: M.lamp,
            torchf: M.flame,
            firef: M.flame,
        };
    }
    return _TYPE_MATERIALS;
}

// Backwards compatibility - these will be initialized on first access
export const MATERIALS = new Proxy({}, {
    get(_, prop) { return getMaterials()[prop]; }
});

export const TYPE_MATERIALS = new Proxy({}, {
    get(_, prop) { return getTypeMaterials()[prop]; }
});

// Initialize all assets
export function initAssets() {
    initTextures();
    
    for (const geometry of Object.values(OBJECT_GEOMETRIES)) geometry.computeBoundingSphere();
}
