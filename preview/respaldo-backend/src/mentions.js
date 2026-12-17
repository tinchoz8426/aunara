// Menciones con @ en el chat general: @Nombre Completo, @Nombre o @todos.
export const ALL = 'todos';

// Sin mayúsculas ni acentos, y con el mismo largo que el original para no correr las posiciones
const fold = (s) => s.split('').map((c) => c.normalize('NFD')[0].toLowerCase()[0]).join('');
const isWord = (c) => Boolean(c) && /[\p{L}\p{N}_]/u.test(c);

/** Menciones de un texto: [{ start, end, ids }]. ids = null si es @todos. people: [{ id, name }] */
export function findMentions(text, people) {
  const t = fold(text);
  const out = [];
  for (let i = t.indexOf('@'); i >= 0; i = t.indexOf('@', i + 1)) {
    if (isWord(t[i - 1])) continue; // un mail, por ejemplo
    const matches = (name) => name && t.startsWith(name, i + 1) && !isWord(t[i + 1 + name.length]);
    if (matches(ALL)) { out.push({ start: i, end: i + 1 + ALL.length, ids: null }); continue; }
    // Gana el nombre completo más largo ("@Ana Pérez" no le avisa a "Ana López"); si no, el nombre de pila
    const full = people.map((p) => ({ id: p.id, n: fold(p.name.trim()) })).filter((p) => matches(p.n));
    const len = Math.max(0, ...full.map((p) => p.n.length));
    let hit = full.filter((p) => p.n.length === len);
    if (!hit.length) hit = people.map((p) => ({ id: p.id, n: fold(p.name.trim()).split(/\s+/)[0] })).filter((p) => matches(p.n));
    if (hit.length) out.push({ start: i, end: i + 1 + hit[0].n.length, ids: hit.map((p) => p.id) });
  }
  return out;
}

export const mentions = (text, id, people) => findMentions(text, people).some((m) => !m.ids || m.ids.includes(id));

/** Lo que se está escribiendo después de un @ justo antes del cursor: { start, options } o null. */
export function suggest(text, caret, people) {
  const m = /(?:^|[^\p{L}\p{N}_])@([\p{L}\p{N}]*)$/u.exec(text.slice(0, caret));
  if (!m) return null;
  const q = fold(m[1]);
  const options = [...people.map((p) => p.name.trim()), ALL]
    .filter((n) => fold(n).split(/\s+/).some((w) => w.startsWith(q)))
    .slice(0, 6);
  return options.length ? { start: caret - m[1].length - 1, options } : null;
}
