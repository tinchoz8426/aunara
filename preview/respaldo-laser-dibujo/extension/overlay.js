// Barra y dibujos encima de la página que se está mirando. No lee ni manda nada de la página:
// quienes miran ven los dibujos porque salen en la pantalla compartida.
(() => {
  if (window.__aunaraDraw) return;
  window.__aunaraDraw = true;

  // Mismas herramientas y colores que src/components/Annotations.jsx
  const TOOLS = [
    ['laser', '🔴', 'Láser'], ['pen', '✏️', 'Lápiz'], ['marker', '🖍️', 'Resaltador'], ['arrow', '↗', 'Flecha'],
    ['rect', '▭', 'Rectángulo'], ['ellipse', '◯', 'Círculo'], ['text', 'T', 'Texto'], ['eraser', '🧽', 'Goma'],
  ];
  const COLORS = ['#ff3b3b', '#ffd23f', '#3ddc84', '#38b6ff', '#ff6bd6', '#ffffff', '#111111'];
  const FREE = new Set(['pen', 'marker']);
  const LASER_MS = 700;
  const FONT = 24;

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; }
    canvas.on { pointer-events: auto; touch-action: none; cursor: crosshair; }
    canvas.laser { cursor: none; } canvas.text { cursor: text; } canvas.eraser { cursor: cell; }
    .bar { position: fixed; display: flex; align-items: center; gap: 3px; max-width: calc(100vw - 16px); flex-wrap: wrap;
      padding: 5px; background: #262b44; color: #f4f4f4; border: 3px solid #0f1020; box-shadow: 0 4px 14px rgba(0,0,0,.4);
      font: 14px system-ui, sans-serif; pointer-events: auto; user-select: none; }
    .bar.min > :not(.keep) { display: none; }
    button { all: unset; box-sizing: border-box; min-width: 30px; height: 30px; padding: 0 6px; text-align: center; line-height: 30px;
      cursor: pointer; background: #333c57; color: #f4f4f4; }
    button:hover, button:focus-visible { background: #4a5578; }
    button.sel { background: #3b6fd4; }
    button.color { min-width: 22px; width: 22px; height: 22px; padding: 0; border: 3px solid #0f1020; background: var(--c); }
    button.color.sel { border-color: #fff; background: var(--c); }
    .grip { cursor: grab; padding: 0 5px; color: #94b0c2; touch-action: none; line-height: 30px; }
    .sep { width: 2px; height: 20px; margin: 0 3px; background: #0f1020; }
    .note { width: 0; min-width: 100%; padding: 2px 4px; font-size: 12px; color: #ffd23f; }
    input { position: fixed; min-width: 160px; padding: 2px 6px; border: 2px dashed currentColor; background: rgba(255,255,255,.92);
      font: bold ${FONT}px system-ui, sans-serif; outline: none; pointer-events: auto; }
    input.dark { background: rgba(0,0,0,.8); }`;

  let visible = false, tool = null, color = COLORS[0], min = true, surface = null, pos = null;
  let strokes = []; // { tool, color, pts: [[x, y]], text } en píxeles del documento: acompañan al scroll
  let trail = []; // láser: [x, y, t] en píxeles de la ventana
  let pointer = null; // láser encendido
  let current = null; // trazo en curso
  let raf = 0, input = null, finishText = null;

  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const host = el('div');
  // popover: va en la capa superior, también sobre videos en pantalla completa
  host.popover = 'manual';
  host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;margin:0!important;padding:0!important;border:0!important;background:none!important;overflow:visible!important;pointer-events:none!important;z-index:2147483647!important;';
  const root = host.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  root.adoptedStyleSheets = [sheet];
  const canvas = el('canvas');
  const bar = el('div', { className: 'bar', role: 'toolbar', ariaLabel: 'AUNARA: señalar y dibujar' });
  root.append(canvas, bar);
  const c = canvas.getContext('2d');

  const save = () => { try { chrome.storage.local.set({ ui: { color, min, pos } }); } catch { /* extensión actualizada */ } };

  // ---------- Barra ----------
  function drawBar() {
    const btn = (text, title, fn, cls = '') => {
      const b = el('button', { type: 'button', textContent: text, title, ariaLabel: title, className: cls });
      b.addEventListener('pointerdown', (e) => e.preventDefault()); // no le saca el foco a la página
      b.addEventListener('click', fn);
      return b;
    };
    const grip = el('span', { className: 'grip keep', textContent: '⠿', title: 'Mover la barra' });
    grip.addEventListener('pointerdown', dragBar);
    const tools = TOOLS.map(([id, icon, name]) => {
      const b = btn(icon, name, () => setTool(tool === id ? null : id), tool === id ? 'sel' : '');
      b.ariaPressed = String(tool === id);
      return b;
    });
    const colors = COLORS.map((col) => {
      const b = btn('', `Color ${col}`, () => { color = col; save(); drawBar(); }, `color ${color === col ? 'sel' : ''}`);
      b.style.setProperty('--c', col);
      return b;
    });
    const sep = () => el('span', { className: 'sep' });
    bar.className = `bar ${min ? 'min' : ''}`;
    bar.replaceChildren(
      grip,
      btn(min ? '✏️ Dibujar' : '▁', min ? 'Láser y dibujo' : 'Achicar la barra', () => { min = !min; if (min) setTool(null); save(); drawBar(); }, 'keep'),
      sep(), ...tools, sep(), ...colors, sep(),
      btn('↶', 'Deshacer (Ctrl+Z)', undo), btn('🗑️', 'Borrar todo lo de esta pestaña', clear),
      btn('✕', 'Cerrar la barra en todas las pestañas', () => { try { chrome.runtime.sendMessage({ type: 'close' }).catch(() => {}); } catch { hide(); } }),
    );
    if (surface === 'browser') bar.append(el('span', { className: 'note', textContent: 'Estás compartiendo una sola pestaña: los demás ven sólo lo que dibujes en ésa.' }));
    placeBar();
  }

  function placeBar() {
    const { offsetWidth: w, offsetHeight: h } = bar;
    const [fx, fy] = pos ?? [0.5, 1]; // fracción del lugar libre, para que sirva en cualquier tamaño
    bar.style.left = `${8 + fx * Math.max(0, innerWidth - w - 16)}px`;
    bar.style.top = `${8 + fy * Math.max(0, innerHeight - h - 16)}px`;
  }

  function dragBar(e) {
    e.preventDefault();
    const grip = e.currentTarget, r = bar.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    grip.setPointerCapture(e.pointerId);
    const part = (v, free) => Math.min(1, Math.max(0, free > 0 ? (v - 8) / free : 0));
    const move = (m) => {
      pos = [part(m.clientX - dx, innerWidth - r.width - 16), part(m.clientY - dy, innerHeight - r.height - 16)];
      placeBar();
    };
    const up = () => { grip.removeEventListener('pointermove', move); save(); };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('lostpointercapture', up, { once: true });
  }

  function setTool(t) {
    finishText?.();
    current = null; pointer = null;
    tool = t;
    canvas.className = t ? `on ${t}` : '';
    drawBar();
    redraw();
  }

  // ---------- Dibujo ----------
  const redraw = () => { if (!raf && visible) raf = requestAnimationFrame(paint); };

  function paint(now) {
    raf = 0;
    const dpr = devicePixelRatio || 1, w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    c.setTransform(dpr, 0, 0, dpr, -scrollX * dpr, -scrollY * dpr);
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of strokes) drawStroke(s);
    c.globalAlpha = 1;

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    trail = trail.filter((p) => now - p[2] < LASER_MS);
    c.strokeStyle = color;
    for (let i = 1; i < trail.length; i++) {
      const k = Math.max(0, 1 - (now - trail[i][2]) / LASER_MS);
      c.globalAlpha = k * 0.8; c.lineWidth = Math.max(0.5, 9 * k);
      c.beginPath(); c.moveTo(trail[i - 1][0], trail[i - 1][1]); c.lineTo(trail[i][0], trail[i][1]); c.stroke();
    }
    c.globalAlpha = 1;
    if (pointer) {
      c.fillStyle = color; c.shadowColor = color; c.shadowBlur = 18;
      c.beginPath(); c.arc(...pointer, 7, 0, Math.PI * 2); c.fill();
      c.shadowBlur = 0; c.fillStyle = '#fff';
      c.beginPath(); c.arc(...pointer, 2.8, 0, Math.PI * 2); c.fill();
    }
    if (trail.length) redraw(); // la estela se va apagando
  }

  function drawStroke(s) {
    const P = s.pts;
    c.globalAlpha = s.tool === 'marker' ? 0.4 : 1;
    c.strokeStyle = c.fillStyle = s.color;
    c.lineWidth = s.tool === 'marker' ? 22 : 4;
    if (s.tool === 'text') {
      c.font = `bold ${FONT}px system-ui, sans-serif`; c.textBaseline = 'top';
      c.strokeStyle = s.color === '#111111' ? '#fff' : '#000'; c.lineWidth = 5;
      c.strokeText(s.text, ...P[0]); c.fillText(s.text, ...P[0]);
      return;
    }
    c.beginPath();
    const [ax, ay] = P[0], [bx, by] = P[P.length - 1];
    if (FREE.has(s.tool)) {
      c.moveTo(ax, ay);
      if (P.length === 1) c.lineTo(ax + 0.1, ay);
      for (let i = 1; i < P.length; i++) c.lineTo(...P[i]);
    } else if (s.tool === 'rect') c.rect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
    else if (s.tool === 'ellipse') c.ellipse((ax + bx) / 2, (ay + by) / 2, Math.abs(bx - ax) / 2, Math.abs(by - ay) / 2, 0, 0, Math.PI * 2);
    else {
      const a = Math.atan2(by - ay, bx - ax), head = Math.min(20, Math.hypot(bx - ax, by - ay));
      c.moveTo(ax, ay); c.lineTo(bx, by);
      for (const d of [-0.5, 0.5]) { c.moveTo(bx, by); c.lineTo(bx - head * Math.cos(a + d), by - head * Math.sin(a + d)); }
    }
    c.stroke();
  }

  // Trazo que está debajo del punto (píxeles del documento), o -1
  function strokeAt(x, y) {
    const near = (a, b) => {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy);
    };
    for (let n = strokes.length - 1; n >= 0; n--) {
      const s = strokes[n];
      let P = s.pts;
      const [ax, ay] = P[0], [bx, by] = P[P.length - 1];
      if (s.tool === 'text') {
        c.font = `bold ${FONT}px system-ui, sans-serif`;
        if (x >= ax - 6 && x <= ax + c.measureText(s.text).width + 6 && y >= ay - 6 && y <= ay + FONT + 6) return n;
        continue;
      }
      if (s.tool === 'rect') P = [[ax, ay], [bx, ay], [bx, by], [ax, by], [ax, ay]];
      else if (s.tool === 'ellipse') {
        P = Array.from({ length: 33 }, (_, i) => [(ax + bx) / 2 + Math.cos(i * Math.PI / 16) * (bx - ax) / 2, (ay + by) / 2 + Math.sin(i * Math.PI / 16) * (by - ay) / 2]);
      }
      if (P.some((p, i) => near(P[Math.max(0, i - 1)], p) <= (s.tool === 'marker' ? 15 : 9))) return n;
    }
    return -1;
  }

  const undo = () => { strokes.pop(); redraw(); };
  const clear = () => { strokes = []; redraw(); };
  const doc = (e) => [e.clientX + scrollX, e.clientY + scrollY];
  const erase = (e) => { const n = strokeAt(...doc(e)); if (n >= 0) { strokes.splice(n, 1); redraw(); } };

  canvas.addEventListener('pointerdown', (e) => {
    if (!tool || e.button !== 0) return;
    e.preventDefault();
    if (tool === 'laser') { point(e); return; }
    if (tool === 'text') { if (finishText) finishText(); else writeText(e); return; }
    canvas.setPointerCapture(e.pointerId);
    if (tool === 'eraser') { current = { tool }; erase(e); return; }
    current = { tool, color, pts: FREE.has(tool) ? [doc(e)] : [doc(e), doc(e)] };
    strokes.push(current);
    redraw();
  });
  const point = (e) => { pointer = [e.clientX, e.clientY]; trail.push([...pointer, performance.now()]); redraw(); };
  canvas.addEventListener('pointermove', (e) => {
    if (tool === 'laser') { point(e); return; }
    if (!current) return;
    if (current.tool === 'eraser') { erase(e); return; }
    if (FREE.has(current.tool)) for (const p of e.getCoalescedEvents?.() ?? [e]) current.pts.push(doc(p));
    else current.pts[1] = doc(e);
    redraw();
  });
  const end = () => {
    // una flecha o forma sin tamaño fue un clic suelto
    if (current?.pts?.length === 2 && !FREE.has(current.tool) && Math.hypot(current.pts[1][0] - current.pts[0][0], current.pts[1][1] - current.pts[0][1]) < 4) {
      strokes = strokes.filter((s) => s !== current);
    }
    current = null;
    redraw();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (tool === 'laser') { pointer = null; redraw(); } });

  function writeText(e) {
    const p = doc(e), col = color;
    input = el('input', { maxLength: 120, placeholder: 'Escribí y Enter', className: ['#ffffff', '#ffd23f'].includes(col) ? 'dark' : '' });
    input.style.color = col;
    input.style.left = `${Math.min(e.clientX, innerWidth - 180)}px`;
    input.style.top = `${Math.min(e.clientY, innerHeight - 44)}px`;
    root.append(input);
    finishText = (keep = true) => {
      const box = input, text = box.value.trim();
      input = null; finishText = null; // antes de sacarlo: al irse dispara blur
      box.remove();
      if (keep && text) strokes.push({ tool: 'text', color: col, pts: [p], text });
      redraw();
    };
    input.addEventListener('keydown', (k) => {
      if (k.key === 'Enter') finishText?.(); else if (k.key === 'Escape') finishText?.(false);
    });
    input.addEventListener('blur', () => finishText?.());
    input.focus();
  }

  // ---------- Teclado ----------
  // Va antes que los atajos de la página
  const onKey = (e) => {
    if (input) { // escribiendo un texto: la página no tiene que enterarse
      if (e.composedPath()[0] !== host) return;
      e.stopImmediatePropagation();
      if (e.type === 'keydown' && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); finishText(e.key === 'Enter'); }
      return;
    }
    if (!tool || e.type !== 'keydown') return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); setTool(null); }
    else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === 'KeyZ') { e.preventDefault(); e.stopImmediatePropagation(); undo(); }
  };

  // ---------- Mostrar y ocultar ----------
  const raise = () => { // vuelve a quedar arriba de todo (p. ej. al entrar en pantalla completa)
    if (!visible) return;
    if (!host.isConnected) document.documentElement.append(host);
    try { if (host.matches(':popover-open')) host.hidePopover(); host.showPopover(); } catch { /* sin popover: queda por z-index */ }
    placeBar(); redraw();
  };
  const onResize = () => { placeBar(); redraw(); };

  async function show(nextSurface) {
    surface = nextSurface;
    if (!visible) {
      visible = true;
      const { ui } = await chrome.storage.local.get('ui');
      if (ui) { color = COLORS.includes(ui.color) ? ui.color : color; min = ui.min !== false; pos = ui.pos ?? null; }
      if (!visible) return; // se ocultó mientras tanto
      for (const t of ['keydown', 'keypress', 'keyup']) window.addEventListener(t, onKey, true);
      window.addEventListener('scroll', redraw, { passive: true });
      window.addEventListener('resize', onResize);
      document.addEventListener('fullscreenchange', raise);
      raise();
    }
    drawBar();
  }

  function hide() {
    if (!visible) return;
    finishText?.(false);
    tool = null; canvas.className = ''; strokes = []; trail = []; pointer = null; current = null;
    visible = false;
    cancelAnimationFrame(raf); raf = 0;
    for (const t of ['keydown', 'keypress', 'keyup']) window.removeEventListener(t, onKey, true);
    window.removeEventListener('scroll', redraw);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('fullscreenchange', raise);
    host.remove();
  }

  chrome.runtime.onMessage.addListener((m) => {
    if (m.type === 'show') show(m.surface);
    else if (m.type === 'hide') hide();
  });
})();
