// Cliente de Supabase para las visitas, con su propia sesión: así, si un empleado abre un link de
// visita en su navegador, no pierde la suya. Dura lo que dure la pestaña.
import { createClient } from '@supabase/supabase-js';

export const guestDb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {
  auth: { storage: window.sessionStorage, storageKey: 'aunara.visita', detectSessionInUrl: false },
  realtime: { worker: typeof Worker !== 'undefined' },
});
