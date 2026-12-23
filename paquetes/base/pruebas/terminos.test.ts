// R21 de Talento, T19 a T24 (RF-TAL-34): aceptar los términos por su puerta, la
// persona y el negocio, y el freno que pide haberlos aceptado. Las versiones se
// siembran solo aquí (decisión 8 del plan): las de verdad llegan con los textos
// del abogado, y ese día postular y publicar llaman al freno (T101 y T102).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, cuentaDePrueba } from "./apoyo.ts";
import {
  enNegocio,
  enPersona,
  integrante,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";
import { paisNuevo, sembrarVersion } from "./terminos-apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

interface Aceptacion {
  id: string;
  numero: number;
  aceptadoEn: string;
}
const DE_PERSONA = "select empleo.aceptar_terminos_de_persona($1, $2, $3) as a";
const DEL_NEGOCIO = "select empleo.aceptar_terminos_del_negocio($1, $2, $3) as a";

async function aceptar(sql: string, pais: string, numero: number, op: string): Promise<Aceptacion> {
  const r = await db.query<{ a: Aceptacion }>(sql, [op, pais, numero]);
  assert.isDefined(r.rows[0]?.a);
  return r.rows[0]?.a as Aceptacion;
}
const aceptaPersona = (cuenta: string, pais: string, numero: number, op = crypto.randomUUID()) =>
  enPersona(db, cuenta, () => aceptar(DE_PERSONA, pais, numero, op));
const aceptaNegocio = (
  g: Negocio,
  pais: string,
  numero: number,
  op = crypto.randomUUID(),
  cuenta = g.cuenta,
) => enNegocio(db, g, () => aceptar(DEL_NEGOCIO, pais, numero, op), cuenta);

/** El código y el detalle con que se rechaza un pedido, o null si pasó. */
async function rechazo(
  pedido: () => Promise<unknown>,
): Promise<{ codigo: string; detalle: string } | null> {
  try {
    await pedido();
    return null;
  } catch (e) {
    const { code, detail } = e as { code?: unknown; detail?: unknown };
    if (typeof code !== "string") throw e;
    return { codigo: code, detalle: typeof detail === "string" ? detail : "" };
  }
}

const aceptacionesDe = async (cuenta: string, pais: string) =>
  (
    await db.query<{ id: string; numero: number }>(
      `select a.id, v.numero from empleo.terminos_aceptados a
         join empleo.terminos_version v on v.id = a.terminos_version_id
        where a.cuenta_id = $1 and v.pais_codigo = $2 order by v.numero`,
      [cuenta, pais],
    )
  ).rows;
const aceptacionesDelNegocio = async (g: Negocio, pais: string) =>
  (
    await db.query<{ id: string; numero: number; quien: string }>(
      `select a.id, v.numero, a.creado_por as quien from empleo.terminos_aceptados_por_negocio a
         join empleo.terminos_version v on v.id = a.terminos_version_id
        where a.tenant_id = $1 and v.pais_codigo = $2 order by v.numero`,
      [g.negocio, pais],
    )
  ).rows;

describe("RF-TAL-34: la persona acepta su parte", () => {
  it("RF-TAL-34: queda quién aceptó, qué versión y cuándo", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-1 day" });
    const cuenta = await cuentaDePrueba(db);
    const antes = Date.now() - 60_000;
    const a = await aceptaPersona(cuenta, pais, 1);
    assert.strictEqual(a.numero, 1);
    assert.isAtLeast(Date.parse(a.aceptadoEn), antes);
    assert.deepStrictEqual(await aceptacionesDe(cuenta, pais), [{ id: a.id, numero: 1 }]);
  });

  it("RF-TAL-34: aceptar una versión que no rige se rechaza, y el detalle dice la que rige", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-30 days" });
    await sembrarVersion(db, { parte: "persona", pais, numero: 2, desde: "-1 day" });
    await sembrarVersion(db, { parte: "persona", pais, numero: 3, desde: "9 days" });
    const cuenta = await cuentaDePrueba(db);
    for (const numero of [1, 3, 4])
      assert.deepStrictEqual(
        await rechazo(() => aceptaPersona(cuenta, pais, numero)),
        { codigo: "CV194", detalle: "2" },
        `aceptó la versión ${numero}`,
      );
    assert.isEmpty(await aceptacionesDe(cuenta, pais));
  });

  it("RF-TAL-34: sin una versión que rija no hay qué aceptar", async () => {
    const pais = paisNuevo();
    const cuenta = await cuentaDePrueba(db);
    const sinNada = await rechazo(() => aceptaPersona(cuenta, pais, 1));
    assert.strictEqual(sinNada?.codigo, "CV070");
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "5 days" });
    const futura = await rechazo(() => aceptaPersona(cuenta, pais, 1));
    assert.strictEqual(futura?.codigo, "CV070");
  });

  it("RF-TAL-34: aceptar dos veces, con el mismo op_id o con otro, deja una fila y responde la misma aceptación", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-1 day" });
    const cuenta = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    const primera = await aceptaPersona(cuenta, pais, 1, op);
    assert.deepStrictEqual(await aceptaPersona(cuenta, pais, 1, op), primera);
    assert.deepStrictEqual(await aceptaPersona(cuenta, pais, 1), primera);
    assert.lengthOf(await aceptacionesDe(cuenta, pais), 1);
  });

  it("RF-TAL-34: el mismo op_id, después de que esa versión dejó de regir, responde lo que ya hizo", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    const cuenta = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    const primera = await aceptaPersona(cuenta, pais, 1, op);
    await sembrarVersion(db, { parte: "persona", pais, numero: 2, desde: "-1 second" });
    assert.deepStrictEqual(await aceptaPersona(cuenta, pais, 1, op), primera);
    // Con otro op_id es un pedido nuevo: la 1 ya no rige.
    const nuevo = await rechazo(() => aceptaPersona(cuenta, pais, 1));
    assert.strictEqual(nuevo?.codigo, "CV194");
  });

  it("RF-TAL-34: el mismo op_id con otra versión se rechaza, y sin op_id no se acepta", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-1 day" });
    const cuenta = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    await aceptaPersona(cuenta, pais, 1, op);
    assert.strictEqual((await rechazo(() => aceptaPersona(cuenta, pais, 2, op)))?.codigo, "CV051");
    const sinOp = await rechazo(() =>
      enPersona(db, cuenta, () => db.query(DE_PERSONA, [null, pais, 1])),
    );
    assert.strictEqual(sinOp?.codigo, "22004");
  });

  it("RF-TAL-34: una persona ve solo lo que aceptó ella, y no lo escribe sin la puerta", async () => {
    const pais = paisNuevo();
    const v = await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-1 day" });
    const una = await cuentaDePrueba(db);
    const otra = await cuentaDePrueba(db);
    await aceptaPersona(una, pais, 1);
    const vistas = await enPersona(db, otra, () =>
      db.query("select 1 from empleo.terminos_aceptados where terminos_version_id = $1", [v]),
    );
    assert.isEmpty(vistas.rows);
    const directo = await rechazo(() =>
      enPersona(db, otra, () =>
        db.query(
          `insert into empleo.terminos_aceptados (id, cuenta_id, terminos_version_id, parte, version_vigente_desde)
             select gen_random_uuid(), $1, v.id, v.parte, v.vigente_desde from empleo.terminos_version v where v.id = $2`,
          [otra, v],
        ),
      ),
    );
    assert.strictEqual(directo?.codigo, "42501");
  });
});

describe("RF-TAL-34: el negocio acepta la suya, una vez por negocio", () => {
  it("RF-TAL-34: la acepta quien publica por él, y queda quién", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    const g = await negocioNuevo(db);
    const encargada = await integrante(db, g, "encargado");
    const a = await aceptaNegocio(g, pais, 1, crypto.randomUUID(), encargada);
    assert.deepStrictEqual(await aceptacionesDelNegocio(g, pais), [
      { id: a.id, numero: 1, quien: encargada },
    ]);
  });

  it("RF-TAL-34: un integrante sin permiso de publicar no acepta por el negocio", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    const g = await negocioNuevo(db);
    const quienVende = await integrante(db, g, "vendedor");
    const r = await rechazo(() => aceptaNegocio(g, pais, 1, crypto.randomUUID(), quienVende));
    assert.strictEqual(r?.codigo, "CV044");
    assert.isEmpty(await aceptacionesDelNegocio(g, pais));
  });

  it("RF-TAL-34: aceptar otra vez, la misma persona u otra del negocio, responde la primera aceptación", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    const g = await negocioNuevo(db);
    const otra = await integrante(db, g, "encargado");
    const op = crypto.randomUUID();
    const primera = await aceptaNegocio(g, pais, 1, op);
    assert.deepStrictEqual(await aceptaNegocio(g, pais, 1, op), primera);
    assert.deepStrictEqual(
      await aceptaNegocio(g, pais, 1, crypto.randomUUID(), otra),
      primera,
      "la segunda persona dejó otra aceptación",
    );
    assert.deepStrictEqual(await aceptacionesDelNegocio(g, pais), [
      { id: primera.id, numero: 1, quien: g.cuenta },
    ]);
  });

  it("RF-TAL-34: aceptar una versión que no rige se rechaza; el mismo op_id de antes, no", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-9 days" });
    const g = await negocioNuevo(db);
    const op = crypto.randomUUID();
    const primera = await aceptaNegocio(g, pais, 1, op);
    await sembrarVersion(db, { parte: "negocio", pais, numero: 2, desde: "-1 second" });
    assert.deepStrictEqual(await aceptaNegocio(g, pais, 1, op), primera);
    assert.deepStrictEqual(await rechazo(() => aceptaNegocio(g, pais, 1)), {
      codigo: "CV194",
      detalle: "2",
    });
    assert.strictEqual((await rechazo(() => aceptaNegocio(g, pais, 2, op)))?.codigo, "CV051");
  });

  it("RF-TAL-34: un negocio no ve lo que aceptó otro", async () => {
    const pais = paisNuevo();
    const v = await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    const uno = await negocioNuevo(db);
    const otro = await negocioNuevo(db);
    await aceptaNegocio(uno, pais, 1);
    const vistas = await enNegocio(db, otro, () =>
      db.query(
        "select 1 from empleo.terminos_aceptados_por_negocio where terminos_version_id = $1",
        [v],
      ),
    );
    assert.isEmpty(vistas.rows);
  });
});
