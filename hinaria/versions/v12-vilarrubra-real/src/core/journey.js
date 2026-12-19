import { gameState as g } from './gameState.js';
import { CLASSES, SKINS, ARMORS, setClass, updateSkillUI } from '../player/player.js';
import { Q } from '../quest/quests.js';
import { QUESTS } from '../quest/questData.js';
import { createQuestSystem } from '../quest/questSystem.js';
import { readFog, restoreFog, updateHUD, say } from '../ui/hud.js';

import {awakenGuardians} from '../combat/combat.js';
import {xpToNext} from '../combat/seaProgression.js';
import {OFFSET} from '../world/capital.js';
const KEY='hinaria.v12.jornada',PREVIOUS='hinaria.v11.jornada',LEGACY='hinaria.v71.jornada';
export function importCapital(raw,size=128){
    const data=parseJourney(raw,size);
    if(!data)return null;
    const old=atob(data.fog), map=new Uint8Array(g.W*g.W).fill(240);
    for(let z=0;z<size;z++)for(let x=0;x<size;x++){
        if(x<26&&z<26)continue;
        map[(z+OFFSET)*g.W+x+OFFSET]=old.charCodeAt(z*size+x);
    }
    const p=data.player;
    if(p.tx<26&&p.tz<26){ p.tx=34;p.tz=35 }
    else {p.tx+=OFFSET;p.tz+=OFFSET}
    let bin='';
    for(let i=0;i<map.length;i+=8192)bin+=String.fromCharCode(...map.subarray(i,i+8192));
    return {...data,fog:btoa(bin),seals:data.seals||[]};
}
export function migrateJourney(raw,size){
    const old=parseJourney(raw,64);
    if(!old)return null;
    const bytes=atob(old.fog), rows=[];
    for(let z=0;z<size;z++)rows.push(bytes.slice(64*z,64*z+64).padEnd(size,String.fromCharCode(240)));
    return {...old,fog:btoa(rows.join('')),seals:[]};
}
const fields = ['cls','sk','lv','xp','gold','ar','bonus','rl','hp','mana','cds','rc','tx','tz'];
const byId = id => document.getElementById(id);
const number = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
const integer = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && number(n, max);

export function parseJourney(raw, size = 64) {
    try {
        const data = JSON.parse(raw);
        if ((data.version !== 1 && data.version !== 2) || !integer(data.time)) return null;
        const p = data.player;
        const maxXp = data.version === 2 ? xpToNext(p.lv) - 1 : p.lv * 50 - 1;
        if (!Object.hasOwn(CLASSES, p.cls) || typeof p.cls !== 'string' ||
            !integer(p.sk, SKINS.length-1) || !integer(p.ar, ARMORS.length-1) ||
            !integer(p.lv, 100000) || !p.lv || !integer(p.xp, maxXp) ||
            !integer(p.gold) || ![0,3].includes(p.bonus) || !integer(p.rl, 1) ||
            !integer(p.tx, size-1) || !integer(p.tz, size-1) ||
            !Array.isArray(p.cds) || p.cds.length !== 3 || !p.cds.every(n => number(n,60)) ||
            !number(p.rc,30)) return null;
        const c = CLASSES[p.cls];
        if (!number(p.hp, c.hp+(p.lv-1)*c.up) || p.hp <= 0 || !number(p.mana, c.mp+(p.lv-1)*c.mu)) return null;
        if (![data.chests,data.places].every(list => Array.isArray(list) && list.every(n => typeof n === 'string'))) return null;
        if (typeof data.fog !== 'string' || atob(data.fog).length !== size*size) return null;
        if(data.seals!==undefined&&(!Array.isArray(data.seals)||new Set(data.seals).size!==data.seals.length||
           !data.seals.every(i=>Number.isInteger(i)&&i>=7&&i<=11)||data.seals.includes(11)&&data.seals.length!==5))return null;
        if (!createQuestSystem(QUESTS).restore(data.quests)) return null;
        return data;
    } catch { return null; }
}

function save() {
    if (!g.started) return;
    const status = byId('saveStatus');
    try {
        const data = {
            version: 2, time: Date.now(),
            player: Object.fromEntries(fields.map(k => [k, g.P[k]])),
            places: g.LM.filter(l => l.f).map(l => l.n),
            chests: g.CH.filter(c => c.o).map(c => c.n),
            seals:g.seals,fog: readFog(), quests: Q.serialize()
        };
        localStorage.setItem(KEY, JSON.stringify(data));
        status.textContent = 'Salvo às ' + new Date(data.time).toLocaleTimeString('pt-BR');
    } catch {
        status.textContent = 'Não foi possível salvar neste dispositivo.';
        if (!g.journalOpen) say(status.textContent, 'sys');
    }
}

function resume(data) {
    const p = data.player, hero = g.P;
    const free = (x,z) => g.RC[x*g.W+z] && !g.B[x][z] && !g.ents.some(e => e !== hero && e.tx === x && e.tz === z);
    // A new monster may have spawned on the saved tile.
    const ok = free(p.tx,p.tz);
    hero.x = hero.tx = ok ? p.tx : 34;
    hero.z = hero.tz = ok ? p.tz : 35;
    hero.lv = p.lv;
    hero.ar = p.ar;
    setClass(p.cls, p.sk);
    for (const key of ['hp','mana','xp','gold','bonus','rl','rc','cds']) hero[key] = p[key];
    byId('s3').style.display = hero.rl ? '' : 'none';
    byId('s3').textContent = '4 Replay';
    for (const l of g.LM) l.f = Number(data.places.includes(l.n));
    for (const c of g.CH) if (data.chests.includes(c.n)) {
        c.o = 1;
        c.lid.rotation.x = -1.2;
    }
    g.seals=data.seals||[];
    restoreFog(atob(data.fog));
    Q.restore(data.quests);
    g.L.copy(hero.mesh.position);
    g.started = true;
    g.ccOpen = false;
    g.resumed = true;
    byId('ccw').style.display = 'none';
    updateHUD();
    updateSkillUI();
    say(ok ? 'Jornada retomada.' : 'Local ocupado. Você voltou à praça de Vilarrubra.', 'sys');
}

export function initJourney() {
    const cover = byId('cover'), play = byId('play'), back = byId('resume');
    const hint = byId('slot');
    let raw, data, from;
    try {
        raw = localStorage.getItem(KEY);
        const v11=localStorage.getItem(PREVIOUS);
        from=v11?'V11':'V10';
        data=raw?parseJourney(raw,g.W):v11?importCapital(v11):importCapital(localStorage.getItem(LEGACY),64);
    } catch { hint.textContent = 'Armazenamento indisponível. Sessão sem salvamento.'; }
    let entering = false;
    function enter() {
        if (entering) return;
        entering = true;
        const finish = () => {
            awakenGuardians();
            if (cover.isConnected) cover.remove();
            byId('ccw').inert = false;
            g.lastTime = performance.now();
        };
        if (typeof g._enterFromCover === 'function' && !g.reduce) {
            g._enterFromCover(finish);
        } else {
            finish();
        }
    }
    if (data) {
        const p = data.player;
        hint.textContent = (raw?'':'Importar da '+from+' · ')+CLASSES[p.cls].n + ' · Nível ' + p.lv + ' · ' + p.gold + ' de ouro · ' +
            new Date(data.time).toLocaleString('pt-BR',{dateStyle:'short', timeStyle:'short'});
        back.hidden = false;
        if(!raw)back.textContent='Importar e continuar';
        back.onclick = () => { resume(data); enter(); };
    } else if (raw) hint.textContent = 'O progresso salvo está danificado.';
    play.disabled = false;
    play.textContent = data||raw ? 'Nova jornada' : 'Jogar';
    play.onclick = () => {
        if (raw && !window.confirm('Iniciar uma nova jornada? O próximo salvamento substituirá o progresso anterior.')) return;
        enter();
    };
    byId('saveNow').onclick = save;
    setInterval(() => { if (!document.hidden && !g.ccOpen && !g.journalOpen) save(); }, 15000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    window.addEventListener('pagehide', save);
}
