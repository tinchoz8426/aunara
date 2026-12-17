// Edge Function: gestión de empleados (sólo administradores).
// Usa la service role key, que vive únicamente en el servidor de Supabase.
//
//   POST { action: "create", email, password, display_name, role?, gender?, color?, hair_color?, skin_tone? }
//   POST { action: "delete", user_id }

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
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  // ---- Autenticación: ¿quién llama? ----
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "No autenticado" }, 401);

  const { data: userData, error: userErr } = await admin.auth.getUser(token);
  const caller = userData?.user;
  if (userErr || !caller) return json({ error: "Sesión inválida" }, 401);

  // ---- Autorización: ¿es admin? ----
  const { data: callerProfile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", caller.id)
    .single();
  if (callerProfile?.role !== "admin") {
    return json({ error: "Sólo los administradores pueden hacer esto" }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  // ---------- Crear empleado ----------
  if (body.action === "create") {
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const display_name = String(body.display_name ?? "").trim();
    const role = body.role === "admin" ? "admin" : "employee";
    const gender = body.gender === "female" ? "female" : "male";
    const hair_style = gender === "female" ? "long" : "short";
    const color = String(body.color ?? "#3498db");
    const hair_color = String(body.hair_color ?? "#2b1d0e");
    const skin_tone = String(body.skin_tone ?? "#f1c27d");

    if (!EMAIL.test(email)) return json({ error: "Email inválido" }, 400);
    if (password.length < 6) return json({ error: "La contraseña debe tener al menos 6 caracteres" }, 400);
    if (display_name.length < 1 || display_name.length > 32) {
      return json({ error: "El nombre debe tener entre 1 y 32 caracteres" }, 400);
    }
    if (![color, hair_color, skin_tone].every((c) => HEX.test(c))) {
      return json({ error: "Color inválido" }, 400);
    }

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name },
    });
    if (createErr || !created.user) {
      return json({ error: createErr?.message ?? "No se pudo crear el usuario" }, 400);
    }

    // El trigger ya creó el perfil; completamos apariencia y rol.
    const { data: profile, error: profileErr } = await admin
      .from("profiles")
      .update({ display_name, role, color, hair_color, skin_tone, gender, hair_style })
      .eq("id", created.user.id)
      .select()
      .single();

    if (profileErr) {
      await admin.auth.admin.deleteUser(created.user.id); // rollback
      return json({ error: `No se pudo crear el perfil: ${profileErr.message}` }, 500);
    }
    return json({ profile }, 201);
  }

  // ---------- Eliminar empleado ----------
  if (body.action === "delete") {
    const userId = String(body.user_id ?? "");
    if (!userId) return json({ error: "Falta user_id" }, 400);
    if (userId === caller.id) return json({ error: "No podés eliminar tu propio usuario" }, 400);

    const { error: delErr } = await admin.auth.admin.deleteUser(userId);
    if (delErr) return json({ error: delErr.message }, 400);
    return json({ ok: true });
  }

  return json({ error: "Acción desconocida" }, 400);
});
