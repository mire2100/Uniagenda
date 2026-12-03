// Celebración al ganar premios por una nota (como en la app de iPhone).
import { openSheet, toast } from './ui.js';
import { state } from './store.js';
import { rewardText } from './rewards.js';
import { esc } from './utils.js';

function message(pct) {
  if (pct >= 100) return { emoji: '🌟', text: '¡PERFECTO! ¡Has conseguido una recompensa legendaria!' };
  if (pct >= 90) return { emoji: '🥳', text: '¡Excelente trabajo! Tu mascota está orgullosa de ti' };
  if (pct >= 80) return { emoji: '💗', text: '¡Muy bien! Sigue esforzándote' };
  return { emoji: '🌷', text: '¡Lo lograste! Cada paso cuenta' };
}

/** r = {dc, dd} (diferencia pagada), grade = nota en la escala del usuario. */
export function celebrateGrade(r, grade, title, fallback = 'Nota guardada ✅') {
  if (!(r.dc > 0 || r.dd > 0) || grade == null) {
    const t = rewardText(r);
    toast(t ? `${fallback} · ${t}` : fallback);
    return;
  }
  const pct = Math.min(100, (grade / (state.settings.scaleMax || 100)) * 100);
  const m = message(pct);
  openSheet({
    title: '¡Recompensa!',
    html: `<div class="celebrate"><div class="cel-emoji">${m.emoji}</div><h3>${m.text}</h3>
      <p class="muted">${esc(title)} · ${Math.round(pct * 10) / 10} / 100</p>
      <div class="cel-row">${r.dc > 0 ? `<span class="cel-pill gold">🪙 +${r.dc}</span>` : ''}${r.dd > 0 ? `<span class="cel-pill blue">💎 +${r.dd}</span>` : ''}</div>
      <button class="btn primary block" data-ok>¡Genial!</button></div>`,
    onMount(sheet, close) { sheet.querySelector('[data-ok]').onclick = close; },
  });
}
