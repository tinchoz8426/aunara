// El contrato del backend: todo lo que AUNARA le pide al servidor.
//
// La app (la oficina, el chat, la cartelera...) sólo usa este objeto. Para usar otro backend, otra base de
// datos u otro sistema de login, se escribe un adaptador que cumpla este contrato (ver docs/BACKEND.md) y se
// registra en src/backend/index.js. Los adaptadores que vienen son supabase.js (el de fábrica) y demo.js.
//
// Reglas generales:
// - Toda operación es async y devuelve { data, error }: error es null si salió bien, o { message, code? }.
//   message se muestra tal cual a la persona: tiene que estar en castellano y sin tecnicismos.
// - Las reglas (quién puede hacer qué, límites, antitrampa) las tiene que hacer cumplir el SERVIDOR.
//   La app también las respeta, pero cualquiera puede saltearse la app y hablarle directo al backend.
// - Los ids de personas son strings (en Supabase, uuid). Las fechas, strings ISO 8601.

/** Las secciones y las funciones que tiene que tener cada una. */
export const CONTRACT = {
  auth: ['session', 'onChange', 'signIn', 'signInWith', 'signOut', 'changePassword'],
  admin: ['createEmployee', 'deleteEmployee', 'setPassword', 'warnings'],
  profiles: ['list', 'get', 'update', 'savePosition', 'teleport', 'checkin'],
  unlocks: ['catalog', 'mine', 'stats'],
  rooms: ['locks', 'lock', 'unlock'],
  chat: ['load', 'send', 'markRead'],
  desks: ['load', 'mySetup', 'saveSetup', 'claim'],
  dailyNotes: ['list', 'set'],
  deskNotes: ['marks', 'mine', 'leave', 'remove'],
  board: ['load', 'saveAnnouncement', 'deleteAnnouncement', 'setBirthday', 'clearBirthday'],
  settings: ['get', 'update'],
  teams: ['status', 'save', 'test'],
  visits: ['list', 'create', 'token', 'end'],
  guest: ['info', 'enter', 'current', 'move', 'leave', 'signOut', 'channel'],
  live: ['channel', 'changes'],
};

/** Las tablas cuyos cambios escucha la app con live.changes(). */
export const TABLES = [
  'profiles', 'room_locks', 'office_settings', 'desks', 'desk_setups', 'daily_notes', 'desk_notes',
  'visits', 'guests', 'birthdays', 'announcements', 'chat_messages',
];

/** Lista lo que le falta a un backend para cumplir el contrato (vacía si está completo). */
export function missingParts(backend) {
  const missing = [];
  for (const [section, fns] of Object.entries(CONTRACT)) {
    for (const fn of fns) if (typeof backend?.[section]?.[fn] !== 'function') missing.push(`${section}.${fn}`);
  }
  return missing;
}

// Ayudas para escribir adaptadores
export const ok = (data = null) => ({ data, error: null });
export const fail = (message, code) => ({ data: null, error: { message: String(message || 'Error desconocido'), ...(code ? { code } : {}) } });

/*
 * ---------------------------------------------------------------------------------------------
 * Referencia rápida (el detalle de cada una, con sus reglas, está en docs/BACKEND.md)
 * ---------------------------------------------------------------------------------------------
 * backend.id                 nombre del adaptador ('supabase', 'demo'...)
 * backend.configured         false si faltan datos de configuración: la app muestra backend.setupHint
 *
 * backend.login              cómo se entra (optativo; sin esto, sólo con email y contraseña):
 *                            { password: true | false, providers: [{ id: 'microsoft' | 'google' | ..., name: 'Microsoft' }], error?: '' }
 *                            providers: un botón "Entrar con <name>" por cada uno. error: por qué falló al volver
 *
 * auth.session()                      → { id, email } | null        (sin envolver en { data, error })
 * auth.onChange(cb)                   → función para dejar de escuchar; cb({ id, email } | null)
 * auth.signIn(email, password)        códigos de error: invalid_credentials, rate_limited
 * auth.signInWith(providerId)         entrar con un proveedor de backend.login: la página se va a su pantalla y
 *                                     vuelve con la sesión iniciada (o con el motivo en backend.login.error)
 * auth.signOut()
 * auth.changePassword({ email, current, next, signOutOthers })
 *                                     códigos: invalid_credentials, same_password, weak_password, rate_limited
 *
 * admin.createEmployee({ email, password, display_name, role, gender, color, hair_color, skin_tone }) → perfil
 * admin.deleteEmployee(id)
 * admin.setPassword(id, password, { endSessions }) → { warning? }
 * admin.warnings()                    → [texto] problemas de configuración que tiene que ver un admin (vacío = ninguno)
 *
 * profiles.list()                     → perfiles de todos los empleados
 * profiles.get(id)                    → perfil | null
 * profiles.update(id, changes)        → perfil actualizado (un empleado sólo cambia su apariencia)
 * profiles.savePosition(id, { x, y, dir })   cuenta pasos para los desbloqueos
 * profiles.teleport({ x, y, dir })    "Ir a...": guarda la posición SIN contar pasos
 * profiles.checkin()                  registra el día de hoy (desbloqueos por días)
 *
 * unlocks.catalog()                   → [{ kind, id, name, requirement, req_value, req_zone, sort }]
 * unlocks.mine()                      → [{ kind, id }] desbloqueados por la persona conectada
 * unlocks.stats(id)                   → { steps, coffees, days_active, visited_meeting, visited_kitchen } | null
 *
 * rooms.locks()                       → [{ room, locked_by }]
 * rooms.lock(room) / rooms.unlock(room)
 *
 * chat.load()                         → mensajes de hoy del general y los privados de la persona
 * chat.send({ sender, recipient, body }) → el mensaje guardado (recipient null = general)
 * chat.markRead(peer)
 *
 * desks.load()                        → { desks: [{ id, owner }], setups: [{ user_id, left_item, right_item, mat }] }
 * desks.mySetup(id)                   → { left_item, right_item, mat } | null
 * desks.saveSetup({ left, right, mat })
 * desks.claim(deskId | null, userId)
 *
 * dailyNotes.list(sinceDay)           → [{ user_id, day, body, updated_at }] del más nuevo al más viejo
 * dailyNotes.set(body)                texto vacío = borrar el de hoy
 *
 * deskNotes.marks()                   → [{ recipient, notes }]  (cuántas tiene cada escritorio, sin texto)
 * deskNotes.mine(id)                  → [{ id, sender, body, created_at }]
 * deskNotes.leave(to, body) / deskNotes.remove(noteId)
 *
 * board.load(joinedSinceIso)          → { announcements, birthdays, joined }
 * board.saveAnnouncement(id | null, { title, body, pinned, expires_on }) → [{ id }] (vacío = no se pudo)
 * board.deleteAnnouncement(id)
 * board.setBirthday(userId, month, day) / board.clearBirthday(userId)
 *
 * settings.get()                      → { cat, dog, theme, teams, meetings } | null   (meetings: { sala: enlace })
 * settings.update(changes)            → [{ id }] (vacío = no es admin)
 *
 * teams.*                             avisos en un canal de Microsoft Teams, sólo admins:
 * teams.status()                      → { configured, announcements, birthdays } (nunca la dirección del canal)
 * teams.save({ url?, announcements?, birthdays? })   url '' = desconectar; lo que no viene queda como está
 * teams.test()                        manda un aviso de prueba; error si Teams no lo aceptó
 *
 * visits.list()                       → { visits, guests }
 * visits.create({ name, room, hours }) → { id, token }
 * visits.token(visitId)               → token | null
 * visits.end(visitId)
 *
 * guest.*                             lo que usa la página de una visita (con su propia sesión):
 * guest.info(token) → datos del link · guest.enter(token, { name, color, gender }) → entra
 * guest.current() → la visita | null · guest.move(zone) · guest.leave() · guest.signOut()
 * guest.channel(name)                 igual que live.channel, con la sesión de la visita
 *
 * live.channel(name, { presenceKey }) → canal en vivo:
 *     .on(event, cb(payload)) · .onPresence(cb({ id: estado })) · .open(cb('online' | 'error' | 'closed'))
 *     .send(event, payload) · .track(estado) · .close()
 *   Nombres: 'office' (sólo empleados) y 'visit:<id>' (empleados y las visitas de ese link).
 *   Un mensaje NO vuelve a quien lo mandó.
 * live.changes(tables, cb({ table, type: 'INSERT' | 'UPDATE' | 'DELETE', new, old }), onReady) → cerrar()
 *   Avisa cuando cambia una fila que la persona puede ver. onReady se llama al (re)conectar.
 */
