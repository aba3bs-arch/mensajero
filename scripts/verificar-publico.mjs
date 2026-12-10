import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const servicio = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
const anon = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();

if (servicio.length < 8 || servicio === anon) process.exit(0);

async function archivos(dir) {
  const salida = [];
  for (const entrada of await readdir(dir, { withFileTypes: true })) {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) salida.push(...(await archivos(ruta)));
    else salida.push(ruta);
  }
  return salida;
}

const publicados = await archivos("dist");
for (const ruta of publicados) {
  const texto = await readFile(ruta, "utf8").catch(() => "");
  if (texto.includes(servicio)) {
    console.error(
      `${ruta} contiene la clave service_role. VITE_SUPABASE_ANON_KEY tiene que ser la clave anon o publishable.`,
    );
    process.exit(1);
  }
}
