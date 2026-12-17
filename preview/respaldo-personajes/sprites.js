// Personajes en pixel art (12 px de ancho) armados por capas:
// cuerpo base → remera → pelo → accesorio

export const SHIRT_COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#f39c12', '#1abc9c', '#e84393', '#34495e', '#f4f4f4', '#222222'];
export const HAIR_COLORS = ['#2b1d0e', '#5a3825', '#a0522d', '#d4a017', '#e6c35c', '#8b8b8b', '#111111', '#c0392b', '#3a86ff', '#ff70a6'];
export const SKIN_TONES = ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3a21'];

export const DEFAULT_LOOK = {
  color: '#3498db', hair_color: '#2b1d0e', skin_tone: '#f1c27d',
  hair_style: 'short', shirt_style: 'plain', accessory: 'none', gender: 'male',
};

export const GENDERS = [
  { id: 'male', name: 'Hombre' },
  { id: 'female', name: 'Mujer' },
];

// Códigos de color:
// H pelo · S piel · E ojos · C remera · D remera oscura · X remera clara
// P pantalón · B zapatos · W blanco · K negro · G marco · L lente · J saco · U labios
// Y dorado · F rosa · R rojo · N azul · M magenta · Q gorra · q visera
const FIXED = {
  E: '#1b1b1b', P: '#2d3047', B: '#141414', W: '#f8f9fa', K: '#1b1b1b',
  G: '#212529', L: '#0b0b0b', J: '#2b2d42', Y: '#ffd166', F: '#ff6fae',
  R: '#e63946', N: '#4361ee', M: '#c77dff', Q: '#e63946', q: '#9d0208', U: '#c4566a',
};

// ---------- Cuerpo base (cabeza sin pelo) ----------
// Cuerpo base por género (cabeza sin pelo + torso).
// Hombre: cejas (color de pelo), hombros anchos. Mujer: pestañas, labios, hombros angostos y cintura.
const BASES = {
  male: {
    down: [
      '....SSSS....', '...SSSSSS...', '..SSSSSSSS..', '..SHHSSHHS..', '..SSESSESS..', '...SSSSSS...',
      '....CCCC....', '..CCCCCCCC..', '..SCCCCCCS..', '..SDCCCCDS..',
    ],
    up: [
      '....SSSS....', '...SSSSSS...', '..SSSSSSSS..', '..SSSSSSSS..', '..SSSSSSSS..', '...SSSSSS...',
      '....CCCC....', '..CCCCCCCC..', '..SCCCCCCS..', '..SDCCCCDS..',
    ],
    right: [
      '....SSSS....', '...SSSSSS...', '...SSSSSSS..', '...SSSSHHS..', '...SSSSSES..', '....SSSSS...',
      '....CCCC....', '...CCCCCC...', '...CCSCCC...', '...CDSCCD...',
    ],
  },
  female: {
    down: [
      '....SSSS....', '...SSSSSS...', '..SSSSSSSS..', '..SESSSSES..', '..SSESSESS..', '...SSUUSS...',
      '....SSSS....', '..SCCCCCCS..', '..SCCCCCCS..', '..S.DCCD.S..',
    ],
    up: [
      '....SSSS....', '...SSSSSS...', '..SSSSSSSS..', '..SSSSSSSS..', '..SSSSSSSS..', '...SSSSSS...',
      '....SSSS....', '..SCCCCCCS..', '..SCCCCCCS..', '..S.DCCD.S..',
    ],
    right: [
      '....SSSS....', '...SSSSSS...', '...SSSSSSS..', '...SSSSSSS..', '...SSSSSES..', '....SSSSU...',
      '....SSS.....', '....CCCCC...', '...CCSCCCC..', '....DSCC....',
    ],
  },
};

const LEGS_FRONT = [
  ['...PPPPPP...', '...PP..PP...', '...PP..PP...', '...BB..BB...'],
  ['...PPPPPP...', '...PP..PP...', '...BB..PP...', '.......BB...'],
  ['...PPPPPP...', '...PP..PP...', '...PP..BB...', '...BB.......'],
];
const LEGS_SIDE = [
  ['....PPPP....', '....PPPP....', '....PPPP....', '....BBBBB...'],
  ['....PPPP....', '...PPP.PP...', '...PP...PP..', '..BB.....BB.'],
  ['....PPPP....', '....PPPP....', '....PP.PP...', '....BB.BB...'],
];

// Capa = lista de [fila inicial, filas]. Fila 0 = arriba de la cabeza (puede ser negativa).
const L = (dy, rows) => [dy, rows];

// ---------- Peinados ----------
export const HAIR = {
  short: {
    down: [L(0, ['....HHHH....', '...HHHHHH...', '..HHHHHHHH..', '..H......H..'])],
    up: [L(0, ['....HHHH....', '...HHHHHH...', '..HHHHHHHH..', '..HHHHHHHH..', '...HHHHHH...'])],
    right: [L(0, ['....HHHH....', '...HHHHHH...', '...HHHHHHH..', '...HH.......', '...H........'])],
  },
  long: {
    down: [L(0, ['....HHHH....', '...HHHHHH...', '..HHHHHHHH..', '..HH....HH..', '..H......H..', '..H......H..', '..H......H..'])],
    up: [L(0, ['....HHHH....', '...HHHHHH...', '..HHHHHHHH..', '..HHHHHHHH..', '..HHHHHHHH..', '..HHHHHHHH..', '...HHHHHH...'])],
    right: [L(0, ['....HHHH....', '...HHHHHH...', '..HHHHHHHH..', '..HHH.......', '..HH........', '..HH........', '..HH........'])],
  },
  spiky: {
    down: [L(-2, ['...H.HH.H...', '..HHHHHHHH..', '..HHHHHHHH..', '..HHHHHHHH..', '..HHHHHHHH..', '..H......H..'])],
    up: [L(-2, ['...H.HH.H...', '..HHHHHHHH..', '..HHHHHHHH..', '..HHHHHHHH..', '..HHHHHHHH..', '..HHHHHHHH..', '...HHHHHH...'])],
    right: [L(-2, ['....H.H.H...', '...HHHHHHH..', '..HHHHHHHHH.', '..HHHHHHHH..', '..HHHHHHHH..', '...HH.......', '...H........'])],
  },
  ponytail: {
    down: [L(0, ['....HHHH....', '...HHHHHH...', '..HHHHHHHH..', '..H......HH.', '..........H.', '..........H.'])],
    up: [L(0, ['....HHHH....', '...HHHHHH...', '..HHHHHHHH..', '..HHHHHHHH..', '...HHHHHH...', '.....HH.....', '.....HH.....', '.....H......'])],
    right: [L(0, ['....HHHH....', '...HHHHHH...', '..HHHHHHHH..', '.HHHH.......', 'HH.H........', 'H..H........', 'H...........'])],
  },
  afro: {
    down: [L(-3, ['...HHHHHH...', '..HHHHHHHH..', '.HHHHHHHHHH.', '.HHHHHHHHHH.', '.HHHHHHHHHH.', '.HHH....HHH.', '.HH......HH.', '.H........H.'])],
    up: [L(-3, ['...HHHHHH...', '..HHHHHHHH..', '.HHHHHHHHHH.', '.HHHHHHHHHH.', '.HHHHHHHHHH.', '.HHHHHHHHHH.', '.HHHHHHHHHH.', '..HHHHHHHH..'])],
    right: [L(-3, ['...HHHHHH...', '..HHHHHHHH..', '.HHHHHHHHHH.', '.HHHHHHHHHH.', '.HHHHHHHHHH.', '.HHHH.......', '.HHH........', '.HH.........'])],
  },
  mohawk: {
    down: [L(-3, ['.....HH.....', '.....HH.....', '.....HH.....', '.....HH.....', '....HHHH....'])],
    up: [L(-3, ['.....HH.....', '.....HH.....', '.....HH.....', '.....HH.....', '....HHHH....', '.....HH.....'])],
    right: [L(-3, ['...HHHHH....', '..HHHHHHH...', '...HHHHHH...', '....HHHH....'])],
  },
  bald: {
    down: [L(1, ['....WW......'])],
    up: [L(1, ['.....WW.....'])],
    right: [L(1, ['.....WW.....'])],
  },
};

// ---------- Remeras ----------
export const SHIRT = {
  plain: {},
  striped: {
    down: [L(7, ['..XXXXXXXX..', '............', '...XXXXXX...'])],
    up: [L(7, ['..XXXXXXXX..', '............', '...XXXXXX...'])],
    right: [L(7, ['...XXXXXX...', '............', '......XXX...'])],
  },
  hoodie: {
    down: [L(5, ['..D......D..', '...DCCCCD...', '..CCWCCWCC..', '..SCCCCCCS..', '..SCDDDDCS..'])],
    up: [L(5, ['..DDDDDDDD..', '...DDDDDD...'])],
    right: [L(5, ['..DD........', '..DDCCCC....']), L(9, ['......DDD...'])],
  },
  suit: {
    down: [L(6, ['....WCCW....', '..JJWCCWJJ..', '..SJJCCJJS..', '..SJJJJJJS..'])],
    up: [L(6, ['....JJJJ....', '..JJJJJJJJ..', '..SJJJJJJS..', '..SJJJJJJS..'])],
    right: [L(6, ['....JWWJ....', '...JJJWCJ...', '...JJSJCJ...', '...JJSJJJ...'])],
  },
  apron: {
    down: [L(6, ['....W..W....', '..CWWWWWWC..', '..SWWWWWWS..', '..SWWWWWWS..', '...WWWWWW...'])],
    up: [L(6, ['....W..W....', '..CCCWWCCC..'])],
    right: [L(6, ['.....W......', '...CCWWWW...', '...CCSWWW...', '...CDSWWW...', '......WW....'])],
  },
  hawaiian: {
    down: [L(6, ['....CFCC....', '..CYCCCFCC..', '..SCCYCCYS..', '..SFCCCCFS..'])],
    up: [L(6, ['....CCFC....', '..CCFCCYCC..', '..SYCCFCCS..', '..SCCYCCFS..'])],
    right: [L(6, ['....CFCC....', '...CYCCFC...', '...CCSYCC...', '...CFSCCY...'])],
  },
  heart: {
    down: [L(7, ['...WW..WW...', '...WWWWWW...', '....WWWW....'])],
    right: [L(7, ['.......WW...', '.......WW...'])],
  },
  // Vestido: falda sobre las piernas (las piernas se pintan con el color de piel)
  dress: {
    down: [L(9, ['..SDCCCCDS..', '..CCCCCCCC..', '..DCCCCCCD..'])],
    up: [L(9, ['..SDCCCCDS..', '..CCCCCCCC..', '..DCCCCCCD..'])],
    right: [L(9, ['...CDSCCC...', '...CCCCCCC..', '...DCCCCCD..'])],
  },
};

// ---------- Accesorios ----------
export const ACCESSORY = {
  none: {},
  glasses: {
    down: [L(4, ['...GEGGEG...'])],
    up: [L(4, ['..G......G..'])],
    right: [L(4, ['....GGGGEG..'])],
  },
  sunglasses: {
    down: [L(4, ['...LLLLLL...'])],
    up: [L(4, ['..G......G..'])],
    right: [L(4, ['....GGGLLL..'])],
  },
  headphones: {
    down: [L(-1, ['....KKKK....', '...K....K...', '..K......K..', '..K......K..', '.RR......RR.', '.RR......RR.'])],
    up: [L(-1, ['....KKKK....', '...K....K...', '..K......K..', '..K......K..', '.RR......RR.', '.RR......RR.'])],
    right: [L(-1, ['...KKKKK....', '..K.....K...', '......K.....', '......K.....', '.....RR.....', '.....RR.....'])],
  },
  cap: {
    down: [L(-1, ['....QQQQ....', '...QQQQQQ...', '..QQQQWQQQ..', '..qqqqqqqq..'])],
    up: [L(-1, ['....QQQQ....', '...QQQQQQ...', '..QQQQQQQQ..', '..QQQQQQQQ..'])],
    right: [L(-1, ['....QQQQ....', '...QQQQQQ...', '...QQQQQQQq.', '...QQQQ.qqqq'])],
  },
  party: {
    down: [L(-4, ['.....YY.....', '.....MM.....', '....MWMM....', '....MMWM....', '...MWMMWM...'])],
  },
  crown: {
    down: [L(-2, ['...Y.YY.Y...', '...YYYYYY...', '...YRYYNY...'])],
    right: [L(-2, ['....Y.YY.Y..', '....YYYYYY..', '....YRYYNY..'])],
  },
};

// ---------- Utilidades ----------
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

const layersFor = (set, id, key) => {
  const style = set[id] || {};
  return style[key] || style.down || [];
};

// Piernas al estar sentado, según hacia dónde mira
const LEGS_SEATED = {
  up: [],                                                    // de espaldas: se ve el asiento de la silla
  down: ['..PPPPPPPP..', '..BB....BB..'],                    // de frente: rodillas hacia adelante
  right: ['....PPPPPPP.', '.........PP.', '.........BB.'],  // de perfil: muslos horizontales
};

const OUTLINE = '#141a26';
// El sprite se compone en una grilla de 12 columnas y luego se "estira" (torso y piernas
// un poco más largos) y se le agrega un contorno oscuro, como en la referencia.
const SPR_OX = 2, SPR_OY = 8, SPR_W = 16, SPR_H = 28;
const stretchRow = (r) => (r <= 7 ? [r] : r === 8 ? [8, 9] : r <= 10 ? [r + 1] : r === 11 ? [12, 13] : [r + 2]);

const spriteCache = new Map();

function buildSprite(lk, dir, frame, seatDir) {
  const side = dir === 'left' || dir === 'right';
  const key = side ? 'right' : dir;
  const mirror = dir === 'left';
  const palette = {
    ...FIXED,
    H: lk.hair_color,
    S: lk.skin_tone,
    C: lk.color,
    D: shade(lk.color, -0.3),
    X: shade(lk.color, 0.45),
  };
  if (lk.shirt_style === 'dress') palette.P = lk.skin_tone; // piernas al descubierto
  const bob = frame === 0 ? 0 : 1;
  const grid = new Map(); // "col,row" -> color

  const paint = (dy, rows, pal = palette) => {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      const ry = dy + r;
      const py = ry + (ry < 10 ? bob : 0);
      for (let c = 0; c < row.length; c++) {
        const k = row[c];
        if (k === '.') continue;
        grid.set(`${mirror ? 11 - c : c},${py}`, pal[k]);
      }
    }
  };

  paint(0, (BASES[lk.gender] || BASES.male)[key]);
  paint(10, seatDir ? LEGS_SEATED[key] : (side ? LEGS_SIDE : LEGS_FRONT)[frame]);
  for (const [dy, rows] of layersFor(SHIRT, lk.shirt_style, key)) paint(dy, rows);
  // en la pelada, "W" es el brillo de la piel
  const hairPal = lk.hair_style === 'bald' ? { ...palette, W: shade(lk.skin_tone, 0.5) } : palette;
  for (const [dy, rows] of layersFor(HAIR, lk.hair_style, key)) paint(dy, rows, hairPal);
  for (const [dy, rows] of layersFor(ACCESSORY, lk.accessory, key)) paint(dy, rows);
  // de espaldas y sentado, sin piernas: se descartan las filas que quedarían bajo el respaldo
  if (seatDir === 'up') for (const k of [...grid.keys()]) if (+k.split(',')[1] >= 10) grid.delete(k);

  // Estirar
  const px = new Map();
  for (const [k, col] of grid) {
    const [c, r] = k.split(',').map(Number);
    for (const nr of stretchRow(r)) px.set(`${c},${nr}`, col);
  }

  const cv = document.createElement('canvas');
  cv.width = SPR_W;
  cv.height = SPR_H;
  const ctx = cv.getContext('2d');
  // Contorno
  ctx.fillStyle = OUTLINE;
  for (const k of px.keys()) {
    const [c, r] = k.split(',').map(Number);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!px.has(`${c + dc},${r + dr}`)) ctx.fillRect(c + dc + SPR_OX, r + dr + SPR_OY, 1, 1);
    }
  }
  for (const [k, col] of px) {
    const [c, r] = k.split(',').map(Number);
    ctx.fillStyle = col;
    ctx.fillRect(c + SPR_OX, r + SPR_OY, 1, 1);
  }
  return cv;
}

// Respaldos que tapan a quien está sentado de espaldas (coinciden con el dibujo de tiles.js)
function drawBackrest(ctx, x, y, back) {
  const fill = (X, Y, W, H, c) => { ctx.fillStyle = c; ctx.fillRect(X, Y, W, H); };
  if (back === 'none') return;
  if (back === 'sofa') {
    fill(x, y + 9, 16, 6, OUTLINE);
    fill(x, y + 10, 16, 4, '#3a3a40');
    fill(x, y + 13, 16, 1, '#55555d');
    return;
  }
  if (back === 'cafechair') {
    fill(x + 3, y + 10, 10, 4, OUTLINE);
    fill(x + 4, y + 11, 8, 2, '#7a4f2a');
    fill(x + 4, y + 11, 8, 1, '#9c6a3c');
    return;
  }
  fill(x + 3, y + 9, 10, 5, OUTLINE);
  fill(x + 1, y + 10, 14, 3, OUTLINE);
  fill(x + 3, y + 10, 10, 3, '#3a3a40');
  fill(x + 3, y + 10, 10, 1, '#55555d');
  fill(x + 2, y + 10, 1, 2, '#dce5eb'); // apoyabrazos claros
  fill(x + 13, y + 10, 1, 2, '#dce5eb');
}

/**
 * Dibuja un personaje. (x, y) = esquina superior izquierda del tile (px nativos).
 * look: { color, hair_color, skin_tone, hair_style, shirt_style, accessory }
 * dir: up|down|left|right · frame: 0 quieto, 1-2 caminando
 * seat: null (parado) o { dir, back } si está sentado (back: 'chair' | 'armchair' | 'sofa').
 */
export function drawCharacter(ctx, x, y, look, dir = 'down', frame = 0, alpha = 1, seat = null) {
  const lk = Object.fromEntries(Object.keys(DEFAULT_LOOK).map((k) => [k, look?.[k] ?? DEFAULT_LOOK[k]]));
  const seatDir = typeof seat === 'string' ? seat : seat?.dir ?? null;
  if (seatDir) { dir = seatDir; frame = 0; }

  const key = [lk.gender, lk.color, lk.hair_color, lk.skin_tone, lk.hair_style, lk.shirt_style, lk.accessory, dir, frame, seatDir].join('|');
  let sprite = spriteCache.get(key);
  if (!sprite) {
    if (spriteCache.size > 400) spriteCache.clear();
    sprite = buildSprite(lk, dir, frame, seatDir);
    spriteCache.set(key, sprite);
  }

  // De espaldas, sentado más cerca del escritorio
  const oy = y - 3 - (seatDir === 'up' ? 5 : 0);

  ctx.save();
  ctx.globalAlpha = alpha;
  if (!seatDir) { // sombra
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x + 4, y + 13, 8, 2);
    ctx.fillRect(x + 3, y + 14, 10, 1);
  }
  ctx.drawImage(sprite, x + 2 - SPR_OX, oy - SPR_OY);
  if (seatDir === 'up') drawBackrest(ctx, x, y, typeof seat === 'object' ? seat.back : 'chair');
  ctx.restore();
}
