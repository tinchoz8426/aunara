// Cartelera: lo que se muestra, cuántas novedades no vi y quién cumple años hoy
import { useEffect, useState } from 'react';
import { boardView, loadSeen, newsKeys, saveSeen } from '../../board.js';

export function useBoardNews({ board, boardOpen, today, profile, gameRef }) {
  const [boardSeen, setBoardSeen] = useState(() => loadSeen(profile.id)); // novedades ya vistas
  const boardNow = boardView(board, today, profile.role === 'admin');
  const news = newsKeys(boardNow, profile.id, today);
  const unseen = news.filter((k) => !boardSeen.has(k)).length;
  const birthdayToday = new Set(boardNow.birthdays.filter((b) => b.in === 0).map((b) => b.user_id));
  useEffect(() => { gameRef.current?.setBoardNews(unseen); }, [unseen]);
  const cakeKey = [...birthdayToday].sort().join(); // globos y torta en sus escritorios
  useEffect(() => { gameRef.current?.setBirthdays(cakeKey ? cakeKey.split(',') : []); }, [cakeKey]);
  useEffect(() => { // con la cartelera abierta, todo queda visto
    if (boardOpen && unseen) setBoardSeen(saveSeen(profile.id, news));
  }, [boardOpen, unseen]); // eslint-disable-line react-hooks/exhaustive-deps
  return { boardNow, unseen, birthdayToday };
}
