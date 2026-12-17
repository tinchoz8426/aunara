// Compartir pantalla dentro de una sala, con WebRTC.
// La imagen viaja directo entre navegadores (P2P); Supabase Realtime (canal "office",
// broadcast) sólo se usa para que los navegadores se encuentren (señalización).
//
// Quien comparte abre una conexión por cada espectador. Sólo acepta espectadores que
// estén en su misma sala (canView) y los corta si salen.
//
// Mensajes (broadcast):
//   share-join   { from, to, room }       espectador → quien comparte: "quiero ver"
//   share-leave  { from, to }             espectador → quien comparte: "me fui"
//   share-signal { from, to, sdp | candidate }   negociación WebRTC
//   share-stop   { id }                   quien comparte → todos: "terminé"
//
// Cada conexión lleva además un canal de datos con el láser y los dibujos (src/annotations.js).
// Los espectadores sólo hablan con quien comparte; éste reenvía a los demás { by, m }.

import { Board } from './annotations.js';

export const ICE_SERVERS = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];

export const canShareScreen = () => Boolean(navigator.mediaDevices?.getDisplayMedia) && typeof RTCPeerConnection !== 'undefined';

export class ScreenShare {
  constructor({ me, send, canView, onChange }) {
    this.me = me;
    this.send = send; // (event, payload) => void
    this.canView = canView; // (viewerId, room) => boolean
    this.onChange = onChange; // (state) => void
    this.sharing = null; // { room, stream }
    this.viewing = null; // { sharer, room, stream }
    this.peers = new Map(); // id de la otra persona -> { pc, pending: [] }
  }

  state() {
    return {
      sharing: this.sharing ? { room: this.sharing.room, stream: this.sharing.stream, board: this.sharing.board, viewers: this.peers.size } : null,
      viewing: this.viewing ? { ...this.viewing } : null,
    };
  }

  _emit() { this.onChange?.(this.state()); }

  // ---------- Compartir ----------
  async start(room) {
    if (this.sharing) return;
    this.leaveView();
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 15, max: 30 } },
      audio: true, // si el navegador lo permite (p. ej. una pestaña con sonido)
    });
    // Se cortó desde el botón del navegador ("Dejar de compartir")
    stream.getVideoTracks()[0]?.addEventListener('ended', () => this.stop());
    const board = new Board({ me: this.me, owner: this.me, send: (m) => this._relay(this.me, m) });
    this.sharing = { room, stream, board };
    this._emit();
  }

  stop() {
    if (!this.sharing) return;
    for (const id of [...this.peers.keys()]) this._closePeer(id);
    this.sharing.stream.getTracks().forEach((t) => t.stop());
    this.sharing = null;
    this.send('share-stop', { id: this.me });
    this._emit();
  }

  /** Corta a los espectadores que ya no están en la sala. */
  prune() {
    if (!this.sharing) return;
    let changed = false;
    for (const id of [...this.peers.keys()]) {
      if (!this.canView(id, this.sharing.room)) { this._closePeer(id); changed = true; }
    }
    if (changed) this._emit();
  }

  // ---------- Ver ----------
  join(sharer, room) {
    if (this.viewing?.sharer === sharer) return;
    this.leaveView();
    this.viewing = this._newView(sharer, room);
    this.send('share-join', { from: this.me, to: sharer, room });
    this._emit();
  }

  _newView(sharer, room) {
    const board = new Board({
      me: this.me,
      owner: sharer,
      send: (m) => this._sendTo(sharer, m),
    });
    return { sharer, room, stream: null, board, canDraw: false, at: Date.now() };
  }

  leaveView() {
    if (!this.viewing) return;
    const { sharer } = this.viewing;
    this._closePeer(sharer);
    this.viewing = null;
    this.send('share-leave', { from: this.me, to: sharer });
    this._emit();
  }

  /** Volver a pedir la imagen (si la conexión se cayó). */
  retry() {
    if (!this.viewing) return;
    const { sharer, room } = this.viewing;
    this._closePeer(sharer);
    this.viewing = this._newView(sharer, room);
    this.send('share-join', { from: this.me, to: sharer, room });
    this._emit();
  }

  // ---------- Mensajes ----------
  async handle(event, p) {
    if (!p || typeof p !== 'object') return;
    try {
      if (event === 'share-stop') {
        if (this.viewing?.sharer === p.id) { this._closePeer(p.id); this.viewing = null; this._emit(); }
        return;
      }
      if (p.to !== this.me) return;

      if (event === 'share-join') {
        if (!this.sharing || p.room !== this.sharing.room || !this.canView(p.from, this.sharing.room)) return;
        this._closePeer(p.from);
        const pc = this._newPeer(p.from);
        this.sharing.stream.getTracks().forEach((t) => pc.addTrack(t, this.sharing.stream));
        const dc = pc.createDataChannel('dibujos');
        const viewer = p.from;
        this.peers.get(viewer).dc = dc;
        dc.onopen = () => this.sharing?.board.snapshot().forEach((x) => dc.send(JSON.stringify(x)));
        dc.onmessage = (e) => {
          const m = this._parse(e.data);
          if (this.sharing?.board.apply(viewer, m)) this._relay(viewer, m);
        };
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this.send('share-signal', { from: this.me, to: p.from, sdp: pc.localDescription.toJSON() });
        this._emit();
      } else if (event === 'share-leave') {
        if (this.peers.has(p.from)) { this._closePeer(p.from); this._emit(); }
      } else if (event === 'share-signal') {
        if (p.sdp?.type === 'offer') {
          if (this.viewing?.sharer !== p.from) return; // no lo pedí
          this._closePeer(p.from);
          const pc = this._newPeer(p.from);
          pc.ontrack = (e) => {
            if (this.viewing?.sharer !== p.from) return;
            this.viewing = { ...this.viewing, stream: e.streams[0] || new MediaStream([e.track]) };
            this._emit();
          };
          pc.ondatachannel = ({ channel: dc }) => {
            const peer = this.peers.get(p.from);
            if (peer?.pc !== pc || !this.viewing) return;
            peer.dc = dc;
            const { board } = this.viewing;
            dc.onmessage = (e) => {
              const x = this._parse(e.data);
              if (x) board.apply(x.by, x.m);
            };
            const setDraw = (canDraw) => {
              if (this.viewing?.board !== board) return;
              this.viewing = { ...this.viewing, canDraw };
              this._emit();
            };
            dc.onopen = () => setDraw(true);
            dc.onclose = () => setDraw(false);
            if (dc.readyState === 'open') setDraw(true);
          };
          await pc.setRemoteDescription(p.sdp);
          await this._flush(p.from);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          this.send('share-signal', { from: this.me, to: p.from, sdp: pc.localDescription.toJSON() });
        } else if (p.sdp?.type === 'answer') {
          const peer = this.peers.get(p.from);
          if (!peer) return;
          await peer.pc.setRemoteDescription(p.sdp);
          await this._flush(p.from);
        } else if (p.candidate) {
          const peer = this.peers.get(p.from);
          if (!peer) return;
          if (peer.pc.remoteDescription) await peer.pc.addIceCandidate(p.candidate);
          else peer.pending.push(p.candidate); // llegó antes que la descripción
        }
      }
    } catch (err) {
      console.warn('Compartir pantalla:', err);
    }
  }

  // ---------- Láser y dibujos ----------
  _parse(data) {
    try { return typeof data === 'string' && data.length < 65536 ? JSON.parse(data) : null; } catch { return null; }
  }

  _sendTo(id, msg) {
    const dc = this.peers.get(id)?.dc;
    if (dc?.readyState === 'open') dc.send(JSON.stringify(msg));
  }

  /** Quien comparte manda a todos los espectadores, menos al autor. */
  _relay(by, m) {
    for (const id of this.peers.keys()) if (id !== by) this._sendTo(id, { by, m });
  }

  _newPeer(id) {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pc.onicecandidate = (e) => {
      if (e.candidate) this.send('share-signal', { from: this.me, to: id, candidate: e.candidate.toJSON() });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        if (this.viewing?.sharer === id) { this.viewing = { ...this.viewing, failed: true }; this._emit(); }
        else if (this.peers.get(id)?.pc === pc) { this._closePeer(id); this._emit(); }
      }
    };
    this.peers.set(id, { pc, pending: [] });
    return pc;
  }

  async _flush(id) {
    const peer = this.peers.get(id);
    if (!peer) return;
    const list = peer.pending.splice(0);
    for (const c of list) await peer.pc.addIceCandidate(c).catch(() => {});
  }

  _closePeer(id) {
    const peer = this.peers.get(id);
    if (!peer) return;
    peer.pc.ontrack = null;
    peer.pc.ondatachannel = null;
    if (peer.dc) { peer.dc.onopen = null; peer.dc.onmessage = null; peer.dc.onclose = null; }
    peer.pc.onicecandidate = null;
    peer.pc.onconnectionstatechange = null;
    peer.pc.close();
    this.peers.delete(id);
    // Si se va un espectador, que no quede su láser prendido
    if (this.sharing?.board.lasers.has(id)) {
      const off = { t: 'laser', p: null };
      this.sharing.board.apply(id, off);
      this._relay(id, off);
    }
  }

  destroy() {
    this.leaveView();
    this.stop();
  }
}
