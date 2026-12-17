// Escritorios propios: quién tiene cada uno y cómo lo decoró (tablas desks y desk_setups).
import { supabase } from './supabaseClient.js';

export const EMPTY_SETUP = { left: 'none', right: 'none', mat: 'none' };

/** Map id de escritorio -> { owner, left, right, mat, mine }. null si falta la migración o falló. */
export async function fetchDesks(me) {
  const [d, s] = await Promise.all([
    supabase.from('desks').select('id, owner').not('owner', 'is', null),
    supabase.from('desk_setups').select('user_id, left_item, right_item, mat'),
  ]);
  if (d.error || s.error) {
    console.warn('No se pudieron leer los escritorios (¿falta la migración?):', (d.error || s.error).message);
    return null;
  }
  const setups = new Map(s.data.map((r) => [r.user_id, { left: r.left_item, right: r.right_item, mat: r.mat }]));
  return new Map(d.data.map((r) => [r.id, { owner: r.owner, mine: r.owner === me, ...(setups.get(r.owner) ?? EMPTY_SETUP) }]));
}
