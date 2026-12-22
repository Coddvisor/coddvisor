// BD-05: la empresa y el local de un negocio cambian solo por las puertas de
// identidad, que piden identidad.administrar. La aplicación los lee, pero no los
// escribe directo: si pudiera, una vendedora con su negocio abierto cambiaría el
// RUC o sumaría un local sin el permiso que la puerta le pide (CV044). Lo
// encontró el ensayo de la ficha del 21-dic-2026 (bases-por-producto.md, paso 9).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { enNegocio, integrante, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

/** El código de error de una sentencia como la aplicación, con el negocio abierto para esa cuenta. */
async function comoLaAplicacion(g: Negocio, cuenta: string, sql: string, p: unknown[] = []) {
  let codigo: string | null = null;
  await enNegocio(
    db,
    g,
    async () => {
      codigo = await codigoDeError(db, sql, p);
    },
    cuenta,
  );
  return codigo;
}

describe("BD-05: la empresa y el local cambian solo por su puerta", () => {
  it("BD-05: una vendedora no cambia directo el RUC de la empresa ni el local", async () => {
    const g = await negocioNuevo(db);
    const vendedora = await integrante(db, g, "vendedor");
    assert.strictEqual(
      await comoLaAplicacion(
        g,
        vendedora,
        "update nucleo.empresa set identificador_tributario = '20999999999' where tenant_id = $1",
        [g.negocio],
      ),
      "42501",
    );
    assert.strictEqual(
      await comoLaAplicacion(
        g,
        vendedora,
        "update nucleo.establecimiento set nombre = 'Cambiado' where tenant_id = $1 and id = $2",
        [g.negocio, g.local],
      ),
      "42501",
    );
  });

  it("BD-05: una vendedora no suma directo una empresa ni un local", async () => {
    const g = await negocioNuevo(db);
    const vendedora = await integrante(db, g, "vendedor");
    assert.strictEqual(
      await comoLaAplicacion(
        g,
        vendedora,
        "insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo) select tenant_id, gen_random_uuid(), '20222222222', pais_codigo from nucleo.empresa where tenant_id = $1",
        [g.negocio],
      ),
      "42501",
    );
    assert.strictEqual(
      await comoLaAplicacion(
        g,
        vendedora,
        `insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria)
           select tenant_id, gen_random_uuid(), empresa_id, 'Otro', 'Calle', 'Distrito', 'UTC'
           from nucleo.establecimiento where tenant_id = $1 and id = $2`,
        [g.negocio, g.local],
      ),
      "42501",
    );
  });

  it("BD-05: el dueño tampoco escribe directo: también él pasa por la puerta", async () => {
    const g = await negocioNuevo(db);
    assert.strictEqual(
      await comoLaAplicacion(
        g,
        g.cuenta,
        "update nucleo.empresa set razon_social = 'Otra' where tenant_id = $1",
        [g.negocio],
      ),
      "42501",
    );
  });

  it("BD-05: si alguien vuelve a darle a la aplicación insert o update, el verificador lo dice", async () => {
    const consultar = <T>(sql: string) => db.query<T>(sql).then((x) => x.rows);
    const propias = async () =>
      (await revisarCatalogo(consultar, "talento-comunidad")).filter(
        (f) => f.startsWith("nucleo.empresa:") || f.startsWith("nucleo.establecimiento:"),
      );
    assert.deepStrictEqual(await propias(), []);
    await db.exec("begin");
    try {
      await db.exec("grant update on nucleo.empresa to coddvisor_app");
      assert.deepStrictEqual(await propias(), [
        "nucleo.empresa: coddvisor_app tiene SELECT,UPDATE y NEGOCIO_SOLO_POR_PUERTA le da SELECT",
      ]);
    } finally {
      await db.exec("rollback");
    }
  });

  it("BD-05: una tabla de la lista que ya no existe se señala, para quitarla", async () => {
    // Lo trajo la revisión adversaria (revisor de las reglas del proyecto). BD-01:
    // si una tabla cambia de clase, se crea otra y se mueven sus datos.
    const consultar = <T>(sql: string) => db.query<T>(sql).then((x) => x.rows);
    await enTransaccion(db, async () => {
      await db.exec("alter table nucleo.establecimiento rename to establecimiento_de_antes");
      const faltas = (await revisarCatalogo(consultar, "talento-comunidad")).join("\n");
      assert.match(faltas, /nucleo\.establecimiento\b.*NEGOCIO_SOLO_POR_PUERTA/);
    });
  });

  it("BD-05: la aplicación sigue leyendo la empresa y el local de su negocio", async () => {
    const g = await negocioNuevo(db);
    const vendedora = await integrante(db, g, "vendedor");
    const filas = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<{ n: number }>(
            "select (select count(*) from nucleo.empresa)::int + (select count(*) from nucleo.establecimiento)::int as n",
          )
        ).rows[0]?.n,
      vendedora,
    );
    assert.strictEqual(filas, 2);
  });
});
