// Las mascotas: cuáles hay, tocarlas y acariciarlas. Su rutina y su dibujo están en ../pet.js
import { TILE } from '../map.js';
import { Pet, PETS } from '../pet.js';
import { DELTA } from './common.js';

export const pets = {
  /** Qué mascotas hay: { cat, dog }. Las puede desactivar un admin (src/settings.js). */
  setPets(on) {
    this.pets = Object.keys(PETS).filter((kind) => on[kind]).map((kind) => this.pets.find((p) => p.kind === kind) ?? new Pet(kind));
  },

  _overPet(e) {
    const at = this.area ? null : this._worldAt(e); // las visitas las ven, pero no las tocan
    if (!at) return null;
    return this.pets.filter((p) => p.level === this.view.level.id && p.hit(...at)).sort((a, b) => b.state.ry - a.state.ry)[0] ?? null;
  },

  /** La mascota que me queda al lado (si están las dos, la que estoy mirando). */
  _petNear(me) {
    if (this.area) return null;
    const [dx, dy] = DELTA[me.dir] || DELTA.down;
    const away = ({ state: s }) => Math.abs(me.x + dx - s.x) + Math.abs(me.y + dy - s.y);
    return this.pets.filter((p) => p.near(me)).sort((a, b) => away(a) - away(b))[0] ?? null;
  },

  _stroke(pet) {
    const me = this.players.get(this.localId);
    if (!me || me.action || this.area) return;
    const now = performance.now();
    if (!pet.near(me)) { this._say(me, `Acercate para acariciar a ${pet.name}`, now); return; }
    if (me.rx !== me.x * TILE || me.ry !== me.y * TILE) return;
    const dx = pet.state.x - me.x, dy = pet.state.y - me.y;
    const dir = dx ? (dx > 0 ? 'right' : 'left') : dy ? (dy > 0 ? 'down' : 'up') : me.dir;
    if (dir !== me.dir && !me.seat) { me.dir = dir; this.onLocalMove?.({ x: me.x, y: me.y, dir }); }
    const t = pet.time;
    pet.stroke(now, t);
    this._startAction(me, { text: `Acariciando a ${pet.name}`, ms: 2600, result: me.item, free: true }, now);
    this.onSound?.(PETS[pet.kind].sound);
    this.onPet?.({ kind: pet.kind, t });
  },

  /** Otra persona acarició a una mascota (llega por broadcast). */
  applyPet(id, kind, t) {
    if (id !== this.localId && this.players.has(id)) this.pets.find((p) => p.kind === kind)?.stroke(performance.now(), Number(t));
  },
};
