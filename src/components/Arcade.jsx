// Ventana de un arcade de la sala de juegos. El récord se guarda en este navegador, por persona.
import { useEffect, useRef, useState } from 'react';
import { ARCADE_GAMES, W, H } from '../game/arcadeGames.js';

const TICK = 1000 / 60;
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'fire', Enter: 'fire', KeyE: 'fire',
};
const bestKey = (userId, game) => `aunara.arcade.${userId}.${game}`;
const loadBest = (userId, game) => Number(localStorage.getItem(bestKey(userId, game))) || 0;

export default function Arcade({ game, userId, onClose }) {
  const info = ARCADE_GAMES[game];
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const ctl = useRef(null); // { press, release, start, pause } del juego en curso
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [phase, setPhase] = useState('ready'); // 'ready' | 'play' | 'paused' | 'over'
  const [hud, setHud] = useState({ score: 0, lives: null });
  const [best, setBest] = useState(() => loadBest(userId, game));
  const [record, setRecord] = useState(false);

  useEffect(() => {
    const c = canvasRef.current.getContext('2d');
    let run = info.create();
    let state = 'ready';
    let top = loadBest(userId, game);
    let held = new Set();
    let pressed = [];
    let last = performance.now(), acc = 0, overAt = 0, raf;

    const go = (s) => { state = s; setPhase(s); };
    const press = (k) => {
      if (state === 'play') { held.add(k); pressed.push(k); return; }
      if (k === 'fire') start();
    };
    const start = () => {
      if (state === 'play' || (state === 'over' && performance.now() - overAt < 600)) return; // que no arranque con el último toque
      if (state === 'over') { run = info.create(); setRecord(false); }
      held = new Set(); pressed = []; acc = 0;
      go('play');
      boxRef.current?.focus();
    };
    const pause = () => { if (state === 'play') { held.clear(); go('paused'); } };
    ctl.current = { press, release: (k) => held.delete(k), start, pause };

    const finish = () => {
      overAt = performance.now();
      if (run.score > top) {
        top = run.score;
        try { localStorage.setItem(bestKey(userId, game), String(top)); } catch { /* sin lugar o bloqueado: no se guarda */ }
        setBest(top); setRecord(true);
      }
      go('over');
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      acc = state === 'play' ? Math.min(acc + now - last, 100) : 0;
      last = now;
      while (acc >= TICK && state === 'play') {
        acc -= TICK;
        run.tick({ left: held.has('left'), right: held.has('right'), up: held.has('up'), down: held.has('down'), fire: held.has('fire'), pressed });
        pressed = [];
        if (run.over) finish();
      }
      run.draw(c);
      setHud((h) => (h.score === run.score && h.lives === (run.lives ?? null) ? h : { score: run.score, lives: run.lives ?? null }));
    };
    raf = requestAnimationFrame(loop);

    // Van antes que las teclas de la oficina: mientras se juega, el personaje no camina.
    // En el chat (o cualquier otro campo) se escribe normalmente.
    const typing = (el) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName) || el?.isContentEditable;
    const onDown = (e) => {
      if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeRef.current(); return; }
      if (e.code === 'KeyP') { e.stopImmediatePropagation(); if (!e.repeat) { if (state === 'paused') start(); else pause(); } return; }
      const k = KEYS[e.code];
      if (!k) return;
      if (k === 'fire' && e.target?.tagName === 'BUTTON') return; // Espacio / Enter activan el botón
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) press(k);
    };
    const onUp = (e) => { const k = KEYS[e.code]; if (k) held.delete(k); };
    const onFocus = (e) => { if (typing(e.target)) pause(); }; // se puso a escribir
    const onHide = () => { if (document.hidden) pause(); };
    window.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onUp, true);
    window.addEventListener('blur', pause);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('visibilitychange', onHide);
    boxRef.current?.focus();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onDown, true);
      window.removeEventListener('keyup', onUp, true);
      window.removeEventListener('blur', pause);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [game, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const pad = (k, label, text) => (
    <button
      className="btn pad"
      aria-label={label}
      onPointerDown={(e) => { e.preventDefault(); ctl.current?.press(k); }}
      onPointerUp={() => ctl.current?.release(k)}
      onPointerLeave={() => ctl.current?.release(k)}
      onPointerCancel={() => ctl.current?.release(k)}
    >{text}</button>
  );

  return (
    <div ref={boxRef} className={`arcade-window pixel-box ${game}`} role="dialog" aria-label={info.name} tabIndex={-1}>
      <div className="board-head">
        <h2>{info.icon} {info.name}</h2>
        <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      <div className="arcade-hud">
        <span>Puntos <b>{hud.score}</b></span>
        {hud.lives !== null && <span className="arcade-lives" role="img" aria-label={`Vidas: ${hud.lives}`}>{'♥'.repeat(Math.max(0, hud.lives)) || '—'}</span>}
        <span>Récord <b>{best}</b></span>
      </div>
      <div className="arcade-screen">
        <canvas ref={canvasRef} width={W} height={H} />
        {phase !== 'play' && (
          <div className="arcade-cover">
            {phase === 'ready' && <p>{info.help}</p>}
            {phase === 'paused' && <h3>Pausa</h3>}
            {phase === 'over' && <><h3>{record ? '¡Nuevo récord!' : 'Fin del juego'}</h3><p>{hud.score} puntos</p></>}
            <button className="btn small primary" onClick={() => ctl.current?.start()}>
              {phase === 'ready' ? '▶ Jugar' : phase === 'paused' ? '▶ Seguir' : '↻ Otra vez'}
            </button>
          </div>
        )}
      </div>
      <p className="muted small arcade-keys"><kbd>Espacio</kbd> empezar · <kbd>P</kbd> pausa · <kbd>Esc</kbd> salir</p>
      <div className="arcade-pad">
        {pad('left', 'Izquierda', '◀')}
        {game === 'snake' && <>{pad('up', 'Arriba', '▲')}{pad('down', 'Abajo', '▼')}</>}
        {pad('right', 'Derecha', '▶')}
        {game !== 'snake' && pad('fire', game === 'ships' ? 'Disparar' : 'Lanzar', '●')}
      </div>
    </div>
  );
}
