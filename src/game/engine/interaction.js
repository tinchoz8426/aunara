// La tecla E: usar aparatos, comer y tomar, y el aviso "[E] ..." de lo que hay enfrente
import { TILE, applianceAt } from '../map.js';
import { cleanAvailability } from '../availability.js';
import { cleanFocus } from '../../focus.js';
import { cleanWorkplace } from '../workplace.js';
import { ARCADE_GAMES } from '../arcadeGames.js';
import { DUELS } from '../duelGames.js';
import { APPLIANCES, ITEMS, MATE_CEBADAS, applianceLabel, useAppliance } from '../items.js';
import { DELTA } from './common.js';

export const interaction = {
  _frontAppliance(p) {
    if (this.area) return null; // las visitas no usan los aparatos
    const [dx, dy] = DELTA[p.seat?.dir ?? p.dir] || DELTA.down;
    return applianceAt(p.x + dx, p.y + dy);
  },

  /** Tecla E / botón "Usar": usar el aparato de enfrente, o comer/tomar lo que se tiene en la mano. */
  interact() {
    const me = this.players.get(this.localId);
    if (!me || me.action || me.rx !== me.x * TILE || me.ry !== me.y * TILE) return;
    const now = performance.now();
    const appliance = this._frontAppliance(me);
    if (appliance === 'board') { this.onBoard?.(); return; }
    if (appliance === 'radio') { this.held = []; this.onRadio?.(); return; }
    if (appliance?.startsWith('arcade:')) { this.held = []; this.onArcade?.(appliance.slice(7)); return; }
    if (appliance?.startsWith('duel:')) { this.held = []; this.onDuel?.(appliance.slice(5)); return; }

    const pet = appliance ? null : this._petNear(me);
    if (pet) { this._stroke(pet); return; }
    const note = appliance || me.item ? null : this._noteDesk(me);
    if (note) { this.held = []; this.onDeskNote?.(note.owner, note.mine); return; }

    const r = appliance ? useAppliance(appliance, me.item) : null;
    if (r && !r.consume) {
      if (r.msg) { this._say(me, r.msg, now); return; }
      if (r.newMate) me.mateCount = 0;
      const a = APPLIANCES[appliance];
      this._startAction(me, { text: r.busy || a.busy, ms: r.ms || a.ms, result: r.result ?? null }, now);
      this.onSound?.('use', { type: appliance, ms: r.ms || a.ms });
      return;
    }
    if (me.item) {
      const item = ITEMS[me.item];
      if (item.heatsTo) { this._say(me, 'Calentalo en el microondas', now); return; }
      if (item.noConsume) { this._say(me, item.hint, now); return; }
      this._startAction(me, { text: item.verb, ms: item.ms, consume: true }, now);
    }
  },

  // Qué queda en la mano después de comer/tomar (el mate vuelve vacío, y se lava a las N cebadas)
  _afterConsume(me) {
    const after = ITEMS[me.item]?.after ?? null;
    if (me.item !== 'mate') return after;
    me.mateCount = (me.mateCount || 0) + 1;
    return me.mateCount >= MATE_CEBADAS ? 'mate_washed' : after;
  },

  _startAction(me, action, now) {
    me.action = { ...action, id: `${this.localId}-${++this.actionSeq}`, start: now };
    me.msg = null;
    this._emitState(me);
  },

  _say(me, text, now) {
    if (text) me.msg = { text, until: now + 2000 };
  },

  _emitState(me) {
    this.onLocalState?.({
      item: me.item || null,
      emoji: me.emoji || null,
      avail: cleanAvailability(me.avail),
      focus: cleanFocus(me.focus),
      place: cleanWorkplace(me.place),
      action: me.action ? { id: me.action.id, text: me.action.text, ms: me.action.ms } : null,
    });
  },

  // Aviso "[E] ..." para el jugador local
  _promptFor(me) {
    if (!me || me.action || me.rx !== me.x * TILE || me.ry !== me.y * TILE) return null;
    const appliance = this._frontAppliance(me);
    if (appliance?.startsWith('duel:')) return `[E] Jugar ${DUELS[appliance.slice(5)].at}`;
    if (appliance?.startsWith('arcade:')) return `[E] Jugar a ${ARCADE_GAMES[appliance.slice(7)].name}`;
    const label = appliance && applianceLabel(appliance, me.item);
    if (label) return `[E] ${label}`;
    const pet = appliance ? null : this._petNear(me);
    if (pet) return `[E] Acariciar a ${pet.name}`;
    const note = appliance || me.item ? null : this._noteDesk(me);
    if (note) return note.mine ? `[E] Leer ${this.noteMarks.get(this.localId) === 1 ? 'la notita' : 'las notitas'}` : `[E] Notita para ${this.players.get(note.owner).name}`;
    if (me.item && (!me.seat || ITEMS[me.item].noConsume)) {
      const item = ITEMS[me.item];
      if (item.heatsTo) return `${item.name}: calentalo`;
      if (item.noConsume) return item.hint;
      return `[E] ${item.use} ${item.name.toLowerCase()}`;
    }
    return null;
  },
};
