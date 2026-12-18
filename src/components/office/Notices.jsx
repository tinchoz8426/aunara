// Carteles cortos de arriba: llegó una visita, notitas, invitaciones a jugar, llamadas y fin de la concentración
import { DUEL_NOTICES } from '../../duel.js';
import { DUELS } from '../../game/duelGames.js';
import { WORKPLACE } from '../../game/workplace.js';
import { CALL_NOTICES } from '../Call.jsx';

export function VisitNotice({ arrived, onGo, onClose }) {
  return (
    <div className="call-notice pixel-box" role="status">
      <span>👋 {arrived.name} ({arrived.company}) está en la recepción</span>
      <button className="btn small" onClick={onGo}>Ir</button>
      <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
    </div>
  );
}

export function NotesNotice({ count, onRead, onClose }) {
  return (
    <div className="call-notice pixel-box" role="status">
      <span>📝 {count === 1 ? 'Te dejaron una notita' : `Te dejaron ${count} notitas`} en el escritorio</span>
      <button className="btn small primary" onClick={onRead}>Leer</button>
      <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
    </div>
  );
}

export function DuelInvite({ game, name, onAccept, onDecline }) {
  return (
    <div className="call-notice duel-invite pixel-box" role="alertdialog" aria-label="Te invitan a jugar">
      <span>{DUELS[game].icon} <b>{name}</b> te invita a jugar {DUELS[game].at}</span>
      <button className="btn small primary" onClick={onAccept}>Jugar</button>
      <button className="btn small" onClick={onDecline}>Ahora no</button>
    </div>
  );
}

// online: la otra persona está conectada
export function DuelNotice({ notice, name, online, onInvite, onClose }) {
  return (
    <div className="call-notice duel-notice pixel-box" role="status">
      <span>{DUELS[notice.game].icon} {DUEL_NOTICES[notice.type]?.(name, DUELS[notice.game].at)}</span>
      {notice.type === 'missed' && online && (
        <button className="btn small" onClick={onInvite}>Invitar</button>
      )}
      <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
    </div>
  );
}

export function CallNotice({ notice, name, online, onCall, onClose }) {
  return (
    <div className="call-notice pixel-box" role="status">
      <span>📹 {CALL_NOTICES[notice.type]?.(name)}</span>
      {['missed', 'no-answer', 'lost'].includes(notice.type) && online && (
        <button className="btn small" onClick={onCall}>Llamar</button>
      )}
      <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
    </div>
  );
}

// online: Set de conectados
export function FocusDone({ done: { text, missed }, online, onCall, onChat, onClose }) {
  return (
    <div className="call-notice focus-done pixel-box" role="status">
      <span>🎧 Terminó tu concentración.{text && ` Mientras tanto: ${text}.`}</span>
      {new Set(missed.call?.map((c) => c.id)).size === 1 && online.has(missed.call[0].id) && (
        <button className="btn small" onClick={() => onCall(missed.call[0].id)}>Llamar a {missed.call[0].name}</button>
      )}
      {(missed.dm || missed.mention) && (
        <button
          className="btn small"
          onClick={() => onChat(missed.dm ? { dms: true } : { global: true })}
        >Ver chat</button>
      )}
      <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
    </div>
  );
}

// Una vez por día, al entrar
export function AskPlace({ onChoose, onClose }) {
  return (
    <div className="ask-place pixel-box" role="dialog" aria-label="¿Desde dónde trabajás hoy?">
      <span>¿Desde dónde trabajás hoy?</span>
      <div className="ask-row">
        {Object.entries(WORKPLACE).map(([id, w]) => (
          <button key={id} className="btn" onClick={() => onChoose(id)}>{w.icon} {w.label}</button>
        ))}
        <button className="ask-close" onClick={onClose} aria-label="Ahora no" title="Ahora no">✕</button>
      </div>
    </div>
  );
}

// Avisos del navegador: se ofrece una sola vez, después de la pregunta anterior
export function AskNotifications({ onYes, onNo }) {
  return (
    <div className="ask-place pixel-box" role="dialog" aria-label="Avisos del navegador">
      <span>🔔 ¿Te avisamos si te llaman, te escriben o te mencionan?</span>
      <div className="ask-row">
        <button className="btn primary" onClick={onYes}>Activar avisos</button>
        <button className="btn" onClick={onNo}>Ahora no</button>
      </div>
    </div>
  );
}
