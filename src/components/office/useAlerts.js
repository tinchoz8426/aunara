// Avisos del navegador: mensajes, llamadas e invitaciones a jugar. Los carteles de la pantalla están en Notices.jsx
import { useEffect, useState } from 'react';
import { DUELS } from '../../game/duelGames.js';
import { disableNotifications, enableNotifications, isAway, notify, notifyState } from '../../notifications.js';

export function useAlerts({ call, callNotice, setCallNotice, duel, duelNotice, setDuelNotice, focus, miss, sharing, soundRef, personOf, setChatWith, onOpenOffice }) {
  const [notif, setNotif] = useState(notifyState); // ¿están activados?
  // Mientras compartís pantalla no se muestra el texto, porque lo verían todos
  const onChatNotify = ({ kind, from, body, watching }) => {
    if (focus && !(watching && !isAway())) { miss(kind, from); return; }
    const silent = !(watching && !isAway()) && soundRef.current.alert(kind); // ya suena acá: que el navegador no repita
    const { name } = personOf(from);
    const secret = Boolean(sharing);
    if (kind === 'dm') {
      notify(secret ? 'Mensaje privado nuevo' : `💬 ${name}`, {
        body: secret ? '' : body, silent, tag: `dm-${from}`, onClick: () => { onOpenOffice?.(); setChatWith({ id: from, n: Date.now() }); },
      });
    } else {
      notify(`${name} te mencionó`, {
        body: secret ? '' : body, silent, tag: 'mention', onClick: () => { onOpenOffice?.(); setChatWith({ global: true, n: Date.now() }); },
      });
    }
  };
  const ringing = call?.phase === 'incoming' ? call.peer : null;
  useEffect(() => {
    if (!ringing) return;
    const n = notify(`📹 ${personOf(ringing).name} te está llamando`, { body: 'Tocá para ir a AUNARA y atender', tag: 'call', sticky: true });
    return () => n?.close();
  }, [ringing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (callNotice?.type === 'missed') notify(`Llamada perdida de ${personOf(callNotice.peer).name}`, { tag: 'call-missed' });
  }, [callNotice]); // eslint-disable-line react-hooks/exhaustive-deps
  const invitedBy = duel?.phase === 'incoming' ? duel.id : null;
  useEffect(() => {
    if (!invitedBy) return;
    const silent = soundRef.current.alert('mention');
    const n = notify(`${DUELS[duel.game].icon} ${personOf(duel.peer).name} te invita a jugar ${DUELS[duel.game].at}`, { tag: 'duel', silent, onClick: () => onOpenOffice?.() });
    return () => n?.close();
  }, [invitedBy]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!duelNotice) return;
    const t = setTimeout(() => setDuelNotice(null), duelNotice.type === 'missed' ? 60000 : 6000);
    return () => clearTimeout(t);
  }, [duelNotice]);
  const turnOnNotif = async () => {
    document.activeElement?.blur();
    const s = await enableNotifications();
    setNotif(s === 'ask' ? disableNotifications(true) : s); // cerró el cartel del navegador sin elegir
    if (s === 'on') notify('Avisos activados', { body: 'Así te vamos a avisar cuando no estés mirando AUNARA.', tag: 'test', force: true });
  };

  // Los avisos se van solos, menos las llamadas perdidas (quizás no estabas mirando)
  useEffect(() => {
    if (!callNotice || callNotice.type === 'missed') return;
    const t = setTimeout(() => setCallNotice(null), 6000);
    return () => clearTimeout(t);
  }, [callNotice]);
  return { notif, setNotif, turnOnNotif, onChatNotify };
}
