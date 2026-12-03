// Ajustes: nombre, apariencia (color de acento), notas, tipos, notificaciones y copias de seguridad.
import { state, save, replaceState, resetAll } from '../store.js';
import { go, rerender } from '../router.js';
import { toast, PALETTE } from '../ui.js';
import { esc, todayKey } from '../utils.js';
import { applyTheme } from '../theme.js';
import { openTypesEditor } from './pendientes.js';
import { askName } from './hoy.js';
import { notifSupported, notifAllowed, askNotifPermission } from '../notify.js';

export const APP_VERSION = '0.2.0';
export const REPO_URL = 'https://github.com/mire2100/Uniagenda';

async function exportBackup() {
  const data = JSON.stringify(state, null, 2);
  const name = `uniagenda-copia-${todayKey()}.json`;
  const file = new File([data], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Copia de UniAgenda' });
      toast('Copia lista ✅ Guárdala en Archivos, Drive o envíatela.');
      return;
    }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('Copia descargada ✅');
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== 'object' || !('subjects' in data || 'tasks' in data)) throw new Error('formato');
      if (!confirm('Esto reemplazará TODOS los datos actuales de este dispositivo por los de la copia. ¿Continuar?')) return;
      replaceState(data);
      applyTheme();
      rerender();
      toast('Copia restaurada ✅');
    } catch (e) {
      toast('Ese archivo no parece una copia de UniAgenda 😕');
    }
  };
  reader.readAsText(file);
}

export function render(root) {
  const pr = state.profile;
  const st = state.settings;
  root.innerHTML = `
    <button class="back" data-back>‹ Hoy</button>
    <header class="large-title"><h1>Ajustes</h1></header>

    <h2 class="section-title">Perfil</h2>
    <section class="card"><button class="list-row" data-name><span class="grow">Nombre</span><span class="muted">${esc(pr.name || 'Sin nombre')}</span><span class="chev">›</span></button></section>

    <h2 class="section-title">Apariencia</h2>
    <section class="card pad">
      <div class="form-section">Color de acento</div>
      <div class="swatches big">${PALETTE.map((c) => `<button class="swatch ${c.toLowerCase() === pr.accent.toLowerCase() ? 'on' : ''}" style="--c:${c}" data-accent="${c}" aria-label="Acento ${c}"></button>`).join('')}
        <label class="swatch custom" title="Elegir otro color"><input type="color" value="${pr.accent}" data-accent-custom></label></div>
      <div class="accent-preview"><button class="btn primary">Botón de ejemplo</button><span class="accent-text">Texto de acento</span></div>
      <div class="form-section">Tema</div>
      <div class="segmented" data-seg="theme">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([v, l]) => `<button class="${pr.theme === v ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>
    </section>

    <h2 class="section-title">Calificaciones</h2>
    <section class="card">
      <div class="list-row"><span class="grow">Escala</span><span class="chips">${[5, 10, 20, 100].map((n) => `<button class="chip ${st.scaleMax === n ? 'on' : ''}" data-scale="${n}">0–${n}</button>`).join('')}</span></div>
      <label class="list-row"><span class="grow">Nota máxima</span><input class="inline-input" type="number" inputmode="decimal" data-set="scaleMax" value="${st.scaleMax}"></label>
      <label class="list-row"><span class="grow">Aprobado con</span><input class="inline-input" type="number" inputmode="decimal" data-set="passMark" value="${st.passMark}"></label>
    </section>

    <h2 class="section-title">Pendientes</h2>
    <section class="card"><button class="list-row" data-types><span class="grow">Tipos de pendiente</span><span class="muted">${state.types.map((t) => t.emoji).join(' ')}</span><span class="chev">›</span></button></section>

    <h2 class="section-title">Notificaciones</h2>
    <section class="card">
      <button class="list-row" data-notif><span class="grow">Avisos de recordatorios y del cronómetro</span><span class="muted">${!notifSupported() ? 'No disponible' : notifAllowed() ? 'Activadas ✅' : 'Activar'}</span></button>
      <div class="pad muted small">En iPhone las notificaciones solo funcionan si agregaste UniAgenda a tu pantalla de inicio (iOS 16.4 o superior). Los avisos llegan mientras la app está abierta o al volver a abrirla.</div>
    </section>

    <h2 class="section-title">Tus datos</h2>
    <section class="card">
      <button class="list-row" data-export><span class="grow">📤 Exportar copia de seguridad</span><span class="chev">›</span></button>
      <label class="list-row"><span class="grow">📥 Importar copia de seguridad</span><input type="file" accept="application/json,.json" data-import hidden><span class="chev">›</span></label>
      <div class="pad muted small">Tus datos se guardan solo en este dispositivo (no hay cuentas). Haz una copia de vez en cuando y guárdala en Archivos o Drive.
        <br><b>Ojo en iPhone:</b> Safari y la app de la pantalla de inicio guardan datos por separado. Para pasar tus datos, exporta en uno e importa en el otro.</div>
      <button class="list-row danger" data-reset><span class="grow">Borrar todos los datos</span></button>
    </section>

    <h2 class="section-title">Acerca de</h2>
    <section class="card pad small">
      <b>UniAgenda</b> versión ${APP_VERSION} · Planificador para estudiantes de medicina.<br>
      Proyecto de código abierto: ¿ideas o errores? Escríbelos en <a href="${REPO_URL}/issues" target="_blank" rel="noopener">GitHub</a>.
    </section>`;

  root.querySelector('[data-back]').onclick = () => go('hoy');
  root.querySelector('[data-name]').onclick = askName;
  root.querySelectorAll('[data-accent]').forEach((b) => (b.onclick = () => { pr.accent = b.dataset.accent; save(); applyTheme(); rerender(); }));
  const custom = root.querySelector('[data-accent-custom]');
  custom.oninput = () => { pr.accent = custom.value; applyTheme(); };
  custom.onchange = () => { save(); rerender(); };
  root.querySelectorAll('[data-seg=theme] button').forEach((b) => (b.onclick = () => { pr.theme = b.dataset.v; save(); applyTheme(); rerender(); }));
  root.querySelectorAll('[data-set]').forEach((inp) => (inp.onchange = () => {
    const v = parseFloat(String(inp.value).replace(',', '.'));
    if (!(v > 0)) { toast('Escribe un número válido'); inp.value = st[inp.dataset.set]; return; }
    st[inp.dataset.set] = v; save(); toast('Guardado ✅');
  }));
  root.querySelectorAll('[data-scale]').forEach((b) => (b.onclick = () => {
    const n = +b.dataset.scale;
    st.passMark = Math.round((st.passMark / st.scaleMax) * n * 100) / 100;
    st.scaleMax = n; save(); rerender(); toast(`Escala 0–${n} · aprobado con ${String(st.passMark).replace('.', ',')}`);
  }));
  root.querySelector('[data-types]').onclick = openTypesEditor;
  root.querySelector('[data-notif]').onclick = async () => { if (!notifAllowed()) { await askNotifPermission(); rerender(); } };
  root.querySelector('[data-export]').onclick = exportBackup;
  root.querySelector('[data-import]').onchange = (e) => { const f = e.target.files[0]; if (f) importBackup(f); e.target.value = ''; };
  root.querySelector('[data-reset]').onclick = () => {
    if (!confirm('¿Borrar TODO? Materias, notas, pendientes, mascota… No se puede deshacer.')) return;
    if (!confirm('¿Seguro? Te recomendamos exportar una copia primero.')) return;
    resetAll(); applyTheme(); go('hoy'); toast('Datos borrados');
  };
}
