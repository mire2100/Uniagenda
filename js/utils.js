// Utilidades generales: fechas, texto y colores.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export const pad = (n) => String(n).padStart(2, '0');

// ---------- Fechas (siempre en hora local, formato AAAA-MM-DD) ----------
export const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseD = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const wdIndex = (d) => (d.getDay() + 6) % 7; // lunes = 0 … domingo = 6
export const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - wdIndex(x)); return x; };
export const daysBetween = (a, b) => Math.round((parseD(dkey(b)) - parseD(dkey(a))) / 86400000);
export const todayKey = () => dkey(new Date());

export const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const DAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const DAYS_LETTER = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const fmtDateLong = (d) => `${DAYS[wdIndex(d)]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
export const fmtDateShort = (d) => `${DAYS_SHORT[wdIndex(d)]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;

export const toMin = (t) => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fromMin = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
export const fmtDur = (min) => {
  min = Math.round(min);
  const h = Math.floor(min / 60), m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
};

// ---------- Colores ----------
export function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => pad(Math.max(0, Math.min(255, Math.round(v))).toString(16))).join('');

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Texto que se lee bien encima de un color (negro si el color es claro, blanco si es oscuro). Misma regla que la app de iPhone. */
export function textOn(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b > 0.62 ? '#1c1c1e' : '#ffffff';
}
export function mix(hex, other, amount) {
  const a = hexToRgb(hex), b = hexToRgb(other);
  return rgbToHex(...a.map((v, i) => v + (b[i] - v) * amount));
}
export function alpha(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const round1 = (n) => Math.round(n * 10) / 10;

/** Primer emoji/carácter completo (respeta emojis compuestos como 🧑‍🏫). */
export function firstGrapheme(str, fallback = '') {
  const t = String(str || '').trim();
  if (!t) return fallback;
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const seg = new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(t)[Symbol.iterator]().next().value;
    return seg ? seg.segment : fallback;
  }
  return t.slice(0, 8);
}
