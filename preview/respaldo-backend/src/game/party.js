// Festejo de cumpleaños: globos y torta con velitas sobre el escritorio de quien cumple.
import { INK, px } from './furniture.js';
import { TILE } from './map.js';

const C = { k: INK, w: '#fff8ea', W: '#e3d3cf', p: '#f58fb0', P: '#cf5f8a', c: '#8f5139', d: '#6b3a30', r: '#e0483e', s: '#dde0e8', S: '#9499b3' };
const CAKE = [
  '.kkkkkkkkkkkk.',
  'kwrwwwrwwwrwWk',
  'kwwwwwwwwwwwWk',
  'kpwppwpppwppPk',
  'kpppppppppppPk',
  'kccccccccccddk',
  'kwwwwwwwwwwWWk',
  'kccccccccccddk',
  'ksssssssssssSk',
  '.kkkkkkkkkkkk.',
];
const CANDLES = [[3, '#41a6f6'], [6, '#ffd23f'], [9, '#5fc46a']];
const BALLOON = ['..kkkkk..', '.kbbbbbk.', 'kbhhbbbbk', 'kbhbbbbbk', 'kbbbbbbdk', 'kbbbbbbdk', 'kbbbbbddk', '.kbbbddk.', '..kkdkk..', '...kdk...', '....k....'];
const COLORS = [{ b: '#f0626a', h: '#ffc4c0', d: '#b83a52' }, { b: '#ffcf4a', h: '#fff3bd', d: '#d08f2c' }, { b: '#4fa3ea', h: '#c2e6ff', d: '#2f6bb8' }];
// [corrimiento, altura] de cada globo respecto del nudo; el del medio va adelante
const PLACES = [[-6, 22], [6, 20], [0, 29]];

function art(c, list, x, y, pal) {
  list.forEach((row, j) => [...row].forEach((ch, i) => { const col = pal[ch]; if (col) px(c, x + i, y + j, 1, 1, col); }));
}

export function drawCake(c, cx, by, now) {
  const x = cx - 7, y = by - CAKE.length;
  for (const [dx, color] of CANDLES) { // velitas, con la llama que titila
    const f = Math.floor(now / 130 + dx * 1.7) % 3;
    px(c, x + dx, y - 3, 2, 4, color);
    px(c, x + dx, y - 3, 1, 1, '#ffffff');
    px(c, x + dx, y - 6, 2, 3, '#ff9447');
    px(c, x + dx + (f === 1 ? 1 : 0), y - 7, 1, 2, '#ffb84d');
    px(c, x + dx + (f === 2 ? 1 : 0), y - 5, 1, 2, '#fff3a8');
  }
  art(c, CAKE, x, y, C);
}

/** Tres globos atados en (x, y), cada uno con su vaivén. */
export function drawBalloons(c, x, y, now) {
  const at = PLACES.map(([dx, h], i) => [
    x + dx + Math.round(Math.sin(now / 1100 + i * 2.1) * 1.6),
    y - h + Math.round(Math.sin(now / 800 + i * 1.7)),
  ]);
  for (const [bx, by] of at) { // hilos
    for (let j = by; j < y; j++) px(c, Math.round(x + (bx - x) * ((y - j) / (y - by)) ** 1.6), j, 1, 1, '#f1eef4');
  }
  at.forEach(([bx, by], i) => art(c, BALLOON, bx - 4, by - 10, { k: INK, ...COLORS[i] }));
  px(c, x - 1, y - 1, 3, 2, INK); px(c, x, y - 1, 1, 1, '#f0626a'); // nudo
}

/** desk: { x, y, w, side } (DESKS en map.js) */
export function drawParty(c, desk, now) {
  const X = desk.x * TILE, Y = desk.y * TILE, W = desk.w * TILE, north = desk.side === 'north';
  drawBalloons(c, X + 4, Y + (north ? 1 : 0), now + X * 50);
  drawCake(c, X + W - 9, Y + (north ? 6 : 5), now + X * 50);
}

// ---------- Notitas pegadas (src/deskNotes.js) ----------
const NOTE = [
  'kkkkkkk',
  'kyyyyyk',
  'kylllyk',
  'kyyyyyk',
  'kyllyYk',
  'kyyyYdk',
  'kkkkkk.',
];
const NOTE_LIFT = [ // la esquina se levanta un poquito, como con el aire del aire acondicionado
  'kkkkkkk',
  'kyyyyyk',
  'kylllyk',
  'kyyyyyk',
  'kyllYdk',
  'kyyYdk.',
  'kkkkk..',
];
const PAPERS = [
  { y: '#ffe066', Y: '#f0c341', d: '#c9962c', l: '#a98a45' },
  { y: '#ffa8c9', Y: '#ef86ad', d: '#c25c86', l: '#9c5a78' },
  { y: '#a8e1ff', Y: '#82c6ee', d: '#4f93c4', l: '#4f7896' },
];

/** count papelitos en el escritorio desk: pegados en el monitor (o en la tapa de la notebook) */
export function drawDeskNotes(c, desk, count, now) {
  const cx = desk.x * TILE + (desk.w * TILE) / 2, Y = desk.y * TILE;
  const [x, y] = desk.side === 'north' ? [cx + 3, Y - 10] : [cx + 6, Y - 9];
  const n = Math.min(count, 3);
  for (let i = n - 1; i >= 0; i--) { // el más nuevo, adelante
    const lift = i === 0 && (now / 1000 + desk.x * 0.7) % 6 < 0.35;
    art(c, lift ? NOTE_LIFT : NOTE, x - i * 2, y - i * 2, { k: INK, ...PAPERS[i] });
  }
}

// ---------- Música que sale de la radio ----------
const QUAVER = ['..kk', '..k.', '..k.', 'kkk.', 'kk..'];
/** Dos notitas musicales que suben desde (x, y) y se desvanecen. Sin RADIO, nada. */
export function drawMusic(c, at, now) {
  if (!at) return;
  for (let i = 0; i < 2; i++) {
    const k = ((now / 2600 + i / 2) % 1); // 0..1: sube y se apaga
    const x = Math.round(at.x + Math.sin(k * 6 + i * 2) * 2 + i * 5), y = Math.round(at.y - k * 12);
    const a = (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8) * 0.85;
    const col = `rgba(${i ? '255,205,117' : '65,166,246'},${a.toFixed(2)})`;
    QUAVER.forEach((row, j) => [...row].forEach((ch, m) => { if (ch === 'k') px(c, x + m, y + j, 1, 1, col); }));
  }
}
