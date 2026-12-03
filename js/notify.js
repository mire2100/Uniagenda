// Notificaciones web y recordatorios de pendientes.
// Importante: sin un servidor, el navegador solo puede avisar mientras la app está abierta
// (o recién abierta). En iPhone las notificaciones web funcionan solo si la app está
// agregada a la pantalla de inicio (iOS 16.4 o superior).
import { state, save, getType, getSubject } from './store.js';
import { toast } from './ui.js';
import { parseD, toMin, esc, todayKey, fmtDateShort } from './utils.js';

export const notifSupported = () => 'Notification' in window;
export const notifAllowed = () => notifSupported() && Notification.permission === 'granted';

export async function askNotifPermission() {
  if (!notifSupported()) {
    toast('Este navegador no permite notificaciones. En iPhone: agrega la app a tu pantalla de inicio primero.', 4500);
    return false;
  }
  const r = await Notification.requestPermission();
  if (r === 'granted') toast('Notificaciones activadas ✅');
  return r === 'granted';
}

export async function notify(title, body, tag) {
  if (!notifAllowed()) return false;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) { await reg.showNotification(title, { body, tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }); return true; }
    new Notification(title, { body, tag, icon: 'icons/icon-192.png' });
    return true;
  } catch (e) { return false; }
}

export const REMINDER_OPTIONS = [
  { value: '', label: 'Sin recordatorio' },
  { value: '0', label: 'A la hora' },
  { value: '15', label: '15 min antes' },
  { value: '30', label: '30 min antes' },
  { value: '60', label: '1 hora antes' },
  { value: '120', label: '2 horas antes' },
  { value: '1440', label: '1 día antes' },
  { value: '2880', label: '2 días antes' },
  { value: '10080', label: '1 semana antes' },
];

/** Revisa recordatorios pendientes y avisa los que ya tocaron (hasta 12 h tarde). */
export function checkReminders() {
  const now = Date.now();
  let changed = false;
  for (const t of state.tasks) {
    if (t.done || t.reminder === '' || t.reminder == null) continue;
    const base = parseD(t.date);
    const m = toMin(t.time) ?? 8 * 60;
    base.setMinutes(m);
    const at = base.getTime() - Number(t.reminder) * 60000;
    const key = `${t.id}|${t.date}|${t.time}|${t.reminder}`;
    if (state.notified[key]) continue;
    if (now >= at && now - at < 12 * 3600e3) {
      state.notified[key] = now;
      changed = true;
      const ty = getType(t.typeId);
      const sub = t.subjectId ? getSubject(t.subjectId) : null;
      const when = t.time ? ` a las ${t.time}` : '';
      const body = [sub && !ty.personal ? `${sub.emoji || ''} ${sub.name}` : ty.name, `${ty.presents ? 'Es' : 'Vence'} ${t.date === todayKey() ? 'hoy' : fmtDateShort(parseD(t.date))}${when}`, t.place ? `📍 ${t.place}` : ''].filter(Boolean).join(' · ');
      notify(`${ty.emoji} ${t.title}`, body, key);
      toast(`⏰ ${esc(ty.emoji + ' ' + t.title)}${when}`, 5000);
    }
  }
  if (changed) save();
}
