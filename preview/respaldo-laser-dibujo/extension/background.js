// Decide en qué pestañas va la barra de dibujo.
//
// Estado (chrome.storage.session, porque Chrome apaga este script cuando no se usa):
//   { on, by, surface, tabs }   on: barra prendida · by: pestaña de AUNARA que comparte (null: a mano)
//                               surface: 'browser' (una pestaña) | 'window' | 'monitor' · tabs: dónde se puso
// chrome.storage.local.origins: direcciones de AUNARA vinculadas desde el popup. Sólo esas páginas pueden
// prender la barra.

const OFF = { on: false, by: null, surface: null, tabs: [] };
const getState = async () => ({ ...OFF, ...(await chrome.storage.session.get('state')).state });
const setState = (state) => chrome.storage.session.set({ state });
const getOrigins = async () => (await chrome.storage.local.get('origins')).origins ?? [];

// Los cambios van de a uno: cada uno lee el estado que dejó el anterior
let queue = Promise.resolve();
const run = (fn) => {
  const result = queue.then(fn);
  queue = result.catch((err) => console.warn('AUNARA:', err));
  return result;
};

const tell = (tabId, msg) => chrome.tabs.sendMessage(tabId, msg).catch(() => {}); // la pestaña puede no tener la barra

async function show(tabId, state) {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['overlay.js'] });
  } catch { return; } // páginas donde Chrome no deja (configuración, tienda de extensiones, PDF...)
  await tell(tabId, { type: 'show', surface: state.surface });
  if (!state.tabs.includes(tabId)) { state.tabs.push(tabId); await setState(state); }
}

async function turnOn(patch) {
  const state = { ...(await getState()), ...patch, on: true };
  await setState(state);
  for (const tab of await chrome.tabs.query({ active: true })) await show(tab.id, state);
  if (state.by !== null) tell(state.by, { type: 'bar', on: true });
}

// forget: además se terminó de compartir
async function turnOff(forget = false) {
  const state = await getState();
  await setState({ ...state, on: false, tabs: [], ...(forget && { by: null, surface: null }) });
  await Promise.all(state.tabs.map((id) => tell(id, { type: 'hide' })));
  if (state.by !== null) tell(state.by, { type: 'bar', on: false });
}

// ---------- Seguir a la persona de pestaña en pestaña ----------
chrome.tabs.onActivated.addListener(({ tabId }) => run(async () => {
  const state = await getState();
  if (state.on) await show(tabId, state);
}));

chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.status !== 'complete' || !tab.active) return;
  run(async () => {
    const state = await getState();
    if (state.on) await show(tabId, state);
  });
});

chrome.tabs.onRemoved.addListener((tabId) => run(async () => {
  const state = await getState();
  if (state.by === tabId) await turnOff(true); // se cerró AUNARA: ya no se comparte
  else if (state.tabs.includes(tabId)) await setState({ ...state, tabs: state.tabs.filter((id) => id !== tabId) });
}));

// ---------- Vínculo con AUNARA ----------
async function registerBridge() {
  const origins = await getOrigins();
  const old = await chrome.scripting.getRegisteredContentScripts({ ids: ['bridge'] });
  if (old.length) await chrome.scripting.unregisterContentScripts({ ids: ['bridge'] });
  if (!origins.length) return;
  await chrome.scripting.registerContentScripts([{
    id: 'bridge', js: ['bridge.js'], matches: origins.map((o) => `${o}/*`), runAt: 'document_start',
  }]);
}
chrome.runtime.onInstalled.addListener(() => run(registerBridge));

async function link(tabId, origin) {
  const origins = await getOrigins();
  if (!origins.includes(origin)) await chrome.storage.local.set({ origins: [...origins, origin] });
  await registerBridge();
  await chrome.scripting.executeScript({ target: { tabId }, files: ['bridge.js'] });
}

async function unlink(origin) {
  await chrome.storage.local.set({ origins: (await getOrigins()).filter((o) => o !== origin) });
  await registerBridge();
  await turnOff(true);
}

// ---------- Mensajes ----------
async function handle(msg, sender) {
  const tabId = sender.tab?.id;
  if (sender.url === chrome.runtime.getURL('popup.html')) {
    if (msg.type === 'status') return { ...(await getState()), origins: await getOrigins() };
    if (msg.type === 'toggle') return (await getState()).on ? turnOff() : turnOn({});
    if (msg.type === 'link') return link(msg.tabId, msg.origin);
    if (msg.type === 'unlink') return unlink(msg.origin);
    return undefined;
  }
  if (msg.type === 'close') return turnOff(); // la ✕ de la barra
  // Desde acá, sólo AUNARA
  if (sender.frameId !== 0 || !(await getOrigins()).includes(sender.origin)) return undefined;
  const state = await getState();
  if (msg.type === 'share') {
    if (msg.on) return turnOn({ by: tabId, surface: msg.surface });
    if (state.by === tabId) return turnOff(true);
  } else if (msg.type === 'bar' && state.by === tabId) {
    return msg.on ? turnOn({}) : turnOff();
  }
  return undefined;
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  run(() => handle(msg, sender)).then((r) => reply(r ?? null), () => reply(null));
  return true;
});
