// R21 de Talento, T19 a T24 (RF-TAL-34): aceptar los términos por su puerta, la
// persona y el negocio, y el freno que pide haberlos aceptado. Las versiones se
// siembran solo aquí (decisión 8 del plan): las de verdad llegan con los textos
// del abogado, y ese día postular y publicar llaman al freno (T101 y T102).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, cuentaDePrueba } from "./apoyo.ts";
import { enNegocio, enPersona, integrante, type Negocio, sembrarTalento } from "./talento.ts";
import { negocioEn, type Parte, paisNuevo, sembrarVersion } from "./terminos-apoyo.ts";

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
    const g = await negocioEn(db, pais);
    const encargada = await integrante(db, g, "encargado");
    const a = await aceptaNegocio(g, pais, 1, crypto.randomUUID(), encargada);
    assert.deepStrictEqual(await aceptacionesDelNegocio(g, pais), [
      { id: a.id, numero: 1, quien: encargada },
    ]);
  });

  it("RF-TAL-34: un integrante sin permiso de publicar no acepta por el negocio", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    const g = await negocioEn(db, pais);
    const quienVende = await integrante(db, g, "vendedor");
    const r = await rechazo(() => aceptaNegocio(g, pais, 1, crypto.randomUUID(), quienVende));
    assert.strictEqual(r?.codigo, "CV044");
    assert.isEmpty(await aceptacionesDelNegocio(g, pais));
  });

  it("RF-TAL-34: aceptar otra vez, la misma persona u otra del negocio, responde la primera aceptación", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    const g = await negocioEn(db, pais);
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
    const g = await negocioEn(db, pais);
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

  it("RF-TAL-34: un negocio acepta los del país de su empresa, no los de otro", async () => {
    const pais = paisNuevo();
    const otro = paisNuevo();
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    await sembrarVersion(db, { parte: "negocio", pais: otro, numero: 1, desde: "-1 day" });
    const g = await negocioEn(db, pais);
    assert.strictEqual((await rechazo(() => aceptaNegocio(g, otro, 1)))?.codigo, "22023");
    assert.isEmpty(await aceptacionesDelNegocio(g, otro));
    await aceptaNegocio(g, pais, 1);
  });

  it("RF-TAL-34: un negocio no ve lo que aceptó otro", async () => {
    const pais = paisNuevo();
    const v = await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    const uno = await negocioEn(db, pais);
    const otro = await negocioEn(db, pais);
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
/** El freno, llamado como lo llamarán postular y publicar: con el rol de las puertas y el contexto del portero. */
async function exigir(parte: Parte, pais: string): Promise<void> {
  await db.exec("reset role; set local role coddvisor_puertas_empleo");
  await db.query("select empleo.exigir_terminos($1, $2)", [parte, pais]);
}
const frenaAPersona = (cuenta: string, pais: string) =>
  rechazo(() => enPersona(db, cuenta, () => exigir("persona", pais)));
const frenaAlNegocio = (g: Negocio, pais: string, cuenta = g.cuenta) =>
  rechazo(() => enNegocio(db, g, () => exigir("negocio", pais), cuenta));

describe("RF-TAL-34: el freno pide haber aceptado el último cambio de fondo", () => {
  it("RF-TAL-34: sin aceptación sale su código, con la versión que rige; con ella, pasa", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    const cuenta = await cuentaDePrueba(db);
    assert.deepStrictEqual(await frenaAPersona(cuenta, pais), { codigo: "CV193", detalle: "1" });
    await aceptaPersona(cuenta, pais, 1);
    assert.isNull(await frenaAPersona(cuenta, pais));
    // Lo que aceptó una persona no vale para otra.
    const otra = await cuentaDePrueba(db);
    assert.strictEqual((await frenaAPersona(otra, pais))?.codigo, "CV193");
  });

  it("RF-TAL-34: un cambio de fondo que ya rige se pide otra vez; una corrección, no; una futura, todavía no", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    const cuenta = await cuentaDePrueba(db);
    await aceptaPersona(cuenta, pais, 1);
    await sembrarVersion(db, {
      parte: "persona",
      pais,
      numero: 2,
      desde: "-8 days",
      deFondo: false,
    });
    assert.isNull(await frenaAPersona(cuenta, pais), "una corrección pidió aceptar otra vez");
    await sembrarVersion(db, { parte: "persona", pais, numero: 3, desde: "-7 days" });
    assert.deepStrictEqual(await frenaAPersona(cuenta, pais), { codigo: "CV193", detalle: "3" });
    await aceptaPersona(cuenta, pais, 3);
    await sembrarVersion(db, { parte: "persona", pais, numero: 4, desde: "7 days" });
    assert.isNull(await frenaAPersona(cuenta, pais), "se pidió antes de que rija");
  });

  it("RF-TAL-34: aceptar una corrección posterior vale por el cambio de fondo de antes", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    await sembrarVersion(db, {
      parte: "persona",
      pais,
      numero: 2,
      desde: "-8 days",
      deFondo: false,
    });
    const cuenta = await cuentaDePrueba(db);
    assert.deepStrictEqual(await frenaAPersona(cuenta, pais), { codigo: "CV193", detalle: "2" });
    await aceptaPersona(cuenta, pais, 2);
    assert.isNull(await frenaAPersona(cuenta, pais));
  });

  it("RF-TAL-34: una corrección no tapa al cambio de fondo que espera, ni vale por él", async () => {
    // El orden de la serie obliga a que lo cargado después rija después: la
    // corrección entra antes que el cambio de fondo, y este espera su fecha.
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    await sembrarVersion(db, {
      parte: "persona",
      pais,
      numero: 2,
      desde: "-8 days",
      deFondo: false,
    });
    const cuenta = await cuentaDePrueba(db);
    await aceptaPersona(cuenta, pais, 2);
    await sembrarVersion(db, { parte: "persona", pais, numero: 3, desde: "-1 hour" });
    await sembrarVersion(db, {
      parte: "persona",
      pais,
      numero: 4,
      desde: "-1 minute",
      deFondo: false,
    });
    assert.deepStrictEqual(
      await frenaAPersona(cuenta, pais),
      { codigo: "CV193", detalle: "4" },
      "la corrección de después tapó el cambio de fondo",
    );
    await aceptaPersona(cuenta, pais, 4);
    assert.isNull(await frenaAPersona(cuenta, pais));
  });

  it("RF-TAL-34: un cambio de fondo solo en la parte del negocio no se le pide a la persona", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-9 days" });
    const cuenta = await cuentaDePrueba(db);
    const g = await negocioEn(db, pais);
    await aceptaPersona(cuenta, pais, 1);
    await aceptaNegocio(g, pais, 1);
    assert.isNull(await frenaAlNegocio(g, pais));
    await sembrarVersion(db, { parte: "negocio", pais, numero: 2, desde: "-1 hour" });
    assert.isNull(await frenaAPersona(cuenta, pais), "se le pidió a la persona");
    assert.deepStrictEqual(await frenaAlNegocio(g, pais), { codigo: "CV193", detalle: "2" });
  });

  it("RF-TAL-34: lo que aceptó el negocio vale para otro integrante, y no para otro negocio", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-9 days" });
    const g = await negocioEn(db, pais);
    const otra = await integrante(db, g, "encargado");
    await aceptaNegocio(g, pais, 1);
    assert.isNull(await frenaAlNegocio(g, pais, otra));
    const ajeno = await negocioEn(db, pais);
    assert.strictEqual((await frenaAlNegocio(ajeno, pais))?.codigo, "CV193");
    // Y lo que la dueña aceptó como negocio no vale por su parte de persona.
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    assert.strictEqual((await frenaAPersona(g.cuenta, pais))?.codigo, "CV193");
  });

  it("RF-TAL-34: una versión que ya no está activa no se pide ni vale", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    const antigua = await cuentaDePrueba(db);
    await aceptaPersona(antigua, pais, 1);
    const dos = await sembrarVersion(db, { parte: "persona", pais, numero: 2, desde: "-1 hour" });
    const nueva = await cuentaDePrueba(db);
    await aceptaPersona(nueva, pais, 2);
    await db.query("update empleo.terminos_version set estado = 'eliminado' where id = $1", [dos]);
    assert.isNull(await frenaAPersona(antigua, pais), "se pidió una versión retirada");
    assert.deepStrictEqual(
      await frenaAPersona(nueva, pais),
      { codigo: "CV193", detalle: "1" },
      "valió haber aceptado una versión retirada",
    );
  });

  it("RF-TAL-34: desactivar un cambio de fondo ya corregido no lo pierde, ni desconoce a quien lo aceptó", async () => {
    // La 2 trae el cambio de fondo, la 3 le corrige una errata y rige. Después
    // se desactiva la 2, que es lo natural con un texto que tenía una errata.
    for (const parte of ["persona", "negocio"] as const) {
      const pais = paisNuevo();
      const conLaUna = await negocioEn(db, pais);
      const conLaDos = await negocioEn(db, pais);
      const acepta = (g: Negocio, numero: number) =>
        parte === "persona"
          ? aceptaPersona(g.cuenta, pais, numero)
          : aceptaNegocio(g, pais, numero);
      const frena = (g: Negocio) =>
        parte === "persona" ? frenaAPersona(g.cuenta, pais) : frenaAlNegocio(g, pais);
      await sembrarVersion(db, { parte, pais, numero: 1, desde: "-9 days" });
      await acepta(conLaUna, 1);
      const dos = await sembrarVersion(db, { parte, pais, numero: 2, desde: "-2 hours" });
      await acepta(conLaDos, 2);
      await sembrarVersion(db, { parte, pais, numero: 3, desde: "-1 hour", deFondo: false });
      await db.query("update empleo.terminos_version set estado = 'inactivo' where id = $1", [dos]);
      assert.deepStrictEqual(
        await frena(conLaUna),
        { codigo: "CV193", detalle: "3" },
        `${parte}: pasó sin aceptar el cambio de fondo`,
      );
      assert.isNull(await frena(conLaDos), `${parte}: se le pidió otra vez lo que ya aceptó`);
    }
  });

  it("RF-TAL-34: sin una versión que rija, el freno no deja pasar", async () => {
    const cuenta = await cuentaDePrueba(db);
    assert.strictEqual((await frenaAPersona(cuenta, paisNuevo()))?.codigo, "CV070");
  });

  it("RF-TAL-34: el freno no lo ejecuta la aplicación, y todavía no lo llama nadie", async () => {
    const cuenta = await cuentaDePrueba(db);
    const directo = await rechazo(() =>
      enPersona(db, cuenta, () => db.query("select empleo.exigir_terminos('persona', 'ZZ')")),
    );
    assert.strictEqual(directo?.codigo, "42501");
    // Decisión 8: llega con los textos (T101 y T102). Encendido antes, nadie
    // podría postular ni publicar.
    const quienes = await db.query<{ f: string }>(
      `select p.oid::regproc::text as f from pg_catalog.pg_proc p
        where p.prosrc like '%empleo.exigir_terminos(%' order by 1`,
    );
    assert.deepStrictEqual(quienes.rows, []);
  });
});

describe("RF-TAL-34: la pantalla sabe si tiene que pedirlos", () => {
  interface Estado {
    vigente: { numero: number; vigenteDesde: string } | null;
    alDia: boolean;
  }
  const lee = async (sql: string, pais: string) =>
    (await db.query<{ e: Estado }>(sql, [pais])).rows[0]?.e;
  const dePersona = (cuenta: string, pais: string) =>
    enPersona(db, cuenta, () => lee("select empleo.mis_terminos($1) as e", pais));
  const delNegocio = (g: Negocio, pais: string, cuenta = g.cuenta) =>
    enNegocio(db, g, () => lee("select empleo.terminos_de_mi_negocio($1) as e", pais), cuenta);

  it("RF-TAL-34: dice la versión que rige y si está al día, igual que el freno", async () => {
    const pais = paisNuevo();
    const cuenta = await cuentaDePrueba(db);
    assert.deepStrictEqual(await dePersona(cuenta, pais), { vigente: null, alDia: false });
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    const antes = await dePersona(cuenta, pais);
    assert.strictEqual(antes?.vigente?.numero, 1);
    assert.isFalse(antes?.alDia);
    await aceptaPersona(cuenta, pais, 1);
    assert.isTrue((await dePersona(cuenta, pais))?.alDia);
    // Una corrección cambia la que rige, y no hay nada que volver a pedir.
    await sembrarVersion(db, {
      parte: "persona",
      pais,
      numero: 2,
      desde: "-1 day",
      deFondo: false,
    });
    const corregida = await dePersona(cuenta, pais);
    assert.strictEqual(corregida?.vigente?.numero, 2);
    assert.isTrue(corregida?.alDia);
    assert.isNull(await frenaAPersona(cuenta, pais));
    await sembrarVersion(db, { parte: "persona", pais, numero: 3, desde: "-1 hour" });
    assert.isFalse((await dePersona(cuenta, pais))?.alDia);
  });

  it("RF-TAL-34: la del negocio la lee quien puede publicar, y es la misma para todos", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    const g = await negocioEn(db, pais);
    const encargada = await integrante(db, g, "encargado");
    const quienVende = await integrante(db, g, "vendedor");
    assert.isFalse((await delNegocio(g, pais))?.alDia);
    await aceptaNegocio(g, pais, 1);
    assert.isTrue((await delNegocio(g, pais, encargada))?.alDia);
    assert.strictEqual(
      (await rechazo(() => delNegocio(g, pais, quienVende)))?.codigo,
      "CV044",
      "la leyó quien no puede publicar",
    );
    assert.isFalse((await delNegocio(await negocioEn(db, pais), pais))?.alDia);
  });
});
