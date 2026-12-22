// Lo que corrigió la revisión adversaria de R3 en las puertas de la persona y
// del negocio: el mismo op_id con otros datos es CV051, leer repetido no gasta
// otra lectura, las puertas entregan los pasos y los motivos del catálogo,
// CV062 dice las versiones vigentes, CV071 alcanza a la membresía suspendida,
// una membresía no nace para una cuenta olvidada (CV073) y la política no
// admite cero días sin respuesta.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import {
  avisoVisible,
  consentimiento,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  guardarPerfil,
  integrante,
  negocioNuevo,
  opcionDe,
  personaConPerfil,
  postularComo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});

const postularSql = "select empleo.postular($1, $2, $3, $4) as id";

/** El código de error de una consulta como el dueño, en su propia transacción que se deshace. */
async function codigoComoDueno(sql: string, params: unknown[] = []) {
  await db.exec("begin");
  try {
    return await codigoDeError(db, sql, params);
  } finally {
    await db.exec("rollback");
  }
}

/** El código y el detalle del error de una consulta, en un punto de guardado. */
async function errorCon(sql: string, params: unknown[]) {
  await db.exec("savepoint intento");
  try {
    await db.query(sql, params);
    await db.exec("release savepoint intento");
    return null;
  } catch (e) {
    await db.exec("rollback to savepoint intento");
    const { code, detail } = e as { code?: string; detail?: string };
    return { code, detail };
  }
}

describe("RF-TAL-08: el mismo op_id con otros datos", () => {
  it("RF-TAL-08: postular con el mismo op_id a otro aviso es CV051; con lo mismo, devuelve la misma", async () => {
    const g = await negocioNuevo(db);
    const a1 = await avisoVisible(db, g, t);
    const a2 = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const op = crypto.randomUUID();
    const n = await consentimiento(db);
    const o1 = await opcionDe(db, a1);
    const o2 = await opcionDe(db, a2);
    const r = await enPersona(db, cuenta, async () => {
      const id = (await db.query<{ id: string }>(postularSql, [op, o1.opcion, o1.version, n]))
        .rows[0]?.id;
      const otra = (await db.query<{ id: string }>(postularSql, [op, o1.opcion, o1.version, n]))
        .rows[0]?.id;
      const distinto = await codigoDeError(db, postularSql, [op, o2.opcion, o2.version, n]);
      return { id, otra, distinto };
    });
    assert.strictEqual(r.otra, r.id);
    assert.strictEqual(r.distinto, "CV051");
  });

  it("RF-TAL-09: retirar con el mismo op_id otra postulación es CV051", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await personaConPerfil(db);
    const p1 = await postularComo(db, cuenta, await avisoVisible(db, g, t));
    const p2 = await postularComo(db, cuenta, await avisoVisible(db, g, t));
    const op = crypto.randomUUID();
    const r = await enPersona(db, cuenta, async () => {
      await db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [op, p1],
      );
      const repetida = (
        await db.query<{ s: string }>(
          "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista') as s",
          [op, p1],
        )
      ).rows[0]?.s;
      const otra = await codigoDeError(
        db,
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [op, p2],
      );
      return { repetida, otra };
    });
    assert.deepEqual(r, { repetida: "retirada", otra: "CV051" });
  });

  it("RF-TAL-08: guardar el perfil con el mismo op_id y otros datos es CV051", async () => {
    const cuenta = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    const r = await enPersona(db, cuenta, async () => {
      await db.query("select empleo.guardar_perfil($1, $2::jsonb, null)", [
        op,
        JSON.stringify({ nombre: "Ana" }),
      ]);
      return codigoDeError(db, "select empleo.guardar_perfil($1, $2::jsonb, null)", [
        op,
        JSON.stringify({ nombre: "Otra" }),
      ]);
    });
    assert.strictEqual(r, "CV051");
  });

  it("RF-TAL-08: un oficio repetido no se guarda", async () => {
    const cuenta = await cuentaDePrueba(db);
    const r = await enPersona(db, cuenta, () =>
      codigoDeError(db, "select empleo.guardar_perfil($1, $2::jsonb, null)", [
        crypto.randomUUID(),
        JSON.stringify({ oficios: ["cocina", "cocina"] }),
      ]),
    );
    assert.strictEqual(r, "22023");
  });

  it("RF-TAL-10: leer repetido con el mismo op_id no gasta ni anota otra lectura; con otras, CV051", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const a = await postularComo(db, await personaConPerfil(db), aviso);
    const b = await postularComo(db, await personaConPerfil(db), aviso);
    const op = crypto.randomUUID();
    const sql = "select id from empleo.leer_postulaciones($1, $2::uuid[])";
    const r = await enNegocio(db, g, async () => {
      await db.query(sql, [op, [a]]);
      await db.query(sql, [op, [a]]);
      return codigoDeError(db, sql, [op, [b]]);
    });
    assert.strictEqual(r, "CV051");
    const vistas = await db.query<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where negocio_id = $1",
      [g.negocio],
    );
    assert.strictEqual(vistas.rows[0]?.n, 1);
  });
});

describe("RF-TAL-12: los pasos y los motivos salen del catálogo", () => {
  it("RF-TAL-12: leer entrega los toques del catálogo y solo los motivos que respalda la versión del aviso", async () => {
    const g = await negocioNuevo(db);
    const sin = await postularComo(db, await personaConPerfil(db), await avisoVisible(db, g, t));
    const con = await postularComo(
      db,
      await personaConPerfil(db),
      await avisoVisible(db, g, t, true),
    );
    const filas = await enNegocio(db, g, () =>
      db.query<{ id: string; pasos: unknown; motivos: { codigo: string }[] }>(
        "select id, pasos, motivos from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
        [[sin, con]],
      ),
    );
    const de = (id: string) => filas.rows.find((f) => f.id === id);
    assert.deepEqual(de(sin)?.pasos, [
      { toque: "esta_vez_no", requiereMotivo: true },
      { toque: "me_interesa", requiereMotivo: false },
      { toque: "para_la_proxima", requiereMotivo: false },
    ]);
    assert.deepEqual(
      de(sin)?.motivos.map((m) => m.codigo),
      ["otra_persona"],
    );
    assert.deepEqual(
      de(con)?.motivos.map((m) => m.codigo),
      ["experiencia", "otra_persona"],
    );
  });

  it("RF-TAL-09: mi postulación dice si se puede retirar", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, await avisoVisible(db, g, t));
    const puede = () =>
      enPersona(
        db,
        cuenta,
        async () =>
          (
            await db.query<{ p: { sePuedeRetirar: boolean } }>(
              "select empleo.mi_postulacion($1) as p",
              [id],
            )
          ).rows[0]?.p.sePuedeRetirar,
      );
    assert.isTrue(await puede());
    await enPersona(db, cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), id],
      ),
    );
    assert.isFalse(await puede());
  });
});

describe("RF-TAL-08: postular dice lo vigente y no deja postular a quien es del negocio", () => {
  it("RF-TAL-08: CV062 trae en su detalle la versión vigente del aviso y del consentimiento", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const { opcion, version } = await opcionDe(db, aviso);
    const n = await consentimiento(db);
    const e = await enPersona(db, cuenta, () =>
      errorCon(postularSql, [crypto.randomUUID(), opcion, version + 1, n]),
    );
    assert.deepEqual(e, { code: "CV062", detail: `${version},${n}` });
  });

  it("RF-TAL-08: un integrante suspendido del negocio no postula a sus avisos (CV071)", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await integrante(db, g, "dueno");
    await enPersona(db, cuenta, () => guardarPerfil(db));
    await db.query(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      [g.negocio, cuenta],
    );
    const { opcion, version } = await opcionDe(db, aviso);
    const n = await consentimiento(db);
    const r = await enPersona(db, cuenta, () =>
      codigoDeError(db, postularSql, [crypto.randomUUID(), opcion, version, n]),
    );
    assert.strictEqual(r, "CV071");
  });
});

describe("RF-TAL-16: olvidar y las membresías", () => {
  it("RF-TAL-16: una invitación que no aceptó no conserva el nombre ni el correo", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await cuentaDePrueba(db);
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, gen_random_uuid(), $2, false, 'invitada')",
      [g.negocio, cuenta],
    );
    const olvidada = await enPersona(
      db,
      cuenta,
      async () =>
        (await db.query<{ o: boolean }>("select empleo.olvidar_persona(gen_random_uuid()) as o"))
          .rows[0]?.o,
    );
    assert.isTrue(olvidada);
    const c = await db.query<{ estado: string }>(
      "select estado from control.cuenta where id = $1",
      [cuenta],
    );
    assert.strictEqual(c.rows[0]?.estado, "eliminado");
  });

  it("RF-TAL-16: una membresía no nace para una cuenta olvidada (CV073)", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await cuentaDePrueba(db);
    await enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
    const r = await codigoComoDueno(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, gen_random_uuid(), $2, false, 'activa')",
      [g.negocio, cuenta],
    );
    assert.strictEqual(r, "CV073");
  });
});

describe("RF-TAL-15: la política de Talento", () => {
  it("RF-TAL-15: los días sin respuesta son uno o más", async () => {
    const r = await codigoComoDueno(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', 'talento.dias_sin_respuesta', '2030-01-01', 0, 'prueba')",
    );
    assert.strictEqual(r, "23514");
  });
});
