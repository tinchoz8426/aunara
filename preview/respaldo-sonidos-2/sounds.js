// Sonidos de ambiente, generados con Web Audio (no hay archivos de audio).
// Para sumar otro lugar: agregarlo a AMBIENTS (nombre del sector → cómo se arma) y listo.

const KEY = 'aunara.sounds';
export const soundsOn = () => localStorage.getItem(KEY) !== '0'; // prendidos salvo que los apagues
export const saveSoundsOn = (on) => localStorage.setItem(KEY, on ? '1' : '0');

const FADE_IN = 1.5, FADE_OUT = 0.8; // segundos
const between = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// ---------- Piezas ----------
/** Ruido rosa estéreo que se repite sin que se note la unión. */
function noiseBuffer(ac, seconds) {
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

/** Eco suave de aire libre. */
function openAir(ac) {
  const n = Math.floor(ac.sampleRate * 1.4), buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  }
  const conv = ac.createConvolver();
  conv.buffer = buf;
  return conv;
}

/** Un silbido: points = [[momento 0..1, Hz], ...]. */
function whistle(ac, out, t, dur, points, level) {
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

// ---------- Pájaros: cada uno canta desde t y devuelve cuánto dura ----------
const BIRDS = {
  // "chip, chip-chip"
  sparrow(ac, out, t) {
    const hz = between(3600, 4600), n = 2 + Math.floor(Math.random() * 4);
    let at = 0;
    for (let i = 0; i < n; i++) {
      const k = hz * between(0.96, 1.04);
      whistle(ac, out, t + at, 0.07, [[0, k * 0.85], [0.3, k * 1.15], [1, k * 0.8]], 0.5);
      at += between(0.13, 0.3);
    }
    return at;
  },
  // Zorzal: frase silbada, con notas que suben y bajan
  thrush(ac, out, t) {
    const base = between(1900, 2400), scale = [1, 1.125, 1.25, 1.5, 1.667];
    const n = 4 + Math.floor(Math.random() * 4);
    let at = 0;
    for (let i = 0; i < n; i++) {
      const hz = base * pick(scale), dur = between(0.12, 0.26);
      whistle(ac, out, t + at, dur, [[0, hz * between(0.88, 1.1)], [0.4, hz], [1, hz * between(0.9, 1.15)]], 0.55);
      at += dur + between(0.03, 0.12);
    }
    return at;
  },
  // Trino: notas cortas, cada vez más rápidas
  trill(ac, out, t) {
    const hz = between(3000, 3900), n = 10 + Math.floor(Math.random() * 8);
    let at = 0, gap = 0.12;
    for (let i = 0; i < n; i++) {
      const k = hz * (1 - 0.15 * (i / n));
      whistle(ac, out, t + at, 0.045, [[0, k * 1.12], [1, k * 0.88]], 0.4 * Math.sin(Math.PI * (i + 1) / (n + 1)));
      at += gap;
      gap = Math.max(0.058, gap * 0.92);
    }
    return at;
  },
  // Benteveo: "bien-te-veo"
  kiskadee(ac, out, t) {
    const hz = between(2200, 2600);
    whistle(ac, out, t, 0.2, [[0, hz * 0.8], [0.5, hz * 1.1], [1, hz]], 0.5);
    whistle(ac, out, t + 0.25, 0.09, [[0, hz * 0.9], [1, hz * 0.95]], 0.4);
    whistle(ac, out, t + 0.38, 0.36, [[0, hz * 0.85], [0.35, hz * 1.2], [1, hz * 0.75]], 0.55);
    return 0.75;
  },
  // Torcaza: arrullo grave y tranquilo
  dove(ac, out, t) {
    const hz = between(460, 540);
    [[0, 0.22, 1], [0.32, 0.5, 1.12], [0.98, 0.32, 1], [1.42, 0.34, 0.98]].forEach(([at, dur, k]) => {
      whistle(ac, out, t + at, dur, [[0, hz * k * 0.94], [0.4, hz * k], [1, hz * k * 0.95]], 0.5);
    });
    return 1.8;
  },
};
const CHOIR = ['sparrow', 'sparrow', 'sparrow', 'thrush', 'thrush', 'trill', 'kiskadee', 'dove'];

/** Un pájaro cualquiera, a un costado o al otro, cerca o lejos. */
export function bird(ac, out, echo, t, kind = pick(CHOIR)) {
  const far = Math.random(); // 0 = al lado, 1 = lejos: más bajito, apagado y con más eco
  const tone = ac.createBiquadFilter(), pan = ac.createStereoPanner(), dry = ac.createGain(), wet = ac.createGain();
  tone.type = 'lowpass';
  tone.frequency.value = 9000 - far * 5000;
  pan.pan.value = between(-0.85, 0.85);
  dry.gain.value = 0.16 * (1 - far * 0.75);
  wet.gain.value = 0.05 + far * 0.04;
  tone.connect(pan);
  pan.connect(dry).connect(out);
  pan.connect(wet).connect(echo);
  return BIRDS[kind](ac, tone, t);
}

// ---------- Ambientes ----------
/** Terraza: brisa, hojas que se mueven con cada ráfaga y pájaros. */
export function terrace(ac, out) {
  const noise = ac.createBufferSource();
  noise.buffer = noiseBuffer(ac, 11);
  noise.loop = true;
  const lfos = [];
  const layer = (type, hz, q, base, sway) => {
    const f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = type; f.frequency.value = hz; f.Q.value = q;
    g.gain.value = base;
    for (const [speed, depth] of sway) { // las ráfagas: ondas lentas que no coinciden entre sí
      const lfo = ac.createOscillator(), d = ac.createGain();
      lfo.frequency.value = speed;
      d.gain.value = depth;
      lfo.connect(d).connect(g.gain);
      lfo.start();
      lfos.push(lfo);
    }
    noise.connect(f).connect(g).connect(out);
  };
  layer('lowpass', 420, 0.3, 0.13, [[0.071, 0.05], [0.113, 0.03]]); // brisa
  layer('bandpass', 3800, 0.5, 0.035, [[0.071, 0.016], [0.19, 0.01]]); // hojas
  noise.start();
  const echo = openAir(ac);
  echo.connect(out);

  let next = ac.currentTime + 0.6;
  return {
    /** Programa los cantos que empiezan antes de `until`. */
    fill(until) {
      next = Math.max(next, ac.currentTime + 0.05);
      while (next < until) {
        const dur = bird(ac, out, echo, next);
        if (Math.random() < 0.3) bird(ac, out, echo, next + dur * between(0.5, 1.2)); // otro le contesta
        next += dur + between(0.8, 4.5);
      }
    },
    stop() { noise.stop(); lfos.forEach((l) => l.stop()); },
  };
}

const AMBIENTS = { terrace };

// ---------- Reproducción ----------
let ac = null;
let master = null;
let current = null; // { name, gain, scene, timer }
let sleep = null;

function context() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!ac && AC) {
    ac = new AC();
    master = ac.createDynamicsCompressor(); // por si cantan varios a la vez
    master.connect(ac.destination);
  }
  return ac;
}

// El navegador no deja sonar nada hasta el primer click o tecla
const wake = () => { if (current && ac?.state === 'suspended') ac.resume().catch(() => {}); };
if (typeof window !== 'undefined') for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, wake, true);

/** Deja sonando el ambiente `name` (o ninguno, con null), con un fundido. */
export function playAmbient(name) {
  const build = AMBIENTS[name];
  if ((current?.name ?? null) === (build ? name : null)) return;
  if (current) {
    const { gain, scene, timer } = current;
    current = null;
    clearInterval(timer);
    const t = ac.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0, t, FADE_OUT / 4);
    setTimeout(() => { scene.stop(); gain.disconnect(); }, FADE_OUT * 1000 + 200);
  }
  clearTimeout(sleep);
  if (!build || !context()) {
    sleep = setTimeout(() => { if (!current) ac?.suspend().catch(() => {}); }, FADE_OUT * 1000 + 400); // no gastar de más
    return;
  }
  ac.resume().catch(() => {});
  const gain = ac.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(1, ac.currentTime, FADE_IN / 4);
  gain.connect(master);
  const scene = build(ac, gain);
  scene.fill(ac.currentTime + 3);
  current = { name, gain, scene, timer: setInterval(() => scene.fill(ac.currentTime + 3), 1000) };
}

/** Un pajarito, para confirmar que los sonidos quedaron prendidos. */
export function chirp() {
  if (!context()) return;
  ac.resume().then(() => {
    const g = ac.createGain();
    g.gain.value = 0.12;
    g.connect(master);
    BIRDS.sparrow(ac, g, ac.currentTime + 0.05);
    setTimeout(() => g.disconnect(), 2500);
    if (!current) { clearTimeout(sleep); sleep = setTimeout(() => { if (!current) ac.suspend().catch(() => {}); }, 2600); }
  }).catch(() => {});
}
