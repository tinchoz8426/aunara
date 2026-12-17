import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient.js';

const MIN = 8;

// Errores de Supabase Auth, en castellano
function explain(error) {
  switch (error?.code) {
    case 'invalid_credentials': return 'La contraseña actual no es correcta.';
    case 'same_password': return 'La nueva tiene que ser distinta de la actual.';
    case 'weak_password': return 'Es muy fácil de adivinar. Probá con una más larga, mezclando letras, números y símbolos.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit': return 'Demasiados intentos. Esperá unos minutos y probá de nuevo.';
    default: return `No se pudo cambiar: ${error?.message || 'error desconocido'}`;
  }
}

/** Ventana "Cambiar contraseña": pide la actual, la nueva dos veces y la cambia en Supabase Auth. */
export default function PasswordWindow({ email, onClose }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [show, setShow] = useState(false);
  const [others, setOthers] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, busy]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (next.length < MIN) return setError(`La nueva tiene que tener al menos ${MIN} caracteres.`);
    if (next !== repeat) return setError('Las dos contraseñas nuevas no coinciden.');
    if (next === current) return setError('La nueva tiene que ser distinta de la actual.');
    setBusy(true);
    try {
      // Comprobar la actual volviendo a entrar: si alguien encuentra la sesión abierta, no le alcanza para cambiarla.
      // Además deja la sesión recién iniciada, por si el proyecto tiene activado "Secure password change".
      const { error: wrong } = await supabase.auth.signInWithPassword({ email, password: current });
      if (wrong) return setError(explain(wrong));
      const { error: failed } = await supabase.auth.updateUser({ password: next, current_password: current });
      if (failed) return setError(explain(failed));
      // Las sesiones abiertas en otros navegadores siguen andando aunque cambie la contraseña: se cierran a pedido.
      if (others) await supabase.auth.signOut({ scope: 'others' });
      setDone(true);
    } catch (err) {
      setError(explain(err));
    } finally {
      setBusy(false);
    }
  };

  const type = show ? 'text' : 'password';
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="password-window pixel-box" role="dialog" aria-modal="true" aria-label="Cambiar contraseña">
        <div className="board-head">
          <h2>🔑 Cambiar contraseña</h2>
          <button className="ask-close" onClick={onClose} disabled={busy} aria-label="Cerrar">✕</button>
        </div>
        {done ? (
          <>
            <p className="success">✔ Listo, tu contraseña cambió.</p>
            <p className="muted">La próxima vez que entres, usá la nueva.{others && ' Se cerró la sesión en los otros navegadores donde estabas.'}</p>
            <button className="btn primary" onClick={onClose} autoFocus>Cerrar</button>
          </>
        ) : (
          <form onSubmit={submit}>
            {/* Para que el administrador de contraseñas del navegador sepa de qué cuenta es */}
            <input type="email" value={email} autoComplete="username" readOnly hidden />
            <label>
              Contraseña actual
              <input type={type} value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" autoFocus />
            </label>
            <label>
              Nueva contraseña
              <input type={type} value={next} onChange={(e) => setNext(e.target.value)} required minLength={MIN} autoComplete="new-password" />
            </label>
            <label>
              Repetir la nueva
              <input type={type} value={repeat} onChange={(e) => setRepeat(e.target.value)} required minLength={MIN} autoComplete="new-password" />
            </label>
            <label className="check sound-part">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Mostrar las contraseñas
            </label>
            <label className="check sound-part">
              <input type="checkbox" checked={others} onChange={(e) => setOthers(e.target.checked)} /> Cerrar la sesión en los otros navegadores
            </label>
            <p className="muted">Al menos {MIN} caracteres. Mejor si es una frase o mezcla letras, números y símbolos.</p>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn primary" disabled={busy}>{busy ? 'Cambiando...' : 'Cambiar contraseña'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
