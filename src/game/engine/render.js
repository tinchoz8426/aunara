// El dibujo de cada cuadro: primero el mundo, en un buffer a resolución nativa, y encima los textos a la de la pantalla
import { TILE, BOARD, LOCKABLE_ROOMS, OBJECTS, levelAt } from '../map.js';
import { sky } from '../../daylight.js';
import { drawDeskNotes, drawMusic, drawParty } from '../party.js';
import { drawStrike, drawWeatherAir, drawWeatherGround } from '../rain.js';
import { drawSeasonAir, drawSeasonBalloons, drawTwinkle } from '../seasons.js';
import { drawCharacter } from '../sprites.js';
import { cleanAvailability } from '../availability.js';
import { cleanFocus, shownState } from '../../focus.js';
import { WORKPLACE } from '../workplace.js';
import { EMOJI_FONT } from '../emojis.js';
import { DUELS } from '../duelGames.js';
import { drawHeldItem } from '../items.js';
import { REACTION_MS, SEAT_STATUS, STEP_MS, drawX, drawY, sitsBehindTable } from './common.js';
import { drawBubble, drawLockedDoor, drawNpcHands, drawPoof, drawPrompt } from './drawings.js';

const RADIO_AT = (() => { const r = OBJECTS.find((o) => o.t === 'radio'); return r && { x: r.x * TILE + 4, y: r.y * TILE - 8 }; })();

export const render = {
  _render(now, dt) {
    const list = [...this.players.values(), this.npc].sort((a, b2) => a.ry - b2.ry);
    this._drawWorld(now, dt, list);
    this._updateCamera(dt);
    this._drawScreen();

    // Etiquetas a resolución de pantalla (texto nítido)
    const fontPx = Math.round(Math.min(16, Math.max(9, this.view.scale * 3.5 / this.dpr)) * this.dpr);
    const font = `${fontPx}px "Press Start 2P", monospace`;
    const text = { now, font, fontPx };
    this.ctx.lineJoin = 'round';
    const bubbles = this._drawNames(list, text);
    this._drawPetSleep(text);
    this._drawLockedSigns(text);
    this._drawBoardNews(text);
    this._drawPrompts(text);
    this._drawBubbles(bubbles, text);
    this._drawEmojis(list, now);
  },

  // Texto de la burbuja de un jugador (o null)
  _statusFor(p, now) {
    if (p.action) {
      return { text: p.action.text, progress: Math.min(1, (now - p.action.start) / p.action.ms), animated: true };
    }
    if (p.msg) return { text: p.msg.text, animated: false };
    if (p.duel) return { text: `Jugando ${DUELS[p.duel].at}`, animated: true };
    if (p.seat && p.inCall) return { text: 'En una llamada', animated: true };
    // Sentado: si avisó que está ocupado / ausente / almorzando, eso reemplaza a "Trabajando..."
    const avail = cleanAvailability(p.avail), state = shownState(avail, p.focus);
    if (p.seat && (state.end || avail !== 'available')) return { text: state.short ?? state.label, more: state.end, color: state.ink, animated: false };
    if (p.seat) return { text: SEAT_STATUS[p.seat.kind]?.text || 'Sentado', animated: true };
    return null;
  },

  // Mapa, muebles, personajes, mascotas, clima y luz
  _drawWorld(now, dt, list) {
    const b = this.bctx;
    b.drawImage(this.mapCanvas, 0, 0);
    drawWeatherGround(b, this.weather, this._level(), now);
    for (const r of LOCKABLE_ROOMS) if (this.locks.has(r.id)) drawLockedDoor(b, r.door.x, r.door.y, now);

    // Orden de profundidad: la parte alta de un mueble va encima de quien está detrás (una fila más arriba)
    const scene = [
      ...list.map((p) => ({ p, z: drawY(p) + (sitsBehindTable(p.seat) ? TILE : 0) })),
      ...this.pets.map((pet) => ({ pet, z: pet.state.ry + 0.5 })), // si alguien se sienta en su sillón, queda a upa
      ...this.parties.map((party) => ({ party, z: party.y * TILE - 0.5 })),
      ...this.noteDesks.map((note) => ({ note, z: note.desk.y * TILE - 0.4 })),
      ...this.balloons.map((balloon) => ({ balloon, z: balloon.y - TILE })),
      ...this.mapCanvas.fronts.map((front) => ({ front, z: front.y + 2 * TILE - 1 })),
    ].sort((a, b2) => a.z - b2.z);
    for (const { p, front, pet, party, balloon, note } of scene) {
      if (note) { drawDeskNotes(b, note.desk, note.count, now); continue; }
      if (balloon) { drawSeasonBalloons(b, balloon, now); continue; }
      if (party) { drawParty(b, party, now); continue; }
      if (pet) { pet.draw(b, now); continue; }
      if (front) { b.drawImage(front.canvas, 0, front.y); continue; }
      const isOnline = p.npc || p.id === this.localId || this.online.has(p.id);
      const frame = p.walk > 0 ? 1 + (Math.floor(p.walk / (STEP_MS / 2)) % 2) : 0;
      const x = Math.round(drawX(p)), y = Math.round(drawY(p));
      drawCharacter(b, x, y, cleanFocus(p.focus) ? { ...p.look, phones: true } : p.look, p.dir, frame, isOnline ? 1 : 0.45, p.seat);
      if (p.npc) { drawNpcHands(b, x, y, p, now); continue; }
      if (p.item && isOnline) drawHeldItem(b, x, y, p.item, p.seat?.dir || p.dir, now, Boolean(p.seat));
      if (p.poof && now - p.poof < 450) drawPoof(b, x, y, (now - p.poof) / 450);
    }

    drawSeasonAir(b, this.theme, this._level(), now, this.weather);
    drawWeatherAir(b, this.weather, this._level(), now);
    if (now - this.skyAt > 5000) { this.sky = sky(); this.skyAt = now; }
    this.lighting.update(dt, list.filter((p) => !p.npc && (p.id === this.localId || this.online.has(p.id))));
    this.lighting.draw(b, this.sky, this._level(), list);
    if (this.strike) {
      const v = this.view, at = v ? { x: v.camX, y: v.camY, w: this.canvas.width / v.scale, h: this.canvas.height / v.scale } : { x: 0, y: 0, w: 0, h: 0 };
      if (!drawStrike(b, this.strike, this._level(), at, now)) this.strike = null;
    }

    if (this.radioOn && this._level().id === 'office') drawMusic(b, RADIO_AT, now);
    drawTwinkle(b, this.theme, now);
    for (const pet of this.pets) pet.drawHearts(b, now);

    if (this.areaMask) b.drawImage(this.areaMask, 0, 0);
  },

  // Buffer → pantalla
  _drawScreen() {
    const { ctx } = this;
    const { scale, camX, camY, level } = this.view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = level.bg;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    // sólo se dibuja el nivel actual
    ctx.setTransform(scale, 0, 0, scale, -camX * scale, -camY * scale);
    ctx.drawImage(this.buffer, level.X, level.Y, level.W, level.H, level.X, level.Y, level.W, level.H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },

  // Nombres y estados. Devuelve las burbujas, que van al final, encima de todo
  _drawNames(list, { now, font, fontPx }) {
    const { ctx } = this;
    const { scale, camX, camY, level } = this.view;
    const bubbles = [];
    for (const p of list) {
      const isLocal = p.id === this.localId;
      const isOnline = isLocal || this.online.has(p.id);
      if (levelAt(p.x, p.y).id !== level.id) continue; // está en el otro nivel
      const cx = (drawX(p) + TILE / 2 - camX) * scale;
      // acariciando a una mascota que está arriba: que la burbuja no la tape
      const above = p.action && this.pets.some((t) => t.petted && t.state.y === p.y - 1 && Math.abs(t.state.x - p.x) <= 1);
      const top = (drawY(p) - 11 - (above ? 22 : p.seat?.dir === 'up' ? 5 : 0) - camY) * scale; // deja lugar para gorros y peinados altos
      if (cx < -200 || cx > this.canvas.width + 200 || top < -50 || top > this.canvas.height + 200) continue;

      if (p.npc) { // recepcionista: cartelito con su nombre, o la burbuja del saludo
        if (p.greet) bubbles.push({ p, cx, top, isLocal: false, greet: p.greet });
        else {
          ctx.font = font;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.lineWidth = Math.max(3, fontPx / 3);
          ctx.strokeStyle = '#000';
          ctx.strokeText(p.name, cx, top);
          ctx.fillStyle = '#8fd3c4';
          ctx.fillText(p.name, cx, top);
        }
        continue;
      }

      const status = isOnline ? this._statusFor(p, now) : null;
      if (status) {
        bubbles.push({ p, cx, top, isLocal, status });
        continue;
      }

      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = Math.max(3, fontPx / 3);
      ctx.strokeStyle = '#000';
      const state = isOnline && !p.npc ? shownState(cleanAvailability(p.avail), p.focus) : null;
      let nameY = top;
      if (state && (state.end || cleanAvailability(p.avail) !== 'available')) { // "Ocupado", "Ausente"... en un renglón más chico, debajo del nombre
        const { color } = state;
        const rows = state.end ? [state.end, state.short] : [state.label]; // de abajo hacia arriba
        ctx.font = `${Math.round(fontPx * 0.75)}px "Press Start 2P", monospace`;
        ctx.fillStyle = color;
        rows.forEach((text, i) => {
          const y = top - Math.round(fontPx * i);
          ctx.strokeText(text, cx, y);
          ctx.fillText(text, cx, y);
        });
        ctx.font = font;
        nameY = top - Math.round(fontPx * (rows.length + 0.1));
      }
      ctx.strokeText(p.name, cx, nameY);
      ctx.fillStyle = isLocal ? '#ffd166' : isOnline ? '#ffffff' : '#9a9a9a';
      ctx.fillText(p.name, cx, nameY);
      if (isOnline && p.place) { // 🏢 / 🏠 a la derecha del nombre
        const half = ctx.measureText(p.name).width / 2;
        ctx.font = `${Math.round(fontPx * 1.15)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(WORKPLACE[p.place].icon, cx + half + fontPx * 0.35, nameY + fontPx * 0.15);
        ctx.textAlign = 'center';
        ctx.font = font;
      }
      if (state) { // cuadradito de color a la izquierda del nombre
        const d = Math.round(fontPx * 0.6), o = Math.max(1, Math.round(fontPx / 6));
        const dx = Math.round(cx - ctx.measureText(p.name).width / 2 - d - fontPx * 0.5);
        const dy = Math.round(nameY - fontPx * 0.85);
        ctx.fillStyle = '#000';
        ctx.fillRect(dx - o, dy - o, d + 2 * o, d + 2 * o);
        ctx.fillStyle = state.color;
        ctx.fillRect(dx, dy, d, d);
      }

      if (!isOnline) { // durmiendo: "z"
        const t = (now / 600 + p.x) % 3;
        ctx.fillStyle = '#cdd6f4';
        ctx.fillText('z', cx + 5 * scale, top + 4 * scale - t * scale);
      }
    }
    return bubbles;
  },

  // Mascotas durmiendo: "z"
  _drawPetSleep({ now, fontPx }) {
    const { ctx } = this;
    const { scale, camX, camY, level } = this.view;
    for (const pet of this.pets) {
      const at = pet.state;
      if (at.pose !== 'sleep' || pet.petted || pet.level !== level.id || (this.area && !this.area(at.x, at.y))) continue;
      const t = (now / 900) % 3;
      ctx.font = `${Math.round(fontPx * 0.8)}px "Press Start 2P", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = Math.max(3, fontPx / 3);
      ctx.strokeStyle = '#000';
      ctx.fillStyle = '#cdd6f4';
      const zx = (at.rx + 3 + t - camX) * scale, zy = (at.ry - 3 - t * 2 - camY) * scale;
      ctx.strokeText('z', zx, zy);
      ctx.fillText('z', zx, zy);
    }
  },

  // Cartel "OCUPADO" sobre las puertas cerradas
  _drawLockedSigns({ font, fontPx }) {
    const { ctx } = this;
    const { scale, camX, camY, level } = this.view;
    if (level.id === 'office') {
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, fontPx / 3);
      for (const r of LOCKABLE_ROOMS) {
        if (!this.locks.has(r.id)) continue;
        const dx = (r.door.x * TILE + TILE / 2 - camX) * scale;
        const dy = (r.door.y * TILE + 1 - camY) * scale; // cartel sobre el marco de la puerta
        ctx.strokeStyle = '#000';
        ctx.strokeText('OCUPADO', dx, dy);
        ctx.fillStyle = '#ff6b6b';
        ctx.fillText('OCUPADO', dx, dy);
      }
    }
  },

  // Novedades sin leer en la cartelera
  _drawBoardNews({ now, font, fontPx }) {
    const { ctx } = this;
    const { scale, camX, camY, level } = this.view;
    if (this.boardNews && level.id === 'office') {
      const bx = ((BOARD.x + BOARD.w) * TILE - 2 - camX) * scale;
      const by = (BOARD.y * TILE - camY + Math.sin(now / 350)) * scale;
      const rad = fontPx * 0.95;
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.fillStyle = '#e63946';
      ctx.fill();
      ctx.lineWidth = Math.max(2, fontPx / 6);
      ctx.strokeStyle = '#000';
      ctx.stroke();
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(this.boardNews > 9 ? '+' : String(this.boardNews), bx, by + fontPx * 0.08);
    }
  },

  // Cartelitos: "[E] ..." y "Escritorio de ..."
  _drawPrompts({ now, fontPx }) {
    const { ctx } = this;
    const { scale, camX, camY, level } = this.view;
    // Aviso de interacción debajo del jugador local
    const me = this.players.get(this.localId);
    const prompt = this._promptFor(me);
    if (prompt) {
      drawPrompt(ctx, prompt, (drawX(me) + TILE / 2 - camX) * scale, (drawY(me) + 17 - camY) * scale, fontPx, this.dpr);
    }

    // "Escritorio de ..." del que se señala
    if (this.hoverDesk && now < this.hoverDesk.until && level.id === 'office') {
      const { desk } = this.hoverDesk;
      const d = this.desks?.get(desk.id);
      const owner = d && this.players.get(d.owner);
      if (owner) {
        const text = this.birthdays.has(d.owner) ? (d.mine ? '¡Feliz cumpleaños!' : `¡Hoy cumple años ${owner.name}!`)
          : d.mine ? 'Tu escritorio' : `Escritorio de ${owner.name}`;
        drawPrompt(ctx, text,
          ((desk.x + desk.w / 2) * TILE - camX) * scale, (desk.y * TILE + (desk.side === 'north' ? -8 : 8) - camY) * scale, fontPx, this.dpr);
      }
    }
  },

  // Burbujas: el nombre va adentro. Si hay alguien justo a la izquierda con burbuja baja,
  // esta se dibuja más arriba para que no se pisen.
  _drawBubbles(bubbles, { now, fontPx }) {
    const { ctx } = this;
    const dots = '.'.repeat(Math.floor(now / 400) % 4);
    bubbles.sort((a, b2) => a.p.y - b2.p.y || a.p.x - b2.p.x);
    const lifted = new Set();
    for (const { p, cx, top, isLocal, status, greet } of bubbles) {
      const left = bubbles.find((o) => o.p.y === p.y && o.p.x === p.x - 1);
      const lift = left && !lifted.has(left.p.id) && top - fontPx * 7 > 0 ? fontPx * 3.2 : 0;
      if (lift) lifted.add(p.id);
      if (greet) {
        const title = `${p.name} · ${p.title}`;
        drawBubble(ctx, [
          { text: title, sizer: title, color: '#257179' },
          ...greet.lines.map((t) => ({ text: t, sizer: t, color: '#2b2d42' })),
        ], cx, top + fontPx * 0.6 - lift, fontPx, this.dpr, lift > 0);
        continue;
      }
      const name = p.place ? `${p.name} ${WORKPLACE[p.place].icon}` : p.name;
      drawBubble(ctx, [
        { text: name, sizer: name, color: isLocal ? '#b5179e' : '#3a0ca3', dot: shownState(cleanAvailability(p.avail), p.focus).color },
        status.animated
          ? { text: `${status.text}${dots}`, sizer: `${status.text}...`, color: '#2b2d42' }
          : { text: status.text, sizer: status.text, color: status.color ?? '#c1121f' },
        ...(status.more ? [{ text: status.more, sizer: status.more, color: status.color }] : []),
      ], cx, top + fontPx * 0.6 - lift, fontPx, this.dpr, lift > 0, status.progress);
    }
  },

  // Emojis: el fijo al lado de la cabeza y las reacciones flotando hacia arriba
  _drawEmojis(list, now) {
    const { ctx } = this;
    const { scale, camX, camY, level } = this.view;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of list) {
      if (p.npc || levelAt(p.x, p.y).id !== level.id) continue;
      const isOnline = p.id === this.localId || this.online.has(p.id);
      if (!isOnline) { p.reactions = null; continue; }
      const hx = (drawX(p) + TILE / 2 - camX) * scale;
      const hy = (drawY(p) + (p.seat ? 3 : 0) - camY) * scale; // altura de la cabeza
      if (p.emoji) {
        const size = Math.round(Math.max(12 * this.dpr, scale * 6));
        const bob = Math.sin(now / 500 + p.x) * scale * 0.5;
        ctx.font = `${size}px ${EMOJI_FONT}`;
        ctx.globalAlpha = 1;
        ctx.fillText(p.emoji, hx + scale * 10, hy - scale * 1 + bob);
      }
      if (p.sharing) { // compartiendo pantalla: monitor del otro lado de la cabeza
        const size = Math.round(Math.max(12 * this.dpr, scale * 6));
        ctx.font = `${size}px ${EMOJI_FONT}`;
        ctx.fillText('🖥️', hx - scale * 10, hy - scale * 1);
      }
      if (p.inCall) { // en una videollamada (arriba del monitor si además comparte)
        const size = Math.round(Math.max(12 * this.dpr, scale * 6));
        ctx.font = `${size}px ${EMOJI_FONT}`;
        ctx.fillText('📞', hx - scale * 10, hy + scale * (p.sharing ? 7 : -1));
      }
      if (p.reactions?.length) {
        p.reactions = p.reactions.filter((r) => now - r.start < REACTION_MS);
        for (const r of p.reactions) {
          const t = (now - r.start) / REACTION_MS; // 0 → 1
          const pop = t < 0.12 ? 0.6 + (t / 0.12) * 0.6 : t < 0.2 ? 1.2 - ((t - 0.12) / 0.08) * 0.2 : 1;
          const size = Math.round(Math.max(16 * this.dpr, scale * 9) * pop);
          ctx.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
          ctx.font = `${size}px ${EMOJI_FONT}`;
          const wobble = Math.sin(t * Math.PI * 4) * scale * 1.2;
          ctx.fillText(r.emoji, hx + (r.dx + wobble / scale) * scale, hy - scale * (6 + t * 22));
        }
        ctx.globalAlpha = 1;
      }
    }
  },
};
