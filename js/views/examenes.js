// Exámenes: semanas de parciales/finales (con color) y cada examen con su lugar.
// Al marcar un examen como hecho se pide la nota y se lleva a Notas.
import { state, save } from '../store.js';
import { rerender } from '../router.js';
import { formSheet, toast, emptyState } from '../ui.js';
import { esc, uid, parseD, fmtDateLong, cap, MONTHS, todayKey, daysBetween, alpha } from '../utils.js';
import { examLabel, partOptions } from '../queries.js';
import { fmtGrade, gradeClass } from '../grades.js';
import { setGradeReward, rewardText } from '../rewards.js';
import { celebrateGrade } from '../celebrate.js';

const max = () => state.settings.scaleMax || 100;
const range = (a, b) => { const x = parseD(a), y = parseD(b); return `${x.getDate()} ${MONTHS[x.getMonth()].slice(0, 3)} – ${y.getDate()} ${MONTHS[y.getMonth()].slice(0, 3)} ${y.getFullYear()}`; };

function weekForm(w) {
  const isNew = !w;
  formSheet({
    title: isNew ? 'Nueva semana de exámenes' : 'Editar semana',
    fields: [
      { name: 'kind', label: 'Tipo', type: 'select', value: w?.kind || 'partial', options: [{ value: 'partial', label: '📝 Parciales' }, { value: 'final', label: '🏁 Finales' }] },
      { name: 'name', label: 'Nombre', value: w?.name || '', required: true, placeholder: 'Ej. Primeros parciales' },
      { name: 'start', label: 'Desde', type: 'date', value: w?.start || todayKey(), required: true },
      { name: 'end', label: 'Hasta', type: 'date', value: w?.end || todayKey(), required: true },
      { name: 'color', label: 'Color', type: 'color', value: w?.color || '#FF6B6B' },
    ],
    onSubmit(v) {
      if (v.end < v.start) [v.start, v.end] = [v.end, v.start];
      if (isNew) state.examWeeks.push({ id: uid(), ...v }); else Object.assign(w, v);
      save(); rerender();
    },
    onDelete: isNew ? null : () => { state.examWeeks = state.examWeeks.filter((x) => x !== w); save(); rerender(); },
  });
}

function examForm(e, defaultDate) {
  const isNew = !e;
  const opts = partOptions();
  if (!opts.length) { toast('Primero agrega una materia en “Materias y notas”'); return; }
  formSheet({
    title: isNew ? 'Nuevo examen' : 'Editar examen',
    fields: [
      { name: 'sp', label: 'Materia', type: 'select', value: e ? `${e.subjectId}|${e.partId}` : opts[0].value, options: opts },
      { name: 'date', label: 'Fecha', type: 'date', value: e?.date || defaultDate || todayKey(), required: true },
      { name: 'time', label: 'Hora', type: 'time', value: e?.time || '' },
      { name: 'place', label: 'Lugar del examen', value: e?.place || '', placeholder: 'Ej. Auditorio B' },
      ...(e?.done ? [{ name: 'grade', label: `Nota (0–${max()})`, type: 'number', value: e.grade ?? '', step: 'any', min: 0, max: max() }] : []),
    ],
    onSubmit(v) {
      const [subjectId, partId] = v.sp.split('|');
      const data = { subjectId, partId, date: v.date, time: v.time, place: v.place };
      if (isNew) state.exams.push({ id: uid(), done: false, grade: null, ...data });
      else {
        Object.assign(e, data);
        if (e.done && 'grade' in v) {
          e.grade = v.grade;
          const r = setGradeReward('exam:' + e.id, v.grade);
          const t = rewardText(r); if (t) toast(`Nota actualizada · ${t}`);
        }
      }
      save(); rerender();
    },
    onDelete: isNew ? null : () => {
      const r = setGradeReward('exam:' + e.id, null);
      state.exams = state.exams.filter((x) => x !== e);
      save(); rerender();
      const t = rewardText(r); if (t) toast(`Examen eliminado · ${t}`);
    },
  });
}

function markDone(e) {
  if (e.done) {
    if (!confirm('¿Desmarcar este examen? Se quitará su nota.')) return;
    e.done = false; e.grade = null;
    const r = setGradeReward('exam:' + e.id, null);
    save(); rerender();
    const t = rewardText(r); if (t) toast(t);
    return;
  }
  formSheet({
    title: '¡Examen hecho! 🎉',
    fields: [
      { type: 'html', html: `<p class="sheet-msg">${esc(examLabel(e))}<br>¿Qué nota sacaste? Se guardará en <b>Notas</b>.</p>` },
      { name: 'grade', label: `Nota (0–${max()}) · puedes dejarla vacía y ponerla después`, type: 'number', value: '', step: 'any', min: 0, max: max() },
    ],
    submitText: 'Guardar',
    onSubmit(v) {
      if (v.grade != null && (v.grade < 0 || v.grade > max())) { toast(`La nota debe estar entre 0 y ${max()}`); return false; }
      e.done = true; e.grade = v.grade;
      const r = setGradeReward('exam:' + e.id, v.grade);
      save(); rerender();
      celebrateGrade(r, v.grade, examLabel(e), 'Examen marcado como hecho ✅');
    },
  });
}

function examRow(e) {
  const k = todayKey();
  const d = daysBetween(new Date(), parseD(e.date));
  const badge = e.done
    ? `<span class="grade-badge ${gradeClass(e.grade)}">${fmtGrade(e.grade)}</span>`
    : e.date >= k ? `<span class="badge">${d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : `en ${d} d`}</span>` : '<span class="badge warn">Pasó</span>';
  return `<div class="task-row ${e.done ? 'done' : ''}">
    <button class="check ${e.done ? 'on' : ''}" data-done="${e.id}" style="--c:#34C759" aria-label="Marcar examen como hecho"></button>
    <button class="grow task-main" data-exam="${e.id}"><div class="task-title">${esc(examLabel(e))}</div>
      <div class="task-meta">${cap(fmtDateLong(parseD(e.date)))}${e.time ? ' · ' + e.time : ''}${e.place ? ' · 📍 ' + esc(e.place) : ''}</div></button>${badge}</div>`;
}

export function html() {
  const weeks = [...state.examWeeks].sort((a, b) => a.start.localeCompare(b.start));
  const exams = [...state.exams].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const used = new Set();
  const k = todayKey();
  const blocks = weeks.map((w) => {
    const list = exams.filter((e) => e.date >= w.start && e.date <= w.end);
    list.forEach((e) => used.add(e.id));
    const status = w.end < k ? 'Terminó' : w.start <= k ? 'En curso' : `Faltan ${daysBetween(new Date(), parseD(w.start))} días`;
    return `<section class="card exam-week" style="--c:${w.color};--soft:${alpha(w.color, 0.14)}">
      <button class="exam-week-head" data-week="${w.id}"><div><b>${w.kind === 'final' ? '🏁' : '📝'} ${esc(w.name)}</b><div class="small">${range(w.start, w.end)}</div></div><span class="pill-mini">${status}</span></button>
      ${list.map(examRow).join('') || '<div class="muted small pad-s">Sin exámenes en estas fechas</div>'}
      <button class="link pad-s" data-addexam="${w.start}">+ Agregar examen</button></section>`;
  });
  const rest = exams.filter((e) => !used.has(e.id));
  return `
    ${!weeks.length && !exams.length ? emptyState('🧪', 'Sin exámenes todavía', 'Crea tus semanas de parciales y finales, y agrega cada examen con su lugar.') : ''}
    ${blocks.join('')}
    ${rest.length ? `<h2 class="section-title">Otros exámenes</h2><section class="card">${rest.map(examRow).join('')}</section>` : ''}
    <div class="btn-row"><button class="btn secondary" data-newweek>+ Semana de exámenes</button><button class="btn primary" data-addexam="">+ Examen</button></div>`;
}

export function bind(root) {
  root.querySelectorAll('[data-newweek]').forEach((b) => (b.onclick = () => weekForm(null)));
  root.querySelectorAll('[data-week]').forEach((b) => (b.onclick = () => weekForm(state.examWeeks.find((w) => w.id === b.dataset.week))));
  root.querySelectorAll('[data-addexam]').forEach((b) => (b.onclick = () => examForm(null, b.dataset.addexam && b.dataset.addexam >= todayKey() ? b.dataset.addexam : todayKey())));
  root.querySelectorAll('[data-exam]').forEach((b) => (b.onclick = () => examForm(state.exams.find((e) => e.id === b.dataset.exam))));
  root.querySelectorAll('[data-done]').forEach((b) => (b.onclick = () => markDone(state.exams.find((e) => e.id === b.dataset.done))));
}
