# AGENTS.md

Guía para agentes de IA (y personas) que trabajan en el código de AUNARA. Para qué es el proyecto y cómo se usa: [README.md](README.md).

## Qué es

Oficina virtual en pixel art para equipos a distancia: Vite + React 19, Canvas 2D, Web Audio y WebRTC. Los datos viven en un backend que se elige al compilar: Supabase de fábrica, `demo` (todo en el navegador) o uno propio. No hay archivos de audio: los sonidos salen del código. Los dibujos también, salvo los pisos y algunos muebles, que son PNG de `public/assets/modern-office/` (se cargan en `src/game/assets.js`).

## Comandos

```bash
npm ci                          # instalar
VITE_BACKEND=demo npm run dev   # correrla sin servidor ni cuentas (http://localhost:5173)
npm run dev                     # con Supabase (necesita .env, ver .env.example)
npm test                        # pruebas de la página, en un navegador
npm run build                   # compilar en dist/: tiene que pasar antes de cada commit
```

Para verificar un cambio:
1. `npm run build` sin errores.
2. `npm test`: abre la página en un navegador, entra a la demo y comprueba que no haya errores en la consola. La primera vez, `npx playwright install chromium` (o `PRUEBAS_NAVEGADOR=chrome npm test` para usar el Chrome instalado).
3. Si tocaste el SQL, `npm run test:base`, con un Postgres descartable: cómo levantarlo está en `tests/base/probar.sh`. **Nunca lo apuntes a un proyecto de Supabase.**
4. Probarlo en la demo (`VITE_BACKEND=demo npm run dev`), entrando con un clic como Ana (admin) u otra persona. Para algo en vivo (presencia, chat, movimiento), abrir dos pestañas con personas distintas.
5. Mirar la consola del navegador: cero errores.

GitHub corre las pruebas en cada pull request y antes de publicar la demo (`.github/workflows/pruebas.yml`). No hay linter.

- Una tabla, función o permiso nuevo lleva su prueba en `tests/base/permisos.sql`: que pueda quien corresponde y que **no** pueda el resto.
- Una pantalla nueva se suma a `tests/pagina/pagina.spec.js`.

Para probar sin esperar: `?hora=22:30` fuerza la luz de esa hora y `?clima=lluvia|llovizna|tormenta|nieve|sol` fuerza el clima.

## Dónde está cada cosa

- `src/backend/`: el único lugar que habla con un servidor.
  - `index.js` elige el adaptador según `VITE_BACKEND`.
  - `contract.js` es el contrato.
  - `supabase.js` y `demo.js` son los adaptadores.
- `src/components/`: pantallas y ventanas (React).
  - `Office.jsx`: el estado de la oficina y cómo se arma la pantalla.
  - `office/`: el resto de la oficina, un archivo por tema. `connect.js` es la conexión en vivo; los `use*.js`, la lógica de cada función (sonido, concentración, foto, avisos…); los `.jsx`, los menús y carteles.
- `src/game/`: motor y dibujo en Canvas.
  - `engine.js`: ciclo de vida, teclado y movimiento de `OfficeGame`.
  - `engine/`: el resto de los métodos de `OfficeGame`, un archivo por tema (cámara, jugadores, escritorios, dibujo…). Cada uno exporta un grupo de métodos que `engine.js` suma a la clase: `this` es el juego, y los nombres no se pueden repetir entre archivos.
  - `map.js`: ambientes, muebles, asientos y escritorios.
  - El resto dibuja muebles, plantas, personajes, mascotas y juegos.
- `src/*.js`: lógica de cada función (chat, cartelera, visitas, sonidos, clima…).
- `supabase/migrations/20261226000000_aunara.sql`: toda la base (tablas, permisos, funciones y límites).
- `supabase/functions/`: Edge Functions `admin-users` y `visit`.
- `docs/BACKEND.md`: el contrato completo y las reglas que tiene que cumplir cualquier backend.

El árbol completo, archivo por archivo, está en el README, en *Estructura de archivos*.

## Reglas

**Backend**
- Las pantallas usan sólo `backend` de `src/backend/index.js`, nunca Supabase directo.
- Toda operación es `async` y devuelve `{ data, error }`.
- Una operación nueva se agrega en cuatro lugares:
  - el contrato (`contract.js`);
  - los dos adaptadores (`supabase.js` y `demo.js`);
  - [docs/BACKEND.md](docs/BACKEND.md).
- Cada build lleva un solo adaptador: respetá el patrón `NAME === '…' &&` de `index.js`. Cada adaptador lee sus propias variables de entorno.

**Base de datos**
- Todo va en el único archivo SQL, que se tiene que poder volver a correr sin perder datos: `create … if not exists`, `create or replace`, `drop policy if exists`. No se crean migraciones nuevas.
- Toda tabla nueva tiene RLS y usa `is_member()` en su política de lectura.
- Los límites (largos de texto, cantidades, tiempos) se validan en el servidor. Si cambiás uno, actualizalo también en `demo.js` y en la sección 8 de `docs/BACKEND.md`.

**Página**
- La demo se publica en una subcarpeta (`/aunara/`). Las rutas a `public/` usan `import.meta.env.BASE_URL`, nunca `/` fijo.
- La zona horaria es la de Argentina (`America/Argentina/Buenos_Aires`) y está en el SQL, `src/dailyNotes.js`, `src/components/Chat.jsx` y `src/backend/demo.js`. Si la cambiás, cambiala en los cuatro.
- Los dibujos nuevos son pixel art hecho con código, no imágenes, con la paleta que ya usa el proyecto.
- Los sonidos se generan con Web Audio. Tienen que ser suaves: sin ruido, siseo ni viento.

**Textos**
- Todo lo que ve la gente va en castellano rioplatense, con voseo ("Elegí", "Entrá"): corto, claro y sin tecnicismos. Lo mismo vale para la documentación.

## Seguridad

- Nunca subas `.env` ni `.env.local`.
- La clave `service_role` de Supabase va sólo en los secretos de las Edge Functions, nunca en el código de la página.
- Toda variable `VITE_` termina dentro de la página y la puede ver cualquiera: no pongas secretos ahí.
- Los permisos se controlan en el servidor (RLS y funciones), no sólo escondiendo botones.
- La demo no es segura a propósito: es para probar.

## Commits, cambios y versiones

- Los mensajes de commit van en castellano, con prefijo `feat:`, `fix:` o `doc:`. Ejemplo: `feat: modo concentración`.
- Todo cambio que se note se anota en [CHANGELOG.md](CHANGELOG.md), en *Sin publicar*. Si necesita volver a correr el SQL o publicar las funciones, decilo ahí.
- Se sigue [Versionado Semántico](https://semver.org/lang/es/). Qué significa cada número para AUNARA está en el CHANGELOG. No subas la versión ni crees etiquetas por tu cuenta: eso lo hace quien mantiene el proyecto (ver *Publicar una versión* en el README).
- Si cambiás cómo se instala o se configura, actualizá [INSTALACION.md](INSTALACION.md). Si cambiás la estructura o cómo funciona algo, actualizá el README.
