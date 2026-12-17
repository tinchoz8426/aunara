// Cafetería, terraza y objetos sueltos en pixel art: misma madera, metal y luz (arriba a la izquierda) que furniture.js.
// Todas las funciones reciben (c, X, Y, o): esquina del tile en píxeles y el objeto del mapa.
import { INK, OAK, PAL, SHADOW, drawLaptop, oakPanel, oakTop, px } from './furniture.js';
import { garlandBulbs, garlandDrop } from './lighting.js';

export const STEEL = { 1: '#6f7493', 2: '#9499b3', 3: '#bcc1d1', 4: '#dde0e8', 5: '#f5f6f8' };
const STONE = { 1: '#8b86a2', 2: '#b3afc3', 3: '#d2cfdb', 4: '#ebe9ee' };
const GREEN = { o: '#173034', 1: '#23543a', 2: '#33803f', 3: '#57a845', 4: '#93cf55' };
const GLASS = { 1: '#4f8fae', 2: '#74bacd', 3: '#a5dce0', 4: '#dcf5ee' };
const EDGE = '#54303a'; // sombra de una tapa sobre el frente de madera

const size = (o) => [(o.w || 1) * 16, (o.h || 1) * 16];
const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => {
  const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16);
  return Math.round(p + (q - p) * t).toString(16).padStart(2, '0');
}).join('');
// Caja con contorno, luz arriba y a la izquierda, sombra a la derecha y abajo
export function slab(c, x, y, w, h, [dark, mid, light], out = INK) {
  px(c, x, y, w, h, out);
  px(c, x + 1, y + 1, w - 2, h - 2, mid);
  px(c, x + w - 2, y + 1, 1, h - 2, dark);
  px(c, x + 1, y + h - 2, w - 2, 1, dark);
  px(c, x + 1, y + 1, w - 2, 1, light);
  px(c, x + 1, y + 1, 1, h - 2, light);
}
// Elipse pixelada; col es un color o una función (nx, ny) -> color, con nx, ny de -1 a 1
export function ell(c, cx, cy, rx, ry, col) {
  for (let y = Math.floor(cy - ry); y < cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x < cx + rx; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny <= 1) px(c, x, y, 1, 1, typeof col === 'function' ? col(nx, ny) : col);
    }
  }
}
function mug(c, x, y) { // 7x6
  px(c, x, y, 5, 6, INK); px(c, x + 5, y + 1, 2, 4, INK); px(c, x + 5, y + 2, 1, 2, STEEL[2]);
  px(c, x + 1, y + 1, 3, 4, STEEL[5]); px(c, x + 1, y + 1, 3, 1, '#6d4038'); px(c, x + 3, y + 2, 1, 3, STEEL[3]);
}

// ---------- Cafetería ----------
/** Mesada de piedra con puertas de roble. o.l / o.r: sigue otra mesada a ese lado (sin borde). */
export function counter(c, X, Y, o) {
  const [W] = size(o), x0 = X + (o.l ? 0 : 1), x1 = X + W - (o.r ? 0 : 1);
  px(c, X, Y + 15, W, 2, SHADOW);
  px(c, X, Y - 6, W, 22, INK);
  px(c, x0, Y - 5, x1 - x0, 11, STONE[3]);
  px(c, x0, Y - 5, x1 - x0, 1, STONE[4]);
  px(c, x0, Y + 4, x1 - x0, 1, STONE[4]);
  px(c, x0, Y + 5, x1 - x0, 2, STONE[1]);
  if (!o.l) px(c, x0, Y - 5, 1, 10, STONE[4]);
  px(c, x0, Y + 7, x1 - x0, 8, OAK.o);
  for (let x = X; x < X + W; x += 8) {
    const a = Math.max(x, x0), b = Math.min(x + 7, x1);
    oakPanel(c, a, Y + 8, b - a, 6);
    px(c, (x - X) % 16 ? a + 1 : b - 2, Y + 9, 1, 2, PAL.m);
  }
  if (o.sink != null) { // bacha de acero con canilla
    const s = o.sink * 16;
    px(c, s + 1, Y - 3, 14, 7, INK);
    px(c, s + 2, Y - 2, 12, 5, STEEL[2]); px(c, s + 2, Y - 2, 12, 1, STEEL[1]); px(c, s + 2, Y + 2, 12, 1, STEEL[3]);
    px(c, s + 8, Y, 2, 1, INK);
    px(c, s + 6, Y - 8, 4, 7, INK); px(c, s + 7, Y - 7, 2, 5, STEEL[4]); px(c, s + 8, Y - 6, 1, 4, STEEL[2]);
  }
  if (o.cups) { // tazas y azucarera
    mug(c, X + 4, Y - 3); mug(c, X + 13, Y - 3);
    slab(c, X + 37, Y - 5, 7, 8, [STEEL[2], STEEL[4], STEEL[5]]); px(c, X + 38, Y - 4, 5, 1, '#d9584f'); // la del medio es de la radio
  }
}

// Radio de la cafetería (va sobre la mesada): caja de madera, parlante, dial y antena
const RADIO = [
  '.kkkkkkkkkkkkkk.',
  'kllllllllllllllk',
  'krgGgGgGrkkkkkrk',
  'krGgGgGgrkccnkrk',
  'krgGgGgGrkkkkkrk',
  'krGgGgGgrrbrrbrk',
  'krrrrrrrrrrrrrrk',
  'kddddddddddddddk',
  '.kk..........kk.',
];
const RADIO_PAL = { k: INK, l: '#e3925c', r: '#c4673f', d: '#8a4330', g: '#4a3a36', G: '#7d6a62', c: '#f3e6c4', n: '#d9584f', b: '#2b2523' };
export function radio(c, X, Y) {
  const x = X, y = Y - 6;
  px(c, x + 2, y + 9, 13, 1, SHADOW);
  for (const [i, row] of RADIO.entries()) [...row].forEach((ch, j) => { const col = RADIO_PAL[ch]; if (col) px(c, x + j, y + i, 1, 1, col); });
  for (const [ax, ay] of [[13, -1], [13, -2], [12, -3], [12, -4], [11, -5]]) px(c, x + ax, y + ay, 1, 1, STEEL[3]); // antena
  px(c, x + 10, y - 6, 2, 1, INK);
}

export function microwave(c, X, Y, o) {
  counter(c, X, Y, { ...o, w: 1 });
  px(c, X + 2, Y + 2, 13, 1, STONE[2]);
  slab(c, X + 1, Y - 10, 14, 12, [STEEL[1], STEEL[3], STEEL[5]]);
  px(c, X + 3, Y - 8, 7, 8, INK);
  px(c, X + 4, Y - 7, 5, 6, '#3b4468'); px(c, X + 4, Y - 7, 3, 1, '#6f7fae'); px(c, X + 4, Y - 6, 1, 2, '#6f7fae');
  px(c, X + 11, Y - 8, 2, 2, '#57a845');
  px(c, X + 11, Y - 5, 2, 1, STEEL[1]); px(c, X + 11, Y - 3, 2, 1, STEEL[1]);
}

export function coffee(c, X, Y, o) {
  counter(c, X, Y, { ...o, w: 1 });
  px(c, X + 2, Y + 3, 13, 1, STONE[2]);
  slab(c, X + 2, Y - 11, 12, 14, [PAL.a, PAL.b, PAL.e]);
  px(c, X + 3, Y - 10, 10, 2, '#d9584f'); px(c, X + 3, Y - 10, 10, 1, '#f08a6a');
  px(c, X + 4, Y - 7, 4, 1, GLASS[3]); px(c, X + 10, Y - 7, 2, 1, '#ffd166');
  px(c, X + 4, Y - 5, 8, 6, INK); px(c, X + 6, Y - 5, 3, 1, STEEL[3]); // pico
  px(c, X + 6, Y - 3, 4, 4, STEEL[5]); px(c, X + 6, Y - 3, 4, 1, '#6d4038'); px(c, X + 9, Y - 2, 1, 3, STEEL[3]);
  px(c, X + 4, Y + 1, 8, 1, STEEL[2]);
}

export function fridge(c, X, Y) {
  px(c, X + 2, Y + 14, 14, 2, SHADOW);
  const t = Y - 13;
  slab(c, X + 1, t, 14, 28, [STEEL[2], STEEL[4], STEEL[5]]);
  px(c, X + 11, t + 2, 2, 24, STEEL[3]);
  px(c, X + 2, t + 9, 12, 1, INK); px(c, X + 2, t + 10, 11, 1, STEEL[5]);
  px(c, X + 11, t + 3, 1, 4, STEEL[1]); px(c, X + 11, t + 12, 1, 7, STEEL[1]);
  px(c, X + 4, t + 13, 4, 4, '#ffd166'); px(c, X + 4, t + 15, 3, 1, '#b67e4f'); px(c, X + 5, t + 12, 1, 1, '#d9584f'); // nota
  px(c, X + 4, t + 20, 2, 2, '#57a845');
  px(c, X + 2, t + 25, 12, 1, STEEL[1]);
}

export function vending(c, X, Y, o) {
  const cols = o.alt ? ['#243a78', '#3b62ad', '#78a8dc'] : ['#7c2446', '#c43f4c', '#f08a6a'];
  px(c, X + 2, Y + 14, 14, 2, SHADOW);
  const t = Y - 13;
  slab(c, X + 1, t, 14, 28, cols);
  px(c, X + 2, t + 3, 9, 17, INK);
  const snacks = ['#ffd166', '#57a845', '#d9584f', '#f5f6f8', '#78a8dc', '#b58be0'];
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 3; k++) {
      const s = snacks[(r * 2 + k + (o.alt ? 3 : 0)) % 6], x = X + 3 + k * 3 - (k === 2 ? 1 : 0);
      if (k < 2 || r >= 0) { px(c, x, t + 4 + r * 4, 2, 3, s); px(c, x + 1, t + 5 + r * 4, 1, 2, mix(s, INK, 0.3)); }
    }
    px(c, X + 3, t + 7 + r * 4, 7, 1, '#4f5878');
  }
  px(c, X + 12, t + 5, 2, 3, GLASS[3]); px(c, X + 12, t + 9, 2, 1, '#ffd166'); px(c, X + 12, t + 11, 2, 3, INK);
  px(c, X + 3, t + 22, 10, 4, INK); px(c, X + 4, t + 23, 8, 1, '#4f5878');
}

/** Rincón del mate: pava, termo, yerbera y mate con bombilla, sobre la mesada o en su mueble. */
export function mateStation(c, X, Y, o) {
  if (o.counter) counter(c, X, Y, { ...o, w: 1 });
  else {
    px(c, X + 2, Y + 14, 14, 2, SHADOW);
    px(c, X + 1, Y + 4, 14, 11, OAK.o);
    oakPanel(c, X + 2, Y + 6, 12, 8);
    px(c, X + 2, Y + 5, 12, 1, EDGE); px(c, X + 7, Y + 9, 2, 1, PAL.m);
    oakTop(c, X, Y - 5, 16, 11);
  }
  // pava
  px(c, X + 2, Y - 12, 5, 2, INK); px(c, X + 1, Y - 10, 7, 8, INK); px(c, X, Y - 8, 1, 2, INK);
  px(c, X + 2, Y - 9, 5, 6, STEEL[3]); px(c, X + 2, Y - 9, 2, 5, STEEL[5]); px(c, X + 6, Y - 8, 1, 5, STEEL[1]);
  px(c, X + 3, Y - 11, 3, 1, STEEL[2]);
  // termo
  slab(c, X + 10, Y - 12, 5, 11, [GREEN[1], GREEN[2], GREEN[3]]); px(c, X + 11, Y - 11, 3, 2, STEEL[4]); px(c, X + 13, Y - 11, 1, 2, STEEL[2]);
  // yerbera
  px(c, X + 2, Y - 2, 5, 6, INK); px(c, X + 3, Y - 1, 3, 4, '#e8bf4d'); px(c, X + 3, Y, 3, 1, GREEN[2]); px(c, X + 5, Y + 1, 1, 2, OAK[3]);
  // mate con yerba y bombilla
  px(c, X + 8, Y - 2, 6, 5, INK); px(c, X + 9, Y + 3, 4, 1, INK);
  px(c, X + 9, Y - 1, 4, 3, OAK[2]); px(c, X + 9, Y, 1, 2, OAK[4]); px(c, X + 10, Y + 2, 2, 1, OAK[1]); px(c, X + 9, Y - 1, 4, 1, GREEN[3]);
  px(c, X + 12, Y - 4, 1, 3, STEEL[5]); px(c, X + 13, Y - 5, 1, 1, STEEL[5]);
}

// ---------- Mesas ----------
const oakRound = (nx, ny) => {
  const d = nx * nx + ny * ny, l = -(nx + ny);
  if (d > 0.8) return l > 0.15 ? OAK[5] : l < -0.6 ? OAK[3] : OAK[4];
  return OAK[4];
};
export function roundTop(c, cx, cy, r) {
  ell(c, cx + 1, cy + 11, r - 1, 5, SHADOW);
  px(c, cx - 3, cy + 4, 6, 10, OAK.o); px(c, cx - 2, cy + 5, 4, 8, OAK[2]); px(c, cx - 2, cy + 5, 1, 8, OAK[3]);
  ell(c, cx, cy + 3, r + 1, r, OAK.o);
  ell(c, cx, cy + 2, r, r - 1, OAK[2]);
  ell(c, cx, cy, r + 1, r, OAK.o);
  ell(c, cx, cy, r, r - 1, oakRound);
}

export function roundtable(c, X, Y) {
  roundTop(c, X + 16, Y + 14, 12);
  for (const [x, y, w] of [[9, 9, 6], [17, 7, 5], [20, 18, 4], [8, 18, 4]]) px(c, X + x, Y + y, w, 1, OAK[3]);
  mug(c, X + 9, Y + 11);
  px(c, X + 18, Y + 10, 7, 8, INK); px(c, X + 19, Y + 11, 5, 6, '#f6f3ea'); // anotador
  px(c, X + 20, Y + 12, 3, 1, STEEL[2]); px(c, X + 20, Y + 14, 2, 1, STEEL[2]);
}

/** Mesa larga de reuniones, con notebooks y tazas. */
export function meetingTable(c, X, Y, o) {
  const [W, H] = size(o);
  px(c, X + 2, Y + H + 1, W - 2, 2, SHADOW);
  for (const x of [X + 4, X + W - 10]) { px(c, x, Y + H - 4, 6, 6, OAK.o); px(c, x + 1, Y + H - 2, 4, 3, OAK[2]); px(c, x + 1, Y + H - 2, 1, 3, OAK[3]); }
  oakTop(c, X, Y - 6, W, H + 5);
  for (let k = 0; k * 48 < W; k++) { // vetas y uniones de las tablas
    if (k) px(c, X + k * 48, Y - 4, 1, H + 1, OAK[3]);
    for (const [x, y, w] of [[6, 3, 10], [30, 9, 12], [14, 13, 14], [5, 18, 8], [27, 1, 7]]) if (y < H - 6) px(c, X + k * 48 + x, Y + y, w, 1, OAK[3]);
  }
  for (let k = 0; k < Math.floor(W / 48); k++) {
    drawLaptop(c, X + 12 + k * 48, Y - 2);
    mug(c, X + 36 + k * 48, Y + H - 13);
  }
}

/** Mesa del asado: tablones, tabla con carne, platos y botellas. */
export function picnicTable(c, X, Y, o) {
  const [W] = size(o);
  px(c, X + 2, Y + 15, W - 2, 2, SHADOW);
  for (const x of [X + 4, X + W / 2 - 3, X + W - 10]) { px(c, x, Y + 10, 6, 6, OAK.o); px(c, x + 1, Y + 11, 4, 4, OAK[2]); px(c, x + 1, Y + 11, 1, 4, OAK[3]); }
  oakTop(c, X, Y - 3, W, 16);
  for (const y of [1, 5]) px(c, X + 2, Y + y, W - 4, 1, OAK[3]);
  for (let x = 26; x < W - 8; x += 34) { px(c, X + x, Y - 1, 1, 2, OAK[3]); px(c, X + x - 14, Y + 2, 1, 3, OAK[3]); }
  const m = X + W / 2; // tabla con asado
  slab(c, m - 12, Y - 1, 24, 10, [OAK[1], OAK[2], OAK[3]], OAK.o);
  for (const [x, w, a, b] of [[-9, 7, '#7c2f35', '#b4503f'], [0, 4, '#6d4038', '#945c40'], [5, 4, '#7c2f35', '#b4503f']]) {
    px(c, m + x, Y + 2, w, 4, a); px(c, m + x, Y + 2, w - 1, 2, b); px(c, m + x + 1, Y + 2, 2, 1, '#e08a5c');
  }
  for (const x of [12, 40, W - 49, W - 21]) { // platos
    ell(c, X + x + 4.5, Y + 4.5, 4.5, 4.5, INK); ell(c, X + x + 4.5, Y + 4.5, 3.5, 3.5, STEEL[5]);
    px(c, X + x + 3, Y + 3, 3, 3, '#e0b27a'); px(c, X + x + 3, Y + 5, 3, 1, OAK[3]);
  }
  for (const x of [29, W - 34]) { // botellas
    px(c, X + x + 1, Y - 6, 3, 4, INK); px(c, X + x, Y - 3, 5, 10, INK);
    px(c, X + x + 2, Y - 5, 1, 3, GREEN[3]); px(c, X + x + 1, Y - 2, 3, 8, GREEN[2]); px(c, X + x + 1, Y - 2, 1, 8, GREEN[3]); px(c, X + x + 1, Y + 1, 3, 2, '#f6f3ea');
  }
}

/** Mesa redonda con sombrilla a rayas. */
export function parasol(c, X, Y) {
  roundTop(c, X + 16, Y + 16, 11);
  const cx = X + 16, cy = Y + 8;
  const RED = ['#8a2749', '#c43f4c', '#e8695a'], CREAM = ['#c9b6b4', '#f0e6d8', '#fffaf0'];
  ell(c, cx, cy + 2, 16, 14, 'rgba(27,26,60,0.3)');
  ell(c, cx, cy, 16, 13, INK);
  ell(c, cx, cy, 15, 12, (nx, ny) => {
    const a = ((Math.atan2(ny, nx) / Math.PI + 2.125) * 4) % 8, k = Math.floor(a), f = a - k;
    const pal = k % 2 ? CREAM : RED, d = Math.hypot(nx, ny);
    if (d > 0.9 && nx + ny > 0) return pal[0];                 // volado en sombra
    if (nx + ny > 0.75 && f > 0.2) return pal[0];
    return nx + ny < -0.35 && d < 0.9 ? pal[2] : pal[1];
  });
  ell(c, cx, cy, 2.5, 2.5, INK); px(c, cx - 1, cy - 1, 2, 2, '#ffd166');
}

// ---------- Terraza ----------
/** Escalera: escalones de piedra, más claros cuanto más altos. o.up: sube hacia la derecha. */
export function stairs(c, X, Y, o) {
  const [W, H] = size(o), n = 8, s = W / n;
  px(c, X, Y, W, H, INK);
  for (let i = 0; i < n; i++) {
    const t = (o.up ? i : n - 1 - i) / (n - 1), x = X + i * s;
    const base = mix('#5d5a7c', STONE[3], t);
    px(c, x, Y + 4, s, H - 8, base);
    px(c, o.up ? x : x + s - 1, Y + 4, 1, H - 8, mix(base, '#2e2b4a', 0.55)); // contrahuella
    px(c, o.up ? x + 1 : x + s - 2, Y + 4, 1, H - 8, mix(base, '#fff6e0', 0.45)); // canto con luz
  }
  for (const y of [Y, Y + H - 4]) { // barandas de acero
    px(c, X, y, W, 4, INK); px(c, X, y + 1, W, 1, STEEL[4]); px(c, X, y + 2, W, 1, STEEL[2]);
    for (const x of [X + 1, X + W / 2 - 1, X + W - 3]) px(c, x, y + 1, 2, 2, STEEL[5]);
  }
  const d = o.up ? 1 : -1, ay = Y + H / 2;
  const at = (k) => X + W / 2 + d * k - (d < 0 ? 1 : 0);
  for (let k = -6; k <= 5; k++) {
    const r = k < 0 ? 1 : 5 - k;
    px(c, at(k), ay - r - 1, 1, r * 2 + 3, INK);
  }
  for (let k = -5; k <= 4; k++) { const r = k < 0 ? 0 : 4 - k; px(c, at(k), ay - r, 1, r * 2 + 1, '#ffd166'); px(c, at(k), ay + r, 1, 1, '#d99a3f'); }
}

/** Cartel de la terraza (sol y flecha) sobre la cara de la pared. */
export function sign(c, X, Y, o) {
  const [W] = size(o), y = Y + 3;
  slab(c, X + 3, y, W - 6, 12, ['#1c5a68', '#2a8a86', '#62c3a5']);
  ell(c, X + 11, y + 6, 3, 3, '#ffd166');
  for (const [a, b] of [[0, -4], [0, 4], [-4, 0], [4, 0]]) px(c, X + 10 + a + (a > 0 ? 1 : 0), y + 5 + b + (b > 0 ? 1 : 0), 1, 1, '#ffd166');
  px(c, X + 17, y + 5, 7, 2, '#f6f3ea'); px(c, X + 22, y + 3, 1, 6, '#f6f3ea'); px(c, X + 23, y + 4, 1, 4, '#f6f3ea'); px(c, X + 24, y + 5, 1, 2, '#f6f3ea');
}

/** Baranda de vidrio entre bordes de piedra, con postes de acero cada 2 tiles. */
export function rail(c, X, Y, o) {
  const [W, H] = size(o);
  if (H === 16) {
    px(c, X, Y, W, 16, INK);
    px(c, X, Y, W, 2, STONE[2]); px(c, X, Y, W, 1, STONE[3]);
    px(c, X, Y + 3, W, 9, GLASS[2]); px(c, X, Y + 3, W, 1, GLASS[4]); px(c, X, Y + 10, W, 2, GLASS[1]);
    for (let x = 0; x < W; x += 16) for (let k = 0; k < 5; k++) { px(c, X + x + 9 - k, Y + 4 + k, 2, 1, GLASS[3]); px(c, X + x + 13 - k, Y + 4 + k, 1, 1, GLASS[3]); }
    px(c, X, Y + 13, W, 3, STONE[2]); px(c, X, Y + 13, W, 1, STONE[4]); px(c, X, Y + 15, W, 1, STONE[1]);
    for (let x = 0; x < W; x += 32) { px(c, X + x, Y + 1, 4, 13, INK); px(c, X + x + 1, Y + 2, 2, 11, STEEL[3]); px(c, X + x + 1, Y + 2, 1, 11, STEEL[5]); }
    return;
  }
  px(c, X, Y, 16, H, INK);
  px(c, X, Y, 4, H, STONE[3]); px(c, X, Y, 1, H, STONE[4]); px(c, X + 3, Y, 1, H, STONE[2]);
  px(c, X + 5, Y, 6, H, GLASS[2]); px(c, X + 5, Y, 1, H, GLASS[4]); px(c, X + 10, Y, 1, H, GLASS[1]);
  for (let y = 0; y < H; y += 16) for (let k = 0; k < 4; k++) px(c, X + 9 - k, Y + y + 6 + k, 1, 2, GLASS[3]);
  px(c, X + 12, Y, 4, H, STONE[2]); px(c, X + 12, Y, 1, H, STONE[4]); px(c, X + 15, Y, 1, H, STONE[1]);
  for (let y = 16; y < H; y += 32) { px(c, X + 3, Y + y, 10, 4, INK); px(c, X + 4, Y + y + 1, 8, 2, STEEL[3]); px(c, X + 4, Y + y + 1, 8, 1, STEEL[5]); }
}

/** Guirnalda de luces: cable que cuelga de los postes de la baranda. Los focos se prenden en lighting.js. */
export function garland(c, X, Y, o) {
  const [W] = size(o);
  for (let i = 0; i < W; i++) px(c, X + i, Y + garlandDrop(i), 1, 1, INK);
  for (const [x, y] of garlandBulbs(o)) { px(c, x, y, 2, 2, '#e9dcb4'); px(c, x, y, 1, 1, '#fffaf0'); }
}

/** Farol de jardín: poste de acero con vidrio. */
export function lantern(c, X, Y) {
  ell(c, X + 9, Y + 14, 4, 1.5, SHADOW);
  px(c, X + 5, Y + 12, 6, 3, INK); px(c, X + 6, Y + 13, 4, 1, STEEL[2]); px(c, X + 6, Y + 13, 1, 1, STEEL[4]);
  px(c, X + 6, Y + 2, 4, 11, INK); px(c, X + 7, Y + 2, 2, 11, STEEL[2]); px(c, X + 7, Y + 2, 1, 11, STEEL[4]);
  px(c, X + 5, Y - 4, 6, 7, INK); px(c, X + 6, Y - 3, 4, 5, GLASS[3]); px(c, X + 6, Y - 3, 1, 5, GLASS[4]); px(c, X + 9, Y - 3, 1, 5, GLASS[2]);
  px(c, X + 4, Y - 6, 8, 2, INK); px(c, X + 5, Y - 5, 6, 1, STEEL[3]); px(c, X + 5, Y - 5, 2, 1, STEEL[5]); px(c, X + 7, Y - 7, 2, 1, INK);
}

/** Cantero de roble con arbustos y flores. */
export function planter(c, X, Y, o) {
  const [W] = size(o), n = W / 8;
  px(c, X + 2, Y + 14, W - 2, 2, SHADOW);
  px(c, X, Y + 6, W, 9, OAK.o);
  for (let x = 0; x < W; x += 16) oakPanel(c, X + x + (x ? 0 : 1), Y + 8, 15 - (x ? 0 : 1), 6);
  px(c, X + 1, Y + 7, W - 2, 1, OAK[5]);
  const bush = Array.from({ length: n }, (_, k) => [X + 4.5 + k * (W - 9) / (n - 1), Y + 4.5 + (k % 2)]);
  for (const [x, y] of bush) ell(c, x, y, 6, 5.5, GREEN.o);
  for (const [x, y] of bush) ell(c, x, y, 5, 4.5, (nx, ny) => (ny > 0.55 ? GREEN[1] : nx + ny < -0.5 ? GREEN[3] : GREEN[2]));
  bush.forEach(([bx, by], k) => {
    const x = Math.floor(bx), y = Math.floor(by);
    for (const [a, b, g] of [[-2, -3, 4], [-3, 0, 3], [1, -1, 3], [-1, 2, 2], [2, 2, 3], [3, -1, 1], [0, 1, 1]]) { px(c, x + a, y + b, 2, 1, GREEN[g]); px(c, x + a + 1, y + b + 1, 1, 1, GREEN[Math.max(1, g - 2)]); }
    if (k % 2) return;
    const f = ['#f089b0', '#ffd166', '#f6f3ea'][(k / 2) % 3], m = f === '#ffd166' ? '#c9663f' : '#ffd166';
    const fx = x + 1, fy = y - 1 + (k % 4 ? 1 : 0);
    px(c, fx, fy - 1, 1, 3, f); px(c, fx - 1, fy, 3, 1, f); px(c, fx, fy, 1, 1, m);
  });
}

/** Parrilla de ladrillo con chimenea, brasas y chorizos. */
export function grill(c, X, Y, o) {
  const [W] = size(o), B = { o: '#3b1c33', 1: '#70304a', 2: '#a04a48', 3: '#bd6650', 4: '#d98c66' };
  const bricks = (x, y, w, h) => {
    px(c, x, y, w, h, B[1]);
    for (let r = 0; r * 4 < h; r++) {
      for (let k = r % 2 ? -4 : 0; k < w; k += 8) {
        const a = Math.max(0, k), b = Math.min(w, k + 7), hh = Math.min(3, h - r * 4);
        if (b <= a) continue;
        const lit = (r * 3 + k / 4) % 5 === 1;
        px(c, x + a, y + r * 4, b - a, hh, lit ? B[3] : B[2]); px(c, x + a, y + r * 4, b - a, 1, lit ? B[4] : B[3]);
      }
    }
  };
  const t = Y - 10;
  px(c, X + 2, Y + 14, W - 2, 2, SHADOW);
  px(c, X + W / 2 - 8, t - 9, 16, 10, B.o); bricks(X + W / 2 - 7, t - 7, 14, 7); // chimenea
  px(c, X + W / 2 - 9, t - 10, 18, 4, B.o); px(c, X + W / 2 - 8, t - 9, 16, 2, STONE[2]); px(c, X + W / 2 - 8, t - 9, 16, 1, STONE[4]);
  px(c, X, t, W, 25, B.o); bricks(X + 1, t + 4, W - 2, 20);
  px(c, X, t, W, 4, B.o); px(c, X + 1, t + 1, W - 2, 2, STONE[2]); px(c, X + 1, t + 1, W - 2, 1, STONE[4]);
  // boca con fuego
  px(c, X + 4, Y - 4, W - 8, 15, B.o); px(c, X + 5, Y - 3, W - 10, 13, '#2a1a30');
  px(c, X + 5, Y + 7, W - 10, 3, '#7c2446'); // brasas
  for (let i = 0; i * 5 < W - 14; i++) {
    const x = X + 6 + i * 5, y = Y + 7 + (i % 2);
    px(c, x, y, 4, 2, '#d9584f'); px(c, x + 1, y, 2, 1, i % 3 === 1 ? '#ffe08a' : '#f4a04c');
    if (i % 3 === 1) px(c, x + 1, Y + 6, 1, 1, '#f4a04c');
  }
  px(c, X + 5, Y + 4, W - 10, 1, STEEL[3]); px(c, X + 5, Y + 5, W - 10, 1, INK); // reja
  for (let i = 0; i < 4; i++) { // chorizos sobre la reja
    const x = X + 6 + i * 9, [m, l] = i % 2 ? ['#945c40', '#c68f5b'] : ['#a3403c', '#e08a5c'];
    px(c, x + 1, Y, 6, 4, '#55203a'); px(c, x, Y + 1, 8, 2, '#55203a');
    px(c, x + 1, Y + 1, 6, 2, m); px(c, x + 2, Y + 1, 3, 1, l);
  }
}

/** Reposera (2 tiles hacia abajo): marco de roble, colchoneta a rayas y almohada. */
export function lounger(c, X, Y) {
  px(c, X + 3, Y + 29, 12, 2, SHADOW); px(c, X + 14, Y + 4, 2, 26, SHADOW);
  px(c, X + 2, Y, 12, 31, OAK.o); px(c, X + 1, Y + 1, 14, 29, OAK.o);
  px(c, X + 2, Y + 1, 12, 29, OAK[3]); px(c, X + 2, Y + 1, 1, 28, OAK[5]); px(c, X + 13, Y + 2, 1, 28, OAK[2]); px(c, X + 2, Y + 29, 12, 1, OAK[2]);
  px(c, X + 3, Y + 2, 10, 27, '#33406f');
  for (let y = 2; y < 28; y++) {
    const blue = Math.floor((y - 2) / 3) % 2;
    px(c, X + 4, Y + y, 8, 1, blue ? '#4b8fd0' : '#f2efe9');
    px(c, X + 4, Y + y, 1, 1, blue ? '#86c0ea' : '#ffffff'); px(c, X + 11, Y + y, 1, 1, blue ? '#3566a8' : '#c5c3d4');
  }
  px(c, X + 4, Y + 11, 8, 1, '#3a4a80'); // quiebre del respaldo
  px(c, X + 2, Y + 1, 12, 7, INK); px(c, X + 3, Y + 2, 10, 5, '#f6f3ea'); px(c, X + 3, Y + 6, 10, 1, '#c5c3d4'); px(c, X + 12, Y + 3, 1, 4, '#c5c3d4');
}

/** Puff: bolsa redonda con costuras; los tonos salen de o.color. */
export function puff(c, X, Y, o) {
  const b = o.color || '#e76f51', dark = mix(b, '#2b2050', 0.42), low = mix(b, '#2b2050', 0.2), hi = mix(b, '#fff0b8', 0.45);
  ell(c, X + 9, Y + 13, 7, 3, SHADOW);
  ell(c, X + 8, Y + 8, 8, 7, mix(b, '#1b1438', 0.75));
  ell(c, X + 8, Y + 8, 7, 6, (nx, ny) => (nx + ny > 0.75 || ny > 0.7 ? dark : nx + ny > 0.2 ? low : nx + ny < -0.75 && nx * nx + ny * ny < 0.85 ? hi : b));
  px(c, X + 7, Y + 5, 3, 2, dark); px(c, X + 7, Y + 5, 2, 1, hi); // botón
  px(c, X + 5, Y + 8, 1, 2, low); px(c, X + 4, Y + 10, 1, 2, low); px(c, X + 10, Y + 8, 1, 2, dark); px(c, X + 11, Y + 10, 1, 2, dark);
}

/** Mesa de ping-pong con red, paletas y pelota. */
export function pingpong(c, X, Y, o) {
  const [W, H] = size(o), T = ['#1d4f7c', '#2d78a6', '#5fb0cb'];
  px(c, X + 3, Y + H - 1, W - 4, 2, SHADOW);
  for (const x of [X + 4, X + W - 8]) { px(c, x, Y + H - 7, 4, 7, INK); px(c, x + 1, Y + H - 6, 2, 5, STEEL[2]); }
  slab(c, X, Y + 1, W, H - 4, T);
  px(c, X + 1, Y + H - 6, W - 2, 2, '#183a63');
  px(c, X + 2, Y + 3, W - 4, 1, '#f6f3ea'); px(c, X + 2, Y + H - 8, W - 4, 1, '#f6f3ea');
  px(c, X + 2, Y + 3, 1, H - 11, '#f6f3ea'); px(c, X + W - 3, Y + 3, 1, H - 11, '#f6f3ea');
  px(c, X + 3, Y + H / 2 - 3, W - 6, 1, '#9fd0de');
  const n = X + W / 2; // red
  px(c, n + 1, Y + 3, 2, H - 8, T[0]);
  px(c, n - 2, Y - 2, 4, H - 1, INK); px(c, n - 1, Y - 1, 2, H - 3, STEEL[3]); px(c, n - 1, Y - 1, 1, H - 3, STEEL[5]);
  for (let y = 2; y < H - 5; y += 3) px(c, n, Y + y, 1, 1, STEEL[1]);
  const bat = (x, y, a, b) => { ell(c, x + 3.5, y + 3.5, 3.5, 3.5, INK); px(c, x + 2, y + 6, 3, 4, INK); ell(c, x + 3.5, y + 3.5, 2.5, 2.5, a); px(c, x + 2, y + 2, 2, 1, b); px(c, x + 3, y + 6, 1, 3, OAK[5]); };
  bat(X + 7, Y + 7, '#c43f4c', '#f08a6a'); bat(X + W - 14, Y + 14, '#3f4670', '#868cab');
  px(c, n - 9, Y + 8, 3, 3, T[0]); px(c, n - 9, Y + 7, 2, 2, '#ffffff');
}

// ---------- Objetos sueltos ----------
/** Lámpara de pie con pantalla de tela. */
export function lamp(c, X, Y) {
  ell(c, X + 9, Y + 14, 5, 2, SHADOW);
  px(c, X + 4, Y + 11, 8, 4, INK); px(c, X + 5, Y + 12, 6, 2, STEEL[1]); px(c, X + 5, Y + 12, 5, 1, STEEL[3]);
  px(c, X + 6, Y + 3, 4, 9, INK); px(c, X + 7, Y + 3, 2, 9, STEEL[2]); px(c, X + 7, Y + 3, 1, 9, STEEL[4]);
  const rows = [[5, 6], [4, 8], [4, 8], [3, 10], [3, 10], [2, 12], [2, 12], [2, 12]];
  rows.forEach(([x, w], i) => { px(c, X + x - 1, Y - 5 + i, w + 2, 1, INK); });
  px(c, X + 4, Y - 6, 8, 1, INK); px(c, X + 1, Y + 3, 14, 1, INK);
  rows.forEach(([x, w], i) => {
    px(c, X + x, Y - 5 + i, w, 1, i > 5 ? '#fff0b0' : '#f7d071');
    px(c, X + x + w - 2, Y - 5 + i, 2, 1, '#d9974a'); px(c, X + x, Y - 5 + i, 2, 1, '#fff0b0');
  });
}

export function rug(c, X, Y, o) {
  const [W, H] = size(o), R = { o: '#3b3d5c', 1: '#5f6383', 2: '#777c9a', 3: '#979cb5', 4: '#c9c6d2' };
  if (!o.round) {
    slab(c, X + 1, Y + 1, W - 2, H - 2, [R[1], R[2], R[3]], R.o); px(c, X + 4, Y + 4, W - 8, H - 8, R[4]); px(c, X + 5, Y + 5, W - 10, H - 10, R[2]);
    return;
  }
  const cx = X + W / 2, cy = Y + H / 2;
  // anillos tejidos de afuera hacia adentro: [cuánto se achica, color]
  for (const [k, col] of [[0, R.o], [1, R[3]], [2, R[2]], [4, R[4]], [6, R[1]], [7, R[2]], [12, R[3]], [13, R[2]], [17, R[1]], [18, R[2]]]) {
    if (H / 2 - k > 2) ell(c, cx, cy, W / 2 - k, H / 2 - k, col);
  }
}

/** Felpudo de goma de la entrada. */
export function mat(c, X, Y, o) {
  const [W, H] = size(o);
  slab(c, X + 2, Y + 2, W - 4, H - 4, [PAL.a, PAL.b, PAL.c]);
  px(c, X + 5, Y + 5, W - 10, H - 10, PAL.a);
  for (let y = 6; y < H - 6; y += 3) { px(c, X + 6, Y + y, W - 12, 2, PAL.b); px(c, X + 6, Y + y, W - 12, 1, PAL.c); }
}

/** Revestimiento de listones de roble en la cara de la pared (9 px de alto). */
export function panel(c, X, Y, o) {
  const [W] = size(o), y = Y + 7;
  px(c, X, y, W, 9, OAK.o);
  for (let x = 0; x < W; x += 4) { px(c, X + x, y + 1, 3, 7, OAK[2]); px(c, X + x, y + 1, 1, 7, OAK[3]); }
  px(c, X, y, W, 1, OAK[5]);
}

/** Cartelera de corcho con papelitos. */
export function board(c, X, Y, o) {
  const [W] = size(o), CORK = ['#a8744c', '#cf9c68', '#e0b883'];
  px(c, X + 1, Y - 3, W - 2, 18, OAK.o);
  px(c, X + 2, Y - 2, W - 4, 16, OAK[4]); px(c, X + 2, Y - 2, W - 4, 1, OAK[5]); px(c, X + 2, Y - 2, 1, 16, OAK[5]);
  px(c, X + 2, Y + 13, W - 4, 1, OAK[2]); px(c, X + W - 3, Y - 1, 1, 15, OAK[2]);
  px(c, X + 4, Y, W - 8, 12, CORK[1]); px(c, X + 4, Y, W - 8, 1, CORK[0]); px(c, X + 4, Y, 1, 12, CORK[0]);
  for (const [x, y] of [[26, 10], [17, 11], [36, 2], [43, 10]]) px(c, X + x, Y + y, 2, 1, CORK[2]);
  const paper = (x, y, w, h, col, pin) => {
    px(c, X + x + 1, Y + y + 1, w, h, CORK[0]);
    px(c, X + x, Y + y, w, h, col); px(c, X + x, Y + y + h - 1, w, 1, mix(col, '#4a3a70', 0.2));
    for (let d = 3; d < h - 1; d += 2) px(c, X + x + 1, Y + y + d, w - 2 - (d % 4 === 1 ? 2 : 0), 1, mix(col, '#4a3a70', 0.45));
    px(c, X + x + (w >> 1), Y + y, 1, 2, pin);
  };
  paper(6, 1, 11, 10, '#fbf8ef', '#d9584f'); paper(19, 2, 8, 7, '#ffdf7a', '#3b62ad');
  paper(29, 1, 7, 8, '#f7b9cf', '#33803f'); paper(38, 3, 5, 7, '#b5ddf0', '#d9584f');
}

/** Televisor de perfil, colgado en la pared de la derecha. */
export function tv(c, X, Y, o) {
  const [, H] = size(o);
  px(c, X + 13, Y + H / 2 - 5, 3, 8, INK); px(c, X + 13, Y + H / 2 - 4, 2, 6, STEEL[1]); // soporte
  px(c, X + 8, Y - 5, 6, H + 6, INK);
  px(c, X + 12, Y - 4, 1, H + 4, PAL.c);
  px(c, X + 9, Y - 3, 2, H + 2, '#2c57a8'); px(c, X + 9, Y - 3, 1, H + 2, '#5b9be0');
  for (const [y, h, col] of [[1, 4, '#ffd166'], [9, 3, '#dff3ff'], [14, 6, '#78c06a'], [24, 3, '#dff3ff']]) px(c, X + 9, Y + y, 1, h, col);
}
