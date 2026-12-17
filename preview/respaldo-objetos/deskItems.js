// Objetos para decorar el escritorio propio. Los ids son los de la tabla cosmetics
// (kinds 'desk_item' y 'desk_mat'); qué tiene desbloqueado cada uno lo valida la base de datos.
import { drawBase } from './assets.js';
import { drawPlant } from './plants.js';

const P = {
  k: '#141a26', w: '#f4f4f4', g: '#9aa5b1', G: '#5f6b7a', r: '#e0483e', R: '#a32c2c', y: '#ffd23f', Y: '#c98f1b',
  o: '#ff9447', n: '#8a5a32', N: '#5c3a1e', e: '#4fae4a', E: '#2c7a3a', b: '#41a6f6', B: '#245f9e', c: '#a6e3ff', p: '#ff8fc0', s: '#f1c27d',
};

const ART = {
  photo: ['kkkkkkkkk', 'knnnnnnnk', 'kncccccnk', 'kncsscsnk', 'kncsscsnk', 'knrrbbbnk', 'knrrbbbnk', 'knnnnnnnk', 'kkkkkkkkk'],
  cactus: ['...kkk...', '...kek...', 'kk.kek.kk', 'kekkekkek', 'keekekeek', '.keeeeek.', '..keEek..', '.kkkkkkk.', '.koooook.', '..kooRk..', '..kkkkk..'],
  books: ['..kkkkkkkk.', '..kyyyyyyk.', '.kkkkkkkkk.', '.kbbbbbwwk.', '.kBBBBBwwk.', 'kkkkkkkkkkk', 'krrrrrrrwwk', 'kRRRRRRRwwk', 'kkkkkkkkkkk'],
  lamp: ['..kkkkk..', '.kyyyyyk.', 'kyywwyyyk', 'kkkkkkkkk', '...kYk...', '...kYk...', '...kYk...', '...kYk...', '..kkYkk..', '.kGGGGGk.', '.kkkkkkk.'],
  duck: ['...kkkk...', '..kyyyyk..', '..kykyykk.', '.kkyyyyook', 'kykkyyykk.', 'kyyyyyyyk.', 'kyYYYyyyk.', '.kkkkkkk..'],
  mate: ['.....kk.', '....kgk.', '...kgk..', '.kkkgkk.', 'keeeeeek', 'kkkkkkkk', 'knnnnnnk', 'knNnnnnk', '.knnnnk.', '..kkkk..'],
  globe: ['..kkkkk..', '.kbeebbk.', 'kbeeebbek', 'kbbeebeek', 'kbbbebbek', 'kbbeebbbk', '.kbbebbk.', '..kkkkk..', '...kYk...', '..kYYYk..', '..kkkkk..'],
  cat: ['.k...k......', 'kokkkok.....', 'kooooookkkk.', 'kkokkooooook', 'kooppoooonok', '.koooonoonok', '.kkooooooook', '..kkkkkkkkk.'],
  trophy: ['.kkkkkkk.', 'kkyyyyykk', 'kykywykyk', 'kykywykyk', '.kkyyykk.', '..kyyYk..', '...kYk...', '...kYk...', '..kkkkk..', '..knnnk..', '..kkkkk..'],
  fishbowl: ['..kkkkkk..', '.kcccccck.', 'kbbbbbbbbk', 'kbobbobbbk', 'kboooowobk', 'kbobboobbk', 'kbbebbbbbk', '.kssssssk.', '..kkkkkk..'],
  rocket: ['....k....', '...krk...', '..krrrk..', '..kwwwk..', '..kwbwk..', '..kwbwk..', '..kwwwk..', '.kkwwwkk.', 'krkwwwkrk', 'krkkkkkrk', 'kk.koyk.k', '...kyk...'],
};

// Alfombrillas. [centro, borde] para las lisas. Las demás: edge (borde) y at(x, y, w, h), el color de cada píxel de adentro.
// Miden unos 24x8 y la computadora tapa el medio: el dibujo se tiene que reconocer por los costados.
const at = (rows) => (x, y) => rows[y % rows.length][x % rows[0].length];
const wheel = ['#ff4d5e', '#ff9447', '#ffd23f', '#4fd66b', '#41c7f6', '#5b7cf0', '#b45cf0', '#ff6fc0'];
const pick = (rows, colors) => { const get = at(rows); return (x, y) => colors[get(x, y)]; };
const MATS = {
  blue: ['#2f6db5', '#4c8fda'],
  green: ['#2f7d4a', '#4fa86a'],
  pink: ['#d65a94', '#ff9cc7'],
  galaxy: ['#2b1b52', '#7a4fd0'],
  gold: ['#b5831b', '#ffd76b'],
  gamer: { // negra con luces de colores en el borde
    edge: (x, y, w, h) => wheel[Math.floor(((x + (y ? h : 0)) / (w + h)) * wheel.length) % wheel.length],
    at: (x, y) => ((x + y) % 4 === 0 ? '#2a2d3d' : '#1e2030'),
  },
  leather: { // cuero con costura
    edge: () => '#a8683c',
    at: (x, y, w, h) => ((y === 0 || y === h - 1) && x % 3 !== 2 ? '#e3b27c' : (x === 0 || x === w - 1) && y % 3 !== 2 ? '#e3b27c' : y > h / 2 ? '#7a4628' : '#8a5230'),
  },
  bamboo: { edge: () => '#8a6a34', at: pick(['aabaacaabaac', 'aabaacaabaac', 'aabaacdabaac', 'aabaacaabaac', 'dabaacaabaac', 'aabaacaabaac'], { a: '#dcbc78', b: '#eed79c', c: '#b08f4e', d: '#b08f4e' }) },
  sailor: { edge: () => '#274b8a', at: (x) => (x % 4 < 2 ? '#f4f4f4' : '#3767b0') },
  dots: { edge: () => '#ffb3a7', at: pick(['aa....', 'aa....', '......', '...aa.', '...aa.', '......'], { a: '#fff3e6', '.': '#e8604f' }) },
  checker: { edge: () => '#5b6172', at: (x, y) => ((Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? '#f0f0ea' : '#23263a') },
  argentina: {
    edge: (x, y, w, h) => (y > h * 0.3 && y < h * 0.65 ? '#d9e2ec' : '#8fd0f5'),
    at: (x, y, w, h) => {
      const t = (y + 0.5) / h, cx = w - 5; // el sol va a un costado, para que no lo tape la computadora
      if (t < 0.34 || t > 0.67) return '#6cb8ea';
      return x >= cx && x <= cx + 1 ? '#f6b73c' : '#ffffff';
    },
  },
  aguayo: { edge: () => '#5a1f3d', at: (x, y) => (y === 3 || y === 4 ? ((x + y) % 3 === 0 ? '#ffd23f' : '#2a2140') : ['#e0483e', '#ff9447', '#ffd23f', null, null, '#4fae4a', '#41a6f6', '#d65a94', '#e0483e'][y]) },
  sakura: { edge: () => '#f0a3bd', at: pick(['..p.........', '.pyp....q...', '..p.........', '........p...', '....q..pyp..', '........p...', '.q..........', '.....q......'], { '.': '#fbe3ea', p: '#ee7fa6', q: '#f5b3c8', y: '#ffd76b' }) },
  waves: { edge: () => '#1f4f80', at: pick(['..ww....', 'wwllww..', 'llmmllww', 'mmmmmmll', 'mmwwmmmm', 'wwddwwmm', 'ddddddww', 'dddddddd'], { '.': '#8fdcf0', w: '#f2fbff', l: '#5cbbe6', m: '#3a92d0', d: '#2b6fae' }) },
  retro: { // atardecer sobre una grilla de neón
    edge: () => '#ff5fb0',
    at: (x, y, w, h) => {
      const hy = Math.round(h / 2);
      if (y >= hy) return y === hy || (x + (y - hy) * (x < w / 2 ? 1 : -1) + 40) % 4 === 0 ? '#37e0f0' : '#2a1458';
      const sun = Math.hypot(x - 2.5, y - hy + 0.5) < 3.2;
      return sun ? (y === hy - 1 ? '#ff7a5c' : '#ffd23f') : ['#3a1c70', '#5d2690', '#93349c', '#c94a96'][Math.max(0, y + 4 - hy)];
    },
  },
  camo: { edge: () => '#36492c', at: pick(['aaabbbbaaccc', 'aabbbbbaaacc', 'ccabbbaddaaa', 'cccaaaddddaa', 'caaadddddbba', 'aaaaaddabbbb', 'abbaaaaccbba', 'bbbbaaccccaa'], { a: '#5f7a40', b: '#3f5a30', c: '#9a9558', d: '#2c3a26' }) },
  watermelon: { // la cáscara en el borde y las semillas adentro
    edge: () => '#2c8a4a',
    at: (x, y, w, h) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? '#d8f2b0' : (y === 2 && x % 6 === 2) || (y === 5 && x % 6 === 5) ? '#3a1420' : y > h / 2 ? '#e84a5c' : '#f5606e'),
  },
  circuit: { edge: () => '#0f5a48', at: pick(['..l.....y...', '..l.....l...', '..lll...l...', '....l...llll', '....y.......', 'lll.....lly.', '..l....l....', '..y....l....'], { '.': '#127058', l: '#58d6a0', y: '#ffd23f' }) },
  rainbow: { edge: () => '#f4f4f4', at: (x, y, w, h) => ['#ef4f5f', '#ff9447', '#ffd23f', '#4fc765', '#41a6f6', '#8d62e0'][Math.min(5, Math.floor((y / h) * 6))] },
};

/** Dibuja el objeto apoyado en by y centrado en cx. */
export function drawDeskItem(c, id, cx, by) {
  if (id === 'mug') { drawBase(c, 'mug', cx, by + 1); return; }
  if (id === 'plant') { drawPlant(c, 'pilea', cx, by - 1, false); return; }
  const art = ART[id];
  if (!art) return;
  const x0 = Math.round(cx - art[0].length / 2), y0 = by - art.length;
  art.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!P[ch]) return;
    c.fillStyle = P[ch];
    c.fillRect(x0 + x, y0 + y, 1, 1);
  }));
}

export function drawDeskMat(c, id, x, y, w, h) {
  const m = MATS[id];
  if (!m) return;
  c.fillStyle = '#141a26'; c.fillRect(x, y, w, h);
  if (m.edge) { // con dibujo
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const edge = i === 1 || j === 1 || i === w - 2 || j === h - 2;
      c.fillStyle = edge ? m.edge(i - 1, j - 1, w - 2, h - 2) : m.at(i - 2, j - 2, w - 4, h - 4);
      c.fillRect(x + i, y + j, 1, 1);
    }
    return;
  }
  c.fillStyle = m[1]; c.fillRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = m[0]; c.fillRect(x + 2, y + 2, w - 4, h - 4);
  if (id === 'galaxy') {
    c.fillStyle = '#fff';
    for (const [sx, sy] of [[3, 3], [w - 5, 3], [w - 4, h - 4], [5, h - 4]]) c.fillRect(x + sx, y + sy, 1, 1);
  }
}
