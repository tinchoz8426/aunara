// Personajes en pixel art (16 x 28 px) armados por capas:
// piernas → torso → remera → brazos → cabeza → pelo → accesorio
// La luz viene de arriba a la izquierda, igual que en pisos y paredes.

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

// Códigos de color (mayúscula = tono base, minúscula = sombra):
// H h I pelo (I = brillo) · S s piel · b rubor · E e ojos · U labios
// C c X remera (X = luz) · P p pantalón · O o zapatos · W w blanco · K k negro
// Q q manga · Z z antebrazo (manga larga o piel, según la remera)
// J j saco · T t corbata · Y y dorado · F rosa · R r rojo · N azul · M m magenta · G marco · A vidrio · L l lente
const FIXED = {
  E: '#26203a', P: '#3b4064', p: '#2a2b4a', O: '#4a3a44', o: '#2b2234', W: '#f6f3ea', w: '#c9cbdc',
  K: '#3a3a4c', k: '#23223a', J: '#3d4263', j: '#292a48', T: '#c8443f', t: '#8c2b45',
  Y: '#ffd166', y: '#d9923b', F: '#ff8fb8', R: '#e0483e', r: '#a32a48', N: '#4d7cf0',
  M: '#c77dff', m: '#8a4fcf', G: '#8a4650', L: '#26253c', l: '#5f6a99', A: '#dcebf2', U: '#c4506a',
};

// Capa = [fila inicial, filas de 16 columnas]. Fila 4 = arriba del pelo, fila 23 = zapatos.
const L = (dy, rows) => [dy, rows];

// ---------- Cabeza (sin pelo) ----------
// Hombre: cejas marcadas y mandíbula recta. Mujer: pestañas, labios, rubor y mentón fino.
const HEADS = {
  male: {
    down: [L(5, [
      '.....SSSSSS.....',
      '....SSSSSSSS....',
      '...SSSSSSSSSS...',
      '...SSSSSSSSSs...',
      '...SHHSSSSHHs...',
      '...SSESSSSESs...',
      '...SeESSSSEes...',
      '...SSSSssSSSs...',
      '....SSSSSSss....',
    ])],
    right: [L(5, [
      '.....SSSSSS.....',
      '....SSSSSSSS....',
      '...SSSSSSSSSS...',
      '...SSSSSSSSS....',
      '...SSSSSSSHH....',
      '...SSSsSSSES....',
      '...SSSsSSSEeS...',
      '....sSSSSSSs....',
      '.....ssSSSS.....',
    ])],
  },
  female: {
    down: [L(5, [
      '.....SSSSSS.....',
      '....SSSSSSSS....',
      '...SSSSSSSSSS...',
      '...SSSSSSSSSs...',
      '...SSSSSSSSSs...',
      '...SEESSSSEEs...',
      '...SeESSSSEes...',
      '...SbSSUUSSbs...',
      '.....SSSSSs.....',
    ])],
    right: [L(5, [
      '.....SSSSSS.....',
      '....SSSSSSSS....',
      '...SSSSSSSSSS...',
      '...SSSSSSSSS....',
      '...SSSSSSSSS....',
      '...SSSsSSSES....',
      '...SSSsSSSEeS...',
      '....sSSSSbSU....',
      '.....ssSSSS.....',
    ])],
  },
};
const HEAD_UP = [L(5, [
  '.....SSSSSS.....',
  '....SSSSSSSS....',
  '...SSSSSSSSSS...',
  '...SSSSSSSSSs...',
  '...SSSSSSSSSs...',
  '...SSSSSSSSSs...',
  '...SSSSSSSSSs...',
  '...SSSSSSSSss...',
  '....ssssssss....',
])];

// ---------- Torso (sin brazos) ----------
const TORSOS = {
  male: {
    down: [L(14, ['....XCCssCCc....', '....XCCCCCCc....', '.....XCCCCc.....', '.....XCCCCc.....', '.....XCCCCc.....', '.....cccccc.....'])],
    up: [L(14, ['....XCCCCCCc....', '....XCCCCCCc....', '.....XCCCCc.....', '.....XCCCCc.....', '.....XCCCCc.....', '.....cccccc.....'])],
    right: [L(14, ['.....XCCCCc.....', '.....XCCCCc.....', '.....XCCCCc.....', '.....XCCCCc.....', '.....XCCCCc.....', '.....cccccc.....'])],
  },
  female: {
    down: [L(14, ['.....XCssCc.....', '.....XCCCCc.....', '.....XCCCCc.....', '......XCCc......', '......XCCc......', '.....XCCCcc.....'])],
    up: [L(14, ['.....XCssCc.....', '.....XCCCCc.....', '.....XCCCCc.....', '......XCCc......', '......XCCc......', '.....XCCCcc.....'])],
    right: [L(14, ['......XCCc......', '.....XCCCCc.....', '.....XCCCCc.....', '......XCCc......', '......XCCc......', '.....XCCCcc.....'])],
  },
};

// ---------- Brazos: [quieto, paso 1, paso 2] ----------
const ARMS_FRONT = {
  male: [
    [L(15, ['...QQ......Qq...', '...QQ......Qq...', '...ZZ......Zz...', '...Ss......Ss...'])],
    [L(15, ['...QQ......Qq...', '...QQ......Qq...', '...Ss......Zz...', '...........Zz...', '...........Ss...'])],
    [L(15, ['...QQ......Qq...', '...QQ......Qq...', '...ZZ......Ss...', '...ZZ...........', '...Ss...........'])],
  ],
  female: [
    [L(15, ['....Q......q....', '....Q......q....', '....ZZ....Zz....', '....Ss....Ss....'])],
    [L(15, ['....Q......q....', '....Q......q....', '....Ss....Zz....', '..........Zz....', '..........Ss....'])],
    [L(15, ['....Q......q....', '....Q......q....', '....ZZ....Ss....', '....ZZ..........', '....Ss..........'])],
  ],
};
const ARMS_SIDE = [
  [L(15, ['......qQQ.......', '......qQQ.......', '......zZZ.......', '......sSS.......'])],
  [L(15, ['......qQQ.......', '.......qQQ......', '........zZZ.....', '.........sSS....'])],
  [L(15, ['......qQQ.......', '.....qQQ........', '....zZZ.........', '....sS..........'])],
];
// sentado de perfil: antebrazo hacia adelante
const ARMS_SEATED_SIDE = [L(15, ['......qQQ.......', '......qQQ.......', '......zZZZZSS...'])];

// ---------- Piernas ----------
const LEGS_FRONT = [
  ['.....PPPPPp.....', '.....PPpPPp.....', '.....PPpPPp.....', '....OOOoOOOo....'],
  ['.....PPPPPp.....', '.....PPpPPp.....', '.....PPpOOo.....', '....OOOo........'],
  ['.....PPPPPp.....', '.....PPpPPp.....', '.....OOoPPp.....', '........OOOo....'],
];
const LEGS_SIDE = [
  ['.....PPPPPp.....', '......PPPp......', '......PPPp......', '......OOOOo.....'],
  ['.....PPPPPp.....', '....ppp.PPP.....', '...ppp...PPP....', '...oo....OOOO...'],
  ['.....PPPPPp.....', '.....ppPPP......', '....ooppPP......', '.......OOOO.....'],
];
// Sentado, según hacia dónde mira
const LEGS_SEATED = {
  up: [],                                              // de espaldas: se ve el asiento de la silla
  down: ['....PPPppPPp....', '....PPp..PPp....', '....OOo..OOo....'], // de frente: rodillas hacia adelante
  right: ['.....PPPPPPPP...', '.........pPPp...', '..........OOOo..'], // de perfil: muslos horizontales
};

// ---------- Peinados ----------
export const HAIR = {
  short: {
    down: [L(4, ['.....HHHHHH.....', '....HIIIHHHH....', '...HIIHHHHHHh...', '...HHHHHHHHHh...', '...HHhHHHhHhh...', '...H........h...'])],
    up: [L(4, ['.....HHHHHH.....', '....HIIIHHHH....', '...HIIHHHHHHh...', '...HHHHHHHHHh...', '...HHHHHHHHHh...', '...HHHHHHHHhh...', '...HHHHHHHhhh...', '....hhHhhHhh....'])],
    right: [L(4, ['.....HHHHHH.....', '....HIIIHHHH....', '...HIIHHHHHHH...', '...HHHHHHHHHh...', '...HHHHHhhHh....', '...HHHhh........', '...HHh..........', '...hh...........'])],
  },
  long: {
    down: [L(4, ['.....HHHHHH.....', '....HIIIHHHH....', '...HIIHHHHHHh...', '..HHHHHHHHHHhh..', '..HHHHh..hHHhh..', '..HHh......Hhh..', '..HH........hh..', '..HH........hh..', '..HH........hh..', '..HHh......hhh..', '..Hhh......hhh..', '...h........h...'])],
    up: [L(4, ['.....HHHHHH.....', '....HIIIHHHH....', '...HIIHHHHHHh...', '..HHIHHHHHHHhh..', '..HHHHHHHHHHhh..', '..HHHHHHHHHHhh..', '..HHhHHHhHHHhh..', '..HHhHHHhHHHhh..', '..HHhHHHhHHhhh..', '..HHhHHHhHHhhh..', '...HhHHHhHhhh...', '...hhhHHhhhh....', '.....hhhhh......'])],
    right: [L(4, ['.....HHHHHH.....', '....HIIIHHHH....', '...HIIHHHHHHH...', '..HHIHHHHHHHh...', '..HHHHHHHhhh....', '..HHHHHHh.......', '..HHHHHh........', '..HHhHHh........', '..HHhHHh........', '..HHhHHh........', '..HHhHh.........', '...hhhh.........', '....hh..........'])],
  },
  spiky: {
    down: [L(2, ['....H..H..H.....', '...HIH.HH.HH.H..', '...HIIHHHHHHHh..', '..HHIHHHHHHHHh..', '...HIHHHHHHHhh..', '..HHHHHHHHHHHh..', '...HhHHhHHhHhh..', '...H..h..h..h...'])],
    up: [L(2, ['....H..H..H.....', '...HIH.HH.HH.H..', '...HIIHHHHHHHh..', '..HHIHHHHHHHHh..', '...HIHHHHHHHhh..', '..HHHHHHHHHHHh..', '...HHHhHHHhHhh..', '..HHHHhHHHhHhh..', '...HhHHhHhHhh...', '....h.hh.h.h....'])],
    right: [L(2, ['....H..H..H.....', '..H.HH.HH.HH....', '..HHIIHHHHHHHH..', '...HIIHHHHHHHh..', '.HHHIHHHHHHHHH..', '..HHHHHHHHHHh...', '.HHHHHHHhHhhh...', '..HHHHhh..h.....', '...HHh..........', '...hh...........'])],
  },
  ponytail: {
    down: [L(4, ['.....HHHHHH.....', '....HIIIHHHH....', '...HIIHHHHHHh...', '...HHHHHhHHHhh..', '...HHHhh..hHhHh.', '...Hh.......hHh.', '............hHh.', '.............Hh.', '.............Hh.', '.............h..'])],
    up: [L(4, ['.....HHHHHH.....', '....HIIIHHHH....', '...HIIHHHHHHh...', '...HHHHHHHHHh...', '...HHHHRRHHHh...', '...HHHhHHhHHh...', '...hHHhIHhHhh...', '....hhhIHhhh....', '......hIHh......', '......hHHh......', '......hHHh......', '.......Hh.......', '.......h........'])],
    right: [L(4, ['.....HHHHHH.....', '....HIIIHHHH....', '...HIIHHHHHHH...', '..hHHHHHHHHHh...', '.HRHHHHHHhhh....', 'HIHhHHHh........', 'HIHhHHh.........', 'HHh.hh..........', 'HHh.............', 'hHh.............', '.h..............'])],
  },
  afro: {
    down: [L(1, ['.....HHHHHH.....', '...HHIIIHHHHH...', '..HHIIIHHHHHHh..', '.HHIIHHHHHHHHhh.', '.HIIHHHHHHHHHhh.', '.HHHHHHHHHHHHhh.', '.HHHHHhHHhHHhhh.', '.HHHhhhhhhhhhhh.', '.HHh........hhh.', '.HH..........hh.', '.hH..........hh.', '..h..........h..'])],
    up: [L(1, ['.....HHHHHH.....', '...HHIIIHHHHH...', '..HHIIIHHHHHHh..', '.HHIIHHHHHHHHhh.', '.HIIHHHHHHHHHhh.', '.HHHHHHHHHHHHhh.', '.HHHHHHHHHHHHhh.', '.HHHHHHHHHHHhhh.', '.HHHHHHHHHHHhhh.', '.HHHHHHHHHHhhhh.', '.hHHHHHHHHhhhhh.', '..hhhHHhhhhhhh..', '....hhhhhhhh....'])],
    right: [L(1, ['.....HHHHHH.....', '...HHIIIHHHHH...', '..HHIIIHHHHHHh..', '.HHIIHHHHHHHHhh.', '.HIIHHHHHHHHHhh.', '.HHHHHHHHHHHHhh.', '.HHHHHHHHhHHhh..', '.HHHHHHHhhhhh...', '.HHHHHHh........', '.HHHHHh.........', '.hHHHhh.........', '..hhhh..........'])],
  },
  mohawk: {
    down: [L(1, ['.......HH.......', '......HIHh......', '......HIHh......', '......HIHh......', '......HIHh......', '......HHHh......', '......HHHh......', '.......Hh.......'])],
    up: [L(1, ['.......HH.......', '......HIHh......', '......HIHh......', '......HIHh......', '......HIHh......', '......HHHh......', '......HHHh......', '......HHHh......', '......HHHh......', '......HHHh......', '.......hh.......'])],
    right: [L(1, ['.....H.HH.H.....', '...HHHHHHHHH....', '..HHIIIHHHHHH...', '..HHIIHHHHHHH...', '..HHHHHHHHHh....', '..HHhhhhhhh.....', '..Hhh...........', '..hh............'])],
  },
  bald: { // "W" es el brillo de la piel
    down: [L(6, ['.....WWW........', '....WW..........'])],
    up: [L(6, ['.....WWW........', '....WW..........'])],
    right: [L(6, ['.....WWW........', '....WW..........'])],
  },
};

// ---------- Remeras ----------
// sleeve: color de la manga y del antebrazo (por defecto, remera de manga corta)
const SLEEVES = {
  hoodie: { Q: 'C', q: 'c', Z: 'C', z: 'c' },
  suit: { Q: 'J', q: 'j', Z: 'J', z: 'j' },
};
export const SHIRT = {
  plain: {},
  striped: {
    down: [L(15, ['....WWWWWWWw....', '................', '.....WWWWWw.....', '................'])],
    up: [L(15, ['....WWWWWWWw....', '................', '.....WWWWWw.....', '................'])],
    right: [L(15, ['.....WWWWWw.....', '................', '.....WWWWWw.....', '................'])],
  },
  hoodie: {
    down: [L(14, ['...cXXccccCcc...', '....cCWccWcc....', '......W..W......', '.....cccccc.....', '.....cCCCCc.....'])],
    up: [L(14, ['....cXCCCCcc....', '....ccXCCccc....', '......cccc......'])],
    right: [L(14, ['....cXcccCc.....', '....cccc.W......'])],
  },
  suit: {
    down: [L(14, ['....JJWTTWJj....', '....JJWTtWJj....', '.....JJTtJj.....', '.....JJWWJj.....', '.....JJYJJj.....', '.....jjjjjj.....'])],
    up: [L(14, ['....JJJJJJJj....', '....JJJJJJJj....', '.....JJJJJj.....', '.....JJJJJj.....', '.....JJjJJj.....', '.....jjjjjj.....'])],
    right: [L(14, ['.....JJJJWT.....', '.....JJJJWT.....', '.....JJJJJT.....', '.....JJJJJj.....', '.....JJJJJj.....', '.....jjjjjj.....'])],
  },
  apron: {
    down: [L(14, ['.....W....w.....', '.....W....w.....', '.....WWWWWw.....', '.....WWWWWw.....', '.....WwwwWw.....', '.....WWWWWw.....', '.....WWWWWw.....'])],
    up: [L(14, ['.....W....w.....', '......W..w......', '.......Ww.......', '.....WWWWww.....', '......W..w......'])],
    right: [L(14, ['........W.......', '........WWw.....', '........WWw.....', '.....WWWWWw.....', '........WWw.....', '........WWw.....', '........WWw.....'])],
  },
  hawaiian: {
    down: [L(14, ['......W..w......', '....FY....Y.....', '......C.FY......', '.....Y..........', '.......FY.F.....', '................'])],
    up: [L(14, ['......F.........', '....Y....FY.....', '......FY........', '.........Y......', '.....F..F.......', '................'])],
    right: [L(14, ['.........W......', '.....F...Y......', '.........F......', '.....Y..........', '.........Y......', '................'])],
  },
  heart: {
    down: [L(15, ['......W..W......', '.....WWWWWW.....', '......WWWW......', '.......WW.......'])],
    right: [L(15, ['.........W......', '.........WW.....', '.........W......'])],
    up: [],
  },
  // Vestido: falda sobre las piernas (las piernas se pintan con el color de piel)
  dress: {
    down: [L(18, ['......cccc......', '.....XCCCCc.....', '....XCCCCCCc....', '....XcCCcCCc....'])],
    up: [L(18, ['......cccc......', '.....XCCCCc.....', '....XCCCCCCc....', '....XcCCcCCc....'])],
    right: [L(18, ['......cccc......', '.....XCCCCc.....', '....XCCCCCCc....', '....XcCCcCCc....'])],
  },
};

// ---------- Accesorios ----------
export const ACCESSORY = {
  none: {},
  glasses: {
    down: [L(9, ['...GGGGGGGGGG...', '....AEA..AEA....', '....AEA..AEA....', '....GGG..GGG....'])],
    up: [],
    right: [L(9, ['......GGGGGG....', '.........AEA....', '.........AEA....', '.........GGG....'])],
  },
  sunglasses: {
    down: [L(9, ['...KKKKKKKKKK...', '....LlL..LlL....', '....LLL..LLL....'])],
    up: [],
    right: [L(9, ['......KKKKKK....', '.........LlL....', '.........LLL....'])],
  },
  headphones: {
    down: [L(3, ['.....KKKKKK.....', '....K......k....', '...K........k...', '..K..........k..', '..K..........k..', '..K..........k..', '.RR..........Rr.', '.RR..........Rr.', '.Rr..........rr.'])],
    up: [L(3, ['.....KKKKKK.....', '....K......k....', '...K........k...', '..K..........k..', '..K..........k..', '..K..........k..', '.RR..........Rr.', '.RR..........Rr.', '.Rr..........rr.'])],
    right: [L(3, ['......KKKk......', '......KKk.......', '......Kk........', '......Kk........', '......Kk........', '......Kk........', '.....RRRr.......', '.....RRRr.......', '.....Rrrr.......'])],
  },
  cap: {
    down: [L(3, ['.....RRRRRR.....', '....RRRRRRRr....', '...RRRRWWRRRr...', '...RRRRWWRRRr...', '..RRRRRRRRRRrr..', '..rrrrrrrrrrrr..'])],
    up: [L(3, ['.....RRRRRR.....', '....RRRRRRRr....', '...RRRRRRRRRr...', '...RRRRRRRRRr...', '...RRRRRRRRrr...', '...rrrr..rrrr...'])],
    right: [L(3, ['.....RRRRRR.....', '....RRRRRRRR....', '...RRRRRRRRRr...', '...RRRRRRRRRr...', '...RRRRRRRRRRRR.', '...rrrrrrrrrrrrr'])],
  },
  party: {
    down: [L(1, ['.......YY.......', '.......Mm.......', '......MMMm......', '......WWMm......', '.....MMMWWm.....', '.....WWMMMm.....'])],
  },
  crown: {
    down: [L(1, ['....Y..YY..Y....', '....YY.YY.YY....', '....YYYYYYYy....', '....YRYYNYRy....', '....yyyyyyyy....'])],
  },
};

// ---------- Color ----------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
// Sombras hacia el violeta y luces hacia el amarillo, para que el color no quede apagado
const darker = (hex, t = 0.32) => mix(hex, '#2a1c5c', t);
const lighter = (hex, t = 0.3) => mix(hex, '#fff3c4', t);
const INK = '#17142a';

const layersFor = (set, id, key) => {
  const style = set[id] || {};
  return style[key] || style.down || [];
};

const SPR_W = 16, SPR_H = 28, LEG_ROW = 20;
const OUTLINE = '#1b1a2b';

const spriteCache = new Map();

function paletteFor(lk) {
  const pal = {
    ...FIXED,
    H: lk.hair_color, h: darker(lk.hair_color, 0.4), I: lighter(lk.hair_color, 0.28),
    S: lk.skin_tone, s: darker(lk.skin_tone, 0.24), b: mix(lk.skin_tone, '#e8506a', 0.3),
    e: mix(lk.skin_tone, '#ffffff', 0.75),
    C: lk.color, c: darker(lk.color), X: lighter(lk.color, 0.3),
  };
  if (lk.shirt_style === 'dress') { pal.P = pal.S; pal.p = pal.s; } // piernas al descubierto
  const sleeve = SLEEVES[lk.shirt_style] || { Q: 'C', q: 'c', Z: 'S', z: 's' };
  for (const [k, from] of Object.entries(sleeve)) pal[k] = pal[from];
  return pal;
}

function buildSprite(lk, dir, frame, seatDir) {
  const side = dir === 'left' || dir === 'right';
  const key = side ? 'right' : dir;
  const mirror = dir === 'left';
  const gender = HEADS[lk.gender] ? lk.gender : 'male';
  const palette = paletteFor(lk);
  const bob = side && frame === 1 ? 1 : 0; // de perfil, el cuerpo baja cuando las piernas se abren
  const grid = new Map(); // fila * ancho + columna -> color

  const paint = (layers, { pal = palette, dy = bob, from = 0 } = {}) => {
    for (const [top, rows] of layers) {
      rows.forEach((row, r) => {
        if (top + r < from) return;
        for (let c = 0; c < SPR_W; c++) {
          if (row[c] === '.') continue;
          grid.set((top + r + dy) * SPR_W + (mirror ? SPR_W - 1 - c : c), pal[row[c]]);
        }
      });
    }
  };

  paint([L(LEG_ROW, seatDir ? LEGS_SEATED[key] : (side ? LEGS_SIDE : LEGS_FRONT)[frame])], { dy: 0 });
  paint(TORSOS[gender][key]);
  paint(layersFor(SHIRT, lk.shirt_style, key));
  if (side) paint(seatDir ? ARMS_SEATED_SIDE : ARMS_SIDE[frame]);
  else paint(ARMS_FRONT[gender][frame]);
  paint(key === 'up' ? HEAD_UP : HEADS[gender][key]);
  const hairPal = lk.hair_style === 'bald' ? { ...palette, W: lighter(lk.skin_tone, 0.5) } : palette;
  // la gorra aplasta los peinados altos
  paint(layersFor(HAIR, lk.hair_style, key), { pal: hairPal, from: lk.accessory === 'cap' ? 4 : 0 });
  paint(layersFor(ACCESSORY, lk.accessory, key));
  // de espaldas y sentado, sin piernas: se descartan las filas que quedarían bajo el respaldo
  if (seatDir === 'up') for (const k of [...grid.keys()]) if (k >= LEG_ROW * SPR_W) grid.delete(k);

  const cv = document.createElement('canvas');
  cv.width = SPR_W;
  cv.height = SPR_H;
  const ctx = cv.getContext('2d');
  // Contorno: el color de lo que bordea, muy oscurecido
  for (let r = 0; r < SPR_H; r++) {
    for (let c = 0; c < SPR_W; c++) {
      const k = r * SPR_W + c;
      const near = grid.get(k) ?? ((r && grid.get(k - SPR_W)) || (c < SPR_W - 1 && grid.get(k + 1))
        || (c && grid.get(k - 1)) || grid.get(k + SPR_W));
      if (!near) continue;
      ctx.fillStyle = grid.has(k) ? near : mix(near, INK, 0.78);
      ctx.fillRect(c, r, 1, 1);
    }
  }
  return cv;
}

// Respaldos que tapan a quien está sentado de espaldas (coinciden con el dibujo de tiles.js)
function drawBackrest(ctx, x, y, back) {
  const fill = (X, Y, W, H, c) => { ctx.fillStyle = c; ctx.fillRect(X, Y, W, H); };
  if (back === 'none' || back === 'chair') return; // la silla de oficina ya se ve en el mapa, debajo del torso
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
  const oy = y - 11 - (seatDir === 'up' ? 5 : 0);

  ctx.save();
  ctx.globalAlpha = alpha;
  if (!seatDir) { // sombra
    ctx.fillStyle = 'rgba(27,26,60,0.28)';
    ctx.fillRect(x + 3, y + 12, 11, 3);
    ctx.fillRect(x + 2, y + 13, 13, 1);
  }
  ctx.drawImage(sprite, x, oy);
  if (seatDir === 'up') drawBackrest(ctx, x, y, typeof seat === 'object' ? seat.back : 'chair');
  ctx.restore();
}
