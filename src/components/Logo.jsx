// Logo de AUNARA: monitor pixelado con un empleado + nombre en tipografía pixel.
// El ícono es public/logo.svg (también es el favicon).
export default function Logo({ size = 32, stacked = false, className = '' }) {
  return (
    <span className={`brand ${stacked ? 'stacked' : ''} ${className}`}>
      <img src={`${import.meta.env.BASE_URL}logo.svg`} width={size} height={size} alt="" className="brand-icon" />
      <span className="brand-name" style={{ fontSize: Math.max(10, Math.round(size * (stacked ? 0.3 : 0.4))) }}>
        <span className="brand-word">AUNARA</span>
      </span>
    </span>
  );
}
