// Aplica el tema (claro/oscuro) y el color de acento a toda la app.
// Si el acento es claro (por ejemplo amarillo), el texto encima se pone oscuro.
import { state } from './store.js';
import { textOn, luminance, mix, alpha } from './utils.js';

export function applyTheme() {
  const root = document.documentElement;
  const { accent, theme } = state.profile;
  if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  else delete root.dataset.theme;

  const lum = luminance(accent);
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--on-accent', textOn(accent));
  root.style.setProperty('--accent-soft', alpha(accent, 0.14));
  // Versión del acento para usar como TEXTO sobre fondo claro u oscuro (que siempre se lea).
  root.style.setProperty('--accent-ink-light', lum > 0.35 ? mix(accent, '#000000', lum > 0.6 ? 0.5 : 0.35) : accent);
  root.style.setProperty('--accent-ink-dark', lum < 0.08 ? mix(accent, '#ffffff', 0.45) : accent);

  const dark = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.setAttribute('content', dark ? '#000000' : '#F2F2F7'));
}

matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
