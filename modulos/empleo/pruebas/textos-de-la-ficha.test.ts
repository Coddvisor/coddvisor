// RF-TAL-54: cada opción de las listas de la ficha del negocio tiene su texto (R46).
import { baseMigrada } from "@coddvisor/base/pruebas";
import { assert, describe, it } from "vitest";
import talento from "../../../paquetes/textos/catalogo/es-PE/talento.json" with { type: "json" };

const TEXTOS: Readonly<Record<string, string>> = talento;

describe("RF-TAL-54: los textos de las listas de la ficha", () => {
  it("RF-TAL-54: cada opción viva de cada lista tiene su texto", async () => {
    const db = await baseMigrada();
    try {
      for (const tabla of ["giro_del_negocio", "tamano_del_negocio", "motivo_de_la_ficha"]) {
        const { rows } = await db.query<{ codigo: string; clave: string }>(
          `select codigo, clave_de_texto as clave from empleo.${tabla} where estado = 'activo'`,
        );
        assert.isNotEmpty(rows);
        for (const f of rows) assert.isString(TEXTOS[f.clave], `${tabla}.${f.codigo}: ${f.clave}`);
      }
    } finally {
      await db.close();
    }
  });
});
