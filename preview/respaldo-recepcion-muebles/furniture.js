// Escritorios, computadoras y sillas en pixel art. La luz viene de arriba a la izquierda.
// Las sillas tienen una vista por dirección: 'down' (de frente), 'up' (de espaldas) y 'right' (perfil; 'left' es su espejo).

const INK = '#1b1a2b', SHADOW = 'rgba(27,26,60,0.26)';
// Códigos: d contorno · a b c e tapizado, de oscuro a claro · m n metal · 1 2 3 4 madera, de oscura a clara
const PAL = {
  d: INK, a: '#2e3048', b: '#414560', c: '#5b607f', e: '#868cab', m: '#c3c8d6', n: '#7d829b',
  1: '#784638', 2: '#a46c46', 3: '#c08a56', 4: '#dfb47c',
};
const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

// Una vista = { y: fila inicial relativa al tile, rows, front: [desde, hasta] = filas que tapan a quien está sentado }
const OFFICE = {
  down: { y: -4, rows: [
    '....dddddddd....',
    '...deeccccbbd...',
    '...decbbbbbad...',
    '...dcbbbbbbad...',
    '...dcbbbbbbad...',
    '...dcbbbbbbad...',
    '...dcbbbbbbad...',
    '...dcaaaaaaad...',
    '...dcbbbbbbad...',
    '...dbbbbbbaad...',
    '.ddddaaaaaadddd.',
    '.dmdeccccccbdnd.',
    '.dmdcbbbbbbadnd.',
    '.dddaaaaaaaaddd.',
    '...dddddddddd...',
    '......dmnd......',
    '......dmnd......',
    '....ddmmnndd....',
    '...dnnddddnnd...',
    '...dd..dd..dd...',
  ] },
  up: { y: 1, front: [0, 10], rows: [
    '....dddddddd....',
    '...deeccccbbd...',
    '...decbbbbbad...',
    '...dcbbbbbbad...',
    '.ddddbbbbbbdddd.',
    '.dmdcaaaaaaadnd.',
    '.dmdcbbbbbbadnd.',
    '.ddddbbbbbadddd.',
    '....dddddddd....',
    '....daaaaaad....',
    '.....dddddd.....',
    '......dmnd......',
    '....ddmmnndd....',
    '...dnnddddnnd...',
    '...dd..dd..dd...',
  ] },
  right: { y: -1, rows: [
    '..ddd...........',
    '.deccd..........',
    '.decbd..........',
    '.dcbbd..........',
    '.dcbbd..........',
    '.dcbad..........',
    '.dcbad..........',
    '.dcbbd..........',
    '.dcbadddddddd...',
    '.dcbadmmmmnnd...',
    '.ddbadddddddd...',
    '..deccccccccbd..',
    '..dbbbbbbbbaad..',
    '...dddddddddd...',
    '......dmnd......',
    '...dnnmmnnnnd...',
    '...dd..dd..dd...',
  ] },
};

const CAFE = {
  down: { y: 0, rows: [
    '...dddddddddd...',
    '...d44433332d...',
    '...d3dddddd1d...',
    '...d33333322d...',
    '...d3dddddd1d...',
    '...d3dddddd1d...',
    '..dddddddddddd..',
    '..d4444333332d..',
    '..d3333333322d..',
    '..d3333333322d..',
    '..d1111111111d..',
    '..dddddddddddd..',
    '..d2d......d1d..',
    '..d2d......d1d..',
    '..d1d......d1d..',
    '..ddd......ddd..',
  ] },
  up: { y: 1, front: [2, 8], rows: [
    '..dddddddddddd..',
    '..d3333333322d..',
    '..dddddddddddd..',
    '..d4444333332d..',
    '..d3333333322d..',
    '..d3dddddddd1d..',
    '..d3333333322d..',
    '..d2222222211d..',
    '..dddddddddddd..',
    '..d2d......d1d..',
    '..d2d......d1d..',
    '..d2d......d1d..',
    '..d1d......d1d..',
    '..ddd......ddd..',
  ] },
  right: { y: -1, rows: [
    '..ddd...........',
    '..d4d...........',
    '..d3d...........',
    '..d3d...........',
    '..d3d...........',
    '..d3d...........',
    '..d3d...........',
    '..d3d...........',
    '..d3dddddddddd..',
    '..d44433333332d.',
    '..d33333333322d.',
    '..ddddddddddddd.',
    '..d2d......d1d..',
    '..d2d......d1d..',
    '..d1d......d1d..',
    '..ddd......ddd..',
  ] },
};

const ARMCHAIR = {
  right: { y: -2, front: [8, 17], rows: [
    '..ddddd.........',
    '.deecccd........',
    '.decbbad........',
    '.dcbbbad........',
    '.dcbbbad........',
    '.dcbbbad........',
    '.dcbbbad........',
    '.dcbbbad........',
    '.dcbbbadddddddd.',
    '.dcbdddeeccccbd.',
    '.dcbdecccccccad.',
    '.dcbdcbbbbbbbad.',
    '.dcbdcbbbbbbbad.',
    '.dcbdcbbbbbbbad.',
    '.dbadcbbbbbbaad.',
    '.daadbbbbbbaaad.',
    '.dddddddddddddd.',
    '..dnd......dnd..',
  ] },
};
const SEATS = { chair: OFFICE, cafechair: CAFE, armchair: ARMCHAIR };

function paint(c, view, X, Y, mirror, from = 0, to = view.rows.length) {
  for (let r = from; r < to; r++) {
    const row = view.rows[r];
    for (let i = 0; i < 16; i++) {
      if (row[i] !== '.') px(c, X + (mirror ? 15 - i : i), Y + view.y + r, 1, 1, PAL[row[i]]);
    }
  }
}
const viewOf = (kind, dir) => {
  const set = SEATS[kind];
  return set && (set[dir === 'left' ? 'right' : dir] || set.right);
};

/** Silla entera, en el tile (X, Y). kind: 'chair' | 'cafechair' | 'armchair' · dir: hacia dónde mira la persona. */
export function drawSeat(c, kind, X, Y, dir) {
  px(c, X + 2, Y + 14, 13, 2, SHADOW);
  paint(c, viewOf(kind, dir), X, Y, dir === 'left');
}

/** La parte del asiento que queda delante de la persona sentada (respaldo o apoyabrazos). */
export function drawSeatFront(c, kind, X, Y, dir) {
  const view = viewOf(kind, dir);
  if (view?.front) paint(c, view, X, Y, dir === 'left', ...view.front);
}

// ---------- Escritorio ----------
const OAK = { o: '#3d2433', 1: '#6d4038', 2: '#945c40', 3: '#b67e4f', 4: '#c68f5b', 5: '#e0b27a' };

/** Escritorio de W px de ancho en (X, Y): tapa de Y-9 a Y+6 y frente con cajonera hasta Y+15. */
export function drawDesk(c, X, Y, W, seed = 0) {
  px(c, X + 1, Y + 15, W, 2, SHADOW);
  // frente: cajonera a la izquierda, pata a la derecha, hueco en sombra para las piernas
  px(c, X, Y + 6, W, 10, OAK.o);
  px(c, X + 16, Y + 7, W - 21, 8, OAK[1]);
  px(c, X + 16, Y + 7, W - 21, 2, '#54303a');
  px(c, X + 1, Y + 7, 14, 8, OAK[2]);
  px(c, X + 1, Y + 7, 14, 1, OAK[1]);
  px(c, X + 1, Y + 8, 1, 7, OAK[3]);
  px(c, X + 14, Y + 8, 1, 7, OAK[1]);
  px(c, X + 2, Y + 11, 12, 1, OAK[1]);
  for (const y of [Y + 9, Y + 13]) { px(c, X + 5, y, 5, 1, PAL.m); px(c, X + 10, y, 1, 1, PAL.n); }
  px(c, X + W - 4, Y + 7, 3, 8, OAK[2]);
  px(c, X + W - 4, Y + 7, 3, 1, OAK[1]);
  px(c, X + W - 4, Y + 8, 1, 7, OAK[3]);
  // tapa: canto de arriba y de la izquierda con luz, borde del frente redondeado
  px(c, X, Y - 9, W, 16, OAK.o);
  px(c, X + 1, Y - 8, W - 2, 13, OAK[4]);
  px(c, X + 1, Y - 8, W - 2, 1, OAK[5]);
  px(c, X + 1, Y - 8, 1, 12, OAK[5]);
  px(c, X + W - 2, Y - 7, 1, 11, OAK[3]);
  px(c, X + 1, Y + 4, W - 2, 1, OAK[5]);
  px(c, X + 1, Y + 5, W - 2, 1, OAK[2]);
  // vetas: largas, siguen la tabla
  for (let k = 0; k < Math.round(W / 10); k++) {
    const len = 7 + ((seed + k * 5) % 8);
    const gx = X + 4 + ((seed * 3 + k * 19) % Math.max(1, W - len - 8));
    px(c, gx, Y - 6 + ((k * 4 + seed) % 10), len, 1, OAK[3]);
  }
}

/** Monitor (la pantalla mira hacia abajo), teclado y mouse. */
export function drawComputer(c, cx, Y) {
  px(c, cx - 9, Y - 2, 20, 1, OAK[2]); // sombra sobre la tapa
  px(c, cx - 5, Y - 4, 10, 3, INK);
  px(c, cx - 4, Y - 3, 8, 1, PAL.m);
  px(c, cx - 1, Y - 4, 2, 1, PAL.n);
  px(c, cx - 10, Y - 14, 20, 11, INK);
  px(c, cx - 9, Y - 13, 18, 9, PAL.b);
  px(c, cx - 9, Y - 13, 18, 1, PAL.e);
  px(c, cx - 8, Y - 12, 16, 7, '#2b4f9c');
  px(c, cx - 8, Y - 12, 16, 1, '#4f86d6');
  px(c, cx - 8, Y - 11, 4, 6, '#23407f');
  for (const [x, y, w, col] of [[-7, -10, 2, '#7fb4ee'], [-7, -8, 2, '#4f86d6'], [-3, -10, 6, '#cfeaff'], [-3, -8, 9, '#7fb4ee'], [-3, -6, 5, '#7fb4ee'], [5, -10, 2, '#ffd166']]) px(c, cx + x, Y + y, w, 1, col);
  // teclado y mouse
  px(c, cx - 9, Y - 1, 15, 5, INK);
  px(c, cx - 8, Y, 13, 3, '#e6e8ef');
  for (let k = 0; k < 6; k++) px(c, cx - 7 + k * 2, Y, 1, 1, '#a4a9bf');
  px(c, cx - 7, Y + 1, 1, 1, '#a4a9bf'); px(c, cx + 3, Y + 1, 1, 1, '#a4a9bf');
  px(c, cx - 4, Y + 2, 6, 1, '#a4a9bf');
  px(c, cx - 8, Y + 3, 13, 1, PAL.n);
  px(c, cx + 7, Y - 1, 4, 5, INK);
  px(c, cx + 8, Y, 2, 3, '#e6e8ef');
  px(c, cx + 9, Y + 1, 1, 2, '#a4a9bf');
}

/** Notebook abierta vista desde atrás: quien la usa está del otro lado. (X, Y) = esquina de la tapa, 16 x 11. */
export function drawLaptop(c, X, Y) {
  px(c, X + 1, Y + 10, 16, 1, OAK[2]);
  px(c, X + 1, Y, 14, 9, INK);
  px(c, X + 2, Y + 1, 12, 7, PAL.m);
  px(c, X + 2, Y + 1, 12, 1, '#eef0f4');
  px(c, X + 2, Y + 1, 1, 7, '#eef0f4');
  px(c, X + 13, Y + 2, 1, 6, '#9fa5ba');
  px(c, X + 2, Y + 7, 12, 1, '#9fa5ba');
  px(c, X + 7, Y + 3, 2, 2, PAL.n);
  px(c, X, Y + 8, 16, 2, INK);
  px(c, X + 1, Y + 8, 14, 1, PAL.n);
}
