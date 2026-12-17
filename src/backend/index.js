// Elige el backend según VITE_BACKEND (en el archivo .env). Toda la app usa `backend` y nada más.
//
//   VITE_BACKEND=supabase   (o vacío) Supabase: Auth, Postgres, Realtime y Edge Functions. El de fábrica.
//   VITE_BACKEND=demo       todo dentro del navegador, sin servidor: para probar AUNARA o mostrarla.
//
// Para usar tu propio backend: escribí un adaptador que cumpla src/backend/contract.js (explicado en
// docs/BACKEND.md), sumalo a ADAPTERS con un nombre y poné ese nombre en VITE_BACKEND.
import { missingParts } from './contract.js';

// Cada adaptador se carga sólo si se eligió: la versión publicada no lleva el código de los otros
const ADAPTERS = {
  supabase: () => import('./supabase.js').then((m) => m.createSupabaseBackend),
  demo: () => import('./demo.js').then((m) => m.createDemoBackend),
};

async function pick(env) {
  const name = (env.VITE_BACKEND || 'supabase').trim().toLowerCase();
  const load = ADAPTERS[name];
  if (!load) {
    return { id: name, configured: false, setupHint: `No existe el backend "${name}". Los que hay: ${Object.keys(ADAPTERS).join(', ')}. Revisá VITE_BACKEND en el archivo .env.` };
  }
  const b = (await load())(env);
  if (b.configured) {
    const missing = missingParts(b);
    if (missing.length) console.error(`El backend "${name}" no cumple el contrato. Le falta: ${missing.join(', ')}`);
  }
  return b;
}

export const backend = await pick(import.meta.env);
