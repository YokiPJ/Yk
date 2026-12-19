import assert from 'node:assert/strict';
import { parseJourney } from '../src/core/journey.js';
import { gameState as g } from '../src/core/gameState.js';
import { generateWorld, findPath } from '../src/world/world.js';
import { createQuestSystem } from '../src/quest/questSystem.js';
import { QUESTS } from '../src/quest/questData.js';
import { objectiveTarget } from '../src/quest/quests.js';

generateWorld();
g.P = {x:34,z:35,tx:34,tz:35};
g.N = {x:40,z:29,tx:40,tz:29};
g.Y = {x:14,z:14,tx:14,tz:14};
g.ents = [g.P,g.N,g.Y];
const q = createQuestSystem(QUESTS);
for (const npc of [g.N,g.Y]) {
    const path = findPath(34,35,npc.tx,npc.tz,g.P);
    path.pop();
    const [x,z] = path.at(-1);
    assert.ok(Math.hypot(x-npc.x,z-npc.z) <= 3);
}
assert.equal(objectiveTarget(q.tracker()[0].objective),g.N);
q.talk('bram','hi');
q.talk('bram','sim');
const rat = {kind:'m',k:'rat',x:36,z:37,hp:10};
g.ents.push({...rat,x:45}, rat, {...rat,x:13,hp:0});
assert.equal(objectiveTarget(q.tracker()[0].objective),rat);
q.emit('kill',{k:'rat'});
const data = {
    time:Date.now(), version:1, quests:q.serialize(), places:[g.LM[0].n],
    chests:[g.CH[0].n], fog:btoa('a'.repeat(4096)),
    player:{cls:'dr',sk:3,lv:2,xp:18,gold:75,ar:1,rl:1,bonus:3,hp:42,mana:33.8,cds:[1,2,0],rc:4,tx:16,tz:10}
};
const parse = x => parseJourney(JSON.stringify(x));
assert.deepEqual(parse(data),data);
const restored = createQuestSystem(QUESTS);
assert.ok(restored.restore(parse(data).quests));
assert.equal(restored.tracker()[0].prog,'1/4');
for (const change of [{cls:'constructor'},{hp:-1},{mana:9999},{lv:0},{xp:100},{cds:[1,2]},{tz:64},{sk:30}]) {
    assert.equal(parse({...data,player:{...data.player,...change}}),null);
}
for (const change of [{version:0},{fog:'x'},{places:[5]},{quests:'{}'}]) assert.equal(parse({...data,...change}),null);
const broken = JSON.parse(data.quests);
broken.q.c1_ratos.step = 2;
assert.equal(restored.restore(JSON.stringify(broken)),false);
assert.equal(restored.tracker()[0].prog,'1/4');
assert.equal(parseJourney('{'),null);
console.log('PASS Jornada • caminhos, objetivo mais próximo, retomada e rejeição de dados inválidos');
