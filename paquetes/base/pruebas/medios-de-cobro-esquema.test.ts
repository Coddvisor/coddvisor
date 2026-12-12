// RF-CAJ-01: lo que las tablas de los medios de cobro impiden, aunque una puerta
// se equivoque. Aquí las filas se guardan sin pasar por las puertas.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { enNegocio, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";
import { DE_FABRICA, medioDeFabrica, medioSuelto } from "./tesoreria.ts";

let db: PGlite;
let a: Negocio;
let b: Negocio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  a = await negocioNuevo(db);
  b = await negocioNuevo(db);
});
afterAll(async () => {
  await db.close();
});

const EFECTIVO = DE_FABRICA[0] as (typeof DE_FABRICA)[number];

describe("RF-CAJ-01: lo que cuidan las tablas de los medios de cobro", () => {
  it.fails("RNF-CFG-01: un plan sin un medio que dé vuelto y caiga en la caja no se guarda", async () => {
    const guardar = async (medios: Parameters<typeof medioDeFabrica>[1]) => {
      try {
        await medioDeFabrica(db, medios, { pais: "XZ" });
        return null;
      } catch (e) {
        return (e as { code?: string }).code;
      }
    };
    assert.equal(await guardar([{ nombre: "Yape", orden: 1 }]), "CV124");
    assert.isNull(await guardar(DE_FABRICA));
    // Tampoco se le quita después, con una fila que lo apaga desde otra fecha.
    try {
      await medioDeFabrica(db, [{ ...EFECTIVO, estado: "inactivo" }], {
        pais: "XZ",
        desde: "2001-01-01T00:00:00Z",
      });
      assert.fail("se guardó");
    } catch (e) {
      assert.equal((e as { code?: string }).code, "CV124");
    }
  });

  it.fails("RF-CAJ-01: dos medios de un negocio no se llaman igual; los de otro negocio no cuentan", () =>
    enTransaccion(db, async () => {
      await medioSuelto(db, a.negocio, { nombre: "Yape", orden: 1 });
      await medioSuelto(db, b.negocio, { nombre: "Yape", orden: 1 });
      const repetir = `insert into tesoreria.medio_de_cobro
        (tenant_id, id, nombre, orden, destino, siempre_esta, da_vuelto, moneda_codigo, moneda_decimales)
        values ($1, gen_random_uuid(), $2, 2, 'cuenta', false, false, 'XAA', 2)`;
      assert.equal(await codigoDeError(db, repetir, [a.negocio, "Y ÁPE"]), "23505");
      assert.isNull(await codigoDeError(db, repetir, [a.negocio, "Plin"]));
    }));

  it.fails("RF-CAJ-01: el efectivo no se apaga, no se elimina, no sale de la caja ni pierde su marca, aunque se renombre", () =>
    enTransaccion(db, async () => {
      const id = await medioSuelto(db, a.negocio, { ...EFECTIVO, nombre: "Contado" });
      const cambiar = (que: string) =>
        codigoDeError(db, `update tesoreria.medio_de_cobro set ${que} where id = $1`, [id]);
      assert.equal(await cambiar("estado = 'inactivo'"), "23514");
      assert.equal(await cambiar("estado = 'eliminado'"), "23514");
      assert.equal(await cambiar("destino = 'cuenta'"), "23514");
      assert.equal(await cambiar("siempre_esta = false, da_vuelto = false"), "CV001");
      assert.isNull(await cambiar("nombre = 'Efectivo'"));
    }));

  it.fails("RF-CAJ-01: la aplicación lee los medios de su negocio, pero no los escribe", async () => {
    await enNegocio(db, a, async () => {
      for (const tabla of ["medio_de_cobro", "version_de_medios", "cambio_de_medios", "operacion"])
        assert.equal(
          await codigoDeError(db, `insert into tesoreria.${tabla} default values`),
          "42501",
          tabla,
        );
      for (const tabla of ["medio_de_cobro", "version_de_medios", "operacion", "medio_de_fabrica"])
        assert.equal(
          await codigoDeError(db, `update tesoreria.${tabla} set estado = 'inactivo'`),
          "42501",
          tabla,
        );
    });
  });

  it.fails("RF-CAJ-01: un negocio no ve los medios de otro", async () => {
    await medioSuelto(db, a.negocio, EFECTIVO);
    const ve = (g: Negocio) =>
      enNegocio(db, g, async () => {
        const r = await db.query("select id from tesoreria.medio_de_cobro");
        return r.rows.length;
      });
    assert.equal(await ve(a), 1);
    assert.equal(await ve(b), 0);
  });
});
