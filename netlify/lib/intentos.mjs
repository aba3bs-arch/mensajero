const VENTANA_MS = 15 * 60 * 1000;
const MAX_FALLOS = 5;

export async function demasiadosIntentos(admin, ip) {
  const desde = new Date(Date.now() - VENTANA_MS).toISOString();
  await admin.from("pin_intentos").delete().lt("creado_at", desde);
  const { count, error } = await admin
    .from("pin_intentos")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("creado_at", desde);
  if (error) throw error;
  return (count ?? 0) >= MAX_FALLOS;
}

export async function anotarFallo(admin, ip) {
  await admin.from("pin_intentos").insert({ ip });
}

export async function limpiarIntentos(admin, ip) {
  await admin.from("pin_intentos").delete().eq("ip", ip);
}
