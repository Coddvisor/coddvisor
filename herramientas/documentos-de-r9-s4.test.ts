// RNF-PRO-05: revisión independiente de la solicitud 4 de R9 (lista de 06).
// Reglas de texto que el cambio tiene que dejar dichas.
import { readFileSync } from "node:fs";
import { assert, describe, it } from "vitest";

const leer = (ruta: string) => readFileSync(new URL(`../${ruta}`, import.meta.url), "utf8");

describe("RNF-PRO-05: un cambio de regla cambia su documento (06, «Cuándo se cambia una regla», punto 2)", () => {
  // La excepción de FR-01 está en .dependency-cruiser.cjs y en fronteras.test.ts,
  // pero la regla escrita en las bases sigue diciendo «Ni un módulo ni una
  // aplicación importan el paquete de un país» sin excepción.
  it("05-modulos.md nombra la excepción de FR-01 de migrar-talento.ts", () => {
    assert.include(leer("arquitectura/bases/05-modulos.md"), "migrar-talento");
  });

  // 02 sigue diciendo que el servicio entra con un solo rol, `coddvisor_entrada`.
  // El cambio crea tres roles de entrada (servidor, autenticacion, trabajos) y
  // ninguna página de arquitectura/ los nombra.
  it("02-base-de-datos.md nombra los roles de entrada que crea preparar-talento.ts", () => {
    const doc = leer("arquitectura/bases/02-base-de-datos.md");
    for (const rol of [
      "coddvisor_entrada_servidor",
      "coddvisor_entrada_autenticacion",
      "coddvisor_entrada_trabajos",
      "coddvisor_entrada_padron",
      "coddvisor_entrada_vigia",
    ])
      assert.include(doc, rol);
  });
});

describe("RNF-PRO-05: nada fijo en el código (03): un valor, un lugar", () => {
  // 'talento' como sistema se escribe tres veces en preparar-talento.ts aunque
  // ya existe SISTEMA_DE_LA_LLAVE: dos copias del mismo código de catálogo.
  it("el código del sistema de Talento se escribe una sola vez en preparar-talento.ts", () => {
    const fuente = leer("aplicaciones/servidor/src/preparar-talento.ts");
    const veces = fuente.match(/'talento'|"talento"/g)?.length ?? 0;
    assert.isAtMost(veces, 1, `aparece ${veces} veces`);
  });
});
