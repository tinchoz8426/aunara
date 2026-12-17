// Ventana para invitar visitas y administrar los links vigentes.
import { useEffect, useRef, useState } from 'react';
import { backend } from '../backend/index.js';
import { VISIT_ROOMS } from '../game/map.js';
import { DURATIONS, isActive, roomName, until, visitLink } from '../visits.js';

export default function Visits({ me, isAdmin, nameOf, data, onReload, onClose }) {
  const boxRef = useRef(null);
  const [name, setName] = useState('');
  const [room, setRoom] = useState('meeting');
  const [hours, setHours] = useState(4);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState(null); // { id, url, copied }
  const [confirm, setConfirm] = useState(null);
  useEffect(() => { boxRef.current?.focus(); }, []);

  const rpc = async (op) => {
    setBusy(true);
    setError('');
    const { data: out, error: err } = await op;
    if (err) setError(err.message);
    setBusy(false);
    return err ? null : { out };
  };
  const show = async (id, token) => {
    const url = visitLink(token);
    let copied = false;
    try { await navigator.clipboard.writeText(url); copied = true; } catch { /* se copia a mano */ }
    setLink({ id, url, copied });
  };
  const create = async (e) => {
    e.preventDefault();
    if (busy || !name.trim()) return;
    const r = await rpc(backend.visits.create({ name, room, hours }));
    if (!r) return;
    setName('');
    await show(r.out.id, r.out.token);
    onReload();
  };
  const copy = async (id) => {
    const r = await rpc(backend.visits.token(id));
    if (r?.out) show(id, r.out); else if (r) setError('Esa visita ya terminó');
  };
  const end = async (id) => {
    if (!await rpc(backend.visits.end(id))) return;
    setConfirm(null);
    if (link?.id === id) setLink(null);
    onReload();
  };

  const visits = data.visits.filter((v) => isActive(v));
  return (
    <div
      ref={boxRef}
      className="board-window pixel-box"
      role="dialog"
      aria-label="Visitas"
      tabIndex={-1}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}
    >
      <div className="board-head">
        <h2>🤝 Visitas</h2>
        <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      <p className="muted">Con el link, alguien de afuera entra sin usuario y sólo a la recepción y a la sala que elijas.</p>
      {error && <p className="error small" role="alert">{error}</p>}

      <form className="board-form" onSubmit={create}>
        <label>
          ¿Quién viene?
          <input value={name} maxLength={40} required placeholder="Cliente o empresa" onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="board-row">
          <label>
            Sala
            <select value={room} onChange={(e) => setRoom(e.target.value)}>
              {Object.entries(VISIT_ROOMS).map(([id, r]) => <option key={id} value={id}>{r.name}</option>)}
            </select>
          </label>
          <label>
            El link dura
            <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
              {DURATIONS.map(([h, label]) => <option key={h} value={h}>{label}</option>)}
            </select>
          </label>
        </div>
        <div className="board-actions">
          <button className="btn small primary" disabled={busy || !name.trim()}>{busy ? 'Un momento...' : 'Crear link'}</button>
        </div>
      </form>

      {link && (
        <div className="visit-link" role="status">
          <span>{link.copied ? '✓ Link copiado. Mandáselo a tu visita:' : 'Copiá este link y mandáselo a tu visita:'}</span>
          <input readOnly value={link.url} onFocus={(e) => e.target.select()} aria-label="Link de la visita" />
          {backend.demo && <span className="muted small">En la demo, el link sirve sólo en este navegador: abrilo en otra pestaña para entrar como visita.</span>}
        </div>
      )}

      <section>
        <h3>Links vigentes</h3>
        {!visits.length && <p className="muted small">No hay ninguno.</p>}
        {visits.map((v) => {
          const inside = data.guests.filter((g) => g.visit_id === v.id);
          const mine = v.host === me || isAdmin;
          return (
            <article key={v.id} className="board-note">
              <h4>{v.name}</h4>
              <p>{roomName(v.room)} · hasta el {until(v.expires_at)}{inside.length > 0 && <><br />Entraron: {inside.map((g) => g.name).join(', ')}</>}</p>
              <footer>
                <span>Invita {v.host === me ? 'vos' : nameOf(v.host)}</span>
                {mine && (confirm === v.id ? (
                  <span className="board-tools">
                    <button disabled={busy} onClick={() => end(v.id)}>Sí, terminar</button>
                    <button onClick={() => setConfirm(null)}>No</button>
                  </span>
                ) : (
                  <span className="board-tools">
                    <button disabled={busy} onClick={() => copy(v.id)}>Copiar link</button>
                    <button onClick={() => setConfirm(v.id)}>Terminar visita</button>
                  </span>
                ))}
              </footer>
            </article>
          );
        })}
      </section>
    </div>
  );
}
