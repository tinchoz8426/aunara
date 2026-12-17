// Avisos del navegador (Notification API): sólo cuando no estás mirando AUNARA.
// Funcionan mientras la pestaña está abierta, aunque esté de fondo o minimizada.

const KEY = 'aunara.notify'; // 'on' | 'off' | 'later' (cerró la pregunta)

const pref = () => localStorage.getItem(KEY);

/** 'unsupported' | 'blocked' (lo negó en el navegador) | 'ask' (nunca eligió) | 'on' | 'off' */
export function notifyState() {
  if (typeof Notification === 'undefined' || !window.isSecureContext) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  if (Notification.permission === 'granted') return pref() === 'off' ? 'off' : 'on';
  return pref() ? 'off' : 'ask';
}

/** Tiene que llamarse desde un click: el navegador pide permiso. */
export async function enableNotifications() {
  if (Notification.permission === 'default') await Notification.requestPermission();
  if (Notification.permission === 'granted') localStorage.setItem(KEY, 'on');
  return notifyState();
}

export function disableNotifications(later = false) {
  localStorage.setItem(KEY, later ? 'later' : 'off');
  return notifyState();
}

let quiet = false;
/** Modo concentración: mientras dure no sale ningún aviso (salvo los `force`). */
export const setQuiet = (on) => { quiet = on; };

export const isAway = () => document.hidden || !document.hasFocus();

/** Muestra un aviso (los del mismo `tag` se reemplazan). Devuelve la notificación o null. */
export function notify(title, { body = '', tag, sticky = false, force = false, silent = false, onClick } = {}) {
  if (notifyState() !== 'on' || (!force && (quiet || !isAway()))) return null;
  try {
    const n = new Notification(title, {
      body: body.length > 140 ? `${body.slice(0, 139)}…` : body,
      tag, renotify: Boolean(tag), requireInteraction: sticky, silent: silent || null, icon: '/apple-touch-icon.png', lang: 'es',
    });
    n.onclick = () => { window.focus(); n.close(); onClick?.(); };
    return n;
  } catch { return null; } // Chrome en Android no las permite sin service worker
}
