// Motor del juego: estado de los jugadores, input, interacción, interpolación y render
import { every } from '../ticker.js';
import { COLS, ROWS, TILE, SPAWN, RECEPTIONIST, isWalkable, seatAt, applianceAt, levelAt, portalAt, zoneAt, roomAt, floorAt, LOCKABLE_ROOMS, deskAtPixel, DESKS, SECTORS, BOARD, boardAtPixel, OBJECTS } from './map.js';
import { renderMap, loadTileAssets } from './tiles.js';
import { Lighting } from './lighting.js';
import { sky } from '../daylight.js';
import { Pet, PETS } from './pet.js';
import { drawDeskNotes, drawMusic, drawParty } from './party.js';
import { drawStrike, drawWeatherAir, drawWeatherGround, newStrike } from './rain.js';
import { cleanTheme, drawSeasonAir, drawSeasonBalloons, drawTwinkle, seasonBalloons, seasonLights } from './seasons.js';
import { drawCharacter } from './sprites.js';
import { cleanAvailability } from './availability.js';
import { cleanFocus, shownState } from '../focus.js';
import { WORKPLACE, cleanWorkplace } from './workplace.js';
import { isReaction, isStatusEmoji, EMOJI_FONT } from './emojis.js';
import { ARCADE_GAMES } from './arcadeGames.js';
import { DUELS } from './duelGames.js';
import { ITEMS, APPLIANCES, MATE_CEBADAS, useAppliance, applianceLabel, drawHeldItem } from './items.js';

const STEP_MS = 160; // tiempo para cruzar un tile
const SPEED = TILE / STEP_MS;

const KEY_DIRS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};
const REACTION_MS = 2600; // cuánto dura una reacción flotando
const RADIO_AT = (() => { const r = OBJECTS.find((o) => o.t === 'radio'); return r && { x: r.x * TILE + 4, y: r.y * TILE - 8 }; })();
const INTERACT_KEYS = new Set(['KeyE', 'Space', 'Enter']);
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const WORLD_W = COLS * TILE;
const WORLD_H = ROWS * TILE;
// Zoom relativo a la escala base (la oficina ocupa todo el alto de la pantalla)
const ZOOM_MAX = 4;
const ZOOM_KEY = 'pixeloffice.zoom';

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

  // ---------- Zoom ----------
  // Zoom 1 = la oficina ocupa todo el alto (o el ancho, si la pantalla es más ancha que el mapa).
  // Alejándose se puede llegar a ver la oficina entera; acercándose, hasta x4.
  // Nivel donde está el jugador local (oficina o terraza), en pixeles del mundo
  _level() {
    const me = this.players.get(this.localId);
    const l = me ? levelAt(me.x, me.y) : levelAt(SPAWN.x, SPAWN.y);
    return { id: l.id, bg: l.bg, X: l.x0 * TILE, Y: l.y0 * TILE, W: (l.x1 - l.x0 + 1) * TILE, H: (l.y1 - l.y0 + 1) * TILE };
  }

  _zoomLimits() {
    const { width: cw, height: ch } = this.canvas;
    const { W, H } = this._level();
    const cover = Math.max(cw / W, ch / H);
    const contain = Math.min(cw / W, ch / H);
    return { cover, min: Math.min(1, contain / cover), max: ZOOM_MAX };
  }

  setZoom(z, { instant = false } = {}) {
    const { min, max } = this._zoomLimits();
    this.zoomTarget = Math.max(min, Math.min(max, z));
    if (instant) this.zoom = this.zoomTarget;
    try { localStorage.setItem(ZOOM_KEY, String(this.zoomTarget)); } catch { /* modo privado */ }
    this.onZoomChange?.(this.zoomTarget);
  }

  zoomBy(factor, opts) { this.setZoom(this.zoomTarget * factor, opts); }

  _pinchDistance() {
    if (this.pointers.size < 2) return 0;
    const [[x1, y1], [x2, y2]] = [...this.pointers.values()];
    return Math.hypot(x2 - x1, y2 - y1);
  }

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
  }

  // Punto de la pantalla → pixel del mundo (null antes del primer cuadro)
  _worldAt({ clientX, clientY }) {
    const { scale, camX, camY, level } = this.view;
    if (!level) return null;
    const r = this.canvas.getBoundingClientRect();
    return [((clientX - r.left) * this.dpr) / scale + camX, ((clientY - r.top) * this.dpr) / scale + camY];
  }

  _overBoard(e) {
    const at = this.area ? null : this._worldAt(e); // las visitas no tienen cartelera
    return Boolean(at) && boardAtPixel(...at);
  }

  // ---------- Mascotas ----------
  /** Qué mascotas hay: { cat, dog }. Las puede desactivar un admin (src/settings.js). */
  setPets(on) {
    this.pets = Object.keys(PETS).filter((kind) => on[kind]).map((kind) => this.pets.find((p) => p.kind === kind) ?? new Pet(kind));
  }

  _overPet(e) {
    const at = this.area ? null : this._worldAt(e); // las visitas las ven, pero no las tocan
    if (!at) return null;
    return this.pets.filter((p) => p.level === this.view.level.id && p.hit(...at)).sort((a, b) => b.state.ry - a.state.ry)[0] ?? null;
  }

  /** La mascota que me queda al lado (si están las dos, la que estoy mirando). */
  _petNear(me) {
    if (this.area) return null;
    const [dx, dy] = DELTA[me.dir] || DELTA.down;
    const away = ({ state: s }) => Math.abs(me.x + dx - s.x) + Math.abs(me.y + dy - s.y);
    return this.pets.filter((p) => p.near(me)).sort((a, b) => away(a) - away(b))[0] ?? null;
  }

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
  }

  /** Otra persona acarició a una mascota (llega por broadcast). */
  applyPet(id, kind, t) {
    if (id !== this.localId && this.players.has(id)) this.pets.find((p) => p.kind === kind)?.stroke(performance.now(), Number(t));
  }

  /** Visitas: sólo se puede estar donde allowed(x, y); el resto de la oficina se ve tapado. */
  setArea(allowed) {
    this.area = allowed;
    const cv = this.areaMask = document.createElement('canvas');
    cv.width = WORLD_W;
    cv.height = WORLD_H;
    const c = cv.getContext('2d');
    c.fillStyle = '#12131f';
    const near = (x, y) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => allowed(x + dx, y + dy) && zoneAt(x + dx, y + dy)));
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) if (!near(x, y)) c.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }

  /** Cantidad de novedades sin leer: se ve sobre la cartelera. */
  setBoardNews(n) {
    this.boardNews = n;
  }

  // De quién es el escritorio señalado (se muestra 2,5 s)
  _pointDesk(e) {
    const at = this._worldAt(e);
    if (!at || !this.desks) return;
    const desk = deskAtPixel(...at);
    this.hoverDesk = desk && this.desks.has(desk.id) ? { desk, until: performance.now() + 2500 } : null;
    return this.hoverDesk && this.desks.get(desk.id);
  }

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
  }

  /** Notitas pegadas en los escritorios: Map id de la persona -> cuántas. */
  setDeskNotes(marks) {
    this.noteMarks = marks ?? new Map();
    this._placeNotes();
  }

  _placeNotes() {
    this.noteDesks = !this.desks ? [] : DESKS.flatMap((desk) => {
      const owner = this.desks.get(desk.id)?.owner, count = owner && this.noteMarks.get(owner);
      return count ? [{ desk, owner, count }] : [];
    });
  }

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
  }

  /** La radio de la cafetería está prendida: le salen notitas musicales. */
  setRadio(on) { this.radioOn = on; }

  /** Quiénes cumplen años hoy (ids): globos y torta en su escritorio. */
  setBirthdays(ids) {
    this.birthdays = new Set(ids);
    this._dressDesks();
  }

  /** Clima de afuera: lluvia o nieve en la terraza y las ventanas (src/weather.js). */
  setWeather(weather) { this.weather = weather; }

  /** Cae un rayo. far: 0 (encima) a 1 (lejos) */
  lightning(far) { this.strike = newStrike(far, performance.now()); }

  /** Ambiente de la oficina (seasons.js): lo elige un admin. */
  setTheme(id) {
    const theme = cleanTheme(id);
    if (theme === this.theme) return;
    this.theme = theme;
    this.balloons = seasonBalloons(theme);
    this.lighting.setSeason(seasonLights(theme));
    this._dressDesks();
  }

  // Vuelve a dibujar el mapa con la decoración de cada escritorio. La torta ocupa por hoy el lugar del objeto derecho
  _dressDesks() {
    const desks = this.desks && new Map([...this.desks].map(([id, d]) => [id, this.birthdays.has(d.owner) ? { ...d, right: 'none' } : d]));
    this.parties = desks ? DESKS.filter((d) => this.birthdays.has(desks.get(d.id)?.owner)) : [];
    this.lighting?.setDesks(desks);
    this.mapCanvas = renderMap(desks, this.theme);
    this._placeNotes();
  }

  /** Dueño de la silla (x, y) si es de otra persona, o null. */
  _reservedBy(x, y) {
    return this.reserved.get(`${x},${y}`) ?? null;
  }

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
  }

  // Si la silla donde estoy (o la única salida) pasó a ser de otro, aparezco al lado
  _leaveReserved() {
    const me = this.players.get(this.localId);
    if (!me || levelAt(me.x, me.y).id !== 'office') return;
    const owner = this._reservedBy(me.x, me.y);
    if (!owner && this._reachable().has(`${me.x},${me.y}`)) return;
    if (this.teleport(me.x, me.y, me.dir) && owner) this._say(me, this._deskText(owner), performance.now());
  }

  _deskText(owner) {
    return `Es el escritorio de ${this.players.get(owner)?.name ?? 'otra persona'}`;
  }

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
  }

  // ---------- Estado ----------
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
  }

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
  }

  /** Sala cerrada donde está p (o null): con la puerta cerrada no se puede salir. */
  _lockedRoomOf(p) {
    const room = roomAt(p.x, p.y);
    return room && this.locks.has(room.id) ? room : null;
  }

  /** ¿Una puerta cerrada le impide a p ir de donde está a (x, y)? Bloquea entrar y salir. */
  _lockedFor(p, x, y) {
    const from = roomAt(p.x, p.y), to = roomAt(x, y);
    if (from?.id === to?.id) return false; // moverse dentro de la misma sala (o fuera de las salas)
    return Boolean((to && this.locks.has(to.id)) || (from && this.locks.has(from.id)));
  }

  /** Reacción del jugador local (flota sobre su cabeza). Devuelve false si va muy rápido. */
  react(emoji) {
    const me = this.players.get(this.localId);
    const now = performance.now();
    if (!me || !isReaction(emoji) || now - (this.lastReact || 0) < 250) return false;
    this.lastReact = now;
    this._addReaction(me, emoji, now);
    return true;
  }

  /** Reacción de otro jugador (llega por broadcast). */
  applyReaction(id, emoji) {
    const p = this.players.get(id);
    if (p && id !== this.localId && isReaction(emoji)) this._addReaction(p, emoji, performance.now());
  }

  _addReaction(p, emoji, now) {
    p.reactions = (p.reactions || []).filter((r) => now - r.start < REACTION_MS).slice(-5);
    p.reactions.push({ emoji, start: now, dx: (Math.random() - 0.5) * 8 });
  }

  /** El jugador local está compartiendo pantalla (se dibuja un monitor al lado). */
  setLocalSharing(on) {
    const me = this.players.get(this.localId);
    if (me) me.sharing = Boolean(on);
  }

  /** El jugador local está en una videollamada. */
  setLocalCall(on) {
    const me = this.players.get(this.localId);
    if (me) me.inCall = Boolean(on);
  }

  /** El jugador local está en una partida de a dos ('pool' | 'foosball' | 'four'), o null. */
  setLocalDuel(game) {
    const me = this.players.get(this.localId);
    if (me) me.duel = game;
  }

  /** Emoji fijo del jugador local (null para quitarlo). Se comparte por Presence. */
  setStatusEmoji(emoji) {
    const me = this.players.get(this.localId);
    if (!me) return;
    me.emoji = isStatusEmoji(emoji) ? emoji : null;
    this._emitState(me);
  }

  /** Disponibilidad del jugador local (src/game/availability.js). Se comparte por Presence. */
  setAvailability(id) {
    const me = this.players.get(this.localId);
    if (!me) return;
    me.avail = cleanAvailability(id);
    this._emitState(me);
  }

  /** Modo concentración del jugador local: hora de fin (ms) o null (src/focus.js). Se comparte por Presence. */
  setFocus(until) {
    const me = this.players.get(this.localId);
    if (!me) return;
    me.focus = cleanFocus(until);
    this._emitState(me);
  }

  /** Presencial / remoto del jugador local (src/game/workplace.js). Se comparte por Presence. */
  setWorkplace(id) {
    const me = this.players.get(this.localId);
    if (!me) return;
    me.place = cleanWorkplace(id);
    this._emitState(me);
  }

  /** Mensaje del chat general: burbuja unos segundos sobre la cabeza de quien lo mandó. */
  showChat(id, text) {
    const p = this.players.get(id);
    if (!p) return;
    const clean = String(text).replace(/\s+/g, ' ').trim();
    const short = clean.length > 42 ? `${clean.slice(0, 41)}…` : clean;
    p.msg = { text: `💬 ${short}`, until: performance.now() + 6000 };
  }

  /** Mensaje corto en una burbuja sobre el jugador local. */
  say(text) {
    const me = this.players.get(this.localId);
    if (me) this._say(me, text, performance.now());
  }

  removePlayer(id) {
    this.players.delete(id);
  }

  setLocal(id) {
    this.localId = id;
  }

  setOnline(ids) {
    this.online = new Set(ids);
  }

  applyRemoteMove({ id, x, y, dir }) {
    if (id === this.localId) return;
    const p = this.players.get(id);
    if (p && Number.isInteger(x) && Number.isInteger(y)) this._moveTo(p, x, y, dir);
  }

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
  }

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
  }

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
  }

  // ---------- Interacción ----------
  _frontAppliance(p) {
    if (this.area) return null; // las visitas no usan los aparatos
    const [dx, dy] = DELTA[p.seat?.dir ?? p.dir] || DELTA.down;
    return applianceAt(p.x + dx, p.y + dy);
  }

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
  }

  // Qué queda en la mano después de comer/tomar (el mate vuelve vacío, y se lava a las N cebadas)
  _afterConsume(me) {
    const after = ITEMS[me.item]?.after ?? null;
    if (me.item !== 'mate') return after;
    me.mateCount = (me.mateCount || 0) + 1;
    return me.mateCount >= MATE_CEBADAS ? 'mate_washed' : after;
  }

  _startAction(me, action, now) {
    me.action = { ...action, id: `${this.localId}-${++this.actionSeq}`, start: now };
    me.msg = null;
    this._emitState(me);
  }

  _say(me, text, now) {
    if (text) me.msg = { text, until: now + 2000 };
  }

  _emitState(me) {
    this.onLocalState?.({
      item: me.item || null,
      emoji: me.emoji || null,
      avail: cleanAvailability(me.avail),
      focus: cleanFocus(me.focus),
      place: cleanWorkplace(me.place),
      action: me.action ? { id: me.action.id, text: me.action.text, ms: me.action.ms } : null,
    });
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

  // Texto de la burbuja de un jugador (o null)
  _statusFor(p, now) {
    if (p.action) {
      return { text: p.action.text, progress: Math.min(1, (now - p.action.start) / p.action.ms), animated: true };
    }
    if (p.msg) return { text: p.msg.text, animated: false };
    if (p.duel) return { text: `Jugando ${DUELS[p.duel].at}`, animated: true };
    if (p.seat && p.inCall) return { text: 'En una llamada', animated: true };
    // Sentado: si avisó que está ocupado / ausente / almorzando, eso reemplaza a "Trabajando..."
    const avail = cleanAvailability(p.avail), state = shownState(avail, p.focus);
    if (p.seat && (state.end || avail !== 'available')) return { text: state.short ?? state.label, more: state.end, color: state.ink, animated: false };
    if (p.seat) return { text: SEAT_STATUS[p.seat.kind]?.text || 'Sentado', animated: true };
    return null;
  }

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
  }

  _render(now, dt) {
    const b = this.bctx;
    b.drawImage(this.mapCanvas, 0, 0);
    drawWeatherGround(b, this.weather, this._level(), now);
    for (const r of LOCKABLE_ROOMS) if (this.locks.has(r.id)) drawLockedDoor(b, r.door.x, r.door.y, now);

    const list = [...this.players.values(), this.npc].sort((a, b2) => a.ry - b2.ry);
    // Orden de profundidad: la parte alta de un mueble va encima de quien está detrás (una fila más arriba)
    const scene = [
      ...list.map((p) => ({ p, z: drawY(p) + (sitsBehindTable(p.seat) ? TILE : 0) })),
      ...this.pets.map((pet) => ({ pet, z: pet.state.ry + 0.5 })), // si alguien se sienta en su sillón, queda a upa
      ...this.parties.map((party) => ({ party, z: party.y * TILE - 0.5 })),
      ...this.noteDesks.map((note) => ({ note, z: note.desk.y * TILE - 0.4 })),
      ...this.balloons.map((balloon) => ({ balloon, z: balloon.y - TILE })),
      ...this.mapCanvas.fronts.map((front) => ({ front, z: front.y + 2 * TILE - 1 })),
    ].sort((a, b2) => a.z - b2.z);
    for (const { p, front, pet, party, balloon, note } of scene) {
      if (note) { drawDeskNotes(b, note.desk, note.count, now); continue; }
      if (balloon) { drawSeasonBalloons(b, balloon, now); continue; }
      if (party) { drawParty(b, party, now); continue; }
      if (pet) { pet.draw(b, now); continue; }
      if (front) { b.drawImage(front.canvas, 0, front.y); continue; }
      const isOnline = p.npc || p.id === this.localId || this.online.has(p.id);
      const frame = p.walk > 0 ? 1 + (Math.floor(p.walk / (STEP_MS / 2)) % 2) : 0;
      const x = Math.round(drawX(p)), y = Math.round(drawY(p));
      drawCharacter(b, x, y, cleanFocus(p.focus) ? { ...p.look, phones: true } : p.look, p.dir, frame, isOnline ? 1 : 0.45, p.seat);
      if (p.npc) { drawNpcHands(b, x, y, p, now); continue; }
      if (p.item && isOnline) drawHeldItem(b, x, y, p.item, p.seat?.dir || p.dir, now, Boolean(p.seat));
      if (p.poof && now - p.poof < 450) drawPoof(b, x, y, (now - p.poof) / 450);
    }

    drawSeasonAir(b, this.theme, this._level(), now, this.weather);
    drawWeatherAir(b, this.weather, this._level(), now);
    if (now - this.skyAt > 5000) { this.sky = sky(); this.skyAt = now; }
    this.lighting.update(dt, list.filter((p) => !p.npc && (p.id === this.localId || this.online.has(p.id))));
    this.lighting.draw(b, this.sky, this._level(), list);
    if (this.strike) {
      const v = this.view, at = v ? { x: v.camX, y: v.camY, w: this.canvas.width / v.scale, h: this.canvas.height / v.scale } : { x: 0, y: 0, w: 0, h: 0 };
      if (!drawStrike(b, this.strike, this._level(), at, now)) this.strike = null;
    }

    if (this.radioOn && this._level().id === 'office') drawMusic(b, RADIO_AT, now);
    drawTwinkle(b, this.theme, now);
    for (const pet of this.pets) pet.drawHearts(b, now);

    if (this.areaMask) b.drawImage(this.areaMask, 0, 0);

    // Buffer → pantalla
    this._updateCamera(dt);
    const { ctx } = this;
    const { scale, camX, camY, level } = this.view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = level.bg;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    // sólo se dibuja el nivel actual
    ctx.setTransform(scale, 0, 0, scale, -camX * scale, -camY * scale);
    ctx.drawImage(this.buffer, level.X, level.Y, level.W, level.H, level.X, level.Y, level.W, level.H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Etiquetas a resolución de pantalla (texto nítido)
    const fontPx = Math.round(Math.min(16, Math.max(9, scale * 3.5 / this.dpr)) * this.dpr);
    const font = `${fontPx}px "Press Start 2P", monospace`;
    ctx.lineJoin = 'round';
    const bubbles = [];
    for (const p of list) {
      const isLocal = p.id === this.localId;
      const isOnline = isLocal || this.online.has(p.id);
      if (levelAt(p.x, p.y).id !== level.id) continue; // está en el otro nivel
      const cx = (drawX(p) + TILE / 2 - camX) * scale;
      // acariciando a una mascota que está arriba: que la burbuja no la tape
      const above = p.action && this.pets.some((t) => t.petted && t.state.y === p.y - 1 && Math.abs(t.state.x - p.x) <= 1);
      const top = (drawY(p) - 11 - (above ? 22 : p.seat?.dir === 'up' ? 5 : 0) - camY) * scale; // deja lugar para gorros y peinados altos
      if (cx < -200 || cx > this.canvas.width + 200 || top < -50 || top > this.canvas.height + 200) continue;

      if (p.npc) { // recepcionista: cartelito con su nombre, o la burbuja del saludo
        if (p.greet) bubbles.push({ p, cx, top, isLocal: false, greet: p.greet });
        else {
          ctx.font = font;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.lineWidth = Math.max(3, fontPx / 3);
          ctx.strokeStyle = '#000';
          ctx.strokeText(p.name, cx, top);
          ctx.fillStyle = '#8fd3c4';
          ctx.fillText(p.name, cx, top);
        }
        continue;
      }

      const status = isOnline ? this._statusFor(p, now) : null;
      if (status) {
        bubbles.push({ p, cx, top, isLocal, status });
        continue;
      }

      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = Math.max(3, fontPx / 3);
      ctx.strokeStyle = '#000';
      const state = isOnline && !p.npc ? shownState(cleanAvailability(p.avail), p.focus) : null;
      let nameY = top;
      if (state && (state.end || cleanAvailability(p.avail) !== 'available')) { // "Ocupado", "Ausente"... en un renglón más chico, debajo del nombre
        const { color } = state;
        const rows = state.end ? [state.end, state.short] : [state.label]; // de abajo hacia arriba
        ctx.font = `${Math.round(fontPx * 0.75)}px "Press Start 2P", monospace`;
        ctx.fillStyle = color;
        rows.forEach((text, i) => {
          const y = top - Math.round(fontPx * i);
          ctx.strokeText(text, cx, y);
          ctx.fillText(text, cx, y);
        });
        ctx.font = font;
        nameY = top - Math.round(fontPx * (rows.length + 0.1));
      }
      ctx.strokeText(p.name, cx, nameY);
      ctx.fillStyle = isLocal ? '#ffd166' : isOnline ? '#ffffff' : '#9a9a9a';
      ctx.fillText(p.name, cx, nameY);
      if (isOnline && p.place) { // 🏢 / 🏠 a la derecha del nombre
        const half = ctx.measureText(p.name).width / 2;
        ctx.font = `${Math.round(fontPx * 1.15)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(WORKPLACE[p.place].icon, cx + half + fontPx * 0.35, nameY + fontPx * 0.15);
        ctx.textAlign = 'center';
        ctx.font = font;
      }
      if (state) { // cuadradito de color a la izquierda del nombre
        const d = Math.round(fontPx * 0.6), o = Math.max(1, Math.round(fontPx / 6));
        const dx = Math.round(cx - ctx.measureText(p.name).width / 2 - d - fontPx * 0.5);
        const dy = Math.round(nameY - fontPx * 0.85);
        ctx.fillStyle = '#000';
        ctx.fillRect(dx - o, dy - o, d + 2 * o, d + 2 * o);
        ctx.fillStyle = state.color;
        ctx.fillRect(dx, dy, d, d);
      }

      if (!isOnline) { // durmiendo: "z"
        const t = (now / 600 + p.x) % 3;
        ctx.fillStyle = '#cdd6f4';
        ctx.fillText('z', cx + 5 * scale, top + 4 * scale - t * scale);
      }
    }

    // Mascotas durmiendo: "z"
    for (const pet of this.pets) {
      const at = pet.state;
      if (at.pose !== 'sleep' || pet.petted || pet.level !== level.id || (this.area && !this.area(at.x, at.y))) continue;
      const t = (now / 900) % 3;
      ctx.font = `${Math.round(fontPx * 0.8)}px "Press Start 2P", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = Math.max(3, fontPx / 3);
      ctx.strokeStyle = '#000';
      ctx.fillStyle = '#cdd6f4';
      const zx = (at.rx + 3 + t - camX) * scale, zy = (at.ry - 3 - t * 2 - camY) * scale;
      ctx.strokeText('z', zx, zy);
      ctx.fillText('z', zx, zy);
    }

    // Cartel "OCUPADO" sobre las puertas cerradas
    if (level.id === 'office') {
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, fontPx / 3);
      for (const r of LOCKABLE_ROOMS) {
        if (!this.locks.has(r.id)) continue;
        const dx = (r.door.x * TILE + TILE / 2 - camX) * scale;
        const dy = (r.door.y * TILE + 1 - camY) * scale; // cartel sobre el marco de la puerta
        ctx.strokeStyle = '#000';
        ctx.strokeText('OCUPADO', dx, dy);
        ctx.fillStyle = '#ff6b6b';
        ctx.fillText('OCUPADO', dx, dy);
      }
    }

    // Novedades sin leer en la cartelera
    if (this.boardNews && level.id === 'office') {
      const bx = ((BOARD.x + BOARD.w) * TILE - 2 - camX) * scale;
      const by = (BOARD.y * TILE - camY + Math.sin(now / 350)) * scale;
      const rad = fontPx * 0.95;
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.fillStyle = '#e63946';
      ctx.fill();
      ctx.lineWidth = Math.max(2, fontPx / 6);
      ctx.strokeStyle = '#000';
      ctx.stroke();
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(this.boardNews > 9 ? '+' : String(this.boardNews), bx, by + fontPx * 0.08);
    }

    // Aviso de interacción debajo del jugador local
    const me = this.players.get(this.localId);
    const prompt = this._promptFor(me);
    if (prompt) {
      drawPrompt(ctx, prompt, (drawX(me) + TILE / 2 - camX) * scale, (drawY(me) + 17 - camY) * scale, fontPx, this.dpr);
    }

    // "Escritorio de ..." del que se señala
    if (this.hoverDesk && now < this.hoverDesk.until && level.id === 'office') {
      const { desk } = this.hoverDesk;
      const d = this.desks?.get(desk.id);
      const owner = d && this.players.get(d.owner);
      if (owner) {
        const text = this.birthdays.has(d.owner) ? (d.mine ? '¡Feliz cumpleaños!' : `¡Hoy cumple años ${owner.name}!`)
          : d.mine ? 'Tu escritorio' : `Escritorio de ${owner.name}`;
        drawPrompt(ctx, text,
          ((desk.x + desk.w / 2) * TILE - camX) * scale, (desk.y * TILE + (desk.side === 'north' ? -8 : 8) - camY) * scale, fontPx, this.dpr);
      }
    }

    // Burbujas: el nombre va adentro. Si hay alguien justo a la izquierda con burbuja baja,
    // esta se dibuja más arriba para que no se pisen.
    const dots = '.'.repeat(Math.floor(now / 400) % 4);
    bubbles.sort((a, b2) => a.p.y - b2.p.y || a.p.x - b2.p.x);
    const lifted = new Set();
    for (const { p, cx, top, isLocal, status, greet } of bubbles) {
      const left = bubbles.find((o) => o.p.y === p.y && o.p.x === p.x - 1);
      const lift = left && !lifted.has(left.p.id) && top - fontPx * 7 > 0 ? fontPx * 3.2 : 0;
      if (lift) lifted.add(p.id);
      if (greet) {
        const title = `${p.name} · ${p.title}`;
        drawBubble(ctx, [
          { text: title, sizer: title, color: '#257179' },
          ...greet.lines.map((t) => ({ text: t, sizer: t, color: '#2b2d42' })),
        ], cx, top + fontPx * 0.6 - lift, fontPx, this.dpr, lift > 0);
        continue;
      }
      const name = p.place ? `${p.name} ${WORKPLACE[p.place].icon}` : p.name;
      drawBubble(ctx, [
        { text: name, sizer: name, color: isLocal ? '#b5179e' : '#3a0ca3', dot: shownState(cleanAvailability(p.avail), p.focus).color },
        status.animated
          ? { text: `${status.text}${dots}`, sizer: `${status.text}...`, color: '#2b2d42' }
          : { text: status.text, sizer: status.text, color: status.color ?? '#c1121f' },
        ...(status.more ? [{ text: status.more, sizer: status.more, color: status.color }] : []),
      ], cx, top + fontPx * 0.6 - lift, fontPx, this.dpr, lift > 0, status.progress);
    }

    // Emojis: el fijo al lado de la cabeza y las reacciones flotando hacia arriba
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of list) {
      if (p.npc || levelAt(p.x, p.y).id !== level.id) continue;
      const isOnline = p.id === this.localId || this.online.has(p.id);
      if (!isOnline) { p.reactions = null; continue; }
      const hx = (drawX(p) + TILE / 2 - camX) * scale;
      const hy = (drawY(p) + (p.seat ? 3 : 0) - camY) * scale; // altura de la cabeza
      if (p.emoji) {
        const size = Math.round(Math.max(12 * this.dpr, scale * 6));
        const bob = Math.sin(now / 500 + p.x) * scale * 0.5;
        ctx.font = `${size}px ${EMOJI_FONT}`;
        ctx.globalAlpha = 1;
        ctx.fillText(p.emoji, hx + scale * 10, hy - scale * 1 + bob);
      }
      if (p.sharing) { // compartiendo pantalla: monitor del otro lado de la cabeza
        const size = Math.round(Math.max(12 * this.dpr, scale * 6));
        ctx.font = `${size}px ${EMOJI_FONT}`;
        ctx.fillText('🖥️', hx - scale * 10, hy - scale * 1);
      }
      if (p.inCall) { // en una videollamada (arriba del monitor si además comparte)
        const size = Math.round(Math.max(12 * this.dpr, scale * 6));
        ctx.font = `${size}px ${EMOJI_FONT}`;
        ctx.fillText('📞', hx - scale * 10, hy + scale * (p.sharing ? 7 : -1));
      }
      if (p.reactions?.length) {
        p.reactions = p.reactions.filter((r) => now - r.start < REACTION_MS);
        for (const r of p.reactions) {
          const t = (now - r.start) / REACTION_MS; // 0 → 1
          const pop = t < 0.12 ? 0.6 + (t / 0.12) * 0.6 : t < 0.2 ? 1.2 - ((t - 0.12) / 0.08) * 0.2 : 1;
          const size = Math.round(Math.max(16 * this.dpr, scale * 9) * pop);
          ctx.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
          ctx.font = `${size}px ${EMOJI_FONT}`;
          const wobble = Math.sin(t * Math.PI * 4) * scale * 1.2;
          ctx.fillText(r.emoji, hx + (r.dx + wobble / scale) * scale, hy - scale * (6 + t * 22));
        }
        ctx.globalAlpha = 1;
      }
    }
  }
}

// Burbuja de diálogo pixelada con varias líneas (y barra de progreso opcional).
// `sizer` fija el ancho de cada línea para que la burbuja no "baile" con los puntos animados.
// `longTail` alarga la colita cuando la burbuja está elevada.
function drawBubble(ctx, lines, cx, bottom, fontPx, dpr, longTail = false, progress = null) {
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
function drawPrompt(ctx, text, cx, top, fontPx, dpr) {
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

// Dónde se dibuja: la posición en el mapa más el corrimiento del asiento
const drawX = (p) => p.rx + (p.ox ?? 0);
const drawY = (p) => p.ry + (p.oy ?? 0);

// Sentado detrás de un escritorio o mesa: va por delante del mueble, para que se vea lo que tiene en la mano
// (las piernas ya las recorta drawCharacter)
const sitsBehindTable = (seat) => seat?.dir === 'down' && (seat.kind === 'work' || seat.kind === 'meeting');

// Destellos al aparecer con el atajo "Ir a..."
// Manos de la recepcionista: tipeando sobre el escritorio, o saludando con la mano
function drawNpcHands(c, x, y, n, now) {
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
function drawLockedDoor(c, tx, ty, now) {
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

function drawPoof(c, x, y, t) {
  const r = 4 + t * 9;
  c.fillStyle = `rgba(255, 241, 168, ${1 - t})`;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    c.fillRect(Math.round(x + 8 + Math.cos(a) * r), Math.round(y + 6 + Math.sin(a) * r * 0.8), 2, 2);
  }
}

function approach(v, target, step) {
  if (v < target) return Math.min(target, v + step);
  if (v > target) return Math.max(target, v - step);
  return v;
}
