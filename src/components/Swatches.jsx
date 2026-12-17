export default function Swatches({ label, options, value, onChange }) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="swatches">
        {options.map((c) => (
          <button
            type="button"
            key={c}
            className={`swatch-btn ${value === c ? 'selected' : ''}`}
            style={{ background: c }}
            onClick={() => onChange(c)}
            aria-label={c}
          />
        ))}
      </div>
    </div>
  );
}
