// Hora actual de la computadora de cada uno (HH:MM).
import { useEffect, useState } from 'react';

const hhmm = () => new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export default function Clock() {
  const [time, setTime] = useState(hhmm);
  useEffect(() => {
    const t = setInterval(() => setTime(hhmm()), 1000); // sólo se vuelve a dibujar cuando cambia el minuto
    return () => clearInterval(t);
  }, []);
  return <time className="clock" title="Hora actual">{time}</time>;
}
