// Radio de la cafetería: estaciones de música suave, originales, tocadas nota por nota con Web Audio
// (nada de radios de internet: así no hay derechos que pagar ni ruido de fondo).
// Cada estación: make(ac, out, echo) devuelve play(t), que toca el compás que sigue desde t y dice cuánto dura.
import { BASS, PIANO, cafeMusic, human, hz, note } from './cafeMusic.js';

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const mixer = (ac, out, echo) => (level, pan, wet) => {
  const g = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain();
  g.gain.value = level; p.pan.value = pan; w.gain.value = wet;
  g.connect(p).connect(out);
  p.connect(w).connect(echo);
  return g;
};

// ---------- Piano de jazz: trío sin batería, en swing ----------
// Acordes: [bajo, tipo, voces de la mano izquierda]. Tipos: m7, 7, maj7
const J = {
  Gm7: [43, 'm7', [58, 62, 65, 69]], C7: [48, '7', [58, 64, 67, 69]], Fmaj7: [41, 'maj7', [57, 60, 64, 67]],
  D7: [38, '7', [54, 60, 64, 69]], Am7: [45, 'm7', [55, 60, 64, 67]], Bbmaj7: [46, 'maj7', [57, 62, 65, 69]],
};
const JAZZ_FORM = ['Gm7', 'C7', 'Fmaj7', 'D7', 'Gm7', 'C7', 'Am7', 'D7', 'Gm7', 'C7', 'Fmaj7', 'Bbmaj7', 'Am7', 'D7', 'Gm7', 'C7'];
const F_SCALE = [65, 67, 69, 70, 72, 74, 76, 77, 79, 81];
function jazz(ac, out, echo) {
  const beat = 60 / 86, ch = mixer(ac, out, echo);
  const left = ch(0.034, -0.15, 0.05), right = ch(0.04, 0.12, 0.07), bass = ch(0.085, 0, 0.01);
  const swing = (eighth) => Math.floor(eighth / 2) * beat + (eighth % 2 ? beat * 0.64 : 0);
  let bar = 0, phrase = [];
  return (t) => {
    const i = bar % 16, [root, type, voices] = J[JAZZ_FORM[i]], next = J[JAZZ_FORM[(i + 1) % 16]][0];
    // bajo caminando: fundamental, tercera, quinta y una nota que lleva a la del compás siguiente
    const third = root + (type === 'm7' ? 3 : 4), fifth = root + 7, seventh = root + (type === 'maj7' ? 11 : 10);
    const walk = [root, ...pickOne([[third, fifth], [fifth, third], [fifth, seventh]]), next + (Math.random() < 0.5 ? -1 : 1)];
    walk.forEach((m, k) => note(ac, bass, t + k * beat + Math.random() * 0.01, m > 55 ? m - 12 : m, beat * 0.9, (k ? 0.75 : 0.95) + human(0.08), BASS, 0.012));
    // mano izquierda: el "charleston" (uno y el contratiempo del dos), a veces corrido
    const hits = pickOne([[[0, 1.2], [3, 1.6]], [[0, 0.6], [3, 2.5]], [[1, 1], [5, 2]], [[0, 2.8]]]);
    for (const [e, len] of hits) {
      voices.forEach((m, k) => note(ac, left, t + swing(e) + k * 0.006, m, len * beat * 0.5, 0.75 + human(0.1), PIANO));
    }
    // mano derecha: frases cortas de dos compases, con descansos
    if (i % 2 === 0) {
      phrase = [];
      if (bar >= 4 && Math.random() < 0.7) {
        let at = Math.floor(Math.random() * 3), deg = F_SCALE.indexOf(pickOne([69, 72, 74, 76, 77]));
        while (at < 14) {
          phrase.push([at, deg]);
          deg = Math.max(0, Math.min(F_SCALE.length - 1, deg + pickOne([-2, -1, -1, 1, 1, 2, 3])));
          at += pickOne([1, 1, 1, 2, 2, 3]);
        }
      }
    }
    const tones = new Set(voices.map((m) => m % 12));
    phrase.forEach(([at, deg], k) => {
      const local = at - (i % 2) * 8;
      if (local < 0 || local > 7) return;
      let m = F_SCALE[deg];
      if (type === '7' && root % 12 === 2 && m % 12 === 5) m += 1; // en el D7, fa sostenido
      const last = k === phrase.length - 1;
      if (last && !tones.has(m % 12)) m += tones.has((m + 1) % 12) ? 1 : -1; // termina en una nota del acorde
      note(ac, right, t + swing(local) + 0.01, m, beat * (last ? 2 : 0.55), 0.85 + human(0.15), PIANO);
    });
    bar++;
    return beat * 4;
  };
}

// ---------- Lo-fi: piano eléctrico, bajo redondo y un pulso suave (sin platillos ni ruido de disco) ----------
const EPIANO = [[1, 1, 2.6], [1.003, 0.5, 2.4], [2, 0.1, 0.5], [3, 0.03, 0.18]];
const LOFI = [[41, [57, 60, 64, 67]], [40, [55, 59, 62, 67]], [38, [57, 60, 64, 65]], [36, [55, 59, 62, 64]]]; // Fmaj9, Em7, Dm9, Cmaj9
const LOFI_NOTES = [67, 69, 72, 74, 76, 79];
function lofi(ac, out, echo) {
  const beat = 60 / 74, ch = mixer(ac, out, echo);
  const keys = ch(0.04, -0.1, 0.08), lead = ch(0.03, 0.2, 0.12), bass = ch(0.11, 0, 0), drums = ch(0.11, 0, 0.02);
  const sw = (eighth) => Math.floor(eighth / 2) * beat + (eighth % 2 ? beat * 0.58 : 0);
  const kick = (t, k) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.16);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9 * k, t + 0.006); g.gain.setTargetAtTime(0, t + 0.01, 0.09);
    o.connect(g).connect(drums); o.start(t); o.stop(t + 0.6);
  };
  const knock = (t, k) => { // golpe de aro: madera, no ruido
    for (const [f, v] of [[820, 0.35], [1390, 0.18]]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + 0.002); g.gain.setTargetAtTime(0, t + 0.003, 0.018);
      o.connect(g).connect(drums); o.start(t); o.stop(t + 0.2);
    }
  };
  let bar = 0;
  return (t) => {
    const i = bar % 4, [root, chord] = LOFI[i];
    // acorde arrastrado al principio y un eco en el "cuatro y"
    chord.forEach((m, k) => note(ac, keys, t + 0.02 + k * 0.03, m, beat * 2.6, 0.8 + human(0.1), EPIANO, 0.012));
    if (Math.random() < 0.7) chord.slice(1).forEach((m, k) => note(ac, keys, t + sw(7) + k * 0.02, m, beat * 1.2, 0.45, EPIANO, 0.012));
    note(ac, bass, t, root, beat * 1.6, 0.9, [[1, 1, 1.4], [2, 0.15, 0.4]], 0.02);
    note(ac, bass, t + sw(5), root + 7, beat * 0.8, 0.6, [[1, 1, 1.4], [2, 0.15, 0.4]], 0.02);
    if (bar >= 2) {
      kick(t, 1); kick(t + sw(5), 0.6);
      knock(t + beat, 0.8); knock(t + beat * 3, 0.8);
      if (Math.random() < 0.3) knock(t + sw(7), 0.35);
    }
    if (bar >= 4 && Math.random() < 0.6) { // melodía corta y espaciada
      let at = pickOne([0, 1, 2]);
      for (let n = 0; n < 3 && at < 8; n++) {
        note(ac, lead, t + sw(at) + 0.015, pickOne(LOFI_NOTES) + 12 * (Math.random() < 0.2), beat * 0.9, 0.8 + human(0.15), EPIANO, 0.01);
        at += pickOne([2, 3, 3]);
      }
    }
    bar++;
    return beat * 4;
  };
}

// ---------- Guitarra: punteo con los dedos (cuerda pulsada, Karplus-Strong) ----------
const strings = new WeakMap(); // ac -> Map(nota -> buffer)
function pluck(ac, midi) {
  let cache = strings.get(ac);
  if (!cache) strings.set(ac, cache = new Map());
  if (cache.has(midi)) return cache.get(midi);
  const sr = ac.sampleRate, n = Math.round(sr / hz(midi)), len = Math.floor(sr * 2.6);
  const buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0), ring = new Float32Array(n);
  for (let i = 0; i < n; i++) ring[i] = Math.random() * 2 - 1;
  for (let pass = 0; pass < 7; pass++) for (let i = 0; i < n; i++) ring[i] = (ring[i] + ring[(i + 1) % n]) / 2; // ataque más blando: yema, no púa
  let idx = 0, peak = 0;
  for (let i = 0; i < len; i++) {
    const a = ring[idx], b = ring[(idx + 1) % n];
    d[i] = a;
    ring[idx] = ((a + b) / 2) * 0.9985;
    idx = (idx + 1) % n;
    peak = Math.max(peak, Math.abs(a));
  }
  for (let i = 0; i < len; i++) d[i] /= peak || 1;
  cache.set(midi, buf);
  return buf;
}
// [bajo, quinta, tres notas de arriba]: Cmaj7, Am7, Dm7, G
const GUITAR = [[48, 55, [64, 67, 71]], [45, 52, [60, 64, 67]], [50, 57, [60, 65, 69]], [43, 50, [59, 62, 67]],
  [48, 55, [64, 67, 72]], [45, 52, [60, 64, 69]], [41, 48, [57, 60, 64]], [43, 50, [59, 62, 65]]];
function guitar(ac, out, echo) {
  const eighth = 60 / 78 / 2, ch = mixer(ac, out, echo), body = ch(0.2, 0, 0.07);
  const tone = ac.createBiquadFilter(); // cuerdas de nylon: sin agudos filosos
  tone.type = 'lowpass'; tone.frequency.value = 2000;
  tone.connect(body);
  const play = (t, midi, level, pan) => {
    const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
    s.buffer = pluck(ac, midi); g.gain.value = level; p.pan.value = pan;
    s.connect(g).connect(p).connect(tone);
    s.start(t); s.stop(t + 2.6);
  };
  let bar = 0;
  return (t) => {
    const [root, fifth, top] = GUITAR[bar % 8];
    const at = (e) => t + e * eighth + Math.random() * 0.012;
    // pulgar: fundamental y quinta · dedos: las de arriba, con una "pinza" al empezar
    [[0, root], [2, fifth], [4, root], [6, fifth]].forEach(([e, m]) => play(at(e), m, e ? 0.5 : 0.62, -0.15));
    play(at(0), top[2], 0.32, 0.18);
    const fingers = Math.random() < 0.5 ? [[1, 0], [3, 1], [5, 2], [7, 1]] : [[1, 1], [3, 0], [5, 1], [7, 2]];
    fingers.forEach(([e, k]) => play(at(e), top[k], 0.3 + human(0.05), 0.18));
    bar++;
    return eighth * 8;
  };
}

// ---------- Piano tranquilo: vals lento, bajo en el uno y el acorde en el dos ----------
const CALM = [[43, [59, 62, 66]], [38, [57, 61, 66]], [40, [59, 62, 67]], [45, [57, 61, 64]]]; // Gmaj7, Dmaj7, Em7, A
const CALM_TUNE = [78, 76, 74, 73, 71, 69, 81, 83];
function calm(ac, out, echo) {
  const beat = 60 / 64, ch = mixer(ac, out, echo);
  const low = ch(0.085, -0.15, 0.12), mid = ch(0.065, 0.05, 0.14), high = ch(0.08, 0.2, 0.18);
  let bar = 0, tune = 0;
  return (t) => {
    const [root, chord] = CALM[Math.floor(bar / 2) % 4 === 3 ? 2 + (bar % 2) : bar % 2];
    note(ac, low, t + 0.01, root, beat * 2.8, 0.85 + human(0.08), PIANO);
    chord.forEach((m, k) => note(ac, mid, t + beat + 0.015 + k * 0.012, m, beat * 1.7, 0.6 + human(0.08), PIANO));
    if (bar >= 2 && Math.random() < 0.65) { // una nota larga arriba, que baja de a poco
      tune = Math.max(0, Math.min(CALM_TUNE.length - 1, tune + pickOne([-1, 1, 1, 0, 2])));
      let m = CALM_TUNE[tune];
      const tones = chord.map((x) => x % 12);
      if (!tones.includes(m % 12) && Math.random() < 0.6) m = chord[chord.length - 1] + 12;
      note(ac, high, t + 0.02 + (Math.random() < 0.3 ? beat : 0), m, beat * 2.5, 0.75 + human(0.12), PIANO);
    }
    bar++;
    return beat * 3;
  };
}

/** Estaciones, en el orden en que se muestran. off: sin música. */
export const STATIONS = {
  bossa: { name: 'Bossa', icon: '🌴', about: 'Bossa nova tranquila', make: cafeMusic },
  jazz: { name: 'Piano de jazz', icon: '🎹', about: 'Trío de jazz, sin batería', make: jazz },
  lofi: { name: 'Lo-fi', icon: '🎧', about: 'Piano eléctrico y un pulso suave', make: lofi },
  guitar: { name: 'Guitarra', icon: '🎸', about: 'Guitarra criolla punteada', make: guitar },
  calm: { name: 'Piano tranquilo', icon: '🌙', about: 'Un vals lento', make: calm },
  off: { name: 'Apagada', icon: '🔇', about: 'Sin música', make: null },
};
export const DEFAULT_STATION = 'bossa';
export const cleanStation = (id) => (Object.hasOwn(STATIONS, id) ? id : DEFAULT_STATION);

/** Quién manda: la versión más alta y, si empatan, el id mayor. r: { s, v, by } */
export const newerRadio = (a, b) => (!b ? a : !a ? b : a.v !== b.v ? (a.v > b.v ? a : b) : String(a.by) >= String(b.by) ? a : b); // iguales: se queda con a
