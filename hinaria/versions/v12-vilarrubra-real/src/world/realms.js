/**
 * Mega-Arquipélago de Hinária (248×248 · 9 Mega-Ilhas Oceânicas)
 * Geometry, atlas, encounters, lore monoliths and navigation share one set of coordinates.
 * Note: realms[0..4] keep the 5 Eclipse Seal realms in their original indices (3=Ilyr, 4=Caldeira)
 * so Anime Duel Arena & Eclipse Tower keep their exact arenas; realms[5..7] add the 3 new Mega-Islands.
 */
import { OFFSET } from './capital.js';

export const home = {
    id: 0, x: 38, z: 35, name: 'Vilarrubra', color: '#efca81',
    level: 1, minLv: 1, maxLv: 10, mobLv: 1, bossLv: 10,
    site: 'Praça do Sol',
    story: 'Último bastião erguido sobre o antigo Sol do Sonho. Há três noites os grilos calaram — o Quinto Selo começou a vazar e as marés do Mar Partido despertaram.',
};

// Unshifted archipelago coordinates inside [0..207, 0..207] (mainland/Vilarrubra occupies [0..63, 0..63]).
// 3×3 ocean grid of huge islands with 12–18 tile channels & grand timber bridges.
const originalRealms = [
    {
        id: 7, seal: true, name: 'Costa de Nácar', cx: 34, cz: 102, rx: 26, rz: 24,
        x: 26, z: 90, color: '#60efdb', level: 1, minLv: 1, maxLv: 14, mobLv: 7, bossLv: 12,
        site: 'Farol das Marés',
        story: 'O farol voltou a girar sozinho sob a névoa salgada. Neril, o capitão que viu o continente rachar há mil anos, ainda vigia o cais afundado buscando o mar que não existe mais.',
        boss: 'Neril, o Náufrago', bx: 22, bz: 114, k: 'bandit', mob: 'Corsário', mk: 'bandit',
        npc: { id: 'mareia', name: 'Maréia, a Faroleira', role: 'ranger', x: 29, z: 92 },
        subsites: [[48, 96, 'Cais dos Naufrágios'], [42, 116, 'Recife de Coral']],
        loot: [[18, 98, 'Pérola de Sal'], [49, 102, 'Diário de Bordo'], [38, 118, 'Bússola Quebrada']],
    },
    {
        id: 8, seal: true, name: 'Bosque de Âmbar', cx: 166, cz: 36, rx: 28, rz: 25,
        x: 154, z: 30, color: '#ffa568', level: 3, minLv: 24, maxLv: 38, mobLv: 29, bossLv: 35,
        site: 'Árvore dos Votos',
        story: 'Um outono congelado no tempo há séculos. O Rei das Folhas aprisionou a própria floresta no instante antes do inverno para nunca vê-la morrer — e condena quem pisa em suas raízes.',
        boss: 'O Rei das Folhas', bx: 178, bz: 42, k: 'troll', mob: 'Vigia de Âmbar', mk: 'skeleton',
        npc: { id: 'sylvia', name: 'Sylvia das Folhas', role: 'druid', x: 157, z: 32 },
        subsites: [[150, 48, 'Santuário das Lanternas'], [178, 22, 'Clareira do Outono']],
        loot: [[148, 46, 'Raiz de Ouro'], [182, 24, 'Última Semente'], [166, 52, 'Âmbar Ancestral']],
    },
    {
        id: 9, seal: true, name: 'Coroa de Geada', cx: 168, cz: 102, rx: 27, rz: 24,
        x: 156, z: 96, color: '#90dbff', level: 5, minLv: 36, maxLv: 50, mobLv: 42, bossLv: 48,
        site: 'Bastião de Vidro',
        story: 'Os sinos do forte congelaram no meio do último toque de guerra. Skeld, general da guarda antiga, selou seu próprio exército no gelo eterno para conter a corrupção do Eclipse.',
        boss: 'Skeld, o Imóvel', bx: 180, bz: 108, k: 'orc', mob: 'Exilado Glacial', mk: 'troll',
        npc: { id: 'torin', name: 'Torin do Bastião', role: 'knight', x: 159, z: 98 },
        subsites: [[154, 114, 'Sino Congelado'], [178, 86, 'Muralha de Cristais']],
        loot: [[152, 112, 'Coração de Gelo'], [182, 88, 'Cofre Boreal'], [168, 118, 'Elmo do General']],
    },
    {
        id: 10, seal: true, name: 'Areias de Ilyr', cx: 38, cz: 168, rx: 28, rz: 24,
        x: 32, z: 158, color: '#ffd16f', level: 7, minLv: 60, maxLv: 75, mobLv: 66, bossLv: 72,
        site: 'Templo do Meio-Dia',
        story: 'Onde o sol jamais se põe de verdade. Sárion recusou o anoitecer quando o Eclipse abriu nos céus e transformou um império inteiro em areia brilhante e cinza dourada.',
        boss: 'Sárion, o Eterno', bx: 48, bz: 178, k: 'skeleton', mob: 'Arauto Solar', mk: 'skeleton',
        npc: { id: 'amara', name: 'Amara do Oásis', role: 'mage', x: 35, z: 160 },
        subsites: [[20, 174, 'Oásis das Agulhas'], [54, 158, 'Tumba do Meio-Dia']],
        loot: [[22, 172, 'Ânfora de Jade'], [54, 160, 'Tributo do Sol'], [34, 184, 'Selo Dourado']],
    },
    {
        id: 11, seal: true, name: 'Caldeira do Véu', cx: 170, cz: 168, rx: 27, rz: 25,
        x: 156, z: 158, color: '#ff786c', level: 10, minLv: 86, maxLv: 100, mobLv: 90, bossLv: 96,
        site: 'Olho do Eclipse',
        story: 'A ferida original onde o Sol do Sonho partiu-se em mil estilhaços. Vhal, o Primeiro Guardião traído pelos antigos reis de Vilarrubra, aguarda quem tiver coragem de despertar o mundo.',
        boss: 'Vhal, o Eclipse', bx: 180, bz: 178, k: 'orc', mob: 'Guardião de Cinzas', mk: 'orc',
        npc: { id: 'lyra', name: 'Lyra, a Testemunha', role: 'sage', x: 159, z: 160 },
        subsites: [[154, 178, 'Trono Partido'], [178, 154, 'Fenda do Eclipse']],
        loot: [[156, 176, 'Fagulha Imortal'], [180, 156, 'Relicário do Véu'], [168, 186, 'Coroa do Sonho']],
    },
    // ==================== 3 NOVAS MEGA-ILHAS (REVAMP V13) ====================
    {
        id: 12, seal: false, name: 'Ilha de Ardu', cx: 100, cz: 34, rx: 24, rz: 22,
        x: 88, z: 28, color: '#58b8ff', level: 2, minLv: 14, maxLv: 26, mobLv: 18, bossLv: 24,
        site: 'Obelisco do Canto',
        story: 'Ruínas azuis que vibram na mesma frequência do espelho de Yoki. Os mercenários Quebra-Presas destruíram a tribo Garra Cinzenta aqui para escavar Estilhaços de Sonho.',
        boss: 'Kragh, o Quebra-Presas', bx: 110, bz: 38, k: 'orc', mob: 'Saqueador de Ardu', mk: 'bandit',
        npc: { id: 'kaelen', name: 'Kaelen da Garra', role: 'ranger', x: 91, z: 30 },
        subsites: [[88, 46, 'Aldeia Calada'], [110, 22, 'Cratera Azul']],
        loot: [[90, 44, 'Espelho Partido'], [108, 22, 'Baú dos Quebra-Presas']],
    },
    {
        id: 13, seal: false, name: 'Recife dos Ecos', cx: 102, cz: 102, rx: 24, rz: 22,
        x: 94, z: 96, color: '#c47bff', level: 6, minLv: 48, maxLv: 62, mobLv: 54, bossLv: 60,
        site: 'Espelho das Marés',
        story: 'Coração dimensional do arquipélago. Aqui as fendas do Eclipse refletem realidades distantes — é por este recife que os Ecos de Além-Véu (Naruto, Luffy, Goku, Zoro, Sasuke e Jotaro) chegam a Hinária.',
        boss: 'O Espelho Vivo', bx: 112, bz: 108, k: 'skeleton', mob: 'Eco Cristalino', mk: 'skeleton',
        npc: { id: 'vespera', name: 'Vespera das Fendas', role: 'mage', x: 97, z: 98 },
        subsites: [[90, 114, 'Pátio dos Ecos'], [114, 90, 'Altar Dimensional']],
        loot: [[92, 112, 'Prisma de Além-Véu'], [114, 92, 'Relíquia do Eco']],
    },
    {
        id: 14, seal: false, name: 'Fortaleza de Cinzas', cx: 104, cz: 168, rx: 25, rz: 23,
        x: 94, z: 160, color: '#ff8a47', level: 8, minLv: 74, maxLv: 88, mobLv: 79, bossLv: 85,
        site: 'Forja Negra do Véu',
        story: 'Bastilha vulcânica onde o antigo mestre de Bram, Malakor, forja armas proibidas com estilhaços corrompidos para o exército dos Quebra-Presas antes da travessia final à Caldeira.',
        boss: 'Malakor, o Forjador', bx: 114, bz: 176, k: 'troll', mob: 'Forjador das Cinzas', mk: 'troll',
        npc: { id: 'doran', name: 'Doran, o Desertor', role: 'blacksmith', x: 97, z: 162 },
        subsites: [[90, 178, 'Bigorna Profana'], [116, 156, 'Ponte da Escória']],
        loot: [[92, 176, 'Martelo Sombrio'], [116, 158, 'Lingote do Eclipse']],
    },
];

export const realms = originalRealms.map(r => ({
    ...r,
    x: r.x + OFFSET,
    z: r.z + OFFSET,
    cx: r.cx + OFFSET,
    cz: r.cz + OFFSET,
    bx: r.bx + OFFSET,
    bz: r.bz + OFFSET,
    npc: r.npc ? { ...r.npc, x: r.npc.x + OFFSET, z: r.npc.z + OFFSET } : null,
    subsites: (r.subsites || []).map(([x, z, n]) => [x + OFFSET, z + OFFSET, n]),
    loot: r.loot.map(([x, z, n]) => [x + OFFSET, z + OFFSET, n]),
}));

export const gates = [home, ...realms];
export const protectedTile = (x, z) => realms.some(r => (x - r.x) ** 2 + (z - r.z) ** 2 <= 18);

// Grand ocean causeways & internal island highways connecting all 9 Mega-Islands!
const originalRoutes = [
    // Mainland -> Costa de Nácar (7) -> Areias de Ilyr (10)
    [[22, 56], [22, 68], [24, 78], [26, 90], [24, 102], [22, 114]],
    [[26, 90], [36, 98], [48, 96], [42, 116], [34, 124], [32, 142], [32, 158], [40, 168], [48, 178]],
    [[32, 158], [22, 168], [20, 174]],
    [[32, 158], [44, 158], [54, 158]],
    // Mainland -> Ilha de Ardu (12) -> Bosque de Âmbar (8)
    [[55, 14], [66, 20], [77, 26], [88, 28], [100, 34], [110, 38]],
    [[58, 40], [72, 36], [88, 28]],
    [[88, 28], [94, 42], [88, 46]],
    [[110, 38], [128, 36], [142, 32], [154, 30], [166, 36], [178, 42]],
    [[154, 30], [150, 48]],
    [[154, 30], [168, 24], [178, 22]],
    // Vertical East Highway: Bosque de Âmbar (8) -> Coroa de Geada (9) -> Caldeira do Véu (11)
    [[166, 48], [164, 68], [160, 82], [156, 96], [168, 102], [180, 108]],
    [[156, 96], [154, 114]],
    [[156, 96], [168, 88], [178, 86]],
    [[168, 116], [164, 134], [160, 146], [156, 158], [168, 168], [180, 178]],
    [[156, 158], [154, 178]],
    [[156, 158], [168, 156], [178, 154]],
    // Central Sea Crossroads: Recife dos Ecos (13) linking all 4 directions!
    [[100, 46], [100, 66], [96, 82], [94, 96], [102, 102], [112, 108]],
    [[48, 96], [66, 98], [80, 98], [94, 96]],
    [[112, 108], [132, 104], [144, 100], [156, 96]],
    [[94, 96], [90, 114]],
    [[112, 108], [114, 90]],
    // South Highway: Areias de Ilyr (10) -> Fortaleza de Cinzas (14) -> Caldeira do Véu (11)
    [[102, 116], [100, 134], [96, 148], [94, 160], [104, 168], [114, 176]],
    [[48, 178], [66, 172], [80, 166], [94, 160]],
    [[94, 160], [90, 178]],
    [[94, 160], [106, 158], [116, 156]],
    [[114, 176], [132, 170], [144, 164], [156, 158]],
];

export const routes = originalRoutes.map(line => line.map(([x, z]) => [x + OFFSET, z + OFFSET]));

const { sin, cos, atan2, hypot, min, max, abs, round } = Math;
const near = (x, z, a, b, r) => hypot(x - a, z - b) < r;

// Evaluate organic island footprint: returns { realm, normDist } for closest island
function sampleIsland(x, z) {
    let best = null, bestD = 999;
    for (const r of originalRealms) {
        const dx = (x - r.cx) / r.rx;
        const dz = (z - r.cz) / r.rz;
        const ang = atan2(dz, dx);
        const wobble = 1 + 0.11 * sin(ang * 3 + r.id * 1.7) + 0.07 * cos(ang * 5 - r.id * 0.9);
        const d = hypot(dx, dz) / wobble;
        if (d < bestD) { bestD = d; best = r; }
    }
    return { realm: best, d: bestD };
}

function region(x, z) {
    return sampleIsland(x, z).realm.id;
}

function sea(x, z) {
    if (x < 3 || z < 3 || x > 204 || z > 204) return true;
    const { realm, d } = sampleIsland(x, z);
    // Keep portals, boss arenas, NPCs, subsites and chests always solidly above sea
    if (near(x, z, realm.x, realm.z, 6.2) || near(x, z, realm.bx, realm.bz, 6.4)) return false;
    if (realm.subsites?.some(([u, v]) => near(x, z, u, v, 3.6))) return false;
    if (realm.loot.some(([u, v]) => near(x, z, u, v, 3.2))) return false;
    return d > 0.96;
}

const magma = (x, z) => {
    const r11 = originalRealms[4]; // Caldeira do Véu
    const r14 = originalRealms[7]; // Fortaleza de Cinzas
    const ring11 = abs(hypot(x - r11.bx, z - r11.bz) - 9.2 + sin(x * 0.6 + z * 0.6) * 0.5) < 1.15;
    const river11 = hypot(x - r11.cx, z - r11.cz) < 22 && abs(x - r11.cx + 2.5 * sin(z * 0.26)) < 1.15 && z > r11.cz - 14 && z < r11.cz + 12;
    const moat14 = abs(hypot(x - r14.bx, z - r14.bz) - 8.4 + cos(x * 0.5 - z * 0.5) * 0.45) < 1.05;
    return ring11 || river11 || moat14;
};

const tileForIsland = id => id <= 11 ? id + 3 : 16 + (id - 12);

export function expand(g) {
    const SPAN = g.W - OFFSET; // 208 for W=248
    const { G, B, ZN, OB, LM, CH } = g;
    let seed = 9386;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const mask = g.roads = new Uint8Array(SPAN * SPAN);
    const open = new Set();

    for (const line of originalRoutes) {
        for (let i = 1; i < line.length; i++) {
            const [a, b] = line[i - 1], [c, d] = line[i];
            const steps = Math.ceil(3 * hypot(c - a, d - b));
            for (let j = 0; j <= steps; j++) {
                const u = a + (c - a) * j / steps, v = b + (d - b) * j / steps;
                for (let x = round(u) - 2; x <= round(u) + 2; x++) {
                    for (let z = round(v) - 2; z <= round(v) + 2; z++) {
                        if (x < 0 || z < 0 || x >= SPAN || z >= SPAN) continue;
                        const h = hypot(x - u, z - v), key = x * SPAN + z;
                        if (h < 1.68) mask[key] = 2;
                        else if (h < 2.32 && !mask[key]) mask[key] = 1;
                        if (x < 64 && z < 64 && mask[key] === 2) open.add(key);
                    }
                }
            }
        }
    }

    for (const key of open) {
        const x = Math.floor(key / SPAN), z = key % SPAN;
        B[x][z] = 0; G[x][z] = 1;
    }
    g.OB = OB.filter(o => !open.has(round(o.x) * SPAN + round(o.z)));

    const deco = (t, x, z, s) => g.OB.push({ t, x, z, r: rand() * 6.28, s });

    for (let x = 0; x < SPAN; x++) {
        for (let z = 0; z < SPAN; z++) {
            if (x < 64 && z < 64) continue;
            const id = ZN[x][z] = region(x, z);
            const road = mask[x * SPAN + z];

            let flat = false;
            for (const r of originalRealms) {
                if (
                    near(x, z, r.x, r.z - 1, 6.8) ||
                    near(x, z, r.bx, r.bz, 6.2) ||
                    (r.npc && near(x, z, r.npc.x, r.npc.z, 2.5)) ||
                    r.subsites?.some(([u, v]) => near(x, z, u, v, 3.6)) ||
                    r.loot.some(([u, v]) => near(x, z, u, v, 2.7))
                ) {
                    flat = true;
                    break;
                }
            }

            const water = sea(x, z);
            const lava = (id === 11 || id === 14) && !water && magma(x, z);
            if ((water || lava) && !flat) {
                G[x][z] = road === 2 ? 4 : lava ? 15 : 3;
                B[x][z] = +(road !== 2);
                continue;
            }
            G[x][z] = road === 2 ? 1 : tileForIsland(id);
            if (flat || road) continue;

            // Keep tall trees and cliffs back from shorelines and bridges
            let nearLiquid = false, nearBridge = false;
            for (let dx = -1; dx <= 1 && !nearLiquid; dx++) {
                for (let dz = -1; dz <= 1; dz++) {
                    if (!dx && !dz) continue;
                    const nx = x + dx, nz = z + dz;
                    if (nx < 0 || nz < 0 || nx >= SPAN || nz >= SPAN) continue;
                    if (sea(nx, nz) || ((id === 11 || id === 14) && magma(nx, nz))) {
                        if (mask[nx * SPAN + nz] === 2) nearBridge = true;
                        else nearLiquid = true;
                    }
                }
            }

            const ridge = sin(x * 0.28 + z * 0.16) + cos(z * 0.31 - x * 0.13) + 0.48 * cos(z * 0.51 + x * 0.49);
            const n = rand();
            if (!nearLiquid && !nearBridge && (ridge > 1.56 || (ridge > 1.24 && n < 0.54))) {
                B[x][z] = 1;
                deco('spire' + id, x, z, 0.72 + rand() * 0.36 + max(0, ridge - 1.56) * 0.68);
            } else if (!nearLiquid && !nearBridge && n < 0.082 + 0.042 * sin(x * 0.52 + z * 0.29) + (id === 8 ? 0.062 : 0)) {
                B[x][z] = 1;
                deco('grove' + id, x, z, 0.75 + rand() * 0.52);
            } else if (n < 0.30) {
                deco('tuft' + id, x + rand() * 0.5 - 0.25, z + rand() * 0.5 - 0.25, 0.54 + rand() * 0.62);
            }
        }
    }

    for (const r of originalRealms) {
        LM.push(
            { x: r.x, z: r.z, n: r.site, r: 4.2, f: 0 },
            { x: r.bx, z: r.bz, n: 'Arena de ' + r.name, r: 5.2, f: 0 },
        );
        for (const [sx, sz, sn] of (r.subsites || [])) {
            LM.push({ x: sx, z: sz, n: sn, r: 4.0, f: 0 });
        }
        // Reserve space behind each portal for the sculpted 3D Island Monument
        for (let i = -2; i <= 2; i++) for (let j = -5; j <= -3; j++) B[r.x + i][r.z + j] = 1;
        for (const sign of [-1, 1]) {
            B[r.x + sign * 3][r.z - 2] = 1;
            B[r.x + sign * 4][r.z - 2] = 1;
        }
        for (const [x, z, n] of r.loot) {
            B[x][z] = 1;
            CH.push({ x, z, n, o: 0, g: 55 + 18 * r.level });
            deco('tuft' + r.id, x - 0.52, z + 0.42, 1.55);
        }
        // Arena ring of 8 glowing biome obelisks
        for (let i = 0; i < 8; i++) {
            const a = (i + 0.5) * Math.PI / 4;
            const ox = r.bx + round(5.4 * sin(a)), oz = r.bz + round(5.4 * cos(a));
            if (mask[ox * SPAN + oz] === 2) continue;
            B[ox][oz] = 1;
            deco('obelisk' + r.id, ox, oz, 1);
        }
    }

    g.seals = [];
}

export function relief(g, x, z, h) {
    if (x < 63 && z < 63) return h;
    const ramp = min(1, max(0, (max(x, z) - 63) / 7));
    let value = (sin(0.155 * x + 0.148 * z) * 0.48 + cos(0.265 * x - 0.118 * z) * 0.34 + 0.48) * ramp;
    let waterEdge = 0, lavaEdge = 0;
    for (let i = x - 1; i <= x; i++) {
        for (let j = z - 1; j <= z; j++) {
            const t = g.G[i + OFFSET]?.[j + OFFSET];
            if (t === 3 || t === 4) waterEdge++;
            else if (t === 15) lavaEdge++;
        }
    }
    for (const r of originalRealms) {
        const a = min(hypot(x - 0.5 - r.x, z + 1 - r.z) - 6, hypot(x - 0.5 - r.bx, z - 0.5 - r.bz) - 5.2);
        if (a < 4) value *= max(0, a / 4);
    }
    const wf = waterEdge / 4, lf = lavaEdge / 4;
    let outer = value * (1 - wf) * (1 - lf * 0.85) - 0.44 * wf - 0.08 * lf;
    if (waterEdge >= 2) outer = min(outer, -0.14 * wf - 0.06);
    return h * (1 - ramp) + outer * ramp;
}
