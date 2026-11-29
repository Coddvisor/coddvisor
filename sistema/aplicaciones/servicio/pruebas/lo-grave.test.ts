// La condición de la fase 2 del segundo paso para lo grave (decisión del
// fundador del 28-nov-2026; arquitectura/propuestas/identidad-y-membresia.md,
// decisión 8 ter): ninguna ruta del servicio llama todavía a una puerta que da o
// quita roles y membresías. Antes de la primera tienen que existir la espera
// después de la primera app, el factor con que se escribió el código, el gancho
// de Supabase probado en un proyecto de pruebas, volver a entrar con Google antes
// de inscribir, los códigos de respaldo y la recuperación de la cuenta. Si esta
// prueba falla, no se la cambia: se construye antes lo que dice la propuesta.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const SISTEMA = fileURLToPath(new URL("../../../", import.meta.url));
const CARPETAS = ["aplicaciones", "modulos", "herramientas", "paquetes", "nucleo"];
const EXTENSIONES = [".ts", ".js", ".mjs"];
// Las cuatro puertas, por su nombre en la base o por el propósito con que se firman.
const PUERTAS_GRAVES = /\bidentidad[._](invitar|cambiar_estado|dar_asignacion|archivar_asignacion)\b/;

function programas(): { archivo: string; texto: string }[] {
  return CARPETAS.flatMap((carpeta) => readdirSync(path.join(SISTEMA, carpeta), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && EXTENSIONES.some((x) => e.name.endsWith(x)))
    .map((e) => path.join(e.parentPath, e.name))
    .filter((f) => !f.split(path.sep).includes("pruebas") && !f.split(path.sep).includes("node_modules")))
    .map((f) => ({ archivo: path.relative(SISTEMA, f), texto: readFileSync(f, "utf8") }));
}

describe("lo grave espera la fase 2", () => {
  it("ningún programa fuera de las pruebas llama a invitar, cambiar_estado, dar_asignacion ni archivar_asignacion", () => {
    const encontrados = programas().filter((p) => PUERTAS_GRAVES.test(p.texto)).map((p) => p.archivo);
    assert.deepEqual(encontrados, [], "Antes, la fase 2 de identidad-y-membresia.md, decisión 8 ter.");
  });

  it("la búsqueda sí las encuentra donde están: en las pruebas", () => {
    const ejemplo = readFileSync(path.join(SISTEMA, "aplicaciones/servicio/pruebas/ejemplo.ts"), "utf8");
    assert.match(ejemplo, PUERTAS_GRAVES);
  });
});
