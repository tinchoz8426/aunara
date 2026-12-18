// Tarjeta del personaje o de la visita que tocaste. card: { id, x, y } (x, y: dónde, en la pantalla)
import { notesOf, weekday } from '../../dailyNotes.js';
import { WORKPLACE } from '../../game/workplace.js';
import { teamsChat } from '../../teams.js';
import { roomName } from '../../visits.js';

// box: dónde está el canvas. busy: ya estoy en una llamada. playing: ya estoy en una partida
export function PlayerCard({ card, box, me, people, notes, today, teamsOn, busy, playing, onCall, onMessage, onPlay, onNote, onClose }) {
  const { online, inCallIds, dueling, birthdayToday, personOf, stateOf, placeOf } = people;
  const p = personOf(card.id);
  const isOn = online.has(card.id);
  const av = stateOf(card.id);
  const place = placeOf(card.id);
  const talking = inCallIds.has(card.id);
  const note = notesOf(notes, card.id, today);
  return (
    <div
      className="player-card pixel-box"
      role="dialog"
      aria-label={p.name}
      style={{
        left: `clamp(120px, ${card.x - (box?.left ?? 0)}px, calc(100% - 120px))`,
        top: `clamp(16px, ${card.y - (box?.top ?? 0) + 24}px, calc(100% - ${(notes ? 345 : 275) + (teamsOn ? 40 : 0)}px))`,
      }}
    >
      <div className="card-head">
        <span className="swatch" style={{ background: p.color }} />
        <b>{p.name}</b>
        <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      <span className="card-status">
        <span className={`dot ${isOn ? 'avail' : ''}`} style={isOn ? { '--c': av.color } : undefined} />
        {!isOn ? 'Desconectado' : talking ? 'En una llamada' : av.label}
        {place && ` · ${WORKPLACE[place].icon} ${WORKPLACE[place].label}`}
      </span>
      {isOn && av.end && card.id !== me && <span className="card-status">🎧 No le suenan los avisos: los ve al terminar.</span>}
      {birthdayToday.has(card.id) && <span>🎂 ¡Hoy cumple años!</span>}
      {note.today && <p className="card-note">📝 {note.today.body}</p>}
      {!note.today && note.prev && <p className="card-note old">📝 {weekday(note.prev.day)}: {note.prev.body}</p>}
      <button className="btn primary" disabled={!isOn || talking || busy} onClick={() => onCall(card.id)}>📹 Videollamada</button>
      <button className="btn" onClick={() => onMessage(card.id)}>💬 Mensaje</button>
      <button className="btn" disabled={!isOn || playing || dueling.has(card.id) || Boolean(av.end)} onClick={() => onPlay(card.id)}>{dueling.has(card.id) ? 'Jugando' : '🎮 Jugar'}</button>
      {card.id !== me && <button className="btn" onClick={() => onNote(card.id)}>📝 Dejar notita</button>}
      {teamsOn && p.email && card.id !== me && (
        <a className="btn" href={teamsChat(p.email)} target="_blank" rel="noreferrer" title={`Abrir el chat con ${p.name} en Microsoft Teams`} onClick={onClose}>↗ Abrir en Teams</a>
      )}
    </div>
  );
}

export function GuestCard({ card, box, guest: g, visits, nameOf, busy, onCall, onClose }) {
  const v = visits?.visits.find((x) => x.id === g.visit_id);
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
        <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      {v && <span className="card-note">🤝 {v.name}<br />Invita {nameOf(v.host)} · {roomName(v.room)}</span>}
      <button className="btn primary" disabled={g.inCall || busy} onClick={() => onCall(card.id)}>{g.inCall ? 'En una llamada' : '📹 Videollamada'}</button>
    </div>
  );
}
