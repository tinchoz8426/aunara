// Escritorios, computadoras y sillas en pixel art. La luz viene de arriba a la izquierda.
// Las sillas tienen una vista por dirección: 'down' (de frente), 'up' (de espaldas) y 'right' (perfil; 'left' es su espejo).

export const INK = '#1b1a2b', SHADOW = 'rgba(27,26,60,0.26)';
// Códigos: d contorno · a b c e tapizado, de oscuro a claro · m n metal · 1 2 3 4 madera, de oscura a clara
export const PAL = {
  d: INK, a: '#2e3048', b: '#414560', c: '#5b607f', e: '#868cab', m: '#c3c8d6', n: '#7d829b',
  1: '#784638', 2: '#a46c46', 3: '#c08a56', 4: '#dfb47c',
};
export const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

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
export const OAK = { o: '#3d2433', 1: '#6d4038', 2: '#945c40', 3: '#b67e4f', 4: '#c68f5b', 5: '#e0b27a' };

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

// Tapa de roble: canto de arriba y de la izquierda con luz, borde del frente más claro
export function oakTop(c, X, Y, W, H) {
  px(c, X, Y, W, H, OAK.o);
  px(c, X + 1, Y + 1, W - 2, H - 3, OAK[4]);
  px(c, X + 1, Y + 1, W - 2, 1, OAK[5]);
  px(c, X + 1, Y + 1, 1, H - 4, OAK[5]);
  px(c, X + W - 2, Y + 2, 1, H - 5, OAK[3]);
  px(c, X + 1, Y + H - 3, W - 2, 1, OAK[5]);
  px(c, X + 1, Y + H - 2, W - 2, 1, OAK[2]);
}

/** Panel o puerta de madera con luz arriba y a la izquierda. */
export function oakPanel(c, x, y, w, h) {
  px(c, x, y, w, h, OAK[2]);
  px(c, x, y, w, 1, OAK[3]);
  px(c, x, y, 1, h, OAK[3]);
  px(c, x + w - 1, y + 1, 1, h - 1, OAK[1]);
  px(c, x + 1, y + h - 1, w - 1, 1, OAK[1]);
}

// Monitor visto desde atrás, con la base apoyada en by
function monitorBack(c, x, by, w, h) {
  px(c, x + 2, by, w - 2, 1, OAK[2]);
  px(c, x + w / 2 - 4, by - 2, 8, 2, INK);
  px(c, x + w / 2 - 3, by - 2, 6, 1, PAL.n);
  px(c, x, by - 2 - h, w, h, INK);
  px(c, x + 1, by - 1 - h, w - 2, h - 2, PAL.m);
  px(c, x + 1, by - 1 - h, w - 2, 1, '#eef0f4');
  px(c, x + 1, by - 1 - h, 1, h - 2, '#eef0f4');
  px(c, x + w - 2, by - h, 1, h - 3, '#9fa5ba');
  px(c, x + 1, by - 4, w - 2, 1, '#9fa5ba');
  px(c, x + w / 2 - 1, by - 2 - Math.ceil(h / 2), 2, 2, PAL.n);
}

/** Mostrador de recepción: tapa de Y-9 a Y+3 y frente de paneles hasta Y+15. La recepcionista está del otro lado. */
export function drawReception(c, X, Y, W) {
  px(c, X + 1, Y + 15, W, 2, SHADOW);
  px(c, X, Y + 3, W, 13, OAK.o);
  const n = Math.round(W / 16), w = (W - 1) / n;
  for (let k = 0; k < n; k++) {
    const x = X + 1 + Math.round(k * w);
    oakPanel(c, x, Y + 5, X + Math.round((k + 1) * w) - x, 8);
  }
  px(c, X + 1, Y + 4, W - 2, 1, '#54303a');   // sombra de la tapa
  px(c, X + 1, Y + 13, W - 2, 1, PAL.m);      // zócalo de metal
  px(c, X + 1, Y + 14, W - 2, 1, PAL.n);
  oakTop(c, X, Y - 9, W, 13);
  for (const [x, y, len] of [[12, -1, 12], [34, 0, 9], [51, -1, 8]]) px(c, X + x, Y + y, len, 1, OAK[3]);
  // papeles con lapicera
  px(c, X + 4, Y - 6, 8, 8, INK);
  px(c, X + 5, Y - 5, 6, 6, '#f6f3ea');
  px(c, X + 6, Y - 4, 4, 1, '#a4a9bf'); px(c, X + 6, Y - 2, 3, 1, '#a4a9bf');
  // teclado, a la altura de las manos
  px(c, X + 33, Y - 5, 14, 6, INK);
  px(c, X + 34, Y - 4, 12, 4, '#e6e8ef');
  for (let k = 0; k < 5; k++) px(c, X + 35 + k * 2, Y - 2, 1, 1, '#a4a9bf');
  px(c, X + 37, Y - 1, 6, 1, '#a4a9bf');
  monitorBack(c, X + 14, Y - 1, 18, 11);
  monitorBack(c, X + 49, Y - 1, 14, 9);
}

/** Mueble bajo con puertas, contra la pared: tapa de Y-3 a Y+3 y puertas hasta Y+12. */
export function drawSideboard(c, X, Y, W) {
  px(c, X + 1, Y + 13, W, 2, SHADOW);
  px(c, X + 2, Y + 12, 3, 3, OAK.o); px(c, X + W - 5, Y + 12, 3, 3, OAK.o);
  px(c, X, Y + 2, W, 11, OAK.o);
  const n = W / 8;
  for (let k = 0; k < n; k += 2) {
    const x = X + 1 + k * 8, end = k + 2 >= n ? X + W - 1 : x + 15;
    const half = Math.floor((end - x - 1) / 2);
    oakPanel(c, x, Y + 4, half, 8);
    oakPanel(c, x + half + 1, Y + 4, end - x - half - 1, 8);
    px(c, x + half - 2, Y + 7, 1, 2, PAL.m);
    px(c, x + half + 2, Y + 7, 1, 2, PAL.m);
  }
  px(c, X + 1, Y + 3, W - 2, 1, '#54303a');
  oakTop(c, X, Y - 4, W, 7);
  // portarretrato
  const fx = X + W - 10;
  px(c, fx, Y - 10, 9, 9, INK);
  px(c, fx + 1, Y - 9, 7, 7, OAK[5]);
  px(c, fx + 2, Y - 8, 5, 5, '#8fd0ee');
  px(c, fx + 2, Y - 5, 5, 2, '#5da65a');
  px(c, fx + 5, Y - 8, 1, 1, '#ffd166');
  // libros apilados
  if (W > 32) {
    px(c, X + 5, Y - 7, 12, 6, INK);
    px(c, X + 6, Y - 4, 10, 2, '#3f6fb5'); px(c, X + 14, Y - 4, 2, 2, '#f6f3ea');
    px(c, X + 6, Y - 6, 9, 1, '#e0685a'); px(c, X + 13, Y - 6, 2, 1, '#f6f3ea');
    px(c, X + 16, Y - 7, 1, 2, OAK[4]);
  }
}
