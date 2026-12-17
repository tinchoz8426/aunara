// Visitas con link temporal: lo que comparten los empleados (Office.jsx) y la visita (Guest.jsx).
//
// Cada visita tiene su canal privado "visit:<id>", aparte del canal "office", al que una visita no entra.
// Los empleados avisan ahí dónde están SÓLO mientras estén en la recepción o en la sala de esa visita.
//
//   v-hello { id }                        "acabo de entrar": todos contestan con v-state
//   v-state { id, x, y, dir, ... }        dónde estoy; se repite cada 8 s y el que deja de avisar, desaparece
//   v-gone  { id }                        me fui de la zona
//   share-* y call-*                      igual que en el canal "office" (pantalla compartida y videollamadas)
import { CALL_EVENTS } from './videocall.js';
import { every } from './ticker.js';
import { VISIT_ROOMS, inVisitZone, visitZoneAt } from './game/map.js';

export const HEARTBEAT_MS = 8000;
export const STALE_MS = 25000;
export const GUEST_COLORS = ['#3a86ff', '#e63946', '#2a9d8f', '#8e7dbe', '#ffd23f', '#566c86'];
export const DURATIONS = [[1, '1 hora'], [4, '4 horas'], [24, '1 día'], [72, '3 días'], [168, '7 días']];
export const VISIT_EVENTS = ['v-hello', 'v-state', 'v-gone', 'share-join', 'share-leave', 'share-signal', 'share-stop', ...CALL_EVENTS];

export const roomName = (id) => VISIT_ROOMS[id]?.name ?? 'Sala';
export const isActive = (v, now = Date.now()) => Boolean(v.host) && !v.ended_at && Date.parse(v.expires_at) > now;
export const visitLink = (token) => `${location.origin}${location.pathname}#visita=${token}`;
export const tokenFromHash = (hash) => /^#visita=([0-9a-f]{64})$/.exec(hash)?.[1] ?? null;
export const guestLook = ({ color, gender }) => ({
  color, gender, hair_color: '#2b1d0e', skin_tone: '#f1c27d', hair_style: gender === 'female' ? 'long' : 'short', shirt_style: 'plain', accessory: 'none',
});
export const until = (iso) => new Date(iso).toLocaleString('es-AR', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** { visits, guests } o null si falta la migración o falló. */
export async function fetchVisits(supabase) {
  const [v, g] = await Promise.all([
    supabase.from('visits').select('id, host, name, room, expires_at, ended_at, created_at').is('ended_at', null)
      .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }),
    supabase.from('guests').select('user_id, visit_id, name, color, gender, zone').is('left_at', null),
  ]);
  if (v.error || g.error) {
    console.warn('No se pudieron leer las visitas (¿falta la migración?):', (v.error || g.error).message);
    return null;
  }
  return { visits: v.data, guests: g.data };
}

/**
 * Del lado de los empleados: un canal por visita vigente.
 * Una visita puede mandar cualquier cosa por su canal, así que sólo se acepta lo que venga de alguien
 * que figure en la tabla guests para esa visita, y la posición, sólo dentro de la zona que le dio el servidor.
 */
export class VisitHub {
  /**
   * getState: () => { id, x, y, dir, ... } | null · onGuest: (guest, { x, y, dir, inCall }) => void
   * onGone: (guestId) => void · onSignal: (event, payload) => void
   */
  constructor({ supabase, getState, onGuest, onGone, onSignal }) {
    Object.assign(this, { supabase, getState, onGuest, onGone, onSignal });
    this.rooms = new Map(); // id de la visita -> { visit, channel, ready, shown }
    this.guests = new Map(); // id de la persona -> fila de guests
    this.live = new Map(); // id de la persona -> { state, at, shown }
    this.data = { visits: [], guests: [] };
    this.stopTimer = every(HEARTBEAT_MS, () => this._tick());
  }

  set(data) {
    this.data = data;
    const active = new Map(data.visits.filter((v) => isActive(v)).map((v) => [v.id, v]));
    this.guests = new Map(data.guests.filter((g) => active.has(g.visit_id)).map((g) => [g.user_id, g]));
    for (const [id, r] of this.rooms) {
      if (active.has(id)) continue;
      this.rooms.delete(id);
      this.supabase.removeChannel(r.channel);
    }
    for (const id of [...this.live.keys()]) if (!this.guests.has(id)) this._drop(id);
    for (const [id, visit] of active) if (!this.rooms.has(id)) this._join(id, visit);
    for (const id of this.live.keys()) this._apply(id); // ¿el servidor lo dejó pasar a la sala?
    this.publish();
  }

  _join(id, visit) {
    const channel = this.supabase.channel(`visit:${id}`, { config: { private: true, broadcast: { self: false } } });
    const r = { visit, channel, ready: false, shown: false };
    this.rooms.set(id, r);
    VISIT_EVENTS.forEach((event) => channel.on('broadcast', { event }, ({ payload }) => this._receive(id, event, payload)));
    channel.subscribe((s) => {
      r.ready = s === 'SUBSCRIBED';
      if (!r.ready) return;
      channel.send({ type: 'broadcast', event: 'v-hello', payload: { id: this.getState()?.id } }); // que las visitas que ya están avisen
      this.publish();
    });
  }

  _receive(visitId, event, p) {
    const id = p?.from ?? p?.id;
    const guest = this.guests.get(id);
    if (!guest || guest.visit_id !== visitId) return;
    if (event === 'v-hello') this._publishTo(this.rooms.get(visitId));
    else if (event === 'v-gone') this._drop(id);
    else if (event === 'v-state') {
      if (!Number.isInteger(p.x) || !Number.isInteger(p.y)) return;
      const dir = ['up', 'down', 'left', 'right'].includes(p.dir) ? p.dir : 'down';
      this.live.set(id, { ...this.live.get(id), state: { x: p.x, y: p.y, dir, inCall: p.inCall === true }, at: Date.now() });
      this._apply(id);
    } else if (event !== 'share-stop' && this.live.get(id)?.shown) this.onSignal(event, p); // las visitas no comparten pantalla
  }

  _apply(id) {
    const guest = this.guests.get(id), live = this.live.get(id);
    const room = this.rooms.get(guest?.visit_id)?.visit.room;
    if (!room || !live || !inVisitZone(room, guest.zone, live.state.x, live.state.y)) return;
    live.shown = true;
    this.onGuest(guest, live.state);
  }

  _drop(id) {
    const live = this.live.get(id);
    this.live.delete(id);
    if (live?.shown) this.onGone(id);
  }

  _tick() {
    const now = Date.now();
    for (const [id, l] of [...this.live]) if (now - l.at > STALE_MS) this._drop(id);
    if ([...this.rooms.values()].some((r) => !isActive(r.visit, now))) this.set(this.data); // venció alguna
    else this.publish();
  }

  /** Avisar dónde estoy a las visitas que corresponda. Se llama al moverse o cambiar de estado. */
  publish() {
    for (const r of this.rooms.values()) this._publishTo(r);
  }

  _publishTo(r) {
    if (!r?.ready || ![...this.guests.values()].some((g) => g.visit_id === r.visit.id)) return; // no hay nadie mirando
    const s = this.getState();
    if (!s) return;
    if (visitZoneAt(r.visit.room, s.x, s.y)) {
      r.shown = true;
      r.channel.send({ type: 'broadcast', event: 'v-state', payload: { ...s, sharing: s.sharing === r.visit.room } });
    } else if (r.shown) {
      r.shown = false;
      r.channel.send({ type: 'broadcast', event: 'v-gone', payload: { id: s.id } });
    }
  }

  /** Señales para una visita. Devuelve true si el destinatario es una visita (no hay que mandarlo a "office"). */
  send(event, payload) {
    if (!payload.to) { // para todos (share-stop)
      for (const r of this.rooms.values()) if (r.ready && r.shown) r.channel.send({ type: 'broadcast', event, payload });
      return false;
    }
    const guest = this.guests.get(payload.to);
    if (guest) this.rooms.get(guest.visit_id)?.channel.send({ type: 'broadcast', event, payload });
    return Boolean(guest);
  }

  destroy() {
    this.stopTimer();
    const id = this.getState()?.id;
    for (const r of this.rooms.values()) {
      if (r.ready && r.shown) r.channel.send({ type: 'broadcast', event: 'v-gone', payload: { id } });
      this.supabase.removeChannel(r.channel);
    }
    this.rooms.clear();
  }
}
