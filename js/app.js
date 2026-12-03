// Punto de entrada: pestañas, temporizadores globales y service worker.
import { state, save } from './store.js';
import { ui, setRenderer, go } from './router.js';
import { applyTheme } from './theme.js';
import { timerTick, timer } from './timer.js';
import { checkReminders } from './notify.js';
import { petTick } from './pet/logic.js';
import { toast } from './ui.js';
import * as hoy from './views/hoy.js';
import * as pendientes from './views/pendientes.js';
import * as horario from './views/horario.js';
import * as notas from './views/notas.js';
import * as estudiar from './views/estudiar.js';
import * as ajustes from './views/ajustes.js';

const VIEWS = { hoy, pendientes, horario, notas, estudiar, ajustes };
const TAB_OF = { ajustes: 'hoy' };

const view = document.getElementById('view');
const tabbar = document.getElementById('tabbar');

function render() {
  const mod = VIEWS[ui.tab] || hoy;
  view.dataset.view = ui.tab;
  try {
    mod.render(view);
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="empty"><div class="empty-emoji">😵</div><div class="empty-title">Algo salió mal</div><p>${String(e.message || e)}</p></div>`;
  }
  const active = TAB_OF[ui.tab] || ui.tab;
  tabbar.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === active));
  tabbar.querySelector('[data-tab=estudiar]').classList.toggle('running', !!(timer() && timer().running));
}
setRenderer(render);

tabbar.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => {
  if (b.dataset.tab === 'notas' && ui.tab === 'notas') ui.subjectId = null;
  go(b.dataset.tab);
}));

// Pestaña inicial según el enlace (#pendientes, #horario…)
const initial = location.hash.slice(1);
if (VIEWS[initial]) ui.tab = initial;

window.addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (VIEWS[h] && h !== ui.tab) go(h);
});

applyTheme();
const downs = petTick();
save();
render();
if (downs.length) setTimeout(() => toast('Tu mascota bajó de etapa porque una semana no juntó sus horas. ¡A estudiar para recuperarla! 💪', 5000), 800);

// Reloj global: cronómetro cada segundo, recordatorios cada 30 s, mascota cada minuto.
let n = 0;
setInterval(() => {
  timerTick();
  if (ui.tab === 'estudiar') estudiar.updateTimerDom();
  if (++n % 30 === 0) checkReminders();
  if (n % 60 === 0) { petTick(); save(); }
}, 1000);
setTimeout(checkReminders, 1500);

// Al volver a la app (desde otra app o pantalla bloqueada) se actualiza todo.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { petTick(); timerTick(); checkReminders(); save(); render(); }
});

// Service worker: permite usar la app sin internet.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller)
            toast('Hay una versión nueva de UniAgenda. Cierra y abre la app para verla ✨', 5000);
        });
      });
    }).catch(() => {});
  });
}

// Para depurar desde la consola del navegador.
window.UniAgenda = { state: () => state, save };
