// Materias y Notas (y acceso a Exámenes).
import { state, save, getSubject } from '../store.js';
import { ui, rerender } from '../router.js';
import { formSheet, toast, segmented, emptyState } from '../ui.js';
import { esc, uid, DAYS, DAYS_SHORT, firstGrapheme } from '../utils.js';
import { PART_LAYOUTS, partName, partWeight, setPartCount, newPart, partGrade, subjectGrade, activitiesAvg, partExam, fmtGrade, gradeClass, ACT_WEIGHT, EXAM_WEIGHT, subjectSummary } from '../grades.js';
import { celebrateGrade } from '../celebrate.js';
import { setGradeReward, rewardText } from '../rewards.js';
import { subjectLabel } from '../queries.js';
import * as examenes from './examenes.js';

const max = () => state.settings.scaleMax || 100;

function gradeToast(r, label = 'Nota guardada') {
  const t = rewardText(r);
  toast(t ? `${label} · ${t}` : label);
}

// ---------- Materias ----------
export function openSubjectForm(subject) {
  const isNew = !subject;
  const s = subject || { name: '', emoji: '📘', color: '#5B8DEF', parts: [] };
  formSheet({
    title: isNew ? 'Nueva materia' : 'Editar materia',
    fields: [
      { name: 'name', label: 'Nombre', value: s.name, required: true, placeholder: 'Ej. Anatomía' },
      { name: 'emoji', label: 'Emoji', type: 'emoji', value: s.emoji },
      { name: 'color', label: 'Color', type: 'color', value: s.color },
      { name: 'nparts', label: 'Partes de la materia', type: 'select', value: String(s.parts.length || 1), options: [
        { value: '1', label: '1 parte · General 100 %' },
        { value: '2', label: '2 partes · Teoría 80 % / Tutoría 20 %' },
        { value: '3', label: '3 partes · Teoría 45 % / Práctica 35 % / Tutoría 20 %' },
      ] },
    ],
    onSubmit(v) {
      const n = Number(v.nparts);
      v.emoji = firstGrapheme(v.emoji, '📘');
      if (isNew) {
        const ns = { id: uid(), name: v.name, emoji: v.emoji, color: v.color, parts: PART_LAYOUTS[n].map((l) => newPart(l.kind)) };
        state.subjects.push(ns);
        ui.subjectId = ns.id;
      } else {
        Object.assign(subject, { name: v.name, emoji: v.emoji, color: v.color });
        if (n !== subject.parts.length) {
          const removed = setPartCount(subject, n);
          if (removed.some((p) => p.activities.length || p.examScore != null) && !confirm('Se quitarán partes con notas. ¿Continuar?')) return false;
          removed.forEach(cleanupPart);
        }
      }
      save(); rerender();
    },
    onDelete: isNew ? null : () => {
      subject.parts.forEach(cleanupPart);
      state.subjects = state.subjects.filter((x) => x !== subject);
      state.tasks.forEach((t) => { if (t.subjectId === subject.id) t.subjectId = ''; });
      state.subjects.forEach((x) => x.parts.forEach((p) => { if (p.linkedSubjectId === subject.id) p.linkedSubjectId = ''; }));
      ui.subjectId = null;
      save(); rerender();
    },
  });
}

/** Al quitar una parte: descontar recompensas de sus notas y borrar sus exámenes. */
function cleanupPart(p) {
  p.activities.forEach((a) => setGradeReward('act:' + a.id, null));
  setGradeReward('pexam:' + p.id, null);
  state.exams.filter((e) => e.partId === p.id).forEach((e) => setGradeReward('exam:' + e.id, null));
  state.exams = state.exams.filter((e) => e.partId !== p.id);
}

export function openPartForm(subject, part) {
  const slots = (part.slots || []).map((x) => ({ ...x }));
  const others = state.subjects.filter((x) => x.id !== subject.id);
  const slotRow = (sl, i) => `<div class="slot-row" data-i="${i}">
      <select data-k="day">${DAYS.map((d, j) => `<option value="${j}" ${Number(sl.day) === j ? 'selected' : ''}>${DAYS_SHORT[j]}</option>`).join('')}</select>
      <input type="time" data-k="start" value="${sl.start}"><span>–</span><input type="time" data-k="end" value="${sl.end}">
      <button type="button" class="icon-btn danger" data-rm="${i}" aria-label="Quitar">✕</button></div>`;
  const slotsHtml = () => slots.map(slotRow).join('') || '<div class="muted small">Sin horario todavía</div>';
  formSheet({
    title: `${subject.name} · ${partName(part)}`,
    fields: [
      { name: 'teacher', label: 'Profesor/a', value: part.teacher, placeholder: 'Dr./Dra. …' },
      { name: 'room', label: 'Aula', value: part.room, placeholder: 'Ej. Aula 204' },
      { type: 'html', html: `<div class="field"><span>Horario</span><div class="slots">${slotsHtml()}</div><button type="button" class="btn secondary small" data-addslot>+ Agregar horario</button></div>` },
      { name: 'linkedSubjectId', label: 'Enlazar a otra materia (opcional)', type: 'select', value: part.linkedSubjectId || '', options: [{ value: '', label: '— No enlazar —' }, ...others.map((x) => ({ value: x.id, label: subjectLabel(x) }))] },
      { type: 'html', html: `<p class="muted small">Si la enlazas, la nota de esta parte será la nota final de esa materia (útil si la Tutoría o la Práctica se lleva como materia aparte).</p>` },
    ],
    onMount(form) {
      const box = form.querySelector('.slots');
      const sync = () => box.querySelectorAll('.slot-row').forEach((r) => {
        const sl = slots[+r.dataset.i];
        r.querySelectorAll('[data-k]').forEach((el) => (sl[el.dataset.k] = el.dataset.k === 'day' ? Number(el.value) : el.value));
      });
      const redraw = () => {
        box.innerHTML = slotsHtml();
        box.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { sync(); slots.splice(+b.dataset.rm, 1); redraw(); }));
      };
      redraw();
      form.querySelector('[data-addslot]').onclick = () => { sync(); const last = slots[slots.length - 1]; slots.push({ id: uid(), day: last ? (Number(last.day) + 1) % 6 : 0, start: last?.start || '08:00', end: last?.end || '10:00' }); redraw(); };
      box.addEventListener('input', sync);
      box.addEventListener('change', sync);
    },
    onSubmit(v) {
      part.teacher = v.teacher; part.room = v.room; part.linkedSubjectId = v.linkedSubjectId;
      part.slots = slots.filter((x) => x.start && x.end).map((x) => ({ id: x.id || uid(), day: Number(x.day), start: x.start, end: x.end }));
      save(); rerender();
    },
  });
}

function activityForm(part, act) {
  const isNew = !act;
  formSheet({
    title: isNew ? 'Nueva actividad' : 'Editar actividad',
    fields: [
      { name: 'name', label: 'Nombre', value: act?.name || '', required: true, placeholder: 'Ej. Caso clínico 1' },
      { name: 'score', label: `Nota (0–${max()}) · déjala vacía si aún no la tienes`, type: 'number', value: act?.score ?? '', min: 0, max: max(), step: 'any' },
    ],
    onSubmit(v) {
      if (v.score != null && (v.score < 0 || v.score > max())) { toast(`La nota debe estar entre 0 y ${max()}`); return false; }
      let a = act;
      if (isNew) { a = { id: uid(), name: v.name, score: v.score }; part.activities.push(a); }
      else Object.assign(a, v);
      const r = setGradeReward('act:' + a.id, a.score);
      save(); rerender(); celebrateGrade(r, a.score, a.name);
    },
    onDelete: isNew ? null : () => {
      const r = setGradeReward('act:' + act.id, null);
      part.activities = part.activities.filter((x) => x !== act);
      save(); rerender(); gradeToast(r, 'Actividad eliminada');
    },
  });
}

function examScoreForm(part) {
  formSheet({
    title: `Examen · ${partName(part)}`,
    fields: [{ name: 'score', label: `Nota del examen (0–${max()})`, type: 'number', value: part.examScore ?? '', min: 0, max: max(), step: 'any' }],
    submitText: 'Guardar nota',
    onSubmit(v) {
      if (v.score != null && (v.score < 0 || v.score > max())) { toast(`La nota debe estar entre 0 y ${max()}`); return false; }
      part.examScore = v.score;
      const r = setGradeReward('pexam:' + part.id, v.score);
      save(); rerender(); celebrateGrade(r, v.score, `Examen de ${partName(part)}`);
    },
    onDelete: part.examScore == null ? null : () => { part.examScore = null; const r = setGradeReward('pexam:' + part.id, null); save(); rerender(); gradeToast(r, 'Nota borrada'); },
    deleteText: 'Borrar nota',
  });
}

// ---------- Vistas ----------
function subjectsList() {
  if (!state.subjects.length)
    return emptyState('📚', 'Aún no tienes materias', 'Agrega tus materias para llevar tus notas y tu horario.', `<button class="btn primary" data-newsub>+ Agregar materia</button>`);
  const graded = state.subjects.map(subjectGrade).filter((g) => g != null);
  const avg = graded.length ? graded.reduce((a, b) => a + b, 0) / graded.length : null;
  return `
    <section class="card summary"><div><div class="muted small">Promedio general</div><div class="big-grade ${gradeClass(avg)}">${fmtGrade(avg)}</div></div>
      <div class="muted small right">Escala 0–${max()}<br>Aprobado con ${state.settings.passMark}</div></section>
    <section class="card">${state.subjects.map((s) => {
      const g = subjectGrade(s);
      return `<button class="list-row" data-sub="${s.id}"><span class="dot-emoji big" style="--c:${s.color}">${s.emoji || '📘'}</span>
        <span class="grow"><b>${esc(s.name)}</b><br><small class="muted">${s.parts.map((p) => `${partName(p)} ${partWeight(s, p)} %`).join(' · ')}</small></span>
        <span class="grade-badge ${gradeClass(g)}">${fmtGrade(g)}</span><span class="chev">›</span></button>`;
    }).join('')}</section>
    <button class="btn secondary block" data-newsub>+ Agregar materia</button>`;
}

function subjectDetail(s) {
  const g = subjectGrade(s);
  return `
    <button class="back" data-back>‹ Materias</button>
    <header class="subject-head" style="--c:${s.color}">
      <div class="subject-emoji">${s.emoji || '📘'}</div>
      <div class="grow"><h1>${esc(s.name)}</h1><div class="muted">${s.parts.length} parte${s.parts.length > 1 ? 's' : ''}</div></div>
      <div class="big-grade ${gradeClass(g)}">${fmtGrade(g)}</div>
    </header>
    <button class="btn plain small" data-editsub>✏️ Editar materia</button>
    ${summaryCard(s)}
    ${s.parts.map((p) => partCard(s, p)).join('')}
    <p class="muted small center">Cada parte = Actividades ${ACT_WEIGHT * 100} % (promedio) + Examen ${EXAM_WEIGHT * 100} %.<br>La nota se calcula con lo que ya está calificado.</p>`;
}

function summaryCard(s) {
  const sum = subjectSummary(s);
  const pass = state.settings.passMark;
  if (!sum.completed) return `<section class="card pad small muted">Agrega notas para ver cuánto necesitas para aprobar con ${fmtGrade(pass)}.</section>`;
  let msg;
  if (sum.needed == null) msg = sum.earned >= pass ? '🎉 ¡Aprobaste la materia!' : 'Ya está todo evaluado.';
  else if (sum.needed <= 0) msg = `🎉 Ya tienes asegurado el aprobado (${fmtGrade(pass)}).`;
  else if (sum.needed > max()) msg = `Necesitarías ${fmtGrade(sum.needed)} en lo que falta: más que la nota máxima.`;
  else msg = `Para aprobar con ${fmtGrade(pass)} necesitas un promedio de <b>${fmtGrade(sum.needed)}</b> en lo que falta.`;
  return `<section class="card pad"><div class="small muted">${Math.round(sum.completed * 100)} % de la nota ya evaluado</div>
    <div class="bar"><i style="width:${Math.round(sum.completed * 100)}%"></i></div>
    <div class="needed ${sum.needed != null && sum.needed > max() ? 'g-bad' : ''}">${msg}</div></section>`;
}

function partCard(s, p) {
  const pg = partGrade(p);
  const linked = p.linkedSubjectId ? getSubject(p.linkedSubjectId) : null;
  const head = `<div class="part-head"><div><b>${partName(p)}</b> <span class="muted">· ${partWeight(s, p)} %</span></div><span class="grade-badge ${gradeClass(pg)}">${fmtGrade(pg)}</span></div>
    <button class="part-info" data-editpart="${p.id}">
      <span>👩‍⚕️ ${esc(p.teacher || 'Profesor/a')}</span><span>📍 ${esc(p.room || 'Aula')}</span>
      <span>🕒 ${(p.slots || []).length ? p.slots.map((x) => `${DAYS_SHORT[x.day]} ${x.start}–${x.end}`).join(', ') : 'Sin horario'}</span><span class="chev">›</span></button>`;
  if (linked) {
    return `<section class="card part">${head}<div class="pad muted">🔗 Enlazada a <b>${esc(subjectLabel(linked))}</b>: usa su nota final.</div></section>`;
  }
  const aAvg = activitiesAvg(p);
  const ex = partExam(p);
  return `<section class="card part">${head}
    <div class="sub-head"><span>Actividades · ${ACT_WEIGHT * 100} %</span><span>Promedio: <b>${fmtGrade(aAvg)}</b></span></div>
    ${p.activities.map((a) => `<button class="list-row slim" data-act="${p.id}|${a.id}"><span class="grow">${esc(a.name)}</span><span class="grade-badge sm ${gradeClass(a.score)}">${fmtGrade(a.score)}</span></button>`).join('')}
    <button class="link pad-s" data-addact="${p.id}">+ Agregar actividad</button>
    <div class="sub-head"><span>Examen · ${EXAM_WEIGHT * 100} %</span></div>
    ${ex.fromExams
      ? `<div class="list-row slim"><span class="grow">Desde Exámenes (${ex.fromExams})</span><span class="grade-badge sm ${gradeClass(ex.value)}">${fmtGrade(ex.value)}</span></div>`
      : `<button class="list-row slim" data-exam="${p.id}"><span class="grow">Nota del examen</span><span class="grade-badge sm ${gradeClass(ex.value)}">${fmtGrade(ex.value)}</span></button>`}
  </section>`;
}

export function render(root) {
  const s = ui.subjectId ? getSubject(ui.subjectId) : null;
  if (ui.notasSeg === 'materias' && s) {
    root.innerHTML = subjectDetail(s);
  } else {
    root.innerHTML = `<header class="large-title"><h1>${ui.notasSeg === 'examenes' ? 'Exámenes' : 'Notas'}</h1></header>
      ${segmented('notas', [{ value: 'materias', label: 'Materias y notas' }, { value: 'examenes', label: 'Exámenes' }], ui.notasSeg)}
      <div class="nview">${ui.notasSeg === 'examenes' ? examenes.html() : subjectsList()}</div>`;
    root.querySelectorAll('[data-seg=notas] button').forEach((b) => (b.onclick = () => { ui.notasSeg = b.dataset.v; ui.subjectId = null; rerender(); }));
    if (ui.notasSeg === 'examenes') { examenes.bind(root); return; }
  }
  root.querySelectorAll('[data-newsub]').forEach((b) => (b.onclick = () => openSubjectForm(null)));
  root.querySelectorAll('[data-sub]').forEach((b) => (b.onclick = () => { ui.subjectId = b.dataset.sub; rerender(); window.scrollTo(0, 0); }));
  if (!s) return;
  root.querySelector('[data-back]').onclick = () => { ui.subjectId = null; rerender(); };
  root.querySelector('[data-editsub]').onclick = () => openSubjectForm(s);
  const part = (id) => s.parts.find((p) => p.id === id);
  root.querySelectorAll('[data-editpart]').forEach((b) => (b.onclick = () => openPartForm(s, part(b.dataset.editpart))));
  root.querySelectorAll('[data-addact]').forEach((b) => (b.onclick = () => activityForm(part(b.dataset.addact), null)));
  root.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => { const [pid, aid] = b.dataset.act.split('|'); const p = part(pid); activityForm(p, p.activities.find((a) => a.id === aid)); }));
  root.querySelectorAll('[data-exam]').forEach((b) => (b.onclick = () => examScoreForm(part(b.dataset.exam))));
}

