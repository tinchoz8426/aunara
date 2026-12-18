// Panel "Equipo": quién está, desde dónde y qué hace, con las visitas
import { SEAT_STATUS } from '../../game/engine.js';
import { WORKPLACE } from '../../game/workplace.js';

// people: ver Office.jsx. busy: ya estoy en una llamada
export default function TeamMenu({ open, onToggle, me, people, visits, seatStatus, busy, photoBusy, onCall, onMessage, onInvite, onPhoto }) {
  const { roster, online, guestsHere, birthdayToday, inCallIds, availOf, stateOf, placeOf } = people;
  const countPlace = (place) => roster.filter((p) => placeOf(p.id) === place).length;
  return (
    <div className={`team ${open ? 'open' : ''}`}>
      <button
        className="btn team-toggle"
        onClick={onToggle}
        aria-expanded={open}
      >
        <span className="dot on" /> Equipo {online.size}/{roster.length}
        {guestsHere.size > 0 && <span title="Visitas en la oficina">🤝 {guestsHere.size}</span>}
        <span className="chevron">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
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
              const isOn = p.id === me || online.has(p.id);
              return (
                <li key={p.id} className={isOn ? '' : 'off'}>
                  <span className="swatch" style={{ background: p.color }} />
                  <span className="name">
                    {p.name}{p.id === me ? ' (vos)' : ''}{birthdayToday.has(p.id) && <span title="Hoy cumple años"> 🎂</span>}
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
                  {p.id !== me && isOn && (
                    <button
                      className="dm-btn"
                      disabled={busy || inCallIds.has(p.id)}
                      title={inCallIds.has(p.id) ? `${p.name} está en otra llamada` : `Videollamada con ${p.name}`}
                      onClick={() => onCall(p.id)}
                    >📹</button>
                  )}
                  {p.id !== me && (
                    <button
                      className="dm-btn"
                      title={`Mensaje privado a ${p.name}`}
                      onClick={() => onMessage(p.id)}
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
                <button className="dm-btn" disabled={busy || g.inCall} title={`Videollamada con ${g.name}`} onClick={() => onCall(id)}>📹</button>
              </li>
            ))}
          </ul>
          {visits && <button className="btn small team-invite" onClick={onInvite}>🤝 Invitar a una visita</button>}
          <button className="btn small team-invite" disabled={photoBusy} onClick={onPhoto}>📸 Foto grupal</button>
        </div>
      )}
    </div>
  );
}
