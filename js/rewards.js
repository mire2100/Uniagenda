// Monedas y diamantes.
// - Estudio: 1 moneda cada 4 min (los minutos sobrantes se guardan) y 1 diamante cada 10 h.
// - Notas: se paga según la nota (ver gradeReward). Nunca se paga dos veces la misma nota:
//   si se edita se ajusta la diferencia y si se borra se descuenta.
import { state, save } from './store.js';
import { todayKey } from './utils.js';
import { petOnStudy } from './pet/logic.js';

export const MIN_PER_COIN = 4;
export const MIN_PER_DIAMOND = 600;

/** Recompensa de una nota (escala convertida a 0–100). */
export function gradeReward(grade) {
  const max = state.settings.scaleMax || 100;
  const n = Math.round((grade / max) * 100 * 100) / 100;
  if (n >= 100) return { c: 50, d: 5 };
  if (n >= 90) return { c: Math.floor(n / 2), d: 3 };
  if (n >= 80) return { c: Math.floor(n / 2), d: 2 };
  if (n >= 70) return { c: Math.floor(n / 2), d: 1 };
  return { c: 0, d: 0 };
}

/** Registra la nota `grade` bajo la clave `key` (o la quita si es null) y ajusta la billetera. */
export function setGradeReward(key, grade) {
  const ledger = state.rewardLedger;
  const prev = ledger[key] || { c: 0, d: 0 };
  const next = grade == null || isNaN(grade) ? { c: 0, d: 0 } : gradeReward(grade);
  const dc = next.c - prev.c, dd = next.d - prev.d;
  state.wallet.coins = Math.max(0, state.wallet.coins + dc);
  state.wallet.diamonds = Math.max(0, state.wallet.diamonds + dd);
  if (next.c || next.d) ledger[key] = next; else delete ledger[key];
  return { dc, dd };
}

export function rewardText({ dc, dd }) {
  const parts = [];
  if (dc) parts.push(`${dc > 0 ? '+' : ''}${dc} 🪙`);
  if (dd) parts.push(`${dd > 0 ? '+' : ''}${dd} 💎`);
  return parts.join('  ');
}

/** Suma minutos de estudio y entrega monedas/diamantes. */
export function addStudyMinutes(min) {
  min = Math.floor(min);
  if (min <= 0) return { coins: 0, diamonds: 0, evolved: null };
  const s = state.study;
  s.totalMin += min;
  const k = todayKey();
  s.log[k] = (s.log[k] || 0) + min;
  const pool = s.coinRemainder + min;
  const coins = Math.floor(pool / MIN_PER_COIN);
  s.coinRemainder = pool % MIN_PER_COIN;
  state.wallet.coins += coins;
  const target = Math.floor(s.totalMin / MIN_PER_DIAMOND);
  const diamonds = Math.max(0, target - s.diamondsFromStudy);
  if (diamonds) { state.wallet.diamonds += diamonds; s.diamondsFromStudy = target; }
  const evolved = petOnStudy(min);
  save();
  return { coins, diamonds, evolved };
}
