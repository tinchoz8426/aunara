// Notitas en el escritorio: un papelito pegado en la mesa de alguien (tabla desk_notes).
import { supabase } from './supabaseClient.js';

export const DESK_NOTE_MAX = 200;

/** Quiénes tienen papelitos y cuántos: Map id -> cantidad. Lo ven todos; el texto no. null si falta la migración o falló. */
export async function fetchNoteMarks() {
  const { data, error } = await supabase.rpc('desk_note_marks');
  if (error) {
    console.warn('No se pudieron leer las notitas (¿falta la migración?):', error.message);
    return null;
  }
  return new Map((data ?? []).map((r) => [r.recipient, r.notes]));
}

/** Las que me dejaron, de la más vieja a la más nueva. null si falló. */
export async function fetchMyNotes(me) {
  const { data, error } = await supabase.from('desk_notes')
    .select('id, sender, body, created_at').eq('recipient', me).order('created_at', { ascending: true });
  return error ? null : data;
}

/** Deja una notita. Devuelve el texto del error, o null si salió bien. */
export async function leaveNote(to, body) {
  const { error } = await supabase.rpc('leave_desk_note', { p_to: to, p_body: body });
  if (!error) return null;
  return /entre 1 y|notitas|lleno|No se puede/.test(error.message) ? error.message : 'No se pudo dejar la notita. Probá de nuevo.';
}

export async function removeNote(id) {
  const { error } = await supabase.rpc('remove_desk_note', { p_id: id });
  return !error;
}

/** "hoy 15:30", "ayer 9:05", "lun 18:00" o "3/12" */
export function noteWhen(iso, now = new Date()) {
  const d = new Date(iso), days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
  const time = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  if (days <= 0) return `hoy ${time}`;
  if (days === 1) return `ayer ${time}`;
  if (days < 7) return `${d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')} ${time}`;
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric' });
}
