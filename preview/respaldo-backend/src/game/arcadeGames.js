// Juegos de los arcades: sólo reglas y dibujo, sin React. Pantalla de 160x120, 60 ticks por segundo.
// Cada juego: { score, lives, over, tick(input), draw(c) }
// input: { left, right, up, down, fire } (apretadas ahora) y pressed: direcciones / 'fire' recién apretadas
export const W = 160;
export const H = 120;

export const ARCADE_GAMES = {
  snake: { name: 'Viborita', icon: '🐍', help: 'Flechas o WASD para doblar. Comé manzanas sin chocarte.', create: (rnd) => new Snake(rnd) },
  bricks: { name: 'Ladrillos', icon: '🧱', help: 'Izquierda y derecha para mover. Espacio lanza la pelota.', create: (rnd) => new Bricks(rnd) },
  ships: { name: 'Naves', icon: '🚀', help: 'Izquierda y derecha para mover. Espacio dispara.', create: (rnd) => new Ships(rnd) },
};

const BG = '#141433', INK = '#0b0b20', WHITE = '#f6f3ea';
const box = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const sprite = (c, x, y, rows, pal) => rows.forEach((r, j) => [...r].forEach((k, i) => { if (pal[k]) box(c, x + i, y + j, 1, 1, pal[k]); }));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Viborita ----------
const CELL = 8, GX = W / CELL, GY = H / CELL;
const TURN = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const APPLE = ['...gg..', '..bg...', '.rrrrr.', 'rlrrrrd', 'rlrrrrd', 'rrrrrdd', '.rrddd.'];

class Snake {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.body = [[6, 7], [5, 7], [4, 7]]; // la cabeza es el primero
    this.dir = TURN.right;
    this.turns = []; // giros pedidos, uno por paso
    this.wait = 0;
    this.score = 0;
    this.over = false;
    this._apple();
  }

  _apple() {
    const free = [];
    for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) if (!this.body.some(([a, b]) => a === x && b === y)) free.push([x, y]);
    this.apple = free.length ? free[Math.floor(this.rnd() * free.length)] : null;
    if (!this.apple) this.over = true; // llenó la pantalla
  }

  tick({ pressed = [] }) {
    if (this.over) return;
    for (const p of pressed) {
      const d = TURN[p], last = this.turns.at(-1) ?? this.dir;
      // no puede volver sobre sí misma
      if (d && this.turns.length < 2 && d[0] * last[0] + d[1] * last[1] === 0) this.turns.push(d);
    }
    const every = Math.max(4, 9 - Math.floor((this.body.length - 3) / 6));
    if (++this.wait < every) return;
    this.wait = 0;
    this.dir = this.turns.shift() ?? this.dir;
    const x = this.body[0][0] + this.dir[0], y = this.body[0][1] + this.dir[1];
    const eats = this.apple[0] === x && this.apple[1] === y;
    const rest = eats ? this.body : this.body.slice(0, -1); // la punta de la cola se corre
    if (x < 0 || y < 0 || x >= GX || y >= GY || rest.some(([a, b]) => a === x && b === y)) { this.over = true; return; }
    this.body = [[x, y], ...rest];
    if (eats) { this.score += 10; this._apple(); }
  }

  draw(c) {
    for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) box(c, x * CELL, y * CELL, CELL, CELL, (x + y) % 2 ? '#1b3a3f' : '#1e4044');
    if (this.apple) sprite(c, this.apple[0] * CELL, this.apple[1] * CELL, APPLE, { r: '#e2504c', l: '#ffb0a0', d: '#8e2a4a', g: '#74c765', b: '#7a4a44' });
    for (let i = this.body.length - 1; i >= 0; i--) {
      const [x, y] = this.body[i], X = x * CELL, Y = y * CELL;
      box(c, X, Y, CELL, CELL, '#123b2c');
      box(c, X + 1, Y + 1, 6, 6, i % 2 ? '#57a845' : '#74c765');
      const next = this.body[i - 1]; // une el tramo con el anterior
      if (next) { const dx = next[0] - x, dy = next[1] - y; box(c, X + 1 + dx * 2, Y + 1 + dy * 2, 6, 6, i % 2 ? '#57a845' : '#74c765'); }
      box(c, X + 1, Y + 1, 5, 1, '#b6e37a');
    }
    const [hx, hy] = this.body[0], [dx, dy] = this.dir, X = hx * CELL, Y = hy * CELL;
    box(c, X + 1, Y + 1, 6, 6, '#b6e37a');
    for (const s of [-2, 1]) box(c, X + 3 + dx + (dx ? 0 : s) + (dx ? 0 : 1), Y + 3 + dy + (dx ? s + 1 : 0), 2, 2, INK);
  }
}

// ---------- Ladrillos ----------
const ROWS = [['#c43f4c', '#f08a6a', 50], ['#d9773f', '#f4b04c', 40], ['#c9a03c', '#ffe08a', 30], ['#2f8f5c', '#74c765', 20], ['#3b62ad', '#78a8dc', 10]];
const BW = 16, BH = 7, TOP = 14, PADDLE_Y = 110;

class Bricks {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.over = false;
    this.px = W / 2; // centro de la paleta
    this._wall();
    this._serve();
  }

  _wall() { this.bricks = ROWS.map(() => Array(W / BW).fill(true)); }
  _serve() { this.stuck = true; this.vx = 0; this.vy = 0; }
  get speed() { return Math.min(2.6, 1.25 + this.level * 0.2 + Math.min(0.5, this.score / 4000)); }

  _aim(angle) { this.vx = Math.sin(angle) * this.speed; this.vy = -Math.cos(angle) * this.speed; }

  // Ladrillo que toca la pelota (3x3) en esa posición: lo rompe
  _hit(x, y) {
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const i = Math.floor((x + dx) / BW), j = Math.floor((y + dy - TOP) / BH);
      if (this.bricks[j]?.[i]) { this.bricks[j][i] = false; this.score += ROWS[j][2]; return true; }
    }
    return false;
  }

  tick({ left, right, pressed = [] }) {
    if (this.over) return;
    this.px = clamp(this.px + ((right ? 1 : 0) - (left ? 1 : 0)) * 2.4, 14, W - 14);
    if (this.stuck) {
      this.x = this.px; this.y = PADDLE_Y - 2;
      if (pressed.includes('fire') || pressed.includes('up')) { this.stuck = false; this._aim((this.rnd() - 0.5) * 0.8); }
      return;
    }
    for (let k = 0; k < 4; k++) { // pasos cortos: no atraviesa nada
      const nx = this.x + this.vx / 4;
      if (nx < 2 || nx > W - 2 || this._hit(nx, this.y)) this.vx = -this.vx; else this.x = nx;
      const ny = this.y + this.vy / 4;
      if (ny < 2 || this._hit(this.x, ny)) this.vy = -this.vy; else this.y = ny;
      if (this.vy > 0 && this.y >= PADDLE_Y - 2 && this.y <= PADDLE_Y + 2 && Math.abs(this.x - this.px) <= 14) {
        this._aim((this.x - this.px) / 14 * 1.05); // según dónde pega, sale más abierta
        this.y = PADDLE_Y - 2;
      }
    }
    if (this.y > H + 3) {
      this.lives--;
      if (this.lives <= 0) this.over = true; else this._serve();
    } else if (!this.bricks.flat().some(Boolean)) {
      this.level++; this.score += 100; this._wall(); this._serve();
    }
  }

  draw(c) {
    box(c, 0, 0, W, H, BG);
    for (let y = 6; y < H; y += 12) for (let x = (y % 24 ? 6 : 12); x < W; x += 12) box(c, x, y, 1, 1, '#26264f');
    this.bricks.forEach((r, j) => r.forEach((on, i) => {
      if (!on) return;
      const x = i * BW, y = TOP + j * BH;
      box(c, x, y, BW, BH, INK); box(c, x + 1, y, BW - 2, BH - 1, ROWS[j][0]); box(c, x + 1, y, BW - 2, 1, ROWS[j][1]); box(c, x + 1, y, 1, BH - 1, ROWS[j][1]);
    }));
    const p = Math.round(this.px);
    box(c, p - 13, PADDLE_Y, 26, 5, INK); box(c, p - 12, PADDLE_Y + 1, 24, 3, '#78a8dc'); box(c, p - 12, PADDLE_Y + 1, 24, 1, '#cfe8f2');
    box(c, p - 12, PADDLE_Y + 1, 4, 3, '#f0626a'); box(c, p + 8, PADDLE_Y + 1, 4, 3, '#f0626a');
    const x = Math.round(this.x ?? p), y = Math.round(this.y ?? PADDLE_Y - 2);
    box(c, x - 1, y - 1, 3, 3, WHITE); box(c, x + 1, y + 1, 1, 1, '#a8a8c0');
  }
}

// ---------- Naves ----------
const ALIEN = [
  [['..a..a..', '.aaaaaa.', 'aawaawaa', 'aaaaaaaa', '.a.aa.a.', 'a......a'], '#d47ad0', 30],
  [['a..aa..a', 'a.aaaa.a', 'aawaawaa', 'aaaaaaaa', '..a..a..', '.a....a.'], '#62c3e0', 20],
  [['..aaaa..', 'aaaaaaaa', 'aawaawaa', 'aaaaaaaa', '.aa..aa.', 'aa....aa'], '#74c765', 10],
];
const SHIP = ['....l....', '...lll...', '...bwb...', '.bbbbbbb.', 'bbbbbbbbb', 'bb.rrr.bb'];
const SHIP_Y = 108;
const STARS = [[12, 20], [31, 66], [48, 9], [67, 84], [80, 38], [97, 57], [113, 14], [126, 92], [141, 47], [152, 73], [22, 97], [58, 50]];

class Ships {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.over = false;
    this.x = W / 2;
    this.safe = 0; // ticks sin recibir daño después de perder una vida
    this.t = 0;
    this._wave();
  }

  _wave() {
    this.aliens = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) this.aliens.push({ x: 16 + i * 14, y: 12 + Math.min(this.wave - 1, 4) * 5 + j * 11, type: Math.ceil(j / 2) });
    this.total = this.aliens.length;
    this.dx = 1;
    this.wait = 0;
    this.shot = null; // un disparo propio a la vez
    this.bombs = [];
    this.booms = [];
  }

  tick({ left, right, fire, pressed = [] }) {
    if (this.over) return;
    this.t++;
    if (this.safe > 0) this.safe--;
    this.booms = this.booms.filter((b) => --b.t > 0);
    this.x = clamp(this.x + ((right ? 1 : 0) - (left ? 1 : 0)) * 1.6, 6, W - 6);
    if ((fire || pressed.includes('fire')) && !this.shot) this.shot = { x: Math.round(this.x), y: SHIP_Y - 3 };

    // El grupo avanza de a saltos, más rápido cuantos menos quedan
    if (++this.wait >= Math.max(3, Math.round(34 * this.aliens.length / this.total) - this.wave * 2)) {
      this.wait = 0;
      this.step = !this.step;
      const edge = this.aliens.some((a) => a.x + this.dx * 3 < 3 || a.x + 8 + this.dx * 3 > W - 3);
      if (edge) { this.dx = -this.dx; for (const a of this.aliens) a.y += 5; } else for (const a of this.aliens) a.x += this.dx * 3;
    }
    if (this.shot) {
      this.shot.y -= 3;
      const s = this.shot, hit = this.aliens.findIndex((a) => s.x >= a.x - 1 && s.x <= a.x + 8 && s.y <= a.y + 6 && s.y + 4 >= a.y);
      if (hit >= 0) {
        const [a] = this.aliens.splice(hit, 1);
        this.score += ALIEN[a.type][2];
        this.booms.push({ x: a.x + 4, y: a.y + 3, t: 14 });
        this.shot = null;
      } else if (s.y < -4) this.shot = null;
    }
    if (this.aliens.length && this.bombs.length < 2 + Math.min(3, this.wave) && this.rnd() < 0.012 + this.wave * 0.004) {
      const a = this.aliens[Math.floor(this.rnd() * this.aliens.length)];
      this.bombs.push({ x: a.x + 4, y: a.y + 7 });
    }
    for (const b of this.bombs) b.y += 0.9 + this.wave * 0.08;
    const struck = !this.safe && this.bombs.find((b) => Math.abs(b.x - this.x) <= 5 && b.y + 3 >= SHIP_Y && b.y <= SHIP_Y + 6);
    this.bombs = this.bombs.filter((b) => b.y < H && b !== struck);
    if (struck) {
      this.lives--;
      this.booms.push({ x: this.x, y: SHIP_Y + 3, t: 20 });
      this.bombs = [];
      this.safe = 90;
      if (this.lives <= 0) this.over = true;
    }
    if (this.aliens.some((a) => a.y + 6 >= SHIP_Y)) this.over = true; // llegaron abajo
    if (!this.aliens.length) { this.wave++; this.score += 100; this._wave(); }
  }

  draw(c) {
    box(c, 0, 0, W, H, '#10102a');
    STARS.forEach(([x, y], i) => box(c, x, (y + Math.floor(this.t / (i % 2 ? 12 : 20))) % H, 1, 1, i % 3 ? '#4a4a86' : '#a5a8dc'));
    box(c, 0, H - 4, W, 1, '#3a3a78');
    for (const a of this.aliens) sprite(c, a.x, a.y + (this.step ? 1 : 0), ALIEN[a.type][0], { a: ALIEN[a.type][1], w: INK });
    if (this.shot) { box(c, this.shot.x, this.shot.y, 1, 4, '#ffe08a'); }
    for (const b of this.bombs) { box(c, b.x, b.y, 1, 3, '#f0626a'); box(c, b.x + (Math.floor(this.t / 6) % 2 ? 1 : -1), b.y + 1, 1, 1, '#f0626a'); }
    if (!this.over && (!this.safe || Math.floor(this.safe / 6) % 2)) sprite(c, Math.round(this.x) - 4, SHIP_Y, SHIP, { l: '#cfe8f2', b: '#78a8dc', w: '#ffd166', r: '#f0626a' });
    for (const b of this.booms) {
      const r = b.t > 9 ? 2 : b.t > 4 ? 4 : 5;
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) box(c, b.x + dx * r, b.y + dy * r, b.t > 4 ? 2 : 1, b.t > 4 ? 2 : 1, b.t > 9 ? '#ffe08a' : '#f4a04c');
    }
  }
}
