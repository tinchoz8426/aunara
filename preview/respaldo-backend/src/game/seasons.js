// Ambientes de la oficina: los elige un admin (tabla office_settings, columna theme; ver src/settings.js).
// Cada uno cambia el piso de la terraza, las plantas y las paredes, suma objetos y hace caer algo del cielo.
// Nada de esto bloquea el paso. Para agregar uno: sumarlo acá y al check de la columna theme en la base.
import { INK, px } from './furniture.js';
import { LEVELS, OBJECTS, TILE, WALLS, ZONES } from './map.js';
import { drawPlant, BIG_PLANTS } from './plants.js';
import { drawBalloons } from './party.js';

// ---------- Ayudas de dibujo ----------
const hash = (a, b = 0) => { let h = Math.imul(a + 31, 374761393) ^ Math.imul(b + 17, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function art(c, rows, x, y, pal) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { const col = pal[ch]; if (col) px(c, x + i, y + j, 1, 1, col); }));
}
/** Dibujo centrado en cx y apoyado en by. */
const stand = (c, rows, cx, by, pal) => art(c, rows, Math.round(cx - rows[0].length / 2), by - rows.length, pal);
function shadow(c, cx, by, w) { px(c, cx - w / 2 + 1, by - 1, w, 2, 'rgba(20,18,40,0.28)'); }
function disc(c, cx, cy, r, col) {
  for (let j = -Math.ceil(r); j < r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j + 0.5) ** 2))); if (w) px(c, cx - w, cy + j, w * 2, 1, col); }
}

const P = {
  k: INK, w: '#fbfaf2', W: '#cfd9e6', S: '#9fb4d0', r: '#ec6a54', R: '#b32a44', y: '#ffd75e', Y: '#e0912a', H: '#fff3b0', o: '#f08a3c', O: '#b8502e',
  g: '#4fa854', G: '#2c7350', l: '#8fce62', b: '#5fb0e6', B: '#2f62b4', c: '#a9dcf7', p: '#f39ab8', Q: '#cf5f8a', n: '#9a6238', N: '#5f3930', t: '#d9a868', v: '#a06cd0', s: '#f2dba4', a: '#d4b273', d: '#8b90a6',
};

// ---------- Objetos ----------
const TREE_LIGHTS = [[0, -32, 0], [-4, -27, 1], [4, -25, 2], [-1, -22, 3], [-7, -18, 2], [6, -17, 0], [1, -15, 1], [-10, -9, 0], [-4, -10, 3], [4, -8, 2], [10, -9, 1], [0, -12, 2]];
const LIGHTS = ['#ff6b5e', '#ffd75e', '#6fc3ff', '#ff9fd0'];
function xmasTree(c, cx, by) {
  shadow(c, cx, by, 20);
  px(c, cx - 6, by - 7, 12, 7, INK); px(c, cx - 5, by - 6, 10, 5, P.R); px(c, cx - 5, by - 6, 4, 5, P.r); px(c, cx - 5, by - 4, 10, 1, P.y);
  const tiers = [[-40, 9, 5], [-34, 11, 8], [-27, 12, 11], [-19, 13, 14]]; // arranque, alto y medio ancho de cada piso
  const half = new Map();
  for (const [top, h, w] of tiers) for (let j = 0; j < h; j++) half.set(top + j, Math.max(half.get(top + j) ?? 0, Math.round(1 + (w * (j + 1)) / h)));
  for (const [y, w] of half) px(c, cx - w - 1, by + y, w * 2 + 2, 1, INK);
  px(c, cx - 1, by - 41, 2, 1, INK); px(c, cx - 15, by - 6, 30, 1, INK);
  for (const [top, h, w] of tiers) for (let j = 0; j < h; j++) {
    const m = Math.round(1 + (w * (j + 1)) / h), y = by + top + j;
    for (let i = -m; i < m; i++) {
      const edge = j >= h - 2, v = i / m;
      px(c, cx + i, y, 1, 1, edge && (i + j) % 3 === 0 ? '#1d5547' : edge ? P.G : v < -0.45 ? ((i + y) % 4 === 0 ? P.l : P.g) : v > 0.35 ? '#24624c' : (i * 3 + y * 2) % 7 === 0 ? P.g : '#378a50');
    }
  }
  for (const [y, w] of [[-29, 6], [-21, 8], [-11, 11]]) for (let i = -w; i <= w; i++) px(c, cx + i, by + y + Math.round(2 * (1 - (i / w) ** 2)), 1, 1, i % 3 ? P.y : P.H); // cinta
  for (const [x, y, k] of TREE_LIGHTS) { px(c, cx + x, by + y, 2, 2, LIGHTS[k]); px(c, cx + x, by + y, 1, 1, '#fff'); }
  art(c, ['...kk...', '..kHyk..', 'kkkHykkk', 'kHHyyyYk', '.kHyyYk.', '.kykkYk.', '.kk..kk.'], cx - 4, by - 47, P);
}
const GIFTS = {
  r: ['..kk.kk..', '.kyykyyk.', 'kkkkykkkk', 'krrrykRRk', 'kkkkkkkkk', 'krrryRRRk', 'krrryRRRk', 'krrryRRRk', 'kkkkkkkkk'],
  b: ['...kk.kk...', '..kwwkwwk..', 'kkkkkwkkkkk', 'kccbbwbbBBk', 'kkkkkkkkkkk', 'kcbbbwbBBBk', 'kcbbbwbBBBk', 'kkkkkkkkkkk'],
  g: ['.kk.kk.', 'krrkrrk', 'kkkrkkk', 'klgrgGk', 'kkkkkkk', 'klgrgGk', 'klgrgGk', 'klgrgGk', 'klgrgGk', 'kkkkkkk'],
};
function gifts(c, cx, by) { shadow(c, cx, by, 24); stand(c, GIFTS.g, cx + 1, by - 3, P); stand(c, GIFTS.b, cx - 5, by, P); stand(c, GIFTS.r, cx + 7, by + 1, P); }
function pot(c, cx, by) { px(c, cx - 5, by - 7, 10, 3, INK); px(c, cx - 4, by - 6, 8, 1, '#e89a66'); px(c, cx - 4, by - 5, 8, 6, INK); px(c, cx - 3, by - 4, 6, 4, '#b85c3c'); px(c, cx - 3, by - 4, 2, 4, '#d9794c'); }
function poinsettia(c, cx, by) { // estrella federal
  shadow(c, cx, by, 10); pot(c, cx, by);
  stand(c, ['....kk.kk....', '..kkrrkrrkk..', '.kGkrrrrrkGk.', 'kGrrrryrrrrGk', 'kkrrryHyrrRkk', 'kRrrrryrrrRRk', '.kRRrrrrrRRk.', '.kGkRRkRRkGk.', '..kk.kk.kkk..'], cx, by - 5, P);
}
function pumpkin(c, cx, by, big = true) {
  shadow(c, cx, by, big ? 15 : 10);
  if (big) stand(c, ['......kkk......', '......kGk......', '..kkkkkgkkkkk..', '.kyoooOgoooOOk.', 'kyooyoOooyoOoOk', 'kyoyooOoooyOoOk', 'kyoyooOoooyOoOk', 'kooyooOoooyOoOk', 'kOooooOoooOOOOk', '.kOOoOOOOoOOOk.', '..kkkkkkkkkkk..'], cx, by, P);
  else stand(c, ['....kk...', '..kkgkkk.', '.kyoOooOk', 'kyooOooOk', 'kyooOooOk', '.kOoOOOk.', '..kkkkk..'], cx, by, P);
}
function pumpkins(c, cx, by) { pumpkin(c, cx + 7, by - 3, false); pumpkin(c, cx - 3, by); }
function leafPile(c, cx, by) {
  shadow(c, cx, by, 22);
  for (let j = 0; j < 9; j++) { const w = Math.round(12 * Math.sqrt((j + 1) / 9)); px(c, cx - w - 1, by - 9 + j, w * 2 + 2, 1, INK); }
  for (let j = 1; j < 9; j++) { const w = Math.round(12 * Math.sqrt((j + 1) / 9)) - 1; for (let i = -w; i < w; i++) px(c, cx + i, by - 9 + j, 1, 1, j < 3 && i < 2 ? P.y : ['#d9682e', '#f08a3c', '#e0a83c', '#b3472e'][hash(i >> 1, j >> 1) % 4]); }
  px(c, cx - 12, by - 1, 24, 1, INK);
}
function snowman(c, cx, by) {
  shadow(c, cx, by, 16);
  disc(c, cx, by - 7, 8, INK); disc(c, cx, by - 7, 7, P.W); disc(c, cx - 1, by - 8, 6, P.w);
  disc(c, cx, by - 18, 6, INK); disc(c, cx, by - 18, 5, P.W); disc(c, cx - 1, by - 19, 4, P.w);
  px(c, cx - 5, by - 14, 10, 3, INK); px(c, cx - 4, by - 14, 8, 2, P.r); px(c, cx + 1, by - 13, 3, 6, INK); px(c, cx + 1, by - 13, 2, 5, P.R); // bufanda
  px(c, cx - 3, by - 20, 1, 2, INK); px(c, cx + 2, by - 20, 1, 2, INK); px(c, cx - 1, by - 18, 4, 1, P.o); px(c, cx - 1, by - 8, 1, 1, INK); px(c, cx - 1, by - 5, 1, 1, INK);
  px(c, cx - 6, by - 24, 12, 2, INK); px(c, cx - 4, by - 30, 8, 7, INK); px(c, cx - 3, by - 29, 6, 5, '#3c4468'); px(c, cx - 3, by - 25, 6, 1, P.r); px(c, cx - 3, by - 29, 1, 4, '#66709a'); // galera
  for (const [x, y] of [[-9, -11], [-10, -12], [-11, -13], [-12, -13], [-11, -15], [8, -11], [9, -12], [10, -13], [11, -14], [10, -15]]) px(c, cx + x, by + y, 1, 1, P.N);
}
function beachBall(c, cx, by) {
  shadow(c, cx, by, 10);
  stand(c, ['...kkkkk...', '.kkwwrrrkk.', '.kbwwrrrwk.', 'kbbbwrrwwyk', 'kbbbwrrwyyk', 'kkbbwwwyyyk', 'kwwwkwyyyYk', 'kwrrrwgggYk', '.krrwwgggk.', '.kkRwWgGkk.', '...kkkkk...'], cx, by, P);
}
function sandCastle(c, cx, by) {
  shadow(c, cx, by, 20);
  stand(c, ['.........kr..........', '.........krrr........', '.........krr.........', '.......kkkk.k........', '.......kskskk........', '.kk.kk.ksaadk.kk.kk..', '.kskskskssaadkskskdk.', '.kssaadkssaadkssaadk.', '.kssaadksskadkssaadk.', 'kksskadsssaaadsskaddk', 'kssssaasskkaadssaaadk', 'ksssaaasskkaaasaaaddk', '.kkkkkkkkkkkkkkkkkkk.'].map((r) => r.slice(0, 21)), cx, by, { ...P, d: '#b08a4e' });
}
function surfboard(c, cx, by) {
  shadow(c, cx, by, 9);
  for (let j = 0; j < 34; j++) {
    const t = (j + 0.5) / 34, w = Math.max(1, Math.round(5 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02)) ** 0.6));
    px(c, cx - w - 1, by - 34 + j, w * 2 + 2, 1, INK);
    if (j > 0 && j < 33) { px(c, cx - w, by - 34 + j, w * 2, 1, j > 10 && j < 15 ? P.y : j > 16 && j < 19 ? P.r : '#3fb8b0'); px(c, cx - w, by - 34 + j, 1, 1, P.c); px(c, cx, by - 34 + j, 1, 1, P.w); }
  }
}
function cooler(c, cx, by) { // heladerita con botellas
  shadow(c, cx, by, 18);
  stand(c, ['...kk..kk..kk...', '...kgk.krk.kyk..', '..kkgkkkrkkkykk.', 'kwwgGwwrRwwyYwwk', 'kkkkkkkkkkkkkkkk', 'kcbbbbbbbbbbbBBk', 'kcbbwwwwwwwbbBBk', 'kcbbbbbbbbbbbBBk', 'kbbbbbbbbbbBBBBk', 'kkkkkkkkkkkkkkkk'].map((r) => r.padEnd(16, '.')), cx, by, P);
}
function flowerBed(c, cx, by) {
  shadow(c, cx, by, 26);
  for (let j = 0; j < 7; j++) { const w = j < 2 ? 10 + j * 2 : 13; px(c, cx - w, by - 7 + j, w * 2, 1, INK); if (j && j < 6) px(c, cx - w + 1, by - 7 + j, w * 2 - 2, 1, j < 3 ? P.g : P.G); }
  [['#f39ab8', -10, 9], ['#ffd75e', -5, 12], ['#ec6a54', 0, 9], ['#a06cd0', 5, 12], ['#fbfaf2', 10, 9]].forEach(([col, x, h]) => {
    px(c, cx + x, by - h, 1, h - 4, P.G); px(c, cx + x - 2, by - h - 3, 5, 5, INK); px(c, cx + x - 1, by - h - 4, 3, 7, INK);
    px(c, cx + x - 1, by - h - 3, 3, 5, col); px(c, cx + x - 2, by - h - 2, 5, 3, col); px(c, cx + x, by - h - 1, 1, 1, col === P.y ? P.O : P.y);
  });
}
function goal(c, cx, by) { // arco, de frente
  px(c, cx - 19, by, 40, 2, 'rgba(20,18,40,0.2)');
  for (let j = 0; j < 19; j += 3) px(c, cx - 17, by - 19 + j, 34, 1, 'rgba(240,246,250,0.65)');
  for (let i = 0; i < 34; i += 3) px(c, cx - 17 + i, by - 19, 1, 19, 'rgba(240,246,250,0.65)');
  px(c, cx - 20, by - 23, 40, 5, INK); px(c, cx - 20, by - 22, 5, 23, INK); px(c, cx + 15, by - 22, 5, 23, INK);
  px(c, cx - 19, by - 22, 38, 3, P.w); px(c, cx - 19, by - 22, 3, 22, P.w); px(c, cx + 16, by - 22, 3, 22, P.w); px(c, cx - 19, by - 20, 38, 1, P.W); px(c, cx - 17, by - 19, 1, 19, P.W); px(c, cx + 18, by - 19, 1, 19, P.W);
}
function football(c, cx, by) {
  shadow(c, cx, by, 9);
  stand(c, ['..kkkkk..', '.kwwkwwk.', 'kwwwwwwWk', 'kkwkkkwkk', 'kwwkkkwWk', 'kwwwkwwWk', 'kwkwwwkWk', '.kkWWWkk.', '..kkkkk..'], cx, by, P);
}
function cup(c, cx, by) { // copa sobre un pedestal
  shadow(c, cx, by, 18);
  px(c, cx - 8, by - 13, 16, 13, INK); px(c, cx - 7, by - 12, 14, 11, '#e9eef6'); px(c, cx + 3, by - 12, 4, 11, P.W); px(c, cx - 7, by - 8, 14, 4, '#7cc4ec'); px(c, cx - 1, by - 7, 2, 2, P.y); px(c, cx - 9, by - 14, 18, 3, INK); px(c, cx - 8, by - 13, 16, 1, '#fff');
  stand(c, ['.kkkkkkkkkkk.', 'kkHHyyyyyYYkk', 'kykHyyyyyYkYk', 'kykHwyyyyYkYk', 'kYkHwyyyYYkYk', '.kkkHyyyYkkk.', '...kHyyYYk...', '....kyYYk....', '.....kYk.....', '....kyYYk....', '...kkkkkkk...', '...kGgggGk...', '...kkkkkkk...'], cx, by - 13, P);
}
function bigCake(c, cx, by) { // torta de tres pisos sobre una mesita
  shadow(c, cx, by, 26);
  px(c, cx - 13, by - 9, 26, 9, INK); px(c, cx - 12, by - 8, 24, 7, P.w); for (let i = 0; i < 24; i += 4) px(c, cx - 12 + i, by - 5, 2, 4, P.W); px(c, cx - 12, by - 8, 24, 1, '#fff');
  for (const [w, y, h, col, dark] of [[11, -18, 10, '#f39ab8', '#cf5f8a'], [8, -26, 9, '#fff3dc', '#e0c6a4'], [5, -33, 8, '#8fd0f5', '#4f9ad6']]) {
    px(c, cx - w - 1, by + y, w * 2 + 2, h, INK); px(c, cx - w, by + y + 1, w * 2, h - 2, col); px(c, cx + w - 3, by + y + 1, 3, h - 2, dark);
    for (let i = 0; i < w * 2; i++) px(c, cx - w + i, by + y + 1, 1, 2 + (i % 4 === 1 || i % 4 === 2 ? 1 : 0), '#fffaf0');
  }
  px(c, cx - 1, by - 39, 2, 6, P.y); px(c, cx - 1, by - 43, 2, 4, P.o); px(c, cx - 1, by - 42, 1, 2, P.H);
}
const LETTERS = { // 3x5
  A: '010101111101101', E: '111100110100111', F: '111100110100100', I: '111010010010111', L: '100100100100111', N: '110101101101101', O: '111101101101111', R: '110101110101101', S: '111100111001111', V: '101101101101010', Z: '111001010100111', Ñ: '111000110101101',
};
function banner(c, x, y, words, colors) { // cartel colgado, con una letra por banderín
  const n = words.length;
  px(c, x, y, n * 7 + 2, 1, INK);
  [...words].forEach((ch, i) => {
    const X = x + 1 + i * 7, Y = y + 1 + (i % 2), bits = LETTERS[ch];
    if (!bits) return;
    px(c, X, Y, 7, 10, INK); px(c, X + 1, Y, 5, 9, colors[i % colors.length]); px(c, X + 1, Y, 5, 1, 'rgba(255,255,255,0.45)');
    for (let k = 0; k < 15; k++) if (bits[k] === '1') px(c, X + 2 + (k % 3), Y + 2 + Math.floor(k / 3), 1, 1, '#fff');
  });
}
function flag(c, x, y, w, h) { // bandera celeste y blanca, con su sol
  px(c, x + 1, y + h + 1, w, 2, 'rgba(20,18,40,0.28)');
  px(c, x - 1, y - 1, w + 2, h + 2, INK);
  const t = Math.round(h / 3);
  px(c, x, y, w, h, '#74bfe8'); px(c, x, y + t, w, h - 2 * t, '#fbfaf2');
  for (let i = 3; i < w; i += 8) px(c, x + i, y, 2, h, 'rgba(40,70,120,0.10)');
  const cx = x + w / 2, cy = y + h / 2;
  px(c, cx - 2, cy - 1, 4, 2, P.Y); px(c, cx - 1, cy - 2, 2, 4, P.Y); px(c, cx - 1, cy - 1, 2, 2, P.y);
}

// ---------- Plantas según la época ----------
// Se parte del dibujo de siempre y se cambian los verdes
const isGreen = (r, g, b) => g > r * 1.05 && g > b * 1.02 && g > 34;
const RECOLOR = {
  autumn: (r, g, b, x, y) => { const l = (r * 0.3 + g * 0.6 + b * 0.1) / 255, pal = hash(x >> 2, y >> 2) % 3 ? ['#7d2f2c', '#b8502e', '#e07f2e', '#f5b548'] : ['#7d2f2c', '#b3402e', '#d9602e', '#f08a3c']; return pal[l < 0.25 ? 0 : l < 0.42 ? 1 : l < 0.6 ? 2 : 3]; },
  spring: (r, g, b, x, y) => { const l = (r * 0.3 + g * 0.6 + b * 0.1) / 255; return l > 0.3 && hash(x >> 1, y >> 1) % 5 < 2 ? ((x ^ y) & 1 || l > 0.55 ? '#ffc6d9' : '#f39ab8') : null; },
};
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const plants = new Map();
function seasonPlant(c, kind, cx, by, mode) {
  const key = `${kind}:${mode}`;
  if (!plants.has(key)) {
    const cv = canvas(48, 48), k = cv.getContext('2d');
    drawPlant(k, kind, 24, 46, false);
    const img = k.getImageData(0, 0, 48, 48), d = img.data;
    if (RECOLOR[mode]) for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200 || !isGreen(d[i], d[i + 1], d[i + 2])) continue;
      const col = RECOLOR[mode](d[i], d[i + 1], d[i + 2], (i / 4) % 48, Math.floor(i / 4 / 48));
      if (col) [d[i], d[i + 1], d[i + 2]] = hex(col);
    }
    k.putImageData(img, 0, 0);
    plants.set(key, cv);
  }
  px(c, cx - 5, by - 1, 12, 2, 'rgba(20,18,40,0.25)');
  c.drawImage(plants.get(key), cx - 24, by - 46);
}
/** Nieve apoyada arriba de cualquier dibujo: draw(c) lo pinta en un lienzo de w x h. */
function snowed(c, x, y, w, h, draw, deep = 2) {
  const cv = canvas(w, h), k = cv.getContext('2d');
  k.translate(-x, -y); draw(k);
  const d = k.getImageData(0, 0, w, h).data, top = [];
  for (let i = 0; i < w; i++) { let j = 0; while (j < h && d[(j * w + i) * 4 + 3] < 250) j++; top.push(j); }
  k.setTransform(1, 0, 0, 1, 0, 0);
  top.forEach((j, i) => {
    if (j >= h - 4) return;
    const n = deep + (hash(i >> 1, x) % 3 === 0 ? 1 : 0);
    px(k, i, j, 1, n, P.w); px(k, i, j + n, 1, 1, '#b9cde6');
  });
  c.drawImage(cv, x, y);
}

// ---------- Guirnaldas de las paredes ----------
const onWall = new Set(OBJECTS.filter((o) => ['picture', 'screen', 'board', 'sign', 'gamesSign', 'neon', 'panel'].includes(o.t))
  .flatMap((o) => Array.from({ length: o.w || 1 }, (_, i) => `${o.x + i},${o.y}`)));
const runs = []; // tramos de pared libre, arriba de cada ambiente: [x0, x1, y]
for (const z of ZONES) {
  if (z.id === 'terrace' || (z.id === 'games' && z.floor === 'wood')) continue;
  const y = z.id === 'games' ? 28 : z.y0 - 1, x1 = z.id === 'games' ? 65 : z.x1;
  let from = null;
  for (let x = z.id === 'games' ? 38 : z.x0; x <= x1 + 1; x++) {
    const free = x <= x1 && WALLS[y][x] && WALLS[y][x] !== 'door' && !onWall.has(`${x},${y}`);
    if (free && from === null) from = x;
    if (!free && from !== null) { if (x - from >= 2) runs.push([from * TILE, x * TILE, y * TILE + 8]); from = null; }
  }
}
const pennant = (c, x, y, col, hi) => { px(c, x - 3, y, 7, 1, INK); for (let j = 0; j < 4; j++) { const w = 3 - j; px(c, x - w - 1, y + 1 + j, w * 2 + 3, 1, INK); px(c, x - w, y + 1 + j, w * 2 + 1, 1, col); } px(c, x - 3, y + 1, 2, 1, hi); px(c, x, y + 5, 1, 1, INK); };
const dot = (c, x, y, col, hi = '#fff') => { px(c, x - 2, y - 1, 4, 3, INK); px(c, x - 1, y - 2, 2, 5, INK); px(c, x - 1, y - 1, 2, 3, col); px(c, x - 1, y - 1, 1, 1, hi); };
const bloom = (c, x, y, col) => { px(c, x - 1, y, 3, 1, col); px(c, x, y - 1, 1, 3, col); px(c, x, y, 1, 1, P.y); };
const bunting = (colors) => ({ rope: '#f3ead8', gap: 9, item: (c, x, y, i) => pennant(c, x, y, colors[i % colors.length], 'rgba(255,255,255,0.6)') });
const vine = (a, b, item) => ({ rope: b, thick: a, gap: 8, item });

// ---------- Los ambientes ----------
const HALL = ['11,13', '36,13', '57,13', '64,13', '37,24', '58,10', '63,24', '1,15', '70,1', '70,24'];
/**
 * wall: guirnalda de las paredes · plants: cómo quedan las plantas · swap: 'x,y' de una planta -> otro dibujo
 * view: qué parte de la terraza se ve en la muestra del panel (casillero de arriba a la izquierda)
 * decor: [dibujo, x, y] sueltos, en casilleros · fall: lo que cae en la terraza · bulbs: luces de la terraza
 */
export const THEMES = {
  neutral: { name: 'Neutral', icon: '🏢' },
  summer: {
    name: 'Verano', icon: '🏖️', view: [2, 34.4],
    wall: bunting(['#ff8a5c', '#ffd75e', '#3fb8b0', '#fbfaf2']),
    swap: Object.fromEntries(['21,36', '10,24', '34,35', '1,35'].map((k) => [k, 'palma'])),
    decor: [[beachBall, 14, 40], [sandCastle, 8, 39], [surfboard, 3, 36], [cooler, 24, 43], [surfboard, 8, 24], [beachBall, 33, 37]],
    grass: 'sand',
  },
  autumn: {
    name: 'Otoño', icon: '🍂',
    wall: vine('#b8502e', '#7d3a2c', (c, x, y, i) => { const col = ['#f5b548', '#e07f2e', '#c9432e'][i % 3]; px(c, x - 2, y, 5, 3, INK); px(c, x - 1, y - 1, 3, 5, INK); px(c, x - 1, y, 3, 3, col); px(c, x, y, 1, 3, '#7d2f2c'); }),
    plants: 'autumn',
    swap: Object.fromEntries(HALL.map((k, i) => [k, i % 2 ? pumpkins : null]).filter(([, v]) => v)),
    decor: [[leafPile, 24, 43], [leafPile, 4, 39], [pumpkins, 8, 35], [pumpkins, 22, 34], [leafPile, 32, 37], [pumpkins, 8, 24]],
    grass: 'autumn', fall: 'leaves',
  },
  winter: {
    name: 'Invierno', icon: '❄️',
    wall: { rope: '#dff0ff', gap: 8, item: (c, x, y, i) => { if (i % 2) { px(c, x - 1, y, 3, 2, INK); px(c, x - 1, y, 3, 1, P.c); px(c, x, y + 1, 1, 4, P.c); px(c, x + 1, y + 1, 1, 2, '#7fb4dc'); } else { px(c, x - 2, y + 1, 5, 1, P.w); px(c, x, y - 1, 1, 5, P.w); px(c, x - 1, y, 1, 1, P.c); px(c, x + 1, y, 1, 1, P.c); px(c, x - 1, y + 2, 1, 1, P.c); px(c, x + 1, y + 2, 1, 1, P.c); } } },
    decor: [[snowman, 24, 43], [snowman, 14, 40], [snowman, 22, 34]],
    grass: 'snow', snow: true, fall: 'snow',
  },
  spring: {
    name: 'Primavera', icon: '🌸', view: [5.5, 33.8],
    wall: vine(P.g, P.G, (c, x, y, i) => bloom(c, x, y + 1, ['#f39ab8', '#fbfaf2', '#ff8a5c', '#c79af0'][i % 4])),
    plants: 'spring',
    decor: [[flowerBed, 24, 43], [flowerBed, 32, 37], [flowerBed, 4, 39], [flowerBed, 8, 35], [flowerBed, 8, 24]],
    grass: 'flowers', fall: 'petals', butterflies: true,
  },
  christmas: {
    name: 'Navidad', icon: '🎄',
    wall: vine('#378a50', '#24624c', (c, x, y, i) => (i % 4 === 2 ? (px(c, x - 3, y - 1, 7, 4, INK), px(c, x - 2, y, 2, 2, P.r), px(c, x + 1, y, 2, 2, P.r), px(c, x, y, 1, 3, P.R)) : dot(c, x, y + 1, LIGHTS[i % 4]))),
    swap: { ...Object.fromEntries(HALL.map((k) => [k, poinsettia])), '10,24': xmasTree, '21,36': xmasTree, '56,1': xmasTree, '65,44': xmasTree, '35,15': xmasTree },
    decor: [[gifts, 8, 24], [gifts, 23, 36], [gifts, 55, 2], [gifts, 63, 44]],
    bulbs: LIGHTS,
  },
  worldcup: {
    name: 'Mundial', icon: '⚽', view: [25.5, 34.2],
    wall: bunting(['#74bfe8', '#fbfaf2']),
    swap: { '10,24': cup, '21,36': cup, '65,44': cup },
    decor: [[goal, 28, 36], [football, 24, 43], [football, 14, 40], [football, 8, 24], [football, 32, 37], [football, 63, 44]],
    flags: [[20.5, 27.5, 64, 20]],
    grass: 'pitch', fall: 'paper', bulbs: ['#8fd0f5', '#fff8e6'],
  },
  anniversary: {
    name: 'Aniversario', icon: '🎉',
    wall: bunting(['#ec6a54', '#ffd75e', '#5fb0e6', '#8fce62', '#c79af0']),
    swap: { '10,24': bigCake, '21,36': bigCake },
    banner: [[321, 440]], balloons: [[1.5, 23.8], [8.8, 24.4], [19.6, 36.6], [23.4, 36.6], [37.4, 10.4], [56.4, 10.4], [34.4, 43.8], [1.4, 43.8], [64.4, 44.4]],
    fall: 'confetti', bulbs: ['#ffd75e', '#ff9fd0', '#8fd0f5'],
  },
};
/** Un ambiente válido: lo que venga de la base, o Neutral. */
export const cleanTheme = (id) => (Object.hasOwn(THEMES, id ?? '') ? id : 'neutral');

// ---------- Piso ----------
const terrace = LEVELS.find((l) => l.id === 'terrace');
const CONFETTI = ['#ec6a54', '#ffd75e', '#5fb0e6', '#8fce62', '#c79af0', '#fbfaf2'];
const grassZones = ZONES.filter((z) => z.floor === 'grass');

function ground(c, x, y, kind) { // un casillero de pasto
  const X = x * TILE, Y = y * TILE, z = grassZones.find((g) => x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1);
  const edge = { t: y === z.y0, b: y === z.y1, l: x === z.x0, r: x === z.x1 };
  const speck = (n, cols, w = 1, h = 1) => { for (let k = 0; k < n; k++) { const v = hash(x * 13 + k, y * 7 + k * 3); px(c, X + 1 + (v % 14), Y + 1 + ((v >>> 5) % 13), w, h, cols[(v >>> 10) % cols.length]); } };
  const sides = (light, dark, deep) => {
    if (edge.t) px(c, X, Y, 16, 1, light);
    if (edge.l) px(c, X, Y, 1, 16, light);
    if (edge.r) px(c, X + 15, Y, 1, 16, dark);
    if (edge.b) { px(c, X, Y + 13, 16, 2, dark); px(c, X, Y + 15, 16, 1, deep); }
  };
  if (kind === 'sand') {
    if (z.x0 > 15) return false; // sólo el solárium es playa
    px(c, X, Y, 16, 16, '#ecd29a');
    for (let k = 0; k < 2; k++) { const v = hash(x, y * 3 + k); px(c, X + (v % 8), Y + 4 + k * 7, 6, 1, '#dcbc7c'); px(c, X + (v % 8) + 1, Y + 3 + k * 7, 4, 1, '#f8e6ba'); }
    speck(2, ['#c9a462', '#fbf0d0']);
    if (hash(x, y) % 11 === 0) { px(c, X + 5, Y + 6, 4, 3, '#f7b7a0'); px(c, X + 6, Y + 5, 2, 1, '#f7b7a0'); px(c, X + 6, Y + 6, 1, 3, '#d98a74'); }
    sides('#f8e6ba', '#c9a462', '#96733f');
  } else if (kind === 'snow') {
    px(c, X, Y, 16, 16, '#eaf2fa');
    const v = hash(x, y);
    px(c, X + (v % 6), Y + 5 + (v >>> 4) % 4, 8, 1, '#cfdff0'); px(c, X + 1 + (v % 6), Y + 4 + (v >>> 4) % 4, 5, 1, '#ffffff');
    speck(2, ['#ffffff', '#cfdff0']);
    if (v % 7 === 0) { px(c, X + 10, Y + 11, 1, 2, '#6f9a6a'); px(c, X + 12, Y + 10, 1, 3, '#6f9a6a'); }
    sides('#ffffff', '#b9cde6', '#8aa3c6');
  } else if (kind === 'autumn') {
    px(c, X, Y, 16, 16, '#a9a04a');
    speck(4, ['#8a8a3e', '#c4b65c'], 1, 2);
    speck(hash(x, y) % 3 + 1, ['#d9682e', '#e0a83c', '#b3472e'], 2, 1);
    sides('#c4b65c', '#8a8a3e', '#5f5a34');
  } else if (kind === 'flowers') {
    for (let k = 0; k < 2; k++) { const v = hash(x + k * 9, y * 5); if (v % 3) bloom(c, X + 2 + (v >>> 3) % 11, Y + 2 + (v >>> 8) % 10, ['#f39ab8', '#fbfaf2', '#c79af0', '#ff8a5c'][(v >>> 12) % 4]); }
    return true;
  } else if (kind === 'pitch') {
    if ((y - z.y0) % 2) px(c, X, Y, 16, 16, 'rgba(255,255,255,0.10)');
  }
  return true;
}
function pitchLines(c) {
  for (const z of grassZones) {
    const x = z.x0 * TILE + 4, y = z.y0 * TILE + 4, w = (z.x1 - z.x0 + 1) * TILE - 8, h = (z.y1 - z.y0 + 1) * TILE - 11, L = '#eef7ea';
    px(c, x, y, w, 1, L); px(c, x, y + h, w, 1, L); px(c, x, y, 1, h, L); px(c, x + w, y, 1, h + 1, L); px(c, x, y + (h >> 1), w, 1, L);
    for (const top of [true, false]) { const b = w * 0.5, X = x + (w - b) / 2, Y = top ? y : y + h - 20; px(c, X, Y, 1, 20, L); px(c, X + b, Y, 1, 20, L); px(c, X, top ? Y + 20 : Y, b + 1, 1, L); }
    for (let a = 0; a < 120; a++) px(c, x + w / 2 + 20 * Math.cos((a * Math.PI) / 60), y + h / 2 + 20 * Math.sin((a * Math.PI) / 60), 1, 1, L);
  }
}
function litter(c, theme) { // lo que quedó sobre la madera de la terraza
  const { X, Y, W, H } = { X: terrace.x0 * TILE, Y: terrace.y0 * TILE, W: 36 * TILE, H: 19 * TILE };
  const put = (n, draw) => { for (let i = 0; i < n; i++) { const v = hash(i, 91); draw(X + 8 + (v % (W - 16)), Y + 18 + ((v >>> 11) % (H - 34)), hash(i, 7)); } };
  if (theme === 'autumn') put(130, (x, y, v) => { const col = ['#d9682e', '#f5b548', '#b3472e', '#e07f2e'][v % 4], L = v & 8 ? 1 : -1; px(c, x - 2, y + 2, 5, 1, 'rgba(60,30,40,0.25)'); px(c, x - 1, y - 1, 3, 3, col); px(c, x - 2, y, 5, 1, col); px(c, x + L, y - 2, 1, 1, col); px(c, x, y, 1, 2, '#7d2f2c'); });
  if (theme === 'spring') put(150, (x, y, v) => px(c, x, y, 2, v % 2 + 1, v % 3 ? '#ffc6d9' : '#f39ab8'));
  if (theme === 'worldcup') put(110, (x, y, v) => px(c, x, y, v % 2 ? 2 : 1, v % 2 ? 1 : 2, v % 5 < 2 ? '#fbfaf2' : '#8fd0f5'));
  if (theme === 'anniversary') {
    put(150, (x, y, v) => px(c, x, y, v % 2 ? 2 : 1, v % 2 ? 1 : 2, CONFETTI[v % 6]));
    for (let i = 0; i < 60; i++) { const v = hash(i, 5); px(c, TILE + (v % 156), 16 * TILE + ((v >>> 9) % 136), v % 2 ? 2 : 1, v % 2 ? 1 : 2, CONFETTI[(v >>> 4) % 6]); }
  }
  if (theme === 'winter') for (let i = 0; i < 26; i++) { // manchones de nieve
    const v = hash(i, 3), x = X + 10 + (v % (W - 60)), y = Y + 22 + ((v >>> 10) % (H - 50)), w = 12 + (v >>> 5) % 18, h = 3 + (v >>> 8) % 4;
    for (let j = -h; j <= h; j++) { const k = Math.round(w * Math.sqrt(1 - (j / (h + 0.5)) ** 2)); px(c, x - k + 10, y + j, k * 2, 1, j > h - 2 ? '#cfdff0' : '#f2f7fc'); }
  }
}

/** Debajo de los muebles. La llama renderMap (tiles.js). */
export function drawSeasonFloor(c, id) {
  const t = THEMES[id];
  if (id === 'neutral') return;
  litter(c, id);
  if (t.grass) for (const z of grassZones) for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) ground(c, x, y, t.grass);
  if (t.grass === 'pitch') pitchLines(c);
}

/** Guirnaldas de las paredes: van detrás de los muebles. */
export function drawSeasonWalls(c, id) {
  const { wall } = THEMES[id];
  if (!wall) return;
  for (const [x0, x1, y] of runs) {
    const n = Math.max(1, Math.round((x1 - x0) / 48)), span = (x1 - x0) / n;
    const drop = (i) => { const k = (i % span) / span; return Math.round(3.4 * 4 * k * (1 - k)); };
    for (let i = 0; i < x1 - x0; i++) { const Y = y + drop(i); if (wall.thick) { px(c, x0 + i, Y - 1, 1, 4, INK); px(c, x0 + i, Y, 1, 2, (i * 5) % 7 < 4 ? wall.thick : wall.rope); } else px(c, x0 + i, Y, 1, 1, wall.rope); }
    const m = Math.floor((x1 - x0) / wall.gap);
    for (let k = 0; k < m; k++) { const i = Math.round((k + 0.5) * ((x1 - x0) / m)); wall.item(c, x0 + i, y + drop(i), k); }
  }
}

// ---------- Muebles ----------
/** Cosas sueltas del ambiente, como objetos del mapa: renderMap las ordena con los demás muebles. */
export const seasonObjects = (id) => (THEMES[id].decor ?? []).map(([draw, x, y]) => ({ t: 'season', x, y, draw }));
/** Dónde se apoya lo que reemplaza a una planta: un poco corrido si está contra una pared. */
const spot = (x, y) => [x * TILE + (WALLS[y][x + 1] || x === 34 ? 2 : WALLS[y][x - 1] ? 13 : 8), Math.max(y * TILE + 14, 49)];
const ON_TERRACE = (o) => o.x < 36 && o.y >= 27;
const SNOWY = new Set(['plant', 'planter', 'parasol', 'lantern', 'rail', 'grill', 'trash', 'lounger', 'pingpong', 'puff', 'sidetable']);
/** Si el ambiente cambia el dibujo de ese objeto, lo dibuja y devuelve true. base: cómo se dibuja siempre. */
export function drawSeasonObject(c, o, X, Y, id, base) {
  if (o.t === 'season') { o.draw(c, X + 8, Y + 14); return true; }
  if (id === 'neutral') return false;
  const t = THEMES[id], other = t.swap?.[`${o.x},${o.y}`];
  if (o.t === 'plant' && other) {
    if (typeof other === 'string') base(c, { ...o, kind: other }); else other(c, ...spot(o.x, o.y));
    return true;
  }
  if (o.t === 'plant' && t.plants && (t.plants !== 'spring' || ON_TERRACE(o) || BIG_PLANTS.includes(o.kind))) {
    const left = WALLS[o.y][o.x - 1], right = WALLS[o.y][o.x + 1], big = BIG_PLANTS.includes(o.kind);
    seasonPlant(c, o.kind, !big ? X + 8 : left ? X + 16 : right ? X : X + 8, big ? Math.max(Y + 14, 33) : Y + 14, t.plants);
    return true;
  }
  if (o.t === 'planter' && t.plants === 'autumn') {
    const w = o.w * TILE, cv = canvas(w + 8, 32), k = cv.getContext('2d');
    k.translate(4 - X, 10 - Y); base(k, o);
    const img = k.getImageData(0, 0, w + 8, 32), d = img.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && isGreen(d[i], d[i + 1], d[i + 2])) [d[i], d[i + 1], d[i + 2]] = hex(RECOLOR.autumn(d[i], d[i + 1], d[i + 2], (i / 4) % (w + 8), i >> 9));
    k.putImageData(img, 0, 0); c.drawImage(cv, X - 4, Y - 10);
    return true;
  }
  if (t.snow && ON_TERRACE(o) && SNOWY.has(o.t)) {
    const w = (o.w || 1) * TILE, h = (o.h || 1) * TILE;
    snowed(c, X - 18, Y - 34, w + 36, h + 54, (k) => base(k, o), o.t === 'rail' || o.t === 'lantern' ? 1 : 2);
    return true;
  }
  return false;
}
/** Encima de todo lo fijo: banderas, carteles y banderines de la terraza. */
export function drawSeasonSigns(c, id, garland) {
  const t = THEMES[id];
  for (const [x, y, w, h] of t.flags ?? []) flag(c, x * TILE, y * TILE, w, h);
  for (const [x, y] of t.banner ?? []) { banner(c, x + 21, y, 'FELIZ', ['#ec6a54', '#e0912a', '#4f9ad6', '#4fa854', '#a06cd0']); banner(c, x, y + 13, 'ANIVERSARIO', ['#4f9ad6', '#a06cd0', '#ec6a54', '#4fa854', '#e0912a']); }
  if (t.bulbs) garland((x, y, i) => { px(c, x - 1, y - 1, 4, 4, INK); px(c, x, y, 2, 2, t.bulbs[i % t.bulbs.length]); px(c, x, y, 1, 1, '#fff'); });
}

// ---------- Luz de noche ----------
const trees = (id) => Object.entries(THEMES[id].swap ?? {}).filter(([, d]) => d === xmasTree).map(([k]) => { const [x, y] = k.split(',').map(Number); return spot(x, y); });
/** Luces que suma el ambiente: { sources, bulbs, garland } para lighting.js. */
export function seasonLights(id) {
  const list = trees(id);
  return {
    garland: THEMES[id].bulbs ?? null,
    sources: list.map(([x, y]) => ({ x, y: y - 16, r: 52, color: [150, 112, 56], squash: 0.95 })),
    bulbs: list.flatMap(([x, y]) => TREE_LIGHTS.map(([dx, dy, k]) => [x + dx, y + dy, 2, 2, LIGHTS[k]])),
  };
}

// ---------- Lo que se mueve ----------
export const seasonBalloons = (id) => (THEMES[id].balloons ?? []).map(([x, y]) => ({ x: Math.round(x * TILE), y: Math.round(y * TILE) }));
export const drawSeasonBalloons = (c, b, now) => drawBalloons(c, b.x, b.y, now + b.x * 50);
/** Luces del arbolito que titilan, de a una. */
export function drawTwinkle(c, id, now) {
  trees(id).forEach(([x, y], n) => TREE_LIGHTS.forEach(([dx, dy], k) => { if ((Math.floor(now / 420) + k * 5 + n * 3) % 6 === 0) { px(c, x + dx - 1, y + dy, 4, 2, 'rgba(255,255,255,0.55)'); px(c, x + dx, y + dy - 1, 2, 4, 'rgba(255,255,255,0.55)'); px(c, x + dx, y + dy, 2, 2, '#fffdf0'); } }));
}
// n: cuántos · v: píxeles por segundo · sway: cuánto se hamacan
const FALL = {
  snow: { n: 170, v: 15, sway: 5, draw: (c, x, y, v) => { if (v % 3) { px(c, x, y + 1, 2, 2, 'rgba(70,90,140,0.35)'); px(c, x, y, 2, 2, '#ffffff'); } else px(c, x, y, 1, 1, '#ffffff'); } },
  leaves: { n: 26, v: 13, sway: 14, draw: (c, x, y, v, turn) => { const col = ['#d9682e', '#f5b548', '#c9432e'][v % 3]; if (turn > 0) { px(c, x, y, 3, 1, col); px(c, x + 1, y - 1, 1, 3, col); } else { px(c, x, y, 1, 3, col); px(c, x + 1, y + 1, 1, 1, '#7d2f2c'); } } },
  petals: { n: 30, v: 10, sway: 12, draw: (c, x, y, v, turn) => px(c, x, y, turn > 0 ? 2 : 1, turn > 0 ? 1 : 2, v % 3 ? '#ffc6d9' : '#f39ab8') },
  paper: { n: 34, v: 17, sway: 7, draw: (c, x, y, v, turn) => px(c, x, y, turn > 0 ? 2 : 1, turn > 0 ? 1 : 2, v % 2 ? '#fbfaf2' : '#8fd0f5') },
  confetti: { n: 40, v: 17, sway: 7, draw: (c, x, y, v, turn) => px(c, x, y, turn > 0 ? 2 : 1, turn > 0 ? 1 : 2, CONFETTI[v % 6]) },
};
/** Nieve, hojas, pétalos o papelitos sobre la terraza, y mariposas en primavera. */
export function drawSeasonAir(c, id, level, now, weather = null) {
  const t = weather?.kind === 'rain' ? {} : weather?.kind === 'snow' ? { fall: 'snow' } : THEMES[id]; // si llueve o nieva de verdad, manda eso
  if (level.id !== 'terrace') return;
  const { X, Y, W, H } = level, s = now / 1000;
  const f = FALL[t.fall];
  if (f) for (let i = 0; i < f.n; i++) {
    const a = hash(i, 21), speed = f.v * (0.75 + (a % 50) / 100), trip = (a % H + s * speed) / H, lap = Math.floor(trip);
    const x = hash(i, lap % 997) % W, wave = Math.sin(s * 0.9 + i * 1.7);
    f.draw(c, Math.round(X + ((x + wave * f.sway + W) % W)), Math.round(Y + (trip - lap) * H), a >>> 7, Math.sin(s * 2.2 + i));
  }
  if (t.butterflies) for (let i = 0; i < 4; i++) {
    const [cx, cy] = [[28, 40], [8, 39], [29, 29], [17, 43]][i], a = s * 0.35 + i * 2;
    const x = Math.round(cx * TILE + 26 * Math.sin(a) + 9 * Math.sin(a * 2.7)), y = Math.round(cy * TILE + 14 * Math.sin(a * 1.6) + 3 * Math.sin(s * 5 + i)), open = Math.floor(s * 7 + i) % 2;
    const col = ['#ffb84d', '#8fd0f5', '#f39ab8', '#fbfaf2'][i];
    px(c, x, y, 1, 3, INK);
    if (open) { px(c, x - 2, y - 1, 2, 2, col); px(c, x + 1, y - 1, 2, 2, col); px(c, x - 1, y + 1, 1, 1, col); px(c, x + 1, y + 1, 1, 1, col); } else { px(c, x - 1, y - 1, 1, 3, col); px(c, x + 1, y - 1, 1, 3, col); }
  }
}
