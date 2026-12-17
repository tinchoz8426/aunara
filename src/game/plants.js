// Plantas en pixel art. Cada especie se arma hoja por hoja (curva, ancho y nervadura) sobre su maceta.
// La luz viene de arriba a la izquierda. drawPlant(c, especie, cx, by): centro y base en píxeles.
import { INK, OAK, SHADOW } from './furniture.js';

// Verdes, de la separación entre hojas (0) a la punta con luz (4); r: nervadura; o: contorno
const G = { o: '#152b33', 0: '#1c4139', 1: '#27613f', 2: '#388744', 3: '#5cac48', 4: '#9bd058', r: '#a9d873' };
const DEEP = { o: '#132738', 0: '#173a40', 1: '#1f5548', 2: '#2c7550', 3: '#4a9a58', 4: '#82c46a', r: '#93cf80' };
const LIME = { o: '#1d3a30', 0: '#2c5a34', 1: '#43813a', 2: '#6ba93f', 3: '#9dcb4c', 4: '#d3e678', r: '#e0ee96' };
const BLUE = { o: '#1b2f45', 0: '#28505a', 1: '#3a7470', 2: '#58998a', 3: '#86bfa2', 4: '#c2e2bd', r: '#c2e2bd' };
const WINE = { o: '#2a1736', 0: '#4a2148', 1: '#6f2d58', 2: '#2c7550', 3: '#4a9a58', 4: '#82c46a', r: '#f09ab0' };

const POTS = { // [sombra, medio, luz, borde]
  terra: ['#8a3f3c', '#b95f45', '#dd8a5c', '#eba774'], white: ['#a9a6bf', '#d9d7e2', '#f4f2f2', '#ffffff'],
  gray: ['#5b5f7c', '#8287a0', '#a9aebf', '#c6cad5'], blue: ['#27437f', '#3b68ae', '#6f9fd6', '#a0c8ea'],
  mustard: ['#a9682f', '#d99a3f', '#f3c363', '#ffe08a'], basket: ['#7d4a3a', '#b67e4f', '#d9a868', '#ecc88c'],
  dark: ['#26273f', '#3d4060', '#5f6486', '#8188a6'], rose: ['#9a4a68', '#cf7a8c', '#eda6a8', '#f9cbbf'],
};

class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  set(x, y, col) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = col; }
  rect(x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col); }
  outline(col) {
    const s = this.d.slice(), { w, h } = this;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (s[y * w + x]) continue;
      if ((x && s[y * w + x - 1]) || (x < w - 1 && s[y * w + x + 1]) || (y && s[(y - 1) * w + x]) || (y < h - 1 && s[(y + 1) * w + x])) this.d[y * w + x] = col;
    }
  }
}

const WIDTH = { // ancho relativo a lo largo de la hoja (0: base, 1: punta)
  lance: (t) => Math.sin(Math.PI * Math.pow(t, 0.75)) ** 0.8,
  oval: (t) => Math.sin(Math.PI * t) ** 0.55,
  strap: (t) => Math.min(1, 0.6 + t) * Math.min(1, (1 - t) * 3) ** 0.7,
  heart: (t) => (t < 0.28 ? Math.sqrt(t / 0.28) : Math.cos(((t - 0.28) / 0.72) * Math.PI / 2) ** 0.75),
};
/**
 * Hoja sobre la curva a → m → z. w: medio ancho. dim: cuántos tonos baja (hojas de atrás).
 * edge: color del borde · cuts: cortes de monstera · veins: nervaduras laterales
 */
function leaf(b, a, m, z, w, P, { shape = 'lance', dim = 0, rib = true, edge, cuts, veins, under } = {}) {
  const N = 28, pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    pts.push([u * u * a[0] + 2 * u * t * m[0] + t * t * z[0], u * u * a[1] + 2 * u * t * m[1] + t * t * z[1], t]);
  }
  const len = Math.hypot(z[0] - a[0], z[1] - a[1]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), fill = [];
  for (let y = Math.floor(Math.min(...ys) - w - 2); y <= Math.max(...ys) + w + 2; y++) {
    for (let x = Math.floor(Math.min(...xs) - w - 2); x <= Math.max(...xs) + w + 2; x++) {
      let best = 1e9, k = 0;
      for (let i = 0; i <= N; i++) { const d = (x + 0.5 - pts[i][0]) ** 2 + (y + 0.5 - pts[i][1]) ** 2; if (d < best) { best = d; k = i; } }
      const d = Math.sqrt(best), t = pts[k][2], half = Math.max(0.55, w * WIDTH[shape](t));
      if (d > half + 1) continue;
      if (cuts && d > half * 0.5 && t > 0.16 && t < 0.9 && Math.floor(t * len + d * 0.6) % 4 === 0) continue; // corte: se ve lo de atrás
      if (d > half) { if (w > 1) b.set(x, y, P[0]); continue; }
      const q = pts[Math.min(N, k + 1)], p = pts[Math.max(0, k - 1)], tx = q[0] - p[0], ty = q[1] - p[1];
      const vx = x + 0.5 - pts[k][0], vy = y + 0.5 - pts[k][1], side = Math.sign(tx * vy - ty * vx) || 1;
      const l = Math.hypot(tx, ty) || 1, lit = side * (-ty - tx * -1) / l * -1 > 0; // ¿la normal de este lado mira a la luz?
      let tone;
      if (w < 1.3) tone = t < 0.3 ? 1 : t < 0.7 ? 2 : 3;
      else {
        tone = lit ? (t < 0.22 ? 2 : t > 0.5 && d > half * 0.35 ? 4 : 3) : (t < 0.4 ? 1 : 2);
        if (veins && d > 0.8 && d < half - 0.6 && Math.floor(t * len - d * 0.7 + 40) % veins === 0) tone = Math.max(1, tone - 1);
      }
      let col = P[Math.max(0, tone - dim)];
      if (under && !lit) col = P[1];
      if (rib && w >= 1.8 && d < 0.56 && t > 0.06 && t < 0.88) col = dim ? P[3] : P.r;
      if (edge && d > half - 1 && w >= 1.5) col = dim ? edge[1] : edge[0];
      fill.push([x, y, col]);
    }
  }
  for (const f of fill) b.set(...f);
}
function stem(b, a, m, z, col, lit) {
  let px = null;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, u = 1 - t, x = Math.floor(u * u * a[0] + 2 * u * t * m[0] + t * t * z[0]), y = Math.floor(u * u * a[1] + 2 * u * t * m[1] + t * t * z[1]);
    if (px && px[0] === x && px[1] === y) continue;
    px = [x, y]; b.set(x, y, t > 0.55 && lit ? lit : col);
  }
}
// Maceta: se angosta hacia abajo, con boca, luz a la izquierda y sombra a la derecha
function pot(b, cx, by, w, h, style, legs = 0) {
  const [d, m, l, r] = POTS[style], top = by - h - legs;
  if (legs) for (const s of [-1, 1]) { const x = Math.round(cx + s * (w / 2 - 3) - 1); b.rect(x, by - legs - 1, 2, legs + 1, OAK[2]); b.rect(x, by - legs - 1, 1, legs + 1, OAK[3]); }
  for (let j = 2; j < h; j++) {
    const ins = Math.floor((j - 1) * (style === 'basket' ? 0.15 : 0.3) + 0.6), x0 = Math.round(cx - w / 2) + ins, ww = w - ins * 2;
    for (let i = 0; i < ww; i++) {
      let col = i < 2 ? l : i >= ww - Math.ceil(ww * 0.28) ? d : m;
      if (style === 'basket') col = (Math.floor((i + (j % 4 < 2 ? 0 : 2)) / 2) % 2 ? (i > ww * 0.65 ? d : m) : (i > ww * 0.65 ? m : l));
      if (j === 2) col = d;
      b.set(x0 + i, top + j, col);
    }
  }
  const x = Math.round(cx - w / 2);
  b.rect(x, top, w, 2, m); b.rect(x, top, w, 1, r); b.rect(x + w - 3, top + 1, 3, 1, d); b.rect(x, top + 1, 2, 1, l);
  if (style === 'white' || style === 'blue') b.rect(x + 2, top + Math.floor(h * 0.55) + 1, w - 4, 1, style === 'white' ? '#6f9fd6' : '#a0c8ea'); // guarda
  return top;
}
// Copa: manojos redondos, cada uno con luz arriba a la izquierda, sombra abajo y algunas hojitas marcadas
function crown(b, blobs, P) {
  blobs.forEach(([x, y, r], k) => {
    for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++) {
      const q = i * i + j * j;
      if (q >= (r + 1) * (r + 1)) continue;
      if (q > r * r + 1) { b.set(x + i, y + j, P[0]); continue; }
      const v = -(i + j * 1.3) / r;
      b.set(x + i, y + j, P[v > 0.75 ? 4 : v > -0.1 ? 3 : v > -0.95 ? 2 : 1]);
    }
    for (const [i, j, t] of [[-1, 0, 2], [1, -2, 4], [2, 1, 1], [-2, 2, 1], [0, 2, 3]]) { // hojitas en V
      const X = x + i + (k % 2 ? 0 : 1), Y = y + j;
      if (i * i + j * j < r * r) { b.set(X, Y, P[t]); b.set(X + 1, Y + 1, P[t]); b.set(X - 1, Y + 1, P[t]); }
    }
  });
}
const flower = (b, x, y, col, mid) => { for (const [i, j] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) b.set(x + i, y + j, col); b.set(x, y, mid); };

// ---------- Especies ----------
const BIG = { // 32x32, la base de la maceta en la última fila
  monstera(b) {
    const t = pot(b, 16, 31, 14, 9, 'white');
    const H = { shape: 'heart', cuts: true };
    for (const [x, y] of [[16, 9], [6, 17], [26, 17], [11, 11], [22, 10]]) stem(b, [16, t], [16, y + 6], [x, y], G[1], G[2]);
    leaf(b, [17, 9], [17, 5], [15, 0], 4.2, G, { ...H, dim: 1 });
    leaf(b, [8, 16], [4, 16], [1, 20], 3.2, G, H);
    leaf(b, [24, 16], [28, 16], [31, 20], 3.2, G, H);
    leaf(b, [12, 12], [8, 8], [2, 7], 4.6, G, H);
    leaf(b, [20, 11], [25, 8], [30, 8], 4.4, G, H);
    leaf(b, [16, 12], [16, 16], [17, 22], 4, G, H);
  },
  palma(b) {
    const t = pot(b, 16, 31, 13, 9, 'basket');
    for (const x of [14, 16, 18]) { b.rect(x, t - 7, 1, 7, x === 14 ? '#b3a35a' : '#7c8a45'); b.set(x, t - 3, '#5b6b3a'); }
    const frond = (z, m, n, dim) => {
      const a = [16, t - 6];
      for (let i = 4; i <= n; i++) {
        const s = i / n, u = 1 - s, x = u * u * a[0] + 2 * u * s * m[0] + s * s * z[0], y = u * u * a[1] + 2 * u * s * m[1] + s * s * z[1];
        const dir = Math.sign(z[0] - a[0]) || 1, len = 5.5 * Math.sin(Math.PI * Math.min(0.97, s * 0.8 + 0.12));
        for (const up of [1, 0]) for (let k = 1; k <= len; k++) {
          const X = x + dir * k * (up ? 0.75 : 0.35), Y = y + (up ? -k * 0.55 : k * 0.95);
          b.set(X, Y, G[Math.max(0, (up ? (k > len - 2 ? 4 : 3) : (k > len - 2 ? 3 : i % 2 ? 1 : 2)) - dim)]);
        }
      }
      stem(b, a, m, z, G[dim ? 1 : 3], G[dim ? 2 : 4]);
    };
    frond([8, 2], [13, 4], 11, 1); frond([24, 2], [19, 4], 11, 1);
    frond([1, 17], [7, 5], 12, 0); frond([31, 17], [25, 5], 12, 0);
    frond([3, 8], [10, 4], 11, 0); frond([29, 8], [22, 4], 11, 0); frond([17, 1], [15, 6], 8, 0);
  },
  sansevieria(b) {
    const t = pot(b, 16, 31, 14, 9, 'dark', 0), Y = ['#e8d46a', '#a9a84e'];
    const L = [[12, 9, 6, 2.7, 1], [20, 24, 5, 2.7, 1], [16, 16, 1, 2.9, 1], [12, 5, 12, 2.4, 0], [20, 27, 11, 2.4, 0], [14, 12, 4, 2.9, 0], [18, 20, 7, 2.9, 0], [16, 16, 14, 2.5, 0]];
    for (const [x, z, y, w, dim] of L) leaf(b, [x, t + 1], [(x + z) / 2 + (x < 16 ? 1 : -1), (t + y) / 2], [z, y], w, DEEP, { shape: 'strap', dim, edge: Y, rib: false, veins: 4 });
    pot(b, 16, 31, 14, 9, 'dark');
  },
  ficus(b) {
    const t = pot(b, 16, 31, 13, 9, 'blue');
    b.rect(15, t - 8, 3, 8, OAK[2]); b.rect(15, t - 8, 1, 8, OAK[3]); b.rect(17, t - 8, 1, 8, OAK[1]);
    stem(b, [15, t - 4], [12, t - 6], [9, t - 9], OAK[2]); stem(b, [17, t - 4], [20, t - 6], [24, t - 9], OAK[1]);
    crown(b, [[16, 5, 4], [8, 8, 4], [24, 8, 4], [6, 13, 4], [26, 13, 4], [16, 10, 5], [11, 14, 4], [21, 14, 4]], G);
  },
  strelitzia(b) {
    const t = pot(b, 16, 31, 13, 9, 'gray');
    const L = [[10, 2, 3.4, 1], [1, 11, 3.4, 0], [31, 14, 3.2, 0], [17, 3, 3.8, 0]];
    for (const [z, y, w, dim] of L) {
      const s = [16 + (z - 16) * 0.24, t - 4 + (y > 8 ? 1 : -1)];
      stem(b, [16, t], [16, t - 2], s, DEEP[2], DEEP[3]);
      leaf(b, s, [16 + (z - 16) * 0.62, y + 1], [z, y], w, DEEP, { shape: 'oval', dim, veins: 3 });
    }
    stem(b, [18, t - 1], [22, t - 5], [24, 7], DEEP[2], DEEP[3]); // flor ave del paraíso
    b.rect(24, 7, 5, 1, '#c43f4c'); b.rect(24, 8, 3, 1, '#7c2446'); b.set(29, 6, '#c43f4c');
    for (const [x, y, col] of [[24, 6, '#f4a04c'], [24, 5, '#f4a04c'], [23, 4, '#ffd166'], [23, 3, '#ffd166'], [25, 6, '#f4a04c'], [26, 5, '#f4a04c'], [26, 4, '#ffd166'], [27, 3, '#ffd166'], [27, 6, '#4b6fd0'], [28, 5, '#4b6fd0'], [29, 4, '#86a8f0']]) b.set(x, y, col);
  },
  dracaena(b) {
    const t = pot(b, 16, 31, 13, 9, 'mustard');
    const trunk = (x, y) => { b.rect(x, y, 2, t - y, '#b3937a'); b.rect(x + 1, y, 1, t - y, '#75584f'); for (let k = y + 2; k < t; k += 3) b.set(x, k, '#75584f'); };
    trunk(20, 15); trunk(12, 10);
    const tuft = (x, y, list, dim) => { for (const [i, j, e] of list) leaf(b, [x, y], [x + i * 0.6, y + j - 1], [x + i, y + j + e], 1.4, LIME, { dim, rib: false }); };
    tuft(21, 15, [[2, -8, 0], [7, -5, 1], [9, 0, 3], [-5, -4, 2], [-5, 1, 3], [5, 3, 3]], 1);
    tuft(13, 10, [[-5, -7, 0], [5, -7, 0], [0, -9, 0], [-10, -4, 2], [10, -5, 2], [-11, 0, 4], [-6, 3, 4], [5, 2, 4]], 0);
  },
};
const SMALL = { // 18x18
  potus(b) { // colgante
    const t = pot(b, 9, 17, 11, 7, 'white');
    crown(b, [[9, t - 3, 4]], LIME);
    for (const [a, m, z, w, d] of [[[9, t], [8, 3], [5, 2], 2.4, 1], [[9, t], [11, 3], [14, 3], 2.4, 1], [[8, t], [4, 5], [1, 8], 2.3, 0], [[10, t], [14, 6], [17, 9], 2.3, 0], [[9, t - 4], [9, 5], [9, 1], 2.2, 0], [[8, t - 1], [7, 8], [5, 12], 2.2, 0], [[11, t - 1], [12, 9], [13, 14], 2.1, 0]]) leaf(b, a, m, z, w, LIME, { shape: 'heart', dim: d });
  },
  helecho(b) {
    const t = pot(b, 9, 17, 9, 6, 'terra');
    for (const [x, y, mx, my, d] of [[4, 2, 7, 3, 1], [14, 2, 11, 3, 1], [9, 0, 9, 4, 1], [0, 10, 3, 3, 0], [17, 10, 15, 3, 0], [2, 5, 5, 4, 0], [16, 5, 13, 4, 0], [5, 12, 6, 7, 0], [13, 12, 12, 7, 0]]) {
      for (let i = 2; i <= 9; i++) {
        const s = i / 9, u = 1 - s, X = u * u * 9 + 2 * u * s * mx + s * s * x, Y = u * u * t + 2 * u * s * my + s * s * y;
        b.set(X, Y, G[3 - d]); b.set(X, Y - 1, G[(i % 2 ? 4 : 3) - d]); b.set(X, Y + 1, G[i % 2 ? 0 : 2 - d]);
      }
    }
  },
  suculenta(b) { // roseta
    const t = pot(b, 9, 17, 11, 6, 'rose'), y = t - 4;
    for (const [i, j, d] of [[-8, 1, 1], [8, 1, 1], [-6, -4, 1], [6, -4, 1], [0, -7, 1], [-5, 4, 0], [5, 4, 0], [-4, -2, 0], [4, -2, 0], [0, 4, 0]]) leaf(b, [9 + i * 0.15, y + j * 0.15], [9 + i * 0.6, y + j * 0.6], [9 + i, y + j], 2.1, BLUE, { shape: 'oval', dim: d, rib: false });
    b.rect(8, y - 2, 3, 3, BLUE[0]); b.rect(8, y - 2, 2, 2, BLUE[4]); b.set(9, y - 1, '#f0a6b8');
    for (const [i, j] of [[-8, 1], [8, 1], [-6, -4], [6, -4], [0, -6]]) b.set(9 + i * 0.9, y + j * 0.9, '#f0a6b8');
  },
  cactus(b) {
    const t = pot(b, 9, 17, 9, 6, 'mustard');
    const arm = (x, y, w, h) => { b.rect(x, y + 1, w, h - 1, DEEP[2]); b.rect(x + 1, y, w - 2, 1, DEEP[3]); b.rect(x, y + 1, 1, h - 2, DEEP[3]); b.rect(x + w - 1, y + 2, 1, h - 2, DEEP[1]); };
    arm(6, 2, 6, t - 2); b.rect(8, 3, 1, t - 4, DEEP[1]); b.rect(9, 3, 1, t - 4, DEEP[3]);
    arm(2, 5, 3, 4); b.rect(3, 8, 3, 2, DEEP[2]); b.rect(3, 9, 3, 1, DEEP[1]);
    arm(13, 3, 3, 5); b.rect(12, 7, 3, 2, DEEP[2]); b.rect(12, 8, 3, 1, DEEP[1]);
    for (const [x, y] of [[7, 4], [7, 7], [10, 5], [10, 8], [3, 6], [14, 5]]) b.set(x, y, '#e6efc0');
    flower(b, 9, 1, '#f089b0', '#ffd166');
  },
  lirio(b) { // espatifilo, de flor blanca
    const t = pot(b, 9, 17, 10, 6, 'blue');
    for (const [z, y, w, d] of [[4, 2, 2, 1], [14, 3, 2, 1], [0, 8, 2, 0], [17, 8, 2, 0], [6, 5, 2.1, 0], [12, 6, 2.1, 0]]) leaf(b, [9, t + 1], [9 + (z - 9) * 0.5, y], [z, y], w, DEEP, { shape: 'lance', dim: d });
    for (const [x, y, z] of [[9, 1, 9], [14, 0, 11]]) { stem(b, [z - 1, t], [z, 7], [x, y + 4], DEEP[3]); b.rect(x - 1, y + 1, 3, 3, '#f7f5ee'); b.set(x, y, '#ffffff'); b.set(x + 1, y + 3, '#c5c3d4'); b.set(x, y + 4, '#c5c3d4'); b.rect(x, y + 2, 1, 2, '#ffd166'); }
  },
  calatea(b) { // hojas con nervadura rosa y reverso violeta
    const t = pot(b, 9, 17, 10, 6, 'gray');
    for (const [z, y, w, d] of [[4, 2, 2.2, 1], [14, 2, 2.2, 1], [1, 8, 2.3, 0], [17, 8, 2.3, 0], [9, 1, 2.6, 0]]) leaf(b, [9, t], [9 + (z - 9) * 0.45, Math.min(y, 6) + 1], [z, y], w, WINE, { shape: 'oval', dim: 0, under: d === 1 });
  },
  lavanda(b) {
    const t = pot(b, 9, 17, 10, 6, 'basket');
    for (let k = 0; k < 9; k++) { const x = 1 + k * 2, y = [6, 3, 5, 1, 3, 0, 4, 2, 6][k]; stem(b, [6 + k * 0.75, t], [6 + k * 0.75, t - 3], [x, y + 4], G[k % 2 ? 2 : 3], G[3]);
      for (let j = 0; j < 5; j++) { b.set(x, y + j, j % 2 ? '#7a58b8' : '#a884e0'); if (j && j < 4) b.set(x + 1, y + j, j % 2 ? '#5b3f94' : '#7a58b8'); } b.set(x, y, '#d3baf5'); }
    for (const x of [5, 7, 10, 12]) { b.rect(x, t - 3, 1, 3, G[2]); b.set(x, t - 4, G[4]); }
  },
  geranio(b) {
    const t = pot(b, 9, 17, 10, 6, 'terra');
    crown(b, [[5, 7, 4], [13, 7, 4], [9, 5, 4], [9, 9, 3]], G);
    for (const [x, y] of [[4, 4], [10, 2], [14, 6], [8, 7]]) { b.rect(x - 1, y - 1, 4, 3, '#b8324e'); b.rect(x - 1, y - 1, 3, 2, '#e5566a'); b.rect(x - 1, y - 1, 2, 1, '#ff9a9a'); b.set(x + 1, y, '#ffd166'); }
  },
};
// Chiquita, para apoyar en un escritorio (entra en 16x16): pilea, de hojas redondas
SMALL.pilea = (b) => {
  const t = pot(b, 9, 17, 9, 6, 'terra');
  for (const [x, y, w, d] of [[6, 7, 1.6, 1], [12, 7, 1.6, 1], [4, 9, 1.6, 0], [14, 9, 1.6, 0], [9, 6, 1.7, 0], [7, 10, 1.6, 0], [11, 10, 1.6, 0]]) {
    stem(b, [9, t], [9, t - 2], [x, y + 2], G[1]);
    leaf(b, [x - 1.6, y + 1.2], [x, y], [x + 1.6, y - 1.2], w, G, { shape: 'oval', dim: d, rib: false });
    if (!d) b.set(x - 1, y - 1, G[4]);
  }
};
export const BIG_PLANTS = Object.keys(BIG);
export const SMALL_PLANTS = Object.keys(SMALL);

const cache = new Map();
function sprite(kind) {
  if (!cache.has(kind)) {
    const big = kind in BIG, s = big ? 34 : 20, b = new Pix(s - 2, s - 2);
    (BIG[kind] ?? SMALL[kind])(b);
    const o = new Pix(s, s); // 1 px de margen para el contorno
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) o.d[(y + 1) * s + x + 1] = b.d[y * b.w + x];
    o.outline(INK);
    const cv = document.createElement('canvas'); cv.width = s; cv.height = s;
    const c = cv.getContext('2d');
    o.d.forEach((col, i) => { if (col) { c.fillStyle = col; c.fillRect(i % s, Math.floor(i / s), 1, 1); } });
    cache.set(kind, cv);
  }
  return cache.get(kind);
}

/** Dibuja una planta con el centro de la base en (cx, by). ground: con sombra en el piso. */
export function drawPlant(c, kind, cx, by, ground = true) {
  const s = sprite(kind), w = s.width === 34 ? 12 : 9;
  if (ground) { c.fillStyle = SHADOW; c.fillRect(cx - w / 2 + 1, by - 1, w + 1, 2); }
  c.drawImage(s, Math.round(cx - s.width / 2), Math.round(by - s.height) + 1);
}
