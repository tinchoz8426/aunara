// Videollamada entre dos personas, con WebRTC.
// La imagen y el sonido van directo entre los navegadores; el canal "office" (broadcast) sólo se usa
// para avisar y para que se encuentren.
//
// Mensajes, todos con { from, to, call }:
//   call-invite                        "te llamo"
//   call-cancel                        quien llama se arrepintió (o nadie atendió)
//   call-accept  { media }             atendió
//   call-decline { reason }            'declined' | 'busy'
//   call-signal  { sdp | candidate, media? }   negociación WebRTC (la oferta la hace quien llamó)
//   call-media   { media }             prendió / apagó la cámara o el micrófono
//   call-end                           cortó

import { ICE_SERVERS } from './screenshare.js';

export const CALL_EVENTS = ['call-invite', 'call-cancel', 'call-accept', 'call-decline', 'call-signal', 'call-media', 'call-end'];
export const canCall = () => Boolean(navigator.mediaDevices?.getUserMedia) && typeof RTCPeerConnection !== 'undefined';

const RING_MS = 30000;
const CONNECT_MS = 20000; // si en este tiempo no conecta, se corta

const cleanMedia = (m) => ({ cam: m?.cam === true, mic: m?.mic === true });

// Cámara y micrófono; si falta uno, sigue con el otro
async function getMedia() {
  const audio = { echoCancellation: true, noiseSuppression: true };
  const video = { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' };
  let error;
  for (const want of [{ audio, video }, { audio }, { video }]) {
    try { return await navigator.mediaDevices.getUserMedia(want); } catch (e) { error ??= e; }
  }
  throw error;
}

export class VideoCall {
  constructor({ me, send, onChange, onNotice }) {
    this.me = me;
    this.send = send; // (event, payload) => void
    this.onChange = onChange; // (estado | null) => void
    this.onNotice = onNotice; // ({ type, peer }) => void: cómo terminó
    // { id, peer, phase: 'preparing' | 'calling' | 'incoming' | 'connecting' | 'active',
    //   local, remote, media, peerMedia, pc, pending, since }
    this.call = null;
    this.timer = null;
  }

  _emit() {
    const c = this.call;
    this.onChange?.(c && {
      id: c.id, peer: c.peer, phase: c.phase, local: c.local, remote: c.remote, media: c.media, peerMedia: c.peerMedia, since: c.since,
      hasCam: Boolean(c.local?.getVideoTracks().length), hasMic: Boolean(c.local?.getAudioTracks().length),
    });
  }

  _send(event, extra = {}) {
    const c = this.call;
    if (c) this.send(event, { from: this.me, to: c.peer, call: c.id, ...extra });
  }

  _new(id, peer, phase) {
    return { id, peer, phase, local: null, remote: null, media: cleanMedia(), peerMedia: cleanMedia(), pc: null, pending: [], since: null };
  }

  _after(ms, fn) {
    clearTimeout(this.timer);
    this.timer = setTimeout(fn, ms);
  }

  // ---------- Acciones ----------
  async start(peer) {
    if (this.call || peer === this.me) return;
    const c = this.call = this._new(crypto.getRandomValues(new Uint32Array(3)).join('-'), peer, 'preparing');
    this._emit();
    if (!await this._openMedia(c)) return;
    c.phase = 'calling';
    this._send('call-invite');
    this._after(RING_MS, () => { this._send('call-cancel'); this._finish('no-answer'); });
    this._emit();
  }

  async accept() {
    const c = this.call;
    if (c?.phase !== 'incoming') return;
    clearTimeout(this.timer);
    c.phase = 'connecting';
    this._emit();
    if (!c.local && !await this._openMedia(c)) return;
    this._newPeer(c);
    this._send('call-accept', { media: c.media });
    this._connectTimeout(c);
  }

  decline() {
    if (this.call?.phase !== 'incoming') return;
    this._send('call-decline', { reason: 'declined' });
    this._finish();
  }

  hangup() {
    const c = this.call;
    if (!c) return;
    if (c.phase === 'incoming') { this.decline(); return; }
    if (c.phase !== 'preparing') this._send(c.phase === 'calling' ? 'call-cancel' : 'call-end');
    this._finish();
  }

  /** kind: 'cam' | 'mic' */
  toggle(kind) {
    const c = this.call;
    const tracks = (kind === 'cam' ? c?.local?.getVideoTracks() : c?.local?.getAudioTracks()) ?? [];
    if (!tracks.length) return;
    const on = !c.media[kind];
    tracks.forEach((t) => { t.enabled = on; });
    c.media = { ...c.media, [kind]: on };
    if (c.pc) this._send('call-media', { media: c.media });
    this._emit();
  }

  destroy() {
    this.hangup();
    clearTimeout(this.timer);
  }

  // ---------- Mensajes ----------
  async handle(event, p) {
    if (!p || typeof p.from !== 'string' || typeof p.call !== 'string') return;
    const c = this.call;
    // Atendí o rechacé desde otra pestaña: que deje de sonar acá
    if (p.from === this.me) {
      if ((event === 'call-accept' || event === 'call-decline') && c?.phase === 'incoming' && c.id === p.call) this._finish();
      return;
    }
    if (p.to !== this.me) return;
    try {
      if (event === 'call-invite') { this._onInvite(p); return; }
      if (!c || c.id !== p.call || c.peer !== p.from) return;

      if (event === 'call-cancel' && c.phase === 'incoming') this._finish('missed');
      else if (event === 'call-cancel' || event === 'call-end') this._finish('ended');
      else if (event === 'call-decline' && c.phase === 'calling') this._finish(p.reason === 'busy' ? 'busy' : 'declined');
      else if (event === 'call-media') { c.peerMedia = cleanMedia(p.media); this._emit(); }
      else if (event === 'call-accept' && c.phase === 'calling') {
        c.phase = 'connecting';
        c.peerMedia = cleanMedia(p.media);
        this._connectTimeout(c);
        const pc = this._newPeer(c);
        // Siempre se negocian los dos, aunque a quien llama le falte la cámara o el micrófono
        for (const kind of ['audio', 'video']) {
          const track = c.local.getTracks().find((t) => t.kind === kind);
          pc.addTransceiver(track ?? kind, { direction: track ? 'sendrecv' : 'recvonly', streams: [c.local] });
        }
        this._emit();
        await pc.setLocalDescription(await pc.createOffer());
        if (this.call === c) this._send('call-signal', { sdp: pc.localDescription.toJSON(), media: c.media });
      } else if (event === 'call-signal' && c.pc) {
        const { pc } = c;
        if (p.sdp?.type === 'offer' || p.sdp?.type === 'answer') {
          if (p.media) c.peerMedia = cleanMedia(p.media);
          await pc.setRemoteDescription(p.sdp);
          for (const cand of c.pending.splice(0)) await pc.addIceCandidate(cand).catch(() => {});
          if (p.sdp.type === 'offer') {
            c.local.getTracks().forEach((t) => pc.addTrack(t, c.local));
            await pc.setLocalDescription(await pc.createAnswer());
            if (this.call === c) this._send('call-signal', { sdp: pc.localDescription.toJSON() });
          }
          if (this.call === c) this._emit();
        } else if (p.candidate) {
          if (pc.remoteDescription) await pc.addIceCandidate(p.candidate);
          else c.pending.push(p.candidate);
        }
      }
    } catch (err) {
      console.warn('Videollamada:', err);
    }
  }

  _onInvite(p) {
    const c = this.call;
    if (c?.phase === 'calling' && c.peer === p.from) {
      // Nos llamamos a la vez: vale la llamada de quien tiene el id menor y el otro atiende solo
      if (this.me < p.from) return;
      c.id = p.call;
      c.phase = 'incoming';
      this.accept();
      return;
    }
    const preparingSame = c?.phase === 'preparing' && c.peer === p.from;
    if (c && !preparingSame) {
      if (c.id !== p.call) this.send('call-decline', { from: this.me, to: p.from, call: p.call, reason: 'busy' });
      return;
    }
    this.call = this._new(p.call, p.from, 'incoming');
    // Por si se pierde el aviso de que cortó
    this._after(RING_MS + 5000, () => this._finish('missed'));
    this._emit();
  }

  // ---------- Conexión ----------
  async _openMedia(c) {
    let stream;
    try {
      if (!canCall()) throw new Error('sin soporte');
      stream = await getMedia();
    } catch (err) {
      if (this.call !== c) return false;
      if (c.phase === 'connecting') this._send('call-end'); // ya estaba atendiendo
      this._finish(!canCall() ? 'unsupported' : err?.name === 'NotAllowedError' ? 'denied' : 'no-media');
      return false;
    }
    if (this.call !== c) { stream.getTracks().forEach((t) => t.stop()); return false; } // cortaron mientras tanto
    c.local = stream;
    c.media = { cam: stream.getVideoTracks().length > 0, mic: stream.getAudioTracks().length > 0 };
    this._emit();
    return true;
  }

  _connectTimeout(c) {
    this._after(CONNECT_MS, () => {
      if (this.call === c && c.phase === 'connecting') { this._send('call-end'); this._finish('failed'); }
    });
  }

  _newPeer(c) {
    const pc = c.pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    c.remote = new MediaStream();
    pc.ontrack = (e) => { c.remote.addTrack(e.track); };
    pc.onicecandidate = (e) => {
      if (e.candidate && this.call === c) this._send('call-signal', { candidate: e.candidate.toJSON() });
    };
    pc.onconnectionstatechange = () => {
      if (this.call !== c) return;
      if (pc.connectionState === 'connected' && c.phase !== 'active') {
        clearTimeout(this.timer);
        c.phase = 'active';
        c.since = Date.now();
        this._emit();
      } else if (pc.connectionState === 'failed') {
        this._send('call-end');
        this._finish(c.phase === 'active' ? 'lost' : 'failed');
      }
    };
    return pc;
  }

  _finish(type) {
    const c = this.call;
    if (!c) return;
    clearTimeout(this.timer);
    if (c.pc) { c.pc.ontrack = c.pc.onicecandidate = c.pc.onconnectionstatechange = null; c.pc.close(); }
    c.local?.getTracks().forEach((t) => t.stop());
    this.call = null;
    this._emit();
    if (type) this.onNotice?.({ type, peer: c.peer });
  }
}
