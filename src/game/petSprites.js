// Las mascotas en pixel art: el gato y el perro. Misma luz (arriba a la izquierda) y mismo contorno que los muebles.
import { INK, SHADOW, px } from './furniture.js';

// k contorno · O atigrado · o pelaje · l pelaje con luz · w blanco · p rosa
const C = { k: INK, O: '#b85c38', o: '#e08a45', l: '#f4b568', w: '#fff1dc', p: '#ee8b8b' };

const HEAD = [
  'kk.........kk',
  'kpk.......kpk',
  'klokkkkkkkook',
  'kloOooOooOook',
  'klooooooooook',
  'klowkoookwook', // ojos con brillo
  'klokkoookkook',
  'klowwwpwwwook',
  '.klowwwwwook.',
  '..kkkkkkkkk..',
];
const SHUT = ['klooooooooook', 'klokkoookkook']; // ojos cerrados
const BACK = [
  'kk.........kk',
  'kok.......kok',
  'klokkkkkkkook',
  'kloOooOooOook',
  'kloOooOooOook',
  'klooOoOoOoook',
  'klooooooooook',
  'klooooooooook',
  '.klooooooook.',
  '..kkkkkkkkk..',
];
const ART = {
  sit: [...HEAD,
    '..klowwwook..',
    '.kloowwwoook.',
    '.kloowkwoook.',
    '.kowwwkwwwok.',
    '..kkkkkkkkk..'],
  down: [...HEAD, '..klowwwook..'],
  up: [...BACK, '..klooooook..'],
  side: [
    '.kk.........k....k.',
    'klok.......kpk..kpk',
    'kok........klokkook',
    'kok........klOooOok',
    'klok.......klokookk',
    '.klokkkkkkkklowwwpk',
    '..kllOllOlllokwwwk.',
    '...koOooOoooookkk..',
    '...koOooOooooook...',
    '...koooooowwwwok...'],
  sleep: [
    '......kkkkkkk.....',
    '..k..kkOllOllkk...',
    '.kpkkkpkOlooOook..',
    '.kloOoOokooOooOok.',
    '.klooooookoooOoook',
    '.kkkoookkkooooooOk',
    '.kowwpwwokoooooook',
    '..kwwwwwkkkkkooOok',
    '..kwwklOooOoowkook',
    '...kkkkkkkkkkkkkk.'],
};

const rows = (c, art, X, Y, flip, pal = C) => art.forEach((row, y) => {
  for (let x = 0; x < row.length; x++) if (pal[row[x]]) px(c, X + (flip ? row.length - 1 - x : x), Y + y, 1, 1, pal[row[x]]);
});

// Patas: [x, adelantada o atrás según el paso, de este lado]
function leg(c, x, y, h, near) {
  px(c, x - 1, y, 4, h + 1, INK);
  px(c, x, y, 2, h, near ? C.o : C.O);
  px(c, x, y + h - 1, 2, 1, C.w);
}

/**
 * Dibuja el gato con los pies en (cx, by).
 * pose: 'sit' | 'wash' | 'walk' | 'sleep' · dir: 'down' | 'up' | 'left' | 'right' · step: 0..3 · shut: ojos cerrados
 */
export function drawCat(c, cx, by, { pose, dir = 'down', step = 0, shut = false, tail = 0, lift = 0 }) {
  const sw = pose === 'sleep' || (pose === 'walk' && (dir === 'left' || dir === 'right')) ? 13 : 9;
  if (!lift) { // en el piso: sombra
    px(c, cx - (sw >> 1), by - 1, sw, 2, SHADOW); px(c, cx - (sw >> 1) - 1, by, sw + 2, 1, SHADOW);
  }
  const y = by - lift;
  if (pose === 'sleep') { 
    rows(c, ART.sleep, cx - 9, y - 10, false);
    if (tail) { px(c, cx - 2, y - 11, 5, 1, INK); px(c, cx - 2, y - 10, 5, 1, C.l); } // respira
    return;
  }
  if (pose === 'walk' && (dir === 'left' || dir === 'right')) {
    const flip = dir === 'left', X = cx - 9, top = y - 13;
    const at = (x) => X + (flip ? 17 - x : x);
    const swing = [0, 1, 0, -1][step];
    leg(c, at(5 - swing), top + 9, step === 1 ? 2 : 3, false);
    leg(c, at(13 - swing), top + 9, step === 3 ? 2 : 3, false);
    leg(c, at(4 + swing), top + 9, step === 3 ? 2 : 3, true);
    leg(c, at(11 + swing), top + 9, step === 1 ? 2 : 3, true);
    rows(c, ART.side, X, top, flip);
    return;
  }
  const X = cx - 6;
  if (pose === 'walk') {
    const top = y - 14, up = dir === 'up', t = step % 2;
    if (!up) { px(c, X + 10, top + 3 + t, 4, 8, INK); px(c, X + 11, top + 4 + t, 2, 7, C.o); } // cola
    for (const [x, high] of [[3, step === 1], [8, step === 3]]) leg(c, X + x, top + 11, high ? 1 : 2, true);
    rows(c, up ? ART.up : ART.down, X, top, false);
    if (up) { px(c, X + 5 + t, top + 5, 3, 7, C.O); px(c, X + 6 + t, top + 4, 1, 7, C.l); px(c, X + 6 + t, top + 4, 1, 2, C.w); }
    return;
  }
  // sentado: la cola asoma al costado y se mueve
  const top = y - 15, t = tail ? 1 : 0;
  px(c, X + 11, top + 13, 4, 2, INK); px(c, X + 11, top + 13, 3, 1, C.o);
  px(c, X + 13, top + 9 - t, 3, 5 + t, INK); px(c, X + 14, top + 10 - t, 1, 4 + t, C.o); px(c, X + 14, top + 10 - t, 1, 1, C.O);
  rows(c, ART.sit, X, top, false);
  if (shut || pose === 'wash') rows(c, SHUT, X, top + 5, false);
  if (pose === 'wash') { // se pasa la patita por la cara
    const up = tail ? 1 : 0;
    px(c, X + 8, top + 6 - up, 4, 6 + up, INK); px(c, X + 9, top + 7 - up, 2, 5 + up, C.o); px(c, X + 9, top + 7 - up, 2, 2, C.w);
  }
}

// ---------- El perro ----------
// w W blanco y su sombra · b l manchas marrones · B orejas · r collar · y chapita · g brillo del ojo
const D = { k: INK, w: '#fbf3e6', W: '#d3c4ba', b: '#a9683c', l: '#cb8d57', B: '#6b3d30', r: '#e0483e', y: '#ffd166', g: '#ffffff', p: '#ee7f86' };
const DOG_HEAD = [
  '....kkkkkkk....',
  '..kkllbwbbbkk..',
  '.kBklbbwbbbkBk.',
  'kBBklbbwbbbkBBk',
  'kBBkbkbwbkbkBBk', // ojos
  'kBBkbkwwwkbkBBk',
  '.kBkwwkkkwwkBk.', // hocico
  '..kkwwwkwwwkk..',
  '....kwwwwwk....',
  '....krryrrk....', // collar
];
const DOG_SHUT = ['kBBkbbbwbbbkBBk', 'kBBkkkwwwkkkBBk'];
const DOG = {
  sit: [...DOG_HEAD,
    '...kwwwwwbbk...',
    '...kwwwwwwbk...',
    '..kwwwwkwwwwk..',
    '..kwwwWkWwwwk..',
    '...kkkkkkkkk...'],
  down: [...DOG_HEAD, '...kwwwwwbbk...'],
  up: [
    '....kkkkkkk....',
    '..kkllbbbbbkk..',
    '.kBklbbbbbbkBk.',
    'kBBklbbbbbbkBBk',
    'kBBkbbbbbbbkBBk',
    'kBBkbbbbbbbkBBk',
    '.kBkbbbbbbbkBk.',
    '..kkkkkkkkkkk..',
    '....krrrrrk....',
    '...kbbbbbbwk...',
    '...kwbbbbwwk...'],
  side: [
    '.kk..........kkkkk...',
    'kwwk........kllbbbk..',
    'kwwk.......kBBkbgkkk.',
    '.kwwk......kBBkbkkwkk',
    '.kwwkkkkkkkkBBkbwwwkk',
    '..kwllllblwwkBkwwwwk.',
    '..kbbbbbbbbwwkrrkkk..',
    '..kbbbbbbbwwwwryk....',
    '..kwwbbbbwwwwwwwk....',
    '..kWWwwwwwwwwwWWk....',
    '...kkkkkkkkkkkkk.....'],
  sleep: [
    '........kkkkkkk.....',
    '......kkllllblbkk...',
    '...kkkkbbbbbbbbbwk..',
    '..kllbkBkbbbbbbwwwk.',
    '.klbbbkBBkbbbbwwwwwk',
    '.kwkkbkBBkwwwwwwwwwk',
    'kkwwwwwkBkwwwwwwwwwk',
    'kwwwwwwwkrkkkkkkwwwk',
    '.kkkwwwwwwwwWWWkwWk.',
    '....kkkkkkkkkkkkkk..'],
};
function paw(c, x, y, h, near) {
  px(c, x - 1, y, 4, h + 1, INK);
  px(c, x, y, 2, h, near ? D.w : D.W);
}

/** Igual que drawCat. pose 'wash' es, en el perro, sacar la lengua. */
export function drawDog(c, cx, by, { pose, dir = 'down', step = 0, shut = false, tail = 0, lift = 0 }) {
  const side = pose === 'walk' && (dir === 'left' || dir === 'right'), sw = pose === 'sleep' || side ? 15 : 11;
  if (!lift) { px(c, cx - (sw >> 1), by - 1, sw, 2, SHADOW); px(c, cx - (sw >> 1) - 1, by, sw + 2, 1, SHADOW); }
  const y = by - lift;
  if (pose === 'sleep') {
    rows(c, DOG.sleep, cx - 10, y - 10, false, D);
    if (tail) { px(c, cx, y - 11, 5, 1, INK); px(c, cx, y - 10, 5, 1, D.l); }
    return;
  }
  if (side) {
    const flip = dir === 'left', X = cx - 10, top = y - 14, at = (x) => X + (flip ? 19 - x : x), swing = [0, 1, 0, -1][step];
    rows(c, DOG.side, X, top, flip, D);
    paw(c, at(6 - swing), top + 10, step === 1 ? 2 : 3, false);
    paw(c, at(14 - swing), top + 10, step === 3 ? 2 : 3, false);
    paw(c, at(4 + swing), top + 10, step === 3 ? 2 : 3, true);
    paw(c, at(12 + swing), top + 10, step === 1 ? 2 : 3, true);
    return;
  }
  const X = cx - 7;
  if (pose === 'walk') {
    const top = y - 14, up = dir === 'up', t = step % 2;
    if (!up) { px(c, X + 11, top + 6 - t, 3, 6, INK); px(c, X + 12, top + 7 - t, 1, 5, D.w); }
    for (const [x, high] of [[4, step === 1], [9, step === 3]]) paw(c, X + x, top + 11, high ? 1 : 2, true);
    rows(c, up ? DOG.up : DOG.down, X, top, false, D);
    if (up) { const s = t ? 1 : -1; px(c, X + 6 + s, top + 4, 3, 5, INK); px(c, X + 6, top + 8, 3, 3, INK); px(c, X + 7 + s, top + 5, 1, 4, D.w); px(c, X + 7, top + 8, 1, 3, D.w); }
    return;
  }
  const top = y - 15, t = tail ? 2 : 0; // mueve la cola contra el piso
  px(c, X + 12, top + 11 - t, 4, 3 + t, INK); px(c, X + 12, top + 12, 2, 1, D.w); px(c, X + 14, top + 12 - t, 1, 1 + t, D.w);
  rows(c, DOG.sit, X, top, false, D);
  if (shut) rows(c, DOG_SHUT, X, top + 4, false, D);
  if (shut || pose === 'wash') { const n = tail ? 3 : 2; px(c, X + 6, top + 8, 3, n, D.p); px(c, X + 5, top + 8, 1, n - 1, INK); px(c, X + 9, top + 8, 1, n - 1, INK); px(c, X + 6, top + 8 + n, 3, 1, INK); }
}

const HEART = ['.k.k.', 'krkrk', 'krrrk', '.krk.', '..k..'];
export function drawHeart(c, x, y) {
  HEART.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') px(c, x + i, y + j, 1, 1, ch === 'k' ? INK : i === 1 && j === 1 ? '#ffb3b8' : '#ee4d5f'); }));
}
