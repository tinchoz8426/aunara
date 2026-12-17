// Sonidos de ambiente: qué suena, el volumen y los fundidos. Los sonidos están en src/ambients.js
import { AMBIENTS, sample } from './ambients.js';

const KEY = 'aunara.sounds';
const VOLUME_KEY = 'aunara.volume';
export const soundsOn = () => localStorage.getItem(KEY) !== '0'; // prendidos salvo que los apagues
export const saveSoundsOn = (on) => localStorage.setItem(KEY, on ? '1' : '0');

const NORMAL = 0.6; // volumen de fábrica
const saved = parseFloat(localStorage.getItem(VOLUME_KEY));
let volume = saved > 0 && saved <= 1 ? saved : NORMAL;
export const getVolume = () => volume;
const gainOf = (v) => (v / NORMAL) ** 1.8; // el oído no es lineal: así la barra se siente pareja

const FADE_IN = 1.5, FADE_OUT = 0.8; // segundos

// ---------- Reproducción ----------
let ac = null;
let master = null;
let loud = null; // volumen elegido
let current = null; // { name, gain, scene, timer }
let sleep = null;

function context() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!ac && AC) {
    ac = new AC();
    master = ac.createDynamicsCompressor(); // por si suenan varias cosas a la vez
    loud = ac.createGain();
    loud.gain.value = gainOf(volume);
    master.connect(loud).connect(ac.destination);
  }
  return ac;
}

// El navegador no deja sonar nada hasta el primer click o tecla
const wake = () => { if (current && ac?.state === 'suspended') ac.resume().catch(() => {}); };
if (typeof window !== 'undefined') for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, wake, true);

/** Volumen de 0 a 1. Se recuerda en este navegador. */
export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  localStorage.setItem(VOLUME_KEY, String(volume));
  loud?.gain.setTargetAtTime(gainOf(volume), ac.currentTime, 0.03);
}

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

/** Un pajarito, para saber cómo suena donde no hay ambiente. */
export function chirp() {
  if (current || !context()) return;
  ac.resume().then(() => {
    const g = ac.createGain();
    g.gain.value = 0.12;
    g.connect(master);
    sample(ac, g, ac.currentTime + 0.05);
    setTimeout(() => g.disconnect(), 2500);
    if (!current) { clearTimeout(sleep); sleep = setTimeout(() => { if (!current) ac.suspend().catch(() => {}); }, 2600); }
  }).catch(() => {});
}
