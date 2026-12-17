import { useCallback, useEffect, useRef, useState } from 'react';
import { PETS } from '../game/pet.js';
import { fetchSettings, saveSettings } from '../settings.js';

const LABEL = { cat: 'el gato', dog: 'el perro' };

function PetPreview({ kind, off }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current.getContext('2d');
    c.clearRect(0, 0, 24, 18);
    PETS[kind].draw(c, 11, 16, { pose: 'sit' });
  }, [kind]);
  return <canvas ref={ref} width={24} height={18} className={off ? 'off' : ''} />;
}

/** Para admins: activar o desactivar las mascotas. Vale para toda la oficina. */
export default function PetSettings() {
  const [pets, setPets] = useState(undefined); // undefined: cargando · null: falta la migración
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => fetchSettings().then(setPets), []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (kind) => {
    setBusy(true);
    setError(await saveSettings({ [kind]: !pets[kind] }));
    await load();
    setBusy(false);
  };

  return (
    <section className="pixel-box pet-settings">
      <h2>Mascotas</h2>
      {pets === null ? (
        <p className="error">Para poder desactivarlas, volvé a ejecutar el archivo SQL de <code>supabase/migrations</code>.</p>
      ) : (
        <>
          <p className="muted">Si desactivás una, deja de verse para todos, al instante.</p>
          {Object.keys(PETS).map((kind) => (
            <label key={kind} className="pet-row">
              <input type="checkbox" checked={pets?.[kind] ?? false} disabled={!pets || busy} onChange={() => toggle(kind)} />
              <PetPreview kind={kind} off={pets?.[kind] === false} />
              <span>{PETS[kind].name}, {LABEL[kind]}</span>
            </label>
          ))}
        </>
      )}
      {error && <p className="error">{error}</p>}
    </section>
  );
}
