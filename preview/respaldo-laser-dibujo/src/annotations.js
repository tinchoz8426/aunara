// Pizarra sobre la pantalla compartida: láser, dibujos, flechas, texto...
//
// Las coordenadas van de 0 a 1 respecto de la imagen, así coinciden en cualquier tamaño de ventana.
// Los mensajes viajan por el canal de datos WebRTC de src/screenshare.js: cada espectador le manda a
// quien comparte, y quien comparte los reenvía al resto (con el autor puesto por él, no por el mensaje).
//
//   { t: 'add', s: { id, tool, color, pts, text? } }   trazo nuevo
//   { t: 'pts', id, pts }                              más puntos (lápiz / resaltador)
//   { t: 'end', id, p }                                otra punta (flecha / formas)
//   { t: 'del', ids }                                  borrar (cada uno lo suyo; quien comparte, todo)
//   { t: 'laser', p: [x, y] | null, color }            puntero (no queda dibujado)

export const COLORS = ['#ff3b3b', '#ffd23f', '#3ddc84', '#38b6ff', '#ff6bd6', '#ffffff', '#111111'];
export const LASER_MS = 700; // lo que tarda en desaparecer la estela
export const TEXT_MAX = 120;
const FREE = new Set(['pen', 'marker']);
const SHAPES = new Set(['arrow', 'rect', 'ellipse']);
const MAX_STROKES = 500;
const MAX_POINTS = 5000;
const CHUNK = 400; // puntos por mensaje

const okPoint = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n) && n >= -0.01 && n <= 1.01);
const okPoints = (l) => Array.isArray(l) && l.length > 0 && l.length <= CHUNK && l.every(okPoint);
const okId = (id) => typeof id === 'string' && id.length > 0 && id.length <= 24;

export class Board {
  constructor({ me, owner, send }) {
    this.me = me;
    this.owner = owner; // quien comparte: puede borrar lo de todos
    this.send = send; // (msg) => void
    this.strokes = new Map(); // id -> { id, by, tool, color, pts, text }
    this.lasers = new Map(); // autor -> { color, on, trail: [[x, y, t]] }
    this.version = 0; // cambia cuando hay que redibujar
  }

  get isOwner() { return this.me === this.owner; }
  canErase(stroke, by = this.me) { return by === this.owner || stroke.by === by; }

  /** Acción propia: se ve al instante y se manda. */
  act(msg) {
    if (this.apply(this.me, msg)) this.send(msg);
  }

  /** Aplica un mensaje de `by`. Devuelve false si no es válido o no tiene permiso. */
  apply(by, m) {
    if (!m || typeof m !== 'object' || typeof by !== 'string') return false;
    const s = okId(m.id) ? this.strokes.get(m.id) : null;
    if (m.t === 'add') {
      const n = m.s;
      if (!n || !okId(n.id) || this.strokes.has(n.id) || this.strokes.size >= MAX_STROKES) return false;
      if (!COLORS.includes(n.color) || !okPoints(n.pts)) return false;
      const isText = n.tool === 'text';
      if (isText ? typeof n.text !== 'string' || !n.text.trim() || n.text.length > TEXT_MAX
        : !FREE.has(n.tool) && !(SHAPES.has(n.tool) && n.pts.length === 2)) return false;
      this.strokes.set(n.id, { id: n.id, by, tool: n.tool, color: n.color, pts: [...n.pts], ...(isText && { text: n.text }) });
    } else if (m.t === 'pts') {
      if (!s || s.by !== by || !FREE.has(s.tool) || !okPoints(m.pts) || s.pts.length + m.pts.length > MAX_POINTS) return false;
      s.pts.push(...m.pts);
    } else if (m.t === 'end') {
      if (!s || s.by !== by || !SHAPES.has(s.tool) || !okPoint(m.p)) return false;
      s.pts[1] = m.p;
    } else if (m.t === 'del') {
      if (!Array.isArray(m.ids)) return false;
      for (const id of m.ids) {
        const d = this.strokes.get(id);
        if (d && this.canErase(d, by)) this.strokes.delete(id);
      }
    } else if (m.t === 'laser') {
      if (m.p === null) {
        const l = this.lasers.get(by);
        if (l) l.on = false;
      } else {
        if (!okPoint(m.p) || !COLORS.includes(m.color)) return false;
        const l = this.lasers.get(by) ?? { trail: [] };
        if (!l.on) l.trail = [];
        l.on = true;
        l.color = m.color;
        l.trail.push([...m.p, performance.now()]);
        if (l.trail.length > 120) l.trail.shift();
        this.lasers.set(by, l);
      }
    } else return false;
    this.version++;
    return true;
  }

  undo() {
    const last = [...this.strokes.values()].filter((s) => s.by === this.me).pop();
    if (last) this.act({ t: 'del', ids: [last.id] });
  }

  clear() {
    const ids = [...this.strokes.values()].filter((s) => this.canErase(s)).map((s) => s.id);
    if (ids.length) this.act({ t: 'del', ids });
  }

  /** Todo lo dibujado, como mensajes { by, m }, para quien recién entra. */
  snapshot() {
    const out = [];
    for (const { by, ...s } of this.strokes.values()) {
      out.push({ by, m: { t: 'add', s: { ...s, pts: s.pts.slice(0, CHUNK) } } });
      for (let i = CHUNK; i < s.pts.length; i += CHUNK) out.push({ by, m: { t: 'pts', id: s.id, pts: s.pts.slice(i, i + CHUNK) } });
    }
    return out;
  }
}

// ---------- Dibujo (w, h = tamaño de la imagen en pantalla) ----------
const textSize = (w) => Math.max(9, w * 0.026);

export function drawBoard(c, board, w, h, now, nameOf) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const s of board.strokes.values()) {
    const P = s.pts.map(([x, y]) => [x * w, y * h]);
    const lw = Math.max(1.5, w * (s.tool === 'marker' ? 0.02 : 0.004));
    c.globalAlpha = s.tool === 'marker' ? 0.4 : 1;
    c.strokeStyle = s.color;
    c.fillStyle = s.color;
    c.lineWidth = lw;
    c.beginPath();
    if (FREE.has(s.tool)) {
      c.moveTo(...P[0]);
      if (P.length === 1) c.lineTo(P[0][0] + 0.1, P[0][1]);
      for (let i = 1; i < P.length; i++) c.lineTo(...P[i]);
      c.stroke();
    } else if (s.tool === 'text') {
      c.font = `bold ${textSize(w)}px system-ui, sans-serif`;
      c.textBaseline = 'top';
      c.strokeStyle = s.color === '#111111' ? '#fff' : '#000';
      c.lineWidth = textSize(w) * 0.2;
      c.strokeText(s.text, ...P[0]);
      c.fillText(s.text, ...P[0]);
    } else {
      const [[ax, ay], [bx, by]] = P;
      if (s.tool === 'rect') c.rect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
      else if (s.tool === 'ellipse') c.ellipse((ax + bx) / 2, (ay + by) / 2, Math.abs(bx - ax) / 2, Math.abs(by - ay) / 2, 0, 0, Math.PI * 2);
      else {
        const a = Math.atan2(by - ay, bx - ax);
        const head = Math.min(lw * 5, Math.hypot(bx - ax, by - ay));
        c.moveTo(ax, ay); c.lineTo(bx, by);
        for (const d of [-0.5, 0.5]) { c.moveTo(bx, by); c.lineTo(bx - head * Math.cos(a + d), by - head * Math.sin(a + d)); }
      }
      c.stroke();
    }
  }
  c.globalAlpha = 1;

  for (const [id, l] of board.lasers) {
    l.trail = l.trail.filter((p, i) => now - p[2] < LASER_MS || (l.on && i === l.trail.length - 1));
    if (!l.trail.length) { board.lasers.delete(id); continue; }
    const r = Math.max(3, w * 0.006);
    c.strokeStyle = l.color;
    for (let i = 1; i < l.trail.length; i++) {
      const [x0, y0] = l.trail[i - 1];
      const [x1, y1, t] = l.trail[i];
      const k = Math.max(0, 1 - (now - t) / LASER_MS);
      c.globalAlpha = k * 0.8;
      c.lineWidth = Math.max(0.5, r * 1.4 * k);
      c.beginPath(); c.moveTo(x0 * w, y0 * h); c.lineTo(x1 * w, y1 * h); c.stroke();
    }
    c.globalAlpha = 1;
    if (!l.on) continue;
    const [x, y] = l.trail[l.trail.length - 1];
    c.fillStyle = l.color;
    c.shadowColor = l.color;
    c.shadowBlur = r * 3;
    c.beginPath(); c.arc(x * w, y * h, r, 0, Math.PI * 2); c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(x * w, y * h, r * 0.4, 0, Math.PI * 2); c.fill();
    if (id !== board.me && w > 300) {
      const name = nameOf?.(id) ?? '';
      c.font = 'bold 12px system-ui, sans-serif';
      c.textBaseline = 'top';
      const tw = c.measureText(name).width;
      const lx = Math.max(0, Math.min(w - tw - 8, x * w + r + 6));
      const ly = Math.min(h - 18, y * h + r + 4);
      c.fillStyle = 'rgba(0,0,0,0.75)';
      c.fillRect(lx, ly, tw + 8, 18);
      c.fillStyle = '#fff';
      c.fillText(name, lx + 4, ly + 3);
    }
  }
}

/** Trazo que está debajo del punto (x, y) en píxeles y que puedo borrar, o null. */
export function strokeAt(board, x, y, w, h) {
  const seg = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy);
  };
  for (const s of [...board.strokes.values()].reverse()) {
    if (!board.canErase(s)) continue;
    let P = s.pts.map(([px, py]) => [px * w, py * h]);
    if (s.tool === 'text') {
      const size = textSize(w);
      const [tx, ty] = P[0];
      if (x >= tx - 6 && x <= tx + s.text.length * size * 0.58 + 6 && y >= ty - 6 && y <= ty + size + 6) return s;
      continue;
    }
    if (s.tool === 'rect') {
      const [[ax, ay], [bx, by]] = P;
      P = [[ax, ay], [bx, ay], [bx, by], [ax, by], [ax, ay]];
    } else if (s.tool === 'ellipse') {
      const [[ax, ay], [bx, by]] = P;
      P = Array.from({ length: 33 }, (_, i) => [
        (ax + bx) / 2 + (Math.cos((i * Math.PI) / 16) * (bx - ax)) / 2,
        (ay + by) / 2 + (Math.sin((i * Math.PI) / 16) * (by - ay)) / 2,
      ]);
    }
    const reach = 8 + (s.tool === 'marker' ? w * 0.01 : 0);
    if (P.some((p, i) => seg(P[Math.max(0, i - 1)], p) <= reach)) return s;
  }
  return null;
}
