// Lo que cambia de la oficina según el día: clima, ambiente, radio, cartelera y la zona de las visitas
import { COLS, ROWS, TILE, zoneAt } from '../map.js';
import { newStrike } from '../rain.js';
import { cleanTheme, seasonBalloons, seasonLights } from '../seasons.js';
import { WORLD_H, WORLD_W } from './common.js';

export const scene = {
  /** Visitas: sólo se puede estar donde allowed(x, y); el resto de la oficina se ve tapado. */
  setArea(allowed) {
    this.area = allowed;
    const cv = this.areaMask = document.createElement('canvas');
    cv.width = WORLD_W;
    cv.height = WORLD_H;
    const c = cv.getContext('2d');
    c.fillStyle = '#12131f';
    const near = (x, y) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => allowed(x + dx, y + dy) && zoneAt(x + dx, y + dy)));
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) if (!near(x, y)) c.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  },

  /** Cantidad de novedades sin leer: se ve sobre la cartelera. */
  setBoardNews(n) {
    this.boardNews = n;
  },

  /** La radio de la cafetería está prendida: le salen notitas musicales. */
  setRadio(on) { this.radioOn = on; },

  /** Clima de afuera: lluvia o nieve en la terraza y las ventanas (src/weather.js). */
  setWeather(weather) { this.weather = weather; },

  /** Cae un rayo. far: 0 (encima) a 1 (lejos) */
  lightning(far) { this.strike = newStrike(far, performance.now()); },

  /** Ambiente de la oficina (seasons.js): lo elige un admin. */
  setTheme(id) {
    const theme = cleanTheme(id);
    if (theme === this.theme) return;
    this.theme = theme;
    this.balloons = seasonBalloons(theme);
    this.lighting.setSeason(seasonLights(theme));
    this._dressDesks();
  },
};
