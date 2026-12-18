// Escritorios con dueño: decoración, notitas, cumpleaños y sillas reservadas
import { DESKS, SECTORS, deskAtPixel, isWalkable, levelAt } from '../map.js';
import { renderMap } from '../tiles.js';
import { DELTA } from './common.js';

export const desks = {
  // De quién es el escritorio señalado (se muestra 2,5 s)
  _pointDesk(e) {
    const at = this._worldAt(e);
    if (!at || !this.desks) return;
    const desk = deskAtPixel(...at);
    this.hoverDesk = desk && this.desks.has(desk.id) ? { desk, until: performance.now() + 2500 } : null;
    return this.hoverDesk && this.desks.get(desk.id);
  },

  /** Escritorios con dueño: Map id -> { owner, left, right, mat, mine }. */
  setDesks(desks) {
    this.desks = desks;
    this._dressDesks();
    this.reserved = new Map(); // silla "x,y" de otra persona -> su id: ahí no me puedo sentar
    for (const d of DESKS) {
      const owner = desks.get(d.id)?.owner;
      if (owner && owner !== this.localId) this.reserved.set(`${d.seat.x},${d.seat.y}`, owner);
    }
    this._leaveReserved();
  },

  /** Notitas pegadas en los escritorios: Map id de la persona -> cuántas. */
  setDeskNotes(marks) {
    this.noteMarks = marks ?? new Map();
    this._placeNotes();
  },

  _placeNotes() {
    this.noteDesks = !this.desks ? [] : DESKS.flatMap((desk) => {
      const owner = this.desks.get(desk.id)?.owner, count = owner && this.noteMarks.get(owner);
      return count ? [{ desk, owner, count }] : [];
    });
  },

  // Escritorio con dueño al lado (a un paso de su silla): para dejarle una notita, o leer las mías
  _noteDesk(me) {
    if (this.area || !this.desks || !me || levelAt(me.x, me.y).id !== 'office') return null;
    let best = null;
    for (const desk of DESKS) {
      const d = this.desks.get(desk.id);
      if (!d?.owner) continue;
      const far = Math.max(Math.abs(desk.seat.x - me.x), Math.abs(desk.seat.y - me.y));
      if (far > 1 || (best && best.far <= far)) continue;
      best = { far, owner: d.owner, mine: d.owner === this.localId };
    }
    if (!best) return null;
    if (best.mine) return this.noteMarks.get(this.localId) ? best : null;
    const p = this.players.get(best.owner); // si está sentado ahí, se le habla
    const there = p && this.online.has(p.id) && Math.max(Math.abs(p.x - me.x), Math.abs(p.y - me.y)) <= 2;
    return p && !there ? best : null;
  },

  /** Quiénes cumplen años hoy (ids): globos y torta en su escritorio. */
  setBirthdays(ids) {
    this.birthdays = new Set(ids);
    this._dressDesks();
  },

  // Vuelve a dibujar el mapa con la decoración de cada escritorio. La torta ocupa por hoy el lugar del objeto derecho
  _dressDesks() {
    const desks = this.desks && new Map([...this.desks].map(([id, d]) => [id, this.birthdays.has(d.owner) ? { ...d, right: 'none' } : d]));
    this.parties = desks ? DESKS.filter((d) => this.birthdays.has(desks.get(d.id)?.owner)) : [];
    this.lighting?.setDesks(desks);
    this.mapCanvas = renderMap(desks, this.theme);
    this._placeNotes();
  },

  /** Dueño de la silla (x, y) si es de otra persona, o null. */
  _reservedBy(x, y) {
    return this.reserved.get(`${x},${y}`) ?? null;
  },

  // Tiles de la oficina a los que puedo llegar sin pasar por sillas ajenas
  // (entre dos sillas contra la pared queda un hueco sin salida)
  _reachable() {
    const start = SECTORS.find((s) => s.id === 'hall');
    const seen = new Set([`${start.x},${start.y}`]);
    const queue = [[start.x, start.y]];
    for (const [cx, cy] of queue) {
      for (const [dx, dy] of Object.values(DELTA)) {
        const nx = cx + dx, ny = cy + dy, k = `${nx},${ny}`;
        if (seen.has(k) || !isWalkable(nx, ny) || this._reservedBy(nx, ny)) continue;
        seen.add(k);
        queue.push([nx, ny]);
      }
    }
    return seen;
  },

  // Si la silla donde estoy (o la única salida) pasó a ser de otro, aparezco al lado
  _leaveReserved() {
    const me = this.players.get(this.localId);
    if (!me || levelAt(me.x, me.y).id !== 'office') return;
    const owner = this._reservedBy(me.x, me.y);
    if (!owner && this._reachable().has(`${me.x},${me.y}`)) return;
    if (this.teleport(me.x, me.y, me.dir) && owner) this._say(me, this._deskText(owner), performance.now());
  },

  _deskText(owner) {
    return `Es el escritorio de ${this.players.get(owner)?.name ?? 'otra persona'}`;
  },
};
