// Motor del juego: ciclo de vida, teclado y mouse, y el paso a paso del movimiento.
// El resto de OfficeGame está en ./engine/, un archivo por tema: cada uno es un grupo de métodos que se suma
// a la clase al final de este archivo, así que adentro `this` es siempre el juego.
import { every } from '../ticker.js';
import { TILE, RECEPTIONIST, floorAt, isWalkable, levelAt, portalAt, seatAt, zoneAt } from './map.js';
import { loadTileAssets, renderMap } from './tiles.js';
import { Lighting } from './lighting.js';
import { sky } from '../daylight.js';
import { ITEMS } from './items.js';
import { DELTA, STEP_MS, WORLD_H, WORLD_W } from './engine/common.js';
import { ZOOM_KEY, camera } from './engine/camera.js';
import { desks } from './engine/desks.js';
import { interaction } from './engine/interaction.js';
import { pets } from './engine/pets.js';
import { players } from './engine/players.js';
import { render } from './engine/render.js';
import { scene } from './engine/scene.js';

export { SEAT_STATUS } from './engine/common.js';

const SPEED = TILE / STEP_MS;

const KEY_DIRS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};
const INTERACT_KEYS = new Set(['KeyE', 'Space', 'Enter']);

export class OfficeGame {
  constructor(canvas, { onLocalMove, onStatusChange, onLocalState, onZoomChange, onPlayerClick, onBoard, onArcade, onDuel, onSound, onPet, onDeskClick, onDeskNote, onRadio } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    // El mundo se dibuja a resolución nativa en un buffer y después se escala
    // (vecino más cercano) al canvas visible: pixel art nítido a cualquier tamaño.
    this.buffer = document.createElement('canvas');
    this.buffer.width = WORLD_W;
    this.buffer.height = WORLD_H;
    this.bctx = this.buffer.getContext('2d');

    this.view = { scale: 1, camX: 0, camY: 0 };
    this.resizeObserver = new ResizeObserver(() => this._resize());
    this.resizeObserver.observe(canvas);
    this._resize();

    this.mapCanvas = renderMap();
    // Cuando cargan los sprites del pack, se vuelve a dibujar el mapa con ellos
    this.desks = null; // escritorios con dueño: id -> { owner, left, right, mat, mine }
    this.reserved = new Map(); // sillas de otros: ver setDesks
    this.hoverDesk = null; // escritorio señalado: { desk, until }
    this.birthdays = new Set(); // quiénes cumplen años hoy
    this.theme = 'neutral'; // ambiente: ver setTheme
    this.balloons = [];
    this.weather = null; // { kind, level } (src/weather.js)
    this.parties = []; // sus escritorios: ver _dressDesks
    this.noteMarks = new Map(); // notitas pegadas: id de la persona -> cuántas
    this.noteDesks = []; // [{ desk, owner, count }]
    loadTileAssets().then(() => this._dressDesks());
    this.lighting = new Lighting(); // día y noche
    this.sky = sky();
    this.skyAt = 0;
    this.players = new Map(); // id -> player
    this.locks = new Map(); // salas con la puerta cerrada: room id -> { by: user id }
    this.online = new Set();
    this.localId = null;
    this.onLocalMove = onLocalMove;
    this.onStatusChange = onStatusChange;
    this.onLocalState = onLocalState;
    this.onBoard = onBoard; // abrir la cartelera
    this.onArcade = onArcade; // abrir un arcade de la sala de juegos
    this.onDuel = onDuel; // pool, metegol o 4 en línea: elegir con quién jugar
    this.onSound = onSound; // (nombre, opciones): lo que hace el jugador local (ACTIONS en src/effects.js)
    this.pets = []; // gato y perro: ver setPets
    this.onPet = onPet; // acarició a una mascota: avisar a los demás
    this.onDeskClick = onDeskClick; // tocó un escritorio con dueño
    this.onDeskNote = onDeskNote; // [E] al lado de un escritorio: notitas
    this.onRadio = onRadio; // [E] en la radio de la cafetería
    this.steps = 0; // casilleros seguidos caminados
    this.area = null; // sólo para visitas: ver setArea
    this.boardNews = 0; // novedades sin leer en la cartelera
    this.onPlayerClick = onPlayerClick; // (id | null, clientX, clientY)
    this.statusKey = ''; // para detectar cambios de quién está sentado dónde
    this.held = []; // direcciones presionadas (la última manda)
    this.running = false;
    this.active = true; // false: se está viendo otra sección de la app (ver setActive)
    this.actionSeq = 0;
    // Recepcionista: tipea en la compu y saluda cuando llegás a la recepción
    this.npc = {
      id: 'npc:receptionist', npc: true, name: RECEPTIONIST.name, title: RECEPTIONIST.title, look: RECEPTIONIST.look,
      x: RECEPTIONIST.x, y: RECEPTIONIST.y, rx: RECEPTIONIST.x * TILE, ry: RECEPTIONIST.y * TILE,
      dir: 'down', walk: 0, seat: RECEPTIONIST.seat, greet: null, lastGreet: -Infinity,
      typingUntil: 0, nextTyping: 1500,
    };
    this.lastZone = undefined;
    this.onZoomChange = onZoomChange;
    this.zoomTarget = Number(localStorage.getItem(ZOOM_KEY)) || 1;
    this.zoom = this.zoomTarget;
    this.pointers = new Map(); // dedos sobre el canvas (pellizco)
    this.pinchDist = 0;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = () => { this.held = []; };
    this._onWheel = (e) => {
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      this.zoomBy(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)));
    };
    this._onClick = (e) => {
      const id = this._playerAt(e.clientX, e.clientY);
      this.onPlayerClick?.(id, e.clientX, e.clientY);
      const pet = id ? null : this._overPet(e);
      if (pet) { this._stroke(pet); return; }
      if (!id && this._overBoard(e)) { this.onBoard?.(); return; }
      if (id) return;
      const d = this._pointDesk(e); // en el celular no hay "pasar por encima": se toca
      if (d) this.onDeskClick?.(d.owner, Boolean(d.mine), e.clientX, e.clientY);
    };
    this._onHover = (e) => {
      if (e.pointerType !== 'mouse') return;
      const over = this._playerAt(e.clientX, e.clientY);
      this.canvas.style.cursor = over || this._overPet(e) || this._overBoard(e) ? 'pointer' : '';
      if (over) this.hoverDesk = null; else this._pointDesk(e);
    };
    this._onPointerDown = (e) => {
      if (e.pointerType !== 'touch') return;
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      this.pinchDist = this._pinchDistance();
    };
    this._onPointerMove = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      const d = this._pinchDistance();
      if (d && this.pinchDist) this.zoomBy(d / this.pinchDist, { instant: true });
      this.pinchDist = d;
    };
    this._onPointerUp = (e) => {
      this.pointers.delete(e.pointerId);
      this.pinchDist = this._pinchDistance();
    };
    this._loop = this._loop.bind(this);
  }

  // ---------- Ciclo de vida ----------
  start() {
    if (this.running) return;
    this.running = true;
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointermove', this._onHover);
    this.canvas.addEventListener('click', this._onClick);
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) this.canvas.addEventListener(ev, this._onPointerUp);
    this.onZoomChange?.(this.zoomTarget);
    this.last = performance.now();
    requestAnimationFrame(this._loop);
    // Con la pestaña del navegador oculta no hay cuadros: que igual terminen las acciones y avancen los demás
    this.stopTicker = every(1000, () => { if (document.hidden) this._update(1000, performance.now()); });
  }

  /** false: la oficina sigue funcionando, pero no se dibuja ni recibe teclas. */
  setActive(on) {
    this.active = on;
    this.held = [];
    this.hoverDesk = null;
  }

  stop() {
    this.running = false;
    this.stopTicker?.();
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.canvas.removeEventListener('wheel', this._onWheel);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointermove', this._onHover);
    this.canvas.removeEventListener('click', this._onClick);
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) this.canvas.removeEventListener(ev, this._onPointerUp);
    this.resizeObserver.disconnect();
  }

  // Ajusta la resolución del canvas al tamaño en pantalla
  _resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.dpr = dpr;
  }

  // ---------- Input ----------
  _onKeyDown(e) {
    if (!this.active) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
    if (tag === 'BUTTON' && INTERACT_KEYS.has(e.code)) return; // sobre un botón, Espacio/Enter lo activan
    if (!e.ctrlKey && !e.metaKey) {
      if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '+') { e.preventDefault(); this.zoomBy(1.25); return; }
      if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.key === '-') { e.preventDefault(); this.zoomBy(0.8); return; }
      if (e.code === 'Digit0' || e.code === 'Numpad0') { e.preventDefault(); this.setZoom(1); return; }
    }
    if (INTERACT_KEYS.has(e.code)) {
      e.preventDefault();
      if (!e.repeat) this.interact();
      return;
    }
    const dir = KEY_DIRS[e.code];
    if (!dir) return;
    e.preventDefault();
    if (!this.held.includes(dir)) this.held.push(dir);
  }

  _onKeyUp(e) {
    const dir = KEY_DIRS[e.code];
    if (dir) this.held = this.held.filter((d) => d !== dir);
  }

  // Para controles táctiles
  press(dir) { if (!this.held.includes(dir)) this.held.push(dir); }
  release(dir) { this.held = this.held.filter((d) => d !== dir); }

  // ---------- Loop ----------
  _loop(now) {
    if (!this.running) return;
    const dt = Math.min(50, now - this.last);
    this.last = now;
    this._update(dt, now);
    if (this.active) this._render(now, dt);
    requestAnimationFrame(this._loop);
  }

  _update(dt, now) {
    const me = this.players.get(this.localId);

    if (me) {
      // Terminar la acción en curso
      if (me.action && now - me.action.start >= me.action.ms) {
        me.item = me.action.consume ? this._afterConsume(me) : me.action.result;
        me.action = null;
        this._emitState(me);
      }
      if (me.msg && now > me.msg.until) me.msg = null;

      // Sentado con comida/bebida en la mano: se la come/toma solo
      const held = ITEMS[me.item];
      if (me.seat && held && !me.action && !held.heatsTo && !held.noConsume) {
        const item = ITEMS[me.item];
        this._startAction(me, { text: item.verb, ms: item.ms, consume: true }, now);
      }

      // Movimiento (bloqueado mientras se usa un aparato; si está comiendo, moverse lo interrumpe)
      if (me.rx === me.x * TILE && me.ry === me.y * TILE && this.held.length) {
        if (me.action?.consume || me.action?.free) { me.action = null; this._emitState(me); }
        if (!me.action) {
          const dir = this.held[this.held.length - 1];
          const [dx, dy] = DELTA[dir];
          const nx = me.x + dx, ny = me.y + dy;
          const turned = me.dir !== dir;
          me.dir = dir;
          const locked = isWalkable(nx, ny) && this._lockedFor(me, nx, ny);
          if (locked && (turned || !me.msg)) {
            this._say(me, this._lockedRoomOf(me) ? 'Puerta cerrada: liberá la sala para salir' : 'Ocupado: la puerta está cerrada', now);
            this.onSound?.('locked');
          }
          const owner = this._reservedBy(nx, ny); // silla de otra persona
          if (owner && (turned || !me.msg)) this._say(me, this._deskText(owner), now);
          if (isWalkable(nx, ny) && !locked && !owner && (!this.area || this.area(nx, ny))) {
            me.x = nx;
            me.y = ny;
            // Un paso cada dos casilleros, con un pie y con el otro
            if (this.steps % 2 === 0) this.onSound?.('step', { floor: floorAt(nx, ny), foot: (this.steps / 2) % 2 });
            this.steps++;
            this.onLocalMove?.({ x: nx, y: ny, dir });
          } else if (turned) {
            this.onLocalMove?.({ x: me.x, y: me.y, dir });
          }
        }
      }
    }

    const step = SPEED * dt;
    for (const p of this.players.values()) {
      if (p.msg && now > p.msg.until) p.msg = null;
      const tx = p.x * TILE, ty = p.y * TILE;
      const moving = p.rx !== tx || p.ry !== ty;
      p.rx = approach(p.rx, tx, step);
      p.ry = approach(p.ry, ty, step);
      p.walk = moving ? p.walk + dt : 0;
      // Sentado = quieto sobre un asiento
      p.seat = !moving && p.rx === tx && p.ry === ty ? seatAt(p.x, p.y) : null;
      // Asiento corrido para quedar centrado con su mesa: se acomoda de a poco
      const [ox, oy] = p.seat?.at ?? [0, 0];
      p.ox = approach(p.ox ?? 0, ox, step);
      p.oy = approach(p.oy ?? 0, oy, step);
    }

    if (me) {
      if (!this.held.length && me.rx === me.x * TILE && me.ry === me.y * TILE) this.steps = 0;
      // Sentarse: recién cuando se queda en la silla (al caminar se pasa por encima)
      if (!me.seat) this.satAt = null;
      else if (!this.satAt) this.satAt = { at: now, quiet: this.satAt === undefined }; // undefined: entró ya sentado
      else if (!this.satAt.quiet && now - this.satAt.at > 120) {
        this.satAt.quiet = true;
        this.onSound?.('sit', { hard: me.seat.back === 'cafechair' });
      }
    }

    this._updateReceptionist(now);
    for (const pet of this.pets) {
      pet.update(now);
      pet.lap = [...this.players.values()].some((p) => p.seat && p.x === pet.state.x && p.y === pet.state.y);
    }

    // Escalera: al llegar a un tile de escalera, pasa al otro nivel
    if (me && me.rx === me.x * TILE && me.ry === me.y * TILE) {
      const to = portalAt(me.x, me.y);
      if (to) {
        const up = levelAt(me.x, me.y).id === 'office';
        if (this.teleport(to.x, to.y, to.dir)) this.onSound?.('stairs', { up });
      }
    }

    // Avisar a la UI quién está sentado y dónde (id -> 'work' | 'meeting' | 'rest' | 'cafe')
    const seated = [...this.players.values()].filter((p) => p.seat);
    const key = seated.map((p) => `${p.id}:${p.seat.kind}`).sort().join('|');
    if (key !== this.statusKey) {
      this.statusKey = key;
      this.onStatusChange?.(new Map(seated.map((p) => [p.id, p.seat.kind])));
    }
  }

  // La recepcionista alterna ratos tipeando y pausas, y saluda al entrar a la recepción
  _updateReceptionist(now) {
    const n = this.npc;
    if (now >= n.nextTyping) {
      n.typingUntil = now + 1500 + Math.random() * 2500;
      n.nextTyping = n.typingUntil + 1200 + Math.random() * 3500;
    }
    if (n.greet && now > n.greet.until) n.greet = null;

    const me = this.players.get(this.localId);
    if (!me) return;
    const zone = zoneAt(me.x, me.y)?.id ?? null;
    if (zone === 'reception' && this.lastZone !== 'reception' && now - n.lastGreet > 20000) {
      const h = new Date().getHours();
      const hello = h >= 6 && h < 13 ? '¡Buen día' : h >= 13 && h < 20 ? '¡Buenas tardes' : '¡Buenas noches';
      const first = String(me.name || '').trim().split(/\s+/)[0] || '';
      const welcome = me.look?.gender === 'female' ? 'Bienvenida' : 'Bienvenido';
      n.greet = { lines: [`${hello}${first ? `, ${first}` : ''}!`, `${welcome} a AUNARA`], start: now, until: now + 4500 };
      n.lastGreet = now;
    }
    this.lastZone = zone;
  }
}

Object.assign(OfficeGame.prototype, camera, desks, interaction, pets, players, render, scene);

function approach(v, target, step) {
  if (v < target) return Math.min(target, v + step);
  if (v > target) return Math.max(target, v - step);
  return v;
}
