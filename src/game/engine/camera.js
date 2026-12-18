// Cámara y zoom, y qué hay en cada punto de la pantalla
import { TILE, SPAWN, boardAtPixel, levelAt } from '../map.js';
import { drawX, drawY } from './common.js';

// Zoom relativo a la escala base (la oficina ocupa todo el alto de la pantalla)
const ZOOM_MAX = 4;
export const ZOOM_KEY = 'pixeloffice.zoom';

export const camera = {
  // Nivel donde está el jugador local (oficina o terraza), en pixeles del mundo
  _level() {
    const me = this.players.get(this.localId);
    const l = me ? levelAt(me.x, me.y) : levelAt(SPAWN.x, SPAWN.y);
    return { id: l.id, bg: l.bg, X: l.x0 * TILE, Y: l.y0 * TILE, W: (l.x1 - l.x0 + 1) * TILE, H: (l.y1 - l.y0 + 1) * TILE };
  },

  // Zoom 1 = la oficina ocupa todo el alto (o el ancho, si la pantalla es más ancha que el mapa).
  // Alejándose se puede llegar a ver la oficina entera; acercándose, hasta x4.
  _zoomLimits() {
    const { width: cw, height: ch } = this.canvas;
    const { W, H } = this._level();
    const cover = Math.max(cw / W, ch / H);
    const contain = Math.min(cw / W, ch / H);
    return { cover, min: Math.min(1, contain / cover), max: ZOOM_MAX };
  },

  setZoom(z, { instant = false } = {}) {
    const { min, max } = this._zoomLimits();
    this.zoomTarget = Math.max(min, Math.min(max, z));
    if (instant) this.zoom = this.zoomTarget;
    try { localStorage.setItem(ZOOM_KEY, String(this.zoomTarget)); } catch { /* modo privado */ }
    this.onZoomChange?.(this.zoomTarget);
  },

  zoomBy(factor, opts) { this.setZoom(this.zoomTarget * factor, opts); },

  _pinchDistance() {
    if (this.pointers.size < 2) return 0;
    const [[x1, y1], [x2, y2]] = [...this.pointers.values()];
    return Math.hypot(x2 - x1, y2 - y1);
  },

  // Cámara centrada en el jugador (sin salirse del mapa; si el mapa entra entero, se centra)
  _updateCamera(dt = 16) {
    const { width: cw, height: ch } = this.canvas;
    const { cover, min, max } = this._zoomLimits();
    this.zoomTarget = Math.max(min, Math.min(max, this.zoomTarget));
    this.zoom += (this.zoomTarget - this.zoom) * Math.min(1, dt / 90); // transición suave
    if (Math.abs(this.zoom - this.zoomTarget) < 0.002) this.zoom = this.zoomTarget;
    const scale = cover * this.zoom;
    const viewW = cw / scale, viewH = ch / scale;
    const level = this._level();
    const me = this.players.get(this.localId);
    const fx = me ? me.rx + TILE / 2 - level.X : level.W / 2;
    const fy = me ? me.ry + TILE / 2 - level.Y : level.H / 2;
    const axis = (f, view, world) => (view >= world ? (world - view) / 2 : Math.max(0, Math.min(world - view, f - view / 2)));
    // redondeado a pixeles de pantalla para que el mapa no "tiemble"
    const camX = Math.round((level.X + axis(fx, viewW, level.W)) * scale) / scale;
    const camY = Math.round((level.Y + axis(fy, viewH, level.H)) * scale) / scale;
    this.view = { scale, camX, camY, viewW, viewH, level };
  },

  // Punto de la pantalla → pixel del mundo (null antes del primer cuadro)
  _worldAt({ clientX, clientY }) {
    const { scale, camX, camY, level } = this.view;
    if (!level) return null;
    const r = this.canvas.getBoundingClientRect();
    return [((clientX - r.left) * this.dpr) / scale + camX, ((clientY - r.top) * this.dpr) / scale + camY];
  },

  _overBoard(e) {
    const at = this.area ? null : this._worldAt(e); // las visitas no tienen cartelera
    return Boolean(at) && boardAtPixel(...at);
  },

  /** Id del otro jugador que está dibujado en ese punto de la pantalla (o null). */
  _playerAt(clientX, clientY) {
    const { scale, camX, camY, level } = this.view;
    if (!level) return null;
    const r = this.canvas.getBoundingClientRect();
    const x = ((clientX - r.left) * this.dpr) / scale + camX;
    const y = ((clientY - r.top) * this.dpr) / scale + camY;
    let best = null;
    for (const p of this.players.values()) {
      if (p.id === this.localId || levelAt(p.x, p.y).id !== level.id) continue;
      const px = drawX(p), py = drawY(p);
      if (x < px - 1 || x > px + TILE + 1 || y < py - 9 || y > py + TILE + 2) continue;
      if (!best || p.ry > best.ry) best = p; // el que está más adelante
    }
    return best?.id ?? null;
  },
};
