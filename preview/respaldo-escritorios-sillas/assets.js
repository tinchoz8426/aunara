// Sprites de oficina de public/assets/modern-office/ (objects/ y tiles/), un PNG por objeto.
// Si una imagen no carga, tiles.js dibuja ese mueble a mano (procedural).

const BASE = '/assets/modern-office/';
const FILES = {
  // objetos
  bookshelf: 'objects/bookshelf.png',
  boxes: 'objects/box_stack.png',
  chairDown: 'objects/chair_office_down.png',
  chairUp: 'objects/chair_office_up.png',
  clock: 'objects/clock.png',
  coffeeTable: 'objects/coffee_table.png',
  desk: 'objects/desk.png',
  deskMonitor: 'objects/desk_monitor.png',
  door: 'objects/door_wood.png',
  filing: 'objects/filing_cabinet.png',
  laptop: 'objects/laptop_open.png',
  mug: 'objects/mug.png',
  plantBig: 'objects/plant_big.png',
  plantSmall: 'objects/plant_small.png',
  printer: 'objects/printer.png',
  sofa: 'objects/sofa.png',
  trash: 'objects/trash_bin.png',
  water: 'objects/water_dispenser.png',
  whiteboard: 'objects/whiteboard.png',
  window: 'objects/window.png',
  // tiles
  floorCarpet: 'tiles/floor_carpet.png',
  floorTile: 'tiles/floor_tile.png',
  floorWood: 'tiles/floor_wood.png',
  floorSlab: 'tiles/floor_slab.png',
  floorDeck: 'tiles/floor_deck.png',
};

const IMG = {};

export function loadTileAssets() {
  return Promise.all(Object.entries(FILES).map(([key, file]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { IMG[key] = img; resolve(); };
    img.onerror = () => { console.warn('No se pudo cargar', BASE + file); resolve(); };
    img.src = BASE + file;
  }))).then(cutMonitor);
}

// Monitor, teclado y mouse sin la madera de atrás (lo que difiere entre desk_monitor y desk),
// para que se vea la alfombrilla debajo
function cutMonitor() {
  if (!IMG.desk || !IMG.deskMonitor || IMG.monitor) return;
  const { width: w, height: h } = IMG.deskMonitor;
  const pixels = (img) => {
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0);
    return { cv, c, d: c.getImageData(0, 0, w, h) };
  };
  const a = pixels(IMG.deskMonitor), b = pixels(IMG.desk);
  for (let i = 0; i < a.d.data.length; i += 4) {
    if ([0, 1, 2, 3].every((k) => a.d.data[i + k] === b.d.data[i + k])) a.d.data[i + 3] = 0;
  }
  a.c.putImageData(a.d, 0, 0);
  IMG.monitor = a.cv;
}

export const has = (...keys) => keys.every((k) => IMG[k]);

/** Dibuja la imagen entera (o el recorte src = [x, y, w, h]) con la esquina superior izquierda en (dx, dy). */
export function draw(c, key, dx, dy, src = null) {
  const img = IMG[key];
  if (!img) return false;
  const [sx, sy, sw, sh] = src || [0, 0, img.width, img.height];
  c.drawImage(img, sx, sy, sw, sh, Math.round(dx), Math.round(dy), sw, sh);
  return true;
}

/** Dibuja el cuadrado de size px que le toca a (dx, dy) en una textura que se repite. */
export function drawTiled(c, key, dx, dy, size) {
  const img = IMG[key];
  if (!img) return false;
  return draw(c, key, dx, dy, [dx % img.width, dy % img.height, size, size]);
}

/** Dibuja la imagen con la base (borde de abajo) en by y centrada en cx. */
export function drawBase(c, key, cx, by) {
  const img = IMG[key];
  if (!img) return false;
  return draw(c, key, cx - img.width / 2, by - img.height);
}

/** "9-slice": estira el centro y deja los bordes intactos. m = [arriba, derecha, abajo, izquierda]. */
export function drawNine(c, key, dx, dy, dw, dh, [mt, mr, mb, ml], src = null) {
  const img = IMG[key];
  if (!img) return false;
  const [sx, sy, sw, sh] = src || [0, 0, img.width, img.height];
  const cols = [[sx, ml, dx, ml], [sx + ml, sw - ml - mr, dx + ml, dw - ml - mr], [sx + sw - mr, mr, dx + dw - mr, mr]];
  const rows = [[sy, mt, dy, mt], [sy + mt, sh - mt - mb, dy + mt, dh - mt - mb], [sy + sh - mb, mb, dy + dh - mb, mb]];
  for (const [ssx, ssw, ddx, ddw] of cols) {
    for (const [ssy, ssh, ddy, ddh] of rows) {
      if (ssw > 0 && ssh > 0 && ddw > 0 && ddh > 0) c.drawImage(img, ssx, ssy, ssw, ssh, ddx, ddy, ddw, ddh);
    }
  }
  return true;
}

/** Recorte src = [x, y, w, h] estirado a dst = [x, y, w, h]. */
export function drawPart(c, key, [sx, sy, sw, sh], [dx, dy, dw, dh]) {
  const img = IMG[key];
  if (!img) return false;
  if (dw > 0 && dh > 0) c.drawImage(img, sx, sy, sw, sh, Math.round(dx), Math.round(dy), dw, dh);
  return true;
}
