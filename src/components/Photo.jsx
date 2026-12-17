// Foto grupal: la cuenta regresiva que ven todos y la foto terminada, para descargar.
import { useEffect } from 'react';

export function PhotoCountdown({ by, n }) {
  return (
    <div className="photo-count" role="status" aria-live="assertive">
      <span className="pixel-box">📸 {by ? `${by} saca una foto grupal.` : 'Foto grupal:'} ¡Sonrisa!</span>
      {n > 0 && <b key={n}>{n}</b>}
    </div>
  );
}

export function PhotoWindow({ photo, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div className="photo-window pixel-box" role="dialog" aria-label="Foto grupal">
      <div className="board-head">
        <h2>📸 Foto grupal</h2>
        <button className="ask-close" onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      <img src={photo.url} alt={`Foto grupal: ${photo.names.join(', ')}`} />
      <p className="muted">{photo.names.length === 1 ? 'Sólo estabas vos. ' : `En la foto: ${photo.names.join(', ')}.`}</p>
      <a className="btn primary" href={photo.url} download={photo.file} onClick={(e) => e.currentTarget.blur()}>⬇ Descargar</a>
    </div>
  );
}
