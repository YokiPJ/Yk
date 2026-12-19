/** Instância única do motor de missões + utilidades ligadas ao jogo (sem DOM). */
import { gameState } from '../core/gameState.js';
import { createQuestSystem } from './questSystem.js';
import { QUESTS, NPC_IDS } from './questData.js';

export const Q = createQuestSystem(QUESTS, {
  discovered: n => gameState.LM.some(l => l.n === n && l.f),
});

/** Posições (mundo) dos alvos atuais — usado pelo minimapa e pelas marcas sobre os NPCs. */
export function questMarkers() {
  const out = [];
  for (const m of Q.markers()) {
    if (m.npc) { const e = gameState[NPC_IDS[m.npc]]; if (e) out.push({ x: e.x, z: e.z, k: m.k, npc: m.npc }); }
    else if (m.lm) { const l = gameState.LM.find(l => l.n === m.lm); if (l) out.push({ x: l.x, z: l.z, k: m.k }); }
  }
  return out;
}

export function objectiveTarget(step) {
  if (step.type === 'talk') return gameState[NPC_IDS[step.npc]];
  if (step.type === 'discover') return gameState.LM.find(l => l.n === step.target);
  let closest = null, best = Infinity;
  for (const e of gameState.ents) if (e.kind === 'm' && e.k === step.target && e.hp > 0) {
    const distance = Math.hypot(e.x - gameState.P.x, e.z - gameState.P.z);
    if (distance < best) { closest = e; best = distance; }
  }
  return closest;
}
