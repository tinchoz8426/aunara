// Edge Function: entrada de las visitas con un link temporal. La llama gente SIN sesión, así que
// hay que publicarla con --no-verify-jwt. Lo único que da acceso es el token del link.
//
//   POST { action: "info", token }                        → { visit: { name, room, host, expires_at } }
//   POST { action: "enter", token, name, color, gender }  → { email, password } de un usuario temporal
//
// Ese usuario no tiene perfil: por RLS no puede leer nada de la oficina (ver la sección "Visitas" de la migración).

import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

const HEX = /^#[0-9a-fA-F]{6}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const INVALID = "El link venció o ya no es válido. Pedile uno nuevo a quien te invitó.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }
  const token = String(body?.token ?? "");
  if (!TOKEN.test(token)) return json({ error: INVALID }, 404);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { data: visit, error: infoErr } = await admin.rpc("visit_info", { p_token: token });
  if (infoErr) return json({ error: "No se pudo leer la invitación" }, 500);
  if (!visit) return json({ error: INVALID }, 404);

  if (body.action === "info") return json({ visit });

  if (body.action === "enter") {
    const name = String(body.name ?? "").replace(/\s+/g, " ").trim();
    const color = String(body.color ?? "#3a86ff");
    const gender = body.gender === "female" ? "female" : "male";
    if (name.length < 1 || name.length > 32) return json({ error: "Escribí tu nombre (hasta 32 caracteres)" }, 400);
    if (!HEX.test(color)) return json({ error: "Color inválido" }, 400);

    // Usuarios de visitas que ya terminaron
    const { data: stale } = await admin.rpc("stale_guests");
    for (const id of (stale ?? []) as string[]) await admin.auth.admin.deleteUser(id);

    const email = `visita-${crypto.randomUUID()}@visita.invalid`;
    const password = `${crypto.randomUUID()}${crypto.randomUUID()}`.slice(0, 64);
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { guest: true }, // con esto la base no le crea un perfil de empleado
    });
    if (createErr || !created.user) return json({ error: "No se pudo crear el acceso" }, 500);

    const { error: admitErr } = await admin.rpc("admit_guest", {
      p_token: token, p_user: created.user.id, p_name: name, p_color: color, p_gender: gender,
    });
    if (admitErr) {
      await admin.auth.admin.deleteUser(created.user.id); // rollback
      return json({ error: admitErr.message }, 400);
    }
    return json({ email, password }, 201);
  }

  return json({ error: "Acción desconocida" }, 400);
});
