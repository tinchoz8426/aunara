// Música de la cafetería: una bossa tranquila, original, tocada nota por nota con Web Audio.
// Forma AABA de 32 compases. Cada vuelta cambia de tono, y en algunas frases el vibráfono descansa.

const EIGHTH = 60 / 84 / 2; // corchea a 84 pulsos por minuto
const BAR = EIGHTH * 8;

// [bajo, quinta, acorde] en notas MIDI (60 = do central)
const DM9 = [38, 45, [53, 57, 60, 64]], G13 = [43, 38, [53, 57, 59, 64]], CMAJ9 = [36, 43, [52, 55, 59, 62]];
const AM9 = [45, 40, [55, 59, 60, 64]], C69 = [36, 43, [52, 57, 62, 67]], FMAJ9 = [41, 36, [57, 60, 64, 67]];
const FM6 = [41, 36, [56, 60, 62, 67]], EM7 = [40, 47, [55, 59, 62, 67]], A7 = [45, 40, [55, 58, 61, 64]];

// Melodía: [compás, corchea, nota, duración en corcheas]
const A = {
  chords: [DM9, G13, CMAJ9, AM9, DM9, G13, C69, C69],
  tune: [
    [0, 2, 69, 1], [0, 3, 72, 1], [0, 4, 76, 4], [1, 1, 74, 1], [1, 2, 71, 1], [1, 3, 76, 4],
    [2, 0, 74, 3], [2, 3, 71, 1], [2, 4, 67, 5], [3, 5, 64, 1], [3, 6, 67, 1], [3, 7, 69, 1],
    [4, 0, 72, 3], [4, 3, 69, 1], [4, 4, 65, 4], [5, 0, 69, 1], [5, 1, 71, 2], [5, 3, 74, 3], [5, 6, 76, 2],
    [6, 0, 79, 3], [6, 3, 76, 1], [6, 4, 74, 6],
  ],
};
const B = {
  chords: [FMAJ9, FM6, EM7, A7, DM9, G13, CMAJ9, G13],
  tune: [
    [0, 0, 69, 3], [0, 3, 72, 1], [0, 4, 76, 4], [1, 0, 74, 3], [1, 3, 72, 1], [1, 4, 68, 4],
    [2, 0, 67, 3], [2, 3, 71, 1], [2, 4, 74, 4], [3, 0, 73, 3], [3, 3, 70, 1], [3, 4, 67, 4],
    [4, 0, 69, 1], [4, 1, 72, 1], [4, 2, 76, 4], [4, 6, 77, 2], [5, 0, 76, 3], [5, 3, 74, 1], [5, 4, 71, 4],
    [6, 0, 67, 1], [6, 1, 71, 1], [6, 2, 74, 6],
  ],
};
const FORM = [A, A, B, A];
const COMPING = [[[0, 2.5], [3, 2], [6, 1.5]], [[1, 1.5], [4, 3]]]; // ritmo del piano, cada dos compases
const KEYS = [0, -2, 3, 1];

export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const human = (n) => (Math.random() - 0.5) * 2 * n; // nadie toca como un reloj

/** Una nota: parciales [múltiplo, volumen, segundos que tarda en apagarse]. */
export function note(ac, out, t, midi, dur, level, partials, attack = 0.006, type = 'sine') {
  for (const [k, vol, decay] of partials) {
    const osc = ac.createOscillator(), g = ac.createGain();
    const end = t + Math.min(dur, decay * 2.5) + 0.25;
    osc.type = type;
    osc.frequency.value = hz(midi) * k;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level * vol, t + attack);
    g.gain.setTargetAtTime(0, t + attack, decay / 2);
    g.gain.setTargetAtTime(0, Math.max(t + attack, t + dur), 0.06); // suelta la tecla
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(end);
  }
}
export const PIANO = [[1, 1, 1.8], [2, 0.22, 0.9], [3, 0.06, 0.5], [7, 0.025, 0.12]];
export const VIBES = [[1, 1, 2.2], [4, 0.14, 0.45], [10, 0.02, 0.08]];
export const BASS = [[1, 1, 1.1], [2, 0.35, 0.5], [3, 0.1, 0.25]];

/** Devuelve play(t): toca el compás que sigue desde t y dice cuánto dura. */
export function cafeMusic(ac, out, echo) {
  const channel = (level, pan, wet) => {
    const g = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain();
    g.gain.value = level; p.pan.value = pan; w.gain.value = wet;
    g.connect(p).connect(out);
    p.connect(w).connect(echo);
    return g;
  };
  const piano = channel(0.042, -0.2, 0.05), vibes = channel(0.055, 0.28, 0.09), bass = channel(0.075, 0, 0.005);
  let bar = 0, key = 0, solo = true;

  return (t) => {
    const at = bar % 32, part = FORM[at >> 3], i = at % 8;
    if (at === 0 && bar) { const others = KEYS.filter((k) => k !== key); key = others[Math.floor(Math.random() * others.length)]; }
    if (i % 4 === 0) solo = bar < 8 ? bar >= 4 : Math.random() < 0.75; // empieza sin melodía; después, algún descanso
    const [root, fifth, chord] = part.chords[i];
    const nextRoot = (part.chords[i + 1] ?? FORM[((at >> 3) + 1) % 4].chords[0])[0];

    for (const [pos, len] of COMPING[bar % 2]) {
      const s = t + pos * EIGHTH + 0.01, soft = 0.8 + human(0.15);
      chord.forEach((m, k) => note(ac, piano, s + k * 0.007 + Math.random() * 0.006, m + key, len * EIGHTH, soft * (k === 3 ? 1 : 0.8), PIANO));
    }
    for (const [pos, m, len, level] of [[0, root, 2.8, 1], [3, fifth, 0.8, 0.6], [4, fifth, 2.8, 0.85], [7, nextRoot, 0.8, 0.5]]) {
      note(ac, bass, t + pos * EIGHTH + Math.random() * 0.008, m + key, len * EIGHTH, level + human(0.06), BASS, 0.012);
    }
    if (solo) {
      for (const [b, pos, m, len] of part.tune) {
        if (b === i) note(ac, vibes, t + pos * EIGHTH + 0.012 + Math.random() * 0.018, m + key, len * EIGHTH + 0.15, 0.8 + human(0.18), VIBES);
      }
    }
    bar++;
    return BAR;
  };
}
