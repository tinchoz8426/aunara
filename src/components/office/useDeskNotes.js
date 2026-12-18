// Notitas en el escritorio: las mías, la que estoy escribiendo y el aviso de que llegó una
import { useState } from 'react';
import { notify } from '../../notifications.js';

// Completa notesRef con desk(dueño...) y arrived(de quién). load y shout los pone la conexión (connect.js)
export function useDeskNotes({ notesRef, focusRef, soundRef, sharing, miss, personOf, setCard, onOpenOffice }) {
  const [deskNotes, setDeskNotes] = useState([]); // notitas pegadas en mi escritorio
  const [noteFor, setNoteFor] = useState(null); // escribiendo una notita para: id
  const [notesOpen, setNotesOpen] = useState(false); // leyendo las mías
  const [notesNotice, setNotesNotice] = useState(0); // "Te dejaron N notitas": al entrar o cuando llega una
  notesRef.current = {
    ...notesRef.current,
    // tocar un escritorio (o la E al lado): el mío abre mis notitas; el de otro, su tarjeta (desde el teclado, directo a escribir)
    desk: (owner, mine, x, y) => {
      if (mine) { if (deskNotes.length) { setNotesNotice(0); setNotesOpen(true); } return; }
      if (x === undefined) { setCard(null); setNoteFor(owner); document.activeElement?.blur(); } else setCard({ id: owner, x, y });
    },
    arrived: (from) => {
      if (focusRef.current) { miss('note', from); setNotesNotice(0); return; } // la ve al terminar, en el resumen y en su escritorio
      const silent = soundRef.current.alert('note');
      setNotesNotice((n) => n + 1);
      notify(sharing ? '📝 Notita nueva' : `📝 ${personOf(from).name} te dejó una notita`, {
        body: 'Está pegada en tu escritorio', silent, tag: 'desk-note', onClick: () => { onOpenOffice?.(); setNotesNotice(0); setNotesOpen(true); },
      });
    },
  };
  return { deskNotes, setDeskNotes, noteFor, setNoteFor, notesOpen, setNotesOpen, notesNotice, setNotesNotice };
}
