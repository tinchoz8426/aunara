<p align="center">
  <img src="docs/capturas/banner.png" alt="AUNARA: un mismo espacio, estés donde estés" width="100%">
</p>

<p align="center">
  <a href="CHANGELOG.md"><img alt="Versión" src="https://img.shields.io/github/v/tag/tinchoz8426/aunara?label=versi%C3%B3n&style=flat-square&color=a7f070&labelColor=333c57"></a> <img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-38b764?style=flat-square&labelColor=333c57"> <img alt="React 19" src="https://img.shields.io/badge/React-19-41a6f6?style=flat-square&logo=react&logoColor=white&labelColor=333c57"> <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-ffcd75?style=flat-square&logo=vite&logoColor=white&labelColor=333c57"> <img alt="Backend a elección" src="https://img.shields.io/badge/backend-Supabase%20%C2%B7%20demo%20%C2%B7%20el%20tuyo-257179?style=flat-square&labelColor=333c57"> <img alt="Pixel art" src="https://img.shields.io/badge/hecho%20en-pixel%20art-ef7d57?style=flat-square&labelColor=333c57"> <img alt="En español" src="https://img.shields.io/badge/idioma-espa%C3%B1ol-b13e53?style=flat-square&labelColor=333c57">
</p>

<p align="center">
  <b>Oficina virtual en pixel art, de código abierto, para equipos que trabajan a distancia</b> (o una parte a distancia).<br>
  Cada persona entra con su usuario, mueve su personaje por la oficina y ve en tiempo real quién está, dónde y qué está haciendo.
</p>

<p align="center">
  <a href="https://tinchoz8426.github.io/aunara/"><b>🎮 Probala online</b></a> ·
  <a href="INSTALACION.md"><b>📘 Instalarla</b></a> ·
  <a href="#-capturas">📸 Capturas</a> ·
  <a href="#-elegí-tu-backend">🔌 Backend</a> ·
  <a href="#como-funciona">⚙️ Cómo funciona</a> ·
  <a href="#para-desarrollar">🛠️ Para desarrollar</a> ·
  <a href="#-colaborar">🤝 Colaborar</a> ·
  <a href="#-licencia">📄 Licencia</a>
</p>

<img src="docs/capturas/franja.png" alt="" width="100%">

## ✨ Qué tiene

<table>
<tr>
<td width="33%" valign="top">

### 💼 Para trabajar
Videollamadas de a dos, reuniones de Meet, Teams o Zoom en cada sala, compartir pantalla, chat general y privado con menciones, salas que se cierran ("Ocupado"), disponibilidad, modo concentración, presencial o remoto, parte del día, cartelera de anuncios (que también puede avisar en Microsoft Teams) y notitas en el escritorio.

</td>
<td width="33%" valign="top">

### 🤝 Para el equipo
Escritorio propio para decorar, cumpleaños, visitas con link temporal, foto grupal y personaje con ropa y accesorios que se desbloquean.

</td>
<td width="33%" valign="top">

### ☕ Para que se sienta una oficina
Cafetería con comida, café y mate, radio con estaciones, terraza con parrilla, sala de juegos (arcades, pool, metegol y 4 en línea de a dos), un gato y un perro, sonidos de ambiente, día y noche con la hora real, clima real y decoración por fechas.

</td>
</tr>
<tr>
<td colspan="3" align="center">

🔌 **Con el backend que quieras:** Supabase de fábrica, una demo que anda sin servidor, o tu propio servidor, base de datos y login. Ver [Elegí tu backend](#-elegí-tu-backend).

🪟 **Con Microsoft, si lo usás:** entrar con la cuenta del trabajo, abrir el chat de Teams de cada persona y recibir los anuncios en un canal. Ver [Con Microsoft](#-con-microsoft).

🔑 **Con Google, si lo usás:** entrar con la cuenta de Google, sin otra contraseña. Ver [Con Google](#-con-google).

</td>
</tr>
</table>

> 🎨 Los personajes, las mascotas, las plantas, los juegos y la mayor parte de los muebles se dibujan con código (pixel art en Canvas). Los pisos y algunos muebles son imágenes. Los sonidos y la música se generan en el navegador: no hay archivos de audio.

| | |
|---|---|
| **Stack** | Vite + React · Canvas 2D · Web Audio · WebRTC · un backend a elección (de fábrica, Supabase: Auth, Postgres + RLS, Realtime, Edge Functions) |
| **Requisitos** | Node.js 20.19 o más nuevo, un hosting con https para publicar la página y un backend: una cuenta de [Supabase](https://supabase.com) (tiene plan gratuito) o el tuyo. Todo explicado en **[INSTALACION.md](INSTALACION.md)**. |
| **Probarla ya** | **[Demo online](https://tinchoz8426.github.io/aunara/)**, sin instalar ni crear cuentas. Cada uno tiene su propia oficina de prueba: nadie ve ni cambia la de otro. También en tu computadora: `VITE_BACKEND=demo npm run dev`. |

## 📸 Capturas

<table>
<tr>
<td width="50%" valign="top"><img src="docs/capturas/oficina.png" alt="Los espacios de trabajo"><br><b>Los espacios de trabajo</b><br><sub>Cada uno en su escritorio, con su estado: trabajando, ocupado, con un café.</sub></td>
<td width="50%" valign="top"><img src="docs/capturas/cafeteria.png" alt="La cafetería"><br><b>La cafetería</b><br><sub>Heladera, microondas, cafeteras, mate y una radio que escuchan todos.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/capturas/terraza.png" alt="La terraza"><br><b>La terraza</b><br><sub>Parrilla, mesa larga para el asado, reposeras y ping-pong.</sub></td>
<td width="50%" valign="top"><img src="docs/capturas/sala-de-juegos.png" alt="La sala de juegos"><br><b>La sala de juegos</b><br><sub>Arcades jugables, pool, metegol y 4 en línea de a dos.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/capturas/noche.png" alt="Día y noche"><br><b>Día y noche</b><br><sub>La luz sigue la hora real: de noche se prenden las lámparas donde hay gente.</sub></td>
<td width="50%" valign="top"><img src="docs/capturas/navidad.png" alt="Ambientes por fecha"><br><b>Ambientes por fecha</b><br><sub>El admin decora la oficina: Navidad, Mundial, estaciones, aniversario.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/capturas/tormenta.png" alt="Clima real"><br><b>Clima real</b><br><sub>Si llueve en tu ciudad, llueve en la terraza. Con tormenta, rayos y truenos.</sub></td>
<td width="50%" valign="top"><img src="docs/capturas/foto-grupal.png" alt="Foto grupal"><br><b>Foto grupal</b><br><sub>Un botón junta a todos los conectados y saca una foto para guardar.</sub></td>
</tr>
</table>

<p align="center">
  <img src="docs/capturas/personajes.gif" alt="Personajes caminando" width="480"><br>
  <sub>Cada uno arma su personaje: hombre o mujer, colores, peinado, ropa y accesorios.</sub>
</p>

<img src="docs/capturas/franja.png" alt="" width="100%">

## 🔌 Elegí tu backend

AUNARA no está atada a Supabase. Toda la app le habla a un **backend** a través de un contrato (`src/backend/contract.js`), y se elige cuál con `VITE_BACKEND` en el archivo `.env`:

| `VITE_BACKEND` | Qué es | Para qué |
|---|---|---|
| `supabase` (de fábrica) | Supabase: login, Postgres con permisos por fila, tiempo real y Edge Functions | Usarla en serio. Es lo que explica [INSTALACION.md](INSTALACION.md) |
| `demo` | Todo dentro del navegador, sin servidor (IndexedDB y `BroadcastChannel`) | Probarla o mostrarla: abrí dos pestañas y entrá con dos personas distintas. No es segura ni compartida entre computadoras |
| el tuyo | Tu servidor, tu base de datos y tu login (Keycloak, Auth0, Entra ID, el que tengas) | Un adaptador que cumpla el contrato |

```bash
VITE_BACKEND=demo npm run dev   # probarla sin instalar nada más
```

La [demo online](https://tinchoz8426.github.io/aunara/) es esta misma versión, publicada en GitHub Pages ([cómo publicar la tuya](docs/BACKEND.md#demo-pública-en-github-pages)).

> 🧩 Para conectarla a tu propio backend, base de datos o sistema de login: **[docs/BACKEND.md](docs/BACKEND.md)**. Explica el contrato operación por operación, el tiempo real, los permisos y todas las reglas que tiene que hacer cumplir el servidor.

## 🪟 Con Microsoft

Si tu equipo usa Microsoft 365, AUNARA se puede conectar. Son tres cosas **optativas, apagadas de fábrica** e independientes: podés activar sólo la que te sirva.

| Qué | Qué hace | Dónde se activa |
|---|---|---|
| **Entrar con Microsoft** | Un botón en la pantalla de entrada: cada uno usa su cuenta del trabajo, sin otra contraseña. Sólo entra quien ya está en *Empleados* con ese email | Una vez, en Microsoft Entra, en Supabase y en el `.env`: [paso a paso](INSTALACION.md#entrar-con-la-cuenta-de-microsoft) |
| **Abrir en Teams** | Un botón en la tarjeta de cada persona que abre su chat en Teams | Desde la app, en *Empleados → Microsoft Teams* |
| **Avisos en un canal de Teams** | Publica los anuncios nuevos de la cartelera y, a la mañana, quién cumple años | Desde la app, con la dirección de un flujo de Teams: [paso a paso](INSTALACION.md#conectarla-con-microsoft-teams) |

**¿Cuánto cuesta?** Entrar con Microsoft no tiene costo extra si tu empresa ya tiene Microsoft 365. Qué pasa si no lo tiene, y de dónde sacar los datos que pide Supabase: [INSTALACION.md](INSTALACION.md#entrar-con-la-cuenta-de-microsoft).

**¿Con tu propio backend?** También. El botón de entrada aparece con cualquier backend que lo ofrezca, y sirve igual para Keycloak, Okta u otro proveedor con OpenID Connect: está en [docs/BACKEND.md](docs/BACKEND.md#entrar-con-microsoft-google-u-otro-proveedor), con un [servidor de ejemplo](docs/ejemplos/entrar-con-un-proveedor.mjs) en Node. Lo de Teams se suma con la sección `teams` del contrato.

En la demo no se conecta nada: se entra eligiendo una persona y no salen avisos. Sí se puede ver el botón *Abrir en Teams*, activándolo con Ana.

## 🔑 Con Google

**Entrar con Google** suma un botón a la pantalla de entrada: cada uno usa su cuenta de Google Workspace o de Gmail, sin otra contraseña. Es **optativo y viene apagado**.

- **Quién entra:** sólo quien ya está en *Empleados* con ese mismo email. Qué puede hacer cada uno lo sigue decidiendo AUNARA, no Google.
- **Cómo se activa:** una vez, en Google Cloud, en Supabase y en el `.env`: [paso a paso](INSTALACION.md#entrar-con-la-cuenta-de-google).
- **Se puede usar junto con Microsoft:** aparecen los dos botones.
- **¿Y Meet?** Cada sala puede tener su enlace, desde *Empleados → Reuniones en las salas*. Es aparte: no hace falta activar *Entrar con Google*.
- **Con tu propio backend** también: está en [docs/BACKEND.md](docs/BACKEND.md#entrar-con-microsoft-google-u-otro-proveedor), con el mismo servidor de ejemplo.

## 🚀 Configuración

> 📘 **Guía completa paso a paso, con requisitos, publicación y solución de problemas: [INSTALACION.md](INSTALACION.md).** Lo que sigue es el resumen, con Supabase (el backend de fábrica).

<details>
<summary><b>Resumen en 5 pasos</b></summary>

### 1. Crear el proyecto en Supabase
Creá un proyecto en <https://supabase.com>. En **Authentication → Sign In / Providers → Email**, desactivá **"Allow new users to sign up"**: los usuarios sólo los crea el admin.

### 2. Base de datos
Abrí **SQL Editor**, pegá el contenido de `supabase/migrations/20261226000000_aunara.sql` y ejecutalo. Es un solo archivo con todo: tablas, permisos (RLS), triggers, funciones, catálogo de desbloqueables, escritorios, cartelera, visitas y Realtime.

- Se puede volver a correr sin perder datos, y actualiza una base que tenga una versión anterior.
- El borrado diario del chat general usa **pg_cron**. Si al ejecutarlo avisa que no está disponible, habilitalo en *Database → Extensions* y volvé a correr el archivo (igual el chat general sólo muestra los mensajes del día).
- Los cambios a la base se agregan en ese mismo archivo, siempre de forma que se pueda volver a ejecutar: para actualizar, se corre de nuevo.

### 3. Edge Functions `admin-users` y `visit`
Con la CLI (desde esta carpeta):
```bash
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase functions deploy admin-users
```
O desde el panel: **Edge Functions → Deploy a new function → Via Editor**, nombrala `admin-users` y pegá `supabase/functions/admin-users/index.ts`.

Para las **visitas** hace falta otra función, `visit`. La llama gente sin sesión, así que va con la verificación de JWT apagada (lo que da acceso es el token del link):
```bash
npx supabase functions deploy visit --no-verify-jwt
```
Desde el panel: creala como `visit`, pegá `supabase/functions/visit/index.ts` y desactivá **Verify JWT** en sus opciones. Si no vas a usar visitas, no la publiques.

> Las variables `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` ya las inyecta Supabase. No hay que configurar nada.

### 4. Primer administrador
1. **Authentication → Users → Add user → Create new user** (email + contraseña, marcá *Auto Confirm User*).
2. En el SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'tu-email@ejemplo.com';
   ```

### 5. Frontend
```bash
cp .env.example .env      # completar URL y anon key (Project Settings → API)
npm install
npm run dev
```
Abrí <http://localhost:5173> y entrá con el admin. Desde **Empleados** podés crear el resto.

### 6. Microsoft y Google (optativo)
*Entrar con Microsoft*, *Entrar con Google* y los avisos en Teams se configuran aparte, cuando ya anda todo lo demás: ver [Con Microsoft](#-con-microsoft) y [Con Google](#-con-google).

</details>

<a id="como-funciona"></a>

## ⚙️ Cómo funciona

> Lo que sigue describe el backend de fábrica, **Supabase**: las tablas, los RPC, las políticas (RLS) y los canales que se nombran son los suyos. Con otro backend, la app hace lo mismo a través del contrato, y las reglas que tiene que copiar tu servidor están juntas en [docs/BACKEND.md](docs/BACKEND.md#8-reglas-que-tiene-que-cumplir-el-servidor).

| Qué | Cómo |
|---|---|
| Login | `supabase.auth.signInWithPassword` (email + contraseña) |
| Entrar con Microsoft o Google (optativo) | `supabase.auth.signInWithOAuth` con el proveedor `azure` o `google` (PKCE). Supabase vincula la cuenta con el empleado que tiene ese email. A un desconocido lo frenan el registro cerrado y `handle_new_user()`. Se activan con `VITE_SUPABASE_MICROSOFT=true` y `VITE_SUPABASE_GOOGLE=true`: [Microsoft](INSTALACION.md#entrar-con-la-cuenta-de-microsoft), [Google](INSTALACION.md#entrar-con-la-cuenta-de-google) |
| Crear/eliminar empleados | Edge Function `admin-users`: valida el JWT, verifica `role = 'admin'` y usa la service role key del lado del servidor |
| Contraseña olvidada | El admin le pone una nueva desde *Empleados → 🔑 Contraseña* (acción `set_password` de `admin-users`, con `auth.admin.updateUserById`). Si se pide, cierra sus sesiones con `end_user_sessions()`, que sólo puede llamar la service role |
| Permisos | RLS: todos los autenticados ven los perfiles. Cada uno sólo actualiza su propia fila, y un trigger impide que un empleado cambie su rol, su nombre o su email, y sólo le deja usar ítems desbloqueados. Los admins pueden editar todo |
| Movimiento en vivo | Canal Realtime **privado** `office` (broadcast + presence), autorizado por RLS en `realtime.messages` |
| Posición persistente | Se guarda en `profiles` 700 ms después de dejar de moverse y al ocultar la pestaña |
| Altas/bajas en vivo | `postgres_changes` sobre `profiles` |

Tocá cada grupo para ver el detalle:

<details>
<summary><b>🧭 Moverse por la oficina</b></summary>

**Controles:** WASD o flechas. En pantallas táctiles aparece un D-pad.

**La oficina:** las plantas se pueden atravesar. El mapa es más ancho que la pantalla: ocupa todo el alto y la cámara sigue al personaje horizontalmente (sin barras de scroll).

| Ambiente | Capacidad |
|---|---|
| Espacio de trabajo A y B | 24 puestos cada uno, en islas de escritorios enfrentados |
| Sala de reuniones grande | 22 personas |
| Oficinas 1, 2 y 4 | 2, 3 y 2 personas |
| Sala chica | 3 personas |
| Cafetería | 32 asientos + heladeras, microondas, cafeteras, máquinas expendedoras y dispenser |
| Gerencia, recepción y pasillo | — |

**Sentarse:** caminá hasta un asiento y el personaje se sienta mirando hacia donde corresponde, con una burbuja que ven todos ("Trabajando...", "En reunión...", "Descansando...", "En la cafetería..."). Al moverte te levantás.

**Zoom:** rueda del mouse (o pellizco en el trackpad / celular), teclas <kbd>+</kbd> <kbd>-</kbd> (<kbd>0</kbd> vuelve al normal) o los botones de abajo a la derecha. La cámara siempre sigue al personaje. Alejándote al máximo ves la oficina entera. El zoom elegido se recuerda en el navegador.

**Ir a...:** el desplegable debajo de "Equipo" lleva al personaje a cualquier sector sin caminar (aparece en el lugar libre más cercano, con un destello). Se guarda con el RPC `teleport`, así que no suma pasos ni cuenta como visita a una zona: para eso hay que dar al menos un paso adentro.

**Ocultar los botones:** **▲ Ocultar** / **☰ Mostrar** (o la tecla <kbd>M</kbd>) esconde y muestra los botones de arriba a la izquierda. Se recuerda en el navegador; si están ocultos y hay novedades en la cartelera o falta tu parte del día, el botón muestra el aviso rojo.

**Terraza:** al final del pasillo (a la derecha) hay una escalera: pisala y subís a la terraza; la de la terraza te baja al pasillo. También está en "Ir a...". La terraza tiene parrilla (E → choripán), mesa larga para el asado (16 lugares), 2 mesas con sombrilla, reposeras para tomar sol, rincón de puffs, ping-pong, rincón del mate, dispenser y tachos. En el mapa es un segundo nivel en la misma grilla (filas 27 a 45); la cámara sólo muestra el nivel donde estás.

**Sala de juegos:** tercer nivel, al lado de la terraza en la misma grilla (columnas 37 a 66, filas 27 a 45). Se llega por la escalera al principio del pasillo o con "Ir a...". Tiene 6 arcades que se juegan con <kbd>E</kbd> (*Viborita*, *Ladrillos* y *Naves*), pool, metegol, consola y mesas con juegos; estos últimos son decoración y lugares para sentarse. Las reglas están en `src/game/arcadeGames.js`, la ventana en `src/components/Arcade.jsx` y el dibujo de la sala en `src/game/gameRoom.js`. El récord de cada persona se guarda en su navegador (`localStorage`), no en la base.

</details>

<details>
<summary><b>💼 Trabajar juntos</b></summary>

**Disponibilidad:** Disponible, Ocupado, Ausente o Almorzando (`src/game/availability.js`), desde el primer botón de arriba a la izquierda. Se ve sobre el personaje, en Equipo y en los chats privados. Viaja en la Presence, sin base de datos; se recuerda en `sessionStorage` hasta cerrar la pestaña.

**Modo concentración:** botón *Concentrarme*, arriba a la izquierda (`src/focus.js`, `src/components/Focus.jsx`). Durante el tiempo elegido, el personaje lleva auriculares (sin perder su accesorio), los demás ven "Concentrado hasta las 15:30" y no hay avisos: ni sonidos ni notificaciones del navegador. Las llamadas aparecen en un cartel chico sin timbre y las invitaciones a jugar se rechazan solas. Al terminar suena un toque y se muestra lo que llegó. La hora de fin viaja en la Presence, sin base de datos, y se recuerda en `localStorage`, así que sigue al recargar.

**Presencial / remoto:** cada persona lo indica al entrar, una vez por día (`src/game/workplace.js`); no se usa geolocalización ni IP. Se ve al lado del nombre y en Equipo, con el total de cada uno. Viaja en la Presence (sólo se sabe de quienes están conectados, no queda historial) y se recuerda en `localStorage` hasta el día siguiente.

**Chat:** botón **💬 Chat** abajo a la izquierda; <kbd>T</kbd> lo abre y lo cierra, <kbd>Esc</kbd> lo cierra (también mientras escribís). *General*: lo ve toda la oficina, cada mensaje aparece también como burbuja sobre el personaje, y sólo se muestran los mensajes de hoy (hora de Argentina); un job de pg_cron borra los viejos a las 00:05. *Privados*: entre dos personas (empleados y admins), no se borran, con contador de no leídos; también se abren con 💬 en el panel Equipo. Tabla `chat_messages` con RLS (cada uno ve el general de hoy y sólo sus privados), anti-spam de 8 mensajes cada 10 s y hasta 500 caracteres.

**Reacciones y emojis:** botón 😀 al lado del chat (<kbd>R</kbd> abre y cierra el menú), o teclas <kbd>1</kbd>–<kbd>8</kbd> directo. Las *reacciones* (👍 ❤️ 😂 👏 🎉 😮 😢 🔥) flotan unos segundos sobre el personaje y se mandan por broadcast del canal `office`. El *emoji fijo* (☕ 🎧 📞 🤫 🧉…) queda al lado de la cabeza mientras estás conectado: viaja en la Presence y se recuerda en el navegador. No usa la base de datos; sólo se aceptan los emojis de `src/game/emojis.js`.

**Videollamadas:** tocando el personaje de alguien conectado, o con 📹 en Equipo. Entre dos personas, con WebRTC punto a punto (`src/videocall.js`, `src/components/Call.jsx`); no se graba ni pasa por Supabase, que sólo lleva los avisos por broadcast del canal `office`. Requiere **https** (o `localhost`): los navegadores no dan acceso a la cámara en http. Usa los mismos servidores STUN que compartir pantalla; entre redes distintas muy cerradas hace falta un servidor TURN (se agrega en `ICE_SERVERS`, `src/screenshare.js`).

**Reuniones en las salas** (optativo): un admin pega en **Empleados → Reuniones en las salas** el enlace de Meet, Teams, Zoom u otro servicio de cada sala (`src/components/MeetingSettings.jsx`). Quien entra a la sala ve un botón que lo abre en otra pestaña. No hace falta configurar nada en Google ni en Microsoft. Se guardan en la columna `meetings` de `office_settings`; `src/meetings.js` y `valid_meetings()`, en la base, aceptan sólo enlaces `https`. Los leen todos los empleados y no llegan a las visitas.

**Compartir pantalla:** en Gerencia, Sala de reuniones, Oficinas 1, 2, 4 y Sala chica (`SHARE_ROOMS` en `src/game/map.js`). Usa WebRTC punto a punto (`src/screenshare.js`): la imagen va directo de quien comparte a cada espectador, sin pasar por Supabase; el canal `office` (broadcast) sólo se usa para la señalización y la Presence para saber quién comparte en qué sala. Quien comparte sólo acepta espectadores que estén en su sala y los corta si salen. Una pantalla por sala; si salís de la sala dejás de compartir. Usa los servidores STUN públicos de Google; en redes muy cerradas (algunas corporativas) puede no conectar y haría falta un servidor TURN. Como es una conexión por espectador, conviene para grupos chicos.

**Cerrar la puerta (Ocupado):** en la Oficina 1, 2, 4 y la Sala chica, quien está adentro ve arriba a la derecha el botón **🔒 Cerrar puerta**. Con la puerta cerrada, la puerta se ve cerrada con una luz roja y el cartel "OCUPADO", y nadie más puede entrar (ni caminando ni con "Ir a..."; el servidor también lo impide). Tampoco se puede salir (ni caminando ni con "Ir a...") hasta liberarla. **🔓 Liberar** la abre de nuevo: pueden usarlo quien la cerró, cualquiera que esté adentro o un admin. Si quien la cerró cierra sesión con el botón de la app, se libera sola. Un admin también puede liberar cualquier sala desde afuera: en "Ir a..." las salas ocupadas le muestran el botón **🔓 Liberar**.

**Avisos del navegador:** llamadas, mensajes privados, menciones (`@Nombre` o `@todos` en el chat general) y anuncios nuevos de la cartelera, sólo cuando la ventana no está a la vista (`src/notifications.js`, `src/mentions.js`). Usa la Notification API, así que requiere **https** (o `localhost`) y la pestaña Oficina abierta; para avisar con AUNARA cerrado haría falta Web Push. En el celular, Chrome para Android no las muestra. Las menciones se detectan por el nombre, no se guardan en la base.

**Parte del día:** botón *Parte*, arriba a la izquierda. Cada uno escribe hasta 140 caracteres sobre lo que está haciendo; se ve en ese panel y en la tarjeta de su personaje, también si está desconectado. Uno por persona y por día (hora de Argentina), en la tabla `daily_notes`; cada uno edita sólo el suyo de hoy. Al escribir se borran los propios de más de 30 días.

**Microsoft Teams** (optativo, apagado de fábrica): un admin lo configura en **Empleados → Microsoft Teams** (`src/components/TeamsSettings.jsx`). *Abrir en Teams*, en la tarjeta de cada persona, abre su chat usando su email (`src/teams.js`, columna `teams` de `office_settings`). Los avisos de anuncios y cumpleaños los manda la base con **pg_net** a un flujo de Teams: la dirección queda en `teams_config`, que nadie puede leer desde la página. Cómo conectarlo: [INSTALACION.md](INSTALACION.md#conectarla-con-microsoft-teams).

**Cartelera:** en la recepción (clic, <kbd>E</kbd> o el botón *Cartelera*). Muestra anuncios, cumpleaños de los próximos 30 días e ingresos de los últimos 14 (`src/board.js`, `src/components/Board.jsx`). Los anuncios (tabla `announcements`) sólo los escriben los admins, por RLS; se pueden fijar y hacer vencer. El cumpleaños (tabla `birthdays`) lo carga cada uno si quiere, sin el año. Los ingresos salen de la fecha de alta en `profiles`. Las novedades sin leer se recuerdan en `localStorage`. El día del cumpleaños, el escritorio de esa persona aparece con globos y torta (`src/game/party.js`).

**Escritorio propio:** cada empleado recibe uno libre de los espacios de trabajo al darse de alta (48 lugares; si se llenan, entra sin escritorio). En *Mi escritorio* lo decora con dos objetos y una alfombrilla, y se puede mudar a otro libre; los de Gerencia y las oficinas los asigna un admin. Los objetos están en la tabla `cosmetics` (`desk_item`, `desk_mat`) y se dibujan en `src/game/deskItems.js`. Si se agregan o mueven escritorios en `src/game/map.js`, hay que actualizar la tabla `desks` (id = `x-y`, silla en `seat_x`, `seat_y`). Nadie más se puede sentar en un escritorio con dueño, aunque no esté conectado; lo validan la app y el servidor.

**Notitas en el escritorio:** se deja un papelito en el escritorio de otra persona (desde su tarjeta, tocando su escritorio o con la **E** al lado de su silla) y lo lee al entrar. Tabla `desk_notes`: el texto lo leen sólo quien la deja y quien la recibe; que hay papelitos lo ven todos con el RPC `desk_note_marks()` (sin texto ni remitente), y el evento `notes` del canal `office` avisa que cambió algo. Se escribe sólo con `leave_desk_note` (hasta 200 caracteres, 3 sin leer de la misma persona y 12 por escritorio) y `remove_desk_note`; a los 30 días se tiran solas. Código: `src/deskNotes.js`, `src/components/DeskNotes.jsx` y el dibujo en `src/game/party.js`.

**Visitas:** en *Equipo → Invitar a una visita*, cualquier empleado crea un link (`/#visita=<token>`) que dura entre 1 hora y 7 días y sirve para la recepción y una sala. Lo termina quien lo creó o un admin.
- *Acceso:* la Edge Function `visit` crea un usuario temporal **sin perfil**. Todas las políticas RLS exigen tener perfil (`is_member()`), así que una visita no lee ninguna tabla. **Toda tabla nueva tiene que usar `is_member()` en su política de lectura**, no `using (true)`.
- *En vivo:* no entra al canal `office`. Cada visita tiene su canal privado `visit:<id>` (`src/visits.js`), donde los empleados avisan su posición sólo mientras están en la recepción o en esa sala. Lo que manda una visita se acepta sólo si figura en la tabla `guests`, y nunca en nombre de otra persona.
- *Sala cerrada:* el RPC `guest_enter` no la deja pasar.
- *Límites:* 10 links vigentes por persona y 20 ingresos por link. Los usuarios temporales viejos se borran cuando entra otra visita.
- *Conexión:* videollamada y pantalla compartida son punto a punto. Con gente de afuera es más probable que alguna red lo bloquee; en ese caso hace falta un servidor TURN (`ICE_SERVERS`, `src/screenshare.js`).

**Entrar con Microsoft o Google** (optativo, apagado de fábrica): cada backend dice cómo se entra en su dato `login` (`password`, `providers` y `error`), y `src/components/Login.jsx` muestra un botón por proveedor, que llama a `backend.auth.signInWith`. Con Supabase:
- *Ida y vuelta:* `signInWithOAuth` manda a la pantalla del proveedor y vuelve a la página con un código de un solo uso (PKCE), así la sesión no viaja en la dirección. Si algo falla, `takeLoginError()`, en `src/backend/supabase.js`, lo explica en la pantalla de entrada.
- *Quién entra:* Supabase busca al empleado con ese email y le suma la cuenta de Microsoft o Google; conserva su perfil y su contraseña. A un desconocido lo frenan el registro cerrado y, por las dudas, el trigger `handle_new_user()`, que no crea perfiles para cuentas de un proveedor.
- *Altas sin contraseña:* en *Empleados*, con *Entra con Microsoft* (o *Google*)*, sin contraseña* marcado, se le pone una al azar que nadie ve. Si un día la necesita, el admin le pone otra con 🔑.
- *Sumar otro que tenga Supabase:* agregalo en `ALL_PROVIDERS`, en `src/backend/supabase.js`, y su logo en `LOGOS`, en `Login.jsx`.
- Cómo activarlo: [Microsoft](INSTALACION.md#entrar-con-la-cuenta-de-microsoft), [Google](INSTALACION.md#entrar-con-la-cuenta-de-google).

**Cambiar la contraseña:** cada uno toca su nombre, arriba a la derecha (`src/components/PasswordWindow.jsx`, que llama a `backend.auth.changePassword`). Con Supabase, pide la actual, que se comprueba volviendo a entrar con `signInWithPassword` (así no alcanza con encontrar la sesión abierta), y la nueva dos veces, de al menos 8 caracteres. La cambia con `supabase.auth.updateUser`, que también manda la actual por si el proyecto tiene activado *Require current password*. Si se deja marcado, cierra las sesiones de los otros navegadores (`signOut({ scope: 'others' })`). No usa ninguna tabla propia: es Supabase Auth. Si alguien se la olvida, un admin le pone una nueva (ver *Contraseña olvidada*, arriba).

**Oficina activa entre pestañas:** `Office.jsx` queda siempre montada (`App.jsx`); al pasar a otra sección recibe `active={false}`: no se dibuja ni escucha el teclado, pero siguen la conexión, la videollamada, la pantalla compartida y la sala cerrada. Con la pestaña del navegador de fondo, los avisos periódicos salen de un worker (`src/ticker.js`, y `realtime.worker` en `src/backend/supabase.js`), porque Chrome frena los temporizadores comunes a uno por minuto.

</details>

<details>
<summary><b>☕ Cafetería, terraza y juegos</b></summary>

**Cafetería (tecla E, o el botón "E" en el celular):** parate frente a un aparato y apretá E.

| Aparato | Qué hace |
|---|---|
| Heladera | Saca comida al azar (sándwich, ensalada, yogur, manzana, tupper o pizza) |
| Microondas | Calienta el tupper o la pizza (fríos no se pueden comer) |
| Cafetera | Prepara un café (cuenta para los desbloqueos) |
| Máquina expendedora | Papas fritas o chocolate |
| Dispenser de agua | Vaso de agua |
| Radio (mesada de la cafetería) | Cambia la estación para todos los que están en la cafetería |
| Parrilla (terraza) | Un choripán recién hecho |
| Rincón del mate (cafetería y cada espacio de trabajo) | Prepara un mate. Con E lo tomás; cuando queda vacío, lo volvés a cebar en la pava. Después de 8 cebadas se lava. |
| Tacho de basura (cafetería, espacios de trabajo, pasillo y recepción) | Tira lo que tengas en la mano (la yerba lavada, comida que no querés, etc.) |

Lo que tenés en la mano se ve en el personaje (con vapor si está caliente). Para comerlo o tomarlo, sentate (se come solo) o apretá E. Moverte interrumpe. Todo esto viaja en vivo por Realtime Presence y no se guarda en la base de datos.

Sentarse no usa la base de datos: cada cliente lo deduce de la posición (`seatAt` en `src/game/map.js`).

**Radio de la cafetería:** cinco estaciones originales tocadas nota por nota con Web Audio (`src/radio.js`; la bossa está en `src/cafeMusic.js`), sin radios de internet ni derechos que pagar. La estación va en la Presence del canal `office` (`radio: { s, v, by }`): gana la versión más alta y cada uno la vuelve a anunciar, así no se pierde si se va quien la puso. No usa la base. Se cambia con la **E** en la radio (sobre la mesada) o con el botón 📻, que aparece en la cafetería.

**Juegos de a dos:** pool (bola 8), metegol y 4 en línea contra otra persona conectada. Las reglas y el dibujo están en `src/game/duelGames.js` y la invitación y la conexión en `src/duel.js`: todo va por el canal `office` (evento `duel`), sin tocar la base. El metegol, que es en tiempo real, arma además una conexión directa (WebRTC) y, si no se puede, sigue por el canal. Los resultados no se guardan.

**Foto grupal:** en *Equipo → Foto grupal* se avisa a todos por el canal `office` (evento `photo`); cada uno cuenta 3, 2, 1 y arma la foto con los empleados conectados en ese momento, ordenados por nombre, y las mascotas (`src/game/photo.js`). Es un PNG que se descarga desde el navegador: no se guarda en ningún lado. Las visitas no salen.

</details>

<details>
<summary><b>🌦️ Ambiente, clima y sonidos</b></summary>

**Día y noche:** `src/daylight.js` calcula la altura real del sol en Buenos Aires (`LAT` y `LON`) y `src/game/lighting.js` pinta la luz encima de la oficina: amanecer y atardecer anaranjados y, de noche, luces que se prenden en los ambientes donde hay alguien. Las cosas que alumbran solas (faroles, guirnalda, arcades, pantallas) están en `SOURCES`. Para ver otra hora sin esperar, agregar `?hora=22:30` a la dirección.

**Clima real:** cada uno elige su ciudad con el botón de abajo a la derecha (de fábrica, Buenos Aires; se recuerda en `localStorage`). Si ahí llueve o nieva, se ve en la terraza y en las ventanas de la oficina, y la lluvia se escucha (afuera, y más apagada adentro). `src/weather.js` consulta cada 15 minutos a [Open-Meteo](https://open-meteo.com/), sin clave: recibe las coordenadas de la ciudad redondeadas, no la ubicación de la persona. **Es gratis sólo para uso no comercial**; para una empresa, ver sus planes o cambiar de servicio en ese archivo. El dibujo está en `src/game/rain.js`. Con tormenta cae un rayo cada 18 a 50 segundos (4 de cada 10 veces, otro más entre 1 y 1,6 segundos después), seguido del trueno (`thunder`, en `src/ambients.js`); el destello es de dos pulsos suaves y no aparece si el sistema pide menos movimiento. Las visitas no lo ven. Para probar, agregar `?clima=lluvia` (o `llovizna`, `tormenta`, `nieve`, `sol`) a la dirección.

**Ambientes:** un admin elige en **Empleados → Ambiente** cómo se decora toda la oficina: Neutral, Verano, Otoño, Invierno, Primavera, Navidad, Mundial o Aniversario (columna `theme` de `office_settings`). Lo ven todos al instante, también las visitas. Cada ambiente está en `THEMES`, en `src/game/seasons.js`: guirnaldas de las paredes, piso de la terraza, plantas, objetos, luces y lo que cae del cielo. Nada bloquea el paso. Para agregar uno, sumalo ahí y al `check` de la columna en la base.

**Mascotas:** Michi (gato) y Toby (perro) pasean, duermen en los sillones y se dejan acariciar (`E` o clic, estando cerca). Su rutina sale de la hora (`src/game/pet.js`), así que todos los ven en el mismo lugar sin guardar nada en la base; las caricias se avisan por el canal `office` (evento `pet`). Nombres y lugares están en `PETS`. Un admin las activa o desactiva en **Empleados → Mascotas** (tabla `office_settings`, `src/settings.js`).

**Sonidos:** la terraza (pajaritos de día, grillos de noche, brisa y hojas; con lluvia, la lluvia), la cafetería (la radio, tazas y cucharitas) y la sala de juegos (arcades, pool y metegol) tienen su ambiente. Se generan con Web Audio en `src/ambients.js`, sin archivos; `src/sounds.js` maneja los fundidos y el volumen. El botón de abajo a la derecha (`src/components/SoundButton.jsx`) los apaga, los prende y cambia el volumen; se recuerda en cada navegador. Se callan durante una videollamada. Las acciones del jugador (pasos según el piso, escalera, sillas, puertas y aparatos) y los avisos (privados, menciones, notitas, visitas y fin de la concentración) están en `src/effects.js`: el motor avisa con `onSound` y los pide `src/components/office/useAmbience.js`. Desde el botón se elige qué escuchar: ambiente, acciones o avisos. Para sumar otro lugar, agregar el `id` de su sector en `AMBIENTS`.

**Gráficos:** pisos (alfombra, madera, baldosas, pasillo y deck), biblioteca, sillón, mesas chicas, impresora, dispenser, tachos, archivero, tazas, reloj y pizarra salen de `public/assets/modern-office/` (`objects/` y `tiles/`; se cargan en `src/game/assets.js`). Lo que ese set no trae (paredes, puertas, ventanales) se dibuja a mano en `src/game/tiles.js`; los escritorios, las computadoras, las sillas, el mostrador y los muebles bajos, en `src/game/furniture.js`; la cafetería, la terraza, las mesas grandes y los objetos sueltos, en `src/game/props.js`; las plantas (15 especies), en `src/game/plants.js`: la especie de cada una es el `kind` en `src/game/map.js`. Si una imagen no carga se usa el dibujo a mano para ese objeto.

</details>

## 🧑‍🎨 Personaje y desbloqueables

En **Mi personaje** cada empleado elige si su personaje es hombre o mujer (cambia los rasgos: cejas y hombros anchos, o pestañas, labios, cuello y cintura) y el color de remera, pelo y piel, y además peinado, tipo de remera y accesorio entre los que tenga desbloqueados.

| Ítem | Cómo se desbloquea |
|---|---|
| Peinado Corto, Largo · Remera Lisa, Rayada · Vestido · Anteojos | Disponibles desde el inicio |
| Peinado Puntas | Caminar 100 pasos |
| Remera Buzo | Caminar 200 pasos |
| Lentes de sol | Caminar 300 pasos |
| Peinado Cresta | Caminar 500 pasos |
| Corona | Caminar 1000 pasos |
| Peinado Colita · Remera Traje | Visitar la sala de reuniones |
| Remera Delantal | Visitar la cafetería |
| Auriculares | Tomar 1 café |
| Peinado Afro | Tomar 3 cafés |
| Remera Hawaiana | Tomar 5 cafés |
| Gorro de fiesta | Tomar 10 cafés |
| Gorra | Entrar 2 días distintos |
| Peinado Pelado | Entrar 3 días distintos |
| Remera Corazón | Entrar 5 días distintos |

*Tomar un café* = usar una cafetera de la cafetería (cuenta como máximo uno por minuto).

**Antitrampa:** las estadísticas (`player_stats`) sólo las escribe la base de datos, a partir de los movimientos que guarda cada usuario. Los pasos tienen un tope según el tiempo transcurrido, así que no sirve mandar saltos falsos. Al guardar el personaje, un trigger rechaza cualquier ítem que no esté desbloqueado. Los admins tienen todo disponible.

Para agregar o cambiar ítems: los requisitos están en la tabla `cosmetics` (se pueden editar desde el panel de Supabase) y el dibujo de cada uno en `src/game/sprites.js` (ropa) o `src/game/deskItems.js` (objetos y alfombrillas), con el mismo `id`.

<img src="docs/capturas/franja.png" alt="" width="100%">

## 🚧 Limitaciones

- **Videollamadas de a dos**, directas entre las dos computadoras. Entre redes muy cerradas pueden no conectar, y hace falta un servidor TURN.
- **Avisos sólo con la pestaña abierta.** Con AUNARA cerrada no llegan (haría falta Web Push).
- **Una sola zona horaria** para todo el equipo: viene en hora de Argentina.
- **Sólo en español.**
- **48 escritorios** en los espacios de trabajo. Si hay más personas, entran igual, pero sin escritorio propio.
- **Clima:** Open-Meteo es gratis sólo para uso no comercial. Una empresa tiene que ver sus planes o cambiar de servicio.
- **La demo** vive en cada navegador: sirve para probarla, no para trabajar. Dos computadoras no se ven entre sí.

Detalle y soluciones en [INSTALACION.md](INSTALACION.md#limitaciones-conocidas).

## 🌎 Adaptarla a otro país

AUNARA viene pensada para un equipo en Argentina. Para usarla en otro lugar:

| Qué | Dónde |
|---|---|
| Zona horaria (cuándo se limpia el chat general y cuándo cambia el día del parte) | `America/Argentina/Buenos_Aires` en `supabase/migrations/20261226000000_aunara.sql`, `src/dailyNotes.js`, `src/components/Chat.jsx` y `src/backend/demo.js` (la demo) |
| Ciudad para el día y la noche | `LAT` y `LON` en `src/daylight.js` |
| Ciudad del clima por defecto | `HOME` en `src/weather.js` (cada persona puede elegir la suya) |
| Nombre y logo | `index.html`, `src/components/Logo.jsx`, `public/logo.svg` y los íconos de `public/` |

Más en [INSTALACION.md](INSTALACION.md#adaptarla-a-tu-organización).

<img src="docs/capturas/franja.png" alt="" width="100%">

<a id="para-desarrollar"></a>

## 🛠️ Para desarrollar

```bash
npm run dev       # servidor local con recarga automática (http://localhost:5173)
npm run build     # versión para publicar, en dist/
npm run preview   # sirve dist/ para probarla
VITE_BACKEND=demo npm run dev   # sin Supabase: todo en el navegador
npm test          # pruebas de la página, en un navegador de verdad
npm run test:base # pruebas de los permisos de la base
```

**Pruebas automáticas:** GitHub las corre en cada *pull request* y antes de publicar la demo. Si algo falla, queda publicada la versión anterior.
- *Página* (`npm test`): compila, se entra a la demo, se abren todas las secciones, dos personas se ven y chatean en vivo, y no hay errores en la consola. La primera vez, corré `npx playwright install chromium`.
- *Base* (`npm run test:base`): el SQL se puede volver a correr, y cada uno (sin sesión, visita, empleado y admin) ve y cambia sólo lo que le corresponde. Necesita un Postgres vacío y descartable: los comandos, con Docker, están en `tests/base/probar.sh`. **No la apuntes a tu Supabase.**

Para probar sin esperar, se pueden agregar a la dirección:

| Parámetro | Qué hace |
|---|---|
| `?hora=22:30` | Muestra la luz de esa hora (día, atardecer o noche) |
| `?clima=lluvia` | Fuerza el clima: `lluvia`, `llovizna`, `tormenta`, `nieve` o `sol` |

Se pueden combinar: `?hora=22:30&clima=tormenta`. Sólo cambian lo que ves vos.

**Reglas del proyecto:**
- **Backend:** los componentes usan sólo `backend` (`src/backend/index.js`), nunca Supabase directo. Una operación nueva se agrega al contrato (`src/backend/contract.js`), a los dos adaptadores (`supabase.js` y `demo.js`) y a [docs/BACKEND.md](docs/BACKEND.md).
- **Base de datos:** todo está en un solo archivo, `supabase/migrations/20261226000000_aunara.sql`, que se tiene que poder volver a correr sin perder datos (`create … if not exists`, `create or replace`, `drop policy if exists`). Los cambios se agregan ahí, no en migraciones nuevas.
- **Permisos:** toda tabla nueva usa `is_member()` en su política de lectura (ver *Visitas*).
- **Cambios:** cada cambio que se note se anota en [CHANGELOG.md](CHANGELOG.md), en *Sin publicar*.

- **Gráficos:** pixel art dibujado con código, a 16 px por casillero.
- **Textos:** en español rioplatense, cortos y sin tecnicismos.

<details>
<summary><b>🗂️ Estructura de archivos</b></summary>

```
AGENTS.md                 guía para agentes de IA que trabajan en el código
CHANGELOG.md              qué cambió en cada versión
INSTALACION.md            guía de instalación paso a paso
LICENSE                   licencia MIT
SECURITY.md               cómo avisar de un problema de seguridad
.github/workflows/demo.yml  publica la demo en GitHub Pages
docs/BACKEND.md           cómo usar otro backend, base de datos o login
tests/pagina/             pruebas de la página, con Playwright
tests/base/               pruebas de los permisos de la base
docs/ejemplos/            servidor de ejemplo para entrar con Microsoft o Google en un backend propio
docs/capturas/            imágenes de este README
index.html
public/                   logo, íconos y sprites de public/assets/modern-office/
src/
  main.jsx                arranque: la oficina o, con un link de visita, la recepción
  App.jsx                 sesión, perfil y navegación
  backend/
    index.js              elige el backend según VITE_BACKEND
    contract.js           el contrato: qué tiene que ofrecer cualquier backend
    supabase.js           adaptador de Supabase (el de fábrica; las visitas tienen su propia sesión)
    demo.js               adaptador sin servidor, para probar AUNARA
  teams.js                enlace al chat de Microsoft Teams
  board.js                cartelera: anuncios, cumpleaños e ingresos
  cosmetics.js            requisitos de los desbloqueables y su progreso
  dailyNotes.js           parte del día
  desks.js                escritorios propios y su decoración
  deskNotes.js            notitas pegadas en los escritorios
  visits.js               visitas con link temporal
  mentions.js             menciones con @ en el chat
  notifications.js        avisos del navegador
  videocall.js            videollamadas de a dos (WebRTC)
  screenshare.js          compartir pantalla en las salas (WebRTC)
  duel.js                 partidas de a dos: invitación y conexión
  focus.js                modo concentración
  meetings.js             enlace de reunión de cada sala
  settings.js             ajustes de la oficina que cambian los admins
  daylight.js             altura del sol: día, atardecer y noche
  weather.js              clima real de la ciudad elegida
  sounds.js               sonidos: volumen y fundidos
  ambients.js             ambiente de cada lugar (Web Audio)
  effects.js              pasos, puertas, aparatos y avisos
  synth.js                piezas para armar los sonidos
  cafeMusic.js            la bossa de la radio, y las notas de piano, vibráfono y bajo
  radio.js                estaciones de la radio de la cafetería
  ticker.js               temporizador que no se frena con la pestaña de fondo
  styles.css
  components/
    Login.jsx             pantalla de entrada: contraseña, Microsoft, Google u otro proveedor
    Office.jsx            la oficina: su estado y cómo se arma la pantalla
    office/
      connect.js          la conexión en vivo: movimiento, presencia, visitas, pantalla, llamadas y partidas
      loaders.js          lo que se lee de la base al entrar y cuando algo cambia
      position.js         guardar dónde está mi personaje
      presence.js         leer lo que anuncian los demás
      unlocks.js          avisar los desbloqueos nuevos
      keys.js             nombres de lo que se recuerda en el navegador
      useAmbience.js      sonidos, clima y radio
      useFocus.js         modo concentración
      useAlerts.js        avisos del navegador
      useBoardNews.js     novedades de la cartelera y cumpleaños de hoy
      useDeskNotes.js     notitas del escritorio
      usePhoto.js         foto grupal
      useShortcuts.js     atajos del teclado
      AvailabilityMenu.jsx, TeamMenu.jsx, GoToMenu.jsx   menús de arriba a la izquierda
      RoomBar.jsx         panel de la sala: puerta, reunión y compartir pantalla
      PlayerCard.jsx      tarjeta de la persona o la visita que tocaste
      Notices.jsx         carteles cortos: llamadas, notitas, invitaciones...
      EmojiMenu.jsx       reacciones y emoji fijo
      Dpad.jsx            flechas para el celular
    Guest.jsx             lo que ve una visita: la recepción y una sala
    AdminPanel.jsx        empleados (alta, baja y personaje), ambiente, mascotas, reuniones y Teams
    ThemeSettings.jsx     elegir el ambiente de la oficina
    PetSettings.jsx       prender o apagar las mascotas
    MeetingSettings.jsx   enlace de Meet, Teams o Zoom de cada sala
    TeamsSettings.jsx     Microsoft Teams: botón y avisos en un canal
    Wardrobe.jsx          "Mi personaje": colores, estilos y desbloqueables
    CharacterPreview.jsx
    Swatches.jsx          selector de colores
    DeskEditor.jsx        "Mi escritorio": decorarlo y mudarse
    Chat.jsx              chat general y privados
    Call.jsx              videollamada: aviso y ventana
    ScreenView.jsx        video de una pantalla compartida
    Board.jsx             ventana de la cartelera
    DailyNotes.jsx        panel del parte del día
    Visits.jsx            invitar visitas y ver los links vigentes
    Focus.jsx             botón "Concentrarme"
    Duel.jsx              ventana de los juegos de a dos
    Arcade.jsx            ventana de los arcades
    DeskNotes.jsx         escribir y leer las notitas del escritorio
    RadioButton.jsx       elegir la estación de la radio
    Photo.jsx             cuenta regresiva y ventana de la foto grupal
    PasswordWindow.jsx    cambiar la contraseña
    SetPasswordWindow.jsx el admin le pone una contraseña nueva a un empleado
    SoundButton.jsx       sonido: prender, apagar, volumen y qué escuchar
    WeatherButton.jsx     clima: ciudad y prender o apagar
    Clock.jsx             hora de arriba a la derecha
    Logo.jsx
    Help.jsx              pestaña "Ayuda"
  game/
    engine.js             el motor: ciclo de vida, teclado y movimiento
    engine/
      camera.js           cámara, zoom y qué hay en cada punto de la pantalla
      players.js          quiénes están y cómo, puertas cerradas e "Ir a..."
      interaction.js      la tecla E: aparatos, comida y bebida
      desks.js            escritorios con dueño y sus notitas
      pets.js             tocar y acariciar a las mascotas
      scene.js            clima, ambiente, radio y zona de las visitas
      render.js           el dibujo de cada cuadro
      drawings.js         burbujas, cartelitos y otros dibujos sueltos
      common.js           lo que comparten los anteriores
    map.js                ambientes, paredes, muebles, asientos y colisiones
    tiles.js              dibujo pixel art del mapa
    assets.js             carga los sprites de public/assets/modern-office/
    furniture.js          escritorios, computadoras, sillas, mostrador y muebles bajos
    props.js              cafetería, terraza, mesas grandes, radio y objetos sueltos
    plants.js             plantas: especies y macetas
    deskItems.js          objetos y alfombrillas para decorar el escritorio
    sprites.js            personajes por capas (cuerpo, remera, pelo, accesorio)
    items.js              comida/bebida, aparatos de la cafetería y su dibujo
    emojis.js             reacciones y emoji fijo
    availability.js       disponibilidad
    workplace.js          presencial o remoto
    pet.js, petSprites.js  las mascotas: su rutina y sus dibujos
    lighting.js           luz de la noche: ambientes, faroles y pantallas
    rain.js               lluvia, nieve y rayos
    seasons.js            los ambientes: Navidad, verano, Mundial...
    party.js              globos y torta de los cumpleaños, notitas pegadas y la música de la radio
    photo.js              la foto grupal
    gameRoom.js           dibujo de la sala de juegos
    duelGames.js          pool, metegol y 4 en línea: reglas y dibujo
    arcadeGames.js        reglas y dibujo de los juegos de los arcades
supabase/
  migrations/20261226000000_aunara.sql   base de datos completa
  functions/admin-users/index.ts          alta y baja de empleados, y contraseña nueva
  functions/visit/index.ts                entrada de las visitas
```

</details>

### 🏷️ Publicar una versión

Sigue [Versionado Semántico](https://semver.org/lang/es/); qué significa cada número está en [CHANGELOG.md](CHANGELOG.md).

1. En `CHANGELOG.md`, pasá lo de *Sin publicar* a un título nuevo con el número y la fecha (`## 1.1.0 · 2027-01-20`). Si cambió la base o las funciones, decilo; si es MAYOR, agregá **⚠️ Antes de actualizar** con los pasos a mano.
2. Guardá ese cambio: `git commit -am "doc: cambios de la 1.1.0"`.
3. Subí el número: `npm version minor` (o `patch`, o `major`). Cambia `package.json`, hace el commit y crea la etiqueta `v1.1.0`.
4. Subilo con la etiqueta: `git push --follow-tags`.
5. Opcional: en GitHub, *Releases → Draft a new release*, elegí la etiqueta y pegá lo del CHANGELOG.

La versión se ve abajo de todo en la pantalla de entrada.

## 🤝 Colaborar

¡Toda ayuda suma! Errores, ideas, dibujos, traducciones o código.

- **Encontraste un error o tenés una idea:** abrí un [issue](https://github.com/tinchoz8426/aunara/issues). Para un error, contá qué hiciste, qué esperabas y qué pasó, con el navegador que usás y, si podés, una captura.
- **Querés cambiar algo:**
  1. Hacé un *fork*, creá una rama y probá tu cambio con `VITE_BACKEND=demo npm run dev`.
  2. Antes de mandarlo, corré `npm run build` y `npm test`. GitHub los repite solo en tu *pull request*.
  3. Abrí un *pull request* contando qué cambia y por qué. Si es algo grande, conviene abrir primero un issue para charlarlo.
- **Reglas:** seguí las de [Para desarrollar](#para-desarrollar) (si usás un agente de IA, las lee de [AGENTS.md](AGENTS.md)). Lo más importante:
  - las pantallas usan sólo `backend`;
  - los cambios a la base van en el único archivo SQL, que se tiene que poder volver a correr;
  - los textos van en castellano, cortos y sin tecnicismos;
  - si tu cambio se nota, anotalo en [CHANGELOG.md](CHANGELOG.md), en *Sin publicar*.
- **Problemas de seguridad:** no los publiques en un issue. Avisá en privado desde **[este formulario](https://github.com/tinchoz8426/aunara/security/advisories/new)** (pestaña *Security → Report a vulnerability*). Qué contar y qué pasa después: [SECURITY.md](SECURITY.md).

Al colaborar, aceptás que tu aporte se publique con la misma licencia MIT.

## 📄 Licencia

[MIT](LICENSE) © 2026 Enzo Martín Zotti. Podés usarlo, copiarlo, modificarlo y distribuirlo, también con fines comerciales, siempre que mantengas el aviso de copyright y la licencia.

**De terceros:**
- La tipografía [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), de CodeMan38, se carga desde Google Fonts con licencia SIL Open Font License.
- Los datos del clima son de [Open-Meteo](https://open-meteo.com/), con licencia CC BY 4.0 (el crédito aparece en el botón del clima).

<img src="docs/capturas/franja.png" alt="" width="100%">

<p align="center">
  <img src="public/logo.svg" alt="" width="40"><br>
  <sub><b>AUNARA</b> · Un mismo espacio, estés donde estés.</sub>
</p>
