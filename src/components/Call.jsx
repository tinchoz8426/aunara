// Videollamada: aviso de llamada entrante / saliente y ventana de la llamada.
import { useEffect, useRef, useState } from 'react';

export const CALL_NOTICES = {
  'no-answer': (n) => `${n} no atendió`,
  missed: (n) => `Llamada perdida de ${n}`,
  declined: (n) => `${n} no puede atender ahora`,
  busy: (n) => `${n} está en otra llamada`,
  ended: () => 'Llamada finalizada',
  lost: (n) => `Se cortó la conexión con ${n}`,
  failed: (n) => `No se pudo conectar con ${n}`,
  denied: () => 'El navegador no tiene permiso para usar la cámara ni el micrófono',
  'no-media': () => 'No se encontró cámara ni micrófono, o los está usando otro programa',
  unsupported: () => 'Este navegador no permite videollamadas (hace falta https)',
};

// Timbre: dos notas cada 2 s (más suave para quien llama)
function useRing(kind) {
  useEffect(() => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!kind || !AC) return;
    const ac = new AC();
    const ring = () => [kind === 'incoming' ? 660 : 440, kind === 'incoming' ? 880 : 440].forEach((f, i) => {
      const osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.22;
      osc.type = kind === 'incoming' ? 'square' : 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(kind === 'incoming' ? 0.06 : 0.03, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g).connect(ac.destination);
      osc.start(t); osc.stop(t + 0.21);
    });
    ring();
    const timer = setInterval(ring, 2000);
    return () => { clearInterval(timer); ac.close(); };
  }, [kind]);
}

function Video({ stream, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.srcObject = stream || null;
    if (stream) ref.current.play().catch(() => {});
  }, [stream]);
  return <video ref={ref} autoPlay playsInline {...props} />;
}

const Avatar = ({ person }) => (
  <span className="call-avatar" style={{ background: person.color }}>{[...person.name][0]?.toUpperCase()}</span>
);

function Elapsed({ since }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((Date.now() - since) / 1000));
  return <>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</>;
}

/** quiet: en modo concentración la llamada entrante no suena ni ocupa la pantalla. */
export default function Call({ call, person, actions, quiet = false }) {
  const [big, setBig] = useState(false);
  const { phase } = call;
  useRing(phase === 'incoming' ? (quiet ? null : 'incoming') : phase === 'calling' ? 'calling' : null);

  // La app suele estar de fondo: que se note en el título de la pestaña
  useEffect(() => {
    if (phase !== 'incoming' || quiet) return;
    const old = document.title;
    let on = false;
    const flip = () => { on = !on; document.title = on ? `📹 ${person.name} te llama` : old; };
    flip();
    const t = setInterval(flip, 1000);
    return () => { clearInterval(t); document.title = old; };
  }, [phase, person.name, quiet]);

  const btn = (fn) => (e) => { e.currentTarget.blur(); fn(); };

  if (phase === 'incoming' && quiet) {
    return (
      <div className="call-notice pixel-box" role="status">
        <span>📹 <b>{person.name}</b> te llama, sin sonido</span>
        <button className="btn small primary" onClick={btn(actions.accept)}>Atender</button>
        <button className="btn small" onClick={btn(actions.decline)}>Rechazar</button>
      </div>
    );
  }
  if (phase === 'incoming') {
    return (
      <div className="call-ring pixel-box" role="alertdialog" aria-label={`${person.name} te llama`}>
        <Avatar person={person} />
        <span><b>{person.name}</b> te está llamando</span>
        <div className="call-buttons">
          <button className="btn primary" onClick={btn(actions.accept)}>📹 Atender</button>
          <button className="btn danger" onClick={btn(actions.decline)}>Rechazar</button>
        </div>
      </div>
    );
  }

  const { media, peerMedia } = call;
  const status = { preparing: 'Permití usar la cámara y el micrófono...', calling: 'Llamando...', connecting: 'Conectando...' }[phase];
  return (
    <div className={`call-window pixel-box ${big ? 'big' : ''}`} role="dialog" aria-label={`Videollamada con ${person.name}`}>
      <div className="screen-head">
        <span className="screen-title">📹 {person.name} {phase === 'active' && <span className="muted"><Elapsed since={call.since} /></span>}</span>
        <button onClick={btn(() => setBig((b) => !b))} title={big ? 'Achicar' : 'Agrandar'}>{big ? '▭' : '▢'}</button>
      </div>
      <div className="call-body">
        <Video stream={call.remote} className="call-remote" />
        {(phase !== 'active' || !peerMedia.cam) && (
          <div className="call-cover">
            <Avatar person={person} />
            <span className={status ? 'blink' : 'muted'}>{status ?? 'Cámara apagada'}</span>
          </div>
        )}
        {phase === 'active' && !peerMedia.mic && <span className="call-muted">🔇 {person.name}</span>}
        {call.local && media.cam && <Video stream={call.local} muted className="call-local" />}
      </div>
      <div className="call-buttons">
        <button className={`btn ${media.mic ? '' : 'off'}`} disabled={!call.hasMic} onClick={btn(() => actions.toggle('mic'))}>
          {media.mic ? '🎤 Silenciar' : call.hasMic ? '🔇 Activar' : '🔇 Sin micrófono'}
        </button>
        <button className={`btn ${media.cam ? '' : 'off'}`} disabled={!call.hasCam} onClick={btn(() => actions.toggle('cam'))}>
          {media.cam ? '📷 Apagar' : call.hasCam ? '🚫 Prender' : '🚫 Sin cámara'}
        </button>
        <button className="btn danger" onClick={btn(actions.hangup)}>{phase === 'active' ? 'Cortar' : 'Cancelar'}</button>
      </div>
    </div>
  );
}
