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

const MATS = {
  blue: ['#2f6db5', '#4c8fda'],
  green: ['#2f7d4a', '#4fa86a'],
  pink: ['#d65a94', '#ff9cc7'],
  galaxy: ['#2b1b52', '#7a4fd0'],
  gold: ['#b5831b', '#ffd76b'],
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
  c.fillStyle = m[1]; c.fillRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = m[0]; c.fillRect(x + 2, y + 2, w - 4, h - 4);
  if (id === 'galaxy') {
    c.fillStyle = '#fff';
    for (const [sx, sy] of [[3, 3], [w - 5, 3], [w - 4, h - 4], [5, h - 4]]) c.fillRect(x + sx, y + sy, 1, 1);
  }
}
