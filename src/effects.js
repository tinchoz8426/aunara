// Efectos cortos, generados con Web Audio: pasos, puertas, aparatos y avisos.
// Cada uno es (ac, out, t, opciones) => segundos que dura.
import { between, noiseBuffer, pick, puff, ring, whistle } from './synth.js';

let noise = null; // se arma una sola vez
const noiseOf = (ac) => (noise?.sampleRate === ac.sampleRate ? noise : (noise = noiseBuffer(ac, 2)));

// ---------- Piezas ----------
const thud = (ac, out, t, hz, level, decay = 0.09) => {
  ring(ac, out, t, [[hz, level, decay], [hz * 1.6, level * 0.4, decay * 0.6]]);
  puff(ac, out, t, noiseOf(ac), { type: 'lowpass', hz: hz * 4, level: level * 1.6, decay: decay * 0.5 });
};
const click = (ac, out, t, hz = 2400, level = 0.1) => {
  puff(ac, out, t, noiseOf(ac), { hz, q: 1.5, level: level * 3, decay: 0.014 });
  ring(ac, out, t, [[hz * 0.7, level, 0.02]]);
};
const bubble = (ac, out, t, hz, level) => whistle(ac, out, t, 0.06, [[0, hz], [1, hz * 1.6]], level);
/** Líquido que cae en un vaso: burbujas cada vez más agudas. */
const pour = (ac, out, t, dur, level, low = 380) => {
  for (let x = 0; x < dur; x += between(0.035, 0.075)) bubble(ac, out, t + x, low * (1 + 0.9 * (x / dur)) * between(0.85, 1.2), level * between(0.4, 1));
};
const beep = (ac, out, t, hz, level, decay = 0.12) => ring(ac, out, t, [[hz, level, decay], [hz * 3, level * 0.08, decay * 0.5]]);
/** Motor bajito y parejo. */
const motor = (ac, out, t, dur, hz, level) => {
  const osc = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.value = hz;
  f.type = 'lowpass';
  f.frequency.value = 500;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.12);
  g.gain.setValueAtTime(level, t + Math.max(0.12, dur - 0.1));
  g.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(f).connect(g).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
};
const cup = (ac, out, t, level) => {
  const hz = between(2200, 2900);
  ring(ac, out, t, [[hz, level, 0.25], [hz * 1.83, level * 0.5, 0.14]]);
};

// ---------- Pasos, según el piso (floorAt en src/game/map.js) ----------
const STEPS = {
  wood(ac, out, t, k) { thud(ac, out, t, 150 * k, 0.1, 0.07); click(ac, out, t + 0.004, 900 * k, 0.022); },
  deck(ac, out, t, k) { thud(ac, out, t, 115 * k, 0.1, 0.1); click(ac, out, t + 0.004, 700 * k, 0.02); }, // hueco por abajo
  carpet(ac, out, t, k) { puff(ac, out, t, noiseOf(ac), { type: 'lowpass', hz: 420 * k, level: 0.28, attack: 0.008, decay: 0.07 }); },
  tile(ac, out, t, k) { click(ac, out, t, 1900 * k, 0.034); thud(ac, out, t, 210 * k, 0.07, 0.045); },
  grass(ac, out, t, k) { // dos roces cortitos
    for (const [x, hz, v] of [[0, 2600, 0.2], [0.035, 3500, 0.15]]) puff(ac, out, t + x, noiseOf(ac), { hz: hz * k, q: 0.8, level: v, attack: 0.012, decay: 0.05 });
    puff(ac, out, t, noiseOf(ac), { type: 'lowpass', hz: 300, level: 0.3, decay: 0.05 });
  },
};

// ---------- Aparatos: ms = cuánto tarda la acción ----------
const USES = {
  fridge(ac, out, t, d) {
    thud(ac, out, t, 130, 0.16);
    [0.1, 0.16, 0.24].forEach((x) => ring(ac, out, t + x, [[between(2500, 3600), 0.025, 0.12]])); // botellas
    [0.55, 0.8].forEach((x) => click(ac, out, t + x, between(700, 1300), 0.05));
    thud(ac, out, t + d - 0.12, 95, 0.17, 0.13);
  },
  microwave(ac, out, t, d) {
    click(ac, out, t, 1300, 0.07);
    thud(ac, out, t + 0.22, 170, 0.14);
    [0.45, 0.6].forEach((x) => beep(ac, out, t + x, 1760, 0.05, 0.09));
    motor(ac, out, t + 0.7, d - 0.75, 100, 0.07);
    ring(ac, out, t + d, [[2093, 0.13, 0.9], [4186 * 1.01, 0.04, 0.4]]); // ¡ding!
  },
  coffee(ac, out, t, d) {
    cup(ac, out, t, 0.06);
    click(ac, out, t + 0.25, 1500, 0.07);
    motor(ac, out, t + 0.3, d - 0.9, 120, 0.05);
    pour(ac, out, t + 0.6, d - 1.2, 0.04, 420);
    [0.45, 0.25].forEach((x) => bubble(ac, out, t + d - x, between(800, 1100), 0.07)); // últimas gotas
    cup(ac, out, t + d - 0.03, 0.08);
  },
  water(ac, out, t, d) {
    click(ac, out, t, 1100, 0.05);
    pour(ac, out, t + 0.1, d - 0.45, 0.055, 480);
    [0, 0.13, 0.24].forEach((x) => whistle(ac, out, t + d - 0.3 + x, 0.1, [[0, 170], [1, 290]], 0.12)); // glup del bidón
  },
  vending(ac, out, t, d) {
    [0, 0.09].forEach((x) => ring(ac, out, t + x, [[3300 + x * 3000, 0.05, 0.2], [5200, 0.025, 0.12]])); // moneda
    [0.4, 0.55].forEach((x) => beep(ac, out, t + x, 1200, 0.05, 0.07));
    motor(ac, out, t + 0.7, d - 1.0, 150, 0.07);
    thud(ac, out, t + d - 0.25, 110, 0.18, 0.12);
    thud(ac, out, t + d - 0.12, 140, 0.1, 0.07);
  },
  trash(ac, out, t, d) {
    click(ac, out, t + 0.05, 800, 0.06);
    thud(ac, out, t + 0.3, 125, 0.18, 0.1);
    ring(ac, out, t + d - 0.12, [[540, 0.07, 0.16], [1270, 0.035, 0.1]]); // tapa
  },
  mate(ac, out, t, d) {
    if (d > 2) for (let x = 0.1; x < 1.2; x += between(0.07, 0.13)) click(ac, out, t + x, between(2500, 4200), 0.012); // cae la yerba
    const from = d > 2 ? 1.6 : 0.2;
    pour(ac, out, t + from, d - from - 0.3, 0.05, 340);
    ring(ac, out, t + d - 0.08, [[620, 0.08, 0.06], [1500, 0.03, 0.04]]); // la bombilla contra el mate
  },
  grill(ac, out, t, d) {
    for (let x = 0; x < d - 0.2; x += between(0.03, 0.16)) click(ac, out, t + x, between(1400, 4800), between(0.008, 0.035)); // chisporroteo
    ring(ac, out, t + 0.3, [[1850, 0.05, 0.14], [2900, 0.03, 0.09]]); // pinza
    ring(ac, out, t + d * 0.6, [[1950, 0.05, 0.14], [3050, 0.03, 0.09]]);
  },
};

export const ACTIONS = {
  shutter(ac, out, t) { // cámara de fotos: el clic del obturador y el del espejo
    for (const [d, f, v] of [[0, 1900, 0.32], [0.012, 3100, 0.16], [0.09, 1500, 0.24], [0.1, 2600, 0.1]]) ring(ac, out, t + d, [[f, v, 0.025]]);
    return 0.3;
  },
  step(ac, out, t, { floor, foot }) { STEPS[floor]?.(ac, out, t, (foot ? 1.07 : 0.95) * between(0.96, 1.04)); return 0.15; },
  stairs(ac, out, t, { up }) {
    for (let i = 0; i < 4; i++) STEPS.wood(ac, out, t + i * 0.12, up ? 0.9 + i * 0.12 : 1.26 - i * 0.12);
    return 0.6;
  },
  sit(ac, out, t, { hard }) {
    if (hard) { // silla de madera
      thud(ac, out, t, 190, 0.1, 0.07);
      click(ac, out, t + 0.07, 700, 0.03);
    } else { // almohadón
      puff(ac, out, t, noiseOf(ac), { type: 'lowpass', hz: 700, to: 260, level: 0.3, attack: 0.02, decay: 0.14 });
      thud(ac, out, t + 0.02, 95, 0.08, 0.08);
    }
    return 0.3;
  },
  door(ac, out, t, { closed }) {
    if (closed) { // se cierra y traba
      whistle(ac, out, t, 0.16, [[0, 330], [0.5, 410], [1, 360]], 0.018);
      thud(ac, out, t + 0.2, 92, 0.2, 0.16);
      click(ac, out, t + 0.42, 1700, 0.09);
      click(ac, out, t + 0.5, 1200, 0.07);
    } else {
      click(ac, out, t, 1200, 0.08);
      click(ac, out, t + 0.08, 1700, 0.08);
      thud(ac, out, t + 0.22, 140, 0.12);
    }
    return 0.7;
  },
  purr(ac, out, t) { // ronroneo: golpecitos graves muy seguidos, inspira y exhala
    for (const [from, dur, hz, level] of [[0, 0.75, 92, 0.11], [0.85, 0.95, 80, 0.14], [1.95, 0.75, 92, 0.09]]) {
      for (let x = 0; x < dur; x += 0.04) {
        const k = level * Math.sin((Math.PI * (x + 0.02)) / (dur + 0.04));
        ring(ac, out, t + from + x, [[hz * 2, k, 0.05], [hz * 4, k * 0.5, 0.035], [hz * 7, k * 0.16, 0.02]]);
      }
    }
    return 2.8;
  },
  // Partidas de a dos (src/game/duelGames.js). level: 0..1, qué tan fuerte fue el golpe
  duel(ac, out, t, { type, level = 1 }) {
    const k = Math.max(0.15, Math.min(1, level));
    if (type === 'ball') { ring(ac, out, t, [[2350, 0.13 * k, 0.035], [3900, 0.06 * k, 0.02]]); click(ac, out, t, 1900, 0.04 * k); }
    if (type === 'cue') { click(ac, out, t, 1100, 0.1 * k + 0.02); thud(ac, out, t, 260, 0.07, 0.04); }
    if (type === 'pot') { [0, 0.07, 0.17].forEach((x, i) => thud(ac, out, t + 0.05 + x, 170 - i * 25, 0.13 - i * 0.03, 0.07)); }
    if (type === 'drop') { click(ac, out, t, 1300, 0.11); click(ac, out, t + 0.09, 1500, 0.05); }
    if (type === 'kick') { thud(ac, out, t, 230, 0.13 * k, 0.05); click(ac, out, t, 1500, 0.09 * k); }
    if (type === 'wall') click(ac, out, t, 800, 0.05 * k);
    if (type === 'goal') { thud(ac, out, t, 120, 0.2, 0.14); [523, 659, 784].forEach((hz, i) => beep(ac, out, t + 0.12 + i * 0.09, hz, 0.09, 0.2)); }
    if (type === 'win') [523, 659, 784, 1047].forEach((hz, i) => beep(ac, out, t + i * 0.12, hz, 0.11, i === 3 ? 0.6 : 0.2));
    if (type === 'lose') [392, 349, 294].forEach((hz, i) => beep(ac, out, t + i * 0.16, hz, 0.09, i === 2 ? 0.5 : 0.22));
    if (type === 'draw') [440, 440].forEach((hz, i) => beep(ac, out, t + i * 0.18, hz, 0.09, 0.25));
    return 1;
  },
  wag(ac, out, t) { // la cola del perro contra el piso, contenta
    for (let i = 0; i < 11; i++) thud(ac, out, t + i * 0.19 + between(-0.015, 0.015), i % 2 ? 150 : 125, 0.1 * Math.min(1, (11 - i) / 4), 0.07);
    return 2.4;
  },
  locked(ac, out, t) { // picaporte que no abre
    [0, 0.09, 0.2].forEach((x) => { click(ac, out, t + x, 1300, 0.07); thud(ac, out, t + x, 160, 0.07, 0.05); });
    return 0.4;
  },
  use(ac, out, t, { type, ms }) { USES[type]?.(ac, out, t, ms / 1000); return ms / 1000 + 1; },
};

// ---------- Avisos: uno distinto para cada cosa ----------
const bell = (ac, out, t, hz, level, decay) => ring(ac, out, t, [[hz, level, decay], [hz * 2, level * 0.25, decay * 0.5], [hz * 3.9, level * 0.1, decay * 0.18]]);
export const ALERTS = {
  dm(ac, out, t) { bell(ac, out, t, 659, 0.2, 0.5); bell(ac, out, t + 0.12, 988, 0.2, 0.8); return 1; }, // mi, si
  mention(ac, out, t) { [784, 1047, 1319].forEach((hz, i) => bell(ac, out, t + i * 0.1, hz, 0.18, 0.5 + i * 0.15)); return 1.1; }, // sol, do, mi
  focus(ac, out, t) { [523, 659, 784].forEach((hz, i) => bell(ac, out, t + i * 0.28, hz, 0.16, 1.4)); return 2.2; }, // terminó la concentración: do, mi, sol
  note(ac, out, t) { bell(ac, out, t, 784, 0.14, 0.6); bell(ac, out, t + 0.16, 587, 0.12, 0.9); return 1.1; }, // notita: sol, re, bajito
  visit(ac, out, t) { bell(ac, out, t, 659, 0.24, 1.4); bell(ac, out, t + 0.5, 523, 0.24, 1.8); return 2.4; }, // timbre: din, don
};
export const anyStep = () => ({ floor: pick(Object.keys(STEPS)), foot: 0 });
