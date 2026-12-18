# Usar AUNARA con otro backend

AUNARA no depende de Supabase. La app (la oficina, el chat, la cartelera, los juegos…) le habla a un **backend** a través de un contrato fijo, y cualquier tecnología que cumpla ese contrato sirve: tu propio servidor, tu base de datos y tu sistema de login.

```
  La app (React + Canvas)
          │  sólo usa `backend`
          ▼
  src/backend/contract.js   ← qué tiene que ofrecer cualquier backend
          │
   ┌──────┴───────┬──────────────┬──────────────────────┐
   ▼              ▼              ▼                      ▼
 supabase.js    demo.js       tuBackend.js   (el que escribas: Node, Django, .NET, Go...)
 (de fábrica)   (sin servidor)
```

## Índice

1. [Elegir el backend](#1-elegir-el-backend)
2. [Los que vienen incluidos](#2-los-que-vienen-incluidos)
3. [Qué tiene que hacer un backend](#3-qué-tiene-que-hacer-un-backend)
4. [Escribir tu propio adaptador](#4-escribir-tu-propio-adaptador)
5. [El contrato, operación por operación](#5-el-contrato-operación-por-operación)
6. [Tiempo real](#6-tiempo-real)
7. [Login y permisos](#7-login-y-permisos)
8. [Reglas que tiene que cumplir el servidor](#8-reglas-que-tiene-que-cumplir-el-servidor)
9. [Probarlo](#9-probarlo)

---

## 1. Elegir el backend

En el archivo `.env`:

```bash
VITE_BACKEND=supabase   # (o vacío) el de fábrica
VITE_BACKEND=demo       # todo dentro del navegador, sin servidor
VITE_BACKEND=mio        # el tuyo, con el nombre con el que lo registraste
```

El nombre va en minúsculas. Como todas las variables `VITE_`, se fija al armar la página (`npm run build`): para cambiarla hay que volver a armarla. La página publicada sólo lleva el código del backend elegido.

## 2. Los que vienen incluidos

| Backend | Para qué | Datos | Tiempo real | Login |
|---|---|---|---|---|
| `supabase` | Usar AUNARA en serio. Explicado en [INSTALACION.md](../INSTALACION.md) | Postgres, con permisos por fila (RLS) | Supabase Realtime | Supabase Auth |
| `demo` | Probarla o mostrarla sin instalar nada | IndexedDB del navegador | `BroadcastChannel` entre pestañas | Usuarios de ejemplo |

**La demo** guarda todo en el navegador de quien la abre: cada navegador tiene su propia oficina, así que se puede publicar para que la prueben muchos a la vez sin que nadie afecte a otro (ver [Demo pública](#demo-pública-en-github-pages)). **No es segura** para usarla en serio: cualquiera puede tocar sus propios datos. Abriendo dos pestañas y entrando con dos personas distintas se ven en vivo. En la entrada hay un botón por persona (Ana es la admin) y *Empezar de cero*.

### Demo pública en GitHub Pages

El repositorio trae `.github/workflows/demo.yml`, que arma la demo y la publica en GitHub Pages cada vez que cambia la rama `main`. Para activarla, una sola vez: en GitHub, *Settings → Pages → Build and deployment → Source: GitHub Actions*. Queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

- No usa ninguna clave ni servidor: es una página estática.
- Cada visitante tiene su propia oficina de prueba, guardada en su navegador. Nadie ve ni cambia la de otro, y no hay nada que limpiar ni que pagar aunque la abra mucha gente.
- Para probarla "de a varios" se abren varias pestañas en el mismo navegador, una por persona. Dos computadoras distintas no se ven entre sí: para eso hace falta un backend con servidor.
- En la pantalla de entrada hay un botón por persona de ejemplo y *Empezar de cero*, que borra la oficina de prueba de ese navegador.

Los dos sirven de ejemplo para escribir el tuyo: `supabase.js` muestra cómo traducir el contrato a un servicio externo, y `demo.js` cómo implementar cada regla en código.

## 3. Qué tiene que hacer un backend

Cuatro cosas:

1. **Login**: entrar con email y contraseña (o con tu sistema: ver [Login y permisos](#7-login-y-permisos)), saber quién está conectado, cambiar la contraseña.
2. **Datos**: unas 15 colecciones (perfiles, chat, escritorios, cartelera, notitas, visitas…) y unas 45 operaciones sobre ellas. La forma de cada dato está en la [sección 5](#5-el-contrato-operación-por-operación); la base de Supabase (`supabase/migrations/20261226000000_aunara.sql`) es la referencia completa, con tipos y límites.
3. **Reglas**: quién puede hacer qué, límites y antitrampa. **Las tiene que hacer cumplir el servidor**: la app también las respeta, pero cualquiera puede saltearla y hablarle directo al backend. Están todas en la [sección 8](#8-reglas-que-tiene-que-cumplir-el-servidor).
4. **Tiempo real**: canales donde los empleados conectados se mandan mensajes y anuncian su estado (presencia), y avisos cuando cambia un dato. Ver [sección 6](#6-tiempo-real).

Lo que **no** pasa por el backend: las videollamadas y compartir pantalla van directo entre navegadores (WebRTC); el backend sólo lleva los mensajes para conectarlos. El clima sale de Open-Meteo. Los sonidos, la música y los juegos se generan en el navegador.

### Una arquitectura posible

```
 Navegador ──HTTPS──►  API REST (Node/Express, Django, Spring, .NET, Go, Laravel...)  ──►  tu base (Postgres, MySQL, SQL Server, Mongo...)
     │                       ▲
     └──WebSocket──►  servidor de tiempo real (Socket.IO, ws, Centrifugo, o un servicio: Ably, Pusher...)
     │
     └──OIDC──►  proveedor de login (Keycloak, Auth0, Microsoft Entra ID, Google Workspace, Okta...) o el tuyo
```

Cada operación del contrato pasa a ser un pedido a tu API (por ejemplo, `chat.send` → `POST /chat`), y cada canal en vivo, una "sala" de tu servidor de WebSocket.

## 4. Escribir tu propio adaptador

1. Creá `src/backend/mio.js` con una función que devuelva el objeto del contrato:

   ```js
   import { ok, fail } from './contract.js';

   export function createMioBackend() {
     const api = import.meta.env.VITE_MIO_API_URL; // tus variables, con prefijo VITE_
     if (!api) return { id: 'mio', configured: false, setupHint: 'Falta VITE_MIO_API_URL en el archivo .env.' };

     // Un ayudante para tu API: devuelve { data, error } como pide el contrato
     const call = async (method, path, body) => {
       try {
         const res = await fetch(`${api}${path}`, {
           method, credentials: 'include',
           headers: { 'Content-Type': 'application/json' },
           body: body === undefined ? undefined : JSON.stringify(body),
         });
         const json = await res.json().catch(() => null);
         return res.ok ? ok(json) : fail(json?.error ?? 'No se pudo completar', json?.code);
       } catch {
         return fail('No se pudo conectar con el servidor. Revisá tu conexión.', 'network');
       }
     };

     return {
       id: 'mio',
       configured: true,
       login: { password: true, providers: [] }, // cómo se entra: ver la sección 7
       auth: {
         async session() { const r = await call('GET', '/auth/me'); return r.data ?? null; },
         onChange(cb) { /* avisar cuando entra o sale */ return () => {}; },
         signIn: (email, password) => call('POST', '/auth/login', { email, password }),
         signOut: () => call('POST', '/auth/logout'),
         changePassword: (p) => call('POST', '/auth/password', p),
       },
       chat: {
         load: () => call('GET', '/chat'),
         send: (m) => call('POST', '/chat', m),
         markRead: (peer) => call('POST', `/chat/${peer}/read`),
       },
       // ... el resto de las secciones
     };
   }
   ```

2. Registralo en `src/backend/index.js`:

   ```js
   const ADAPTERS = {
     supabase: NAME === 'supabase' && (() => import('./supabase.js').then((m) => m.createSupabaseBackend)),
     demo: NAME === 'demo' && (() => import('./demo.js').then((m) => m.createDemoBackend)),
     mio: NAME === 'mio' && (() => import('./mio.js').then((m) => m.createMioBackend)),
   };
   ```

   El `NAME === 'mio' &&` hace que la página armada lleve sólo el backend elegido.

3. Poné `VITE_BACKEND=mio` en el `.env` y corré `npm run dev`.

Si a tu adaptador le falta alguna operación, la consola del navegador lo avisa al arrancar (`El backend "mio" no cumple el contrato. Le falta: ...`).

**Consejo:** empezá copiando `demo.js`, que ya tiene todas las operaciones con sus reglas, y reemplazá de a una sección por llamadas a tu servidor. Así la app anda desde el primer momento.

## 5. El contrato, operación por operación

Reglas generales:

- Toda operación es `async` y devuelve `{ data, error }`. `error` es `null` si salió bien, o `{ message, code? }`. **`message` se muestra tal cual**: tiene que estar en castellano y sin tecnicismos.
- Los ids de personas son textos (en Supabase, uuid). Las fechas, textos ISO 8601 (`2026-12-17T15:30:00Z`); los días, `AAAA-MM-DD`.
- "La persona conectada" es quien inició sesión; el servidor la saca de la sesión, nunca de lo que mande la app.

### `auth`: la sesión

| Operación | Devuelve | Notas |
|---|---|---|
| `session()` | `{ id, email }` o `null` | **Sin** envolver en `{ data, error }` |
| `onChange(cb)` | función para dejar de escuchar | Llama a `cb({ id, email })` al entrar y `cb(null)` al salir (también si la sesión vence o la cierran desde otro lado) |
| `signIn(email, password)` | — | Códigos: `invalid_credentials` (mensaje: "Email o contraseña incorrectos"), `rate_limited` |
| `signInWith(providerId)` | — | Entrar con un proveedor de `login`. La página se va a la pantalla del proveedor. Si no ofrecés ninguno, devolvé un error |
| `signOut()` | — | |
| `changePassword({ email, current, next, signOutOthers })` | — | Tiene que comprobar `current`. Códigos: `invalid_credentials`, `same_password`, `weak_password`, `rate_limited`. Con `signOutOthers`, cierra las otras sesiones de esa persona |

**`login`: cómo se entra.** No es una operación sino un dato del backend, al lado de `id` y `configured`. Es optativo: sin él, se entra sólo con email y contraseña.

```js
login: {
  password: true,                                         // ¿se puede entrar con email y contraseña?
  providers: [{ id: 'microsoft', name: 'Microsoft' }],    // un botón "Entrar con <name>" por cada uno
  error: '',                                              // por qué falló, al volver del proveedor
}
```

Con `password: false` desaparecen el formulario de contraseña, *Cambiar contraseña* y el botón 🔑 del panel.

### `admin`: sólo administradores

| Operación | Devuelve |
|---|---|
| `createEmployee({ email, password, display_name, role, gender, color, hair_color, skin_tone })` | El perfil creado |
| `deleteEmployee(id)` | — |
| `setPassword(id, password, { endSessions })` | `{ warning? }` |
| `warnings()` | `[texto]`: problemas de configuración para mostrarle al admin arriba del panel (por ejemplo, que cualquiera se puede registrar). Vacío si está todo bien |

### `profiles`: personas y posiciones

Un **perfil** es: `id, email, display_name, role ('admin' | 'employee'), color, hair_color, skin_tone, gender ('male' | 'female'), hair_style, shirt_style, accessory, x, y, direction ('up' | 'down' | 'left' | 'right'), created_at`.

| Operación | Devuelve | Notas |
|---|---|---|
| `list()` | todos los perfiles | |
| `get(id)` | un perfil o `null` | `null` = esa cuenta no es un empleado |
| `update(id, changes)` | el perfil actualizado | La apariencia ("Mi personaje") |
| `savePosition(id, { x, y, dir })` | — | Al caminar. Cuenta pasos y zonas para los desbloqueos |
| `teleport({ x, y, dir })` | — | "Ir a...": guarda la posición **sin** contar pasos |
| `checkin()` | — | Una vez al entrar: cuenta los días distintos |

### `unlocks`: ropa y objetos que se desbloquean

| Operación | Devuelve |
|---|---|
| `catalog()` | `[{ kind, id, name, requirement, req_value, req_zone, sort }]`. `kind`: `hair`, `shirt`, `accessory`, `desk_item`, `desk_mat`. `requirement`: `free`, `steps`, `coffee`, `days`, `zone`. El catálogo completo está en el archivo SQL |
| `mine()` | `[{ kind, id }]` desbloqueados por la persona conectada |
| `stats(id)` | `{ steps, coffees, days_active, visited_meeting, visited_kitchen }` o `null` |

### `rooms`: salas con puerta ("Ocupado")

| Operación | Devuelve |
|---|---|
| `locks()` | `[{ room, locked_by }]`. `room`: `office_1` … `office_4` |
| `lock(room)` / `unlock(room)` | — |

### `chat`

Un **mensaje** es: `id` (número que crece), `sender`, `recipient` (`null` = general), `body`, `created_at`, `read_at`.

| Operación | Devuelve |
|---|---|
| `load()` | Los mensajes del general **de hoy** y los privados de la persona conectada |
| `send({ sender, recipient, body })` | El mensaje guardado |
| `markRead(peer)` | — Marca leídos los privados que `peer` le mandó a la persona conectada |

### `desks`: escritorio propio

| Operación | Devuelve |
|---|---|
| `load()` | `{ desks: [{ id, owner }], setups: [{ user_id, left_item, right_item, mat }] }`. El `id` de un escritorio es `"x-y"`, igual que `DESKS` en `src/game/map.js` |
| `mySetup(id)` | `{ left_item, right_item, mat }` o `null` |
| `saveSetup({ left, right, mat })` | — |
| `claim(deskId \| null, userId)` | — Mudarse (o, para un admin, asignar o dejar sin escritorio) |

### `dailyNotes`: parte del día

| Operación | Devuelve |
|---|---|
| `list(desdeDia)` | `[{ user_id, day, body, updated_at }]`, del más nuevo al más viejo |
| `set(body)` | — Texto vacío = borra el de hoy |

### `deskNotes`: notitas en el escritorio

| Operación | Devuelve |
|---|---|
| `marks()` | `[{ recipient, notes }]`: cuántas tiene cada escritorio, **sin texto ni remitente** |
| `mine(id)` | `[{ id, sender, body, created_at }]` las de la persona conectada |
| `leave(to, body)` / `remove(noteId)` | — |

### `board`: cartelera

| Operación | Devuelve |
|---|---|
| `load(ingresosDesde)` | `{ announcements: [{ id, author, title, body, pinned, expires_on, created_at }], birthdays: [{ user_id, month, day }], joined: [{ id, created_at }] }` |
| `saveAnnouncement(id \| null, { title, body, pinned, expires_on })` | `[{ id }]`; vacío si no se pudo (por ejemplo, no es admin) |
| `deleteAnnouncement(id)` | — |
| `setBirthday(userId, month, day)` / `clearBirthday(userId)` | — |

### `settings`: ajustes de toda la oficina

| Operación | Devuelve |
|---|---|
| `get()` | `{ cat, dog, theme, teams, meetings }` o `null`. `meetings`: el enlace de reunión de cada sala, `{ meeting: 'https://...' }`; `{}` si no hay. Sin ese dato, el panel pide correr el SQL. `teams`: si se muestra *Abrir en Teams*. `theme`: `neutral`, `summer`, `autumn`, `winter`, `spring`, `christmas`, `worldcup`, `anniversary` |
| `update(changes)` | `[{ id }]`; vacío si no es admin |

### `teams`: avisos en un canal de Microsoft Teams (sólo admins)

| Operación | Devuelve |
|---|---|
| `status()` | `{ configured, announcements, birthdays }`: si hay un canal conectado y qué avisos manda. **Nunca la dirección del canal** |
| `save({ url, announcements, birthdays })` | — Lo que no viene queda como está. `url` vacía = desconectar |
| `test()` | — Manda un aviso de prueba y espera la respuesta. `error` si Teams no lo aceptó |

Los avisos los manda el servidor, no la página. El formato es una *Adaptive Card*: está en `teams_send`, en el archivo SQL. Si no te interesa Teams, `status` puede devolver un error y esa parte del panel no aparece.

### `visits`: links para gente de afuera (lado del empleado)

| Operación | Devuelve |
|---|---|
| `list()` | `{ visits: [{ id, host, name, room, expires_at, ended_at, created_at }], guests: [{ user_id, visit_id, name, color, gender, zone }] }`. Sólo las vigentes y las visitas que siguen adentro |
| `create({ name, room, hours })` | `{ id, token }`. El token va en el link: `/#visita=<token>`, 64 caracteres hexadecimales |
| `token(visitId)` | el token o `null` |
| `end(visitId)` | — |

### `guest`: la página de una visita

La visita no es un empleado: tiene una sesión aparte, que dura lo que la pestaña, y sólo ve la recepción y su sala.

| Operación | Devuelve |
|---|---|
| `info(token)` | `{ name, room, host, expires_at }` del link |
| `enter(token, { name, color, gender })` | — Entra y queda con sesión de visita |
| `current()` | `{ id, name, room, expires_at, host, guest: { id, name, color, gender, zone }, seats: ["x,y"], pets: { cat, dog }, theme }` o `null` si terminó |
| `move(zone)` | — `zone`: `reception` o `room` |
| `leave()` / `signOut()` | — |
| `channel(name)` | Un canal en vivo como `live.channel`, con la sesión de la visita |

## 6. Tiempo real

### Canales: `live.channel(name, { presenceKey })`

Devuelve un objeto con:

| Método | Qué hace |
|---|---|
| `.on(event, cb)` | Escucha un evento; `cb(payload)` |
| `.onPresence(cb)` | `cb({ id: estado })` cada vez que alguien entra, sale o cambia su estado. Incluye a la propia persona |
| `.open(cb)` | Se conecta. `cb('online')` al conectar (y al reconectar), `cb('error')` o `cb('closed')` si se corta |
| `.send(event, payload)` | Manda a los demás. **Nunca vuelve a quien lo mandó** |
| `.track(estado)` | Anuncia el estado propio (presencia). Si la persona se desconecta, desaparece para los demás |
| `.close()` | Se va del canal |

Hay dos tipos de canal:

- **`office`**: sólo empleados (nunca visitas). `presenceKey` es el id de la persona.
  - Eventos: `move`, `react`, `pet`, `notes`, `photo`, `duel`, `share-join`, `share-leave`, `share-signal`, `share-stop`, `call-invite`, `call-cancel`, `call-accept`, `call-decline`, `call-signal`, `call-media`, `call-end`.
  - Estado de presencia: `{ online_at, item, action, emoji, avail, place, focus, sharing, inCall, duel, radio }`.
- **`visit:<id>`**: los empleados y las visitas **de ese link**, mientras esté vigente. Sin presencia. Eventos: `v-hello`, `v-state`, `v-gone`, y los `share-*` y `call-*`.

El servidor sólo tiene que repartir: no interpreta los mensajes. Sí tiene que **controlar quién entra a cada canal**.

### Cambios de datos: `live.changes(tablas, cb, onReady)`

Avisa cuando cambia un dato que la persona puede ver: `cb({ table, type: 'INSERT' | 'UPDATE' | 'DELETE', new, old })`. `new` es la fila nueva y `old` la anterior (alcanza con su id). Devuelve una función para dejar de escuchar. `onReady` se llama al conectar y al reconectar: la app aprovecha para volver a leer todo.

Las tablas que escucha la app: `profiles`, `room_locks`, `office_settings`, `desks`, `desk_setups`, `daily_notes`, `desk_notes`, `visits`, `guests`, `birthdays`, `announcements` y `chat_messages`. Para casi todas alcanza con avisar *que* cambió algo, porque la app vuelve a leer. Las excepciones son:

- `profiles`, que necesita la fila nueva (o el id, si se borró);
- `chat_messages`, que necesita el mensaje nuevo;
- `desk_notes` y `announcements`, que usan `recipient`, `sender` y `author`, y `title`, para avisar.

## 7. Login y permisos

- **Roles**: `admin` y `employee`, en el perfil. Un admin puede todo lo de un empleado y además lo marcado como "admin" en la sección 8.
- **Empleado = tiene perfil.** Una cuenta sin perfil (por ejemplo, una visita) no tiene que poder leer nada de la oficina.
- **Visitas**: entran con el token del link y reciben una sesión temporal, que sólo sirve para `guest.*` y su canal `visit:<id>`.

### Entrar con Microsoft, Google u otro proveedor

Los botones *Entrar con Microsoft* y *Entrar con Google* no dependen de Supabase: los muestra cualquier backend que los ofrezca en `login.providers`. Sirve igual para Keycloak, Auth0, Okta y todo lo que use **OpenID Connect**: cambian el nombre y la configuración del servidor. El dibujo muestra Microsoft; con Google es lo mismo, con `google` en la dirección.

```
 Botón ──► tu servidor: /auth/microsoft ──► pantalla de Microsoft
                                                    │
 La página, con la sesión iniciada ◄── tu servidor: /auth/microsoft/callback
                                       (comprueba quién es y busca al empleado)
```

**1. Registrá AUNARA en el proveedor.**

*Microsoft Entra* (<https://entra.microsoft.com>): *App registrations → New registration*, con cuentas **sólo de tu organización**. La *Redirect URI*, de tipo **Web**, es la de tu servidor: `https://api.tuempresa.com/auth/microsoft/callback`. Guardá el *client ID*, el *tenant ID* y un *client secret*: dónde está cada uno y si tiene costo, en el paso 2 de [INSTALACION.md](../INSTALACION.md#entrar-con-la-cuenta-de-microsoft).

*Google Cloud* (<https://console.cloud.google.com/auth/clients>): *Create client*, de tipo **Web application**. La *Authorized redirect URI* es `https://api.tuempresa.com/auth/google/callback`. Guardá el *client ID* y el *client secret*: el detalle, en el paso 2 de [INSTALACION.md](../INSTALACION.md#entrar-con-la-cuenta-de-google).

**2. En tu servidor:** [docs/ejemplos/entrar-con-un-proveedor.mjs](ejemplos/entrar-con-un-proveedor.mjs) es un ejemplo en Node y Express para Microsoft, Google o los dos, con los pasos comentados para llevarlo a otro lenguaje. Para usarlo sólo hay que reemplazar la lista de empleados por tu base y darle a la sesión un lugar donde guardarse.

**3. En tu adaptador:**

```js
// Por qué falló, si el servidor volvió con ?login_error=...
function takeLoginError() {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('login_error');
  if (!code) return '';
  url.searchParams.delete('login_error');
  window.history.replaceState(null, '', url);
  return code === 'not_registered'
    ? 'Esa cuenta no está dada de alta. Pedile al administrador que te sume con ese mismo email.'
    : 'No se completó la entrada. Probá de nuevo.';
}

return {
  id: 'mio',
  configured: true,
  login: {
    password: false, // true si además se entra con email y contraseña
    providers: [{ id: 'microsoft', name: 'Microsoft' }, { id: 'google', name: 'Google' }], // los que uses
    error: takeLoginError(),
  },
  auth: {
    async signInWith(provider) { window.location.assign(`${api}/auth/${provider}`); return ok(); },
    // ... session, onChange, signOut y las demás
  },
};
```

**Si no usás contraseñas** (`password: false`), `signIn`, `changePassword` y `admin.setPassword` tienen que estar igual, pero pueden devolver un error: la app no las llama. `createEmployee` recibe una contraseña al azar que podés ignorar.

**Lo que tiene que cumplir el servidor:**
- **El secreto va en el servidor**, nunca en una variable `VITE_`.
- **Aceptar sólo tu organización**: con Microsoft, usá tu *tenant ID*, no `common`. Con Google Workspace, comprobá el dato `hd` del token, no el final del email. Y siempre comprobá la firma, el emisor y el destinatario del token. Las librerías de OpenID Connect lo hacen.
- **No crear gente sola**: entra quien ya tiene perfil. Si preferís darlos de alta al entrar, que sea siempre como `employee`.
- **Reconocer a la persona por su identificador**, que no cambia (`oid` en Microsoft, `sub` en Google), y no por el email, que puede cambiar o pasar a otro. El email se usa una sola vez, para encontrar al empleado que cargó el admin.
- **Con Google, confiar sólo en los emails que administra**: los de Gmail y los de un Workspace (traen `hd`), con `email_verified` en `true`. Los demás pueden haber cambiado de dueño.
- **Volver sólo a tu página**: la dirección de vuelta es fija, no viene en el pedido.
- **Si das de baja a alguien**, cerrá también sus sesiones abiertas.

## 8. Reglas que tiene que cumplir el servidor

Esta es la lista de lo que hoy hace cumplir la base de Supabase. Un backend propio tiene que hacer lo mismo **del lado del servidor**.

**Lectura**
- Sólo los empleados (con perfil) leen datos de la oficina.
- Chat: el general, sólo el de hoy (hora de Argentina; el general se borra todos los días). Los privados, sólo quien los mandó y quien los recibió.
- Notitas: el texto, sólo quien la dejó y quien la recibe. Cuántas tiene cada escritorio lo ven todos.
- Los tokens de las visitas no se leen de la lista: sólo los devuelven `create` y `token`, a quien la creó o a un admin.

**Perfil**
- Cada uno cambia sólo su apariencia y su posición. Nombre, email y rol, sólo un admin.
- Peinado, remera y accesorio, sólo si están desbloqueados (los admins tienen todo).

**Pasos, cafés y días** (los desbloqueos)
- Los pasos se cuentan en el servidor a partir de las posiciones guardadas, con tope por tiempo: como mucho 1 casillero cada 120 ms y 60 por guardado. `teleport` no suma pasos.
- Café: cuando la persona queda en (46,16) o (47,16), frente a las cafeteras. Como mucho uno por minuto.
- Zonas: la sala de reuniones (x 37–56, y 1–10) y la cafetería (x 37–56, y 15–24).
- Días: `checkin` suma uno por día distinto.
- Las estadísticas sólo las escribe el servidor.

**Movimiento**
- Con una sala cerrada no se entra ni se sale de ella: si alguien lo intenta, su posición queda como estaba.
- En la silla de un escritorio con dueño sólo se sienta el dueño.

**Salas cerradas**
- Se cierran sólo estando adentro.
- Las libera quien la cerró, quien esté adentro o un admin.

**Chat**
- Hasta 500 caracteres.
- Como mucho 8 mensajes cada 10 segundos por persona.
- No se mandan privados a uno mismo.

**Escritorios**
- Al darse de alta, cada empleado recibe uno libre de los espacios de trabajo.
- Cada uno se muda sólo a uno libre de los espacios de trabajo. Asignar a otro, dejar sin escritorio o asignar los de las oficinas: sólo un admin.
- Decorar sólo con objetos desbloqueados.

**Parte del día**
- Uno por persona y por día, de hasta 140 caracteres.
- Se borran los de más de 30 días.

**Notitas**
- Entre 1 y 200 caracteres. No a uno mismo.
- Como mucho 3 sin leer de la misma persona y 12 por escritorio.
- Las tira quien la recibió o la despega quien la dejó. Vencen a los 30 días.

**Cartelera**
- Anuncios: sólo los admins (título hasta 80 caracteres, texto hasta 600).
- Cumpleaños: cada uno el suyo.

**Ajustes**
- Los leen todos los empleados y los cambian sólo los admins.
- `meetings`: sólo las salas `manager`, `meeting`, `office_1`, `office_2`, `office_3` y `office_4`, con enlaces `https` de hasta 1000 caracteres, sin usuario ni contraseña. No se le mandan a las visitas.

**Microsoft Teams**
- Conectar, desconectar, elegir avisos y probar: sólo los admins.
- La dirección del canal es secreta: no se devuelve nunca, ni a un admin.
- Sólo se aceptan direcciones `https` de flujos de Microsoft (`*.environment.api.powerplatform.com` y `*.logic.azure.com`), para que el servidor no pueda llamar a cualquier lado.
- Se avisa al publicar un anuncio (no al editarlo) y, a las 9 de la mañana, quién cumple años. Si Teams falla, el anuncio se publica igual.

**Visitas**
- Links: los crea un empleado, duran de 1 hora a 7 días, como mucho 10 vigentes por persona y 20 ingresos por link. Los termina quien lo creó o un admin.
- Una visita entra a la sala sólo si la puerta está abierta.

**Entrar con un proveedor** (Microsoft, Google u otro)
- Entra sólo quien ya es empleado. Una cuenta desconocida no crea un perfil.
- Sólo se aceptan emails comprobados por el proveedor.

**Administración**
- Crear, borrar y cambiar contraseñas de empleados: sólo admins.
- Nadie se borra a sí mismo.

**Canales en vivo**
- `office`, sólo empleados.
- `visit:<id>`, empleados y las visitas de ese link mientras esté vigente.

## 9. Probarlo

- **Con la demo**: `VITE_BACKEND=demo npm run dev`, abrí dos pestañas y entrá con dos usuarios. Es la forma más rápida de ver cómo se tiene que comportar cada cosa.
- **Tu adaptador**: la consola avisa si le falta alguna operación. Después probá en este orden:
  1. entrar y salir;
  2. ver a otro conectado y moverse;
  3. el chat;
  4. la cartelera;
  5. "Mi personaje" y "Mi escritorio";
  6. las notitas;
  7. una visita con su link;
  8. el panel Empleados.
- **Seguridad**: probá las reglas de la sección 8 hablándole a tu servidor **sin** la app (con `curl` o Postman). Si algo se puede hacer así, se puede hacer.
