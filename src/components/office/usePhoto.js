// Foto grupal: quien la saca avisa a todos; cada uno cuenta 3, 2, 1 y arma la misma foto con los que están conectados
import { useEffect, useState } from 'react';
import { groupPhoto } from '../../game/photo.js';

// Completa photoRef con start(quién) y take(). shout, que avisa a los demás, lo pone la conexión (connect.js)
export function usePhoto({ userId, photoRef, gameRef, soundRef, online, roster, personOf }) {
  const [photo, setPhoto] = useState(null); // { phase: 'count', by, n } | { phase: 'flash' } | { phase: 'done', url, names, file }
  photoRef.current = {
    ...photoRef.current,
    start: (by) => {
      const p = photoRef.current;
      if (p.busy) return;
      p.busy = true;
      setPhoto({ phase: 'count', by: by === userId ? null : personOf(by).name, n: 3 });
      const tick = (n) => {
        if (n > 0) { setPhoto((f) => f && { ...f, n }); p.timer = setTimeout(() => tick(n - 1), 1000); return; }
        soundRef.current.action('shutter');
        setPhoto({ phase: 'flash' });
        p.timer = setTimeout(() => {
          const game = gameRef.current, ids = [...online, userId].filter((id, i, a) => a.indexOf(id) === i && roster.some((r) => r.id === id));
          const people = ids.map((id) => ({ id, name: personOf(id).name, look: game?.players.get(id)?.look, item: game?.players.get(id)?.item ?? null }))
            .sort((a, b) => a.name.localeCompare(b.name, 'es'));
          const date = new Date(), when = date.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
          const art = groupPhoto(people, { pets: (game?.pets ?? []).map((x) => x.kind), caption: 'Equipo AUNARA', when: `${when} · ${people.length} ${people.length === 1 ? 'persona' : 'personas'}` });
          setPhoto({ phase: 'done', url: art.toDataURL('image/png'), names: people.map((x) => x.name), file: `aunara-foto-${date.toLocaleDateString('en-CA')}.png` });
          p.busy = false;
        }, 150);
      };
      tick(3);
    },
    take: () => {
      const p = photoRef.current;
      if (p.busy || Date.now() - (p.last ?? 0) < 20000) return; // una cada 20 segundos
      p.last = Date.now();
      p.shout?.();
      p.start(userId);
    },
  };
  useEffect(() => () => clearTimeout(photoRef.current?.timer), []);
  return [photo, setPhoto];
}
