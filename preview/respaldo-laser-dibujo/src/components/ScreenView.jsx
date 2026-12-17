// Video de una pantalla compartida.
// compact: vista previa chiquita (la propia). Si no, ventana flotante con minimizar,
// tamaño grande y pantalla completa.
// board: pizarra con el láser y los dibujos de todos (src/annotations.js).
import { useEffect, useRef, useState } from 'react';
import Annotations, { AnnotationBar } from './Annotations.jsx';
import { COLORS } from '../annotations.js';

export default function ScreenView({ stream, mine = false, compact = false, title = '', failed = false, onRetry, board = null, canDraw = false, nameOf, onClose }) {
  const videoRef = useRef(null);
  const boxRef = useRef(null);
  const [minimized, setMinimized] = useState(false);
  const [big, setBig] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [tool, setTool] = useState(null);
  const [color, setColor] = useState(COLORS[0]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.srcObject = stream || null;
    if (!stream) return;
    v.play().catch(() => {
      // El navegador no deja reproducir con sonido sin un click: arranca muda y se ofrece activarlo
      v.muted = true;
      v.play().catch(() => {});
      if (!mine && stream.getAudioTracks().length) setNeedsTap(true);
    });
  }, [stream, minimized, mine]);

  const fullscreen = () => {
    const el = boxRef.current; // la ventana entera, así también se ven los dibujos y la barra
    if (document.fullscreenElement) document.exitFullscreen();
    else el?.requestFullscreen?.().catch(() => {});
  };

  const unmute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.play().catch(() => {});
    setNeedsTap(false);
  };

  if (compact) {
    return (
      <div className="screen-preview">
        <video ref={videoRef} autoPlay playsInline muted />
        {board && <Annotations board={board} videoRef={videoRef} nameOf={nameOf} />}
      </div>
    );
  }

  if (minimized) {
    return (
      <button className="btn screen-mini" onClick={() => setMinimized(false)}>
        🖥️ {title} <span className="muted">▲ ver</span>
      </button>
    );
  }

  return (
    <div ref={boxRef} className={`screen-window pixel-box ${big ? 'big' : ''}`}>
      <div className="screen-head">
        <span className="screen-title">🖥️ {title}</span>
        <button onClick={() => setBig((b) => !b)} title={big ? 'Achicar' : 'Agrandar'}>{big ? '▭' : '▢'}</button>
        <button onClick={fullscreen} title="Pantalla completa">⛶</button>
        <button onClick={() => {
          if (document.fullscreenElement) document.exitFullscreen();
          setTool(null);
          if (onClose) onClose(); else setMinimized(true);
        }} title={onClose ? 'Cerrar' : 'Minimizar'}>{onClose ? '✕' : '▁'}</button>
      </div>
      {board && stream && (
        <AnnotationBar board={board} tool={tool} setTool={setTool} color={color} setColor={setColor} ready={canDraw} />
      )}
      <div className="screen-body">
        <video ref={videoRef} autoPlay playsInline muted={mine} onDoubleClick={fullscreen} />
        {board && stream && (
          <Annotations board={board} videoRef={videoRef} tool={canDraw ? tool : null} color={color} nameOf={nameOf} />
        )}
        {!stream && !failed && <p className="screen-msg blink">Conectando...</p>}
        {failed && (
          <div className="screen-msg">
            <p>No se pudo conectar con su pantalla.</p>
            <button className="btn small" onClick={onRetry}>Reintentar</button>
          </div>
        )}
        {needsTap && <button className="btn small screen-sound" onClick={unmute}>🔊 Activar sonido</button>}
      </div>
    </div>
  );
}
