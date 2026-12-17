// Partidas de a dos: invitación, conexión y cierre. Las reglas están en src/game/duelGames.js.
//
// Todo va por el canal "office" (broadcast), en un solo evento 'duel' con { from, to, id, type, ... }:
//   invite { game } · cancel · accept · decline { reason } · end
//   play { d }      algo que no se puede perder (una jugada)
//   fast { d }      posiciones del metegol, sólo mientras no haya conexión directa
//   ping { d, away } cada 4 s: sigo acá, y cómo está la partida (por si se perdió una jugada)
//   rtc { sdp | candidate }  para armar la conexión directa (sólo el metegol: es en tiempo real)
import { ICE_SERVERS } from './screenshare.js';
import { every } from './ticker.js';
import { DUELS } from './game/duelGames.js';

const INVITE_MS = 45000; // para responder
const PING_MS = 4000;
const LOST_MS = 16000;
const GONE_MS = 6000; // si además figura desconectado

export class DuelSession {
  /**
   * send: (payload) => void · onChange: (estado | null) => void · onNotice: ({ type, peer, game }) => void
   * onSound: (nombre, fuerza) => void · onStart: (game, side) => void
   */
  constructor({ me, send, onChange, onNotice, onSound, onStart, isFocused, onBlocked }) {
    this.isFocused = isFocused; // modo concentración: las invitaciones se rechazan solas
    this.onBlocked = onBlocked;
    Object.assign(this, { me, send, onChange, onNotice, onSound, onStart });
    this.duel = null; // { id, peer, game, side, phase: 'inviting' | 'incoming' | 'playing', run, heard, away, pc, dc }
    this.timer = null;
    this.stopPing = every(PING_MS, () => this._ping());
  }

  get busy() { return Boolean(this.duel); }

  _emit() {
    const d = this.duel;
    this.onChange?.(d && { id: d.id, peer: d.peer, game: d.game, side: d.side, phase: d.phase, run: d.run, away: d.away });
  }

  _send(type, extra) {
    const d = this.duel;
    if (d) this.send({ from: this.me, to: d.peer, id: d.id, type, ...extra });
  }

  _after(ms, fn) { clearTimeout(this.timer); this.timer = setTimeout(fn, ms); }

  // ---------- Acciones ----------
  invite(peer, game) {
    if (this.duel || peer === this.me || !DUELS[game]) return;
    this.duel = { id: crypto.getRandomValues(new Uint32Array(3)).join('-'), peer, game, side: 0, phase: 'inviting' };
    this._send('invite', { game });
    this._after(INVITE_MS, () => { this._send('cancel'); this._finish('no-answer'); });
    this._emit();
  }

  accept() {
    if (this.duel?.phase !== 'incoming') return;
    this._start(); // primero me mudo a mi lado de la mesa: así el otro encuentra el suyo libre
    this._send('accept');
  }

  decline() {
    if (this.duel?.phase !== 'incoming') return;
    this._send('decline', { reason: 'declined' });
    this._finish();
  }

  /** Cancela la invitación o abandona la partida. */
  leave() {
    const d = this.duel;
    if (!d) return;
    if (d.phase === 'incoming') { this.decline(); return; }
    this._send(d.phase === 'inviting' ? 'cancel' : 'end');
    this._finish();
  }

  destroy() {
    this.leave();
    clearTimeout(this.timer);
    this.stopPing();
  }

  /** Quiénes están conectados (Presence). */
  setOnline(ids) { this.online = ids; }

  // ---------- Mensajes ----------
  handle(p) {
    if (!p || typeof p.from !== 'string' || typeof p.id !== 'string') return;
    const d = this.duel;
    if (p.from === this.me) { // respondí desde otra pestaña
      if ((p.type === 'accept' || p.type === 'decline') && d?.phase === 'incoming' && d.id === p.id) this._finish();
      return;
    }
    if (p.to !== this.me) return;
    if (p.type === 'invite') { this._onInvite(p); return; }
    if (!d || d.id !== p.id || d.peer !== p.from) return;
    if (p.type === 'cancel' && d.phase === 'incoming') this._finish('missed');
    else if (p.type === 'cancel' || p.type === 'end') this._finish('left');
    else if (p.type === 'decline' && d.phase === 'inviting') this._finish(['busy', 'focus'].includes(p.reason) ? p.reason : 'declined');
    else if (p.type === 'accept' && d.phase === 'inviting') this._start();
    else if (d.phase === 'playing') {
      d.heard = performance.now();
      if (p.type === 'play' || p.type === 'fast') d.run.receive(p.d);
      else if (p.type === 'rtc') this._onRtc(d, p);
      else if (p.type === 'ping') {
        d.run.receive(p.d);
        if (d.away !== (p.away === true)) { d.away = p.away === true; this._emit(); }
      }
    }
  }

  _onInvite(p) {
    if (!DUELS[p.game]) return;
    if (this.duel?.phase === 'playing' && this.duel.peer === p.from) this._finish(); // recargó la página: la de antes ya no existe
    const d = this.duel;
    // Nos invitamos los dos a lo mismo, a la vez: vale la del id más chico
    if (d?.phase === 'inviting' && d.peer === p.from && d.game === p.game) {
      if (d.id < p.id) return; // va a aceptar la mía
      clearTimeout(this.timer);
      this.duel = { id: p.id, peer: p.from, game: p.game, side: 1, phase: 'incoming' };
      this.accept();
      return;
    }
    if (d) { this.send({ from: this.me, to: p.from, id: p.id, type: 'decline', reason: 'busy' }); return; }
    if (this.isFocused?.()) { // concentrado: no se lo molesta
      this.send({ from: this.me, to: p.from, id: p.id, type: 'decline', reason: 'focus' });
      this.onBlocked?.(p.from);
      return;
    }
    this.duel = { id: p.id, peer: p.from, game: p.game, side: 1, phase: 'incoming' };
    this._after(INVITE_MS + 5000, () => this._finish('missed'));
    this._emit();
  }

  _start() {
    clearTimeout(this.timer);
    const d = this.duel;
    d.phase = 'playing';
    d.away = false;
    d.heard = performance.now();
    d.run = DUELS[d.game].create({
      side: d.side,
      sound: (name, level) => this.onSound?.(name, level),
      send: (data, fast) => {
        if (this.duel !== d) return;
        if (fast && d.dc?.readyState === 'open') { if (d.dc.bufferedAmount < 4000) d.dc.send(JSON.stringify(data)); } else this._send(fast ? 'fast' : 'play', { d: data });
      },
    });
    if (d.game === 'foosball') this._connect(d);
    this.onStart?.(d.game, d.side);
    this._emit();
  }

  _ping() {
    const d = this.duel;
    if (d?.phase !== 'playing') return;
    const gone = this.online && !this.online.includes(d.peer);
    if (performance.now() - d.heard > (gone ? GONE_MS : LOST_MS)) { this._send('end'); this._finish('lost'); return; }
    this._send('ping', { d: d.run.sync(), away: document.hidden });
  }

  _finish(type) {
    const d = this.duel;
    if (!d) return;
    clearTimeout(this.timer);
    this.duel = null;
    d.dc?.close();
    d.pc?.close();
    this._emit();
    if (type) this.onNotice?.({ type, peer: d.peer, game: d.game });
  }

  // ---------- Conexión directa (metegol) ----------
  // Si no se puede armar (redes cerradas), se sigue jugando por el canal, con menos mensajes por segundo
  async _connect(d) {
    if (typeof RTCPeerConnection === 'undefined') return;
    try {
      const pc = d.pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      d.ice = [];
      // numerado: los dos lo crean igual, sin avisarse. Sin reintentos: una posición vieja no sirve
      const dc = d.dc = pc.createDataChannel('duel', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
      dc.onopen = () => { d.run.fast = true; };
      dc.onclose = () => { d.run.fast = false; };
      dc.onmessage = ({ data }) => {
        if (this.duel !== d || typeof data !== 'string' || data.length > 4000) return;
        d.heard = performance.now();
        try { d.run.receive(JSON.parse(data)); } catch { /* mensaje roto */ }
      };
      pc.onicecandidate = ({ candidate }) => { if (candidate && this.duel === d) this._send('rtc', { candidate: candidate.toJSON() }); };
      if (d.side === 1) { // el que aceptó: el otro ya está esperando
        await pc.setLocalDescription(await pc.createOffer());
        this._send('rtc', { sdp: pc.localDescription.toJSON() });
      }
    } catch (e) { console.warn('Metegol sin conexión directa:', e.message); }
  }

  async _onRtc(d, p) {
    const pc = d.pc;
    if (!pc) return;
    try {
      if (p.sdp) {
        await pc.setRemoteDescription(p.sdp);
        for (const c of d.ice.splice(0)) await pc.addIceCandidate(c);
        if (p.sdp.type === 'offer') {
          await pc.setLocalDescription(await pc.createAnswer());
          this._send('rtc', { sdp: pc.localDescription.toJSON() });
        }
      } else if (p.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(p.candidate); else d.ice.push(p.candidate);
      }
    } catch (e) { console.warn('Metegol sin conexión directa:', e.message); }
  }
}

/** Cómo terminó, para el aviso. */
export const DUEL_NOTICES = {
  'no-answer': (n) => `${n} no respondió la invitación`,
  declined: (n) => `${n} no puede jugar ahora`,
  busy: (n) => `${n} está en otra partida`,
  focus: (n) => `${n} está en modo concentración`,
  missed: (n, game) => `${n} te había invitado a jugar ${game}`,
  left: (n) => `${n} dejó la partida`,
  lost: (n) => `Se perdió la conexión con ${n}`,
};
