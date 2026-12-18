// Modo concentración: no suena ni avisa nada, y al terminar hay un resumen de lo que llegó (src/focus.js)
import { useEffect, useRef, useState } from 'react';
import { loadFocus, missedText, saveFocus } from '../../focus.js';
import { notify, setQuiet } from '../../notifications.js';
import { every } from '../../ticker.js';

// sharing: si estoy compartiendo pantalla, el aviso va sin nombres
export function useFocus({ userId, gameRef, soundRef, focusRef, sharing, setMenu, onOpenOffice }) {
  const [focus, setFocus] = useState(() => loadFocus(userId)); // { until, missed } o null
  const [focusDone, setFocusDone] = useState(null); // aviso: terminó. { text, missed }
  if (focusRef.current === undefined) focusRef.current = focus;
  const changeFocus = (next) => {
    focusRef.current = next;
    setFocus(next);
    saveFocus(userId, next);
    setQuiet(Boolean(next));
    gameRef.current?.setFocus(next?.until ?? null);
  };
  const startFocus = (minutes) => {
    setFocusDone(null);
    changeFocus({ until: Date.now() + minutes * 60000, missed: {} });
    setMenu(null);
    document.activeElement?.blur();
  };
  // Algo que llegó y no se avisó: se cuenta, para el resumen del final
  function miss(kind, id = null) {
    const f = focusRef.current;
    if (!f) return;
    const next = { ...f, missed: { ...f.missed, [kind]: [...(f.missed[kind] ?? []), { id, name: id && (gameRef.current?.players.get(id)?.name ?? 'alguien') }] } };
    focusRef.current = next;
    setFocus(next);
    saveFocus(userId, next);
  }
  const endFocus = (auto) => {
    const { missed } = focusRef.current;
    const text = missedText(missed);
    changeFocus(null);
    setMenu((m) => (m === 'focus' ? null : m));
    if (auto) {
      const silent = soundRef.current.alert('focus');
      notify('🎧 Terminó tu concentración', { body: text && `Mientras tanto: ${missedText(missed, { names: !sharing })}`, tag: 'focus', silent, onClick: () => onOpenOffice?.() });
    }
    if (auto || text) setFocusDone({ text, missed });
  };
  const endFocusRef = useRef(null);
  endFocusRef.current = endFocus;
  const focusing = Boolean(focus);
  useEffect(() => {
    setQuiet(focusing);
    if (!focusing) return;
    const stop = every(1000, () => { if (focusRef.current && Date.now() >= focusRef.current.until) endFocusRef.current(true); });
    return () => { stop(); setQuiet(false); };
  }, [focusing]);
  const extendFocus = (minutes) => changeFocus({ ...focusRef.current, until: focusRef.current.until + minutes * 60000 });
  return { focus, focusing, focusDone, setFocusDone, startFocus, extendFocus, endFocus, miss };
}
