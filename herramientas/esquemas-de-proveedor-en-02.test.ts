// La revisión de la base del 14-dic-2026 (R9 de Talento): agregar un esquema
// de proveedor es cambiar la lista del verificador y 02-base-de-datos.md,
// «Esquemas de proveedor», en la misma solicitud. Ninguno queda fuera de la
// página. Vive aquí, y no en paquetes/base, porque lee un documento: las
// pruebas de los paquetes no leen documentos (solo-documentos.test.ts).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ESQUEMAS_DE_PROVEEDOR } from "../paquetes/base/verificador.ts";

const PAGINA = fileURLToPath(new URL("../arquitectura/bases/02-base-de-datos.md", import.meta.url));

describe("BD-01: la regla escrita nombra cada esquema de proveedor", () => {
  it("BD-01: cada esquema de ESQUEMAS_DE_PROVEEDOR está nombrado en 02, «Esquemas de proveedor»", () => {
    const pagina = readFileSync(PAGINA, "utf8");
    const i = pagina.indexOf("**Esquemas de proveedor.**");
    const j = pagina.indexOf("Agregar un esquema a la lista", i);
    expect(i).toBeGreaterThan(-1);
    expect(j).toBeGreaterThan(i);
    const seccion = pagina.slice(i, j);
    for (const e of ESQUEMAS_DE_PROVEEDOR) expect(seccion, e).toContain(`\`${e}\``);
  });
});
