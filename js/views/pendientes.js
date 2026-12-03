// Pendientes: vista Día (línea de tiempo), Semana y Mes.
import { state, save, getType, getSubject, TYPE_SUGGESTIONS } from '../store.js';
import { ui, rerender } from '../router.js';
import { formSheet, openSheet, toast, segmented, emptyState, TYPE_EMOJIS } from '../ui.js';
import { firstGrapheme, esc, uid, dkey, parseD, addDays, mondayOf, DAYS_LETTER, DAYS_SHORT, MONTHS, fmtDateLong, cap, toMin, fromMin, fmtDur, todayKey, alpha } from '../utils.js';
import { tasksOn, classesOn, subjectLabel, taskLook, REPEAT_OPTIONS } from '../queries.js';
import { partName } from '../grades.js';
import { REMINDER_OPTIONS } from '../notify.js';

// ---------- Formularios ----------
export function openTaskForm(task, date) {
  const isNew = !task;
  const t = task || { title: '', typeId: state.types[0]?.id, date: date || ui.pDate || todayKey(), time: '', duration: 30, reminder: '60', subjectId: '', place: '', repeat: '', notes: '' };
  formSheet({
    title: isNew ? 'Nuevo pendiente' : 'Editar pendiente',
    fields: [
      { name: 'title', label: 'Título', value: t.title, required: true, placeholder: 'Ej. Leer capítulo de fisiología' },
      { name: 'typeId', label: 'Tipo', type: 'select', value: t.typeId, options: state.types.map((x) => ({ value: x.id, label: `${x.emoji} ${x.name}` })) },
      { name: 'date', label: 'Fecha', type: 'date', value: t.date, required: true },
      { name: 'time', label: 'Hora (opcional)', type: 'time', value: t.time },
      { name: 'duration', label: 'Duración (minutos)', type: 'number', value: t.duration, min: 0, step: 5 },
      { name: 'reminder', label: 'Recordatorio', type: 'select', value: t.reminder ?? '', options: REMINDER_OPTIONS },
      { name: 'repeat', label: 'Repetir', type: 'select', value: t.repeat || '', options: REPEAT_OPTIONS },
      { name: 'place', label: 'Lugar (opcional)', value: t.place || '', placeholder: 'Ej. Hospital, laboratorio, aula 3' },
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
    </div><button class="btn primary block" data-add>+ Nuevo tipo</button>
    <div class="form-section">Sugerencias para medicina</div>
    <div class="chips">${TYPE_SUGGESTIONS.filter((x) => !state.types.some((t) => t.name === x.name)).map((x, i) => `<button class="chip" data-sug="${TYPE_SUGGESTIONS.indexOf(x)}">${x.emoji} ${esc(x.name)}</button>`).join('')}</div>`;
  openSheet({
    title: 'Tipos de pendiente',
    html: render(),
    onMount(sheet, close) {
      sheet.querySelector('[data-add]').onclick = () => { close(); typeForm(null); };
      sheet.querySelectorAll('[data-sug]').forEach((b) => (b.onclick = () => {
        const x = TYPE_SUGGESTIONS[+b.dataset.sug];
        state.types.push({ id: uid(), name: x.name, emoji: x.emoji, color: '#5B8DEF', presents: !!x.presents });
        save(); rerender(); close(); openTypesEditor(); toast(`Agregaste ${x.emoji} ${x.name}`);
      }));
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
      { name: 'emoji', label: 'Emoji', type: 'emoji', value: t.emoji, options: TYPE_EMOJIS },
      { name: 'color', label: 'Color', type: 'color', value: t.color },
      { name: 'personal', label: 'Personal (no es de una materia)', type: 'toggle', value: !!t.personal },
      { name: 'presents', label: 'Se presenta o se asiste (no “vence”)', type: 'toggle', value: !!t.presents },
    ],
    onSubmit(v) {
      v.emoji = firstGrapheme(v.emoji, '📌');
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
  if (t.done && t.repeat && !t.spawnedNext) {
    const next = nextDate(t.date, t.repeat);
    if (next) { state.tasks.push({ ...t, id: uid(), date: next, done: false, spawnedNext: false }); t.spawnedNext = true; }
  }
  save(); rerender();
  if (t.done) toast('¡Bien hecho! ✨', 1500);
}

function nextDate(k, rule) {
  const d = parseD(k);
  if (rule === 'daily') return dkey(addDays(d, 1));
  if (rule === 'weekly') return dkey(addDays(d, 7));
  if (rule === 'monthly') return dkey(new Date(d.getFullYear(), d.getMonth() + 1, d.getDate()));
  if (rule === 'weekdays') { let x = addDays(d, 1); while (x.getDay() === 0 || x.getDay() === 6) x = addDays(x, 1); return dkey(x); }
  return null;
}

// ---------- Filas reutilizables ----------
export function taskRow(t, { showDate = false } = {}) {
  const { ty, sub, emoji, color } = taskLook(t);
  const meta = [t.time ? (t.duration ? `${t.time} – ${fromMin(toMin(t.time) + t.duration)}` : t.time) : null, showDate ? cap(fmtDateLong(parseD(t.date))) : null, sub ? sub.name : null, t.place ? '📍 ' + t.place : null, t.repeat ? '🔁' : null].filter(Boolean).join(' · ');
  return `<div class="task-row ${t.done ? 'done' : ''}">
    <span class="dot-emoji" style="--c:${color}">${emoji}</span>
    <button class="grow task-main" data-task="${t.id}"><div class="task-title">${esc(t.title)}</div><div class="task-meta">${esc(ty.name)}${meta ? ' · ' + esc(meta) : ''}</div></button>
    <button class="check ${t.done ? 'on' : ''}" data-toggle="${t.id}" aria-label="Marcar como hecho" style="--c:${color}"></button>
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
        const t = it.t, { ty, sub, emoji, color } = taskLook(t);
        const end = t.time && t.duration ? fromMin(toMin(t.time) + t.duration) : null;
        return `<div class="tl-item ${t.done ? 'done' : ''}">
          <div class="tl-time">${t.time || '<small>Todo el día</small>'}</div>
          <div class="tl-pill" style="--c:${color};--h:${Math.min(120, Math.max(46, (t.duration || 0) * 0.6))}px">${emoji}</div>
          <button class="tl-body" data-task="${t.id}"><div class="tl-meta">${t.time ? `${t.time}${end ? ' – ' + end : ''}` : 'Sin hora'}${t.duration ? ' (' + fmtDur(t.duration) + ')' : ''} · ${esc(ty.name)}${sub ? ' · ' + esc(sub.name) : ''}${t.place ? ' · 📍 ' + esc(t.place) : ''}</div>
            <div class="tl-title">${esc(t.title)}</div>${t.notes ? `<div class="tl-notes">${esc(t.notes)}</div>` : ''}</button>
          <button class="check ${t.done ? 'on' : ''}" data-toggle="${t.id}" style="--c:${color}" aria-label="Marcar como hecho"></button>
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
        <span class="m-dots">${tasks.slice(0, 3).map((t) => `<i class="${t.done ? 'done' : ''}">${taskLook(t).emoji}</i>`).join('')}${tasks.length > 3 ? `<em>+${tasks.length - 3}</em>` : ''}${examDay ? '<i>🧪</i>' : ''}</span></button>
      <button class="m-add" data-add="${k}" aria-label="Agregar">+</button></div>`);
  }
  return `<div class="nav-row"><button class="icon-btn" data-mo="-1">‹</button><b>${cap(MONTHS[sel.getMonth()])} ${sel.getFullYear()}</b><button class="icon-btn" data-mo="1">›</button></div>
    <div class="month"><div class="m-head">${DAYS_LETTER.map((l) => `<span>${l}</span>`).join('')}</div><div class="m-grid">${cells.join('')}</div></div>
    <p class="muted small center">Toca un día para verlo · “+” para agregar · Las semanas de exámenes se ven coloreadas</p>`;
}

// Vista Lista: agrupada en Atrasados, Hoy, Mañana, Esta semana y Más adelante, con buscador y filtros.
function listGroups() {
  const q = (ui.pSearch || '').toLowerCase().trim();
  const k = todayKey();
  const tomorrow = dkey(addDays(new Date(), 1));
  const weekEnd = dkey(addDays(mondayOf(new Date()), 6));
  const list = state.tasks.filter((t) => {
    if (ui.pSubj && t.subjectId !== ui.pSubj) return false;
    if (ui.pType && t.typeId !== ui.pType) return false;
    if (q && !(`${t.title} ${t.notes || ''} ${t.place || ''} ${getSubject(t.subjectId)?.name || ''}`.toLowerCase().includes(q))) return false;
    return true;
  }).sort((a, b) => (a.date + (a.time || '00:00')).localeCompare(b.date + (b.time || '00:00')));
  const groups = [
    ['⚠️ Atrasados', list.filter((t) => !t.done && t.date < k), true],
    ['Hoy', list.filter((t) => t.date === k)],
    ['Mañana', list.filter((t) => t.date === tomorrow)],
    ['Esta semana', list.filter((t) => t.date > tomorrow && t.date <= weekEnd && !t.done)],
    ['Más adelante', list.filter((t) => t.date > weekEnd && !t.done)],
  ].filter((g) => g[1].length);
  if (!groups.length) return emptyState(q || ui.pSubj || ui.pType ? '🔎' : '✅', q || ui.pSubj || ui.pType ? 'Nada coincide' : 'Sin pendientes', q || ui.pSubj || ui.pType ? 'Prueba con otra búsqueda o quita los filtros.' : 'Toca + para agregar uno.');
  return groups.map(([title, items, warn]) => `<h2 class="section-title ${warn ? 'warn' : ''}">${title} <span class="muted small">${items.length}</span></h2>
    <section class="card">${items.map((t) => taskRow(t, { showDate: title !== 'Hoy' && title !== 'Mañana' })).join('')}</section>`).join('');
}

function listView() {
  return `<div class="search-row"><input type="search" class="search" placeholder="🔎 Buscar pendientes" value="${esc(ui.pSearch || '')}" data-search>
    <select class="filter" data-fsubj><option value="">Todas las materias</option>${state.subjects.map((x) => `<option value="${x.id}" ${ui.pSubj === x.id ? 'selected' : ''}>${esc(subjectLabel(x))}</option>`).join('')}</select>
    <select class="filter" data-ftype><option value="">Todos los tipos</option>${state.types.map((x) => `<option value="${x.id}" ${ui.pType === x.id ? 'selected' : ''}>${x.emoji} ${esc(x.name)}</option>`).join('')}</select></div>
    <div class="plist">${listGroups()}</div>`;
}

export function render(root) {
  const view = ui.pMode === 'lista' ? listView() : ui.pMode === 'semana' ? weekView() : ui.pMode === 'mes' ? monthView() : dayView();
  const pendingCount = state.tasks.filter((t) => !t.done && t.date >= todayKey()).length;
  root.innerHTML = `
    <header class="large-title"><div><h1>Pendientes</h1><p class="subtitle">${pendingCount} por hacer</p></div>
      <button class="icon-btn" data-today title="Ir a hoy">Hoy</button></header>
    ${segmented('pmode', [{ value: 'lista', label: 'Lista' }, { value: 'dia', label: 'Día' }, { value: 'semana', label: 'Semana' }, { value: 'mes', label: 'Mes' }], ui.pMode)}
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
  const search = root.querySelector('[data-search]');
  if (search) {
    const refresh = () => { const box = root.querySelector('.plist'); box.innerHTML = listGroups(); bindTaskRows(box); };
    search.oninput = () => { ui.pSearch = search.value; refresh(); };
    root.querySelector('[data-fsubj]').onchange = (e) => { ui.pSubj = e.target.value; refresh(); };
    root.querySelector('[data-ftype]').onchange = (e) => { ui.pType = e.target.value; refresh(); };
  }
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

