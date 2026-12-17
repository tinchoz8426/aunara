import { useEffect, useRef } from 'react';
import { drawCharacter } from '../game/sprites.js';

// Muestra un personaje ampliado (login, admin, guardarropa)
export default function CharacterPreview({ look, dir = 'down', animate = false, scale = 4 }) {
  const ref = useRef(null);
  const lookKey = JSON.stringify([look.color, look.hair_color, look.skin_tone, look.hair_style, look.shirt_style, look.accessory, look.gender]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let frame = 0;
    let raf;
    let last = 0;
    const draw = (t = 0) => {
      if (animate && t - last > 220) { frame = frame === 1 ? 2 : 1; last = t; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.imageSmoothingEnabled = false;
      drawCharacter(ctx, 0, 10, look, dir, animate ? frame : 0);
      if (animate) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [lookKey, dir, animate, scale]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={ref} width={16 * scale} height={26 * scale} className="pixelated" />;
}
