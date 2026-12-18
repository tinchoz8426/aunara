// Dibujos sueltos: burbujas, cartelitos, manos de la recepcionista, puerta cerrada y destellos
import { TILE } from '../map.js';

// Burbuja de diálogo pixelada con varias líneas (y barra de progreso opcional).
// `sizer` fija el ancho de cada línea para que la burbuja no "baile" con los puntos animados.
// `longTail` alarga la colita cuando la burbuja está elevada.
export function drawBubble(ctx, lines, cx, bottom, fontPx, dpr, longTail = false, progress = null) {
  const size = Math.round(fontPx * 0.75);
  ctx.font = `${size}px "Press Start 2P", monospace`;
  const u = Math.max(2, Math.round(1.5 * dpr)); // "pixel" de la burbuja
  const padX = u * 4, padY = u * 3, gap = u * 2;
  const barH = progress != null ? u * 3 : 0;
  const dotW = Math.round(size * 1.4); // lugar para el cuadradito de disponibilidad
  const textW = Math.max(...lines.map((l) => ctx.measureText(l.sizer).width + (l.dot ? dotW : 0)));
  const w = Math.ceil(textW) + padX * 2;
  const h = lines.length * size + (lines.length - 1) * gap + padY * 2 + (barH ? barH + gap : 0);
  const tailLen = longTail ? Math.round(fontPx * 3.2) : u * 2;
  const x = Math.round(cx - w / 2);
  const y = Math.max(u * 2, Math.round(bottom - h - tailLen)); // nunca por encima del borde de la pantalla
  const tx = Math.round(cx - u);

  // colita (línea punteada si la burbuja está elevada)
  ctx.fillStyle = '#1b1b1b';
  if (longTail) {
    for (let ty = y + h; ty < y + h + tailLen; ty += u * 2) ctx.fillRect(tx, ty, u * 2, u);
  } else {
    ctx.fillRect(tx - u, y + h - u, u * 4, u);
    ctx.fillRect(tx, y + h, u * 2, u * 2);
  }

  // borde con esquinas recortadas + relleno
  ctx.fillStyle = '#1b1b1b';
  ctx.fillRect(x + u, y, w - 2 * u, h);
  ctx.fillRect(x, y + u, w, h - 2 * u);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + u * 2, y + u, w - 4 * u, h - 2 * u);
  ctx.fillRect(x + u, y + u * 2, w - 2 * u, h - 4 * u);
  if (!longTail) {
    ctx.fillRect(tx, y + h - u, u * 2, u);
    ctx.fillRect(tx + u / 2, y + h, u, u);
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => {
    const ly = y + padY + i * (size + gap) + u / 2;
    if (l.dot) {
      const d = Math.round(size * 0.85);
      ctx.fillStyle = '#1b1b1b';
      ctx.fillRect(x + padX, ly, d, d);
      ctx.fillStyle = l.dot;
      ctx.fillRect(x + padX + 1, ly + 1, d - 2, d - 2);
    }
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, x + padX + (l.dot ? dotW : 0), ly);
  });

  if (barH) {
    const by = y + padY + lines.length * (size + gap);
    const bw = w - padX * 2;
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(x + padX, by, bw, barH);
    ctx.fillStyle = '#d9dde2';
    ctx.fillRect(x + padX + u, by + u, bw - 2 * u, barH - 2 * u);
    ctx.fillStyle = '#38b764';
    ctx.fillRect(x + padX + u, by + u, Math.round((bw - 2 * u) * progress), barH - 2 * u);
  }
}

// Cartelito oscuro "[E] Sacar comida" debajo del jugador
export function drawPrompt(ctx, text, cx, top, fontPx, dpr) {
  const size = Math.round(fontPx * 0.7);
  ctx.font = `${size}px "Press Start 2P", monospace`;
  const u = Math.max(2, Math.round(1.5 * dpr));
  const w = Math.ceil(ctx.measureText(text).width) + u * 6;
  const h = size + u * 4;
  const x = Math.round(cx - w / 2), y = Math.round(top);
  ctx.fillStyle = '#ffcd75';
  ctx.fillRect(x + u, y, w - 2 * u, h);
  ctx.fillRect(x, y + u, w, h - 2 * u);
  ctx.fillStyle = '#1a1c2c';
  ctx.fillRect(x + u, y + u, w - 2 * u, h - 2 * u);
  ctx.fillStyle = '#ffcd75';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(text, x + u * 3, y + u * 2 + 1);
}

// Manos de la recepcionista: tipeando sobre el escritorio, o saludando con la mano
export function drawNpcHands(c, x, y, n, now) {
  const skin = n.look.skin_tone;
  const hand = (hx, hy) => {
    c.fillStyle = '#141a26';
    c.fillRect(x + hx - 1, y + hy - 1, 4, 4);
    c.fillStyle = skin;
    c.fillRect(x + hx, y + hy, 2, 2);
  };
  if (n.greet && now - n.greet.start < 2200) {
    // saluda: mano levantada que va y viene
    hand(4, 10);
    hand(Math.floor(now / 180) % 2 ? 13 : 12, 2);
    return;
  }
  const typing = now < n.typingUntil;
  const t = Math.floor(now / 110);
  const left = typing && t % 2 === 0 ? 10 : 11;
  const right = typing && t % 2 === 1 ? 10 : 11;
  hand(4, left);
  hand(10, right);
}

// Puerta cerrada: hoja más oscura, cerradura y una lucecita roja que titila
export function drawLockedDoor(c, tx, ty, now) {
  const X = tx * TILE, Y = ty * TILE;
  c.fillStyle = '#1b1a2b';
  c.fillRect(X + 2, Y + 2, 12, 11);
  c.fillStyle = '#945c40';
  c.fillRect(X + 3, Y + 3, 10, 9);
  c.fillStyle = '#6d4038';
  c.fillRect(X + 3, Y + 7, 10, 1);
  c.fillStyle = '#ffd166'; // cerradura
  c.fillRect(X + 10, Y + 6, 2, 3);
  c.fillStyle = '#1b1a2b';
  c.fillRect(X + 10, Y + 7, 1, 1);
  c.fillStyle = Math.floor(now / 600) % 2 ? '#ff4d4d' : '#a83232'; // luz de ocupado
  c.fillRect(X + 4, Y + 4, 2, 2);
}

// Destellos al aparecer con el atajo "Ir a..."
export function drawPoof(c, x, y, t) {
  const r = 4 + t * 9;
  c.fillStyle = `rgba(255, 241, 168, ${1 - t})`;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    c.fillRect(Math.round(x + 8 + Math.cos(a) * r), Math.round(y + 6 + Math.sin(a) * r * 0.8), 2, 2);
  }
}
