// Ambientes de cada lugar, generados con Web Audio (no hay archivos de audio).
// Cada ambiente recibe (ac, out) y devuelve { fill(until), stop() }: fill programa los sonidos que
// empiezan antes de `until`. Para sumar un lugar, agregarlo a AMBIENTS, al final.
import { STATIONS, cleanStation } from './radio.js';
import { between, echoOf, noiseBuffer, pick, puff, ring, roomTone, schedule, spot, whistle } from './synth.js';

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
/** Aire libre: brisa y hojas que se mueven con cada ráfaga. Devuelve cómo apagarla. */
function breeze(ac, out, k = 1) {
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
  layer('lowpass', 420, 0.3, 0.13 * k, [[0.071, 0.05 * k], [0.113, 0.03 * k]]); // brisa
  layer('bandpass', 3800, 0.5, 0.035 * k, [[0.071, 0.016 * k], [0.19, 0.01 * k]]); // hojas
  noise.start();
  return () => { noise.stop(); lfos.forEach((l) => l.stop()); };
}

/** Terraza de día: pájaros. */
export function terrace(ac, out) {
  const stop = breeze(ac, out), echo = echoOf(ac, 1.4);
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
    stop,
  };
}


/** Terraza de noche: grillos, cada uno en su lugar y a su ritmo, con menos brisa. */
export function terraceNight(ac, out) {
  const stop = breeze(ac, out, 0.55), echo = echoOf(ac, 1.4);
  echo.connect(out);
  const cricket = (pan, level, hz, every) => {
    const p = ac.createStereoPanner(), dry = ac.createGain(), wet = ac.createGain();
    p.pan.value = pan; dry.gain.value = level; wet.gain.value = level * 0.12;
    p.connect(dry).connect(out);
    p.connect(wet).connect(echo);
    return {
      first: [0.1, 3], gap: [1.5, 7],
      play(t) { // un rato cantando: "cri-cri", tres golpecitos por canto
        const n = 5 + Math.floor(Math.random() * 14), soft = between(0.6, 1);
        for (let i = 0; i < n; i++) {
          const k = soft * Math.min(1, (i + 1) / 3, (n - i) / 3); // entra y sale de a poco
          for (let j = 0; j < 3; j++) whistle(ac, p, t + i * every + j * 0.034, 0.026, [[0, hz * 0.985], [0.4, hz], [1, hz * 0.99]], k * (0.7 + j * 0.15));
        }
        return n * every;
      },
    };
  };
  const fill = schedule(ac, [
    cricket(-0.6, 0.085, 4250, 0.46), cricket(0.5, 0.068, 4480, 0.52), cricket(0.1, 0.038, 4050, 0.6),
    cricket(0.85, 0.03, 4650, 0.43), cricket(-0.9, 0.027, 4380, 0.56),
  ]);
  return { fill, stop };
}

/** Lluvia mansa: sobre todo gotas sueltas y, muy atrás, un fondo grave y parejo (sin viento). k: fuerza · inside: se oye de adentro */
const rainfall = (k, inside = false) => (ac, out) => {
  const noise = noiseBuffer(ac, 9), echo = echoOf(ac, inside ? 0.5 : 1);
  echo.connect(out);
  const bed = roomTone(ac, out, noise, inside ? 380 : 1300, (inside ? 0.065 : 0.08) * k);
  const cut = inside ? 1500 : 7000;
  const places = Array.from({ length: 6 }, () => spot(ac, out, echo, { level: inside ? 0.8 : 1.1, wet: 0.08, cut, side: 0.9 })); // dónde pegan
  const fill = schedule(ac, [
    { // gotitas
      first: [0, 0.1], gap: [0.02 / k, 0.11 / k],
      play(t) { puff(ac, pick(places), t, noise, { hz: between(1400, 4200), q: 1.6, level: between(0.25, 1), attack: 0.001, decay: between(0.012, 0.035) }); return 0; },
    },
    { // alguna más grande, sobre un charco o el vidrio
      first: [0.4, 1], gap: [0.35 / k, 1.6 / k],
      play(t) { const hz = between(650, 1250); whistle(ac, pick(places), t, 0.045, [[0, hz], [1, hz * between(1.3, 1.7)]], between(0.03, 0.08)); return 0; },
    },
  ]);
  return { fill, stop() { bed.stop(); } };
};

/** Cafetería: la radio (src/radio.js) y, cada tanto, una taza, una cucharita o unas gotas de café. */
export function kitchen(ac, speakers, station = 'bossa') {
  const out = ac.createGain(); // a la par de los otros ambientes
  out.gain.value = 1;
  out.connect(speakers);
  const noise = noiseBuffer(ac, 2), echo = echoOf(ac, 0.9);
  echo.connect(out);
  const clink = (at, t, k = 1) => {
    const hz = between(2100, 3400);
    ring(ac, at, t, [[hz, 0.3 * k, 0.28], [hz * 1.83, 0.2 * k, 0.16], [hz * 2.71, 0.1 * k, 0.09]]);
  };
  const fill = schedule(ac, [
    ...(STATIONS[cleanStation(station)].make ? [{ first: [0.3, 0.3], gap: [0, 0], play: STATIONS[cleanStation(station)].make(ac, out, echo) }] : []),
    { // taza que se apoya en el plato
      first: [3, 7], gap: [7, 18],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.09 });
        clink(at, t);
        if (Math.random() < 0.6) clink(at, t + between(0.05, 0.12), 0.5);
        puff(ac, at, t, noise, { type: 'lowpass', hz: 350, level: 0.8, decay: 0.06 });
        return 0.4;
      },
    },
    { // cucharita revolviendo
      first: [10, 20], gap: [22, 45],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.045 }), hz = between(3000, 3900), n = 6 + Math.floor(Math.random() * 6);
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
    { // últimas gotas de la cafetera
      first: [14, 25], gap: [25, 50],
      play(t) {
        const at = spot(ac, out, echo, { level: 0.08, side: 0.5 });
        let x = 0;
        for (let i = 0; i < 6; i++) {
          const hz = between(700, 1200);
          whistle(ac, at, t + x, 0.05, [[0, hz], [1, hz * 1.7]], 0.2);
          x += between(0.2, 0.5);
        }
        return x;
      },
    },
  ]);
  return { fill, stop() {} }; // lo ya programado se apaga con el fundido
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

let rumble = null; // el ruido de los truenos se arma una sola vez
/** Trueno. far: 0 (cerca: arranca con un chasquido) a 1 (lejos: sólo retumba) · inside: se oye de adentro. Devuelve cuánto dura. */
export function thunder(ac, out, t, { far = 0.5, inside = false } = {}) {
  if (rumble?.ac !== ac) rumble = { ac, noise: noiseBuffer(ac, 6) };
  const { noise } = rumble, cut = ac.createBiquadFilter(), pan = ac.createStereoPanner(), g = ac.createGain();
  cut.type = 'lowpass';
  cut.frequency.value = inside ? 420 : 2600 - far * 1700;
  pan.pan.value = between(-0.5, 0.5);
  g.gain.value = (inside ? 0.6 : 1) * (1 - far * 0.55);
  cut.connect(pan).connect(g).connect(out);
  if (far < 0.35) [0, 0.05, 0.13].forEach((d, i) => puff(ac, cut, t + d, noise, { hz: 1500, to: 500, q: 0.6, level: 0.5 - i * 0.1, attack: 0.006, decay: 0.16 }));
  let at = far * 0.25; // retumba: varios golpes graves que se pisan y se van apagando
  const n = 5 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const k = (1 - i / (n + 1)) * between(0.7, 1);
    puff(ac, cut, t + at, noise, { type: 'lowpass', hz: between(260, 420), to: 90, q: 0.4, level: 0.85 * k, attack: 0.05 + far * 0.2, hold: 0.1, decay: between(1.1, 2) });
    at += between(0.18, 0.6);
  }
  return at + 2.4;
}

/** Pajarito suelto, para probar el volumen donde no hay ambiente. */
export const sample = (ac, out, t) => BIRDS.sparrow(ac, out, t);

// Nombre del sector (ZONES en src/game/map.js) → cómo se arma
export const AMBIENTS = {
  terrace, terraceNight, kitchen, games,
  ...Object.fromEntries(Object.keys(STATIONS).map((id) => [`kitchen:${id}`, (ac, out) => kitchen(ac, out, id)])), // con la radio en esa estación
  drizzle: rainfall(0.45), rain: rainfall(0.75), downpour: rainfall(1), rainInside: rainfall(0.6, true),
};
