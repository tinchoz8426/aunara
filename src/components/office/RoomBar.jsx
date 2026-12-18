// Panel de la sala donde estoy: puerta (oficinas / sala chica), reunión y compartir pantalla
import { SECTORS, SHARE_ROOMS } from '../../game/map.js';
import { canShareScreen } from '../../screenshare.js';
import ScreenView from '../ScreenView.jsx';

// meeting: { url, host, label } o null (src/meetings.js)
// room: sala con puerta (o null). here: sector. Se muestra si hay puerta o si ahí se puede compartir pantalla
export default function RoomBar({ me, roster, room, here, locks, lockBusy, share, sharers, shareError, meeting, onMeeting, onDoor, onShare, onStopShare }) {
  const roomId = room ?? here;
  const lock = room && locks.get(room);
  const name = SECTORS.find((s) => s.id === roomId)?.name ?? 'Sala';
  const nameOf = (id) => (id === me ? 'vos' : roster.find((p) => p.id === id)?.name ?? 'alguien');
  const canShareHere = SHARE_ROOMS.has(here);
  const otherSharer = [...sharers].find(([id, r]) => id !== me && r === here)?.[0];
  return (
    <div className={`room-bar pixel-box ${lock ? 'locked' : ''}`}>
      <span className="room-name">{name}</span>
      {room && (
        <>
          <span className="muted small">{lock ? `🔒 Ocupada por ${nameOf(lock.by)}` : 'Puerta abierta'}</span>
          <button className="btn" disabled={lockBusy} onClick={() => onDoor(lock ? 'unlock' : 'lock')}>
            {lock ? '🔓 Liberar' : '🔒 Cerrar puerta'}
          </button>
        </>
      )}
      {meeting && (
        <a className="btn" href={meeting.url} target="_blank" rel="noreferrer" title={`Se abre ${meeting.host} en otra pestaña`} onClick={onMeeting}>
          🎥 {meeting.label}
        </a>
      )}
      {canShareHere && (share.sharing ? (
        <div className="share-own">
          <ScreenView stream={share.sharing.stream} mine compact />
          <span className="muted small">
            Compartiendo · {share.sharing.viewers} {share.sharing.viewers === 1 ? 'mira' : 'miran'}
          </span>
          <button className="btn danger" onClick={onStopShare}>⏹ Dejar de compartir</button>
        </div>
      ) : otherSharer ? (
        <span className="muted small">🖥️ {nameOf(otherSharer)} está compartiendo</span>
      ) : canShareScreen() ? (
        <button className="btn" onClick={onShare}>🖥️ Compartir pantalla</button>
      ) : (
        <span className="muted small">Este navegador no permite compartir pantalla</span>
      ))}
      {shareError && <span className="error small">{shareError}</span>}
    </div>
  );
}
