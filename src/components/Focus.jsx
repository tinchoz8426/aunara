// Botón "Concentrarme": elegir cuánto tiempo, ver cuánto falta y terminar antes (src/focus.js).
import { useEffect, useState } from 'react';
import { FOCUS_MINUTES, MAX_MINUTES, focusHour, missedText } from '../focus.js';

/** Cuenta regresiva, m:ss. */
export function FocusLeft({ until }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.ceil((until - Date.now()) / 1000));
  return <>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</>;
}

export default function Focus({ focus, open, onToggle, onStart, onExtend, onStop }) {
  const missed = focus && missedText(focus.missed);
  return (
    <div className={`team ${open ? 'open' : ''}`}>
      <button className="btn team-toggle" onClick={onToggle} aria-expanded={open} title="Auriculares puestos y avisos en silencio por un rato">
        🎧 {focus ? <FocusLeft until={focus.until} /> : 'Concentrarme'}
        <span className="chevron">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="team-panel pixel-box">
          {focus ? (
            <>
              <p className="small focus-text">Los demás ven <b>Concentrado hasta las {focusHour(focus.until)}</b>. Tus avisos están en silencio.</p>
              {missed && <p className="muted small focus-text">Mientras tanto: {missed}.</p>}
              <div className="focus-row">
                <button className="btn small" disabled={focus.until + 10 * 60000 > Date.now() + MAX_MINUTES * 60000} onClick={() => onExtend(10)}>+10 min</button>
                <button className="btn small primary" onClick={onStop}>Terminar</button>
              </div>
            </>
          ) : (
            <>
              <p className="muted small focus-text">Auriculares puestos y avisos en silencio. ¿Cuánto tiempo?</p>
              <ul className="roster sectors">
                {FOCUS_MINUTES.map((m) => (
                  <li key={m}>
                    <button onClick={() => onStart(m)}>
                      <span className="name">{m} minutos</span>
                      <span className="muted">hasta las {focusHour(Date.now() + m * 60000)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
