// Modo concentración: por un rato, auriculares puestos y avisos en silencio.
// La hora de fin viaja en la Presence del canal "office" (sin base de datos) y se recuerda en este navegador,
// así sigue corriendo si se recarga la página.
import { AVAILABILITY } from './game/availability.js';

export const FOCUS_MINUTES = [15, 25, 45, 60, 90];
export const MAX_MINUTES = 180;
const MAX_MS = MAX_MINUTES * 60000;
const KEY = 'aunara.focus';

/** Hora de fin válida (ms) o null: si ya pasó, o si es disparatada, es como si no estuviera. */
export function cleanFocus(until) {
  const left = Number.isFinite(until) ? until - Date.now() : 0;
  return left > 0 && left <= MAX_MS + 60000 ? until : null; // un minuto de margen, por si los relojes no coinciden
}

const clock = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const focusHour = (until) => clock.format(until);

/** Lo que ven los demás: la disponibilidad o, mientras dure, "Concentrado hasta las 15:30". */
export function shownState(avail, until) {
  if (!cleanFocus(until)) return AVAILABILITY[avail];
  const [short, end] = ['Concentrado', `hasta las ${focusHour(until)}`];
  return { label: `${short} ${end}`, short, end, color: '#b98cff', ink: '#6a35c9' };
}

// { until, missed }: missed es lo que llegó mientras tanto, por tipo: [{ id, name }] de quién
export function loadFocus(userId) {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return v?.user === userId && cleanFocus(v.until) ? { until: v.until, missed: Object.fromEntries(Object.entries(v.missed ?? {}).filter(([, l]) => Array.isArray(l))) } : null;
  } catch { return null; }
}
export function saveFocus(userId, focus) {
  if (focus) localStorage.setItem(KEY, JSON.stringify({ user: userId, ...focus })); else localStorage.removeItem(KEY);
}

const KINDS = { // lo que llegó mientras tanto: uno, varios
  dm: ['mensaje privado', 'mensajes privados'],
  mention: ['mención', 'menciones'],
  call: ['llamada perdida', 'llamadas perdidas'],
  duel: ['invitación a jugar', 'invitaciones a jugar'],
  board: ['anuncio nuevo', 'anuncios nuevos'],
  note: ['notita', 'notitas'],
};
const list = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}` : parts[0] ?? '');
/** "Ana (2) y Leo" */
function people(from) {
  const times = new Map();
  for (const { id, name } of from) if (name) times.set(id, { name, n: (times.get(id)?.n ?? 0) + 1 });
  return list([...times.values()].map(({ name, n }) => (n > 1 && times.size > 1 ? `${name} (${n})` : name)));
}
/** "2 mensajes privados de Ana y 1 llamada perdida de Leo", o '' si no llegó nada. names: false para no decir de quién. */
export function missedText(missed, { names = true } = {}) {
  return list(Object.entries(KINDS).filter(([k]) => missed[k]?.length).map(([k, [one, many]]) => {
    const n = missed[k].length, who = names && people(missed[k]);
    return `${n} ${n === 1 ? one : many}${who ? ` de ${who}` : ''}`;
  }));
}
