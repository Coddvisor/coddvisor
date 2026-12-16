// RF-CAJ-01 y RNF-CFG-01: con qué medios de cobro nace un negocio. Son un dato
// de su país y de su plan: aquí el país y los planes son de prueba.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import {
  enNegocio,
  enPersona,
  integrante,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";
import { DE_FABRICA, guardados, medioDeFabrica, sembrar } from "./tesoreria.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await medioDeFabrica(db);
});
afterAll(async () => {
  await db.close();
});

const TRES = ["Efectivo caja activo", "Yape cuenta activo", "Plin cuenta activo"];

/** Un negocio con un plan propio vigente, en vez del de fábrica. */
async function conPlan(plan: string): Promise<Negocio> {
  const g = await negocioNuevo(db);
  await db.query(
    "insert into configuracion.plan (codigo, clave_de_texto) values ($1, 'prueba') on conflict do nothing",
    [plan],
  );
  await db.query(
    `insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde)
     values ($1, gen_random_uuid(), $2, now() - interval '1 hour')`,
    [g.negocio, plan],
  );
  return g;
}

describe("RF-CAJ-01: con qué medios nace un negocio", () => {
  it("RF-CAJ-01: una tienda nueva tiene efectivo, Yape y Plin prendidos, en ese orden, y la versión 1", async () => {
    const g = await negocioNuevo(db);
    assert.equal(await enNegocio(db, g, () => sembrar(db)), 1);
    assert.deepEqual(await guardados(db, g.negocio), TRES);
    const r = await db.query<{ n: number; efectivo: string }>(
      `select count(*)::int as n, min(nombre) filter (where esta_siempre and permite_vuelto) as efectivo
         from tesoreria.medio_de_cobro
        where tenant_id = $1 and not requiere_numero_de_operacion and por_confirmar_desde is null`,
      [g.negocio],
    );
    assert.deepEqual(r.rows, [{ n: 3, efectivo: "Efectivo" }]);
  });

  it("RF-CAJ-01: los medios nacen en la misma transacción que abre el negocio", async () => {
    const cuenta = await cuentaDePrueba(db);
    const negocio = await enPersona(db, cuenta, async () => {
      const r = await db.query<{ n: string }>(
        "select identidad.abrir_negocio(gen_random_uuid(), 'N', '1', 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
      );
      await sembrar(db);
      return r.rows[0]?.n as string;
    });
    assert.deepEqual(await guardados(db, negocio), TRES);
  });

  it("RF-CAJ-01: sembrar dos veces no duplica, no cambia la versión ni deshace lo que cambió el dueño", async () => {
    const g = await negocioNuevo(db);
    await enNegocio(db, g, () => sembrar(db));
    await db.query(
      "update tesoreria.medio_de_cobro set estado = 'inactivo' where tenant_id = $1 and nombre = 'Plin'",
      [g.negocio],
    );
    assert.equal(await enNegocio(db, g, () => sembrar(db)), 1);
    assert.deepEqual(await guardados(db, g.negocio), [...TRES.slice(0, 2), "Plin cuenta inactivo"]);
    const libro = await db.query<{ n: number }>(
      "select count(*)::int as n from tesoreria.cambio_de_medios where tenant_id = $1",
      [g.negocio],
    );
    assert.equal(libro.rows[0]?.n, 3);
  });

  it("RF-CAJ-01: un negocio que ya existía recibe los suyos aunque lo abra primero quien no es dueño", async () => {
    const g = await negocioNuevo(db);
    const vendedor = await integrante(db, g, "vendedor");
    await enNegocio(db, g, () => sembrar(db), vendedor);
    assert.deepEqual(await guardados(db, g.negocio), TRES);
  });

  it("RF-CAJ-01: sin un negocio abierto por el portero, no se siembra nada (CV090)", async () => {
    const error = await enPersona(db, await cuentaDePrueba(db), () =>
      codigoDeError(db, "select tesoreria.sembrar_medios()"),
    );
    assert.equal(error, "CV090");
  });
});

describe("RNF-CFG-01: los medios de fábrica son un dato del país y del plan", () => {
  it("RF-CAJ-01: «Transferencia» agregada a un plan llega a los negocios que se siembran después, y no a los de antes", async () => {
    await db.exec(
      "insert into configuracion.plan (codigo, clave_de_texto) values ('con_ruc', 'prueba')",
    );
    await medioDeFabrica(db, DE_FABRICA, { plan: "con_ruc" });
    const antes = await conPlan("con_ruc");
    await enNegocio(db, antes, () => sembrar(db));
    await medioDeFabrica(db, [{ nombre: "Transferencia", orden: 4 }], {
      plan: "con_ruc",
      desde: "2020-01-01T00:00:00Z",
    });
    const despues = await conPlan("con_ruc");
    const delGratis = await negocioNuevo(db);
    for (const g of [antes, despues, delGratis]) await enNegocio(db, g, () => sembrar(db));
    assert.deepEqual(await guardados(db, antes.negocio), TRES);
    assert.deepEqual(await guardados(db, despues.negocio), [
      ...TRES,
      "Transferencia cuenta activo",
    ]);
    assert.deepEqual(await guardados(db, delGratis.negocio), TRES);
  });

  it("RNF-CFG-01: quitar un medio de un plan es una fila con su fecha, y una fecha que no llegó todavía no rige", async () => {
    await db.exec(
      "insert into configuracion.plan (codigo, clave_de_texto) values ('sin_plin', 'prueba')",
    );
    await medioDeFabrica(db, DE_FABRICA, { plan: "sin_plin" });
    const quitar = { nombre: "Plin", orden: 3, estado: "inactivo" };
    await medioDeFabrica(db, [quitar], { plan: "sin_plin", desde: "2100-01-01T00:00:00Z" });
    const hoy = await conPlan("sin_plin");
    await enNegocio(db, hoy, () => sembrar(db));
    assert.deepEqual(await guardados(db, hoy.negocio), TRES);
    await medioDeFabrica(db, [quitar], { plan: "sin_plin", desde: "2020-01-01T00:00:00Z" });
    const despues = await conPlan("sin_plin");
    await enNegocio(db, despues, () => sembrar(db));
    assert.deepEqual(await guardados(db, despues.negocio), TRES.slice(0, 2));
  });

  it("RNF-CFG-01: un plan sin medios propios toma los del plan de fábrica", async () => {
    const g = await conPlan("sin_lista");
    await enNegocio(db, g, () => sembrar(db));
    assert.deepEqual(await guardados(db, g.negocio), TRES);
  });

  it("RNF-CFG-01: otro país siembra los suyos sin tocar el programa, y uno sin medios no deja el negocio a medias (CV125)", async () => {
    const abrir = (pais: string) =>
      enPersona(db, g.cuenta, async () => {
        const r = await db.query<{ n: string }>(
          "select identidad.abrir_negocio(gen_random_uuid(), 'N', '1', $1, 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
          [pais],
        );
        await sembrar(db);
        return r.rows[0]?.n as string;
      });
    const g = await negocioNuevo(db);
    await medioDeFabrica(
      db,
      [
        { nombre: "Cash", orden: 2, destino: "caja", siempreEsta: true },
        { nombre: "Wallet", orden: 1, destino: "aplicativo" },
      ],
      { pais: "XB" },
    );
    assert.deepEqual(await guardados(db, await abrir("XB")), [
      "Wallet aplicativo activo",
      "Cash caja activo",
    ]);
    const cuantos = async () =>
      (await db.query<{ n: number }>("select count(*)::int as n from nucleo.tenant")).rows[0]?.n;
    const antes = await cuantos();
    try {
      await abrir("XC");
      assert.fail("se abrió sin medios");
    } catch (e) {
      assert.equal((e as { code?: string }).code, "CV125");
    }
    assert.equal(await cuantos(), antes);
  });
});
