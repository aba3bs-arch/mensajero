import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(import.meta.dirname, "..");
const JWT = "eyJ" + "hbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9";
const PROYECTO = "yckvxerrxgeqxzqtepdk";

function archivos(dir, lista = []) {
  for (const nombre of readdirSync(dir)) {
    if (nombre === "node_modules" || nombre === "dist" || nombre === ".git") continue;
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) archivos(ruta, lista);
    else lista.push(ruta);
  }
  return lista;
}

describe("repo", () => {
  it("no vuelve a guardar la clave ni el proyecto viejo de Supabase", () => {
    const encontrados = archivos(RAIZ).filter((ruta) => {
      if (ruta.endsWith("repo.test.js")) return false;
      if (!/\.(js|mjs|py|sql|md|toml|html|json|yml|yaml|css|example)$/.test(ruta)) return false;
      const texto = readFileSync(ruta, "utf8");
      return texto.includes(JWT) || texto.includes(PROYECTO);
    });
    expect(encontrados).toEqual([]);
  });

  it("la migración cierra anon y exige el dueño de la foto", () => {
    const sql = readFileSync(
      join(RAIZ, "supabase/migrations/20261209160000_inicial.sql"),
      "utf8",
    ).toLowerCase();
    expect(sql).toContain("enable row level security");
    expect(sql).toContain("buscar_por_pin");
    expect(sql).toContain("revoke all on table public.mensajes_chat");
    expect(sql).not.toMatch(/create policy[\s\S]{0,400}to anon/);
    expect(sql).toContain("imagen_path like (auth.uid()::text || '/%')");
  });

  it("el administrador de la app puede ver a ABB, FJBB y JLBB", () => {
    const sql = readFileSync(
      join(RAIZ, "supabase/migrations/20261215170000_admin_ve_avisos.sql"),
      "utf8",
    ).toLowerCase();
    expect(sql).toContain("yo_es_admin_aviso");
    expect(sql).toContain("admin or es_admin_aviso(nombre)");
  });
});
