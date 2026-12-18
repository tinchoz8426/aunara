// Atajos: T abre/cierra el chat, R abre/cierra los emojis, Esc cierra lo que esté abierto, M oculta/muestra los
// botones de arriba y 1..8 son las reacciones rápidas. Caminar y la tecla E los maneja el motor (src/game/engine.js).
import { useEffect } from 'react';
import { REACTIONS } from '../../game/emojis.js';

export function useShortcuts({ activeRef, reactRef, setChatWith, setEmojiOpen, setMenu, setMenusHidden, setNotesNotice, setCard, setBoardOpen, setVisitsOpen }) {
  useEffect(() => {
    const onKey = (e) => {
      if (!activeRef.current) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyT' && !e.repeat) { e.preventDefault(); setChatWith({ toggle: true, n: Date.now() }); }
      if (e.code === 'KeyR' && !e.repeat) { e.preventDefault(); setEmojiOpen((o) => !o); }
      if (e.code === 'KeyM' && !e.repeat) { e.preventDefault(); setMenu(null); setMenusHidden((h) => !h); }
      if (e.key === 'Escape') { setNotesNotice(0); setCard(null); setBoardOpen(false); setVisitsOpen(false); setEmojiOpen(false); setChatWith({ close: true, n: Date.now() }); }
      const n = /^Digit([1-8])$/.exec(e.code)?.[1];
      if (n && !e.repeat) { e.preventDefault(); reactRef.current?.(REACTIONS[n - 1]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
