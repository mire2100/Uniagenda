// Consultas comunes sobre los datos (clases del día, pendientes, exámenes…).
import { state, getSubject, getType } from './store.js';
import { wdIndex, toMin, todayKey, parseD, daysBetween } from './utils.js';
import { partName } from './grades.js';

/** Clases de un día de la semana (0 = lunes) ordenadas por hora. */
export function classesOnWeekday(day) {
  const out = [];
  for (const s of state.subjects)
    for (const p of s.parts)
      for (const sl of p.slots || []) if (Number(sl.day) === day) out.push({ subject: s, part: p, slot: sl });
  return out.sort((a, b) => toMin(a.slot.start) - toMin(b.slot.start));
}
export const classesOn = (date) => classesOnWeekday(wdIndex(date));

export function tasksOn(key) {
  return state.tasks
    .filter((t) => t.date === key)
    .sort((a, b) => (a.time ? toMin(a.time) : -1) - (b.time ? toMin(b.time) : -1) || a.title.localeCompare(b.title));
}

export const overdueTasks = () => {
  const k = todayKey();
  return state.tasks.filter((t) => !t.done && t.date < k).sort((a, b) => a.date.localeCompare(b.date));
};

export function examLabel(e) {
  const s = getSubject(e.subjectId);
  const p = s?.parts.find((x) => x.id === e.partId);
  if (!s) return 'Examen';
  return s.parts.length > 1 && p ? `${s.emoji || ''} ${s.name} · ${partName(p)}` : `${s.emoji || ''} ${s.name}`;
}

export const upcomingExams = (days = 14) => {
  const k = todayKey();
  return state.exams
    .filter((e) => !e.done && e.date >= k && daysBetween(new Date(), parseD(e.date)) <= days)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
};

/** Semana de exámenes actual (si hoy cae dentro) y la próxima. */
export function examWeekStatus() {
  const k = todayKey();
  const weeks = [...state.examWeeks].sort((a, b) => a.start.localeCompare(b.start));
  const current = weeks.find((w) => w.start <= k && w.end >= k);
  const next = weeks.find((w) => w.start > k);
  return { current, next };
}

export const subjectLabel = (s) => `${s.emoji ? s.emoji + ' ' : ''}${s.name}`;

/** Opciones de select "Materia · Parte" */
export function partOptions(includeEmpty = false) {
  const opts = includeEmpty ? [{ value: '', label: '— Ninguna —' }] : [];
  for (const s of state.subjects)
    for (const p of s.parts)
      opts.push({ value: `${s.id}|${p.id}`, label: s.parts.length > 1 ? `${subjectLabel(s)} · ${partName(p)}` : subjectLabel(s) });
  return opts;
}

/** Cómo se ve un pendiente: con materia usa el emoji y color de la materia (igual que en la app de iPhone). */
export function taskLook(t) {
  const ty = getType(t.typeId);
  const sub = t.subjectId && !ty.personal ? getSubject(t.subjectId) : null;
  return { ty, sub, emoji: sub?.emoji || ty.emoji, color: sub?.color || ty.color };
}

export const REPEAT_OPTIONS = [
  { value: '', label: 'No se repite' },
  { value: 'daily', label: 'Todos los días' },
  { value: 'weekdays', label: 'Lunes a viernes' },
  { value: 'weekly', label: 'Cada semana' },
  { value: 'monthly', label: 'Cada mes' },
];
