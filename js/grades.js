// Cálculo de notas.
// Cada materia tiene 1, 2 o 3 partes:
//   1 parte  → General 100 %
//   2 partes → Teoría 80 % / Tutoría 20 %
//   3 partes → Teoría 45 % / Práctica 35 % / Tutoría 20 %
// Cada parte = Actividades 60 % (promedio) + Examen 40 %.
import { state, getSubject } from './store.js';
import { uid } from './utils.js';

export const PART_LAYOUTS = {
  1: [{ kind: 'general', weight: 100 }],
  2: [{ kind: 'teoria', weight: 80 }, { kind: 'tutoria', weight: 20 }],
  3: [{ kind: 'teoria', weight: 45 }, { kind: 'practica', weight: 35 }, { kind: 'tutoria', weight: 20 }],
};
export const PART_NAMES = { general: 'General', teoria: 'Teoría', tutoria: 'Tutoría', practica: 'Práctica' };
export const ACT_WEIGHT = 0.6;
export const EXAM_WEIGHT = 0.4;

export const partWeight = (subject, part) => {
  const layout = PART_LAYOUTS[subject.parts.length] || PART_LAYOUTS[1];
  return (layout.find((l) => l.kind === part.kind) || layout[0]).weight;
};
export const partName = (part) => PART_NAMES[part.kind] || 'Parte';

export function newPart(kind) {
  return { id: uid(), kind, teacher: '', room: '', linkedSubjectId: '', slots: [], activities: [], examScore: null };
}

/** Cambia el número de partes conservando los datos de las partes que sigan existiendo. */
export function setPartCount(subject, n) {
  const layout = PART_LAYOUTS[n];
  const old = subject.parts;
  const removed = [];
  const next = layout.map((l, i) => {
    let p = old.find((x) => x.kind === l.kind);
    if (!p && l.kind === 'teoria') p = old.find((x) => x.kind === 'general');
    if (!p && l.kind === 'general') p = old.find((x) => x.kind === 'teoria');
    if (p) { p = { ...p, kind: l.kind }; return p; }
    return newPart(l.kind);
  });
  for (const p of old) if (!next.find((x) => x.id === p.id)) removed.push(p);
  subject.parts = next;
  return removed;
}

const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

/** Nota del examen de una parte: promedio de los exámenes calificados en "Exámenes"; si no hay, la nota manual. */
export function partExam(part) {
  const graded = state.exams.filter((e) => e.partId === part.id && e.done && e.grade != null).map((e) => e.grade);
  if (graded.length) return { value: avg(graded), fromExams: graded.length };
  return { value: part.examScore ?? null, fromExams: 0 };
}

export function activitiesAvg(part) {
  return avg(part.activities.filter((a) => a.score != null && !isNaN(a.score)).map((a) => a.score));
}

/** Nota de una parte (proyectada con lo que haya calificado hasta ahora). */
export function partGrade(part, seen = new Set()) {
  if (part.linkedSubjectId) {
    const s = getSubject(part.linkedSubjectId);
    if (s && !seen.has(s.id)) return subjectGrade(s, new Set([...seen, s.id]));
    return null;
  }
  const a = activitiesAvg(part);
  const e = partExam(part).value;
  if (a == null && e == null) return null;
  if (a == null) return e;
  if (e == null) return a;
  return a * ACT_WEIGHT + e * EXAM_WEIGHT;
}

export function subjectGrade(subject, seen = new Set([subject.id])) {
  let sum = 0, w = 0;
  for (const p of subject.parts) {
    const g = partGrade(p, seen);
    if (g == null) continue;
    const pw = partWeight(subject, p);
    sum += g * pw; w += pw;
  }
  return w ? sum / w : null;
}

export const passed = (g) => g != null && g >= state.settings.passMark;
export const fmtGrade = (g) => (g == null ? '—' : (Math.round(g * 10) / 10).toString().replace('.', ','));
export function gradeClass(g) {
  if (g == null) return 'g-none';
  return passed(g) ? 'g-ok' : 'g-bad';
}

/**
 * Resumen como en la app de iPhone: cuánto de la nota ya está evaluado
 * y qué promedio necesitas en lo que falta para aprobar.
 */
export function subjectSummary(subject) {
  let earned = 0, completed = 0;
  for (const p of subject.parts) {
    const w = partWeight(subject, p) / 100;
    if (p.linkedSubjectId) {
      const g = partGrade(p);
      if (g != null) { earned += w * g; completed += w; }
      continue;
    }
    const a = activitiesAvg(p);
    const e = partExam(p).value;
    if (a != null) { earned += w * ACT_WEIGHT * a; completed += w * ACT_WEIGHT; }
    if (e != null) { earned += w * EXAM_WEIGHT * e; completed += w * EXAM_WEIGHT; }
  }
  const pass = state.settings.passMark;
  const left = 1 - completed;
  const needed = left > 0.0001 ? (pass - earned) / left : null;
  return { completed, earned, needed, current: completed ? earned / completed : null };
}
