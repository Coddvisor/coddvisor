// Revisión adversaria de R10, solicitud 4. La lista cerrada de BD-11 vive en dos
// lugares: la prueba de índices y el texto de 02-base-de-datos.md. Esta prueba
// falla mientras BD-11 no nombre cada índice de la lista (T18: «y la excepción
// en BD-11»). Vive en herramientas/ y no en paquetes/base: lee un documento, y
// lo que corre bajo la memoria de Turbo no puede leer documentos
// (herramientas/solo-documentos.test.ts).
import { readFileSync } from "node:fs";
import { assert, describe, it } from "vitest";

const BD = readFileSync(
  new URL("../arquitectura/bases/02-base-de-datos.md", import.meta.url),
  "utf8",
);
const BD11 = BD.slice(BD.indexOf("**BD-11."), BD.indexOf("**BD-12."));

describe("BD-11: la lista cerrada de índices sin tenant_id está escrita en la regla", () => {
  it("BD-11: nombra empresa_un_negocio_por_identificador", () => {
    assert.include(BD11, "empresa_un_negocio_por_identificador");
  });
  it("BD-11: no dice «una sola excepción» si la lista tiene dos", () => {
    assert.notInclude(BD11, "Una sola excepción");
  });
});
