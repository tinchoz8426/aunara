// Chat: general (se limpia todos los días) + mensajes privados entre empleados y admins.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AVAILABILITY } from '../game/availability.js';
import { findMentions, mentions, suggest } from '../mentions.js';
import { supabase } from '../supabaseClient.js';

const MAX_LEN = 500;
const SEEN_KEY = 'aunara.chat.seenGlobal';

// Comienzo del día de hoy en Argentina (UTC-3, sin horario de verano): igual que chat_day_start() en la BD
function dayStart() {
  const d = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
  return new Date(`${d}T00:00:00-03:00`).getTime();
}

// Texto del mensaje con las menciones resaltadas
function Body({ text, people, me }) {
  const parts = [];
  let at = 0;
  for (const m of findMentions(text, people)) {
    if (m.start < at) continue;
    parts.push(text.slice(at, m.start));
    parts.push(<b key={m.start} className={`mention ${!m.ids || m.ids.includes(me) ? 'me' : ''}`}>{text.slice(m.start, m.end)}</b>);
    at = m.end;
  }
  return <>{parts}{text.slice(at)}</>;
}

const hhmm = (iso) => new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// visible: false si se está viendo otra sección de la app (lo que llega queda sin leer). onUnread: total sin leer.
export default function Chat({ visible = true, onUnread, profile, roster, online, availOf = () => 'available', openWith, onBubble, onNotify }) {
  const me = profile.id;
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('global'); // 'global' | 'dms' (lista) | id de la otra persona
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [seenGlobal, setSeenGlobal] = useState(() => Number(localStorage.getItem(SEEN_KEY)) || 0);
  const [today, setToday] = useState(dayStart);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const onBubbleRef = useRef(onBubble);
  onBubbleRef.current = onBubble;
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;
  const rosterRef = useRef(roster);
  rosterRef.current = roster;
  const watching = useRef(null); // conversación que se está mirando: 'global', el id de la otra persona o null
  watching.current = visible && open ? tab : null;
  const [sug, setSug] = useState(null); // sugerencias de @: { start, options, i }

  // Carga inicial + mensajes nuevos en vivo
  useEffect(() => {
    let cancelled = false;
    let known = null; // ids ya recibidos; null hasta la primera carga (lo viejo no se avisa)
    const announce = (rows) => {
      if (!known) return;
      for (const m of rows) {
        if (known.has(m.id)) continue;
        known.add(m.id);
        if (m.sender === me || m.read_at) continue;
        if (m.recipient === me) onNotifyRef.current?.({ kind: 'dm', from: m.sender, body: m.body, watching: watching.current === m.sender });
        else if (!m.recipient && mentions(m.body, me, rosterRef.current)) onNotifyRef.current?.({ kind: 'mention', from: m.sender, body: m.body, watching: watching.current === 'global' });
      }
    };
    const add = (rows) => setMsgs((prev) => {
      const ids = new Set(prev.map((m) => m.id));
      const fresh = rows.filter((r) => !ids.has(r.id));
      return fresh.length ? [...prev, ...fresh].sort((a, b) => a.id - b.id) : prev;
    });
    const load = async () => {
      const [g, d] = await Promise.all([
        supabase.from('chat_messages').select('*').is('recipient', null).order('id', { ascending: false }).limit(200),
        supabase.from('chat_messages').select('*').not('recipient', 'is', null).order('id', { ascending: false }).limit(1000),
      ]);
      if (cancelled) return;
      if (g.error || d.error) {
        console.warn('Chat no disponible (¿falta la migración?):', (g.error || d.error).message);
        return;
      }
      const rows = [...g.data, ...d.data];
      add(rows);
      if (known) announce(rows.sort((a, b) => a.id - b.id)); // llegaron mientras no había conexión
      else known = new Set(rows.map((m) => m.id));
    };
    load();
    const ch = supabase
      .channel('chat-db')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, ({ new: m }) => {
        add([m]);
        announce([m]);
        if (!m.recipient && m.sender !== me) onBubbleRef.current?.(m.sender, m.body);
      })
      .subscribe((s) => { if (s === 'SUBSCRIBED') load(); }); // al (re)conectar, trae lo que se perdió
    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, [me]);

  // A la medianoche (Argentina) el chat general queda vacío
  useEffect(() => {
    const t = setInterval(() => setToday(dayStart()), 30000);
    return () => clearInterval(t);
  }, []);

  // Abrir / cerrar desde afuera: un privado (botón 💬 del panel Equipo), T (abre/cierra) y Esc (cierra)
  useEffect(() => {
    if (!openWith) return;
    if (openWith.toggle) { setOpen((o) => !o); return; } // tecla T
    if (openWith.close) { setOpen(false); return; }       // tecla Esc
    setOpen(true);
    if (openWith.id && openWith.id !== me) setTab(openWith.id);
    else if (openWith.global) setTab('global');
  }, [openWith, me]);

  const names = useMemo(() => new Map(roster.map((p) => [p.id, p])), [roster]);
  const nameOf = (id) => (id === me ? 'Vos' : names.get(id)?.name ?? 'Alguien');

  const global = msgs.filter((m) => !m.recipient && new Date(m.created_at).getTime() >= today);
  const dms = msgs.filter((m) => m.recipient);
  const peer = tab !== 'global' && tab !== 'dms' ? tab : null;
  const thread = peer ? dms.filter((m) => (m.sender === peer && m.recipient === me) || (m.sender === me && m.recipient === peer)) : global;

  const unreadFrom = useMemo(() => {
    const u = new Map();
    for (const m of dms) if (m.recipient === me && !m.read_at) u.set(m.sender, (u.get(m.sender) || 0) + 1);
    return u;
  }, [dms, me]);
  const dmUnread = [...unreadFrom.values()].reduce((a, b) => a + b, 0);
  const globalUnread = global.filter((m) => m.sender !== me && new Date(m.created_at).getTime() > seenGlobal).length;
  const visibleGlobal = visible && open && tab === 'global';
  const totalUnread = dmUnread + (visibleGlobal ? 0 : globalUnread);
  useEffect(() => { onUnread?.(totalUnread); }, [totalUnread]); // eslint-disable-line react-hooks/exhaustive-deps

  // Marcar como leído lo que se está viendo
  useEffect(() => {
    if (!open || !visible) return;
    if (tab === 'global' && global.length) {
      const last = new Date(global[global.length - 1].created_at).getTime();
      if (last > seenGlobal) { setSeenGlobal(last); localStorage.setItem(SEEN_KEY, String(last)); }
    }
    if (peer && unreadFrom.get(peer)) {
      const now = new Date().toISOString();
      setMsgs((prev) => prev.map((m) => (m.sender === peer && m.recipient === me && !m.read_at ? { ...m, read_at: now } : m)));
      supabase.rpc('mark_dm_read', { p_from: peer }).then(({ error: e }) => e && console.warn(e.message));
    }
  }, [open, visible, tab, peer, global, unreadFrom, seenGlobal, me]);

  // Bajar al último mensaje
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [thread.length, tab, open]);

  useEffect(() => { if (open && tab !== 'dms') inputRef.current?.focus(); }, [open, tab]);
  useEffect(() => { setError(''); setSug(null); }, [tab]);

  // ---------- Autocompletar @ (sólo en el general) ----------
  const refreshSug = (el) => {
    const s = peer ? null : suggest(el.value, el.selectionStart, roster.filter((p) => p.id !== me));
    setSug((old) => s && { ...s, i: old?.start === s.start ? Math.min(old.i, s.options.length - 1) : 0 });
  };
  const pick = (name) => {
    const el = inputRef.current;
    const head = `${text.slice(0, sug.start)}@${name} `;
    const next = (head + text.slice(el.selectionStart).replace(/^ /, '')).slice(0, MAX_LEN);
    setText(next);
    setSug(null);
    el.focus();
    requestAnimationFrame(() => el.setSelectionRange(head.length, head.length));
  };
  const onInputKey = (e) => {
    if (!sug) return;
    const n = sug.options.length;
    if (e.key === 'ArrowDown') setSug({ ...sug, i: (sug.i + 1) % n });
    else if (e.key === 'ArrowUp') setSug({ ...sug, i: (sug.i + n - 1) % n });
    else if (e.key === 'Enter' || e.key === 'Tab') pick(sug.options[sug.i]);
    else if (e.key === 'Escape') { e.stopPropagation(); setSug(null); } // cierra sólo la lista
    else return;
    e.preventDefault();
  };

  const send = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    const { data, error: err } = await supabase
      .from('chat_messages')
      .insert({ sender: me, recipient: peer, body })
      .select()
      .single();
    setSending(false);
    if (err) { setError(err.message); return; }
    setText('');
    setSug(null);
    setMsgs((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
    if (!peer) onBubbleRef.current?.(me, body);
    inputRef.current?.focus();
  };

  // Lista de privados: primero las conversaciones más recientes, después el resto
  const people = useMemo(() => {
    const last = new Map();
    for (const m of dms) {
      const other = m.sender === me ? m.recipient : m.sender;
      last.set(other, Math.max(last.get(other) || 0, m.id));
    }
    return roster
      .filter((p) => p.id !== me)
      .map((p) => ({ ...p, last: last.get(p.id) || 0 }))
      .sort((a, b) => b.last - a.last || a.name.localeCompare(b.name));
  }, [roster, dms, me]);

  if (!open) {
    return (
      <button className="btn chat-toggle" onClick={() => setOpen(true)} title="Abrir el chat (T)">
        💬 Chat <kbd className="key-hint">T</kbd> {totalUnread > 0 && <span className="unread">{totalUnread > 99 ? '99+' : totalUnread}</span>}
      </button>
    );
  }

  const peerInfo = peer && names.get(peer);

  return (
    <div className="chat pixel-box" onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); document.activeElement?.blur(); } }}>
      <div className="chat-head">
        <button className={`chat-tab ${tab === 'global' ? 'active' : ''}`} onClick={() => setTab('global')}>
          General {globalUnread > 0 && tab !== 'global' && <span className="unread">{globalUnread}</span>}
        </button>
        <button className={`chat-tab ${tab !== 'global' ? 'active' : ''}`} onClick={() => setTab('dms')}>
          Privados {dmUnread > 0 && <span className="unread">{dmUnread}</span>}
        </button>
        <button className="chat-close" onClick={() => setOpen(false)} aria-label="Cerrar chat" title="Cerrar (Esc, o T fuera del cuadro de texto)">✕</button>
      </div>

      {tab === 'dms' ? (
        <ul className="chat-people">
          {people.length === 0 && <li className="muted small">Todavía no hay más empleados.</li>}
          {people.map((p) => (
            <li key={p.id}>
              <button onClick={() => setTab(p.id)}>
                <span className="swatch" style={{ background: p.color }} />
                <span className="name">{p.name}{p.role === 'admin' && <span className="tag">ADMIN</span>}</span>
                {unreadFrom.get(p.id) > 0 && <span className="unread">{unreadFrom.get(p.id)}</span>}
                <span
                  className={`dot ${online.has(p.id) ? 'avail' : ''}`}
                  style={online.has(p.id) ? { '--c': AVAILABILITY[availOf(p.id)].color } : undefined}
                  title={online.has(p.id) ? AVAILABILITY[availOf(p.id)].label : 'Desconectado'}
                />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          {peer && (
            <div className="chat-peer">
              <button className="chat-back" onClick={() => setTab('dms')}>◀</button>
              <span className="swatch" style={{ background: peerInfo?.color }} />
              <span className="name">{peerInfo?.name ?? 'Alguien'}</span>
              <span className="muted small">{online.has(peer) ? AVAILABILITY[availOf(peer)].label.toLowerCase() : 'desconectado'}</span>
            </div>
          )}
          <div className="chat-list" ref={listRef}>
            {thread.length === 0 && (
              <p className="muted small chat-empty">
                {peer ? 'Mandale el primer mensaje. Sólo lo ven ustedes dos.' : 'Nadie escribió todavía hoy. El chat general se borra todos los días.'}
              </p>
            )}
            {thread.map((m, i) => {
              const mine = m.sender === me;
              const grouped = i > 0 && thread[i - 1].sender === m.sender
                && new Date(m.created_at) - new Date(thread[i - 1].created_at) < 120000;
              return (
                <div key={m.id} className={`chat-msg ${mine ? 'mine' : !peer && mentions(m.body, me, roster) ? 'to-me' : ''} ${grouped ? 'grouped' : ''}`}>
                  {!grouped && (
                    <div className="chat-meta">
                      {!peer && <span className="author" style={{ color: mine ? '#ffd166' : names.get(m.sender)?.color }}>{nameOf(m.sender)}</span>}
                      <span className="muted">{hhmm(m.created_at)}</span>
                    </div>
                  )}
                  <div className="chat-body">{peer ? m.body : <Body text={m.body} people={roster} me={me} />}</div>
                </div>
              );
            })}
          </div>
          {error && <p className="error small chat-error">{error}</p>}
          <form className="chat-form" onSubmit={send}>
            {sug && (
              <ul className="chat-sug" role="listbox" aria-label="Mencionar a">
                {sug.options.map((n, i) => (
                  <li
                    key={n}
                    role="option"
                    aria-selected={i === sug.i}
                    className={i === sug.i ? 'active' : ''}
                    onMouseDown={(e) => { e.preventDefault(); pick(n); }}
                  >@{n}</li>
                ))}
              </ul>
            )}
            <input
              ref={inputRef}
              value={text}
              maxLength={MAX_LEN}
              placeholder={peer ? `Mensaje privado a ${peerInfo?.name ?? '...'}` : 'Escribí al general (@ para mencionar)'}
              onChange={(e) => { setText(e.target.value); refreshSug(e.target); }}
              onKeyDown={onInputKey}
              onBlur={() => setSug(null)}
            />
            <button className="btn primary" disabled={sending || !text.trim()}>➤</button>
          </form>
        </>
      )}
    </div>
  );
}
