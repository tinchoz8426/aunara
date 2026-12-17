// Cartelera de la recepción: anuncios de los admins, cumpleaños e ingresos nuevos.
import { supabase } from './supabaseClient.js';
import { dayAR } from './dailyNotes.js';

export const TITLE_MAX = 80;
export const BODY_MAX = 600;
export const NEW_DAYS = 14; // cuánto tiempo se muestra un ingreso nuevo
export const BIRTHDAY_DAYS = 30; // cumpleaños de los próximos días
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const DAY = 86400000;
const utc = (day) => Date.parse(`${day}T00:00:00Z`);

/** { announcements, birthdays, joined }. null si falta la migración o falló. */
export async function fetchBoard() {
  const [a, b, j] = await Promise.all([
    supabase.from('announcements').select('id, author, title, body, pinned, expires_on, created_at').order('id', { ascending: false }),
    supabase.from('birthdays').select('user_id, month, day'),
    supabase.from('profiles').select('id, created_at').gte('created_at', new Date(Date.now() - NEW_DAYS * DAY).toISOString()).order('created_at', { ascending: false }),
  ]);
  const error = a.error || b.error || j.error;
  if (error) {
    console.warn('No se pudo leer la cartelera (¿falta la migración?):', error.message);
    return null;
  }
  return { announcements: a.data, birthdays: b.data, joined: j.data };
}

/** Días que faltan para el próximo cumpleaños (0 = hoy). El 29/2 se festeja el 28 si el año no es bisiesto. */
export function daysUntil({ month, day }, today) {
  const year = Number(today.slice(0, 4));
  const on = (y) => {
    const last = new Date(Date.UTC(y, month, 0)).getUTCDate();
    return Date.UTC(y, month - 1, Math.min(day, last));
  };
  const at = on(year) >= utc(today) ? on(year) : on(year + 1);
  return Math.round((at - utc(today)) / DAY);
}

export const isExpired = (a, today) => Boolean(a.expires_on) && a.expires_on < today;

/** Lo que se muestra hoy: anuncios (fijados primero; los vencidos, sólo a los admins), próximos cumpleaños e ingresos. */
export function boardView(board, today, isAdmin) {
  if (!board) return { announcements: [], birthdays: [], joined: [] };
  const rank = (a) => (isExpired(a, today) ? 2 : a.pinned ? 0 : 1);
  return {
    announcements: board.announcements.filter((a) => isAdmin || !isExpired(a, today)).sort((a, b) => rank(a) - rank(b) || b.id - a.id),
    birthdays: board.birthdays.map((b) => ({ ...b, in: daysUntil(b, today) }))
      .filter((b) => b.in <= BIRTHDAY_DAYS).sort((a, b) => a.in - b.in),
    joined: board.joined.filter((p) => utc(today) - utc(dayOf(p.created_at)) <= NEW_DAYS * DAY),
  };
}

/** Día en Argentina de una fecha de la base. */
export const dayOf = (iso) => dayAR((Date.now() - Date.parse(iso)) / DAY);

// ---------- Novedades sin leer (se recuerda en este navegador) ----------
const key = (me) => `aunara.board.${me}`;

/** Identificador de cada novedad, sin las propias. */
export function newsKeys(view, me, today) {
  return [
    ...view.announcements.filter((a) => a.author !== me && !isExpired(a, today)).map((a) => `a${a.id}`),
    ...view.birthdays.filter((b) => b.in === 0 && b.user_id !== me).map((b) => `b${b.user_id}:${today}`),
    ...view.joined.filter((p) => p.id !== me).map((p) => `n${p.id}`),
  ];
}
export function loadSeen(me) {
  try { return new Set(JSON.parse(localStorage.getItem(key(me))) ?? []); } catch { return new Set(); }
}
export function saveSeen(me, keys) {
  localStorage.setItem(key(me), JSON.stringify(keys));
  return new Set(keys);
}
