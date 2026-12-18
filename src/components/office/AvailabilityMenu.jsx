// Botón de mi disponibilidad: estado, desde dónde trabajo y avisos del navegador
import { AVAILABILITY } from '../../game/availability.js';
import { WORKPLACE } from '../../game/workplace.js';

// state: { label, short?, color }, lo que ven los demás
export default function AvailabilityMenu({ open, onToggle, state, focusing, myAvail, myPlace, notif, onAvail, onPlace, onNotif }) {
  return (
    <div className={`team ${open ? 'open' : ''}`}>
      <button
        className="btn team-toggle"
        onClick={onToggle}
        aria-expanded={open}
        title="Tu disponibilidad y desde dónde trabajás"
      >
        <span className="dot avail" style={{ '--c': state.color }} /> {state.short ?? state.label}
        {myPlace && <span title={WORKPLACE[myPlace].label}>{WORKPLACE[myPlace].icon}</span>}
        <span className="chevron">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="team-panel pixel-box">
          <ul className="roster sectors">
            {Object.entries(AVAILABILITY).map(([id, a]) => (
              <li key={id} className={!focusing && myAvail === id ? 'here' : ''}>
                <button
                  aria-pressed={!focusing && myAvail === id}
                  onClick={() => onAvail(id)}
                >
                  <span className="dot avail" style={{ '--c': a.color }} />
                  <span className="name">{a.label}</span>
                  {!focusing && myAvail === id && <span className="muted">✓</span>}
                </button>
              </li>
            ))}
          </ul>
          <p className="muted small place-title">¿Desde dónde trabajás hoy?</p>
          <ul className="roster sectors">
            {Object.entries(WORKPLACE).map(([id, w]) => (
              <li key={id} className={myPlace === id ? 'here' : ''}>
                <button aria-pressed={myPlace === id} onClick={() => onPlace(id)}>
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
                <button className="btn small" aria-pressed={notif === 'on'} onClick={onNotif}>
                  {notif === 'on' ? '🔔 Activados · apagar' : '🔕 Apagados · activar'}
                </button>
              )}
        </div>
      )}
    </div>
  );
}
