// Atajo "Ir a...": aparecer en un sector sin caminar
import { SECTORS } from '../../game/map.js';

export default function GoToMenu({ open, onToggle, myDesk, here, room, locks, lockBusy, isAdmin, roster, onGo, onFree }) {
  return (
    <div className={`team ${open ? 'open' : ''}`}>
      <button
        className="btn team-toggle"
        onClick={onToggle}
        aria-expanded={open}
      >
        🧭 Ir a...
        <span className="chevron">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="team-panel pixel-box">
          <ul className="roster sectors">
            {myDesk && (
              <li>
                <button
                  onClick={() => onGo(myDesk.seat.x, myDesk.seat.y, myDesk.side === 'north' ? 'down' : 'up', { sit: true })}
                >
                  <span className="icon">🪑</span>
                  <span className="name">Mi escritorio</span>
                </button>
              </li>
            )}
            {SECTORS.map((s) => (
              <li key={s.id} className={here === s.id ? 'here' : ''}>
                <button
                  onClick={() => onGo(s.x, s.y)}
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
                    onClick={() => onFree(s.id)}
                  >🔓 Liberar</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
