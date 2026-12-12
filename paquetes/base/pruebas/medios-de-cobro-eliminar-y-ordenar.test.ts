// RF-CAJ-01: el dueño elimina un medio que nunca se usó y ordena cómo salen al
// cobrar. Uno que ya se usó no se elimina: se le ofrece apagarlo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, beforeEach, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { enNegocio, integrante, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";
import {
  cambiar,
  guardados,
  type Medio,
  medioDeFabrica,
  medios,
  puertaQueCobra,
  rechazo,
  sembrar,
} from "./tesoreria.ts";

let db: PGlite;
let g: Negocio;
let efectivo: Medio;
let yape: Medio;
let plin: Medio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await medioDeFabrica(db);
  await puertaQueCobra(db);
});
beforeEach(async () => {
  g = await negocioNuevo(db);
  await enNegocio(db, g, async () => {
    await sembrar(db);
    [efectivo, yape, plin] = (await medios(db)) as [Medio, Medio, Medio];
  });
});
afterAll(async () => {
  await db.close();
});

const nombres = async () => (await medios(db)).map((m) => m.nombre);
const usar = (id: string) => db.query("select tesoreria.cobro_de_prueba($1)", [id]);

describe("RF-CAJ-01: eliminar un medio", () => {
  it("RF-CAJ-01: Plin, que ya se usó, no se elimina (CV123) y sí se apaga, aunque ya esté apagado", () =>
    enNegocio(db, g, async () => {
      await usar(plin.id);
      assert.deepEqual(await rechazo(db, "eliminar_medio", 1, [plin.id]), { codigo: "CV123" });
      assert.equal(await cambiar(db, "apagar_medio", 1, [plin.id]), 2);
      assert.deepEqual(await rechazo(db, "eliminar_medio", 2, [plin.id]), { codigo: "CV123" });
      assert.deepEqual(await nombres(), ["Efectivo", "Yape", "Plin"]);
    }));

  it("RF-CAJ-01: uno sin usar pasa a eliminado sin borrar la fila, y repetirlo responde lo mismo", async () => {
    const op = crypto.randomUUID();
    await enNegocio(db, g, async () => {
      assert.equal(await cambiar(db, "eliminar_medio", 1, [plin.id], op), 2);
      assert.equal(await cambiar(db, "eliminar_medio", 1, [plin.id], op), 2);
      assert.deepEqual(await nombres(), ["Efectivo", "Yape"]);
    });
    assert.deepEqual(await guardados(db, g.negocio), [
      "Efectivo caja activo",
      "Yape cuenta activo",
      "Plin cuenta eliminado",
    ]);
    const libro = await db.query<{ situacion: string }>(
      "select situacion from tesoreria.cambio_de_medios where medio_id = $1 and version_de_medios = 2",
      [plin.id],
    );
    assert.deepEqual(libro.rows, [{ situacion: "eliminado" }]);
  });

  it("RF-CAJ-01: uno eliminado no vuelve con prender ni apagar", () =>
    enNegocio(db, g, async () => {
      await cambiar(db, "eliminar_medio", 1, [plin.id]);
      for (const puerta of ["prender_medio", "apagar_medio", "eliminar_medio"])
        assert.deepEqual(await rechazo(db, puerta, 2, [plin.id]), { codigo: "CV043" });
    }));

  it("RF-CAJ-01: con «Plin» eliminado se agrega otro «Plin», que es un medio nuevo en su lugar", () =>
    enNegocio(db, g, async () => {
      await cambiar(db, "eliminar_medio", 1, [plin.id]);
      const r = await db.query<{ id: string }>(
        "select * from tesoreria.agregar_medio(gen_random_uuid(), 2, 'Plin', 'cuenta')",
      );
      assert.notEqual(r.rows[0]?.id, plin.id);
      assert.deepEqual(await nombres(), ["Efectivo", "Yape", "Plin"]);
    }));

  it("RF-CAJ-01: el efectivo no se elimina, tampoco renombrado «Contado» (CV122)", () =>
    enNegocio(db, g, async () => {
      assert.deepEqual(await rechazo(db, "eliminar_medio", 1, [efectivo.id]), { codigo: "CV122" });
      await cambiar(db, "renombrar_medio", 1, [efectivo.id, "Contado"]);
      assert.deepEqual(await rechazo(db, "eliminar_medio", 2, [efectivo.id]), { codigo: "CV122" });
    }));
});

describe("RF-CAJ-01: ordenar los medios", () => {
  it("RF-CAJ-01: Yape primero sale primero, y Plin apagado conserva el lugar que se le dio", () =>
    enNegocio(db, g, async () => {
      await cambiar(db, "apagar_medio", 1, [plin.id]);
      assert.equal(await cambiar(db, "ordenar_medios", 2, [[yape.id, plin.id, efectivo.id]]), 3);
      await cambiar(db, "prender_medio", 3, [plin.id]);
      assert.deepEqual(
        (await medios(db)).map((m) => [m.nombre, m.orden]),
        [
          ["Yape", 1],
          ["Plin", 2],
          ["Efectivo", 3],
        ],
      );
    }));

  it("RF-CAJ-01: el libro anota solo los que cambiaron de lugar, y ordenar igual no sube la versión", async () => {
    await enNegocio(db, g, async () => {
      assert.equal(await cambiar(db, "ordenar_medios", 1, [[efectivo.id, plin.id, yape.id]]), 2);
      assert.equal(await cambiar(db, "ordenar_medios", 2, [[efectivo.id, plin.id, yape.id]]), 2);
    });
    const r = await db.query<{ nombre: string; orden: number }>(
      "select nombre, orden from tesoreria.cambio_de_medios where tenant_id = $1 and tipo = 'ordenar' order by orden",
      [g.negocio],
    );
    assert.deepEqual(r.rows, [
      { nombre: "Plin", orden: 2 },
      { nombre: "Yape", orden: 3 },
    ]);
  });

  it("RF-CAJ-01: una lista que no trae cada medio una sola vez no se guarda (22023)", () =>
    enNegocio(db, g, async () => {
      for (const ids of [
        [yape.id, efectivo.id],
        [yape.id, yape.id, efectivo.id],
        [yape.id, plin.id, efectivo.id, efectivo.id],
        [yape.id, plin.id, crypto.randomUUID()],
        [yape.id, plin.id, null],
        [],
        null,
      ])
        assert.deepEqual(await rechazo(db, "ordenar_medios", 1, [ids]), { codigo: "22023" });
      assert.deepEqual(await nombres(), ["Efectivo", "Yape", "Plin"]);
    }));

  it("RF-CAJ-01: si otro dueño apagó uno mientras tanto, ordenar desde lo viejo no lo pisa (CV057)", async () => {
    const otro = await integrante(db, g, "dueno");
    await enNegocio(db, g, () => cambiar(db, "apagar_medio", 1, [plin.id]), otro);
    await enNegocio(db, g, async () => {
      const lista = [[yape.id, efectivo.id, plin.id]];
      assert.deepEqual(await rechazo(db, "ordenar_medios", 1, lista), { codigo: "CV057" });
      assert.equal(await cambiar(db, "ordenar_medios", 2, lista), 3);
      assert.isFalse((await medios(db)).find((m) => m.id === plin.id)?.prendido);
    });
  });

  it("RF-NEG-05: el encargado, el vendedor y el contador no eliminan ni ordenan (CV044)", async () => {
    for (const rol of ["encargado", "vendedor", "contador"]) {
      const cuenta = await integrante(db, g, rol);
      await enNegocio(
        db,
        g,
        async () => {
          assert.deepEqual(await rechazo(db, "eliminar_medio", 1, [plin.id]), { codigo: "CV044" });
          assert.deepEqual(
            await rechazo(db, "ordenar_medios", 1, [[yape.id, plin.id, efectivo.id]]),
            { codigo: "CV044" },
          );
        },
        cuenta,
      );
    }
  });
});
