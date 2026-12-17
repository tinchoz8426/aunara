// Qué suena, el volumen y los fundidos. Los sonidos están en src/ambients.js (lugares) y src/effects.js (acciones y avisos)
import { AMBIENTS, sample, thunder } from './ambients.js';
import { ACTIONS, ALERTS, anyStep } from './effects.js';

const KEY = 'aunara.sounds';
const VOLUME_KEY = 'aunara.volume';
export const soundsOn = () => localStorage.getItem(KEY) !== '0'; // prendidos salvo que los apagues
export const saveSoundsOn = (on) => localStorage.setItem(KEY, on ? '1' : '0');

// Qué partes se quieren escuchar (con los sonidos prendidos)
const PARTS_KEY = 'aunara.soundParts';
export const PARTS = { ambient: 'Ambiente', actions: 'Acciones', alerts: 'Avisos' };
export function loadParts() {
  let off = [];
  try { off = JSON.parse(localStorage.getItem(PARTS_KEY))?.off ?? []; } catch { /* dato viejo */ }
  return Object.fromEntries(Object.keys(PARTS).map((k) => [k, !(Array.isArray(off) && off.includes(k))]));
}
export const saveParts = (parts) => localStorage.setItem(PARTS_KEY, JSON.stringify({ off: Object.keys(PARTS).filter((k) => !parts[k]) }));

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
let idleAt = 0; // hasta cuándo hay algo sonando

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

/** Cuando no queda nada sonando, se apaga el audio para no gastar de más. */
function restIn(seconds) {
  idleAt = Math.max(idleAt, performance.now() + seconds * 1000);
  clearTimeout(sleep);
  sleep = setTimeout(() => { if (!current) ac?.suspend().catch(() => {}); }, idleAt - performance.now());
}

/** Un sonido suelto. Devuelve una función para cortarlo, o null si no se pudo. */
function once(level, play) {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null; // todavía no deja sonar: no acumular
  if (!context()) return null;
  const g = ac.createGain();
  g.gain.value = level;
  g.connect(master);
  let cut = false;
  const go = () => {
    if (cut) return;
    const dur = play(ac, g, ac.currentTime + 0.01);
    setTimeout(() => g.disconnect(), dur * 1000 + 500);
    restIn(dur + 8); // queda un rato listo: el próximo paso tiene que sonar enseguida
  };
  if (ac.state === 'running') go(); else ac.resume().then(go).catch(() => {});
  return () => { cut = true; g.gain.setTargetAtTime(0, ac.currentTime, 0.05); };
}

let stopUse = null;
/** Pasos, sillas, puertas y aparatos (ACTIONS en src/effects.js). volume: 0 a 1, según la distancia. */
export function playAction(name, { volume: near = 1, ...options } = {}) {
  if (name === 'cancel') { stopUse?.(); stopUse = null; return; } // dejó de usar el aparato
  const stop = once(near, (...a) => ACTIONS[name](...a, options));
  if (name === 'use') stopUse = stop;
}

let lastAlert = -Infinity;
/** Aviso: 'dm' | 'mention' | 'visit' | 'focus'. Si llegan varios juntos suena uno. Devuelve si sonó. */
export function playAlert(kind, level = 1) {
  const now = performance.now();
  if (now - lastAlert < 1500) return true;
  if (!once(level, ALERTS[kind])) return false;
  lastAlert = now;
  return true;
}

/** Muestra de una parte, al activarla desde el botón de sonidos. */
export function tryPart(part) {
  if (part === 'alerts') once(1, ALERTS.dm);
  if (part === 'actions') { const o = anyStep(); [0, 0.3, 0.6].forEach((x, i) => once(1, (c, g, t) => x + ACTIONS.step(c, g, t + x, { ...o, foot: i % 2 }))); }
}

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
  if (!build || !context()) { restIn(FADE_OUT + 0.4); return; }
  ac.resume().catch(() => {});
  const gain = ac.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(1, ac.currentTime, FADE_IN / 4);
  gain.connect(master);
  const scene = build(ac, gain);
  scene.fill(ac.currentTime + 3);
  current = { name, gain, scene, timer: setInterval(() => scene.fill(ac.currentTime + 3), 1000) };
}

/** Trueno (src/ambients.js). Es parte del ambiente. */
export const playThunder = (options) => once(1.1, (...a) => thunder(...a, options));

/** Un pajarito, para saber cómo suena donde no hay ambiente. */
export function chirp() {
  if (!current) once(0.12, (...a) => { sample(...a); return 2; });
}
