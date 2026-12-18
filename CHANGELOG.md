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

- **Microsoft Teams** (optativo, apagado de fábrica): botón *Abrir en Teams* en la tarjeta de cada persona y avisos en un canal, con los anuncios nuevos y los cumpleaños. Hay que volver a correr el SQL. Cómo activarlo: [INSTALACION.md](INSTALACION.md#conectarla-con-microsoft-teams). El contrato del backend suma la sección y el ajuste `teams`.
- `AGENTS.md`: guía para agentes de IA que trabajan en el código.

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
