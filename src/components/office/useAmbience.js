// Lo que se escucha y el clima: el ambiente de cada sector, la lluvia, los truenos y la radio de la cafetería
import { useEffect, useRef, useState } from 'react';
import { isNight } from '../../daylight.js';
import { STATIONS, cleanStation } from '../../radio.js';
import { loadParts, playAction, playAlert, playAmbient, playThunder, soundsOn } from '../../sounds.js';
import { every } from '../../ticker.js';
import { useWeather } from '../WeatherButton.jsx';

// Completa soundRef ({ action, alert }, para que suene algo desde cualquier lado) y radioRef.told
export function useAmbience({ active, here, call, radio, gameRef, soundRef, radioRef, focusRef, personOf }) {
  const [sound, setSound] = useState(soundsOn); // sonidos prendidos
  const [soundParts, setSoundParts] = useState(loadParts); // cuáles: { ambient, actions, alerts }
  const [radioOpen, setRadioOpen] = useState(false);
  const [radioNote, setRadioNote] = useState(null); // "Leo puso Lo-fi"
  // Cada sector con su ambiente (src/sounds.js). Durante una llamada, silencio
  const [night, setNight] = useState(isNight);
  useEffect(() => every(30000, () => setNight(isNight())), []);
  const weather = useWeather(); // el de tu ciudad
  const fallKind = weather.now?.kind ?? null, fallLevel = weather.now?.level ?? 0;
  useEffect(() => { gameRef.current?.setWeather(fallKind ? { kind: fallKind, level: fallLevel } : null); }, [fallKind, fallLevel]);
  const raining = fallKind === 'rain' && (fallLevel > 0.8 ? 'downpour' : fallLevel > 0.3 ? 'rain' : 'drizzle');
  // Tormenta: cada tanto un rayo y, un momento después, el trueno (más tarde y más apagado cuanto más lejos)
  const storm = Boolean(weather.now?.storm);
  const thunderRef = useRef(null);
  thunderRef.current = (far) => { if (sound && soundParts.ambient && !call) playThunder({ far, inside: here !== 'terrace' }); };
  useEffect(() => {
    if (!storm) return;
    const timers = new Set();
    const later = (seconds, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, seconds * 1000); timers.add(t); };
    const bolt = (far) => {
      gameRef.current?.lightning(far);
      later(0.35 + far * 3, () => thunderRef.current(far));
    };
    const strike = () => {
      const far = Math.random();
      bolt(far);
      // A veces cae otro enseguida, cerca del primero. Más de un segundo después, para no sumar destellos.
      if (Math.random() < 0.4) later(1 + Math.random() * 0.6, () => bolt(Math.min(1, Math.max(0, far + (Math.random() - 0.5) * 0.4))));
      later(18 + Math.random() * 32, strike);
    };
    later(4 + Math.random() * 5, strike);
    return () => timers.forEach(clearTimeout);
  }, [storm]);
  const station = cleanStation(radio?.s);
  const place = here === 'terrace' ? raining || (night ? 'terraceNight' : here)
    : here === 'kitchen' ? `kitchen:${station}`
    : raining && here !== 'games' ? 'rainInside' : here; // la cafetería y los juegos siguen con lo suyo
  const ambient = sound && soundParts.ambient && !call ? place : null;
  useEffect(() => { playAmbient(ambient); }, [ambient]);
  useEffect(() => { gameRef.current?.setRadio(station !== 'off'); }, [station]);
  useEffect(() => { if (here !== 'kitchen') setRadioOpen(false); }, [here]);
  radioRef.current = {
    ...radioRef.current,
    told: (r) => { // otro cambió la estación mientras estoy en la cafetería
      setRadioNote(`🎵 ${personOf(r.by).name} puso ${STATIONS[r.s].name}`);
      clearTimeout(radioRef.current.noteTimer);
      radioRef.current.noteTimer = setTimeout(() => setRadioNote(null), 4500);
    },
  };
  useEffect(() => () => playAmbient(null), []);
  soundRef.current = {
    action: (name, options) => { if (sound && soundParts.actions && active && !call && !document.hidden) playAction(name, options); },
    alert: (kind) => !focusRef.current && sound && soundParts.alerts && playAlert(kind, call ? 0.5 : 1), // en una llamada, más bajito
  };
  return { sound, setSound, soundParts, setSoundParts, weather, station, radioOpen, setRadioOpen, radioNote, setRadioNote };
}
