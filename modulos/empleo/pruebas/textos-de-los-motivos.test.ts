// RF-TAL-06 y RF-TAL-17: el negocio lee el motivo con que el equipo no publicó o
// retiró su aviso. También uno que el equipo no puede elegir: lo pone la base al
// restaurar una copia (R21, decisión 26), y sin su texto «Mis avisos» no abriría.
import { baseMigrada } from "@coddvisor/base/pruebas";
import { existe } from "@coddvisor/textos/pruebas";
import { assert, describe, it } from "vitest";

describe("RF-TAL-06, RF-TAL-17: los textos de los motivos del equipo", () => {
  it("RF-TAL-17: cada motivo, también el inactivo, tiene su texto y la clave que arma la pantalla", async () => {
    const db = await baseMigrada();
    try {
      const { rows } = await db.query<{ codigo: string; clave: string }>(
        "select codigo, clave_de_texto as clave from empleo.motivo_del_equipo",
      );
      assert.isNotEmpty(rows);
      for (const { codigo, clave } of rows) {
        assert.strictEqual(clave, `talento.motivos_del_equipo.${codigo}`);
        assert.isTrue(existe(clave), clave);
      }
    } finally {
      await db.close();
    }
  });
});
