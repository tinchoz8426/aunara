# Seguridad

Gracias por ayudar a que AUNARA sea más segura.

## Cómo avisar de un problema

**No lo publiques en un issue ni en un pull request**: quedaría a la vista de todos antes de que esté arreglado.

Avisá en privado desde el formulario de GitHub:

👉 **[Reportar un problema de seguridad](https://github.com/tinchoz8426/aunara/security/advisories/new)**

(También está en la pestaña *Security* del repositorio, botón *Report a vulnerability*.)

Contá, si podés:

- **Qué pasa:** qué se puede hacer que no debería poder hacerse.
- **Cómo reproducirlo:** los pasos, y con qué backend (Supabase, demo u otro).
- **Qué se podría hacer con eso:** por ejemplo, leer mensajes privados de otro, entrar sin permiso o volverse admin.

## Qué pasa después

- Te respondo en **unos días** para confirmar que lo recibí.
- Te cuento si se confirma el problema y cómo se va a arreglar.
- Cuando el arreglo esté publicado, se da a conocer el problema. Si querés, figurás en el aviso con tu nombre.

AUNARA es un proyecto abierto mantenido a pulmón: los tiempos son de buena fe, sin garantías.

## Qué versión recibe arreglos

Sólo la última versión publicada (ver [CHANGELOG.md](CHANGELOG.md)). Los arreglos de seguridad salen como una versión nueva y se avisan ahí. Si tenés AUNARA instalada, actualizala siguiendo [INSTALACION.md](INSTALACION.md#actualizar-a-una-versión-nueva).

## Qué entra y qué no

**Entra**: cualquier forma de saltearse los permisos de AUNARA. Por ejemplo:

- que alguien lea o cambie datos que no le corresponden, como mensajes privados, notitas o el perfil de otro;
- que un empleado haga cosas de admin;
- que una visita salga de la recepción y de su sala;
- que alguien entre sin usuario o se haga pasar por otro.

Esto incluye la base (`supabase/migrations/`), las Edge Functions (`supabase/functions/`) y la app.

**No entra**:

- **El backend `demo`.** No es seguro a propósito: guarda todo en el navegador de quien lo usa y no protege nada. Está para probar AUNARA, no para usarla en serio (ver [docs/BACKEND.md](docs/BACKEND.md)).
- **Errores de configuración de cada instalación.** Por ejemplo, dejar abierto el registro de usuarios en Supabase o publicar la clave `service_role`. Lo que hay que hacer está en [INSTALACION.md](INSTALACION.md#seguridad-lo-que-nunca-hay-que-hacer).
- **Problemas de servicios de terceros** (Supabase, GitHub, Open-Meteo, Google Fonts): avisales a ellos.
