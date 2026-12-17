// Reacciones (efímeras, flotan sobre el personaje) y emoji fijo (queda al lado de la cabeza).
// Sólo se aceptan los de estas listas, también los que llegan de otros clientes.

/** Reacciones rápidas: teclas 1 a 8. */
export const REACTIONS = ['👍', '❤️', '😂', '👏', '🎉', '😮', '😢', '🔥'];

/** Emoji fijo: se ve mientras estás conectado, hasta que lo quitás. */
export const STATUS_EMOJIS = [
  { emoji: '☕', label: 'Tomando algo' },
  { emoji: '🍕', label: 'Almorzando' },
  { emoji: '🎧', label: 'Concentrado' },
  { emoji: '📞', label: 'En una llamada' },
  { emoji: '🤫', label: 'No molestar' },
  { emoji: '🧠', label: 'Pensando' },
  { emoji: '🚀', label: 'A full' },
  { emoji: '🤒', label: 'Medio enfermo' },
  { emoji: '🏖️', label: 'Pensando en las vacaciones' },
  { emoji: '🎂', label: 'Es mi cumple' },
  { emoji: '🧉', label: 'Matecito' },
  { emoji: '💤', label: 'Con sueño' },
];

const REACTION_SET = new Set(REACTIONS);
const STATUS_SET = new Set(STATUS_EMOJIS.map((s) => s.emoji));
export const isReaction = (e) => REACTION_SET.has(e);
export const isStatusEmoji = (e) => STATUS_SET.has(e);

export const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
