import {layCapital,OFFSET} from './capital.js';
import {buildRoyal,animateRoyal,registerRoyal} from './royal.js';
import {expand,relief,protectedTile} from './realms.js';
import {addScenery,landmarks,paintRoads} from './scenery.js';
import { paintSquare } from './plaza.js';
import { buildWaterSystem, updateWaterSystem } from './water.js';
/**
 * World Generation & Management
 * Handles terrain, biomes, objects, collision, pathfinding grid
 */

import * as THREE from 'three';
import { CONFIG } from '../core/config.js';
import { gameState } from '../core/gameState.js';
import { initAssets, OBJECT_GEOMETRIES, MATERIALS, TYPE_MATERIALS } from '../assets/procedural.js';
import { buildVillageHouseV6, buildForgeV6, bridge, cave, chest } from './v6Architecture.js';

// Seeded random for reproducible world
let seed = 11;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rnd = (a, b) => a + R() * (b - a);
export const ri = (a, b) => Math.floor(rnd(a, b + 1));

// World constants
const W = CONFIG.WORLD_SIZE;
const BLK = new Set(['pine','oak','dead','rock','fence','barrel','crate','pillar','wall','well','stall','tent','altar']);

// Height modifiers (hills)
const HS = [[29, 28, 1.4, 10], [58, 30, 1.8, 14]];

// River X position function
const xr = (z) => 33 + 2.2 * Math.sin(z * 0.14);
const ev = (x, z) => ((x - 13) / 11.5) ** 2 + ((z - 12.5) / 10.5) ** 2;
const inV = (x, z) => ev(x, z) < 1;
const isW = (x, z) => Math.abs(x - xr(z)) < 1.5 || ((x - 36) / 6) ** 2 + ((z - 31) / 4.6) ** 2 < 1 || Math.hypot(x - 10, z - 50) < 2.4;
const zoneOf = (x, z) => inV(x, z) ? 0 : x >= 52 && z >= 52 ? 6 : x >= 37 ? (z < 24 ? 4 : 5) : z >= 37 ? 2 : 1;

// Block a tile
function blk(x, z) {
    if (x >= 0 && z >= 0 && x < W && z < W) gameState.B[x][z] = 1;
}

// Add object
function ob(t, x, z, o = {}) {
    gameState.OB.push(Object.assign({ t, x, z, r: 0, s: 1 }, o));
    if (BLK.has(t) && !(o && o.nb)) blk(Math.round(x), Math.round(z));
}

// Add clearing
function clr(x, z, r) { gameState.CLR.push([x, z, r]); }

// Add landmark
function lm(n, x, z, r = 3) { gameState.LM.push({ n, x, z, r, f: 0 }); }

// Add chest
function chs(x, z, g, n) { gameState.CH.push({ x, z, g, n, o: 0 }); blk(x, z); clr(x, z, 2); }

// Add house
function house(x, z, w, d, o = {}) {
    gameState.HO.push(Object.assign({ x, z, w, d }, o));
    for (let i = Math.ceil(x - w / 2 + 0.01); i <= Math.floor(x + w / 2 - 0.01); i++)
        for (let j = Math.ceil(z - d / 2 + 0.01); j <= Math.floor(z + d / 2 - 0.01); j++) blk(i, j);
    clr(x, z + d / 2 + 1, 1.5);
}

// Road drawing
function road(pts, r, ty) {
    for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
        for (let k = 0; k <= n; k++) {
            const px = ax + (bx - ax) * k / n, pz = az + (bz - az) * k / n;
            for (let x = Math.floor(px - r - 1); x <= px + r + 1; x++)
                for (let z = Math.floor(pz - r - 1); z <= pz + r + 1; z++) {
                    if (x < 1 || z < 1 || x >= W - 1 || z >= W - 1 || gameState.G[x][z] === 3) continue;
                    if (Math.hypot(x - px, z - pz) <= r && gameState.G[x][z] !== 2) gameState.G[x][z] = ty;
                }
        }
    }
}

// Vegetation scatter helper
const tint = (a, b) => ri(a, b) * 65793;
const nearClr = (x, z) => gameState.CLR.some(c => Math.hypot(x - c[0], z - c[1]) < c[2]);
const sc = (t, x, z, o) => ob(t, x + rnd(-0.28, 0.28), z + rnd(-0.28, 0.28), Object.assign({ r: R() * 6.28, c: tint(180, 255) }, o));
const FC = [0xff7aa8, 0xfff070, 0xc9a0ff, 0xffffff, 0x8ab4f8];

/**
 * Generate the complete world
 */
export function generateWorld() {
    // Initialize arrays
    for (let x = 0; x < W; x++) {
        gameState.G.push(new Uint8Array(W));
        gameState.ZN.push(new Uint8Array(W));
        gameState.B.push(Array(W).fill(0));
    }
    
    // Base terrain types
    // Preserve the seeded V10 region before connecting the new roads.
    {
    const W=64;
    for (let x = 0; x < W; x++) for (let z = 0; z < W; z++) {
        gameState.ZN[x][z] = zoneOf(x, z);
        if (isW(x, z)) { gameState.G[x][z] = 3; gameState.B[x][z] = 1; }
        if (x === 0 || z === 0 || x === W - 1 || z === W - 1) gameState.B[x][z] = 1;
    }
    
    // Roads
    road([[17, 9], [17, 24]], 0.5, 2);
    road([[17, 24], [18, 30], [20, 36], [22, 42], [22, 45]], 1.1, 1);
    road([[17, 15], [24, 15], [31, 15], [36, 15], [42, 13], [46, 12]], 1.1, 1);
    road([[40, 15], [43, 22], [46, 30], [49, 38], [51, 45], [55, 52], [57, 55]], 1.1, 1);
    road([[24, 15], [26, 20], [24, 26], [27, 31], [22, 34], [21, 36]], 0.9, 1);
    road([[22, 45], [27, 49], [34, 49], [42, 49], [50, 51], [57, 55]], 1.1, 1);
    // Small paths
    road([[10, 14], [7, 13], [6, 10], [7, 8], [6, 7]], 0.6, 1);
    road([[12, 13], [12, 8], [11.5, 7]], 0.6, 1);
    road([[16, 16], [9, 19], [5, 19]], 0.6, 1);
    road([[17, 17], [21, 19]], 0.6, 1);
    road([[21, 15], [21, 13]], 0.6, 1);
    road([[9, 13], [9, 14]], 0.6, 1);
    road([[22, 44], [17, 42], [11, 41]], 0.6, 1);
    road([[11, 43], [14, 47], [14, 52], [9, 56], [6, 60]], 0.6, 1);
    road([[22, 49], [24, 53], [27, 58], [28, 61]], 0.6, 1);
    road([[56, 12], [58, 8], [60, 4.5]], 0.6, 1);
    
    // V3: connect Vilarrubra's square, blacksmith and Yoki with legible walking lanes.
    // Visual terrain paint only: never change collision, NPC/quest coordinates or zones.
    road([[13, 15], [17, 15], [17, 11], [17, 9]], 0.9, 2);
    road([[13, 15], [10, 14], [7, 11], [6, 8], [6, 6]], 0.85, 1);
    road([[13, 16], [12, 19], [12, 21]], 0.65, 1);

    // Bridge areas (water -> land)
    for (const [z0, z1] of [[14, 16], [48, 50]]) {
        let a = 99, b = 0;
        for (let z = z0; z <= z1; z++)
            for (let x = Math.floor(xr(z)) - 3; x <= Math.floor(xr(z)) + 3; x++)
                if (gameState.G[x][z] === 3) { gameState.G[x][z] = 4; gameState.B[x][z] = 0; a = Math.min(a, x); b = Math.max(b, x); }
        gameState.BRG.push({ x0: a, x1: b, z0, z1 });
    }
    
    // Biome fill
    for (let x = 0; x < W; x++) for (let z = 0; z < W; z++)
        if (gameState.G[x][z] === 0) {
            const q = gameState.ZN[x][z];
            gameState.G[x][z] = q === 2 ? 5 : q === 5 ? 6 : q === 6 ? 8 : 0;
        }
    
    // V4: Village composed as distinct neighborhoods, not a few unrelated houses.
    // The central piazza remains centered on the original player spawn (13,15).
    // Streets remain purely visual; obstacles are defined by structures/props below.
    for (let x = 9; x <= 18; x++) for (let z = 12; z <= 19; z++) {
        const corner = (x <= 10 || x >= 17) && (z <= 13 || z >= 18);
        if (!corner && gameState.G[x][z] !== 3 && gameState.G[x][z] !== 4)
            gameState.G[x][z] = 2;
    }
    // Blacksmith's lane, chapel approach, Yoki's lane and the east/south gates.
    for (let x = 15; x <= 19; x++) for (let z = 8; z <= 11; z++)
        if (gameState.G[x][z] !== 3) gameState.G[x][z] = 2;
    road([[13, 14], [12, 11], [11, 8], [11, 7]], 0.9, 2);
    road([[15, 15], [18, 15], [21, 15], [24, 15]], 0.9, 2);
    road([[16, 17], [17, 20], [17, 23], [17, 25]], 0.9, 2);
    road([[11, 14], [8, 12], [7, 10], [6, 7]], 0.8, 1);
    
    // Ruins area
    for (let x = 46; x <= 54; x++) for (let z = 8; z <= 16; z++) if (gameState.G[x][z] !== 1) gameState.G[x][z] = 7;
    for (let x = 59; x <= 61; x++) for (let z = 3; z <= 5; z++) gameState.G[x][z] = 7;
    
    // Cave area
    for (let x = 52; x <= 62; x++) for (let z = 52; z <= 62; z++) {
        if (z < 56) { if (gameState.G[x][z] !== 1) gameState.G[x][z] = 8; continue; }
        const ch = x >= 56 && x <= 60 && z >= 58 && z <= 61;
        const co = x >= 57 && x <= 58 && z <= 57;
        gameState.G[x][z] = 8;
        if (!ch && !co) { gameState.B[x][z] = 1; ob('cliff', x + rnd(-0.2, 0.2), z + rnd(-0.2, 0.2), { s: rnd(1.5, 2.2), sy: rnd(1.3, 2.3), r: R() * 6 }); }
    }
    
    // Shore transition
    for (let x = 1; x < W - 1; x++) for (let z = 1; z < W - 1; z++) {
        const g = gameState.G[x][z];
        if (g !== 0 && g !== 5 && g !== 6) continue;
        let s = 0;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (gameState.G[x + i][z + j] === 3) s = 1;
        if (s) gameState.G[x][z] = 9;
    }
    
    // --- V7 VILARRUBRA: designed neighborhoods, not scattered props. ---
    // Every visual asset and its collision footprint is placed in this pass.
    // Logical NPC coordinates/quest IDs remain exactly where they were.
    const houses = [
        // WEST: warm cottages and smallholdings
        [8.5,11,3,3,{b:0xb99b78,r:0x985441,district:'western cottages'}],
        [5,17.5,3,3,{b:0x9e8665,r:0x765038,district:'western farm'}],
        // EAST: artisanal quarter, clear of the eastbound road
        [22,17.5,3,3,{b:0xc0ad8a,r:0x76564b,district:'artisan quarter'}],
        [22,11,3,3,{b:0xa48d6d,r:0x637b63,district:'eastern workshop'}],
        // SOUTH: tavern facing the civic plaza
        [11,21,4,3,{b:0xb7a07c,r:0x955a3f,district:'south tavern'}],
        // NORTH: chapel, smithing quarter and existing forge
        [11.5,5,4,3,{church:1,b:0xcab99a,r:0x667f9b,district:'chapel'}],
        [21,6.4,2.8,2.6,{b:0xa78e70,r:0x935747,district:'smith quarter'}],
    ];
    for(const [x,z,w,d,style] of houses) house(x,z,w,d,style);

    // A central paved square, unobstructed for the player and quest gatherings.
    // Each entrance points towards the open road, not a fence or a market crate.
    // Farm fencing uses a real gap facing the road.
    function fieldFence(x0,z0,x1,z1,gx,gz) {
        for(let x=x0;x<=x1;x++) for(let z=z0;z<=z1;z++) {
            if((x===x0||x===x1||z===z0||z===z1) && !(x===gx && z===gz))
                ob('fence',x,z,{r:(z===z0||z===z1)?0:Math.PI/2,district:'garden'});
        }
    }
    fieldFence(19,23,23,25,21,23);
    for(let x=20;x<=22;x++) ob('crop',x,24,{district:'east allotment'});
    fieldFence(3,12,7,14,5,14);
    for(let x=4;x<=6;x++) ob('crop',x,13,{district:'west allotment'});

    // Place blocking decoration only on clear cells. Store the district on each
    // object so future iterations can re-layout by zone without touching combat.
    const protectedPoints = [[13,15,2.9],[17,9,1.75],[6,6,1.8],
        [17,12,1.0],[17,15,1.05],[17,18,1.0],[17,23,1.0],
        [21,15,1.0],[24,15,1.0],[7,9,1.0],[10,14,1.0]];
    function villageProp(t,x,z,district,o={}) {
        const blocked = ['barrel','crate','well','stall','fence'].includes(t);
        const cx=Math.round(x),cz=Math.round(z);
        if(blocked && (gameState.B[cx]?.[cz] || protectedPoints.some(([a,b,r]) => Math.hypot(x-a,z-b)<r))) return false;
        if(blocked && t==='stall') {
            // A market stall is 2 tiles wide. Both tiles form its physical base.
            const lx=Math.floor(x),rx=Math.ceil(x), iz=Math.round(z);
            if(gameState.B[lx]?.[iz]||gameState.B[rx]?.[iz]) return false;
            ob(t,x,z,{...o,district,nb:1});blk(lx,iz);blk(rx,iz);return true;
        }
        ob(t,x,z,{...o,district,nb:!blocked||o.nb?1:undefined});
        return true;
    }
    // WATER / COMMERCE: market awnings and well around (not inside) the square.
    villageProp('well',10.5,13.1,'plaza');
    villageProp('stall',15.5,12.1,'north market',{c:0xffd8aa});
    villageProp('stall',10.5,18.4,'south market',{r:Math.PI,c:0xb6cce0});

    // STORAGE: crates and barrels now live in compact building-side depots.
    for(const [x,z] of [[7,14],[8,14],[20,8],[20,9],[6,20],[23,20]])
        villageProp('barrel',x,z,'storage',{r:R()*6});
    for(const [x,z] of [[8,19],[9,19],[15,7],[15,6],[23,21]])
        villageProp('crate',x,z,'storage',{r:R()*6,s:rnd(.85,1.1)});

    // LIGHTING: fully remove the old village 'torch' objects. Low-profile
    // crafted lanterns give each district a consistent medieval visual language.
    const lights = [
        [9,15,'west entry'],[19,12,'east square'],[19,18,'south east'],
        [9,19,'tavern'],[16,21,'south gate'],[23,13,'workshop'],
        [24,18,'east homes'],[15,9,'smith quarter'],[13,9,'chapel lane'],
        [7,8,'yoki garden'],[17,11,'forge approach']
    ];
    for(const [x,z,district] of lights) villageProp('lantern',x,z,district,{nb:1});
    for(const [x,z,r] of [[23,13,-.5],[16,23,.3]])
        villageProp('sign',x,z,'wayfinding',{r,nb:1});

    // Planting beds and orchards sit OUTSIDE travel lanes and the 13,15 spawn.
    for(const [x,z] of [[12,12],[13,12],[14,12],[12,19],[13,19],[14,19],
                         [8,15],[8,17],[19,10],[20,13],[19,19],[7,9]])
        villageProp('flowerbed',x+.12,z+.08,'landscaping',{nb:1,c:FC[ri(0,4)]});
    for(const [x,z] of [[3,8],[3,10],[4,4],[9,3],[17,3],[24,7],
                         [25,10],[25,21],[20,25],[8,24]]) {
        if(!nearClr(x,z) && !gameState.B[x][z])
            villageProp('oak',x,z,'village orchard',{s:.78+R()*.15,c:tint(165,215)});
    }
    for(const [x,z] of [[19.5,14],[19.8,16.2],[6.8,8.1],[7.8,8.4]])
        villageProp('flower',x,z,'garden',{nb:1,c:FC[ri(0,4)],s:1.2});

    // Transition path clearings: ensure the visual paths are not swallowed by
    // the subsequent forest scatter, especially on the southbound quest route.
    for (const [x, z, r] of [[17, 26, 1.6], [17, 29, 1.4], [18, 32, 1.4],
                             [19.5, 35, 1.65], [21, 39, 1.4], [22, 42, 1.5],
                             [22, 45, 2.0], [25, 47, 1.4], [28, 49, 1.5],
                             [30, 15, 1.45], [33, 15, 1.3]]) clr(x, z, r);

    // Narrow visibility corridors lead from the main road into the deep forest.
    // Clearings affect ONLY future procedural vegetation, not placed props.
    for (const [x, z, r] of [
        [20, 36, 1.4], [21, 40, 1.35], [19, 43, 1.25],
        [16, 42, 1.2], [14, 47, 1.2], [13, 51, 1.25],
        [24, 51, 1.1], [26, 55, 1.15]
    ]) clr(x, z, r);

    // --- Ruins ---
    for (let x = 45; x <= 55; x++) for (let z = 7; z <= 17; z++)
        if (x === 45 || x === 55 || z === 7 || z === 17) {
            if ((x === 45 && z >= 11 && z <= 13) || (z === 17 && x >= 49 && x <= 51) || (x === 55 && z >= 11 && z <= 12) || R() < 0.22) continue;
            ob('wall', x, z, { r: (z === 7 || z === 17) ? 0 : Math.PI / 2, sy: rnd(0.35, 1.15) });
        }
    for (const [x, z] of [[47, 9], [53, 9], [47, 15], [53, 15], [50, 15]]) ob('pillar', x, z, { sy: R() < 0.5 ? 1 : rnd(0.35, 0.7) });
    ob('altar', 50, 9, {});
    chs(50, 10, 90, 'Santuário das Ruínas');
    for (const [x, z] of [[44, 10], [44, 14], [48, 18], [52, 18]]) ob('torch', x, z, {});
    for (const [x, z] of [[59, 3], [61, 3], [61, 5]]) ob('pillar', x, z, { sy: rnd(0.5, 1) });
    chs(60, 4, 70, 'Cripta Escondida');
    clr(50, 12, 4); clr(46, 12, 2.5); clr(60, 5, 2.5); clr(57, 8, 0.8);
    
    // --- Dangerous lands ---
    ob('tent', 50, 33, { c: 0xb09a80 });
    ob('tent', 54, 33, { c: 0xb09a80, r: 1 });
    ob('fire', 52, 35, {});
    ob('crate', 50, 36, {});
    ob('crate', 54, 37, { r: 0.4 });
    chs(53, 37, 50, 'Saque dos Trolls');
    clr(52, 35, 3.5);
    
    for (let x = 42; x <= 46; x++) for (let z = 38; z <= 42; z++)
        if ((x === 42 || x === 46 || z === 38 || z === 42) && !(x === 44 && z === 42) && !(x === 42 && z === 40) && R() > 0.15)
            ob('wall', x, z, { r: (z === 38 || z === 42) ? 0 : Math.PI / 2, sy: rnd(0.5, 1.3) });
    ob('pillar', 44, 40, { sy: 1 });
    clr(44, 40, 2.2);
    ob('torch', 43, 43, {});
    ob('torch', 45, 43, {});
    
    ob('altar', 58, 30, {});
    ob('torch', 57, 29, {});
    ob('torch', 59, 31, {});
    ob('sign', 29, 29, { r: 0.4 });
    ob('lamp', 30, 28, {});
    clr(58, 30, 2);
    clr(29, 28, 2);
    
    // --- Forest ---
    clr(22, 47, 3.6);
    ob('tent', 20, 45, { c: 0x9a8a6a });
    ob('tent', 24, 45, { c: 0x9a8a6a, r: 2 });
    ob('fire', 22, 47, {});
    ob('log', 20, 48, { r: 0.3 });
    ob('log', 24, 48, { r: -0.4 });
    ob('crate', 24, 44, {});
    ob('barrel', 20, 49, {});
    
    clr(10, 41, 2.8);
    for (let i = 0; i < 46; i++) {
        const a = R() * 6.28, d = Math.sqrt(R()) * 2.6;
        ob('flower', 10 + Math.cos(a) * d, 41 + Math.sin(a) * d, { c: FC[ri(0, 4)], s: 1.3 });
    }
    
    ob('altar', 7, 59, {});
    ob('pillar', 5, 59, { sy: 0.8 });
    ob('pillar', 5, 61, { sy: 0.5 });
    chs(6, 60, 60, 'Altar Esquecido');
    clr(6, 60, 2.4);
    
    house(28, 58, 3, 3, { b: 0x6b625a, r: 0x5a3b22 });
    chs(28, 61, 40, 'Baú da Cabana');
    clr(28, 60, 2.5);
    ob('barrel', 26, 60, {});
    
    // --- Cave ---
    for (const [x, z] of [[56, 55], [59, 55]]) ob('torch', x, z, {});
    ob('fire', 58, 59, {});
    chs(58, 61, 150, 'Tesouro da Caverna');
    clr(57, 55, 2);
    clr(58, 59, 2);
    
    // --- Landmarks ---
    lm('Vila de Vilarrubra', 13, 15, 5);
    lm('Ferraria de Bram', 17, 8, 3);
    lm('Casa do Yoki', 6, 7, 3);
    lm('Mirante do Vale', 28, 28, 3);
    lm('Ponte Velha', 35, 15, 3);
    lm('Clareira das Fadas', 10, 41, 3);
    lm('Acampamento Abandonado', 22, 46, 3.5);
    lm('Lagoa Escondida', 13, 50, 3.5);
    lm('Altar Esquecido', 7, 61, 3);
    lm('Cabana Abandonada', 28, 60, 3);
    lm('Ponte do Sul', 34, 49, 3);
    lm('Ruínas de Ardu', 50, 12, 5);
    lm('Cripta Escondida', 60, 5, 3);
    lm('Acampamento dos Trolls', 52, 34, 4);
    lm('Colina Cinzenta', 58, 31, 3);
    lm('Torre Caída', 44, 44, 3);
    lm('Caverna Sombria', 57, 55, 3.5);
    
    // --- Procedural vegetation ---
    for (let x = 0; x < W; x++) for (let z = 0; z < W; z++) {
        const q = gameState.ZN[x][z], g = gameState.G[x][z];
        const bd = x === 0 || z === 0 || x === W - 1 || z === W - 1;
        const bd2 = x === 1 || z === 1 || x === W - 2 || z === W - 2;
        
        if (bd) {
            if (g !== 3) gameState.OB.push({ t: q >= 4 ? 'rock' : 'pine', x, z, r: R() * 6, s: rnd(1, 1.4), c: tint(150, 230) });
            continue;
        }
        if (bd2 && R() < 0.5 && !gameState.B[x][z] && (g === 0 || g === 5 || g === 6 || g === 8) && !nearClr(x, z)) {
            ob(q >= 4 ? 'rock' : 'pine', x, z, { s: rnd(0.9, 1.3), r: R() * 6, c: tint(150, 230) });
            continue;
        }
        if (gameState.B[x][z] || g === 1 || g === 2 || g === 3 || g === 4 || g === 7 || nearClr(x, z)) continue;
        
        const r = R();
        if (g === 9) { if (r < 0.05) sc('srock', x, z, {}); continue; }
        if (q === 0) {
            if (ev(x, z) > 0.72 && r < 0.3) sc('oak', x, z, { s: rnd(0.9, 1.2) });
            else if (r < 0.1) sc('flower', x, z, { c: FC[ri(0, 4)] });
            else if (r < 0.2) sc('tuft', x, z, {});
        } else if (q === 1) {
            if (r < 0.04) sc(R() < 0.6 ? 'pine' : 'oak', x, z, { s: rnd(0.85, 1.3) });
            else if (r < 0.075) sc('bush', x, z, {});
            else if (r < 0.095) sc('rock', x, z, { s: rnd(0.9, 1.4) });
            else if (r < 0.13) sc('srock', x, z, {});
            else if (r < 0.24) sc('flower', x, z, { c: FC[ri(0, 4)] });
            else if (r < 0.36) sc('tuft', x, z, {});
        } else if (q === 2) {
            // V4 groves instead of uniformly noisy tree scatter. Density varies
            // spatially; the quest trail has a walkable shoulder on each side.
            let trailEdge = false;
            for (let dx = -1; dx <= 1 && !trailEdge; dx++)
                for (let dz = -1; dz <= 1; dz++) {
                    const xx = x + dx, zz = z + dz;
                    if (xx >= 0 && zz >= 0 && xx < W && zz < W && gameState.G[xx][zz] === 1) {
                        trailEdge = true; break;
                    }
                }
            if (trailEdge) {
                if (r < 0.13) sc('flower', x, z, { c: FC[ri(0, 4)], s: 0.8 });
                else if (r < 0.32) sc('tuft', x, z, { s: 0.7 });
                continue;
            }
            const grove = (Math.sin(x * 0.37) + Math.cos(z * 0.43) + Math.sin((x + z) * 0.18)) / 3;
            const trees = Math.max(0.09, Math.min(0.38, 0.22 + grove * 0.2));
            if (r < trees * 0.77) sc('pine', x, z, { s: rnd(0.85, 1.45), c: tint(120, 210) });
            else if (r < trees) sc('oak', x, z, { s: rnd(0.9, 1.4), c: tint(130, 210) });
            else if (r < trees + 0.06) sc('bush', x, z, { c: tint(120, 200) });
            else if (r < trees + 0.077) sc('log', x, z, {});
            else if (r < trees + 0.095) sc('rock', x, z, {});
            else if (r < trees + 0.13) sc('flower', x, z, { c: FC[ri(0, 4)] });
            else if (r < trees + 0.26) sc('tuft', x, z, { c: tint(110, 190) });
        } else if (q === 4) {
            if (x >= 56 && r < 0.4) sc(R() < 0.5 ? 'oak' : 'bush', x, z, { c: tint(130, 210) });
            else if (r < 0.03) sc('oak', x, z, {});
            else if (r < 0.06) sc('rock', x, z, {});
            else if (r < 0.1) sc('srock', x, z, {});
            else if (r < 0.18) sc('tuft', x, z, {});
        } else if (q === 5) {
            if (r < 0.075) sc('dead', x, z, { s: rnd(0.8, 1.3), c: tint(140, 220) });
            else if (r < 0.145) sc('rock', x, z, { s: rnd(1, 1.7), c: tint(120, 200) });
            else if (r < 0.2) sc('srock', x, z, {});
            else if (r < 0.22) sc('tuft', x, z, { c: tint(110, 170) });
        } else if (q === 6) {
            if (r < 0.05) sc('rock', x, z, { s: rnd(1, 1.6), c: tint(100, 170) });
            else if (r < 0.11) sc('srock', x, z, {});
        }
    }
    
    // V6: forge footprint must be present BEFORE flood-fill/pathfinding.
    // A 3x3 physical building; its door stands outside the blocked tiles.
    for (let fx=16; fx<=18; fx++) for (let fz=5; fz<=7; fz++) blk(fx, fz);

    }
    if(W>64){expand(gameState);layCapital(gameState);}
    // --- Reachability check (flood fill 8-dir, no corner cutting) ---
    const RC = new Uint8Array(W * W);
    { const start=W>64?34*W+35:13*W+15; const q=[start]; RC[start]=1;
        for (let h = 0; h < q.length; h++) {
            const c = q[h], x = (c / W) | 0, z = c % W;
            for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
                const nx = x + dx, nz = z + dz;
                if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= W || nz >= W || RC[nx * W + nz] || gameState.B[nx][nz]) continue;
                if (dx && dz && (gameState.B[x + dx][z] || gameState.B[x][z + dz])) continue;
                RC[nx * W + nz] = 1; q.push(nx * W + nz);
            }
        }
    }
    gameState.RC = RC;
    
    // Block unreachable areas
    for (let x = 1; x < W - 1; x++) for (let z = 1; z < W - 1; z++)
        if (!RC[x * W + z] && !gameState.B[x][z] && gameState.G[x][z] !== 3 && gameState.G[x][z] !== 4) {
            gameState.B[x][z] = 1;
            ob(gameState.ZN[x][z] >= 4 ? 'rock' : 'bush', x, z, { nb: 1, s: gameState.ZN[x][z] >= 4 ? 1.1 : 1, c: tint(150, 220) });
        }
    
    // --- Height map ---
    gameState.HG = new Float32Array((W + 1) * (W + 1));
    for (let iy = 0; iy <= W; iy++) for (let ix = 0; ix <= W; ix++) {
        const shift=W>64?OFFSET:0, wx=ix-.5-shift,wz=iy-.5-shift;
        let h = (Math.sin(wx * 0.31 + 1.3) * Math.sin(wz * 0.27) + 0.8 * Math.sin(wx * 0.13 + wz * 0.17) + 0.5 * Math.sin(wx * 0.07 - wz * 0.11)) * 0.2;
        h *= Math.min(1, Math.max(0, (ev(wx, wz) - 0.7) / 0.6));
        let wc = 0, fc = 0;
        for (let i = ix - 1; i <= ix; i++) for (let j = iy - 1; j <= iy; j++) {
            if (i < 0 || j < 0 || i >= W || j >= W) continue;
            const g = gameState.G[i][j];
            if (g === 3 || g === 4) wc++; else if (g === 2 || g === 7 || g === 8) fc++;
        }
        h = h * (1 - wc / 4) + (-0.35) * wc / 4;
        if (fc) h *= 0.25;
        for (const [hx, hz, ha, hs] of HS) h += ha * Math.exp(-((wx - hx) ** 2 + (wz - hz) ** 2) / hs);
        gameState.HG[iy * (W + 1) + ix] = W===64?h:
          (ix<=66&&iy<=66||ix<OFFSET||iy<OFFSET)?-.105*wc:relief(gameState,ix-OFFSET,iy-OFFSET,h);
    }
    
    console.log('[World] World generated successfully');
}

/**
 * Build Three.js meshes for the world
 */
export function buildWorldMeshes() {
    initAssets();
    addScenery(OBJECT_GEOMETRIES);
    registerRoyal(OBJECT_GEOMETRIES);
    
    // Ground mesh
    const GS = navigator.maxTouchPoints ? 12 : 16;
    const cvG = document.createElement('canvas');
    cvG.width = cvG.height = W * GS;
    const ctx = cvG.getContext('2d');
    const lo = document.createElement('canvas');
    lo.width = lo.height = W;
    const lx = lo.getContext('2d');
    const BC = CONFIG.BIOME_GROUND_COLORS;
    
    for (let x = 0; x < W; x++) for (let z = 0; z < W; z++) {
        const gt = gameState.G[x][z], zn = gameState.ZN[x][z];
        let c = BC[gt] || BC[0];
        if (gt === 3 || gt === 4) {
            // Paint realistic sandy/rocky seabed under translucent water so shores never bleed dark blue.
            if (x >= 48 && x <= 50 && z < 65) c = [142, 136, 120];
            else if (zn === 7 || zn === 10) c = [184, 166, 124];
            else if (zn === 9) c = [132, 156, 174];
            else if (zn === 8 || zn === 1 || zn === 2) c = [146, 134, 106];
            else c = [118, 126, 118];
        } else if (gt === 0 && zn === 4) {
            c = [88, 106, 66];
        }
        const j = ri(-7, 7);
        lx.fillStyle = `rgb(${c[0] + j},${c[1] + j},${c[2] + j})`;
        lx.fillRect(x, z, 1, 1);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(lo, 0, 0, W * GS, W * GS);
    const N = W * GS;
    for (let n = 0; n < 110; n++) {
        const px = rnd(0, N), py = rnd(0, N), r = rnd(18, 56);
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, R() < 0.5 ? 'rgba(10,30,10,.26)' : 'rgba(130,160,60,.18)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
    for (let x = 0; x < W; x++) for (let z = 0; z < W; z++) {
        const g = gameState.G[x][z], X = x * GS, Z = z * GS;
        if (g === 0 || g === 5 || g === 6) {
            const hs = g === 5 ? [85, 125] : g === 6 ? [30, 50] : [80, 115];
            const k = navigator.maxTouchPoints ? 9 : 13;
            for (let i = 0; i < k; i++) {
                ctx.strokeStyle = `hsl(${rnd(hs[0], hs[1])},${g === 6 ? 18 : rnd(35, 55)}%,${rnd(20, 40)}%)`;
                const a = X + rnd(0, GS), b = Z + rnd(0, GS);
                ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + rnd(-2, 2), b - rnd(2, 6)); ctx.stroke();
            }
            if (g === 0 && R() < 0.05) {
                ctx.fillStyle = ['#e8d94a', '#f2f2f2', '#d96a8a', '#8ab4f8'][ri(0, 3)];
                ctx.fillRect(X + rnd(0, GS), Z + rnd(0, GS), 2, 2);
            }
        } else if (g === 2) {
            ctx.fillStyle = '#756355';
            ctx.fillRect(X, Z, GS, GS);
            for(let row=0;row<4;row++)for(let col=0;col<3;col++){
                const a=GS/3, b=GS/4, xx=X+col*a, zz=Z+row*b;
                const value=gameState.ZN[x][z]===0?ri(166,196):ri(134,174);
                ctx.fillStyle='rgb('+value+','+(value-12)+','+(value-25)+')';
                ctx.beginPath();ctx.roundRect(xx+.32,zz+.32,a-.66,b-.65,1.6);ctx.fill();
                ctx.fillStyle='rgba(255,233,196,.32)';ctx.fillRect(xx+1,zz+.61,a-2,.8);
            }
        } else if (g === 1 || g === 9) {
            ctx.fillStyle = g === 1 ? 'rgba(70,50,30,.35)' : 'rgba(255,240,200,.3)';
            for (let i = 0; i < 3; i++) ctx.fillRect(X + rnd(0, GS), Z + rnd(0, GS), 2, 1.5);
        } else if (g === 7) {
            ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.strokeRect(X + 0.5, Z + 0.5, GS - 1, GS - 1);
            if (R() < 0.3) { ctx.beginPath(); ctx.moveTo(X + rnd(0, GS), Z); ctx.lineTo(X + rnd(0, GS), Z + GS); ctx.stroke(); }
        } else if (g === 8) {
            ctx.fillStyle = 'rgba(0,0,0,.25)';
            for (let i = 0; i < 3; i++) ctx.fillRect(X + rnd(0, GS), Z + rnd(0, GS), 3, 2);
        }
    }
    paintRoads(ctx,GS,gameState);
    paintSquare(ctx,GS,gameState);
    gameState.gtex = new THREE.CanvasTexture(cvG);
    gameState.gtex.anisotropy = Math.min(navigator.maxTouchPoints ? 2 : 4,gameState.renderer.capabilities.getMaxAnisotropy());
    gameState.gtex.colorSpace = THREE.SRGBColorSpace;
    
    const gGeo = new THREE.PlaneGeometry(W, W, W, W);
    const pos = gGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, gameState.HG[i]);
    gGeo.computeVertexNormals();
    
    gameState.ground = new THREE.Mesh(gGeo, new THREE.MeshLambertMaterial({ map: gameState.gtex }));
    gameState.ground.rotation.x = -Math.PI / 2;
    gameState.ground.position.set(W / 2 - 0.5, 0, W / 2 - 0.5);
    gameState.scene.add(gameState.ground);
    
    // Water mesh (lightweight mobile-optimized GLSL realistic water + animated ocean)
    buildWaterSystem(gameState);
    
    // Instanced objects by chunk
    const CHK = 8, chunks = Math.ceil(W/CHK);
    const UPV = new THREE.Vector3(0, 1, 0);
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
    
    // Group objects by type
    gameState.byT = {};
    for (const o of gameState.OB) {
        const key = o.district === 'south market' ? 'stallTeal' : o.t;
        (gameState.byT[key] ||= []).push(o);
        if (o.t === 'lamp') (gameState.byT.lamph = gameState.byT.lamph || []).push(o);
        if (o.t === 'torch') (gameState.byT.torchf = gameState.byT.torchf || []).push(o);
        if (o.t === 'fire') (gameState.byT.firef = gameState.byT.firef || []).push(o);
    }
    
    gameState.flick = [];
    const white = new THREE.Color(0xffffff);
    for (const t in gameState.byT) {
        const geo = OBJECT_GEOMETRIES[t];
        if (!geo) continue;
        const bk = {};
        for (const o of gameState.byT[t]) {
            const k = ((o.x / CHK) | 0) * chunks + ((o.z / CHK) | 0);
            (bk[k] = bk[k] || []).push(o);
        }
        for (const k in bk) {
            const arr = bk[k];
            const cx = (Math.floor(k/chunks) + 0.5) * CHK - 0.5, cz = ((k % chunks) + 0.5) * CHK - 0.5;
            const mat = TYPE_MATERIALS[t] || MATERIALS.vertexColor;
            const im = new THREE.InstancedMesh(geo, mat, arr.length);
            im.position.set(cx, 0, cz);
            const treeBoost = (t === 'oak' || t === 'pine' || t === 'dead' || t === 'blossom' || t === 'cypress' || t.startsWith('grove')) ? 1.28 : 1;
            arr.forEach((o, i) => {
                _p.set(o.x - cx, gameState.getHeightAt(o.x, o.z), o.z - cz);
                _q.setFromAxisAngle(UPV, o.r || 0);
                _s.set((o.s || 1) * treeBoost, (o.sy || o.s || 1) * treeBoost, (o.s || 1) * treeBoost);
                _m.compose(_p, _q, _s);
                im.setMatrixAt(i, _m);
                if (o.c != null && !t.startsWith('stall')) _c.set(o.c).lerp(white,t==='flower'?.08:.49);
                else _c.set(0xffffff);
                im.setColorAt(i,_c);
            });
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
            if (t === 'torchf' || t === 'firef' || t === 'lamph') gameState.flick.push(im);
            gameState.scene.add(im);
        }
    }
    
    // Only the building between camera and actor fades. Keep paths unchanged.
    gameState.facades = [];
    const place = (model,x,z,y=gameState.getHeightAt(x,z))=>{
        model.position.set(x,y,z);gameState.scene.add(model);return model;
    };
    const building = (model,x,z)=>{
        place(model,x,z);
        const mesh=model.children[0];
        mesh.material=mesh.material.clone();
        // Identical screen mask for every surface, including roofs and hidden walls.
        // Surviving pixels remain opaque depth writers, avoiding exposed interior layers.
        mesh.material.transparent=false;
        mesh.material.depthWrite=true;
        mesh.material.onBeforeCompile = cutaway;
        model.traverse(m=>{if(m.isMesh) m.material=mesh.material;});
        if(model.getObjectByName('Velas'))gameState.windmill=model.getObjectByName('Velas');
        gameState.facades.push({mesh, bounds:new THREE.Box3().setFromObject(model)});
    };
    for (const h of gameState.HO) if(!h.district)building(buildVillageHouseV6(h),h.x,h.z);
    landmarks(gameState,building,place);
    buildRoyal(gameState,building,place);
    building(buildForgeV6(),40,26);
    for (const b of gameState.BRG) place(bridge(b.x1-b.x0+3,b.z1-b.z0+1),(b.x0+b.x1)/2,(b.z0+b.z1)/2,0);
    building(cave(),57.5+OFFSET,56+OFFSET);
    for(const c of gameState.CH){
        const box=place(chest(),c.x,c.z);
        c.mesh=box;
        c.lid=box.getObjectByName('Tampa');
    }
    // Forge smoke
    gameState.smoke = [0, 1, 2].map(i => {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6), new THREE.MeshLambertMaterial({ color: 0xbdb8b0 }));
        s.position.set(40, 4.3, 25.38);
        s.material.transparent = true;
        s.userData.o = i / 3;
        gameState.scene.add(s);
        return s;
    });
    
    gameState.forge = new THREE.Mesh(new THREE.IcosahedronGeometry(.25,0), new THREE.MeshLambertMaterial({ color: 0xff7a1a, emissive: 0xff7a1a }));
    gameState.forge.position.set(40, .55, 26.46);
    gameState.scene.add(gameState.forge);
    
    gameState.fire = new THREE.PointLight(0xff8a3a, 1.2, 5);
    gameState.fire.position.set(40, .99, 26.82);
    gameState.scene.add(gameState.fire);
    
    // No buildings in the tree sway list; only real animated trees belong here.
    gameState.trees = [];
    
    console.log('[World] World meshes built');
}

/**
 * Update world dynamic elements (called each frame)
 */
export function updateWorld(dt) {
    animateRoyal(gameState,dt);
    for(const {gem,y} of gameState.portals){gem.position.y=y+(gameState.reduce?0:.116*Math.sin(gameState.t*2));gem.rotation.y=gameState.reduce?0:gameState.t*1.3;}
    for(const c of gameState.CH)if(c.openTime!=null){
        c.openTime=Math.min(1,c.openTime+dt*1.85);
        const v=1-c.openTime;
        c.lid.rotation.x=-1.2*(1-2.5*v**3+1.5*v*v);
        if(!v)delete c.openTime;
    }
    if(gameState.reduce)return;
    if(gameState.windmill)gameState.windmill.rotation.z+=dt*(.45+.093*Math.sin(gameState.t*.9));
    // Water animation
    updateWaterSystem(gameState, dt);
    
    // Flame flicker
    if (gameState.flick.length) {
        const flameColor = MATERIALS.flame.color;
        flameColor.setHSL(0.07 + Math.sin(gameState.t * 17) * 0.015, 1, 0.55 + Math.sin(gameState.t * 23) * 0.08);
    }
    
    // Forge smoke
    for (const s of gameState.smoke) {
        const k = (gameState.t * 0.25 + s.userData.o) % 1;
        s.position.set(40 + k * (.65+.22*Math.cos(k*4+gameState.t)), 4.22 + k * 1.39, 25.38);
        s.scale.setScalar(0.5 + k);
        s.material.opacity = 0.45 * (1 - k);
    }
    
    // Forge fire intensity
    gameState.fire.intensity = 1.1 + Math.sin(gameState.t * 17) * 0.25;
    gameState.forge.scale.y = 1 + Math.sin(gameState.t * 20) * 0.25;
    
    // Tree wind
    for (const g of gameState.trees) {
        g.rotation.z = Math.sin(gameState.t * 1.2 + g.position.x * 0.7) * 0.03;
    }
}

/**
 * Pathfinding - BFS with 8-directional movement
 * Returns array of [x, z] tiles from start to goal (excluding start, including goal)
 */
export function findPath(sx, sz, gx, gz, me) {
    const W = gameState.W;
    const lim = me && me.kind === 'm' ? 18 : 999;
    const s0 = sx * W + sz;
    const g = gx * W + gz;
    if (gx < 0 || gz < 0 || gx >= W || gz >= W) return null;
    
    const vst = gameState._vst || (gameState._vst = { stamp: 0, VS: new Uint32Array(W * W), PVN: new Int32Array(W * W), QU: new Int32Array(W * W) });
    vst.stamp++;
    const { VS, PVN, QU } = vst;
    let h = 0, t = 0;
    VS[s0] = vst.stamp;
    PVN[s0] = -1;
    QU[t++] = s0;
    
    const DIRECTIONS_8 = [
        [1, 0], [-1, 0], [0, 1], [0, -1],
        [1, 1], [1, -1], [-1, 1], [-1, -1]
    ];
    
    while (h < t) {
        const c = QU[h++];
        if (c === g) break;
        const x = (c / W) | 0;
        const z = c - x * W;
        for (let i = 0; i < 8; i++) {
            const dx = DIRECTIONS_8[i][0];
            const dz = DIRECTIONS_8[i][1];
            const nx = x + dx;
            const nz = z + dz;
            if (nx < 0 || nz < 0 || nx >= W || nz >= W) continue;
            const n = nx * W + nz;
            if (VS[n] === vst.stamp || Math.abs(nx - sx) > lim || Math.abs(nz - sz) > lim) continue;
            if (n !== g && occ(nx, nz, me)) continue;
            if (dx && dz && (occ(x + dx, z, me) || occ(x, z + dz, me))) continue;
            VS[n] = vst.stamp;
            PVN[n] = c;
            QU[t++] = n;
        }
    }
    if (VS[g] !== vst.stamp) return null;
    const p = [];
    let c = g;
    while (c !== s0) {
        p.unshift([(c / W) | 0, c % W]);
        c = PVN[c];
    }
    return p;
}

/**
 * Check if a tile is occupied (collision)
 */
export function occ(x, z, me) {
    if (x < 0 || z < 0 || x >= gameState.W || z >= gameState.W || gameState.B[x][z]) return true;
    for (let i = 0; i < gameState.ents.length; i++) {
        const e = gameState.ents[i];
        if (e !== me && e.tx === x && e.tz === z) return true;
    }
    return false;
}

/**
 * Chebyshev distance between two entities
 */
export function near(a, b) {
    return Math.max(Math.abs(a.tx - b.tx), Math.abs(a.tz - b.tz));
}

/**
 * Check if entity is stationary
 */
export function still(e) {
    return e === gameState.P ? gameState.P.spd < 0.3 : Math.hypot(e.tx - e.x, e.tz - e.z) < 0.05;
}

/**
 * Check if position is in safe zone (zone 0 = village)
 */
export function inSafeZone(x, z) {
    return gameState.ZN[x] && (gameState.ZN[x][z] === 0||protectedTile(x,z));
}

/**
 * Move entity along its path
 */
export function stepEntity(e, dt, sp) {
    let rem = sp * dt;
    for (let n = 0; n < 3; n++) {
        const dx = e.tx - e.x;
        const dz = e.tz - e.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.001) {
            const s = Math.min(d, rem);
            rem -= s;
            e.x += dx / d * s;
            e.z += dz / d * s;
            let da = Math.atan2(dx, dz) - e.mesh.rotation.y;
            da = Math.atan2(Math.sin(da), Math.cos(da));
            e.mesh.rotation.y += da * Math.min(1, dt * 16);
            if (rem < 1e-6) break;
        } else if (e.path && e.path.length) {
            const [nx, nz] = e.path[0];
            if (!occ(nx, nz, e)) {
                e.path.shift();
                e.tx = nx;
                e.tz = nz;
            } else {
                e.path.length = 0;
                break;
            }
        } else break;
    }
    e.mesh.position.set(e.x, getHeightAt(e.x, e.z), e.z);
}

/**
 * Get terrain height at world position
 */
export function getHeightAt(x, z) {
    if (!gameState.HG) return 0;
    const c = gameState.G[Math.round(x)];
    if (c && c[Math.round(z)] === 4) return 0.14;
    let u = x + 0.5, v = z + 0.5;
    u = u < 0 ? 0 : u > gameState.W ? gameState.W : u;
    v = v < 0 ? 0 : v > gameState.W ? gameState.W : v;
    const i = Math.min(gameState.W - 1, u | 0), j = Math.min(gameState.W - 1, v | 0);
    const fu = u - i, fv = v - j, s = gameState.W + 1;
    const a = gameState.HG[j * s + i], b = gameState.HG[j * s + i + 1];
    const c2 = gameState.HG[(j + 1) * s + i], d = gameState.HG[(j + 1) * s + i + 1];
    return (a * (1 - fu) + b * fu) * (1 - fv) + (c2 * (1 - fu) + d * fu) * fv;
}

/**
 * 8-directional movement vectors
 */
export const DIRECTIONS_8 = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1]
];

const focus = new THREE.Vector3(), windowMask = {value:new THREE.Vector3()};
function cutaway(shader) {
    shader.uniforms.windowMask = windowMask;
    shader.fragmentShader = 'uniform vec3 windowMask;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>',`
        if(opacity < .999) {
            vec2 pixel = floor(gl_FragCoord.xy);
            float r = length(pixel-windowMask.xy)/windowMask.z;
            float threshold = fract(52.982 * fract(dot(pixel,vec2(.06711,.00584))));
            if(threshold < (1.-opacity)*(1.-smoothstep(.46,1.,r))) discard;
        }
    `);
}
const viewRay = new THREE.Ray(), center = new THREE.Vector3(), hit = new THREE.Vector3();
export function showPlayer(dt) {
    center.copy(gameState.P.mesh.position); center.y+=1.07;
    viewRay.origin.copy(gameState.camera.position);
    viewRay.direction.subVectors(center,viewRay.origin).normalize();
    const distance=center.distanceTo(viewRay.origin);
    const {width,height} = gameState.renderer.domElement;
    gameState.camera.updateMatrixWorld();
    focus.copy(center).project(gameState.camera);
    windowMask.value.set((focus.x+1)*width*.5,(focus.y+1)*height*.5,
        height*Math.min(.53,2.35*gameState.camera.projectionMatrix.elements[5]/distance));
    for(const {mesh,bounds} of gameState.facades){
        const behind=bounds.containsPoint(viewRay.origin) ||
          (viewRay.intersectBox(bounds,hit) && viewRay.origin.distanceTo(hit)<distance-.09);
        const m=mesh.material;
        m.opacity+=((behind?.015:1)-m.opacity)*(gameState.reduce?1:Math.min(1,dt*15));
        if(m.opacity>.998)m.opacity=1;

    }
}
