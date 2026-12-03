// Horario: cuadrícula semanal compacta, selector de día y temas de clase por fecha.
import { state, save } from '../store.js';
import { ui, rerender } from '../router.js';
import { formSheet, toast, emptyState } from '../ui.js';
import { esc, uid, DAYS, DAYS_LETTER, DAYS_SHORT, dkey, addDays, mondayOf, wdIndex, toMin, todayKey, parseD, MONTHS, textOn } from '../utils.js';
import { classesOnWeekday, partOptions, subjectLabel } from '../queries.js';
import { partName } from '../grades.js';
import { openSubjectForm, openPartForm } from './notas.js';
import { findPart } from '../store.js';

const PX_PER_HOUR = 34;

function addClassForm(day) {
  const opts = partOptions();
  if (!opts.length) { toast('Primero crea una materia'); openSubjectForm(null); return; }
  formSheet({
    title: 'Agregar clase al horario',
    fields: [
      { name: 'sp', label: 'Materia', type: 'select', value: opts[0].value, options: opts },
      { name: 'day', label: 'Día', type: 'select', value: String(day ?? 0), options: DAYS.map((d, i) => ({ value: String(i), label: d })) },
      { name: 'start', label: 'Inicio', type: 'time', value: '08:00', required: true },
      { name: 'end', label: 'Fin', type: 'time', value: '10:00', required: true },
    ],
    onSubmit(v) {
      if (toMin(v.end) <= toMin(v.start)) { toast('La hora de fin debe ser después del inicio'); return false; }
      const [, pid] = v.sp.split('|');
      const found = findPart(pid);
      found.part.slots = found.part.slots || [];
      found.part.slots.push({ id: uid(), day: Number(v.day), start: v.start, end: v.end });
      save(); rerender();
    },
  });
}

function topicForm(c, dateKey) {
  const key = `${c.part.id}|${dateKey}`;
  formSheet({
    title: `${subjectLabel(c.subject)}`,
    fields: [
      { type: 'html', html: `<p class="sheet-msg">${c.slot.start}–${c.slot.end} · ${DAYS[wdIndex(parseD(dateKey))]} ${parseD(dateKey).getDate()} de ${MONTHS[parseD(dateKey).getMonth()]}${c.part.room ? ' · ' + esc(c.part.room) : ''}</p>` },
      { name: 'topic', label: 'Tema de la clase', type: 'textarea', value: state.topics[key] || '', placeholder: 'Ej. Sistema de conducción cardíaco' },
    ],
    footer: `<button type="button" class="btn plain block" data-editpart>⚙️ Profesor, aula y horario de esta materia</button>`,
    onMount(form, close) { form.querySelector('[data-editpart]').onclick = () => { close(); openPartForm(c.subject, c.part); }; },
    onSubmit(v) {
      if (v.topic) state.topics[key] = v.topic; else delete state.topics[key];
      save(); rerender();
    },
  });
}

function grid(monday) {
  const all = [0, 1, 2, 3, 4, 5, 6].map((d) => classesOnWeekday(d));
  const days = all[6].length ? 7 : all[5].length ? 6 : 5;
  const flat = all.flat();
  let minH = 7, maxH = 18;
  if (flat.length) {
    minH = Math.floor(Math.min(...flat.map((c) => toMin(c.slot.start))) / 60);
    maxH = Math.ceil(Math.max(...flat.map((c) => toMin(c.slot.end))) / 60);
  }
  const hours = Array.from({ length: maxH - minH }, (_, i) => minH + i);
  const height = (maxH - minH) * PX_PER_HOUR;
  const today = todayKey();
  const label = state.profile.scheduleLabel;
  const nowM = new Date().getHours() * 60 + new Date().getMinutes();
  return `<div class="grid-wrap"><div class="sgrid" style="--days:${days}">
    <div class="sg-corner"></div>
    ${Array.from({ length: days }, (_, d) => {
      const k = dkey(addDays(monday, d));
      return `<button class="sg-dayhead ${k === today ? 'today' : ''} ${ui.hDay === d ? 'on' : ''}" data-hday="${d}">${DAYS_LETTER[d]}<small>${addDays(monday, d).getDate()}</small></button>`;
    }).join('')}
    <div class="sg-hours" style="height:${height}px">${hours.map((h) => `<span style="top:${(h - minH) * PX_PER_HOUR}px">${h}</span>`).join('')}</div>
    ${Array.from({ length: days }, (_, d) => {
      const k = dkey(addDays(monday, d));
      return `<div class="sg-col ${k === today ? 'today' : ''}" style="height:${height}px">
        ${hours.map((h) => `<i style="top:${(h - minH) * PX_PER_HOUR}px"></i>`).join('')}
        ${k === today && nowM >= minH * 60 && nowM <= maxH * 60 ? `<b class="now-line" style="top:${(nowM / 60 - minH) * PX_PER_HOUR}px"></b>` : ''}
        ${all[d].map((c) => {
          const top = (toMin(c.slot.start) / 60 - minH) * PX_PER_HOUR;
          const h = ((toMin(c.slot.end) - toMin(c.slot.start)) / 60) * PX_PER_HOUR;
          const col = c.subject.color || '#8E8E93';
          const txt = label === 'nombre' || !c.subject.emoji ? esc(c.subject.name.slice(0, 10)) : c.subject.emoji;
          const hasTopic = state.topics[`${c.part.id}|${k}`];
          return `<button class="sg-block ${label === 'nombre' || !c.subject.emoji ? 'txt' : ''}" style="top:${top}px;height:${h - 2}px;--c:${col};--on:${textOn(col)}" data-cls="${c.part.id}|${c.slot.id}|${k}" title="${esc(c.subject.name)}">${txt}${hasTopic ? '<em>•</em>' : ''}</button>`;
        }).join('')}</div>`;
    }).join('')}
  </div></div>`;
}

function dayList(monday) {
  const d = ui.hDay;
  const date = addDays(monday, d);
  const k = dkey(date);
  const list = classesOnWeekday(d);
  return `<h2 class="section-title">${DAYS[d]} ${date.getDate()} de ${MONTHS[date.getMonth()]}${k === todayKey() ? ' · Hoy' : ''}</h2>
  <section class="card">${list.length ? list.map((c) => {
    const topic = state.topics[`${c.part.id}|${k}`];
    return `<button class="class-row" style="--c:${c.subject.color || '#8E8E93'}" data-cls="${c.part.id}|${c.slot.id}|${k}">
      <div class="class-time">${c.slot.start}<br><small>${c.slot.end}</small></div><div class="class-bar"></div>
      <div class="grow"><div class="task-title">${esc(subjectLabel(c.subject))}${c.subject.parts.length > 1 ? ` · ${partName(c.part)}` : ''}</div>
      <div class="task-meta">${[c.part.room && '📍 ' + c.part.room, c.part.teacher && '👩‍⚕️ ' + c.part.teacher].filter(Boolean).map(esc).join(' · ')}</div>
      <div class="topic ${topic ? '' : 'empty'}">${topic ? '📌 ' + esc(topic) : '+ Anotar tema de la clase'}</div></div></button>`;
  }).join('') : `<div class="muted pad">Sin clases este día</div>`}</section>`;
}

export function render(root) {
  const monday = addDays(mondayOf(new Date()), ui.hWeekOffset * 7);
  const hasClasses = state.subjects.some((s) => s.parts.some((p) => (p.slots || []).length));
  if (ui.hDay == null) ui.hDay = wdIndex(new Date()) > 5 && !classesOnWeekday(6).length ? 0 : wdIndex(new Date());
  const end = addDays(monday, 6);
  root.innerHTML = `
    <header class="large-title"><h1>Horario</h1><button class="icon-btn" data-add aria-label="Agregar clase">＋</button></header>
    ${hasClasses ? `
      <div class="nav-row"><button class="icon-btn" data-wk="-1">‹</button><b>${monday.getDate()} ${MONTHS[monday.getMonth()].slice(0, 3)} – ${end.getDate()} ${MONTHS[end.getMonth()].slice(0, 3)}</b><button class="icon-btn" data-wk="1">›</button></div>
      ${grid(monday)}
      <div class="day-picker">${DAYS_SHORT.map((d, i) => `<button class="${ui.hDay === i ? 'on' : ''}" data-hday="${i}">${d}</button>`).join('')}</div>
      ${dayList(monday)}
      <div class="toggle-line muted small">Mostrar en la cuadrícula:
        <button class="chip ${state.profile.scheduleLabel === 'emoji' ? 'on' : ''}" data-lbl="emoji">Emoji</button>
        <button class="chip ${state.profile.scheduleLabel === 'nombre' ? 'on' : ''}" data-lbl="nombre">Nombre</button></div>`
      : emptyState('🗓️', 'Tu horario está vacío', 'Agrega una clase indicando materia, día y hora.', `<button class="btn primary" data-add>+ Agregar clase</button>`)}`;

  root.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => addClassForm(ui.hDay)));
  root.querySelectorAll('[data-hday]').forEach((b) => (b.onclick = () => { ui.hDay = +b.dataset.hday; rerender(); }));
  root.querySelectorAll('[data-wk]').forEach((b) => (b.onclick = () => { ui.hWeekOffset += +b.dataset.wk; rerender(); }));
  root.querySelectorAll('[data-lbl]').forEach((b) => (b.onclick = () => { state.profile.scheduleLabel = b.dataset.lbl; save(); rerender(); }));
  root.querySelectorAll('[data-cls]').forEach((b) => (b.onclick = () => {
    const [pid, sid, k] = b.dataset.cls.split('|');
    const f = findPart(pid);
    const slot = f.part.slots.find((x) => x.id === sid);
    topicForm({ subject: f.subject, part: f.part, slot }, k);
  }));
}
