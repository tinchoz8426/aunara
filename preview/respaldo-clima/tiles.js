// Dibujo del mapa en pixel art. Pisos y muebles de oficina salen de public/assets/modern-office/
// (src/game/assets.js); escritorios y sillas, de furniture.js; cafetería, terraza y objetos sueltos, de props.js; paredes y puertas se dibujan acá.
import { COLS, ROWS, TILE, WALLS, OBJECTS, zoneAt, isWallish } from './map.js';
import { drawDeskItem, drawDeskMat } from './deskItems.js';
import { drawComputer, drawDesk, drawLaptop, drawReception, drawSeat, drawSideboard } from './furniture.js';
import * as props from './props.js';
import * as games from './gameRoom.js';
import { drawPlant, BIG_PLANTS } from './plants.js';
import { garlandBulbs } from './lighting.js';
import { drawSeasonFloor, drawSeasonObject, drawSeasonSigns, drawSeasonWalls, seasonObjects } from './seasons.js';
import { draw, drawBase, drawNine, drawPart, drawTiled, has } from './assets.js';

// ---------- Paleta ----------
export const OUT = '#141a26';
const WOOD = '#a36d3c', WOOD_L = '#c08a52', WOOD_D = '#6b4526';
const CH = '#3a3a40', CH_L = '#55555d', CH_D = '#2a2a2f'; // sillón: gris carbón
const CH_ARM = '#dce5eb';
// Escritorios (estilo imagen/1.jpeg): tapa gris carbón con borde blanco y sombras celestes
const DESK = '#403e40', DESK_L = '#4e4c4e', DESK_D = '#2f2d2f', DESK_E = '#5d5b5d';
const TRIM = '#eaf0f4', TRIM_S = '#a9c8da', TRIM_D = '#7d9db3';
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
  if (type === 'arcade') { games.arcadeFloor(c, x, y); return; }
  if (type === 'grass') {
    px(c, X, Y, 16, 16, '#5fae4a');
    for (let k = 0; k < 3; k++) { // matas de tres hojas
      const h = hash(x * 16 + k * 5 + 3, y * 7 + k * 11), gx = X + 1 + (h >>> 3) % 12, gy = Y + 1 + k * 5 + (h >>> 8) % 2;
      px(c, gx, gy + 1, 1, 2, '#4a9645'); px(c, gx + 2, gy, 1, 3, '#4a9645'); px(c, gx + 1, gy + 1, 1, 1, '#86c95b');
    }
    if (hash(x, y) % 9 === 0) { px(c, X + 6, Y + 6, 3, 1, '#f6f3ea'); px(c, X + 7, Y + 5, 1, 3, '#f6f3ea'); px(c, X + 7, Y + 6, 1, 1, '#ffd166'); }
    const edge = (i, j) => floorTypeAt(x + i, y + j) !== 'grass';
    if (edge(0, -1)) px(c, X, Y, 16, 1, '#86c95b');
    if (edge(-1, 0)) px(c, X, Y, 1, 16, '#86c95b');
    if (edge(1, 0)) px(c, X + 15, Y, 1, 16, '#4a9645');
    if (edge(0, 1)) { px(c, X, Y + 13, 16, 2, '#4a9645'); px(c, X, Y + 15, 16, 1, '#2f6d45'); }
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

function sideboard(c, X, Y, o) { drawSideboard(c, X, Y, (o.w || 1) * 16); }

// Sillas y sillones individuales: se dibujan en furniture.js
function chair(c, X, Y, o) { drawSeat(c, o.style === 'cafe' ? 'cafechair' : 'chair', X, Y, o.seat.dir); }
function armchair(c, X, Y, o) { drawSeat(c, 'armchair', X, Y, o.seat.dir); }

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
  if (o.plant) drawPlant(c, o.plant, X + W / 2, Y + 9, false);
  if (W >= 48) { box(c, X + 6, Y + 5, 8, 5, '#3f66a0'); px(c, X + W - 12, Y + 5, 5, 4, '#e6e6e6'); }
}

function table(c, X, Y, o) { // mesa chica de la cafetería
  const W = (o.w || 1) * 16;
  px(c, X + 2, Y + 14, W - 4, 2, 'rgba(0,0,0,0.25)');
  rbox(c, X + 1, Y - 1, W - 2, 15, '#e8e4dc');
  px(c, X + 2, Y, W - 4, 1, '#ffffff');
  px(c, X + 2, Y + 11, W - 4, 2, '#b9b3a8');
  // servilletero y salero
  box(c, X + W / 2 - 3, Y + 3, 6, 5, '#c9ced6'); px(c, X + W / 2 - 2, Y + 4, 4, 2, '#ffffff');
  px(c, X + 6, Y + 5, 2, 3, OUT); px(c, X + W - 8, Y + 5, 2, 3, '#e6e6e6');
}

function desk(c, X, Y, o) {
  const W = (o.w || 1) * 16, cx = X + W / 2;
  const v = hash(X / 16 + 5, Y / 16 + 11) >>> 3;
  drawDesk(c, X, Y, W, v % 97);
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
    if (o.side === 'north') drawLaptop(c, cx - 8, Y - 7);
    else drawComputer(c, cx, Y);
  } else if (o.side === 'north') {
    // la persona se sienta arriba: notebook y taza o plantita
    if (v % 2 && W > 32) drawPlant(c, ['pilea', 'cactus', 'suculenta', 'potus'][(v >> 3) % 4], X + 9, Y + 1, false);
    drawLaptop(c, cx - 8, Y - 7);
    if (v % 2 === 0) draw(c, 'mug', X + W - 15, Y - 9);
  } else {
    // monitor, teclado y mouse
    drawComputer(c, cx, Y);
    if (W > 32 && v % 3 === 0) draw(c, 'mug', X + W - 13, Y - 11);
  }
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
  drawReception(c, X, Y, W);
  drawPlant(c, 'lirio', X + W - 10, Y, false);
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

// ---------- Escalera y terraza ----------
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
  if (o.plant) drawPlant(c, o.plant, X + 8, Y + 4, false);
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

// ---------- Muebles del set modern-office (si la imagen cargó; si no, el dibujo a mano) ----------
// Mesa de cualquier tamaño a partir de coffee_table.png (bordes intactos, centro liso estirado)
function woodTable(c, X, Y, W, H) {
  if (!has('coffeeTable')) return false;
  const cols = [[0, 4, X, 4], [12, 6, X + 4, W - 8], [28, 4, X + W - 4, 4]];
  const rows = [[0, 4, Y, 4], [7, 2, Y + 4, H - 11], [9, 7, Y + H - 7, 7]];
  for (const [sx, sw, dx, dw] of cols) for (const [sy, sh, dy, dh] of rows) drawPart(c, 'coffeeTable', [sx, sy, sw, sh], [dx, dy, dw, dh]);
  return true;
}

function plant(c, X, Y, o) {
  const x = Math.floor(X / 16), y = Math.floor(Y / 16);
  // las grandes ocupan 2 tiles de ancho: se corren hacia el lado libre
  const cx = !BIG_PLANTS.includes(o.kind) ? X + 8 : isWallish(x - 1, y) ? X + 16 : isWallish(x + 1, y) ? X : X + 8;
  drawPlant(c, o.kind, cx, BIG_PLANTS.includes(o.kind) ? Math.max(Y + 14, 33) : Y + 14); // 33: que entre en el mapa
}

const SPRITED = {
  bookshelf: (c, X, Y, o) => (o.w || 1) === 2 // sin el estante de arriba, para que entre en 2 tiles de alto
    && drawNine(c, 'bookshelf', X, Y - 16, 32, 32, [5, 0, 27, 0]),
  sofa: (c, X, Y, o) => (o.w || 1) === 3 && o.seat?.dir === 'down' && drawBase(c, 'sofa', X + 24, Y + 16),
  sidetable: (c, X, Y, o) => {
    const W = (o.w || 1) * 16;
    if (W === 32 ? !draw(c, 'coffeeTable', X, Y) : !woodTable(c, X, Y, W, 16)) return false;
    if (o.plant && W >= 32) drawPlant(c, o.plant, X + W / 2, Y + 10, false);
    return true;
  },
  table: (c, X, Y, o) => {
    const W = (o.w || 1) * 16;
    if (o.picnic) props.picnicTable(c, X, Y, o);
    else if (!o.small) props.meetingTable(c, X, Y, o);
    else return W === 32 ? draw(c, 'coffeeTable', X, Y) : woodTable(c, X, Y, W, 16);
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
  const hand = { bookshelf, sofa, sidetable, table, printer, water, trash, cabinet, picture, screen }[t];
  SPRITED[t] = (c, X, Y, o) => fn(c, X, Y, o) || hand(c, X, Y, o);
}

// Mesadas de la cafetería: las que se tocan se dibujan como una sola, sin borde en el medio
const isCounter = (o) => ['counter', 'microwave', 'coffee'].includes(o.t) || (o.t === 'mate' && Boolean(o.counter));
const counterAt = (x, y) => OBJECTS.some((o) => isCounter(o) && o.y === y && x >= o.x && x < o.x + (o.w || 1));
const joined = (fn) => (c, X, Y, o) => fn(c, X, Y, { ...o, l: counterAt(o.x - 1, o.y), r: counterAt(o.x + (o.w || 1), o.y) });

const DRAW = {
  plant, bookshelf, sideboard, chair, armchair, sofa, sidetable, table, desk,
  divider, reception, cabinet, printer, server, filing, water, picture, screen, trash,
  ...props, // cafetería, terraza y objetos sueltos
  ...games, // sala de juegos
  counter: joined(props.counter), microwave: joined(props.microwave), coffee: joined(props.coffee), mate: joined(props.mateStation),
  ...SPRITED,
};
const LAYER = { rug: 0, mat: 0, stairs: 0, panel: 1, picture: 2, board: 2, screen: 2, sign: 2, gamesSign: 2, neon: 2 }; // el resto: 3 (ordenado por fila)

export { loadTileAssets } from './assets.js';

/** Un escritorio suelto, para la vista previa de "Mi escritorio". */
export function drawDeskPreview(c, X, Y, desk) {
  DRAW.desk(c, X, Y, desk);
}

/** desks: Map id de escritorio -> { left, right, mat, mine } con dueño (src/desks.js), o null si no hay datos. */
// Muebles que sobresalen del tile hacia arriba y tapan a quien pasa por detrás
const TALL = new Set(['desk', 'reception', 'sideboard', 'sofa', 'lamp', 'plant', 'bookshelf', 'fridge', 'vending', 'water', 'mate',
  'arcade', 'pool', 'foosball', 'consoleTv', 'gameShelf', 'lantern', 'season']);
const isTall = (o) => TALL.has(o.t) || (o.t === 'table' && !o.small && !o.picnic);

/**
 * Pre-renderiza el mapa estático a resolución nativa.
 * canvas.fronts = [{ y, canvas }]: por cada fila de muebles altos, la franja que sobresale
 * (dos tiles de alto, desde y). El motor la vuelve a dibujar encima de quien está detrás.
 */
export function renderMap(desks = null, theme = 'neutral') {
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

  drawSeasonFloor(c, theme);

  const sorted = [...OBJECTS, ...seasonObjects(theme)].sort((a, b) =>
    (LAYER[a.t] ?? 3) - (LAYER[b.t] ?? 3) || a.y - b.y || a.x - b.x);
  const fronts = new Map(); // fila -> franja
  const paint = (k, o, obj) => {
    const X = o.x * TILE + (o.at?.[0] ?? 0), Y = o.y * TILE + (o.at?.[1] ?? 0);
    if (!drawSeasonObject(k, obj, X, Y, theme, (to, other) => DRAW[o.t](to, X, Y, other))) DRAW[o.t]?.(k, X, Y, obj);
  };
  let walls = false;
  for (const o of sorted) {
    if (!walls && (LAYER[o.t] ?? 3) === 3) { walls = true; drawSeasonWalls(c, theme); }
    const obj = o.t === 'desk' && desks ? { ...o, setup: desks.get(`${o.x}-${o.y}`) ?? { free: true } } : o;
    paint(c, o, obj);
    if (!isTall(o)) continue;
    if (!fronts.has(o.y)) {
      const canvas = Object.assign(document.createElement('canvas'), { width: cv.width, height: 2 * TILE });
      const fc = canvas.getContext('2d');
      fc.imageSmoothingEnabled = false;
      fc.translate(0, -(o.y - 2) * TILE);
      fronts.set(o.y, { y: (o.y - 2) * TILE, canvas, fc });
    }
    paint(fronts.get(o.y).fc, o, obj);
  }
  const string = OBJECTS.find((o) => o.t === 'garland');
  drawSeasonSigns(c, theme, (bulb) => garlandBulbs(string).forEach(([x, y], i) => bulb(x, y, i)));
  cv.fronts = [...fronts.values()].map(({ y, canvas }) => ({ y, canvas }));
  return cv;
}
