// R21 de Talento, T16 a T18 (RF-TAL-34): lo que las tablas de los términos no
// dejan existir. Cada prueba escribe directo en la tabla, como el dueño de la
// base y sin pasar por ninguna puerta: lo que la tabla acepta así, lo acepta de
// una migración mal escrita y de cualquier puerta futura.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoSuperusuario, cuentaDePrueba } from "./apoyo.ts";
import { enNegocio, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";
import { cargarVersion, huellaDe, paisNuevo, sembrarVersion } from "./terminos-apoyo.ts";

let db: PGlite;
let g: Negocio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  g = await negocioNuevo(db);
});
afterAll(async () => {
  await db.close();
});

/** Corre una sentencia como dueño de la base en una transacción que se deshace, y devuelve su código de error. */
async function intentar(sql: string, params: unknown[] = []): Promise<string | null> {
  await db.exec("begin");
  try {
    return await codigoDeError(db, sql, params);
  } finally {
    await db.exec("rollback");
  }
}

const ACEPTAR_PERSONA = `insert into empleo.terminos_aceptados
    (id, cuenta_id, terminos_version_id, parte, version_vigente_desde)
  select nucleo.uuid_nuevo(), $1, v.id, 'persona', v.vigente_desde
    from empleo.terminos_version v where v.id = $2`;
const ACEPTAR_NEGOCIO = `insert into empleo.terminos_aceptados_por_negocio
    (tenant_id, id, terminos_version_id, parte, version_vigente_desde)
  select $1, nucleo.uuid_nuevo(), v.id, 'negocio', v.vigente_desde
    from empleo.terminos_version v where v.id = $2`;

/** Lo mismo que intentar, con el negocio abierto por el portero: así la base sabe quién acepta. */
function intentarEnElNegocio(sql: string, params: unknown[]): Promise<string | null> {
  return enNegocio(db, g, async () => {
    await comoSuperusuario(db);
    return codigoDeError(db, sql, params);
  });
}

describe("RF-TAL-34: una serie de versiones no se desordena", () => {
  it("RF-TAL-34: una versión 1 que no es de fondo no existe", async () => {
    const pais = paisNuevo();
    const codigo = await intentar(
      ...cargarVersion({ parte: "persona", pais, numero: 1, desde: "-1 day", deFondo: false }),
    );
    assert.strictEqual(codigo, "23514", "la tabla aceptó una versión 1 que no es de fondo");
  });

  it("RF-TAL-34: una serie empieza en la versión 1 y no se salta un número", async () => {
    const pais = paisNuevo();
    const dos = cargarVersion({ parte: "persona", pais, numero: 2, desde: "-1 day" });
    assert.strictEqual(await intentar(...dos), "23514", "una serie empezó en la versión 2");
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    const tres = cargarVersion({ parte: "persona", pais, numero: 3, desde: "-1 day" });
    assert.strictEqual(await intentar(...tres), "23514", "una serie saltó de la 1 a la 3");
    assert.isNull(await intentar(...dos), "la tabla rechazó la versión que sigue");
  });

  it("RF-TAL-34: una versión nueva rige después de todas las anteriores de su serie", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-30 days" });
    await sembrarVersion(db, { parte: "persona", pais, numero: 2, desde: "10 days" });
    for (const desde of ["-40 days", "-1 day"]) {
      const codigo = await intentar(...cargarVersion({ parte: "persona", pais, numero: 3, desde }));
      assert.strictEqual(codigo, "23514", `la versión 3 rige antes que la 2 (${desde})`);
    }
    const misma = await intentar(
      `insert into empleo.terminos_version (id, parte, pais_codigo, numero, vigente_desde, es_de_fondo, huella)
         select nucleo.uuid_nuevo(), v.parte, v.pais_codigo, 3, v.vigente_desde, false, $2
           from empleo.terminos_version v where v.pais_codigo = $1 and v.numero = 2`,
      [pais, huellaDe("la misma fecha")],
    );
    assert.strictEqual(misma, "23514", "dos versiones de la serie rigen desde el mismo instante");
    const despues = cargarVersion({ parte: "persona", pais, numero: 3, desde: "11 days" });
    assert.isNull(await intentar(...despues), "la tabla rechazó una versión en orden");
  });

  it("RF-TAL-34: cada parte y cada país llevan su propia serie", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "5 days" });
    const negocio = cargarVersion({ parte: "negocio", pais, numero: 1, desde: "-5 days" });
    assert.isNull(await intentar(...negocio), "la parte del negocio esperó a la de la persona");
    const otro = cargarVersion({
      parte: "persona",
      pais: paisNuevo(),
      numero: 1,
      desde: "-5 days",
    });
    assert.isNull(await intentar(...otro), "un país esperó al otro");
  });

  it("RF-TAL-34: una parte, un país, un número o una huella sin su forma no entran", async () => {
    const pais = paisNuevo();
    const buena = { parte: "persona", pais, numero: 1, desde: "-1 day" } as const;
    for (const mala of [
      { ...buena, parte: "equipo" as "persona" },
      { ...buena, pais: "pe" },
      { ...buena, numero: 0 },
      { ...buena, huella: "no es una huella" },
    ])
      assert.strictEqual(await intentar(...cargarVersion(mala)), "23514", JSON.stringify(mala));
    assert.isNull(await intentar(...cargarVersion(buena)));
  });
});

describe("RF-TAL-34: la fecha de una versión es una fecha", () => {
  it("RF-TAL-34: ninguna versión rige desde siempre ni desde nunca", async () => {
    // Con «desde siempre» los catálogos públicos responderían un error para todo
    // país, y con «desde nunca» ninguna versión podría seguirla.
    for (const cuando of ["infinity", "-infinity"])
      assert.strictEqual(
        await intentar(
          `insert into empleo.terminos_version (id, parte, pais_codigo, numero, vigente_desde, es_de_fondo, huella)
             values (nucleo.uuid_nuevo(), 'persona', $1, 1, $2::timestamptz, true, $3)`,
          [paisNuevo(), cuando, huellaDe("x")],
        ),
        "23514",
        cuando,
      );
  });
});

describe("RF-TAL-34: una versión no cambia después de nacer", () => {
  it("RF-TAL-34: solo su estado cambia, y no se borra", async () => {
    const pais = paisNuevo();
    await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    const id = await sembrarVersion(db, { parte: "persona", pais, numero: 2, desde: "-3 days" });
    const cambios = [
      "vigente_desde = vigente_desde - interval '1 day'",
      "es_de_fondo = false",
      `huella = '${huellaDe("otro texto")}'`,
      "numero = 7",
      "parte = 'negocio'",
      `pais_codigo = '${paisNuevo()}'`,
      "id = nucleo.uuid_nuevo()",
      "creado_en = now() - interval '1 year'",
    ];
    for (const cambio of cambios)
      assert.strictEqual(
        await intentar(`update empleo.terminos_version set ${cambio} where id = $1`, [id]),
        "CV002",
        `la versión cambió: ${cambio}`,
      );
    const estado = "update empleo.terminos_version set estado = 'inactivo' where id = $1";
    assert.isNull(await intentar(estado, [id]), "el estado de una versión sí cambia");
    assert.strictEqual(
      await intentar("delete from empleo.terminos_version where id = $1", [id]),
      "CV033",
    );
  });

  it("RF-TAL-34: que no cambie lo cuida un disparador siempre encendido; el orden, solo al cargar", async () => {
    const r = await db.query<{ nombre: string; habilitado: string }>(
      `select t.tgname as nombre, t.tgenabled as habilitado from pg_catalog.pg_trigger t
        where t.tgrelid = 'empleo.terminos_version'::regclass and t.tgname in ('inmutable', 'en_orden')
        order by 1`,
    );
    assert.deepStrictEqual(r.rows, [
      { nombre: "en_orden", habilitado: "O" },
      { nombre: "inmutable", habilitado: "A" },
    ]);
  });

  it("RF-TAL-34: una copia de respaldo carga la serie aunque sus filas vengan en desorden", async () => {
    const pais = paisNuevo();
    // Cambiar el estado de la 1 la mueve al final de la tabla: así sale en la copia.
    const dos = cargarVersion({ parte: "persona", pais, numero: 2, desde: "-1 day" });
    const uno = cargarVersion({ parte: "persona", pais, numero: 1, desde: "-9 days" });
    await db.exec("begin");
    try {
      await db.exec("set local session_replication_role = replica");
      assert.isNull(await codigoDeError(db, ...dos));
      assert.isNull(await codigoDeError(db, ...uno));
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("RF-TAL-34: una aceptación apunta a una versión de su parte que ya regía", () => {
  it("RF-TAL-34: aceptar una versión que no existe se rechaza", async () => {
    const cuenta = await cuentaDePrueba(db);
    const codigo = await intentar(
      `insert into empleo.terminos_aceptados (id, cuenta_id, terminos_version_id, parte, version_vigente_desde)
         values (nucleo.uuid_nuevo(), $1, nucleo.uuid_nuevo(), 'persona', now() - interval '1 day')`,
      [cuenta],
    );
    assert.strictEqual(codigo, "23503", "la tabla aceptó una versión que no existe");
  });

  it("RF-TAL-34: la persona no acepta la parte del negocio, ni el negocio la de la persona", async () => {
    const pais = paisNuevo();
    const persona = await sembrarVersion(db, {
      parte: "persona",
      pais,
      numero: 1,
      desde: "-1 day",
    });
    const negocio = await sembrarVersion(db, {
      parte: "negocio",
      pais,
      numero: 1,
      desde: "-1 day",
    });
    const cuenta = await cuentaDePrueba(db);
    assert.strictEqual(await intentar(ACEPTAR_PERSONA, [cuenta, negocio]), "23503");
    assert.strictEqual(await intentarEnElNegocio(ACEPTAR_NEGOCIO, [g.negocio, persona]), "23503");
    // Decir la otra parte tampoco sirve: cada tabla lleva la suya fija.
    assert.strictEqual(
      await intentar(ACEPTAR_PERSONA.replace("'persona'", "'negocio'"), [cuenta, negocio]),
      "23514",
    );
    assert.strictEqual(
      await intentarEnElNegocio(ACEPTAR_NEGOCIO.replace("'negocio'", "'persona'"), [
        g.negocio,
        persona,
      ]),
      "23514",
    );
    assert.isNull(await intentar(ACEPTAR_PERSONA, [cuenta, persona]));
  });

  it("RF-TAL-34: nadie acepta antes de la fecha desde la que rige la versión", async () => {
    const pais = paisNuevo();
    const persona = await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "1 day" });
    const negocio = await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "1 day" });
    const cuenta = await cuentaDePrueba(db);
    assert.strictEqual(await intentar(ACEPTAR_PERSONA, [cuenta, persona]), "23514");
    assert.strictEqual(await intentarEnElNegocio(ACEPTAR_NEGOCIO, [g.negocio, negocio]), "23514");
    // Ni con otra fecha escrita a mano: la llave lleva la de la versión.
    const conOtra = ACEPTAR_PERSONA.replace(
      "v.vigente_desde\n",
      "v.vigente_desde - interval '9 days'\n",
    );
    assert.notStrictEqual(conOtra, ACEPTAR_PERSONA, "la prueba no cambió la fecha");
    assert.strictEqual(await intentar(conOtra, [cuenta, persona]), "23503");
  });
});

describe("RF-TAL-34: una aceptación dice quién, y hay una sola por versión", () => {
  it("RF-TAL-34: sin cuenta solo si está olvidada, y olvidada queda sin cuenta y eliminada", async () => {
    const pais = paisNuevo();
    const v = await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-1 day" });
    const cuenta = await cuentaDePrueba(db);
    assert.strictEqual(
      await intentar(ACEPTAR_PERSONA, [null, v]),
      "23514",
      "la tabla aceptó una aceptación sin cuenta y sin olvidar",
    );
    await db.query(ACEPTAR_PERSONA, [cuenta, v]);
    const cambiar = (que: string) =>
      intentar(`update empleo.terminos_aceptados set ${que} where terminos_version_id = $1`, [v]);
    assert.strictEqual(await cambiar("cuenta_id = null"), "23514");
    assert.strictEqual(await cambiar("olvidado_en = now(), estado = 'eliminado'"), "23514");
    assert.strictEqual(await cambiar("cuenta_id = null, olvidado_en = now()"), "23514");
    assert.strictEqual(await cambiar("estado = 'eliminado'"), "23514");
    assert.strictEqual(await cambiar("estado = 'inactivo'"), "23514");
    assert.isNull(await cambiar("cuenta_id = null, olvidado_en = now(), estado = 'eliminado'"));
  });

  it("RF-TAL-34: qué versión aceptó una cuenta, y cuándo, no cambia", async () => {
    const pais = paisNuevo();
    const una = await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-9 days" });
    const otra = await sembrarVersion(db, { parte: "persona", pais, numero: 2, desde: "-1 day" });
    const cuenta = await cuentaDePrueba(db);
    await db.query(ACEPTAR_PERSONA, [cuenta, una]);
    assert.strictEqual(
      await intentar(
        `update empleo.terminos_aceptados a set terminos_version_id = v.id, version_vigente_desde = v.vigente_desde
           from empleo.terminos_version v where v.id = $2 and a.cuenta_id = $1`,
        [cuenta, otra],
      ),
      "CV001",
    );
    await db.exec("begin");
    try {
      const antes = await db.query<{ c: Date }>(
        "select creado_en as c from empleo.terminos_aceptados where cuenta_id = $1",
        [cuenta],
      );
      const r = await db.query<{ c: Date }>(
        "update empleo.terminos_aceptados set creado_en = now() - interval '1 year' where cuenta_id = $1 returning creado_en as c",
        [cuenta],
      );
      assert.deepStrictEqual(r.rows[0]?.c, antes.rows[0]?.c, "cambió cuándo aceptó");
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-34: dos aceptaciones de la misma cuenta para la misma versión no existen", async () => {
    const pais = paisNuevo();
    const v = await sembrarVersion(db, { parte: "persona", pais, numero: 1, desde: "-1 day" });
    const cuenta = await cuentaDePrueba(db);
    await db.query(ACEPTAR_PERSONA, [cuenta, v]);
    assert.strictEqual(await intentar(ACEPTAR_PERSONA, [cuenta, v]), "23505");
    assert.isNull(await intentar(ACEPTAR_PERSONA, [await cuentaDePrueba(db), v]));
  });

  it("RF-TAL-34: la aceptación de un negocio es un libro: una por versión, con quién, y no se toca", async () => {
    const pais = paisNuevo();
    const v = await sembrarVersion(db, { parte: "negocio", pais, numero: 1, desde: "-1 day" });
    // Sin nadie abierto por el portero, la base no sabe quién acepta.
    assert.strictEqual(await intentar(ACEPTAR_NEGOCIO, [g.negocio, v]), "23514");
    await enNegocio(db, g, async () => {
      await comoSuperusuario(db);
      await db.query(ACEPTAR_NEGOCIO, [g.negocio, v]);
    });
    const r = await db.query<{ quien: string }>(
      "select creado_por as quien from empleo.terminos_aceptados_por_negocio where terminos_version_id = $1",
      [v],
    );
    assert.deepStrictEqual(r.rows, [{ quien: g.cuenta }]);
    assert.strictEqual(await intentarEnElNegocio(ACEPTAR_NEGOCIO, [g.negocio, v]), "23505");
    for (const sql of [
      "update empleo.terminos_aceptados_por_negocio set estado = 'activo' where terminos_version_id = $1",
      "delete from empleo.terminos_aceptados_por_negocio where terminos_version_id = $1",
    ])
      assert.strictEqual(await intentar(sql, [v]), "CV002", sql);
  });
});
