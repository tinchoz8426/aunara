// Puente entre la página de AUNARA (src/drawExtension.js) y la extensión. Sólo corre en las direcciones vinculadas.
(() => {
  if (window.__aunaraBridge) return;
  window.__aunaraBridge = true;

  const toPage = (msg) => window.postMessage({ from: 'aunara-ext', ...msg }, location.origin);
  const toExt = (msg) => {
    try { chrome.runtime.sendMessage(msg).catch(() => {}); } catch { /* la extensión se actualizó o se quitó: hay que recargar */ }
  };

  window.addEventListener('message', (e) => {
    const m = e.data;
    if (e.source !== window || e.origin !== location.origin || m?.from !== 'aunara') return;
    if (m.type === 'hello') toPage({ type: 'ready' });
    else if (m.type === 'share') toExt({ type: 'share', on: Boolean(m.on), surface: String(m.surface ?? '') });
    else if (m.type === 'bar') toExt({ type: 'bar', on: Boolean(m.on) });
  });
  chrome.runtime.onMessage.addListener((m) => { if (m.type === 'bar') toPage({ type: 'bar', on: m.on }); });

  toExt({ type: 'share', on: false }); // página recién cargada: todavía no comparte
  toPage({ type: 'ready' });
})();
