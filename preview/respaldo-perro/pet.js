// La mascota: un gato que pasea, se sienta, se lava y duerme en los sillones.
// No se guarda en la base: su rutina sale de la hora, así que todos lo ven haciendo lo mismo en el mismo lugar.
// Cuando alguien lo acaricia se queda quieto, y después se apura hasta ponerse al día con su rutina.
import { OBJECTS, isWalkable, levelAt, portalAt, roomAt, seatAt, TILE } from './map.js';
import { drawCat, drawHeart } from './petSprites.js';

export const PET_NAME = 'Michi';

const STEP_MS = 250; // por casillero, caminando
const SLOT_MS = 110e3; // cada cuánto se va a otro lugar
const LOOK_MS = 7e3; // parada a mitad de camino
const HOLD_MS = 3200; // cuánto se queda quieto con una caricia
const MAX_LAG = 60e3; // lo más que se puede atrasar

// Dónde descansa. En los asientos duerme; en el piso se sienta y al rato se enrosca
const BEDS = [
  [8, 20], [9, 20], [10, 20], // sillón de la recepción
  [4, 8], [7, 8], // Gerencia
  [40, 41], [47, 41], [42, 42], // sala de juegos
  [26, 38], [29, 40], [6, 37], [10, 41], // terraza: puffs y reposeras
  [39, 17], [24, 6], [16, 20], [30, 20], [46, 2], // pisos: heladera, escritorios, sala de reuniones
];
// Por dónde pasa a mirar antes de acostarse
const STOPS = [[6, 21], [20, 6], [24, 20], [47, 17], [55, 16], [30, 12], [14, 12], [50, 12], [46, 10], [17, 33], [54, 33], [14, 34]];

const LIFT = { sofa: 6, armchair: 6, none: 4 }; // alto del almohadón
const AVOID = new Set(OBJECTS.filter((o) => o.t === 'plant' || o.t === 'lantern' || o.t === 'mat').map((o) => `${o.x},${o.y}`));

const DELTAS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const hash = (n) => { let h = Math.imul(n ^ 0x5bd1e995, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return (h ^ (h >>> 13)) >>> 0; };
const bedOf = (n) => BEDS[hash(n * 2) % BEDS.length];
const stopOf = (n) => STOPS[hash(n * 2 + 1) % STOPS.length];

/** Camino más corto entre dos casilleros, escaleras incluidas. No entra a las salas que se pueden cerrar. */
export function findPath([ax, ay], [bx, by]) {
  const from = new Map([[`${ax},${ay}`, null]]);
  const queue = [[ax, ay]];
  for (const [x, y] of queue) {
    if (x === bx && y === by) {
      const path = [];
      for (let p = [x, y]; p; p = from.get(`${p[0]},${p[1]}`)) path.unshift(p);
      return path;
    }
    const portal = portalAt(x, y);
    for (const [nx, ny] of portal ? [[portal.x, portal.y]] : DELTAS.map(([dx, dy]) => [x + dx, y + dy])) {
      const k = `${nx},${ny}`, end = nx === bx && ny === by;
      if (from.has(k) || !isWalkable(nx, ny) || roomAt(nx, ny) || (!end && (seatAt(nx, ny) || AVOID.has(k)))) continue;
      from.set(k, [x, y]);
      queue.push([nx, ny]);
    }
  }
  return null;
}

const plans = new Map();
/** Rutina del turno n: de la cama anterior a mirar algo, y de ahí a la cama nueva. */
export function planOf(n) {
  if (!plans.has(n)) {
    const bed = bedOf(n), stop = stopOf(n), before = bedOf(n - 1);
    const stay = bed === before; // le gustó: sigue durmiendo
    const out = stay ? null : findPath(before, stop), back = stay ? null : findPath(stop, bed);
    plans.set(n, { bed, stop, out, back });
    if (plans.size > 4) plans.delete(plans.keys().next().value);
  }
  return plans.get(n);
}

const spot = ([x, y], more) => ({ x, y, rx: x * TILE, ry: y * TILE, dir: 'down', walk: false, up: seatAt(x, y) ? 1 : 0, ...more });

function walking(path, ms) {
  const k = ms / STEP_MS, i = Math.floor(k), f = k - i;
  const a = path[i], b = path[i + 1];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  if (Math.abs(dx) + Math.abs(dy) > 1) return spot(a, { walk: true, dir: path[i - 1] && path[i - 1][0] > a[0] ? 'left' : 'right' }); // escalera
  const near = f < 0.5 ? a : b;
  const ua = seatAt(...a) ? 1 : 0, ub = seatAt(...b) ? 1 : 0;
  return {
    x: near[0], y: near[1], rx: (a[0] + dx * f) * TILE, ry: (a[1] + dy * f) * TILE, walk: true,
    dir: dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up',
    up: ua + (ub - ua) * f, hop: ua || ub ? Math.sin(f * Math.PI) * 5 : 0, // salta al sillón
  };
}

/** Dónde está y qué hace el gato en el momento t (ms). */
export function petAt(t) {
  const n = Math.floor(t / SLOT_MS), { bed, stop, out, back } = planOf(n);
  let ms = t - n * SLOT_MS;
  if (out && back) {
    const a = (out.length - 1) * STEP_MS, b = (back.length - 1) * STEP_MS;
    if (ms < a) return walking(out, ms);
    ms -= a;
    if (ms < LOOK_MS) return spot(stop, { pose: 'sit' });
    ms -= LOOK_MS;
    if (ms < b) return walking(back, ms);
    ms -= b;
  } else ms += 60e3;
  if (t - n * SLOT_MS > SLOT_MS - 1500) return spot(bed, { pose: 'sit' }); // se despierta
  const awake = seatAt(...bed) ? 9e3 : 30e3;
  if (ms > awake) return spot(bed, { pose: 'sleep' });
  return spot(bed, { pose: ms % 14e3 > 4e3 && ms % 14e3 < 8e3 ? 'wash' : 'sit' });
}

export class Pet {
  constructor() {
    this.lag = 0; // ms que va atrasado respecto de su rutina
    this.held = 0; // hasta cuándo lo están acariciando
    this.last = 0;
    this.hearts = [];
    this.lap = false; // hay alguien sentado en su lugar: se le acomoda en la falda
    this.state = petAt(Date.now());
  }

  get time() { return Date.now() - this.lag; }
  get petted() { return this.last < this.held; }
  get level() { return levelAt(this.state.x, this.state.y).id; }

  update(now) {
    const dt = this.last ? now - this.last : 0;
    if (now < this.held && this.lag < MAX_LAG) this.lag += dt;
    else this.lag = this.lag > 0 ? Math.max(0, this.lag - dt) : Math.min(0, this.lag + dt);
    this.last = now;
    this.state = petAt(this.time);
    this.hearts = this.hearts.filter((h) => now < h + 1500);
  }

  /** Una caricia. t: en qué momento de su rutina lo ve quien lo acaricia, para que todos lo vean en el mismo lugar. */
  stroke(now, t) {
    if (Number.isFinite(t) && Math.abs(Date.now() - t) <= MAX_LAG) this.lag = Date.now() - t;
    this.held = now + HOLD_MS;
    this.hearts = [0, 700, 1400, 2100].map((ms) => now + ms);
    this.state = petAt(this.time);
  }

  /** ¿Está al lado (o encima) de p? */
  near(p) {
    const { x, y } = this.state;
    return Math.abs(x - p.x) <= 1 && Math.abs(y - p.y) <= 1 && levelAt(p.x, p.y).id === this.level;
  }

  /** ¿(X, Y) del mundo cae sobre el gato? */
  hit(X, Y) {
    const { rx, ry } = this.state;
    return X >= rx - 2 && X <= rx + 18 && Y >= ry - 4 && Y <= ry + 17;
  }

  _lift() {
    const s = this.state, back = seatAt(s.x, s.y)?.back;
    if (this.lap && !s.walk) return -2;
    return Math.round((s.up ?? 0) * (LIFT[back] ?? 5) + (s.hop ?? 0));
  }

  draw(c, now) {
    const s = this.state, sleeping = s.pose === 'sleep', t = this.time;
    const pose = this.petted && !sleeping ? 'sit' : s.walk ? 'walk' : s.pose;
    const slow = Math.floor(t / (pose === 'sleep' ? 1100 : pose === 'wash' ? 260 : 800));
    drawCat(c, Math.round(s.rx) + 8, Math.round(s.ry) + 14, {
      pose, dir: s.dir, step: Math.floor(t / 110) % 4, tail: slow % 2, lift: this._lift(),
      shut: this.petted || t % 4200 < 160,
    });
  }

  /** Corazones de la caricia: van por encima de la luz de la noche. */
  drawHearts(c, now) {
    const { rx, ry } = this.state, top = ry - 5 - this._lift();
    this.hearts.forEach((start, i) => {
      const k = (now - start) / 1500;
      if (k > 0 && k < 1) drawHeart(c, Math.round(rx + 6 + [-5, 4, -2, 6][i % 4] + Math.sin(k * 6 + i) * 1.5), Math.round(top - k * 13));
    });
  }
}
