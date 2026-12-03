// Estudiar: cronómetro con métodos, monedas y diamantes, y la mascota.
import { state, save } from '../store.js';
import { ui, rerender } from '../router.js';
import { segmented, toast } from '../ui.js';
import { fmtDur, round1, todayKey } from '../utils.js';
import { METHODS, methodConfig, timer, startPhase, pause, resume, stop, remainingMs, fmtClock, PHASE_LABEL } from '../timer.js';
import { MIN_PER_COIN, MIN_PER_DIAMOND } from '../rewards.js';
import { currentWeekMinutes, STAGE_HOURS, HATCH_MIN, activePet, drawPet } from '../pet/logic.js';
import * as mascota from './mascota.js';
import { notifAllowed, notifSupported, askNotifPermission } from '../notify.js';

const R = 104, CIRC = 2 * Math.PI * R;

export function walletChips() {
  return `<div class="wallet"><span>🪙 <b>${state.wallet.coins}</b></span><span>💎 <b>${state.wallet.diamonds}</b></span></div>`;
}

function timerHtml() {
  const t = timer();
  const cfg = methodConfig();
  const busy = !!t;
  const rem = t ? remainingMs(t) : cfg.work * 60000;
  const total = t ? t.totalMs : cfg.work * 60000;
  const phase = t ? t.phase : 'work';
  const isBreak = phase === 'short' || phase === 'long';
  const s = state.study;
  const week = currentWeekMinutes();
  const p = activePet() || { hatched: false, eggMin: 0, stage: 0, none: true };
  const nextCoin = MIN_PER_COIN - s.coinRemainder;
  const nextDiamond = MIN_PER_DIAMOND - (s.totalMin % MIN_PER_DIAMOND);
  let goal;
  if (p.none) goal = '🥚 Ve a la pestaña Mascota y recibe tu huevo mágico';
  else if (!p.hatched) goal = `🥚 Para que nazca tu mascota: ${Math.min(HATCH_MIN, Math.round(p.eggMin))}/${HATCH_MIN} min`;
  else if (p.stage < 2) goal = `🌱 Joven con ${STAGE_HOURS[2]} h esta semana`;
  else if (p.stage < 3) goal = `⭐ Evolucionado con ${STAGE_HOURS[3]} h esta semana · mantener Joven: ${STAGE_HOURS[2]} h`;
  else goal = `⭐ Para mantenerlo Evolucionado: ${STAGE_HOURS[3]} h por semana`;
  const weekTarget = !p.hatched ? HATCH_MIN / 60 : p.stage < 2 ? STAGE_HOURS[2] : STAGE_HOURS[3];
  const weekPct = Math.min(100, ((!p.hatched ? p.eggMin : week) / 60 / weekTarget) * 100);

  return `
    <div class="methods ${busy ? 'locked' : ''}">${Object.entries(METHODS).map(([id, m]) =>
      `<button class="method ${state.study.method === id ? 'on' : ''}" data-method="${id}" ${busy ? 'disabled' : ''}><b>${m.emoji} ${m.name}</b><small>${id === 'custom' ? `${state.study.custom.work} / ${state.study.custom.brk}` : m.desc}</small></button>`).join('')}</div>
    <p class="method-summary muted small">${METHODS[state.study.method]?.summary || ''}</p>
    ${state.study.method === 'custom' && !busy ? `<div class="custom-row card">
      <label>Enfoque<input type="number" inputmode="numeric" min="1" max="240" data-c="work" value="${state.study.custom.work}"></label>
      <label>Descanso<input type="number" inputmode="numeric" min="1" max="120" data-c="brk" value="${state.study.custom.brk}"></label>
      <label>Largo<input type="number" inputmode="numeric" min="0" max="120" data-c="long" value="${state.study.custom.long}"></label>
      <label>Cada<input type="number" inputmode="numeric" min="0" max="12" data-c="every" value="${state.study.custom.every}"></label></div>` : ''}

    <div class="timer-box ${isBreak ? 'break' : ''}">
      <svg class="ring" viewBox="0 0 240 240"><circle cx="120" cy="120" r="${R}" class="ring-bg"/>
        <circle id="t-ring" cx="120" cy="120" r="${R}" class="ring-fg" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC * (1 - rem / total)}"/></svg>
      <div class="timer-center">
        <div class="t-phase">${PHASE_LABEL[phase]}${t && !t.running && !phase.startsWith('await') ? ' · en pausa' : ''}</div>
        <div class="t-clock" id="t-clock">${fmtClock(rem)}</div>
        <div class="t-cycle">${t ? `Sesiones: ${t.cycle || 0}` : `${cfg.work} min de enfoque`}</div>
      </div>
      <div class="timer-pet">${p.none ? '' : drawPet(p)}</div>
    </div>

    <div class="btn-row center">
      ${!t ? `<button class="btn primary big" data-start>▶︎ Comenzar</button>` : ''}
      ${t && t.running && !isBreak ? `<button class="btn secondary big" data-pause>⏸ Pausar</button>` : ''}
      ${t && !t.running && !phase.startsWith('await') ? `<button class="btn primary big" data-resume>▶︎ Reanudar</button>` : ''}
      ${t && isBreak ? `<button class="btn secondary big" data-skip>⏭ Saltar descanso</button>` : ''}
      ${t && !phase.startsWith('await') ? `<button class="btn plain" data-stop>${isBreak ? 'Terminar' : '⏹ Terminar y guardar'}</button>` : ''}
    </div>

    ${notifSupported() && !notifAllowed() ? `<button class="card tip" data-notif>🔔 Activa las notificaciones para saber cuándo termina cada sesión</button>` : ''}

    <section class="card stats-card">
      <div class="kv"><span>Hoy</span><b>${fmtDur(s.log[todayKey()] || 0)}</b></div>
      <div class="kv"><span>Esta semana</span><b>${fmtDur(week)}</b></div>
      <div class="kv"><span>Total</span><b>${round1(s.totalMin / 60).toString().replace('.', ',')} h</b></div>
      <div class="kv"><span>Próxima moneda</span><b>en ${nextCoin} min</b></div>
      <div class="kv"><span>Próximo diamante</span><b>en ${fmtDur(nextDiamond)}</b></div>
      <div class="goal"><div class="small">${goal}</div><div class="bar"><i style="width:${weekPct}%"></i></div></div>
    </section>
    <p class="muted small center">Ganas 🪙 1 moneda cada ${MIN_PER_COIN} min de estudio y 💎 1 diamante cada ${MIN_PER_DIAMOND / 60} h.<br>Tus notas también te dan premios.</p>`;
}

/** Actualiza solo el reloj (cada segundo) sin redibujar toda la pantalla. */
export function updateTimerDom() {
  const t = timer();
  const clock = document.getElementById('t-clock');
  if (!t || !clock) return;
  const rem = remainingMs(t);
  clock.textContent = fmtClock(rem);
  const ring = document.getElementById('t-ring');
  if (ring) ring.setAttribute('stroke-dashoffset', String(CIRC * (1 - rem / t.totalMs)));
}

export function render(root) {
  const t = timer();
  root.innerHTML = `
    <header class="large-title"><h1>Estudiar</h1>${walletChips()}</header>
    ${segmented('est', [{ value: 'timer', label: '⏱️ Cronómetro' }, { value: 'mascota', label: `${activePet()?.hatched ? '🐾' : '🥚'} Mascota` }], ui.estSeg)}
    <div class="eview">${ui.estSeg === 'mascota' ? '' : timerHtml()}</div>`;
  root.querySelectorAll('[data-seg=est] button').forEach((b) => (b.onclick = () => { ui.estSeg = b.dataset.v; ui.decorMode = false; rerender(); }));
  if (ui.estSeg === 'mascota') { mascota.render(root.querySelector('.eview')); return; }

  root.querySelectorAll('[data-method]').forEach((b) => (b.onclick = () => { state.study.method = b.dataset.method; save(); rerender(); }));
  root.querySelectorAll('[data-c]').forEach((inp) => (inp.onchange = () => {
    const v = Math.max(0, Math.min(240, parseInt(inp.value, 10) || 0));
    state.study.custom[inp.dataset.c] = inp.dataset.c === 'work' || inp.dataset.c === 'brk' ? Math.max(1, v) : v;
    save(); rerender();
  }));
  root.querySelector('[data-start]')?.addEventListener('click', () => { startPhase('work'); toast('¡A estudiar! 📚 Tu mascota te acompaña', 2000); });
  root.querySelector('[data-pause]')?.addEventListener('click', pause);
  root.querySelector('[data-resume]')?.addEventListener('click', resume);
  root.querySelector('[data-skip]')?.addEventListener('click', () => startPhase('work'));
  root.querySelector('[data-stop]')?.addEventListener('click', () => {
    if (t && t.phase === 'work' && !confirm('¿Terminar la sesión? Se guardarán los minutos completos que llevas.')) return;
    stop();
  });
  root.querySelector('[data-notif]')?.addEventListener('click', async () => { await askNotifPermission(); rerender(); });
}

