// Objetos para decorar el escritorio propio. Los ids son los de la tabla cosmetics
// (kinds 'desk_item' y 'desk_mat'); qué tiene desbloqueado cada uno lo valida la base de datos.
import { drawPlant } from './plants.js';

// Colores, de oscuro a claro: las sombras tiran a frío y las luces a cálido. La luz viene de arriba a la izquierda.
const P = {
  k: '#141a26', z: '#fbfaf2', // contorno y blanco
  a: '#80193f', b: '#c41f30', c: '#e2654c', d: '#e9b790', // rojo
  e: '#aa3c0d', f: '#ea860e', g: '#f4cf45', h: '#f5f584', // amarillo
  i: '#225950', j: '#308b49', l: '#63bb41', m: '#bbca72', // verde
  n: '#202079', o: '#2a57c4', p: '#65abde', q: '#afe2e9', // azul
  r: '#2d2d58', s: '#5e3e9f', t: '#af6ec7', u: '#d9b5d4', // violeta
  v: '#454554', w: '#6c7390', x: '#a4adba', y: '#dde1e4', // gris
  A: '#582d30', B: '#98543b', C: '#c19a60', D: '#cfcca0', // madera
  E: '#b62089', F: '#e43d91', G: '#ed7fa0', H: '#f4c2c7', // rosa
  I: '#3b4d73', J: '#4c95ba', K: '#8cd2d2', L: '#d0e7df', // celeste
};

const ART = {
  mug: ['.kkkkkkk...', 'kyAAAAAwk..', 'kzkkkkkxkkk', 'kzycybxwkxk', 'kzyccbxwk.k', 'kzyybxxwk.k', 'kzyyyyxwkwk', 'kzyyyxxwkk.', 'kyyyxxwvk..', '.kkkkkkk...'],
  photo: ['kkkkkkkkkkk', 'kDCCCCCCCBk', 'kCqqqqqqqBk', 'kCqAAqffqBk', 'kCqDDqDDqBk', 'kClcclpplBk', 'kCjbbjoojBk', 'kCBBBBBBBAk', 'kkkkkkkkkkk'],
  books: ['.kkkkkkkkkk', '.khggggfzyk', '.kfffffexyk', 'kkkkkkkkkkk', 'kqpgpppozyk', 'kpogooonxyk', 'kkkkkkkkkkk', '.kdccccbzyk', '.kcbbbbaxyk', '.kkkkkkkkkk'],
  cactus: ['....kkk....', '...kHGFk...', '...kmljk...', '.k.kmljk...', 'kmkkmljkkk.', 'kmkkmljkmjk', 'kmlkmljkljk', 'kklmmljlljk', '.kkkmljkkk.', '..kkkkkkk..', '..kgfffek..', '...kffek...', '...kkkkk...'],
  duck: ['....kkkk....', '...khggfk...', '..khgggkgkk.', '..kggggggfek', '.k.kgggfkkk.', 'kgkkggggfk..', 'kggghgggggk.', 'kgghggggffk.', 'kfggfffffek.', '.kffffffek..', '..kkkkkkk...'],
  lamp: ['...kkkkk...', '..khhggfk..', '.khhgggffk.', 'khhggggfffk', 'kkkkkkkkkkk', '...kzhgk...', '....kgk....', '....kfk....', '....kfk....', '..kkkfkkk..', '.kyxxxwwvk.', '.kkkkkkkkk.'],
  mate: ['........kk.', '.......kyk.', '......kyk..', '.kkkkkyxk..', 'kjllmlkjjk.', 'kyyxxxxwvk.', 'kkkkkkkkkk.', 'kDCCBBBBAk.', 'kCCBBBBAAk.', 'kCBBBBBAAk.', '.kCBBBAAk..', '..kkkkkk...'],
  globe: ['...kkkkk...', '..kqmlppk..', '.kqmlllpok.', 'kqqllljpook', 'kqpplppplok', 'kpppljpljok', '.kppljoook.', '..kppoonk..', '...kkkkk...', '...kkgkk...', '..kgfffek..', '..kkkkkkk..'],
  trophy: ['.kkkkkkkkk.', 'kkhhgggffkk', 'kgkhzggfkfk', 'kgkhzggfkfk', 'kfkhgggfkek', '.kkkhgfkkk.', '...kggfk...', '....kfk....', '...kgffk...', '..kkkkkkk..', '..kCCBBAk..', '..kkkkkkk..'],
  fishbowl: ['...kkkkkk...', '..kLLLLLKk..', '.kkqqqqqqkk.', 'kqzpppppppok', 'kqpfpgggppok', 'kppffggkgpok', 'kppfpfffpljk', 'kpppppppplok', '.kDDCCDCCBk.', '..kkkkkkkk..'],
  cat: ['.k.....k....', 'kgk...kfk...', 'kgfkkkffk...', 'kgfefefek...', 'kgkfffkek...', 'kgfzGzfek.k.', '.kkzzfkk.kfk', '.kgzzffekkfk', 'kggzzfffekfk', 'kgfzzffffeek', 'kffzzfffeek.', '.kkkkkkkkk..'],
  rocket: ['....k....', '...kck...', '..kcbbk..', '..kzyxk..', '.kzzyxwk.', '.kzqoxwk.', '.kzpoxwk.', '.kzzyxwk.', 'kkzzyxwkk', 'kckyyxkbk', 'kckkkkkbk', 'kk.kgk.kk', '...kfk...'],
  headset: ['...kkkkk...', '..kyxxwvk..', '.kxkkkkkvk.', '.kxk...kvk.', 'kkkk...kkkk', 'kdcbk.kcbbk', 'kccbk.kcbbk', 'kcbbk.kcbak', 'kkkk...kkkk'],
  console: ['.kkkkkkkk.', 'kyxxxxxxwk', 'kxkkkkkkwk', 'kxkmmllkwk', 'kxkmlljkwk', 'kxkkkkkkwk', 'kxxxxxxxwk', 'kxxkxxxcwk', 'kxkkkxcxwk', 'kxxkxxxxwk', 'kwwwwwwwvk', '.kkkkkkkk.'],
  cube: ['..kkkkkkkkkk', '.kzzkzzkzzkk', 'kkkkkkkkkkgk', 'kcckmmkqqkgk', 'kbbkllkppkkk', 'kkkkkkkkkkgk', 'kggkcckmmkgk', 'kffkbbkllkkk', 'kkkkkkkkkkgk', 'kqqkggkcckgk', 'kppkffkbbkk.', 'kkkkkkkkkk..'],
  alarm: ['.kkk...kkk.', 'kghfk.kghfk', 'kgfkkkkkffk', '.kkdcccbkk.', '.kczzzzzbk.', 'kczzzkzzxbk', 'kczzzkzzxbk', 'kczzzkkkxbk', 'kbzzzzzxxak', '.kbxxxxxak.', '..kkkkkkk..', '.kk.....kk.'],
  calendar: ['..k.kk.k..', 'kkykkkkykk', 'kdccccccbk', 'kccccccbbk', 'kzzzzzzzyk', 'kzwzwzwzyk', 'kzzzzzzzyk', 'kzwzczwzyk', 'kyyyyyyyxk', 'kkkkkkkkkk'],
  pencils: ['.k.....k.', 'kgkk..kck', 'kgkqk.kck', 'kfkpk.kbk', 'kfkpkkkbk', 'kfkokkkbk', 'kkkkkkkkk', 'kyxxxxwvk', 'kxxxxxwvk', 'kppppppok', 'kxxxxxwvk', '.kkkkkkk.'],
  candle: ['....k....', '...kfk...', '..kfgfk..', '..kghgk..', '...khk...', '.kkkkkkk.', '.kzzyyxk.', '.kzyyyxk.', '.kzyyyxk.', 'kkkkkkkkk', 'kgfffffek', '.kkkkkkk.'],
  lava: ['..kkk..', '.kxwvk.', '.kkkkk.', '.ktGtk.', 'ktGFtsk', 'ktGttsk', 'kGFFtsk', 'kFGGFsk', '.kkkkk.', '.kxwvk.', 'kxxwvvk', 'kkkkkkk'],
  snowglobe: ['...kkkk...', '.kkLLLLkk.', '.kLzLLLKk.', 'kLLLmLzLKk', 'kLzLmlLLKk', 'kLLmlljLKk', 'kLmlljjzKk', '.kzzzzzyk.', '.kkkkkkkk.', 'kDCCCCCBAk', 'kkkkkkkkkk'],
  ball: ['...kkkkk...', '..kggAffk..', '.kAggAffAk.', 'kggAgAfAffk', 'kggAgAfAffk', 'kAAAAAAAAAk', 'kgfAfAfAffk', 'kffAfAfAfek', '.kAffAfeAk.', '..kffAeek..', '...kkkkk...'],
  radio: ['..........k.', '.........k..', '.kkkkkkkkkk.', 'kDCCCCCCCCBk', 'kCkkkCzzzzBk', 'kCkxkCzzczBk', 'kCkkkCyyyyBk', 'kCCCCCCCCCBk', 'kBBBBBgBgBAk', '.kkkkkkkkkk.'],
  camera: ['...kkkkk....', '.kkkyxxkkkk.', 'kyxxxxxxxcwk', 'kkkkkkkkkkkk', 'kvvkqpokvvvk', 'kvkqzponkvvk', 'kvkppponkvvk', 'kvvkonnkvvvk', '.kkkkkkkkkk.'],
  thermos: ['..kkkk...', '.kyxwvk..', '.kkkkkk..', 'kmlljjkkk', 'kmlljjk.k', 'kyxxwvk.k', 'kmlljjk.k', 'kmlljjkkk', 'kmlljik..', 'kljjjik..', 'kyxxwvk..', '.kkkkkk..'],
  notes: ['..kkkkkkkkk', '.kkGGGGGGFk', 'kkkkkkkkkFk', 'khhhhhhgkFk', 'khAAAAhgkFk', 'khhhhhggkFk', 'khAAAgggkEk', 'khhgggggkEk', 'khgggkkkkkk', 'kggggkgk...', 'kkkkkkk....'],
  donut: ['...kkkkk...', '.kkHGGGGkk.', 'kHGGzGGqGFk', 'kGGkkkkkGFk', 'kGhkAAAkGFk', 'kCGGkkkGzFk', 'kCCGGFGFCBk', '.kCCCCCCBk.', '..kkkkkkk..'],
  cupcake: ['....k....', '...kck...', '..kkbkk..', '..kHGGk..', '.kHGGGFk.', 'kHGzGGGFk', 'kHGGGqGFk', 'kGGGGGFFk', 'kkkkkkkkk', '.kDBDBAk.', '.kDBDBAk.', '..kkkkk..'],
  tulips: ['...k.k...', '..kgkgk..', '.kkggfkk.', 'kckgffkGk', 'kcckfkGGk', 'kcbkjkGFk', '.kjkjkjk.', '.kkkkkkk.', '.kqppook.', '.kqpponk.', '.kqpponk.', '..kkkkk..'],
  bonsai: ['...kkkkk....', '..kmmlljkk..', '.kmlljjkljk.', '.kljjikmljik', '..kkkkkkkkk.', '...kCBk.....', '....kCBk....', '...kkCBkkk..', '.kkkkkkkkkk.', '.kpoooooonk.', '..kkkkkkkk..'],
  hourglass: ['kkkkkkkk', 'kDCCCCBk', 'kkkkkkkk', '.kLLLKk.', '.kghgfk.', '..kgfk..', '...kk...', '..kgLk..', '.kLgLKk.', '.khggfk.', 'kkkkkkkk', 'kDCCCCBk', 'kkkkkkkk'],
  speaker: ['.kkkkkkk.', 'kyxxxxxwk', 'kxxkkkxvk', 'kxxkukxvk', 'kxxkkkxvk', 'kxxxxxxvk', 'kxkkkkkvk', 'kxkuttkvk', 'kxkttskvk', 'kxktsrkvk', 'kxkkkkkvk', '.kkkkkkk.'],
};

// Alfombrillas. [centro, borde] para las lisas. Las demás: edge (borde) y at(x, y, w, h), el color de cada píxel de adentro.
// Miden unos 24x8 y la computadora tapa el medio: el dibujo se tiene que reconocer por los costados.
const at = (rows) => (x, y) => rows[y % rows.length][x % rows[0].length];
const wheel = ['#ff4d5e', '#ff9447', '#ffd23f', '#4fd66b', '#41c7f6', '#5b7cf0', '#b45cf0', '#ff6fc0'];
const pick = (rows, colors) => { const get = at(rows); return (x, y) => colors[get(x, y)]; };
const MATS = {
  blue: ['#2f6db5', '#4c8fda'],
  green: ['#2f7d4a', '#4fa86a'],
  pink: ['#d65a94', '#ff9cc7'],
  galaxy: ['#2b1b52', '#7a4fd0'],
  gold: ['#b5831b', '#ffd76b'],
  gamer: { // negra con luces de colores en el borde
    edge: (x, y, w, h) => wheel[Math.floor(((x + (y ? h : 0)) / (w + h)) * wheel.length) % wheel.length],
    at: (x, y) => ((x + y) % 4 === 0 ? '#2a2d3d' : '#1e2030'),
  },
  leather: { // cuero con costura
    edge: () => '#a8683c',
    at: (x, y, w, h) => ((y === 0 || y === h - 1) && x % 3 !== 2 ? '#e3b27c' : (x === 0 || x === w - 1) && y % 3 !== 2 ? '#e3b27c' : y > h / 2 ? '#7a4628' : '#8a5230'),
  },
  bamboo: { edge: () => '#8a6a34', at: pick(['aabaacaabaac', 'aabaacaabaac', 'aabaacdabaac', 'aabaacaabaac', 'dabaacaabaac', 'aabaacaabaac'], { a: '#dcbc78', b: '#eed79c', c: '#b08f4e', d: '#b08f4e' }) },
  sailor: { edge: () => '#274b8a', at: (x) => (x % 4 < 2 ? '#f4f4f4' : '#3767b0') },
  dots: { edge: () => '#ffb3a7', at: pick(['aa....', 'aa....', '......', '...aa.', '...aa.', '......'], { a: '#fff3e6', '.': '#e8604f' }) },
  checker: { edge: () => '#5b6172', at: (x, y) => ((Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? '#f0f0ea' : '#23263a') },
  argentina: {
    edge: (x, y, w, h) => (y > h * 0.3 && y < h * 0.65 ? '#d9e2ec' : '#8fd0f5'),
    at: (x, y, w, h) => {
      const t = (y + 0.5) / h, cx = w - 5; // el sol va a un costado, para que no lo tape la computadora
      if (t < 0.34 || t > 0.67) return '#6cb8ea';
      return x >= cx && x <= cx + 1 ? '#f6b73c' : '#ffffff';
    },
  },
  aguayo: { edge: () => '#5a1f3d', at: (x, y) => (y === 3 || y === 4 ? ((x + y) % 3 === 0 ? '#ffd23f' : '#2a2140') : ['#e0483e', '#ff9447', '#ffd23f', null, null, '#4fae4a', '#41a6f6', '#d65a94', '#e0483e'][y]) },
  sakura: { edge: () => '#f0a3bd', at: pick(['..p.........', '.pyp....q...', '..p.........', '........p...', '....q..pyp..', '........p...', '.q..........', '.....q......'], { '.': '#fbe3ea', p: '#ee7fa6', q: '#f5b3c8', y: '#ffd76b' }) },
  waves: { edge: () => '#1f4f80', at: pick(['..ww....', 'wwllww..', 'llmmllww', 'mmmmmmll', 'mmwwmmmm', 'wwddwwmm', 'ddddddww', 'dddddddd'], { '.': '#8fdcf0', w: '#f2fbff', l: '#5cbbe6', m: '#3a92d0', d: '#2b6fae' }) },
  retro: { // atardecer sobre una grilla de neón
    edge: () => '#ff5fb0',
    at: (x, y, w, h) => {
      const hy = Math.round(h / 2);
      if (y >= hy) return y === hy || (x + (y - hy) * (x < w / 2 ? 1 : -1) + 40) % 4 === 0 ? '#37e0f0' : '#2a1458';
      const sun = Math.hypot(x - 2.5, y - hy + 0.5) < 3.2;
      return sun ? (y === hy - 1 ? '#ff7a5c' : '#ffd23f') : ['#3a1c70', '#5d2690', '#93349c', '#c94a96'][Math.max(0, y + 4 - hy)];
    },
  },
  camo: { edge: () => '#36492c', at: pick(['aaabbbbaaccc', 'aabbbbbaaacc', 'ccabbbaddaaa', 'cccaaaddddaa', 'caaadddddbba', 'aaaaaddabbbb', 'abbaaaaccbba', 'bbbbaaccccaa'], { a: '#5f7a40', b: '#3f5a30', c: '#9a9558', d: '#2c3a26' }) },
  watermelon: { // la cáscara en el borde y las semillas adentro
    edge: () => '#2c8a4a',
    at: (x, y, w, h) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? '#d8f2b0' : (y === 2 && x % 6 === 2) || (y === 5 && x % 6 === 5) ? '#3a1420' : y > h / 2 ? '#e84a5c' : '#f5606e'),
  },
  circuit: { edge: () => '#0f5a48', at: pick(['..l.....y...', '..l.....l...', '..lll...l...', '....l...llll', '....y.......', 'lll.....lly.', '..l....l....', '..y....l....'], { '.': '#127058', l: '#58d6a0', y: '#ffd23f' }) },
  rainbow: { edge: () => '#f4f4f4', at: (x, y, w, h) => ['#ef4f5f', '#ff9447', '#ffd23f', '#4fc765', '#41a6f6', '#8d62e0'][Math.min(5, Math.floor((y / h) * 6))] },
};

/** Dibuja el objeto apoyado en by y centrado en cx. */
export function drawDeskItem(c, id, cx, by) {
  if (id === 'plant') { drawPlant(c, 'pilea', cx, by - 1, false); return; }
  const art = ART[id];
  if (!art) return;
  const x0 = Math.round(cx - art[0].length / 2), y0 = by - art.length;
  art.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!P[ch]) return;
    c.fillStyle = P[ch];
    c.fillRect(x0 + x, y0 + y, 1, 1);
  }));
}

export function drawDeskMat(c, id, x, y, w, h) {
  const m = MATS[id];
  if (!m) return;
  c.fillStyle = '#141a26'; c.fillRect(x, y, w, h);
  if (m.edge) { // con dibujo
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const edge = i === 1 || j === 1 || i === w - 2 || j === h - 2;
      c.fillStyle = edge ? m.edge(i - 1, j - 1, w - 2, h - 2) : m.at(i - 2, j - 2, w - 4, h - 4);
      c.fillRect(x + i, y + j, 1, 1);
    }
    return;
  }
  c.fillStyle = m[1]; c.fillRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = m[0]; c.fillRect(x + 2, y + 2, w - 4, h - 4);
  if (id === 'galaxy') {
    c.fillStyle = '#fff';
    for (const [sx, sy] of [[3, 3], [w - 5, 3], [w - 4, h - 4], [5, h - 4]]) c.fillRect(x + sx, y + sy, 1, 1);
  }
}
