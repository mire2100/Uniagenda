// Navegación entre pestañas y estado temporal de la interfaz (no se guarda).
import { todayKey } from './utils.js';

export const ui = {
  tab: 'hoy',
  pMode: 'dia', // pendientes: dia | semana | mes
  pDate: todayKey(),
  hDay: null, // horario: día seleccionado (0-6) o null = semana completa
  hWeekOffset: 0,
  notasSeg: 'materias', // materias | examenes
  subjectId: null,
  estSeg: 'timer', // timer | mascota
  decorMode: false,
};

let renderFn = () => {};
export const setRenderer = (fn) => (renderFn = fn);
export const rerender = () => renderFn();

export function go(tab, extra = {}) {
  Object.assign(ui, extra);
  ui.tab = tab;
  if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab);
  renderFn();
  window.scrollTo(0, 0);
}
