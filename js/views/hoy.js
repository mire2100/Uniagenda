// Pantalla "Hoy": saludo, cuenta regresiva a exámenes, clases y pendientes del día.
import { state, save } from '../store.js';
import { go, rerender } from '../router.js';
import { formSheet, emptyState } from '../ui.js';
import { esc, cap, fmtDateLong, todayKey, parseD, daysBetween, fmtDur, MONTHS, toMin, dkey, addDays } from '../utils.js';
import { classesOn, tasksOn, overdueTasks, upcomingExams, examWeekStatus, examLabel, subjectLabel } from '../queries.js';
import { partName } from '../grades.js';
import { taskRow, bindTaskRows, openTaskForm } from './pendientes.js';
import { STAGES } from '../pet/species.js';
import { activePet, drawPet } from '../pet/logic.js';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';

/** Anillo de progreso del día (como en la app de iPhone). */
function progressRing(done, total) {
  const r = 26, c = 2 * Math.PI * r, f = total ? done / total : 0;
  return `<svg class="pring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" class="ring-bg"/><circle cx="32" cy="32" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">${total ? `${done}/${total}` : '✨'}</text></svg>`;
}
function daySummary(done, total) {
  const left = total - done;
  if (!total) return 'Día libre de pendientes';
  if (!left) return '¡Terminaste todo! 🎉';
  return `Te falta${left === 1 ? '' : 'n'} ${left} pendiente${left === 1 ? '' : 's'}`;
}

export function askName() {
  formSheet({
    title: '¿Cómo te llamas?',
    fields: [{ name: 'name', label: 'Tu nombre', value: state.profile.name, required: true, placeholder: 'Ej. Ana' }],
    onSubmit(v) { state.profile.name = v.name; save(); rerender(); },
  });
}

const fmtRange = (a, b) => {
  const x = parseD(a), y = parseD(b);
  return `${x.getDate()} ${MONTHS[x.getMonth()].slice(0, 3)} – ${y.getDate()} ${MONTHS[y.getMonth()].slice(0, 3)}`;
};

function countdownCard() {
  const { current, next } = examWeekStatus();
  if (current) {
    const emoji = current.kind === 'final' ? '🏁' : '📝';
    const left = daysBetween(new Date(), parseD(current.end));
    return `<section class="hero" style="--c:${current.color}"><div class="hero-label">Semana de exámenes</div>
      <div class="hero-big">${emoji} ${esc(current.name)}</div><div class="hero-sub">${left === 0 ? 'Termina hoy' : `Termina en ${left} día${left === 1 ? '' : 's'}`} · ¡Tú puedes! 💪</div></section>`;
  }
  if (next && daysBetween(new Date(), parseD(next.start)) <= 60) {
    const days = daysBetween(new Date(), parseD(next.start));
    return `<section class="hero" style="--c:${next.color}"><div class="hero-label">Próxima semana de exámenes</div>
      <div class="hero-row"><div class="hero-big">${days}</div><div class="hero-unit">día${days === 1 ? '' : 's'}<br><b>${next.kind === 'final' ? '🏁' : '📝'} ${esc(next.name)}</b></div></div>
      <div class="hero-sub">${fmtRange(next.start, next.end)}</div></section>`;
  }
  return `<button class="hero hero-empty" data-go="examenes"><div class="hero-label">Cuenta regresiva</div><div class="hero-sub">Agrega tus semanas de parciales y finales para ver cuántos días faltan →</div></button>`;
}

export function render(root) {
  const now = new Date();
  const k = todayKey();
  const name = state.profile.name;
  const classes = classesOn(now);
  const tasks = tasksOn(k);
  const overdue = overdueTasks();
  const exams = upcomingExams(7);
  const in8 = dkey(addDays(now, 8));
  const upcoming = state.tasks.filter((t) => !t.done && t.date > k && t.date < in8).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const studiedToday = state.study.log[k] || 0;
  const p = activePet();

  root.innerHTML = `
    <header class="large-title">
      <div><p class="eyebrow">${cap(fmtDateLong(now))}</p><h1>${greeting()}${name ? `, ${esc(firstName(name))}` : ''}</h1></div>
      <button class="icon-btn round" data-settings aria-label="Ajustes">${gearIcon}</button>
    </header>
    ${!name ? `<button class="card tip" data-name>👋 Toca aquí para decirnos tu nombre</button>` : ''}
    <section class="card day-head">${progressRing(tasks.filter((t) => t.done).length, tasks.length)}
      <div><b>Tu día</b><div class="muted small">${daySummary(tasks.filter((t) => t.done).length, tasks.length)}</div></div></section>
    ${countdownCard()}

    <div class="stat-row">
      <button class="stat" data-go="estudiar"><span class="stat-big">${fmtDur(studiedToday)}</span><span class="stat-label">estudiado hoy</span></button>
      <div class="stat"><span class="stat-big">🪙 ${state.wallet.coins}</span><span class="stat-label">monedas</span></div>
      <div class="stat"><span class="stat-big">💎 ${state.wallet.diamonds}</span><span class="stat-label">diamantes</span></div>
    </div>

    <h2 class="section-title">Clases de hoy</h2>
    <section class="card">
      ${classes.length ? classes.map((c) => {
        const live = toMin(c.slot.start) <= nowMin && nowMin < toMin(c.slot.end);
        const past = nowMin >= toMin(c.slot.end);
        const topic = state.topics[`${c.part.id}|${k}`];
        return `<div class="class-row ${live ? 'live' : ''} ${past ? 'past' : ''}" style="--c:${c.subject.color || '#8E8E93'}">
          <div class="class-time">${c.slot.start}<br><small>${c.slot.end}</small></div>
          <div class="class-bar"></div>
          <div class="grow"><div class="task-title">${esc(subjectLabel(c.subject))}${c.subject.parts.length > 1 ? ` · ${partName(c.part)}` : ''}${live ? ' <span class="pill-mini live">Ahora</span>' : ''}</div>
          <div class="task-meta">${[c.part.room, c.part.teacher].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</div>
          ${topic ? `<div class="topic">📌 ${esc(topic)}</div>` : ''}</div></div>`;
      }).join('') : `<div class="muted pad">${state.subjects.length ? 'Hoy no tienes clases 🎉' : 'Agrega tus materias y horario en <b>Horario</b> o <b>Notas</b>.'}</div>`}
    </section>

    <div class="section-head"><h2 class="section-title">Pendientes de hoy</h2><button class="link" data-add>+ Agregar</button></div>
    <section class="card">
      ${tasks.length ? tasks.map((t) => taskRow(t)).join('') : emptyState('✅', 'Nada pendiente para hoy', '')}
    </section>
    ${overdue.length ? `<h2 class="section-title warn">Atrasados (${overdue.length})</h2><section class="card">${overdue.slice(0, 6).map((t) => taskRow(t, { showDate: true })).join('')}</section>` : ''}

    ${upcoming.length ? `<h2 class="section-title">Próximos 7 días</h2><section class="card">${upcoming.map((t) => taskRow(t, { showDate: true })).join('')}</section>` : ''}

    ${exams.length ? `<h2 class="section-title">Exámenes esta semana</h2><section class="card">${exams.map((e) => {
      const d = daysBetween(now, parseD(e.date));
      return `<button class="list-row" data-go="examenes"><span class="dot-emoji" style="--c:#FF3B30">🧪</span><span class="grow"><b>${esc(examLabel(e))}</b><br><small class="muted">${cap(fmtDateLong(parseD(e.date)))}${e.time ? ' · ' + e.time : ''}${e.place ? ' · ' + esc(e.place) : ''}</small></span><span class="badge">${d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : `en ${d} d`}</span></button>`;
    }).join('')}</section>` : ''}

    <button class="card pet-mini" data-pet>
      <div class="pet-mini-art">${drawPet(p)}</div>
      <div class="grow"><b>${p ? esc(p.name) : 'Tu compañero de estudio'}</b><br><small class="muted">${!p ? 'Recibe tu huevo mágico 🥚' : p.hatched ? STAGES[p.stage] : `Estudia ${Math.max(0, 120 - Math.round(p.eggMin))} min más para que nazca`}</small></div>
      <span class="chev">›</span>
    </button>`;

  root.querySelector('[data-settings]').onclick = () => go('ajustes');
  root.querySelector('[data-name]')?.addEventListener('click', askName);
  root.querySelector('[data-add]').onclick = () => openTaskForm(null, k);
  root.querySelector('[data-pet]').onclick = () => go('estudiar', { estSeg: 'mascota' });
  root.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => {
    if (b.dataset.go === 'examenes') go('notas', { notasSeg: 'examenes', subjectId: null });
    else go(b.dataset.go);
  }));
  bindTaskRows(root);
}

export const gearIcon = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
