// Botón de sonidos: un click los apaga o prende, y al pasar el mouse aparece el volumen.
// En pantallas táctiles no hay "pasar por encima": el primer toque abre el volumen y el segundo apaga.
import { useEffect, useRef, useState } from 'react';
import { PARTS, chirp, getVolume, saveParts, saveSoundsOn, setVolume, tryPart } from '../sounds.js';

export default function SoundButton({ on, onToggle, parts, onParts }) {
  const [open, setOpen] = useState(false);
  const [vol, setVol] = useState(getVolume);
  const box = useRef(null);
  const touch = useRef(false);
  const dragging = useRef(false);
  const before = useRef(vol); // al bajar hasta 0 se apaga, y al prender vuelve a este
  const shown = on ? Math.round(vol * 100) : 0;

  useEffect(() => { // tocar afuera lo cierra
    if (!open) return;
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    window.addEventListener('pointerdown', out, true);
    return () => window.removeEventListener('pointerdown', out, true);
  }, [open]);

  const turn = (next) => { onToggle(next); saveSoundsOn(next); };
  const change = (v) => {
    const next = v > 0 ? v : before.current;
    setVol(next);
    setVolume(next);
    if ((v > 0) !== on) turn(v > 0);
  };
  const choose = (id, want) => {
    const next = { ...parts, [id]: want };
    onParts(next);
    saveParts(next);
    if (want && on) tryPart(id);
  };
  const click = (e) => {
    e.currentTarget.blur();
    if (touch.current && !open) { setOpen(true); return; }
    turn(!on);
    if (!on) setTimeout(chirp, 50); // si acá no hay ambiente, un pajarito confirma que prendió
  };
  const drop = (e) => { // al soltar la barra: probar cómo quedó, y devolver las flechas al personaje
    if (!dragging.current) return;
    dragging.current = false;
    if (Number(e.currentTarget.value) > 0) setTimeout(chirp, 50);
    e.currentTarget.blur();
  };

  return (
    <div
      ref={box}
      className="sound"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(true); }}
      onPointerMove={(e) => { if (e.pointerType === 'mouse' && !open) setOpen(true); }} // por si el mouse ya estaba ahí
      onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !dragging.current) setOpen(false); }}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setOpen(true); }}
      onBlur={(e) => { if (e.relatedTarget && !box.current.contains(e.relatedTarget)) setOpen(false); }}
    >
      {open && (
        <div className="sound-pop">
          <div className="pixel-box">
          <label>
            <span>Volumen <b>{shown}%</b></span>
            <input
              type="range" min="0" max="100" step="5" value={shown} aria-label="Volumen de los sonidos"
              style={{ '--v': `${shown}%` }}
              onPointerDown={() => { dragging.current = true; before.current = vol; }}
              onPointerUp={drop}
              onPointerCancel={drop}
              onChange={(e) => change(Number(e.target.value) / 100)}
            />
          </label>
          {Object.entries(PARTS).map(([id, name]) => (
            <label key={id} className="sound-part">
              <input type="checkbox" checked={parts[id]} disabled={!on} onChange={(e) => { choose(id, e.target.checked); e.target.blur(); }} />
              {name}
            </label>
          ))}
          </div>
        </div>
      )}
      <button
        className="btn sound-toggle"
        aria-pressed={on}
        aria-label="Sonidos"
        title={on ? 'Apagar los sonidos' : 'Prender los sonidos'}
        onPointerDown={(e) => { touch.current = e.pointerType !== 'mouse'; }}
        onClick={click}
      >{!on ? '🔇' : vol < 0.35 ? '🔈' : vol < 0.7 ? '🔉' : '🔊'}</button>
    </div>
  );
}
