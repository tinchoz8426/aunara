// Luz de la noche. Se arma un "mapa de luz" (un color por pixel) y se multiplica sobre la oficina ya dibujada:
// blanco deja el dibujo como está, un azul oscuro lo pone de noche. La luz va en escalones con trama, como el resto
// del pixel art. Cada ambiente tiene la suya y se prende cuando hay alguien adentro.
import { COLS, DESKS, LEVELS, OBJECTS, ROWS, TILE, WALLS, ZONES, zoneAt } from './map.js';

const DARK = { office: [74, 84, 138], terrace: [82, 98, 160], games: [70, 62, 122] }; // sin ninguna luz
const ROOM = [196, 188, 190], BULB = [58, 54, 34]; // ambiente con la luz prendida, y lo que suma cada foco del techo
const ARCADE_ROOM = [172, 158, 208]; // la sala de juegos queda en penumbra, para que se luzcan los arcades
const WINDOW = [44, 58, 112]; // afuera es de noche
const WARM = [190, 140, 62];
const ALWAYS_ON = new Set(['hall', 'reception']);
const FADE_MS = 450;
const CAP = 7; // alto de la tapa de la pared: lo de abajo es la cara, que recibe la luz del ambiente

// Trama de 4x4 para mezclar dos escalones
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const STEPS = 6;
function stepped(v, x, y) { // 0..1 → escalones parejos, con trama sólo donde se juntan dos
  const s = v * STEPS, base = Math.floor(s), f = s - base;
  return (base + (f < 0.35 ? 0 : f > 0.65 ? 1 : (f - 0.35) / 0.3 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)) / STEPS;
}

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** Rectángulo iluminado: base + luces { x, y, r, color, squash } en píxeles del mundo. */
function lightMap({ x: X, y: Y, w, h }, base, lights, opaque = true) {
  const cv = canvas(w, h), c = cv.getContext('2d'), img = c.createImageData(w, h);
  const sum = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) sum[i * 3 + k] = base[k];
  for (const { x, y, r, color, squash = 0.8 } of lights) {
    const ry = r * squash;
    for (let j = Math.max(0, Math.floor(y - ry - Y)); j < Math.min(h, y + ry - Y); j++) {
      for (let i = Math.max(0, Math.floor(x - r - X)); i < Math.min(w, x + r - X); i++) {
        const d = Math.hypot((i + X + 0.5 - x) / r, (j + Y + 0.5 - y) / ry);
        if (d >= 1) continue;
        const v = stepped((1 - d) ** 1.3, i + X, j + Y);
        for (let k = 0; k < 3; k++) sum[(j * w + i) * 3 + k] += color[k] * v;
      }
    }
  }
  for (let i = 0; i < w * h; i++) {
    for (let k = 0; k < 3; k++) img.data[i * 4 + k] = sum[i * 3 + k];
    img.data[i * 4 + 3] = opaque ? 255 : 255 * Math.min(1, Math.max(sum[i * 3], sum[i * 3 + 1], sum[i * 3 + 2]) / 40);
  }
  c.putImageData(img, 0, 0);
  return cv;
}

// ---------- Cosas que alumbran solas ----------
const at = (o, dx = 0, dy = 0) => ({ x: (o.x + (o.w || 1) / 2) * TILE + dx, y: (o.y + 0.5) * TILE + dy });
const SOURCES = {
  lantern: (o) => [{ ...at(o, 0, 4), r: 62, color: WARM }],
  garland: (o) => Array.from({ length: Math.ceil(o.w / 4) }, (_, i) => ({ x: (o.x + i * 4 + 2) * TILE, y: o.y * TILE + 14, r: 48, color: [120, 88, 42], squash: 0.7 })),
  grill: (o) => [{ ...at(o, 0, 6), r: 46, color: [190, 92, 34] }],
  vending: (o) => [{ ...at(o, 0, 6), r: 30, color: [90, 120, 130] }],
  desk: (o) => [{ ...at(o, 0, o.side === 'north' ? -2 : 2), r: 20, color: [34, 60, 78] }], // pantallas
  tv: (o) => [{ ...at(o, -8, 8), r: 30, color: [50, 90, 130], squash: 1 }],
  sign: (o) => [{ ...at(o, 0, 2), r: 26, color: [90, 110, 80] }],
  gamesSign: (o) => [{ ...at(o, 0, 2), r: 26, color: [110, 80, 130] }],
  neon: (o) => [{ ...at(o, 0, 6), r: 84, color: [190, 70, 150] }],
  arcade: (o) => [{ ...at(o, 0, 12), r: 38, color: { snake: [40, 130, 60], bricks: [140, 90, 40], ships: [50, 90, 160] }[o.game] }, { ...at(o, 0, -6), r: 16, color: [110, 110, 110], squash: 1.1 }],
  consoleTv: (o) => [{ ...at(o, 0, 20), r: 70, color: [50, 100, 160] }],
};
const sources = OBJECTS.flatMap((o) => (SOURCES[o.t]?.(o) ?? []));
const inside = (r, l) => l.x >= r.x && l.x < r.x + r.w && l.y >= r.y && l.y < r.y + r.h;

/** Focos que se ven prendidos: [x, y, ancho, alto, color]. Los usan props.js (apagados) y acá (prendidos). */
const bulbs = OBJECTS.flatMap((o) => {
  if (o.t === 'lantern') return [[o.x * TILE + 6, o.y * TILE - 3, 4, 5, '#fff3c4']];
  if (o.t === 'garland') return garlandBulbs(o).map(([x, y]) => [x, y, 2, 2, '#ffe39a']);
  return [];
});
const firstBulb = bulbs.findIndex((b) => b[2] === 2);
/** Posición de cada foquito de la guirnalda (el cable cuelga entre postes, cada 4 casilleros). */
export function garlandBulbs(o) {
  const list = [];
  for (let i = 4; i < o.w * TILE; i += 10) list.push([o.x * TILE + i, o.y * TILE + garlandDrop(i) + 1]);
  return list;
}
export function garlandDrop(i) { const t = (i % 64) / 64; return Math.round(1 + 4 * t * (1 - t) * 6); }

// ---------- Ambientes de la oficina y la sala de juegos ----------
// Rectángulo que ilumina cada ambiente: su piso, la cara de la pared de arriba y media pared a los costados
const ROOMS = [];
for (const z of ZONES) {
  if (z.id === 'terrace' || ROOMS.some((r) => r.id === z.id)) continue;
  if (z.id === 'games') { const l = LEVELS.find((v) => v.id === 'games'); ROOMS.push({ id: 'games', level: 'games', x: l.x0 * TILE, y: l.y0 * TILE, w: (l.x1 - l.x0 + 1) * TILE, h: (l.y1 - l.y0 + 1) * TILE }); continue; }
  const hall = z.id === 'hall';
  const left = z.x0 === 1 ? 0 : 8, right = z.x1 === COLS - 2 ? 0 : 8;
  const top = (z.y0 - 1) * TILE + (hall ? 0 : CAP), bottom = (z.y1 + 1) * TILE + (hall ? CAP : 0);
  ROOMS.push({ id: z.id, level: 'office', x: z.x0 * TILE - left, y: top, w: (z.x1 - z.x0 + 1) * TILE + left + right, h: bottom - top, zone: z });
}

function ceiling({ zone }) { // focos del techo, en grilla pareja
  const w = zone.x1 - zone.x0 + 1, h = zone.y1 - zone.y0 + 1;
  const nx = Math.max(1, Math.round(w / 6)), ny = Math.max(1, Math.round(h / 6));
  return Array.from({ length: nx * ny }, (_, i) => ({
    x: (zone.x0 + ((i % nx) + 0.5) * (w / nx)) * TILE, y: (zone.y0 + (Math.floor(i / nx) + 0.5) * (h / ny)) * TILE, r: 78, color: BULB, squash: 0.85,
  }));
}

/** Veladores: la lámpara de pie y las de los escritorios decorados. */
function lamps(desks) {
  const list = OBJECTS.filter((o) => o.t === 'lamp').map((o) => ({ ...at(o, 0, 0), r: 58, color: [90, 70, 24] }));
  for (const d of DESKS) {
    const s = desks?.get(d.id);
    for (const [side, dx] of [['left', 8], ['right', d.w * TILE - 8]]) if (s?.[side] === 'lamp') list.push({ x: d.x * TILE + dx, y: d.y * TILE, r: 26, color: [80, 64, 20] });
  }
  return list;
}

const windowTiles = [];
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (WALLS[y][x] === 'window' || WALLS[y][x] === 'entrance') windowTiles.push([x, y]);

export class Lighting {
  constructor() {
    this.power = new Map(); // ambiente -> 0 apagado .. 1 prendido
    this.levels = new Map(); // nivel -> { rect, dark, glow, map, key }
    this.rooms = new Map(); // ambiente -> canvas con la luz prendida
    this.desks = null;
    this.extra = { sources: [], bulbs: [], garland: null }; // lo que suma el ambiente (seasons.js)
  }

  setSeason(extra) { this.extra = extra; this.levels.clear(); this.rooms.clear(); }

  setDesks(desks) { this.desks = desks; this.rooms.clear(); this.levels.forEach((l) => { l.key = null; }); }

  _level({ id, X, Y, W, H }) {
    if (!this.levels.has(id)) {
      const rect = { x: X, y: Y, w: W, h: H };
      const mine = [...sources, ...this.extra.sources].filter((l) => inside(rect, l));
      this.levels.set(id, {
        dark: lightMap(rect, DARK[id], mine), map: canvas(W, H), key: null,
        glow: lightMap(rect, [0, 0, 0], mine.map((l) => ({ ...l, r: l.r * 0.55, color: l.color.map((k) => k * 0.22) })), true),
      });
    }
    return this.levels.get(id);
  }

  _room(r) {
    if (!this.rooms.has(r.id)) {
      const games = r.id === 'games';
      const lights = [...(games ? [] : ceiling(r)), ...lamps(this.desks), ...[...sources, ...this.extra.sources].map((l) => ({ ...l, color: l.color.map((k) => k * 0.4) }))].filter((l) => inside(r, l));
      this.rooms.set(r.id, lightMap(r, games ? ARCADE_ROOM : ROOM, lights));
    }
    return this.rooms.get(r.id);
  }

  /** Prende y apaga de a poco según dónde hay gente. people: [{ x, y }] */
  update(dt, people) {
    const busy = new Set(ALWAYS_ON);
    for (const p of people) busy.add(zoneAt(p.x, p.y)?.id ?? 'hall');
    for (const { id } of ROOMS) {
      const goal = busy.has(id) ? 1 : 0, now = this.power.get(id) ?? goal;
      this.power.set(id, goal > now ? Math.min(1, now + dt / FADE_MS) : Math.max(0, now - dt / (FADE_MS * 3)));
    }
  }

  /** Pinta la noche sobre c. sky: { dark, golden } (src/daylight.js) · level: nivel que se está viendo · people: { rx, ry } */
  draw(c, { dark, golden }, level, people) {
    const { id, X, Y, W, H } = level;
    c.save();
    c.globalCompositeOperation = 'multiply';
    if (golden > 0.01 && id !== 'games') { // sol bajo: todo anaranjado; adentro, menos
      c.globalAlpha = golden * (id === 'terrace' ? 0.85 : 0.35);
      c.fillStyle = '#ffc08a';
      c.fillRect(X, Y, W, H);
    }
    if (dark > 0.01) {
      const l = this._level(level);
      const rooms = ROOMS.filter((r) => r.level === id);
      const key = rooms.map((r) => this.power.get(r.id).toFixed(2)).join();
      if (key !== l.key) {
        l.key = key;
        const m = l.map.getContext('2d');
        m.globalAlpha = 1;
        m.drawImage(l.dark, 0, 0);
        for (const r of rooms) {
          const p = this.power.get(r.id);
          if (!p) continue;
          m.globalAlpha = p;
          m.drawImage(this._room(r), r.x - X, r.y - Y);
        }
        if (id === 'office') { // por los ventanales se ve la noche
          m.globalAlpha = 1;
          m.fillStyle = `rgb(${WINDOW})`;
          for (const [x, y] of windowTiles) m.fillRect(x * TILE - X, y * TILE - Y, TILE, TILE);
        }
      }
      c.globalAlpha = dark;
      c.drawImage(l.map, X, Y);
      c.globalCompositeOperation = 'screen'; // resplandor alrededor de lo que alumbra
      c.drawImage(l.glow, X, Y);
      c.globalCompositeOperation = 'source-over';
      const { garland } = this.extra, strung = garland ? bulbs.map((b, i) => (b[2] === 2 ? [...b.slice(0, 4), garland[(i - firstBulb) % garland.length]] : b)) : bulbs;
      for (const [x, y, w, h, color] of [...(id === 'terrace' ? strung : []), ...this.extra.bulbs]) {
        // el foco queda atrás de quien está parado delante
        if (people.some((p) => p.ry + TILE > y + 12 && x < p.rx + TILE && x + w > p.rx && y + h > p.ry - 12 && y < p.ry + TILE)) continue;
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
      }
    }
    c.restore();
  }
}
