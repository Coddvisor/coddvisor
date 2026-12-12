// RF-CAJ-01: lo que reciben quienes usan los medios (vender, la caja, los
// gastos y las compras; D9 de «Gastos y compras»), y la copia que guarda un cobro.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import { enNegocio, integrante, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";
import {
  elMedio,
  type Medio,
  medioDeFabrica,
  medios,
  puertaQueCobra,
  sembrar,
} from "./tesoreria.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await medioDeFabrica(db);
  await puertaQueCobra(db);
});
afterAll(async () => {
  await db.close();
});

async function tienda(): Promise<Negocio> {
  const g = await negocioNuevo(db);
  await enNegocio(db, g, () => sembrar(db));
  return g;
}
const poner = (g: Negocio, nombre: string, estado: string) =>
  db.query("update tesoreria.medio_de_cobro set estado = $3 where tenant_id = $1 and nombre = $2", [
    g.negocio,
    nombre,
    estado,
  ]);
const porId = async (id: string) =>
  (await db.query<Medio>("select * from tesoreria.medio($1)", [id])).rows;
const usar = async (id: string) =>
  (await db.query("select * from tesoreria.cobro_de_prueba($1)", [id])).rows;

describe("RF-CAJ-01: leer los medios de cobro", () => {
  it("RF-CAJ-01: cada medio sale con su id, su nombre, su destino, su orden, si está prendido y la versión, en su orden", async () => {
    const g = await tienda();
    const lista = await enNegocio(db, g, () => medios(db));
    const comun = { prendido: true, siempre_esta: false, da_vuelto: false, version: 1 };
    assert.deepEqual(
      lista.map(({ id: _, ...m }) => m),
      [
        {
          nombre: "Efectivo",
          destino: "caja",
          orden: 1,
          ...comun,
          siempre_esta: true,
          da_vuelto: true,
        },
        { nombre: "Yape", destino: "cuenta", orden: 2, ...comun },
        { nombre: "Plin", destino: "cuenta", orden: 3, ...comun },
      ],
    );
    for (const m of lista) assert.deepEqual(await enNegocio(db, g, () => porId(m.id)), [m]);
  });

  it("RF-CAJ-01: uno apagado sale apagado, también por su id; uno eliminado no sale de ninguna forma", async () => {
    const g = await tienda();
    const { yape, plin } = await enNegocio(db, g, async () => ({
      yape: await elMedio(db, "Yape"),
      plin: await elMedio(db, "Plin"),
    }));
    await poner(g, "Plin", "inactivo");
    await poner(g, "Yape", "eliminado");
    await enNegocio(db, g, async () => {
      assert.deepEqual(
        (await medios(db)).map((m) => [m.nombre, m.prendido]),
        [
          ["Efectivo", true],
          ["Plin", false],
        ],
      );
      assert.deepEqual(await porId(plin.id), [{ ...plin, prendido: false }]);
      assert.deepEqual(await porId(yape.id), []);
    });
  });

  it("RF-NEG-05: el encargado, el vendedor y el contador ven los medios; otro negocio, no", async () => {
    const g = await tienda();
    const otro = await tienda();
    const plin = await enNegocio(db, g, () => elMedio(db, "Plin"));
    for (const rol of ["encargado", "vendedor", "contador"]) {
      const cuenta = await integrante(db, g, rol);
      assert.equal((await enNegocio(db, g, () => medios(db), cuenta)).length, 3, rol);
    }
    await enNegocio(db, otro, async () => {
      assert.deepEqual(await porId(plin.id), []);
      assert.equal(
        await codigoDeError(db, "select tesoreria.cobro_de_prueba($1)", [plin.id]),
        "CV043",
      );
    });
  });
});

describe("RF-CAJ-01: la copia que guarda un cobro", () => {
  it("RF-CAJ-01: usar un medio entrega su nombre y su destino, anota solo la primera vez y no cambia la versión", async () => {
    const g = await tienda();
    const plin = await enNegocio(db, g, () => elMedio(db, "Plin"));
    const copia = [{ nombre: "Plin", destino: "cuenta" }];
    const usado = async () =>
      (
        await db.query<{ creado_por: string }>(
          "select creado_por from tesoreria.uso_de_medio where medio_id = $1",
          [plin.id],
        )
      ).rows;
    assert.deepEqual(await usado(), []);
    const vendedor = await integrante(db, g, "vendedor");
    assert.deepEqual(await enNegocio(db, g, () => usar(plin.id), vendedor), copia);
    const primera = [{ creado_por: vendedor }];
    assert.deepEqual(await usado(), primera);
    assert.deepEqual(await enNegocio(db, g, () => usar(plin.id)), copia);
    assert.deepEqual(await usado(), primera);
    assert.equal((await enNegocio(db, g, () => elMedio(db, "Plin"))).version, 1);
  });

  it("RF-NEG-05: la aplicación no anota por su cuenta que un medio se usó: lo hace la puerta que cobra", async () => {
    const g = await tienda();
    await enNegocio(db, g, async () => {
      const { id } = await elMedio(db, "Plin");
      for (const [sql, datos] of [
        ["select tesoreria.marcar_medio_usado($1)", [id]],
        [
          "insert into tesoreria.uso_de_medio (tenant_id, id, medio_id) values (nucleo.tenant_actual(), gen_random_uuid(), $1)",
          [id],
        ],
      ] as const)
        assert.equal(await codigoDeError(db, sql, [...datos]), "42501", sql);
    });
  });

  it("RF-CAJ-01: un cobro hecho sin red con Plin se acepta aunque hoy esté apagado; con uno eliminado, no (CV043)", async () => {
    const g = await tienda();
    const { yape, plin } = await enNegocio(db, g, async () => ({
      yape: await elMedio(db, "Yape"),
      plin: await elMedio(db, "Plin"),
    }));
    await poner(g, "Plin", "inactivo");
    await poner(g, "Yape", "eliminado");
    await enNegocio(db, g, async () => {
      assert.deepEqual(await usar(plin.id), [{ nombre: "Plin", destino: "cuenta" }]);
      assert.isFalse((await elMedio(db, "Plin")).prendido);
      assert.equal(
        await codigoDeError(db, "select tesoreria.cobro_de_prueba($1)", [yape.id]),
        "CV043",
      );
    });
  });
});
