// BD-03 (R10, T13): una tabla de control no apunta a una común, a un
// catálogo, a una tabla de custodia ni a una de persona, salvo una lista
// cerrada. Una clave foránea traba la fila a la que apunta y le deja una
// marca (su xmax) que la aplicación puede leer: así vería cuándo escribió el
// plano de control. Lo que la tabla necesita de afuera lo comprueba la puerta.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { baseMigrada, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

describe("BD-03: una tabla de control no apunta a lo que lee la aplicación", () => {
  it("BD-03: una tabla de control con clave hacia un catálogo se señala", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.de_control (id uuid primary key, moneda text references nucleo.moneda (codigo));
        select nucleo.preparar_tabla('prueba.de_control', 'control');
      `);
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      assert.include(
        faltas,
        "prueba.de_control: es de control y apunta a nucleo.moneda, un catálogo; lo que necesita de allí lo comprueba su puerta (BD-03)",
      );
    });
  });

  it("BD-03: hacia la raíz (nucleo.tenant) y hacia el mismo plano de control sí puede apuntar", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.de_control (id uuid primary key, negocio_id uuid references nucleo.tenant (id),
          cuenta_id uuid references control.cuenta (id));
        select nucleo.preparar_tabla('prueba.de_control', 'control');
      `);
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      assert.notInclude(faltas.join("\n"), "apunta a nucleo.tenant");
      assert.notInclude(faltas.join("\n"), "apunta a control.cuenta");
    });
  });

  it("BD-03: una excepción de la lista cerrada cuya clave ya no existe se señala, para quitarla", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "alter table control.aviso_publicado_de drop constraint aviso_publicado_de_aviso_fkey",
      );
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      assert.include(
        faltas,
        "control.aviso_publicado_de.aviso_publicado_de_aviso_fkey: está en CONTROL_QUE_APUNTA_FUERA del verificador y la clave ya no existe; se quita de la lista",
      );
    });
  });
});
