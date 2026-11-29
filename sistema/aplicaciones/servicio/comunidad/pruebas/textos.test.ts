// Los textos de la comunidad (EX-19): la copia en TypeScript dice lo mismo que el
// catálogo, cada código de la base que se muestra tiene su texto, y no sobra
// ninguno. Las reglas de cómo se escribe (sin punto medio, frases cortas) las
// revisa para todo el catálogo la prueba de las páginas de la oficina.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { TEXTOS } from "../textos.ts";
// @ts-expect-error: la herramienta es JavaScript y no declara tipos.
import { COPIA, PREFIJO, textoDeLaCopia } from "../../../../herramientas/textos-de-la-comunidad.mjs";

const SISTEMA = fileURLToPath(new URL("../../../../", import.meta.url));
const leer = (...partes: string[]): string => readFileSync(path.join(...partes), "utf8");
const catalogo = JSON.parse(leer(SISTEMA, "diseno/textos/es-PE.json")) as Record<string, string>;
const etapa1 = leer(SISTEMA, "base-de-datos/migraciones/20261127233100_modulo_comunidad.sql");

/** Lo que carga un insert de la migración de la etapa 1, por su tabla. */
function filasDe(tabla: string): string {
  const inicio = etapa1.indexOf(`insert into comunidad.${tabla} (`);
  assert.ok(inicio >= 0, tabla);
  return etapa1.slice(inicio, etapa1.indexOf(";", inicio));
}
const codigos = (texto: string, forma: RegExp): string[] => [...texto.matchAll(forma)].map((m) => m[1] ?? "");

const roles = codigos(filasDe("rol"), /\('([a-z_]+)', \d+\)/g);
const amplios = codigos(filasDe("rubro_amplio"), /\('([a-z_]+)'\)/g);
const rubros = codigos(filasDe("rubro"), /\('([a-z_]+)', '[a-z_]+', \d+\)/g);
const regiones = codigos(filasDe("region"), /\('PE', '([a-z-]+)'\)/g);
const tamanos = codigos(filasDe("tamano"), /\('([0-9+-]+)', \d+, (?:true|false)\)/g);
const temas = codigos(filasDe("espacio"), /\('PE', '([a-z]+)', '(?:tema|oportunidades)', \d+\)/g);

describe("los textos de la comunidad", () => {
  it("la copia en TypeScript dice lo mismo que el catálogo (si no: node herramientas/textos-de-la-comunidad.mjs)", () => {
    assert.equal(readFileSync(COPIA as string, "utf8"), (textoDeLaCopia as (c: Record<string, string>) => string)(catalogo));
    assert.deepEqual(Object.keys(TEXTOS), Object.keys(catalogo).filter((c) => c.startsWith(PREFIJO as string)));
  });

  it("cada código de la base que se muestra tiene su texto", () => {
    assert.ok(roles.length >= 6 && rubros.length >= 10 && regiones.length >= 25 && tamanos.length >= 4 && temas.length >= 10 && amplios.length >= 4);
    const faltan = [
      ...roles.flatMap((r) => [`comunidad.rol.${r}`, `comunidad.rol.${r}.antes`, `comunidad.rol.${r}.solo`]),
      ...rubros.flatMap((r) => [`comunidad.rubro.${r}`, `comunidad.rubro.${r}.frase`]),
      ...amplios.map((r) => `comunidad.rubro-amplio.${r}.frase`),
      ...regiones.map((r) => `comunidad.region.${r}`),
      ...tamanos.map((t) => `comunidad.tamano.${t}.frase`),
      ...temas.flatMap((t) => [`comunidad.espacio.${t}`, `comunidad.espacio.${t}.bajada`]),
    ].filter((c) => !(c in TEXTOS));
    assert.deepEqual(faltan, []);
  });

  it("no sobra ninguno: cada texto lo pide el código de la comunidad, o es de una familia de la base", () => {
    const carpeta = path.join(SISTEMA, "aplicaciones/servicio/comunidad");
    const codigo = readdirSync(carpeta).filter((f) => f.endsWith(".ts") && f !== "textos.ts").map((f) => leer(carpeta, f)).join("\n");
    const pedidas = new Set([...codigo.matchAll(/"(comunidad\.[a-z0-9_.-]+)"/g)].map((m) => m[1] ?? ""));
    const FAMILIAS = ["comunidad.rol.", "comunidad.rubro.", "comunidad.rubro-amplio.", "comunidad.region.", "comunidad.tamano.", "comunidad.espacio.", "comunidad.mes."];
    assert.deepEqual([...pedidas].filter((c) => !(c in TEXTOS)), []);
    assert.deepEqual(Object.keys(TEXTOS).filter((c) => !pedidas.has(c) && !FAMILIAS.some((f) => c.startsWith(f))), []);
  });
});
