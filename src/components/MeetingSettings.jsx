import { useEffect, useState } from 'react';
import { MAX_LINK, MEETING_ROOMS, cleanLink } from '../meetings.js';
import { fetchSettings, saveSettings } from '../settings.js';

/** Para admins: el enlace de Meet, Teams o Zoom de cada sala. */
export default function MeetingSettings() {
  const [links, setLinks] = useState(undefined); // { sala: texto } · undefined: cargando · null: falta la migración
  const [bad, setBad] = useState(null); // la sala con un enlace que no sirve
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { type: 'success' | 'error', text }

  useEffect(() => {
    let alive = true;
    fetchSettings().then((s) => { if (alive) setLinks(s?.meetings ?? null); });
    return () => { alive = false; };
  }, []);

  const change = (id, text) => {
    setLinks((l) => ({ ...l, [id]: text }));
    setMsg(null);
    if (bad === id) setBad(null);
  };
  const save = async (e) => {
    e.preventDefault();
    const clean = {};
    for (const { id, name } of MEETING_ROOMS) {
      const url = cleanLink(links[id] ?? '');
      if (url === null) {
        setBad(id);
        setMsg({ type: 'error', text: `El enlace de ${name} no sirve. Tiene que ser como https://meet.google.com/abc-defg-hij` });
        return;
      }
      if (url) clean[id] = url;
    }
    setBusy(true);
    setMsg(null);
    const error = await saveSettings({ meetings: clean });
    setBusy(false);
    if (!error) setLinks(clean);
    setMsg(error ? { type: 'error', text: error } : { type: 'success', text: 'Guardado. El botón aparece al entrar a cada sala.' });
  };

  return (
    <section className="pixel-box pet-settings meeting-settings">
      <h2>Reuniones en las salas</h2>
      {links === null ? (
        <p className="error">Para poder usarlo, volvé a ejecutar el archivo SQL de <code>supabase/migrations</code>.</p>
      ) : (
        <form onSubmit={save}>
          <p className="muted small">Pegá el enlace de Meet, Teams o Zoom de cada sala. Quien entra a la sala ve un botón para sumarse. Vacío = sin botón.</p>
          {MEETING_ROOMS.map((r) => (
            <label key={r.id}>
              {r.name}
              <input
                type="text" inputMode="url" value={links?.[r.id] ?? ''} disabled={!links || busy} maxLength={MAX_LINK}
                onChange={(e) => change(r.id, e.target.value)} placeholder="https://meet.google.com/..."
                autoComplete="off" spellCheck={false} aria-invalid={bad === r.id}
              />
            </label>
          ))}
          <p className="muted small">Los ve todo el equipo, pero no las visitas. Quién puede entrar a la reunión lo decide Meet, Teams o Zoom.</p>
          <button className="btn small primary" disabled={!links || busy}>{busy ? 'Guardando...' : 'Guardar enlaces'}</button>
          {msg && <p className={msg.type} role={msg.type === 'error' ? 'alert' : 'status'}>{msg.text}</p>}
        </form>
      )}
    </section>
  );
}
