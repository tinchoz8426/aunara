// Radio de la cafetería: qué estación suena y cambiarla. La escuchan todos los que están ahí.
import { useEffect, useRef } from 'react';
import { STATIONS } from '../radio.js';

/** station: id · by: nombre de quien la puso (o null) · note: "Leo puso Lo-fi" (aviso corto) · muted: no se escucha */
export default function RadioButton({ station, by, note, muted, open, setOpen, onChoose }) {
  const box = useRef(null);
  useEffect(() => { // tocar afuera o Esc lo cierran
    if (!open) return;
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); document.activeElement?.blur(); } };
    window.addEventListener('pointerdown', out, true);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointerdown', out, true); window.removeEventListener('keydown', esc); };
  }, [open, setOpen]);

  const now = STATIONS[station];
  return (
    <div className="sound weather radio" ref={box}>
      {open && (
        <div className="sound-pop">
          <div className="pixel-box" role="dialog" aria-label="Radio de la cafetería">
            <b>📻 Radio de la cafetería</b>
            <p className="muted">La escuchan todos los que están acá.{by && ` La puso ${by}.`}</p>
            <ul className="roster sectors" role="radiogroup">
              {Object.entries(STATIONS).map(([id, s]) => (
                <li key={id}>
                  <button role="radio" aria-checked={id === station} className={id === station ? 'on' : ''} onClick={() => { if (id !== station) onChoose(id); document.activeElement?.blur(); }}>
                    <span className="name">{s.icon} {s.name}<small className="muted">{s.about}</small></span>
                    {id === station && <span className="playing" aria-hidden>♪</span>}
                  </button>
                </li>
              ))}
            </ul>
            {muted && <p className="error">No la escuchás: tenés apagado el sonido o el <b>Ambiente</b> (botón 🔊).</p>}
          </div>
        </div>
      )}
      {note && !open && <span className="radio-note pixel-box" role="status">{note}</span>}
      <button className="btn weather-toggle" aria-expanded={open} title={`Radio: ${now.name}`} onClick={(e) => { e.currentTarget.blur(); setOpen(!open); }}>
        📻<span>{station === 'off' ? 'Off' : now.icon}</span>
      </button>
    </div>
  );
}
