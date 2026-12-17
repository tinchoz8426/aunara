// Foto grupal: los conectados posan en una o más filas, con plantas a los costados y las mascotas adelante.
// Se arma a resolución nativa (pixel art) y se agranda sin suavizar; el marco y los textos van a la resolución final.
import { drawCharacter } from './sprites.js';
import { drawHeldItem } from './items.js';
import { drawPlant } from './plants.js';
import { PETS } from './pet.js';
import { INK, OAK, px } from './furniture.js';

const GAP = 19; // de centro a centro entre personas
const PER_ROW = 8;
const SCALE = 4;

// Fondo: pared con un banderín y piso de madera
function backdrop(c, W, H, floorY) {
  px(c, 0, 0, W, floorY, '#e7e2ee');
  for (let x = 6; x < W; x += 24) px(c, x, 0, 1, floorY, '#dcd6e6'); // paneles
  px(c, 0, floorY - 6, W, 6, '#cfc8dc'); px(c, 0, floorY - 6, W, 1, '#f3f0f7'); // zócalo
  for (let y = floorY; y < H; y++) px(c, 0, y, W, 1, (y - floorY) % 6 === 5 ? OAK[2] : (y - floorY) % 6 < 2 ? OAK[4] : OAK[3]);
  for (let y = floorY, k = 0; y < H; y += 6, k++) for (let x = (k % 2) * 17; x < W; x += 34) px(c, x, y, 1, 5, OAK[2]);
  // banderines
  const cols = ['#f0626a', '#ffcf4a', '#4fa3ea', '#5fc46a', '#b06ad9'];
  for (let x = 4, i = 0; x < W - 8; x += 12, i++) {
    const sag = Math.round(Math.sin((x / W) * Math.PI) * 5), y = 6 + sag;
    px(c, x, y - 1, 12, 1, INK);
    for (let r = 0; r < 6; r++) px(c, x + 2 + Math.floor(r / 2), y + r, 7 - Math.floor(r / 2) * 2, 1, cols[i % cols.length]);
  }
}

/**
 * people: [{ name, look, item }] en el orden en que posan (de atrás hacia adelante) · pets: ['cat', 'dog']
 * Devuelve un canvas listo para mostrar o descargar.
 */
export function groupPhoto(people, { pets = [], caption = '', when = '' } = {}) {
  const rows = [];
  const per = Math.ceil(people.length / Math.ceil(people.length / PER_ROW)); // filas parejas
  for (let i = 0; i < people.length; i += per) rows.push(people.slice(i, i + per));
  if (!rows.length) rows.push([]);
  const widest = Math.max(...rows.map((r) => r.length), 5);
  const W = widest * GAP + 56 + (rows.length > 1 ? GAP / 2 : 0), floorY = 46, H = floorY + rows.length * 13 + 14;
  const art = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = art.getContext('2d');
  c.imageSmoothingEnabled = false;
  backdrop(c, W, H, floorY);

  // filas: la de atrás más arriba; cada una corrida medio lugar para que se vean las caras
  const now = 0;
  rows.forEach((row, r) => {
    const behind = r > 0 && (rows[r - 1].length - row.length) % 2 === 0 ? (r % 2 ? GAP / 2 : -GAP / 2) : 0; // entre los de atrás, no tapándolos
    const y = floorY - 8 + r * 13, x0 = Math.round(W / 2 - ((row.length - 1) * GAP) / 2 + behind);
    row.forEach((p, i) => {
      const x = x0 + i * GAP - 8;
      px(c, x + 3, y + 15, 10, 2, 'rgba(27,26,60,0.22)'); // sombra
      drawCharacter(c, x, y, p.look, 'down', 0);
      if (p.item) drawHeldItem(c, x, y, p.item, 'down', now, false);
    });
  });
  const front = floorY - 8 + (rows.length - 1) * 13 + 16;
  drawPlant(c, 'calatea', 13, front);
  drawPlant(c, 'potus', W - 13, front);
  pets.forEach((kind, i) => { // las mascotas, adelante a los costados
    const draw = PETS[kind]?.draw;
    if (draw) draw(c, i ? W - 30 : 30, front + 6, { pose: 'sit', dir: 'down', step: 0, tail: 0, lift: 0, shut: false });
  });

  // Polaroid: marco blanco, la foto agrandada y el texto abajo
  const pad = 12 * SCALE, foot = 30 * SCALE;
  const out = Object.assign(document.createElement('canvas'), { width: W * SCALE + pad * 2, height: H * SCALE + pad + foot });
  const o = out.getContext('2d');
  o.imageSmoothingEnabled = false;
  o.fillStyle = '#fbf8f1';
  o.fillRect(0, 0, out.width, out.height);
  o.drawImage(art, pad, pad, W * SCALE, H * SCALE);
  o.fillStyle = '#1b1a2b';
  o.textAlign = 'center';
  o.textBaseline = 'middle';
  const write = (text, size, y) => { // achica la letra hasta que entre
    for (let s = size; s >= 2; s--) {
      o.font = `${s * SCALE}px "Press Start 2P", monospace`;
      if (o.measureText(text).width <= out.width - pad * 2) break;
    }
    o.fillText(text, out.width / 2, y);
  };
  write(caption, 7, H * SCALE + pad + foot * 0.36);
  o.fillStyle = '#6b6680';
  write(when, 4, H * SCALE + pad + foot * 0.72);
  return out;
}
