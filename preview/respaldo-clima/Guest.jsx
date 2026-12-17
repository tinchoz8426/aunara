// Lo que ve una visita que entra con un link temporal: la recepción y una sala, nada más.
// No usa ninguna tabla: los datos salen del RPC my_visit y del canal de su visita (src/visits.js).
import { useCallback, useEffect, useRef, useState } from 'react';
import { guestDb as db } from '../guestClient.js';
import { functionError } from '../supabaseClient.js';
import { OfficeGame } from '../game/engine.js';
import { DEFAULTS } from '../settings.js';
import { VISIT_ROOMS, inVisitZone, visitZoneAt } from '../game/map.js';
import { ScreenShare } from '../screenshare.js';
import { every } from '../ticker.js';
import { VideoCall } from '../videocall.js';
import { GUEST_COLORS, HEARTBEAT_MS, STALE_MS, VISIT_EVENTS, guestLook, roomName, until } from '../visits.js';
import Call, { CALL_NOTICES } from './Call.jsx';
import ScreenView from './ScreenView.jsx';
import CharacterPreview from './CharacterPreview.jsx';
import Swatches from './Swatches.jsx';
import Logo from './Logo.jsx';

const TOKEN_KEY = 'aunara.visita.token';

const Card = ({ children }) => (
  <div className="center-screen">
    <div className="pixel-box narrow login">
      <h1 className="title login-logo"><Logo size={64} stacked /></h1>
      {children}
    </div>
  </div>
);

export default function Guest({ token }) {
  const [step, setStep] = useState('loading'); // 'loading' | 'form' | 'inside' | 'ended' | 'error'
  const [invite, setInvite] = useState(null);
  const [visit, setVisit] = useState(null); // my_visit()
  const [error, setError] = useState('');

  const call = useCallback(async (body) => {
    const { data, error: err } = await db.functions.invoke('visit', { body: { token, ...body } });
    if (err?.name === 'FunctionsFetchError') throw new Error('No se pudo abrir la invitación. Revisá tu conexión y recargá la página; si sigue igual, avisale a quien te invitó.');
    if (err) throw new Error(await functionError(err));
    return data;
  }, [token]);

  // Si recargó la página, sigue adentro
  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const { data } = await db.auth.getSession();
        if (data.session && sessionStorage.getItem(TOKEN_KEY) === token) {
          const { data: v } = await db.rpc('my_visit');
          if (off) return;
          if (v) { setVisit(v); setStep('inside'); return; }
        }
        const { visit: info } = await call({ action: 'info' });
        if (!off) { setInvite(info); setStep('form'); }
      } catch (e) {
        if (!off) { setError(e.message); setStep('error'); }
      }
    })();
    return () => { off = true; };
  }, [token, call]);

  const enter = async (form) => {
    const cred = await call({ action: 'enter', ...form });
    const { error: err } = await db.auth.signInWithPassword(cred);
    if (err) throw err;
    sessionStorage.setItem(TOKEN_KEY, token);
    const { data: v, error: e2 } = await db.rpc('my_visit');
    if (e2) throw e2;
    if (!v) throw new Error('La visita terminó');
    setVisit(v);
    setStep('inside');
  };
  const finish = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    db.auth.signOut({ scope: 'local' });
    setStep('ended');
  }, []);

  if (step === 'loading') return <div className="center-screen"><p className="blink">Cargando la invitación...</p></div>;
  if (step === 'error') return <Card><p className="error">{error}</p></Card>;
  if (step === 'ended') return <Card><p>La visita terminó.</p><p className="muted">¡Gracias por venir! Ya podés cerrar esta página.</p></Card>;
  if (step === 'form') return <Welcome invite={invite} onEnter={enter} />;
  return <Inside visit={visit} onEnd={finish} />;
}

function Welcome({ invite, onEnter }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(GUEST_COLORS[0]);
  const [gender, setGender] = useState('male');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <Card>
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (busy || !name.trim()) return;
        setBusy(true);
        setError('');
        try { await onEnter({ name: name.trim(), color, gender }); } catch (err) { setError(err.message); setBusy(false); }
      }}>
        <p><b>{invite.host}</b> te invita a su oficina virtual.</p>
        <p className="muted">{invite.name} · {roomName(invite.room)} · hasta el {until(invite.expires_at)}</p>
        <label>
          Tu nombre
          <input value={name} maxLength={32} required autoFocus onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="guest-looks" role="group" aria-label="Tu personaje">
          {[['male', 'Hombre'], ['female', 'Mujer']].map(([id, label]) => (
            <button key={id} type="button" className={`btn ${gender === id ? 'active' : ''}`} aria-pressed={gender === id} onClick={() => setGender(id)}>
              <CharacterPreview look={guestLook({ color, gender: id })} animate={gender === id} />
              {label}
            </button>
          ))}
        </div>
        <Swatches label="Remera" options={GUEST_COLORS} value={color} onChange={setColor} />
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy || !name.trim()}>{busy ? 'Entrando...' : '▶ Entrar'}</button>
        <p className="muted small">Quienes estén en la recepción y en la sala van a ver tu nombre. No hace falta crear una cuenta.</p>
      </form>
    </Card>
  );
}

function Inside({ visit, onEnd }) {
  const me = visit.guest.id;
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const actions = useRef({});
  const [status, setStatus] = useState('conectando');
  const [zone, setZone] = useState('reception');
  const [busy, setBusy] = useState(false);
  const [people, setPeople] = useState(new Map()); // a quién veo: id -> { name, color, at, sharing, inCall }
  const [card, setCard] = useState(null);
  const [call, setCall] = useState(null);
  const [notice, setNotice] = useState(null);
  const [view, setView] = useState(null); // pantalla compartida que estoy viendo

  useEffect(() => {
    let off = false;
    let channel = null;
    let ready = false;
    let inCall = false;
    let myZone = 'reception';
    const seen = new Map();
    const spot = VISIT_ROOMS[visit.room];
    const send = (event, payload) => { if (ready) channel.send({ type: 'broadcast', event, payload }); };

    const game = new OfficeGame(canvasRef.current, {
      onPlayerClick: (id, x, y) => setCard(id ? { id, x, y } : null),
      onLocalMove: ({ x, y }) => {
        setCard(null);
        publish();
        // Las puertas comunican directo la recepción con la sala: el pasillo no es parte de la visita
        if (x === spot.receptionDoor.x && y === spot.receptionDoor.y) go('room');
        else if (x === spot.door.x && y === spot.door.y) go('reception');
      },
    });
    gameRef.current = game;
    const publish = () => {
      const p = game.players.get(me);
      if (p) send('v-state', { id: me, name: `${visit.guest.name} · visita`, look: guestLook(visit.guest), x: p.x, y: p.y, dir: p.dir, inCall });
    };
    const refresh = () => {
      game.setOnline([me, ...seen.keys()]);
      if (!off) setPeople(new Map(seen));
    };
    const drop = (id) => { if (seen.delete(id)) { game.removePlayer(id); refresh(); } };

    // Pasar a la sala o volver: lo decide el servidor (la puerta puede estar cerrada)
    let going = false;
    const go = async (to) => {
      if (going) return;
      going = true;
      setBusy(true);
      const { error } = await db.rpc('guest_enter', { p_zone: to });
      going = false;
      if (off) return;
      setBusy(false);
      const next = error ? myZone : to;
      myZone = next;
      setZone(next);
      const at = next === 'room' ? spot.inside : { x: 5, y: 21 };
      game.teleport(at.x, at.y);
      if (error) game.say(error.message.includes('ocupada') ? 'La sala está ocupada' : error.message);
      reconcile();
    };
    actions.current.go = go;

    const share = new ScreenShare({ me, send, canView: () => false, onChange: (st) => { if (!off) setView(st.viewing); } });
    actions.current.retry = () => share.retry();
    const reconcile = () => {
      const sharer = myZone === 'room' ? [...seen].find(([, p]) => p.sharing)?.[0] : null;
      if (share.viewing && share.viewing.sharer !== sharer) share.leaveView();
      else if (share.viewing && !share.viewing.stream && Date.now() - share.viewing.at > 4000) share.retry();
      if (sharer && !share.viewing) share.join(sharer, visit.room);
    };
    const vcall = new VideoCall({
      me,
      send,
      onNotice: (n) => { if (!off) setNotice({ ...n, name: seen.get(n.peer)?.name ?? 'esa persona' }); },
      onChange: (st) => {
        if (off) return;
        setCall(st);
        if (st) setNotice(null);
        const on = Boolean(st) && st.phase !== 'incoming';
        if (on !== inCall) { inCall = on; game.setLocalCall(on); publish(); }
      },
    });
    Object.assign(actions.current, {
      start: (id) => vcall.start(id),
      accept: () => vcall.accept(),
      decline: () => vcall.decline(),
      hangup: () => vcall.hangup(),
      toggle: (kind) => vcall.toggle(kind),
    });

    const receive = (event, p) => {
      if (!p || typeof p !== 'object') return;
      if (event === 'v-hello') publish();
      else if (event === 'v-gone') drop(p.id);
      else if (event === 'v-state') {
        if (typeof p.id !== 'string' || p.id === me || !Number.isInteger(p.x) || !Number.isInteger(p.y) || !visitZoneAt(visit.room, p.x, p.y)) return;
        const look = { ...guestLook({ color: '#566c86', gender: 'male' }), ...p.look };
        const name = String(p.name ?? '').slice(0, 45) || 'Alguien';
        const isNew = !seen.has(p.id);
        seen.set(p.id, { name, color: look.color, at: Date.now(), sharing: p.sharing === true, inCall: p.inCall === true });
        game.upsertProfile({ id: p.id, display_name: name, ...look, x: p.x, y: p.y, direction: p.dir });
        game.setRemoteState(p.id, { avail: p.avail, focus: p.focus, inCall: p.inCall, sharing: p.sharing === true ? visit.room : null });
        refresh();
        if (isNew) publish();
        reconcile();
      } else if (event.startsWith('share-')) share.handle(event, p);
      else vcall.handle(event, p);
    };

    game.setArea((x, y) => inVisitZone(visit.room, 'reception', x, y) || inVisitZone(visit.room, 'room', x, y)
      || (x === spot.receptionDoor.x && y === spot.receptionDoor.y) || (x === spot.door.x && y === spot.door.y));
    game.reserved = new Map(visit.seats.map((s) => [s, 'otra persona']));
    game.setPets(visit.pets ?? DEFAULTS);
    game.setTheme(visit.theme);
    game.setLocal(me);
    game.upsertProfile({ id: me, display_name: visit.guest.name, ...guestLook(visit.guest), x: 5, y: 22, direction: 'up' });
    game.start();

    const stop = () => {
      send('v-gone', { id: me });
      share.destroy();
      vcall.destroy();
    };
    const check = async () => {
      const { data, error } = await db.rpc('my_visit');
      if (off || error) return;
      if (!data) { stop(); onEnd(); return; }
      game.setPets(data.pets ?? DEFAULTS); // ¿un admin cambió algo?
      game.setTheme(data.theme);
    };
    actions.current.leave = async () => {
      stop();
      await db.rpc('leave_visit');
      onEnd();
    };
    (async () => {
      await db.rpc('guest_enter', { p_zone: 'reception' }); // si recargó estando en la sala
      await db.realtime.setAuth();
      if (off) return;
      channel = db.channel(`visit:${visit.id}`, { config: { private: true, broadcast: { self: false } } });
      VISIT_EVENTS.forEach((event) => channel.on('broadcast', { event }, ({ payload }) => receive(event, payload)));
      channel.subscribe((s) => {
        if (off) return;
        ready = s === 'SUBSCRIBED';
        setStatus(ready ? 'online' : s === 'CLOSED' ? 'desconectado' : 'error');
        if (ready) { send('v-hello', { id: me }); publish(); } else check();
      });
    })();

    const beat = every(HEARTBEAT_MS, () => {
      publish();
      for (const [id, p] of [...seen]) if (Date.now() - p.at > STALE_MS) drop(id);
    });
    const watch = every(1000, reconcile);
    const poll = every(20000, check); // ¿terminaron la visita?
    const onHide = () => { vcall.hangup(); send('v-gone', { id: me }); };
    window.addEventListener('pagehide', onHide);
    return () => {
      [beat, watch, poll].forEach((end) => end());
      window.removeEventListener('pagehide', onHide);
      stop();
      off = true;
      game.stop();
      if (channel) db.removeChannel(channel);
    };
  }, [visit, me, onEnd]);

  const person = (id) => people.get(id) ?? { name: 'Alguien', color: '#566c86' };
  const inRoom = zone === 'room';
  const pad = (dir, label) => (
    <button
      className="btn pad"
      onPointerDown={(e) => { e.preventDefault(); gameRef.current?.press(dir); }}
      onPointerUp={() => gameRef.current?.release(dir)}
      onPointerLeave={() => gameRef.current?.release(dir)}
      onPointerCancel={() => gameRef.current?.release(dir)}
    >{label}</button>
  );
  const rect = canvasRef.current?.getBoundingClientRect();

  return (
    <div className="app">
      <header className="topbar">
        <Logo size={28} className="logo" />
        <div className="user">
          <span>{visit.guest.name}</span>
          <span className="badge">VISITA</span>
          <button className="btn small danger" onClick={() => actions.current.leave?.()}>Salir</button>
        </div>
      </header>
      <main className="office-full">
        <canvas ref={canvasRef} className="office-canvas" />

        <div className={`guest-panel pixel-box ${visit.room === 'manager' ? 'right' : ''}`}>
          <b>{inRoom ? roomName(visit.room) : 'Recepción'}</b>
          <span className="muted">
            {people.size ? `Con vos: ${[...people.values()].map((p) => p.name).join(', ')}.`
              : inRoom ? 'Todavía no hay nadie.' : `Si ${visit.host} está en la oficina, ya recibió el aviso de que llegaste.`}
          </span>
          {people.size > 0 && <span className="muted">Tocá a una persona para hacerle una videollamada.</span>}
          <button className="btn small primary" disabled={busy} onClick={(e) => { e.currentTarget.blur(); actions.current.go?.(inRoom ? 'reception' : 'room'); }}>
            {inRoom ? '← Volver a la recepción' : `Ir a ${roomName(visit.room)} →`}
          </button>
        </div>

        {view && (
          <ScreenView
            key={view.sharer}
            stream={view.stream}
            failed={view.failed}
            title={`Pantalla de ${person(view.sharer).name}`}
            onRetry={() => actions.current.retry?.()}
          />
        )}

        {card && people.has(card.id) && (
          <div
            className="player-card pixel-box"
            role="dialog"
            aria-label={person(card.id).name}
            style={{
              left: `clamp(120px, ${card.x - (rect?.left ?? 0)}px, calc(100% - 120px))`,
              top: `clamp(16px, ${card.y - (rect?.top ?? 0) + 24}px, calc(100% - 140px))`,
            }}
          >
            <div className="card-head">
              <span className="swatch" style={{ background: person(card.id).color }} />
              <b>{person(card.id).name}</b>
              <button className="ask-close" onClick={() => setCard(null)} aria-label="Cerrar">✕</button>
            </div>
            <button
              className="btn primary"
              disabled={person(card.id).inCall || Boolean(call)}
              onClick={() => { setCard(null); setNotice(null); actions.current.start?.(card.id); document.activeElement?.blur(); }}
            >{person(card.id).inCall ? 'En una llamada' : '📹 Videollamada'}</button>
          </div>
        )}

        {call && <Call key={call.id} call={call} person={person(call.peer)} actions={actions.current} />}
        {notice && !call && (
          <div className="call-notice pixel-box" role="status">
            <span>📹 {CALL_NOTICES[notice.type]?.(notice.name)}</span>
            <button className="ask-close" onClick={() => setNotice(null)} aria-label="Cerrar">✕</button>
          </div>
        )}

        <div className="hint"><span className={`status ${status}`}>● {status}</span></div>
        <div className="dpad">
          <span />{pad('up', '▲')}<span />
          {pad('left', '◀')}<span />{pad('right', '▶')}
          <span />{pad('down', '▼')}<span />
        </div>
      </main>
    </div>
  );
}
