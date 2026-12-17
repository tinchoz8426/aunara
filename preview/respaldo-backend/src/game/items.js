// Comida y bebida de la cafetería + lógica de los aparatos.
// Todo es "en vivo" (no se guarda en la base de datos): los demás lo ven por Realtime Presence.

export const ITEMS = {
  sandwich: { name: 'Sándwich', verb: 'Comiendo', use: 'Comer', ms: 9000 },
  salad: { name: 'Ensalada', verb: 'Comiendo', use: 'Comer', ms: 10000 },
  yogurt: { name: 'Yogur', verb: 'Comiendo', use: 'Comer', ms: 6000 },
  apple: { name: 'Manzana', verb: 'Comiendo', use: 'Comer', ms: 5000 },
  tupper: { name: 'Tupper (frío)', verb: 'Comiendo', use: 'Comer', ms: 12000, heatsTo: 'tupper_hot' },
  tupper_hot: { name: 'Comida caliente', verb: 'Comiendo', use: 'Comer', ms: 12000, hot: true },
  pizza: { name: 'Pizza (fría)', verb: 'Comiendo', use: 'Comer', ms: 8000, heatsTo: 'pizza_hot' },
  pizza_hot: { name: 'Pizza caliente', verb: 'Comiendo', use: 'Comer', ms: 8000, hot: true },
  coffee: { name: 'Café', verb: 'Tomando café', use: 'Tomar', ms: 8000, hot: true },
  water: { name: 'Vaso de agua', verb: 'Tomando agua', use: 'Tomar', ms: 4000 },
  chips: { name: 'Papas fritas', verb: 'Comiendo', use: 'Comer', ms: 6000 },
  chocolate: { name: 'Chocolate', verb: 'Comiendo', use: 'Comer', ms: 5000 },
  choripan: { name: 'Choripán', verb: 'Comiendo un choripán', use: 'Comer', ms: 9000, hot: true },
  // Mate: se toma de a una cebada; después hay que volver a cebarlo en el rincón del mate
  mate: { name: 'Mate', verb: 'Tomando mate', use: 'Tomar', ms: 4500, hot: true, after: 'mate_empty' },
  mate_empty: { name: 'Mate', hint: 'Mate vacío: cebalo en la pava', noConsume: true },
  mate_washed: { name: 'Mate lavado', hint: 'Mate lavado: tirá la yerba en un tacho', noConsume: true },
};

export const MATE_CEBADAS = 8; // después de esto, el mate se "lava"

const FRIDGE_FOODS = ['sandwich', 'salad', 'yogurt', 'apple', 'tupper', 'pizza'];
const VENDING_FOODS = ['chips', 'chocolate'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Aparatos: texto del aviso "[E] ...", texto mientras se usa y duración
export const APPLIANCES = {
  fridge: { label: 'Sacar comida', busy: 'Buscando en la heladera', ms: 1500 },
  microwave: { label: 'Usar microondas', busy: 'Calentando', ms: 4000 },
  coffee: { label: 'Preparar café', busy: 'Preparando café', ms: 3000 },
  water: { label: 'Servir agua', busy: 'Sirviendo agua', ms: 1500 },
  vending: { label: 'Comprar snack', busy: 'Comprando un snack', ms: 2000 },
  trash: { label: 'Tirar a la basura', busy: 'Tirando a la basura', ms: 800 },
  mate: { label: 'Preparar mate', busy: 'Preparando el mate', ms: 4000 },
  board: { label: 'Ver la cartelera' }, // la abre Office.jsx
  radio: { label: 'Cambiar de estación' }, // la abre Office.jsx
  grill: { label: 'Hacer un choripán', busy: 'Haciendo un asado', ms: 5000 },
};

/** Texto del aviso "[E] ..." para un aparato según lo que se tiene en la mano (null = sin aviso). */
export function applianceLabel(type, item) {
  if (type === 'trash') return item ? `Tirar ${ITEMS[item]?.name.toLowerCase() || 'a la basura'}` : null;
  if (type === 'mate') {
    if (item === 'mate_empty') return 'Cebar mate';
    if (item === 'mate') return 'Tomar mate';
    if (item === 'mate_washed') return null;
  }
  return APPLIANCES[type]?.label || null;
}

/**
 * Qué pasa al usar un aparato teniendo `item` en la mano.
 * Devuelve { result } (ítem que queda en la mano; null = manos vacías), opcionalmente con
 * { busy, ms } para cambiar el texto/duración, o { msg } si no se puede.
 */
export function useAppliance(type, item) {
  switch (type) {
    case 'fridge':
      return item ? { msg: 'Ya tenés algo en la mano' } : { result: pick(FRIDGE_FOODS) };
    case 'microwave':
      if (!item) return { msg: 'Primero sacá comida de la heladera' };
      if (!ITEMS[item]?.heatsTo) return { msg: ITEMS[item]?.hot ? 'Ya está caliente' : 'Eso no se calienta' };
      return { result: ITEMS[item].heatsTo };
    case 'coffee':
      return item ? { msg: 'Tenés las manos ocupadas' } : { result: 'coffee' };
    case 'water':
      return item ? { msg: 'Tenés las manos ocupadas' } : { result: 'water' };
    case 'vending':
      return item ? { msg: 'Tenés las manos ocupadas' } : { result: pick(VENDING_FOODS) };
    case 'grill':
      return item ? { msg: 'Tenés las manos ocupadas' } : { result: 'choripan' };
    case 'trash':
      if (!item) return { msg: 'No tenés nada para tirar' };
      return { result: null, busy: item.startsWith('mate') ? 'Tirando la yerba' : undefined };
    case 'mate':
      if (!item) return { result: 'mate', newMate: true };
      if (item === 'mate_empty') return { result: 'mate', busy: 'Cebando', ms: 1500 };
      if (item === 'mate') return { consume: true };
      if (item === 'mate_washed') return { msg: 'Está lavado: tirá la yerba en un tacho' };
      return { msg: 'Tenés las manos ocupadas' };
    default:
      return { msg: '' };
  }
}

// ---------- Dibujo (pixel art, ~6x6) ----------
const O = '#141a26';
const P = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

const ICONS = {
  sandwich: (c, x, y) => { P(c, x - 1, y, 8, 6, O); P(c, x, y + 1, 6, 1, '#e8c48a'); P(c, x, y + 2, 6, 1, '#7ed957'); P(c, x, y + 3, 6, 1, '#e63946'); P(c, x, y + 4, 6, 1, '#e8c48a'); },
  salad: (c, x, y) => { P(c, x - 1, y + 1, 8, 5, O); P(c, x, y + 2, 6, 3, '#ffffff'); P(c, x, y + 1, 6, 2, '#5cbf4a'); P(c, x + 2, y + 1, 1, 1, '#e63946'); },
  yogurt: (c, x, y) => { P(c, x, y, 6, 6, O); P(c, x + 1, y + 1, 4, 4, '#ffffff'); P(c, x + 1, y + 1, 4, 1, '#ff6fae'); },
  apple: (c, x, y) => { P(c, x, y + 1, 6, 5, O); P(c, x + 1, y + 2, 4, 3, '#e63946'); P(c, x + 2, y + 2, 1, 1, '#ff8a8a'); P(c, x + 3, y, 1, 2, '#2b7a2b'); },
  tupper: (c, x, y) => { P(c, x - 1, y + 1, 8, 5, O); P(c, x, y + 2, 6, 3, '#cfe8f0'); P(c, x + 1, y + 3, 4, 1, '#e08a3c'); },
  tupper_hot: (c, x, y) => { P(c, x - 1, y + 1, 8, 5, O); P(c, x, y + 2, 6, 3, '#cfe8f0'); P(c, x + 1, y + 3, 4, 1, '#f37a1f'); },
  pizza: (c, x, y) => { P(c, x, y, 6, 6, O); P(c, x + 1, y + 1, 4, 1, '#c98b3c'); P(c, x + 1, y + 2, 3, 1, '#f3d27a'); P(c, x + 1, y + 3, 2, 1, '#f3d27a'); P(c, x + 2, y + 2, 1, 1, '#e63946'); },
  coffee: (c, x, y) => { P(c, x, y + 1, 6, 5, O); P(c, x + 1, y + 2, 4, 3, '#ffffff'); P(c, x + 1, y + 2, 4, 1, '#6b3f22'); P(c, x + 5, y + 3, 2, 2, O); },
  water: (c, x, y) => { P(c, x, y, 6, 6, O); P(c, x + 1, y + 1, 4, 4, '#d6f1ff'); P(c, x + 1, y + 3, 4, 2, '#5bb8f0'); },
  chips: (c, x, y) => { P(c, x, y, 6, 7, O); P(c, x + 1, y + 1, 4, 5, '#f3b13b'); P(c, x + 1, y + 3, 4, 1, '#e63946'); },
  chocolate: (c, x, y) => { P(c, x - 1, y + 1, 8, 5, O); P(c, x, y + 2, 6, 3, '#6b3f22'); P(c, x, y + 2, 2, 3, '#c0392b'); },
};
ICONS.pizza_hot = ICONS.pizza;
ICONS.choripan = (c, x, y) => { P(c, x - 1, y + 1, 8, 5, O); P(c, x, y + 2, 6, 3, '#e8c48a'); P(c, x, y + 3, 6, 1, '#8e3b2f'); P(c, x + 2, y + 2, 1, 1, '#4caf3f'); };
// mate (calabaza marrón) con bombilla; la yerba cambia de color: cebado, vacío, lavado
const mateIcon = (yerba) => (c, x, y) => {
  P(c, x, y + 1, 6, 6, O); P(c, x + 1, y + 2, 4, 4, '#7a4a26'); P(c, x + 1, y + 5, 4, 1, '#5e3519');
  P(c, x + 1, y + 2, 4, 1, yerba); P(c, x + 4, y - 2, 1, 4, '#d9dde2'); P(c, x + 4, y - 2, 1, 1, '#e8c15a');
};
ICONS.mate = mateIcon('#6fa832');
ICONS.mate_empty = mateIcon('#3f6b1f');
ICONS.mate_washed = mateIcon('#b8c28a');

// Posición de la mano según la dirección (relativa a la esquina del tile)
const HAND = { down: [9, 4], up: [1, 3], right: [8, 5], left: [2, 5] };

/** Dibuja el ítem en la mano del personaje (en el buffer de resolución nativa). */
export function drawHeldItem(c, x, y, item, dir, now, seated) {
  const icon = ICONS[item];
  if (!icon) return;
  const [hx, hy] = HAND[dir] || HAND.down;
  const ix = x + hx, iy = y + hy + (seated ? (dir === 'up' ? -5 : 1) : 0);
  icon(c, ix, iy);
  if (ITEMS[item]?.hot) { // vapor
    const t = Math.floor(now / 250) % 3;
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fillRect(ix + 2 + (t === 1 ? 1 : 0), iy - 2 - t, 1, 1);
    c.fillRect(ix + 4 - (t === 2 ? 1 : 0), iy - 3 - ((t + 1) % 3), 1, 1);
  }
}
