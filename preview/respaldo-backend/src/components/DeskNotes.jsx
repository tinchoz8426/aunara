// Notitas en el escritorio: escribir una para alguien y leer las que me dejaron.
import { useEffect, useState } from 'react';
import { DESK_NOTE_MAX, leaveNote, noteWhen } from '../deskNotes.js';

function useEscape(onClose) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
}

/** Escribir una notita para to ({ id, name }). */
export function NoteComposer({ to, online, onSent, onClose }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEscape(onClose);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    const err = await leaveNote(to.id, text);
    setBusy(false);
    if (err) { setError(err); return; }
    document.activeElement?.blur();
    onSent();
  };

  return (
    <form className="desk-notes pixel-box" role="dialog" aria-label={`Notita para ${to.name}`} onSubmit={send}>
      <div className="board-head">
        <h2>📝 Notita para {to.name}</h2>
        <button type="button" className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      <p className="muted">Queda pegada en su escritorio y la lee cuando entra.{online && ' Ahora está conectado: le llega un aviso.'}</p>
      <div className="sticky">
        <textarea
          autoFocus
          rows={4}
          maxLength={DESK_NOTE_MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(e); }}
          placeholder="Ej.: Pasé por lo del informe. Mañana lo vemos."
          aria-label="Texto de la notita"
        />
        <span className="count">{text.length}/{DESK_NOTE_MAX}</span>
      </div>
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={!text.trim() || busy}>{busy ? 'Pegando...' : 'Pegar en su escritorio'}</button>
    </form>
  );
}

/** Las que me dejaron. */
export function NoteReader({ notes, nameOf, colorOf, onRemove, onReply, onClose }) {
  useEscape(onClose);
  const [gone, setGone] = useState(new Set()); // las que estoy tirando
  const throwAway = async (ids) => {
    setGone((g) => new Set([...g, ...ids]));
    await Promise.all(ids.map(onRemove));
  };
  const shown = notes.filter((n) => !gone.has(n.id));
  return (
    <div className="desk-notes pixel-box" role="dialog" aria-label="Notitas en tu escritorio">
      <div className="board-head">
        <h2>📝 {shown.length === 1 ? 'Una notita' : `${shown.length} notitas`} en tu escritorio</h2>
        <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      {shown.length === 0 && <p className="muted">No te queda ninguna.</p>}
      <ul className="sticky-list">
        {shown.map((n, i) => (
          <li key={n.id} className="sticky" style={{ '--tilt': `${(i % 2 ? 1 : -1) * (0.6 + (n.id % 3) * 0.3)}deg` }}>
            <span className="from"><span className="swatch" style={{ background: colorOf(n.sender) }} />{nameOf(n.sender)} · {noteWhen(n.created_at)}</span>
            <p>{n.body}</p>
            <span className="sticky-buttons">
              <button className="btn small" onClick={() => onReply(n.sender)}>💬 Responder</button>
              <button className="btn small" onClick={() => throwAway([n.id])}>🗑 Tirar</button>
            </span>
          </li>
        ))}
      </ul>
      {shown.length > 1 && <button className="btn" onClick={() => throwAway(shown.map((n) => n.id))}>Tirar todas</button>}
      {shown.length > 0 && <p className="muted">Quedan pegadas en tu escritorio hasta que las tirás.</p>}
    </div>
  );
}
