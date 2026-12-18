// Compara los desbloqueos con los que ya conocíamos y avisa los nuevos
import { backend } from '../../backend/index.js';

export function unlockWatcher({ setToasts }) {
  let known = null; // Set de ítems desbloqueados ("kind:id")
  let checking = false;
  let stopped = false;

  const check = async () => {
    if (checking || stopped) return;
    checking = true;
    const { data, error } = await backend.unlocks.mine();
    checking = false;
    if (error || stopped) return;
    const now = new Set(data.map((u) => `${u.kind}:${u.id}`));
    if (known) {
      const fresh = data.filter((u) => !known.has(`${u.kind}:${u.id}`));
      if (fresh.length) {
        const { data: items } = await backend.unlocks.catalog();
        fresh.forEach((u) => {
          const name = items?.find((i) => i.kind === u.kind && i.id === u.id)?.name ?? u.id;
          const toastId = `${u.kind}:${u.id}:${Date.now()}`;
          setToasts((t) => [...t, { id: toastId, desk: u.kind.startsWith('desk_'), text: `¡Desbloqueaste ${name}!` }]);
          setTimeout(() => setToasts((t) => t.filter((x) => x.id !== toastId)), 5000);
        });
      }
    }
    known = now;
  };
  return { check, stop: () => { stopped = true; } };
}
