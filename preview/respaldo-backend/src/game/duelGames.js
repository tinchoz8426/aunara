// Juegos de a dos de la sala de juegos: reglas y dibujo, sin React ni conexión. Pantalla de 240x160, 60 ticks por segundo.
//
// Cada juego corre en las dos computadoras. side: 0 = quien invitó (rojo) · 1 = quien aceptó.
//   tick() · draw(c) · pointer(type, x, y, touch) · key(nombre, apretada) · again()
//   send(data, fast): para el otro (fast: se puede perder) · receive(data): lo que mandó el otro
//   sync(): el estado completo; se repite cada tanto por si se perdió un mensaje
//   round, score: [a, b], over, winner: 0 | 1 | null (empate), turn: 0 | 1 | null (los dos a la vez), note: texto o null
export const W = 240, H = 160;

export const DUELS = {
  pool: { name: 'Pool', icon: '🎱', at: 'al pool', create: (o) => new Pool(o), spots: [[39, 34, 'right'], [45, 34, 'left']],
    help: 'Apuntá con el mouse, apretá y tirá para atrás para darle fuerza, y soltá.', touch: 'Deslizá el dedo para atrás, como una gomera, y soltá.' },
  foosball: { name: 'Metegol', icon: '⚽', at: 'al metegol', create: (o) => new Foosball(o), spots: [[50, 35, 'up'], [51, 32, 'down']], colors: ['#f0626a', '#5b8fd8'],
    help: 'Mové tus jugadores con el mouse o las flechas. Clic o Espacio patea. Gana quien llega a 5.', touch: 'Deslizá el dedo para mover tus jugadores y tocá para patear. Gana quien llega a 5.' },
  four: { name: '4 en línea', icon: '🔴', at: 'al 4 en línea', create: (o) => new Four(o), spots: [[56, 42, 'right'], [59, 41, 'left']], colors: ['#f0626a', '#ffd166'],
    help: 'Elegí una columna para soltar tu ficha. Gana quien junta cuatro, en cualquier dirección.', touch: 'Tocá una columna para soltar tu ficha. Gana quien junta cuatro, en cualquier dirección.' },
};

const INK = '#1b1a2b', WHITE = '#f6f3ea';
const RED = { d: '#a5304a', m: '#f0626a', l: '#ffb0a0' }, YELLOW = { d: '#c98f2c', m: '#ffd166', l: '#fff0b8' }, BLUE = { d: '#2c4f96', m: '#5b8fd8', l: '#a9d0f5' };
const box = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const r3 = (v) => Math.round(v * 1000) / 1000;
/** Círculo de r píxeles hecho de filas. */
function disc(c, x, y, r, col) {
  c.fillStyle = col;
  for (let j = -Math.ceil(r); j < r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j + 0.5) ** 2))); if (w) c.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); }
}
function wood(c, x, y, w, h) {
  box(c, x, y, w, h, '#3d2433'); box(c, x + 1, y + 1, w - 2, h - 2, '#b67e4f'); box(c, x + 1, y + 1, w - 2, 1, '#e0b27a'); box(c, x + 1, y + h - 2, w - 2, 1, '#6d4038');
}

class Duel {
  constructor({ side, send, sound }) {
    this.side = side;
    this.send = send ?? (() => {});
    this.sound = sound ?? (() => {});
    this.round = 0;
    this.score = [0, 0];
    this.over = false;
    this.winner = null;
    this.turn = 0;
    this.note = null;
  }

  get mine() { return !this.over && (this.turn === null || this.turn === this.side); }

  finish(winner) {
    this.over = true;
    this.winner = winner;
    if (winner !== null) this.score[winner]++;
    this.sound(winner === this.side ? 'win' : winner === null ? 'draw' : 'lose');
  }

  pointer() {}
  key() {}
}

// ---------- 4 en línea ----------
const COLS = 7, ROWS = 6, CELL = 20, BX = 50, BY = 30;
class Four extends Duel {
  constructor(o) {
    super(o);
    this.hover = 3;
    this.moves = []; // columnas jugadas, en orden
    this._replay();
  }

  _replay() {
    const before = this.moves.length;
    this.grid = Array.from({ length: COLS }, () => []); // grid[col] = fichas de abajo hacia arriba
    const first = this.round % 2;
    this.moves.forEach((col, i) => this.grid[col].push((first + i) % 2));
    this.turn = (first + before) % 2;
    this.line = this._line();
    this.fall = null;
  }

  _line() {
    const at = (x, y) => this.grid[x]?.[y];
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const four = [0, 1, 2, 3].map((k) => [x + dx * k, y + dy * k]);
      if (at(x, y) !== undefined && four.every(([a, b]) => at(a, b) === at(x, y))) return four;
    }
    return null;
  }

  _apply(round, moves) {
    const fresh = round !== this.round || moves.length > this.moves.length;
    if (round !== this.round) { this.round = round; this.over = false; this.winner = null; }
    this.moves = moves;
    this._replay();
    if (fresh && moves.length) { this.fall = { col: moves.at(-1), y: -1, v: 0 }; }
    if (this.over) return;
    if (this.line) this.finish(this.grid[this.line[0][0]][this.line[0][1]]);
    else if (moves.length === COLS * ROWS) this.finish(null);
  }

  play(col) {
    if (!this.mine || this.fall || !int(col, 0, COLS - 1) || this.grid[col].length >= ROWS) return false;
    this._apply(this.round, [...this.moves, col]);
    this.send(this.sync());
    return true;
  }

  sync() { return { round: this.round, moves: this.moves }; }

  receive(d) {
    const { round, moves } = d ?? {};
    if (!int(round, 0, 1e6) || !Array.isArray(moves) || moves.length > COLS * ROWS || !moves.every((m) => int(m, 0, COLS - 1))) return;
    if (round < this.round || (round === this.round && moves.length <= this.moves.length)) return;
    const full = Array(COLS).fill(0);
    if (moves.some((m) => ++full[m] > ROWS)) return;
    this._apply(round, [...moves]);
  }

  again() {
    if (!this.over) return;
    this._apply(this.round + 1, []);
    this.send(this.sync());
  }

  pointer(type, x) {
    const col = clamp(Math.floor((x - BX) / CELL), 0, COLS - 1);
    this.hover = col;
    if (type === 'up') this.play(col);
  }

  key(k, down) {
    if (!down) return;
    if (k === 'left') this.hover = Math.max(0, this.hover - 1);
    if (k === 'right') this.hover = Math.min(COLS - 1, this.hover + 1);
    if (k === 'fire' || k === 'down') this.play(this.hover);
  }

  tick() {
    this.t = (this.t ?? 0) + 1;
    const f = this.fall;
    if (!f) return;
    const goal = ROWS - this.grid[f.col].length; // fila desde arriba
    f.v += 0.022;
    f.y += f.v;
    if (f.y >= goal) {
      if (f.v > 0.09) { f.y = goal; f.v *= -0.28; if (!f.hit) this.sound('drop'); f.hit = true; } else this.fall = null;
    }
  }

  draw(c) {
    box(c, 0, 0, W, H, '#2b2850');
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) if ((x + y) % 32) box(c, x, y, 16, 16, '#2e2b56');
    const color = (p) => (p ? YELLOW : RED);
    const token = (x, y, p) => { const k = color(p); disc(c, x + 10, y + 10, 8, INK); disc(c, x + 10, y + 10, 7, k.d); disc(c, x + 9.5, y + 9.5, 6, k.m); disc(c, x + 10, y + 10, 3.5, k.d); disc(c, x + 10, y + 10.4, 2.6, k.m); box(c, x + 6, y + 5, 3, 1, k.l); box(c, x + 5, y + 6, 1, 3, k.l); };
    if (this.mine && !this.fall && this.grid[this.hover].length < ROWS) token(BX + this.hover * CELL, BY - 22 + (this.t % 60 < 30 ? 0 : 1), this.side);
    const w = COLS * CELL, h = ROWS * CELL;
    box(c, BX - 4, BY - 3, w + 8, h + 7, '#141a3a'); // fondo, se ve por los agujeros
    this.grid.forEach((col, x) => col.forEach((p, y) => {
      const f = this.fall?.col === x && y === col.length - 1 ? this.fall.y : ROWS - 1 - y;
      token(BX + x * CELL, BY + f * CELL, p);
    }));
    // tablero con agujeros
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const X = BX + x * CELL, Y = BY + y * CELL;
      for (let j = 0; j < CELL; j++) {
        const r = Math.abs(j - 9.5) < 7.5 ? Math.round(Math.sqrt(56 - (j - 9.5) ** 2)) : 0;
        box(c, X, Y + j, 10 - r, 1, '#3b62ad'); box(c, X + 10 + r, Y + j, 10 - r, 1, '#3b62ad');
        if (r) { box(c, X + 9 - r, Y + j, 1, 1, j < 10 ? '#243a78' : '#3b62ad'); box(c, X + 10 + r, Y + j, 1, 1, j < 10 ? '#3b62ad' : '#78a8dc'); }
      }
    }
    box(c, BX - 4, BY - 3, w + 8, 3, '#78a8dc'); box(c, BX - 4, BY - 3, 4, h + 7, '#5b84c8'); box(c, BX + w, BY - 3, 4, h + 7, '#243a78'); box(c, BX - 4, BY + h, w + 8, 4, '#243a78');
    for (const x of [BX - 12, BX + w + 4]) { box(c, x, BY + 20, 8, h - 10, INK); box(c, x + 1, BY + 21, 6, h - 12, '#3b62ad'); box(c, x + 1, BY + 21, 1, h - 12, '#78a8dc'); }
    if (this.line && !this.fall && this.t % 40 < 26) for (const [x, y] of this.line) { const X = BX + x * CELL + 10, Y = BY + (ROWS - 1 - y) * CELL + 10; disc(c, X, Y, 4, INK); disc(c, X, Y, 3, WHITE); }
  }
}

// ---------- Pool (bola 8) ----------
const L = 18, T = 32, R = 222, B = 132, BR = 4, MX = (L + R) / 2, MY = (T + B) / 2, HEAD = L + 51, FOOT = R - 56;
const POCKETS = [[L - 1, T - 1, 8], [MX, T - 4, 7.5], [R + 1, T - 1, 8], [L - 1, B + 1, 8], [MX, B + 4, 7.5], [R + 1, B + 1, 8]];
const RACK = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 6, 13, 7, 14, 15];
const BALLS = ['#f6f3ea', '#ffd166', '#3b62ad', '#f0626a', '#7a58b8', '#f4a04c', '#3fa060', '#9c3148', '#26253c'];
const MAX_SPEED = 8.5, SUB = 8, AIM_PX = 56;
const kindOf = (i) => (i === 8 ? 'eight' : i < 8 ? 'solid' : 'stripe');

class Pool extends Duel {
  constructor(o) { super(o); this.v = 0; this._rack(); }

  _rack() {
    this.balls = Array.from({ length: 16 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, in: false }));
    Object.assign(this.balls[0], { x: HEAD, y: MY });
    let n = 0;
    for (let k = 0; k < 5; k++) for (let m = 0; m <= k; m++) Object.assign(this.balls[RACK[n++]], { x: r3(FOOT + k * (BR * 1.75 + 0.1)), y: r3(MY + (m * 2 - k) * (BR + 0.08)) });
    this.turn = this.round % 2;
    this.solids = null; // de quién son las lisas (0 | 1); null: todavía no se sabe
    this.shots = 0;
    this.shot = null; // tiro en curso: { by, first, potted: [] }
    this.wait = false; // terminó el tiro del otro: falta que confirme cómo quedó
    this.next = null;
    this.aim = { a: 0, p: 0, held: null };
    this.note = null;
    this.sink = [];
  }

  groupOf(side) { return this.solids === null ? null : this.solids === side ? 'solid' : 'stripe'; }
  left(side) { const g = this.groupOf(side); return g ? this.balls.filter((b, i) => i && !b.in && kindOf(i) === g).length : 7; }
  get ready() { return this.mine && !this.shot && !this.wait; }

  sync() {
    return {
      k: 'state', round: this.round, v: this.v, turn: this.turn, solids: this.solids, shots: this.shots, over: this.over, winner: this.winner, note: this.note,
      score: this.score, balls: this.balls.map((b) => [r3(b.x), r3(b.y), b.in ? 1 : 0]), busy: Boolean(this.shot || this.wait),
    };
  }

  receive(d) {
    if (!d || !int(d.round, 0, 1e6) || !int(d.v, 0, 1e6)) return;
    if (d.k === 'shot') {
      if (d.round !== this.round || d.v !== this.v || this.shot || this.wait || this.over || this.turn === this.side || !num(d.a, -10, 10) || !num(d.p, 0, 1)) return;
      this._hit(d.a, d.p);
      return;
    }
    if (d.k !== 'state' || d.busy) return;
    if (d.round < this.round || (d.round === this.round && d.v <= this.v)) return;
    const ok = int(d.turn, 0, 1) && (d.solids === null || int(d.solids, 0, 1)) && int(d.shots, 0, 1e4) && typeof d.over === 'boolean'
      && (d.winner === null || int(d.winner, 0, 1)) && Array.isArray(d.score) && d.score.length === 2 && d.score.every((s) => int(s, 0, 1e6))
      && Array.isArray(d.balls) && d.balls.length === 16 && d.balls.every((b) => Array.isArray(b) && num(b[0], -50, W + 50) && num(b[1], -50, H + 50));
    if (!ok) return;
    if (this.shot) this.next = d; else this._adopt(d);
  }

  _adopt(d) {
    if (d.round !== this.round) { this.round = d.round; this._rack(); }
    const ended = d.over && !this.over;
    this.balls = d.balls.map(([x, y, i]) => ({ x, y, vx: 0, vy: 0, in: i === 1 }));
    Object.assign(this, { v: d.v, turn: d.turn, solids: d.solids, shots: d.shots, over: d.over, winner: d.winner, score: [...d.score], wait: false, shot: null, next: null });
    this.note = d.note && typeof d.note.t === 'string' ? { t: d.note.t, by: d.note.by === 1 ? 1 : 0 } : null;
    if (ended) this.sound(d.winner === this.side ? 'win' : 'lose');
  }

  shoot(a, p) {
    if (!this.ready || p < 0.04) return false;
    a = r3(a); p = r3(p);
    this.send({ k: 'shot', round: this.round, v: this.v, a, p });
    this._hit(a, p);
    return true;
  }

  _hit(a, p) {
    this.shot = { by: this.turn, first: null, potted: [], t: 0 };
    this.note = null;
    const v = 0.5 + p * (MAX_SPEED - 0.5), q = this.balls[0];
    q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v;
    this.sound('cue', p);
  }

  _move() {
    const bs = this.balls;
    let loud = 0;
    for (let s = 0; s < SUB; s++) {
      bs.forEach((b, i) => {
        if (b.in || (!b.vx && !b.vy)) return;
        b.x += b.vx / SUB; b.y += b.vy / SUB;
        const hole = POCKETS.find(([x, y, r]) => (b.x - x) ** 2 + (b.y - y) ** 2 < r * r)
          ?? (b.x < L - 5 || b.x > R + 5 || b.y < T - 5 || b.y > B + 5 ? POCKETS.reduce((m, p) => (Math.hypot(b.x - p[0], b.y - p[1]) < Math.hypot(b.x - m[0], b.y - m[1]) ? p : m)) : null);
        if (hole) {
          Object.assign(b, { in: true, vx: 0, vy: 0 });
          this.sink.push({ i, x: hole[0], y: hole[1], t: 0 });
          this.shot.potted.push(i);
          this.sound('pot');
          return;
        }
        // bandas, menos en la boca de las troneras
        const nearX = b.x < L + 9 || b.x > R - 9, nearY = b.y < T + 9 || b.y > B - 9;
        const mouth = nearX && nearY, side = Math.abs(b.x - MX) < 6.5;
        if (!mouth) {
          if (b.x < L + BR && b.vx < 0) { b.x = L + BR; b.vx *= -0.82; }
          if (b.x > R - BR && b.vx > 0) { b.x = R - BR; b.vx *= -0.82; }
          if (!side) {
            if (b.y < T + BR && b.vy < 0) { b.y = T + BR; b.vy *= -0.82; }
            if (b.y > B - BR && b.vy > 0) { b.y = B - BR; b.vy *= -0.82; }
          }
        }
      });
      for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) {
        const a = bs[i], b = bs[j];
        if (a.in || b.in) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 >= 4 * BR * BR || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (2 * BR - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel <= 0) continue;
        if (i === 0) this.shot.first ??= j;
        const k = rel * 0.97;
        a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny;
        loud = Math.max(loud, rel);
      }
    }
    if (loud > 0.15) this.sound('ball', Math.min(1, loud / 5));
    let moving = false;
    for (const b of bs) {
      const v = Math.hypot(b.vx, b.vy);
      if (!v) continue;
      const k = Math.max(0, v * 0.991 - 0.012) / v;
      b.vx *= k; b.vy *= k;
      if (v * k < 0.02) { b.vx = 0; b.vy = 0; } else moving = true;
    }
    return moving;
  }

  // Terminó el tiro: lo decide la computadora de quien tiró
  _judge() {
    const { by, first, potted } = this.shot, rival = 1 - by;
    const group = this.groupOf(by);
    const cleared = group && this.balls.filter((b, i) => i && kindOf(i) === group && (!b.in || potted.includes(i))).length === 0;
    const breaking = this.shots === 0;
    const scratch = potted.includes(0);
    const want = !group ? (first === 8 && !breaking ? false : true) : cleared ? first === 8 : kindOf(first ?? 0) === group && first !== null;
    const foul = scratch || first === null || !want;
    const place = (b, x) => { // en su punto, o al lado si está ocupado
      for (let k = 0; k < 40; k++) {
        const y = MY + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2.2;
        if (this.balls.every((o) => o === b || o.in || Math.hypot(o.x - x, o.y - y) > 2 * BR + 0.2)) { Object.assign(b, { x, y: r3(y), vx: 0, vy: 0, in: false }); return; }
      }
    };
    this.shots++;
    if (potted.includes(8)) {
      if (breaking) place(this.balls[8], FOOT);
      else {
        if (scratch) place(this.balls[0], HEAD);
        this.note = { t: cleared && !foul ? 'eight' : 'early', by };
        this.finish(cleared && !foul ? by : rival);
        return;
      }
    }
    if (scratch) place(this.balls[0], HEAD);
    const scored = potted.filter((i) => i && i !== 8);
    if (this.solids === null && scored.length && !foul && !breaking) {
      this.solids = kindOf(scored[0]) === 'solid' ? by : rival;
      this.note = { t: kindOf(scored[0]) === 'solid' ? 'solids' : 'stripes', by };
    }
    const own = this.groupOf(by);
    const keeps = !foul && scored.some((i) => !own || kindOf(i) === own);
    if (foul) this.note = { t: scratch ? 'scratch' : first === null ? 'nothing' : 'wrong', by };
    if (!keeps) this.turn = rival;
  }

  again() {
    if (!this.over) return;
    this.over = false; this.winner = null;
    this.round++; this.v = 0;
    this._rack();
    this.v = 1;
    this.send(this.sync());
  }

  tick() {
    this.t = (this.t ?? 0) + 1;
    this.sink = this.sink.filter((s) => ++s.t < 14);
    if (this.ready && this.keys) {
      this.aim.a += ((this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0)) * (this.keys.slow = Math.min(0.03, (this.keys.slow ?? 0) + 0.0008));
      this.aim.p = clamp(this.aim.p + ((this.keys.up ? 1 : 0) - (this.keys.down ? 1 : 0)) * 0.015, 0, 1);
    }
    if (!this.shot) return;
    if (this._move() && ++this.shot.t < 1800) return;
    this.balls.forEach((b) => { b.vx = 0; b.vy = 0; b.x = r3(b.x); b.y = r3(b.y); });
    if (this.shot.by === this.side) {
      this._judge();
      this.shot = null;
      this.v++;
      this.aim = { a: this.aim.a, p: 0, held: null };
      this.send(this.sync());
    } else {
      this.shot = null;
      this.wait = true;
      if (this.next) this._adopt(this.next);
    }
  }

  pointer(type, x, y, touch) {
    const q = this.balls[0], aim = this.aim;
    if (type === 'cancel') { aim.held = null; aim.p = 0; return; }
    if (!this.ready) { aim.held = null; return; }
    const away = Math.hypot(x - q.x, y - q.y);
    if (type === 'move' && !aim.held) { if (!touch && away > 3) { aim.a = Math.atan2(y - q.y, x - q.x); aim.p = 0; } return; }
    if (type === 'down') { if (!touch && away > 3) aim.a = Math.atan2(y - q.y, x - q.x); aim.held = { x, y, touch }; aim.p = 0; return; }
    if (!aim.held) return;
    const dx = aim.held.x - x, dy = aim.held.y - y;
    if (aim.held.touch) { if (Math.hypot(dx, dy) > 3) aim.a = Math.atan2(dy, dx); aim.p = clamp(Math.hypot(dx, dy) / AIM_PX, 0, 1); }
    else aim.p = clamp((dx * Math.cos(aim.a) + dy * Math.sin(aim.a)) / AIM_PX, 0, 1);
    if (type === 'up') { const { a, p } = aim; aim.held = null; aim.p = 0; this.shoot(a, p); }
  }

  key(k, down) {
    this.keys ??= {};
    if (k !== 'fire') { this.keys[k] = down; if (!down) this.keys.slow = 0; return; }
    if (!down || !this.ready) return;
    if (this.aim.p < 0.04) this.aim.p = 0.5; // primer toque: media fuerza; el segundo tira
    else { const p = this.aim.p; this.aim.p = 0; this.shoot(this.aim.a, p); }
  }

  _ball(c, i, x, y) {
    const col = BALLS[i > 8 ? i - 8 : i];
    disc(c, x, y, 4.3, INK);
    if (i > 8) { disc(c, x, y, 3.4, WHITE); box(c, x - 3, y - 1, 6, 2, col); box(c, x - 2, y + 1, 4, 1, col); } else disc(c, x, y, 3.4, col);
    if (i === 8) box(c, x - 1, y - 1, 2, 2, WHITE);
    box(c, x - 2, y - 2, 1, 1, i === 0 ? '#ffffff' : '#fffaf0');
  }

  draw(c) {
    box(c, 0, 0, W, H, '#2b2850');
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) if ((x + y) % 32) box(c, x, y, 16, 16, '#2e2b56');
    box(c, L - 14, B + 13, R - L + 30, 5, '#1c1a38');
    wood(c, L - 14, T - 14, R - L + 28, B - T + 28);
    box(c, L - 5, T - 5, R - L + 10, B - T + 10, '#123b40'); box(c, L - 4, T - 4, R - L + 8, B - T + 8, '#1a5a50'); box(c, L, T, R - L, B - T, '#278a62');
    box(c, L, T, R - L, 1, '#1d6d56'); box(c, L, T, 1, B - T, '#1d6d56'); box(c, HEAD, T + 1, 1, B - T - 1, '#2f966c'); box(c, FOOT, MY, 1, 1, WHITE);
    for (const [x, y, r] of POCKETS) { disc(c, x, y, r, '#b99a4e'); disc(c, x, y, r - 1.2, '#0f0e1c'); }
    for (let k = 1; k < 8; k++) if (k !== 4) { const x = L + (R - L) * k / 8; box(c, x, T - 10, 1, 1, WHITE); box(c, x, B + 9, 1, 1, WHITE); }
    for (const s of this.sink) if (s.t < 8) this._ball(c, s.i, s.x, s.y);
    const q = this.balls[0];
    if (this.ready) this._aim(c, q);
    this.balls.forEach((b) => { if (!b.in) { c.fillStyle = 'rgba(10,30,40,0.35)'; c.fillRect(Math.round(b.x) - 2, Math.round(b.y) + 4, 6, 1); c.fillRect(Math.round(b.x) + 3, Math.round(b.y) + 1, 2, 3); } });
    this.balls.forEach((b, i) => { if (!b.in) this._ball(c, i, b.x, b.y); });
    if (this.ready) this._cue(c, q);
    // lo que le falta a cada uno: el mío a la izquierda
    for (const side of [0, 1]) {
      const g = this.groupOf(side), mine = side === this.side;
      if (!g) continue;
      const rest = this.balls.map((b, i) => i).filter((i) => i && !this.balls[i].in && kindOf(i) === g);
      (rest.length ? rest : [8]).forEach((i, n) => this._ball(c, i, mine ? L - 6 + n * 11 : R + 6 - n * 11, 9));
    }
    if (this.aim.p > 0 && this.ready) { // fuerza
      box(c, MX - 41, 4, 82, 8, INK); box(c, MX - 40, 5, 80, 6, '#3a3a66');
      const n = Math.round(80 * this.aim.p);
      box(c, MX - 40, 5, n, 6, this.aim.p > 0.75 ? '#f0626a' : this.aim.p > 0.4 ? '#f4a04c' : '#74c765'); box(c, MX - 40, 5, n, 1, '#fff0b8');
    }
  }

  _aim(c, q) { // línea de puntos hasta lo primero que toca, y hacia dónde saldría esa bola
    const ux = Math.cos(this.aim.a), uy = Math.sin(this.aim.a);
    let best = Infinity, hit = null;
    this.balls.forEach((b, i) => {
      if (!i || b.in) return;
      const dx = b.x - q.x, dy = b.y - q.y, along = dx * ux + dy * uy, off = dx * dx + dy * dy - along * along;
      if (along <= 0 || off >= 4 * BR * BR) return;
      const d = along - Math.sqrt(4 * BR * BR - off);
      if (d < best) { best = d; hit = b; }
    });
    const wall = Math.min(ux > 0 ? (R - BR - q.x) / ux : ux < 0 ? (L + BR - q.x) / ux : Infinity, uy > 0 ? (B - BR - q.y) / uy : uy < 0 ? (T + BR - q.y) / uy : Infinity);
    const d = Math.max(0, Math.min(best, wall));
    for (let k = 8; k < d - 4; k += 5) box(c, q.x + ux * k, q.y + uy * k, 2, 1, '#bfe3cf');
    const gx = q.x + ux * d, gy = q.y + uy * d;
    disc(c, gx, gy, 4.3, '#bfe3cf'); disc(c, gx, gy, 3.3, '#278a62');
    if (hit && best <= wall) { const nx = (hit.x - gx) / (2 * BR), ny = (hit.y - gy) / (2 * BR); for (let k = 6; k < 22; k += 4) box(c, hit.x + nx * k, hit.y + ny * k, 2, 1, '#ffd166'); }
  }

  _cue(c, q) {
    const ux = Math.cos(this.aim.a), uy = Math.sin(this.aim.a), from = 7 + this.aim.p * 22;
    for (const [w, off] of [[3, -1], [1, 0]]) for (let k = 0; k < 74; k++) {
      const d = from + k;
      box(c, q.x - ux * d + (w === 3 ? -1 : 0), q.y - uy * d + off, w, w, w === 3 ? INK : k < 3 ? '#78a8dc' : k < 6 ? WHITE : k > 48 ? '#a5304a' : '#e0b27a');
    }
  }
}

// ---------- Metegol ----------
// La pelota la lleva quien invitó, pero cada uno decide en su pantalla los toques de sus propios jugadores: si no,
// con la demora de internet, las patadas del otro llegarían siempre tarde. Quien aceptó manda cada toque con la
// pelota ya cambiada (h), y quien invitó la adopta, salvo que él la haya tocado después.
const FL = 14, FR = 226, FT = 22, FB = 138, GOAL = 28, MID = 80, FBR = 3, GOALS = 5;
const RODS = [ // del arco propio hacia el rival: x, jugadores, separación, recorrido
  [28, 1, 0, 19], [56, 2, 46, 30], [112, 4, 27, 12], [168, 3, 36, 17],
];
const KICK = 9, COOL = 20;
const rodX = (side, r) => (side ? W - RODS[r][0] : RODS[r][0]);
const manY = (r, k, pos) => MID + (k - (RODS[r][1] - 1) / 2) * RODS[r][2] + pos * RODS[r][3];

class Foosball extends Duel {
  constructor(o) {
    super(o);
    this.turn = null;
    this.pos = [0, 0]; // -1 .. 1, lo alto o bajo que está cada equipo
    this.vel = [0, 0];
    this.goal = [0, 0]; // adónde quiere ir
    this.kicks = [0, 0]; // cuántas veces pateó
    this.kick = [0, 0]; // ticks de patada que quedan
    this.cool = [0, 0];
    this.n = 0;
    this.touch = null; // mi último toque (sólo quien aceptó): { id, at, b }
    this.ids = 0; // toques del que aceptó: hechos o recibidos
    this.mineAt = -1; // cuándo la tocó por última vez quien invitó
    this.inGoal = 0;
    this.lag = 0;
    this._serve(0);
    this.wait = 150;
  }

  get host() { return this.side === 0; }

  _serve(to) { this.inGoal = 0; this.ball = { x: W / 2, y: MID, vx: 0, vy: 0 }; this.to = to; this.wait = 70; this.still = 0; }

  sync() { return this.host ? this._snap() : this._input(); }
  _snap() { const b = this.ball; return { k: 's', round: this.round, n: this.n, b: [r3(b.x), r3(b.y), r3(b.vx), r3(b.vy)], p: r3(this.pos[0]), kc: this.kicks[0], sc: this.score2, w: this.wait, to: this.to, over: this.over, win: this.winner, score: this.score, h: this.ids }; }
  _input() {
    const t = this.touch;
    return { k: 'i', round: this.round, p: r3(this.goal[1]), kc: this.kicks[1], h: t && this.n - t.at < 40 ? [t.id, t.seen, Math.round(this.n - t.at + this.lag), ...t.b] : null };
  }

  // Toque del otro: la pelota sigue desde como la dejó él
  _hit({ h }) {
    if (!Array.isArray(h) || h.length !== 7 || !int(h[0], 1, 1e7) || h[0] <= this.ids || !int(h[1], -1, 1e9) || !int(h[2], 0, 60)) return;
    const [id, seen, age, x, y, vx, vy] = h;
    if (!num(x, FL - 6, FR + 6) || !num(y, FT, FB) || !num(vx, -7, 7) || !num(vy, -7, 7)) return;
    this.ids = id;
    if (this.wait > 0 || this.over || seen < this.mineAt) return;
    const k = Math.min(age, 8);
    this.ball = { x: clamp(x + vx * k, FL - 3, FR + 3), y: clamp(y + vy * k, FT + FBR, FB - FBR), vx, vy };
    this.inGoal = 0;
    this.still = 0;
  }
  get score2() { return this.goals ?? (this.goals = [0, 0]); }

  receive(d) {
    if (!d || !int(d.round, 0, 1e6)) return;
    if (this.host) {
      if (d.k === 'again') { if (d.round === this.round) this.again(); return; }
      if (d.k !== 'i' || d.round !== this.round || !num(d.p, -1, 1) || !int(d.kc, 0, 1e7)) return;
      this.goal[1] = d.p;
      if (d.kc > this.kicks[1]) { this.kicks[1] = d.kc; this._kick(1); }
      this._hit(d);
      return;
    }
    if (d.k !== 's' || d.round < this.round || (d.round === this.round && !(d.n > (this.seen ?? -1)))) return;
    if (!Array.isArray(d.b) || d.b.length !== 4 || !num(d.b[0], -20, W + 20) || !num(d.b[1], -20, H + 20) || !num(d.b[2], -20, 20) || !num(d.b[3], -20, 20)) return;
    if (!num(d.p, -1, 1) || !int(d.kc, 0, 1e7) || ![d.sc, d.score].every((s) => Array.isArray(s) && s.length === 2 && s.every((v) => int(v, 0, 1e6))) || !num(d.w, 0, 1000)) return;
    if (d.round !== this.round) { this.round = d.round; this.over = false; this.winner = null; this.kicks = [0, 0]; }
    this.seen = d.n;
    if (this.touch && !this.touch.back && d.h >= this.touch.id) { // cuánto tarda un mensaje, en ticks
      this.touch.back = true;
      this.lag += (clamp((this.n - this.touch.at) / 2 - 3, 0, 12) * 0.7 - this.lag) * 0.3;
    }
    const [x0, y0, vx, vy] = d.b, b = this.ball, ahead = d.w ? 0 : this.lag;
    const x = clamp(x0 + vx * ahead, FL - 3, FR + 3), y = clamp(y0 + vy * ahead, FT + FBR, FB - FBR); // dónde está ahora
    const near = Math.hypot(x - b.x, y - b.y) < 14; // errores chicos: se corrigen de a poco
    const behind = this.touch && d.h < this.touch.id && this.n - this.touch.at < 40 && d.w === 0; // todavía no le llegó mi toque
    if (!behind) this.ball = { x: near ? b.x + (x - b.x) * 0.35 : x, y: near ? b.y + (y - b.y) * 0.35 : y, vx, vy };
    this.goal[0] = d.p;
    if (d.kc > this.kicks[0]) { this.kicks[0] = d.kc; this._kick(0); }
    if (d.sc[0] + d.sc[1] > this.score2[0] + this.score2[1]) this.sound('goal');
    this.goals = [...d.sc]; this.score = [...d.score]; this.wait = d.w; this.to = d.to === 1 ? 1 : 0;
    if (d.over === true && !this.over) { this.over = true; this.winner = d.win === 1 ? 1 : 0; this.sound(this.winner === this.side ? 'win' : 'lose'); }
  }

  again() {
    if (!this.over) return;
    if (!this.host) { this.send({ k: 'again', round: this.round }); return; }
    this.round++;
    this.over = false; this.winner = null; this.goals = [0, 0]; this.kicks = [0, 0];
    this._serve(this.round % 2);
    this.wait = 150;
    this.send(this._snap());
  }

  _kick(side) { if (this.cool[side]) return false; this.kick[side] = KICK; this.cool[side] = COOL; return true; }
  shoot() { if (!this.over && this._kick(this.side)) { this.kicks[this.side]++; this.send(this.sync(), true); } }

  pointer(type, x, y, touch) {
    if (type === 'cancel') return;
    this.goal[this.side] = clamp((y - MID) / 44, -1, 1);
    if (type === 'down') this.down = { y, at: this.n, t: this.t ?? 0 };
    if (type === 'down' && !touch) this.shoot();
    if (type === 'up' && touch && this.down && Math.abs(y - this.down.y) < 6 && (this.t ?? 0) - this.down.t < 18) this.shoot();
  }

  key(k, down) {
    this.keys ??= {};
    this.keys[k] = down;
    if (k === 'fire' && down) this.shoot();
  }

  tick() {
    this.t = (this.t ?? 0) + 1;
    this.n++;
    if (this.keys?.up || this.keys?.down) this.goal[this.side] = clamp(this.goal[this.side] + ((this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0)) * 0.055, -1, 1);
    for (const s of [0, 1]) {
      const was = this.pos[s];
      this.pos[s] += clamp(this.goal[s] - was, -0.075, 0.075);
      this.vel[s] = this.pos[s] - was;
      if (this.kick[s]) this.kick[s]--;
      if (this.cool[s]) this.cool[s]--;
    }
    if (!this.over) this._play();
    const every = this.fast ? 3 : 8; // por el canal común se manda menos
    if (this.n % every === 0) this.send(this.sync(), true);
  }

  _play() {
    const b = this.ball;
    if (this.wait > 0) {
      if (--this.wait === 0 && this.host) { b.vx = this.to ? 1.1 : -1.1; b.vy = (Math.random() - 0.5) * 1.4; this.sound('kick', 0.3); }
      return;
    }
    for (let k = 0; k < 3; k++) {
      b.x += b.vx / 3; b.y += b.vy / 3;
      if (b.y < FT + FBR && b.vy < 0) { b.y = FT + FBR; b.vy *= -0.85; this.sound('wall', Math.abs(b.vy) / 4); }
      if (b.y > FB - FBR && b.vy > 0) { b.y = FB - FBR; b.vy *= -0.85; this.sound('wall', Math.abs(b.vy) / 4); }
      const mouth = Math.abs(b.y - MID) < GOAL - 1;
      if (!mouth) {
        if (b.x < FL + FBR && b.vx < 0) { b.x = FL + FBR; b.vx *= -0.85; this.sound('wall', Math.abs(b.vx) / 4); }
        if (b.x > FR - FBR && b.vx > 0) { b.x = FR - FBR; b.vx *= -0.85; this.sound('wall', Math.abs(b.vx) / 4); }
      } else if (b.x < FL - 4 || b.x > FR + 4) {
        b.vx = 0; b.vy = 0;
        b.x = clamp(b.x, FL - 5, FR + 5);
        if (!this.host) return; // el gol lo confirma quien invitó
        // en el arco del otro espera un momento, por si la atajó en su pantalla
        if (b.x < W / 2 || ++this.inGoal > (this.fast ? 14 : 26)) this._goal(b.x < W / 2 ? 1 : 0);
        return;
      }
      for (const s of (this.n + k) % 2 ? [0, 1] : [1, 0]) this._men(s, b);
    }
    b.vx *= 0.997; b.vy *= 0.997;
    const v = Math.hypot(b.vx, b.vy);
    if (v > 6.5) { b.vx *= 6.5 / v; b.vy *= 6.5 / v; }
    // quieta donde nadie llega: un empujoncito
    this.still = v < 0.25 ? this.still + 1 : 0;
    if (this.still > 100 && this.host) { b.vx = (b.x < W / 2 ? 1 : -1) * 0.9; b.vy = (Math.random() - 0.5) * 1.6; this.still = 0; }
  }

  _men(s, b) {
    const dir = s ? -1 : 1, kicking = this.kick[s] > 0;
    if (s !== this.side && !this.alone) return this._ghost(s, b);
    const touched = () => {
      if (this.host) { this.mineAt = this.n; return; }
      this.touch = { id: ++this.ids, at: this.n, seen: this.seen ?? -1, b: [r3(b.x), r3(b.y), r3(b.vx), r3(b.vy)] };
    };
    RODS.forEach(([, men, , range], r) => {
      const x = rodX(s, r);
      if (Math.abs(b.x - x) > 12) return;
      for (let k = 0; k < men; k++) {
        const y = manY(r, k, this.pos[s]), dx = b.x - x, dy = b.y - y;
        if (kicking && Math.abs(dy) < 8.5 && dx * dir > -6 && dx * dir < 9) {
          b.vx = dir * (5.2 + (1 - Math.abs(dy) / 8.5) * 1.1);
          b.vy = dy * 0.28 + this.vel[s] * range * 1.1;
          b.x = x + dir * 7;
          this.kick[s] = 0; this.still = 0;
          this.sound('kick', 1);
          touched();
          if (!this.host) this.send(this._input(), true);
          return;
        }
        const ox = 2 + FBR - Math.abs(dx), oy = 5 + FBR - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) {
          const n = Math.sign(dx) || dir;
          b.x += n * ox;
          const hard = b.vx * n < -0.1;
          if (b.vx * n < 0) { this.sound('wall', Math.abs(b.vx) / 5); b.vx *= -0.45; }
          b.vy += this.vel[s] * range * 0.35;
          if (hard || this.vel[s]) touched();
        } else {
          const n = Math.sign(dy) || 1;
          b.y += n * oy;
          b.vy = n * Math.max(Math.abs(b.vy) * 0.6, Math.abs(this.vel[s] * range));
          touched();
        }
      }
    });
  }

  // Los jugadores del otro sólo frenan la pelota, para que no los atraviese mientras llega lo que pasó de verdad
  _ghost(s, b) {
    for (const [r, [, men]] of RODS.entries()) {
      const dx = b.x - rodX(s, r);
      if (Math.abs(dx) >= 2 + FBR) continue;
      for (let k = 0; k < men; k++) if (Math.abs(b.y - manY(r, k, this.pos[s])) < 5 + FBR && b.vx * dx < 0) { b.vx *= -0.45; return; }
    }
  }

  _goal(side) {
    this.score2[side]++;
    this.sound('goal');
    if (this.score2[side] >= GOALS) { this.finish(side); this.ball = { x: W / 2, y: MID, vx: 0, vy: 0 }; } else this._serve(1 - side);
    this.send(this._snap());
  }

  draw(c) { // cada uno se ve a la izquierda, atacando hacia la derecha
    const flip = this.side === 1, X = (x) => (flip ? W - x : x);
    box(c, 0, 0, W, H, '#2b2850');
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) if ((x + y) % 32) box(c, x, y, 16, 16, '#2e2b56');
    wood(c, FL - 9, FT - 9, FR - FL + 18, FB - FT + 18);
    box(c, FL - 2, FT - 2, FR - FL + 4, FB - FT + 4, '#123b40'); box(c, FL, FT, FR - FL, FB - FT, '#3f9a55');
    for (let k = 0; k < 8; k += 2) box(c, FL + k * 26.5, FT, 27, FB - FT, '#45a35b');
    const LINE = '#bfe3b0';
    box(c, W / 2, FT, 1, FB - FT, LINE); disc(c, W / 2 + 0.5, MID, 17, LINE); disc(c, W / 2 + 0.5, MID, 16, '#3f9a55'); box(c, W / 2, MID - 16, 1, 32, LINE); disc(c, W / 2 + 0.5, MID, 2, LINE);
    for (const x of [FL, FR - 30]) { box(c, x, MID - 32, 30, 1, LINE); box(c, x, MID + 32, 30, 1, LINE); box(c, x === FL ? x + 29 : x, MID - 32, 1, 65, LINE); }
    for (const x of [FL - 8, FR]) { box(c, x, MID - GOAL, 8, GOAL * 2, INK); for (let j = 0; j < GOAL * 2 - 2; j += 3) box(c, x + 1, MID - GOAL + 1 + j, 6, 1, '#4a4a6a'); }
    const b = this.ball;
    const ball = () => { c.fillStyle = 'rgba(10,30,30,0.35)'; c.fillRect(Math.round(X(b.x)) - 2, Math.round(b.y) + 3, 6, 1); disc(c, X(b.x), b.y, 3.6, INK); disc(c, X(b.x), b.y, 2.7, WHITE); box(c, X(b.x) - 1, b.y - 1, 1, 1, '#ffffff'); };
    ball();
    for (const s of [0, 1]) RODS.forEach(([, men], r) => {
      const x = Math.round(X(rodX(s, r))), front = s === this.side ? 1 : -1, pal = s ? BLUE : RED, slide = Math.round(this.pos[s] * RODS[r][3] * 0.5);
      box(c, x - 1, FT - 13, 3, FB - FT + 26, '#3a3a5a'); box(c, x, FT - 13, 1, FB - FT + 26, '#bcc1d1');
      if (s === this.side) { box(c, x - 2, FB + 11 + slide / 3, 5, 9, INK); box(c, x - 1, FB + 12 + slide / 3, 3, 7, pal.m); } else { box(c, x - 2, FT - 20 + slide / 3, 5, 9, INK); box(c, x - 1, FT - 19 + slide / 3, 3, 7, pal.m); }
      for (let k = 0; k < men; k++) {
        const y = Math.round(manY(r, k, this.pos[s])), reach = this.kick[s] ? Math.round(5 * Math.sin((this.kick[s] / KICK) * Math.PI)) : 0;
        if (reach) { box(c, front > 0 ? x : x - 4 - reach, y - 3, 5 + reach, 6, INK); box(c, front > 0 ? x + 1 : x - 3 - reach, y - 2, 3 + reach, 4, '#2e2b4a'); }
        box(c, x - 4, y - 6, 9, 12, INK); box(c, x - 3, y - 5, 7, 10, pal.m); box(c, x - 3, y - 5, 7, 1, pal.l); box(c, x - 3, y + 4, 7, 1, pal.d);
        box(c, x - 2, y - 2, 5, 5, INK); box(c, x - 1, y - 2, 3, 4, '#e0ac69'); box(c, x - 1, y - 2, 3, 2, '#4a2f1b');
      }
    });
    if (this.wait > 0 && this.wait <= 150 && !this.over) { // cuenta regresiva
      const n = Math.ceil(this.wait / 50), up = { 1: ['.a.', 'aa.', '.a.', '.a.', 'aaa'], 2: ['aaa', '..a', 'aaa', 'a..', 'aaa'], 3: ['aaa', '..a', '.aa', '..a', 'aaa'] }[n];
      box(c, W / 2 - 13, MID - 19, 26, 38, INK); box(c, W / 2 - 12, MID - 18, 24, 36, '#3a3566');
      up?.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'a') box(c, W / 2 - 9 + i * 6, MID - 15 + j * 6, 6, 6, '#ffd166'); }));
    }
  }
}
