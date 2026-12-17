// Partida de a dos (src/duel.js): elegir a quién invitar, esperar la respuesta y jugar.
import { useEffect, useRef, useState } from 'react';
import { DUELS, W, H } from '../game/duelGames.js';

const TICK = 1000 / 60;
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'fire', Enter: 'fire', KeyE: 'fire',
};
const typing = (el) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName) || el?.isContentEditable;
const touchScreen = () => window.matchMedia?.('(pointer: coarse)').matches;

/** Qué juego y con quién. game o peer pueden venir elegidos. people: [{ id, name, color, busy }] conectados; busy: por qué no puede, o '' */
export function DuelPicker({ game, peer, people, onInvite, onClose }) {
  const [chosen, setChosen] = useState(game ?? null);
  const info = DUELS[chosen];
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const rival = peer && people.find((p) => p.id === peer);
  return (
    <div className="duel-picker pixel-box" role="dialog" aria-label="Jugar con alguien">
      <div className="board-head">
        <h2>{info ? `${info.icon} ${info.name}` : '🎮 Jugar'}{rival && ` con ${rival.name}`}</h2>
        <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      {peer ? (
        <div className="duel-games">
          {Object.entries(DUELS).map(([id, d]) => <button key={id} className="btn" disabled={!rival} onClick={() => onInvite(peer, id)}>{d.icon} {d.name}</button>)}
        </div>
      ) : (
        <>
          <p className="muted">{people.length ? '¿A quién invitás?' : 'No hay nadie más conectado para jugar.'}</p>
          <ul className="duel-people">
            {people.map((p) => (
              <li key={p.id}>
                <span className="swatch" style={{ background: p.color }} />
                <span className="name">{p.name}</span>
                {p.busy ? <span className="muted">{p.busy}</span> : <button className="btn small primary" onClick={() => onInvite(p.id, chosen)}>Invitar</button>}
              </li>
            ))}
          </ul>
        </>
      )}
      {game === undefined && chosen && <button className="btn small" onClick={() => setChosen(null)}>Volver</button>}
    </div>
  );
}

const NOTES = { // del pool; [si lo hiciste vos, si lo hizo el otro]
  solids: ['Te tocan las lisas', 'Te tocan las rayadas'],
  stripes: ['Te tocan las rayadas', 'Te tocan las lisas'],
  scratch: ['Falta: metiste la blanca', 'Falta: metió la blanca'],
  nothing: ['Falta: no tocaste ninguna bola', 'Falta: no tocó ninguna bola'],
  wrong: ['Falta: tocaste primero otra bola', 'Falta: tocó primero otra bola'],
  eight: ['Metiste la 8', 'Metió la 8'],
  early: ['Metiste la 8 antes de tiempo', 'Metió la 8 antes de tiempo'],
};

/** Lo que se muestra alrededor de la pantalla; se compara como texto para no redibujar de más. */
function read(run, side) {
  const goals = run.goals ?? null;
  return JSON.stringify({
    mine: run.mine && (run.ready ?? !run.fall), turn: run.turn, over: run.over && !run.fall && !run.shot, winner: run.winner,
    score: [run.score[side], run.score[1 - side]], goals: goals && [goals[side], goals[1 - side]],
    note: run.note && NOTES[run.note.t] ? NOTES[run.note.t][run.note.by === side ? 0 : 1] : null,
    moving: Boolean(run.shot || run.wait === true),
  });
}

export default function Duel({ duel, me, rival, active, onLeave }) {
  const { run, side, phase, game } = duel;
  const info = DUELS[game];
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const [hudText, setHud] = useState(() => (run ? read(run, side) : null));
  const [asking, setAsking] = useState(false); // ¿abandonar?
  const askRef = useRef(null);
  const playing = phase === 'playing';
  const hud = hudText && JSON.parse(hudText);
  const leaveRef = useRef(null);
  leaveRef.current = () => { if (!playing || hud?.over) onLeave(); else setAsking((a) => !a); };
  askRef.current = asking;
  const activeRef = useRef(active); // mirando otra sección, las teclas no son del juego
  activeRef.current = active;

  useEffect(() => {
    if (!run) return undefined;
    const c = canvasRef.current.getContext('2d');
    c.imageSmoothingEnabled = false;
    let raf, last = performance.now(), acc = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      acc = Math.min(acc + now - last, 250);
      last = now;
      while (acc >= TICK) { acc -= TICK; run.tick(); }
      run.draw(c);
      setHud(read(run, side));
    };
    raf = requestAnimationFrame(loop);
    boxRef.current?.focus();
    return () => cancelAnimationFrame(raf);
  }, [run, side]);

  useEffect(() => {
    // Van antes que las teclas de la oficina: mientras se juega, el personaje no camina. En el chat se escribe normalmente
    const onDown = (e) => {
      if (!activeRef.current || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); leaveRef.current(); return; }
      const k = KEYS[e.code];
      if (!k || !run) return;
      if (k === 'fire' && e.target?.tagName === 'BUTTON') return; // Espacio / Enter activan el botón
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && !askRef.current) run.key(k, true);
    };
    const onUp = (e) => { const k = KEYS[e.code]; if (k) run?.key(k, false); };
    const release = () => { for (const k of ['up', 'down', 'left', 'right']) run?.key(k, false); };
    window.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onUp, true);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('keydown', onDown, true);
      window.removeEventListener('keyup', onUp, true);
      window.removeEventListener('blur', release);
    };
  }, [run]);

  const point = (type) => (e) => {
    if (!run || asking || (type === 'down' && e.button > 0)) return;
    const r = canvasRef.current.getBoundingClientRect();
    if (type === 'down') { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ya se soltó */ } boxRef.current?.focus(); }
    run.pointer(type, ((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H, e.pointerType !== 'mouse');
  };

  const score = hud && (hud.goals ?? hud.score);
  const status = !hud ? null : duel.away && !hud.over ? `${rival.name} está en otra pestaña`
    : hud.over ? null : hud.turn === null ? 'A 5 goles' : hud.moving ? '...' : `${hud.note ? `${hud.note}. ` : ''}${hud.mine ? 'Tu turno' : `Turno de ${rival.name}`}`;
  return (
    <div ref={boxRef} className={`arcade-window duel-window pixel-box ${playing ? '' : 'waiting'}`} role="dialog" aria-label={info.name} tabIndex={-1}>
      <div className="board-head">
        <h2>{info.icon} {info.name}</h2>
        <button className="ask-close" onClick={() => leaveRef.current()} aria-label={playing ? 'Salir de la partida' : 'Cancelar'}>✕</button>
      </div>
      {!playing ? (
        <div className="duel-wait">
          <p>Esperando a <b>{rival.name}</b><span className="blink">...</span></p>
          <button className="btn small" onClick={onLeave}>Cancelar</button>
        </div>
      ) : (
        <>
          <div className="duel-hud">
            <span className={hud.mine && hud.turn !== null ? 'on' : ''}><i className="swatch" style={{ background: info.colors?.[side] ?? me.color }} />Vos <b>{score[0]}</b></span>
            <span className={`duel-status ${hud.mine ? 'go' : ''}`} role="status">{status}</span>
            <span className={!hud.mine && !hud.over && hud.turn !== null ? 'on' : ''}><b>{score[1]}</b> <span className="name">{rival.name}</span><i className="swatch" style={{ background: info.colors?.[1 - side] ?? rival.color }} /></span>
          </div>
          <div className="arcade-screen">
            <canvas
              ref={canvasRef} width={W} height={H}
              onPointerDown={point('down')} onPointerMove={point('move')} onPointerUp={point('up')} onPointerCancel={point('cancel')}
            />
            {(asking || hud.over) && (
              <div className={`arcade-cover ${hud.over ? 'end' : ''}`}>
                {hud.over ? (
                  <>
                    <h3>{hud.winner === null ? '¡Empate!' : hud.winner === side ? '¡Ganaste!' : `Ganó ${rival.name}`}</h3>
                    {hud.note && <p>{hud.note}</p>}
                    <p>Partidas: vos {hud.score[0]}, {rival.name} {hud.score[1]}</p>
                    <button className="btn small primary" onClick={() => { run.again(); boxRef.current?.focus(); }}>↻ Revancha</button>
                    <button className="btn small" onClick={onLeave}>Salir</button>
                  </>
                ) : (
                  <>
                    <h3>¿Dejar la partida?</h3>
                    <button className="btn small danger" onClick={onLeave}>Sí, salir</button>
                    <button className="btn small primary" onClick={() => { setAsking(false); boxRef.current?.focus(); }}>Seguir jugando</button>
                  </>
                )}
              </div>
            )}
          </div>
          <p className="muted small duel-help">{touchScreen() ? info.touch : info.help}</p>
        </>
      )}
    </div>
  );
}
