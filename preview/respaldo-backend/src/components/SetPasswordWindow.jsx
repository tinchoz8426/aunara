import { useEffect, useState } from 'react';
import { supabase, functionError } from '../supabaseClient.js';

const MIN = 8;
// Sin letras ni números que se confundan al dictarla o copiarla a mano (l, 1, o, 0...)
const CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';

/** Contraseña al azar, en tres grupos de 4: "kq7m-3xhd-p9wa". */
export function randomPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const s = [...bytes].map((b) => CHARS[b % CHARS.length]).join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}

/** Ventana del admin para ponerle una contraseña nueva a un empleado (por ejemplo, si se la olvidó). */
export default function SetPasswordWindow({ employee, onClose }) {
  const [password, setPassword] = useState(randomPassword);
  const [endSessions, setEndSessions] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null); // { warning }
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, busy]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < MIN) return setError(`Tiene que tener al menos ${MIN} caracteres.`);
    setBusy(true);
    const { data, error: failed } = await supabase.functions.invoke('admin-users', {
      body: { action: 'set_password', user_id: employee.id, password, end_sessions: endSessions },
    });
    setBusy(false);
    if (failed) return setError(await functionError(failed));
    setDone({ warning: data?.warning || '' });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="password-window pixel-box" role="dialog" aria-modal="true" aria-label={`Contraseña de ${employee.display_name}`}>
        <div className="board-head">
          <h2>🔑 Contraseña de {employee.display_name}</h2>
          <button className="ask-close" onClick={onClose} disabled={busy} aria-label="Cerrar">✕</button>
        </div>
        {done ? (
          <>
            <p className="success">✔ Listo. La nueva contraseña de {employee.display_name} es:</p>
            <div className="password-show">
              <code>{password}</code>
              <button className="btn small" onClick={copy}>{copied ? '✔ Copiada' : 'Copiar'}</button>
            </div>
            {done.warning && <p className="error" role="alert">{done.warning}</p>}
            <p className="muted">
              Pasásela por un medio privado. Cuando entre, conviene que la cambie por una suya tocando su nombre, arriba a la derecha.
              {endSessions && !done.warning && ' Sus sesiones abiertas se cerraron: en menos de una hora va a tener que volver a entrar.'}
            </p>
            <button className="btn primary" onClick={onClose} autoFocus>Cerrar</button>
          </>
        ) : (
          <form onSubmit={submit}>
            <p className="muted">
              Para cuando alguien se olvida la suya. {employee.display_name} ({employee.email}) va a tener que entrar con esta.
            </p>
            <label>
              Contraseña nueva
              <div className="password-row">
                <input type="text" value={password} onChange={(e) => { setPassword(e.target.value); setCopied(false); }}
                  required minLength={MIN} maxLength={72} autoComplete="off" spellCheck={false} autoFocus />
                <button type="button" className="btn small" onClick={() => { setPassword(randomPassword()); setCopied(false); }} title="Generar otra al azar">🎲</button>
              </div>
            </label>
            <label className="check sound-part">
              <input type="checkbox" checked={endSessions} onChange={(e) => setEndSessions(e.target.checked)} /> Cerrar sus sesiones abiertas
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn primary" disabled={busy}>{busy ? 'Guardando...' : 'Poner esta contraseña'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
