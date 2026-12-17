// Mapa de la oficina: grilla de tiles de 16x16 px.
// Tres capas: zonas (piso), paredes y objetos (muebles, plantas, asientos, aparatos).
//
//  ┌──────────┬────────────────────────┬────────────────────┬──────┬──────┐
//  │ Gerencia │  Espacio de trabajo A  │ Sala de reuniones  │ Of.1 │ Of.2 │
//  ├──────────┴────────────────────────┴────────────────────┴──────┴──────┤
//  │                            Pasillo                                   │
//  ├──────────┬────────────────────────┬────────────────────┬──────┬──────┤
//  │Recepción │  Espacio de trabajo B  │     Cafetería      │ Of.3 │ Of.4 │
//  └───[entrada]────────────────────────────────────────────────────[escalera ↑]
//
// La terraza es un segundo nivel: está en la misma grilla, más abajo (filas 27..45),
// pero la cámara sólo muestra el nivel donde está el personaje. Se llega por la escalera
// al final del pasillo.
// La sala de juegos es un tercer nivel, al lado de la terraza (columnas 37..66, filas 27..45), con escalera
// al principio del pasillo.
export const COLS = 72;
export const ROWS = 46;
export const TILE = 16;
export const SPAWN = { x: 5, y: 23 };

// ---------- Niveles ----------
export const LEVELS = [
  { id: 'office', name: 'Oficina', x0: 0, y0: 0, x1: 71, y1: 25, bg: '#0e1626' },
  { id: 'terrace', name: 'Terraza', x0: 0, y0: 27, x1: 35, y1: 45, bg: '#16233a' },
  { id: 'games', name: 'Sala de juegos', x0: 37, y0: 27, x1: 66, y1: 45, bg: '#14122a' },
];
export function levelAt(x, y) {
  return LEVELS.find((l) => x >= l.x0 && x <= l.x1 && y >= l.y0 && y <= l.y1) || LEVELS[0];
}

// Escaleras: pisar uno de estos tiles lleva al otro nivel
const PORTALS = new Map();
const portal = (x0, y0, w, h, to) => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) PORTALS.set(`${x},${y}`, to);
};
portal(69, 12, 2, 2, { x: 3, y: 29, dir: 'right' }); // pasillo → terraza
portal(1, 28, 2, 2, { x: 68, y: 12, dir: 'left' });  // terraza → pasillo
portal(1, 12, 2, 2, { x: 63, y: 30, dir: 'left' });   // pasillo → sala de juegos
portal(64, 29, 2, 2, { x: 3, y: 12, dir: 'right' }); // sala de juegos → pasillo
export function portalAt(x, y) {
  return PORTALS.get(`${x},${y}`) || null;
}

// Recepcionista (personaje no jugable, sólo existe en cada cliente)
export const RECEPTIONIST = {
  name: 'Lucía',
  title: 'Recepción',
  x: 5,
  y: 17,
  seat: { kind: 'work', dir: 'down', back: 'chair' },
  look: {
    gender: 'female', color: '#2a9d8f', hair_color: '#a0522d', skin_tone: '#e0ac69',
    hair_style: 'ponytail', shirt_style: 'suit', accessory: 'headphones',
  },
};

// ---------- Zonas / pisos ----------
// Si cambiás 'meeting' o 'kitchen', actualizá también track_movement() en la base de datos.
export const ZONES = [
  { id: 'manager', name: 'Gerencia', x0: 1, y0: 1, x1: 10, y1: 10, floor: 'wood' },
  { id: 'work_a', name: 'Espacio de trabajo A', x0: 12, y0: 1, x1: 35, y1: 10, floor: 'carpet' },
  { id: 'meeting', name: 'Sala de reuniones', x0: 37, y0: 1, x1: 56, y1: 10, floor: 'meet' },
  { id: 'office_1', name: 'Oficina 1', x0: 58, y0: 1, x1: 63, y1: 10, floor: 'wood' },
  { id: 'office_2', name: 'Oficina 2', x0: 65, y0: 1, x1: 70, y1: 10, floor: 'wood' },
  { id: 'hall', name: 'Pasillo', x0: 1, y0: 12, x1: 70, y1: 13, floor: 'gray' },
  { id: 'reception', name: 'Recepción', x0: 1, y0: 15, x1: 10, y1: 24, floor: 'tile' },
  { id: 'work_b', name: 'Espacio de trabajo B', x0: 12, y0: 15, x1: 35, y1: 24, floor: 'carpet' },
  { id: 'kitchen', name: 'Cafetería', x0: 37, y0: 15, x1: 56, y1: 24, floor: 'cafe' },
  { id: 'office_3', name: 'Sala chica', x0: 58, y0: 15, x1: 63, y1: 24, floor: 'meet' },
  { id: 'office_4', name: 'Oficina 4', x0: 65, y0: 15, x1: 70, y1: 24, floor: 'wood' },
  // Terraza (el primero que coincide manda: el pasto va antes que el deck)
  { id: 'terrace', name: 'Terraza', x0: 3, y0: 36, x1: 14, y1: 43, floor: 'grass' },
  { id: 'terrace', name: 'Terraza', x0: 23, y0: 36, x1: 33, y1: 43, floor: 'grass' },
  { id: 'terrace', name: 'Terraza', x0: 0, y0: 27, x1: 35, y1: 45, floor: 'deck' },
  // Sala de juegos: alfombra de arcade, y piso de madera en el rincón de juegos de mesa
  { id: 'games', name: 'Sala de juegos', x0: 52, y0: 36, x1: 65, y1: 44, floor: 'wood' },
  { id: 'games', name: 'Sala de juegos', x0: 37, y0: 27, x1: 66, y1: 45, floor: 'arcade' },
];

// Destinos del atajo "Ir a...": el personaje aparece en el tile libre más cercano a (x, y)
export const SECTORS = [
  { id: 'reception', name: 'Recepción', icon: '🚪', x: 5, y: 21 },
  { id: 'work_a', name: 'Espacio de trabajo A', icon: '💻', x: 24, y: 10 },
  { id: 'work_b', name: 'Espacio de trabajo B', icon: '💻', x: 24, y: 16 },
  { id: 'meeting', name: 'Sala de reuniones', icon: '💬', x: 46, y: 9 },
  { id: 'kitchen', name: 'Cafetería', icon: '☕', x: 47, y: 17 },
  { id: 'manager', name: 'Gerencia', icon: '👔', x: 5, y: 9 },
  { id: 'office_1', name: 'Oficina 1', icon: '🗂️', x: 60, y: 9 },
  { id: 'office_2', name: 'Oficina 2', icon: '🗂️', x: 67, y: 10 },
  { id: 'office_3', name: 'Sala chica', icon: '🗂️', x: 60, y: 16 },
  { id: 'office_4', name: 'Oficina 4', icon: '🗂️', x: 67, y: 16 },
  { id: 'hall', name: 'Pasillo', icon: '🧭', x: 36, y: 12 },
  { id: 'terrace', name: 'Terraza', icon: '🌤️', x: 8, y: 32 },
  { id: 'games', name: 'Sala de juegos', icon: '🕹️', x: 55, y: 32 },
];

export function zoneAt(x, y) {
  return ZONES.find((z) => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1) || null;
}

// ---------- Salas donde se puede compartir pantalla (zonas) ----------
export const SHARE_ROOMS = new Set(['manager', 'meeting', 'office_1', 'office_2', 'office_3', 'office_4']);

// ---------- Visitas: recepción + una sala ----------
// Mantener igual que el check de public.visits.room en la base. door: puerta de la sala · inside: dónde aparece
const RECEPTION_DOOR = { x: 5, y: 14 };
export const VISIT_ROOMS = Object.fromEntries([
  ['meeting', { x: 46, y: 11 }], ['office_1', { x: 60, y: 11 }], ['office_2', { x: 67, y: 11 }],
  ['office_3', { x: 60, y: 14 }], ['office_4', { x: 67, y: 14 }], ['manager', { x: 5, y: 11 }],
].map(([id, door]) => {
  const { name, x, y } = SECTORS.find((s) => s.id === id);
  return [id, { name, door, receptionDoor: RECEPTION_DOOR, inside: { x, y } }];
}));
/** ¿(x, y) está en esa zona de la visita? zone: 'reception' | 'room' */
export function inVisitZone(room, zone, x, y) {
  return zoneAt(x, y)?.id === (zone === 'room' ? room : 'reception');
}
/** 'reception' | 'room' | null */
export function visitZoneAt(room, x, y) {
  return ['reception', 'room'].find((z) => inVisitZone(room, z, x, y)) ?? null;
}

// ---------- Salas con puerta que se puede cerrar ("Ocupado") ----------
// Mantener igual que public.room_at() en supabase/migrations/20261226000000_aunara.sql
export const LOCKABLE_ROOMS = ['office_1', 'office_2', 'office_3', 'office_4'].map((id) => {
  const z = ZONES.find((zone) => zone.id === id);
  const door = { x: z.x0 + 2, y: z.y0 === 1 ? 11 : 14 };
  return { id, name: z.name, x0: z.x0, y0: z.y0, x1: z.x1, y1: z.y1, door };
});

/** Sala con puerta en (x, y): su interior o su puerta. null si no es una de esas salas. */
export function roomAt(x, y) {
  return LOCKABLE_ROOMS.find((r) => (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1)
    || (x === r.door.x && y === r.door.y)) || null;
}

// ---------- Paredes ----------
// 'wall' | 'window' (vidrio exterior) | 'glass' (vidrio interior) | 'door' | 'entrance'
function buildWalls() {
  const w = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const h = (y, x0, x1, t) => { for (let x = x0; x <= x1; x++) w[y][x] = t; };
  const v = (x, y0, y1, t) => { for (let y = y0; y <= y1; y++) w[y][x] = t; };
  const B = 25, R = COLS - 1; // borde de la oficina (la terraza no tiene paredes, tiene baranda)

  // Exterior con ventanales
  h(0, 0, R, 'wall'); h(B, 0, R, 'wall'); v(0, 0, B, 'wall'); v(R, 0, B, 'wall');
  for (const [a, b] of [[2, 9], [13, 34], [38, 55], [59, 62], [66, 69]]) h(0, a, b, 'window');
  for (const [a, b] of [[2, 3], [8, 9], [13, 34], [38, 55], [59, 62], [66, 69]]) h(B, a, b, 'window');
  v(0, 2, 9, 'window'); v(0, 16, 23, 'window'); v(R, 2, 9, 'window'); v(R, 16, 23, 'window');

  // Pasillo central
  h(11, 1, R - 1, 'wall');
  h(14, 1, R - 1, 'wall');
  h(11, 12, 35, 'glass'); h(11, 37, 56, 'glass'); // espacio A y sala de reuniones vidriados
  h(14, 12, 35, 'glass');                          // espacio B vidriado

  // Divisiones entre ambientes
  for (const x of [11, 36, 57, 64]) { v(x, 1, 10, 'wall'); v(x, 15, 24, 'wall'); }

  // Puertas
  const doors = [
    [5, 11], [20, 11], [28, 11], [46, 11], [60, 11], [67, 11],
    [5, 14], [20, 14], [28, 14], [52, 14], [60, 14], [67, 14],
    [36, 20], // espacio B ↔ cafetería
  ];
  for (const [x, y] of doors) w[y][x] = 'door';
  // Sala de juegos
  h(27, 37, 66, 'wall'); h(28, 37, 66, 'wall'); h(45, 37, 66, 'wall'); v(37, 27, 45, 'wall'); v(66, 27, 45, 'wall');
  w[B][5] = 'entrance';
  w[B][6] = 'entrance';
  return w;
}

export const WALLS = buildWalls();
export const isWallish = (x, y) => WALLS[y]?.[x] != null;

// ---------- Objetos ----------
// t: tipo · x, y: esquina superior izquierda · w, h: tamaño en tiles (1 por defecto)
// Plantas: kind es la especie (ver plants.js); las grandes ocupan 2 casilleros de ancho.
// at: [dx, dy] corre el dibujo en píxeles (y a quien se sienta ahí) para centrarlo; el casillero no cambia.
// Asientos: seat: { kind: 'work' | 'meeting' | 'rest' | 'cafe', dir: hacia dónde mira la persona }
// Escritorios: side 'north' = la persona se sienta arriba (mirando hacia abajo); 'south' = abajo.

// Isla de 4 puestos enfrentados (2 arriba mirando hacia abajo, 2 abajo mirando hacia arriba)
const pod = (x, y) => [
  { t: 'desk', x, y: y + 1, w: 3, side: 'north' },
  { t: 'desk', x: x + 3, y: y + 1, w: 3, side: 'north' },
  { t: 'desk', x, y: y + 2, w: 3, side: 'south', pod: true },
  { t: 'desk', x: x + 3, y: y + 2, w: 3, side: 'south', pod: true },
  { t: 'chair', x: x + 1, y, seat: { kind: 'work', dir: 'down' } },
  { t: 'chair', x: x + 4, y, seat: { kind: 'work', dir: 'down' } },
  { t: 'chair', x: x + 1, y: y + 3, seat: { kind: 'work', dir: 'up' } },
  { t: 'chair', x: x + 4, y: y + 3, seat: { kind: 'work', dir: 'up' } },
];

// Espacio de trabajo: 2 filas de 3 islas = 24 puestos
const workspace = (y0, kinds) => [
  ...[13, 21, 29].flatMap((x) => [...pod(x, y0 + 1), ...pod(x, y0 + 6)]),
  { t: 'plant', x: 12, y: y0, kind: kinds[0] },
  { t: 'plant', x: 35, y: y0, kind: kinds[1] },
  { t: 'plant', x: 12, y: y0 + 9, kind: kinds[2] },
  { t: 'plant', x: 35, y: y0 + 9, kind: kinds[3] },
];

// Mesa de cafetería para 4
const cafeTable = (x, y) => [
  { t: 'table', x, y: y + 1, w: 2, small: true },
  { t: 'chair', x, y, seat: { kind: 'cafe', dir: 'down' }, style: 'cafe' },
  { t: 'chair', x: x + 1, y, seat: { kind: 'cafe', dir: 'down' }, style: 'cafe' },
  { t: 'chair', x, y: y + 2, seat: { kind: 'cafe', dir: 'up' }, style: 'cafe' },
  { t: 'chair', x: x + 1, y: y + 2, seat: { kind: 'cafe', dir: 'up' }, style: 'cafe' },
];

export const OBJECTS = [
  // ---- Gerencia ----
  { t: 'bookshelf', x: 1, y: 1, w: 2 },
  { t: 'sideboard', x: 4, y: 1, w: 3 },
  { t: 'picture', x: 5, y: 0, w: 2 },
  { t: 'plant', x: 10, y: 1, kind: 'lirio' },
  { t: 'lamp', x: 2, y: 4 },
  { t: 'chair', x: 6, y: 3, seat: { kind: 'work', dir: 'down' } },
  { t: 'desk', x: 4, y: 4, w: 5, side: 'north' },
  { t: 'rug', x: 3, y: 7, w: 6, h: 3, round: true },
  { t: 'armchair', x: 4, y: 8, seat: { kind: 'rest', dir: 'right' } },
  { t: 'sidetable', x: 5, y: 8, w: 2, plant: 'suculenta' },
  { t: 'armchair', x: 7, y: 8, seat: { kind: 'rest', dir: 'left' } },
  { t: 'plant', x: 1, y: 10, kind: 'ficus' },
  { t: 'plant', x: 10, y: 10, kind: 'strelitzia' },

  // ---- Espacios de trabajo ----
  ...workspace(1, ['monstera', 'ficus', 'lavanda', 'helecho']),
  { t: 'printer', x: 19, y: 1, w: 2 },
  { t: 'water', x: 27, y: 1 },
  { t: 'mate', x: 28, y: 1 },
  { t: 'trash', x: 12, y: 6 },
  { t: 'trash', x: 35, y: 6 },
  ...workspace(15, ['palma', 'strelitzia', 'calatea', 'potus']),
  { t: 'printer', x: 23, y: 15, w: 2 },
  { t: 'water', x: 31, y: 15 },
  { t: 'mate', x: 32, y: 15 },
  { t: 'trash', x: 12, y: 20 },
  { t: 'trash', x: 35, y: 22 },

  // ---- Sala de reuniones grande (22 personas) ----
  { t: 'screen', x: 44, y: 0, w: 6 },
  { t: 'sideboard', x: 38, y: 1, w: 3 },
  { t: 'sideboard', x: 52, y: 1, w: 3 },
  { t: 'table', x: 41, y: 5, w: 12, h: 2 },
  ...Array.from({ length: 10 }, (_, i) => ({ t: 'chair', x: 42 + i, y: 4, seat: { kind: 'meeting', dir: 'down' } })),
  ...Array.from({ length: 10 }, (_, i) => ({ t: 'chair', x: 42 + i, y: 7, seat: { kind: 'meeting', dir: 'up' } })),
  { t: 'chair', x: 40, y: 5, at: [0, 8], seat: { kind: 'meeting', dir: 'right' } },
  { t: 'chair', x: 53, y: 6, at: [0, -8], seat: { kind: 'meeting', dir: 'left' } },
  { t: 'plant', x: 37, y: 1, kind: 'sansevieria' },
  { t: 'plant', x: 56, y: 1, kind: 'monstera' },
  { t: 'plant', x: 37, y: 10, kind: 'potus' },
  { t: 'plant', x: 56, y: 10, kind: 'geranio' },

  // ---- Oficina 1 (2 personas) ----
  { t: 'bookshelf', x: 58, y: 1, w: 2 },
  { t: 'plant', x: 63, y: 1, kind: 'palma' },
  { t: 'desk', x: 59, y: 4, w: 3, side: 'north' },
  { t: 'desk', x: 59, y: 5, w: 3, side: 'south', pod: true },
  { t: 'chair', x: 60, y: 3, seat: { kind: 'work', dir: 'down' } },
  { t: 'chair', x: 60, y: 6, seat: { kind: 'work', dir: 'up' } },
  { t: 'sideboard', x: 61, y: 9, w: 2 },
  { t: 'plant', x: 58, y: 10, kind: 'suculenta' },

  // ---- Oficina 2 (3 personas) ----
  { t: 'plant', x: 65, y: 1, kind: 'dracaena' },
  { t: 'picture', x: 67, y: 0, w: 2 },
  { t: 'plant', x: 70, y: 1, kind: 'cactus' },
  { t: 'desk', x: 66, y: 3, w: 3, side: 'north' },
  { t: 'desk', x: 66, y: 4, w: 3, side: 'south', pod: true },
  { t: 'chair', x: 67, y: 2, seat: { kind: 'work', dir: 'down' } },
  { t: 'chair', x: 67, y: 5, seat: { kind: 'work', dir: 'up' } },
  { t: 'desk', x: 66, y: 8, w: 3, side: 'south' },
  { t: 'chair', x: 67, y: 9, seat: { kind: 'work', dir: 'up' } },
  { t: 'cabinet', x: 70, y: 6, h: 2, plant: 'potus' },

  // ---- Pasillo ----
  ...[[11, 'cactus'], [36, 'lavanda'], [57, 'suculenta'], [64, 'geranio']].map(([x, kind]) => ({ t: 'plant', x, y: 13, kind })),
  { t: 'trash', x: 24, y: 13 },
  { t: 'trash', x: 48, y: 13 },

  // ---- Recepción ----
  { t: 'panel', x: 1, y: 14, w: 4 },
  { t: 'picture', x: 2, y: 14, w: 2 },
  { t: 'board', x: 7, y: 14, w: 3 }, // cartelera
  { t: 'plant', x: 1, y: 15, kind: 'geranio' },
  { t: 'plant', x: 10, y: 15, kind: 'helecho' },
  { t: 'chair', x: 5, y: 17, npc: true, seat: { kind: 'work', dir: 'down' } }, // silla de la recepcionista
  { t: 'reception', x: 3, y: 18, w: 5 },
  { t: 'sofa', x: 8, y: 20, w: 3, seat: { kind: 'rest', dir: 'down' } },
  { t: 'sidetable', x: 8, y: 21, w: 3, plant: 'calatea' },
  { t: 'plant', x: 1, y: 24, kind: 'palma' },
  { t: 'plant', x: 10, y: 24, kind: 'monstera' },
  { t: 'trash', x: 1, y: 19 },
  { t: 'mat', x: 5, y: 23, w: 2, h: 2 },

  // ---- Cafetería ----
  { t: 'fridge', x: 38, y: 15 },
  { t: 'fridge', x: 39, y: 15 },
  { t: 'counter', x: 40, y: 15, w: 3, sink: 41 },
  { t: 'microwave', x: 43, y: 15 },
  { t: 'microwave', x: 44, y: 15 },
  { t: 'mate', x: 45, y: 15, counter: true },
  { t: 'coffee', x: 46, y: 15 },
  { t: 'coffee', x: 47, y: 15 },
  { t: 'counter', x: 48, y: 15, w: 3, cups: true },
  { t: 'radio', x: 49, y: 15 },
  { t: 'plant', x: 51, y: 15, kind: 'calatea' },
  { t: 'vending', x: 53, y: 15 },
  { t: 'vending', x: 54, y: 15, alt: true },
  { t: 'water', x: 55, y: 15 },
  { t: 'picture', x: 40, y: 14, w: 2, skip: true },
  ...[39, 44, 49, 54].flatMap((x) => [...cafeTable(x, 18), ...cafeTable(x, 22)]),
  { t: 'plant', x: 37, y: 24, kind: 'lavanda' },
  { t: 'trash', x: 37, y: 17 },
  { t: 'trash', x: 56, y: 17 },
  { t: 'trash', x: 50, y: 16 },

  // ---- Sala chica (3 personas) ----
  { t: 'plant', x: 58, y: 15, kind: 'sansevieria' },
  { t: 'plant', x: 63, y: 15, kind: 'dracaena' },
  { t: 'roundtable', x: 60, y: 19, w: 2, h: 2 },
  { t: 'chair', x: 60, y: 18, at: [8, 0], seat: { kind: 'meeting', dir: 'down' } },
  { t: 'chair', x: 59, y: 20, at: [0, -8], seat: { kind: 'meeting', dir: 'right' } },
  { t: 'chair', x: 62, y: 19, at: [0, 8], seat: { kind: 'meeting', dir: 'left' } },
  { t: 'tv', x: 63, y: 18, h: 2 },
  { t: 'plant', x: 58, y: 24, kind: 'lirio' },
  { t: 'plant', x: 63, y: 24, kind: 'cactus' },

  // ---- Oficina 4 (2 personas) ----
  { t: 'bookshelf', x: 69, y: 15, w: 2, binders: true },
  { t: 'plant', x: 65, y: 15, kind: 'ficus' },
  { t: 'desk', x: 66, y: 18, w: 3, side: 'north' },
  { t: 'desk', x: 66, y: 19, w: 3, side: 'south', pod: true },
  { t: 'chair', x: 67, y: 17, seat: { kind: 'work', dir: 'down' } },
  { t: 'chair', x: 67, y: 20, seat: { kind: 'work', dir: 'up' } },
  { t: 'armchair', x: 70, y: 22, seat: { kind: 'rest', dir: 'left' } },
  { t: 'plant', x: 65, y: 24, kind: 'strelitzia' },
  { t: 'plant', x: 70, y: 24, kind: 'suculenta' },

  // ---- Escalera al final del pasillo ----
  { t: 'stairs', x: 69, y: 12, w: 2, h: 2, up: true },
  { t: 'sign', x: 69, y: 11, w: 2 },

  // ================= TERRAZA (x 0..35, y 27..45) =================
  { t: 'rail', x: 0, y: 27, w: 36 },
  { t: 'garland', x: 0, y: 27, w: 36 }, // guirnalda de luces
  { t: 'rail', x: 0, y: 45, w: 36 },
  { t: 'rail', x: 0, y: 28, h: 17 },
  { t: 'rail', x: 35, y: 28, h: 17 },
  { t: 'stairs', x: 1, y: 28, w: 2, h: 2 },

  // Parrilla, rincón del mate y mesa larga para el asado
  { t: 'planter', x: 5, y: 28, w: 3 },
  { t: 'grill', x: 13, y: 28, w: 3 },
  { t: 'mate', x: 17, y: 28 },
  { t: 'water', x: 18, y: 28 },
  { t: 'trash', x: 19, y: 28 },
  { t: 'table', x: 11, y: 31, w: 8, picnic: true },
  ...[11, 12, 13, 14, 15, 16, 17, 18].flatMap((x) => [
    { t: 'chair', x, y: 30, style: 'cafe', seat: { kind: 'terrace', dir: 'down' } },
    { t: 'chair', x, y: 32, style: 'cafe', seat: { kind: 'terrace', dir: 'up' } },
  ]),
  { t: 'planter', x: 25, y: 28, w: 3 },
  { t: 'planter', x: 30, y: 28, w: 4 },

  // Faroles: de noche se prenden (lighting.js)
  ...[[9, 31], [20, 31], [33, 33], [26, 35], [2, 40], [15, 36], [15, 43], [22, 41], [32, 42]].map(([x, y]) => ({ t: 'lantern', x, y })),

  // Mesas con sombrilla
  ...[[23, 31], [29, 31]].flatMap(([x, y]) => [
    { t: 'parasol', x, y, w: 2, h: 2 },
    { t: 'chair', x, y: y - 1, at: [8, -3], style: 'cafe', seat: { kind: 'terrace', dir: 'down' } },
    { t: 'chair', x: x + 1, y: y + 2, at: [-8, 0], style: 'cafe', seat: { kind: 'terrace', dir: 'up' } },
    { t: 'chair', x: x - 1, y: y + 1, at: [0, -8], style: 'cafe', seat: { kind: 'terrace', dir: 'right' } },
    { t: 'chair', x: x + 2, y, at: [0, 8], style: 'cafe', seat: { kind: 'terrace', dir: 'left' } },
  ]),

  // Solárium: reposeras sobre el pasto
  ...[4, 6, 8, 10, 12].flatMap((x) => [
    { t: 'lounger', x, y: 37, seat: { kind: 'sun', dir: 'down' } },
    { t: 'blocker', x, y: 38 },
    { t: 'lounger', x, y: 41, seat: { kind: 'sun', dir: 'down' } },
    { t: 'blocker', x, y: 42 },
  ]),
  ...[5, 9, 13].map((x) => ({ t: 'sidetable', x, y: 37 })),

  // Ping-pong
  { t: 'pingpong', x: 17, y: 38, w: 3, h: 2 },

  // Rincón de puffs
  { t: 'rug', x: 25, y: 38, w: 6, h: 4, at: [-8, 0], round: true },
  { t: 'sidetable', x: 27, y: 39 },
  { t: 'puff', x: 26, y: 38, seat: { kind: 'terrace', dir: 'down' }, color: '#e76f51' },
  { t: 'puff', x: 28, y: 38, seat: { kind: 'terrace', dir: 'down' }, color: '#2a9d8f' },
  { t: 'puff', x: 25, y: 40, seat: { kind: 'terrace', dir: 'right' }, color: '#e9c46a' },
  { t: 'puff', x: 29, y: 40, seat: { kind: 'terrace', dir: 'left' }, color: '#8e7dbe' },
  { t: 'puff', x: 27, y: 41, seat: { kind: 'terrace', dir: 'up' }, color: '#f4a261' },

  // ---- Sala de juegos ----
  { t: 'stairs', x: 1, y: 12, w: 2, h: 2 }, // en el pasillo
  { t: 'gamesSign', x: 1, y: 11, w: 2 },
  { t: 'stairs', x: 64, y: 29, w: 2, h: 2, up: true },
  { t: 'neon', x: 52, y: 28, w: 4 },
  ...['snake', 'bricks', 'ships', 'snake', 'bricks', 'ships'].map((game, i) => ({ t: 'arcade', x: 40 + i * 2, y: 29, game })),
  { t: 'gameShelf', x: 57, y: 29, w: 2 },
  { t: 'gameShelf', x: 59, y: 29, w: 2, alt: true },
  { t: 'vending', x: 62, y: 29 },
  { t: 'pool', x: 40, y: 33, w: 5, h: 3 },
  { t: 'foosball', x: 49, y: 33, w: 4, h: 2 },
  // Consola
  { t: 'rug', x: 40, y: 39, w: 8, h: 5 },
  { t: 'consoleTv', x: 42, y: 39, w: 4 },
  { t: 'armchair', x: 40, y: 41, seat: { kind: 'games', dir: 'right' } },
  { t: 'armchair', x: 47, y: 41, seat: { kind: 'games', dir: 'left' } },
  { t: 'puff', x: 42, y: 42, seat: { kind: 'games', dir: 'up' }, color: '#e76f51' },
  { t: 'puff', x: 43, y: 42, at: [8, 0], seat: { kind: 'games', dir: 'up' }, color: '#2a9d8f' },
  { t: 'puff', x: 45, y: 42, seat: { kind: 'games', dir: 'up' }, color: '#e9c46a' },
  // Juegos de mesa
  ...[[54, 37, 'chess'], [61, 37, 'cards'], [57, 41, 'four']].flatMap(([x, y, game]) => [
    { t: 'gameTable', x, y, w: 2, h: 2, game },
    { t: 'chair', x: x - 1, y: y + 1, at: [-2, -8], style: 'cafe', seat: { kind: 'games', dir: 'right' } },
    { t: 'chair', x: x + 2, y, at: [2, 8], style: 'cafe', seat: { kind: 'games', dir: 'left' } },
  ]),
  { t: 'plant', x: 38, y: 29, kind: 'helecho' },
  { t: 'plant', x: 38, y: 44, kind: 'potus' },
  { t: 'plant', x: 65, y: 44, kind: 'monstera' },
  { t: 'plant', x: 52, y: 44, kind: 'cactus' },
  { t: 'trash', x: 65, y: 34 },

  // Plantas y canteros
  { t: 'plant', x: 1, y: 44, kind: 'palma' },
  { t: 'plant', x: 34, y: 44, kind: 'dracaena' },
  { t: 'plant', x: 34, y: 35, kind: 'strelitzia' },
  { t: 'plant', x: 1, y: 35, kind: 'ficus' },
  { t: 'plant', x: 21, y: 36, kind: 'monstera' },
  { t: 'planter', x: 16, y: 44, w: 4 },
  { t: 'trash', x: 22, y: 44 },
].filter((o) => !o.skip);

// Objetos que no bloquean el paso (o que van sobre una pared). Las plantas se pueden atravesar.
const PASSABLE = new Set(['rug', 'mat', 'picture', 'panel', 'screen', 'plant', 'stairs', 'sign', 'gamesSign', 'neon', 'board', 'lantern', 'garland']);
// Aparatos con los que se puede interactuar (tecla E)
const INTERACTIVE = new Set(['radio', 'fridge', 'microwave', 'coffee', 'water', 'vending', 'trash', 'mate', 'grill', 'board', 'arcade', 'pool', 'foosball', 'gameTable']);
const applianceOf = (o) => (o.t === 'arcade' ? `arcade:${o.game}` : o.t === 'pool' || o.t === 'foosball' ? `duel:${o.t}` : o.t === 'gameTable' ? (o.game === 'four' ? 'duel:four' : null) : o.t);

// ---------- Grillas derivadas ----------
const BLOCKED = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
const SEATS = new Map();     // "x,y" -> { kind, dir, back }
const APPLIANCES = new Map(); // "x,y" -> tipo de aparato

for (const o of OBJECTS) {
  const w = o.w || 1, h = o.h || 1;
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const x = o.x + dx, y = o.y + dy;
      if (o.npc) {
        BLOCKED[y][x] = true; // la ocupa un personaje no jugable (recepcionista)
      } else if (o.seat) {
        SEATS.set(`${x},${y}`, { ...o.seat, at: o.at, back: o.style === 'cafe' ? 'cafechair' : o.t === 'puff' || o.t === 'lounger' ? 'none' : o.t });
      } else if (!PASSABLE.has(o.t)) {
        BLOCKED[y][x] = true;
      }
      if (INTERACTIVE.has(o.t) && applianceOf(o)) APPLIANCES.set(`${x},${y}`, applianceOf(o));
    }
  }
}

/** Asiento en (x, y): { kind, dir, back: 'chair' | 'cafechair' | 'armchair' | 'sofa' } o null. */
export function seatAt(x, y) {
  return SEATS.get(`${x},${y}`) || null;
}

/** Aparato en (x, y): 'fridge' | 'microwave' | 'coffee' | 'water' | 'vending' | 'trash' | 'mate' | 'arcade:<juego>' | 'duel:<juego>' | null */
export function applianceAt(x, y) {
  return APPLIANCES.get(`${x},${y}`) || null;
}

const RUGS = OBJECTS.filter((o) => o.t === 'rug');
const FLOOR_SOUND = { wood: 'wood', deck: 'deck', carpet: 'carpet', meet: 'carpet', arcade: 'carpet', grass: 'grass' };
/** Cómo suena el piso: 'wood' | 'deck' | 'carpet' | 'grass' | 'tile'. */
export function floorAt(x, y) {
  if (RUGS.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) return 'carpet';
  return FLOOR_SOUND[zoneAt(x, y)?.floor] ?? 'tile';
}

export function isWalkable(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
  if (!LEVELS.some((l) => x >= l.x0 && x <= l.x1 && y >= l.y0 && y <= l.y1)) return false; // fuera de los niveles
  const wall = WALLS[y][x];
  if (wall && wall !== 'door') return false;
  return !BLOCKED[y][x];
}

// ---------- Escritorios propios ----------
// id: "x-y" del escritorio. Mantener igual que la tabla public.desks (supabase/migrations/20261226000000_aunara.sql).
// open: en los espacios de trabajo, cada uno se puede mudar solo; el resto lo asigna un admin.
export const DESKS = OBJECTS.filter((o) => o.t === 'desk').map((o) => {
  const sy = o.side === 'north' ? o.y - 1 : o.y + 1;
  const sx = [...Array(o.w).keys()].map((i) => o.x + i).find((x) => seatAt(x, sy)?.kind === 'work');
  const zone = zoneAt(o.x, o.y);
  return {
    id: `${o.x}-${o.y}`, x: o.x, y: o.y, w: o.w, side: o.side, seat: { x: sx, y: sy }, zone: zone.name,
    open: zone.id === 'work_a' || zone.id === 'work_b',
  };
});

/** Escritorio dibujado en el pixel (X, Y) del mundo, o null. */
export function deskAtPixel(X, Y) {
  return DESKS.find((d) => X >= d.x * TILE && X < (d.x + d.w) * TILE
    && Y >= d.y * TILE - 9 && Y < d.y * TILE + (d.side === 'north' ? 7 : 16)) || null;
}

/** Cartelera de la recepción (anuncios, cumpleaños e ingresos). */
export const BOARD = OBJECTS.find((o) => o.t === 'board');
export function boardAtPixel(X, Y) {
  return X >= BOARD.x * TILE && X < (BOARD.x + BOARD.w) * TILE && Y >= BOARD.y * TILE - 4 && Y < (BOARD.y + 1) * TILE;
}
