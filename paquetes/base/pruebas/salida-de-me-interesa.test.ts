// R8 de Talento, decisión 6: Me interesa tiene salida. El negocio responde
// Para la próxima o Esta vez no (con su motivo) a quien está en Me interesa,
// y su entrevista vigente se cancela en la misma operación, con el mismo
// núcleo que cancelarla: una aceptada que todavía no ocurre cuenta como
// cancelación del negocio (RF-TAL-14), y con eso deja de entregarse el
// celular (RF-TAL-11).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  aceptar,
  corridaA,
  type Equipo,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  leer,
  postulacionCon,
  proponer,
  responder,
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

const situacionDe = async (id: string) =>
  (
    await db.query<{ s: string }>("select situacion as s from empleo.postulacion where id = $1", [
      id,
    ])
  ).rows[0]?.s;

describe("RF-TAL-12: la salida de Me interesa", () => {
  it("RF-TAL-12: Me interesa pasa a Para la próxima y su entrevista propuesta se cancela", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    const s = await enNegocio(db, c.g, () => responder(db, c.id, "para_la_proxima"));
    assert.strictEqual(s, "para_la_proxima");
    assert.strictEqual(await situacionDe(c.id), "para_la_proxima");
    const cancelada = await entrevista(db, e);
    assert.strictEqual(cancelada.situacion, "cancelada");
    assert.strictEqual(cancelada.lado_que_cancelo, "negocio");
    // Una propuesta que la persona no aceptó no cuenta como cancelación.
    const contadas = await db.query<{ n: number }>(
      "select count(*)::int as n from control.cancelacion_del_negocio where entrevista_id = $1",
      [e],
    );
    assert.strictEqual(contadas.rows[0]?.n, 0);
  });

  it("RF-TAL-12: Me interesa pasa a Esta vez no solo con su motivo", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    const sinMotivo = await enNegocio(db, c.g, async () => {
      const [leida] = await leer(db, [c.id]);
      const v = leida?.version;
      return codigoDeError(db, "select empleo.responder($1, $2, 'esta_vez_no', null, $3)", [
        crypto.randomUUID(),
        c.id,
        v,
      ]);
    });
    assert.strictEqual(sinMotivo, "CV066");
    const s = await enNegocio(db, c.g, () => responder(db, c.id, "esta_vez_no", "otra_persona"));
    assert.strictEqual(s, "esta_vez_no");
    assert.strictEqual(await situacionDe(c.id), "esta_vez_no");
  });
});

describe("RF-TAL-14: Esta vez no sobre una entrevista aceptada", () => {
  it("RF-TAL-14: Esta vez no sobre una entrevista aceptada cuenta como cancelación; con las de la política, el negocio va a la cola", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    // Una sola cancelación lleva a la cola en este país de prueba.
    await db.query(
      `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
       values (gen_random_uuid(), 'XA', 'talento.cancelaciones_para_revisar', '2026-01-02', 1, 'prueba')
       on conflict do nothing`,
    );
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const contacto = () =>
      enNegocio(db, c.g, () =>
        codigoDeError(db, "select empleo.contacto_de_postulacion($1, $2)", [
          crypto.randomUUID(),
          c.id,
        ]),
      );
    assert.isNull(await contacto(), "con la entrevista aceptada, el celular se entrega");

    await enNegocio(db, c.g, () => responder(db, c.id, "esta_vez_no", "otra_persona"));

    const cancelada = await entrevista(db, e);
    assert.strictEqual(cancelada.situacion, "cancelada");
    assert.strictEqual(cancelada.lado_que_cancelo, "negocio");
    const anotada = await db.query<{ n: number }>(
      "select count(*)::int as n from control.cancelacion_del_negocio where entrevista_id = $1 and negocio_id = $2",
      [e, c.g.negocio],
    );
    assert.strictEqual(
      anotada.rows[0]?.n,
      1,
      "Esta vez no sobre una aceptada no contó como cancelación",
    );
    const enCola = await db.query<{ n: number }>(
      `select count(*)::int as n from control.revision_del_equipo
        where negocio_id = $1 and motivo_de_entrada = 'cancelaciones' and situacion = 'pendiente'`,
      [c.g.negocio],
    );
    assert.strictEqual(
      enCola.rows[0]?.n,
      1,
      "con las cancelaciones de la política, el negocio no fue a la cola",
    );
    assert.strictEqual(
      await contacto(),
      "CV079",
      "el celular se sigue entregando después de Esta vez no",
    );
  });

  it("RF-TAL-14: una aceptada cuya hora ya pasó queda realizada, no cancelada", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    await db.query(
      `update empleo.entrevista set ${corridaA("now() - interval '2 hours'")} where id = $1`,
      [e],
    );
    await enNegocio(db, c.g, () => responder(db, c.id, "para_la_proxima"));
    assert.strictEqual((await entrevista(db, e)).situacion, "realizada");
    const anotada = await db.query<{ n: number }>(
      "select count(*)::int as n from control.cancelacion_del_negocio where entrevista_id = $1",
      [e],
    );
    assert.strictEqual(anotada.rows[0]?.n, 0);
  });
});
