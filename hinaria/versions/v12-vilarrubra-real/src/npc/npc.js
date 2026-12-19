import {cue} from '../resonance/audio.js';
import { mirror } from '../world/v6Architecture.js';
import { openForge } from '../combat/forgeAndElements.js';
/**
 * NPC System - Bram (Blacksmith), Yoki (Lore/Replay), Dialogue
 */

import * as THREE from 'three';
import { CONFIG, GAME_IDENTITY } from '../core/config.js';
import { gameState } from '../core/gameState.js';
import { say, updateHUD, setChat } from '../ui/hud.js';
import { CLASSES, POWERS, ARMORS, buildRig, applyAppearance, showFloatingText, spawnEffect } from '../player/player.js';
import { near } from '../world/world.js';
import { Q } from '../quest/quests.js';

let offer = false;

/**
 * Create Bram (Blacksmith NPC)
 */
export function createBram() {
    const mesh = buildRig({role:'blacksmith',skin:0xc07850,hair:0x813018,s:0.78});
    const bram = {
        kind: 'npc',
        name: 'Bram, o Ferreiro',
        tx: 40,
        tz: 29,
        hm: 0,
        mesh,
    };
    return registerNPC(bram);
}

/**
 * Create Yoki (Lore NPC)
 */
export function createYoki() {
    const mesh = buildRig({role:'sage',hair:null,s:0.80});
    const yoki = {
        kind: 'npc',
        name: 'Yoki, o Olho-Parado',
        tx: 14,
        tz: 14,
        mesh,
    };
    const seat = new THREE.Mesh(new THREE.DodecahedronGeometry(.487),new THREE.MeshLambertMaterial({color:0x526475}));
    seat.scale.set(1,.64,1);seat.position.set(14,.22,13.96);gameState.scene.add(seat);
    const mir=mirror();mir.position.set(15.07,0,14.45);mir.rotation.y=-.55;gameState.scene.add(mir);
    gameState.glass=mir.getObjectByName('mirrorScreen');
    const gl = new THREE.PointLight(0x55ff88, 0.7, 3.5);
    gl.position.set(15.1, 0.6, 14.9);
    gameState.scene.add(gl);
    
    return registerNPC(yoki);
}

function registerNPC(npc) {
    npc.x = npc.tx;
    npc.z = npc.tz;
    npc.mesh.position.set(npc.x, gameState.getHeightAt(npc.x, npc.z), npc.z);
    npc.mesh.userData.e = npc;
    gameState.scene.add(npc.mesh);
    
    const g = document.createElement('div');
    g.className = 'tag';
    g.innerHTML = npc.name;
    document.getElementById('ov').appendChild(g);
    npc.tag = g;
    gameState.ents.push(npc);
    return npc;
}

/**
 * Bram dialogue
 */
export function replyBram(q) {
    if (/forja|forjar|upar|melhorar|infusao|arma/.test(q)) { openForge(); return 'Abri minha <b>Forja do Eclipse (+1 a +10)</b>! Traga ouro e <b>Essência</b> para despertar a aura da sua arma ou trocar o elemento.'; }
    if (/^(hi|oi|ola|salve|hello)\b/.test(q)) return 'Salve, forasteiro! Sou Bram, ferreiro de Vilarrubra. Pergunte do meu <b>job</b>, do meu <b>name</b>, veja meu <b>trade</b> ou diga <b>forja</b> para melhorar sua arma até +10.';
    if (/job|trabalho|oficio/.test(q)) return 'Forjo lâminas e conserto armaduras. Mas ninguém me traz minério de verdade faz anos.';
    if (/name|nome/.test(q)) return 'Bram. Meu pai era Bram, meu avô era Bram. Falta imaginação nesta família.';
    if (/armadura|couro|malha|placas/.test(q)) {
        const a = ARMORS.findIndex((x, i) => i && q.includes(x.k));
        if (a < 1) return 'Tenho <b>couro</b> (60), <b>malha</b> (160) e <b>placas</b> (320). Qual delas?';
        if (gameState.P.ar >= a) return 'Você já veste algo igual ou melhor.';
        if (gameState.P.gold < ARMORS[a].cost) return 'Faltam moedas, forasteiro. Volte depois de caçar.';
        gameState.P.gold -= ARMORS[a].cost;
        gameState.P.ar = a;
        applyAppearance(gameState.P);
        updateHUD();
        return 'Fica bem em você. Isso aguenta uns golpes!';
    }
    if (/trade|comprar|vender|loja/.test(q)) { offer = true; return 'Tenho uma espada curta por <b>40 de ouro</b> (+3 de dano). Diga <b>yes</b> pra levar. Pra armaduras, diga <b>couro</b>, <b>malha</b> ou <b>placas</b>.'; }
    if (offer && /^(yes|sim|s)$/.test(q)) { offer = false; if (gameState.P.bonus) return 'Você já tem uma. Não vendo duas pra mesma mão.'; if (gameState.P.gold < 40) return 'Faltam moedas, forasteiro. Volte depois de caçar uns ratos.'; gameState.P.gold -= 40; gameState.P.bonus = 3; updateHUD(); return 'Pronto! Lâmina nova. Tente não perder.'; }
    if (offer && /^(no|nao|n)$/.test(q)) { offer = false; return 'Como quiser.'; }
    if (/bye|tchau|adeus/.test(q)) return 'Até logo, e cuidado com os trolls!';
    return 'Hm? Não entendi, forasteiro. Tente <b>job</b>, <b>name</b> ou <b>trade</b>.';
}

/**
 * Yoki dialogue
 */
export function replyYoki(q) {
    if (/^(hi|oi|ola|salve|hello)\b/.test(q)) return 'Hm. Tu chegou. Faz tempo que eu te vejo lutar. Pergunte do meu <b>name</b>, da <b>tribo</b> ou do <b>espelho</b>.';
    if (/name|nome/.test(q)) return 'Yoki. Na tribo me chamavam de Olho-Parado. Eu gostava.';
    if (/job|trabalho|oficio/.test(q)) return 'Eu observo. Quem observa lembra. Quem lembra não cai duas vezes do mesmo jeito.';
    if (/tribo|garra|tribe/.test(q)) return 'Garra Cinzenta. Ensinavam a esquecer a dor. Na noite em que os Quebra-Presas desceram, esquecer foi o que nos matou.';
    if (/espelho|caixa|gol|mirror/.test(q)) return 'Achei no fundo da caverna. Mostra um campo verde, gente gritando e uma bola que faz curva. Ninguém morre lá, e a vitória é bonita.';
    if (/replay|treinar|train|aprender/.test(q)) { if (gameState.P.rl) return 'Tu já sabe. Agora usa: tecla <b>4</b> ou <b>R</b>.'; gameState.P.rl = 1; document.getElementById('s3').style.display = ''; document.getElementById('s3').textContent = '4 Replay'; return 'Replay não é magia. É lembrar de verdade. Toma: a tecla <b>4</b> ou <b>R</b> te leva uns segundos pra trás (20 de mana, 30s de espera).'; }
    if (/de novo|denovo/.test(q)) return 'De novo. Até tu lembrar.';
    if (/bye|tchau|adeus/.test(q)) return 'Vai. Quando cair, eu levanto.';
    return 'Hm. Tenta <b>name</b>, <b>tribo</b>, <b>espelho</b> ou <b>replay</b>.';
}

/**
 * Talk to nearby NPC
 */
export function talk(raw) {
    say(`<b>Você:</b> ${escapeHtml(raw)}`);
    const n = near(gameState.P, gameState.N) <= 3 ? gameState.N : near(gameState.P, gameState.Y) <= 3 ? gameState.Y : null;
    if (!n) return;
    const q = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const qr = Q.talk(n === gameState.Y ? 'yoki' : 'bram', q);
    setTimeout(() => say(`<b>${n.name}:</b> ${qr ?? (n === gameState.Y ? replyYoki(q) : replyBram(q))}`, 'npc'), 350);
}

function escapeHtml(s) {
    return s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

/**
 * Update NPCs (called each frame)
 */
export function updateNPCs(dt) {
    const g=gameState;
    for(const npc of [g.N,g.Y]){
        const close=near(g.P,npc)<=3;
        const goal=close?Math.atan2(g.P.x-npc.x,g.P.z-npc.z):npc===g.N?Math.PI/2:1.12;
        const a=goal-npc.mesh.rotation.y;
        npc.mesh.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-6*dt));
        if(npc===g.N&&npc.ringAt&&g.t>=npc.ringAt){cue('forge',npc);npc.ringAt=0}
        if(npc===g.N&&!close&&(npc.hm-=dt)<=0){
            npc.ringAt=g.t+.32;
            npc.hm=1.82;npc.at=1;npc.attackDuration=.74;
        }
    }
    if(g.glass&&!g.reduce)g.glass.material.emissive.setRGB(.04,.32+.13*Math.sin(g.t*2.5),.12);
}

// Store references for talk()
gameState.N = null;
gameState.Y = null;

export function setNPCRefs(N, Y) {
    gameState.N = N;
    gameState.Y = Y;
}
