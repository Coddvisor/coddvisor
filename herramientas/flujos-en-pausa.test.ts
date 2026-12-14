// La pausa de los flujos de la app: la pone un administrador por una solicitud,
// con su fecha y su motivo, cuando el emulador de GitHub falla seguido sin que
// cambie el código. Se lee de main.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { leerPausaDeFlujos, leerPausaVista, RUTA_DE_LA_PAUSA } from "./flujos-en-pausa.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const conPausa = (pausa: unknown) => JSON.stringify({ comentario: "algo", pausa });

describe("RNF-PRO-08: flujos-en-pausa", () => {
  it("RNF-PRO-08: el archivo del repositorio se entiende", () => {
    const texto = readFileSync(`${raiz}${RUTA_DE_LA_PAUSA}`, "utf8");
    assert.doesNotThrow(() => leerPausaDeFlujos(texto));
  });

  it("RNF-PRO-08: sin pausa, null; con pausa, su fecha y su motivo", () => {
    assert.isNull(leerPausaDeFlujos(conPausa(null)));
    assert.deepStrictEqual(
      leerPausaDeFlujos(conPausa({ desde: "2026-12-12", motivo: "El emulador no arranca" })),
      { desde: "2026-12-12", motivo: "El emulador no arranca" },
    );
  });

  it("RNF-PRO-08: una pausa sin fecha, con otra forma de fecha o sin motivo frena", () => {
    for (const pausa of [
      { motivo: "algo" },
      { desde: "12/12/2026", motivo: "algo" },
      { desde: "2026-12-12" },
      { desde: "2026-02-31", motivo: "una fecha que no existe" },
      { desde: "2026-12-12", motivo: "algo\nestado=sin-app" },
      { desde: "2026-12-12", motivo: "  " },
      "sí",
    ]) {
      assert.throws(() => leerPausaDeFlujos(conPausa(pausa)), /flujos-en-pausa\.json/);
    }
    assert.throws(() => leerPausaDeFlujos("{}"), /flujos-en-pausa\.json/);
    assert.throws(() => leerPausaDeFlujos("no es JSON"), /flujos-en-pausa\.json/);
  });

  it("RNF-PRO-08: la pausa que vio el trabajo de Android se lee igual", () => {
    assert.isNull(leerPausaVista("null"));
    assert.deepStrictEqual(leerPausaVista('{"desde":"2026-12-12","motivo":"algo"}'), {
      desde: "2026-12-12",
      motivo: "algo",
    });
    assert.throws(() => leerPausaVista('{"desde":"2026-02-31","motivo":"algo"}'), /fecha/);
    assert.throws(() => leerPausaVista(""), /flujos-en-pausa\.json/);
  });
});
