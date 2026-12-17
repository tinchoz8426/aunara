// Popup: vincular esta extensión con la dirección de AUNARA y prender la barra a mano.
const content = document.getElementById('content');
const add = (tag, text, cls = '') => { const n = Object.assign(document.createElement(tag), { textContent: text, className: cls }); content.append(n); return n; };

async function render() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const st = await chrome.runtime.sendMessage({ type: 'status' });
  const origin = /^https?:/.test(tab?.url ?? '') ? new URL(tab.url).origin : null;
  const linked = st.origins.includes(origin);
  const act = async (msg) => { await chrome.runtime.sendMessage(msg); render(); };
  content.replaceChildren();

  if (!st.origins.length) {
    add('p', 'Para terminar de instalarla, abrí AUNARA en esta pestaña y vinculala. Es una sola vez.');
  } else if (linked) {
    add('p', '✓ Vinculada con este AUNARA. La barra aparece sola cuando compartís pantalla.');
  }
  if (origin && !linked) {
    add('p', `Sólo si ${new URL(origin).host} es tu AUNARA:`, 'muted');
    add('button', 'Vincular con esta página', st.origins.length ? 'plain' : '').onclick = () => act({ type: 'link', tabId: tab.id, origin });
  }
  add('button', st.on ? 'Ocultar la barra' : 'Mostrar la barra ahora', st.on ? 'plain' : '').onclick = () => act({ type: 'toggle' });
  if (linked) add('button', 'Desvincular', 'plain').onclick = () => act({ type: 'unlink', origin });
  add('p', 'No funciona en las páginas internas del navegador ni sobre otros programas.', 'muted');
}
render();
