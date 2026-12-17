// Ventana de la cartelera de la recepción.
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../supabaseClient.js';
import { BODY_MAX, MONTHS, NEW_DAYS, TITLE_MAX, dayOf, daysUntil, isExpired } from '../board.js';

const EMPTY = { title: '', body: '', pinned: false, expires_on: '' };
const dayMonth = (day) => `${Number(day.slice(8))}/${Number(day.slice(5, 7))}`;
const ago = (n) => (n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`);

export default function Board({ me, isAdmin, people, view, myBirthday, today, onReload, onGreet, onClose }) {
  const boxRef = useRef(null);
  const [draft, setDraft] = useState(null); // anuncio que se escribe: { id?, ...EMPTY }
  const [confirm, setConfirm] = useState(null); // id del anuncio por borrar
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { boxRef.current?.focus(); }, []);

  const person = (id) => people.find((p) => p.id === id);
  // Todas las escrituras: si algo falla se avisa y no se cierra nada
  const run = async (query) => {
    setBusy(true);
    setError('');
    const { data, error: err } = await query;
    const failed = err?.message ?? (Array.isArray(data) && !data.length ? 'No se pudo guardar. Puede que lo hayan borrado o que ya no seas admin.' : '');
    if (failed) setError(failed); else await onReload();
    setBusy(false);
    return !failed;
  };
  const save = async (e) => {
    e.preventDefault();
    if (busy || !draft.title.trim()) return;
    const row = { title: draft.title.trim(), body: draft.body.trim(), pinned: draft.pinned, expires_on: draft.expires_on || null };
    const t = supabase.from('announcements');
    if (await run((draft.id ? t.update(row).eq('id', draft.id) : t.insert(row)).select('id'))) setDraft(null);
  };
  const remove = async (id) => {
    if (await run(supabase.from('announcements').delete().eq('id', id))) setConfirm(null);
  };
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const birthdays = view.birthdays.filter((b) => person(b.user_id));
  const joined = view.joined.filter((p) => person(p.id));

  return (
    <div
      ref={boxRef}
      className="board-window pixel-box"
      role="dialog"
      aria-label="Cartelera"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        if (draft) boxRef.current?.focus(); else onClose(); // con un anuncio a medio escribir no se cierra
      }}
    >
      <div className="board-head">
        <h2>📌 Cartelera</h2>
        <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      {error && <p className="error small" role="alert">{error}</p>}

      <section>
        <div className="board-title">
          <h3>Anuncios</h3>
          {isAdmin && !draft && <button className="btn small primary" onClick={() => { setDraft(EMPTY); setConfirm(null); }}>+ Anuncio</button>}
        </div>
        {draft && (
          <form className="board-form" onSubmit={save}>
            <label>
              Título
              <input autoFocus value={draft.title} maxLength={TITLE_MAX} required onChange={(e) => set('title', e.target.value)} />
            </label>
            <label>
              Texto (opcional)
              <textarea rows={4} value={draft.body} maxLength={BODY_MAX} onChange={(e) => set('body', e.target.value)} />
            </label>
            <div className="board-row">
              <label>
                Mostrar hasta (opcional)
                <input type="date" min={today} value={draft.expires_on} onChange={(e) => set('expires_on', e.target.value)} />
              </label>
              <label className="board-check">
                <input type="checkbox" checked={draft.pinned} onChange={(e) => set('pinned', e.target.checked)} /> Fijar arriba
              </label>
            </div>
            <div className="board-actions">
              <button className="btn small primary" disabled={busy || !draft.title.trim()}>{busy ? 'Guardando...' : draft.id ? 'Guardar' : 'Publicar'}</button>
              <button type="button" className="btn small" onClick={() => { setDraft(null); setError(''); }}>Cancelar</button>
            </div>
          </form>
        )}
        {!view.announcements.length && !draft && <p className="muted small">No hay anuncios por ahora.</p>}
        {view.announcements.filter((a) => a.id !== draft?.id).map((a) => {
          const expired = isExpired(a, today);
          return (
            <article key={a.id} className={`board-note ${a.pinned ? 'pinned' : ''} ${expired ? 'expired' : ''}`}>
              <h4>{a.pinned && '📌 '}{a.title}</h4>
              {a.body && <p>{a.body}</p>}
              <footer>
                <span>
                  {person(a.author)?.name ?? 'Administración'} · {dayMonth(dayOf(a.created_at))}
                  {a.expires_on && (expired ? ` · venció el ${dayMonth(a.expires_on)} (sólo lo ven los admins)` : ` · hasta el ${dayMonth(a.expires_on)}`)}
                </span>
                {isAdmin && !draft && (confirm === a.id ? (
                  <span className="board-tools">
                    <button disabled={busy} onClick={() => remove(a.id)}>Sí, borrar</button>
                    <button onClick={() => setConfirm(null)}>No</button>
                  </span>
                ) : (
                  <span className="board-tools">
                    <button onClick={() => { setDraft({ id: a.id, title: a.title, body: a.body, pinned: a.pinned, expires_on: a.expires_on ?? '' }); setConfirm(null); }}>Editar</button>
                    <button onClick={() => setConfirm(a.id)}>Borrar</button>
                  </span>
                ))}
              </footer>
            </article>
          );
        })}
      </section>

      <section>
        <h3>🎂 Cumpleaños</h3>
        {!birthdays.length && <p className="muted small">Nadie cumple años en los próximos 30 días.</p>}
        <ul className="board-list">
          {birthdays.map((b) => {
            const p = person(b.user_id);
            return (
              <li key={b.user_id} className={b.in === 0 ? 'today' : ''}>
                <span className="swatch" style={{ background: p.color }} />
                <span className="name">{p.name}{b.user_id === me ? ' (vos)' : ''}</span>
                <span className="muted">{b.in === 0 ? '¡Es hoy!' : b.in === 1 ? 'mañana' : `${b.day}/${b.month}`}</span>
                {b.in === 0 && b.user_id !== me && <button className="btn small" onClick={() => onGreet(b.user_id)}>Saludar</button>}
              </li>
            );
          })}
        </ul>
        <MyBirthday key={`${myBirthday?.month}-${myBirthday?.day}`} value={myBirthday} today={today} busy={busy} run={run} me={me} />
      </section>

      <section>
        <h3>👋 Ingresos nuevos</h3>
        {!joined.length && <p className="muted small">No entró nadie en los últimos {NEW_DAYS} días.</p>}
        <ul className="board-list">
          {joined.map((j) => {
            const p = person(j.id);
            const n = Math.round((Date.parse(today) - Date.parse(dayOf(j.created_at))) / 86400000);
            return (
              <li key={j.id}>
                <span className="swatch" style={{ background: p.color }} />
                <span className="name">{p.name}{j.id === me ? ' (vos)' : ''}</span>
                <span className="muted">{ago(n)}</span>
                {j.id !== me && <button className="btn small" onClick={() => onGreet(j.id)}>Saludar</button>}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

// Cada uno carga el suyo (sólo día y mes)
function MyBirthday({ value, today, busy, run, me }) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(value?.day ?? 1);
  const [month, setMonth] = useState(value?.month ?? 1);
  const last = new Date(Date.UTC(2024, month, 0)).getUTCDate(); // 2024 es bisiesto: febrero tiene 29
  if (!open) {
    return (
      <p className="small board-mine">
        <span className="muted">{value ? `Tu cumpleaños: ${value.day} de ${MONTHS[value.month - 1]}${daysUntil(value, today) === 0 ? ' 🎉' : ''}` : 'Tu cumpleaños no está cargado.'}</span>
        <button className="btn small" onClick={() => setOpen(true)}>{value ? 'Cambiar' : 'Cargarlo'}</button>
      </p>
    );
  }
  return (
    <form
      className="board-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(supabase.from('birthdays').upsert({ user_id: me, month, day: Math.min(day, last) }))) setOpen(false);
      }}
    >
      <div className="board-row">
        <label>
          Día
          <select value={Math.min(day, last)} onChange={(e) => setDay(Number(e.target.value))}>
            {Array.from({ length: last }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <label>
          Mes
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </label>
      </div>
      <p className="muted small">Lo ven todos. No se pide el año.</p>
      <div className="board-actions">
        <button className="btn small primary" disabled={busy}>Guardar</button>
        {value && <button type="button" className="btn small" disabled={busy} onClick={async () => { if (await run(supabase.from('birthdays').delete().eq('user_id', me))) setOpen(false); }}>Quitar</button>}
        <button type="button" className="btn small" onClick={() => setOpen(false)}>Cancelar</button>
      </div>
    </form>
  );
}
