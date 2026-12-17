// Parte del día: una línea por persona y por día (tabla daily_notes).
import { supabase } from './supabaseClient.js';

export const NOTE_MAX = 140;
const TZ = 'America/Argentina/Buenos_Aires'; // igual que set_daily_note() en la BD

/** Día en Argentina como 'YYYY-MM-DD' (daysAgo días atrás). */
export const dayAR = (daysAgo = 0) => new Date(Date.now() - daysAgo * 86400000).toLocaleDateString('en-CA', { timeZone: TZ });

/** "lun", "mar"... de un 'YYYY-MM-DD' */
export const weekday = (day) => new Date(`${day}T12:00:00Z`).toLocaleDateString('es-AR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '');

/** Partes de los últimos días, del más nuevo al más viejo. null si falta la migración o falló. */
export async function fetchNotes() {
  const { data, error } = await supabase.from('daily_notes')
    .select('user_id, day, body, updated_at').gte('day', dayAR(4)).order('day', { ascending: false });
  if (error) {
    console.warn('No se pudieron leer los partes del día (¿falta la migración?):', error.message);
    return null;
  }
  return data;
}

/** El de hoy y el último anterior de una persona: { today, prev } (cada uno puede ser undefined). */
export function notesOf(notes, id, today) {
  const mine = (notes ?? []).filter((n) => n.user_id === id);
  return { today: mine.find((n) => n.day === today), prev: mine.find((n) => n.day < today) };
}
