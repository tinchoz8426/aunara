// Lo que comparten las partes del motor
import { COLS, ROWS, TILE } from '../map.js';

export const STEP_MS = 160; // tiempo para cruzar un tile
export const REACTION_MS = 2600; // cuánto dura una reacción flotando
export const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const WORLD_W = COLS * TILE;
export const WORLD_H = ROWS * TILE;

// Texto de la burbuja según el tipo de asiento
export const SEAT_STATUS = {
  work: { text: 'Trabajando', icon: '💻' },
  meeting: { text: 'En reunión', icon: '💬' },
  rest: { text: 'Descansando', icon: '🛋️' },
  cafe: { text: 'En la cafetería', icon: '☕' },
  terrace: { text: 'En la terraza', icon: '🌤️' },
  games: { text: 'Jugando', icon: '🎲' },
  sun: { text: 'Tomando sol', icon: '☀️' },
};

// Dónde se dibuja: la posición en el mapa más el corrimiento del asiento
export const drawX = (p) => p.rx + (p.ox ?? 0);
export const drawY = (p) => p.ry + (p.oy ?? 0);

// Sentado detrás de un escritorio o mesa: va por delante del mueble, para que se vea lo que tiene en la mano
// (las piernas ya las recorta drawCharacter)
export const sitsBehindTable = (seat) => seat?.dir === 'down' && (seat.kind === 'work' || seat.kind === 'meeting');
