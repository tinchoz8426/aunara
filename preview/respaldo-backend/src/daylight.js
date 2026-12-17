// Hora del día: a qué altura está el sol de verdad, según la fecha y el lugar. Todos ven el mismo cielo.
// Para otra ciudad, cambiar LAT y LON. Para probar una hora sin esperar: agregar ?hora=22:30 a la dirección.
const LAT = -34.6, LON = -58.4; // Buenos Aires
const UTC_OFFSET = -3; // sólo para ?hora=

const RAD = Math.PI / 180;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function clock() {
  const m = /[?&]hora=(\d{1,2})(?::(\d{2}))?(?:&|$)/.exec(location.search);
  if (!m) return new Date();
  const d = new Date(Date.now() + UTC_OFFSET * 3600e3); // qué día es allá
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Number(m[1]) - UTC_OFFSET, Number(m[2] ?? 0)));
}

/** Altura del sol sobre el horizonte, en grados (negativa: ya se puso). */
export function sunHeight(date = clock()) {
  const n = date.getTime() / 86400e3 - 10957.5; // días desde el 1/1/2000
  const g = (357.528 + 0.9856003 * n) * RAD;
  const lon = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = 23.439 * RAD;
  const dec = Math.asin(Math.sin(tilt) * Math.sin(lon));
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon));
  const hour = (280.46062 + 360.98564737 * n + LON) * RAD - ra;
  return Math.asin(Math.sin(LAT * RAD) * Math.sin(dec) + Math.cos(LAT * RAD) * Math.cos(dec) * Math.cos(hour)) / RAD;
}

/** { dark: 0 de día .. 1 de noche cerrada, golden: 0..1 luz naranja del amanecer y el atardecer } */
export function sky(date) {
  const h = sunHeight(date);
  return { dark: 1 - smooth(-9, 5, h), golden: smooth(-7, 0, h) * (1 - smooth(4, 15, h)) };
}
export const isNight = () => sky().dark > 0.5;
