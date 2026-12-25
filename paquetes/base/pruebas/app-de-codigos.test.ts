// La forma de la app de códigos (RF-NEG-15; «Estrenar el segundo paso», T1 y
// T2): los plazos como datos, qué cuenta da accesos y los estados que la base
// no deja existir, aunque se escriba directo como su dueño.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { equipo, integrante, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

const daAccesos = async (cuenta: string) =>
  enTransaccion(
    db,
    async () =>
      (await db.query<{ si: boolean }>("select identidad.puede_dar_accesos($1) as si", [cuenta]))
        .rows[0]?.si,
  );

describe("RF-NEG-15, RNF-CFG-01: los plazos de la app son datos", () => {
  it("RNF-CFG-01: los siete están en identidad.regla, con su valor de fábrica", async () => {
    const r = await db.query<{ clave: string; valor: number }>(
      // La de los días de la sesión de la app del teléfono es de otra función (R16, RF-TAL-28).
      "select clave, valor from identidad.regla where (clave like '%\\_app%' or clave like '%prueba%' or clave like '%caso%') and clave <> 'identidad.dias_de_sesion_de_la_app' order by clave",
    );
    assert.deepStrictEqual(Object.fromEntries(r.rows.map((f) => [f.clave, f.valor])), {
      "identidad.anos_de_la_app_quitada": 2,
      "identidad.dias_de_la_alarma_de_la_app": 30,
      "identidad.dias_del_aviso_de_la_app": 7,
      "identidad.dias_sin_responder_un_caso": 2,
      "identidad.horas_de_espera_de_la_app": 48,
      "identidad.minutos_de_la_prueba": 10,
      "identidad.veces_de_la_alarma_de_la_app": 2,
    });
  });
});

describe("RF-NEG-15: qué cuenta da accesos", () => {
  it("RF-NEG-15: la dueña sí; el vendedor y quien busca trabajo, no", async () => {
    const g = await negocioNuevo(db);
    assert.isTrue(await daAccesos(g.cuenta));
    assert.isFalse(await daAccesos(await integrante(db, g, "vendedor")));
    assert.isFalse(await daAccesos(await cuentaDePrueba(db)));
  });

  it("RF-NEG-15: quien administra el equipo de Coddvisor sí; quien solo revisa avisos, no", async () => {
    assert.isTrue(await daAccesos((await equipo(db, "administrador")).cuenta));
    assert.isFalse(await daAccesos((await equipo(db, "revisor")).cuenta));
  });

  it("RF-NEG-15: una dueña suspendida ya no los da", async () => {
    const g = await negocioNuevo(db);
    const socia = await integrante(db, g, "dueno");
    assert.isTrue(await daAccesos(socia));
    await db.query("update identidad.membresia set situacion = 'suspendida' where cuenta_id = $1", [
      socia,
    ]);
    assert.isFalse(await daAccesos(socia));
  });

  it("RF-NEG-15: preguntarlo no cambia el negocio ni la persona abiertos", async () => {
    const g = await negocioNuevo(db);
    const otra = await negocioNuevo(db);
    await enTransaccion(db, async () => {
      await db.query("select nucleo.firmar_contexto($1, $2)", [g.negocio, g.cuenta]);
      await db.query("select identidad.puede_dar_accesos($1)", [otra.cuenta]);
      const r = await db.query<{ t: string; c: string }>(
        "select nucleo.tenant_actual() as t, nucleo.cuenta_actual() as c",
      );
      assert.deepStrictEqual(r.rows[0], { t: g.negocio, c: g.cuenta });
    });
  });
});

/** Una app escrita directo, como el dueño de la base, con lo que se le cambie. */
async function insertar(campos: Record<string, unknown>): Promise<string | null> {
  const fila: Record<string, unknown> = {
    id: crypto.randomUUID(),
    cuenta_id: await cuentaDePrueba(db),
    secreto_cifrado: "cifrado",
    ...campos,
  };
  const claves = Object.keys(fila);
  return codigoDeError(
    db,
    `insert into control.segundo_paso (${claves.join(", ")}) values (${claves.map((_, i) => `$${i + 1}`).join(", ")})`,
    Object.values(fila),
  );
}

const AYER = "2026-12-20T10:00:00Z";
const DESPUES = "2026-12-22T10:00:00Z";
const QUITADA = {
  estado: "eliminado",
  secreto_cifrado: null,
  quitada_en: DESPUES,
  quitada_como: "no_fui_yo",
};

describe("RF-NEG-15: lo que la base no deja que una app sea", () => {
  it("RF-NEG-15: nace pendiente, o confirmada con su día; y se puede escribir una quitada", async () => {
    await enTransaccion(db, async () => {
      assert.isNull(await insertar({}));
      assert.isNull(await insertar({ situacion: "activo", confirmada_en: AYER }));
      assert.isNull(
        await insertar({ situacion: "activo", confirmada_en: AYER, vale_desde: DESPUES }),
      );
      assert.isNull(await insertar({ situacion: "activo", confirmada_en: AYER, ...QUITADA }));
    });
  });

  it.each([
    ["confirmada sin su primer código", { situacion: "activo" }],
    ["pendiente con el día de su primer código", { confirmada_en: AYER }],
    ["que vale sin su primer código", { vale_desde: DESPUES }],
    [
      "que vale desde antes de su primer código",
      { situacion: "activo", confirmada_en: DESPUES, vale_desde: AYER },
    ],
    ["viva sin su clave", { secreto_cifrado: null }],
    ["quitada con su clave", { ...QUITADA, secreto_cifrado: "cifrado" }],
    ["quitada sin decir por dónde", { ...QUITADA, quitada_como: null }],
    ["quitada sin decir cuándo", { ...QUITADA, quitada_en: null }],
    ["quitada por un camino que no existe", { ...QUITADA, quitada_como: "porque_si" }],
    ["quitada y todavía a la vista", { ...QUITADA, estado: "activo" }],
  ])("RF-NEG-15: no hay una app %s", async (_, campos) => {
    await enTransaccion(db, async () => {
      assert.strictEqual(await insertar(campos), "23514");
    });
  });

  it("RF-NEG-15: una cuenta no tiene dos apps vivas", async () => {
    await enTransaccion(db, async () => {
      const cuenta_id = await cuentaDePrueba(db);
      assert.isNull(await insertar({ cuenta_id }));
      assert.strictEqual(await insertar({ cuenta_id }), "23505");
    });
  });

  it("RF-NEG-15: la fecha prometida no se mueve, el aviso no se acorta y una quitada no vuelve", async () => {
    await enTransaccion(db, async () => {
      const cuenta_id = await cuentaDePrueba(db);
      const id = crypto.randomUUID();
      const cambia = (que: string) =>
        codigoDeError(db, `update control.segundo_paso set ${que} where id = $1`, [id]);
      await insertar({
        id,
        cuenta_id,
        situacion: "activo",
        confirmada_en: AYER,
        vale_desde: DESPUES,
        aviso_hasta: DESPUES,
      });
      assert.strictEqual(await cambia("vale_desde = vale_desde - interval '1 hour'"), "23514");
      assert.strictEqual(await cambia("vale_desde = null"), "23514");
      assert.strictEqual(await cambia("confirmada_en = now()"), "23514");
      assert.strictEqual(await cambia("aviso_hasta = aviso_hasta - interval '1 hour'"), "23514");
      assert.strictEqual(await cambia("cuenta_id = gen_random_uuid()"), "23514");
      // Cambiarle la clave sería otro celular, sin su espera.
      assert.strictEqual(await cambia("secreto_cifrado = 'la de otro celular'"), "23514");
      assert.isNull(await cambia("aviso_hasta = aviso_hasta + interval '1 hour'"));
      assert.isNull(await cambia("ultimo_paso = 7"));
      assert.isNull(
        await cambia(
          "estado = 'eliminado', secreto_cifrado = null, quitada_en = now(), quitada_como = 'no_fui_yo'",
        ),
      );
      assert.strictEqual(
        await cambia(
          "estado = 'activo', secreto_cifrado = 'x', quitada_en = null, quitada_como = null",
        ),
        "23514",
      );
      assert.strictEqual(await cambia("quitada_como = 'cambio_de_celular'"), "23514");
    });
  });

  it("RF-NEG-15: sus sellos dicen cuándo y no quién", async () => {
    const cuenta = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await db.query("select nucleo.firmar_contexto(null, $1)", [cuenta]);
      await insertar({ cuenta_id: cuenta });
      const r = await db.query<{ quien: string | null; cuando: Date; version: number }>(
        "select creado_por as quien, creado_en as cuando, version from control.segundo_paso where cuenta_id = $1",
        [cuenta],
      );
      assert.isNull(r.rows[0]?.quien ?? null);
      assert.strictEqual(r.rows[0]?.version, 1);
    });
  });
});
