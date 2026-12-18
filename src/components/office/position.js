// Guarda en la base dónde está mi personaje, sin hacerlo en cada paso
import { backend } from '../../backend/index.js';

const DELAY = 700; // ms sin moverse antes de guardar la posición en la BD
const MAX_WAIT = 2000; // mientras camina, guardar al menos cada 2 s (cuenta pasos)

export function positionSaver(me, { onSaved }) {
  let timer = null;
  let pending = null;
  let pendingSince = 0;
  let saving = Promise.resolve(); // guardados en orden (caminar y teletransportes)

  /** Guarda ya lo que falte. La promesa termina cuando no queda nada por guardar. */
  const flush = () => {
    clearTimeout(timer);
    if (!pending) return saving;
    const { x, y, dir } = pending;
    pending = null;
    pendingSince = 0;
    saving = saving.then(() => backend.profiles.savePosition(me, { x, y, dir })).then(({ error }) => {
      if (error) console.error('No se pudo guardar la posición:', error.message);
      else onSaved();
    });
    return saving;
  };

  return {
    flush,
    /** Caminó: se guarda cuando deja de moverse (o cada 2 s si sigue caminando). */
    moved(pos) {
      const now = Date.now();
      pending = pos;
      if (!pendingSince) pendingSince = now;
      clearTimeout(timer);
      const wait = Math.min(DELAY, MAX_WAIT - (now - pendingSince));
      timer = setTimeout(flush, Math.max(0, wait));
    },
    /** Atajo "Ir a...": se guarda con el RPC teleport, que no suma pasos para los desbloqueos. */
    teleported({ x, y, dir }) {
      flush(); // primero lo que se venía caminando
      saving = saving.then(async () => {
        const { error } = await backend.profiles.teleport({ x, y, dir });
        if (error) console.error('No se pudo guardar la posición:', error.message);
      });
    },
    /** Hace algo cuando terminen los guardados en curso. */
    then(fn) { saving = saving.then(fn); },
  };
}
