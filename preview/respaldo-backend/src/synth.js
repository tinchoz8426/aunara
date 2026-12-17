// Piezas para armar sonidos con Web Audio: las usan src/ambients.js y src/effects.js

export const between = (a, b) => a + Math.random() * (b - a);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Ruido rosa estéreo que se repite sin que se note la unión. */
export function noiseBuffer(ac, seconds) {
  const n = Math.floor(ac.sampleRate * seconds), seam = Math.floor(ac.sampleRate * 0.5);
  const buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(n + seam);
    let a = 0, b = 0, c = 0;
    for (let i = 0; i < raw.length; i++) {
      const w = Math.random() * 2 - 1;
      a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527;
      raw[i] = (a + b + c + w * 0.1848) * 0.12;
    }
    const out = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      const k = i / seam; // el comienzo se funde con lo que seguía después del final
      out[i] = k < 1 ? raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k) : raw[i];
    }
  }
  return buf;
}

/** Eco: 1.4 s es aire libre; más corto, un lugar cerrado. */
export function echoOf(ac, seconds) {
  const n = Math.floor(ac.sampleRate * seconds), buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  }
  const conv = ac.createConvolver();
  conv.buffer = buf;
  return conv;
}

/** Un silbido: points = [[momento 0..1, Hz], ...]. */
export function whistle(ac, out, t, dur, points, level) {
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.setPeriodicWave(ac.createPeriodicWave(new Float32Array([0, 0, 0, 0]), new Float32Array([0, 1, 0.1, 0.03])));
  osc.frequency.setValueAtTime(points[0][1], t);
  for (const [at, hz] of points.slice(1)) osc.frequency.exponentialRampToValueAtTime(hz, t + at * dur);
  const rise = Math.min(0.02, dur * 0.25);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + rise);
  g.gain.setValueAtTime(level, t + dur * 0.55);
  g.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Golpe de algo que resuena (taza, bola, madera): modes = [[Hz, volumen, segundos], ...]. */
export function ring(ac, out, t, modes) {
  for (const [hz, level, decay] of modes) {
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.frequency.value = hz;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + decay + 0.02);
  }
}

/** Soplido o golpe seco, hecho con ruido filtrado. to: Hz donde termina el filtro. */
export function puff(ac, out, t, buffer, { type = 'bandpass', hz, to = hz, q = 1, level, attack = 0.002, hold = 0, decay }) {
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  const end = t + attack + hold + decay;
  src.buffer = buffer;
  src.loop = true;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(hz, t);
  f.frequency.exponentialRampToValueAtTime(to, end);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + attack);
  g.gain.setValueAtTime(level, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  src.connect(f).connect(g).connect(out);
  src.start(t, between(0, buffer.duration - 1));
  src.stop(end + 0.02);
}

/** Un lugar del ambiente: a un costado o al otro, cerca o lejos. Ahí se conecta cada sonido. */
export function spot(ac, out, echo, { level = 1, wet = 0.25, cut = 9000, side = 0.8 } = {}) {
  const tone = ac.createBiquadFilter(), pan = ac.createStereoPanner(), dry = ac.createGain(), send = ac.createGain();
  const near = between(0.45, 1);
  tone.type = 'lowpass';
  tone.frequency.value = cut * near;
  pan.pan.value = between(-side, side);
  dry.gain.value = level * near;
  send.gain.value = level * wet;
  tone.connect(pan);
  pan.connect(dry).connect(out);
  pan.connect(send).connect(echo);
  return tone;
}

/** Sonidos sueltos: cada uno se repite a su ritmo. list = [{ first, gap: [min, max], play: (t) => segundos }] */
export function schedule(ac, list) {
  const start = ac.currentTime;
  const next = list.map((x) => start + between(...x.first));
  return (until) => list.forEach((x, i) => {
    next[i] = Math.max(next[i], ac.currentTime + 0.05);
    while (next[i] < until) next[i] += x.play(next[i]) + between(...x.gap);
  });
}

/** Fondo parejo de un lugar cerrado. */
export function roomTone(ac, out, buffer, hz, level) {
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buffer;
  src.loop = true;
  f.type = 'lowpass';
  f.frequency.value = hz;
  g.gain.value = level;
  src.connect(f).connect(g).connect(out);
  src.start();
  return src;
}
