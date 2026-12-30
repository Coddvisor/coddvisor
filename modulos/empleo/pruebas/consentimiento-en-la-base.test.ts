// RF-TAL-08: lo que dice qué texto aceptó la persona es la columna
// clave_de_texto de empleo.consentimiento_version, no el nombre de la clave.
// La prueba del catálogo (paquetes/textos) congela las claves que se llaman
// talento.consentimiento.vN; una versión nueva con otro nombre (por ejemplo
// talento.consentimiento.dos) se le escaparía, y después su texto se podría
// corregir sin que nada falle. Esta prueba lee la tabla en la base migrada y
// exige que cada clave que nombra, con cualquier estado, tenga su huella
// congelada y el mismo texto en el catálogo. La huella se calcula aquí, igual
// que en paquetes/textos/pruebas/huella-del-texto.ts: la entrada de pruebas de
// textos no trae node:crypto, porque la arma Metro para la muestra de la app.
import { createHash } from "node:crypto";
import { baseMigrada } from "@coddvisor/base/pruebas";
import { CONSENTIMIENTOS_CONGELADOS, todas } from "@coddvisor/textos/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

/** La huella SHA-256 de un texto, en hexadecimal. */
const huellaDelTexto = (t: string): string => createHash("sha256").update(t, "utf8").digest("hex");

let pg: PGlite;

beforeAll(async () => {
  pg = await baseMigrada();
});
afterAll(async () => {
  await pg?.close();
});

describe("RF-TAL-08, RF-TAL-64: cada versión de lo que se acepta tiene su texto congelado", () => {
  it.each([
    ["RF-TAL-08", "consentimiento_version"],
    ["RF-TAL-64", "permiso_de_mi_gente"],
  ])(
    "%s: toda clave de empleo.%s tiene su huella y el mismo texto en el catálogo",
    async (_, tabla) => {
      const { rows } = await pg.query<{ numero: number; clave: string }>(
        `select numero, clave_de_texto as clave from empleo.${tabla} order by numero`,
      );
      assert.isAbove(rows.length, 0, `La base migrada no trae ninguna versión en ${tabla}`);
      const catalogo = todas();
      for (const { numero, clave } of rows) {
        const esperada = CONSENTIMIENTOS_CONGELADOS[clave];
        assert.isDefined(
          esperada,
          `La versión ${numero} usa la clave ${clave}, que no tiene su huella congelada en paquetes/textos/pruebas/consentimientos-congelados.ts`,
        );
        const t = catalogo[clave];
        assert.isDefined(
          t,
          `La versión ${numero} usa la clave ${clave}, que no está en el catálogo`,
        );
        assert.strictEqual(
          huellaDelTexto(t as string),
          esperada,
          `El texto de ${clave} (versión ${numero}) cambió. Una versión aceptada no se edita: escriba una versión nueva.`,
        );
      }
    },
  );
});
