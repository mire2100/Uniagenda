// Habitación de la mascota (como en la app de iPhone): colección de compañeros,
// animaciones, tienda, ropa con color, pelaje y decoración arrastrable.
import { state, save } from '../store.js';
import { ui, rerender } from '../router.js';
import { openSheet, formSheet, toast, PALETTE } from '../ui.js';
import { esc, uid, clamp } from '../utils.js';
import { SPECIES, RARITY, STAGES, STAGE_SCALE, eggSvg, EGG_COLORS, EGG_PATTERNS } from '../pet/species.js';
import { ITEMS, KIND_LABEL, SLOT_LABEL, EGG_PRICE_DIAMONDS, priceLabel } from '../pet/items.js';
import { canHatch, hatch, applyEffect, petMood, HATCH_MIN, STAGE_HOURS, currentWeekMinutes, activePet, receiveEgg, canGetNewEgg, selectPet, drawPet, itemColor } from '../pet/logic.js';

let busy = false;
const pet = () => activePet();
const shop = () => state.petShop;
const STAT_INFO = [
  { k: 'happy', label: 'Felicidad', emoji: '😊', color: '#FF9F43' },
  { k: 'energy', label: 'Energía', emoji: '⚡', color: '#00C48C' },
  { k: 'hygiene', label: 'Higiene', emoji: '🫧', color: '#00B8D9' },
  { k: 'rest', label: 'Descanso', emoji: '💤', color: '#A66CFF' },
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
    if (!room()) return;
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
    w.innerHTML = drawPet(pet(), { headphones: true });
    w.classList.add('sway');
    const h = petPoint(100, 50);
    ['🎵', '🎶', '🎵', '🎶', '🎵', '🎶'].forEach((n, i) => floatUp(n, h.x + (i % 2 ? 60 : -60), h.y, i * 550, 1800));
    await wait(4200);
    w.classList.remove('sway');
    w.innerHTML = drawPet(pet());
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


// ---------- Pagar y usar ----------
const canAfford = (it) => (it.diamonds ? state.wallet.diamonds >= it.diamonds : state.wallet.coins >= (it.coins || 0));
function pay(it) {
  if (!canAfford(it)) {
    toast(it.diamonds ? `Te faltan ${it.diamonds - state.wallet.diamonds} 💎 · ¡sigue estudiando!` : `Te faltan ${it.coins - state.wallet.coins} 🪙 · ¡sigue estudiando!`);
    return false;
  }
  if (it.diamonds) state.wallet.diamonds -= it.diamonds; else state.wallet.coins -= it.coins || 0;
  return true;
}

/** Comida, juguetes y cuidados: se pagan y se usan al momento. */
function useItem(id) {
  if (busy) return;
  const it = ITEMS[id];
  const p = pet();
  if (it.oncePerHour && Date.now() - (p.lastNap || 0) < 3600e3) {
    const left = Math.ceil((3600e3 - (Date.now() - p.lastNap)) / 60000);
    toast(`${p.name} ya durmió hace poco. Otra siesta en ${left} min 😴`);
    return;
  }
  if (!pay(it)) return;
  if (it.oncePerHour) p.lastNap = Date.now();
  applyEffect({ ...it.effect, happy: (it.effect.happy || 0) + 3 });
  save();
  refreshWallet();
  run(it.kind === 'food' ? 'eat' : it.anim, it).then(refreshBars);
}

function refreshBars() { const box = document.getElementById('bars'); if (box) box.innerHTML = barsHtml(); }
function refreshWallet() { document.querySelectorAll('.wallet').forEach((w) => (w.innerHTML = `<span>🪙 <b>${state.wallet.coins}</b></span><span>💎 <b>${state.wallet.diamonds}</b></span>`)); }

/** Hoja con artículos que se usan al momento (comida o juguetes). */
function useSheet(title, kinds) {
  const list = Object.entries(ITEMS).filter(([, it]) => kinds.includes(it.kind));
  openSheet({
    title,
    html: `<div class="wallet center"><span>🪙 <b>${state.wallet.coins}</b></span><span>💎 <b>${state.wallet.diamonds}</b></span></div>
      <div class="shop-grid">${list.map(([id, it]) => `<button class="shop-item tap ${canAfford(it) ? '' : 'poor'}" data-use="${id}"><div class="shop-emoji">${it.emoji}</div>
        <div class="shop-name">${esc(it.name)}</div><div class="price">${priceLabel(it)}</div></button>`).join('')}</div>
      <p class="muted small center">Ganas monedas estudiando (1 cada 4 min) y con tus notas.</p>`,
    onMount(sheet, close) {
      sheet.querySelectorAll('[data-use]').forEach((b) => (b.onclick = () => {
        if (!canAfford(ITEMS[b.dataset.use])) { pay(ITEMS[b.dataset.use]); return; }
        close(); setTimeout(() => useItem(b.dataset.use), 280);
      }));
    },
  });
}

// ---------- Tienda: ropa, pelaje y decoración (se compran una vez) ----------
function buyOrToggle(id) {
  const it = ITEMS[id];
  const p = pet();
  const owned = shop().owned.includes(id);
  if (!owned) {
    if (!pay(it)) return false;
    shop().owned.push(id);
    toast(`¡Compraste ${it.emoji} ${it.name}!`);
    applyEffect({ happy: 5 });
  }
  if (it.kind === 'clothes') p.outfit[it.slot] = owned && p.outfit[it.slot] === id ? null : id;
  else if (it.kind === 'fur') p.fur = owned && p.fur === it.fur ? 'natural' : it.fur;
  else if (it.kind === 'decor') {
    const placed = shop().decor.find((d) => d.item === id);
    if (owned && placed) shop().decor = shop().decor.filter((d) => d !== placed);
    else if (!placed) shop().decor.push({ id: uid(), item: id, x: it.x ?? 50, y: it.y ?? 60 });
  }
  save();
  return true;
}

function isOn(id) {
  const it = ITEMS[id], p = pet();
  if (it.kind === 'clothes') return p.outfit[it.slot] === id;
  if (it.kind === 'fur') return (p.fur || 'natural') === it.fur;
  if (it.kind === 'decor') return shop().decor.some((d) => d.item === id);
  return false;
}

export function openShop(kind = 'clothes') {
  let current = kind;
  let colorFor = null;
  const body = () => {
    const items = Object.entries(ITEMS).filter(([, it]) => it.kind === current);
    const groups = current === 'clothes' ? Object.keys(SLOT_LABEL).map((slot) => [SLOT_LABEL[slot], items.filter(([, it]) => it.slot === slot)]) : [[null, items]];
    return `
    <div class="dress-preview">${drawPet(pet())}</div>
    <div class="wallet center"><span>🪙 <b>${state.wallet.coins}</b></span><span>💎 <b>${state.wallet.diamonds}</b></span></div>
    <div class="segmented">${Object.entries(KIND_LABEL).map(([k, l]) => `<button type="button" class="${k === current ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
    ${groups.map(([label, list]) => `${label ? `<div class="form-section">${label}</div>` : ''}<div class="shop-grid">${list.map(([id, it]) => {
      const owned = shop().owned.includes(id) || (!it.coins && !it.diamonds);
      const on = isOn(id);
      return `<div class="shop-item ${on ? 'on' : ''}">
        <button class="shop-tap" data-buy="${id}"><div class="shop-emoji">${it.emoji}</div><div class="shop-name">${esc(it.name)}</div>
        <div class="price">${owned ? (on ? (it.kind === 'decor' ? 'Colocado ✓' : 'Puesto ✓') : it.kind === 'decor' ? 'Colocar' : 'Ponérselo') : priceLabel(it)}</div></button>
        ${it.kind === 'clothes' && owned ? `<button class="color-dot" data-color="${id}" style="--c:${itemColor(id)}" aria-label="Cambiar color"></button>` : ''}
      </div>`;
    }).join('')}</div>`).join('')}
    ${colorFor ? `<div class="card pad"><div class="form-section">Color de ${esc(ITEMS[colorFor].name)}</div><div class="swatches">${PALETTE.map((c) => `<button type="button" class="swatch" style="--c:${c}" data-pick="${c}"></button>`).join('')}
      <label class="swatch custom"><input type="color" value="${itemColor(colorFor)}" data-pickc></label></div><button class="btn plain small" data-reset>Color original</button></div>` : ''}
    <p class="muted small center">Lo que compras es para toda tu colección. Nunca se usa dinero real.</p>`;
  };
  openSheet({
    title: '🛍️ Tienda',
    html: `<div class="shop">${body()}</div>`,
    onMount(sheet) {
      const box = sheet.querySelector('.shop');
      const redraw = () => { box.innerHTML = body(); bind(); };
      const bind = () => {
        box.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { current = b.dataset.k; colorFor = null; redraw(); }));
        box.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { if (buyOrToggle(b.dataset.buy)) redraw(); }));
        box.querySelectorAll('[data-color]').forEach((b) => (b.onclick = () => { colorFor = b.dataset.color; redraw(); box.querySelector('.swatches')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }));
        box.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => { shop().colors[colorFor] = b.dataset.pick; save(); redraw(); }));
        const custom = box.querySelector('[data-pickc]');
        if (custom) custom.onchange = () => { shop().colors[colorFor] = custom.value; save(); redraw(); };
        box.querySelector('[data-reset]')?.addEventListener('click', () => { delete shop().colors[colorFor]; save(); redraw(); });
      };
      bind();
    },
    onClose: () => rerender(),
  });
}

// ---------- Colección y huevos ----------
function collectionSheet() {
  const free = shop().freeEggs;
  openSheet({
    title: '🐾 Mi colección',
    html: `<div class="collection">${state.pets.map((p) => {
      const sp = p.hatched ? SPECIES[p.species] : null;
      return `<button class="coll-item ${p.id === pet().id ? 'on' : ''}" data-sel="${p.id}"><div class="coll-art">${drawPet(p)}</div>
        <b>${esc(p.name)}</b><small>${sp ? `${sp.name} · ${STAGES[p.stage]}` : 'Huevo'}</small>
        ${sp ? `<small style="color:${RARITY[sp.rarity].color}">${RARITY[sp.rarity].stars}</small>` : ''}</button>`;
    }).join('')}</div>
      <div class="card pad center"><b>¿Otro huevo?</b><p class="muted small">${free ? `Tienes ${free} huevo${free > 1 ? 's' : ''} gratis por evolucionar a un compañero 🎉` : `Cuesta ${EGG_PRICE_DIAMONDS} 💎 · o gana uno gratis cuando un compañero llegue a Evolucionado.`}</p>
      <button class="btn ${canGetNewEgg() ? 'primary' : 'secondary'}" data-egg>🥚 ${free ? 'Recibir huevo gratis' : `Comprar huevo (${EGG_PRICE_DIAMONDS} 💎)`}</button></div>
      <div class="form-section">Especies descubiertas</div>
      <div class="species-grid">${Object.entries(SPECIES).map(([id, s]) => {
        const got = state.pets.some((p) => p.species === id);
        return `<span class="${got ? '' : 'locked'}" title="${s.name}" style="--c:${RARITY[s.rarity].color}">${got ? s.emoji : '❔'}<small>${RARITY[s.rarity].label}</small></span>`;
      }).join('')}</div>
      <p class="muted small center">Probabilidades: ${Object.values(RARITY).map((r) => `${r.label} ${r.chance} %`).join(' · ')}</p>`,
    onMount(sheet, close) {
      sheet.querySelectorAll('[data-sel]').forEach((b) => (b.onclick = () => { selectPet(b.dataset.sel); close(); rerender(); }));
      sheet.querySelector('[data-egg]').onclick = () => {
        if (!canGetNewEgg()) { toast(`Te faltan ${EGG_PRICE_DIAMONDS - state.wallet.diamonds} 💎`); return; }
        close(); eggSheet(true);
      };
    },
  });
}

/** Elegir diseño, color y nombre del huevo. */
function eggSheet(extra = false) {
  let pattern = 0, color = EGG_COLORS[0];
  const preview = () => eggSvg(0, color, pattern);
  openSheet({
    title: extra ? 'Nuevo huevo 🥚' : 'Tu huevo mágico 🥚',
    html: `<div class="dress-preview egg-prev">${preview()}</div>
      <div class="form-section">Diseño</div><div class="chips">${EGG_PATTERNS.map((n, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-pat="${i}">${n}</button>`).join('')}</div>
      <div class="form-section">Color</div><div class="swatches">${EGG_COLORS.map((c, i) => `<button class="swatch ${i === 0 ? 'on' : ''}" style="--c:${c}" data-ec="${c}"></button>`).join('')}</div>
      <label class="field"><span>Nombre de tu compañero</span><input type="text" data-name placeholder="Ej. Lumi" maxlength="20"></label>
      <button class="btn primary block" data-go>${extra ? (shop().freeEggs ? 'Recibir huevo gratis' : `Recibir huevo (${EGG_PRICE_DIAMONDS} 💎)`) : '¡Recibir mi huevo!'}</button>
      <p class="muted small center">La especie es una sorpresa: se descubre cuando nace. ¡Hay 14 y algunas son muy raras!</p>`,
    onMount(sheet, close) {
      const prev = sheet.querySelector('.egg-prev');
      sheet.querySelectorAll('[data-pat]').forEach((b) => (b.onclick = () => { pattern = +b.dataset.pat; sheet.querySelectorAll('[data-pat]').forEach((x) => x.classList.toggle('on', x === b)); prev.innerHTML = preview(); }));
      sheet.querySelectorAll('[data-ec]').forEach((b) => (b.onclick = () => { color = b.dataset.ec; sheet.querySelectorAll('[data-ec]').forEach((x) => x.classList.toggle('on', x === b)); prev.innerHTML = preview(); }));
      sheet.querySelector('[data-go]').onclick = () => {
        const p = receiveEgg({ name: sheet.querySelector('[data-name]').value, pattern, color });
        if (!p) { toast('No te alcanzan los diamantes'); return; }
        close(); rerender(); toast(`¡${esc(p.name)} llegó a tu habitación! 🥚 Estudia 2 h para que nazca`, 4000);
      };
    },
  });
}

function nameSheet(first = false) {
  const p = pet();
  const sp = SPECIES[p.species];
  formSheet({
    title: first ? `¡Nació un ${sp.name.toLowerCase()}! ${sp.emoji}` : 'Nombre de tu compañero',
    fields: [
      ...(first ? [{ type: 'html', html: `<div class="dress-preview">${drawPet(p)}</div><p class="sheet-msg center"><b style="color:${RARITY[sp.rarity].color}">${RARITY[sp.rarity].stars} ${RARITY[sp.rarity].label}</b><br>${esc(sp.personality)}</p>` }] : []),
      { name: 'name', label: first ? '¿Le dejas su nombre o le pones otro?' : 'Nombre', value: p.name, required: true },
    ],
    onSubmit(v) { p.name = v.name; save(); rerender(); },
  });
}

// ---------- Decoración arrastrable ----------
function bindDecor(roomEl) {
  if (!ui.decorMode) return;
  roomEl.querySelectorAll('.decor').forEach((el) => {
    el.onpointerdown = (e) => {
      if (e.target.closest('[data-undecor]')) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const r = roomEl.getBoundingClientRect();
      const move = (ev) => {
        const x = clamp(((ev.clientX - r.left) / r.width) * 100, 4, 96);
        const y = clamp(((ev.clientY - r.top) / r.height) * 100, 5, 95);
        el.style.left = x + '%'; el.style.top = y + '%';
        el.dataset.x = x; el.dataset.y = y;
      };
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        const d = shop().decor.find((x) => x.id === el.dataset.decor);
        if (d && el.dataset.x) { d.x = +el.dataset.x; d.y = +el.dataset.y; save(); }
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    };
  });
  roomEl.querySelectorAll('[data-undecor]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation();
    shop().decor = shop().decor.filter((d) => d.id !== b.dataset.undecor);
    save(); rerender();
  }));
}

// ---------- Render ----------
const barsHtml = () => STAT_INFO.map((s) => {
  const v = Math.round(pet().stats[s.k]);
  return `<div class="pbar"><span>${s.emoji} ${s.label}</span><div class="bar"><i style="width:${v}%;background:${s.color}"></i></div><b>${v}%</b></div>`;
}).join('');

const roomHtml = (inner, cls = '') => `<div class="room ${cls}" id="room">
  ${shop().decor.map((d) => ITEMS[d.item] ? `<div class="decor" data-decor="${d.id}" style="left:${d.x}%;top:${d.y}%">${ITEMS[d.item].emoji}${ui.decorMode ? `<button class="undecor" data-undecor="${d.id}" aria-label="Guardar">✕</button>` : ''}</div>` : '').join('')}
  ${inner}</div>`;

function welcomeView(root) {
  root.innerHTML = `${roomHtml(`<div class="pet-stage"><div class="pet-wrap wobble">${eggSvg(0, EGG_COLORS[1], 2)}</div></div>`, 'soft')}
    <section class="card pad center welcome">
      <h2>¡Bienvenido a tu compañero de estudio! 🎓</h2>
      <p class="muted">Conoce a tu mascota virtual, un amigo que crecerá contigo mientras estudias. ✨</p>
      <ul class="how">
        <li>🥚 Recibe un huevo mágico y elige su diseño.</li>
        <li>⏱️ Estudia 2 horas y tócalo 3 veces para que nazca.</li>
        <li>🌱 Con 5 h a la semana será Joven, y con 10 h, Evolucionado.</li>
        <li>🪙 Gana monedas estudiando y con tus notas para cuidarlo y vestirlo.</li>
      </ul>
      <button class="btn primary big" data-start>Recibir mi huevo 🥚</button>
    </section>`;
  root.querySelector('[data-start]').onclick = () => eggSheet(false);
}

function eggView(root) {
  const p = pet();
  const ready = canHatch();
  root.innerHTML = `
    ${topBar()}
    ${roomHtml(`<div class="pet-stage"><div class="pet-wrap ${ready ? 'wobble' : ''}" id="pet">${drawPet(p)}</div></div>`)}
    <section class="card pad center">
      ${ready ? `<h3>¡${esc(p.name)} está por nacer! 🥚✨</h3><p data-taps>Tócalo ${3 - p.taps} ${3 - p.taps === 1 ? 'vez' : 'veces'} más para que nazca.</p>`
        : `<h3>${esc(p.name)} · huevo mágico 🥚</h3><p>Nacerá cuando completes <b>2 horas de estudio</b>.</p>
          <div class="bar big"><i style="width:${Math.min(100, (p.eggMin / HATCH_MIN) * 100)}%"></i></div>
          <p class="muted small">${Math.round(p.eggMin)} / ${HATCH_MIN} min · Puede salir cualquiera de las 14 especies</p>
          <button class="btn primary" data-study>⏱️ Ir a estudiar</button>`}
    </section>`;
  bindTop(root);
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
      w.innerHTML = drawPet(p);
      w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake');
      root.querySelector('[data-taps]').textContent = `Tócalo ${3 - p.taps} ${3 - p.taps === 1 ? 'vez' : 'veces'} más para que nazca.`;
    }
  };
}

const topBar = () => `<div class="pet-top">
  <div class="coll-strip">${state.pets.map((p) => `<button class="coll-chip ${p.id === pet().id ? 'on' : ''}" data-chip="${p.id}" aria-label="${esc(p.name)}">${p.hatched ? SPECIES[p.species].emoji : '🥚'}</button>`).join('')}
  <button class="coll-chip add" data-coll aria-label="Mi colección">＋</button></div></div>`;

function bindTop(root) {
  root.querySelectorAll('[data-chip]').forEach((b) => (b.onclick = () => { if (b.dataset.chip !== pet().id) { selectPet(b.dataset.chip); rerender(); } }));
  root.querySelector('[data-coll]').onclick = collectionSheet;
}

export function render(root) {
  const p = pet();
  if (!p) return welcomeView(root);
  if (!p.hatched) return eggView(root);
  const sp = SPECIES[p.species];
  const week = currentWeekMinutes() / 60;
  const unplaced = shop().owned.filter((id) => ITEMS[id]?.kind === 'decor' && !shop().decor.some((d) => d.item === id));
  const nap = Date.now() - (p.lastNap || 0) < 3600e3;
  root.innerHTML = `
    ${topBar()}
    ${roomHtml(`<div class="pet-stage" style="--scale:${STAGE_SCALE[p.stage]}"><div class="pet-wrap idle" id="pet">${drawPet(p)}</div></div>`, ui.decorMode ? 'decorating' : '')}
    ${ui.decorMode ? `<section class="card pad decor-tray"><b>Modo decorar</b> · arrastra los objetos para moverlos; ✕ para guardarlos
      ${unplaced.length ? `<div class="chips">${unplaced.map((id) => `<button class="chip" data-place="${id}">${ITEMS[id].emoji} ${esc(ITEMS[id].name)}</button>`).join('')}</div>` : '<p class="muted small">Compra más decoración en la tienda.</p>'}
      <div class="btn-row"><button class="btn secondary" data-shopdecor>🛍️ Tienda</button><button class="btn primary" data-donedecor>Listo</button></div></section>` : ''}
    <section class="card pet-card">
      <div class="pet-title"><button class="link-plain" data-rename><b>${esc(p.name)}</b> ✏️</button>
        <span class="pill-mini" style="--c:${RARITY[sp.rarity].color}">${sp.emoji} ${sp.name} · <b style="color:${RARITY[sp.rarity].color}">${RARITY[sp.rarity].stars}</b></span></div>
      <div class="muted small">${STAGES[p.stage]} · ${petMood()} · Esta semana: ${week.toFixed(1).replace('.', ',')} h${p.stage < 3 ? ` (próxima etapa: ${STAGE_HOURS[p.stage < 2 ? 2 : 3]} h)` : ''}</div>
      <div class="muted small personality">${esc(sp.personality)}</div>
      <div id="bars">${barsHtml()}</div>
    </section>
    <div class="actions">
      ${[
        ['food', '🍎', 'Comer', ''], ['toy', '🧶', 'Jugar', ''], ['bano', '🧽', 'Bañar', '5 🪙'], ['cepillado', '🪥', 'Cepillar', '2 🪙'],
        ['musica', '🎧', 'Música', '3 🪙'], ['siesta', '🛏️', 'Siesta', nap ? 'Descansando' : 'Gratis'], ['shop', '👕', 'Vestir', ''], ['decor', '🖼️', 'Decorar', ''], ['coll', '🐾', 'Colección', ''],
      ].map(([a, e, l, sub]) => `<button class="action" data-a="${a}"><span>${e}</span>${l}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}
    </div>
    <p class="muted small center">Las barras bajan muy despacio y nunca de 30 %: tu compañero nunca se enferma.<br>Estudia ${STAGE_HOURS[2]} h a la semana para que sea Joven y ${STAGE_HOURS[3]} h para que Evolucione.</p>`;

  bindTop(root);
  bindDecor(root.querySelector('#room'));
  root.querySelector('#pet').onclick = () => {
    if (busy || ui.decorMode) return;
    const w = petWrap(); w.classList.remove('jump'); void w.offsetWidth; w.classList.add('jump');
    const h = petPoint(100, 40); floatUp('💗', h.x, h.y);
    if (!p.lastPat || Date.now() - p.lastPat > 60000) { p.lastPat = Date.now(); applyEffect({ happy: 2 }); save(); refreshBars(); }
  };
  root.querySelector('[data-rename]').onclick = () => nameSheet(false);
  root.querySelectorAll('[data-place]').forEach((b) => (b.onclick = () => {
    const it = ITEMS[b.dataset.place];
    shop().decor.push({ id: uid(), item: b.dataset.place, x: it.x ?? 50, y: it.y ?? 60 });
    save(); rerender();
  }));
  root.querySelector('[data-donedecor]')?.addEventListener('click', () => { ui.decorMode = false; rerender(); });
  root.querySelector('[data-shopdecor]')?.addEventListener('click', () => openShop('decor'));
  root.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
    if (busy) return;
    const a = b.dataset.a;
    if (a === 'food') return useSheet('🍎 ¿Qué le das de comer?', ['food']);
    if (a === 'toy') return useSheet('🧸 ¿Con qué juegan?', ['toy']);
    if (a === 'shop') return openShop('clothes');
    if (a === 'coll') return collectionSheet();
    if (a === 'decor') { ui.decorMode = true; rerender(); window.scrollTo(0, 0); return; }
    useItem(a);
  }));
}
