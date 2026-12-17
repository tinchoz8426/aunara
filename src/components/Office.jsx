import { useEffect, useRef, useState } from 'react';
import { supabase } from '../supabaseClient.js';
import { OfficeGame, SEAT_STATUS } from '../game/engine.js';
import { dayAR, fetchNotes, notesOf, weekday } from '../dailyNotes.js';
import DailyNotes from './DailyNotes.jsx';
import { boardView, fetchBoard, loadSeen, newsKeys, saveSeen } from '../board.js';
import Board from './Board.jsx';
import Arcade from './Arcade.jsx';
import { VisitHub, fetchVisits, guestLook, isActive, roomName } from '../visits.js';
import Visits from './Visits.jsx';
import { fetchDesks } from '../desks.js';
import { DESKS, SECTORS, SHARE_ROOMS, zoneAt, roomAt } from '../game/map.js';
import { ScreenShare, canShareScreen } from '../screenshare.js';
import { every } from '../ticker.js';
import { loadParts, playAction, playAlert, playAmbient, playThunder, soundsOn } from '../sounds.js';
import Duel, { DuelPicker } from './Duel.jsx';
import { DuelSession, DUEL_NOTICES } from '../duel.js';
import { DUELS } from '../game/duelGames.js';
import SoundButton from './SoundButton.jsx';
import WeatherButton, { useWeather } from './WeatherButton.jsx';
import RadioButton from './RadioButton.jsx';
import { PhotoCountdown, PhotoWindow } from './Photo.jsx';
import { groupPhoto } from '../game/photo.js';
import { STATIONS, cleanStation, newerRadio } from '../radio.js';
import { isNight } from '../daylight.js';
import { DEFAULTS, fetchSettings } from '../settings.js';
import { VideoCall, CALL_EVENTS } from '../videocall.js';
import Call, { CALL_NOTICES } from './Call.jsx';
import { isAway, notify, notifyState, setQuiet, enableNotifications, disableNotifications } from '../notifications.js';
import Focus, { FocusLeft } from './Focus.jsx';
import { cleanFocus, loadFocus, missedText, saveFocus, shownState } from '../focus.js';
import ScreenView from './ScreenView.jsx';
import Chat from './Chat.jsx';
import { fetchMyNotes, fetchNoteMarks, removeNote } from '../deskNotes.js';
import { NoteComposer, NoteReader } from './DeskNotes.jsx';
import { AVAILABILITY, cleanAvailability } from '../game/availability.js';
import { WORKPLACE, cleanWorkplace, loadWorkplace, saveWorkplace } from '../game/workplace.js';
import { REACTIONS, STATUS_EMOJIS, isStatusEmoji } from '../game/emojis.js';

const EMOJI_KEY = 'aunara.emoji';
const AVAIL_KEY = 'aunara.avail'; // en sessionStorage: se mantiene al recargar, pero al otro día arranca en Disponible

const MENUS_KEY = 'aunara.menusHidden'; // botones de arriba a la izquierda ocultos

const PERSIST_DELAY = 700; // ms sin moverse antes de guardar la posición en la BD
const PERSIST_MAX_WAIT = 2000; // mientras camina, guardar al menos cada 2 s (cuenta pasos)

// active: false cuando se está viendo otra sección (Mi personaje, Ayuda...). La oficina sigue conectada por
// detrás: sólo quedan a la vista la videollamada, la pantalla compartida y los avisos.
export default function Office({ active = true, profile, onSelfDeleted, onOpenOffice, onOpenWardrobe, onOpenDesk, onUnread }) {
  const activeRef = useRef(active);
  activeRef.current = active;
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [roster, setRoster] = useState([]);
  const [onlineIds, setOnlineIds] = useState([]);
  const [status, setStatus] = useState('conectando');
  const [toasts, setToasts] = useState([]);
  const [menu, setMenu] = useState(null); // 'avail' | 'focus' | 'daily' | 'team' | 'goto' | null (un desplegable abierto a la vez)
  const [menusHidden, setMenusHidden] = useState(() => localStorage.getItem(MENUS_KEY) === '1');
  const [zoom, setZoom] = useState(1);
  const [sound, setSound] = useState(soundsOn); // sonidos prendidos
  const [soundParts, setSoundParts] = useState(loadParts); // cuáles: { ambient, actions, alerts }
  const soundRef = useRef(null);
  const [here, setHere] = useState(null); // sector donde está el personaje
  const [room, setRoom] = useState(null); // sala con puerta donde está el personaje (o null)
  const [locks, setLocks] = useState(new Map()); // salas con la puerta cerrada: room -> { by }
  const [lockBusy, setLockBusy] = useState(false);
  const roomActions = useRef(null);
  const [share, setShare] = useState({ sharing: null, viewing: null }); // estado de compartir pantalla
  const [sharers, setSharers] = useState(new Map()); // quién comparte: id -> sala
  const [shareError, setShareError] = useState('');
  const shareRef = useRef(null);
  const [call, setCall] = useState(null); // videollamada en curso (src/videocall.js)
  const [callNotice, setCallNotice] = useState(null); // cómo terminó: { type, peer }
  const [inCallIds, setInCallIds] = useState(new Set()); // quiénes están en una llamada
  const [card, setCard] = useState(null); // tarjeta del personaje tocado: { id, x, y }
  const callRef = useRef(null);
  const [notif, setNotif] = useState(notifyState); // avisos del navegador
  const [notes, setNotes] = useState(null); // partes del día de los últimos días (null: sin datos)
  const [deskNotes, setDeskNotes] = useState([]); // notitas pegadas en mi escritorio
  const [noteFor, setNoteFor] = useState(null); // escribiendo una notita para: id
  const [notesOpen, setNotesOpen] = useState(false); // leyendo las mías
  const [notesNotice, setNotesNotice] = useState(0); // "Te dejaron N notitas": al entrar o cuando llega una
  const notesRef = useRef(null); // { load, shout, arrived }
  const [radio, setRadio] = useState(null); // radio de la cafetería: { s: estación, v: versión, by: quién } (null: la de siempre)
  const [radioOpen, setRadioOpen] = useState(false);
  const [radioNote, setRadioNote] = useState(null); // "Leo puso Lo-fi"
  const radioRef = useRef(null); // { set(estación) }
  const hereRef = useRef(null);
  const [photo, setPhoto] = useState(null); // foto grupal: { phase: 'count', by, n } | { phase: 'flash' } | { phase: 'done', url, names, file }
  const photoRef = useRef(null); // { start, shout }
  const [today, setToday] = useState(() => dayAR());
  const loadNotesRef = useRef(null);
  const [board, setBoard] = useState(null); // cartelera: { announcements, birthdays, joined } (null: sin datos)
  const [boardOpen, setBoardOpen] = useState(false);
  const [arcade, setArcade] = useState(null); // arcade abierto: 'snake' | 'bricks' | 'ships' | null
  const [boardSeen, setBoardSeen] = useState(() => loadSeen(profile.id)); // novedades ya vistas
  const loadBoardRef = useRef(null);
  const [visits, setVisits] = useState(null); // links de visita vigentes: { visits, guests } (null: sin datos)
  const [visitsOpen, setVisitsOpen] = useState(false);
  const [guestsHere, setGuestsHere] = useState(new Map()); // visitas conectadas: id -> { name, color, visit_id, zone, inCall }
  const [picker, setPicker] = useState(null); // elegir con quién jugar: { game?, peer? }
  const [duel, setDuel] = useState(null); // partida de a dos (src/duel.js)
  const [duelNotice, setDuelNotice] = useState(null); // cómo terminó: { type, peer, game }
  const [dueling, setDueling] = useState(new Set()); // quiénes están en una partida
  const duelRef = useRef(null);
  const [arrived, setArrived] = useState(null); // aviso: llegó mi visita
  const loadVisitsRef = useRef(null);
  const [myDesk, setMyDesk] = useState(null); // mi escritorio (de DESKS) o null
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [myEmoji, setMyEmoji] = useState(() => (isStatusEmoji(localStorage.getItem(EMOJI_KEY)) ? localStorage.getItem(EMOJI_KEY) : null));
  const [myAvail, setMyAvail] = useState(() => cleanAvailability(sessionStorage.getItem(AVAIL_KEY)));
  const [myPlace, setMyPlace] = useState(() => loadWorkplace(profile.id)); // 'office' | 'remote' | null
  const [askPlace, setAskPlace] = useState(() => !loadWorkplace(profile.id)); // preguntar al entrar
  const [places, setPlaces] = useState(new Map()); // desde dónde están los demás conectados
  const [avails, setAvails] = useState(new Map()); // disponibilidad de los demás conectados: id -> estado
  const [focus, setFocus] = useState(() => loadFocus(profile.id)); // modo concentración: { until, missed } o null
  const [focuses, setFocuses] = useState(new Map()); // el de los demás: id -> hora de fin
  const [focusDone, setFocusDone] = useState(null); // aviso: terminó. { text, missed }
  const focusRef = useRef(focus);
  const reactRef = useRef(null);
  const [chatWith, setChatWith] = useState(null); // abrir el chat desde afuera: { id?, global?, n }
  const [seatStatus, setSeatStatus] = useState(new Map()); // id -> 'work' | 'meeting' | 'rest'

  useEffect(() => {
    const me = profile.id;
    let channel = null;
    let subscribed = false;
    let liveState = { item: null, action: null }; // ítem en la mano / acción en curso (Presence)
    let sharingRoom = null; // sala donde estoy compartiendo pantalla (va en la Presence)
    let inCall = false; // estoy en una videollamada (va en la Presence)
    let dueling = null; // juego de a dos en curso (va en la Presence)
    let sharersNow = new Map(); // id -> sala, según la Presence
    const trackPresence = () => {
      if (channel && subscribed) channel.track({ online_at: new Date().toISOString(), ...liveState });
    };
    let dbChannel = null;
    let persistTimer = null;
    let pending = null;
    let pendingSince = 0;
    let saving = Promise.resolve(); // guardados en orden (caminar y teletransportes)
    let cancelled = false;
    let officeIds = []; // empleados conectados, según la Presence
    const guestsNow = new Map(); // visitas conectadas
    let known = null; // Set de ítems desbloqueados ("kind:id")
    let checking = false;

    // Compara los desbloqueos con los que ya conocíamos y avisa los nuevos
    const checkUnlocks = async () => {
      if (checking || cancelled) return;
      checking = true;
      const { data, error } = await supabase.rpc('my_unlocked_cosmetics');
      checking = false;
      if (error || cancelled) return;
      const now = new Set(data.map((u) => `${u.kind}:${u.id}`));
      if (known) {
        const fresh = data.filter((u) => !known.has(`${u.kind}:${u.id}`));
        if (fresh.length) {
          const { data: items } = await supabase.from('cosmetics').select('kind,id,name');
          fresh.forEach((u) => {
            const name = items?.find((i) => i.kind === u.kind && i.id === u.id)?.name ?? u.id;
            const toastId = `${u.kind}:${u.id}:${Date.now()}`;
            setToasts((t) => [...t, { id: toastId, desk: u.kind.startsWith('desk_'), text: `¡Desbloqueaste ${name}!` }]);
            setTimeout(() => setToasts((t) => t.filter((x) => x.id !== toastId)), 5000);
          });
        }
      }
      known = now;
    };

    const persist = () => {
      clearTimeout(persistTimer);
      if (!pending) return;
      const { x, y, dir } = pending;
      pending = null;
      pendingSince = 0;
      saving = saving.then(() => supabase.from('profiles').update({ x, y, direction: dir }).eq('id', me)).then(({ error }) => {
        if (error) console.error('No se pudo guardar la posición:', error.message);
        else checkUnlocks();
      });
    };

    // Atajo "Ir a...": se guarda con el RPC teleport, que no suma pasos para los desbloqueos
    const persistTeleport = ({ x, y, dir }) => {
      persist(); // primero lo que se venía caminando
      saving = saving.then(async () => {
        const { error } = await supabase.rpc('teleport', { p_x: x, p_y: y, p_dir: dir });
        if (!error) return;
        console.warn('RPC teleport no disponible (¿falta la migración?):', error.message);
        const { error: e2 } = await supabase.from('profiles').update({ x, y, direction: dir }).eq('id', me);
        if (e2) console.error('No se pudo guardar la posición:', e2.message);
      });
    };

    // Puertas cerradas ("Ocupado"): se leen de la tabla room_locks
    const loadLocks = async () => {
      const { data, error } = await supabase.from('room_locks').select('room, locked_by');
      if (cancelled) return;
      if (error) { console.warn('No se pudieron leer las salas ocupadas (¿falta la migración?):', error.message); return; }
      const m = new Map(data.map((r) => [r.room, { by: r.locked_by }]));
      setLocks(m);
      gameRef.current?.setRoomLocks(m);
    };
    // Notitas: las marcas (quién tiene papelitos) las ven todos; el texto, sólo yo
    let firstNotes = true;
    const loadDeskNotes = async () => {
      const [marks, mine] = await Promise.all([fetchNoteMarks(), fetchMyNotes(me)]);
      if (cancelled) return;
      if (marks) gameRef.current?.setDeskNotes(marks);
      if (!mine) return;
      setDeskNotes(mine);
      if (firstNotes && mine.length) setNotesNotice(mine.length); // lo ve al entrar
      firstNotes = false;
    };
    photoRef.current = { ...photoRef.current, shout: () => channel?.send({ type: 'broadcast', event: 'photo', payload: { by: me } }) };
    radioRef.current = {
      ...radioRef.current,
      set: (s) => {
        const next = { s, v: (liveState.radio?.v ?? 0) + 1, by: me };
        liveState = { ...liveState, radio: next };
        setRadio(next);
        trackPresence();
      },
    };
    notesRef.current = { ...notesRef.current, load: loadDeskNotes, shout: () => channel?.send({ type: 'broadcast', event: 'notes', payload: {} }) };
    const loadNotes = async () => {
      const rows = await fetchNotes();
      if (!cancelled && rows) setNotes(rows);
    };
    loadNotesRef.current = loadNotes;
    // Ajustes de los admins: qué mascotas hay y el ambiente
    const loadSettings = async () => {
      const s = await fetchSettings();
      if (cancelled) return;
      gameRef.current?.setPets(s ?? DEFAULTS);
      gameRef.current?.setTheme(s?.theme);
    };

    const loadBoard = async () => {
      const data = await fetchBoard();
      if (!cancelled && data) setBoard(data);
    };
    loadBoardRef.current = loadBoard;
    let visitsNow = null;
    const loadVisits = async () => {
      const data = await fetchVisits(supabase);
      if (cancelled || !data) return;
      // Llegó alguien que invité yo
      const mine = new Set(data.visits.filter((v) => v.host === me && isActive(v)).map((v) => v.id));
      const before = visitsNow && new Set(visitsNow.guests.map((g) => g.user_id));
      const fresh = before ? data.guests.filter((g) => mine.has(g.visit_id) && !before.has(g.user_id)) : [];
      const rang = fresh.length > 0 && soundRef.current.alert('visit');
      for (const g of fresh) {
        const company = data.visits.find((v) => v.id === g.visit_id).name;
        setArrived({ id: g.user_id, name: g.name, company });
        notify('👋 Llegó tu visita', { body: share.sharing ? '' : `${g.name} (${company}) está en la recepción`, tag: 'visit', sticky: true, silent: rang });
      }
      visitsNow = data;
      setVisits(data);
      hub.set(data);
    };
    loadVisitsRef.current = loadVisits;
    const dayTimer = setInterval(() => setToday(dayAR()), 60000); // a la medianoche arranca un parte nuevo
    // Escritorios propios y su decoración
    const loadDesks = async () => {
      const desks = await fetchDesks(me);
      if (cancelled || !desks) return;
      gameRef.current?.setDesks(desks);
      const mine = [...desks].find(([, d]) => d.mine)?.[0];
      setMyDesk(DESKS.find((d) => d.id === mine) ?? null);
    };
    // Cerrar / liberar: primero se terminan de guardar los movimientos, así el servidor
    // sabe que el personaje está adentro
    const roomRpc = async (fn, roomId) => {
      persist();
      await saving;
      const { error } = await supabase.rpc(fn, { p_room: roomId });
      if (error) gameRef.current?.say(error.message);
      await loadLocks();
    };
    roomActions.current = {
      lock: (roomId) => roomRpc('lock_room', roomId),
      unlock: (roomId) => roomRpc('unlock_room', roomId),
    };

    const game = new OfficeGame(canvasRef.current, {
      onStatusChange: setSeatStatus,
      onLocalState: (state) => { liveState = { ...state, sharing: sharingRoom, inCall, duel: dueling, radio: liveState.radio }; trackPresence(); hub.publish(); },
      onPlayerClick: (id, x, y) => setCard(id ? { id, x, y } : null),
      onDeskClick: (owner, mine, x, y) => notesRef.current?.desk(owner, mine, x, y),
      onDeskNote: (owner, mine) => notesRef.current?.desk(owner, mine),
      onBoard: () => { setVisitsOpen(false); setBoardOpen(true); },
      onRadio: () => setRadioOpen(true),
      onArcade: (g) => { setMenu(null); setBoardOpen(false); setVisitsOpen(false); setEmojiOpen(false); setArcade(g); },
      onDuel: (g) => { setMenu(null); setBoardOpen(false); setVisitsOpen(false); setEmojiOpen(false); if (!duelRef.current?.busy) setPicker({ game: g }); },
      onSound: (name, options) => soundRef.current.action(name, options),
      onPet: ({ kind, t }) => channel?.send({ type: 'broadcast', event: 'pet', payload: { id: me, kind, t } }),
      onZoomChange: setZoom,
      onLocalMove: ({ teleport, ...pos }) => {
        setCard(null);
        setArcade(null); // se alejó de la máquina
        setPicker(null);
        setHere(zoneAt(pos.x, pos.y)?.id ?? null);
        setRoom(roomAt(pos.x, pos.y)?.id ?? null);
        setTimeout(() => { if (!cancelled) reconcileShare(); }, 0); // ¿entré / salí de una sala con pantalla compartida?
        // 1) en vivo para los demás (broadcast, sin tocar la BD)
        channel?.send({ type: 'broadcast', event: 'move', payload: { id: me, ...pos } });
        hub.publish();
        if (teleport) { persistTeleport(pos); return; }
        // 2) persistir cuando deja de moverse (o cada 2 s si sigue caminando)
        const now = Date.now();
        pending = pos;
        if (!pendingSince) pendingSince = now;
        clearTimeout(persistTimer);
        const wait = Math.min(PERSIST_DELAY, PERSIST_MAX_WAIT - (now - pendingSince));
        persistTimer = setTimeout(persist, Math.max(0, wait));
      },
    });
    gameRef.current = game;
    game.setLocal(me);
    // ---------- Visitas ----------
    // Señales de pantalla compartida y videollamada: por el canal de la visita si son para una, si no por "office"
    const signal = (event, payload) => {
      if (!hub.send(event, payload)) channel?.send({ type: 'broadcast', event, payload });
    };
    const applyOnline = () => {
      game.setOnline([...officeIds, ...guestsNow.keys()]);
      setGuestsHere(new Map(guestsNow));
    };
    const hub = new VisitHub({
      supabase,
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
    // Reacción: se ve en el propio personaje y se manda a los demás por broadcast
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
        setShare(st);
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
        setCall(st);
        if (st) setCallNotice(null);
        const busy = Boolean(st) && st.phase !== 'incoming';
        if (busy !== inCall) {
          inCall = busy;
          liveState = { ...liveState, inCall };
          game.setLocalCall(inCall);
          trackPresence();
          hub.publish();
        }
      },
      onNotice: (n) => { if (n?.type === 'missed' && focusRef.current) miss('call', n.peer); else setCallNotice(n); },
    });
    callRef.current = vcall;

    // ---------- Partidas de a dos ----------
    const duels = new DuelSession({
      me,
      send: (payload) => channel?.send({ type: 'broadcast', event: 'duel', payload }),
      onChange: (st) => {
        setDuel(st);
        if (st) { setDuelNotice(null); setPicker(null); setArcade(null); }
        const now = st?.phase === 'playing' ? st.game : null;
        if (now === dueling) return;
        dueling = now;
        liveState = { ...liveState, duel: now };
        game.setLocalDuel(now);
        trackPresence();
      },
      onNotice: setDuelNotice,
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

    reactRef.current = (emoji) => {
      if (game.react(emoji)) channel?.send({ type: 'broadcast', event: 'react', payload: { id: me, emoji } });
    };
    setHere(zoneAt(profile.x, profile.y)?.id ?? null);
    setRoom(roomAt(profile.x, profile.y)?.id ?? null);

    const refreshRoster = () => {
      setRoster([...game.players.values()].filter((p) => p.role !== 'guest').map((p) => ({ id: p.id, name: p.name, role: p.role, color: p.look.color }))
        .sort((a, b) => a.name.localeCompare(b.name)));
    };

    (async () => {
      const { data, error } = await supabase.from('profiles').select('*').order('display_name');
      if (cancelled) return;
      if (error) { setStatus('error'); console.error(error); return; }
      data.forEach((p) => game.upsertProfile(p));
      const saved = localStorage.getItem(EMOJI_KEY);
      if (isStatusEmoji(saved)) game.setStatusEmoji(saved); // emoji fijo de la última vez
      game.setAvailability(sessionStorage.getItem(AVAIL_KEY));
      game.setWorkplace(loadWorkplace(me));
      game.setFocus(focusRef.current?.until);
      refreshRoster();
      await loadLocks();
      game.start();

      // Registrar el día de hoy (para los desbloqueos por días)
      await checkUnlocks();
      await supabase.rpc('checkin');
      checkUnlocks();

      // Canal privado: movimiento en vivo + presencia (quién está conectado)
      await supabase.realtime.setAuth();
      if (cancelled) return;
      channel = supabase.channel('office', {
        config: { private: true, broadcast: { self: false }, presence: { key: me } },
      });
      channel
        .on('broadcast', { event: 'move' }, ({ payload }) => game.applyRemoteMove(payload))
        .on('broadcast', { event: 'react' }, ({ payload }) => game.applyReaction(payload?.id, payload?.emoji))
        .on('broadcast', { event: 'pet' }, ({ payload }) => game.applyPet(payload?.id, payload?.kind, payload?.t))
        .on('broadcast', { event: 'notes' }, () => loadDeskNotes())
        .on('broadcast', { event: 'photo' }, ({ payload }) => photoRef.current?.start(typeof payload?.by === 'string' ? payload.by : null))
        .on('broadcast', { event: 'duel' }, ({ payload }) => duels.handle(payload))
        .on('broadcast', { event: 'share-join' }, ({ payload }) => share.handle('share-join', payload))
        .on('broadcast', { event: 'share-leave' }, ({ payload }) => share.handle('share-leave', payload))
        .on('broadcast', { event: 'share-signal' }, ({ payload }) => share.handle('share-signal', payload))
        .on('broadcast', { event: 'share-stop' }, ({ payload }) => share.handle('share-stop', payload))
        .on('presence', { event: 'sync' }, () => {
          const nextInCall = new Set();
          const nextDueling = new Set();
          const state = channel.presenceState();
          const ids = Object.keys(state);
          officeIds = ids;
          duelRef.current?.setOnline(ids);
          applyOnline();
          setOnlineIds(ids);
          const nextSharers = new Map();
          const nextAvails = new Map();
          const nextPlaces = new Map();
          const nextFocuses = new Map();
          for (const id of ids) {
            const meta = state[id]?.[state[id].length - 1];
            if (meta) game.setRemoteState(id, meta);
            if (meta?.inCall === true) nextInCall.add(id);
            if (DUELS[meta?.duel]) nextDueling.add(id);
            nextAvails.set(id, cleanAvailability(meta?.avail));
            nextPlaces.set(id, cleanWorkplace(meta?.place));
            if (cleanFocus(meta?.focus)) nextFocuses.set(id, meta.focus);
            if (id !== me && typeof meta?.sharing === 'string' && SHARE_ROOMS.has(meta.sharing)) nextSharers.set(id, meta.sharing);
          }
          // Radio: todos se quedan con la estación más nueva (y la vuelven a anunciar, por si se va quien la puso)
          let latest = liveState.radio ?? null;
          for (const id of ids) {
            const r = id === me ? null : state[id]?.[state[id].length - 1]?.radio;
            if (r && Object.hasOwn(STATIONS, r.s) && Number.isInteger(r.v) && r.v >= 0 && r.v < 1e9) {
              latest = newerRadio(latest, { s: r.s, v: r.v, by: typeof r.by === 'string' && r.by.length < 64 ? r.by : id });
            }
          }
          if (latest && latest !== liveState.radio) {
            const before = liveState.radio;
            liveState = { ...liveState, radio: latest };
            setRadio(latest);
            trackPresence();
            if (latest.s !== cleanStation(before?.s) && latest.by !== me && hereRef.current === 'kitchen') radioRef.current?.told(latest);
          }
          sharersNow = nextSharers;
          setSharers(nextSharers);
          setAvails(nextAvails);
          setPlaces(nextPlaces);
          setFocuses(nextFocuses);
          setInCallIds(nextInCall);
          setDueling(nextDueling);
          reconcileShare();
        });
      CALL_EVENTS.forEach((event) => channel.on('broadcast', { event }, ({ payload }) => vcall.handle(event, payload)));
      channel.subscribe(async (s) => {
          if (s === 'SUBSCRIBED') {
            setStatus('online');
            subscribed = true;
            trackPresence();
          } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') {
            setStatus('error');
          } else if (s === 'CLOSED') {
            setStatus('desconectado');
          }
        });

      // Cambios en la tabla: altas, bajas y cambios de apariencia
      dbChannel = supabase
        .channel('profiles-db')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, (change) => {
          if (change.eventType === 'DELETE') {
            if (change.old.id === me) { onSelfDeleted(); return; }
            game.removePlayer(change.old.id);
          } else {
            game.upsertProfile(change.new);
          }
          if (change.eventType !== 'UPDATE') loadBoard(); // ingresos nuevos
          refreshRoster();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'room_locks' }, () => loadLocks())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'office_settings' }, () => loadSettings())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'desks' }, () => loadDesks())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'desk_setups' }, () => loadDesks())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_notes' }, () => loadNotes())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'desk_notes' }, (change) => {
          loadDeskNotes();
          if (change.eventType === 'INSERT' && change.new.recipient === me) notesRef.current?.arrived(change.new.sender);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'visits' }, () => loadVisits())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'guests' }, () => loadVisits())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'birthdays' }, () => loadBoard())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, (change) => {
          loadBoard();
          if (change.eventType !== 'INSERT' || change.new.author === me) return;
          miss('board');
          notify('📌 Nuevo anuncio en la cartelera', {
            body: share.sharing ? '' : change.new.title, tag: 'board', onClick: () => { onOpenOffice?.(); setBoardOpen(true); },
          });
        })
        .subscribe((s) => { if (s === 'SUBSCRIBED') { loadLocks(); loadSettings(); loadDesks(); loadNotes(); loadDeskNotes(); loadBoard(); loadVisits(); } });
    })();

    // Atajos: T abre/cierra el chat, R abre/cierra los emojis, Esc cierra los dos, M oculta/muestra los botones de arriba
    const onKey = (e) => {
      if (!activeRef.current) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyT' && !e.repeat) { e.preventDefault(); setChatWith({ toggle: true, n: Date.now() }); }
      if (e.code === 'KeyR' && !e.repeat) { e.preventDefault(); setEmojiOpen((o) => !o); }
      if (e.code === 'KeyM' && !e.repeat) { e.preventDefault(); setMenu(null); setMenusHidden((h) => !h); }
      if (e.key === 'Escape') { setNotesNotice(0); setCard(null); setBoardOpen(false); setVisitsOpen(false); setEmojiOpen(false); setChatWith({ close: true, n: Date.now() }); }
      const n = /^Digit([1-8])$/.exec(e.code)?.[1]; // 1..8: reacciones rápidas
      if (n && !e.repeat) { e.preventDefault(); reactRef.current?.(REACTIONS[n - 1]); }
    };
    window.addEventListener('keydown', onKey);

    // Guardar la posición si se cierra / oculta la pestaña
    const onHide = () => { if (document.visibilityState === 'hidden') persist(); };
    document.addEventListener('visibilitychange', onHide);

    return () => {
      persist();
      // Al salir de la app se libera la sala que uno había cerrado
      const mine = [...(gameRef.current?.locks ?? [])].filter(([, l]) => l.by === me).map(([r]) => r);
      mine.forEach((r) => { saving = saving.then(() => supabase.rpc('unlock_room', { p_room: r })); });
      cancelled = true;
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
      window.removeEventListener('keydown', onKey);
      game.stop();
      if (channel) supabase.removeChannel(channel);
      if (dbChannel) supabase.removeChannel(dbChannel);
    };
  }, [profile.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Al ir a otra sección se cierra lo que estaba a medio abrir; lo demás sigue andando
  useEffect(() => {
    gameRef.current?.setActive(active);
    if (active) { document.activeElement?.blur(); return; }
    setMenu(null); setCard(null); setArcade(null); setPicker(null); setBoardOpen(false); setVisitsOpen(false); setEmojiOpen(false);
  }, [active]);
  // Cambios hechos en Mi personaje
  useEffect(() => {
    const game = gameRef.current;
    if (game?.players.has(profile.id)) game.upsertProfile(profile);
  }, [profile]);

  // ---------- Sonidos ----------
  // Cada sector con su ambiente (src/sounds.js). Durante una llamada, silencio
  const [night, setNight] = useState(isNight);
  useEffect(() => every(30000, () => setNight(isNight())), []);
  const weather = useWeather(); // el de tu ciudad
  const fallKind = weather.now?.kind ?? null, fallLevel = weather.now?.level ?? 0;
  useEffect(() => { gameRef.current?.setWeather(fallKind ? { kind: fallKind, level: fallLevel } : null); }, [fallKind, fallLevel]);
  const raining = fallKind === 'rain' && (fallLevel > 0.8 ? 'downpour' : fallLevel > 0.3 ? 'rain' : 'drizzle');
  // Tormenta: cada tanto un rayo y, un momento después, el trueno (más tarde y más apagado cuanto más lejos)
  const storm = Boolean(weather.now?.storm);
  const thunderRef = useRef(null);
  thunderRef.current = (far) => { if (sound && soundParts.ambient && !call) playThunder({ far, inside: here !== 'terrace' }); };
  useEffect(() => {
    if (!storm) return;
    const timers = new Set();
    const later = (seconds, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, seconds * 1000); timers.add(t); };
    const bolt = (far) => {
      gameRef.current?.lightning(far);
      later(0.35 + far * 3, () => thunderRef.current(far));
    };
    const strike = () => {
      const far = Math.random();
      bolt(far);
      // A veces cae otro enseguida, cerca del primero. Más de un segundo después, para no sumar destellos.
      if (Math.random() < 0.4) later(1 + Math.random() * 0.6, () => bolt(Math.min(1, Math.max(0, far + (Math.random() - 0.5) * 0.4))));
      later(18 + Math.random() * 32, strike);
    };
    later(4 + Math.random() * 5, strike);
    return () => timers.forEach(clearTimeout);
  }, [storm]);
  const station = cleanStation(radio?.s);
  const place = here === 'terrace' ? raining || (night ? 'terraceNight' : here)
    : here === 'kitchen' ? `kitchen:${station}`
    : raining && here !== 'games' ? 'rainInside' : here; // la cafetería y los juegos siguen con lo suyo
  const ambient = sound && soundParts.ambient && !call ? place : null;
  useEffect(() => { playAmbient(ambient); }, [ambient]);
  useEffect(() => { gameRef.current?.setRadio(station !== 'off'); }, [station]);
  hereRef.current = here;
  useEffect(() => { if (here !== 'kitchen') setRadioOpen(false); }, [here]);
  radioRef.current = {
    ...radioRef.current,
    told: (r) => { // otro cambió la estación mientras estoy en la cafetería
      setRadioNote(`🎵 ${personOf(r.by).name} puso ${STATIONS[r.s].name}`);
      clearTimeout(radioRef.current.noteTimer);
      radioRef.current.noteTimer = setTimeout(() => setRadioNote(null), 4500);
    },
  };
  useEffect(() => () => playAmbient(null), []);
  soundRef.current = {
    action: (name, options) => { if (sound && soundParts.actions && active && !call && !document.hidden) playAction(name, options); },
    alert: (kind) => !focusRef.current && sound && soundParts.alerts && playAlert(kind, call ? 0.5 : 1), // en una llamada, más bajito
  };
  // ---------- Modo concentración ----------
  const changeFocus = (next) => {
    focusRef.current = next;
    setFocus(next);
    saveFocus(profile.id, next);
    setQuiet(Boolean(next));
    gameRef.current?.setFocus(next?.until ?? null);
  };
  const startFocus = (minutes) => {
    setFocusDone(null);
    changeFocus({ until: Date.now() + minutes * 60000, missed: {} });
    setMenu(null);
    document.activeElement?.blur();
  };
  // Algo que llegó y no se avisó: se cuenta, para el resumen del final
  function miss(kind, id = null) {
    const f = focusRef.current;
    if (!f) return;
    const next = { ...f, missed: { ...f.missed, [kind]: [...(f.missed[kind] ?? []), { id, name: id && (gameRef.current?.players.get(id)?.name ?? 'alguien') }] } };
    focusRef.current = next;
    setFocus(next);
    saveFocus(profile.id, next);
  }
  const endFocus = (auto) => {
    const { missed } = focusRef.current;
    const text = missedText(missed);
    changeFocus(null);
    setMenu((m) => (m === 'focus' ? null : m));
    if (auto) {
      const silent = soundRef.current.alert('focus');
      notify('🎧 Terminó tu concentración', { body: text && `Mientras tanto: ${missedText(missed, { names: !share.sharing })}`, tag: 'focus', silent, onClick: () => onOpenOffice?.() });
    }
    if (auto || text) setFocusDone({ text, missed });
  };
  const endFocusRef = useRef(null);
  endFocusRef.current = endFocus;
  const focusing = Boolean(focus);
  useEffect(() => {
    setQuiet(focusing);
    if (!focusing) return;
    const stop = every(1000, () => { if (focusRef.current && Date.now() >= focusRef.current.until) endFocusRef.current(true); });
    return () => { stop(); setQuiet(false); };
  }, [focusing]);
  // ---------- Cartelera ----------
  const boardNow = boardView(board, today, profile.role === 'admin');
  const news = newsKeys(boardNow, profile.id, today);
  const unseen = news.filter((k) => !boardSeen.has(k)).length;
  const birthdayToday = new Set(boardNow.birthdays.filter((b) => b.in === 0).map((b) => b.user_id));
  useEffect(() => { gameRef.current?.setBoardNews(unseen); }, [unseen]);
  const cakeKey = [...birthdayToday].sort().join(); // globos y torta en sus escritorios
  useEffect(() => { gameRef.current?.setBirthdays(cakeKey ? cakeKey.split(',') : []); }, [cakeKey]);
  const dailyPending = Boolean(notes) && !notesOf(notes, profile.id, today).today;
  useEffect(() => { localStorage.setItem(MENUS_KEY, menusHidden ? '1' : '0'); }, [menusHidden]);
  useEffect(() => { // con la cartelera abierta, todo queda visto
    if (boardOpen && unseen) setBoardSeen(saveSeen(profile.id, news));
  }, [boardOpen, unseen]); // eslint-disable-line react-hooks/exhaustive-deps

  const online = new Set(onlineIds);
  const playerName = (id) => roster.find((p) => p.id === id)?.name ?? guestsHere.get(id)?.name ?? 'alguien';
  const availOf = (id) => (id === profile.id ? myAvail : avails.get(id) ?? 'available');
  const stateOf = (id) => shownState(availOf(id), id === profile.id ? focus?.until : focuses.get(id)); // { label, color, end? }
  const placeOf = (id) => (id === profile.id ? myPlace : (online.has(id) && places.get(id)) || null);
  const countPlace = (place) => roster.filter((p) => placeOf(p.id) === place).length;
  const personOf = (id) => roster.find((p) => p.id === id) ?? guestsHere.get(id) ?? { name: 'Alguien', color: '#566c86' };
  const startCall = (id) => {
    setCard(null);
    setMenu(null);
    setCallNotice(null);
    callRef.current?.start(id);
    document.activeElement?.blur();
  };
  // ---------- Avisos del navegador ----------
  // Mientras compartís pantalla no se muestra el texto, porque lo verían todos
  const onChatNotify = ({ kind, from, body, watching }) => {
    if (focus && !(watching && !isAway())) { miss(kind, from); return; }
    const silent = !(watching && !isAway()) && soundRef.current.alert(kind); // ya suena acá: que el navegador no repita
    const { name } = personOf(from);
    const secret = Boolean(share.sharing);
    if (kind === 'dm') {
      notify(secret ? 'Mensaje privado nuevo' : `💬 ${name}`, {
        body: secret ? '' : body, silent, tag: `dm-${from}`, onClick: () => { onOpenOffice?.(); setChatWith({ id: from, n: Date.now() }); },
      });
    } else {
      notify(`${name} te mencionó`, {
        body: secret ? '' : body, silent, tag: 'mention', onClick: () => { onOpenOffice?.(); setChatWith({ global: true, n: Date.now() }); },
      });
    }
  };
  // ---------- Foto grupal ----------
  // Quien la saca avisa a todos; cada uno cuenta 3, 2, 1 y arma la misma foto con los que están conectados.
  photoRef.current = {
    ...photoRef.current,
    start: (by) => {
      const p = photoRef.current;
      if (p.busy) return;
      p.busy = true;
      setPhoto({ phase: 'count', by: by === profile.id ? null : personOf(by).name, n: 3 });
      const tick = (n) => {
        if (n > 0) { setPhoto((f) => f && { ...f, n }); p.timer = setTimeout(() => tick(n - 1), 1000); return; }
        soundRef.current.action('shutter');
        setPhoto({ phase: 'flash' });
        p.timer = setTimeout(() => {
          const game = gameRef.current, ids = [...online, profile.id].filter((id, i, a) => a.indexOf(id) === i && roster.some((r) => r.id === id));
          const people = ids.map((id) => ({ id, name: personOf(id).name, look: game?.players.get(id)?.look, item: game?.players.get(id)?.item ?? null }))
            .sort((a, b) => a.name.localeCompare(b.name, 'es'));
          const date = new Date(), when = date.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
          const art = groupPhoto(people, { pets: (game?.pets ?? []).map((x) => x.kind), caption: 'Equipo AUNARA', when: `${when} · ${people.length} ${people.length === 1 ? 'persona' : 'personas'}` });
          setPhoto({ phase: 'done', url: art.toDataURL('image/png'), names: people.map((x) => x.name), file: `aunara-foto-${date.toLocaleDateString('en-CA')}.png` });
          p.busy = false;
        }, 150);
      };
      tick(3);
    },
    take: () => {
      const p = photoRef.current;
      if (p.busy || Date.now() - (p.last ?? 0) < 20000) return; // una cada 20 segundos
      p.last = Date.now();
      p.shout?.();
      p.start(profile.id);
    },
  };
  useEffect(() => () => clearTimeout(photoRef.current?.timer), []);

  // ---------- Notitas en el escritorio ----------
  notesRef.current = {
    ...notesRef.current,
    // tocar un escritorio (o la E al lado): el mío abre mis notitas; el de otro, su tarjeta (desde el teclado, directo a escribir)
    desk: (owner, mine, x, y) => {
      if (mine) { if (deskNotes.length) { setNotesNotice(0); setNotesOpen(true); } return; }
      if (x === undefined) { setCard(null); setNoteFor(owner); document.activeElement?.blur(); } else setCard({ id: owner, x, y });
    },
    arrived: (from) => {
      if (focusRef.current) { miss('note', from); setNotesNotice(0); return; } // la ve al terminar, en el resumen y en su escritorio
      const silent = soundRef.current.alert('note');
      setNotesNotice((n) => n + 1);
      notify(share.sharing ? '📝 Notita nueva' : `📝 ${personOf(from).name} te dejó una notita`, {
        body: 'Está pegada en tu escritorio', silent, tag: 'desk-note', onClick: () => { onOpenOffice?.(); setNotesNotice(0); setNotesOpen(true); },
      });
    },
  };
  const ringing = call?.phase === 'incoming' ? call.peer : null;
  useEffect(() => {
    if (!ringing) return;
    const n = notify(`📹 ${personOf(ringing).name} te está llamando`, { body: 'Tocá para ir a AUNARA y atender', tag: 'call', sticky: true });
    return () => n?.close();
  }, [ringing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (callNotice?.type === 'missed') notify(`Llamada perdida de ${personOf(callNotice.peer).name}`, { tag: 'call-missed' });
  }, [callNotice]); // eslint-disable-line react-hooks/exhaustive-deps
  const invitedBy = duel?.phase === 'incoming' ? duel.id : null;
  useEffect(() => {
    if (!invitedBy) return;
    const silent = soundRef.current.alert('mention');
    const n = notify(`${DUELS[duel.game].icon} ${personOf(duel.peer).name} te invita a jugar ${DUELS[duel.game].at}`, { tag: 'duel', silent, onClick: () => onOpenOffice?.() });
    return () => n?.close();
  }, [invitedBy]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!duelNotice) return;
    const t = setTimeout(() => setDuelNotice(null), duelNotice.type === 'missed' ? 60000 : 6000);
    return () => clearTimeout(t);
  }, [duelNotice]);
  const turnOnNotif = async () => {
    document.activeElement?.blur();
    const s = await enableNotifications();
    setNotif(s === 'ask' ? disableNotifications(true) : s); // cerró el cartel del navegador sin elegir
    if (s === 'on') notify('Avisos activados', { body: 'Así te vamos a avisar cuando no estés mirando AUNARA.', tag: 'test', force: true });
  };

  // Los avisos se van solos, menos las llamadas perdidas (quizás no estabas mirando)
  useEffect(() => {
    if (!callNotice || callNotice.type === 'missed') return;
    const t = setTimeout(() => setCallNotice(null), 6000);
    return () => clearTimeout(t);
  }, [callNotice]);
  const choosePlace = (place) => {
    setMyPlace(place);
    setAskPlace(false);
    saveWorkplace(profile.id, place);
    gameRef.current?.setWorkplace(place);
    document.activeElement?.blur();
  };
  const isAdmin = profile.role === 'admin';
  const press = (dir) => gameRef.current?.press(dir);
  const release = (dir) => gameRef.current?.release(dir);
  const pad = (dir, label) => (
    <button
      className="btn pad"
      onPointerDown={(e) => { e.preventDefault(); press(dir); }}
      onPointerUp={() => release(dir)}
      onPointerLeave={() => release(dir)}
      onPointerCancel={() => release(dir)}
    >{label}</button>
  );

  return (
    <main className={`office-full ${active ? '' : 'behind'}`}>
      <canvas ref={canvasRef} className="office-canvas" />

      <div className="menus">
      <button
        className="btn small menus-toggle"
        onClick={() => { setMenu(null); setMenusHidden((h) => !h); document.activeElement?.blur(); }}
        aria-expanded={!menusHidden}
        title={`${menusHidden ? 'Mostrar' : 'Ocultar'} los botones (tecla M)`}
      >
        {menusHidden ? '☰ Mostrar' : '▲ Ocultar'} <kbd className="key-hint">M</kbd>
        {menusHidden && focus && <span title="Modo concentración">🎧 <FocusLeft until={focus.until} /></span>}
        {menusHidden && (unseen > 0 || dailyPending) && (
          <span className="unread" title={[dailyPending && 'Falta tu parte de hoy', unseen > 0 && 'Hay novedades en la cartelera'].filter(Boolean).join('. ')}>
            {unseen > 0 ? unseen : '!'}
          </span>
        )}
      </button>
      {!menusHidden && (<>
      {/* Mi disponibilidad */}
      <div className={`team ${menu === 'avail' ? 'open' : ''}`}>
        <button
          className="btn team-toggle"
          onClick={() => setMenu((m) => (m === 'avail' ? null : 'avail'))}
          aria-expanded={menu === 'avail'}
          title="Tu disponibilidad y desde dónde trabajás"
        >
          <span className="dot avail" style={{ '--c': stateOf(profile.id).color }} /> {stateOf(profile.id).short ?? stateOf(profile.id).label}
          {myPlace && <span title={WORKPLACE[myPlace].label}>{WORKPLACE[myPlace].icon}</span>}
          <span className="chevron">{menu === 'avail' ? '▲' : '▼'}</span>
        </button>
        {menu === 'avail' && (
          <div className="team-panel pixel-box">
            <ul className="roster sectors">
              {Object.entries(AVAILABILITY).map(([id, a]) => (
                <li key={id} className={!focus && myAvail === id ? 'here' : ''}>
                  <button
                    aria-pressed={!focus && myAvail === id}
                    onClick={() => {
                      if (focusRef.current) endFocus(false); // son estados distintos: vale el último
                      setMyAvail(id);
                      sessionStorage.setItem(AVAIL_KEY, id);
                      gameRef.current?.setAvailability(id);
                      setMenu(null);
                      document.activeElement?.blur();
                    }}
                  >
                    <span className="dot avail" style={{ '--c': a.color }} />
                    <span className="name">{a.label}</span>
                    {!focus && myAvail === id && <span className="muted">✓</span>}
                  </button>
                </li>
              ))}
            </ul>
            <p className="muted small place-title">¿Desde dónde trabajás hoy?</p>
            <ul className="roster sectors">
              {Object.entries(WORKPLACE).map(([id, w]) => (
                <li key={id} className={myPlace === id ? 'here' : ''}>
                  <button aria-pressed={myPlace === id} onClick={() => { choosePlace(id); setMenu(null); }}>
                    <span className="icon">{w.icon}</span>
                    <span className="name">{w.label}</span>
                    {myPlace === id && <span className="muted">✓</span>}
                  </button>
                </li>
              ))}
            </ul>
            <p className="muted small place-title">Avisos del navegador</p>
            {notif === 'unsupported' ? <p className="muted small">Este navegador no los permite.</p>
              : notif === 'blocked' ? <p className="muted small">Están bloqueados. Activalos desde el candado, al lado de la dirección, y recargá la página.</p>
                : (
                  <button className="btn small" aria-pressed={notif === 'on'} onClick={() => (notif === 'on' ? setNotif(disableNotifications()) : turnOnNotif())}>
                    {notif === 'on' ? '🔔 Activados · apagar' : '🔕 Apagados · activar'}
                  </button>
                )}
          </div>
        )}
      </div>

      <Focus
        focus={focus}
        open={menu === 'focus'}
        onToggle={() => setMenu((m) => (m === 'focus' ? null : 'focus'))}
        onStart={startFocus}
        onExtend={(m) => { changeFocus({ ...focusRef.current, until: focusRef.current.until + m * 60000 }); document.activeElement?.blur(); }}
        onStop={() => { endFocus(false); document.activeElement?.blur(); }}
      />

      {/* Parte del día */}
      {notes && (
        <div className={`team ${menu === 'daily' ? 'open' : ''}`}>
          <button
            className="btn team-toggle"
            onClick={() => setMenu((m) => (m === 'daily' ? null : 'daily'))}
            aria-expanded={menu === 'daily'}
            title={notesOf(notes, profile.id, today).today ? 'Parte del día' : 'Todavía no escribiste tu parte de hoy'}
          >
            📝 Parte {roster.filter((p) => notesOf(notes, p.id, today).today).length}/{roster.length}
            {dailyPending && <span className="unread">!</span>}
            <span className="chevron">{menu === 'daily' ? '▲' : '▼'}</span>
          </button>
          {menu === 'daily' && (
            <DailyNotes key={today} me={profile.id} roster={roster} notes={notes} today={today} onSaved={() => loadNotesRef.current?.()} />
          )}
        </div>
      )}

      {/* Cartelera de la recepción */}
      {board && (
        <div className="team">
          <button
            className="btn team-toggle"
            onClick={() => { setMenu(null); setVisitsOpen(false); setBoardOpen((o) => !o); }}
            aria-expanded={boardOpen}
            title="Anuncios, cumpleaños e ingresos nuevos"
          >
            📌 Cartelera
            {unseen > 0 && <span className="unread">{unseen}</span>}
          </button>
        </div>
      )}

      {/* Panel "Equipo" desplegable */}
      <div className={`team ${menu === 'team' ? 'open' : ''}`}>
        <button
          className="btn team-toggle"
          onClick={() => setMenu((m) => (m === 'team' ? null : 'team'))}
          aria-expanded={menu === 'team'}
        >
          <span className="dot on" /> Equipo {online.size}/{roster.length}
          {guestsHere.size > 0 && <span title="Visitas en la oficina">🤝 {guestsHere.size}</span>}
          <span className="chevron">{menu === 'team' ? '▲' : '▼'}</span>
        </button>
        {menu === 'team' && (
          <div className="team-panel pixel-box">
            <p className="muted small">{online.size} conectado{online.size === 1 ? '' : 's'} de {roster.length}</p>
            <p className="muted small">
              {Object.entries(WORKPLACE).map(([id, w]) => {
                const n = countPlace(id);
                return <span key={id} className="place-count">{w.icon} {n} {n === 1 ? w.label.toLowerCase() : w.plural}</span>;
              })}
            </p>
            <ul className="roster">
              {roster.map((p) => {
                const isOn = p.id === profile.id || online.has(p.id);
                return (
                  <li key={p.id} className={isOn ? '' : 'off'}>
                    <span className="swatch" style={{ background: p.color }} />
                    <span className="name">
                      {p.name}{p.id === profile.id ? ' (vos)' : ''}{birthdayToday.has(p.id) && <span title="Hoy cumple años"> 🎂</span>}
                      {isOn && (stateOf(p.id).end || availOf(p.id) !== 'available') && (
                        <span className="avail-label" style={{ color: stateOf(p.id).color }}>
                          {stateOf(p.id).label}
                        </span>
                      )}
                    </span>
                    {placeOf(p.id) && (
                      <span className="working" title={WORKPLACE[placeOf(p.id)].label}>{WORKPLACE[placeOf(p.id)].icon}</span>
                    )}
                    {isOn && seatStatus.has(p.id) && (
                      <span className="working" title={SEAT_STATUS[seatStatus.get(p.id)].text}>
                        {SEAT_STATUS[seatStatus.get(p.id)].icon}
                      </span>
                    )}
                    {p.id !== profile.id && isOn && (
                      <button
                        className="dm-btn"
                        disabled={Boolean(call) || inCallIds.has(p.id)}
                        title={inCallIds.has(p.id) ? `${p.name} está en otra llamada` : `Videollamada con ${p.name}`}
                        onClick={() => startCall(p.id)}
                      >📹</button>
                    )}
                    {p.id !== profile.id && (
                      <button
                        className="dm-btn"
                        title={`Mensaje privado a ${p.name}`}
                        onClick={() => { setChatWith({ id: p.id, n: Date.now() }); setMenu(null); }}
                      >💬</button>
                    )}
                    <span
                      className={`dot ${isOn ? 'avail' : ''}`}
                      style={isOn ? { '--c': stateOf(p.id).color } : undefined}
                      title={isOn ? stateOf(p.id).label : 'Desconectado'}
                    />
                  </li>
                );
              })}
              {[...guestsHere].map(([id, g]) => (
                <li key={id}>
                  <span className="swatch" style={{ background: g.color }} />
                  <span className="name">
                    {g.name}
                    <span className="avail-label muted">{visits?.visits.find((v) => v.id === g.visit_id)?.name} · {g.zone === 'room' ? 'en la sala' : 'en la recepción'}</span>
                  </span>
                  <button className="dm-btn" disabled={Boolean(call) || g.inCall} title={`Videollamada con ${g.name}`} onClick={() => startCall(id)}>📹</button>
                </li>
              ))}
            </ul>
            {visits && <button className="btn small team-invite" onClick={() => { setMenu(null); setBoardOpen(false); setVisitsOpen(true); }}>🤝 Invitar a una visita</button>}
            <button className="btn small team-invite" disabled={photo?.phase === 'count' || photo?.phase === 'flash'} onClick={() => { setMenu(null); photoRef.current?.take(); document.activeElement?.blur(); }}>📸 Foto grupal</button>
          </div>
        )}
      </div>

      {/* Atajo "Ir a...": aparecer en un sector sin caminar */}
      <div className={`team ${menu === 'goto' ? 'open' : ''}`}>
        <button
          className="btn team-toggle"
          onClick={() => setMenu((m) => (m === 'goto' ? null : 'goto'))}
          aria-expanded={menu === 'goto'}
        >
          🧭 Ir a...
          <span className="chevron">{menu === 'goto' ? '▲' : '▼'}</span>
        </button>
        {menu === 'goto' && (
          <div className="team-panel pixel-box">
            <ul className="roster sectors">
              {myDesk && (
                <li>
                  <button
                    onClick={() => {
                      gameRef.current?.teleport(myDesk.seat.x, myDesk.seat.y, myDesk.side === 'north' ? 'down' : 'up', { sit: true });
                      setMenu(null);
                      document.activeElement?.blur();
                    }}
                  >
                    <span className="icon">🪑</span>
                    <span className="name">Mi escritorio</span>
                  </button>
                </li>
              )}
              {SECTORS.map((s) => (
                <li key={s.id} className={here === s.id ? 'here' : ''}>
                  <button
                    onClick={() => {
                      gameRef.current?.teleport(s.x, s.y);
                      setMenu(null);
                      document.activeElement?.blur();
                    }}
                  >
                    <span className="icon">{s.icon}</span>
                    <span className="name">{s.name}</span>
                    {here === s.id ? <span className="muted">acá</span>
                      : locks.has(s.id) && <span className="busy">🔒 ocupada</span>}
                  </button>
                  {/* Admin: liberar una sala cerrada desde cualquier lugar */}
                  {isAdmin && locks.has(s.id) && room !== s.id && (
                    <button
                      className="admin-free"
                      disabled={lockBusy}
                      title={`Liberar ${s.name} (ocupada por ${roster.find((p) => p.id === locks.get(s.id).by)?.name ?? 'alguien'})`}
                      onClick={async () => {
                        setLockBusy(true);
                        await roomActions.current?.unlock(s.id);
                        setLockBusy(false);
                      }}
                    >🔓 Liberar</button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      </>)}
      </div>

      {/* Panel de la sala: puerta (oficinas / sala chica) y compartir pantalla */}
      {(room || SHARE_ROOMS.has(here)) && (() => {
        const roomId = room ?? here;
        const lock = room && locks.get(room);
        const name = SECTORS.find((s) => s.id === roomId)?.name ?? 'Sala';
        const nameOf = (id) => (id === profile.id ? 'vos' : roster.find((p) => p.id === id)?.name ?? 'alguien');
        const run = async (fn) => {
          setLockBusy(true);
          await roomActions.current?.[fn](room);
          setLockBusy(false);
          document.activeElement?.blur();
        };
        const canShareHere = SHARE_ROOMS.has(here);
        const otherSharer = [...sharers].find(([id, r]) => id !== profile.id && r === here)?.[0];
        const startShare = async () => {
          setShareError('');
          try {
            await shareRef.current?.start(here);
          } catch (err) {
            if (err?.name !== 'NotAllowedError') setShareError('No se pudo compartir la pantalla.');
          }
          document.activeElement?.blur();
        };
        return (
          <div className={`room-bar pixel-box ${lock ? 'locked' : ''}`}>
            <span className="room-name">{name}</span>
            {room && (
              <>
                <span className="muted small">{lock ? `🔒 Ocupada por ${nameOf(lock.by)}` : 'Puerta abierta'}</span>
                <button className="btn" disabled={lockBusy} onClick={() => run(lock ? 'unlock' : 'lock')}>
                  {lock ? '🔓 Liberar' : '🔒 Cerrar puerta'}
                </button>
              </>
            )}
            {canShareHere && (share.sharing ? (
              <div className="share-own">
                <ScreenView stream={share.sharing.stream} mine compact />
                <span className="muted small">
                  Compartiendo · {share.sharing.viewers} {share.sharing.viewers === 1 ? 'mira' : 'miran'}
                </span>
                <button className="btn danger" onClick={() => shareRef.current?.stop()}>⏹ Dejar de compartir</button>
              </div>
            ) : otherSharer ? (
              <span className="muted small">🖥️ {nameOf(otherSharer)} está compartiendo</span>
            ) : canShareScreen() ? (
              <button className="btn" onClick={startShare}>🖥️ Compartir pantalla</button>
            ) : (
              <span className="muted small">Este navegador no permite compartir pantalla</span>
            ))}
            {shareError && <span className="error small">{shareError}</span>}
          </div>
        );
      })()}

      {/* Estoy compartiendo y mirando otra sección */}
      {!active && share.sharing && (
        <div className="share-behind pixel-box" role="status">
          <span>🖥️ Compartiendo · {share.sharing.viewers} {share.sharing.viewers === 1 ? 'mira' : 'miran'}</span>
          <button className="btn small danger" onClick={() => shareRef.current?.stop()}>⏹ Dejar de compartir</button>
        </div>
      )}

      {/* Pantalla que comparte alguien de mi sala */}
      {share.viewing && (
        <ScreenView
          key={share.viewing.sharer}
          stream={share.viewing.stream}
          failed={share.viewing.failed}
          title={`Pantalla de ${roster.find((p) => p.id === share.viewing.sharer)?.name ?? 'alguien'}`}
          onRetry={() => shareRef.current?.retry()}
        />
      )}

      {/* Tarjeta de una visita */}
      {card && guestsHere.has(card.id) && (() => {
        const g = guestsHere.get(card.id);
        const v = visits?.visits.find((x) => x.id === g.visit_id);
        const box = canvasRef.current?.getBoundingClientRect();
        return (
          <div
            className="player-card pixel-box"
            role="dialog"
            aria-label={g.name}
            style={{
              left: `clamp(120px, ${card.x - (box?.left ?? 0)}px, calc(100% - 120px))`,
              top: `clamp(16px, ${card.y - (box?.top ?? 0) + 24}px, calc(100% - 190px))`,
            }}
          >
            <div className="card-head">
              <span className="swatch" style={{ background: g.color }} />
              <b>{g.name}</b>
              <button className="ask-close" onClick={() => setCard(null)} aria-label="Cerrar">✕</button>
            </div>
            {v && <span className="card-note">🤝 {v.name}<br />Invita {playerName(v.host)} · {roomName(v.room)}</span>}
            <button className="btn primary" disabled={g.inCall || Boolean(call)} onClick={() => startCall(card.id)}>{g.inCall ? 'En una llamada' : '📹 Videollamada'}</button>
          </div>
        );
      })()}

      {/* Tarjeta del personaje que tocaste */}
      {card && roster.some((p) => p.id === card.id) && (() => {
        const p = personOf(card.id);
        const isOn = online.has(card.id);
        const av = stateOf(card.id);
        const place = placeOf(card.id);
        const onCall = inCallIds.has(card.id);
        const note = notesOf(notes, card.id, today);
        return (
          <div
            className="player-card pixel-box"
            role="dialog"
            aria-label={p.name}
            style={{
              left: `clamp(120px, ${card.x - (canvasRef.current?.getBoundingClientRect().left ?? 0)}px, calc(100% - 120px))`,
              top: `clamp(16px, ${card.y - (canvasRef.current?.getBoundingClientRect().top ?? 0) + 24}px, calc(100% - ${notes ? 345 : 275}px))`,
            }}
          >
            <div className="card-head">
              <span className="swatch" style={{ background: p.color }} />
              <b>{p.name}</b>
              <button className="ask-close" onClick={() => setCard(null)} aria-label="Cerrar">✕</button>
            </div>
            <span className="card-status">
              <span className={`dot ${isOn ? 'avail' : ''}`} style={isOn ? { '--c': av.color } : undefined} />
              {!isOn ? 'Desconectado' : onCall ? 'En una llamada' : av.label}
              {place && ` · ${WORKPLACE[place].icon} ${WORKPLACE[place].label}`}
            </span>
            {isOn && av.end && card.id !== profile.id && <span className="card-status">🎧 No le suenan los avisos: los ve al terminar.</span>}
            {birthdayToday.has(card.id) && <span>🎂 ¡Hoy cumple años!</span>}
            {note.today && <p className="card-note">📝 {note.today.body}</p>}
            {!note.today && note.prev && <p className="card-note old">📝 {weekday(note.prev.day)}: {note.prev.body}</p>}
            <button className="btn primary" disabled={!isOn || onCall || Boolean(call)} onClick={() => startCall(card.id)}>📹 Videollamada</button>
            <button className="btn" onClick={() => { setChatWith({ id: card.id, n: Date.now() }); setCard(null); }}>💬 Mensaje</button>
            <button className="btn" disabled={!isOn || Boolean(duel) || dueling.has(card.id) || Boolean(av.end)} onClick={() => { setPicker({ peer: card.id }); setCard(null); document.activeElement?.blur(); }}>{dueling.has(card.id) ? 'Jugando' : '🎮 Jugar'}</button>
            {card.id !== profile.id && <button className="btn" onClick={() => { setNoteFor(card.id); setCard(null); }}>📝 Dejar notita</button>}
          </div>
        );
      })()}

      {visitsOpen && visits && (
        <Visits me={profile.id} isAdmin={isAdmin} nameOf={playerName} data={visits} onReload={() => loadVisitsRef.current?.()} onClose={() => setVisitsOpen(false)} />
      )}
      {arrived && !call && !callNotice && (
        <div className="call-notice pixel-box" role="status">
          <span>👋 {arrived.name} ({arrived.company}) está en la recepción</span>
          <button
            className="btn small"
            onClick={() => { onOpenOffice?.(); setArrived(null); const s = SECTORS.find((x) => x.id === 'reception'); gameRef.current?.teleport(s.x, s.y); document.activeElement?.blur(); }}
          >Ir</button>
          <button className="ask-close" onClick={() => setArrived(null)} aria-label="Cerrar">✕</button>
        </div>
      )}
      {photo?.phase === 'count' && <PhotoCountdown by={photo.by} n={photo.n} />}
      {photo?.phase === 'flash' && <div className="photo-flash" />}
      {photo?.phase === 'done' && <PhotoWindow photo={photo} onClose={() => setPhoto(null)} />}
      {noteFor && (
        <NoteComposer
          to={personOf(noteFor)}
          online={online.has(noteFor)}
          onSent={() => { setNoteFor(null); notesRef.current?.load(); notesRef.current?.shout(); }}
          onClose={() => setNoteFor(null)}
        />
      )}
      {notesOpen && (
        <NoteReader
          notes={deskNotes}
          nameOf={(id) => personOf(id).name}
          colorOf={(id) => personOf(id).color}
          onRemove={async (id) => { await removeNote(id); notesRef.current?.load(); notesRef.current?.shout(); }}
          onReply={(id) => { setNotesOpen(false); setChatWith({ id, n: Date.now() }); }}
          onClose={() => setNotesOpen(false)}
        />
      )}
      {notesNotice > 0 && !notesOpen && deskNotes.length > 0 && !call && (
        <div className="call-notice pixel-box" role="status">
          <span>📝 {deskNotes.length === 1 ? 'Te dejaron una notita' : `Te dejaron ${deskNotes.length} notitas`} en el escritorio</span>
          <button className="btn small primary" onClick={() => { setNotesNotice(0); setNotesOpen(true); }}>Leer</button>
          <button className="ask-close" onClick={() => setNotesNotice(0)} aria-label="Cerrar">✕</button>
        </div>
      )}
      {picker && !duel && (
        <DuelPicker
          {...picker}
          people={roster.filter((p) => p.id !== profile.id && online.has(p.id)).map((p) => ({ ...p, busy: dueling.has(p.id) ? 'Jugando' : stateOf(p.id).end ? 'Concentrado' : '' }))}
          onInvite={(peer, g) => { duelRef.current?.invite(peer, g); document.activeElement?.blur(); }}
          onClose={() => setPicker(null)}
        />
      )}
      {duel && duel.phase !== 'incoming' && (
        <Duel key={`${duel.id} ${duel.phase}`} duel={duel} me={profile} rival={personOf(duel.peer)} active={active} onLeave={() => duelRef.current?.leave()} />
      )}
      {duel?.phase === 'incoming' && (
        <div className="call-notice duel-invite pixel-box" role="alertdialog" aria-label="Te invitan a jugar">
          <span>{DUELS[duel.game].icon} <b>{personOf(duel.peer).name}</b> te invita a jugar {DUELS[duel.game].at}</span>
          <button className="btn small primary" onClick={() => { onOpenOffice?.(); duelRef.current?.accept(); }}>Jugar</button>
          <button className="btn small" onClick={() => { duelRef.current?.decline(); document.activeElement?.blur(); }}>Ahora no</button>
        </div>
      )}
      {duelNotice && !duel && (
        <div className="call-notice duel-notice pixel-box" role="status">
          <span>{DUELS[duelNotice.game].icon} {DUEL_NOTICES[duelNotice.type]?.(personOf(duelNotice.peer).name, DUELS[duelNotice.game].at)}</span>
          {duelNotice.type === 'missed' && online.has(duelNotice.peer) && (
            <button className="btn small" onClick={() => { onOpenOffice?.(); duelRef.current?.invite(duelNotice.peer, duelNotice.game); }}>Invitar</button>
          )}
          <button className="ask-close" onClick={() => setDuelNotice(null)} aria-label="Cerrar">✕</button>
        </div>
      )}
      {arcade && <Arcade key={arcade} game={arcade} userId={profile.id} onClose={() => setArcade(null)} />}
      {boardOpen && board && (
        <Board
          me={profile.id}
          isAdmin={isAdmin}
          people={roster}
          view={boardNow}
          myBirthday={board.birthdays.find((b) => b.user_id === profile.id)}
          today={today}
          onReload={() => loadBoardRef.current?.()}
          onGreet={(id) => { setBoardOpen(false); setChatWith({ id, n: Date.now() }); }}
          onClose={() => setBoardOpen(false)}
        />
      )}

      {call && (
        <Call
          key={call.id}
          call={call}
          person={personOf(call.peer)}
          quiet={focusing}
          actions={{
            accept: () => callRef.current?.accept(),
            decline: () => callRef.current?.decline(),
            hangup: () => callRef.current?.hangup(),
            toggle: (kind) => callRef.current?.toggle(kind),
          }}
        />
      )}
      {callNotice && !call && (
        <div className="call-notice pixel-box" role="status">
          <span>📹 {CALL_NOTICES[callNotice.type]?.(personOf(callNotice.peer).name)}</span>
          {['missed', 'no-answer', 'lost'].includes(callNotice.type) && online.has(callNotice.peer) && (
            <button className="btn small" onClick={() => startCall(callNotice.peer)}>Llamar</button>
          )}
          <button className="ask-close" onClick={() => setCallNotice(null)} aria-label="Cerrar">✕</button>
        </div>
      )}

      {focusDone && !call && !callNotice && !arrived && !duel && !duelNotice && (
        <div className="call-notice focus-done pixel-box" role="status">
          <span>🎧 Terminó tu concentración.{focusDone.text && ` Mientras tanto: ${focusDone.text}.`}</span>
          {new Set(focusDone.missed.call?.map((c) => c.id)).size === 1 && online.has(focusDone.missed.call[0].id) && (
            <button className="btn small" onClick={() => { const { id } = focusDone.missed.call[0]; setFocusDone(null); startCall(id); }}>Llamar a {focusDone.missed.call[0].name}</button>
          )}
          {(focusDone.missed.dm || focusDone.missed.mention) && (
            <button
              className="btn small"
              onClick={() => { onOpenOffice?.(); setChatWith({ ...(focusDone.missed.dm ? { dms: true } : { global: true }), n: Date.now() }); setFocusDone(null); }}
            >Ver chat</button>
          )}
          <button className="ask-close" onClick={() => setFocusDone(null)} aria-label="Cerrar">✕</button>
        </div>
      )}

      {/* Clima, sonidos y zoom */}
      <div className="zoom">
        {here === 'kitchen' && (
          <RadioButton
            station={station}
            by={radio?.by && radio.by !== profile.id ? personOf(radio.by).name : null}
            note={radioNote}
            muted={!sound || !soundParts.ambient}
            open={radioOpen}
            setOpen={setRadioOpen}
            onChoose={(s) => { radioRef.current?.set(s); setRadioNote(null); }}
          />
        )}
        <WeatherButton weather={weather} />
        <SoundButton on={sound} onToggle={setSound} parts={soundParts} onParts={setSoundParts} />
        <button className="btn" onClick={() => gameRef.current?.zoomBy(0.8)} aria-label="Alejar">−</button>
        <button className="btn zoom-level" onClick={() => gameRef.current?.setZoom(1)} title="Volver al zoom normal (0)">
          {Math.round(zoom * 100)}%
        </button>
        <button className="btn" onClick={() => gameRef.current?.zoomBy(1.25)} aria-label="Acercar">+</button>
      </div>

      {/* Una vez por día, al entrar */}
      {askPlace && (
        <div className="ask-place pixel-box" role="dialog" aria-label="¿Desde dónde trabajás hoy?">
          <span>¿Desde dónde trabajás hoy?</span>
          <div className="ask-row">
            {Object.entries(WORKPLACE).map(([id, w]) => (
              <button key={id} className="btn" onClick={() => choosePlace(id)}>{w.icon} {w.label}</button>
            ))}
            <button className="ask-close" onClick={() => setAskPlace(false)} aria-label="Ahora no" title="Ahora no">✕</button>
          </div>
        </div>
      )}

      {/* Avisos del navegador: se ofrece una sola vez, después de la pregunta anterior */}
      {!askPlace && notif === 'ask' && !call && (
        <div className="ask-place pixel-box" role="dialog" aria-label="Avisos del navegador">
          <span>🔔 ¿Te avisamos si te llaman, te escriben o te mencionan?</span>
          <div className="ask-row">
            <button className="btn primary" onClick={turnOnNotif}>Activar avisos</button>
            <button className="btn" onClick={() => { setNotif(disableNotifications(true)); document.activeElement?.blur(); }}>Ahora no</button>
          </div>
        </div>
      )}

      <div className="toasts">
        {toasts.map((t) => (
          <button key={t.id} className="toast" onClick={t.desk ? onOpenDesk : onOpenWardrobe}>
            ★ {t.text} <span className="muted">Ver en {t.desk ? 'Mi escritorio' : 'Mi personaje'}</span>
          </button>
        ))}
      </div>

      <div className="chat-dock">
        <Chat
          visible={active}
          onUnread={onUnread}
          profile={profile}
          roster={roster}
          online={new Set([profile.id, ...onlineIds])}
          stateOf={stateOf}
          openWith={chatWith}
          onNotify={onChatNotify}
          onBubble={(id, body) => gameRef.current?.showChat(id, body)}
        />

        {/* Reacciones y emoji fijo sobre el personaje */}
        <div className="emoji-menu">
          {emojiOpen && (
            <div className="emoji-pop pixel-box" onKeyDown={(e) => e.key === 'Escape' && setEmojiOpen(false)}>
              <p className="muted small">Reaccionar <span className="hint-keys">(teclas 1-8)</span></p>
              <div className="emoji-grid">
                {REACTIONS.map((e, i) => (
                  <button key={e} title={`Tecla ${i + 1}`} onClick={() => reactRef.current?.(e)}>
                    {e}<span className="num">{i + 1}</span>
                  </button>
                ))}
              </div>
              <p className="muted small">Emoji fijo</p>
              <div className="emoji-grid">
                {STATUS_EMOJIS.map((s) => (
                  <button
                    key={s.emoji}
                    title={s.label}
                    className={myEmoji === s.emoji ? 'selected' : ''}
                    onClick={() => {
                      const next = myEmoji === s.emoji ? null : s.emoji;
                      setMyEmoji(next);
                      if (next) localStorage.setItem(EMOJI_KEY, next); else localStorage.removeItem(EMOJI_KEY);
                      gameRef.current?.setStatusEmoji(next);
                    }}
                  >{s.emoji}</button>
                ))}
              </div>
              {myEmoji && (
                <button
                  className="btn small emoji-clear"
                  onClick={() => { setMyEmoji(null); localStorage.removeItem(EMOJI_KEY); gameRef.current?.setStatusEmoji(null); }}
                >Quitar {myEmoji} ({STATUS_EMOJIS.find((s) => s.emoji === myEmoji)?.label})</button>
              )}
            </div>
          )}
          <button
            className={`btn emoji-toggle ${emojiOpen ? 'active' : ''}`}
            onClick={() => setEmojiOpen((o) => !o)}
            title="Reacciones y emojis (R)"
            aria-expanded={emojiOpen}
          >😀 <kbd className="key-hint">R</kbd></button>
        </div>
      </div>

      <div className="hint">
        <span className={`status ${status}`}>● {status}</span>
      </div>

      <div className="dpad">
        <span />{pad('up', '▲')}<span />
        {pad('left', '◀')}
        <button className="btn pad use" onPointerDown={(e) => { e.preventDefault(); gameRef.current?.interact(); }}>E</button>
        {pad('right', '▶')}
        <span />{pad('down', '▼')}<span />
      </div>
    </main>
  );
}
