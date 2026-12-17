// Escritorios propios: quién tiene cada uno y cómo lo decoró (tablas desks y desk_setups).
import { backend } from './backend/index.js';

export const EMPTY_SETUP = { left: 'none', right: 'none', mat: 'none' };

/** Map id de escritorio -> { owner, left, right, mat, mine }. null si falta la migración o falló. */
export async function fetchDesks(me) {
  const { data, error } = await backend.desks.load();
  if (error) {
    console.warn('No se pudieron leer los escritorios (¿falta la migración?):', error.message);
    return null;
  }
  const setups = new Map(data.setups.map((r) => [r.user_id, { left: r.left_item, right: r.right_item, mat: r.mat }]));
  return new Map(data.desks.filter((r) => r.owner).map((r) => [r.id, { owner: r.owner, mine: r.owner === me, ...(setups.get(r.owner) ?? EMPTY_SETUP) }]));
}
