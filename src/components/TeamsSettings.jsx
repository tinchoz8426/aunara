import { useCallback, useEffect, useState } from 'react';
import { backend } from '../backend/index.js';
import { fetchSettings, saveSettings } from '../settings.js';

/** Para admins: el botón "Abrir en Teams" y los avisos en un canal. Vale para toda la oficina. */
export default function TeamsSettings() {
  const [button, setButton] = useState(undefined); // undefined: cargando · null: falta la migración
  const [channel, setChannel] = useState(undefined); // { configured, announcements, birthdays }, igual que arriba
  const [url, setUrl] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { type: 'success' | 'error', text }

  const load = useCallback(async () => {
    // Un backend propio puede no tener esta parte todavía
    const [settings, status] = await Promise.all([fetchSettings(), backend.teams?.status()]);
    setButton(settings?.teams ?? null);
    setChannel(status?.data ?? null);
  }, []);
  useEffect(() => { load(); }, [load]);

  /** action devuelve un mensaje de error, o null si salió bien. */
  const run = async (action, done) => {
    setBusy(true);
    setMsg(null);
    const error = await action();
    await load();
    setBusy(false);
    if (error) setMsg({ type: 'error', text: error });
    else if (done) setMsg({ type: 'success', text: done });
    return !error;
  };
  const save = async (changes) => (await backend.teams.save(changes)).error?.message ?? null;

  const connect = async (e) => {
    e.preventDefault();
    if (await run(() => save({ url: url.trim() }), 'Canal conectado. Mandá un aviso de prueba para ver que llegue.')) setUrl('');
  };
  const disconnect = async () => {
    if (await run(() => save({ url: '' }), 'Canal desconectado.')) setConfirm(false);
  };

  return (
    <section className="pixel-box pet-settings teams-settings">
      <h2>Microsoft Teams</h2>
      {button === null ? (
        <p className="error">Para poder usarlo, volvé a ejecutar el archivo SQL de <code>supabase/migrations</code>.</p>
      ) : (
        <>
          <label className="pet-row">
            <input type="checkbox" checked={button ?? false} disabled={button === undefined || busy} onChange={() => run(() => saveSettings({ teams: !button }))} />
            <span>Mostrar "Abrir en Teams"</span>
          </label>
          <p className="muted small">Aparece al tocar a una persona y abre su chat en Teams. Su email en AUNARA tiene que ser el mismo que usa en Teams, y los demás lo pueden ver en el enlace.</p>
        </>
      )}

      {channel && (
        <div className="teams-connect">
          <h3>Avisos en un canal</h3>
          {backend.demo ? (
            <p className="muted small">En la demo no se mandan avisos. Con tu propia instalación, los anuncios de la cartelera y los cumpleaños también llegan a un canal de Teams.</p>
          ) : channel.configured ? (
            <>
              <p className="success">✔ Hay un canal conectado</p>
              <label className="pet-row">
                <input type="checkbox" checked={channel.announcements} disabled={busy} onChange={() => run(() => save({ announcements: !channel.announcements }))} />
                <span>Anuncios nuevos</span>
              </label>
              <label className="pet-row">
                <input type="checkbox" checked={channel.birthdays} disabled={busy} onChange={() => run(() => save({ birthdays: !channel.birthdays }))} />
                <span>Cumpleaños, a las 9</span>
              </label>
              <div className="teams-buttons">
                <button type="button" className="btn small primary" disabled={busy} onClick={() => run(async () => (await backend.teams.test()).error?.message ?? null, 'Teams recibió el aviso. Fijate que aparezca en el canal.')}>
                  {busy ? 'Esperando...' : 'Mandar una prueba'}
                </button>
                {confirm ? (
                  <>
                    <button type="button" className="btn small danger" disabled={busy} onClick={disconnect}>Sí, desconectar</button>
                    <button type="button" className="btn small" disabled={busy} onClick={() => setConfirm(false)}>No</button>
                  </>
                ) : (
                  <button type="button" className="btn small" disabled={busy} onClick={() => setConfirm(true)}>Desconectar</button>
                )}
              </div>
            </>
          ) : (
            <form onSubmit={connect}>
              <ol>
                <li>En Teams, tocá <b>···</b> al lado del canal y elegí <b>Flujos de trabajo</b> (<i>Workflows</i>).</li>
                <li>Elegí la plantilla que publica en un canal cuando llega un <b>webhook</b> y seguí los pasos.</li>
                <li>Copiá la dirección que te da y pegala acá.</li>
              </ol>
              <label>
                Dirección del flujo
                <input type="password" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." autoComplete="off" required />
              </label>
              <p className="muted small">Es secreta: quien la tiene puede escribir en el canal. Una vez guardada, no se vuelve a mostrar.</p>
              <button className="btn small primary" disabled={busy || !url.trim()}>{busy ? 'Guardando...' : 'Conectar'}</button>
            </form>
          )}
        </div>
      )}
      {msg && <p className={msg.type} role={msg.type === 'error' ? 'alert' : 'status'}>{msg.text}</p>}
    </section>
  );
}
