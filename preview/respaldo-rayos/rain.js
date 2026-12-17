// El clima dentro del mapa: lluvia sobre la terraza, charcos, gotas en las ventanas y el cielo más gris.
// weather: { kind: 'rain' | 'snow' | null, level: 0..1 } (src/weather.js). La nieve que cae es la de seasons.js.
import { px } from './furniture.js';
import { COLS, ROWS, TILE, WALLS } from './map.js';

const hash = (a, b = 0) => { let h = Math.imul(a + 31, 374761393) ^ Math.imul(b + 17, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };

// ---------- Ventanas que dan afuera ----------
const panes = []; // [x, y, ancho, alto] de cada vidrio (drawPane, en tiles.js)
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
  if (WALLS[y][x] !== 'window') continue;
  const X = x * TILE, Y = y * TILE;
  if (x === 0 || x === COLS - 1) panes.push([X + 5, Y, 6, 16]);
  else panes.push([X + (x % 2 ? 0 : 2), Y + (y === 0 ? 2 : 5), x % 2 ? 16 : 14, y === 0 ? 4 : 6]);
}

function drawPanes(c, { kind, level }, now) {
  const s = now / 1000;
  panes.forEach(([x, y, w, h], i) => {
    px(c, x, y, w, h, kind === 'snow' ? 'rgba(214,228,242,0.45)' : 'rgba(52,74,112,0.5)');
    const n = Math.max(1, Math.round((w * h * (0.35 + level * 0.65)) / 22));
    for (let k = 0; k < n; k++) {
      const v = hash(i, k), len = kind === 'snow' ? 1 : 2, speed = kind === 'snow' ? 3 : 5 + (v % 9);
      const trip = s * speed + (v >>> 8) % 100, lap = Math.floor(trip / h);
      const dx = hash(v, lap % 997) % w, dy = Math.floor(trip % h), tall = Math.min(len, h - dy);
      px(c, x + dx, y + dy, 1, tall, kind === 'snow' ? '#ffffff' : '#d5ecfa');
    }
  });
}

// ---------- Charcos, en la madera de la terraza ----------
const PUDDLES = [[6.5, 34.2, 17], [13.8, 33.6, 12], [20, 43.2, 15], [17.2, 36.6, 13], [28.5, 34.4, 16], [33.4, 33, 9], [20.8, 30.6, 10], [4.6, 31.4, 12]]
  .map(([x, y, r]) => ({ x: Math.round(x * TILE), y: Math.round(y * TILE), r }));
function drawPuddles(c, level, now) {
  for (const [i, p] of PUDDLES.entries()) {
    const w = Math.round(p.r * (0.6 + level * 0.4)), h = Math.max(2, Math.round(w * 0.36));
    for (let j = -h; j <= h; j++) {
      const wob = (hash(i, j + 50) % 3) - 1, half = Math.round(w * Math.sqrt(1 - (j / (h + 0.5)) ** 2)) + wob;
      if (half > 0) px(c, p.x - half, p.y + j, half * 2, 1, j === -h ? 'rgba(60,50,80,0.35)' : 'rgba(92,140,192,0.62)');
    }
    px(c, p.x - Math.round(w * 0.5), p.y - Math.round(h * 0.4), Math.round(w * 0.5), 1, 'rgba(226,242,252,0.6)');
    const t = (now / 900 + (hash(i) % 100) / 100) % 1, lap = Math.floor(now / 900 + (hash(i) % 100) / 100); // anillo de una gota
    const rx = 1 + Math.floor(t * 5), cx = p.x + (hash(i, lap % 997) % Math.max(1, w)) - (w >> 1);
    const ring = `rgba(226,242,252,${(0.7 * (1 - t)).toFixed(2)})`;
    px(c, cx - rx, p.y, 1, 1, ring); px(c, cx + rx, p.y, 1, 1, ring); px(c, cx - rx + 1, p.y - 1, rx * 2 - 1, 1, ring); px(c, cx - rx + 1, p.y + 1, rx * 2 - 1, 1, ring);
  }
}

/** Debajo de la gente: ventanas mojadas y charcos. level: el nivel que se está viendo */
export function drawWeatherGround(c, weather, level, now) {
  if (!weather?.kind) return;
  if (level.id === 'office') drawPanes(c, weather, now);
  if (level.id === 'terrace' && weather.kind === 'rain' && weather.level > 0.3) drawPuddles(c, weather.level, now);
}

const FALL_MS = 260, SPLASH_MS = 170;
/** Encima de todo: las gotas que caen en la terraza, y menos luz del cielo. */
export function drawWeatherAir(c, weather, level, now) {
  if (weather?.kind !== 'rain' || level.id === 'games') return;
  const { X, Y, W, H } = level, terrace = level.id === 'terrace';
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.globalAlpha = (terrace ? 1 : 0.35) * (0.45 + weather.level * 0.55);
  c.fillStyle = '#a9b8d2';
  c.fillRect(X, Y, W, H);
  c.restore();
  if (!terrace) return;
  const n = Math.round(90 + weather.level * 560);
  for (let i = 0; i < n; i++) {
    const cycle = 520 + (hash(i, 9) % 420), at = now + (hash(i, 4) % cycle), lap = Math.floor(at / cycle) % 9973, t = at % cycle;
    const v = hash(i, lap), x = X + (v % W), y = Y + 6 + ((v >>> 11) % (H - 8)); // dónde va a caer
    if (t < FALL_MS) {
      const up = Math.round((1 - t / FALL_MS) * 64), top = y - up; // cae con un poco de viento
      if (top - 8 < Y) continue;
      const dx = Math.round(up * 0.18);
      px(c, x + dx, top - 3, 1, 4, 'rgba(228,242,254,0.9)');
      px(c, x + dx + 1, top - 8, 1, 5, 'rgba(222,238,252,0.5)');
    } else if (t < FALL_MS + SPLASH_MS) {
      const open = t > FALL_MS + SPLASH_MS / 2;
      if (open) { px(c, x - 2, y - 1, 1, 1, 'rgba(226,242,252,0.6)'); px(c, x + 2, y - 1, 1, 1, 'rgba(226,242,252,0.6)'); } else px(c, x - 1, y, 3, 1, 'rgba(226,242,252,0.75)');
    }
  }
}
