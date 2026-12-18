// Adaptador de Supabase (el de fábrica): Auth, Postgres con RLS, Realtime y Edge Functions.
// Las reglas las hace cumplir la base (supabase/migrations/20261226000000_aunara.sql) y las funciones
// de supabase/functions/. Este archivo sólo traduce el contrato (src/backend/contract.js) a supabase-js.
import { createClient } from '@supabase/supabase-js';
import { ok, fail } from './contract.js';

const wrap = async (query) => {
  const { data, error } = await query;
  return error ? fail(error.message, error.code) : ok(data);
};

// Mensaje real de una Edge Function que respondió con error
async function functionMessage(error) {
  try {
    const body = await error.context?.json();
    if (body?.error) return body.error;
  } catch { /* sin cuerpo */ }
  return error.message || 'Error desconocido';
}
const invoke = async (client, name, body) => {
  const { data, error } = await client.functions.invoke(name, { body });
  if (!error) return ok(data);
  if (error.name === 'FunctionsFetchError') return fail('No se pudo conectar con el servidor. Revisá tu conexión.', 'network');
  return fail(await functionMessage(error));
};

// Errores de Supabase Auth → códigos del contrato
const AUTH_CODES = {
  invalid_credentials: 'invalid_credentials',
  same_password: 'same_password',
  weak_password: 'weak_password',
  over_request_rate_limit: 'rate_limited',
  over_email_send_rate_limit: 'rate_limited',
};
const authFail = (error) => {
  const code = AUTH_CODES[error.code] ?? (error.message === 'Invalid login credentials' ? 'invalid_credentials' : undefined);
  return fail(code === 'invalid_credentials' ? 'Email o contraseña incorrectos' : error.message, code);
};

// Con qué cuentas se puede entrar, además de la contraseña. Cada una se activa con su variable.
const ALL_PROVIDERS = [
  { id: 'microsoft', name: 'Microsoft', supabase: 'azure', on: import.meta.env.VITE_SUPABASE_MICROSOFT === 'true', scopes: 'email' }, // con el email se encuentra al empleado
  { id: 'google', name: 'Google', supabase: 'google', on: import.meta.env.VITE_SUPABASE_GOOGLE === 'true' }, // el email ya viene
];
const PROVIDERS = ALL_PROVIDERS.filter((p) => p.on);

// Cuál se tocó: al volver, Supabase no lo dice. Queda sólo en esta pestaña.
const LAST_PROVIDER = 'aunara.proveedor';
const rememberProvider = (id) => { try { sessionStorage.setItem(LAST_PROVIDER, id); } catch { /* sin almacenamiento: el mensaje no la nombra */ } };
function usedProvider() {
  let id = null;
  try { id = sessionStorage.getItem(LAST_PROVIDER); } catch { /* igual que arriba */ }
  return (PROVIDERS.find((p) => p.id === id) ?? (PROVIDERS.length === 1 ? PROVIDERS[0] : null))?.name;
}
const notCompleted = () => `No se completó la entrada con ${usedProvider() ?? 'esa cuenta'}. Probá de nuevo.`;

// Entrar con un proveedor: Supabase vuelve a la página con ?error=...&error_code=... si algo salió mal.
// Se lee y se saca de la dirección, para que no siga apareciendo al recargar.
function takeLoginError() {
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.slice(1));
  const from = [url.searchParams, hash].find((p) => p.has('error') || p.has('error_code'));
  if (!from) return '';
  const code = from.get('error_code') ?? '';
  const text = from.get('error_description') ?? '';
  for (const k of ['error', 'error_code', 'error_description']) url.searchParams.delete(k);
  if (hash.has('error') || hash.has('error_code')) url.hash = '';
  window.history.replaceState(window.history.state, '', url);
  const name = usedProvider();
  console.warn(`No se pudo entrar con ${name ?? 'el proveedor'}:`, code || from.get('error'), text);
  // El registro está cerrado, o lo frenó handle_new_user() en la base
  if (code === 'signup_disabled' || /saving new user/i.test(text)) return `Esa cuenta${name ? ` de ${name}` : ''} no está dada de alta en esta oficina. Pedile al administrador que te sume con ese mismo email.`;
  if (code === 'provider_email_needs_verification' || code === 'email_exists') return `${name ?? 'El servicio con el que entraste'} no confirmó que ese email sea tuyo. Avisale a quien administra la oficina.`;
  if (/getting user email/i.test(text)) return `Tu cuenta${name ? ` de ${name}` : ''} no tiene un email cargado. Avisale a quien administra la oficina.`;
  if (code === 'user_banned') return 'Tu cuenta está bloqueada. Avisale a quien administra la oficina.';
  return notCompleted();
}

const userOf = (session) => (session?.user ? { id: session.user.id, email: session.user.email } : null);

// Canal en vivo (Realtime: broadcast + presence) con la forma del contrato
function liveChannel(client, name, { presenceKey } = {}) {
  let ch = null;
  const handlers = [];
  let onPresence = null;
  return {
    on(event, cb) { handlers.push([event, cb]); return this; },
    onPresence(cb) { onPresence = cb; return this; },
    async open(onStatus) {
      await client.realtime.setAuth();
      ch = client.channel(name, {
        config: { private: true, broadcast: { self: false }, ...(presenceKey ? { presence: { key: presenceKey } } : {}) },
      });
      for (const [event, cb] of handlers) ch.on('broadcast', { event }, ({ payload }) => cb(payload));
      if (onPresence) {
        ch.on('presence', { event: 'sync' }, () => {
          const state = ch.presenceState();
          onPresence(Object.fromEntries(Object.entries(state).map(([id, metas]) => [id, metas[metas.length - 1]])));
        });
      }
      ch.subscribe((s) => onStatus?.(s === 'SUBSCRIBED' ? 'online' : s === 'CLOSED' ? 'closed' : 'error'));
    },
    send(event, payload) { ch?.send({ type: 'broadcast', event, payload }); },
    track(state) { return ch?.track(state); },
    close() { if (ch) client.removeChannel(ch); ch = null; },
  };
}

let changesCount = 0;
function liveChanges(client, tables, onChange, onReady) {
  let ch = client.channel(`db-changes-${++changesCount}`);
  for (const table of tables) {
    ch = ch.on('postgres_changes', { event: '*', schema: 'public', table }, (c) => onChange({ table, type: c.eventType, new: c.new, old: c.old }));
  }
  ch.subscribe((s) => { if (s === 'SUBSCRIBED') onReady?.(); });
  return () => client.removeChannel(ch);
}

export function createSupabaseBackend() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return {
      id: 'supabase',
      configured: false,
      setupHint: 'Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el archivo .env (copiá .env.example). Para probar sin servidor, poné VITE_BACKEND=demo.',
    };
  }
  const worker = typeof Worker !== 'undefined'; // sigue conectado con la pestaña de fondo
  const login = { password: true, providers: PROVIDERS.map(({ id, name }) => ({ id, name })), error: takeLoginError() };
  let returning = PROVIDERS.length > 0 && new URLSearchParams(window.location.search).has('code'); // volviendo del proveedor
  // pkce: al volver del proveedor, la sesión no viaja en la dirección de la página
  const db = createClient(url, key, { auth: { flowType: 'pkce' }, realtime: { worker } });
  const arrived = (session) => {
    if (returning) {
      returning = false;
      if (!session) {
        login.error = notCompleted();
        const u = new URL(window.location.href);
        u.searchParams.delete('code');
        window.history.replaceState(window.history.state, '', u);
      }
    }
    return userOf(session);
  };
  // Las visitas tienen su propia sesión: si un empleado abre un link de visita, no pierde la suya
  let guestDb = null;
  const gdb = () => (guestDb ??= createClient(url, key, {
    auth: { storage: window.sessionStorage, storageKey: 'aunara.visita', detectSessionInUrl: false },
    realtime: { worker },
  }));

  return {
    id: 'supabase',
    configured: true,
    login,

    auth: {
      async session() { const { data } = await db.auth.getSession(); return arrived(data.session); },
      onChange(cb) {
        const { data } = db.auth.onAuthStateChange((_event, s) => cb(arrived(s)));
        return () => data.subscription.unsubscribe();
      },
      async signIn(email, password) {
        const { error } = await db.auth.signInWithPassword({ email, password });
        return error ? authFail(error) : ok();
      },
      async signInWith(id) {
        const provider = PROVIDERS.find((p) => p.id === id);
        if (!provider) return fail('Esa forma de entrar no está activada.');
        rememberProvider(id);
        const { error } = await db.auth.signInWithOAuth({
          provider: provider.supabase,
          options: {
            scopes: provider.scopes,
            redirectTo: window.location.origin + window.location.pathname,
            queryParams: { prompt: 'select_account' }, // que pregunte con qué cuenta, por si la computadora es compartida
          },
        });
        return error ? authFail(error) : ok();
      },
      async signOut() { await db.auth.signOut(); return ok(); },
      async changePassword({ email, current, next, signOutOthers }) {
        // Comprobar la actual volviendo a entrar: si alguien encuentra la sesión abierta, no le alcanza.
        // Además deja la sesión recién iniciada, por si el proyecto tiene activado "Secure password change".
        const { error: wrong } = await db.auth.signInWithPassword({ email, password: current });
        if (wrong) {
          const f = authFail(wrong);
          return f.error.code === 'invalid_credentials' ? fail('La contraseña actual no es correcta.', 'invalid_credentials') : f;
        }
        const { error: failed } = await db.auth.updateUser({ password: next, current_password: current });
        if (failed) return authFail(failed);
        // Supabase no cierra las sesiones de otros navegadores al cambiar la contraseña: se cierran a pedido
        if (signOutOthers) await db.auth.signOut({ scope: 'others' });
        return ok();
      },
    },

    admin: {
      async createEmployee(fields) {
        const r = await invoke(db, 'admin-users', { action: 'create', ...fields });
        return r.error ? r : ok(r.data.profile);
      },
      deleteEmployee: (id) => invoke(db, 'admin-users', { action: 'delete', user_id: id }),
      async setPassword(id, password, { endSessions = true } = {}) {
        const r = await invoke(db, 'admin-users', { action: 'set_password', user_id: id, password, end_sessions: endSessions });
        return r.error ? r : ok({ warning: r.data?.warning || '' });
      },
      // ¿Quedó abierto el registro? Supabase lo publica en /settings, sin datos privados
      async warnings() {
        try {
          const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
          if (!res.ok) return fail('No se pudo revisar la configuración');
          const { disable_signup: closed } = await res.json();
          return ok(closed === false ? ['El registro está abierto: cualquiera que encuentre la página podría crearse una cuenta de empleado. En Supabase, andá a Authentication → Sign In / Providers y desactivá "Allow new users to sign up".'] : []);
        } catch {
          return fail('No se pudo conectar con el servidor. Revisá tu conexión.', 'network');
        }
      },
    },

    profiles: {
      list: () => wrap(db.from('profiles').select('*').order('display_name')),
      get: (id) => wrap(db.from('profiles').select('*').eq('id', id).maybeSingle()),
      update: (id, changes) => wrap(db.from('profiles').update(changes).eq('id', id).select().single()),
      savePosition: (id, { x, y, dir }) => wrap(db.from('profiles').update({ x, y, direction: dir }).eq('id', id)),
      async teleport({ x, y, dir }) {
        const r = await wrap(db.rpc('teleport', { p_x: x, p_y: y, p_dir: dir }));
        if (!r.error) return r;
        // Base de una versión anterior, sin el RPC
        console.warn('RPC teleport no disponible (¿falta la migración?):', r.error.message);
        const { data } = await db.auth.getSession();
        return wrap(db.from('profiles').update({ x, y, direction: dir }).eq('id', data.session?.user?.id));
      },
      checkin: () => wrap(db.rpc('checkin')),
    },

    unlocks: {
      catalog: () => wrap(db.from('cosmetics').select('*').order('sort')),
      mine: () => wrap(db.rpc('my_unlocked_cosmetics')),
      stats: (id) => wrap(db.from('player_stats').select('*').eq('user_id', id).maybeSingle()),
    },

    rooms: {
      locks: () => wrap(db.from('room_locks').select('room, locked_by')),
      lock: (room) => wrap(db.rpc('lock_room', { p_room: room })),
      unlock: (room) => wrap(db.rpc('unlock_room', { p_room: room })),
    },

    chat: {
      async load() {
        const [g, d] = await Promise.all([
          db.from('chat_messages').select('*').is('recipient', null).order('id', { ascending: false }).limit(200),
          db.from('chat_messages').select('*').not('recipient', 'is', null).order('id', { ascending: false }).limit(1000),
        ]);
        const error = g.error || d.error;
        return error ? fail(error.message, error.code) : ok([...g.data, ...d.data]);
      },
      send: ({ sender, recipient, body }) => wrap(db.from('chat_messages').insert({ sender, recipient, body }).select().single()),
      markRead: (peer) => wrap(db.rpc('mark_dm_read', { p_from: peer })),
    },

    desks: {
      async load() {
        const [d, s] = await Promise.all([
          db.from('desks').select('id, owner').not('owner', 'is', null),
          db.from('desk_setups').select('user_id, left_item, right_item, mat'),
        ]);
        const error = d.error || s.error;
        return error ? fail(error.message, error.code) : ok({ desks: d.data, setups: s.data });
      },
      mySetup: (id) => wrap(db.from('desk_setups').select('left_item, right_item, mat').eq('user_id', id).maybeSingle()),
      saveSetup: ({ left, right, mat }) => wrap(db.rpc('save_desk_setup', { p_left: left, p_right: right, p_mat: mat })),
      claim: (deskId, userId) => wrap(db.rpc('claim_desk', { p_desk: deskId, p_user: userId })),
    },

    dailyNotes: {
      list: (sinceDay) => wrap(db.from('daily_notes').select('user_id, day, body, updated_at').gte('day', sinceDay).order('day', { ascending: false })),
      set: (body) => wrap(db.rpc('set_daily_note', { p_body: body })),
    },

    deskNotes: {
      marks: () => wrap(db.rpc('desk_note_marks')),
      mine: (id) => wrap(db.from('desk_notes').select('id, sender, body, created_at').eq('recipient', id).order('created_at', { ascending: true })),
      leave: (to, body) => wrap(db.rpc('leave_desk_note', { p_to: to, p_body: body })),
      remove: (noteId) => wrap(db.rpc('remove_desk_note', { p_id: noteId })),
    },

    board: {
      async load(joinedSince) {
        const [a, b, j] = await Promise.all([
          db.from('announcements').select('id, author, title, body, pinned, expires_on, created_at').order('id', { ascending: false }),
          db.from('birthdays').select('user_id, month, day'),
          db.from('profiles').select('id, created_at').gte('created_at', joinedSince).order('created_at', { ascending: false }),
        ]);
        const error = a.error || b.error || j.error;
        return error ? fail(error.message, error.code) : ok({ announcements: a.data, birthdays: b.data, joined: j.data });
      },
      saveAnnouncement(id, row) {
        const t = db.from('announcements');
        return wrap((id ? t.update(row).eq('id', id) : t.insert(row)).select('id'));
      },
      deleteAnnouncement: (id) => wrap(db.from('announcements').delete().eq('id', id)),
      setBirthday: (userId, month, day) => wrap(db.from('birthdays').upsert({ user_id: userId, month, day })),
      clearBirthday: (userId) => wrap(db.from('birthdays').delete().eq('user_id', userId)),
    },

    settings: {
      async get() {
        const read = (columns) => db.from('office_settings').select(columns).maybeSingle();
        let { data, error } = await read('cat, dog, theme, teams, meetings');
        if (error) ({ data, error } = await read('cat, dog, theme, teams')); // base de una versión anterior, sin enlaces de reunión
        if (error) ({ data, error } = await read('cat, dog, theme')); // ni Teams
        if (error) ({ data, error } = await read('cat, dog')); // ni ambientes
        return error ? fail(error.message, error.code) : ok(data);
      },
      update: (changes) => wrap(db.from('office_settings').update(changes).eq('id', true).select('id')),
    },

    teams: {
      status: () => wrap(db.rpc('teams_status')),
      save: ({ url, announcements, birthdays }) => wrap(db.rpc('teams_save', {
        p_url: url ?? null, p_announcements: announcements ?? null, p_birthdays: birthdays ?? null,
      })),
      async test() {
        const sent = await wrap(db.rpc('teams_test'));
        if (sent.error) return sent;
        // La base lo manda por su cuenta: se espera la respuesta de Teams
        for (let i = 0; i < 12; i++) {
          await new Promise((done) => setTimeout(done, 1000));
          const r = await wrap(db.rpc('teams_test_result', { p_id: sent.data }));
          if (r.error) return r;
          if (r.data) return r.data.ok ? ok() : fail(`Teams no aceptó el aviso${r.data.status ? ` (error ${r.data.status})` : ''}. Revisá que el flujo siga activo, o conectalo de nuevo.`);
        }
        return fail('Teams no contestó. Fijate si el aviso llegó al canal o probá de nuevo.');
      },
    },

    visits: {
      async list() {
        const [v, g] = await Promise.all([
          db.from('visits').select('id, host, name, room, expires_at, ended_at, created_at').is('ended_at', null)
            .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }),
          db.from('guests').select('user_id, visit_id, name, color, gender, zone').is('left_at', null),
        ]);
        const error = v.error || g.error;
        return error ? fail(error.message, error.code) : ok({ visits: v.data, guests: g.data });
      },
      async create({ name, room, hours }) {
        const r = await wrap(db.rpc('create_visit', { p_name: name, p_room: room, p_hours: hours }));
        return r.error ? r : ok(r.data?.[0] ?? null);
      },
      token: (visitId) => wrap(db.rpc('visit_token', { p_visit: visitId })),
      end: (visitId) => wrap(db.rpc('end_visit', { p_visit: visitId })),
    },

    guest: {
      async info(token) {
        const r = await invoke(gdb(), 'visit', { token, action: 'info' });
        return r.error ? r : ok(r.data.visit);
      },
      async enter(token, form) {
        const r = await invoke(gdb(), 'visit', { token, action: 'enter', ...form });
        if (r.error) return r;
        const { error } = await gdb().auth.signInWithPassword(r.data);
        return error ? fail(error.message) : ok();
      },
      async current() {
        const { data } = await gdb().auth.getSession();
        if (!data.session) return ok(null);
        return wrap(gdb().rpc('my_visit'));
      },
      move: (zone) => wrap(gdb().rpc('guest_enter', { p_zone: zone })),
      leave: () => wrap(gdb().rpc('leave_visit')),
      async signOut() { await gdb().auth.signOut({ scope: 'local' }); return ok(); },
      channel: (name) => liveChannel(gdb(), name),
    },

    live: {
      channel: (name, opts) => liveChannel(db, name, opts),
      changes: (tables, onChange, onReady) => liveChanges(db, tables, onChange, onReady),
    },
  };
}
