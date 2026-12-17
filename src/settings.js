// Ajustes de la oficina: los cambia un admin desde "Empleados" y valen para todos (tabla office_settings, de una sola fila).
import { backend } from './backend/index.js';

export const DEFAULTS = { cat: true, dog: true, theme: 'neutral' };

/**
 * { cat, dog, theme }: mascotas activas y ambiente (src/game/seasons.js). null si falta la migración o falló.
 * Con una base de una versión anterior, que todavía no tiene ambientes, theme viene sin definir.
 */
export async function fetchSettings() {
  const { data, error } = await backend.settings.get();
  if (error) console.warn('No se pudieron leer los ajustes (¿falta la migración?):', error.message);
  return error || !data ? null : data;
}

/** Guarda los cambios. Devuelve un mensaje de error, o null si salió bien. */
export async function saveSettings(changes) {
  const { data, error } = await backend.settings.update(changes);
  if (error) return error.message;
  return data?.length ? null : 'Sólo un admin puede cambiarlo';
}
