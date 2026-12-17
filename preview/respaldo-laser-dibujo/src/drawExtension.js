// Extensión "AUNARA · Láser y dibujo" (carpeta extension/): mientras comparto pantalla, pone la barra de
// dibujo encima de cualquier pestaña. Se habla con extension/bridge.js por mensajes de la ventana.
import { useEffect, useState } from 'react';

const send = (msg) => window.postMessage({ from: 'aunara', ...msg }, window.location.origin);

/** stream: lo que estoy compartiendo, o null. Devuelve { installed, on, setOn }. */
export function useDrawExtension(stream) {
  const [installed, setInstalled] = useState(false);
  const [on, setOn] = useState(false); // la barra está prendida

  useEffect(() => {
    const onMessage = (e) => {
      if (e.source !== window || e.origin !== window.location.origin || e.data?.from !== 'aunara-ext') return;
      if (e.data.type === 'ready') setInstalled(true);
      else if (e.data.type === 'bar') setOn(Boolean(e.data.on));
    };
    window.addEventListener('message', onMessage);
    send({ type: 'hello' });
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!installed || !stream) return;
    send({ type: 'share', on: true, surface: stream.getVideoTracks()[0]?.getSettings().displaySurface });
    return () => { send({ type: 'share', on: false }); setOn(false); };
  }, [installed, stream]);

  return { installed, on, setOn: (v) => send({ type: 'bar', on: v }) };
}
