// Habitación de la mascota: animaciones, tienda, ropa y decoración arrastrable.
import { state, save } from '../store.js';
import { ui, rerender } from '../router.js';
import { openSheet, formSheet, toast, PALETTE } from '../ui.js';
import { esc, uid, clamp } from '../utils.js';
import { SPECIES, RARITY, STAGES, STAGE_SCALE, petSvg, eggSvg } from '../pet/species.js';
import { ITEMS, KIND_LABEL, priceLabel } from '../pet/items.js';
import { canHatch, hatch, applyEffect, petMood, HATCH_MIN, STAGE_HOURS, currentWeekMinutes } from '../pet/logic.js';

let busy = false;
const pet = () => state.pet;
const STAT_INFO = [
  { k: 'happy', label: 'Felicidad', emoji: '😊', color: '#FF9500' },
  { k: 'energy', label: 'Energía', emoji: '⚡', color: '#34C759' },
  { k: 'hygiene', label: 'Higiene', emoji: '🫧', color: '#32ADE6' },
  { k: 'rest', label: 'Descanso', emoji: '💤', color: '#AF52DE' },
];

// ---------- Utilidades de animación ----------
const room = () => document.getElementById('room');
const petWrap = () => document.getElementById('pet');

function fx(content, x, y, cls = '') {
  const el = document.createElement('div');
  el.className = 'fx ' + cls;
  el.innerHTML = content;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  room().appendChild(el);
  return el;
}

/** Posición (dentro de la habitación) de un punto del dibujo de la mascota (coordenadas 0–200). */
function petPoint(px, py) {
  const r = room().getBoundingClientRect();
  const w = petWrap().getBoundingClientRect();
  return { x: w.left - r.left + (w.width * px) / 200, y: w.top - r.top + (w.height * py) / 200, w: w.width, h: w.height, rw: r.width, rh: r.height };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function petClass(cls, ms) {
  const w = petWrap();
  w.classList.add(cls);
  return wait(ms).then(() => w.classList.remove(cls));
}

function floatUp(content, x, y, delay = 0, dur = 1600) {
  setTimeout(() => {
    const el = fx(content, x, y, 'float');
    el.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(calc(-50% + ${Math.random() * 30 - 15}px), calc(-50% - 70px)) scale(1)`, opacity: 0 }], { duration: dur, easing: 'ease-out' }).onfinish = () => el.remove();
  }, delay);
}

async function run(anim, item) {
  if (busy) return;
  busy = true;
  // Asegura que la habitación se vea durante la animación.
  const r = room().getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight - 80) { room().scrollIntoView({ behavior: 'smooth', block: 'start' }); await wait(450); }
  try { await ANIMS[anim](item); } finally { busy = false; }
}

const ANIMS = {
  async eat(item) {
    const m = petPoint(100, 134);
    const el = fx(item.emoji, m.rw * 0.12, m.rh * 0.86, 'big');
    const w = petWrap();
    w.classList.add('mouth-ready');
    await el.animate([
      { transform: 'translate(-50%,-50%) scale(1)' },
      { transform: `translate(calc(-50% + ${(m.x - m.rw * 0.12) * 0.5}px), calc(-50% + ${(m.y - m.rh * 0.86) - 60}px)) scale(.9)`, offset: 0.55 },
      { transform: `translate(calc(-50% + ${m.x - m.rw * 0.12}px), calc(-50% + ${m.y - m.rh * 0.86}px)) scale(.25)`, opacity: 0.9 },
    ], { duration: 950, easing: 'ease-in-out' }).finished;
    el.remove();
    w.classList.remove('mouth-ready');
    w.classList.add('chewing');
    floatUp('😋', m.x + 40, m.y - 40, 300);
    await wait(1300);
    w.classList.remove('chewing');
    floatUp('❤️', m.x, m.y - 80);
  },
  async roll(item) {
    const m = petPoint(100, 180);
    const el = fx(item.emoji, -30, m.y - 6, 'big');
    petClass('hop', 2300);
    await el.animate([
      { transform: 'translate(-50%,-50%) rotate(0deg)' },
      { transform: `translate(calc(-50% + ${m.rw * 0.5}px), -50%) rotate(540deg)`, offset: 0.5 },
      { transform: `translate(calc(-50% + ${m.rw + 60}px), -50%) rotate(1080deg)` },
    ], { duration: 2400, easing: 'ease-in-out' }).finished;
    el.remove();
    floatUp('😆', m.x, m.y - 150);
  },
  async bounce(item) {
    const m = petPoint(170, 0);
    const floor = petPoint(0, 190).y;
    const el = fx(item.emoji, m.x + 10, 20, 'big');
    petClass('jump', 2400);
    const d = floor - 30;
    await el.animate([
      { transform: 'translate(-50%,0)' }, { transform: `translate(-50%,${d}px) scaleY(.8)`, offset: 0.22 },
      { transform: `translate(-50%,${d * 0.35}px)`, offset: 0.42 }, { transform: `translate(-50%,${d}px) scaleY(.85)`, offset: 0.6 },
      { transform: `translate(-50%,${d * 0.65}px)`, offset: 0.75 }, { transform: `translate(-50%,${d}px)`, offset: 0.88 },
      { transform: `translate(-50%,${d}px)`, opacity: 0 },
    ], { duration: 2400, easing: 'ease-in-out' }).finished;
    el.remove();
    floatUp('⭐', m.x - 70, m.y + 30);
  },
  async kite(item) {
    const h = petPoint(150, 120);
    const el = fx(item.emoji, h.x, h.y, 'big');
    petWrap().classList.add('look-up');
    await el.animate([
      { transform: 'translate(-50%,-50%) rotate(0)' },
      { transform: `translate(calc(-50% + 30px), calc(-50% - ${h.y - 30}px)) rotate(-15deg)`, offset: 0.3 },
      { transform: `translate(calc(-50% - 50px), calc(-50% - ${h.y - 50}px)) rotate(12deg)`, offset: 0.5 },
      { transform: `translate(calc(-50% + 40px), calc(-50% - ${h.y - 20}px)) rotate(-10deg)`, offset: 0.7 },
      { transform: `translate(calc(-50% - 20px), calc(-50% - ${h.y - 40}px)) rotate(8deg)`, offset: 0.85 },
      { transform: 'translate(-50%,-50%) rotate(0)', opacity: 0 },
    ], { duration: 3600, easing: 'ease-in-out' }).finished;
    el.remove();
    petWrap().classList.remove('look-up');
    floatUp('🌬️', h.x, h.y - 60);
  },
  async game(item) {
    const m = petPoint(100, 160);
    const el = fx(item.emoji, m.x, m.y, 'big game');
    petClass('wiggle', 2600);
    ['✨', '⭐', '💥', '✨', '🏆'].forEach((s, i) => floatUp(s, m.x + (i % 2 ? 50 : -50), m.y - 40, 300 + i * 420, 1200));
    await el.animate([{ transform: 'translate(-50%,-50%) rotate(-8deg)' }, { transform: 'translate(-50%,-50%) rotate(8deg)' }], { duration: 160, iterations: 16, direction: 'alternate' }).finished;
    el.remove();
  },
  async bath(item) {
    const c = petPoint(100, 110);
    const el = fx(item.emoji, c.x - c.w * 0.3, c.y - c.h * 0.2, 'big');
    for (let i = 0; i < 14; i++) floatUp(`<span class="bubble" style="--s:${10 + Math.random() * 16}px"></span>`, c.x + (Math.random() - 0.5) * c.w * 0.8, c.y + (Math.random() - 0.3) * c.h * 0.4, i * 170, 1700);
    petClass('squish', 2600);
    const dx = c.w * 0.6, dy = c.h * 0.4;
    await el.animate([
      { transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${dx}px), -50%)` },
      { transform: `translate(calc(-50% + ${dx * 0.1}px), calc(-50% + ${dy * 0.5}px))` }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy * 0.5}px))` },
      { transform: `translate(calc(-50% + ${dx * 0.1}px), calc(-50% + ${dy}px))` }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`, opacity: 0 },
    ], { duration: 2600, easing: 'ease-in-out' }).finished;
    el.remove();
    floatUp('✨', c.x - 40, c.y); floatUp('✨', c.x + 40, c.y - 20, 200);
  },
  async brush(item) {
    const m = petPoint(100, 134);
    const el = fx(item.emoji, m.x + 26, m.y, 'big');
    petWrap().classList.add('mouth-ready');
    await el.animate([{ transform: 'translate(-50%,-50%) rotate(-20deg)' }, { transform: 'translate(calc(-50% - 22px),-50%) rotate(-20deg)' }], { duration: 180, iterations: 12, direction: 'alternate' }).finished;
    el.remove();
    petWrap().classList.remove('mouth-ready');
    floatUp('✨', m.x - 20, m.y - 10); floatUp('🦷', m.x + 20, m.y - 20, 150);
  },
  async music() {
    const w = petWrap();
    w.innerHTML = petSvg(pet().species, pet(), { headphones: true });
    w.classList.add('sway');
    const h = petPoint(100, 50);
    ['🎵', '🎶', '🎵', '🎶', '🎵', '🎶'].forEach((n, i) => floatUp(n, h.x + (i % 2 ? 60 : -60), h.y, i * 550, 1800));
    await wait(4200);
    w.classList.remove('sway');
    w.innerHTML = petSvg(pet().species, pet());
  },
  async nap() {
    const r = room();
    const w = petWrap();
    const bed = document.createElement('div');
    bed.className = 'pet-bed';
    w.parentElement.prepend(bed);
    r.classList.add('night');
    w.classList.add('sleeping');
    const h = petPoint(150, 70);
    ['z', 'Z', 'z', 'Z', 'z'].forEach((z, i) => floatUp(`<b class="zz">${z}</b>`, h.x, h.y, i * 800, 2000));
    await wait(4600);
    r.classList.remove('night');
    w.classList.remove('sleeping');
    bed.remove();
    floatUp('😌', h.x, h.y);
  },
};

// ---------- Acciones ----------
function useItem(id) {
  const it = ITEMS[id];
  const p = pet();
  if (it.kind === 'food') {
    if (!p.food[id]) return;
    p.food[id] -= 1;
    if (!p.food[id]) delete p.food[id];
    applyEffect(it.effect);
    save();
    run('eat', it).then(refreshBars);
  } else {
    applyEffect(it.effect);
    save();
    run(it.anim, it).then(refreshBars);
  }
}

function refreshBars() {
  const box = document.getElementById('bars');
  if (box) box.innerHTML = barsHtml();
}

function canAfford(it) {
  if (it.diamonds) return state.wallet.diamonds >= it.diamonds;
  return state.wallet.coins >= (it.coins || 0);
}
function pay(it) {
  if (it.diamonds) state.wallet.diamonds -= it.diamonds; else state.wallet.coins -= it.coins || 0;
}

function buy(id) {
  const it = ITEMS[id];
  const p = pet();
  if (it.kind !== 'food' && p.owned.includes(id)) return;
  if (!canAfford(it)) {
    toast(it.diamonds ? `Te faltan ${it.diamonds - state.wallet.diamonds} 💎 · ¡sigue estudiando!` : `Te faltan ${it.coins - state.wallet.coins} 🪙 · ¡sigue estudiando!`);
    return false;
  }
  pay(it);
  if (it.kind === 'food') p.food[id] = (p.food[id] || 0) + 1; else p.owned.push(id);
  save();
  toast(`Compraste ${it.emoji} ${it.name}`);
  return true;
}

export function openShop(kind = 'food') {
  let current = kind;
  const body = () => `
    <div class="wallet center">🪙 <b>${state.wallet.coins}</b> &nbsp; 💎 <b>${state.wallet.diamonds}</b></div>
    <div class="segmented scroll">${Object.entries(KIND_LABEL).map(([k, l]) => `<button type="button" class="${k === current ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="shop-grid">${Object.entries(ITEMS).filter(([, it]) => it.kind === current).map(([id, it]) => {
      const owned = it.kind !== 'food' && pet().owned.includes(id);
      const count = it.kind === 'food' ? pet().food[id] || 0 : 0;
      return `<div class="shop-item ${owned ? 'owned' : ''}"><div class="shop-emoji">${it.emoji}</div><div class="shop-name">${esc(it.name)}</div>
        ${owned ? '<div class="pill-mini">Tuyo ✓</div>' : `<button class="btn ${canAfford(it) ? 'primary' : 'secondary'} small" data-buy="${id}">${priceLabel(it)}</button>`}
        ${count ? `<div class="muted small">Tienes ${count}</div>` : ''}</div>`;
    }).join('')}</div>
    <p class="muted small center">Todo se compra con monedas y diamantes que ganas estudiando y con tus notas. Nunca con dinero real.</p>`;
  openSheet({
    title: '🛍️ Tienda',
    html: `<div class="shop">${body()}</div>`,
    onMount(sheet) {
      const box = sheet.querySelector('.shop');
      const bind = () => {
        box.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { current = b.dataset.k; box.innerHTML = body(); bind(); }));
        box.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { if (buy(b.dataset.buy)) { box.innerHTML = body(); bind(); } }));
      };
      bind();
    },
    onClose: () => rerender(),
  });
}

function pickerSheet(title, kind, emptyMsg) {
  const p = pet();
  const list = Object.entries(ITEMS).filter(([id, it]) => it.kind === kind && (kind === 'food' ? p.food[id] : p.owned.includes(id)));
  openSheet({
    title,
    html: list.length
      ? `<div class="shop-grid">${list.map(([id, it]) => `<button class="shop-item tap" data-use="${id}"><div class="shop-emoji">${it.emoji}</div><div class="shop-name">${esc(it.name)}</div>${kind === 'food' ? `<div class="muted small">x${p.food[id]}</div>` : ''}</button>`).join('')}</div>
         <button class="btn plain block" data-shop>🛍️ Ir a la tienda</button>`
      : `<p class="sheet-msg">${emptyMsg}</p><button class="btn primary block" data-shop>🛍️ Ir a la tienda</button>`,
    onMount(sheet, close) {
      sheet.querySelectorAll('[data-use]').forEach((b) => (b.onclick = () => { close(); setTimeout(() => useItem(b.dataset.use), 280); }));
      sheet.querySelector('[data-shop]').onclick = () => { close(); openShop(kind); };
    },
  });
}

function careAction(id) {
  if (!pet().owned.includes(id)) {
    toast(`Primero compra ${ITEMS[id].emoji} ${ITEMS[id].name} en la tienda`);
    openShop('care');
    return;
  }
  useItem(id);
}

function dressSheet() {
  const p = pet();
  const clothes = Object.entries(ITEMS).filter(([id, it]) => it.kind === 'clothes' && p.owned.includes(id));
  const draft = { outfit: { ...p.outfit }, colors: { ...p.colors } };
  const preview = () => petSvg(p.species, { ...p, ...draft });
  const slotName = { head: 'Cabeza', neck: 'Cuello', face: 'Cara' };
  const rows = () => ['head', 'neck', 'face'].map((slot) => {
    const options = clothes.filter(([, it]) => it.slot === slot);
    return `<div class="dress-slot"><div class="form-section">${slotName[slot]}</div>
      <div class="chips"><button type="button" class="chip ${!draft.outfit[slot] ? 'on' : ''}" data-wear="${slot}|">Nada</button>
      ${options.map(([id, it]) => `<button type="button" class="chip ${draft.outfit[slot] === id ? 'on' : ''}" data-wear="${slot}|${id}">${it.emoji} ${esc(it.name)}</button>`).join('')}</div>
      ${draft.outfit[slot] ? `<div class="swatches" data-slot="${slot}">${PALETTE.map((c) => `<button type="button" class="swatch ${String(draft.colors[slot]).toLowerCase() === c.toLowerCase() ? 'on' : ''}" style="--c:${c}" data-c="${c}"></button>`).join('')}<label class="swatch custom"><input type="color" value="${draft.colors[slot] || '#FF3B30'}"></label></div>` : ''}</div>`;
  }).join('');
  openSheet({
    title: '👕 Vestir',
    html: clothes.length
      ? `<div class="dress-preview">${preview()}</div><div class="dress-rows">${rows()}</div><button class="btn primary block" data-save>Guardar</button><button class="btn plain block" data-shop>🛍️ Comprar más ropa</button>`
      : `<p class="sheet-msg">Aún no tienes ropa. ¡Compra un gorro, bufanda o lentes en la tienda!</p><button class="btn primary block" data-shop>🛍️ Ir a la tienda</button>`,
    onMount(sheet, close) {
      sheet.querySelector('[data-shop]').onclick = () => { close(); openShop('clothes'); };
      if (!clothes.length) return;
      const box = sheet.querySelector('.dress-rows');
      const prev = sheet.querySelector('.dress-preview');
      const bind = () => {
        box.querySelectorAll('[data-wear]').forEach((b) => (b.onclick = () => {
          const [slot, id] = b.dataset.wear.split('|');
          draft.outfit[slot] = id || null;
          if (id && !draft.colors[slot]) draft.colors[slot] = '#FF3B30';
          box.innerHTML = rows(); prev.innerHTML = preview(); bind();
        }));
        box.querySelectorAll('[data-slot]').forEach((sw) => {
          const slot = sw.dataset.slot;
          sw.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { draft.colors[slot] = b.dataset.c; box.innerHTML = rows(); prev.innerHTML = preview(); bind(); }));
          sw.querySelector('input').oninput = (e) => { draft.colors[slot] = e.target.value; prev.innerHTML = preview(); };
        });
      };
      bind();
      sheet.querySelector('[data-save]').onclick = () => { p.outfit = draft.outfit; p.colors = draft.colors; save(); close(); rerender(); toast('¡Qué bien se ve! ✨'); };
    },
  });
}

function nameSheet(first = false) {
  const p = pet();
  const sp = SPECIES[p.species];
  formSheet({
    title: first ? `¡Nació un ${sp.name.toLowerCase()}! ${sp.emoji}` : 'Nombre de tu mascota',
    fields: [
      ...(first ? [{ type: 'html', html: `<div class="dress-preview">${petSvg(p.species, p)}</div><p class="sheet-msg center">Rareza: <b style="color:${RARITY[sp.rarity].color}">${RARITY[sp.rarity].label}</b></p>` }] : []),
      { name: 'name', label: 'Ponle un nombre', value: p.name, required: true, placeholder: 'Ej. Galeno' },
    ],
    onSubmit(v) { p.name = v.name; save(); rerender(); },
  });
}

// ---------- Decoración arrastrable ----------
function bindDecor(roomEl) {
  roomEl.querySelectorAll('.decor').forEach((el) => {
    if (!ui.decorMode) return;
    el.onpointerdown = (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const r = roomEl.getBoundingClientRect();
      const move = (ev) => {
        const x = clamp(((ev.clientX - r.left) / r.width) * 100, 4, 96);
        const y = clamp(((ev.clientY - r.top) / r.height) * 100, 6, 94);
        el.style.left = x + '%'; el.style.top = y + '%';
        el.dataset.x = x; el.dataset.y = y;
      };
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        const d = pet().decor.find((x) => x.id === el.dataset.decor);
        if (d && el.dataset.x) { d.x = +el.dataset.x; d.y = +el.dataset.y; save(); }
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    };
  });
  roomEl.querySelectorAll('[data-undecor]').forEach((b) => (b.onpointerdown = (e) => {
    e.stopPropagation();
    pet().decor = pet().decor.filter((d) => d.id !== b.dataset.undecor);
    save(); rerender();
  }));
}

// ---------- Render ----------
const barsHtml = () => STAT_INFO.map((s) => {
  const v = Math.round(pet().stats[s.k]);
  return `<div class="pbar"><span>${s.emoji} ${s.label}</span><div class="bar"><i style="width:${v}%;background:${s.color}"></i></div><b>${v}%</b></div>`;
}).join('');

function eggView(root) {
  const p = pet();
  const ready = canHatch();
  root.innerHTML = `
    <div class="room egg-room" id="room"><div class="window"></div><div class="floor"></div>
      <div class="pet-stage"><div class="pet-wrap ${ready ? 'wobble' : ''}" id="pet">${eggSvg(p.taps)}</div></div></div>
    <section class="card pad center">
      ${ready ? `<h3>¡Tu huevo está listo! 🥚✨</h3><p>Tócalo ${3 - p.taps} ${3 - p.taps === 1 ? 'vez' : 'veces'} más para que nazca.</p>`
        : `<h3>Tu huevo misterioso 🥚</h3><p>Nacerá cuando completes <b>2 horas de estudio</b>.</p>
          <div class="bar big"><i style="width:${Math.min(100, (p.eggMin / HATCH_MIN) * 100)}%"></i></div>
          <p class="muted small">${Math.round(p.eggMin)} / ${HATCH_MIN} min · Puede salir cualquiera de 14 especies, ¡algunas muy raras!</p>
          <button class="btn primary" data-study>⏱️ Ir a estudiar</button>`}
    </section>
    <section class="card pad"><b>Especies</b><div class="species-grid">${Object.values(SPECIES).map((s) => `<span title="${s.name}" style="--c:${RARITY[s.rarity].color}">${s.emoji}<small>${RARITY[s.rarity].label}</small></span>`).join('')}</div></section>`;
  root.querySelector('[data-study]')?.addEventListener('click', () => { ui.estSeg = 'timer'; rerender(); });
  root.querySelector('#pet').onclick = () => {
    const w = petWrap();
    if (!canHatch()) {
      w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake');
      toast(`Aún no está listo · faltan ${Math.max(0, Math.ceil(HATCH_MIN - p.eggMin))} min de estudio`);
      return;
    }
    p.taps += 1;
    save();
    if (p.taps >= 3) {
      w.classList.add('hatching');
      setTimeout(() => { hatch(); save(); rerender(); nameSheet(true); }, 700);
    } else {
      w.innerHTML = eggSvg(p.taps);
      w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake');
      root.querySelector('.card h3 + p').textContent = `Tócalo ${3 - p.taps} ${3 - p.taps === 1 ? 'vez' : 'veces'} más para que nazca.`;
    }
  };
}

export function render(root) {
  const p = pet();
  if (!p.hatched) return eggView(root);
  const sp = SPECIES[p.species];
  const week = currentWeekMinutes() / 60;
  const unplaced = p.owned.filter((id) => ITEMS[id]?.kind === 'decor' && !p.decor.some((d) => d.item === id));
  root.innerHTML = `
    <div class="room ${ui.decorMode ? 'decorating' : ''}" id="room"><div class="window"></div><div class="floor"></div>
      ${p.decor.map((d) => `<div class="decor" data-decor="${d.id}" style="left:${d.x}%;top:${d.y}%">${ITEMS[d.item]?.emoji || '❓'}${ui.decorMode ? `<button class="undecor" data-undecor="${d.id}" aria-label="Quitar">✕</button>` : ''}</div>`).join('')}
      <div class="pet-stage" style="--scale:${STAGE_SCALE[p.stage]}"><div class="pet-wrap idle" id="pet">${petSvg(p.species, p)}</div></div>
    </div>
    ${ui.decorMode ? `<section class="card pad decor-tray"><b>Modo decorar</b> · arrastra los objetos para moverlos
      ${unplaced.length ? `<div class="chips">${unplaced.map((id) => `<button class="chip" data-place="${id}">${ITEMS[id].emoji} ${esc(ITEMS[id].name)}</button>`).join('')}</div>` : '<p class="muted small">Compra decoración en la tienda para tener más objetos.</p>'}
      <div class="btn-row"><button class="btn secondary" data-shopdecor>🛍️ Tienda</button><button class="btn primary" data-donedecor>Listo</button></div></section>` : ''}
    <section class="card pet-card">
      <div class="pet-title"><button class="link-plain" data-rename><b>${esc(p.name || 'Sin nombre')}</b> ✏️</button>
        <span class="pill-mini" style="--c:${RARITY[sp.rarity].color}">${sp.emoji} ${sp.name} · ${RARITY[sp.rarity].label}</span></div>
      <div class="muted small">${STAGES[p.stage]} · ${petMood()} · Esta semana: ${week.toFixed(1).replace('.', ',')} h
        ${p.stage < 3 ? ` (próxima etapa: ${STAGE_HOURS[p.stage < 2 ? 2 : 3]} h)` : ''}</div>
      <div id="bars">${barsHtml()}</div>
    </section>
    <div class="actions">
      ${[
        ['food', '🍎', 'Comer'], ['toy', '🧶', 'Jugar'], ['bath', '🧽', 'Bañar'], ['brush', '🪥', 'Cepillar'],
        ['music', '🎧', 'Música'], ['nap', '🛏️', 'Siesta'], ['dress', '👕', 'Vestir'], ['decor', '🖼️', 'Decorar'], ['shop', '🛍️', 'Tienda'],
      ].map(([a, e, l]) => `<button class="action" data-a="${a}"><span>${e}</span>${l}</button>`).join('')}
    </div>
    <p class="muted small center">Las barras bajan muy despacio y nunca de 30 %: tu mascota nunca se enferma.<br>Estudia ${STAGE_HOURS[2]} h a la semana para que sea Joven y ${STAGE_HOURS[3]} h para que Evolucione.</p>`;

  const roomEl = root.querySelector('#room');
  bindDecor(roomEl);
  root.querySelector('#pet').onclick = () => {
    if (busy || ui.decorMode) return;
    const w = petWrap(); w.classList.remove('jump'); void w.offsetWidth; w.classList.add('jump');
    const h = petPoint(100, 40); floatUp('💗', h.x, h.y);
    if (!p._lastPat || Date.now() - p._lastPat > 60000) { p._lastPat = Date.now(); applyEffect({ happy: 1 }); save(); }
  };
  root.querySelector('[data-rename]').onclick = () => nameSheet(false);
  root.querySelectorAll('[data-place]').forEach((b) => (b.onclick = () => {
    p.decor.push({ id: uid(), item: b.dataset.place, x: 15 + Math.random() * 70, y: 20 + Math.random() * 30 });
    save(); rerender();
  }));
  root.querySelector('[data-donedecor]')?.addEventListener('click', () => { ui.decorMode = false; rerender(); });
  root.querySelector('[data-shopdecor]')?.addEventListener('click', () => openShop('decor'));
  root.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
    if (busy) return;
    switch (b.dataset.a) {
      case 'food': return pickerSheet('🍎 ¿Qué le das de comer?', 'food', 'No tienes comida. ¡Cómprale algo rico en la tienda!');
      case 'toy': return pickerSheet('🧸 ¿Con qué juegan?', 'toy', 'No tienes juguetes todavía. ¡Mira la tienda!');
      case 'bath': return careAction('esponja');
      case 'brush': return careAction('cepillo');
      case 'music': return careAction('audifonos');
      case 'nap': return careAction('camita');
      case 'dress': return dressSheet();
      case 'decor': ui.decorMode = true; rerender(); window.scrollTo(0, 0); return;
      case 'shop': return openShop('food');
    }
  }));
}

