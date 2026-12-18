// La oficina en vivo: arma el juego, se conecta al canal "office" y junta movimiento, presencia, visitas, pantalla
// compartida, videollamadas y partidas. Office.jsx la llama una vez por persona; devuelve cómo desconectarse.
import { backend } from '../../backend/index.js';
import { OfficeGame } from '../../game/engine.js';
import { SHARE_ROOMS, roomAt, zoneAt } from '../../game/map.js';
import { DUELS } from '../../game/duelGames.js';
import { isStatusEmoji } from '../../game/emojis.js';
import { loadWorkplace } from '../../game/workplace.js';
import { dayAR } from '../../dailyNotes.js';
import { DuelSession } from '../../duel.js';
import { notify } from '../../notifications.js';
import { cleanStation } from '../../radio.js';
import { ScreenShare } from '../../screenshare.js';
import { every } from '../../ticker.js';
import { CALL_EVENTS, VideoCall } from '../../videocall.js';
import { VisitHub, guestLook } from '../../visits.js';
import { AVAIL_KEY, EMOJI_KEY } from './keys.js';
import { officeLoaders } from './loaders.js';
import { positionSaver } from './position.js';
import { latestRadio, readPresence } from './presence.js';
import { unlockWatcher } from './unlocks.js';

// refs: lo que la pantalla y la conexión se prestan. Algunos los completa esta función (gameRef, shareRef, callRef,
//   duelRef, reactRef, loadRef, roomActions y parte de photoRef, radioRef y notesRef).
// set: los setters de estado de Office.jsx. miss(tipo, id): algo que llegó en modo concentración.
export function connectOffice({ profile, canvas, refs, set, miss, onSelfDeleted, onOpenOffice }) {
  const { gameRef, shareRef, callRef, duelRef, reactRef, loadRef, roomActions, photoRef, radioRef, notesRef, soundRef, focusRef, hereRef } = refs;
  const me = profile.id;
  let channel = null;
  let subscribed = false;
  let liveState = { item: null, action: null }; // ítem en la mano / acción en curso (Presence)
  let sharingRoom = null; // sala donde estoy compartiendo pantalla (va en la Presence)
  let inCall = false; // estoy en una videollamada (va en la Presence)
  let dueling = null; // juego de a dos en curso (va en la Presence)
  let sharersNow = new Map(); // id -> sala, según la Presence
  let stopChanges = null;
  let cancelled = false;
  let officeIds = []; // empleados conectados, según la Presence
  const guestsNow = new Map(); // visitas conectadas
  const trackPresence = () => {
    if (channel && subscribed) channel.track({ online_at: new Date().toISOString(), ...liveState });
  };

  const unlocks = unlockWatcher(set);
  const position = positionSaver(me, { onSaved: () => unlocks.check() });
  const load = officeLoaders({
    me, gameRef, soundRef, set,
    alive: () => !cancelled,
    isSharing: () => Boolean(share.sharing),
    onVisits: (data) => hub.set(data),
  });
  loadRef.current = load;

  photoRef.current = { ...photoRef.current, shout: () => channel?.send('photo', { by: me }) };
  radioRef.current = {
    ...radioRef.current,
    set: (s) => {
      const next = { s, v: (liveState.radio?.v ?? 0) + 1, by: me };
      liveState = { ...liveState, radio: next };
      set.setRadio(next);
      trackPresence();
    },
  };
  notesRef.current = { ...notesRef.current, load: load.deskNotes, shout: () => channel?.send('notes', {}) };
  const dayTimer = setInterval(() => set.setToday(dayAR()), 60000); // a la medianoche arranca un parte nuevo

  // Cerrar / liberar: primero se terminan de guardar los movimientos, así el servidor
  // sabe que el personaje está adentro
  const roomRpc = async (fn, roomId) => {
    await position.flush();
    const { error } = await backend.rooms[fn](roomId);
    if (error) gameRef.current?.say(error.message);
    await load.locks();
  };
  roomActions.current = {
    lock: (roomId) => roomRpc('lock', roomId),
    unlock: (roomId) => roomRpc('unlock', roomId),
  };

  const closeWindows = () => { set.setMenu(null); set.setBoardOpen(false); set.setVisitsOpen(false); set.setEmojiOpen(false); };
  const game = new OfficeGame(canvas, {
    onStatusChange: set.setSeatStatus,
    onLocalState: (state) => { liveState = { ...state, sharing: sharingRoom, inCall, duel: dueling, radio: liveState.radio }; trackPresence(); hub.publish(); },
    onPlayerClick: (id, x, y) => set.setCard(id ? { id, x, y } : null),
    onDeskClick: (owner, mine, x, y) => notesRef.current?.desk(owner, mine, x, y),
    onDeskNote: (owner, mine) => notesRef.current?.desk(owner, mine),
    onBoard: () => { set.setVisitsOpen(false); set.setBoardOpen(true); },
    onRadio: () => set.setRadioOpen(true),
    onArcade: (g) => { closeWindows(); set.setArcade(g); },
    onDuel: (g) => { closeWindows(); if (!duelRef.current?.busy) set.setPicker({ game: g }); },
    onSound: (name, options) => soundRef.current.action(name, options),
    onPet: ({ kind, t }) => channel?.send('pet', { id: me, kind, t }),
    onZoomChange: set.setZoom,
    onLocalMove: ({ teleport, ...pos }) => {
      set.setCard(null);
      set.setArcade(null); // se alejó de la máquina
      set.setPicker(null);
      set.setHere(zoneAt(pos.x, pos.y)?.id ?? null);
      set.setRoom(roomAt(pos.x, pos.y)?.id ?? null);
      setTimeout(() => { if (!cancelled) reconcileShare(); }, 0); // ¿entré / salí de una sala con pantalla compartida?
      // 1) en vivo para los demás (broadcast, sin tocar la BD)
      channel?.send('move', { id: me, ...pos });
      hub.publish();
      // 2) en la BD, cada tanto
      if (teleport) position.teleported(pos); else position.moved(pos);
    },
  });
  gameRef.current = game;
  game.setLocal(me);

  // ---------- Visitas ----------
  // Señales de pantalla compartida y videollamada: por el canal de la visita si son para una, si no por "office"
  const signal = (event, payload) => {
    if (!hub.send(event, payload)) channel?.send(event, payload);
  };
  const applyOnline = () => {
    game.setOnline([...officeIds, ...guestsNow.keys()]);
    set.setGuestsHere(new Map(guestsNow));
  };
  const hub = new VisitHub({
    getState: () => {
      const p = game.players.get(me);
      return p ? { id: me, name: p.name, look: p.look, x: p.x, y: p.y, dir: p.dir, avail: p.avail, focus: p.focus, inCall, sharing: sharingRoom } : null;
    },
    onGuest: (g, { x, y, dir, inCall: busy }) => {
      const look = guestLook(g);
      guestsNow.set(g.user_id, { name: `${g.name} · visita`, color: g.color, visit_id: g.visit_id, zone: g.zone, inCall: busy });
      game.upsertProfile({ id: g.user_id, display_name: `${g.name} · visita`, role: 'guest', ...look, x, y, direction: dir });
      game.setRemoteState(g.user_id, { inCall: busy });
      applyOnline();
    },
    onGone: (id) => {
      guestsNow.delete(id);
      game.removePlayer(id);
      applyOnline();
      share.prune();
      if (vcall.call?.peer === id) vcall.hangup();
    },
    onSignal: (event, payload) => (event.startsWith('share-') ? share : vcall).handle(event, payload),
  });

  // ---------- Compartir pantalla ----------
  const zoneOf = (id) => {
    const p = game.players.get(id);
    return p ? zoneAt(p.x, p.y)?.id ?? null : null;
  };
  const share = new ScreenShare({
    me,
    send: signal,
    canView: (id, r) => game.online.has(id) && zoneOf(id) === r,
    onChange: (st) => {
      set.setShare(st);
      const r = st.sharing?.room ?? null;
      if (r !== sharingRoom) {
        sharingRoom = r;
        liveState = { ...liveState, sharing: r };
        game.setLocalSharing(Boolean(r));
        trackPresence();
        hub.publish();
      }
    },
  });
  shareRef.current = share;
  // Se llama seguido: corta lo que ya no corresponde y se conecta solo a quien comparte en mi sala
  const reconcileShare = () => {
    const zone = zoneOf(me);
    if (share.sharing && zone !== share.sharing.room) share.stop();
    share.prune();
    if (share.viewing) {
      const v = share.viewing;
      if (sharersNow.get(v.sharer) !== v.room || zone !== v.room) share.leaveView();
      else if (!v.stream && Date.now() - v.at > 4000) share.retry(); // no respondió: volver a pedir
    }
    if (!share.viewing && !share.sharing && SHARE_ROOMS.has(zone)) {
      const sharer = [...sharersNow].find(([id, r]) => id !== me && r === zone)?.[0];
      if (sharer) share.join(sharer, zone);
    }
  };
  const stopShareTimer = every(1000, reconcileShare);

  // ---------- Videollamadas ----------
  const vcall = new VideoCall({
    me,
    send: signal,
    onChange: (st) => {
      set.setCall(st);
      if (st) set.setCallNotice(null);
      const busy = Boolean(st) && st.phase !== 'incoming';
      if (busy !== inCall) {
        inCall = busy;
        liveState = { ...liveState, inCall };
        game.setLocalCall(inCall);
        trackPresence();
        hub.publish();
      }
    },
    onNotice: (n) => { if (n?.type === 'missed' && focusRef.current) miss('call', n.peer); else set.setCallNotice(n); },
  });
  callRef.current = vcall;

  // ---------- Partidas de a dos ----------
  const duels = new DuelSession({
    me,
    send: (payload) => channel?.send('duel', payload),
    onChange: (st) => {
      set.setDuel(st);
      if (st) { set.setDuelNotice(null); set.setPicker(null); set.setArcade(null); }
      const now = st?.phase === 'playing' ? st.game : null;
      if (now === dueling) return;
      dueling = now;
      liveState = { ...liveState, duel: now };
      game.setLocalDuel(now);
      trackPresence();
    },
    onNotice: set.setDuelNotice,
    isFocused: () => Boolean(focusRef.current),
    onBlocked: (id) => miss('duel', id),
    onSound: (type, level) => soundRef.current.action('duel', { type, level }),
    onStart: (id, side) => { // cada uno a su lado de la mesa
      const [x, y, dir] = DUELS[id].spots[side];
      game.teleport(x, y, dir, { sit: true });
    },
  });
  duelRef.current = duels;
  const onPageHide = () => { vcall.hangup(); duelRef.current?.leave(); }; // cerró la pestaña: avisar al otro
  window.addEventListener('pagehide', onPageHide);

  // Reacción: se ve en el propio personaje y se manda a los demás por broadcast
  reactRef.current = (emoji) => {
    if (game.react(emoji)) channel?.send('react', { id: me, emoji });
  };
  set.setHere(zoneAt(profile.x, profile.y)?.id ?? null);
  set.setRoom(roomAt(profile.x, profile.y)?.id ?? null);

  // ---------- Conexión ----------
  const refreshRoster = () => {
    set.setRoster([...game.players.values()].filter((p) => p.role !== 'guest').map((p) => ({ id: p.id, name: p.name, role: p.role, color: p.look.color, email: p.email }))
      .sort((a, b) => a.name.localeCompare(b.name)));
  };

  const onPresence = (state) => {
    const ids = Object.keys(state);
    officeIds = ids;
    duelRef.current?.setOnline(ids);
    applyOnline();
    set.setOnlineIds(ids);
    for (const id of ids) if (state[id]) game.setRemoteState(id, state[id]);
    const now = readPresence(state, me);
    // Si hay una estación más nueva, se vuelve a anunciar, por si se va quien la puso
    const before = liveState.radio;
    const radio = latestRadio(state, me, before ?? null);
    if (radio && radio !== before) {
      liveState = { ...liveState, radio };
      set.setRadio(radio);
      trackPresence();
      if (radio.s !== cleanStation(before?.s) && radio.by !== me && hereRef.current === 'kitchen') radioRef.current?.told(radio);
    }
    sharersNow = now.sharers;
    set.setSharers(now.sharers);
    set.setAvails(now.avails);
    set.setPlaces(now.places);
    set.setFocuses(now.focuses);
    set.setInCallIds(now.inCall);
    set.setDueling(now.dueling);
    reconcileShare();
  };

  // Cambios en las tablas: altas, bajas, cambios de apariencia...
  const onTable = {
    profiles: (change) => {
      if (change.type === 'DELETE') {
        if (change.old.id === me) { onSelfDeleted(); return; }
        game.removePlayer(change.old.id);
      } else {
        game.upsertProfile(change.new);
      }
      if (change.type !== 'UPDATE') load.board(); // ingresos nuevos
      refreshRoster();
    },
    room_locks: () => load.locks(),
    office_settings: () => load.settings(),
    desks: () => load.desks(),
    desk_setups: () => load.desks(),
    daily_notes: () => load.notes(),
    desk_notes: (change) => {
      load.deskNotes();
      if (change.type === 'INSERT' && change.new.recipient === me) notesRef.current?.arrived(change.new.sender);
    },
    visits: () => load.visits(),
    guests: () => load.visits(),
    birthdays: () => load.board(),
    announcements: (change) => {
      load.board();
      if (change.type !== 'INSERT' || change.new.author === me) return;
      miss('board');
      notify('📌 Nuevo anuncio en la cartelera', {
        body: share.sharing ? '' : change.new.title, tag: 'board', onClick: () => { onOpenOffice?.(); set.setBoardOpen(true); },
      });
    },
  };

  (async () => {
    const { data, error } = await backend.profiles.list();
    if (cancelled) return;
    if (error) { set.setStatus('error'); console.error(error); return; }
    data.forEach((p) => game.upsertProfile(p));
    const saved = localStorage.getItem(EMOJI_KEY);
    if (isStatusEmoji(saved)) game.setStatusEmoji(saved); // emoji fijo de la última vez
    game.setAvailability(sessionStorage.getItem(AVAIL_KEY));
    game.setWorkplace(loadWorkplace(me));
    game.setFocus(focusRef.current?.until);
    refreshRoster();
    await load.locks();
    game.start();

    // Registrar el día de hoy (para los desbloqueos por días)
    await unlocks.check();
    await backend.profiles.checkin();
    unlocks.check();

    // Canal privado: movimiento en vivo + presencia (quién está conectado)
    if (cancelled) return;
    channel = backend.live.channel('office', { presenceKey: me });
    channel
      .on('move', (payload) => game.applyRemoteMove(payload))
      .on('react', (payload) => game.applyReaction(payload?.id, payload?.emoji))
      .on('pet', (payload) => game.applyPet(payload?.id, payload?.kind, payload?.t))
      .on('notes', () => load.deskNotes())
      .on('photo', (payload) => photoRef.current?.start(typeof payload?.by === 'string' ? payload.by : null))
      .on('duel', (payload) => duels.handle(payload))
      .on('share-join', (payload) => share.handle('share-join', payload))
      .on('share-leave', (payload) => share.handle('share-leave', payload))
      .on('share-signal', (payload) => share.handle('share-signal', payload))
      .on('share-stop', (payload) => share.handle('share-stop', payload))
      .onPresence(onPresence);
    CALL_EVENTS.forEach((event) => channel.on(event, (payload) => vcall.handle(event, payload)));
    channel.open((s) => {
      if (cancelled) return;
      subscribed = s === 'online';
      set.setStatus(s === 'closed' ? 'desconectado' : s);
      if (subscribed) trackPresence();
    });

    // Al (re)conectar se vuelve a leer todo, por si algo cambió mientras no había conexión
    stopChanges = backend.live.changes(Object.keys(onTable), (change) => onTable[change.table]?.(change),
      () => { load.locks(); load.settings(); load.desks(); load.notes(); load.deskNotes(); load.board(); load.visits(); });
  })();

  // Guardar la posición si se cierra / oculta la pestaña
  const onHide = () => { if (document.visibilityState === 'hidden') position.flush(); };
  document.addEventListener('visibilitychange', onHide);

  return () => {
    position.flush();
    // Al salir de la app se libera la sala que uno había cerrado
    const mine = [...(gameRef.current?.locks ?? [])].filter(([, l]) => l.by === me).map(([r]) => r);
    mine.forEach((r) => position.then(() => backend.rooms.unlock(r)));
    cancelled = true;
    unlocks.stop();
    stopShareTimer();
    clearInterval(dayTimer);
    share.destroy();
    window.removeEventListener('pagehide', onPageHide);
    vcall.destroy();
    duels.destroy();
    hub.destroy();
    callRef.current = null;
    shareRef.current = null;
    document.removeEventListener('visibilitychange', onHide);
    game.stop();
    channel?.close();
    stopChanges?.();
  };
}
