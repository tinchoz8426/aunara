// Sala de juegos en pixel art: arcades, pool, metegol, consola y juegos de mesa. Misma luz y madera que props.js.
import { INK, OAK, PAL, SHADOW, oakPanel, oakTop, px } from './furniture.js';
import { STEEL, ell, roundTop, slab } from './props.js';

const size = (o) => [(o.w || 1) * 16, (o.h || 1) * 16];
const pixels = (c, x, y, rows, pal) => rows.forEach((r, j) => [...r].forEach((k, i) => { if (pal[k]) px(c, x + i, y + j, 1, 1, pal[k]); }));

// ---------- Piso ----------
/** Alfombra de arcade: fondo índigo con figuras de neón que se repiten cada 4 tiles. */
export function arcadeFloor(c, x, y) {
  const X = x * 16, Y = y * 16, i = x % 4, j = y % 4;
  px(c, X, Y, 16, 16, '#2b2850');
  if ((i + j) % 2) px(c, X, Y, 16, 16, '#2e2b56');
  const A = '#7d4fb0', B = '#3f86a8', C = '#b8507e', D = '#a88a45';
  if (i === 0 && j === 0) pixels(c, X + 4, Y + 5, ['.a..', 'a.a.', '...a'], { a: B });
  if (i === 2 && j === 0) pixels(c, X + 7, Y + 4, ['.aa.', 'a..a', 'a..a', '.aa.'], { a: C });
  if (i === 1 && j === 1) pixels(c, X + 5, Y + 8, ['..a..', '.a.a.', 'aaaaa'], { a: D });
  if (i === 3 && j === 1) pixels(c, X + 4, Y + 5, ['a...', '.a..', '..a.', '...a'], { a: A });
  if (i === 0 && j === 2) pixels(c, X + 8, Y + 6, ['.a.', 'aaa', '.a.'], { a: A });
  if (i === 2 && j === 2) pixels(c, X + 3, Y + 7, ['a..a..', '.aa.aa'], { a: B });
  if (i === 1 && j === 3) pixels(c, X + 8, Y + 4, ['...a', '..a.', '.a..', 'a...'], { a: C });
  if (i === 3 && j === 3) pixels(c, X + 6, Y + 8, ['aaaa', 'a..a', 'aaaa'], { a: D });
}

// ---------- Arcades ----------
export const ARCADE = { // [sombra, medio, luz] del mueble · color del cartel
  snake: { body: ['#1d5a4a', '#2f8f5c', '#74c765'], sign: '#d9f27a', glow: 'rgba(116,199,101,0.20)' },
  bricks: { body: ['#7c2446', '#c43f4c', '#f08a6a'], sign: '#ffd166', glow: 'rgba(240,138,106,0.20)' },
  ships: { body: ['#243a78', '#3b62ad', '#78a8dc'], sign: '#a5dce0', glow: 'rgba(120,168,220,0.22)' },
};
const SCREEN = { // 12x10
  snake: ['............', '.gggg.......', '.g..g....r..', '.g..gg......', '.g...g......', '.....ggg....', '.......g....', '.......Gw...', '............', '............'],
  bricks: ['rrroooyyyggg', '............', 'ooo...gggbbb', '............', '......w.....', '............', '............', '............', '...wwww.....', '............'],
  ships: ['............', '.p.p.p.p....', 'ppp.ppp.pp..', '............', '..p...p.....', '.....y......', '............', '.....y......', '.....b......', '....bbb.....'],
};
const SCREEN_PAL = { '.': '#141433', g: '#74c765', G: '#d9f27a', r: '#f0626a', w: '#f6f3ea', o: '#f4a04c', y: '#ffd166', b: '#78a8dc', p: '#d47ad0' };
/** Máquina de arcade (o.game): 22 px de ancho y 36 de alto, centrada en su tile. */
export function arcade(c, X, Y, o) {
  const { body, sign, glow } = ARCADE[o.game], x = X - 3, t = Y - 21;
  px(c, x + 1, Y + 14, 22, 2, SHADOW);
  c.fillStyle = glow; c.fillRect(x + 3, Y + 15, 16, 6); c.fillRect(x + 1, Y + 15, 20, 3); // luz de la pantalla en el piso
  px(c, x + 1, t, 20, 36, INK); px(c, x, t + 18, 22, 8, INK);
  // costados
  px(c, x + 2, t + 1, 18, 34, body[1]); px(c, x + 2, t + 1, 1, 34, body[2]); px(c, x + 19, t + 1, 1, 34, body[0]);
  // cartel iluminado
  px(c, x + 3, t + 1, 16, 5, INK); px(c, x + 4, t + 2, 14, 3, sign); px(c, x + 4, t + 2, 14, 1, '#ffffff');
  for (const [a, w] of [[6, 2], [9, 1], [11, 3], [15, 1]]) px(c, x + a, t + 3, w, 1, body[0]);
  // pantalla
  px(c, x + 3, t + 6, 16, 12, INK);
  pixels(c, x + 5, t + 7, SCREEN[o.game], SCREEN_PAL);
  px(c, x + 4, t + 7, 1, 10, '#3a3a66'); px(c, x + 17, t + 7, 1, 10, '#26264a');
  // tablero con palanca y botones
  px(c, x + 1, t + 19, 20, 5, body[1]); px(c, x + 1, t + 19, 20, 1, body[2]); px(c, x + 1, t + 24, 20, 1, body[0]);
  px(c, x + 4, t + 21, 4, 2, INK); px(c, x + 5, t + 19, 2, 3, INK); px(c, x + 5, t + 17, 2, 2, '#f0626a'); px(c, x + 5, t + 17, 1, 1, '#ffb0a0');
  px(c, x + 11, t + 21, 2, 2, '#ffd166'); px(c, x + 14, t + 20, 2, 2, '#f6f3ea'); px(c, x + 17, t + 21, 2, 2, '#f0626a');
  // frente: puertitas de monedas
  px(c, x + 2, t + 26, 18, 1, body[0]);
  px(c, x + 6, t + 28, 10, 6, INK); px(c, x + 7, t + 29, 4, 4, PAL.b); px(c, x + 12, t + 29, 3, 4, PAL.b);
  px(c, x + 8, t + 30, 1, 2, '#ffd166'); px(c, x + 13, t + 30, 1, 2, '#ffd166'); px(c, x + 7, t + 29, 4, 1, PAL.e); px(c, x + 12, t + 29, 3, 1, PAL.e);
}

// ---------- Mesas grandes ----------
const leg = (c, x, y, h) => { px(c, x, y, 7, h, OAK.o); px(c, x + 1, y, 5, h - 1, OAK[2]); px(c, x + 1, y, 1, h - 1, OAK[3]); px(c, x + 5, y, 1, h - 1, OAK[1]); };
/** Mesa de pool de 5x3 tiles. */
export function pool(c, X, Y, o) {
  const [W, H] = size(o), t = Y - 4, h = H - 7;
  px(c, X + 3, Y + H - 1, W - 3, 3, SHADOW);
  leg(c, X + 4, Y + H - 12, 12); leg(c, X + W - 11, Y + H - 12, 12);
  px(c, X, t + h - 2, W, 8, OAK.o); px(c, X + 1, t + h, W - 2, 5, OAK[1]); px(c, X + 1, t + h, W - 2, 1, '#54303a');
  px(c, X, t, W, h, OAK.o); px(c, X + 1, t + 1, W - 2, h - 2, OAK[3]);
  px(c, X + 1, t + 1, W - 2, 1, OAK[5]); px(c, X + 1, t + 1, 1, h - 2, OAK[5]); px(c, X + W - 2, t + 2, 1, h - 3, OAK[2]); px(c, X + 1, t + h - 2, W - 2, 1, OAK[4]);
  const F = ['#1a5a50', '#278a62', '#3fae72']; // paño
  px(c, X + 5, t + 5, W - 10, h - 10, '#123b40'); px(c, X + 6, t + 6, W - 12, h - 12, F[1]);
  px(c, X + 6, t + 6, W - 12, 2, F[0]); px(c, X + 6, t + 6, 2, h - 12, F[0]); px(c, X + 8, t + h - 7, W - 14, 1, F[2]); px(c, X + W - 7, t + 8, 1, h - 14, F[2]);
  for (const x of [3, W / 2 - 3, W - 9]) for (const y of [3, h - 9]) { ell(c, X + x + 3, t + y + 3, 3.4, 3.4, '#b99a4e'); ell(c, X + x + 3, t + y + 3, 2.5, 2.5, INK); }
  for (let x = 14; x < W - 8; x += 13) if (Math.abs(x - W / 2) > 5) { px(c, X + x, t + 3, 1, 1, '#f6f3ea'); px(c, X + x, t + h - 4, 1, 1, '#f6f3ea'); }
  const ball = (x, y, a) => { px(c, x, y + 1, 4, 2, '#17443f'); px(c, x + 1, y, 2, 4, '#17443f'); px(c, x, y, 3, 3, a); px(c, x, y, 1, 1, '#ffffff'); };
  const bx = X + W - 30, by = t + h / 2 - 2, cols = ['#ffd166', '#3b62ad', '#f0626a', '#7a58b8', '#1b1a2b', '#f4a04c', '#57a845', '#b8324e', '#78a8dc', '#f6f3ea'];
  let n = 0;
  for (let k = 0; k < 4; k++) for (let m = 0; m <= k; m++) ball(bx + k * 4, Math.round(by - k * 2 + m * 4), cols[n++]);
  ball(X + 24, t + h / 2 - 1, '#f6f3ea');
  for (let k = 0; k < 24; k++) px(c, X + k - 2, Math.round(t + h / 2 + 7 - k * 0.28), 1, 2, k < 8 ? '#7c2446' : k > 21 ? '#78a8dc' : OAK[5]); // taco
}

/** Metegol de 4x2 tiles: las barras cruzan la cancha y asoman las manijas. */
export function foosball(c, X, Y, o) {
  const [W, H] = size(o), t = Y - 6, h = H - 4;
  px(c, X + 3, Y + H - 1, W - 3, 3, SHADOW);
  leg(c, X + 3, Y + H - 10, 10); leg(c, X + W - 10, Y + H - 10, 10);
  px(c, X, t + h - 2, W, 8, OAK.o); oakPanel(c, X + 1, t + h, W - 2, 5);
  px(c, X, t, W, h, OAK.o); px(c, X + 1, t + 1, W - 2, h - 2, OAK[4]); px(c, X + 1, t + 1, W - 2, 1, OAK[5]); px(c, X + 1, t + 1, 1, h - 2, OAK[5]); px(c, X + W - 2, t + 2, 1, h - 3, OAK[2]);
  px(c, X + 4, t + 4, W - 8, h - 8, '#123b40'); px(c, X + 5, t + 5, W - 10, h - 10, '#3f9a55'); px(c, X + 5, t + 5, W - 10, 1, '#27703f');
  px(c, X + W / 2, t + 5, 1, h - 10, '#bfe3b0'); ell(c, X + W / 2 + 0.5, t + h / 2, 4.5, 4.5, '#bfe3b0'); ell(c, X + W / 2 + 0.5, t + h / 2, 3.5, 3.5, '#3f9a55');
  px(c, X + 2, t + h / 2 - 4, 3, 8, INK); px(c, X + W - 5, t + h / 2 - 4, 3, 8, INK); // arcos
  const rods = [[9, 0, 1], [16, 0, 2], [23, 1, 3], [30, 0, 4], [37, 1, 4], [44, 0, 3], [51, 1, 2], [57, 1, 1]];
  for (const [x, team, n] of rods) {
    px(c, X + x, t - 3, 1, h + 5, STEEL[2]); px(c, X + x, t + 1, 1, h - 2, STEEL[4]);
    if (team) { px(c, X + x - 1, t - 6, 3, 4, INK); px(c, X + x, t - 5, 1, 2, '#78a8dc'); } else { px(c, X + x - 1, t + h + 1, 3, 5, INK); px(c, X + x, t + h + 2, 1, 3, '#f0626a'); }
    for (let k = 0; k < n; k++) { const y = Math.round(t + 4 + (h - 8) * (k + 0.5) / n - 1.5); px(c, X + x - 1, y, 3, 3, team ? '#243a78' : '#7c2446'); px(c, X + x - 1, y, 2, 2, team ? '#5b8fd8' : '#f0626a'); }
  }
  px(c, X + W / 2 + 2, t + h / 2 + 2, 2, 2, '#ffffff');
}

// ---------- Consola ----------
/** Tele grande sobre mueble bajo, con consola y joysticks (4 tiles de ancho). */
export function consoleTv(c, X, Y, o) {
  const [W] = size(o), x = X + 8, w = W - 16, t = Y - 24;
  px(c, X + 1, Y + 14, W, 2, SHADOW);
  px(c, X, Y + 2, W, 13, OAK.o);
  for (let k = 0; k < W / 16; k++) oakPanel(c, X + 1 + k * 16, Y + 5, k === W / 16 - 1 ? 14 : 15, 9);
  px(c, X + 1, Y + 4, W - 2, 1, '#54303a');
  oakTop(c, X, Y - 4, W, 8);
  px(c, X + W / 2 - 8, Y - 3, 16, 3, INK); px(c, X + W / 2 - 7, Y - 2, 14, 1, PAL.c);
  slab(c, x, t, w, 22, [PAL.a, PAL.b, PAL.c]);
  const sx = x + 2, sw = w - 4, sy = t + 2, sh = 17; // carrera
  px(c, sx, sy, sw, sh, '#3b4fa0'); px(c, sx, sy + 3, sw, 3, '#7a6cc0'); px(c, sx, sy + 6, sw, 2, '#f4a04c'); ell(c, sx + sw * 0.7, sy + 6, 3, 3, '#ffe08a');
  px(c, sx, sy + 8, sw, 9, '#2f8f5c');
  for (let k = 0; k < 9; k++) { const r = 3 + k * 1.7; px(c, Math.round(sx + sw / 2 - r), sy + 8 + k, Math.round(r * 2), 1, '#4a4a6a'); px(c, Math.round(sx + sw / 2 - r), sy + 8 + k, 1, 1, '#f6f3ea'); px(c, Math.round(sx + sw / 2 + r) - 1, sy + 8 + k, 1, 1, '#f6f3ea'); if (k % 3 === 0) px(c, sx + sw / 2, sy + 8 + k, 1, 2, '#ffd166'); }
  px(c, sx + sw / 2 - 5, sy + 12, 7, 4, INK); px(c, sx + sw / 2 - 4, sy + 12, 5, 3, '#f0626a'); px(c, sx + sw / 2 - 3, sy + 12, 3, 1, '#a5dce0');
  px(c, sx + 1, sy + 1, 6, 1, '#ffffff'); px(c, sx + sw - 5, sy + 1, 4, 1, '#ffd166');
  // consola y joysticks
  px(c, X + 4, Y - 3, 9, 5, INK); px(c, X + 5, Y - 2, 7, 3, STEEL[4]); px(c, X + 5, Y - 2, 7, 1, STEEL[5]); px(c, X + 10, Y - 1, 1, 1, '#74c765');
  for (const [a, col] of [[W - 17, '#f0626a'], [W - 10, '#78a8dc']]) { px(c, X + a, Y - 2, 6, 4, INK); px(c, X + a + 1, Y - 1, 4, 2, col); px(c, X + a + 2, Y - 1, 2, 1, '#f6f3ea'); }
}

// ---------- Juegos de mesa ----------
/** Mesa redonda de 2x2 con un juego: 'chess' | 'cards' | 'four'. */
export function gameTable(c, X, Y, o) {
  roundTop(c, X + 16, Y + 14, 14);
  const x = X + 9, y = Y + 6;
  if (o.game === 'chess') {
    px(c, x - 1, y - 1, 16, 16, OAK.o); px(c, x, y, 14, 14, OAK[2]);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) px(c, x + 1 + i * 2, y + 1 + j * 2, 2, 2, (i + j) % 2 ? '#7a4a44' : '#f0dcb4');
    for (const [i, j, w] of [[1, 0, 0], [3, 0, 0], [4, 1, 0], [2, 2, 0], [2, 5, 1], [4, 5, 1], [1, 4, 1], [3, 3, 1]]) { px(c, x + 1 + i * 2, y + j * 2, 2, 3, INK); px(c, x + 1 + i * 2, y + j * 2, 1, 2, w ? '#ffffff' : '#5b607f'); }
  } else if (o.game === 'four') {
    px(c, x - 2, y + 11, 18, 3, OAK[2]);
    px(c, x - 2, y - 3, 18, 15, INK); px(c, x - 1, y - 2, 16, 13, '#3b62ad'); px(c, x - 1, y - 2, 16, 1, '#78a8dc'); px(c, x - 1, y - 2, 1, 13, '#78a8dc');
    const F = ['.....', '...r.', '.y.r.', 'ryryy'];
    F.forEach((r, j) => [...r].forEach((k, i) => px(c, x + i * 3, y + j * 3 - 1, 2, 2, k === 'r' ? '#f0626a' : k === 'y' ? '#ffd166' : '#1d2a5a')));
    px(c, x - 3, y + 8, 2, 5, INK); px(c, x + 15, y + 8, 2, 5, INK);
  } else {
    const card = (a, b, col, red) => { px(c, x + a, y + b, 6, 8, INK); px(c, x + a + 1, y + b + 1, 4, 6, col); if (red) { px(c, x + a + 2, y + b + 2, 2, 2, red); px(c, x + a + 2, y + b + 4, 1, 1, red); } };
    card(5, 2, '#c43f4c'); card(4, 1, '#c43f4c'); px(c, x + 6, y + 3, 2, 4, '#f08a6a');
    card(-4, 4, '#fbf8ef', '#1b1a2b'); card(-1, 6, '#fbf8ef', '#d9584f'); card(11, 4, '#fbf8ef', '#d9584f'); card(9, 7, '#fbf8ef', '#1b1a2b');
    for (const [a, b, col] of [[3, -3, '#ffd166'], [7, -4, '#78a8dc'], [11, -1, '#f0626a']]) { px(c, x + a, y + b, 4, 4, INK); px(c, x + a + 1, y + b + 1, 2, 2, col); }
  }
}

/** Biblioteca con cajas de juegos (2 tiles de ancho). */
export function gameShelf(c, X, Y, o) {
  const [W] = size(o), t = Y - 17;
  px(c, X + 1, Y + 14, W, 2, SHADOW);
  px(c, X, t, W, 32, OAK.o); px(c, X + 1, t + 1, W - 2, 30, OAK[2]); px(c, X + 1, t + 1, W - 2, 2, OAK[4]); px(c, X + 1, t + 1, W - 2, 1, OAK[5]); px(c, X + 1, t + 1, 1, 30, OAK[4]);
  const cols = [['#c43f4c', '#f08a6a'], ['#3b62ad', '#78a8dc'], ['#d99a3f', '#ffd166'], ['#2f8f5c', '#74c765'], ['#7a58b8', '#b58be0'], ['#2a8a86', '#62c3a5']];
  for (let s = 0; s < 3; s++) {
    const y = t + 4 + s * 9;
    px(c, X + 3, y, W - 6, 8, '#3a2033'); px(c, X + 3, y + 8, W - 6, 1, OAK[4]);
    if (s === 1) { // cajas apiladas y dado
      [[4, 11, 5, 0], [4, 11, 2, 3], [17, 7, 5, 2]].forEach(([a, w, b, k], i) => { px(c, X + a, y + b, w, 3, cols[(k + i) % 6][0]); px(c, X + a, y + b, w, 1, cols[(k + i) % 6][1]); });
      px(c, X + W - 8, y + 4, 4, 4, '#f6f3ea'); px(c, X + W - 7, y + 5, 1, 1, INK); px(c, X + W - 6, y + 6, 1, 1, INK);
    } else for (let a = 4, k = s * 2 + (o.alt ? 3 : 0); a < W - 6; k++) { const w = 3 + (k * 7) % 3, b = 1 + (k * 5) % 3; const ww = Math.min(w, W - 4 - a); px(c, X + a, y + b, ww, 8 - b, cols[k % 6][0]); px(c, X + a, y + b, 1, 8 - b, cols[k % 6][1]); if (ww > 3) px(c, X + a + 2, y + b + 2, 1, 2, '#f6f3ea'); a += ww + (k % 3 === 0 ? 1 : 0); }
  }
}

// ---------- Carteles ----------
const LETTERS = { J: ['..a', '..a', '..a', 'a.a', '.a.'], U: ['a.a', 'a.a', 'a.a', 'a.a', 'aaa'], E: ['aaa', 'a..', 'aa.', 'a..', 'aaa'], G: ['aaa', 'a..', 'a.a', 'a.a', 'aaa'], O: ['aaa', 'a.a', 'a.a', 'a.a', 'aaa'], S: ['aaa', 'a..', 'aaa', '..a', 'aaa'] };
const PAD = ['.aaaaaaa.', 'aawaaabaa', 'awwwaaaba', 'aawaaabaa', 'aa.....aa'];
/** Neón "JUEGOS" sobre la pared (4 tiles). */
export function neon(c, X, Y, o) {
  const [W] = size(o), y = Y - 1;
  c.fillStyle = 'rgba(224,110,190,0.16)'; c.fillRect(X, y - 2, W, 19); c.fillRect(X - 3, y, W + 6, 15);
  slab(c, X + 2, y, W - 4, 14, ['#17152e', '#221f42', '#3a3566']);
  [...'JUEGOS'].forEach((l, i) => { const x = X + 22 + i * 6; pixels(c, x, y + 5, LETTERS[l], { a: '#8a3a86' }); pixels(c, x, y + 4, LETTERS[l], { a: '#ff9ad8' }); });
  pixels(c, X + 8, y + 4, PAD, { a: '#7fe0e8', w: '#f6f3ea', b: '#ffd166' });
}
/** Cartel chico de la escalera: joystick y flecha hacia la izquierda. */
export function gamesSign(c, X, Y, o) {
  const [W] = size(o), y = Y + 3;
  slab(c, X + 3, y, W - 6, 12, ['#3a2468', '#6a45a8', '#a884e0']);
  pixels(c, X + 16, y + 4, PAD, { a: '#f6f3ea', w: '#6a45a8', b: '#f0626a' });
  px(c, X + 8, y + 5, 6, 2, '#ffd166'); px(c, X + 8, y + 4, 1, 4, '#ffd166'); px(c, X + 9, y + 3, 1, 6, '#ffd166'); px(c, X + 7, y + 5, 1, 2, '#ffd166');
}
