// Ajustes de la oficina: los cambia un admin desde "Empleados" y valen para todos (tabla office_settings, de una sola fila).
import { supabase } from './supabaseClient.js';

export const DEFAULTS = { cat: true, dog: true };

/** { cat, dog } (mascotas activas), o null si falta la migración o falló. */
export async function fetchSettings() {
  const { data, error } = await supabase.from('office_settings').select('cat, dog').maybeSingle();
  if (error) console.warn('No se pudieron leer los ajustes (¿falta la migración?):', error.message);
  return error || !data ? null : data;
}

/** Guarda los cambios. Devuelve un mensaje de error, o null si salió bien. */
export async function saveSettings(changes) {
  const { data, error } = await supabase.from('office_settings').update(changes).eq('id', true).select('cat, dog');
  if (error) return error.message;
  return data?.length ? null : 'Sólo un admin puede cambiarlo';
}
