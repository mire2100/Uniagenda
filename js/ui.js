// Componentes de interfaz reutilizables: hojas (modales), formularios, avisos.
import { $, esc } from './utils.js';

// Los mismos 36 colores de la app de iPhone: intensos, profundos y pastel.
export const PALETTE = [
  '#6C5CE7', '#5B8DEF', '#00B8D9', '#00C48C', '#7ED957', '#FFC542', '#FF9F43', '#FF6B6B', '#FF5DA2', '#A66CFF', '#8D6E63', '#8E8E93',
  '#3D2C8D', '#1E4DB7', '#007C91', '#00875A', '#4C8C2B', '#C99400', '#D35400', '#C0392B', '#B0306A', '#6A1B9A', '#5D4037', '#2D3436',
  '#C8BFFF', '#B8D4FF', '#A8E9F5', '#A8EFD2', '#D4F5B5', '#FFE7A3', '#FFD1A8', '#FFC2C2', '#FFC6E2', '#E3CCFF', '#D7C4B7', '#D1D1D6',
];
export const SUBJECT_EMOJIS = ['🫀', '🫁', '🧠', '🦴', '🩸', '🧬', '🦠', '💊', '🩺', '🔬', '🧪', '🩻', '👁️', '🦷', '🤰', '👶', '🧑‍⚕️', '🏥', '📘', '📗', '📕', '📙', '🧮', '💻', '🌍', '📜', '⚖️', '🎨'];
export const TYPE_EMOJIS = ['✏️', '🔎', '🎤', '🧑‍🏫', '🧠', '🛠️', '⭐️', '🩺', '🔬', '🏥', '📋', '🧪', '📖', '❓', '🏋️', '🛒', '🎂', '☕️', '💼', '❤️'];

/** Abre una hoja inferior estilo iOS. Devuelve la función para cerrarla. */
export function openSheet({ title = '', html = '', onMount, onClose, right = '' }) {
  const root = $('#sheet-root');
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `
    <div class="sheet-backdrop"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grab"></div>
      <div class="sheet-head">
        <button class="link" data-close type="button">Cerrar</button>
        <h3>${esc(title)}</h3>
        <span class="sheet-right">${right}</span>
      </div>
      <div class="sheet-body">${html}</div>
    </div>`;
  root.appendChild(wrap);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    wrap.classList.remove('open');
    setTimeout(() => { wrap.remove(); if (!root.children.length) document.body.classList.remove('no-scroll'); }, 260);
    onClose && onClose();
  };
  wrap.querySelector('.sheet-backdrop').onclick = close;
  wrap.querySelector('[data-close]').onclick = close;
  onMount && onMount(wrap.querySelector('.sheet'), close);
  return close;
}

function fieldHtml(f) {
  const id = 'f_' + f.name;
  const v = f.value ?? '';
  switch (f.type) {
    case 'section':
      return `<div class="form-section">${esc(f.label)}</div>`;
    case 'html':
      return f.html;
    case 'select':
      return `<label class="field"><span>${esc(f.label)}</span><select id="${id}" name="${f.name}">${f.options
        .map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`)
        .join('')}</select></label>`;
    case 'emoji':
      return `<div class="field"><span>${esc(f.label)}</span><input id="${id}" name="${f.name}" type="text" value="${esc(v)}" placeholder="Toca uno o escribe el tuyo" autocomplete="off">
        <div class="emoji-pick">${(f.options || SUBJECT_EMOJIS).map((e) => `<button type="button" data-emoji="${e}" class="${e === v ? 'on' : ''}">${e}</button>`).join('')}</div></div>`;
    case 'textarea':
      return `<label class="field"><span>${esc(f.label)}</span><textarea id="${id}" name="${f.name}" rows="3" placeholder="${esc(f.placeholder || '')}">${esc(v)}</textarea></label>`;
    case 'toggle':
      return `<label class="field row"><span>${esc(f.label)}</span><input type="checkbox" class="switch" name="${f.name}" ${v ? 'checked' : ''}></label>`;
    case 'color':
      return `<div class="field"><span>${esc(f.label)}</span><div class="swatches" data-for="${f.name}">${PALETTE.map(
        (c) => `<button type="button" class="swatch ${c.toLowerCase() === String(v).toLowerCase() ? 'on' : ''}" style="--c:${c}" data-c="${c}" aria-label="Color ${c}"></button>`
      ).join('')}<label class="swatch custom" title="Otro color"><input type="color" name="${f.name}" value="${esc(v || '#6C5CE7')}"></label></div></div>`;
    default:
      return `<label class="field"><span>${esc(f.label)}</span><input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(v)}"
        ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''} ${f.step ? `step="${f.step}"` : ''} ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''}
        ${f.required ? 'required' : ''} ${f.type === 'number' ? 'inputmode="decimal"' : ''} autocomplete="off"></label>`;
  }
}

export function bindEmojiPick(scope) {
  scope.querySelectorAll('.emoji-pick').forEach((box) => {
    const input = box.parentElement.querySelector('input');
    box.querySelectorAll('[data-emoji]').forEach((b) => (b.onclick = () => {
      input.value = b.dataset.emoji;
      box.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    }));
  });
}

export function bindSwatches(scope) {
  scope.querySelectorAll('.swatches').forEach((sw) => {
    const input = sw.querySelector('input[type=color]');
    sw.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
      input.value = b.dataset.c.toLowerCase();
      sw.querySelectorAll('.swatch').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }));
    input.addEventListener('input', (e) => { if (e.isTrusted) sw.querySelectorAll('.swatch').forEach((x) => x.classList.remove('on')); });
  });
}

export function readForm(form, fields) {
  const out = {};
  for (const f of fields) {
    if (!f.name || f.type === 'section' || f.type === 'html') continue;
    const el = form.elements[f.name];
    if (!el) continue;
    if (f.type === 'toggle') out[f.name] = el.checked;
    else if (f.type === 'number') out[f.name] = el.value === '' ? null : parseFloat(String(el.value).replace(',', '.'));
    else out[f.name] = String(el.value).trim();
  }
  return out;
}

/** Hoja con formulario genérico. onSubmit(valores) → devolver false para no cerrar. */
export function formSheet({ title, fields, submitText = 'Guardar', onSubmit, onDelete, deleteText = 'Eliminar', footer = '', onMount }) {
  const html = `<form class="form" novalidate>${fields.map(fieldHtml).join('')}
    <button class="btn primary block" type="submit">${esc(submitText)}</button>
    ${onDelete ? `<button class="btn danger-text block" type="button" data-del>${esc(deleteText)}</button>` : ''}${footer}</form>`;
  return openSheet({
    title, html,
    onMount(sheet, close) {
      const form = sheet.querySelector('form');
      bindSwatches(form);
      bindEmojiPick(form);
      form.onsubmit = (e) => {
        e.preventDefault();
        const missing = fields.find((f) => f.required && !String(form.elements[f.name]?.value || '').trim());
        if (missing) { toast(`Completa: ${missing.label}`); form.elements[missing.name].focus(); return; }
        if (onSubmit(readForm(form, fields), form) !== false) close();
      };
      if (onDelete) form.querySelector('[data-del]').onclick = () => { if (confirm('¿Seguro que quieres eliminarlo?')) { onDelete(); close(); } };
      onMount && onMount(form, close);
    },
  });
}

/** Pregunta con varios botones. buttons: [{label, value, style}] */
export function choiceSheet({ title, message = '', buttons }) {
  return new Promise((resolve) => {
    let answered = false;
    openSheet({
      title,
      html: `${message ? `<p class="sheet-msg">${message}</p>` : ''}<div class="choice-list">${buttons
        .map((b, i) => `<button class="btn ${b.style || 'secondary'} block" data-i="${i}" type="button">${esc(b.label)}</button>`).join('')}</div>`,
      onMount(sheet, close) {
        sheet.querySelectorAll('[data-i]').forEach((el) => (el.onclick = () => { answered = true; resolve(buttons[+el.dataset.i].value); close(); }));
      },
      onClose() { if (!answered) resolve(null); },
    });
  });
}

let toastTimer;
export function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.innerHTML = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

export const emptyState = (emoji, title, text = '', action = '') =>
  `<div class="empty"><div class="empty-emoji">${emoji}</div><div class="empty-title">${esc(title)}</div>${text ? `<p>${text}</p>` : ''}${action}</div>`;

export const segmented = (name, options, value) =>
  `<div class="segmented" data-seg="${name}">${options
    .map((o) => `<button type="button" class="${o.value === value ? 'on' : ''}" data-v="${o.value}">${esc(o.label)}</button>`).join('')}</div>`;
