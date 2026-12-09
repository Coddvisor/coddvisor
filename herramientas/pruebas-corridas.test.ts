// Dónde deja el informe de Vitest lo que corrió: dentro de la carpeta desde
// donde corrió, para que la memoria de Turbo (turbo.json) lo guarde con las
// pruebas de ese paquete y lo devuelva cuando las repite sin correrlas.
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { archivoDeResultados } from "./pruebas-corridas.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));

describe("pruebas-corridas", () => {
  it("un paquete deja su archivo en su propia carpeta, con el nombre de su ruta", () => {
    assert.strictEqual(
      archivoDeResultados(join(raiz, "paquetes", "base")),
      join(raiz, "paquetes", "base", ".resultados", "paquetes-base.json"),
    );
  });

  it("un paquete dentro de otra carpeta lleva toda su ruta en el nombre", () => {
    assert.strictEqual(
      archivoDeResultados(join(raiz, "paquetes", "paises", "pe")),
      join(raiz, "paquetes", "paises", "pe", ".resultados", "paquetes-paises-pe.json"),
    );
  });

  it("las pruebas de la raíz dejan el suyo en la raíz, como raiz.json", () => {
    assert.strictEqual(archivoDeResultados(raiz), join(raiz, ".resultados", "raiz.json"));
  });
});
