// Cronómetro de estudio. Funciona con marcas de tiempo, así sigue contando
// aunque cierres la app: al volver, se procesa lo que haya terminado.
import { state, save } from './store.js';
import { addStudyMinutes } from './rewards.js';
import { choiceSheet, toast } from './ui.js';
import { notify } from './notify.js';
import { rerender } from './router.js';

export const METHODS = {
  // Igual que en la app de iPhone.
  pomodoro: { emoji: '🍅', name: 'Pomodoro', desc: '25 / 5 · largo 15 cada 4', work: 25, brk: 5, long: 15, every: 4,
    summary: '25 min de estudio y 5 de descanso. Cada 4 rondas, descanso largo de 15.' },
  m5217: { emoji: '⏱️', name: '52 / 17', desc: '52 de enfoque, 17 de descanso', work: 52, brk: 17,
    summary: '52 min de concentración y 17 de descanso: el ritmo de las personas más productivas.' },
  ultradiano: { emoji: '🌊', name: 'Ultradiano', desc: '90 / 20', work: 90, brk: 20,
    summary: '90 min de trabajo profundo y 20 de descanso, siguiendo el ritmo natural del cuerpo.' },
  bloques: { emoji: '📦', name: 'Bloques', desc: '45 / 10 · largo 20 cada 3', work: 45, brk: 10, long: 20, every: 3,
    summary: 'Bloques de 45 min con 10 de descanso. Ideal para repasar temas largos.' },
  sprint: { emoji: '⚡️', name: 'Sprint', desc: '15 / 3 · largo 10 cada 4', work: 15, brk: 3, long: 10, every: 4,
    summary: 'Rondas cortas de 15 min con 3 de descanso para arrancar cuando cuesta concentrarse.' },
  custom: { emoji: '🎛️', name: 'Personalizado', desc: 'Tú eliges', custom: true, summary: 'Tú eliges los minutos de estudio y de descanso.' },
};

export function methodConfig(id = state.study.method) {
  const m = METHODS[id] || METHODS.pomodoro;
  if (m.custom) {
    const c = state.study.custom;
    return { ...m, work: c.work, brk: c.brk, long: c.long, every: c.every };
  }
  return m;
}

export const timer = () => state.study.timer;

function phaseMinutes(phase, cfg) {
  if (phase === 'work') return cfg.work;
  if (phase === 'long') return cfg.long || cfg.brk;
  return cfg.brk;
}

export function startPhase(phase) {
  const cfg = methodConfig();
  const ms = phaseMinutes(phase, cfg) * 60000;
  const prev = state.study.timer;
  state.study.timer = {
    method: state.study.method, phase, running: true,
    totalMs: ms, endsAt: Date.now() + ms, remainingMs: ms,
    cycle: prev ? prev.cycle : 0, credited: 0,
  };
  save();
  rerender();
}

export function remainingMs(t = timer()) {
  if (!t) return 0;
  return t.running ? Math.max(0, t.endsAt - Date.now()) : t.remainingMs;
}

export function pause() {
  const t = timer(); if (!t || !t.running) return;
  t.remainingMs = remainingMs(t); t.running = false; save(); rerender();
}
export function resume() {
  const t = timer(); if (!t || t.running) return;
  t.endsAt = Date.now() + t.remainingMs; t.running = true; save(); rerender();
}

function credit(t, minutes) {
  const r = addStudyMinutes(minutes);
  let msg = `+${minutes} min de estudio`;
  if (r.coins) msg += ` · +${r.coins} 🪙`;
  if (r.diamonds) msg += ` · +${r.diamonds} 💎`;
  if (r.evolved) msg += ` · ¡Tu mascota evolucionó! 🎉`;
  return msg;
}

/** Terminar antes de tiempo: se acreditan los minutos completos ya estudiados. */
export function stop() {
  const t = timer(); if (!t) return;
  let msg = '';
  if (t.phase === 'work') {
    const done = Math.floor((t.totalMs - remainingMs(t)) / 60000);
    if (done > 0) msg = credit(t, done);
  }
  state.study.timer = null;
  save(); rerender();
  if (msg) toast(msg, 4000);
}

let prompting = false;

async function askAfterWork(t, msg = '') {
  const cfg = methodConfig(t.method);
  const isLong = cfg.long && cfg.every && t.cycle % cfg.every === 0;
  const brkMin = isLong ? cfg.long : cfg.brk;
  prompting = true;
  const ans = await choiceSheet({
    title: '¡Sesión terminada! 🎉',
    message: `${msg ? msg + '<br><br>' : ''}<b>¿Tomar descanso u otra sesión?</b>`,
    buttons: [
      { label: `☕ Descanso${isLong ? ' largo' : ''} (${brkMin} min)`, value: isLong ? 'long' : 'short', style: 'primary' },
      { label: '📚 Otra sesión', value: 'work' },
      { label: 'Terminar por ahora', value: 'end', style: 'plain' },
    ],
  });
  prompting = false;
  next(ans || 'end');
}

async function askAfterBreak() {
  prompting = true;
  const ans = await choiceSheet({
    title: 'Descanso terminado ⏰',
    message: '¿Empezamos otra sesión de estudio?',
    buttons: [
      { label: '📚 Otra sesión', value: 'work', style: 'primary' },
      { label: 'Terminar por ahora', value: 'end', style: 'plain' },
    ],
  });
  prompting = false;
  next(ans || 'end');
}

function next(ans) {
  if (ans === 'short' || ans === 'long' || ans === 'work') startPhase(ans);
  else { state.study.timer = null; save(); rerender(); }
}

function onPhaseEnd(t) {
  t.running = false; t.remainingMs = 0;
  if (t.phase === 'work') {
    t.cycle = (t.cycle || 0) + 1;
    t.phase = 'await-break'; // se marca antes de acreditar para no pagar dos veces
    const msg = credit(t, Math.round(t.totalMs / 60000));
    save(); rerender();
    notify('¡Sesión terminada! 🎉', `${msg}. ¿Tomar descanso u otra sesión?`, 'uniagenda-timer');
    askAfterWork(t, msg);
  } else {
    t.phase = 'await-work';
    save(); rerender();
    notify('Descanso terminado ⏰', '¿Empezamos otra sesión?', 'uniagenda-timer');
    askAfterBreak();
  }
}

/** Se llama cada segundo desde app.js */
export function timerTick() {
  const t = timer();
  if (!t || prompting) return;
  if (t.running && Date.now() >= t.endsAt) onPhaseEnd(t);
  // Si la app se cerró mientras esperaba la respuesta, se vuelve a preguntar (sin pagar de nuevo).
  else if (t.phase === 'await-break') askAfterWork(t);
  else if (t.phase === 'await-work') askAfterBreak();
}

export const fmtClock = (ms) => {
  const s = Math.ceil(ms / 1000);
  const m = Math.floor(s / 60), r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

export const PHASE_LABEL = { work: 'Enfoque', short: 'Descanso', long: 'Descanso largo', 'await-break': 'Sesión terminada', 'await-work': 'Descanso terminado' };
