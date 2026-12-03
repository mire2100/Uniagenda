// Reglas de la mascota (tipo Tamagotchi).
// - Huevo: nace tras 2 h de estudio y se rompe con 3 toques.
// - Evolución semanal (lunes a domingo): Joven = 5 h en la semana, Evolucionado = 10 h.
//   Si una semana no junta las horas de su etapa, baja una etapa (nunca vuelve a huevo).
// - Barras que bajan muy lento y nunca bajan de 30 % (nunca enferma ni muere).
import { state } from '../store.js';
import { dkey, mondayOf, addDays, parseD, clamp } from '../utils.js';
import { pickRandomSpecies } from './species.js';

export const HATCH_MIN = 120;
export const STAGE_HOURS = { 2: 5, 3: 10 };
export const STAT_FLOOR = 30;
const DECAY_PER_HOUR = { happy: 0.45, energy: 0.5, hygiene: 0.35, rest: 0.4 };

export function weekMinutes(mondayKey) {
  const start = parseD(mondayKey);
  let total = 0;
  for (let i = 0; i < 7; i++) total += state.study.log[dkey(addDays(start, i))] || 0;
  return total;
}
export const currentWeekMinutes = () => weekMinutes(dkey(mondayOf(new Date())));

function decay(now) {
  const p = state.pet;
  const hours = (now - (p.lastDecay || now)) / 3.6e6;
  if (hours < 0.05) return;
  if (p.hatched) for (const k of Object.keys(DECAY_PER_HOUR)) p.stats[k] = Math.max(STAT_FLOOR, p.stats[k] - DECAY_PER_HOUR[k] * hours);
  p.lastDecay = now;
}

function evaluateWeeks() {
  const p = state.pet;
  const current = dkey(mondayOf(new Date()));
  let msgs = [];
  let guard = 0;
  while (p.weekStart < current && guard++ < 520) {
    if (p.hatched && p.stage >= 2) {
      const req = STAGE_HOURS[p.stage] * 60;
      if (weekMinutes(p.weekStart) < req) { p.stage -= 1; msgs.push('down'); }
    }
    p.weekStart = dkey(addDays(parseD(p.weekStart), 7));
  }
  return msgs;
}

/** Revisa si la mascota sube de etapa con las horas de esta semana. Devuelve la nueva etapa si cambió. */
export function checkEvolve() {
  const p = state.pet;
  if (!p.hatched) return null;
  const h = currentWeekMinutes() / 60;
  const before = p.stage;
  if (h >= STAGE_HOURS[3]) p.stage = 3;
  else if (h >= STAGE_HOURS[2] && p.stage < 2) p.stage = 2;
  return p.stage !== before ? p.stage : null;
}

/** Se llama periódicamente. */
export function petTick() {
  decay(Date.now());
  const msgs = evaluateWeeks();
  checkEvolve();
  return msgs;
}

export function petOnStudy(min) {
  const p = state.pet;
  if (!p.hatched) p.eggMin = (p.eggMin || 0) + min;
  return checkEvolve();
}

export const canHatch = () => !state.pet.hatched && state.pet.eggMin >= HATCH_MIN;

export function hatch() {
  const p = state.pet;
  p.species = pickRandomSpecies();
  p.hatched = true;
  p.stage = 1;
  p.taps = 0;
  p.stats = { happy: 90, energy: 90, hygiene: 90, rest: 90 };
  p.lastDecay = Date.now();
  p.weekStart = dkey(mondayOf(new Date()));
  checkEvolve();
  return p.species;
}

export function applyEffect(effect = {}) {
  const s = state.pet.stats;
  for (const [k, v] of Object.entries(effect)) s[k] = clamp((s[k] ?? 50) + v, STAT_FLOOR, 100);
}

export function petMood() {
  const s = state.pet.stats;
  const avg = (s.happy + s.energy + s.hygiene + s.rest) / 4;
  if (avg > 80) return '¡Feliz!';
  if (avg > 60) return 'Contento';
  if (avg > 45) return 'Te extraña un poquito';
  return 'Quiere tu atención';
}
