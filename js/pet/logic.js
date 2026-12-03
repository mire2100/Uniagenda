// Reglas de la mascota (tipo Tamagotchi), iguales a la app de iPhone.
// - Colección: puedes tener varios compañeros. El primer huevo es gratis; al llegar a
//   Evolucionado ganas un huevo gratis, y uno extra cuesta 2 💎.
// - Huevo: nace tras 2 h de estudio (desde que lo recibes) y se rompe con 3 toques.
//   La especie se sortea al nacer, según su rareza, y si se puede sale una que aún no tienes.
// - Evolución semanal (lunes a domingo): Joven = 5 h en la semana, Evolucionado = 10 h.
//   Si una semana no junta las horas de su etapa, baja una etapa (nunca vuelve a huevo).
// - Barras que bajan muy lento y nunca de 30 % (nunca enferma ni muere).
import { state, save } from '../store.js';
import { dkey, mondayOf, addDays, parseD, clamp, uid } from '../utils.js';
import { pickRandomSpecies, petSvg, eggSvg } from './species.js';
import { ITEMS, EGG_PRICE_DIAMONDS } from './items.js';

export const HATCH_MIN = 120;
export const STAGE_HOURS = { 2: 5, 3: 10 };
export const STAT_FLOOR = 30;
// Igual que la app: 2 % por hora (energía un poco más rápido, higiene más lento).
const DECAY_PER_HOUR = { happy: 2, energy: 2.4, hygiene: 1.6, rest: 2 };

export const activePet = () => state.pets.find((p) => p.id === state.activePet) || state.pets[0] || null;
export const hasPet = () => state.pets.length > 0;

export function weekMinutes(mondayKey) {
  const start = parseD(mondayKey);
  let total = 0;
  for (let i = 0; i < 7; i++) total += state.study.log[dkey(addDays(start, i))] || 0;
  return total;
}
export const thisMonday = () => dkey(mondayOf(new Date()));
export const currentWeekMinutes = () => weekMinutes(thisMonday());

function decay(now) {
  for (const p of state.pets) {
    const hours = (now - (p.lastDecay || now)) / 3.6e6;
    if (hours < 0.05) continue;
    if (p.hatched) for (const k of Object.keys(DECAY_PER_HOUR)) p.stats[k] = Math.max(STAT_FLOOR, p.stats[k] - DECAY_PER_HOUR[k] * hours);
    p.lastDecay = now;
  }
}

/** Revisa cada semana cerrada del compañero activo: si no juntó las horas de su etapa, baja una. */
function evaluateWeeks() {
  const p = activePet();
  if (!p) return [];
  const current = thisMonday();
  const msgs = [];
  let guard = 0;
  while (p.weekStart < current && guard++ < 520) {
    if (p.hatched && p.stage >= 2 && weekMinutes(p.weekStart) < STAGE_HOURS[p.stage] * 60) { p.stage -= 1; msgs.push('down'); }
    p.weekStart = dkey(addDays(parseD(p.weekStart), 7));
  }
  return msgs;
}

/** Sube de etapa en cuanto junta las horas de la semana. Devuelve la etapa nueva si cambió. */
export function checkEvolve() {
  const p = activePet();
  if (!p || !p.hatched) return null;
  const h = currentWeekMinutes() / 60;
  const before = p.stage;
  if (h >= STAGE_HOURS[3]) p.stage = 3;
  else if (h >= STAGE_HOURS[2] && p.stage < 2) p.stage = 2;
  if (p.stage === 3 && !p.gaveFreeEgg) { p.gaveFreeEgg = true; state.petShop.freeEggs += 1; }
  return p.stage !== before ? p.stage : null;
}

export function petTick() {
  decay(Date.now());
  const msgs = evaluateWeeks();
  checkEvolve();
  return msgs;
}

/** Estudiar cuenta para el huevo y alegra al compañero. */
export function petOnStudy(min) {
  const p = activePet();
  if (!p) return null;
  if (!p.hatched) p.eggMin = (p.eggMin || 0) + min;
  else p.stats.happy = clamp(p.stats.happy + Math.min(25, min / 2), STAT_FLOOR, 100);
  return checkEvolve();
}

export const canHatch = () => { const p = activePet(); return !!p && !p.hatched && p.eggMin >= HATCH_MIN; };

export function hatch() {
  const p = activePet();
  p.species = pickRandomSpecies(state.pets.filter((x) => x.hatched).map((x) => x.species));
  p.hatched = true;
  p.stage = 1;
  p.taps = 0;
  p.stats = { happy: 90, energy: 90, hygiene: 90, rest: 90 };
  p.lastDecay = Date.now();
  p.weekStart = thisMonday();
  checkEvolve();
  return p.species;
}

// ---------- Colección y huevos ----------
export const canGetNewEgg = () => !hasPet() || state.petShop.freeEggs > 0 || state.wallet.diamonds >= EGG_PRICE_DIAMONDS;

/** Recibe un huevo (el primero gratis; luego gratis por logro o con 2 💎). */
export function receiveEgg({ name, pattern = 0, color = '#FFF4D6' }) {
  if (hasPet()) {
    if (state.petShop.freeEggs > 0) state.petShop.freeEggs -= 1;
    else if (state.wallet.diamonds >= EGG_PRICE_DIAMONDS) state.wallet.diamonds -= EGG_PRICE_DIAMONDS;
    else return null;
  }
  const p = {
    id: uid(), name: (name || '').trim() || 'Lumi', eggPattern: pattern, eggColor: color,
    species: null, hatched: false, eggMin: 0, taps: 0, stage: 0,
    stats: { happy: 85, energy: 85, hygiene: 85, rest: 85 },
    lastDecay: Date.now(), weekStart: thisMonday(), outfit: {}, fur: 'natural', lastNap: 0, gaveFreeEgg: false,
  };
  state.pets.push(p);
  state.activePet = p.id;
  save();
  return p;
}

/** Cambia de compañero. Su semana empieza de nuevo (no se le castiga por las semanas que no estuvo activo). */
export function selectPet(id) {
  state.activePet = id;
  const p = activePet();
  if (p && p.weekStart < thisMonday()) p.weekStart = thisMonday();
  save();
}

export function applyEffect(effect = {}) {
  const p = activePet();
  if (!p) return;
  for (const [k, v] of Object.entries(effect)) p.stats[k] = clamp((p.stats[k] ?? 50) + v, STAT_FLOOR, 100);
}

export function petMood() {
  const s = activePet().stats;
  const avg = (s.happy + s.energy + s.hygiene + s.rest) / 4;
  if (s.rest < 40 || avg < 45) return 'Tiene sueño 😴';
  return avg > 70 ? 'Feliz 😊' : 'Tranquilo 🙂';
}

/** Color de una prenda: el que elegiste o el original ("accent" = color de la app). */
export function itemColor(id) {
  const c = state.petShop.colors[id] || ITEMS[id]?.color || '#FF6B6B';
  return c === 'accent' ? state.profile.accent : c;
}

/** Dibuja un compañero (huevo o mascota) con su ropa y pelaje. */
export function drawPet(p, opts = {}) {
  if (!p) return eggSvg(0);
  if (!p.hatched) return eggSvg(opts.cracks ?? p.taps ?? 0, p.eggColor, p.eggPattern);
  const outfit = {}, colors = {};
  for (const [slot, id] of Object.entries(opts.outfit || p.outfit || {})) {
    if (!id || !ITEMS[id]) continue;
    outfit[slot] = id;
    colors[slot] = (opts.colors && opts.colors[id]) || itemColor(id);
  }
  return petSvg(p.species, { outfit, colors, fur: opts.fur || p.fur }, { headphones: opts.headphones, accent: state.profile.accent });
}
