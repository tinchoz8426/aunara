// Capa para señalar y dibujar sobre el video de una pantalla compartida, y su barra de herramientas.
import { useEffect, useRef, useState } from 'react';
import { COLORS, TEXT_MAX, drawBoard, strokeAt } from '../annotations.js';

const SEND_MS = 33; // los puntos se mandan agrupados, ~30 veces por segundo

const TOOLS = [
  { id: 'laser', icon: '🔴', name: 'Láser' },
  { id: 'pen', icon: '✏️', name: 'Lápiz' },
  { id: 'marker', icon: '🖍️', name: 'Resaltador' },
  { id: 'arrow', icon: '↗', name: 'Flecha' },
  { id: 'rect', icon: '▭', name: 'Rectángulo' },
  { id: 'ellipse', icon: '◯', name: 'Círculo' },
  { id: 'text', icon: 'T', name: 'Texto' },
  { id: 'eraser', icon: '🧽', name: 'Goma' },
];

export function AnnotationBar({ board, tool, setTool, color, setColor, ready }) {
  const click = (fn) => (e) => { fn(); e.currentTarget.blur(); };
  if (!ready) return <div className="draw-bar"><span className="muted">Conectando las herramientas...</span></div>;
  return (
    <div className="draw-bar" role="toolbar" aria-label="Señalar y dibujar">
      {TOOLS.map((t) => (
        <button
          key={t.id}
          className={tool === t.id ? 'selected' : ''}
          title={t.name}
          aria-label={t.name}
          aria-pressed={tool === t.id}
          onClick={click(() => setTool(tool === t.id ? null : t.id))}
        >{t.icon}</button>
      ))}
      <span className="draw-sep" />
      {COLORS.map((c) => (
        <button
          key={c}
          className={`draw-color ${color === c ? 'selected' : ''}`}
          style={{ '--c': c }}
          aria-label={`Color ${c}`}
          aria-pressed={color === c}
          onClick={click(() => setColor(c))}
        />
      ))}
      <span className="draw-sep" />
      <button title="Deshacer lo último mío (Ctrl+Z)" aria-label="Deshacer" onClick={click(() => board.undo())}>↶</button>
      <button
        title={board.isOwner ? 'Borrar todos los dibujos' : 'Borrar mis dibujos'}
        onClick={click(() => board.clear())}
      >🗑️ <span className="draw-label">{board.isOwner ? 'Todo' : 'Lo mío'}</span></button>
    </div>
  );
}

export default function Annotations({ board, videoRef, tool = null, color = COLORS[0], nameOf }) {
  const canvasRef = useRef(null);
  const rectRef = useRef({ x: 0, y: 0, w: 0, h: 0 }); // dónde está la imagen dentro del video (sin las franjas negras)
  const namesRef = useRef(nameOf);
  namesRef.current = nameOf;
  const gesture = useRef(null); // { id, tool, queue, end }
  const [draft, setDraft] = useState(null); // texto que se está escribiendo: { p, left, top, value }

  // Redibuja sólo si cambió algo
  useEffect(() => {
    let raf = 0;
    let last = '';
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const cv = canvasRef.current, v = videoRef.current;
      if (!cv || !v) return;
      const W = v.clientWidth, H = v.clientHeight, dpr = window.devicePixelRatio || 1;
      const key = `${board.version}|${W}|${H}|${dpr}|${v.videoWidth}|${v.videoHeight}`;
      if (key === last && !board.lasers.size) return;
      last = key;
      const ratio = v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : W / H;
      const w = Math.min(W, H * ratio), h = w / ratio;
      rectRef.current = { x: (W - w) / 2, y: (H - h) / 2, w, h };
      const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      const c = cv.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cw, ch);
      c.setTransform(dpr, 0, 0, dpr, rectRef.current.x * dpr, rectRef.current.y * dpr);
      if (w > 0 && h > 0) drawBoard(c, board, w, h, performance.now(), namesRef.current);
    };
    frame();
    return () => cancelAnimationFrame(raf);
  }, [board, videoRef]);

  // Manda lo acumulado del gesto en curso
  const flush = () => {
    const g = gesture.current;
    if (!g) return;
    if (g.queue?.length) { board.act({ t: 'pts', id: g.id, pts: g.queue }); g.queue = []; }
    if (g.end) { board.act({ t: 'end', id: g.id, p: g.end }); g.end = null; }
    if (g.laser) { board.act({ t: 'laser', p: g.laser, color: g.color }); g.laser = null; }
  };

  useEffect(() => {
    if (!tool) return;
    const timer = setInterval(flush, SEND_MS);
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === 'KeyZ') { e.preventDefault(); board.undo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearInterval(timer);
      window.removeEventListener('keydown', onKey);
      flush();
      gesture.current = null;
      setDraft(null);
      if (tool === 'laser') board.act({ t: 'laser', p: null });
    };
  }, [tool, board]); // eslint-disable-line react-hooks/exhaustive-deps

  const at = (e) => {
    const b = canvasRef.current.getBoundingClientRect();
    const r = rectRef.current;
    const k = (n) => Math.round(Math.max(0, Math.min(1, n)) * 1e4) / 1e4;
    return [k((e.clientX - b.left - r.x) / r.w), k((e.clientY - b.top - r.y) / r.h)];
  };

  const erase = ([x, y]) => {
    const { w, h } = rectRef.current;
    const s = strokeAt(board, x * w, y * h, w, h);
    if (s) board.act({ t: 'del', ids: [s.id] });
  };

  const commitText = () => {
    const text = draft?.value.trim();
    if (text) board.act({ t: 'add', s: { id: crypto.getRandomValues(new Uint32Array(2)).join('-'), tool: 'text', color, pts: [draft.p], text } });
    setDraft(null);
  };

  const down = (e) => {
    if (e.button !== 0 || !rectRef.current.w) return;
    const p = at(e);
    if (tool === 'text') {
      commitText();
      const { x, y, w, h } = rectRef.current;
      setDraft({ p, left: x + p[0] * w, top: y + p[1] * h, value: '', n: Date.now() });
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'laser') { gesture.current = { tool, color, laser: p }; return; }
    if (tool === 'eraser') { gesture.current = { tool }; erase(p); return; }
    const id = crypto.getRandomValues(new Uint32Array(2)).join('-');
    const free = tool === 'pen' || tool === 'marker';
    board.act({ t: 'add', s: { id, tool, color, pts: free ? [p] : [p, p] } });
    gesture.current = { id, tool, queue: [] };
  };

  const move = (e) => {
    if (tool === 'laser') { // el láser sigue al mouse sin apretar; en pantallas táctiles, con el dedo
      gesture.current = { tool, color, laser: at(e) };
      return;
    }
    const g = gesture.current;
    if (!g) return;
    if (g.tool === 'eraser') erase(at(e));
    else if (g.tool === 'pen' || g.tool === 'marker') {
      const events = e.nativeEvent.getCoalescedEvents?.() ?? []; // puntos intermedios, para curvas suaves
      for (const ev of events.length ? events : [e]) g.queue.push(at(ev));
      if (g.queue.length > 200) flush();
    } else g.end = at(e);
  };

  const up = (e) => {
    flush();
    gesture.current = null;
    if (tool === 'laser' && (e.type !== 'pointerup' || e.pointerType !== 'mouse')) board.act({ t: 'laser', p: null });
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        className={`draw-layer ${tool ? `on tool-${tool}` : ''}`}
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={(e) => { if (tool === 'laser') up(e); }}
      />
      {draft && (
        <input
          key={draft.n}
          className="draw-text"
          style={{ left: draft.left, top: draft.top, color }}
          autoFocus
          maxLength={TEXT_MAX}
          placeholder="Escribí y Enter"
          value={draft.value}
          onChange={(e) => setDraft({ ...draft, value: e.target.value })}
          onBlur={commitText}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') commitText();
            if (e.key === 'Escape') setDraft(null);
          }}
        />
      )}
    </>
  );
}
