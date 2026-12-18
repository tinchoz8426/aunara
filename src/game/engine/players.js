// Quiénes están y cómo: perfiles, estado en vivo, reacciones, puertas cerradas y el atajo "Ir a..."
import { COLS, ROWS, TILE, SPAWN, LOCKABLE_ROOMS, isWalkable, levelAt, portalAt, roomAt, seatAt, zoneAt } from '../map.js';
import { cleanAvailability } from '../availability.js';
import { cleanFocus } from '../../focus.js';
import { cleanWorkplace } from '../workplace.js';
import { isReaction, isStatusEmoji } from '../emojis.js';
import { DUELS } from '../duelGames.js';
import { ITEMS } from '../items.js';
import { DELTA, REACTION_MS } from './common.js';

export const players = {
  upsertProfile(p, { force = false } = {}) {
    const existing = this.players.get(p.id);
    const look = {
      color: p.color, hair_color: p.hair_color, skin_tone: p.skin_tone,
      hair_style: p.hair_style, shirt_style: p.shirt_style, accessory: p.accessory, gender: p.gender,
    };
    let { x, y } = p;
    if (!isWalkable(x, y)) ({ x, y } = SPAWN);

    if (!existing) {
      this.players.set(p.id, {
        id: p.id, name: p.display_name, role: p.role, email: p.email, look,
        x, y, rx: x * TILE, ry: y * TILE, dir: p.direction || 'down', walk: 0,
        item: null, action: null, msg: null,
      });
      return;
    }
    existing.name = p.display_name;
    existing.role = p.role;
    existing.email = p.email;
    existing.look = look;
    // La posición local la maneja el propio cliente
    if (p.id !== this.localId || force) this._moveTo(existing, x, y, p.direction);
  },

  /** Salas con la puerta cerrada ("Ocupado"): Map room id -> { by } */
  setRoomLocks(locks) {
    const before = this.locksKnown ? this.locks : null; // la primera vez no suena nada
    this.locks = new Map(locks);
    this.locksKnown = true;
    const me = this.players.get(this.localId);
    if (!before || !me) return;
    for (const { id, door } of LOCKABLE_ROOMS) {
      const closed = this.locks.has(id);
      if (closed === before.has(id)) continue;
      const far = roomAt(me.x, me.y)?.id === id ? 0 : Math.hypot(door.x - me.x, door.y - me.y);
      if (far < 9 && levelAt(me.x, me.y).id === 'office') this.onSound?.('door', { closed, volume: 1 - far / 10 });
    }
  },

  /** Sala cerrada donde está p (o null): con la puerta cerrada no se puede salir. */
  _lockedRoomOf(p) {
    const room = roomAt(p.x, p.y);
    return room && this.locks.has(room.id) ? room : null;
  },

  /** ¿Una puerta cerrada le impide a p ir de donde está a (x, y)? Bloquea entrar y salir. */
  _lockedFor(p, x, y) {
    const from = roomAt(p.x, p.y), to = roomAt(x, y);
    if (from?.id === to?.id) return false; // moverse dentro de la misma sala (o fuera de las salas)
    return Boolean((to && this.locks.has(to.id)) || (from && this.locks.has(from.id)));
  },

  /** Reacción del jugador local (flota sobre su cabeza). Devuelve false si va muy rápido. */
  react(emoji) {
    const me = this.players.get(this.localId);
    const now = performance.now();
    if (!me || !isReaction(emoji) || now - (this.lastReact || 0) < 250) return false;
    this.lastReact = now;
    this._addReaction(me, emoji, now);
    return true;
  },

  /** Reacción de otro jugador (llega por broadcast). */
  applyReaction(id, emoji) {
    const p = this.players.get(id);
    if (p && id !== this.localId && isReaction(emoji)) this._addReaction(p, emoji, performance.now());
  },

  _addReaction(p, emoji, now) {
    p.reactions = (p.reactions || []).filter((r) => now - r.start < REACTION_MS).slice(-5);
    p.reactions.push({ emoji, start: now, dx: (Math.random() - 0.5) * 8 });
  },

  /** El jugador local está compartiendo pantalla (se dibuja un monitor al lado). */
  setLocalSharing(on) {
    const me = this.players.get(this.localId);
    if (me) me.sharing = Boolean(on);
  },

  /** El jugador local está en una videollamada. */
  setLocalCall(on) {
    const me = this.players.get(this.localId);
    if (me) me.inCall = Boolean(on);
  },

  /** El jugador local está en una partida de a dos ('pool' | 'foosball' | 'four'), o null. */
  setLocalDuel(game) {
    const me = this.players.get(this.localId);
    if (me) me.duel = game;
  },

  /** Emoji fijo del jugador local (null para quitarlo). Se comparte por Presence. */
  setStatusEmoji(emoji) {
    const me = this.players.get(this.localId);
    if (!me) return;
    me.emoji = isStatusEmoji(emoji) ? emoji : null;
    this._emitState(me);
  },

  /** Disponibilidad del jugador local (src/game/availability.js). Se comparte por Presence. */
  setAvailability(id) {
    const me = this.players.get(this.localId);
    if (!me) return;
    me.avail = cleanAvailability(id);
    this._emitState(me);
  },

  /** Modo concentración del jugador local: hora de fin (ms) o null (src/focus.js). Se comparte por Presence. */
  setFocus(until) {
    const me = this.players.get(this.localId);
    if (!me) return;
    me.focus = cleanFocus(until);
    this._emitState(me);
  },

  /** Presencial / remoto del jugador local (src/game/workplace.js). Se comparte por Presence. */
  setWorkplace(id) {
    const me = this.players.get(this.localId);
    if (!me) return;
    me.place = cleanWorkplace(id);
    this._emitState(me);
  },

  /** Mensaje del chat general: burbuja unos segundos sobre la cabeza de quien lo mandó. */
  showChat(id, text) {
    const p = this.players.get(id);
    if (!p) return;
    const clean = String(text).replace(/\s+/g, ' ').trim();
    const short = clean.length > 42 ? `${clean.slice(0, 41)}…` : clean;
    p.msg = { text: `💬 ${short}`, until: performance.now() + 6000 };
  },

  /** Mensaje corto en una burbuja sobre el jugador local. */
  say(text) {
    const me = this.players.get(this.localId);
    if (me) this._say(me, text, performance.now());
  },

  removePlayer(id) {
    this.players.delete(id);
  },

  setLocal(id) {
    this.localId = id;
  },

  setOnline(ids) {
    this.online = new Set(ids);
  },

  applyRemoteMove({ id, x, y, dir }) {
    if (id === this.localId) return;
    const p = this.players.get(id);
    if (p && Number.isInteger(x) && Number.isInteger(y)) this._moveTo(p, x, y, dir);
  },

  /** Estado "en vivo" de otro jugador (ítem en la mano y acción en curso), vía Presence. */
  setRemoteState(id, { item = null, action = null, emoji = null, sharing = null, avail = null, place = null, inCall = false, duel = null, focus = null } = {}) {
    if (id === this.localId) return;
    const p = this.players.get(id);
    if (!p) return;
    p.sharing = typeof sharing === 'string';
    p.inCall = inCall === true;
    p.duel = DUELS[duel] ? duel : null;
    p.avail = cleanAvailability(avail);
    p.focus = cleanFocus(focus);
    p.place = cleanWorkplace(place);
    p.emoji = isStatusEmoji(emoji) ? emoji : null;
    p.item = ITEMS[item] ? item : null;
    if (!action) p.action = null;
    else if (!p.action || p.action.id !== action.id) {
      p.action = { id: action.id, text: String(action.text || ''), ms: Number(action.ms) || 1000, start: performance.now() };
    }
  },

  _moveTo(p, x, y, dir) {
    if (dir) p.dir = dir;
    const dist = Math.abs(x - p.x) + Math.abs(y - p.y);
    p.x = x;
    p.y = y;
    if (dist > 2) { // salto grande (atajo "Ir a...", reconexión): aparece directamente
      p.rx = x * TILE;
      p.ry = y * TILE;
      p.poof = performance.now();
    }
  },

  /** Atajo "Ir a...": lleva al jugador local al tile libre más cercano a (x, y). */
  teleport(x, y, dir = 'down', { sit = false } = {}) { // sit: puede caer justo en la silla (x, y)
    const me = this.players.get(this.localId);
    if (!me) return null;
    if (this._lockedRoomOf(me)) { this._say(me, 'Primero liberá la sala para salir', performance.now()); return null; }
    if (this._lockedFor(me, x, y)) { this._say(me, 'Está ocupada', performance.now()); return null; }
    const taken = new Set([...this.players.values()].filter((p) => p !== me).map((p) => `${p.x},${p.y}`));
    const level = levelAt(x, y).id;
    const reach = level === 'office' ? this._reachable() : null;
    const free = (tx, ty) => isWalkable(tx, ty) && (!this.area || (this.area(tx, ty) && zoneAt(tx, ty))) && (!reach || reach.has(`${tx},${ty}`)) && (!seatAt(tx, ty) || (sit && tx === x && ty === y)) && !portalAt(tx, ty)
      && !taken.has(`${tx},${ty}`) && levelAt(tx, ty).id === level && !this._lockedFor(me, tx, ty);
    // búsqueda en anchura desde el destino: el tile libre más cercano
    const seen = new Set([`${x},${y}`]);
    const queue = [[x, y]];
    let target = null;
    while (queue.length) {
      const [cx, cy] = queue.shift();
      if (free(cx, cy)) { target = [cx, cy]; break; }
      for (const [dx, dy] of Object.values(DELTA)) {
        const nx = cx + dx, ny = cy + dy, k = `${nx},${ny}`;
        if (seen.has(k) || nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        seen.add(k);
        queue.push([nx, ny]);
      }
    }
    if (!target) return null;
    if (me.action) { me.action = null; this._emitState(me); this.onSound?.('cancel'); }
    me.dir = dir;
    me.x = -100; // fuerza el "salto" aunque el destino esté cerca
    this._moveTo(me, target[0], target[1], dir);
    me.seat = null;
    this.held = [];
    this.onLocalMove?.({ x: target[0], y: target[1], dir, teleport: true });
    return { x: target[0], y: target[1] };
  },
};
