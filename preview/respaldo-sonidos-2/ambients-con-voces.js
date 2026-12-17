// Ambientes de cada lugar, generados con Web Audio (no hay archivos de audio).
// Cada ambiente recibe (ac, out) y devuelve { fill(until), stop() }: fill programa los sonidos que
// empiezan antes de `until`. Para sumar un lugar, agregarlo a AMBIENTS, al final.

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

/** Eco: 1.4 s es aire libre; más corto, un lugar cerrado. */
function echoOf(ac, seconds) {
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

/** Golpe de algo que resuena (taza, bola, madera): modes = [[Hz, volumen, segundos], ...]. */
function ring(ac, out, t, modes) {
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
function puff(ac, out, t, buffer, { type = 'bandpass', hz, to = hz, q = 1, level, attack = 0.002, hold = 0, decay }) {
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
function spot(ac, out, echo, { level = 1, wet = 0.25, cut = 9000, side = 0.8 } = {}) {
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
function schedule(ac, list) {
  const start = ac.currentTime;
  const next = list.map((x) => start + between(...x.first));
  return (until) => list.forEach((x, i) => {
    next[i] = Math.max(next[i], ac.currentTime + 0.05);
    while (next[i] < until) next[i] += x.play(next[i]) + between(...x.gap);
  });
}

/** Fondo parejo de un lugar cerrado. */
function roomTone(ac, out, buffer, hz, level) {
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
  const echo = echoOf(ac, 1.4);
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


/** Alguien charlando lejos: sílabas con forma de vocal, sin palabras. */
function talker(ac, out, echo, { hz, level }) {
  const osc = ac.createOscillator(), amp = ac.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = hz;
  amp.gain.value = 0;
  const at = spot(ac, out, echo, { level, wet: 0.5, cut: 2600 });
  const formants = [[500, 5, 1], [1300, 8, 0.45], [2500, 9, 0.15]].map(([f0, q, k]) => {
    const f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.frequency.value = f0; f.Q.value = q;
    g.gain.value = k;
    osc.connect(f).connect(g).connect(amp);
    return f;
  });
  amp.connect(at);
  osc.start();
  const VOWELS = [[750, 1300], [450, 1900], [320, 2200], [480, 900], [340, 780]]; // a e i o u
  return {
    osc,
    /** Una frase desde t; devuelve cuánto dura. */
    say(t) {
      const n = 4 + Math.floor(Math.random() * 11);
      let x = 0;
      for (let i = 0; i < n; i++) {
        const dur = between(0.11, 0.21) * (i === n - 1 ? 1.5 : 1), v = pick(VOWELS), s = t + x;
        const tune = hz * (1.12 - 0.22 * (i / n)) * between(0.94, 1.08); // la voz baja hacia el final
        osc.frequency.setTargetAtTime(tune, s, 0.04);
        formants[0].frequency.setTargetAtTime(v[0] * between(0.93, 1.07), s, 0.025);
        formants[1].frequency.setTargetAtTime(v[1] * between(0.93, 1.07), s, 0.025);
        amp.gain.setTargetAtTime(between(0.55, 1), s, 0.018);
        amp.gain.setTargetAtTime(between(0.02, 0.2), s + dur * 0.62, 0.025);
        x += dur;
      }
      amp.gain.setTargetAtTime(0, t + x, 0.04);
      return x;
    },
  };
}

/** Cafetería: murmullo de charla, tazas, cucharitas y la cafetera. */
export function kitchen(ac, speakers) {
  const out = ac.createGain(); // a la par de los otros ambientes
  out.gain.value = 2.1;
  out.connect(speakers);
  const noise = noiseBuffer(ac, 5), echo = echoOf(ac, 0.7);
  echo.connect(out);
  const tone = roomTone(ac, out, noise, 260, 0.07);
  const voices = [98, 112, 128, 185, 205, 228].map((hz) => talker(ac, out, echo, { hz: hz * between(0.95, 1.05), level: 0.085 }));
  const clink = (at, t, k = 1) => {
    const hz = between(2100, 3400);
    ring(ac, at, t, [[hz, 0.3 * k, 0.28], [hz * 1.83, 0.2 * k, 0.16], [hz * 2.71, 0.1 * k, 0.09]]);
    puff(ac, at, t, noise, { hz: 4000, level: 0.5 * k, decay: 0.012 });
  };
  const fill = schedule(ac, [
    ...voices.map((v) => ({ first: [0, 3], gap: [0.5, 4.5], play: (t) => v.say(t) })),
    { // taza que se apoya en el plato
      first: [0.8, 2], gap: [2.5, 8],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.1 });
        clink(at, t);
        if (Math.random() < 0.6) clink(at, t + between(0.05, 0.12), 0.5);
        puff(ac, at, t, noise, { type: 'lowpass', hz: 350, level: 0.8, decay: 0.06 });
        return 0.4;
      },
    },
    { // cucharita revolviendo
      first: [5, 10], gap: [12, 26],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.05 }), hz = between(3000, 3900), n = 7 + Math.floor(Math.random() * 7);
        let x = 0;
        for (let i = 0; i < n; i++) {
          const k = hz * (i % 2 ? 1.04 : 1) * between(0.99, 1.01);
          ring(ac, at, t + x, [[k, 0.3 * between(0.5, 1), 0.09], [k * 1.9, 0.12, 0.05]]);
          x += between(0.15, 0.2);
        }
        ring(ac, at, t + x + 0.2, [[hz * 0.9, 0.4, 0.4], [hz * 1.75, 0.2, 0.2]]); // golpecito en el borde
        ring(ac, at, t + x + 0.36, [[hz * 0.9, 0.3, 0.4], [hz * 1.75, 0.15, 0.2]]);
        return x + 0.8;
      },
    },
    { // cafetera: bomba, chorrito y vapor
      first: [2.5, 5], gap: [16, 34],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.11, side: 0.5, cut: 8000 });
        const brew = between(3, 4.5);
        puff(ac, at, t, noise, { hz: 190, q: 4, level: 0.9, attack: 0.25, hold: brew, decay: 0.4 });
        puff(ac, at, t + 0.8, noise, { hz: 1500, to: 2300, q: 2, level: 0.28, attack: 0.6, hold: brew - 0.6, decay: 0.7 }); // se llena la taza
        for (let x = brew + 0.9; x < brew + 2.6; x += between(0.18, 0.45)) { // últimas gotas
          const hz = between(700, 1200);
          whistle(ac, at, t + x, 0.05, [[0, hz], [1, hz * 1.7]], 0.12);
        }
        const steam = between(1.4, 2.6), s = t + brew + 3.2;
        puff(ac, at, s, noise, { hz: 5200, to: 3600, q: 0.7, level: 0.6, attack: 0.12, hold: steam, decay: 0.5 });
        return brew + 3.8 + steam;
      },
    },
  ]);
  return { fill, stop() { tone.stop(); voices.forEach((v) => v.osc.stop()); } };
}

/** Sala de juegos: los arcades de fondo, el pool y el metegol. */
export function games(ac, speakers) {
  const out = ac.createGain(); // a la par de los otros ambientes
  out.gain.value = 2.1;
  out.connect(speakers);
  const noise = noiseBuffer(ac, 5), echo = echoOf(ac, 0.8);
  echo.connect(out);
  const tone = roomTone(ac, out, noise, 200, 0.08);
  const beep = (at, t, hz, dur, level, to = hz, type = 'square') => {
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(level, t);
    g.gain.setValueAtTime(level, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur);
    osc.connect(g).connect(at);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };
  const SCALE = [0, 3, 5, 7, 10, 12, 15, 17]; // pentatónica menor
  const note = (root, k) => root * 2 ** (SCALE[k] / 12);
  const ball = (at, t, k) => { // dos bolas de pool que chocan
    ring(ac, at, t, [[2350 * between(0.97, 1.03), 0.5 * k, 0.035], [3900, 0.25 * k, 0.02]]);
    puff(ac, at, t, noise, { hz: 2600, q: 1.5, level: 1.3 * k, decay: 0.014 });
  };
  const wood = (at, t, k) => {
    ring(ac, at, t, [[between(240, 330), 0.5 * k, 0.07], [between(680, 820), 0.22 * k, 0.04]]);
    puff(ac, at, t, noise, { hz: 1100, level: 0.9 * k, decay: 0.02 });
  };
  const fill = schedule(ac, [
    { // musiquita de un arcade que espera jugador
      first: [0.3, 1.5], gap: [1.5, 5],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.035, cut: 3200, wet: 0.4 });
        const root = pick([220, 247, 262, 294]), step = pick([0.11, 0.125, 0.14]);
        const riff = Array.from({ length: 8 }, () => (Math.random() < 0.2 ? null : Math.floor(Math.random() * SCALE.length)));
        const bars = pick([2, 3, 4]);
        for (let i = 0; i < bars * 8; i++) {
          const k = riff[i % 8];
          if (k !== null) beep(at, t + i * step, note(root * 2, k), step * 0.85, 0.4);
          if (i % 4 === 0) beep(at, t + i * step, note(root / 2, i % 16 < 8 ? 0 : 3), step * 2.6, 0.6, undefined, 'triangle');
        }
        return bars * 8 * step;
      },
    },
    { // efectos de los juegos: moneda, disparos, explosión, salto
      first: [1, 3], gap: [1.2, 5],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.035, cut: 4200, wet: 0.4 });
        const kind = pick(['coin', 'laser', 'laser', 'boom', 'jump', 'up']);
        if (kind === 'coin') { beep(at, t, 988, 0.08, 0.5); beep(at, t + 0.08, 1319, 0.35, 0.5); return 0.45; }
        if (kind === 'jump') { beep(at, t, 260, 0.18, 0.5, 780); return 0.2; }
        if (kind === 'up') { [0, 2, 3, 5].forEach((k, i) => beep(at, t + i * 0.07, note(523, k), 0.07, 0.45)); return 0.3; }
        if (kind === 'boom') { puff(ac, at, t, noise, { type: 'lowpass', hz: 1800, to: 120, level: 4, hold: 0.05, decay: 0.6 }); return 0.7; }
        const n = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) beep(at, t + i * 0.16, 1500, 0.12, 0.4, 260);
        return n * 0.16;
      },
    },
    { // pool: el taco, los choques y, a veces, una que cae en la tronera
      first: [1.5, 3], gap: [5, 11],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.14, side: 0.6 });
        wood(at, t, 0.35);
        let x = between(0.25, 0.5), k = 1;
        const n = 1 + Math.floor(Math.random() * 5);
        for (let i = 0; i < n; i++) { ball(at, t + x, k); x += between(0.04, 0.4); k *= 0.72; }
        if (Math.random() < 0.45) {
          x += between(0.3, 0.6);
          puff(ac, at, t + x, noise, { type: 'lowpass', hz: 300, level: 2, decay: 0.12 });
          puff(ac, at, t + x + 0.1, noise, { hz: 420, to: 250, q: 3, level: 0.7, attack: 0.05, hold: 0.5, decay: 0.4 }); // rueda por adentro
          ball(at, t + x + 1.05, 0.3);
          x += 1.1;
        }
        return x;
      },
    },
    { // metegol: golpes cortitos, las varillas y el gol
      first: [3, 6], gap: [4, 10],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.1, side: 0.7, cut: 5500 });
        const n = 6 + Math.floor(Math.random() * 12);
        let x = 0;
        for (let i = 0; i < n; i++) {
          wood(at, t + x, between(0.3, 0.9));
          if (Math.random() < 0.3) puff(ac, at, t + x, noise, { hz: 1900, to: 2700, q: 5, level: 0.5, attack: 0.03, decay: 0.12 }); // varilla
          x += between(0.07, 0.42);
        }
        if (Math.random() < 0.5) { // ¡gol!
          wood(at, t + x, 1.3);
          [0.09, 0.16, 0.21, 0.25].forEach((d, i) => wood(at, t + x + d, 0.6 - i * 0.12));
          x += 0.4;
        }
        return x;
      },
    },
  ]);
  return { fill, stop() { tone.stop(); } };
}

/** Pajarito suelto, para probar el volumen donde no hay ambiente. */
export const sample = (ac, out, t) => BIRDS.sparrow(ac, out, t);

// Nombre del sector (ZONES en src/game/map.js) → cómo se arma
export const AMBIENTS = { terrace, kitchen, games };
