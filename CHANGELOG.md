# Cambios

Acá se anotan los cambios de cada versión de AUNARA, de la más nueva a la más vieja.

Las versiones siguen [Versionado Semántico](https://semver.org/lang/es/) (`MAYOR.MENOR.PARCHE`). En AUNARA, cada número significa esto:

| Sube el… | Cuando… | Qué tenés que hacer al actualizar |
|---|---|---|
| **MAYOR** (`2.0.0`) | Algo deja de andar como antes: hay que hacer un paso nuevo a mano, cambia el nombre de una variable del `.env`, cambia el contrato del backend (un adaptador propio puede dejar de andar) o se borran o mueven datos | Leer la sección **⚠️ Antes de actualizar** de esa versión y seguirla |
| **MENOR** (`1.1.0`) | Algo nuevo que no rompe nada | Los [pasos de siempre](INSTALACION.md#actualizar-a-una-versión-nueva). Puede hacer falta volver a correr el SQL o publicar las funciones: se avisa en la versión |
| **PARCHE** (`1.0.1`) | Sólo arreglos | Los pasos de siempre |

Cada versión dice qué partes cambiaron: **página**, **base de datos** (hay que volver a correr el SQL) o **funciones** (hay que volver a publicar las de `supabase/functions/`).

## Sin publicar

Lo que ya está en `main` y va a salir en la próxima versión.

**Microsoft** (todo optativo y apagado de fábrica; cada parte se activa por separado)

- **Entrar con Microsoft:** botón en la pantalla de entrada, sin otra contraseña.
  - Sólo entra quien ya está en *Empleados* con ese email. Quien ya tenía usuario entra a su misma cuenta y su contraseña sigue sirviendo.
  - Al crear un empleado se puede marcar *Entra con Microsoft, sin contraseña*.
  - No tiene costo extra con Microsoft 365 de empresa. La guía explica de dónde sacar cada dato.
  - Con un backend propio sirve para Microsoft o cualquier proveedor con OpenID Connect, también sin contraseñas.
- **Abrir en Teams:** botón en la tarjeta de cada persona, que abre su chat.
- **Avisos en un canal de Teams:** los anuncios nuevos de la cartelera y, a las 9 de la mañana, los cumpleaños.

**Google** (optativo y apagado de fábrica)

- **Entrar con Google:** botón en la pantalla de entrada, igual que el de Microsoft. Sirve con Google Workspace y con cuentas de Gmail, y se pueden mostrar los dos botones a la vez.
  - Sólo entra quien ya está en *Empleados* con ese email.
  - Anda con Supabase o con un backend propio.

**Reuniones en las salas** (optativo)

- Cada sala puede tener su enlace de Meet, Teams, Zoom u otro servicio. Lo carga un admin en *Empleados → Reuniones en las salas*, y quien entra a la sala ve un botón para sumarse. Las visitas no lo ven. [Cómo se usa](INSTALACION.md#reuniones-de-meet-teams-o-zoom-en-las-salas).

**Otros**

- El panel *Empleados* avisa si el registro de Supabase quedó abierto, porque así cualquiera podría crearse una cuenta.
- Arreglo: salir del panel mientras cargaban las miniaturas de *Ambiente* dejaba un error en la consola.
- Pruebas automáticas: GitHub revisa en cada cambio que la página compile, que la demo funcione y que la base respete los permisos. Si algo falla, la demo no se actualiza.
- El código de la oficina (`Office.jsx`) y del motor (`engine.js`) está repartido en archivos más chicos, por tema. Funciona igual que antes.
- `AGENTS.md`: guía para agentes de IA que trabajan en el código.

**Para actualizar**

| Parte | Qué hacer |
|---|---|
| **Base de datos** | Volver a correr el SQL completo, aunque no uses Microsoft ni Google: suma también los enlaces de reunión. Si vas a activar alguno para entrar, hacelo antes |
| **Página** | Volver a publicarla |
| **Funciones** | Nada |
| **Variables** | Dos nuevas y optativas: `VITE_SUPABASE_MICROSOFT` y `VITE_SUPABASE_GOOGLE`. Sin ellas, todo queda como antes |

Para activarlo: [Entrar con la cuenta de Microsoft](INSTALACION.md#entrar-con-la-cuenta-de-microsoft), [Entrar con la cuenta de Google](INSTALACION.md#entrar-con-la-cuenta-de-google) y [Conectarla con Microsoft Teams](INSTALACION.md#conectarla-con-microsoft-teams).

**Si tenés un backend propio**, el contrato suma:
- `login` (cómo se entra) y `auth.signInWith`: [explicación](docs/BACKEND.md#entrar-con-microsoft-google-u-otro-proveedor) y [servidor de ejemplo](docs/ejemplos/entrar-con-un-proveedor.mjs);
- la sección `teams` y los ajustes `teams` y `meetings` en `settings`;
- `admin.warnings`, los avisos de configuración para el admin.

Tu adaptador sigue andando sin esto: la consola avisa qué falta y se entra con email y contraseña, como siempre.

## 1.0.0 · 2026-12-17

Primera versión publicada.

**Para trabajar**
- Videollamadas de a dos y compartir pantalla en las salas.
- Chat general y privado, con menciones.
- Salas que se cierran ("Ocupado"), disponibilidad, modo concentración y presencial o remoto.
- Parte del día, cartelera de anuncios y notitas en el escritorio.

**Para el equipo**
- Escritorio propio para decorar, cumpleaños y foto grupal.
- Visitas con link temporal.
- Personaje con ropa y accesorios que se desbloquean.

**Para que se sienta una oficina**
- Cafetería, radio, terraza con parrilla y sala de juegos con juegos de a dos.
- Un gato y un perro, sonidos de ambiente, día y noche con la hora real, clima real y decoración por fechas.

**Administración**
- Alta de empleados, cambio de contraseña propia y, para administradores, poner la contraseña de otra persona.

**Backend a elección**
- Supabase de fábrica, una demo que anda sin servidor o un adaptador propio (ver [docs/BACKEND.md](docs/BACKEND.md)).
- [Demo pública](https://tinchoz8426.github.io/aunara/) en GitHub Pages.
