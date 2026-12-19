/**
 * Crônicas do Eclipse Partido — Lore Principal (6 Capítulos), 8 NPCs das Mega-Ilhas & 27 Monólitos do Códice
 * - Conecta Vilarrubra, Bram, Yoki, os Quebra-Presas, os 5 Selos, os Ecos de Além-Véu (Sessão Anime) e Vhal
 * - 27 Monólitos brilhantes espalhados pelas 9 ilhas (0 draw calls extras via Brush) que dão passivas permanentes!
 * - Integrado diretamente no Diário (J) com abas Crônicas e Códice + interação por proximidade com NPCs das ilhas
 */
import { gameState as g } from '../core/gameState.js';
import { realms } from '../world/realms.js';
import { buildRig, showFloatingText } from '../player/player.js';
import { cue, rankTone } from '../resonance/audio.js';
import { play } from '../resonance/effects.js';
import { shake, zoomPunch, screenFlash } from '../combat/juice.js';
import { spawnLootFountain } from '../combat/dopamine.js';
import { isTowerActive } from '../combat/tower.js';
import { isAnimeDuelActive } from '../combat/animeDuel.js';

const { sin, cos, hypot, max, min, PI } = Math;
const STORAGE_KEY = 'hinaria.v13.chronicles';

// ==================== CAMPANHA PRINCIPAL: 6 CAPÍTULOS ====================
export const CHRONICLES = [
    {
        id: 'ch1', num: 1, islandId: 0, reqLv: 1,
        title: 'Cap. I — A Noite Sem Grilos',
        subtitle: 'Vilarrubra Real · O Despertar do Quinto Selo',
        summary: 'Há três noites os grilos calaram nos campos de Vilarrubra. Os ratos fogem carregando Estilhaços de Sonho — sinal de que o selo do Eclipse começou a vazar.',
        steps: [
            { type: 'discover', target: 'Mirante do Vale', text: 'Suba ao Mirante do Vale para ver o brilho no horizonte' },
            { type: 'kill', k: 'rat', count: 4, text: 'Derrote 4 Ratos inquietos nos campos' },
            { type: 'discover', target: 'Farol das Marés', text: 'Cruze a ponte sul e alcance a Costa de Nácar' },
        ],
        reward: { xp: 320, gold: 120, ess: 2, relic: 0 },
        epilogue: 'Do alto do Farol, você vê o oceano partido. Hinária não é mais um continente — é um arquipélago mantido de pé por um sonho que está rachando.',
    },
    {
        id: 'ch2', num: 2, islandId: 7, reqLv: 8,
        title: 'Cap. II — A Maré que Não Volta',
        subtitle: 'Costa de Nácar · O Primeiro Selo',
        summary: 'O capitão Neril presenciou o dia em que o continente se partiu. Corrompido pelo Eclipse, ele aprisiona navios e busca uma rota para o passado.',
        steps: [
            { type: 'talk', npcId: 'mareia', text: 'Converse com Maréia, a Faroleira, na Costa de Nácar' },
            { type: 'kill', zone: 7, boss: false, count: 5, text: 'Derrote 5 Corsários na Costa de Nácar' },
            { type: 'kill', zone: 7, boss: true, count: 1, text: 'Derrote Neril, o Náufrago, na Arena de Nácar' },
        ],
        reward: { xp: 1850, gold: 480, ess: 3, relic: 1 },
        epilogue: 'Com o Primeiro Selo estabilizado, uma carta molhada revela que os mercenários Quebra-Presas estão minerando Estilhaços na Ilha de Ardu.',
    },
    {
        id: 'ch3', num: 3, islandId: 12, reqLv: 16,
        title: 'Cap. III — Cinzas da Tribo de Yoki',
        subtitle: 'Ilha de Ardu · A Vingança da Garra Cinzenta',
        summary: 'Na Ilha de Ardu, ruínas azuis cantam na mesma frequência do Espelho de Yoki. Kragh, líder dos Quebra-Presas, dizimou a tribo Garra Cinzenta para roubar o segredo do tempo.',
        steps: [
            { type: 'talk', npcId: 'kaelen', text: 'Fale com Kaelen da Garra na Ilha de Ardu' },
            { type: 'kill', zone: 12, boss: false, count: 6, text: 'Derrote 6 Saqueadores de Ardu nas ruínas' },
            { type: 'kill', zone: 12, boss: true, count: 1, text: 'Derrote Kragh, o Quebra-Presas' },
        ],
        reward: { xp: 4200, gold: 980, ess: 5, relic: 1 },
        epilogue: 'Kragh confessa antes de cair: ele não agia sozinho. Um antigo ferreiro de Vilarrubra está forjando armas de Eclipse no sul do arquipélago.',
    },
    {
        id: 'ch4', num: 4, islandId: 8, reqLv: 28,
        title: 'Cap. IV — O Outono e o Gelo Eterno',
        subtitle: 'Bosque de Âmbar & Coroa de Geada · Dois Selos',
        summary: 'Dois antigos guardiões congelaram o próprio destino: o Rei das Folhas prendeu sua floresta num outono sem fim, e o General Skeld sepultou seu exército no gelo.',
        steps: [
            { type: 'talk', npcId: 'sylvia', text: 'Ouça Sylvia das Folhas no Bosque de Âmbar' },
            { type: 'kill', zone: 8, boss: true, count: 1, text: 'Derrote O Rei das Folhas no Bosque de Âmbar' },
            { type: 'talk', npcId: 'torin', text: 'Fale com Torin do Bastião na Coroa de Geada' },
            { type: 'kill', zone: 9, boss: true, count: 1, text: 'Derrote Skeld, o Imóvel, na Coroa de Geada' },
        ],
        reward: { xp: 14500, gold: 2800, ess: 7, relic: 2 },
        epilogue: 'Os selos do Outono e da Geada revelam a verdade: os Cinco Guardiões não eram monstros — eram heróis que se sacrificaram quando os reis de Vilarrubra quebraram o Sol do Sonho.',
    },
    {
        id: 'ch5', num: 5, islandId: 13, reqLv: 50,
        title: 'Cap. V — Fendas de Além-Véu',
        subtitle: 'Recife dos Ecos & Areias de Ilyr · A Origem dos Heróis',
        summary: 'No centro do Mar Partido, o Recife dos Ecos rasga a fronteira entre universos — trazendo guerreiros lendários (Naruto, Luffy, Goku, Zoro, Sasuke e Jotaro) como Ecos de Além-Véu.',
        steps: [
            { type: 'talk', npcId: 'vespera', text: 'Converse com Vespera das Fendas no Recife dos Ecos' },
            { type: 'kill', zone: 13, boss: true, count: 1, text: 'Derrote O Espelho Vivo no Recife dos Ecos' },
            { type: 'talk', npcId: 'amara', text: 'Fale com Amara do Oásis nas Areias de Ilyr' },
            { type: 'kill', zone: 10, boss: true, count: 1, text: 'Derrote Sárion, o Eterno, nas Areias de Ilyr' },
        ],
        reward: { xp: 34000, gold: 6400, ess: 10, relic: 2 },
        epilogue: 'Com quatro Selos alinhados, o Espelho confirma: o espírito de luta dos Ecos de Além-Véu é a única força capaz de atravessar a Fortaleza de Cinzas e encarar Vhal.',
    },
    {
        id: 'ch6', num: 6, islandId: 14, reqLv: 74,
        title: 'Cap. VI — O Julgamento do Eclipse',
        subtitle: 'Fortaleza de Cinzas & Caldeira do Véu · Ato Final',
        summary: 'Malakor, o antigo mestre de Bram, forja correntes sombrias para o Eclipse. Além da sua bastilha espera Vhal, o Primeiro Guardião traído há mil anos.',
        steps: [
            { type: 'talk', npcId: 'doran', text: 'Fale com Doran, o Desertor, na Fortaleza de Cinzas' },
            { type: 'kill', zone: 14, boss: true, count: 1, text: 'Derrote Malakor, o Forjador, na Fortaleza de Cinzas' },
            { type: 'talk', npcId: 'lyra', text: 'Ouça Lyra, a Testemunha, na entrada da Caldeira do Véu' },
            { type: 'kill', zone: 11, boss: true, count: 1, text: 'Derrote Vhal, o Eclipse, na Caldeira do Véu' },
        ],
        reward: { xp: 92000, gold: 18000, ess: 20, relic: 3 },
        epilogue: 'Vhal cai de joelhos e o céu clareia sobre Vilarrubra. Os grilos voltam a cantar pela primeira vez em uma era — mas o Arquipélago de Hinária agora é seu para dominar.',
    },
];

// ==================== DIÁLOGOS DE LORE DOS 8 NPCS DAS ILHAS ====================
const ISLAND_NPC_LORE = {
    mareia: {
        greet: 'O Farol das Marés acendeu sozinho quando os grilos calaram em Vilarrubra. O capitão Neril ainda ronda a praia sul procurando o continente que afundou há mil anos.',
        lore: 'Dizem que quando os antigos reis tentaram prender o tempo dentro de um espelho, o Sol do Sonho rachou — e o oceano engoliu metade de Hinária numa única noite.',
    },
    kaelen: {
        greet: 'Você conhece o velho Yoki?! Eu sou Kaelen, o último sobrevivente da Garra Cinzenta. Kragh e os Quebra-Presas destruíram nossa aldeia para escavar Estilhaços de Sonho.',
        lore: 'O poder Replay de Yoki não é feitiçaria — é um eco do Espelho Primordial. Derrote Kragh na cratera leste e vengue nossa tribo!',
    },
    sylvia: {
        greet: 'Silêncio... ouça as folhas que nunca apodrecem. O Rei das Folhas era um druida gentil antes de receber o Segundo Selo. Agora ele congela o outono pela força.',
        lore: 'Cada um dos Cinco Guardiões aceitou carregar um pedaço da ferida do Eclipse. Com os séculos, a dor virou obsessão.',
    },
    torin: {
        greet: 'Mantenha a guarda alta, viajante. Os sinos do Bastião de Vidro congelaram no meio da última batalha. O General Skeld se trancou no gelo com toda a sua legião.',
        lore: 'Ele acredita que se ninguém se mover, o Eclipse não pode avançar. Só derrotando Skeld você libertará o Terceiro Selo.',
    },
    vespera: {
        greet: 'Bem-vindo ao Recife dos Ecos — onde o céu rasga outros mundos! É por estas águas que guerreiros de espírito indomável como Naruto, Luffy, Goku, Zoro, Sasuke e Jotaro atravessam como Ecos de Além-Véu.',
        lore: 'O Espelho Vivo no centro da ilha copia qualquer alma que passa perto. Destrua a anomalia e o caminho para os desertos de Ilyr ficará claro.',
    },
    amara: {
        greet: 'Nas Areias de Ilyr a sombra queima. Sárion ficou obcecado em impedir a noite quando o Eclipse surgiu — e transformou todo um reino em poeira dourada.',
        lore: 'Entre os obeliscos do Templo do Meio-Dia também fica a Arena de Duelo Anime, onde os Ecos de Além-Véu testam sua força.',
    },
    doran: {
        greet: 'Eu servi na Forja Negra até descobrir a verdade: Malakor foi o mestre que ensinou Bram a forjar em Vilarrubra! Ele vendeu o ofício aos Quebra-Presas por poder do Eclipse.',
        lore: 'Bram nunca perdoou a traição do mestre — é por isso que ele forja armas de luz até +10 para deter o que Malakor criou aqui.',
    },
    lyra: {
        greet: 'Você chegou ao fim do mundo conhecido: a Caldeira do Véu. Lá dentro espera Vhal — não um demônio, mas o Primeiro Guardião traído pelos reis que construíram Vilarrubra.',
        lore: 'Vhal quer destruir o sonho artificial para acordar a realidade, mesmo que o arquipélago inteiro pereça. Encare-o e escreva o destino de Hinária.',
    },
};

// ==================== 27 MONÓLITOS DE LORE (3 POR ILHA × 9 ILHAS) ====================
const RAW_MONOLITHS = [
    // Vilarrubra (0) — already world coords
    { id: 'm0_1', islandId: 0, x: 34, z: 18, col: 0xefca81, title: 'A Coroa dos Sete Reis', text: 'Inscrição na Cidadela: "Para que nossos nomes nunca morram, selaremos o Sol do Sonho no Espelho e deteremos a marcha das eras."' },
    { id: 'm0_2', islandId: 0, x: 14, z: 22, col: 0x7effda, title: 'Juramento da Garra Cinzenta', text: 'Diário de Yoki: "Quem lembra não cai duas vezes. Quando o espelho rachar, um forasteiro sem passado aprenderá a dobrar o tempo."' },
    { id: 'm0_3', islandId: 0, x: 56, z: 46, col: 0xffb866, title: 'A Noite Sem Grilos', text: 'Crônica do Portão Sul: "Os insetos calaram antes da aurora. Os cães uivaram para o mar. O Quinto Selo começou a respirar."' },
    // Costa de Nácar (7)
    { id: 'm7_1', islandId: 7, dx: -6, dz: -2, col: 0x60efdb, title: 'Diário do Último Navio', text: 'Registro náutico: "O horizonte abriu em chamas roxas. Onde ontem havia estradas, hoje só há recifes e água salgada."' },
    { id: 'm7_2', islandId: 7, dx: 12, dz: -6, col: 0x60efdb, title: 'A Promessa de Neril', text: '"Se o continente afundou, navegarei contra o tempo até ver meu porto inteiro de novo." — Capitão Neril.' },
    { id: 'm7_3', islandId: 7, dx: 6, dz: 14, col: 0x60efdb, title: 'Sal e Sonho', text: 'As pérolas de Nácar não são feitas de areia, mas de microscópicos Estilhaços de Sonho polidos pela maré.' },
    // Ilha de Ardu (12)
    { id: 'm12_1', islandId: 12, dx: -10, dz: 8, col: 0x58b8ff, title: 'A Queda da Aldeia Calada', text: 'Pedra quebrada: "Kragh chegou sem bandeira, guiado por forjas negras. Levou nossos espelhos e deixou apenas cinzas."' },
    { id: 'm12_2', islandId: 12, dx: 6, dz: -10, col: 0x58b8ff, title: 'O Canto das Ruínas', text: 'As colunas de Ardu zumbem em uníssono quando alguém carrega um Estilhaço — eram as antigas antenas do Sol do Sonho.' },
    { id: 'm12_3', islandId: 12, dx: 10, dz: 10, col: 0x58b8ff, title: 'Ordens dos Quebra-Presas', text: 'Bilhete rasgado: "Entreguem cada cristal azul na Fortaleza de Cinzas. O mestre Malakor paga o triplo em ouro."' },
    // Bosque de Âmbar (8)
    { id: 'm8_1', islandId: 8, dx: -14, dz: 10, col: 0xffa568, title: 'O Pacto do Outono', text: '"Nenhuma folha tocará o chão enquanto eu viver." — O voto que transformou um druida protetor no Rei das Folhas.' },
    { id: 'm8_2', islandId: 8, dx: 10, dz: -12, col: 0xffa568, title: 'Lanternas da Memória', text: 'Cada lanterna pendurada na Árvore dos Votos guarda o nome de um vilarejo engolido pelo Mar Partido.' },
    { id: 'm8_3', islandId: 8, dx: 2, dz: 14, col: 0xffa568, title: 'Semente Incorruptível', text: 'Sob a casca de âmbar ainda pulsa seiva viva — sinal de que o Bosque pode voltar a florescer quando o Eclipse ceder.' },
    // Coroa de Geada (9)
    { id: 'm9_1', islandId: 9, dx: -12, dz: 10, col: 0x90dbff, title: 'O Último Sino', text: 'O badalo congelou no ar no instante exato em que Skeld cravou o Terceiro Selo no chão do Bastião.' },
    { id: 'm9_2', islandId: 9, dx: 8, dz: -14, col: 0x90dbff, title: 'Legião Silenciosa', text: 'Os soldados congelados nas muralhas ainda seguram escudos apontados para o sudeste — na direção da Caldeira do Véu.' },
    { id: 'm9_3', islandId: 9, dx: 2, dz: 14, col: 0x90dbff, title: 'Carta de Skeld a Vhal', text: '"Perdoa-me, irmão. Os reis mentiram para nós, mas se eu soltar o gelo agora, o povo de Vilarrubra não sobreviverá."' },
    // Recife dos Ecos (13)
    { id: 'm13_1', islandId: 13, dx: -10, dz: 10, col: 0xc47bff, title: 'A Teoria de Além-Véu', text: 'O Eclipse não partiu apenas terras — rasgou janelas para outros universos onde guerreiros lutam com Chakra, Haki, Ki e Stands.' },
    { id: 'm13_2', islandId: 13, dx: 10, dz: -10, col: 0xc47bff, title: 'Ressonância dos Heróis', text: 'Quando um lutador de Hinária desperta a Alma de um Eco (Naruto, Luffy, Goku, Zoro, Sasuke ou Jotaro), o Espelho reconstrói seu poder em carne e aura.' },
    { id: 'm13_3', islandId: 13, dx: -2, dz: -12, col: 0xc47bff, title: 'A Torre Entre Mundos', text: 'A Fenda da Torre do Eclipse na Praça do Sol é um reflexo direto deste recife — uma escada infinita feita de batalhas passadas.' },
    // Areias de Ilyr (10)
    { id: 'm10_1', islandId: 10, dx: -14, dz: 6, col: 0xffd16f, title: 'O Sol Que Não Dorme', text: 'Sárion arrancou a noite do céu de Ilyr com o Quarto Selo. Sem sono, seu império enlouqueceu sob a luz eterna.' },
    { id: 'm10_2', islandId: 10, dx: 14, dz: -8, col: 0xffd16f, title: 'Arena dos Desafiantes', text: 'Os antigos duelistas de Ilyr ergueram o círculo de obeliscos para provar que a vontade humana supera qualquer maldição.' },
    { id: 'm10_3', islandId: 10, dx: -2, dz: 14, col: 0xffd16f, title: 'Oásis Sob as Dunas', text: 'A água pura no fundo das dunas só brota onde a luz do sol encontra o perdão.' },
    // Fortaleza de Cinzas (14)
    { id: 'm14_1', islandId: 14, dx: -12, dz: 8, col: 0xff8a47, title: 'O Aprendiz e o Mestre', text: 'Marca de ferreiro partida ao meio: Bram herdou a bigorna solar; Malakor escolheu temperar aço no sangue do Eclipse.' },
    { id: 'm14_2', islandId: 14, dx: 10, dz: -10, col: 0xff8a47, title: 'Forja das Correntes', text: 'Os lingotes negros da Fortaleza foram criados para drenar os Selos e alimentar o exército dos Quebra-Presas.' },
    { id: 'm14_3', islandId: 14, dx: -2, dz: -12, col: 0xff8a47, title: 'Último Aviso de Bram', text: '"Se encontrar Malakor, não hesite. O homem que me ensinou a forjar morreu no dia em que ouviu o chamado do Véu."' },
    // Caldeira do Véu (11)
    { id: 'm11_1', islandId: 11, dx: -14, dz: 8, col: 0xff786c, title: 'A Traição dos Reis', text: 'Verdade gravada em basalto: os reis de Vilarrubra sacrificaram Vhal vivo como âncora do Quinto Selo e apagaram seu nome da história.' },
    { id: 'm11_2', islandId: 11, dx: 8, dz: -12, col: 0xff786c, title: 'O Olho do Eclipse', text: '"Um mundo sustentado por mentiras merece acordar." — Palavras de Vhal antes de acender a Caldeira.' },
    { id: 'm11_3', islandId: 11, dx: -2, dz: 14, col: 0xff786c, title: 'Além dos Sonhos', text: 'A profecia final: "Quando o herói de dois mundos equilibrar os cinco selos sem apagar a memória, Hinária enfim viverá desperta."' },
];

let deps = {};
let monoliths = [];
let islandNPCs = [];
let nearbyIslandNpc = null;
let talkBtn = null;
let loreToast = null;
let loreToastTimer = 0;

let state = {
    chapterIdx: 0, // 0..6 (6 = all chapters completed!)
    stepIdx: 0,
    stepProg: 0,
    codex: [], // collected monolith IDs
};

function loadChronicles() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!raw) return;
        if (Number.isInteger(raw.chapterIdx) && raw.chapterIdx >= 0 && raw.chapterIdx <= CHRONICLES.length) {
            state.chapterIdx = raw.chapterIdx;
        }
        if (Number.isInteger(raw.stepIdx) && raw.stepIdx >= 0) state.stepIdx = raw.stepIdx;
        if (Number.isInteger(raw.stepProg) && raw.stepProg >= 0) state.stepProg = raw.stepProg;
        if (Array.isArray(raw.codex)) state.codex = raw.codex.filter(id => RAW_MONOLITHS.some(m => m.id === id));
    } catch {}
}

function saveChronicles() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
}

/**
 * Permanent Exploration Passives unlocked by collecting Lore Monoliths (0..27).
 */
export function getCodexBonuses() {
    const n = state.codex.length;
    const xpMult = n * 0.015 + (n >= 27 ? 0.05 : 0);
    const goldMult = n * 0.015 + (n >= 27 ? 0.05 : 0);
    const bossDmg = (n >= 5 ? 0.06 : 0) + (n >= 12 ? 0.08 : 0) + (n >= 20 ? 0.10 : 0) + (n >= 27 ? 0.15 : 0);
    const moveSpeed = n >= 12 ? 0.08 : 0;
    const critDmg = n >= 20 ? 0.10 : 0;
    const dmgMult = n >= 27 ? 0.15 : 0;
    return { count: n, total: RAW_MONOLITHS.length, xpMult, goldMult, bossDmg, moveSpeed, critDmg, dmgMult };
}

export function getChronicleState() {
    const ch = CHRONICLES[state.chapterIdx] || null;
    const step = ch ? ch.steps[state.stepIdx] || null : null;
    return {
        chapterIdx: state.chapterIdx,
        chapter: ch,
        stepIdx: state.stepIdx,
        step,
        prog: state.stepProg,
        doneAll: state.chapterIdx >= CHRONICLES.length,
        codex: state.codex,
        monoliths,
    };
}

function resolveMonolithCoords() {
    monoliths = RAW_MONOLITHS.map(m => {
        if (m.islandId === 0) return { ...m };
        const r = realms.find(x => x.id === m.islandId);
        if (!r) return { ...m, x: 34, z: 35 };
        // Place cleanly inside island and snap to nearest walkable tile if blocked
        let bx = Math.round(r.cx + (m.dx || 0));
        let bz = Math.round(r.cz + (m.dz || 0));
        if (g.B?.[bx]?.[bz] || !g.RC?.[bx * g.W + bz]) {
            let found = false;
            for (let rad = 1; rad <= 6 && !found; rad++) {
                for (let u = bx - rad; u <= bx + rad && !found; u++) {
                    for (let v = bz - rad; v <= bz + rad && !found; v++) {
                        if (u > 0 && v > 0 && u < g.W - 1 && v < g.W - 1 && !g.B[u][v] && g.RC[u * g.W + v]) {
                            bx = u; bz = v; found = true;
                        }
                    }
                }
            }
        }
        return { ...m, x: bx, z: bz };
    });
}

function spawnIslandNPCs() {
    if (!g.scene || typeof document === 'undefined') return;
    islandNPCs = [];
    for (const r of realms) {
        if (!r.npc) continue;
        const { id, name, role, x, z } = r.npc;
        let nx = x, nz = z;
        if (g.B?.[nx]?.[nz]) { nx = r.x; nz = r.z + 1; }
        const mesh = buildRig({ role: role || 'sage', s: 0.75 });
        const npc = {
            kind: 'npc',
            islandNpc: true,
            npcId: id,
            realmId: r.id,
            name,
            x: nx, z: nz, tx: nx, tz: nz,
            mesh,
        };
        mesh.position.set(nx, g.getHeightAt(nx, nz), nz);
        mesh.userData.e = npc;
        g.scene.add(mesh);

        const tag = document.createElement('div');
        tag.className = 'tag';
        tag.innerHTML = name;
        document.getElementById('ov')?.appendChild(tag);
        npc.tag = tag;
        g.ents.push(npc);
        islandNPCs.push(npc);
    }
}

function ensureDOM() {
    if (typeof document === 'undefined') return;
    if (!talkBtn) {
        talkBtn = document.createElement('button');
        talkBtn.id = 'islandTalkBtn';
        talkBtn.type = 'button';
        talkBtn.hidden = true;
        talkBtn.onclick = (e) => {
            e.stopPropagation();
            if (nearbyIslandNpc) talkToIslandNPC(nearbyIslandNpc);
        };
        document.body.appendChild(talkBtn);
    }
    if (!loreToast) {
        loreToast = document.createElement('div');
        loreToast.id = 'loreToast';
        loreToast.hidden = true;
        loreToast.onclick = () => { loreToastTimer = 0; loreToast.hidden = true; };
        document.getElementById('ov')?.appendChild(loreToast);
    }
}

function showLorePopup(badge, title, text, col = '#ffd875') {
    ensureDOM();
    if (!loreToast) return;
    loreToast.style.setProperty('--lc', col);
    loreToast.innerHTML = `<small>${badge}</small><b>${title}</b><p>${text}</p>`;
    loreToast.hidden = false;
    loreToastTimer = 6.0;
}

function advanceChronicleStep() {
    const ch = CHRONICLES[state.chapterIdx];
    if (!ch) return;
    state.stepIdx++;
    state.stepProg = 0;

    if (state.stepIdx >= ch.steps.length) {
        // Complete Chapter!
        const rw = ch.reward;
        state.chapterIdx++;
        state.stepIdx = 0;
        state.stepProg = 0;
        saveChronicles();

        if (g.P) {
            g.P.gold += rw.gold;
            deps.grantXp?.(rw.xp);
            if (rw.ess) deps.addEssence?.(rw.ess, g.P);
            if (rw.relic >= 0) deps.dropRelicAt?.(g.P.x + 0.5, g.P.z + 0.5, rw.relic);
            spawnLootFountain(g.P.x, g.P.z, rw.gold, rw.xp, { maxGold: 18, maxXp: 14, spread: 2.8, lift: 5.0 });
            rankTone(7);
            play('reward', g.P);
            shake(0.28, 0.22);
            zoomPunch(-0.10);
            screenFlash('level', 0.72, 1.8);
            showFloatingText(g.P, `📖 ${ch.title} CONCLUÍDO!`, '#ffe478', 'counter');
        }
        showLorePopup(`CAPÍTULO ${ch.num} CONCLUÍDO · +${rw.xp} XP · +${rw.gold} OURO`, ch.title, ch.epilogue, '#ffe478');
        deps.say?.(`<b>${ch.title} concluído!</b> ${ch.epilogue}`, 'npc');
        if (CHRONICLES[state.chapterIdx]) {
            const nxt = CHRONICLES[state.chapterIdx];
            deps.say?.(`<b>Próximo capítulo liberado:</b> ${nxt.title} — ${nxt.steps[0].text}.`, 'sys');
        }
        deps.updateHUD?.();
    } else {
        saveChronicles();
        const nextStep = ch.steps[state.stepIdx];
        cue('discovery');
        deps.say?.(`<b>${ch.title}:</b> ${nextStep.text}.`, 'sys');
    }
    syncNpcMarkers();
}

function syncNpcMarkers() {
    const ch = CHRONICLES[state.chapterIdx];
    const step = ch?.steps[state.stepIdx];
    for (const npc of islandNPCs) {
        if (!npc.tag) continue;
        const needTalk = step?.type === 'talk' && step.npcId === npc.npcId;
        npc.tag.innerHTML = (needTalk ? '<span class="qm">!</span>' : '') + npc.name;
    }
}

export function talkToIslandNPC(npc) {
    if (!npc) return;
    const data = ISLAND_NPC_LORE[npc.npcId];
    const ch = CHRONICLES[state.chapterIdx];
    const step = ch?.steps[state.stepIdx];

    cue('open');
    if (data) {
        showLorePopup(npc.name.toUpperCase(), ch && step?.npcId === npc.npcId ? ch.title : 'Crônicas da Ilha', `${data.greet} ${data.lore}`, '#7cf5ff');
        deps.say?.(`<b>${npc.name}:</b> ${data.greet}`, 'npc');
        deps.say?.(`<b>${npc.name}:</b> <i>${data.lore}</i>`, 'sys');
    }

    if (step?.type === 'talk' && step.npcId === npc.npcId) {
        advanceChronicleStep();
    }
}

export function interactNearbyIslandNPC() {
    if (!nearbyIslandNpc) return false;
    talkToIslandNPC(nearbyIslandNpc);
    return true;
}

/**
 * Emit gameplay events into the 6-Chapter Story Campaign.
 */
export function onChronicleKill(enemy) {
    const ch = CHRONICLES[state.chapterIdx];
    if (!ch || !enemy || enemy.tower || enemy.animeDuel) return;
    const step = ch.steps[state.stepIdx];
    if (!step || step.type !== 'kill') return;

    const eZone = enemy.zd?.region?.id ?? enemy.hz;
    const isBoss = Boolean(enemy.zd?.boss);
    if (step.k && enemy.k !== step.k) return;
    if (step.zone !== undefined && eZone !== step.zone) return;
    if (step.boss !== undefined && isBoss !== step.boss) return;

    state.stepProg++;
    if (state.stepProg >= (step.count || 1)) {
        advanceChronicleStep();
    } else {
        saveChronicles();
        showFloatingText(enemy, `📖 ${state.stepProg}/${step.count}`, '#ffe478');
        deps.say?.(`<b>${ch.title}:</b> ${step.text} (${state.stepProg}/${step.count}).`, 'sys');
    }
}

export function onChronicleDiscover(landmarkName) {
    const ch = CHRONICLES[state.chapterIdx];
    if (!ch) return;
    const step = ch.steps[state.stepIdx];
    if (step?.type === 'discover' && step.target === landmarkName) {
        advanceChronicleStep();
    }
}

export function initChronicles(callbacks = {}) {
    deps = callbacks;
    loadChronicles();
    resolveMonolithCoords();
    spawnIslandNPCs();
    ensureDOM();
    syncNpcMarkers();
}

export function updateChronicles(dt) {
    if (loreToastTimer > 0) {
        loreToastTimer -= dt;
        if (loreToastTimer <= 0 && loreToast) loreToast.hidden = true;
    }
    if (!g.P || !g.started || g.ccOpen || isTowerActive() || isAnimeDuelActive()) {
        if (talkBtn) talkBtn.hidden = true;
        return;
    }

    const p = g.P;

    // 1. Auto-collect nearby glowing Lore Monoliths!
    for (let i = 0; i < monoliths.length; i++) {
        const m = monoliths[i];
        if (state.codex.includes(m.id)) continue;
        if (hypot(p.x - m.x, p.z - m.z) <= 2.15) {
            state.codex.push(m.id);
            saveChronicles();
            const n = state.codex.length;
            const bonusXp = 45 + p.lv * 18;
            deps.grantXp?.(bonusXp);
            p.gold += 35;
            rankTone(min(7, 3 + Math.floor(n / 5)));
            play('discovery', p);
            screenFlash('level', 0.45, 2.4);
            showFloatingText(p, `✦ CÓDICE ${n}/${RAW_MONOLITHS.length}!`, '#ffe478', 'counter');
            showLorePopup(`FRAGMENTO DE LORE (${n}/${RAW_MONOLITHS.length}) · +${bonusXp} XP`, m.title, m.text, '#' + m.col.toString(16).padStart(6, '0'));
            deps.say?.(`<b>Códice (${n}/${RAW_MONOLITHS.length}) — ${m.title}:</b> ${m.text}`, 'npc');
            deps.updateHUD?.();
        }
    }

    // 2. Island NPC proximity interaction & gentle facing
    let closest = null, bestD = 3.2;
    for (const npc of islandNPCs) {
        const d = hypot(p.x - npc.x, p.z - npc.z);
        if (d < 12) {
            const goal = d <= 4 ? Math.atan2(p.x - npc.x, p.z - npc.z) : 0;
            const a = goal - npc.mesh.rotation.y;
            npc.mesh.rotation.y += Math.atan2(sin(a), cos(a)) * (1 - Math.exp(-6 * dt));
        }
        if (d < bestD) { bestD = d; closest = npc; }
    }
    nearbyIslandNpc = closest;
    if (talkBtn) {
        talkBtn.hidden = !closest || g.journalOpen || g.optionsOpen;
        if (closest) {
            const label = `💬 Falar com ${closest.name.split(',')[0]} (F)`;
            if (talkBtn.textContent !== label) talkBtn.textContent = label;
        }
    }
}

/**
 * Render uncollected glowing 3D Lore Monoliths across all 9 Mega-Islands inside Brush (0 draw calls!).
 */
export function renderChroniclesFX(brush, t) {
    if (!g.P || isTowerActive() || isAnimeDuelActive()) return;
    const px = g.P.x, pz = g.P.z;
    for (let i = 0; i < monoliths.length; i++) {
        const m = monoliths[i];
        if (hypot(m.x - px, m.z - pz) > 22) continue;
        const collected = state.codex.includes(m.id);
        const y = g.getHeightAt(m.x, m.z);
        if (collected) {
            brush.arc(m.x, m.z, 0.08, 0.55, 0.018, m.col, 0.25, t * 0.8, PI * 2, 0, 14, false, true);
        } else {
            const bob = 1.15 + sin(t * 2.8 + i) * 0.16;
            brush.pillar(m.x, m.z, 0.24, 2.8, m.col, 0xffffff, 0.45, t * 1.6);
            brush.arc(m.x, m.z, 0.10, 0.78, 0.032, m.col, 0.82, t * 2.1, PI * 1.5, 0, 18, true, true);
            brush.diamond(m.x, y + bob, m.z, 0.16, 0.34, m.col, 0.95, t * 2.4, true);
            brush.star(m.x, y + bob + 0.36, m.z, 0.28, 0xfff5c2, 0.92);
        }
    }
}

/**
 * Render HTML for the Crônicas (Cap. 1–6) and Códice (27 Lore Fragments) tabs inside Diário (J).
 */
export function renderChroniclesTabHTML() {
    const chCur = CHRONICLES[state.chapterIdx];
    const cards = CHRONICLES.map((ch, idx) => {
        const done = idx < state.chapterIdx;
        const cur = idx === state.chapterIdx;
        const locked = idx > state.chapterIdx;
        return `
            <div class="chr-card ${done ? 'done' : cur ? 'cur' : 'locked'}">
                <div class="chr-top">
                    <b>${done ? '✓ ' : cur ? '★ ' : '🔒 '}${ch.title}</b>
                    <span>Nv. ${ch.reqLv}+</span>
                </div>
                <small class="chr-sub">${ch.subtitle}</small>
                <p>${ch.summary}</p>
                ${!locked ? `<ol class="chr-steps">${ch.steps.map((s, si) => {
                    const sDone = done || (cur && si < state.stepIdx);
                    const sNow = cur && si === state.stepIdx;
                    const prog = sNow && s.count > 1 ? ` (${state.stepProg}/${s.count})` : '';
                    return `<li class="${sDone ? 'past' : sNow ? 'now' : ''}">${sDone ? '✓' : sNow ? '◆' : '○'} ${s.text}${prog}</li>`;
                }).join('')}</ol>` : ''}
                ${done ? `<div class="chr-epi">“${ch.epilogue}”</div>` : `<div class="chr-rw">Recompensa: <b>+${ch.reward.xp.toLocaleString('pt-BR')} XP</b> · <b>+${ch.reward.gold.toLocaleString('pt-BR')} Ouro</b> · <b>+${ch.reward.ess} ✧</b></div>`}
            </div>
        `;
    }).join('');
    return `<div class="chr-wrap"><p class="chr-lead">${chCur ? `Capítulo ativo: <b>${chCur.title}</b> — ${chCur.steps[state.stepIdx]?.text}` : '👑 Todos os 6 Capítulos das Crônicas do Eclipse Partido foram concluídos!'}</p>${cards}</div>`;
}

export function renderCodexTabHTML() {
    const b = getCodexBonuses();
    const list = RAW_MONOLITHS.map(m => {
        const found = state.codex.includes(m.id);
        const rName = m.islandId === 0 ? 'Vilarrubra' : (realms.find(r => r.id === m.islandId)?.name || 'Ilha');
        return `
            <div class="cdx-item ${found ? 'found' : ''}" style="--cc:#${m.col.toString(16).padStart(6, '0')}">
                <div class="cdx-head"><b>${found ? '✦ ' + m.title : '◇ Monólito Desconhecido'}</b><span>${rName}</span></div>
                <p>${found ? m.text : 'Explore a ilha e aproxime-se dos pilares de luz brilhantes para revelar este registro da história de Hinária.'}</p>
            </div>
        `;
    }).join('');
    return `
        <div class="cdx-wrap">
            <div class="cdx-bonuses">
                <b>Códice de Hinária · ${b.count}/${b.total} Fragmentos</b>
                <div>
                    <span>+${Math.round(b.xpMult * 100)}% XP</span>
                    <span>+${Math.round(b.goldMult * 100)}% Ouro</span>
                    <span>+${Math.round(b.bossDmg * 100)}% Dano Chefes</span>
                    <span>+${Math.round(b.moveSpeed * 100)}% Vel</span>
                    <span>+${Math.round(b.critDmg * 100)}% Dano Crít</span>
                </div>
            </div>
            <div class="cdx-grid">${list}</div>
        </div>
    `;
}
