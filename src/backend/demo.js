// Adaptador "demo": AUNARA entera dentro del navegador, sin servidor (VITE_BACKEND=demo).
//
// Sirve para probarla o mostrarla sin instalar nada, y como ejemplo de un backend que cumple el contrato
// (src/backend/contract.js) sin Supabase. Los datos se guardan en el IndexedDB del navegador (que ordena las
// escrituras de varias pestañas, así no se pisan) y las pestañas se hablan con BroadcastChannel: abriendo dos
// pestañas con dos usuarios distintos se ven en vivo.
//
// NO es seguro ni compartido: cada navegador tiene su propia oficina y cualquiera puede tocar los datos.
// Repite las reglas de la base (supabase/migrations/...sql) para que se comporte igual, no para proteger nada.
// Para empezar de cero: borrar la base "aunara-demo" de IndexedDB (o los datos del sitio).
import catalogSql from '../../supabase/migrations/20261226000000_aunara.sql?raw';
import { DESKS, SPAWN, roomAt, seatAt, zoneAt } from '../game/map.js';
import { validMeetings } from '../meetings.js';
import { every } from '../ticker.js';
import { ok, fail } from './contract.js';

const SESSION = 'aunara.demo.session'; // por pestaña: cada una puede ser otra persona
const GUEST = 'aunara.demo.guest';
const TAB = Math.random().toString(36).slice(2);
const PASSWORD = 'demo1234';
const TZ = 'America/Argentina/Buenos_Aires';
const MIN = 60000;

const now = () => new Date().toISOString();
const dayAR = (daysAgo = 0) => new Date(Date.now() - daysAgo * 86400000).toLocaleDateString('en-CA', { timeZone: TZ });
const dayStartAR = () => new Date(`${dayAR()}T00:00:00-03:00`).getTime();
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
const uid = (prefix) => `${prefix}-${hex(6)}`;
const LOOK = ['gender', 'color', 'hair_color', 'skin_tone', 'hair_style', 'shirt_style', 'accessory'];
const HEX = /^#[0-9a-fA-F]{6}$/;

// El catálogo de ropa y objetos sale del mismo archivo SQL que usa Supabase: una sola lista para los dos
const CATALOG = [...catalogSql.matchAll(/\(\s*'(hair|shirt|accessory|desk_item|desk_mat)',\s*'([a-z0-9_]+)',\s*'((?:[^']|'')*)',\s*'(\w+)',\s*(\d+),\s*(null|'\w+'),\s*(\d+)\)/g)]
  .map(([, kind, id, name, requirement, value, zone, sort]) => ({
    kind, id, name: name.replace(/''/g, "'"), requirement, req_value: Number(value), req_zone: zone === 'null' ? null : zone.slice(1, -1), sort: Number(sort),
  }));

// ---------- Datos de arranque ----------
const PEOPLE = [
  { name: 'Ana', email: 'ana@demo.aunara', role: 'admin', gender: 'female', color: '#e74c3c', hair_color: '#2b1d0e', skin_tone: '#f1c27d', hair_style: 'long' },
  { name: 'Leo', email: 'leo@demo.aunara', gender: 'male', color: '#38b764', hair_color: '#a0522d', skin_tone: '#e0ac69' },
  { name: 'Sofi', email: 'sofi@demo.aunara', gender: 'female', color: '#9b59b6', hair_color: '#e8c170', skin_tone: '#ffdbac', hair_style: 'long' },
  { name: 'Martín', email: 'martin@demo.aunara', gender: 'male', color: '#3498db', hair_color: '#111111', skin_tone: '#c68642' },
];

function seed() {
  const db = {
    users: [], profiles: [], stats: [], desks: DESKS.map((d, i) => ({ id: d.id, open: d.open, sort: i, owner: null, seat_x: d.seat.x, seat_y: d.seat.y })),
    desk_setups: [], chat_messages: [], desk_notes: [], daily_notes: [], announcements: [], birthdays: [], room_locks: [],
    visits: [], guests: [], settings: { cat: true, dog: true, theme: 'neutral', teams: false, meetings: {} }, seq: { chat: 0, note: 0, ann: 0 },
  };
  PEOPLE.forEach((p) => {
    const id = addPerson(db, {
      email: p.email, password: PASSWORD, display_name: p.name, role: p.role ?? 'employee', gender: p.gender,
      color: p.color, hair_color: p.hair_color, skin_tone: p.skin_tone, hair_style: p.hair_style ?? 'short',
    });
    // Cada uno arranca sentado en su escritorio, así la oficina no amanece con todos apilados en la entrada
    const desk = db.desks.find((d) => d.owner === id);
    const profile = db.profiles.find((x) => x.id === id);
    if (desk) Object.assign(profile, { x: desk.seat_x, y: desk.seat_y, direction: seatAt(desk.seat_x, desk.seat_y)?.dir ?? 'down' });
  });
  db.announcements.push({
    id: ++db.seq.ann, author: db.profiles[0].id, title: '¡Bienvenidos a la demo de AUNARA!', pinned: true, expires_on: null, created_at: now(),
    body: 'Todo pasa dentro de tu navegador. Abrí otra pestaña, entrá con otro usuario y se van a ver en vivo.',
  });
  return db;
}

function addPerson(db, f) {
  const id = uid('demo');
  db.users.push({ id, email: f.email, password: f.password, sessions: 0 });
  db.profiles.push({
    id, email: f.email, display_name: f.display_name, role: f.role, color: f.color, hair_color: f.hair_color, skin_tone: f.skin_tone,
    gender: f.gender, hair_style: f.hair_style ?? (f.gender === 'female' ? 'long' : 'short'), shirt_style: 'plain', accessory: 'none',
    x: f.x ?? SPAWN.x, y: f.y ?? SPAWN.y, direction: 'down', created_at: now(), updated_at: now(),
  });
  db.stats.push({ user_id: id, steps: 0, coffees: 0, days_active: 0, last_active_date: null, visited_meeting: false, visited_kitchen: false, last_move_at: null, last_coffee_at: null });
  const free = db.desks.filter((d) => d.open && !d.owner).sort((a, b) => a.sort - b.sort)[0];
  if (free) free.owner = id; // si no queda ninguno libre, entra sin escritorio
  return id;
}

// ---------- Guardado (IndexedDB) ----------
// Cada operación es una transacción: lee la oficina, la cambia y la guarda. IndexedDB las hace de a una aunque
// vengan de varias pestañas, así nunca se guarda una copia vieja encima de un cambio de otra.
let opened = null;
const idb = () => (opened ??= new Promise((resolve, reject) => {
  const req = indexedDB.open('aunara-demo', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('office');
  req.onsuccess = () => {
    req.result.onversionchange = () => req.result.close(); // otra pestaña la está borrando ("Empezar de cero")
    resolve(req.result);
  };
  req.onerror = () => reject(req.error);
}));

// "Empezar de cero": borra la oficina y lo que la app guardó en este navegador, en todas las pestañas.
// Sólo las claves de AUNARA: en un hosting compartido (como github.io) puede haber otras páginas.
async function resetAll() {
  dbBus.postMessage({ reset: true });
  (await opened)?.close();
  await new Promise((done) => {
    const req = indexedDB.deleteDatabase('aunara-demo');
    req.onsuccess = req.onerror = req.onblocked = () => done();
  });
  for (const store of [localStorage, sessionStorage]) {
    Object.keys(store).filter((k) => k.startsWith('aunara.')).forEach((k) => store.removeItem(k));
  }
  location.reload();
}
let queue = null; // avisos de cambios de la transacción en curso: salen recién cuando quedó guardada
async function run(mode, fn) {
  const store = await idb();
  return new Promise((resolve, reject) => {
    const t = store.transaction('office', mode);
    const office = t.objectStore('office');
    let out, sent = [];
    const get = office.get('db');
    get.onsuccess = () => {
      const db = get.result ?? seed();
      queue = [];
      try { out = fn(db); } finally { sent = queue; queue = null; }
      if (mode === 'readwrite') office.put(db, 'db');
    };
    t.oncomplete = () => { sent.forEach(send); resolve(out); };
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}
let seeded = null;
const ready = () => (seeded ??= run('readwrite', () => null)); // la primera vez crea la oficina de ejemplo
const read = async () => { await ready(); return run('readonly', (db) => db); };
const tx = async (fn) => { await ready(); return run('readwrite', fn); };

// ---------- Avisos de cambios (live.changes) entre pestañas ----------
const dbBus = new BroadcastChannel('aunara.demo.db');
const listeners = new Set();
const deliver = (msg) => {
  if (msg.reset) { sessionStorage.removeItem(SESSION); location.reload(); return; }
  if (msg.end && msg.end.user === session() && msg.end.tab !== TAB) { signOutHere(); return; }
  if (msg.table) listeners.forEach((l) => l(msg));
};
dbBus.onmessage = ({ data }) => deliver(data);
const send = (msg) => {
  dbBus.postMessage(msg);
  queueMicrotask(() => deliver(msg));
};
const emit = (table, type, row, old = null) => {
  const msg = { table, type, new: row ? structuredClone(row) : {}, old: old ? structuredClone(old) : {} };
  if (queue) queue.push(msg); else send(msg);
};
const endSessions = (user, exceptThisTab) => {
  const msg = { end: { user, tab: exceptThisTab ? TAB : null } };
  dbBus.postMessage(msg);
  if (!exceptThisTab && user === session()) queueMicrotask(signOutHere);
};

// Lo que puede ver cada uno (en Supabase lo decide RLS)
function visible(table, row, me) {
  if (table === 'chat_messages') return !row.recipient || row.sender === me || row.recipient === me;
  if (table === 'desk_notes') return row.sender === me || row.recipient === me || !row.body; // sin texto: sólo la marca
  return true;
}

// ---------- Sesión ----------
const session = () => sessionStorage.getItem(SESSION);
const authListeners = new Set();
const userOf = (db, id) => {
  const u = db.users.find((x) => x.id === id);
  return u ? { id: u.id, email: u.email } : null;
};
const tellAuth = async () => {
  const user = userOf(await read(), session());
  authListeners.forEach((cb) => cb(user));
};
function signOutHere() {
  if (!session()) return;
  sessionStorage.removeItem(SESSION);
  tellAuth();
}

const me = (db) => {
  const id = session();
  return id && db.profiles.some((p) => p.id === id) ? id : null;
};
const isAdmin = (db, id) => db.profiles.find((p) => p.id === id)?.role === 'admin';
const statsOf = (db, id) => db.stats.find((s) => s.user_id === id);

function unlocked(db, id, kind, item) {
  const c = CATALOG.find((x) => x.kind === kind && x.id === item);
  const s = statsOf(db, id);
  if (!c) return false;
  switch (c.requirement) {
    case 'free': return true;
    case 'steps': return (s?.steps ?? 0) >= c.req_value;
    case 'coffee': return (s?.coffees ?? 0) >= c.req_value;
    case 'days': return (s?.days_active ?? 0) >= c.req_value;
    case 'zone': return Boolean(c.req_zone === 'meeting' ? s?.visited_meeting : s?.visited_kitchen);
    default: return false;
  }
}

// Mismas cuentas que track_movement() en la base: pasos con tope por tiempo, zonas visitadas y cafés
function trackMovement(db, id, from, to) {
  const s = statsOf(db, id);
  const dist = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
  if (!s || !dist) return;
  const since = s.last_move_at ? Date.now() - Date.parse(s.last_move_at) : 3600000;
  const allowed = Math.min(60, Math.floor(since / 120) + 1);
  const atCoffee = (to.x === 46 || to.x === 47) && to.y === 16;
  const coffeeOk = atCoffee && (!s.last_coffee_at || Date.now() - Date.parse(s.last_coffee_at) > MIN);
  s.steps += Math.min(dist, allowed);
  s.last_move_at = now();
  s.visited_meeting ||= to.x >= 37 && to.x <= 56 && to.y >= 1 && to.y <= 10;
  s.visited_kitchen ||= to.x >= 37 && to.x <= 56 && to.y >= 15 && to.y <= 24;
  if (coffeeOk) { s.coffees += 1; s.last_coffee_at = now(); }
}

// Con la puerta cerrada no se entra ni se sale, y en la silla de otro no se sienta nadie
function blocked(db, id, from, to) {
  const a = roomAt(from.x, from.y)?.id ?? null, b = roomAt(to.x, to.y)?.id ?? null;
  if (a !== b && db.room_locks.some((l) => l.room === a || l.room === b)) return true;
  return db.desks.some((d) => d.seat_x === to.x && d.seat_y === to.y && d.owner && d.owner !== id);
}

const pickProfile = (p) => ({ ...p });

// ---------- Canal en vivo con BroadcastChannel ----------
const STALE_MS = 15000;
function liveChannel(name, { presenceKey } = {}) {
  const bus = new BroadcastChannel(`aunara.demo.live.${name}`);
  const handlers = new Map();
  const peers = new Map(); // id -> { meta, at }
  let onPresence = null, mine = null, opened = false, stopBeat = null;
  const sync = () => {
    if (!onPresence) return;
    const state = Object.fromEntries([...peers].map(([id, p]) => [id, p.meta]));
    if (presenceKey && mine) state[presenceKey] = mine;
    onPresence(state);
  };
  const announce = () => { if (opened && presenceKey && mine) bus.postMessage({ t: 'p', id: presenceKey, meta: mine }); };
  const bye = () => { if (presenceKey) bus.postMessage({ t: 'bye', id: presenceKey }); };
  bus.onmessage = ({ data: m }) => {
    if (!opened) return;
    if (m.t === 'b') handlers.get(m.event)?.forEach((cb) => cb(structuredClone(m.payload)));
    else if (m.t === 'p') { peers.set(m.id, { meta: m.meta, at: Date.now() }); sync(); }
    else if (m.t === 'bye') { if (peers.delete(m.id)) sync(); }
    else if (m.t === 'hi') announce();
  };
  window.addEventListener('pagehide', bye);
  return {
    on(event, cb) { handlers.set(event, [...(handlers.get(event) ?? []), cb]); return this; },
    onPresence(cb) { onPresence = cb; return this; },
    async open(onStatus) {
      opened = true;
      bus.postMessage({ t: 'hi' });
      stopBeat = every(5000, () => {
        announce();
        const t = Date.now();
        let gone = false;
        for (const [id, p] of peers) if (t - p.at > STALE_MS) { peers.delete(id); gone = true; }
        if (gone) sync();
      });
      onStatus?.('online');
      sync();
    },
    send(event, payload) { if (opened) bus.postMessage({ t: 'b', event, payload }); },
    track(state) { mine = structuredClone(state); announce(); sync(); },
    close() {
      bye();
      opened = false;
      stopBeat?.();
      window.removeEventListener('pagehide', bye);
      bus.close();
    },
  };
}

// ---------- El backend ----------
export function createDemoBackend() {
  // Operaciones de la persona conectada: asMember cambia datos, asReader sólo lee
  const member = (mode) => (fn) => async (...args) => {
    await ready();
    return run(mode, (db) => {
      const id = me(db);
      return id ? fn(db, id, ...args) : fail('No autenticado');
    });
  };
  const asMember = member('readwrite');
  const asReader = member('readonly');

  return {
    id: 'demo',
    configured: true,
    // Optativo en el contrato: la pantalla de entrada muestra un botón por persona y "Empezar de cero"
    demo: {
      people: PEOPLE.map(({ name, email, role, ...look }) => ({ name, email, admin: role === 'admin', look })),
      password: PASSWORD,
      reset: resetAll,
    },

    auth: {
      async session() { return userOf(await read(), session()); },
      onChange(cb) { authListeners.add(cb); return () => authListeners.delete(cb); },
      async signIn(email, password) {
        const db = await read();
        const u = db.users.find((x) => x.email === email.toLowerCase());
        if (!u || u.password !== password || !db.profiles.some((p) => p.id === u.id)) return fail('Email o contraseña incorrectos', 'invalid_credentials');
        sessionStorage.setItem(SESSION, u.id);
        tellAuth();
        return ok();
      },
      async signInWith() { return fail('En la demo se entra eligiendo una persona.'); },
      async signOut() { signOutHere(); return ok(); },
      async changePassword({ email, current, next, signOutOthers }) {
        const r = await tx((db) => {
          const u = db.users.find((x) => x.id === session() && x.email === email);
          if (!u || u.password !== current) return fail('La contraseña actual no es correcta.', 'invalid_credentials');
          if (current === next) return fail('La nueva tiene que ser distinta de la actual.', 'same_password');
          if (next.length < 8 || /^(.)\1+$|^(12345678|password|contraseña|aunara)/i.test(next)) return fail('Es muy fácil de adivinar.', 'weak_password');
          u.password = next;
          return ok(u.id);
        });
        if (r.error) return r;
        if (signOutOthers) endSessions(r.data, true);
        return ok();
      },
    },

    admin: {
      createEmployee: asMember((db, id, f) => {
        if (!isAdmin(db, id)) return fail('Sólo los administradores pueden hacer esto');
        const email = String(f.email ?? '').trim().toLowerCase();
        const name = String(f.display_name ?? '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Email inválido');
        if (String(f.password ?? '').length < 6) return fail('La contraseña debe tener al menos 6 caracteres');
        if (name.length < 1 || name.length > 32) return fail('El nombre debe tener entre 1 y 32 caracteres');
        if (![f.color, f.hair_color, f.skin_tone].every((c) => HEX.test(c))) return fail('Color inválido');
        if (db.users.some((u) => u.email === email)) return fail('Ya existe un usuario con ese email');
        const gender = f.gender === 'female' ? 'female' : 'male';
        const newId = addPerson(db, { ...f, email, display_name: name, gender, role: f.role === 'admin' ? 'admin' : 'employee' });
        const profile = db.profiles.find((p) => p.id === newId);
        emit('profiles', 'INSERT', profile);
        emit('desks', 'UPDATE', db.desks.find((d) => d.owner === newId) ?? null);
        return ok(pickProfile(profile));
      }),
      deleteEmployee: asMember((db, id, target) => {
        if (!isAdmin(db, id)) return fail('Sólo los administradores pueden hacer esto');
        if (target === id) return fail('No podés eliminar tu propio usuario');
        const old = db.profiles.find((p) => p.id === target);
        if (!old) return fail('No existe ese empleado');
        db.users = db.users.filter((u) => u.id !== target);
        db.profiles = db.profiles.filter((p) => p.id !== target);
        db.stats = db.stats.filter((s) => s.user_id !== target);
        db.desk_setups = db.desk_setups.filter((s) => s.user_id !== target);
        db.birthdays = db.birthdays.filter((b) => b.user_id !== target);
        db.room_locks = db.room_locks.filter((l) => l.locked_by !== target);
        db.daily_notes = db.daily_notes.filter((n) => n.user_id !== target);
        db.chat_messages = db.chat_messages.filter((m) => m.sender !== target && m.recipient !== target);
        db.desk_notes = db.desk_notes.filter((n) => n.sender !== target && n.recipient !== target);
        db.desks.forEach((d) => { if (d.owner === target) d.owner = null; });
        db.visits.forEach((v) => { if (v.host === target) v.host = null; });
        emit('profiles', 'DELETE', null, { id: target });
        emit('desks', 'UPDATE', null);
        endSessions(target, false);
        return ok({ ok: true });
      }),
      async warnings() { return ok([]); },
      setPassword: asMember((db, id, target, password, { endSessions: end = true } = {}) => {
        if (!isAdmin(db, id)) return fail('Sólo los administradores pueden hacer esto');
        if (target === id) return fail('Para cambiar la tuya, tocá tu nombre arriba a la derecha');
        if (password.length < 8) return fail('La contraseña debe tener al menos 8 caracteres');
        if (password.length > 72) return fail('La contraseña puede tener hasta 72 caracteres');
        const u = db.users.find((x) => x.id === target);
        if (!u) return fail('No existe ese empleado');
        u.password = password;
        if (end) endSessions(target, false);
        return ok({ warning: '' });
      }),
    },

    profiles: {
      async list() { return ok((await read()).profiles.map(pickProfile).sort((a, b) => a.display_name.localeCompare(b.display_name))); },
      async get(id) { return ok((await read()).profiles.find((p) => p.id === id) ?? null); },
      update: asMember((db, id, target, changes) => {
        const p = db.profiles.find((x) => x.id === target);
        const admin = isAdmin(db, id);
        if (!p || (target !== id && !admin)) return fail('No se pudo guardar');
        for (const k of LOOK) {
          if (!(k in changes) || changes[k] === p[k]) continue;
          const kind = { hair_style: 'hair', shirt_style: 'shirt', accessory: 'accessory' }[k];
          if (kind && !admin && !unlocked(db, id, kind, changes[k])) return fail(`"${changes[k]}" todavía está bloqueado`);
          if (['color', 'hair_color', 'skin_tone'].includes(k) && !HEX.test(changes[k])) return fail('Color inválido');
          p[k] = changes[k];
        }
        p.updated_at = now();
        emit('profiles', 'UPDATE', p);
        return ok(pickProfile(p));
      }),
      savePosition: asMember((db, id, target, { x, y, dir }) => {
        const p = db.profiles.find((q) => q.id === target);
        if (!p || target !== id) return fail('No se pudo guardar la posición');
        const to = { x, y };
        if (blocked(db, id, p, to)) return ok(); // se queda donde estaba, como en la base
        trackMovement(db, id, p, to);
        Object.assign(p, { x, y, direction: dir });
        return ok();
      }),
      teleport: asMember((db, id, { x, y, dir }) => {
        const p = db.profiles.find((q) => q.id === id);
        if (blocked(db, id, p, { x, y })) return ok();
        Object.assign(p, { x, y, direction: dir });
        const s = statsOf(db, id);
        if (s) s.last_move_at = now(); // no suma pasos
        return ok();
      }),
      checkin: asMember((db, id) => {
        const s = statsOf(db, id);
        const today = new Date().toISOString().slice(0, 10);
        if (s && (!s.last_active_date || s.last_active_date < today)) { s.days_active += 1; s.last_active_date = today; }
        return ok();
      }),
    },

    unlocks: {
      async catalog() { return ok(CATALOG.map((c) => ({ ...c }))); },
      mine: asReader((db, id) => ok(CATALOG.filter((c) => unlocked(db, id, c.kind, c.id)).map(({ kind, id: item }) => ({ kind, id: item })))),
      async stats(id) { return ok(statsOf((await read()), id) ?? null); },
    },

    rooms: {
      async locks() { return ok((await read()).room_locks.map(({ room, locked_by }) => ({ room, locked_by }))); },
      lock: asMember((db, id, room) => {
        const p = db.profiles.find((q) => q.id === id);
        if (roomAt(p.x, p.y)?.id !== room) return fail('Tenés que estar adentro de la sala para cerrar la puerta');
        if (db.room_locks.some((l) => l.room === room)) return fail('La sala ya está ocupada');
        const row = { room, locked_by: id, locked_at: now() };
        db.room_locks.push(row);
        emit('room_locks', 'INSERT', row);
        return ok();
      }),
      unlock: asMember((db, id, room) => {
        const p = db.profiles.find((q) => q.id === id);
        const lock = db.room_locks.find((l) => l.room === room);
        if (!lock) return ok();
        if (lock.locked_by !== id && roomAt(p.x, p.y)?.id !== room && !isAdmin(db, id)) return fail('Sólo puede liberarla quien está adentro');
        db.room_locks = db.room_locks.filter((l) => l !== lock);
        emit('room_locks', 'DELETE', null, lock);
        return ok();
      }),
    },

    chat: {
      load: asReader((db, id) => {
        const start = dayStartAR();
        const general = db.chat_messages.filter((m) => !m.recipient && Date.parse(m.created_at) >= start).slice(-200);
        const direct = db.chat_messages.filter((m) => m.recipient && (m.sender === id || m.recipient === id)).slice(-1000);
        return ok([...general, ...direct]);
      }),
      send: asMember((db, id, { sender, recipient, body }) => {
        const text = String(body ?? '').trim();
        if (sender !== id) return fail('No se pudo mandar');
        if (text.length < 1 || text.length > 500) return fail('El mensaje tiene que tener entre 1 y 500 caracteres');
        if (recipient && (recipient === id || !db.profiles.some((p) => p.id === recipient))) return fail('No se pudo mandar');
        const recent = db.chat_messages.filter((m) => m.sender === id && Date.now() - Date.parse(m.created_at) < 10000).length;
        if (recent >= 8) return fail('Estás mandando mensajes muy rápido. Esperá unos segundos.');
        const row = { id: ++db.seq.chat, sender: id, recipient: recipient ?? null, body: text, created_at: now(), read_at: null };
        db.chat_messages.push(row);
        emit('chat_messages', 'INSERT', row);
        return ok({ ...row });
      }),
      markRead: asMember((db, id, peer) => {
        for (const m of db.chat_messages) {
          if (m.recipient === id && m.sender === peer && !m.read_at) { m.read_at = now(); emit('chat_messages', 'UPDATE', m); }
        }
        return ok();
      }),
    },

    desks: {
      async load() {
        const db = await read();
        return ok({ desks: db.desks.filter((d) => d.owner).map(({ id, owner }) => ({ id, owner })), setups: db.desk_setups.map((s) => ({ ...s })) });
      },
      async mySetup(id) { return ok((await read()).desk_setups.find((s) => s.user_id === id) ?? null); },
      saveSetup: asMember((db, id, { left, right, mat }) => {
        const admin = isAdmin(db, id);
        for (const [kind, item] of [['desk_item', left], ['desk_item', right], ['desk_mat', mat]]) {
          if (!CATALOG.some((c) => c.kind === kind && c.id === item)) return fail('Ese objeto no existe');
          if (!admin && !unlocked(db, id, kind, item)) return fail('Ese objeto todavía está bloqueado');
        }
        const row = { user_id: id, left_item: left, right_item: right, mat };
        db.desk_setups = [...db.desk_setups.filter((s) => s.user_id !== id), row];
        emit('desk_setups', 'UPDATE', row);
        return ok();
      }),
      claim: asMember((db, id, deskId, target = id) => {
        const admin = isAdmin(db, id);
        if (!admin && (target !== id || !deskId)) return fail('Sólo un admin puede asignar escritorios');
        if (deskId) {
          const d = db.desks.find((x) => x.id === deskId);
          if (!d) return fail('Ese escritorio no existe');
          if (d.owner === target) return ok();
          if (d.owner) return fail('Ese escritorio ya es de otra persona');
          if (!d.open && !admin) return fail('Los escritorios de las oficinas los asigna un admin');
        }
        db.desks.forEach((d) => { if (d.owner === target) d.owner = null; });
        const d = db.desks.find((x) => x.id === deskId);
        if (d) d.owner = target;
        emit('desks', 'UPDATE', d ?? null);
        return ok();
      }),
    },

    dailyNotes: {
      async list(since) { return ok((await read()).daily_notes.filter((n) => n.day >= since).sort((a, b) => b.day.localeCompare(a.day))); },
      set: asMember((db, id, body) => {
        const clean = String(body ?? '').replace(/\s+/g, ' ').trim();
        if (clean.length > 140) return fail('El parte puede tener hasta 140 caracteres');
        const today = dayAR();
        db.daily_notes = db.daily_notes.filter((n) => !(n.user_id === id && (n.day === today || n.day < dayAR(30))));
        if (clean) db.daily_notes.push({ user_id: id, day: today, body: clean, updated_at: now() });
        emit('daily_notes', 'UPDATE', { user_id: id, day: today });
        return ok();
      }),
    },

    deskNotes: {
      marks: asReader((db) => {
        const counts = new Map();
        db.desk_notes.forEach((n) => counts.set(n.recipient, (counts.get(n.recipient) ?? 0) + 1));
        return ok([...counts].map(([recipient, notes]) => ({ recipient, notes })));
      }),
      mine: asReader((db, id, target) => ok(target === id
        ? db.desk_notes.filter((n) => n.recipient === id).map(({ id: noteId, sender, body, created_at }) => ({ id: noteId, sender, body, created_at }))
        : [])),
      leave: asMember((db, id, to, body) => {
        const clean = String(body ?? '').trim();
        if (!to || to === id || !db.profiles.some((p) => p.id === to)) return fail('No se puede dejar esa notita');
        if (clean.length < 1 || clean.length > 200) return fail('La notita tiene que tener entre 1 y 200 caracteres');
        db.desk_notes = db.desk_notes.filter((n) => Date.now() - Date.parse(n.created_at) < 30 * 86400000);
        if (db.desk_notes.filter((n) => n.recipient === to && n.sender === id).length >= 3) return fail('Ya le dejaste 3 notitas: esperá a que las lea');
        if (db.desk_notes.filter((n) => n.recipient === to).length >= 12) return fail('Su escritorio está lleno de notitas');
        const row = { id: ++db.seq.note, sender: id, recipient: to, body: clean, created_at: now() };
        db.desk_notes.push(row);
        emit('desk_notes', 'INSERT', row);
        return ok(row.id);
      }),
      remove: asMember((db, id, noteId) => {
        const n = db.desk_notes.find((x) => x.id === noteId && (x.recipient === id || x.sender === id));
        if (n) { db.desk_notes = db.desk_notes.filter((x) => x !== n); emit('desk_notes', 'DELETE', null, { id: n.id }); }
        return ok();
      }),
    },

    board: {
      async load(joinedSince) {
        const db = await read();
        return ok({
          announcements: [...db.announcements].sort((a, b) => b.id - a.id),
          birthdays: db.birthdays.map((b) => ({ ...b })),
          joined: db.profiles.filter((p) => p.created_at >= joinedSince).map(({ id, created_at }) => ({ id, created_at }))
            .sort((a, b) => b.created_at.localeCompare(a.created_at)),
        });
      },
      saveAnnouncement: asMember((db, id, annId, row) => {
        if (!isAdmin(db, id)) return ok([]); // como RLS: no falla, pero no guarda nada
        const title = String(row.title ?? '').trim(), body = String(row.body ?? '');
        if (title.length < 1 || title.length > 80 || body.length > 600) return fail('El título va de 1 a 80 caracteres y el texto hasta 600');
        let a = annId ? db.announcements.find((x) => x.id === annId) : null;
        if (annId && !a) return ok([]);
        if (!a) { a = { id: ++db.seq.ann, author: id, created_at: now() }; db.announcements.push(a); }
        Object.assign(a, { title, body, pinned: Boolean(row.pinned), expires_on: row.expires_on || null });
        emit('announcements', annId ? 'UPDATE' : 'INSERT', a);
        return ok([{ id: a.id }]);
      }),
      deleteAnnouncement: asMember((db, id, annId) => {
        if (!isAdmin(db, id)) return ok();
        db.announcements = db.announcements.filter((a) => a.id !== annId);
        emit('announcements', 'DELETE', null, { id: annId });
        return ok();
      }),
      setBirthday: asMember((db, id, userId, month, day) => {
        if (userId !== id) return fail('Sólo podés cargar tu cumpleaños');
        const last = new Date(Date.UTC(2024, month, 0)).getUTCDate();
        if (month < 1 || month > 12 || day < 1 || day > last) return fail('Fecha inválida');
        db.birthdays = [...db.birthdays.filter((b) => b.user_id !== id), { user_id: id, month, day }];
        emit('birthdays', 'UPDATE', { user_id: id, month, day });
        return ok();
      }),
      clearBirthday: asMember((db, id, userId) => {
        if (userId !== id) return fail('Sólo podés quitar tu cumpleaños');
        db.birthdays = db.birthdays.filter((b) => b.user_id !== id);
        emit('birthdays', 'DELETE', null, { user_id: id });
        return ok();
      }),
    },

    settings: {
      async get() { return ok({ meetings: {}, ...(await read()).settings }); },
      update: asMember((db, id, changes) => {
        if (!isAdmin(db, id)) return ok([]);
        const allowed = Object.fromEntries(Object.entries(changes).filter(([k]) => ['cat', 'dog', 'theme', 'teams', 'meetings'].includes(k)));
        if (allowed.meetings && !validMeetings(allowed.meetings)) return fail('Hay un enlace de reunión que no sirve');
        Object.assign(db.settings, allowed);
        emit('office_settings', 'UPDATE', db.settings);
        return ok([{ id: true }]);
      }),
    },

    // La demo no manda nada afuera del navegador: sólo se puede probar el botón "Abrir en Teams"
    teams: {
      status: asReader((db, id) => (isAdmin(db, id) ? ok({ configured: false, announcements: true, birthdays: true }) : fail('Sólo un admin puede verlo'))),
      save: async () => fail('En la demo no se mandan avisos a Teams'),
      test: async () => fail('En la demo no se mandan avisos a Teams'),
    },

    visits: (() => {
      const activeVisit = (v) => Boolean(v.host) && !v.ended_at && Date.parse(v.expires_at) > Date.now();
      return {
        list: asReader((db) => ok({
          visits: db.visits.filter(activeVisit).map(({ token, ...v }) => v).sort((a, b) => b.created_at.localeCompare(a.created_at)),
          guests: db.guests.filter((g) => !g.left_at).map(({ user_id, visit_id, name, color, gender, zone }) => ({ user_id, visit_id, name, color, gender, zone })),
        })),
        create: asMember((db, id, { name, room, hours }) => {
          if (!Number.isInteger(hours) || hours < 1 || hours > 168) return fail('El link puede durar entre 1 hora y 7 días');
          if (!String(name ?? '').trim()) return fail('Falta el nombre');
          if (db.visits.filter((v) => v.host === id && activeVisit(v)).length >= 10) return fail('Ya tenés 10 links activos: terminá alguno antes de crear otro');
          const v = { id: uid('visit'), host: id, name: String(name).trim().slice(0, 40), room, token: hex(32), expires_at: new Date(Date.now() + hours * 3600000).toISOString(), ended_at: null, created_at: now() };
          db.visits.push(v);
          emit('visits', 'INSERT', { ...v, token: undefined });
          return ok({ id: v.id, token: v.token });
        }),
        token: asReader((db, id, visitId) => {
          const v = db.visits.find((x) => x.id === visitId && activeVisit(x) && (x.host === id || isAdmin(db, id)));
          return ok(v?.token ?? null);
        }),
        end: asMember((db, id, visitId) => {
          const v = db.visits.find((x) => x.id === visitId && !x.ended_at && (x.host === id || isAdmin(db, id)));
          if (!v) return fail('Sólo puede terminarla quien la creó o un admin');
          v.ended_at = now();
          emit('visits', 'UPDATE', { ...v, token: undefined });
          return ok();
        }),
        activeVisit,
      };
    })(),

    guest: (() => {
      const active = (v) => v && Boolean(v.host) && !v.ended_at && Date.parse(v.expires_at) > Date.now();
      const mine = (db) => {
        const g = db.guests.find((x) => x.user_id === sessionStorage.getItem(GUEST) && !x.left_at);
        const v = g && db.visits.find((x) => x.id === g.visit_id);
        return active(v) ? { g, v } : null;
      };
      return {
        async info(token) {
          const db = await read();
          const v = db.visits.find((x) => x.token === token);
          if (!active(v)) return fail('El link venció o ya no es válido');
          return ok({ name: v.name, room: v.room, host: db.profiles.find((p) => p.id === v.host)?.display_name, expires_at: v.expires_at });
        },
        async enter(token, { name, color, gender }) {
          return tx((db) => {
            const v = db.visits.find((x) => x.token === token);
            if (!active(v)) return fail('El link venció o ya no es válido');
            const clean = String(name ?? '').trim();
            if (clean.length < 1 || clean.length > 32) return fail('El nombre tiene que tener entre 1 y 32 caracteres');
            if (db.guests.filter((g) => g.visit_id === v.id).length >= 20) return fail('Este link ya se usó muchas veces. Pedí uno nuevo.');
            const row = { user_id: uid('guest'), visit_id: v.id, name: clean, color: HEX.test(color) ? color : '#3a86ff', gender: gender === 'female' ? 'female' : 'male', zone: 'reception', left_at: null, created_at: now() };
            db.guests.push(row);
            sessionStorage.setItem(GUEST, row.user_id);
            emit('guests', 'INSERT', row);
            return ok();
          });
        },
        async current() {
          const db = await read();
          const m = mine(db);
          if (!m) return ok(null);
          const { g, v } = m;
          return ok({
            id: v.id, name: v.name, room: v.room, expires_at: v.expires_at, host: db.profiles.find((p) => p.id === v.host)?.display_name,
            guest: { id: g.user_id, name: g.name, color: g.color, gender: g.gender, zone: g.zone },
            seats: db.desks.filter((d) => d.owner && zoneAt(d.seat_x, d.seat_y)?.id === v.room).map((d) => `${d.seat_x},${d.seat_y}`),
            pets: { cat: db.settings.cat, dog: db.settings.dog },
            theme: db.settings.theme,
          });
        },
        async move(zone) {
          return tx((db) => {
            const m = mine(db);
            if (!m) return fail('La visita terminó');
            if (zone === 'room' && m.g.zone !== 'room' && db.room_locks.some((l) => l.room === m.v.room)) return fail('La sala está ocupada. Esperá en la recepción.');
            if (m.g.zone !== zone) { m.g.zone = zone; emit('guests', 'UPDATE', m.g); }
            return ok();
          });
        },
        async leave() {
          return tx((db) => {
            const m = mine(db);
            if (m) { m.g.left_at = now(); emit('guests', 'UPDATE', m.g); }
            return ok();
          });
        },
        async signOut() { sessionStorage.removeItem(GUEST); return ok(); },
        channel: (name) => liveChannel(name),
      };
    })(),

    live: {
      channel: (name, opts) => liveChannel(name, opts),
      changes(tables, onChange, onReady) {
        const want = new Set(tables);
        const listener = (msg) => {
          if (!want.has(msg.table)) return;
          const who = session();
          if (msg.new && Object.keys(msg.new).length && !visible(msg.table, msg.new, who)) return;
          onChange({ table: msg.table, type: msg.type, new: msg.new ?? {}, old: msg.old ?? {} });
        };
        listeners.add(listener);
        queueMicrotask(() => onReady?.());
        return () => listeners.delete(listener);
      },
    },
  };
}
