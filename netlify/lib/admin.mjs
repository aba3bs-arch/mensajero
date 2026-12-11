import { createClient } from "@supabase/supabase-js";

export function leerEntorno() {
  return {
    url: (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim(),
    anon: (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim(),
    service: (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim(),
  };
}

function cliente(url, key) {
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function clienteAdmin() {
  const { url, service } = leerEntorno();
  if (!url || !service) return null;
  return cliente(url, service);
}

export function clienteAnon() {
  const { url, anon } = leerEntorno();
  if (!url || !anon) return null;
  return cliente(url, anon);
}

export async function exigirEmpleado(authorization) {
  const token = String(authorization || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return { status: 401, error: "Sesión vencida. Vuelve a entrar." };
  const anon = clienteAnon();
  const admin = clienteAdmin();
  if (!anon || !admin) return { status: 503, error: "Falta configurar Supabase en el servidor." };
  const { data, error } = await anon.auth.getUser(token);
  if (error || !data.user) return { status: 401, error: "Sesión vencida. Vuelve a entrar." };
  const { data: empleado } = await admin
    .from("empleados")
    .select("id, nombre, puesto, admin, activo")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!empleado?.activo) return { status: 403, error: "Tu acceso está desactivado." };
  return { empleado };
}

export async function exigirAdmin(authorization) {
  const acceso = await exigirEmpleado(authorization);
  if (acceso.error) return acceso;
  if (!acceso.empleado.admin) return { status: 403, error: "Solo un administrador puede hacer esto." };
  return acceso;
}
