// Dibujo del mapa en pixel art. Pisos y muebles de oficina salen de public/assets/modern-office/
// (src/game/assets.js); lo que ese set no trae (paredes, cafetería, terraza, puertas, etc.) se dibuja a mano.
import { COLS, ROWS, TILE, WALLS, OBJECTS, zoneAt, isWallish } from './map.js';
import { drawDeskItem, drawDeskMat } from './deskItems.js';
import { draw, drawBase, drawNine, drawPart, drawTiled, has } from './assets.js';

// ---------- Paleta ----------
export const OUT = '#141a26';
const GLASS = '#78d0e4', GLASS_L = '#c4f0f8', GLASS_D = '#3f9fbd';
const WOOD = '#a36d3c', WOOD_L = '#c08a52', WOOD_D = '#6b4526', WOOD_G = '#94602f';
const CH = '#3a3a40', CH_L = '#55555d', CH_D = '#2a2a2f'; // sillas: gris carbón
const CH_ARM = '#dce5eb';
// Escritorios (estilo imagen/1.jpeg): tapa gris carbón con borde blanco y sombras celestes
const DESK = '#403e40', DESK_L = '#4e4c4e', DESK_D = '#2f2d2f', DESK_E = '#5d5b5d';
const TRIM = '#eaf0f4', TRIM_S = '#a9c8da', TRIM_D = '#7d9db3';
const MON = '#eef2f5', MON_S = '#c6d3dd', SCREEN = '#262a5c', SCREEN_P = '#6f8cf5';
const MAT = '#323b37', MAT_L = '#46524c';
const LEAF = '#4caf3f', LEAF_L = '#7ed957', LEAF_D = '#2b7a2b';

// ---------- Primitivas ----------
const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
// caja con contorno
const box = (c, x, y, w, h, fill, out = OUT) => { px(c, x, y, w, h, out); px(c, x + 1, y + 1, w - 2, h - 2, fill); };
// caja con contorno y esquinas redondeadas (1 px)
const rbox = (c, x, y, w, h, fill, out = OUT) => {
  px(c, x + 1, y, w - 2, h, out);
  px(c, x, y + 1, w, h - 2, out);
  px(c, x + 1, y + 1, w - 2, h - 2, fill);
};
// círculo pixelado con contorno
function disc(c, cx, cy, r, fill, out = OUT) {
  for (let dy = -r - 1; dy <= r + 1; dy++) {
    for (let dx = -r - 1; dx <= r + 1; dx++) {
      const d = dx * dx + dy * dy;
      if (d <= r * r) px(c, cx + dx, cy + dy, 1, 1, fill);
      else if (d <= (r + 1) * (r + 1)) px(c, cx + dx, cy + dy, 1, 1, out);
    }
  }
}
const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

// ---------- Pisos ----------
// Pisos según el tipo de cada ambiente (el pasto sigue a mano). Son texturas de varios tiles que se repiten.
const FLOOR_IMG = { wood: 'floorWood', carpet: 'floorCarpet', meet: 'floorCarpet', cafe: 'floorTile', tile: 'floorTile', gray: 'floorSlab', deck: 'floorDeck' };

function drawFloor(c, x, y, type) {
  const X = x * TILE, Y = y * TILE;
  if (FLOOR_IMG[type] && drawTiled(c, FLOOR_IMG[type], X, Y, TILE)) return;
  if (type === 'wood') {
    for (let i = 0; i < 4; i++) {
      const ry = Y + i * 4;
      px(c, X, ry, 16, 4, (y * 4 + i) % 2 ? '#8a5833' : '#93603a');
      px(c, X, ry + 3, 16, 1, '#6f4424');
      const off = (((y * 4 + i) * 11) + x * 16) % 48;
      if (off < 16) px(c, X + off, ry, 1, 3, '#6f4424');
      if (hash(x, y * 4 + i) % 3 === 0) px(c, X + (hash(y, x + i) % 10) + 2, ry + 1, 4, 1, '#a06c43');
    }
    return;
  }
  if (type === 'carpet' || type === 'meet') {
    drawRugFloor(c, x, y, type === 'meet');
    return;
  }
  if (type === 'cafe') {
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 2; i++) {
        const light = (x * 2 + i + y * 2 + j) % 2 === 0;
        px(c, X + i * 8, Y + j * 8, 8, 8, light ? '#efe3cc' : '#cdb48f');
        px(c, X + i * 8, Y + j * 8, 8, 1, light ? '#f7eedc' : '#d9c3a1');
      }
    }
    return;
  }
  if (type === 'deck') {
    // deck de madera clara, tablas horizontales
    for (let i = 0; i < 4; i++) {
      const ry = Y + i * 4;
      px(c, X, ry, 16, 4, (y * 4 + i) % 2 ? '#c49a6c' : '#cfa676');
      px(c, X, ry + 3, 16, 1, '#9c7448');
      const off = (((y * 4 + i) * 7) + x * 16) % 64;
      if (off < 16) px(c, X + off, ry, 1, 3, '#9c7448');
      if (hash(x, y * 4 + i) % 5 === 0) px(c, X + (hash(y, x + i) % 10) + 3, ry + 1, 1, 1, '#7a5634');
    }
    return;
  }
  if (type === 'grass') {
    px(c, X, Y, 16, 16, '#5fae4a');
    for (let k = 0; k < 10; k++) {
      const h = hash(x * 16 + k, y * 7 + k);
      px(c, X + (h % 15), Y + ((h >> 4) % 14), 1, 2, k % 3 ? '#4c9a3b' : '#79c65d');
    }
    if (hash(x, y) % 9 === 0) { px(c, X + 6, Y + 6, 2, 2, '#ffffff'); px(c, X + 7, Y + 7, 1, 1, '#f3d27a'); }
    return;
  }
  // baldosas
  const [base, grout, hi] = type === 'gray'
    ? ['#cfd4da', '#b5bbc4', '#dde1e6']
    : ['#e8e2d5', '#cdc4b2', '#f3eee4'];
  px(c, X, Y, 16, 16, base);
  px(c, X, Y, 16, 1, hi);
  px(c, X, Y, 1, 16, hi);
  px(c, X + 15, Y, 1, 16, grout);
  px(c, X, Y + 15, 16, 1, grout);
  if (hash(x, y) % 4 === 0) px(c, X + 4 + (hash(y, x) % 8), Y + 5 + (hash(x + 1, y) % 6), 1, 1, grout);
}

// Alfombra cálida con guarda (estilo imagen/1.jpeg): rombos suaves, borde marrón y
// cuadritos violetas en las esquinas de cada ambiente.
function drawRugFloor(c, x, y, meet) {
  const X = x * TILE, Y = y * TILE;
  const [base, line, band, bandL, dot] = meet
    ? ['#b98258', '#ad774e', '#7f4c30', '#93583a', '#6c4a78']
    : ['#c88c5d', '#bc8052', '#8a5434', '#a0613d', '#7a4e7e'];
  px(c, X, Y, 16, 16, base);
  // rombos grandes
  for (let j = 0; j < 16; j++) {
    for (let i = 0; i < 16; i++) {
      const gx = X + i, gy = Y + j;
      if ((gx + gy) % 24 === 0 || ((gx - gy) % 24 + 24) % 24 === 0) px(c, gx, gy, 1, 1, line);
    }
  }
  const z = zoneAt(x, y);
  if (!z) return;
  // guarda en el borde del ambiente
  const B = 4;
  const edge = (bx, by, bw, bh) => {
    px(c, bx, by, bw, bh, band);
    for (let k = 0; k < Math.max(bw, bh); k += 4) {
      if (bw > bh) px(c, bx + k + 1, by + 1, 2, 2, bandL); else px(c, bx + 1, by + k + 1, 2, 2, bandL);
    }
  };
  if (y === z.y0) edge(X, Y, 16, B);
  if (y === z.y1) edge(X, Y + 16 - B, 16, B);
  if (x === z.x0) edge(X, Y, B, 16);
  if (x === z.x1) edge(X + 16 - B, Y, B, 16);
  // cuadritos en las esquinas
  const corner = (x === z.x0 || x === z.x1) && (y === z.y0 || y === z.y1);
  if (corner) {
    const ox = x === z.x0 ? X + B + 1 : X + 16 - B - 9, oy = y === z.y0 ? Y + B + 1 : Y + 16 - B - 9;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2 === 0) px(c, ox + i * 2, oy + j * 2, 2, 2, dot);
  }
}

const floorTypeAt = (x, y) =>
  (zoneAt(x, y) || zoneAt(x, y + 1) || zoneAt(x + 1, y) || zoneAt(x, y - 1) || zoneAt(x - 1, y) || { floor: 'carpet' }).floor;

// ---------- Paredes ----------
// La luz viene de arriba a la izquierda: los cantos de arriba y de la izquierda van claros,
// los de abajo y de la derecha oscuros, y las paredes hacen sombra sobre el piso.
const FACE_H = 9; // alto de la "cara" visible de las paredes horizontales que dan a un ambiente
const CAP = '#45475a', CAP_L = '#6b6d80', CAP_M = '#515366', CAP_D = '#34344a', CAP_O = '#1b1a2b';
const PLASTER = '#cbbfa8', PLASTER_L = '#d8cdb3', PLASTER_D = '#ad9f93', PLASTER_S = '#857a80';
const BASE_L = '#f0eee6', BASE = '#cfcfd6', BASE_D = '#77768a';
const PANE = '#7fbfd0', PANE_L = '#a9dbe0', PANE_LL = '#d8f0ea', PANE_D = '#5a9ab8', PANE_S = '#41759c';

function drawWallTile(c, x, y, type) {
  const X = x * TILE, Y = y * TILE;
  const L = isWallish(x - 1, y), R = isWallish(x + 1, y), U = isWallish(x, y - 1), D = isWallish(x, y + 1);
  const horizontal = L || R, vertical = U || D;
  const faceBelow = y < ROWS - 1 && !D && zoneAt(x, y + 1) != null; // se ve la cara desde el ambiente de abajo
  const capH = faceBelow ? 16 - FACE_H : 16;

  if (type === 'door') return drawDoor(c, x, y, vertical && !horizontal);
  if (type === 'entrance') return drawEntrance(c, x, y);

  // Tapa (vista desde arriba)
  px(c, X, Y, 16, capH, CAP);
  if (!D) { px(c, X, Y + capH - 2, 16, 1, CAP_D); px(c, X, Y + capH - 1, 16, 1, CAP_O); }
  if (!R) { px(c, X + 14, Y, 1, capH, CAP_D); px(c, X + 15, Y, 1, capH, CAP_O); }
  if (!U) { px(c, X, Y, 16, 1, CAP_O); px(c, X, Y + 1, 16, 1, CAP_L); }
  if (!L) { px(c, X, Y, 1, capH, CAP_O); px(c, X + 1, Y + (U ? 0 : 1), 1, capH - (U ? 0 : 1) - (D ? 0 : 1), CAP_L); }
  // rincones: une los cantos donde se cruzan dos paredes
  const at = (dx, dy) => isWallish(x + dx, y + dy);
  if (U && L && !at(-1, -1)) { px(c, X, Y, 2, 2, CAP_L); px(c, X, Y, 1, 1, CAP_O); }
  if (U && R && !at(1, -1)) { px(c, X + 14, Y, 2, 2, CAP_L); px(c, X + 14, Y, 1, 1, CAP_D); px(c, X + 15, Y, 1, 1, CAP_O); }
  if (D && L && !at(-1, 1)) { px(c, X, Y + 14, 2, 2, CAP_D); px(c, X + 1, Y + 15, 1, 1, CAP_L); px(c, X, Y + 15, 1, 1, CAP_O); }
  if (D && R && !at(1, 1)) { px(c, X + 14, Y + 14, 2, 2, CAP_D); px(c, X + 15, Y + 15, 1, 1, CAP_O); }

  if (type === 'window' || type === 'glass') drawPane(c, X, Y, x, y, vertical && !horizontal, capH);
  if (faceBelow) drawWallFace(c, X, Y + capH, x, type);
}

// Vidrio visto desde arriba, metido en la tapa. El parante va cada dos tiles.
function drawPane(c, X, Y, x, y, vertical, capH) {
  if (vertical) {
    px(c, X + 4, Y, 8, 16, CAP_O);
    px(c, X + 5, Y, 6, 16, PANE);
    px(c, X + 5, Y, 1, 16, PANE_D);
    px(c, X + 10, Y, 1, 16, PANE_L);
    if (WALLS[y - 1]?.[x] !== 'window' || y % 2 === 0) { px(c, X + 4, Y, 8, 2, CAP_O); px(c, X + 5, Y, 6, 1, CAP_L); }
    if (WALLS[y + 1]?.[x] !== 'window') px(c, X + 4, Y + 15, 8, 1, CAP_O);
    return;
  }
  const top = capH === 16 ? 4 : 1, h = capH === 16 ? 8 : 6;
  px(c, X, Y + top, 16, h, CAP_O);
  px(c, X, Y + top + 1, 16, h - 2, PANE);
  px(c, X, Y + top + 1, 16, 1, PANE_D);
  px(c, X, Y + top + h - 2, 16, 1, PANE_L);
  if (x % 2 === 0 || !isPane(x - 1, y)) { px(c, X, Y + top, 2, h, CAP_O); px(c, X, Y + top + 1, 1, h - 2, CAP_L); }
  if (!isPane(x + 1, y)) px(c, X + 15, Y + top, 1, h, CAP_O);
}
const isPane = (x, y) => ['window', 'glass'].includes(WALLS[y]?.[x]);

// Cara de la pared: revoque con zócalo, o vidrio hasta el piso
function drawWallFace(c, X, fy, x, type) {
  if (type === 'glass') {
    px(c, X, fy, 16, FACE_H, PANE);
    px(c, X, fy, 16, 1, PANE_S);
    px(c, X, fy + 1, 16, 1, PANE_D);
    // reflejo diagonal, uno por paño
    if (x % 2 === 0) {
      for (let j = 0; j < 5; j++) { px(c, X + 10 - j, fy + 2 + j, 3, 1, PANE_L); px(c, X + 15 - j, fy + 2 + j, 1, 1, PANE_LL); }
    }
    px(c, X, fy + FACE_H - 2, 16, 1, CAP_L);
    px(c, X, fy + FACE_H - 1, 16, 1, CAP_O);
    if (x % 2 === 0) { px(c, X, fy, 1, FACE_H - 1, CAP_L); px(c, X + 1, fy, 1, FACE_H - 1, CAP_O); }
    return;
  }
  px(c, X, fy, 16, FACE_H, PLASTER);
  px(c, X, fy, 16, 1, PLASTER_S);     // sombra de la tapa
  px(c, X, fy + 1, 16, 1, PLASTER_D);
  px(c, X, fy + 4, 16, 2, PLASTER_L);
  px(c, X, fy + 6, 16, 1, BASE_L);    // zócalo
  px(c, X, fy + 7, 16, 1, BASE);
  px(c, X, fy + 8, 16, 1, BASE_D);
}

// Sombra de las paredes sobre el piso: debajo y a la derecha, más suave al alejarse
function drawWallShadow(c, x, y) {
  if (!zoneAt(x, y)) return;
  const X = x * TILE, Y = y * TILE;
  const up = WALLS[y - 1]?.[x], left = WALLS[y][x - 1];
  const solid = (t) => t && t !== 'door' && t !== 'entrance';
  if (up === 'door') px(c, X, Y, 16, 3, 'rgba(27,26,60,0.13)');
  const dark = (t) => (t === 'glass' ? 'rgba(27,26,60,0.13)' : 'rgba(27,26,60,0.2)');
  const top = solid(up) ? 5 : 0;
  if (top) { px(c, X, Y, 16, 3, dark(up)); px(c, X, Y, 16, top, dark(up)); }
  if (solid(left)) { px(c, X, Y + top, 2, 16 - top, dark(left)); px(c, X, Y + top, 4, 16 - top, dark(left)); }
}

function drawDoor(c, x, y, verticalWall) {
  const X = x * TILE, Y = y * TILE;
  drawFloor(c, x, y, floorTypeAt(x, y));
  if (verticalWall) {
    px(c, X, Y, 16, 3, CAP); px(c, X, Y + 2, 16, 1, CAP_O);
    px(c, X, Y + 13, 16, 3, CAP); px(c, X, Y + 13, 16, 1, CAP_O); px(c, X + 1, Y + 14, 14, 1, CAP_L);
    box(c, X + 5, Y + 3, 6, 10, '#8c5f43', CAP_O);
    px(c, X + 6, Y + 4, 1, 8, '#b67e4f');
    px(c, X + 9, Y + 7, 1, 2, '#e8c15a');
  } else {
    px(c, X, Y, 2, 16, CAP_L); px(c, X + 1, Y, 1, 16, CAP_O);
    px(c, X + 14, Y, 2, 16, CAP); px(c, X + 14, Y, 1, 16, CAP_O);
    box(c, X + 2, Y + 3, 12, 8, '#8c5f43', CAP_O);
    px(c, X + 3, Y + 4, 10, 1, '#b67e4f');
    px(c, X + 3, Y + 7, 10, 1, '#653f34');
    px(c, X + 11, Y + 6, 2, 1, '#e8c15a');
    px(c, X + 2, Y + 11, 12, 2, 'rgba(27,26,60,0.25)');
  }
}

function drawEntrance(c, x, y) {
  const X = x * TILE, Y = y * TILE;
  const left = !(WALLS[y][x - 1] === 'entrance');
  px(c, X, Y, 16, 16, CAP);
  px(c, X, Y, 16, 1, CAP_O);
  px(c, X, Y + 15, 16, 1, CAP_O);
  box(c, X + (left ? 2 : 0), Y + 2, 14, 12, PANE, CAP_O);
  px(c, X + (left ? 3 : 1), Y + 3, 12, 1, PANE_D);
  for (let j = 0; j < 6; j++) px(c, X + (left ? 9 : 7) - j, Y + 5 + j, 2, 1, PANE_L);
  px(c, left ? X + 14 : X + 1, Y + 6, 1, 4, '#e8c15a');
}

// ---------- Objetos ----------
function leaves(c, blobs) {
  for (const [x, y, w, h] of blobs) px(c, x - 1, y, w + 2, h, OUT), px(c, x, y - 1, w, h + 2, OUT);
  for (const [x, y, w, h] of blobs) px(c, x, y, w, h, LEAF);
  for (const [x, y, w, h] of blobs) { px(c, x + 1, y, Math.max(1, w - 3), 1, LEAF_L); px(c, x + w - 2, y + h - 2, 1, 1, LEAF_D); }
}

function plant(c, X, Y, o) {
  const gray = o.pot === 'gray';
  px(c, X + 3, Y + 14, 10, 2, 'rgba(0,0,0,0.25)');
  box(c, X + 4, Y + 8, 8, 7, gray ? '#7f8894' : '#e6e6e6');
  px(c, X + 3, Y + 8, 10, 2, OUT);
  px(c, X + 4, Y + 8, 8, 1, gray ? '#9aa3ae' : '#ffffff');
  px(c, X + 5, Y + 10, 1, 4, gray ? '#9aa3ae' : '#ffffff');
  leaves(c, [[X + 6, Y - 4, 4, 6], [X + 2, Y - 1, 5, 4], [X + 9, Y - 1, 5, 4], [X + 4, Y + 1, 8, 6], [X + 1, Y + 4, 4, 3], [X + 11, Y + 4, 4, 3]]);
  px(c, X + 7, Y + 2, 2, 5, LEAF_D);
}

function smallPlant(c, cx, by) {
  box(c, cx - 3, by - 4, 6, 5, '#e6e6e6');
  leaves(c, [[cx - 2, by - 9, 4, 5], [cx - 4, by - 7, 3, 3], [cx + 1, by - 7, 3, 3]]);
}

function bookshelf(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  box(c, X, Y - 9, W, 23, '#7a4b28');
  px(c, X + 1, Y - 8, W - 2, 1, '#9a6538');
  const colors = o.binders ? ['#2c4a78', '#2c4a78', '#3f66a0', '#1f3456', '#c9b26a'] : ['#2c4a78', '#b5483b', '#e0b84a', '#3f8f6a', '#e6e6e6', '#6a4c93'];
  for (let s = 0; s < 3; s++) {
    const sy = Y - 7 + s * 7;
    px(c, X + 2, sy, W - 4, 5, '#3c2414');
    for (let b = 0, bx = X + 3; bx < X + W - 4; b++) {
      const bw = o.binders ? 3 : 2 + (hash(b, s + X) % 2);
      const bh = o.binders ? 5 : 3 + (hash(s, b + X) % 3);
      if (!(s === 2 && b % 5 === 3)) px(c, bx, sy + 5 - bh, bw - 1, bh, colors[hash(b + X, s) % colors.length]);
      bx += bw;
    }
  }
  px(c, X + 1, Y + 12, W - 2, 1, '#5a361c');
}

function sideboard(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  box(c, X, Y - 2, W, 15, TRIM);
  px(c, X + 1, Y - 1, W - 2, 4, DESK);
  px(c, X + 1, Y - 1, W - 2, 1, DESK_E);
  for (let dx = 8; dx < W - 2; dx += 8) px(c, X + dx, Y + 4, 1, 8, TRIM_S);
  for (let dx = 4; dx < W - 2; dx += 8) px(c, X + dx + 2, Y + 7, 2, 1, TRIM_D);
  px(c, X + 1, Y + 3, W - 2, 1, DESK_D);
  px(c, X + 1, Y + 11, W - 2, 1, TRIM_S);
  // adornos arriba
  box(c, X + W - 10, Y - 7, 6, 6, '#c9a35a');
  px(c, X + W - 9, Y - 6, 4, 4, '#7fb2d4');
  if (W > 32) { px(c, X + 6, Y - 4, 5, 2, '#e6e6e6'); px(c, X + 7, Y - 5, 3, 1, '#d0d0d0'); }
}

function lamp(c, X, Y) {
  px(c, X + 4, Y + 13, 8, 2, 'rgba(0,0,0,0.3)');
  box(c, X + 5, Y + 11, 6, 3, '#2b2f38');
  px(c, X + 7, Y, 2, 12, '#2b2f38');
  disc(c, X + 8, Y - 1, 4, '#f3d27a');
  px(c, X + 6, Y - 3, 3, 1, '#fff1c2');
}

// Silla de oficina vista desde arriba. Dibujada "mirando hacia arriba" (respaldo abajo) y rotada.
const ROT = { up: 0, down: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
function rotated(c, X, Y, dir, fn) {
  c.save();
  c.translate(X + 8, Y + 8);
  c.rotate(ROT[dir] || 0);
  c.translate(-8, -8);
  fn();
  c.restore();
}

function cafeChair(c, X, Y, o) {
  rotated(c, X, Y, o.seat.dir, () => {
    px(c, 3, 14, 10, 1, 'rgba(0,0,0,0.25)');
    rbox(c, 3, 3, 10, 9, '#b07a47');
    px(c, 4, 4, 8, 1, '#c99460');
    px(c, 4, 8, 8, 1, '#9c6a3c');
    rbox(c, 3, 10, 10, 4, '#7a4f2a');
    px(c, 4, 11, 8, 1, '#9c6a3c');
  });
}

function chair(c, X, Y, o) {
  if (o.style === 'cafe') return cafeChair(c, X, Y, o);
  rotated(c, X, Y, o.seat.dir, () => {
    // base con ruedas
    px(c, 3, 14, 10, 1, 'rgba(0,0,0,0.3)');
    px(c, 7, 12, 2, 3, '#161618');
    px(c, 4, 14, 2, 1, '#161618'); px(c, 10, 14, 2, 1, '#161618');
    // respaldo
    rbox(c, 3, 1, 10, 10, CH);
    px(c, 4, 2, 8, 1, CH_L);
    px(c, 5, 4, 6, 4, CH_D);
    // apoyabrazos claros
    box(c, 1, 5, 3, 7, CH_ARM); px(c, 2, 10, 1, 1, TRIM_S);
    box(c, 12, 5, 3, 7, CH_ARM); px(c, 13, 10, 1, 1, TRIM_S);
    // asiento
    rbox(c, 3, 9, 10, 5, CH_D);
    px(c, 4, 10, 8, 1, CH_L);
  });
}

function armchair(c, X, Y, o) {
  rotated(c, X, Y, o.seat.dir, () => {
    px(c, 1, 14, 14, 2, 'rgba(0,0,0,0.25)');
    rbox(c, 0, 0, 16, 15, CH_D);
    box(c, 0, 1, 4, 13, CH_ARM);
    px(c, 1, 11, 2, 2, TRIM_S);
    box(c, 12, 1, 4, 13, CH_ARM);
    px(c, 13, 11, 2, 2, TRIM_S);
    rbox(c, 3, 1, 10, 9, CH);
    px(c, 4, 2, 8, 1, CH_L);
    rbox(c, 3, 9, 10, 6, CH_D);
    px(c, 4, 10, 8, 1, CH_L);
  });
}

function sofa(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  const up = o.seat.dir === 'up';
  c.save();
  if (up) { c.translate(X, Y + 16); c.scale(1, -1); } else c.translate(X, Y);
  px(c, 1, 15, W - 2, 1, 'rgba(0,0,0,0.25)');
  rbox(c, 0, 0, W, 15, CH_D);
  px(c, 1, 1, W - 2, 4, CH);
  px(c, 1, 1, W - 2, 1, CH_L);
  box(c, 0, 2, 4, 13, CH_ARM);
  px(c, 1, 12, 2, 2, TRIM_S);
  box(c, W - 4, 2, 4, 13, CH_ARM);
  px(c, W - 3, 12, 2, 2, TRIM_S);
  for (let i = 0; i < (o.w || 1); i++) {
    const x0 = Math.max(3, i * 16 + 1), x1 = Math.min(W - 3, (i + 1) * 16 - 1);
    rbox(c, x0, 5, x1 - x0, 9, '#4a4a52');
    px(c, x0 + 1, 6, x1 - x0 - 2, 1, '#62626b');
  }
  c.restore();
}

function sidetable(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  px(c, X + 2, Y + 13, W - 4, 2, 'rgba(0,0,0,0.25)');
  rbox(c, X + 1, Y + 2, W - 2, 11, WOOD);
  px(c, X + 2, Y + 3, W - 4, 1, WOOD_L);
  px(c, X + 2, Y + 10, W - 4, 2, WOOD_D);
  if (o.plant) smallPlant(c, X + W / 2, Y + 9);
  if (W >= 48) { box(c, X + 6, Y + 5, 8, 5, '#3f66a0'); px(c, X + W - 12, Y + 5, 5, 4, '#e6e6e6'); }
}

function table(c, X, Y, o) {
  const W = (o.w || 1) * 16, H = (o.h || 1) * 16;
  if (o.picnic) {
    px(c, X + 2, Y + 14, W - 4, 2, 'rgba(0,0,0,0.25)');
    box(c, X, Y - 1, W, 15, WOOD);
    for (let i = 0; i < 3; i++) px(c, X + 1, Y + 1 + i * 4, W - 2, 1, WOOD_D);
    px(c, X + 1, Y, W - 2, 1, WOOD_L);
    // tabla con asado, pan y bebidas
    box(c, X + W / 2 - 10, Y + 2, 20, 9, '#c08a52'); px(c, X + W / 2 - 7, Y + 4, 6, 3, '#8e3b2f'); px(c, X + W / 2 + 1, Y + 4, 5, 3, '#a4462f');
    for (const k of [12, W - 18]) { box(c, X + k, Y + 3, 6, 6, '#f1f3f5'); px(c, X + k + 1, Y + 4, 4, 1, '#e8c48a'); }
    for (const k of [28, W - 32]) { px(c, X + k, Y + 1, 3, 8, OUT); px(c, X + k + 1, Y + 2, 1, 6, '#2e8b57'); }
    return;
  }
  if (o.small) {
    px(c, X + 2, Y + 14, W - 4, 2, 'rgba(0,0,0,0.25)');
    rbox(c, X + 1, Y - 1, W - 2, 15, '#e8e4dc');
    px(c, X + 2, Y, W - 4, 1, '#ffffff');
    px(c, X + 2, Y + 11, W - 4, 2, '#b9b3a8');
    // servilletero y salero
    box(c, X + W / 2 - 3, Y + 3, 6, 5, '#c9ced6'); px(c, X + W / 2 - 2, Y + 4, 4, 2, '#ffffff');
    px(c, X + 6, Y + 5, 2, 3, OUT); px(c, X + W - 8, Y + 5, 2, 3, '#e6e6e6');
    return;
  }
  px(c, X + 2, Y + H - 1, W - 4, 2, 'rgba(0,0,0,0.3)');
  rbox(c, X, Y - 2, W, H + 1, DESK);
  px(c, X + 1, Y - 1, W - 2, 1, DESK_E);
  px(c, X + 2, Y + 2, W - 4, 1, DESK_L);
  // borde blanco en las puntas y frente
  box(c, X, Y - 2, 6, H + 1, TRIM); px(c, X + 1, Y + H - 4, 4, 2, TRIM_S);
  box(c, X + W - 6, Y - 2, 6, H + 1, TRIM); px(c, X + W - 5, Y + H - 4, 4, 2, TRIM_S);
  px(c, X + 6, Y + H - 4, W - 12, 3, DESK_D);
  px(c, X + 6, Y + H - 4, W - 12, 1, TRIM_D);
  // papeles, laptop, tablet, planta y tazas
  box(c, X + 18, Y + 1, 9, 11, '#f4f4f4'); px(c, X + 20, Y + 3, 5, 1, '#9aa3ad'); px(c, X + 20, Y + 5, 4, 1, '#9aa3ad');
  box(c, X + W - 30, Y + 3, 12, 8, '#2b2f38'); px(c, X + W - 29, Y + 4, 10, 6, '#3b9cf2');
  box(c, X + 6, Y + H - 14, 10, 7, '#3a3f48'); px(c, X + 7, Y + H - 13, 8, 5, '#5c6575');
  smallPlant(c, X + W / 2, Y + H - 9);
  box(c, X + W - 12, Y + H - 13, 4, 4, '#ffffff');
  box(c, X + 30, Y + H - 12, 4, 4, '#ffffff');
}

function roundtable(c, X, Y) {
  px(c, X + 6, Y + 28, 20, 2, 'rgba(0,0,0,0.25)');
  disc(c, X + 16, Y + 15, 11, TRIM);
  disc(c, X + 16, Y + 15, 9, DESK, DESK_D);
  for (let a = -5; a <= 0; a++) px(c, X + 16 + a, Y + 8 + Math.abs(a) / 3, 4, 1, DESK_E);
  box(c, X + 12, Y + 11, 5, 5, '#ffffff'); px(c, X + 13, Y + 12, 3, 2, '#6b3f22');
  box(c, X + 18, Y + 16, 5, 4, '#e6e6e6');
}

function desk(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  const cx = X + Math.floor(W / 2);
  const v = hash(X / 16 + 5, Y / 16 + 11) >>> 3; // variación por escritorio
  const north = o.side === 'north';
  px(c, X + 1, Y + 15, W - 2, 1, 'rgba(0,0,0,0.3)');

  // Tapa gris carbón. Del lado de la silla tiene un hueco (como en la referencia).
  const rects = north
    ? [[X, Y - 3, W, 13], [X, Y - 6, cx - 8 - X, 6], [cx + 8, Y - 6, X + W - cx - 8, 6]]
    : [[X, Y - 6, W, 16]];
  for (const [rx, ry, rw, rh] of rects) px(c, rx, ry, rw, rh, OUT);
  for (const [rx, ry, rw, rh] of rects) px(c, rx + 1, ry + 1, rw - 2, rh - 2, DESK);
  if (north) {
    px(c, X + 1, Y - 5, cx - 9 - X, 1, DESK_E);
    px(c, cx + 9, Y - 5, X + W - cx - 10, 1, DESK_E);
    px(c, cx - 7, Y - 2, 14, 1, DESK_E);
  } else px(c, X + 1, Y - 5, W - 2, 1, DESK_E);

  // Frente: patas / cajoneras blancas en las puntas, centro oscuro
  box(c, X, Y + 9, W, 7, DESK_D);
  px(c, X + 1, Y + 10, W - 2, 1, '#3a383a');
  for (const ex of [X, X + W - 12]) {
    rbox(c, ex, Y + 8, 12, 8, TRIM);
    px(c, ex + 1, Y + 12, 10, 1, TRIM_S);
    px(c, ex + 1, Y + 14, 10, 1, TRIM_D);
  }

  if (north) {
    // la persona se sienta arriba: teclado sobre un mat oscuro, monitor blanco de espaldas
    box(c, cx - 8, Y - 2, 16, 5, MAT);
    px(c, cx - 6, Y - 1, 12, 1, MAT_L);
    for (let k = 0; k < 5; k++) px(c, cx - 5 + k * 2, Y + 1, 1, 1, '#7c8a83');
    rbox(c, cx - 8, Y + 3, 16, 7, MON);
    px(c, cx - 7, Y + 4, 14, 1, '#ffffff');
    px(c, cx - 5, Y + 5, 10, 3, MON_S);
    for (let k = 0; k < 4; k++) px(c, cx - 4 + k * 3, Y + 6 + (k % 2), 1, 1, '#7fa6d8');
  } else {
    if (o.pod) {
      // franja divisoria entre los escritorios enfrentados
      px(c, X, Y - 9, W, 3, OUT);
      px(c, X + 1, Y - 8, W - 2, 1, TRIM);
      px(c, X + 3, Y - 8, 6, 1, TRIM_S);
      px(c, X + W - 9, Y - 8, 6, 1, TRIM_S);
    }
    // monitor blanco con pantalla oscura
    rbox(c, cx - 8, Y - 7, 16, 10, MON);
    px(c, cx - 6, Y - 6, 12, 7, SCREEN);
    for (let k = 0; k < 6; k++) px(c, cx - 5 + ((k * 5) % 10), Y - 5 + ((k * 3) % 5), 1, 1, SCREEN_P);
    px(c, cx - 5, Y - 5, 4, 1, '#8ea6ff');
    px(c, cx - 2, Y + 3, 4, 1, MON_S);
    // teclado sobre mat oscuro
    box(c, cx - 8, Y + 4, 16, 5, MAT);
    px(c, cx - 6, Y + 5, 12, 2, '#d6dee4');
    for (let k = 0; k < 5; k++) px(c, cx - 5 + k * 2, Y + 5, 1, 1, '#8c97a1');
  }

  // Accesorios variados a los costados
  const ly = north ? Y - 2 : Y - 3;
  if (v % 4 === 0) { // bandeja con medialunas
    box(c, X + 2, ly, 10, 7, '#2a2f2d');
    for (let k = 0; k < 3; k++) { px(c, X + 3 + k * 3, ly + 2, 3, 3, '#c9853f'); px(c, X + 4 + k * 3, ly + 2, 1, 1, '#e5a95f'); }
  } else if (v % 4 === 1) { // taza
    box(c, X + 3, ly + 1, 5, 5, '#ffffff'); px(c, X + 4, ly + 2, 3, 2, '#6b3f22');
  } else if (v % 4 === 2) smallPlant(c, X + 6, ly + 7);
  else { box(c, X + 3, ly, 7, 8, '#f4f4f4'); px(c, X + 4, ly + 2, 4, 1, '#9aa3ad'); px(c, X + 4, ly + 4, 3, 1, '#9aa3ad'); }
  if (v % 3 === 0) { box(c, X + W - 10, ly, 7, 8, '#f4f4f4'); px(c, X + W - 9, ly + 2, 4, 1, '#9aa3ad'); }
  else if (v % 3 === 1) { box(c, X + W - 9, ly + 1, 5, 5, '#e05b5b'); px(c, X + W - 8, ly + 2, 3, 1, '#ffffff'); }
}

function divider(c, X, Y) {
  // poste de vidrio + maceta entre escritorios
  px(c, X + 6, Y - 10, 4, 10, OUT);
  px(c, X + 7, Y - 10, 2, 10, '#2f6b60');
  box(c, X + 2, Y + 1, 12, 14, '#8e96a3');
  px(c, X + 3, Y + 2, 10, 1, '#aab1bc');
  px(c, X + 3, Y + 3, 10, 2, '#3b2a1e');
  leaves(c, [[X + 4, Y - 4, 8, 6], [X + 2, Y - 1, 4, 3], [X + 10, Y - 1, 4, 3], [X + 6, Y - 7, 4, 4]]);
}

function reception(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  px(c, X + 1, Y + 15, W - 2, 1, 'rgba(0,0,0,0.3)');
  // mostrador gris carbón con frente blanco (mismo estilo que los escritorios)
  rbox(c, X, Y - 3, W, 13, DESK);
  px(c, X + 1, Y - 2, W - 2, 1, DESK_E);
  box(c, X, Y + 9, W, 7, TRIM);
  px(c, X + 1, Y + 12, W - 2, 1, TRIM_S);
  px(c, X + 1, Y + 14, W - 2, 1, TRIM_D);
  for (let dx = 16; dx < W - 2; dx += 16) px(c, X + dx, Y + 10, 1, 5, TRIM_S);
  // monitores blancos (de espaldas) y accesorios
  rbox(c, X + 18, Y - 8, 16, 7, MON); px(c, X + 20, Y - 6, 12, 3, MON_S); px(c, X + 24, Y - 1, 4, 1, MON_S);
  rbox(c, X + 40, Y - 7, 12, 6, MON); px(c, X + 42, Y - 5, 8, 2, MON_S);
  box(c, X + 5, Y - 1, 8, 6, '#f4f4f4');
  smallPlant(c, X + W - 6, Y + 5);
}

function counter(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  rbox(c, X, Y - 5, W, 14, '#c4c9d0');
  px(c, X + 1, Y - 4, W - 2, 1, '#dde1e6');
  box(c, X, Y + 8, W, 8, '#6e4728');
  for (let dx = 8; dx < W; dx += 8) px(c, X + dx, Y + 9, 1, 6, '#553519');
  for (let dx = 3; dx < W; dx += 8) px(c, X + dx + 2, Y + 11, 2, 1, '#c9a35a');
  if (o.sink != null) {
    const sx = o.sink * 16;
    box(c, sx + 2, Y - 3, 12, 9, '#8c959f'); px(c, sx + 3, Y - 2, 10, 7, '#a9b2bc');
    px(c, sx + 7, Y - 5, 2, 3, '#6b737d');
  }
  if (o.micro != null) {
    const mx = o.micro * 16;
    box(c, mx + 1, Y - 9, 14, 11, '#2b2f38'); px(c, mx + 2, Y - 8, 8, 8, '#4a5160'); px(c, mx + 11, Y - 7, 2, 1, '#7ed957');
  }
  if (o.cups) {
    box(c, X + 3, Y - 2, 4, 4, '#ffffff'); box(c, X + 8, Y - 1, 4, 4, '#ffffff');
  }
}

function coffee(c, X, Y) {
  counter(c, X, Y, { w: 1 });
  box(c, X + 2, Y - 10, 12, 15, '#2a2d34');
  px(c, X + 3, Y - 9, 10, 2, '#3e434d');
  px(c, X + 4, Y - 6, 4, 2, '#3b9cf2');
  px(c, X + 10, Y - 6, 1, 1, '#ff4d4d');
  box(c, X + 5, Y - 2, 6, 5, '#c8b49a'); px(c, X + 6, Y, 4, 2, '#4b2e1d');
}

function fridge(c, X, Y, o) {
  const H = (o.h || 1) * 16;
  const top = Y - 12;
  px(c, X + 1, Y + 14, 14, 2, 'rgba(0,0,0,0.3)');
  box(c, X + 1, top, 14, H + 11, '#c3cad2');
  px(c, X + 2, top + 1, 1, H + 9, '#e1e5ea');
  px(c, X + 1, top + 9, 14, 1, OUT);
  px(c, X + 12, top + 3, 1, 4, '#6b737d');
  px(c, X + 12, top + 12, 1, 8, '#6b737d');
  if (H > 16) px(c, X + 12, Y + 9, 1, 8, '#6b737d');
  px(c, X + 4, top + 13, 4, 3, '#f3d27a'); // imán
}

function microwave(c, X, Y) {
  counter(c, X, Y, { w: 1 });
  box(c, X + 1, Y - 9, 14, 11, '#2b2f38');
  px(c, X + 2, Y - 8, 8, 8, '#4a5160');
  px(c, X + 3, Y - 7, 3, 1, '#6c7586');
  px(c, X + 11, Y - 7, 2, 1, '#7ed957');
  px(c, X + 11, Y - 5, 2, 1, '#8c94a3');
  px(c, X + 11, Y - 3, 2, 1, '#8c94a3');
}

function vending(c, X, Y, o) {
  const body = o.alt ? '#2c4a78' : '#b5323e';
  const top = Y - 12;
  px(c, X + 1, Y + 14, 14, 2, 'rgba(0,0,0,0.3)');
  box(c, X + 1, top, 14, 27, body);
  px(c, X + 2, top + 1, 12, 1, o.alt ? '#3f66a0' : '#d9535f');
  box(c, X + 2, top + 3, 9, 16, '#1b1f27');
  const snacks = ['#f3b13b', '#7ed957', '#e63946', '#ffffff', '#3b9cf2', '#c77dff'];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) px(c, X + 3 + k * 3, top + 4 + r * 4, 2, 3, snacks[(r * 3 + k + (o.alt ? 2 : 0)) % snacks.length]);
  px(c, X + 12, top + 5, 2, 3, '#1b1f27'); px(c, X + 12, top + 9, 2, 1, '#e8c15a');
  box(c, X + 3, top + 21, 8, 4, '#1b1f27');
}

// Tacho de basura (con tapa vaivén y franja de reciclaje)
function trash(c, X, Y) {
  px(c, X + 3, Y + 14, 10, 2, 'rgba(0,0,0,0.3)');
  box(c, X + 3, Y + 2, 10, 13, '#5b6372');
  px(c, X + 4, Y + 3, 1, 11, '#7d8594');
  px(c, X + 4, Y + 8, 8, 2, '#38b764');
  rbox(c, X + 2, Y - 1, 12, 5, '#7d8594');
  px(c, X + 3, Y, 10, 1, '#a4acb9');
  px(c, X + 6, Y + 1, 4, 1, OUT);
}

// Rincón del mate: pava eléctrica, yerbera, mate con bombilla y termo
function mateStation(c, X, Y, o) {
  if (o.counter) counter(c, X, Y, { w: 1 });
  else {
    px(c, X + 1, Y + 14, 14, 2, 'rgba(0,0,0,0.3)');
    box(c, X + 1, Y - 2, 14, 16, '#7a4f2a');
    px(c, X + 2, Y - 1, 12, 3, '#9c6a3c');
    px(c, X + 2, Y + 6, 12, 1, '#5e3b1e');
    px(c, X + 7, Y + 9, 2, 1, '#c9a35a');
  }
  // pava eléctrica
  box(c, X + 1, Y - 9, 7, 8, '#d5dae0');
  px(c, X + 2, Y - 8, 2, 6, '#f1f3f5');
  px(c, X + 5, Y - 10, 2, 1, OUT);
  px(c, X + 6, Y - 4, 1, 1, '#3b9cf2');
  // termo
  box(c, X + 10, Y - 10, 4, 9, '#2f6b3a'); px(c, X + 11, Y - 11, 2, 1, OUT);
  // mate con yerba y bombilla
  box(c, X + 8, Y - 3, 5, 5, '#6b3f22'); px(c, X + 9, Y - 2, 3, 1, '#7aa83c'); px(c, X + 11, Y - 5, 1, 3, '#d9dde2');
  // yerbera
  box(c, X + 2, Y - 2, 4, 4, '#e8c15a'); px(c, X + 3, Y - 1, 2, 1, '#7aa83c');
}

// ---------- Escalera y terraza ----------
// Escalera: en el pasillo sube hacia la derecha; en la terraza baja hacia la izquierda
function stairs(c, X, Y, o) {
  const W = (o.w || 1) * 16, H = (o.h || 1) * 16;
  const n = 8, sw = W / n;
  for (let i = 0; i < n; i++) {
    const k = o.up ? i : n - 1 - i; // más claro = más alto
    const shade = 70 + k * 18;
    const col = `rgb(${shade + 40}, ${shade + 46}, ${shade + 58})`;
    px(c, X + i * sw, Y + 2, sw, H - 4, col);
    px(c, X + i * sw, Y + 2, 1, H - 4, OUT);
    px(c, X + i * sw + 1, Y + 2, sw - 1, 1, 'rgba(255,255,255,0.35)');
  }
  // barandas
  px(c, X, Y, W, 3, OUT); px(c, X, Y + 1, W, 1, '#8c94a3');
  px(c, X, Y + H - 3, W, 3, OUT); px(c, X, Y + H - 2, W, 1, '#8c94a3');
  // flecha
  const ax = X + W / 2, ay = Y + H / 2;
  const dir = o.up ? 1 : -1;
  c.fillStyle = '#ffcd75';
  for (let i = 0; i < 5; i++) c.fillRect(ax + dir * (4 - i) - (dir < 0 ? 1 : 0), ay - i, 1, i * 2 + 1);
  px(c, ax - dir * 6 - (dir > 0 ? 0 : 3), ay - 1, 4, 3, '#ffcd75');
}

// Cartel "terraza" sobre la cara de la pared (sol + flecha)
function sign(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  const fy = Y + 16 - FACE_H;
  box(c, X + 4, fy - 3, W - 8, 10, '#2a9d8f');
  disc(c, X + 11, fy + 2, 2, '#ffd166', '#ffd166');
  px(c, X + 15, fy + 1, 10, 2, '#ffffff');
  px(c, X + 22, fy - 1, 2, 6, '#ffffff'); px(c, X + 23, fy, 2, 4, '#ffffff');
}

// Baranda de vidrio con borde de hormigón
function rail(c, X, Y, o) {
  const w = o.w || 1, h = o.h || 1;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = X + i * 16, y = Y + j * 16;
      if (h === 1) { // horizontal
        px(c, x, y, 16, 16, '#9a9082');
        px(c, x, y + 5, 16, 8, GLASS); px(c, x, y + 5, 16, 1, GLASS_L); px(c, x, y + 12, 16, 1, GLASS_D);
        if ((X / 16 + i) % 2 === 0) px(c, x, y + 4, 1, 10, OUT);
        px(c, x, y + 3, 16, 2, '#c9c1b4'); px(c, x, y + 3, 16, 1, '#ddd6ca');
        px(c, x, y + 13, 16, 3, '#b8ae9f'); px(c, x, y + 15, 16, 1, '#7a7266');
      } else { // vertical
        px(c, x, y, 16, 16, '#9a9082');
        px(c, x + 5, y, 6, 16, GLASS); px(c, x + 5, y, 1, 16, GLASS_L); px(c, x + 10, y, 1, 16, GLASS_D);
        if ((Y / 16 + j) % 2 === 0) px(c, x + 4, y, 8, 1, OUT);
        px(c, x + 3, y, 2, 16, '#c9c1b4'); px(c, x + 11, y, 2, 16, '#b8ae9f');
      }
    }
  }
}

// Cantero de madera con arbustos y flores
function planter(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  px(c, X + 1, Y + 14, W - 2, 2, 'rgba(0,0,0,0.25)');
  box(c, X + 1, Y + 6, W - 2, 9, '#8b5a2e');
  px(c, X + 2, Y + 7, W - 4, 1, '#a8743f');
  const blobs = [];
  for (let k = 0; k < W / 8; k++) blobs.push([X + 2 + k * 8, Y + 1 + (k % 2) * 2, 7, 6]);
  leaves(c, blobs);
  for (let k = 0; k < W / 8; k++) px(c, X + 5 + k * 8, Y + 2 + ((k + 1) % 2) * 2, 2, 2, ['#ff6fae', '#ffd166', '#ffffff'][k % 3]);
}

// Parrilla de ladrillo (para el asado)
function grill(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  const top = Y - 10;
  px(c, X + 1, Y + 14, W - 2, 2, 'rgba(0,0,0,0.3)');
  box(c, X, top, W, 25, '#a4462f');
  for (let r = 0; r < 6; r++) {
    for (let k = 0; k < W / 8; k++) px(c, X + 1 + k * 8 + (r % 2 ? 4 : 0), top + 1 + r * 4, 1, 3, '#7c3220');
    px(c, X + 1, top + 4 + r * 4, W - 2, 1, '#7c3220');
  }
  // chimenea
  box(c, X + W / 2 - 5, top - 8, 10, 9, '#8c3a26');
  // parrilla con brasas y chorizos
  box(c, X + 3, Y - 2, W - 6, 10, '#2b2f38');
  for (let i = 0; i < W - 8; i += 2) px(c, X + 4 + i, Y - 1, 1, 8, '#4a5160');
  for (let i = 0; i < 6; i++) px(c, X + 6 + i * 6, Y + 5, 2, 1, i % 2 ? '#f37a1f' : '#ffd166');
  for (let i = 0; i < 4; i++) { px(c, X + 6 + i * 9, Y, 6, 2, '#8e3b2f'); px(c, X + 7 + i * 9, Y, 3, 1, '#b4503f'); }
}

// Mesa redonda con sombrilla
function parasol(c, X, Y) {
  roundtable(c, X, Y);
  // sombrilla vista desde arriba (gajos), corrida hacia arriba
  const cx = X + 16, cy = Y + 9;
  disc(c, cx, cy, 13, '#e63946');
  for (let a = 0; a < 8; a += 2) {
    c.fillStyle = '#f1faee';
    c.beginPath();
    c.moveTo(cx, cy);
    c.arc(cx, cy, 12, (a / 8) * Math.PI * 2, ((a + 1) / 8) * Math.PI * 2);
    c.closePath();
    c.fill();
  }
  disc(c, cx, cy, 2, '#e8c15a');
}

// Reposera (ocupa 2 tiles hacia abajo)
function lounger(c, X, Y) {
  px(c, X + 3, Y + 29, 11, 2, 'rgba(0,0,0,0.25)');
  box(c, X + 2, Y + 1, 12, 29, '#f1f3f5');
  for (let k = 0; k < 6; k++) px(c, X + 3, Y + 3 + k * 5, 10, 2, '#3b9cf2');
  rbox(c, X + 3, Y + 1, 10, 6, '#ffffff');
  px(c, X + 4, Y + 2, 8, 2, '#e6e6e6');
}

// Puff
function puff(c, X, Y, o) {
  px(c, X + 2, Y + 13, 12, 2, 'rgba(0,0,0,0.25)');
  disc(c, X + 8, Y + 8, 6, o.color || '#e76f51');
  px(c, X + 5, Y + 4, 4, 2, 'rgba(255,255,255,0.35)');
  px(c, X + 8, Y + 7, 1, 2, 'rgba(0,0,0,0.25)');
}

// Mesa de ping-pong
function pingpong(c, X, Y, o) {
  const W = (o.w || 1) * 16, H = (o.h || 1) * 16;
  px(c, X + 2, Y + H - 2, W - 4, 3, 'rgba(0,0,0,0.25)');
  box(c, X + 1, Y + 2, W - 2, H - 5, '#1f6f8b');
  px(c, X + 2, Y + 3, W - 4, 1, '#ffffff'); px(c, X + 2, Y + H - 5, W - 4, 1, '#ffffff');
  px(c, X + 2, Y + H / 2 - 1, W - 4, 1, '#ffffff');
  px(c, X + W / 2, Y, 2, H - 2, '#e6e6e6'); px(c, X + W / 2, Y, 2, 1, OUT); // red
  box(c, X + 6, Y + 6, 5, 6, '#e63946'); box(c, X + W - 12, Y + H - 14, 5, 6, '#1d3557');
  px(c, X + W / 2 - 8, Y + 9, 2, 2, '#ffffff');
}

// Pantalla grande sobre la cara de la pared (sala de reuniones)
function screen(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  const fy = Y + 16 - FACE_H;
  box(c, X + 2, fy - 6, W - 4, 14, '#1b1f27');
  px(c, X + 3, fy - 5, W - 6, 12, '#2a6fb0');
  px(c, X + 5, fy - 3, W / 3, 1, '#bfe4ff');
  for (let i = 0; i < 6; i++) px(c, X + W / 2 + i * 5, fy + 4 - (i % 3) * 2 - i, 3, 3 + (i % 3) * 2 + i, i % 2 ? '#7ed957' : '#f3d27a');
}

function cabinet(c, X, Y, o) {
  const H = (o.h || 1) * 16;
  box(c, X + 2, Y + 1, 12, H - 2, '#cfd3d9');
  px(c, X + 3, Y + 2, 10, 1, '#e6e9ed');
  for (let dy = 6; dy < H - 2; dy += 6) { px(c, X + 3, Y + dy, 10, 1, '#9aa1ab'); px(c, X + 7, Y + dy + 2, 2, 1, '#6b737d'); }
  if (o.plant) smallPlant(c, X + 8, Y + 4);
}

function tv(c, X, Y, o) {
  const H = (o.h || 1) * 16;
  box(c, X + 10, Y - 4, 5, H + 4, '#1b1f27');
  px(c, X + 11, Y - 2, 1, H, '#3b9cf2');
  px(c, X + 12, Y + 2, 1, H - 10, '#2a6fb0');
}

function printer(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  px(c, X + 2, Y + 14, W - 4, 2, 'rgba(0,0,0,0.3)');
  box(c, X + 1, Y - 6, W - 2, 20, '#d9dde2');
  box(c, X + 3, Y - 5, W - 8, 8, '#b8bec7');
  px(c, X + 4, Y - 4, W - 10, 1, '#cfd4da');
  box(c, X + W - 9, Y - 4, 6, 5, '#2b2f38'); px(c, X + W - 8, Y - 3, 4, 2, '#7ed957');
  box(c, X + 6, Y + 5, W - 12, 4, '#ffffff');
  px(c, X + 3, Y + 11, W - 6, 1, '#9aa1ab');
}

function server(c, X, Y, o) {
  const H = (o.h || 1) * 16;
  box(c, X + 1, Y - 9, 14, H + 8, '#22262e');
  for (let dy = -7; dy < H - 3; dy += 4) {
    px(c, X + 3, Y + dy, 10, 3, '#2f343e');
    px(c, X + 4, Y + dy + 1, 1, 1, hash(X, dy) % 3 ? '#7ed957' : '#f3b13b');
    px(c, X + 6, Y + dy + 1, 5, 1, '#454b57');
  }
}

function filing(c, X, Y, o) {
  const H = (o.h || 1) * 16;
  box(c, X + 2, Y - 2, 13, H + 1, '#8c949e');
  px(c, X + 3, Y - 1, 11, 1, '#a9b0b9');
  for (let dy = 5; dy < H - 2; dy += 8) {
    px(c, X + 3, Y + dy, 11, 1, '#6d7580');
    px(c, X + 7, Y + dy - 4, 3, 1, '#d5dae0');
  }
}

function water(c, X, Y) {
  px(c, X + 4, Y + 14, 8, 2, 'rgba(0,0,0,0.3)');
  box(c, X + 4, Y + 3, 8, 12, '#e6e9ed');
  px(c, X + 6, Y + 8, 1, 2, '#e63946'); px(c, X + 9, Y + 8, 1, 2, '#3b9cf2');
  box(c, X + 5, Y - 5, 6, 9, '#8fd3f4');
  px(c, X + 6, Y - 4, 1, 6, '#d6f1ff');
}

function rug(c, X, Y, o) {
  const W = (o.w || 1) * 16, H = (o.h || 1) * 16;
  if (o.round) {
    c.save();
    c.beginPath();
    c.ellipse(X + W / 2, Y + H / 2, W / 2, H / 2, 0, 0, Math.PI * 2);
    c.clip();
    px(c, X, Y, W, H, '#6f737a');
    for (let r = 4; r < W / 2; r += 5) {
      c.strokeStyle = '#80848b';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(X + W / 2, Y + H / 2, r, (r * H) / W, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
    return;
  }
  box(c, X + 1, Y + 1, W - 2, H - 2, '#8f8a80', '#5f5b54');
  px(c, X + 3, Y + 3, W - 6, H - 6, '#a39e93');
  px(c, X + 5, Y + 5, W - 10, H - 10, '#8f8a80');
}

function mat(c, X, Y, o) {
  const W = (o.w || 1) * 16, H = (o.h || 1) * 16;
  box(c, X + 2, Y + 2, W - 4, H - 4, '#3a3f48');
  for (let dy = 5; dy < H - 4; dy += 3) px(c, X + 4, Y + dy, W - 8, 1, '#4a505b');
}

// Cuadros y paneles van sobre la "cara" de una pared
function picture(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  const fy = Y + 16 - FACE_H;
  box(c, X + 3, fy - 1, W - 6, 9, '#2d2a26');
  px(c, X + 4, fy, W - 8, 7, '#8fc3e0');
  for (let i = 0; i < W - 8; i++) {
    const hgt = 2 + Math.round(2 * Math.sin(i / 3.2 + X));
    px(c, X + 4 + i, fy + 7 - hgt, 1, hgt, '#3e6f8f');
  }
  px(c, X + 4, fy + 5, W - 8, 2, '#d8b56a');
}

// Cartelera de corcho con papelitos
function board(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  rbox(c, X + 1, Y - 3, W - 2, 18, WOOD);
  px(c, X + 2, Y - 2, W - 4, 1, WOOD_L);
  px(c, X + 3, Y - 1, W - 6, 14, WOOD_D);
  px(c, X + 4, Y, W - 8, 12, '#d3a268');
  for (let i = 0; i < 26; i++) px(c, X + 4 + (hash(i, 3) % (W - 8)), Y + (hash(i, 8) % 12), 1, 1, i % 2 ? '#bf8c52' : '#e2b67f');
  const paper = (x, y, w, h, col, pin, ink) => {
    px(c, X + x + 1, Y + y + 1, w, h, '#a9793f');
    px(c, X + x, Y + y, w, h, col);
    for (let dy = 3; dy < h - 1; dy += 2) px(c, X + x + 1, Y + y + dy, w - 2 - (dy % 4 === 1 ? 2 : 0), 1, ink);
    px(c, X + x + (w >> 1), Y + y, 1, 2, pin);
  };
  paper(6, 1, 11, 10, '#fbfbf5', '#e63946', '#9aa1ab');
  paper(19, 2, 8, 7, '#ffe066', '#3a86ff', '#c9a227');
  paper(29, 1, 7, 8, '#ffc2d9', '#2b7a2b', '#d1789c');
  paper(38, 3, 5, 7, '#bde0fe', '#e63946', '#6f9fc7');
}

function panel(c, X, Y, o) {
  const W = (o.w || 1) * 16;
  const fy = Y + 16 - FACE_H;
  px(c, X, fy, W, FACE_H - 1, '#6a4325');
  px(c, X, fy, W, 1, '#7d5230');
  for (let dx = 2; dx < W; dx += 3) px(c, X + dx, fy + 1, 1, FACE_H - 2, '#57361d');
  px(c, X, fy + FACE_H - 1, W, 1, '#3d2513');
}

// ---------- Muebles del set modern-office (si la imagen cargó; si no, el dibujo a mano) ----------
// Mesa de cualquier tamaño a partir de coffee_table.png (bordes intactos, centro liso estirado)
function woodTable(c, X, Y, W, H) {
  if (!has('coffeeTable')) return false;
  const cols = [[0, 4, X, 4], [12, 6, X + 4, W - 8], [28, 4, X + W - 4, 4]];
  const rows = [[0, 4, Y, 4], [7, 2, Y + 4, H - 11], [9, 7, Y + H - 7, 7]];
  for (const [sx, sw, dx, dw] of cols) for (const [sy, sh, dy, dh] of rows) drawPart(c, 'coffeeTable', [sx, sy, sw, sh], [dx, dy, dw, dh]);
  return true;
}

const SPRITED = {
  plant: (c, X, Y, o) => {
    const x = X / 16, y = Y / 16;
    const wl = isWallish(x - 1, y), wr = isWallish(x + 1, y);
    if (o.pot === 'gray' || (wl && wr)) return drawBase(c, 'plantSmall', X + 8, Y + 16);
    // la planta grande ocupa 2 tiles de ancho: se corre hacia el lado libre
    const cx = wl ? X + 16 : wr ? X : X + 8;
    return drawBase(c, 'plantBig', cx, Y + 17);
  },
  bookshelf: (c, X, Y, o) => (o.w || 1) === 2 // sin el estante de arriba, para que entre en 2 tiles de alto
    && drawNine(c, 'bookshelf', X, Y - 16, 32, 32, [5, 0, 27, 0]),
  chair: (c, X, Y, o) => o.style !== 'cafe'
    && drawBase(c, o.seat.dir === 'up' ? 'chairUp' : 'chairDown', X + 8, Y + 16),
  sofa: (c, X, Y, o) => (o.w || 1) === 3 && o.seat?.dir === 'down' && drawBase(c, 'sofa', X + 24, Y + 16),
  sidetable: (c, X, Y, o) => {
    const W = (o.w || 1) * 16;
    if (W === 32 ? !draw(c, 'coffeeTable', X, Y) : !woodTable(c, X, Y, W, 16)) return false;
    if (o.plant && W >= 32) drawBase(c, 'plantSmall', X + W / 2, Y + 12);
    return true;
  },
  desk: (c, X, Y, o) => {
    if (!has('desk', 'deskMonitor')) return false;
    const W = (o.w || 1) * 16, cx = X + W / 2;
    const v = hash(X / 16 + 5, Y / 16 + 11) >>> 3;
    // escritorio de madera estirado al ancho (cajonera a la izquierda, pata a la derecha)
    drawNine(c, 'desk', X, Y - 9, W, 25, [0, 6, 0, 16], [0, 5, 32, 25]);
    // o.setup: null = sin datos (adornos al azar) · { free } = sin dueño · { left, right, mat, mine } = decorado
    const s = o.setup;
    if (s && !s.free) {
      const north = o.side === 'north';
      if (north) drawDeskMat(c, s.mat, cx - 13, Y - 3, 26, 10);
      else drawDeskMat(c, s.mat, cx - 13, Y - 6, 27, 11);
      const side = (W / 2 - 11) / 2, by = north ? Y + 5 : Y + 4;
      drawDeskItem(c, s.left, X + side + 1, by);
      drawDeskItem(c, s.right, X + W - side, by);
      // chapita: dorada la mía, plateada las demás
      const py = north ? Y + 4 : Y + 9, pxl = north ? X + 2 : cx - 5;
      px(c, pxl, py, 10, 4, OUT);
      px(c, pxl + 1, py + 1, 8, 2, s.mine ? '#ffd23f' : '#c9d1da');
    }
    if (s) {
      if (o.side === 'north') draw(c, 'laptop', cx - 8, Y - 9);
      else draw(c, 'monitor', cx - 11, Y - 14, [3, 0, 23, 16]);
    } else if (o.side === 'north') {
      // la persona se sienta arriba: notebook y taza
      draw(c, 'laptop', cx - 8, Y - 9);
      if (v % 2 === 0) draw(c, 'mug', X + W - 15, Y - 9);
      else if (W > 32) drawBase(c, 'plantSmall', X + 9, Y + 2);
    } else {
      // monitor, teclado y mouse (recortados del escritorio con monitor)
      draw(c, 'deskMonitor', cx - 11, Y - 14, [3, 0, 23, 16]);
      if (W > 32 && v % 3 === 0) draw(c, 'mug', X + W - 15, Y - 11);
    }
    return true;
  },
  table: (c, X, Y, o) => {
    if (o.picnic) return false;
    const W = (o.w || 1) * 16, H = (o.h || 1) * 16;
    if (o.small) return W === 32 ? draw(c, 'coffeeTable', X, Y) : woodTable(c, X, Y, W, 16);
    if (!woodTable(c, X, Y - 6, W, H + 8)) return false;
    // notebooks y tazas sobre la mesa de reuniones
    for (let k = 0; k < Math.floor(W / 48); k++) {
      draw(c, 'laptop', X + 12 + k * 48, Y - 2);
      draw(c, 'mug', X + 32 + k * 48, Y + H - 15);
    }
    return true;
  },
  printer: (c, X, Y, o) => drawBase(c, 'printer', X + ((o.w || 1) * 16) / 2, Y + 16),
  water: (c, X, Y) => drawBase(c, 'water', X + 8, Y + 16),
  trash: (c, X, Y) => drawBase(c, 'trash', X + 8, Y + 16),
  cabinet: (c, X, Y, o) => drawBase(c, 'filing', X + 8, Y + (o.h || 1) * 16),
  picture: (c, X, Y, o) => drawBase(c, 'clock', X + ((o.w || 1) * 16) / 2, Y + 15),
  screen: (c, X, Y, o) => drawBase(c, 'whiteboard', X + ((o.w || 1) * 16) / 2, Y + 26),
};
for (const [t, fn] of Object.entries(SPRITED)) {
  const hand = { plant, bookshelf, chair, sofa, sidetable, desk, table, printer, water, trash, cabinet, picture, screen }[t];
  SPRITED[t] = (c, X, Y, o) => fn(c, X, Y, o) || hand(c, X, Y, o);
}

const DRAW = {
  plant, bookshelf, sideboard, lamp, chair, armchair, sofa, sidetable, table, roundtable, desk,
  divider, reception, counter, coffee, fridge, cabinet, tv, printer, server, filing, water, rug, mat,
  picture, panel, board, microwave, vending, screen, trash, mate: mateStation,
  stairs, sign, rail, planter, grill, parasol, lounger, puff, pingpong,
  ...SPRITED,
};
const LAYER = { rug: 0, mat: 0, stairs: 0, panel: 1, picture: 2, board: 2, screen: 2, sign: 2 }; // el resto: 3 (ordenado por fila)

// Pre-renderiza el mapa estático a resolución nativa
export { loadTileAssets } from './assets.js';

/** Un escritorio suelto, para la vista previa de "Mi escritorio". */
export function drawDeskPreview(c, X, Y, desk) {
  DRAW.desk(c, X, Y, desk);
}

/** desks: Map id de escritorio -> { left, right, mat, mine } con dueño (src/desks.js), o null si no hay datos. */
export function renderMap(desks = null) {
  const cv = document.createElement('canvas');
  cv.width = COLS * TILE;
  cv.height = ROWS * TILE;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!WALLS[y][x]) drawFloor(c, x, y, floorTypeAt(x, y));
    }
  }
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (WALLS[y][x]) drawWallTile(c, x, y, WALLS[y][x]);
    }
  }
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!WALLS[y][x]) drawWallShadow(c, x, y);
    }
  }

  const sorted = [...OBJECTS].sort((a, b) =>
    (LAYER[a.t] ?? 3) - (LAYER[b.t] ?? 3) || a.y - b.y || a.x - b.x);
  for (const o of sorted) {
    const obj = o.t === 'desk' && desks ? { ...o, setup: desks.get(`${o.x}-${o.y}`) ?? { free: true } } : o;
    DRAW[o.t]?.(c, o.x * TILE, o.y * TILE, obj);
  }
  return cv;
}
