// La oficina: guarda el estado y arma la pantalla. Lo demás está en ./office/, un archivo por tema:
// connect.js es la conexión en vivo, los use*.js son la lógica de cada función y los .jsx, los menús y carteles.
import { useEffect, useRef, useState } from 'react';
import { dayAR, notesOf } from '../dailyNotes.js';
import { removeNote } from '../deskNotes.js';
import { shownState } from '../focus.js';
import { cleanAvailability } from '../game/availability.js';
import { isStatusEmoji } from '../game/emojis.js';
import { SECTORS, SHARE_ROOMS } from '../game/map.js';
import { loadWorkplace, saveWorkplace } from '../game/workplace.js';
import { meetingOf } from '../meetings.js';
import { disableNotifications } from '../notifications.js';
import Arcade from './Arcade.jsx';
import Board from './Board.jsx';
import Call from './Call.jsx';
import Chat from './Chat.jsx';
import DailyNotes from './DailyNotes.jsx';
import { NoteComposer, NoteReader } from './DeskNotes.jsx';
import Duel, { DuelPicker } from './Duel.jsx';
import Focus, { FocusLeft } from './Focus.jsx';
import { PhotoCountdown, PhotoWindow } from './Photo.jsx';
import RadioButton from './RadioButton.jsx';
import ScreenView from './ScreenView.jsx';
import SoundButton from './SoundButton.jsx';
import Visits from './Visits.jsx';
import WeatherButton from './WeatherButton.jsx';
import AvailabilityMenu from './office/AvailabilityMenu.jsx';
import Dpad from './office/Dpad.jsx';
import EmojiMenu from './office/EmojiMenu.jsx';
import GoToMenu from './office/GoToMenu.jsx';
import { AskNotifications, AskPlace, CallNotice, DuelInvite, DuelNotice, FocusDone, NotesNotice, VisitNotice } from './office/Notices.jsx';
import { GuestCard, PlayerCard } from './office/PlayerCard.jsx';
import RoomBar from './office/RoomBar.jsx';
import TeamMenu from './office/TeamMenu.jsx';
import { connectOffice } from './office/connect.js';
import { AVAIL_KEY, EMOJI_KEY, MENUS_KEY } from './office/keys.js';
import { useAlerts } from './office/useAlerts.js';
import { useAmbience } from './office/useAmbience.js';
import { useBoardNews } from './office/useBoardNews.js';
import { useDeskNotes } from './office/useDeskNotes.js';
import { useFocus } from './office/useFocus.js';
import { usePhoto } from './office/usePhoto.js';
import { useShortcuts } from './office/useShortcuts.js';

const blur = () => document.activeElement?.blur(); // que el teclado vuelva al personaje

// active: false cuando se está viendo otra sección (Mi personaje, Ayuda...). La oficina sigue conectada por
// detrás: sólo quedan a la vista la videollamada, la pantalla compartida y los avisos.
export default function Office({ active = true, profile, onSelfDeleted, onOpenOffice, onOpenWardrobe, onOpenDesk, onUnread }) {
  const me = profile.id;
  const isAdmin = profile.role === 'admin';
  const activeRef = useRef(active);
  activeRef.current = active;
  const canvasRef = useRef(null);

  // ---------- Lo que se prestan la pantalla y la conexión (office/connect.js) ----------
  const gameRef = useRef(null); // OfficeGame
  const shareRef = useRef(null); // ScreenShare
  const callRef = useRef(null); // VideoCall
  const duelRef = useRef(null); // DuelSession
  const reactRef = useRef(null); // reaccionar(emoji)
  const roomActions = useRef(null); // { lock, unlock }
  const loadRef = useRef(null); // volver a leer algo de la base: { board, notes, visits... }
  const soundRef = useRef(null); // { action, alert } (office/useAmbience.js)
  const radioRef = useRef(null); // { set(estación), told(estación) }
  const photoRef = useRef(null); // { start, take, shout }
  const notesRef = useRef(null); // { load, shout, desk, arrived }
  const focusRef = useRef(); // el modo concentración de este momento (office/useFocus.js)
  const hereRef = useRef(null); // el sector de este momento

  // ---------- Estado ----------
  const [status, setStatus] = useState('conectando');
  const [roster, setRoster] = useState([]);
  const [onlineIds, setOnlineIds] = useState([]);
  const [teamsOn, setTeamsOn] = useState(false); // ¿mostrar "Abrir en Teams"? Lo decide un admin
  const [meetings, setMeetings] = useState({}); // enlace de reunión de cada sala: { sala: enlace }
  const [toasts, setToasts] = useState([]);
  const [zoom, setZoom] = useState(1);
  const [today, setToday] = useState(() => dayAR());
  // Dónde estoy
  const [here, setHere] = useState(null); // sector donde está el personaje
  const [room, setRoom] = useState(null); // sala con puerta donde está el personaje (o null)
  const [locks, setLocks] = useState(new Map()); // salas con la puerta cerrada: room -> { by }
  const [lockBusy, setLockBusy] = useState(false);
  const [myDesk, setMyDesk] = useState(null); // mi escritorio (de DESKS) o null
  hereRef.current = here;
  // Cómo están los demás conectados
  const [avails, setAvails] = useState(new Map()); // disponibilidad: id -> estado
  const [places, setPlaces] = useState(new Map()); // desde dónde trabajan
  const [focuses, setFocuses] = useState(new Map()); // modo concentración: id -> hora de fin
  const [seatStatus, setSeatStatus] = useState(new Map()); // id -> 'work' | 'meeting' | 'rest'
  const [inCallIds, setInCallIds] = useState(new Set()); // quiénes están en una llamada
  const [dueling, setDueling] = useState(new Set()); // quiénes están en una partida
  const [guestsHere, setGuestsHere] = useState(new Map()); // visitas conectadas: id -> { name, color, visit_id, zone, inCall }
  // Cómo estoy yo
  const [myEmoji, setMyEmoji] = useState(() => (isStatusEmoji(localStorage.getItem(EMOJI_KEY)) ? localStorage.getItem(EMOJI_KEY) : null));
  const [myAvail, setMyAvail] = useState(() => cleanAvailability(sessionStorage.getItem(AVAIL_KEY)));
  const [myPlace, setMyPlace] = useState(() => loadWorkplace(me)); // 'office' | 'remote' | null
  const [askPlace, setAskPlace] = useState(() => !loadWorkplace(me)); // preguntar al entrar
  // Pantalla compartida, videollamada y partida
  const [share, setShare] = useState({ sharing: null, viewing: null });
  const [sharers, setSharers] = useState(new Map()); // quién comparte: id -> sala
  const [shareError, setShareError] = useState('');
  const [call, setCall] = useState(null); // videollamada en curso (src/videocall.js)
  const [callNotice, setCallNotice] = useState(null); // cómo terminó: { type, peer }
  const [picker, setPicker] = useState(null); // elegir con quién jugar: { game?, peer? }
  const [duel, setDuel] = useState(null); // partida de a dos (src/duel.js)
  const [duelNotice, setDuelNotice] = useState(null); // cómo terminó: { type, peer, game }
  // Datos (null: todavía sin datos)
  const [notes, setNotes] = useState(null); // partes del día de los últimos días
  const [board, setBoard] = useState(null); // cartelera: { announcements, birthdays, joined }
  const [visits, setVisits] = useState(null); // links de visita vigentes: { visits, guests }
  const [arrived, setArrived] = useState(null); // aviso: llegó mi visita
  const [radio, setRadio] = useState(null); // radio de la cafetería: { s: estación, v: versión, by: quién } (null: la de siempre)
  // Qué está abierto
  const [menu, setMenu] = useState(null); // 'avail' | 'focus' | 'daily' | 'team' | 'goto' | null (un desplegable abierto a la vez)
  const [menusHidden, setMenusHidden] = useState(() => localStorage.getItem(MENUS_KEY) === '1');
  const [card, setCard] = useState(null); // tarjeta del personaje tocado: { id, x, y }
  const [boardOpen, setBoardOpen] = useState(false);
  const [visitsOpen, setVisitsOpen] = useState(false);
  const [arcade, setArcade] = useState(null); // arcade abierto: 'snake' | 'bricks' | 'ships' | null
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [chatWith, setChatWith] = useState(null); // abrir el chat desde afuera: { id?, global?, n }

  // ---------- Conexión ----------
  // Va antes que los demás efectos: crea el juego, que los otros usan
  useEffect(() => connectOffice({
    profile,
    canvas: canvasRef.current,
    refs: { gameRef, shareRef, callRef, duelRef, reactRef, loadRef, roomActions, photoRef, radioRef, notesRef, soundRef, focusRef, hereRef },
    set: {
      setStatus, setRoster, setOnlineIds, setTeamsOn, setMeetings, setToasts, setZoom, setToday, setHere, setRoom, setLocks, setMyDesk,
      setAvails, setPlaces, setFocuses, setSeatStatus, setInCallIds, setDueling, setGuestsHere,
      setShare, setSharers, setCall, setCallNotice, setPicker, setDuel, setDuelNotice,
      setNotes, setBoard, setVisits, setArrived, setRadio, setDeskNotes, setNotesNotice,
      setMenu, setCard, setBoardOpen, setVisitsOpen, setArcade, setEmojiOpen, setRadioOpen,
    },
    miss, onSelfDeleted, onOpenOffice,
  }), [me]); // eslint-disable-line react-hooks/exhaustive-deps

  // Al ir a otra sección se cierra lo que estaba a medio abrir; lo demás sigue andando
  useEffect(() => {
    gameRef.current?.setActive(active);
    if (active) { blur(); return; }
    setMenu(null); setCard(null); setArcade(null); setPicker(null); setBoardOpen(false); setVisitsOpen(false); setEmojiOpen(false);
  }, [active]);
  // Cambios hechos en Mi personaje
  useEffect(() => {
    const game = gameRef.current;
    if (game?.players.has(me)) game.upsertProfile(profile);
  }, [profile]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { localStorage.setItem(MENUS_KEY, menusHidden ? '1' : '0'); }, [menusHidden]);

  // ---------- Cada función ----------
  const online = new Set(onlineIds);
  const personOf = (id) => roster.find((p) => p.id === id) ?? guestsHere.get(id) ?? { name: 'Alguien', color: '#566c86' };
  const playerName = (id) => roster.find((p) => p.id === id)?.name ?? guestsHere.get(id)?.name ?? 'alguien';
  const sharing = share.sharing;

  const { sound, setSound, soundParts, setSoundParts, weather, station, radioOpen, setRadioOpen, radioNote, setRadioNote } = useAmbience({
    active, here, call, radio, gameRef, soundRef, radioRef, focusRef, personOf,
  });
  const { focus, focusing, focusDone, setFocusDone, startFocus, extendFocus, endFocus, miss } = useFocus({
    userId: me, gameRef, soundRef, focusRef, sharing, setMenu, onOpenOffice,
  });
  const { boardNow, unseen, birthdayToday } = useBoardNews({ board, boardOpen, today, profile, gameRef });
  const [photo, setPhoto] = usePhoto({ userId: me, photoRef, gameRef, soundRef, online, roster, personOf });
  const { deskNotes, setDeskNotes, noteFor, setNoteFor, notesOpen, setNotesOpen, notesNotice, setNotesNotice } = useDeskNotes({
    notesRef, focusRef, soundRef, sharing, miss, personOf, setCard, onOpenOffice,
  });
  const { notif, setNotif, turnOnNotif, onChatNotify } = useAlerts({
    call, callNotice, setCallNotice, duel, duelNotice, setDuelNotice, focus, miss, sharing, soundRef, personOf, setChatWith, onOpenOffice,
  });
  useShortcuts({ activeRef, reactRef, setChatWith, setEmojiOpen, setMenu, setMenusHidden, setNotesNotice, setCard, setBoardOpen, setVisitsOpen });

  // Cómo se ve cada persona. Va junto a los menús y las tarjetas
  const availOf = (id) => (id === me ? myAvail : avails.get(id) ?? 'available');
  const stateOf = (id) => shownState(availOf(id), id === me ? focus?.until : focuses.get(id)); // { label, color, end? }
  const placeOf = (id) => (id === me ? myPlace : (online.has(id) && places.get(id)) || null);
  const people = { roster, online, guestsHere, inCallIds, dueling, birthdayToday, personOf, availOf, stateOf, placeOf };
  const dailyPending = Boolean(notes) && !notesOf(notes, me, today).today;

  // ---------- Acciones ----------
  const toggleMenu = (id) => () => setMenu((m) => (m === id ? null : id));
  const openChat = (what) => setChatWith({ ...what, n: Date.now() });
  const startCall = (id) => {
    setCard(null);
    setMenu(null);
    setCallNotice(null);
    callRef.current?.start(id);
    blur();
  };
  const goTo = (...at) => {
    gameRef.current?.teleport(...at);
    setMenu(null);
    blur();
  };
  const chooseAvail = (id) => {
    if (focusRef.current) endFocus(false); // son estados distintos: vale el último
    setMyAvail(id);
    sessionStorage.setItem(AVAIL_KEY, id);
    gameRef.current?.setAvailability(id);
    setMenu(null);
    blur();
  };
  const choosePlace = (place) => {
    setMyPlace(place);
    setAskPlace(false);
    saveWorkplace(me, place);
    gameRef.current?.setWorkplace(place);
    blur();
  };
  const chooseEmoji = (emoji) => {
    setMyEmoji(emoji);
    if (emoji) localStorage.setItem(EMOJI_KEY, emoji); else localStorage.removeItem(EMOJI_KEY);
    gameRef.current?.setStatusEmoji(emoji);
  };
  const moveDoor = async (fn, roomId) => { // fn: 'lock' | 'unlock'
    setLockBusy(true);
    await roomActions.current?.[fn](roomId);
    setLockBusy(false);
  };
  const startShare = async () => {
    setShareError('');
    try {
      await shareRef.current?.start(here);
    } catch (err) {
      if (err?.name !== 'NotAllowedError') setShareError('No se pudo compartir la pantalla.');
    }
    blur();
  };
  const stopShare = () => shareRef.current?.stop();
  const box = card && canvasRef.current?.getBoundingClientRect(); // para ubicar la tarjeta

  return (
    <main className={`office-full ${active ? '' : 'behind'}`}>
      <canvas ref={canvasRef} className="office-canvas" />

      <div className="menus">
        <button
          className="btn small menus-toggle"
          onClick={() => { setMenu(null); setMenusHidden((h) => !h); blur(); }}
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
          <AvailabilityMenu
            open={menu === 'avail'}
            onToggle={toggleMenu('avail')}
            state={stateOf(me)}
            focusing={focusing}
            myAvail={myAvail}
            myPlace={myPlace}
            notif={notif}
            onAvail={chooseAvail}
            onPlace={(id) => { choosePlace(id); setMenu(null); }}
            onNotif={() => (notif === 'on' ? setNotif(disableNotifications()) : turnOnNotif())}
          />
          <Focus
            focus={focus}
            open={menu === 'focus'}
            onToggle={toggleMenu('focus')}
            onStart={startFocus}
            onExtend={(m) => { extendFocus(m); blur(); }}
            onStop={() => { endFocus(false); blur(); }}
          />

          {/* Parte del día */}
          {notes && (
            <div className={`team ${menu === 'daily' ? 'open' : ''}`}>
              <button
                className="btn team-toggle"
                onClick={toggleMenu('daily')}
                aria-expanded={menu === 'daily'}
                title={dailyPending ? 'Todavía no escribiste tu parte de hoy' : 'Parte del día'}
              >
                📝 Parte {roster.filter((p) => notesOf(notes, p.id, today).today).length}/{roster.length}
                {dailyPending && <span className="unread">!</span>}
                <span className="chevron">{menu === 'daily' ? '▲' : '▼'}</span>
              </button>
              {menu === 'daily' && (
                <DailyNotes key={today} me={me} roster={roster} notes={notes} today={today} onSaved={() => loadRef.current?.notes()} />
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

          <TeamMenu
            open={menu === 'team'}
            onToggle={toggleMenu('team')}
            me={me}
            people={people}
            visits={visits}
            seatStatus={seatStatus}
            busy={Boolean(call)}
            photoBusy={photo?.phase === 'count' || photo?.phase === 'flash'}
            onCall={startCall}
            onMessage={(id) => { openChat({ id }); setMenu(null); }}
            onInvite={() => { setMenu(null); setBoardOpen(false); setVisitsOpen(true); }}
            onPhoto={() => { setMenu(null); photoRef.current?.take(); blur(); }}
          />
          <GoToMenu
            open={menu === 'goto'}
            onToggle={toggleMenu('goto')}
            myDesk={myDesk}
            here={here}
            room={room}
            locks={locks}
            lockBusy={lockBusy}
            isAdmin={isAdmin}
            roster={roster}
            onGo={goTo}
            onFree={(id) => moveDoor('unlock', id)}
          />
        </>)}
      </div>

      {(room || SHARE_ROOMS.has(here)) && (
        <RoomBar
          me={me}
          roster={roster}
          room={room}
          here={here}
          locks={locks}
          lockBusy={lockBusy}
          share={share}
          sharers={sharers}
          shareError={shareError}
          meeting={meetingOf(meetings[here])}
          onMeeting={blur}
          onDoor={async (fn) => { await moveDoor(fn, room); blur(); }}
          onShare={startShare}
          onStopShare={stopShare}
        />
      )}

      {/* Estoy compartiendo y mirando otra sección */}
      {!active && sharing && (
        <div className="share-behind pixel-box" role="status">
          <span>🖥️ Compartiendo · {sharing.viewers} {sharing.viewers === 1 ? 'mira' : 'miran'}</span>
          <button className="btn small danger" onClick={stopShare}>⏹ Dejar de compartir</button>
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

      {/* Tarjeta del personaje o de la visita que tocaste */}
      {card && guestsHere.has(card.id) && (
        <GuestCard card={card} box={box} guest={guestsHere.get(card.id)} visits={visits} nameOf={playerName} busy={Boolean(call)} onCall={startCall} onClose={() => setCard(null)} />
      )}
      {card && roster.some((p) => p.id === card.id) && (
        <PlayerCard
          card={card}
          box={box}
          me={me}
          people={people}
          notes={notes}
          today={today}
          teamsOn={teamsOn}
          busy={Boolean(call)}
          playing={Boolean(duel)}
          onCall={startCall}
          onMessage={(id) => { openChat({ id }); setCard(null); }}
          onPlay={(id) => { setPicker({ peer: id }); setCard(null); blur(); }}
          onNote={(id) => { setNoteFor(id); setCard(null); }}
          onClose={() => setCard(null)}
        />
      )}

      {/* Visitas */}
      {visitsOpen && visits && (
        <Visits me={me} isAdmin={isAdmin} nameOf={playerName} data={visits} onReload={() => loadRef.current?.visits()} onClose={() => setVisitsOpen(false)} />
      )}
      {arrived && !call && !callNotice && (
        <VisitNotice
          arrived={arrived}
          onGo={() => { onOpenOffice?.(); setArrived(null); const s = SECTORS.find((x) => x.id === 'reception'); gameRef.current?.teleport(s.x, s.y); blur(); }}
          onClose={() => setArrived(null)}
        />
      )}

      {/* Foto grupal */}
      {photo?.phase === 'count' && <PhotoCountdown by={photo.by} n={photo.n} />}
      {photo?.phase === 'flash' && <div className="photo-flash" />}
      {photo?.phase === 'done' && <PhotoWindow photo={photo} onClose={() => setPhoto(null)} />}

      {/* Notitas en el escritorio */}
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
          onReply={(id) => { setNotesOpen(false); openChat({ id }); }}
          onClose={() => setNotesOpen(false)}
        />
      )}
      {notesNotice > 0 && !notesOpen && deskNotes.length > 0 && !call && (
        <NotesNotice count={deskNotes.length} onRead={() => { setNotesNotice(0); setNotesOpen(true); }} onClose={() => setNotesNotice(0)} />
      )}

      {/* Juegos */}
      {picker && !duel && (
        <DuelPicker
          {...picker}
          people={roster.filter((p) => p.id !== me && online.has(p.id)).map((p) => ({ ...p, busy: dueling.has(p.id) ? 'Jugando' : stateOf(p.id).end ? 'Concentrado' : '' }))}
          onInvite={(peer, g) => { duelRef.current?.invite(peer, g); blur(); }}
          onClose={() => setPicker(null)}
        />
      )}
      {duel && duel.phase !== 'incoming' && (
        <Duel key={`${duel.id} ${duel.phase}`} duel={duel} me={profile} rival={personOf(duel.peer)} active={active} onLeave={() => duelRef.current?.leave()} />
      )}
      {duel?.phase === 'incoming' && (
        <DuelInvite
          game={duel.game}
          name={personOf(duel.peer).name}
          onAccept={() => { onOpenOffice?.(); duelRef.current?.accept(); }}
          onDecline={() => { duelRef.current?.decline(); blur(); }}
        />
      )}
      {duelNotice && !duel && (
        <DuelNotice
          notice={duelNotice}
          name={personOf(duelNotice.peer).name}
          online={online.has(duelNotice.peer)}
          onInvite={() => { onOpenOffice?.(); duelRef.current?.invite(duelNotice.peer, duelNotice.game); }}
          onClose={() => setDuelNotice(null)}
        />
      )}
      {arcade && <Arcade key={arcade} game={arcade} userId={me} onClose={() => setArcade(null)} />}

      {boardOpen && board && (
        <Board
          me={me}
          isAdmin={isAdmin}
          people={roster}
          view={boardNow}
          myBirthday={board.birthdays.find((b) => b.user_id === me)}
          today={today}
          onReload={() => loadRef.current?.board()}
          onGreet={(id) => { setBoardOpen(false); openChat({ id }); }}
          onClose={() => setBoardOpen(false)}
        />
      )}

      {/* Videollamada */}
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
        <CallNotice
          notice={callNotice}
          name={personOf(callNotice.peer).name}
          online={online.has(callNotice.peer)}
          onCall={() => startCall(callNotice.peer)}
          onClose={() => setCallNotice(null)}
        />
      )}

      {focusDone && !call && !callNotice && !arrived && !duel && !duelNotice && (
        <FocusDone
          done={focusDone}
          online={online}
          onCall={(id) => { setFocusDone(null); startCall(id); }}
          onChat={(what) => { onOpenOffice?.(); openChat(what); setFocusDone(null); }}
          onClose={() => setFocusDone(null)}
        />
      )}

      {/* Clima, sonidos y zoom */}
      <div className="zoom">
        {here === 'kitchen' && (
          <RadioButton
            station={station}
            by={radio?.by && radio.by !== me ? personOf(radio.by).name : null}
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

      {askPlace && <AskPlace onChoose={choosePlace} onClose={() => setAskPlace(false)} />}
      {!askPlace && notif === 'ask' && !call && (
        <AskNotifications onYes={turnOnNotif} onNo={() => { setNotif(disableNotifications(true)); blur(); }} />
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
          online={new Set([me, ...onlineIds])}
          stateOf={stateOf}
          openWith={chatWith}
          onNotify={onChatNotify}
          onBubble={(id, body) => gameRef.current?.showChat(id, body)}
        />
        <EmojiMenu open={emojiOpen} setOpen={setEmojiOpen} myEmoji={myEmoji} onReact={(e) => reactRef.current?.(e)} onChoose={chooseEmoji} />
      </div>

      <div className="hint">
        <span className={`status ${status}`}>● {status}</span>
      </div>

      <Dpad
        onPress={(dir) => gameRef.current?.press(dir)}
        onRelease={(dir) => gameRef.current?.release(dir)}
        onUse={() => gameRef.current?.interact()}
      />
    </main>
  );
}
