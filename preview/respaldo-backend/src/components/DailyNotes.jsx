// Panel "Parte del día": escribir el propio y leer el de todos.
import { useState } from 'react';
import { supabase } from '../supabaseClient.js';
import { NOTE_MAX, notesOf, weekday } from '../dailyNotes.js';

const hhmm = (iso) => new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export default function DailyNotes({ me, roster, notes, today, onSaved }) {
  const own = notesOf(notes, me, today);
  const [text, setText] = useState(own.today?.body ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const dirty = text.trim() !== (own.today?.body ?? '');

  const save = async (e) => {
    e.preventDefault();
    if (!dirty || busy) return;
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.rpc('set_daily_note', { p_body: text });
    if (!error) await onSaved();
    setBusy(false);
    setMsg(error ? { type: 'error', text: error.message } : { type: 'success', text: text.trim() ? 'Listo, ya lo ven todos' : 'Borraste tu parte de hoy' });
    if (!error) document.activeElement?.blur();
  };

  const rows = roster.map((p) => ({ ...p, ...notesOf(notes, p.id, today) }));
  const done = rows.filter((r) => r.today).sort((a, b) => b.today.updated_at.localeCompare(a.today.updated_at));
  const missing = rows.filter((r) => !r.today);

  return (
    <div className="team-panel pixel-box daily">
      <form onSubmit={save}>
        <label>
          ¿En qué estás trabajando hoy?
          <textarea
            rows={3}
            maxLength={NOTE_MAX}
            value={text}
            placeholder="Ej.: termino el informe de ventas"
            onChange={(e) => { setText(e.target.value.replace(/\n/g, ' ')); setMsg(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') save(e); if (e.key === 'Escape') e.currentTarget.blur(); }}
          />
        </label>
        {!text && own.prev && (
          <button type="button" className="daily-repeat" onClick={() => setText(own.prev.body)}>↻ Repetir el del {weekday(own.prev.day)}: {own.prev.body}</button>
        )}
        <div className="daily-actions">
          <span className="muted small">{text.length}/{NOTE_MAX}</span>
          <button className="btn small primary" disabled={!dirty || busy}>{busy ? 'Guardando...' : 'Guardar'}</button>
        </div>
        {msg && <p className={`${msg.type} small`} role="status">{msg.text}</p>}
      </form>
      <ul className="daily-list">
        {done.map((r) => (
          <li key={r.id}>
            <span className="daily-who"><span className="swatch" style={{ background: r.color }} /> {r.name}{r.id === me ? ' (vos)' : ''} <span className="muted">{hhmm(r.today.updated_at)}</span></span>
            <span className="daily-text">{r.today.body}</span>
          </li>
        ))}
        {missing.map((r) => (
          <li key={r.id} className="off">
            <span className="daily-who"><span className="swatch" style={{ background: r.color }} /> {r.name}{r.id === me ? ' (vos)' : ''}</span>
            <span className="daily-text">{r.prev ? `${weekday(r.prev.day)}: ${r.prev.body}` : 'Todavía no escribió'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
