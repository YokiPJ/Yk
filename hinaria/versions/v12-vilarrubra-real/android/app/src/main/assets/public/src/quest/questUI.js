import {play} from '../resonance/effects.js';
import { findPath, occ } from '../world/world.js';
import { resetInput } from '../player/controls.js';
/** HINÁRIA — interface de missões: rastreador, diário (tecla J), avisos e marcas sobre os NPCs. */
import { gameState } from '../core/gameState.js';
import { say, updateHUD } from '../ui/hud.js';
import { grantXp } from '../combat/combat.js';
import { Q, objectiveTarget } from './quests.js';
import { CHAPTER_1 } from './questData.js';
import { getChronicleState, getCodexBonuses, renderChroniclesTabHTML, renderCodexTabHTML } from './chronicles.js';

let qt, qj, qb, qa, qbT = 0, introDone = false, tagKey = '';


import { stopAttack } from '../combat/encounter.js';
import { replyBram, replyYoki } from '../npc/npc.js';
import { ARMORS } from '../player/player.js';

const g = gameState, $ = id => document.getElementById(id);
let selected, history = false, journalTab = 'open';
const nearby = () => ['bram','yoki'].find(npc => {
  const e = objectiveTarget({type:'talk',npc});
  return e && g.P && Math.hypot(g.P.x-e.x, g.P.z-e.z) <= 3;
});
const ready = t => t?.objective.type === 'talk' && t.objective.npc === nearby();
const label = t => t.isNew ? 'Aceitar missão' : 'Entregar missão';
const current = () => Q.tracker().find(ready);

export function initQuestUI() {
  qt = document.createElement('div'); qt.id = 'qt'; $('hud').append(qt);
  qt.onclick = e => {
    if (!e.target.closest('button') || g.ccOpen || g.journalOpen || g.optionsOpen) return;
    const t = Q.tracker()[0];
    if (e.target.closest('[data-route]') && !ready(t)) route(t);
    else open(t.id);
  };
  const b = document.createElement('button');
  b.id = 'qbtn'; b.textContent = 'Diário (J)'; b.onclick = () => open();
  $('chr').parentElement.append(b);
  qj = document.createElement('dialog');
  qj.id = 'qj'; qj.setAttribute('aria-labelledby','questTitle');
  qj.innerHTML = `
    <header><svg width="42" height="42" viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="24" cy="24" r="18"/><path d="M24 1l5 18 18 5-18 5-5 18-5-18-18-5 18-5z" fill="#403148"/>
    <path d="M24 9v15l-5-5zm0 30V24l5 5zM9 24h15l-5 5zm30 0H24l5-5z" fill="currentColor"/></svg>
    <div><small>${CHAPTER_1.title}</small><h2 id="questTitle">Diário de missões</h2></div>
    <button class="x" aria-label="Fechar diário" autofocus>✕</button></header>
    <div id="qjl"></div>
    <footer><button id="saveNow">Salvar agora</button><span id="saveStatus" role="status">Salvamento automático a cada 15 s</span></footer>`;
  qb = document.createElement('div'); qb.id = 'qb'; qb.className = 'panel'; qb.setAttribute('role','status');
  qa = document.createElement('button'); qa.id = 'qact';
  document.body.append(qj, qb, qa);
  g.openNPC = () => open(current()?.id || Q.journal().find(j => j.giver === nearby() && j.s !== 'done')?.id);
  qa.onclick = () => {
    if (g.ccOpen || g.optionsOpen || g.journalOpen) return;
    const t = current();
    if (t && qa.dataset.id === t.id) Q.interact(t.id, nearby());
    else if (nearby()) g.openNPC();
  };
  qj.onclick = handleJournal;
  qj.oncancel = e => { e.preventDefault(); close(); };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (qj.open) {
      e.stopImmediatePropagation();
      if (e.key === 'Escape' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (!e.repeat) close();
      }
    } else if (!e.repeat && e.key.toLowerCase() === 'j') open();
  },true);
  Q.setHooks({
    say,
    banner: (kind, title) => { play(kind==='Missão concluída'?'reward':'quest',gameState.P);qb.innerHTML = `<small>${kind}</small><b>${title}</b>`; qb.classList.add('on'); qbT = 3.6; },
    reward: r => { if (r.gold) gameState.P.gold += r.gold; if (r.xp) grantXp(r.xp); updateHUD(); },
    changed: refresh,
  });
  refresh();
}

/** "!" dourado ao lado do nome de NPCs com missão disponível ou pronta para entregar. */
function markTags() {
  const m = Q.markers().filter(x => x.npc && (x.k === 'new' || x.k === 'turn')), key = m.map(x => x.npc + x.k).join();
  if (key === tagKey) return; tagKey = key;
  for (const [id, e] of [['bram', gameState.N], ['yoki', gameState.Y]]) {
    if (!e || !e.tag) continue;
    e.tag.innerHTML = (m.some(x => x.npc === id) ? '<span class="qm">!</span>' : '') + e.name;
  }
}

/** Chamado a cada frame (barato): esconde avisos e dispara a abertura da história. */
export function questTick(dt) {

  guideTimer -= dt;
  if (guideTimer <= 0) { updateGuide(); guideTimer = 0.15; }
  if (qbT > 0) { qbT -= dt; if (qbT <= 0) qb.classList.remove('on'); }
  if (!introDone && !gameState.ccOpen && gameState.N) {
    introDone = true;
    if (gameState.resumed) return;
    qb.innerHTML = `<small>HINÁRIA — Vilarrubra</small><b>${CHAPTER_1.title}</b>`; qb.classList.add('on'); qbT = 5;
    say('Faz três noites que os grilos calaram em Vilarrubra. Os ratos fogem dos campos, os cães uivam para o leste e o ar tem um cheiro de ferro e sonho.', 'npc');
    say('Bram, o ferreiro, mandou chamar você. Ele fica a nordeste da fonte. Use V para ver a vila. Abra o diário com J para traçar a rota.', 'npc');
    markTags();
  }
}

let guideTimer = 0;
function updateGuide() {
  const steps = Q.tracker(), p = gameState.P;
  const npc = nearby(), t = npc && steps.find(ready);
  qa.classList.toggle('on', !!npc && !g.ccOpen);
  if (npc) {
    const action = t ? label(t) : npc === 'bram' ? 'Loja de Bram' : 'Falar com Yoki';
    if (qa.textContent !== action) qa.textContent = action;
    if (qa.dataset.id !== (t?.id || '')) qa.dataset.id = t?.id || '';
  }
  qt.querySelectorAll('[data-guide]').forEach(el => {
    const step = steps[0].objective;
    const target = objectiveTarget(step);
    let text = 'Aguardando retorno…';
    if (target) {
      const dx = target.x - p.x, dz = target.z - p.z;
      const distance = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, -dz) + gameState.yaw;
      const near = distance <= (step.type === 'talk' ? 3 : 1.4);
      el.classList.toggle('point', !near);
      if (!near) el.style.setProperty('--direction', angle.toFixed(3)+'rad');
      if (step.type === 'talk') {
        const button = qt.querySelector('[data-route]');
        const caption = near ? 'Ver missão' : step.npc === 'bram' ? 'Ir até Bram' : 'Ir até Yoki';
        if (button.textContent !== caption) button.textContent = caption;
      }
      text = near ? 'Ao alcance' : Math.ceil(distance) + ' passos';
    } else el.classList.remove('point');
    if (el.textContent !== text) el.textContent = text;
  });
}

function open(id) {
  if (!g.started || g.ccOpen || g.optionsOpen || document.querySelector('dialog[open]')) return;
  resetInput();
  selected = id || Q.tracker()[0]?.id;
  history = !selected;
  journalTab = selected ? 'open' : 'chronicles';
  g.journalOpen = true;
  renderJournal();
  qj.showModal();
}

function close() {
  qj.close();
  g.journalOpen = false;
  resetInput();
}

function route(t) {
  const p = g.P;
  if (!t || p.dash) return;
  const target = objectiveTarget(t.objective);
  const x = Math.round(target?.tx ?? target?.x), z = Math.round(target?.tz ?? target?.z);
  const path = target && findPath(Math.round(p.x), Math.round(p.z), x, z, p);
  if (!path) {
    const msg = target ? 'Caminho bloqueado. Tente de outro ponto.' : 'Nenhum alvo disponível. Aguarde o retorno.';
    if (qj.open) $('qMessage').textContent = msg;
    else say(msg, 'sys');
    return;
  }
  if (occ(x,z,p) || t.objective.type !== 'discover') path.pop();
  stopAttack();
  p.vx = p.vz = p.spd = 0;
  p.path = path;
  p.stp = 1;
  if (qj.open) close();
  Q.track(t.id);
  say(path.length ? 'Seguindo a rota. Mova-se para cancelar.' : 'Objetivo ao alcance.', 'sys');
}

function handleJournal(e) {
  const b = e.target.closest('button');
  if (!b || b.id === 'saveNow') return;
  const d = b.dataset;
  if (b.matches('.x')) return close();
  if (d.tab) { journalTab = d.tab; history = d.tab === 'done'; selected = null; }
  if (d.select) selected = d.select;
  const t = Q.tracker().find(x => x.id === selected);
  if (d.action === 'pin') return Q.track(selected);
  if (d.action === 'walk') return route(t);
  if (d.action === 'accept' && ready(t)) {
    close();
    Q.interact(t.id, nearby());
    return;
  }
  if (d.shop && nearby()) {
    if (d.shop === 'sim') replyBram('trade');
    const result = (nearby() === 'bram' ? replyBram : replyYoki)(d.shop);
    renderJournal();
    $('qMessage').innerHTML = result;
    return;
  }
  renderJournal();
  if (d.select) qj.querySelector('[aria-current=true]')?.focus({preventScroll:true});
}

function services() {
  const p = g.P;
  if (nearby() === 'yoki') return `<section><strong>Yoki</strong>
    <button data-shop="espelho">O espelho</button><button data-shop="tribo">A tribo</button>
    <button data-shop="replay">${p.rl ? 'Como usar Replay' : 'Aprender Replay'}</button></section>`;
  if (nearby() !== 'bram') return '';
  const buy = (id,name,cost,owned) => `<button data-shop="${id}" ${owned || p.gold < cost ? 'disabled' : ''}>${name} · ${owned ? '✓' : cost+' ouro'}</button>`;
  return `<section><strong>Forja de Bram · ${p.gold} ouro</strong>
    ${buy('sim','Espada +3',40,p.bonus)}
    ${ARMORS.slice(1).map((a,i) => buy(a.k,a.n+' +'+a.def,a.cost,p.ar>i)).join('')}</section>`;
}

function renderJournal() {
  const all = Q.journal(), steps = Q.tracker();
  const list = all.filter(j => (j.s === 'done') === history);
  const j = list.find(j => j.id === selected) || list.find(j => j.id === steps[0]?.id) || list[0];
  selected = j?.id;
  const t = steps.find(x => x.id === selected);
  const state = q => q.s === 'done' ? 'Concluída' : q.s === 'available' ? 'Disponível' :
    steps.find(s => s.id === q.id)?.objective.type === 'talk' ? 'Para entregar' : 'Em curso';
  const detail = !j ? '<p>Você ainda não concluiu nenhuma missão.</p>' : `
    <small>${j.main ? '★ Principal' : '◆ Secundária'} · ${j.giver === 'bram' ? 'Bram' : 'Yoki'}</small>
    <h3>${j.title}</h3><p>${j.desc}</p>
    <ol>${j.steps.map(s => `<li class="${s.done ? 'past' : s.cur ? 'now' : ''}"><b>${s.done?'✓':s.cur?'◆':'○'}</b>
      <span>${s.text}</span> ${s.prog}</li>`).join('')}</ol>
    <div class="bounty">${history?'Recebida':'Recompensa'} &nbsp; <b>${j.reward.gold} ouro</b> &nbsp; <b>${j.reward.xp} EXP</b></div>
    ${t ? `<div class="qactions">${steps[0] !== t ? '<button data-action="pin">Fixar no HUD</button>' : ''}
    ${ready(t) ? `<button data-action="accept">${label(t)}</button>` :
    `<button data-action="walk">${t.objective.type === 'kill' ? 'Ir até o alvo' : 'Seguir rota'} <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M1 11L11 1M2 1h9v9" stroke="currentColor" stroke-width="1.6" fill="none"/></svg></button>`}</div>` : ''}`;
  const chSt = getChronicleState(), cdxB = getCodexBonuses();
  const navHTML = `
    <nav>
      <button data-tab="open" aria-pressed="${journalTab === 'open'}">Em aberto · ${steps.length}</button>
      <button data-tab="done" aria-pressed="${journalTab === 'done'}">Concluídas · ${all.length-steps.length}</button>
      <button data-tab="chronicles" aria-pressed="${journalTab === 'chronicles'}">📖 Crônicas · ${Math.min(6, chSt.chapterIdx + 1)}/6</button>
      <button data-tab="codex" aria-pressed="${journalTab === 'codex'}">✦ Códice · ${cdxB.count}/${cdxB.total}</button>
    </nav>`;
  const bodyHTML = journalTab === 'chronicles' ? renderChroniclesTabHTML()
    : journalTab === 'codex' ? renderCodexTabHTML()
    : `<div class="qgrid"><aside>${list.map(q => `<button data-select="${q.id}" aria-current="${j === q}">
      <small>${state(q)}</small>${q.title}${steps[0]?.id === q.id ? '<em> · Fixada</em>' : ''}</button>`).join('')}
      ${Q.has('estilhaco')?'<div>◇ Estilhaço de Sonho</div>':''}</aside>
    <article>${detail}</article></div>`;
  $('qjl').innerHTML = navHTML + bodyHTML + services() + `<div id="qMessage" role="status"></div>`;
}

function refresh() {
  if (!qt) return;
  const t = Q.tracker()[0];
  const [n,goal] = t?.prog.split('/') || [];
  const who = t?.objective.npc;
  qt.innerHTML = t ? `<button class="t">${t.main ? '★' : '◆'} ${t.title}</button>
    <span class="n">${t.isNew?'NOVA':who?'ENTREGA':t.prog}</span>
    <div class="o">${t.text}</div>
    ${goal ? `<progress value="${n}" max="${goal}" aria-label="Progresso da missão"></progress>` : ''}
    <div class="guide"><span data-guide="0"></span><button data-route="0">${who ? 'Ir até '+(who==='bram'?'Bram':'Yoki') : 'Seguir rota'}</button></div>` : '';
  updateGuide();
  if (qj?.open) renderJournal();
  markTags();
}
