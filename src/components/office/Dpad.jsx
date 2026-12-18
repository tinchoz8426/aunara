// Flechas y botón E para el celular
export default function Dpad({ onPress, onRelease, onUse }) {
  const pad = (dir, label) => (
    <button
      className="btn pad"
      onPointerDown={(e) => { e.preventDefault(); onPress(dir); }}
      onPointerUp={() => onRelease(dir)}
      onPointerLeave={() => onRelease(dir)}
      onPointerCancel={() => onRelease(dir)}
    >{label}</button>
  );
  return (
    <div className="dpad">
      <span />{pad('up', '▲')}<span />
      {pad('left', '◀')}
      <button className="btn pad use" onPointerDown={(e) => { e.preventDefault(); onUse(); }}>E</button>
      {pad('right', '▶')}
      <span />{pad('down', '▼')}<span />
    </div>
  );
}
