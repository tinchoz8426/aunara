// Clima de tu ciudad, abajo a la derecha: muestra cómo está y deja elegir la ciudad (src/weather.js).
import { useEffect, useRef, useState } from 'react';
import { REFRESH_MS, fetchWeather, findCities, loadCity, saveCity, saveWeatherOn, weatherOn } from '../weather.js';
import { every } from '../ticker.js';

/** El clima de tu ciudad, siempre al día. */
export function useWeather() {
  const [city, setCity] = useState(loadCity);
  const [on, setOn] = useState(weatherOn);
  const [now, setNow] = useState(undefined); // undefined: averiguando · null: no se pudo
  useEffect(() => {
    if (!on) { setNow(undefined); return; }
    let off = false;
    const load = () => fetchWeather(city).then((w) => { if (!off) setNow(w); });
    setNow(undefined);
    load();
    const stop = every(REFRESH_MS, load);
    return () => { off = true; stop(); };
  }, [city, on]);
  return {
    city, on, now: on ? now : undefined,
    setCity: (c) => { saveCity(c); setCity(c); },
    setOn: (v) => { saveWeatherOn(v); setOn(v); },
  };
}

export default function WeatherButton({ weather }) {
  const { city, on, now, setCity, setOn } = weather;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [found, setFound] = useState(null); // ciudades encontradas
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const box = useRef(null);

  useEffect(() => { // tocar afuera o Esc lo cierran
    if (!open) return;
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); document.activeElement?.blur(); } };
    window.addEventListener('pointerdown', out, true);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointerdown', out, true); window.removeEventListener('keydown', esc); };
  }, [open]);

  const search = async (e) => {
    e.preventDefault();
    if (busy || text.trim().length < 2) return;
    setBusy(true);
    setError('');
    setFound(null);
    try {
      const list = await findCities(text.trim());
      setFound(list);
      if (!list.length) setError('No encontramos esa ciudad.');
    } catch { setError('No se pudo buscar. Probá de nuevo en un rato.'); }
    setBusy(false);
  };
  const choose = ({ name, lat, lon }) => { setCity({ name, lat, lon }); setFound(null); setText(''); document.activeElement?.blur(); };

  const state = !on ? 'Apagado' : now === undefined ? 'Un momento...' : now ? `${now.label}, ${now.temp}°` : 'No se pudo saber el clima';
  return (
    <div className="sound weather" ref={box}>
      {open && (
        <div className="sound-pop">
          <div className="pixel-box" role="dialog" aria-label="Clima">
            <b>{city.name}</b>
            <p className="muted">{state}</p>
            <form onSubmit={search} className="weather-search">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={60} placeholder="Otra ciudad" aria-label="Buscar otra ciudad" />
              <button className="btn small" disabled={busy || text.trim().length < 2}>{busy ? '...' : 'Buscar'}</button>
            </form>
            {found?.length > 0 && (
              <ul className="roster sectors">
                {found.map((c) => (
                  <li key={`${c.lat},${c.lon},${c.detail}`}><button onClick={() => choose(c)}><span className="name">{c.name}<small className="muted">{c.detail}</small></span></button></li>
                ))}
              </ul>
            )}
            {error && <p className="error" role="alert">{error}</p>}
            <label className="sound-part">
              <input type="checkbox" checked={on} onChange={(e) => { setOn(e.target.checked); e.target.blur(); }} />
              Ver el clima en la oficina
            </label>
            <p className="muted">Sólo lo ves vos. Datos de <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>.</p>
          </div>
        </div>
      )}
      <button className="btn weather-toggle" aria-expanded={open} title={`Clima en ${city.name}: ${state}`} onClick={(e) => { e.currentTarget.blur(); setOpen((o) => !o); }}>
        {now?.icon ?? '🌡️'}{now && <span>{now.temp}°</span>}
      </button>
    </div>
  );
}
