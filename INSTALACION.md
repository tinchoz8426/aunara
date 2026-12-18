# Cómo instalar AUNARA

Esta guía explica, paso a paso, qué hace falta para tener tu propia oficina AUNARA funcionando y cómo ponerla en internet para tu equipo. No hace falta saber programar: alcanza con seguir los pasos en orden y copiar y pegar.

> **Idea general.** AUNARA tiene dos partes:
> 1. **La página** (lo que se ve en el navegador). Son archivos que se suben a un hosting.
> 2. **El servidor**, que es [Supabase](https://supabase.com): guarda los usuarios, los mensajes y los escritorios, y conecta en vivo a todos los que están en la oficina.
>
> Cada empresa u organización que use AUNARA tiene **su propio** proyecto de Supabase y su propia página. Los datos no se comparten con nadie más.
>
> **¿No querés usar Supabase?** Esta guía usa Supabase porque es lo que viene armado, pero AUNARA puede usar tu propio servidor, tu base de datos y tu sistema de login: está explicado en [docs/BACKEND.md](docs/BACKEND.md). Y si sólo querés verla funcionando, sin crear ninguna cuenta, hacé el paso 1 y después:
>
> ```bash
> npm install
> VITE_BACKEND=demo npm run dev
> ```
>
> Abrí la dirección que aparece y elegí con quién entrar (Ana es la admin). Los datos quedan sólo en tu navegador.

---

## Índice

1. [Qué vas a necesitar](#1-qué-vas-a-necesitar)
2. [Cuánto cuesta](#2-cuánto-cuesta)
3. [Paso 1: Descargar el código](#paso-1-descargar-el-código)
4. [Paso 2: Crear el proyecto en Supabase](#paso-2-crear-el-proyecto-en-supabase)
5. [Paso 3: Crear la base de datos](#paso-3-crear-la-base-de-datos)
6. [Paso 4: Publicar las funciones del servidor](#paso-4-publicar-las-funciones-del-servidor)
7. [Paso 5: Crear el primer administrador](#paso-5-crear-el-primer-administrador)
8. [Paso 6: Conectar la página con Supabase](#paso-6-conectar-la-página-con-supabase)
9. [Paso 7: Probarla en tu computadora](#paso-7-probarla-en-tu-computadora)
10. [Paso 8: Publicarla en internet](#paso-8-publicarla-en-internet)
11. [Paso 9: Sumar a tu equipo](#paso-9-sumar-a-tu-equipo)
12. [Actualizar a una versión nueva](#actualizar-a-una-versión-nueva)
13. [Entrar con la cuenta de Microsoft](#entrar-con-la-cuenta-de-microsoft)
14. [Entrar con la cuenta de Google](#entrar-con-la-cuenta-de-google)
15. [Conectarla con Microsoft Teams](#conectarla-con-microsoft-teams)
16. [Reuniones de Meet, Teams o Zoom en las salas](#reuniones-de-meet-teams-o-zoom-en-las-salas)
17. [Adaptarla a tu organización](#adaptarla-a-tu-organización)
18. [Servicios externos y privacidad](#servicios-externos-y-privacidad)
19. [Qué necesita cada persona que la usa](#qué-necesita-cada-persona-que-la-usa)
20. [Limitaciones conocidas](#limitaciones-conocidas)
21. [Problemas comunes](#problemas-comunes)
22. [Seguridad: lo que nunca hay que hacer](#seguridad-lo-que-nunca-hay-que-hacer)

---

## 1. Qué vas a necesitar

| Qué | Para qué | Dónde se consigue |
|---|---|---|
| **Una cuenta de Supabase** | Es el servidor: usuarios, base de datos y conexión en vivo | <https://supabase.com> (se puede entrar con GitHub o con un email) |
| **Node.js, versión 20.19 o más nueva** (recomendado: la versión LTS) | Para preparar la página antes de subirla | <https://nodejs.org> |
| **Un hosting para páginas estáticas** | Para que la página esté en internet | Por ejemplo Vercel, Netlify, Cloudflare Pages o cualquier otro que sirva archivos y tenga **https** |
| **Un editor de texto** | Para completar un archivo de configuración | Cualquiera: Bloc de notas, VS Code, etc. |
| Permiso para administrar **Microsoft 365** *(opcional)* | Sólo si querés que tu equipo [entre con su cuenta de Microsoft](#entrar-con-la-cuenta-de-microsoft) | Pedíselo a quien lo administra en tu empresa |
| Una cuenta de **Google** *(opcional)* | Sólo si querés que tu equipo [entre con su cuenta de Google](#entrar-con-la-cuenta-de-google) | La del trabajo, si usan Google Workspace |
| Git *(opcional)* | Para descargar el código y actualizarlo fácil | <https://git-scm.com> |

Para comprobar que Node.js quedó instalado, abrí una terminal (en Windows: *Símbolo del sistema* o *PowerShell*) y escribí:

```bash
node --version
```

Tiene que mostrar `v20.19.0` o un número mayor, por ejemplo `v22.12.0`.

---

## 2. Cuánto cuesta

AUNARA es gratis y de código abierto. Los servicios que usa tienen planes gratuitos:

- **Supabase:** el plan gratuito alcanza para probar y, en general, para un equipo chico. Los límites (cantidad de conexiones simultáneas, mensajes, espacio) cambian según el plan: revisalos en <https://supabase.com/pricing> según el tamaño de tu equipo. En el plan gratuito, si nadie usa el proyecto durante varios días, Supabase lo puede **pausar**; se reactiva desde su panel.
- **Hosting de la página:** los servicios nombrados arriba tienen planes gratuitos que alcanzan de sobra, porque la página son archivos estáticos.
- **Clima real** (opcional): usa [Open-Meteo](https://open-meteo.com/), que es **gratis sólo para uso no comercial**. Si tu organización es una empresa, mirá sus planes pagos o desactivá el clima (ver [Servicios externos](#servicios-externos-y-privacidad)).
- **Videollamadas entre redes muy cerradas** (opcional): pueden necesitar un servidor TURN, que suele ser pago (ver [Limitaciones](#limitaciones-conocidas)).
- **Entrar con Microsoft** (opcional): sin costo extra si tu empresa ya tiene Microsoft 365 (ver [¿Es pago?](#entrar-con-la-cuenta-de-microsoft)).
- **Entrar con Google** (opcional): no hace falta un plan pago.

---

## Paso 1: Descargar el código

**Con Git:**

```bash
git clone https://github.com/tinchoz8426/aunara.git
cd aunara
```

**Sin Git:** en la página del repositorio, tocá **Code → Download ZIP**, descomprimilo y abrí una terminal dentro de esa carpeta.

> Si hiciste tu propia copia del proyecto (un *fork*), usá la dirección de tu repositorio.

AUNARA se distribuye con la [licencia MIT](LICENSE): podés usarla, modificarla y distribuirla, también en una empresa, manteniendo el aviso de copyright.

---

## Paso 2: Crear el proyecto en Supabase

1. Entrá a <https://supabase.com/dashboard> y tocá **New project**.
2. Elegí un nombre (por ejemplo `aunara`), una **contraseña de base de datos** (guardala en un lugar seguro) y la **región** más cercana a tu equipo.
3. Esperá a que termine de crearse.
4. **Cerrá el registro libre.** En AUNARA los usuarios los crea un administrador, nadie se puede registrar solo. Andá a **Authentication → Sign In / Providers → Email** y desactivá **Allow new users to sign up**. Guardá los cambios.

> ⚠️ El paso 4 es importante: si queda activado, cualquiera que encuentre tu página podría crearse una cuenta.

---

## Paso 3: Crear la base de datos

Toda la base está en un solo archivo: `supabase/migrations/20261226000000_aunara.sql`.

1. En Supabase, abrí **SQL Editor** y tocá **New query**.
2. Abrí ese archivo con tu editor de texto, copiá **todo** el contenido y pegalo en el SQL Editor.
3. Tocá **Run**.
4. Tiene que terminar sin errores (`Success`). Puede mostrar algún aviso (*notice*): eso no es un error.

**Comprobá que salió bien:** en **Table Editor** tienen que aparecer tablas como `profiles`, `desks`, `chat_messages` y `announcements`.

**Sobre el borrado diario del chat:** el chat general se limpia solo cada noche con una extensión llamada **pg_cron**. Si al correr el archivo aparece un aviso de que `pg_cron` no está disponible:

1. Andá a **Database → Extensions**, buscá `pg_cron` y activala.
2. Volvé a correr el archivo completo.

Si no la activás, la app funciona igual: el chat general sólo muestra los mensajes del día, pero los viejos quedan guardados.

> El archivo se puede correr **todas las veces que quieras** sin perder datos. Es la misma forma de actualizar la base cuando salga una versión nueva.

---

## Paso 4: Publicar las funciones del servidor

AUNARA usa dos funciones que corren en Supabase (*Edge Functions*). Están en la carpeta `supabase/functions/`.

| Función | ¿Es obligatoria? | Para qué |
|---|---|---|
| `admin-users` | **Sí** | Que el administrador pueda crear y eliminar empleados, y ponerles una contraseña nueva |
| `visit` | No, sólo si vas a usar **visitas** | Que gente de afuera entre con un link temporal a la recepción y a una sala |

### Opción A: desde el panel de Supabase (sin instalar nada)

**`admin-users`:**
1. Andá a **Edge Functions → Deploy a new function → Via Editor**.
2. Nombrala exactamente `admin-users`.
3. Borrá el código de ejemplo, pegá el contenido de `supabase/functions/admin-users/index.ts` y tocá **Deploy**.

**`visit`** (opcional):
1. Repetí los mismos pasos con el nombre `visit` y el archivo `supabase/functions/visit/index.ts`.
2. En las opciones de la función, **desactivá Verify JWT**. Las visitas no tienen cuenta: lo que les da acceso es el código secreto del link.

### Opción B: con la terminal

```bash
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase functions deploy admin-users
npx supabase functions deploy visit --no-verify-jwt   # sólo si vas a usar visitas
```

`TU_PROJECT_REF` es el código de tu proyecto: aparece en la dirección del panel (`supabase.com/dashboard/project/ESTE-CODIGO`).

> No hace falta configurar claves en las funciones: Supabase les da solas `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.

---

## Paso 5: Crear el primer administrador

1. En Supabase, andá a **Authentication → Users → Add user → Create new user**.
2. Poné tu email y una contraseña, y marcá **Auto Confirm User**.
3. Abrí el **SQL Editor** y corré esto, cambiando el email por el tuyo:

   ```sql
   update public.profiles set role = 'admin' where email = 'tu-email@ejemplo.com';
   ```

4. Tiene que decir que se actualizó **1 fila** (`1 row`). Si dice `0`, revisá que el email esté escrito igual que en el paso 2.

A los demás no hace falta crearlos así: lo vas a hacer desde la app, en el paso 9.

---

## Paso 6: Conectar la página con Supabase

La página necesita saber cuál es tu proyecto de Supabase. Eso va en un archivo llamado `.env`.

1. En la carpeta del proyecto, hacé una copia de `.env.example` y llamala `.env`.

   ```bash
   cp .env.example .env        # en Windows: copy .env.example .env
   ```

2. En Supabase, andá a **Project Settings → API** (en algunas versiones del panel se llama **API Keys**) y copiá dos datos:
   - **Project URL**, por ejemplo `https://abcdefgh.supabase.co`
   - La clave **anon public** (o **publishable**)
3. Abrí `.env` con tu editor y completalo:

   ```ini
   VITE_BACKEND=supabase
   VITE_SUPABASE_URL=https://abcdefgh.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-anon-o-publishable
   ```

> 🔒 **Nunca pongas la clave `service_role` (o `secret`) en este archivo.** Esa clave salta todos los permisos y la página la mostraría a cualquiera. La clave `anon`/`publishable` sí es pública: los permisos los controla la base de datos.

> En `.env.example` también están `VITE_SUPABASE_MICROSOFT` y `VITE_SUPABASE_GOOGLE`. Dejalas en `false` por ahora: se activan después, en [Entrar con la cuenta de Microsoft](#entrar-con-la-cuenta-de-microsoft) y [Entrar con la cuenta de Google](#entrar-con-la-cuenta-de-google).

---

## Paso 7: Probarla en tu computadora

En la terminal, dentro de la carpeta del proyecto:

```bash
npm install      # la primera vez: descarga lo necesario
npm run dev      # arranca la página
```

Abrí <http://localhost:5173> y entrá con el email y la contraseña del administrador.

Si ves tu personaje en la oficina, **está todo funcionando**. Para frenar la página, volvé a la terminal y apretá `Ctrl + C`.

---

## Paso 8: Publicarla en internet

### 8.1 Preparar los archivos

```bash
npm run build
```

Esto crea la carpeta `dist/`. Esa carpeta **es** la página: lo que se sube al hosting.

> Los datos de `.env` quedan **dentro** de los archivos al hacer `npm run build`. Si cambiás el `.env`, hay que volver a correr `npm run build` y subir de nuevo.

### 8.2 Subirla

**Con Vercel, Netlify o Cloudflare Pages conectados al repositorio** (recomendado: se actualiza sola cada vez que cambia el código):

| Opción | Valor |
|---|---|
| Comando de build (*Build command*) | `npm run build` |
| Carpeta a publicar (*Output directory*) | `dist` |
| Variables de entorno (*Environment variables*) | `VITE_BACKEND`, `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, con los mismos valores del paso 6 (y `VITE_SUPABASE_MICROSOFT` o `VITE_SUPABASE_GOOGLE`, si las usás) |

Las variables se cargan en el panel del hosting, no en el repositorio: el archivo `.env` **no se sube**.

**Sin conectar el repositorio:** corré `npm run build` en tu computadora y subí el contenido de `dist/` a cualquier hosting que sirva archivos.

### 8.3 Requisitos de la dirección

- **Tiene que ser `https://`.** Sin https, el navegador no deja usar la cámara, el micrófono, compartir pantalla ni los avisos. Los hostings nombrados lo dan gratis.
- **Publicala en la raíz del dominio**, por ejemplo `https://oficina.tuempresa.com/` o `https://aunara-tuempresa.vercel.app/`. Si la ponés en una subcarpeta (`https://tuempresa.com/oficina/`), hay que agregar `base: '/oficina/'` en `vite.config.js` y revisar las imágenes, que se cargan desde `/assets/...`.
- No hace falta configurar redirecciones: la app usa una sola página, y los links de visita van después del `#`.

---

## Paso 9: Sumar a tu equipo

1. Entrá con el administrador y abrí **Empleados**.
2. Creá a cada persona con su nombre, su email y una contraseña inicial. Podés elegirle el personaje o dejar que lo elija después.
3. Pasale a cada uno la dirección de la página, su email y su contraseña.
4. Pediles que, al entrar, la cambien por una suya: tocando su nombre, arriba a la derecha.

**Si activaste *Entrar con Microsoft* o *Entrar con Google*:** dejá marcado *Entra con…, sin contraseña* y cargá el mismo email que esa persona tiene ahí. No hay contraseña para pasarle ni para cambiar: le alcanza con la dirección de la página.

**Si alguien se olvida la contraseña:** en **Empleados**, tocá **🔑 Contraseña** al lado de su nombre. Te propone una al azar (o escribís otra), y al guardarla te la muestra para que se la pases por un medio privado. Si dejás marcado *Cerrar sus sesiones abiertas*, se sale de AUNARA en todos lados.

Cada empleado recibe automáticamente un escritorio libre (hay 48 en los espacios de trabajo). Los de Gerencia y las oficinas los asigna un administrador.

Para que otra persona también sea **administradora**, corré en el SQL Editor la misma línea del paso 5 con su email.

---

## Actualizar a una versión nueva

Antes, mirá en [CHANGELOG.md](CHANGELOG.md) qué cambió desde tu versión (la tuya se ve abajo de todo en la pantalla de entrada). Si el primer número cambia (por ejemplo, de `1.4.0` a `2.0.0`), esa versión tiene una sección **⚠️ Antes de actualizar** con pasos a mano: seguilos.

> Para quedarte en una versión fija en vez de seguir lo último: con Git, `git checkout v1.0.0`; sin Git, bajá el ZIP de esa versión desde la pestaña *Tags* del repositorio.

1. **Bajá el código nuevo.** Con Git: `git pull`. Sin Git: descargá el ZIP nuevo y copiá tu `.env` a la carpeta nueva.
2. **Base de datos:** volvé a correr `supabase/migrations/20261226000000_aunara.sql` completo en el SQL Editor. No borra nada: agrega lo que falte.
3. **Funciones:** si cambiaron los archivos de `supabase/functions/`, volvé a publicarlas como en el paso 4.
4. **Página:** `npm install` y `npm run build`, y subila. Si el hosting está conectado al repositorio, se hace solo.
5. Pediles a todos que recarguen la página con `Ctrl + Shift + R`.

---

## Entrar con la cuenta de Microsoft

Es optativo y viene apagado. Suma el botón **Entrar con Microsoft** a la pantalla de entrada: cada uno usa su cuenta del trabajo y no necesita otra contraseña.

**Quién puede entrar:** sólo quien un administrador ya dio de alta en **Empleados**, con el **mismo email** que tiene en Microsoft. Tener una cuenta de la empresa no alcanza.

> Esto es para Supabase. Si usás tu propio servidor, mirá [docs/BACKEND.md](docs/BACKEND.md#entrar-con-microsoft-google-u-otro-proveedor).

**1. Actualizá la base.** Volvé a correr el archivo SQL completo (paso 3). Suma un freno para que no entren desconocidos.

**2. Registrá AUNARA en Microsoft.** De acá salen los tres datos que pide Supabase. Lo hace quien administra Microsoft 365 en tu empresa, o alguien con permiso para registrar aplicaciones (rol *Application Developer*).

*Crear el registro:*
1. Entrá a <https://entra.microsoft.com> con tu cuenta **del trabajo**.
2. Andá a **Entra ID → App registrations → New registration**.
3. En **Name** poné `AUNARA`. Es el nombre que va a ver la gente al entrar.
4. En **Supported account types** elegí **Single tenant only**: sólo cuentas de tu organización.
5. Si aparece **Redirect URI**, elegí **Web** y poné `https://TU-PROYECTO.supabase.co/auth/v1/callback` (`TU-PROYECTO` es el código que está en tu `VITE_SUPABASE_URL`). Después tocá **Register**.
6. Si no te la pidió, agregala ahora: **Authentication → Add Redirect URI → Web**, la misma dirección, y **Configure**.

*Copiar los tres datos:*

| Lo que pide Supabase | Dónde está en Microsoft | Cómo se ve |
|---|---|---|
| **Client ID** | En la página **Overview** de AUNARA: *Application (client) ID* | Un código como `1a2b3c4d-1111-2222-3333-444455556666` |
| **Azure Tenant URL** | En la misma página: *Directory (tenant) ID*. Va después de `https://login.microsoftonline.com/` | `https://login.microsoftonline.com/9f8e7d6c-…` |
| **Secret** | En **Certificates & secrets → Client secrets → New client secret**: poné una descripción, elegí cuándo vence y tocá **Add**. Copiá la columna **Value**, no *Secret ID* | Un texto largo con letras y símbolos |

> 🔒 **El secreto se muestra una sola vez:** copialo antes de salir de la página. Si lo perdiste, creá otro. Va sólo en Supabase, nunca en el `.env` ni en un chat.
>
> **Vence:** dura como mucho 24 meses. Anotá la fecha: ese día el botón deja de andar hasta que crees uno nuevo y lo pongas en Supabase.

*Recomendado:* agregá el dato `xms_edov`, con el que Microsoft avisa si el email está comprobado. Cómo se hace: [guía de Supabase](https://supabase.com/docs/guides/auth/social-login/auth-azure#guarding-against-unverified-email-domains).

**¿Es pago?** No hay que pagar nada aparte:
- **Con Microsoft 365 de empresa:** ya está incluido. Viene con [Microsoft Entra ID Free](https://www.microsoft.com/en-us/security/business/microsoft-entra-pricing), que alcanza para esto.
- **Sin Microsoft 365:** hace falta una organización de Microsoft. Se consigue creando una [cuenta gratuita de Azure](https://azure.microsoft.com/free/free-account-faq). Pide teléfono y una tarjeta que no sea prepaga, para verificar quién sos: puede aparecer una retención de 1 dólar, que se devuelve. No cobra salvo que pases a *pago por uso*. Ojo: a los 30 días hay que pasarse para seguir usando los servicios de Azure.
- **En Supabase:** entrar con un proveedor está incluido en el plan gratuito.

> **¿Tu equipo usa cuentas personales** (Outlook.com, Hotmail)? Esta guía es para cuentas del trabajo. Si no tienen Microsoft 365, lo más simple es seguir con email y contraseña.

**3. Activalo en Supabase:**
1. En **Authentication → Sign In / Providers → Azure**, activalo, completá los tres datos de la tabla y tocá **Save**.
2. En **Authentication → URL Configuration**, poné la dirección de tu página en **Site URL** y también en **Redirect URLs**. Para probar en tu computadora, sumá `http://localhost:5173/`.
3. Revisá que **Allow new users to sign up** siga desactivado.

> ⚠️ No dejes vacía la *Azure Tenant URL*: es lo que hace que sólo se acepten cuentas de tu empresa.

**4. Mostrá el botón.** En el `.env` (o en las variables de tu hosting) poné `VITE_SUPABASE_MICROSOFT=true`, volvé a armar la página (`npm run build`) y subila.

**Con tu equipo:**
- **Quienes ya tienen usuario** no tienen que hacer nada: tocan el botón y entran a su misma cuenta, con su personaje y su escritorio. Su contraseña de AUNARA sigue sirviendo.
- **Los nuevos:** en **Empleados** queda marcado *Entra con Microsoft, sin contraseña*. Sólo cargás el nombre y el email.
- **Si alguien se va de la empresa**, eliminalo también en **Empleados**: cerrarle la cuenta de Microsoft no cierra la sesión que ya tiene abierta en AUNARA.

**Para apagarlo:** poné `VITE_SUPABASE_MICROSOFT=false`, volvé a armar la página y subila. Después desactivá **Azure** en Supabase: sin eso, sólo se esconde el botón. Antes, ponele una contraseña con **🔑 Contraseña** a quien entraba sólo con Microsoft.

---

## Entrar con la cuenta de Google

Es optativo y viene apagado. Suma el botón **Entrar con Google** a la pantalla de entrada: cada uno usa su cuenta de Google y no necesita otra contraseña. Se puede tener junto con el de Microsoft.

**Quién puede entrar:** sólo quien un administrador ya dio de alta en **Empleados**, con el **mismo email** que tiene en Google.

> Esto es para Supabase. Si usás tu propio servidor, mirá [docs/BACKEND.md](docs/BACKEND.md#entrar-con-microsoft-google-u-otro-proveedor).

**1. Actualizá la base.** Volvé a correr el archivo SQL completo (paso 3). Suma un freno para que no entren desconocidos.

**2. Registrá AUNARA en Google.** De acá salen los dos datos que pide Supabase.

1. Entrá a <https://console.cloud.google.com/auth/overview>. Si tu equipo usa Google Workspace, hacelo con una cuenta **del trabajo**. Si te pide un proyecto, creá uno y llamalo `AUNARA`.
2. La primera vez te pide configurar la aplicación. En el nombre poné `AUNARA`, y un email de contacto.
3. En **Audience** elegí quiénes pueden usar el botón:

| Opción | Cuándo | Qué más hay que hacer |
|---|---|---|
| **Internal** (recomendada) | Todos tienen cuenta del mismo Google Workspace | Nada: Google frena a quien sea de afuera |
| **External** | Usan Gmail, o cuentas de distintas empresas | En **Audience**, tocá **Publish app** para que deje de estar en modo de prueba |

4. En **Data Access** tienen que estar sólo `openid`, `userinfo.email` y `userinfo.profile`. Si falta alguno, agregalo. No sumes otros: AUNARA no los usa, y Google puede pedirte una revisión.
5. En **Clients → Create client**, elegí **Web application**. En **Authorized redirect URIs** poné `https://TU-PROYECTO.supabase.co/auth/v1/callback` (`TU-PROYECTO` es el código que está en tu `VITE_SUPABASE_URL`). En **Authorized JavaScript origins**, la dirección de tu página sin nada después del dominio, por ejemplo `https://oficina.tuempresa.com`.
6. Al crearlo te muestra el **Client ID** (termina en `.apps.googleusercontent.com`) y el **Client secret**. Copiá los dos.

> 🔒 **El secreto se muestra completo una sola vez.** Si lo perdiste, agregá otro en el mismo cliente. Va sólo en Supabase, nunca en el `.env` ni en un chat.
>
> **Si nadie lo usa durante seis meses**, Google borra el cliente. Avisa por email 30 días antes.

**¿Es pago?** No pide pagar nada para esto: alcanza con una cuenta de Google. En Supabase, entrar con un proveedor está incluido en el plan gratuito.

**3. Activalo en Supabase:**
1. En **Authentication → Sign In / Providers → Google**, activalo, pegá el *Client ID* y el *Client secret*, y tocá **Save**.
2. En **Authentication → URL Configuration**, poné la dirección de tu página en **Site URL** y también en **Redirect URLs**. Para probar en tu computadora, sumá `http://localhost:5173/`.
3. Revisá que **Allow new users to sign up** siga desactivado.

**4. Mostrá el botón.** En el `.env` (o en las variables de tu hosting) poné `VITE_SUPABASE_GOOGLE=true`, volvé a armar la página (`npm run build`) y subila. Los cambios en Google pueden tardar desde 5 minutos hasta unas horas.

**Con tu equipo:**
- **Quienes ya tienen usuario** tocan el botón y entran a su misma cuenta, con su personaje y su escritorio. Su contraseña de AUNARA sigue sirviendo.
- **Los nuevos:** en **Empleados** queda marcado *Entra con Google, sin contraseña*. Sólo cargás el nombre y el email.
- **Si alguien se va**, eliminalo también en **Empleados**: cerrarle la cuenta de Google no cierra la sesión que ya tiene abierta en AUNARA.

> **En la pantalla de Google** puede aparecer la dirección de Supabase en vez de "AUNARA". Es normal y funciona igual. Para que muestre el nombre, Google pide verificar la marca, con una página y un dominio propios: [cómo se hace](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification).

**Para apagarlo:** poné `VITE_SUPABASE_GOOGLE=false`, volvé a armar la página y subila. Después desactivá **Google** en Supabase: sin eso, sólo se esconde el botón. Antes, ponele una contraseña con **🔑 Contraseña** a quien entraba sólo con Google.

---

## Conectarla con Microsoft Teams

Es optativo y viene apagado. Se configura desde la app, con un administrador, en **Empleados → Microsoft Teams**. No hace falta activar *Entrar con Microsoft*: son cosas separadas.

> **¿Venís de una versión anterior?** Primero volvé a correr el SQL completo (paso 3).

**Botón "Abrir en Teams":** marcá *Mostrar "Abrir en Teams"*. Aparece al tocar a una persona y abre su chat en Teams. El email de cada uno en AUNARA tiene que ser el mismo que usa en Teams.

**Avisos en un canal** (anuncios nuevos de la cartelera y cumpleaños, a las 9 de la mañana):

1. En Teams, tocá **···** al lado del canal y elegí **Flujos de trabajo** (*Workflows*).
2. Elegí la plantilla que publica en un canal cuando llega un *webhook* y seguí los pasos. Al terminar te da una dirección que empieza con `https://`.
3. Pegala en AUNARA, en **Dirección del flujo**, y tocá **Conectar**.
4. Tocá **Mandar una prueba** y fijate que el mensaje aparezca en el canal.

- **La dirección es secreta:** quien la tiene puede escribir en el canal. AUNARA la guarda en la base y no la vuelve a mostrar.
- Los avisos usan la extensión **pg_net** de Supabase, y los cumpleaños también **pg_cron**. Si falta alguna, activala en **Database → Extensions** y volvé a correr el SQL (paso 3).
- Si tu empresa no deja crear flujos, pedíselo a quien administra Microsoft 365.
- El flujo es de la persona que lo creó: si se va de la empresa, puede dejar de andar. Conviene sumarle otro dueño.

**Para apagarlo:** desmarcá el botón o los avisos que no quieras. **Desconectar** borra la dirección del canal; después borrá también el flujo en Teams.

---

## Reuniones de Meet, Teams o Zoom en las salas

Es optativo. Cada sala puede tener su enlace de reunión fijo, y quien entra a la sala ve un botón para sumarse. Sirve para reuniones de varios: las videollamadas de AUNARA son de a dos.

> **¿Venís de una versión anterior?** Primero volvé a correr el SQL completo (paso 3).

1. Creá una reunión para cada sala y copiá su enlace. En Meet: **Nueva reunión → Crear una reunión para más tarde**.
2. Con un administrador, andá a **Empleados → Reuniones en las salas**, pegá cada enlace y tocá **Guardar enlaces**.

- Se puede en la Sala de reuniones, Gerencia, las Oficinas 1, 2 y 4 y la Sala chica.
- Los ve todo el equipo, pero no las visitas.
- **Quién puede entrar lo decide Meet, Teams o Zoom**, no AUNARA. Cerrar la puerta de la sala no cierra la reunión: si el tema es reservado, usá otro enlace.
- **Para quitarlo:** vaciá el campo y guardá.

---

## Adaptarla a tu organización

AUNARA viene pensada para un equipo en Argentina. Esto es lo que conviene revisar:

| Qué | Dónde se cambia |
|---|---|
| **Zona horaria** (el chat general se limpia a la medianoche y el "parte del día" cambia de día; viene en hora de Argentina) | `America/Argentina/Buenos_Aires` en `supabase/migrations/20261226000000_aunara.sql`, `src/dailyNotes.js`, `src/components/Chat.jsx` y `src/backend/demo.js` (la demo). La base se actualiza volviendo a correr el archivo |
| **Ciudad para el día y la noche** (la luz sigue al sol real) | `LAT` y `LON` en `src/daylight.js` |
| **Ciudad del clima por defecto** (cada persona puede elegir la suya) | `HOME` en `src/weather.js` |
| **Nombre y logo** | `index.html` (título), `src/components/Logo.jsx`, `public/logo.svg` y los íconos de `public/` |
| **Ambiente de la oficina** (Navidad, Mundial, estaciones, aniversario) y **mascotas** | Desde la app, con un administrador: panel **Empleados**, secciones *Ambiente* y *Mascotas* |
| **El mapa** (ambientes, muebles, escritorios) | `src/game/map.js`. Si agregás o movés escritorios, actualizá también la tabla `desks` (el `id` es `x-y`) |
| **Idioma** | Por ahora la app está sólo en español |

En el [README](README.md) está la explicación técnica de cada parte.

---

## Servicios externos y privacidad

Además de tu propio proyecto de Supabase, la página se conecta con:

| Servicio | Para qué | Qué recibe | Cómo evitarlo |
|---|---|---|---|
| **Google Fonts** | La letra pixelada *Press Start 2P* | La dirección de internet de quien abre la página | Descargá la fuente (licencia libre OFL), ponela en `public/` y cambiá el `<link>` de `index.html` |
| **Servidores STUN de Google** | Que las videollamadas y la pantalla compartida encuentren el camino entre dos computadoras. **El video no pasa por ahí** | La dirección de internet, al empezar una llamada | Cambiá `ICE_SERVERS` en `src/screenshare.js` por servidores propios |
| **Microsoft, para entrar** (sólo si lo activás) | El botón *Entrar con Microsoft* | Que esa persona entró a AUNARA. AUNARA recibe su nombre y su email | No activarlo: viene apagado |
| **Google, para entrar** (sólo si lo activás) | El botón *Entrar con Google* | Que esa persona entró a AUNARA. AUNARA recibe su nombre, su email y su foto, que no usa | No activarlo: viene apagado |
| **Microsoft Teams** (sólo si lo conectás) | Los avisos en un canal y el botón *Abrir en Teams* | Los anuncios y los nombres de quienes cumplen años. Al tocar el botón, el email de esa persona | No conectarlo: viene apagado |
| **Meet, Teams o Zoom, en una sala** (sólo si cargás un enlace) | El botón para entrar a la reunión | Nada hasta que alguien lo toca. Ahí se abre ese servicio en otra pestaña | No cargar enlaces |
| **Open-Meteo** | El clima real de la ciudad que elige cada uno | Las coordenadas **aproximadas** de esa ciudad (no la ubicación de la persona) y la dirección de internet. **Gratis sólo para uso no comercial** | Cada persona lo apaga en el botón del clima. Para quitarlo del todo o cambiar de servicio: `src/weather.js` |

**No hay** publicidad, estadísticas de uso ni rastreo de ningún tipo.

**Qué se guarda en tu Supabase:** perfiles (nombre, email, apariencia del personaje, última posición), mensajes del chat, escritorios, partes del día, notitas, anuncios, cumpleaños (sin el año) y visitas. Las videollamadas y la pantalla compartida **no se graban ni se guardan**: van directo de una computadora a la otra.

**Qué queda sólo en el navegador de cada uno:** el volumen, el zoom, la ciudad del clima, los récords de los arcades y otras preferencias.

---

## Qué necesita cada persona que la usa

- Un navegador actualizado: **Chrome, Edge, Firefox o Safari**. En el celular funciona, con controles táctiles.
- Para **videollamadas**: cámara y micrófono, y darle permiso al navegador la primera vez.
- Para **compartir pantalla**: una computadora (los celulares no lo permiten).
- Para los **avisos** (mensajes, llamadas): aceptar el permiso de notificaciones y tener la pestaña abierta, aunque sea de fondo. Chrome para Android no muestra estos avisos.
- Los **sonidos** arrancan después del primer clic o tecla: los navegadores no dejan sonar nada antes.

---

## Limitaciones conocidas

- **Videollamadas de a dos.** Son directas entre dos computadoras. Entre redes muy cerradas (algunas empresas, algunos datos móviles) pueden no conectar. La solución es un **servidor TURN**: hay servicios pagos, o se puede instalar uno propio, por ejemplo *coturn*. Se agrega en `ICE_SERVERS`, en `src/screenshare.js`.
- **Avisos con la app cerrada.** Los avisos funcionan con la pestaña abierta. Para recibirlos con la página cerrada haría falta *Web Push*, que todavía no está.
- **Una sola zona horaria** para todo el equipo (ver [Adaptarla](#adaptarla-a-tu-organización)).
- **Sólo en español.**
- **48 escritorios** en los espacios de trabajo. Si hay más personas, entran igual, pero sin escritorio propio. Para más, hay que agrandar el mapa.

---

## Problemas comunes

| Qué pasa | Por qué | Qué hacer |
|---|---|---|
| La página dice **"Falta configurar el backend"** | No encuentra el `.env`, o está incompleto (o `VITE_BACKEND` tiene un nombre que no existe) | Revisá el paso 6. Después reiniciá `npm run dev`, o volvé a correr `npm run build` y subila |
| No puedo entrar: **"Invalid login credentials"** | Email o contraseña incorrectos, o el usuario no está confirmado | En **Authentication → Users**, revisá que exista y que esté confirmado |
| **"Esa cuenta de Microsoft no está dada de alta"** | El email de Microsoft no es igual al que figura en **Empleados**, o Microsoft no lo da por comprobado | Compará los dos emails. Si son iguales, revisá `xms_edov` en [Entrar con la cuenta de Microsoft](#entrar-con-la-cuenta-de-microsoft) |
| Al tocar **Entrar con Microsoft** aparece *"Unsupported provider"* | Azure está apagado en Supabase, no se guardó, o es otro proyecto | Activalo y tocá **Save**. Compará el código del proyecto con el de `VITE_SUPABASE_URL`. Paso 3 de [Entrar con la cuenta de Microsoft](#entrar-con-la-cuenta-de-microsoft) |
| Al volver de Microsoft o Google **abre otra página** | Falta la dirección en *Redirect URLs* | Agregala en **Authentication → URL Configuration** |
| **"No se completó la entrada con Microsoft"** y antes andaba | Suele ser que venció el secreto | Creá uno nuevo en Microsoft y ponelo en Supabase |
| **"Esa cuenta de Google no está dada de alta"** | El email de Google no es igual al que figura en **Empleados** | Compará los dos emails: tienen que ser iguales |
| Google muestra **"redirect_uri_mismatch"** | La dirección cargada en Google no es exactamente la de tu proyecto | Compará letra por letra la del paso 2 de [Entrar con la cuenta de Google](#entrar-con-la-cuenta-de-google). Si la acabás de cambiar, esperá unos minutos |
| Al tocar **Entrar con Google** aparece *"Unsupported provider"* | Google está apagado en Supabase, no se guardó, o es otro proyecto | Activalo y tocá **Save**. Paso 3 de [Entrar con la cuenta de Google](#entrar-con-la-cuenta-de-google) |
| Entro, pero **no veo el panel Empleados** | Tu usuario no es administrador | Corré el SQL del paso 5 y volvé a entrar |
| **No puedo crear empleados** | Falta publicar la función `admin-users`, o tiene otro nombre | Paso 4. El nombre tiene que ser exactamente `admin-users` |
| **"Acción desconocida" al cambiarle la contraseña a alguien** | La función `admin-users` publicada es de una versión anterior | Volvé a publicarla (paso 4) y a correr el archivo de la base (paso 3) |
| En la consola del navegador (`F12`) aparece **"¿falta la migración?"** | La base no está creada o es de una versión anterior | Volvé a correr el archivo SQL completo (paso 3) |
| **No veo moverse a los demás** o el estado dice *error* | La base no tiene los permisos del canal en vivo | Volvé a correr el archivo SQL. Revisá también que el proyecto no esté pausado |
| Las **visitas** no pueden entrar con el link | Falta la función `visit`, o tiene **Verify JWT** activado | Paso 4, función `visit` |
| **No anda la cámara** o compartir pantalla | La página no está en `https://`, o falta el permiso | Usá `https://` (o `localhost` para probar) y aceptá el permiso del navegador |
| La videollamada **no conecta** entre algunas personas | Alguna de las redes bloquea las conexiones directas | Hace falta un servidor TURN (ver [Limitaciones](#limitaciones-conocidas)) |
| **Los avisos no llegan a Teams** | El flujo se apagó o se borró, o falta `pg_net` (o `pg_cron`, para los cumpleaños) | En **Empleados → Microsoft Teams** tocá *Mandar una prueba*. Si falla, creá el flujo de nuevo y conectalo |
| El **chat general viejo** no se borra | `pg_cron` no está activado | Activalo y volvé a correr el SQL (paso 3) |
| **Supabase pausó el proyecto** | En el plan gratuito pasa tras varios días sin uso | Entrá al panel de Supabase, abrí el proyecto y reanudalo (botón **Restore**) |
| Hice cambios y **no se ven** | El navegador guardó la versión anterior | Recargá con `Ctrl + Shift + R` |

---

## Seguridad: lo que nunca hay que hacer

- **No subas el archivo `.env`** a GitHub ni a ningún lado. Ya está en `.gitignore`, así que Git lo ignora.
- **No uses la clave `service_role` (o `secret`) en la página.** Sólo la usan las funciones del servidor, y Supabase se la da sola.
- **No vuelvas a activar el registro libre** (*Allow new users to sign up*): un desconocido podría crearse una cuenta y quedar como empleado. Si está abierto, el panel **Empleados** muestra un aviso rojo.
- **No le pongas a la base permisos abiertos.** Si agregás una tabla, su permiso de lectura tiene que usar `is_member()` y no `using (true)`. Si no, la podrían leer las visitas, que tienen sesión pero no son del equipo. Está explicado en el [README](README.md), en la sección *Visitas*.
- Si alguna vez se filtró una clave, cambiala en **Project Settings → API** de Supabase.

---

¿Encontraste un error en esta guía o algo no funcionó? Abrí un *issue* en el repositorio contando qué paso estabas haciendo y qué mensaje apareció.
