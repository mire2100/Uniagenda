// Pendientes: vista Día (línea de tiempo), Semana y Mes.
import { state, save, getType, getSubject } from '../store.js';
import { ui, rerender } from '../router.js';
import { formSheet, openSheet, toast, segmented, emptyState } from '../ui.js';
import { esc, uid, dkey, parseD, addDays, mondayOf, DAYS_LETTER, DAYS_SHORT, MONTHS, fmtDateLong, cap, toMin, fromMin, fmtDur, todayKey, alpha } from '../utils.js';
import { tasksOn, classesOn, subjectLabel } from '../queries.js';
import { partName } from '../grades.js';
import { REMINDER_OPTIONS } from '../notify.js';

// ---------- Formularios ----------
export function openTaskForm(task, date) {
  const isNew = !task;
  const t = task || { title: '', typeId: state.types[0]?.id, date: date || ui.pDate || todayKey(), time: '', duration: 30, reminder: '', subjectId: '', notes: '' };
  formSheet({
    title: isNew ? 'Nuevo pendiente' : 'Editar pendiente',
    fields: [
      { name: 'title', label: 'Título', value: t.title, required: true, placeholder: 'Ej. Leer capítulo de fisiología' },
      { name: 'typeId', label: 'Tipo', type: 'select', value: t.typeId, options: state.types.map((x) => ({ value: x.id, label: `${x.emoji} ${x.name}` })) },
      { name: 'date', label: 'Fecha', type: 'date', value: t.date, required: true },
      { name: 'time', label: 'Hora (opcional)', type: 'time', value: t.time },
      { name: 'duration', label: 'Duración (minutos)', type: 'number', value: t.duration, min: 0, step: 5 },
      { name: 'reminder', label: 'Recordatorio', type: 'select', value: t.reminder ?? '', options: REMINDER_OPTIONS },
      { name: 'subjectId', label: 'Materia (opcional)', type: 'select', value: t.subjectId || '', options: [{ value: '', label: '— Ninguna —' }, ...state.subjects.map((s) => ({ value: s.id, label: subjectLabel(s) }))] },
      { name: 'notes', label: 'Notas', type: 'textarea', value: t.notes },
    ],
    footer: `<button type="button" class="btn plain block" data-types>✏️ Editar tipos de pendiente</button>`,
    onMount(form, close) { form.querySelector('[data-types]').onclick = () => { close(); openTypesEditor(); }; },
    onSubmit(v) {
      v.duration = v.duration ?? 0;
      if (isNew) { state.tasks.push({ id: uid(), done: false, ...v }); toast('Pendiente agregado ✅'); }
      else Object.assign(task, v);
      save(); rerender();
    },
    onDelete: isNew ? null : () => { state.tasks = state.tasks.filter((x) => x !== task); save(); rerender(); },
  });
}

export function openTypesEditor() {
  const render = () => `<div class="list">${state.types.map((t) => `
      <button class="list-row" data-edit="${t.id}"><span class="dot-emoji" style="--c:${t.color}">${t.emoji}</span><span class="grow">${esc(t.name)}</span><span class="chev">›</span></button>`).join('')}
    </div><button class="btn primary block" data-add>+ Nuevo tipo</button>`;
  openSheet({
    title: 'Tipos de pendiente',
    html: render(),
    onMount(sheet, close) {
      sheet.querySelector('[data-add]').onclick = () => { close(); typeForm(null); };
      sheet.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => { close(); typeForm(state.types.find((t) => t.id === b.dataset.edit)); }));
    },
  });
}

function typeForm(type) {
  const isNew = !type;
  const t = type || { name: '', emoji: '📌', color: '#5856D6' };
  formSheet({
    title: isNew ? 'Nuevo tipo' : 'Editar tipo',
    fields: [
      { name: 'name', label: 'Nombre', value: t.name, required: true, placeholder: 'Ej. Seminario' },
      { name: 'emoji', label: 'Emoji', value: t.emoji, placeholder: 'Toca y elige un emoji' },
      { name: 'color', label: 'Color', type: 'color', value: t.color },
    ],
    onSubmit(v) {
      v.emoji = [...(v.emoji || '📌')].slice(0, 2).join('') || '📌';
      if (isNew) state.types.push({ id: uid(), ...v }); else Object.assign(type, v);
      save(); rerender(); openTypesEditor();
    },
    onDelete: isNew || state.types.length <= 1 ? null : () => {
      const fallback = state.types.find((x) => x !== type);
      state.tasks.forEach((x) => { if (x.typeId === type.id) x.typeId = fallback.id; });
      state.types = state.types.filter((x) => x !== type);
      save(); rerender();
    },
  });
}

export function toggleTask(id) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  t.done = !t.done;
  save(); rerender();
  if (t.done) toast('¡Bien hecho! ✨', 1500);
}

// ---------- Filas reutilizables ----------
export function taskRow(t, { showDate = false } = {}) {
  const ty = getType(t.typeId);
  const sub = t.subjectId ? getSubject(t.subjectId) : null;
  const meta = [t.time ? (t.duration ? `${t.time} – ${fromMin(toMin(t.time) + t.duration)}` : t.time) : null, showDate ? cap(fmtDateLong(parseD(t.date))) : null, sub ? subjectLabel(sub) : null].filter(Boolean).join(' · ');
  return `<div class="task-row ${t.done ? 'done' : ''}">
    <span class="dot-emoji" style="--c:${ty.color}">${ty.emoji}</span>
    <button class="grow task-main" data-task="${t.id}"><div class="task-title">${esc(t.title)}</div><div class="task-meta">${esc(ty.name)}${meta ? ' · ' + esc(meta) : ''}</div></button>
    <button class="check ${t.done ? 'on' : ''}" data-toggle="${t.id}" aria-label="Marcar como hecho" style="--c:${ty.color}"></button>
  </div>`;
}

export function bindTaskRows(root) {
  root.querySelectorAll('[data-toggle]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); toggleTask(b.dataset.toggle); }));
  root.querySelectorAll('[data-task]').forEach((b) => (b.onclick = () => openTaskForm(state.tasks.find((t) => t.id === b.dataset.task))));
}

// ---------- Vistas ----------
function weekStrip(sel) {
  const mon = mondayOf(sel);
  const today = todayKey();
  return `<div class="week-strip">
    <button class="icon-btn" data-wk="-7" aria-label="Semana anterior">‹</button>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const d = addDays(mon, i), k = dkey(d);
      const n = state.tasks.filter((t) => t.date === k).length;
      return `<button class="ws-day ${k === dkey(sel) ? 'on' : ''} ${k === today ? 'today' : ''}" data-day="${k}">
        <span>${DAYS_LETTER[i]}</span><b>${d.getDate()}</b><i class="${n ? 'has' : ''}"></i></button>`;
    }).join('')}
    <button class="icon-btn" data-wk="7" aria-label="Semana siguiente">›</button></div>`;
}

function dayView() {
  const d = parseD(ui.pDate);
  const tasks = tasksOn(ui.pDate);
  const classes = classesOn(d).map((c) => ({
    kind: 'class', time: c.slot.start, end: c.slot.end, title: subjectLabel(c.subject) + (c.subject.parts.length > 1 ? ` · ${partName(c.part)}` : ''),
    color: c.subject.color || '#8E8E93', emoji: c.subject.emoji || '📚', room: c.part.room,
  }));
  const items = [
    ...classes,
    ...tasks.map((t) => ({ kind: 'task', t, time: t.time })),
  ].sort((a, b) => (a.time ? toMin(a.time) : -1) - (b.time ? toMin(b.time) : -1));

  const body = items.length
    ? `<div class="timeline">${items.map((it) => {
        if (it.kind === 'class') {
          const dur = toMin(it.end) - toMin(it.time);
          return `<div class="tl-item class">
            <div class="tl-time">${it.time}</div>
            <div class="tl-pill" style="--c:${it.color};--h:${Math.min(120, Math.max(46, dur * 0.6))}px">${it.emoji}</div>
            <div class="tl-body"><div class="tl-meta">${it.time} – ${it.end} · Clase${it.room ? ' · ' + esc(it.room) : ''}</div><div class="tl-title">${esc(it.title)}</div></div>
          </div>`;
        }
        const t = it.t, ty = getType(t.typeId);
        const end = t.time && t.duration ? fromMin(toMin(t.time) + t.duration) : null;
        return `<div class="tl-item ${t.done ? 'done' : ''}">
          <div class="tl-time">${t.time || '<small>Todo el día</small>'}</div>
          <div class="tl-pill" style="--c:${ty.color};--h:${Math.min(120, Math.max(46, (t.duration || 0) * 0.6))}px">${ty.emoji}</div>
          <button class="tl-body" data-task="${t.id}"><div class="tl-meta">${t.time ? `${t.time}${end ? ' – ' + end : ''}` : 'Sin hora'}${t.duration ? ' (' + fmtDur(t.duration) + ')' : ''} · ${esc(ty.name)}</div>
            <div class="tl-title">${esc(t.title)}</div>${t.notes ? `<div class="tl-notes">${esc(t.notes)}</div>` : ''}</button>
          <button class="check ${t.done ? 'on' : ''}" data-toggle="${t.id}" style="--c:${ty.color}" aria-label="Marcar como hecho"></button>
        </div>`;
      }).join('')}</div>`
    : emptyState('🌤️', 'Día libre', 'No hay pendientes ni clases. Toca + para agregar uno.');

  return `${weekStrip(d)}<h2 class="day-title">${cap(fmtDateLong(d))}${ui.pDate === todayKey() ? ' · <span class="accent-text">Hoy</span>' : ''}</h2>${body}`;
}

function weekView() {
  const mon = mondayOf(parseD(ui.pDate));
  const today = todayKey();
  return `<div class="nav-row"><button class="icon-btn" data-wk="-7">‹</button><b>${mon.getDate()} ${MONTHS[mon.getMonth()].slice(0, 3)} – ${addDays(mon, 6).getDate()} ${MONTHS[addDays(mon, 6).getMonth()].slice(0, 3)}</b><button class="icon-btn" data-wk="7">›</button></div>
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(mon, i), k = dkey(d);
    const tasks = tasksOn(k);
    return `<section class="card week-day ${k === today ? 'today' : ''}">
      <div class="week-day-head"><button class="link-plain" data-open-day="${k}"><b>${DAYS_SHORT[i]} ${d.getDate()}</b>${k === today ? ' <span class="pill-mini">Hoy</span>' : ''}</button>
      <button class="add-mini" data-add="${k}" aria-label="Agregar el ${DAYS_SHORT[i]} ${d.getDate()}">+</button></div>
      ${tasks.length ? tasks.map((t) => taskRow(t)).join('') : '<div class="muted small pad-s">Sin pendientes</div>'}
    </section>`;
  }).join('')}`;
}

function monthView() {
  const sel = parseD(ui.pDate);
  const first = new Date(sel.getFullYear(), sel.getMonth(), 1);
  const start = mondayOf(first);
  const today = todayKey();
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i >= 35 && d.getMonth() !== sel.getMonth()) break;
    const k = dkey(d);
    const tasks = tasksOn(k);
    const examDay = state.exams.some((e) => e.date === k);
    const inWeek = state.examWeeks.find((w) => w.start <= k && w.end >= k);
    cells.push(`<div class="m-cell ${d.getMonth() !== sel.getMonth() ? 'other' : ''} ${k === today ? 'today' : ''} ${k === ui.pDate ? 'sel' : ''}" ${inWeek ? `style="--wk:${alpha(inWeek.color, 0.16)}"` : ''}>
      <button class="m-open" data-open-day="${k}" aria-label="Ver ${k}"><span class="m-num">${d.getDate()}</span>
        <span class="m-dots">${tasks.slice(0, 3).map((t) => `<i style="--c:${getType(t.typeId).color}" class="${t.done ? 'done' : ''}">${getType(t.typeId).emoji}</i>`).join('')}${tasks.length > 3 ? `<em>+${tasks.length - 3}</em>` : ''}${examDay ? '<i>🧪</i>' : ''}</span></button>
      <button class="m-add" data-add="${k}" aria-label="Agregar">+</button></div>`);
  }
  return `<div class="nav-row"><button class="icon-btn" data-mo="-1">‹</button><b>${cap(MONTHS[sel.getMonth()])} ${sel.getFullYear()}</b><button class="icon-btn" data-mo="1">›</button></div>
    <div class="month"><div class="m-head">${DAYS_LETTER.map((l) => `<span>${l}</span>`).join('')}</div><div class="m-grid">${cells.join('')}</div></div>
    <p class="muted small center">Toca un día para verlo · “+” para agregar · Las semanas de exámenes se ven coloreadas</p>`;
}

export function render(root) {
  const view = ui.pMode === 'semana' ? weekView() : ui.pMode === 'mes' ? monthView() : dayView();
  const pendingCount = state.tasks.filter((t) => !t.done && t.date >= todayKey()).length;
  root.innerHTML = `
    <header class="large-title"><div><h1>Pendientes</h1><p class="subtitle">${pendingCount} por hacer</p></div>
      <button class="icon-btn" data-today title="Ir a hoy">Hoy</button></header>
    ${segmented('pmode', [{ value: 'dia', label: 'Día' }, { value: 'semana', label: 'Semana' }, { value: 'mes', label: 'Mes' }], ui.pMode)}
    <div class="pview">${view}</div>
    <button class="fab" data-new aria-label="Nuevo pendiente">+</button>`;

  root.querySelectorAll('[data-seg=pmode] button').forEach((b) => (b.onclick = () => { ui.pMode = b.dataset.v; rerender(); }));
  root.querySelector('[data-today]').onclick = () => { ui.pDate = todayKey(); rerender(); };
  root.querySelector('[data-new]').onclick = () => openTaskForm(null, ui.pDate);
  root.querySelectorAll('[data-day]').forEach((b) => (b.onclick = () => { ui.pDate = b.dataset.day; rerender(); }));
  root.querySelectorAll('[data-wk]').forEach((b) => (b.onclick = () => { ui.pDate = dkey(addDays(parseD(ui.pDate), +b.dataset.wk)); rerender(); }));
  root.querySelectorAll('[data-mo]').forEach((b) => (b.onclick = () => { const d = parseD(ui.pDate); ui.pDate = dkey(new Date(d.getFullYear(), d.getMonth() + +b.dataset.mo, 1)); rerender(); }));
  root.querySelectorAll('[data-open-day]').forEach((b) => (b.onclick = () => { ui.pDate = b.dataset.openDay; ui.pMode = 'dia'; rerender(); }));
  root.querySelectorAll('[data-add]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openTaskForm(null, b.dataset.add); }));
  bindTaskRows(root);
  // Deslizar a los lados en la vista Día para cambiar de día
  if (ui.pMode === 'dia') swipe(root.querySelector('.pview'), (dir) => { ui.pDate = dkey(addDays(parseD(ui.pDate), dir)); rerender(); });
}

function swipe(el, cb) {
  let x0 = null, y0 = null;
  el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 50) cb(dx < 0 ? 1 : -1);
    x0 = null;
  }, { passive: true });
}

