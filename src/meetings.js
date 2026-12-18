// Enlace de reunión de cada sala (Meet, Teams, Zoom u otro). Los carga un admin; se guardan en office_settings.meetings
// como { sala: enlace }. Los límites están también en valid_meetings(), en la base.
import { SECTORS, SHARE_ROOMS } from './game/map.js';

/** Las salas que pueden tener enlace: [{ id, name, icon }]. Las mismas que en valid_meetings(). */
export const MEETING_ROOMS = SECTORS.filter((s) => SHARE_ROOMS.has(s.id));
export const MAX_LINK = 1000;

// https, un dominio y, si hay, el resto. Sin usuario ni contraseña antes del dominio
const LINK = /^https:\/\/[a-z0-9.-]+\.[a-z0-9-]{2,}(:\d+)?([/?#]\S*)?$/i;

const valid = (url) => typeof url === 'string' && url.length <= MAX_LINK && LINK.test(url) && URL.canParse(url);

/** ¿Se puede guardar { sala: enlace }? Lo mismo que valid_meetings(), para la demo. */
export const validMeetings = (m) => Object.entries(m).every(([room, url]) => SHARE_ROOMS.has(room) && valid(url));

/** Lo que se pegó, listo para guardar: '' si está vacío, null si no es un enlace. Meet lo copia sin "https://". */
export function cleanLink(text) {
  const t = text.trim();
  if (!t) return '';
  const url = /^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[a-z0-9.-]+:\d/i.test(t) ? t : `https://${t}`;
  return valid(url) ? url : null;
}

const APPS = [
  ['Meet', /^meet\.google\.com$/],
  ['Teams', /^teams\.(microsoft|live)\.com$/],
  ['Zoom', /^([a-z0-9-]+\.)*zoom\.us$/],
];

/** { url, label } para el botón de la sala, o null si no hay un enlace que se pueda abrir. */
export function meetingOf(url) {
  if (!valid(url)) return null;
  const { hostname } = new URL(url);
  const app = APPS.find(([, host]) => host.test(hostname))?.[0];
  return { url, host: hostname, label: app ? `Entrar al ${app}` : 'Entrar a la reunión' };
}
