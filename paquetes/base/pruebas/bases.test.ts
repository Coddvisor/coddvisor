// Lo que recibe cada base (BD-15, RNF-PRO-05). La base pública,
// coddvisor-talento-comunidad, recibe exactamente lo que dice su sello: ni una
// migración más, ni una menos, y cada una con la huella que se selló.
import { assert, describe, it } from "vitest";
import { huella } from "../candado.ts";
import { leerCandado, migracionesDe } from "../publico.ts";

describe("RNF-PRO-05, BD-15: lo que recibe la base pública", () => {
  it("la lista de la base pública son exactamente las entradas de migraciones.candado.json, con sus huellas", async () => {
    const lista = await migracionesDe("talento-comunidad");
    const candado = await leerCandado();
    assert.deepStrictEqual(
      Object.fromEntries(lista.map((m) => [m.nombre, huella(m.sql)])),
      candado,
    );
  });

  it("la lista va en orden por la fecha del nombre", async () => {
    const nombres = (await migracionesDe("talento-comunidad")).map((m) => m.nombre);
    assert.deepStrictEqual(nombres, [...nombres].sort());
  });
});
