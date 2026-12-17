// setInterval que no se frena con la pestaña de fondo. Chrome deja correr los temporizadores de una
// pestaña oculta sólo una vez por minuto; los de un worker, no.
const SOURCE = `const timers = {};
onmessage = ({ data: { id, ms } }) => {
  clearInterval(timers[id]);
  delete timers[id];
  if (ms) timers[id] = setInterval(() => postMessage(id), ms);
};`;

const jobs = new Map(); // id -> { ms, fn, local }
let worker;
let seq = 0;

const runLocal = (job) => { job.local ??= setInterval(job.fn, job.ms); };

function getWorker() {
  if (worker !== undefined) return worker;
  try {
    const url = URL.createObjectURL(new Blob([SOURCE], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = (e) => jobs.get(e.data)?.fn();
    worker.onerror = () => { worker = null; jobs.forEach(runLocal); }; // no se pudo: temporizadores comunes
  } catch { worker = null; }
  return worker;
}

/** Llama a fn cada ms. Devuelve una función para cortarlo. */
export function every(ms, fn) {
  const id = ++seq;
  const job = { ms, fn, local: null };
  jobs.set(id, job);
  if (getWorker()) worker.postMessage({ id, ms });
  else runLocal(job);
  return () => {
    jobs.delete(id);
    if (job.local) clearInterval(job.local);
    worker?.postMessage({ id, ms: 0 });
  };
}
