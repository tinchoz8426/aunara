// Clima real de la ciudad que elige cada uno (se recuerda en este navegador; de fábrica, Buenos Aires).
// Datos de Open-Meteo (open-meteo.com): no pide clave y sólo recibe las coordenadas aproximadas de la ciudad, nunca
// la ubicación de la persona. Gratis para uso no comercial; para otro uso, ver sus planes o cambiar API y GEO.
// Para probar sin esperar: agregar ?clima=llovizna, lluvia, tormenta, nieve o sol a la dirección.
const API = 'https://api.open-meteo.com/v1/forecast', GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const CITY_KEY = 'aunara.city', ON_KEY = 'aunara.weather', LAST_KEY = 'aunara.weatherLast';
export const REFRESH_MS = 15 * 60000; // el servicio actualiza cada 15 minutos
const STALE_MS = 90 * 60000; // sin conexión, hasta cuándo vale lo último que se supo

const HOME = { name: 'Buenos Aires', lat: -34.6, lon: -58.4 };
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

export const weatherOn = () => localStorage.getItem(ON_KEY) !== '0';
export const saveWeatherOn = (on) => localStorage.setItem(ON_KEY, on ? '1' : '0');
export function loadCity() {
  const c = read(CITY_KEY);
  return typeof c?.name === 'string' && Number.isFinite(c.lat) && Number.isFinite(c.lon) ? c : HOME;
}
export const saveCity = (city) => localStorage.setItem(CITY_KEY, JSON.stringify(city));

// Código WMO -> qué es. kind: lo que cae · level: con cuánta fuerza, de 0 a 1 · storm: con rayos
function describe(code) {
  const is = (...list) => list.includes(code);
  if (is(95, 96, 99)) return { label: 'Tormenta', icon: '⛈️', kind: 'rain', level: 1, storm: true };
  if (is(65, 67, 82)) return { label: 'Lluvia fuerte', icon: '🌧️', kind: 'rain', level: 1 };
  if (is(63, 66, 81)) return { label: 'Lluvia', icon: '🌧️', kind: 'rain', level: 0.65 };
  if (is(61, 80)) return { label: 'Lluvia suave', icon: '🌧️', kind: 'rain', level: 0.45 };
  if (code >= 51 && code <= 57) return { label: 'Llovizna', icon: '🌦️', kind: 'rain', level: 0.25 };
  if ((code >= 71 && code <= 77) || is(85, 86)) return { label: 'Nieve', icon: '🌨️', kind: 'snow', level: 0.6 };
  if (is(45, 48)) return { label: 'Niebla', icon: '🌫️', kind: null, level: 0 };
  if (is(3)) return { label: 'Nublado', icon: '☁️', kind: null, level: 0 };
  if (is(1, 2)) return { label: 'Algo nublado', icon: '⛅', kind: null, level: 0 };
  return { label: 'Despejado', icon: '🌡️', kind: null, level: 0 };
}

const TEST = { llovizna: 53, lluvia: 63, tormenta: 95, nieve: 73, sol: 0 };
const forced = () => TEST[/[?&]clima=(\w+)/.exec(location.search)?.[1]];

/** { label, icon, kind: 'rain' | 'snow' | null, level, temp } o null si no se pudo saber. */
export async function fetchWeather(city) {
  if (forced() !== undefined) return { ...describe(forced()), temp: 18 };
  const key = `${city.lat},${city.lon}`, last = read(LAST_KEY), age = last?.key === key ? Date.now() - last.at : Infinity;
  if (age >= 0 && age < REFRESH_MS - 5000) return { ...describe(last.code), temp: last.temp };
  try {
    const q = new URLSearchParams({ latitude: city.lat.toFixed(1), longitude: city.lon.toFixed(1), current: 'temperature_2m,weather_code' });
    const r = await fetch(`${API}?${q}`, { signal: AbortSignal.timeout(15000), referrerPolicy: 'no-referrer' });
    const now = r.ok && (await r.json()).current;
    if (!Number.isFinite(now?.weather_code) || !Number.isFinite(now.temperature_2m)) throw new Error(`respuesta ${r.status}`);
    const next = { key, at: Date.now(), code: now.weather_code, temp: Math.round(now.temperature_2m) };
    localStorage.setItem(LAST_KEY, JSON.stringify(next));
    return { ...describe(next.code), temp: next.temp };
  } catch (err) {
    console.warn('No se pudo saber el clima:', err.message);
    return age >= 0 && age < STALE_MS ? { ...describe(last.code), temp: last.temp } : null;
  }
}

/** Ciudades que se llaman así: [{ name, detail, lat, lon }]. Tira un error si no se pudo buscar. */
export async function findCities(name) {
  const q = new URLSearchParams({ name, count: 10, language: 'es' });
  const r = await fetch(`${GEO}?${q}`, { signal: AbortSignal.timeout(15000), referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error(`respuesta ${r.status}`);
  return ((await r.json()) // sólo lugares poblados: sin aeropuertos ni cerros
    .results ?? []).filter((c) => /^PPL/.test(c.feature_code)).slice(0, 5).map((c) => ({
    name: c.name, detail: [c.admin1, c.country].filter(Boolean).join(', '), lat: Number(c.latitude.toFixed(1)), lon: Number(c.longitude.toFixed(1)),
  }));
}
