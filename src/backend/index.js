// Elige el backend según VITE_BACKEND (en el archivo .env). Toda la app usa `backend` y nada más.
//
//   VITE_BACKEND=supabase   (o vacío) Supabase: Auth, Postgres, Realtime y Edge Functions. El de fábrica.
//   VITE_BACKEND=demo       todo dentro del navegador, sin servidor: para probar AUNARA o mostrarla.
//
// Para usar tu propio backend: escribí un adaptador que cumpla src/backend/contract.js (explicado en
// docs/BACKEND.md), sumalo a ADAPTERS con un nombre y poné ese nombre en VITE_BACKEND.
import { missingParts } from './contract.js';

const NAME = import.meta.env.VITE_BACKEND || 'supabase';

// Cada adaptador se carga sólo si se eligió. Como NAME se fija al armar la página, los demás ni siquiera se
// incluyen: la demo publicada no lleva el código de Supabase, ni Supabase el de la demo.
// Cada adaptador lee sus propias variables de import.meta.env.
const ADAPTERS = {
  supabase: NAME === 'supabase' && (() => import('./supabase.js').then((m) => m.createSupabaseBackend)),
  demo: NAME === 'demo' && (() => import('./demo.js').then((m) => m.createDemoBackend)),
};

async function pick() {
  const load = ADAPTERS[NAME];
  if (!load) {
    return { id: NAME, configured: false, setupHint: `No existe el backend "${NAME}". Los que hay: ${Object.keys(ADAPTERS).join(', ')} (en minúsculas). Revisá VITE_BACKEND en el archivo .env.` };
  }
  const b = (await load())();
  b.login ??= { password: true, providers: [] }; // cómo se entra: ver contract.js
  if (b.configured) {
    const missing = missingParts(b);
    if (missing.length) console.error(`El backend "${NAME}" no cumple el contrato. Le falta: ${missing.join(', ')}`);
  }
  return b;
}

export const backend = await pick();
