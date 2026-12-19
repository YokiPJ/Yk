import {OFFSET} from '../world/capital.js';
import {realms,protectedTile} from '../world/realms.js';
import {Form} from '../assets/sculpt.js';
import {play} from '../resonance/effects.js';
import {interrupt,removeMesh} from './cues.js';
import {distance,reach,clearLine} from './rhythm.js';
import {hitstop,shake,zoomPunch,screenFlash,knockback,squash,juggleLift,isAirborne} from './juice.js';
import {getComboBonuses,registerHit,registerKill,registerPlayerHurt,spawnLootFountain,resetDopamine} from './dopamine.js';
import {maybePromoteElite,getRelicBonuses,dropRelicAt,addLightningArc,checkBossPhase2,advanceBounty} from './progression.js';
import {addUltimateCharge,resetUltimate} from './ultimate.js';
import {getTowerBonuses,onTowerEnemyKilled,exitTower} from './tower.js';
import { scaleTowerReward } from './towerBalance.js';
import {onAnimeBossKilled,exitAnimeDuel} from './animeDuel.js';
import {MAX_LEVEL,xpToNext,scaleKillXp,enemyLevelForSpawn,getMasteryBonuses,grantMasteryXp,onSeaEnemyKilled} from './seaProgression.js';
import {getCodexBonuses,onChronicleKill} from '../quest/chronicles.js';
import {getForgeBonuses,addEssence,applyElement,getShredMult,elementForSkill} from './forgeAndElements.js';
import {castAnimeSkill,getAnimeFormBonuses,clearAnimeTransform} from './animePowers.js';
import {duckMusic} from '../resonance/music.js';
/**
 * Combat System - Attacks, Skills, Damage, Projectiles, Effects
 */

import { Q } from '../quest/quests.js';
import * as THREE from 'three';
import { CONFIG } from '../core/config.js';
import { gameState } from '../core/gameState.js';
import { CLASSES, POWERS, ARMORS, showFloatingText, buildRig, updateSkillUI } from '../player/player.js';
import { occ } from '../world/world.js';
import { say, updateHUD } from '../ui/hud.js';
import { disposeActor } from '../player/characterModels.js';
import { updateEntityAnimation } from '../player/characterAnimator.js';

const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;


// Enemy kind definitions (Rebalanced V12.5: sturdy enough for 4-hit & air juggle combos, richer XP/gold)
export const ENEMY_KINDS = {
    rat: { name: 'Rato', hp: 24, dmg: [2, 4], xp: 14, gold: [3, 7], sp: 0.74, ag: 3.4, ac: 2.1, rs: 26 },
    bandit: { name: 'Bandido', hp: 50, dmg: [4, 7], xp: 26, gold: [7, 15], sp: 1.02, ag: 5.4, ac: 1.9, rs: 24 },
    skeleton: { name: 'Esqueleto', hp: 64, dmg: [5, 9], xp: 34, gold: [10, 20], sp: 0.88, ag: 6.2, ac: 1.8, rs: 24 },
    troll: { name: 'Troll', hp: 96, dmg: [6, 11], xp: 52, gold: [14, 28], sp: 0.78, ag: 6.0, ac: 1.65, rs: 16 },
    orc: { name: 'Orc', hp: 158, dmg: [9, 15], xp: 115, gold: [30, 55], sp: 0.78, ag: 6.2, ac: 1.75, rs: 52 },
};

export function ensureIslandBoss(islandId){
    const r = realms.find(x => x.id === islandId);
    if (!r) return false;
    if (gameState.ents.some(e => e.zd?.boss && e.zd.region === r && e.hp > 0)) return true;
    for (let radius = 0; radius <= 3; radius++) {
        const zone = { region: r, boss: true, x0: r.bx - radius, z0: r.bz - radius, x1: r.bx + radius, z1: r.bz + radius, zn: [r.id] };
        if (spawnEnemy(r.k, zone)) return true;
    }
    return false;
}

export function awakenGuardians(){
    for(const r of realms){
        if((r.seal && gameState.seals.includes(r.id)) || (r.id===11 && gameState.seals.length<4) ||
           gameState.ents.some(e=>e.zd?.boss&&e.zd.region===r))continue;
        ensureIslandBoss(r.id);
    }
}
// Spawn zones (8 mobs spread across each of the 8 Mega-Islands!)
export const SPAWN_ZONES = [
    ...realms.map(r=>({k:r.mk,n:8,region:r,x0:Math.max(1,(r.cx||r.x)-18),z0:Math.max(1,(r.cz||r.z)-16),
      x1:Math.min(CONFIG.WORLD_SIZE-2,(r.cx||r.x)+18),z1:Math.min(CONFIG.WORLD_SIZE-2,(r.cz||r.z)+16),zn:[r.id]})),
    { k: 'rat', n: 6, x0: 22, z0: 2, x1: 31, z1: 36, zn: [1] },
    { k: 'rat', n: 4, x0: 1, z0: 24, x1: 30, z1: 36, zn: [1] },
    { k: 'bandit', n: 5, x0: 2, z0: 38, x1: 30, z1: 52, zn: [2] },
    { k: 'orc', n: 2, x0: 2, z0: 53, x1: 30, z1: 62, zn: [2] },
    { k: 'skeleton', n: 6, x0: 44, z0: 6, x1: 60, z1: 20, zn: [4] },
    { k: 'troll', n: 6, x0: 38, z0: 26, x1: 62, z1: 50, zn: [5] },
    { k: 'orc', n: 3, x0: 53, z0: 52, x1: 62, z1: 62, zn: [6] },
].map(r=>r.region?r:{...r,x0:r.x0+OFFSET,x1:r.x1+OFFSET,z0:r.z0+OFFSET,z1:r.z1+OFFSET});

/**
 * Spawn an enemy
 */
export function spawnEnemy(kind, zone) {
    const {region:r,boss}=zone;
    let K = ENEMY_KINDS[kind];
    const mobLv = enemyLevelForSpawn(kind, r, boss);
    if(r){
        const hp = boss
            ? Math.round(125 + mobLv * 20 + Math.pow(mobLv, 1.38) * 3.8)
            : Math.round(28 + mobLv * 7.5 + Math.pow(mobLv, 1.32) * 1.4);
        const damage = boss ? Math.round(6 + mobLv * 0.55) : Math.round(3 + mobLv * 0.45);
        const xp = boss
            ? Math.round(90 + Math.pow(mobLv, 1.52) * 5.8)
            : Math.round(14 + Math.pow(mobLv, 1.48) * 1.8);
        const gold = boss
            ? [Math.round(60 + mobLv * 10), Math.round(95 + mobLv * 15)]
            : [Math.round(8 + mobLv * 2.5), Math.round(16 + mobLv * 4.2)];
        K={...K,name:boss?r.boss:r.mob,hp,xp,gold,
          ag:boss?6.4:5.2,rs:30,dmg:[damage,damage+Math.max(3,Math.round(damage*0.32))]};
    }
    let x, z, n = 0;
    do {
        x = ri(zone.x0, zone.x1);
        z = ri(zone.z0, zone.z1);
        n++;
    } while (n < 400 && (occ(x, z) || !gameState.RC[x * gameState.W + z] || !zone.zn.includes(gameState.ZN[x][z]) || (!boss && (protectedTile(x,z) || Math.hypot(x - gameState.P.tx, z - gameState.P.tz) < 8 ||
        (r && (Math.hypot(x-r.bx,z-r.bz)<8||Math.hypot(x-r.x,z-r.z)<7))))));
    if (n >= 400) return null;
    
    const mesh = createEnemyMesh(kind);
    if(r){
      const tint=new THREE.Color(r.color).lerp(new THREE.Color(0xffffff),.49);
      mesh.traverse(o=>{if(o.material?.vertexColors)o.material.color.copy(tint)});
      if(boss){
        const rig=mesh.userData.r, crown=new Form();
        mesh.scale.multiplyScalar(1.34);rig.height*=1.34;
        for(let i=0;i<7;i++){
          const a=i*2*Math.PI/7;
          crown.gem(i%2?0xffdc79:r.color,.305*Math.cos(a),.55,.305*Math.sin(a),.087,.188,.084);
        }
        crown.ring(0xffcb5a,0,.431,0,.298,.036,Math.PI/2);
        crown.mount(rig.head,new THREE.MeshBasicMaterial({vertexColors:true}),'Coroa');
        rig.height+=.41;
      }
    }
    const enemy = {
        kind: 'm',
        lv: mobLv,
        seedPose: x*.65+z*.89,
        k: kind,
        K,
        name: K.name,
        tx: x,
        tz: z,
        mesh,
        hp: K.hp,
        max: K.hp,
        zd: zone,
        hz: gameState.ZN[x][z],
        cd: 0,
        rp: 0,
        path: [],
        st: {},
        bn: 0,
        bossPhase: boss ? 1 : 0,
    };
    const promotedK = maybePromoteElite(enemy, K);
    if (enemy.elite) {
        enemy.K = promotedK;
        enemy.name = promotedK.name;
        enemy.hp = enemy.max = promotedK.hp;
        mesh.scale.multiplyScalar(1.18);
        enemy._baseScale = mesh.scale.x;
        if (mesh.userData.r) mesh.userData.r.height *= 1.18;
        const eliteTint = new THREE.Color(enemy.elite === 'gold' ? 0xffe48c : 0xdcb0ff);
        mesh.traverse(o => { if (o.material?.vertexColors) o.material.color.lerp(eliteTint, 0.34); });
    }
    return registerEntity(enemy);
}

/**
 * Create enemy mesh
 */
export function createEnemyMesh(kind) {
    return buildRig({role:kind, s:({rat:0.82,troll:1.12,orc:0.98})[kind] || 0.74});
}

/**
 * Register entity in game state
 */
function registerEntity(e) {
    e.x = e.tx;
    e.z = e.tz;
    e.mesh.position.set(e.x, getHeightAt(e.x, e.z), e.z);
    e.mesh.userData.e = e;
    gameState.scene.add(e.mesh);
    
    const g = document.createElement('div');
    g.className = e.elite ? ('tag elite elite-' + e.elite) : e.zd?.boss ? 'tag boss' : 'tag';
    const lvBadge = e.kind === 'm' && e.lv ? `<span class="elv">Nv.${e.lv}</span> ` : '';
    g.innerHTML = lvBadge + e.name + (e.kind === 'npc' ? '' : '<u><s></s></u>');
    document.getElementById('ov').appendChild(g);
    e.tag = g;
    e.bar = g.querySelector('s');
    gameState.ents.push(e);
    return e;
}

function getHeightAt(x, z) {
    return gameState.getHeightAt(x, z);
}

/**
 * Deal damage
 */
export function dealDamage(attacker, target, damage, opts = {}) {
    if(!target||target.hp<=0)return;
    gameState.P.lastFight=gameState.t;
    if(target.kind==='m')target.aggro=gameState.t+4;
    const relic = getRelicBonuses(), tw = getTowerBonuses(), fg = getForgeBonuses(), af = getAnimeFormBonuses(), mst = getMasteryBonuses(gameState.P), cdx = getCodexBonuses();
    let cr = 0;
    let airBonus = false;
    let shieldBroken = false;
    let shieldBlocked = false;
    if (attacker === gameState.P && !opts.proc) {
        const bossExtra = target.zd?.boss ? cdx.bossDmg : 0;
        if (tw.dmgMult > 0 || af.dmgMult > 0 || mst.dmgMult > 0 || cdx.dmgMult > 0 || bossExtra > 0) damage = Math.round(damage * (1 + tw.dmgMult + af.dmgMult + mst.dmgMult + cdx.dmgMult + bossExtra));
        // Enemy Shield Guard (Troll): basic hits deal 45%, Charged/Clash/Heavy SHATTER the shield!
        if (target.kind === 'm' && target.st?.shield > 0) {
            if (opts.guardBreak || opts.heavy) {
                delete target.st.shield;
                target.st.stun = Math.max(target.st.stun || 0, 2.5);
                target.st.shred = Math.max(target.st.shred || 0, 6.0);
                interrupt(target);
                damage = Math.round(damage * 1.35);
                shieldBroken = true;
            } else {
                damage = Math.max(1, Math.round(damage * 0.45));
                shieldBlocked = true;
            }
        }
        // Airborne Juggle Bonus (+30% damage & keeps enemy suspended mid-air!)
        if (target.kind === 'm' && isAirborne(target)) {
            damage = Math.round(damage * 1.30);
            juggleLift(target, opts.heavy ? 5.0 : 4.2);
            airBonus = true;
            addUltimateCharge(4);
        }
        const comboCrit = getComboBonuses().critBonus;
        const critMult = CONFIG.CRIT_MULTIPLIER + relic.critDmg + tw.critDmg + mst.critDmg + cdx.critDmg;
        if (gameState.P.b?.counter > 0) {
            delete gameState.P.b.counter;
            damage = Math.round(damage * (2.25 + relic.critDmg + tw.critDmg));
            cr = 2; // Guaranteed anime Perfect-Dodge Counter-Crit!
        } else if (Math.random() < CONFIG.CRIT_CHANCE + comboCrit + relic.critChance + tw.critChance + fg.crit + af.critBonus + mst.critChance) {
            damage = Math.round(damage * critMult);
            cr = 1;
        }
        if (cr > 0) advanceBounty('crits', 1);
        registerHit(cr === 2 ? 'counter' : cr === 1 ? 'crit' : opts.heavy ? 'heavy' : 'normal');
        addUltimateCharge((cr === 2 ? 16 : cr === 1 ? 13 : opts.heavy ? 10 : 7) * (1 + tw.ultGain + mst.ultGain));
        grantMasteryXp(cr > 0 || opts.heavy ? 4 : 2);
    }
    if (shieldBroken) {
        play('finisher', target);
        hitstop(0.08);
        shake(0.32, 0.22);
        zoomPunch(-0.10);
        showFloatingText(target, '💥 ESCUDO QUEBRADO!', '#7cf5ff', 'counter');
    } else if (shieldBlocked) {
        play('block', target);
        showFloatingText(target, '🛡 ESCUDO!', '#9ad8ff');
    }
    if (target.kind === 'm' && target.st?.shred > 0) {
        damage = Math.max(1, Math.round(damage * getShredMult(target)));
    }
    if (target === gameState.P) {
        const guardMult = gameState.P.b.guard > 0 ? 0.4 : 1;
        const relicDef = Math.max(0.35, 1 - relic.dmgReduce - tw.dmgReduce - af.dmgReduce - mst.dmgReduce);
        damage = Math.max(1, Math.round((damage - ARMORS[gameState.P.ar].def) * guardMult * relicDef));
        registerPlayerHurt(gameState.P.b.guard > 0);
    }
    if (cr === 2) {
        play('critical', target);
        play('finisher', target);
        hitstop(0.075);
        shake(0.32, 0.22);
        zoomPunch(-0.11);
        screenFlash('crit', 0.65, 3.0);
        knockback(target, attacker, 0.54);
        squash(target, 0.30);
    } else if (cr === 1) {
        play('critical', target);
        hitstop(0.045);
        shake(0.22, 0.16);
        zoomPunch(-0.075);
        screenFlash('crit', 0.38, 3.8);
        knockback(target, attacker, 0.42);
        squash(target, 0.26);
    } else if (attacker === gameState.P && !opts.proc) {
        const heavy = !!opts.heavy;
        if (heavy) {
            hitstop(0.056);
            shake(0.24, 0.18);
            zoomPunch(-0.07);
        } else {
            shake(0.08, 0.09);
        }
        knockback(target, attacker, heavy ? 0.46 : 0.24);
        squash(target, heavy ? 0.25 : 0.16);
    } else if (target === gameState.P) {
        shake(0.24, 0.18);
        squash(target, 0.22);
        screenFlash('hurt', 0.52, 3.4);
    }
    target.fl = 0.18;
    target.hp -= damage;
    if (target === gameState.P && navigator.vibrate) navigator.vibrate(25);
    const label = opts.tag ? `${opts.tag} ${damage}` : airBonus ? `▲ ${damage}` : cr === 2 ? 'CONTRA ' + damage + '!' : cr === 1 ? damage + '!' : target === gameState.P ? '-' + damage : damage;
    const col = opts.col || (target === gameState.P ? '#ff7a6b' : airBonus ? '#7cf5ff' : cr === 2 ? '#fff48f' : cr === 1 ? '#ffd24a' : '#ffe2a8');
    const kind = opts.proc ? 'heavy' : target === gameState.P ? 'dmg' : cr === 2 ? 'counter' : cr === 1 ? 'crit' : opts.heavy ? 'heavy' : 'normal';
    showFloatingText(target, label, col, kind);
    if (target === gameState.P) { say(`Você perdeu ${damage} de vida${attacker ? ` por um ataque de ${attacker.name}` : ''}.`, 'dmg'); updateHUD(); }

    // Relic & Tower combat passives (guarded with !opts.proc to prevent recursion)
    if (attacker === gameState.P && !opts.proc) {
        // 1. Lifesteal (Crimson Fang on crits + Tower Vamp Strike on all hits)
        const lsRate = (cr > 0 ? relic.lifesteal : 0) + tw.lifesteal;
        if (lsRate > 0 && gameState.P.hp < gameState.P.max) {
            const heal = Math.max(1, Math.round(damage * lsRate));
            gameState.P.hp = Math.min(gameState.P.max, gameState.P.hp + heal);
            showFloatingText(gameState.P, '+' + heal, '#7dff9a');
            updateHUD();
        }
        // 2. Lightning Blade + Tower Storm chain lightning arc
        const boltChance = relic.lightningChance + tw.lightningChance;
        if (boltChance > 0 && Math.random() < boltChance) {
            const sec = gameState.ents.find(e => e.kind === 'm' && e !== target && e.hp > 0 && distance(e, target) <= 5.2);
            const boltTarget = sec || (target.hp > 0 ? target : null);
            if (boltTarget) {
                const y0 = (target.mesh?.position.y ?? getHeightAt(target.x, target.z)) + 0.9;
                const y1 = (boltTarget.mesh?.position.y ?? getHeightAt(boltTarget.x, boltTarget.z)) + 0.9;
                const ax0 = sec ? target.x : gameState.P.x, az0 = sec ? target.z : gameState.P.z;
                addLightningArc(ax0, y0, az0, boltTarget.x, y1, boltTarget.z, 0x7ef3ff);
                const zDmg = Math.max(2, Math.round(damage * (relic.lightningPower + tw.lightningPower) * 0.55));
                dealDamage(gameState.P, boltTarget, zDmg, { proc: true, tag: '⚡', col: '#7ef3ff' });
                if (boltTarget.hp > 0) applyElement(gameState.P, boltTarget, 'electro', zDmg);
            }
        }
        // 3. Phoenix Ember fiery crit nova
        if (cr > 0 && relic.critNova > 0) {
            play('ember', target);
            const nDmg = Math.max(2, Math.round(damage * relic.critNova * 0.5));
            for (const m of gameState.ents.slice()) {
                if (m.kind === 'm' && m !== target && m.hp > 0 && distance(m, target) <= 2.8) {
                    m.st.burn = Math.max(m.st.burn || 0, 3);
                    dealDamage(gameState.P, m, nDmg, { proc: true, tag: '🔥', col: '#ff8a47' });
                    if (m.hp > 0) applyElement(gameState.P, m, 'pyro', nDmg);
                }
            }
        }
    } else if (target === gameState.P && attacker && attacker.kind === 'm' && attacker.hp > 0 && (relic.thorns + tw.thorns) > 0 && !opts.proc) {
        // Solar Aegis + Tower Astral Wall reflection
        const refDmg = Math.max(2, Math.round(damage * (relic.thorns + tw.thorns) + gameState.P.lv));
        play('impact', attacker);
        dealDamage(gameState.P, attacker, refDmg, { proc: true, tag: '✦', col: '#ffe885' });
    }

    if (target.hp <= 0) {
        target === gameState.P ? playerDie() : killEnemy(target);
    } else if (target.zd?.boss) {
        checkBossPhase2(target);
    }
}

/**
 * Kill enemy
 */
export function grantXp(n) {
    if (gameState.P.lv >= MAX_LEVEL) { gameState.P.xp = 0; updateHUD(); return; }
    gameState.P.xp += n;
    while (gameState.P.lv < MAX_LEVEL && gameState.P.xp >= xpToNext(gameState.P.lv)) levelUp();
    if (gameState.P.lv >= MAX_LEVEL) gameState.P.xp = 0;
    updateHUD();
}

export function killEnemy(enemy) {
    interrupt(enemy);
    if(!gameState.ents.includes(enemy))return;
    play('defeat',enemy);
    if (enemy.zd?.boss) {
        hitstop(0.10);
        shake(0.45, 0.34);
        zoomPunch(-0.14);
        screenFlash('level', 0.78, 1.9);
    } else {
        hitstop(0.064);
        shake(0.24, 0.19);
        zoomPunch(-0.08);
    }
    const K = enemy.K;
    const relic = getRelicBonuses(), tw = getTowerBonuses();
    registerKill(!!enemy.zd?.boss);
    addUltimateCharge((enemy.zd?.boss ? 35 : enemy.elite ? 24 : 16) * (1 + tw.ultGain));
    advanceBounty('kills', 1);
    if (enemy.elite || enemy.zd?.boss) advanceBounty('elite', 1);
    const mult = getComboBonuses().lootMult * (1 + tw.lootMult);
    const cdxB = getCodexBonuses();
    const baseGold = ri(...K.gold) * mult * (1 + relic.goldMult + cdxB.goldMult);
    const g = Math.max(1, enemy.tower ? scaleTowerReward(baseGold) : Math.round(baseGold));
    const baseXp = K.xp * mult * (1 + cdxB.xpMult);
    const rawXp = Math.max(1, enemy.tower ? scaleTowerReward(baseXp) : Math.round(baseXp));
    const xpInfo = (enemy.tower || enemy.animeDuel)
        ? { xp: rawXp, pen: 'ok' }
        : scaleKillXp(rawXp, gameState.P.lv, enemy.lv || 1);
    const xpGain = xpInfo.xp;
    gameState.P.gold += g;
    if (gameState.P.lv < MAX_LEVEL) gameState.P.xp += xpGain;
    const mxpGain = enemy.zd?.boss ? (75 + (enemy.lv || gameState.P.lv) * 4)
        : enemy.elite ? (32 + (enemy.lv || gameState.P.lv) * 2)
        : (14 + (enemy.lv || 1));
    grantMasteryXp(mxpGain, enemy);
    if (relic.killHeal > 0 && gameState.P.hp < gameState.P.max) {
        const kh = Math.max(1, Math.round(gameState.P.max * relic.killHeal));
        gameState.P.hp = Math.min(gameState.P.max, gameState.P.hp + kh);
        showFloatingText(gameState.P, '+' + kh, '#7dff9a');
    }
    spawnLootFountain(enemy.x, enemy.z, g, xpGain, {
        maxGold: enemy.zd?.boss ? 22 : enemy.elite ? 16 : 12,
        maxXp: enemy.zd?.boss ? 14 : enemy.elite ? 10 : 8,
        manaOrbs: mult >= 1.35 || enemy.elite ? 2 : 0,
    });
    if (enemy.zd?.boss) {
        dropRelicAt(enemy.x, enemy.z, 2);
        addEssence(5, enemy);
    } else if (enemy.elite) {
        dropRelicAt(enemy.x, enemy.z, enemy.elite === 'gold' ? 2 : 1);
        addEssence(enemy.elite === 'gold' ? 3 : 2, enemy);
    } else {
        if (Math.random() < 0.18) dropRelicAt(enemy.x, enemy.z, 0);
        if (Math.random() < 0.28) addEssence(1, enemy);
    }
    const multTag = mult > 1.01 ? ` (×${mult.toFixed(2).replace(/\.00$/, '')})` : '';
    say(`Você matou um ${K.name}. Ganhou <b>${g} de ouro</b> e <b>${xpGain} de exp</b>${multTag}.`, 'sys');
    gameState.dead.push({ m: enemy.mesh, entity: enemy, t: 0, size: enemy._baseScale || enemy.mesh.scale.x });
    enemy.tag.remove();
    gameState.ents.splice(gameState.ents.indexOf(enemy), 1);
    if (gameState.tgt === enemy) {
        gameState.tgt=null;gameState.P.pursue=false;gameState.P.path=[];
        if(gameState.P.queue?.t===enemy)gameState.P.queue=null;
    }
    if (enemy.tower) {
        onTowerEnemyKilled(enemy, g, xpGain);
    } else if (enemy.animeDuel) {
        onAnimeBossKilled(enemy, g, xpGain);
    } else if(enemy.zd.boss){
        const r=enemy.zd.region, id=r.id;
        play('reward',gameState.P);
        if(r.seal && !gameState.seals.includes(id)){
            gameState.seals.push(id);
            say('<b>Selo de '+r.name+'</b> · '+gameState.seals.length+' de 5','npc');
            if(gameState.seals.length===4){
                say('O Olho despertou. Vhal aguarda na Caldeira do Véu.','npc');
                awakenGuardians();
            }else if(id===11){
                gameState.P.gold+=500;
                say('<b>Eclipse vencido!</b> Você reuniu os cinco selos e ganhou 500 de ouro.','npc');
            }
        } else if (!r.seal) {
            say(`<b>${enemy.name}</b> derrotado! O chefe renascerá em 60s para novas caçadas.`, 'npc');
            setTimeout(() => ensureIslandBoss(id), 60000);
        }
    }else (gameState.respawns??=[]).push({at:gameState.t+K.rs,kind:enemy.k,zone:enemy.zd});
    onSeaEnemyKilled(enemy, xpInfo);
    onChronicleKill(enemy);
    while (gameState.P.lv < MAX_LEVEL && gameState.P.xp >= xpToNext(gameState.P.lv)) levelUp();
    if (gameState.P.lv >= MAX_LEVEL) gameState.P.xp = 0;
    updateHUD();
    Q.emit('kill', { k: enemy.k });
}

/**
 * Player death
 */
function playerDie() {
    resetDopamine();
    resetUltimate();
    clearAnimeTransform();
    if (gameState.towerActive) {
        exitTower('defeat');
        return;
    }
    if (gameState.duelActive) {
        exitAnimeDuel('defeat');
        return;
    }
    say('Você caiu. Uma sombra grande se aproxima, te levanta e diz: <b>De novo.</b>', 'npc');
    for(const m of gameState.ents)interrupt(m);
    for(const shot of gameState.pr)removeMesh(shot.m);
    gameState.pr.length=0;
    Object.assign(gameState.P,{queue:null,dash:null,strike:null,at:0,evade:0,chain:0,chainUntil:0,pursue:false});
    gameState.L.set(34,0,35);

    gameState.P.gold -= gameState.P.gold >> 2;
    gameState.P.hp = gameState.P.max;
    gameState.P.mana = gameState.P.mm;
    gameState.P.tx = gameState.P.x = 34;
    gameState.P.tz = gameState.P.z = 35;
    gameState.P.mesh.position.set(34, getHeightAt(34, 35), 35);
    play('revive',gameState.P);
    gameState.P.greet = false;
    gameState.P.vx = gameState.P.vz = gameState.P.spd = 0;
    gameState.P.stp = 0;
    gameState.P.path = [];
    gameState.P.b = {};
    gameState.hist.length = 0;
    gameState.tgt = null;
    updateHUD();
}

/**
 * Level up
 */
function levelUp() {
    gameState.P.xp -= xpToNext(gameState.P.lv);
    gameState.P.lv = Math.min(MAX_LEVEL, gameState.P.lv + 1);
    const c = CLASSES[gameState.P.cls];
    gameState.P.max += c.up;
    gameState.P.hp = gameState.P.max;
    gameState.P.mm += c.mu;
    gameState.P.mana = gameState.P.mm;
    play('level',gameState.P);
    duckMusic(1.6);
    shake(0.22, 0.22);
    zoomPunch(-0.10);
    screenFlash('level', 0.68, 2.2);
    showFloatingText(gameState.P, 'NÍVEL ' + gameState.P.lv + '!', '#ffe875', 'counter');
    say(`Você avançou para o nível <b>${gameState.P.lv}</b>!`, 'npc');
}

/**
 * Cast skill
 */
export function castSkill(i) {
    if (gameState.optionsOpen || gameState.journalOpen || gameState.ccOpen) return;
    if (castAnimeSkill(i)) return;
    const c = CLASSES[gameState.P.cls];
    const p = POWERS[gameState.P.cls][i];
    if (!p || gameState.P.cds[i] > 0) return;
    if(p.t==='heal'&&gameState.P.max===gameState.P.hp){say('Sua vida já está cheia.', 'sys');return}
    if (gameState.P.mana < p.mp) { say('Mana insuficiente.', 'sys'); return; }
    
    let T = gameState.tgt;
    if (p.t === 'hit' || (p.t === 'aoe' && !p.self)) {
        if(!T||T.hp<=0||distance(gameState.P,T)>reach(c)||!clearLine(gameState.P,T,gameState.B)){
            say('Nenhum alvo ao alcance.', 'sys');return;
        }
        gameState.P.mesh.rotation.y=Math.atan2(T.x-gameState.P.x,T.z-gameState.P.z);
    }
    Object.assign(gameState.P,{lock:.32,cd:Math.max(.35,gameState.P.cd),attackDuration:.41,action:'skill'});
    const self=p.t==='buff'||p.t==='heal'||p.self;
    play(gameState.P.cls+i,gameState.P,self?gameState.P:T,p.r||1,
        p.t==='buff'||p.t==='heal'?{follow:gameState.P}:{});
    const relic = getRelicBonuses(), tw = getTowerBonuses(), mst = getMasteryBonuses(gameState.P);
    gameState.P.mana -= p.mp;
    gameState.P.cds[i] = Math.max(0.8, p.cd * (1 - tw.cdr - mst.cdr));
    gameState.P.at = 1;
    advanceBounty('skills', 1);
    
    if (p.t === 'heal') {
        const h = Math.min(gameState.P.max-gameState.P.hp,Math.round(gameState.P.max * p.f * (1 + relic.skillBonus + tw.skillBonus)));
        gameState.P.hp = Math.min(gameState.P.max, gameState.P.hp + h);
        if(h>0)showFloatingText(gameState.P, '+' + h, '#7dff9a');

    } else if (p.t === 'buff') {
        gameState.P.b[p.b] = p.s;
        showFloatingText(gameState.P, p.n, '#ffe9a0');

    } else {
        const o = p.self ? gameState.P : T;
        const skKey = gameState.P.cls + i;
        if (skKey === 'so1' || skKey === 'kn1' || skKey === 'dr2') {
            shake(skKey === 'so1' ? 0.36 : 0.26, 0.24);
            zoomPunch(skKey === 'so1' ? -0.11 : -0.07);
        }
        const effR = (p.r || 1) * (1 + tw.aoeBonus);
        const fg = getForgeBonuses();
        const skElem = elementForSkill(gameState.P.cls, i);

        for (const m of gameState.ents.slice()) if (m.kind === 'm' && (p.t === 'hit' ? m === T : distance(m,o)<=effR+.12 && clearLine(o,m,gameState.B))) {
            const skDmg = Math.round((ri(...c.dmg) + gameState.P.lv + gameState.P.bonus + fg.dmg) * p.m * (1 + relic.skillBonus + tw.skillBonus + mst.skillBonus) * (gameState.P.b.rage > 0 ? 1.6 : 1));
            dealDamage(gameState.P, m, skDmg, { heavy: true });
            if (p.st && m.hp > 0){
                m.st[p.st[0]]=Math.max(m.st[p.st[0]]||0,p.st[1]);
                if(m.st.stun){interrupt(m);m.path=[];m.cd=Math.max(m.cd,.32)}
            }
            if (skElem && m.hp > 0) applyElement(gameState.P, m, skElem, skDmg);
        }
    }
    updateHUD();
    updateSkillUI();
}

/**
 * Replay (time rewind)
 */
export function replay() {
    if (gameState.optionsOpen || gameState.journalOpen || gameState.ccOpen || !gameState.P.rl || gameState.P.rc > 0 || gameState.hist.length < 4) return;
    if (gameState.P.mana < 20) { say('Mana insuficiente.', 'sys'); return; }
    Object.assign(gameState.P,{dash:null,queue:null,strike:null,evade:0,pursue:false});
    const h = gameState.hist[0];
    gameState.P.mana -= 20;
    gameState.P.rc = 30;

    if (!occ(h.x, h.z, gameState.P)) {
        gameState.P.tx = h.x; gameState.P.tz = h.z;
        gameState.P.x = h.x; gameState.P.z = h.z;
        gameState.P.mesh.position.set(h.x, getHeightAt(h.x, h.z), h.z);
        gameState.P.greet = false;
        gameState.tgt = null;
        gameState.P.vx = gameState.P.vz = gameState.P.spd = 0;
        gameState.P.stp = 0;
        gameState.P.path = [];
    }
    play('replay',gameState.P,gameState.P,1,{path:gameState.hist.slice()});
    gameState.P.hp = Math.max(gameState.P.hp, h.hp);

    showFloatingText(gameState.P, 'Replay', '#9fc4ff');
    say('<b>Replay:</b> você volta alguns segundos no tempo.', 'npc');
    updateHUD();
}

/**
 * Projectile
 */
export function fireProjectile(from, to, color, onHit) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(.087),new THREE.MeshBasicMaterial({color:0xfffbe1}));
    m.position.set(from.x, 1, from.z);
    m.scale.z=2.6;
    m.lookAt(to.x,to.mesh.position.y+.8,to.z);
    m.position.y+=from.mesh.position.y;
    gameState.scene.add(m);
    gameState.pr.push({ m, tint:color, a: [from.x, from.z,from.mesh.position.y+1.18], b: to, t: 0, f: onHit });
}

/**
 * Update projectiles
 */
export function updateProjectiles(dt) {
    for (let i = gameState.pr.length - 1; i >= 0; i--) {
        const p = gameState.pr[i];
        p.t=Math.min(1,p.t+dt/.24);
        p.m.position.set(
            p.a[0] + (p.b.x - p.a[0]) * p.t,
            p.a[2]*(1-p.t)+(p.b.mesh.position.y+Math.min(.95,(p.b.mesh.userData.r?.height||1.8)*.55))*p.t+Math.sin(p.t*Math.PI)*.28,
            p.a[1] + (p.b.z - p.a[1]) * p.t
        );
        if (p.t >= 1) { removeMesh(p.m); gameState.pr.splice(i, 1); p.f(); }
    }
}

/**
 * Update effects
 */
export function updateEffects(dt) {
    const pending=gameState.respawns;
    for(let i=(pending?.length||0)-1;i>=0;i--){
        const next=pending[i];
        if(next.at<=gameState.t){
            if(spawnEnemy(next.kind,next.zone))pending.splice(i,1);
            else next.at=gameState.t+1;
        }
    }
    for (let i = gameState.dead.length - 1; i >= 0; i--) {
        const q = gameState.dead[i];
        q.t += dt;
        if (q.entity) updateEntityAnimation(q.entity, dt);
        if(q.t>.69)q.m.scale.setScalar(q.size*Math.max(.001,1-((q.t-.69)/.5)**2));
        if (q.t > 1.2) { gameState.scene.remove(q.m); disposeActor(q.m); gameState.dead.splice(i, 1); }
    }
}
