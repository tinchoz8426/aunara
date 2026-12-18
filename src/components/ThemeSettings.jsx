import { useCallback, useEffect, useRef, useState } from 'react';
import { THEMES } from '../game/seasons.js';
import { loadTileAssets, renderMap } from '../game/tiles.js';
import { TILE } from '../game/map.js';
import { fetchSettings, saveSettings } from '../settings.js';

/** Un pedacito de la terraza con ese ambiente. */
function ThemePreview({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    let off = false;
    const timer = setTimeout(async () => { // de a una, para no trabar la pantalla
      await loadTileAssets();
      if (off || !ref.current) return; // se fue de la pantalla mientras cargaba
      const [x, y] = THEMES[id].view ?? [18.5, 33];
      ref.current.getContext('2d').drawImage(renderMap(null, id), Math.round(x * TILE), Math.round(y * TILE), 96, 60, 0, 0, 96, 60);
    }, 30 * Object.keys(THEMES).indexOf(id));
    return () => { off = true; clearTimeout(timer); };
  }, [id]);
  return <canvas ref={ref} width={96} height={60} />;
}

/** Para admins: elegir el ambiente (Navidad, verano, Mundial...). Vale para toda la oficina. */
export default function ThemeSettings() {
  const [settings, setSettings] = useState(undefined); // undefined: cargando · null o sin theme: falta la migración
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => fetchSettings().then(setSettings), []);
  useEffect(() => { load(); }, [load]);

  const choose = async (theme) => {
    setBusy(true);
    setError(await saveSettings({ theme }));
    await load();
    setBusy(false);
  };

  return (
    <section className="pixel-box pet-settings">
      <h2>Ambiente</h2>
      {settings !== undefined && !settings?.theme ? (
        <p className="error">Para poder elegirlo, volvé a ejecutar el archivo SQL de <code>supabase/migrations</code>.</p>
      ) : (
        <>
          <p className="muted">Decora toda la oficina. Lo ven todos, al instante, hasta que elijas otro.</p>
          <div className="theme-grid">
            {Object.entries(THEMES).map(([id, t]) => (
              <button
                key={id}
                type="button"
                className={`item ${settings?.theme === id ? 'selected' : ''}`}
                aria-pressed={settings?.theme === id}
                disabled={!settings || busy}
                onClick={() => settings.theme !== id && choose(id)}
              >
                <ThemePreview id={id} />
                <span className="item-name">{t.icon} {t.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
