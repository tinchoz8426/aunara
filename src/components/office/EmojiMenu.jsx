// Reacciones y emoji fijo sobre el personaje
import { REACTIONS, STATUS_EMOJIS } from '../../game/emojis.js';

export default function EmojiMenu({ open, setOpen, myEmoji, onReact, onChoose }) {
  return (
    <div className="emoji-menu">
      {open && (
        <div className="emoji-pop pixel-box" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
          <p className="muted small">Reaccionar <span className="hint-keys">(teclas 1-8)</span></p>
          <div className="emoji-grid">
            {REACTIONS.map((e, i) => (
              <button key={e} title={`Tecla ${i + 1}`} onClick={() => onReact(e)}>
                {e}<span className="num">{i + 1}</span>
              </button>
            ))}
          </div>
          <p className="muted small">Emoji fijo</p>
          <div className="emoji-grid">
            {STATUS_EMOJIS.map((s) => (
              <button
                key={s.emoji}
                title={s.label}
                className={myEmoji === s.emoji ? 'selected' : ''}
                onClick={() => onChoose(myEmoji === s.emoji ? null : s.emoji)}
              >{s.emoji}</button>
            ))}
          </div>
          {myEmoji && (
            <button
              className="btn small emoji-clear"
              onClick={() => onChoose(null)}
            >Quitar {myEmoji} ({STATUS_EMOJIS.find((s) => s.emoji === myEmoji)?.label})</button>
          )}
        </div>
      )}
      <button
        className={`btn emoji-toggle ${open ? 'active' : ''}`}
        onClick={() => setOpen((o) => !o)}
        title="Reacciones y emojis (R)"
        aria-expanded={open}
      >😀 <kbd className="key-hint">R</kbd></button>
    </div>
  );
}
