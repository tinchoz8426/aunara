import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && key);

export const supabase = isConfigured ? createClient(url, key, {
  realtime: { worker: typeof Worker !== 'undefined' }, // sigue conectado con la pestaña de fondo
}) : null;

// Extrae el mensaje de error real de una Edge Function
export async function functionError(error) {
  try {
    const body = await error.context?.json();
    if (body?.error) return body.error;
  } catch { /* ignore */ }
  return error.message || 'Error desconocido';
}
