// El celular y la dirección, solo con la entrevista aceptada (RF-TAL-11).
// Antes, ninguna puerta los entrega: el celular sale solo por
// empleo.celular_de_postulacion, que anota la lectura una vez por día, y la
// dirección del local solo por empleo.mi_entrevista, con la entrevista aceptada.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol } from "./apoyo.ts";
import {
  aceptar,
  type Caso,
  corridaA,
  direccionVerificada,
  type Equipo,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  LLAVE,
  PERFIL_COMPLETO,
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

const contacto = (c: Caso) =>
  enNegocio(db, c.g, async () => {
    const codigo = await codigoDeError(
      db,
      "select celular from empleo.celular_de_postulacion($1, $2)",
      [crypto.randomUUID(), c.id],
    );
    if (codigo) return { codigo, celular: null };
    const r = await db.query<{ celular: string | null }>(
      "select celular from empleo.celular_de_postulacion($1, $2)",
      [crypto.randomUUID(), c.id],
    );
    return { codigo: null, celular: r.rows[0]?.celular ?? null };
  });

const miEntrevista = (c: Caso) =>
  enPersona(
    db,
    c.cuenta,
    async () =>
      (
        await db.query<{ e: Record<string, unknown> | null }>(
          "select empleo.mi_entrevista($1) as e",
          [c.id],
        )
      ).rows[0]?.e ?? null,
  );

describe("RF-TAL-11: el celular y la dirección, solo con la entrevista aceptada", () => {
  it("RF-TAL-11: sin entrevista aceptada, el negocio no recibe el celular (CV079)", async () => {
    const c = await postulacionCon(db, t);
    assert.strictEqual((await contacto(c)).codigo, "CV079");
    await enNegocio(db, c.g, () => proponer(db, c.id));
    assert.strictEqual((await contacto(c)).codigo, "CV079", "una propuesta no libera el celular");
  });

  it("RF-TAL-11: ninguna otra puerta del negocio tiene una columna con el celular o la dirección", async () => {
    const r = await db.query<{ nombre: string; resultado: string }>(
      `select p.proname as nombre, pg_get_function_result(p.oid) as resultado
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'empleo'
          and p.proname in ('leer_postulaciones', 'postulaciones_del_aviso', 'seguimiento_de_postulacion')`,
    );
    assert.strictEqual(r.rows.length, 3);
    for (const f of r.rows) {
      assert.notMatch(f.resultado, /celular|direccion/, f.nombre);
    }
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    // Ni con la entrevista aceptada: el seguimiento no lleva el celular.
    const seg = await enNegocio(
      db,
      c.g,
      async () =>
        (
          await db.query<{ s: unknown }>("select empleo.seguimiento_de_postulacion($1) as s", [
            c.id,
          ])
        ).rows[0]?.s,
    );
    assert.notInclude(JSON.stringify(seg), PERFIL_COMPLETO.celular as string);
    assert.notInclude(JSON.stringify(seg), "celular");
  });

  it("RF-TAL-11: con la entrevista aceptada, el negocio ve el celular y la persona la dirección del local", async () => {
    const c = await postulacionCon(db, t);
    // En el local, la primera pide la dirección verificada (decisión del 12-dic-2026).
    await direccionVerificada(db, c.g, t);
    const e = await enNegocio(db, c.g, () =>
      proponer(db, c.id, undefined, undefined, undefined, "en_local"),
    );
    const propuesta = await miEntrevista(c);
    assert.strictEqual(propuesta?.situacion, "propuesta");
    assert.isNull(propuesta?.direccion ?? null, "una propuesta no da la dirección");
    assert.strictEqual(propuesta?.distrito, "Distrito");

    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const r = await contacto(c);
    assert.deepStrictEqual(r, { codigo: null, celular: PERFIL_COMPLETO.celular as string });
    const aceptada = await miEntrevista(c);
    assert.strictEqual(aceptada?.situacion, "aceptada");
    assert.strictEqual(aceptada?.direccion, "D");
    assert.strictEqual(aceptada?.local, "L");
  });

  it("RF-TAL-11: al cancelar la entrevista aceptada, el celular y la dirección dejan de darse", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const v = (await entrevista(db, e)).version;
    await enNegocio(db, c.g, () =>
      db.query("select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
        crypto.randomUUID(),
        e,
        v,
      ]),
    );
    assert.strictEqual((await contacto(c)).codigo, "CV079");
    assert.isNull((await miEntrevista(c))?.direccion ?? null);
  });

  it("RF-TAL-11: con el celular viene hasta cuándo se puede ver: las horas de la política vigente al aceptar, desde la hora de la entrevista", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const r = await enNegocio(db, c.g, async () => {
      const q = await db.query<{ celular: string; visible_hasta: Date; visto_en: Date }>(
        "select * from empleo.celular_de_postulacion($1, $2)",
        [crypto.randomUUID(), c.id],
      );
      return q.rows[0];
    });
    assert.strictEqual(r?.celular, PERFIL_COMPLETO.celular as string);
    const [f] = (
      await db.query<{ hasta: Date; visto_en: Date }>(
        `select e.inicia_en + make_interval(hours => empleo.horas_celular_despues(a.pais_codigo, e.aceptada_en)) as hasta,
                (select max(v.visto_en) from empleo.celular_visto v where v.postulacion_id = e.postulacion_id) as visto_en
           from empleo.entrevista e
           join empleo.postulacion p on p.id = e.postulacion_id
           join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
          where e.id = $1`,
        [e],
      )
    ).rows;
    assert.deepStrictEqual(r?.visible_hasta, f?.hasta);
    // La hora de la entrega es la que quedó anotada y ve la persona.
    assert.deepStrictEqual(r?.visto_en, f?.visto_en);
  });

  it("RF-TAL-11: si la espera cruza la hora límite, el celular no se entrega ni se anota (CV079)", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    // La ventana termina medio segundo después de ahora.
    await db.query(
      `update empleo.entrevista set propuesta_en = now() - interval '3 days', aceptada_en = now() - interval '2 days',
              ${corridaA("statement_timestamp() + interval '500 milliseconds' - make_interval(hours => empleo.horas_celular_despues('XA', now() - interval '2 days'))")}
        where id = $1`,
      [e],
    );
    const codigo = await enNegocio(db, c.g, async () => {
      // Lo que tardaría en soltarse la postulación, trabada por otra transacción.
      await db.query("select pg_sleep(1)");
      return codigoDeError(db, "select * from empleo.celular_de_postulacion($1, $2)", [
        crypto.randomUUID(),
        c.id,
      ]);
    });
    assert.strictEqual(codigo, "CV079");
  });

  it("RF-TAL-11: el servidor publicado de antes sigue recibiendo solo el celular, y queda anotado", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const r = await enNegocio(db, c.g, () =>
      db.query<{ celular: string }>("select empleo.contacto_de_postulacion($1, $2) as celular", [
        crypto.randomUUID(),
        c.id,
      ]),
    );
    assert.strictEqual(r.rows[0]?.celular, PERFIL_COMPLETO.celular as string);
    const q = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.celular_visto where postulacion_id = $1",
      [c.id],
    );
    assert.strictEqual(q.rows[0]?.n, 1);
  });

  it("RF-TAL-11: leer el celular queda anotado una vez por día, sin gastar lecturas", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    await contacto(c);
    await contacto(c);
    const r = await db.query<{ n: number; gasta: boolean }>(
      `select count(*)::int as n, bool_or(usa_cupo) as gasta from control.postulacion_vista
        where negocio_id = $1 and postulacion_id = $2 and puerta = 'contacto'`,
      [c.g.negocio, c.id],
    );
    assert.deepStrictEqual(r.rows[0], { n: 1, gasta: false });
  });

  it("RF-TAL-11: otro negocio no recibe el celular de una postulación ajena (CV064)", async () => {
    const c = await postulacionCon(db, t);
    const otro = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const r = await enNegocio(db, otro.g, () =>
      codigoDeError(db, "select empleo.contacto_de_postulacion($1, $2)", [
        crypto.randomUUID(),
        c.id,
      ]),
    );
    assert.strictEqual(r, "CV064");
  });

  it("RF-TAL-11: fuera de Me interesa el celular no sale, también cuando el negocio sale de Me interesa", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    // Desde R8 el catálogo tiene la salida de Me interesa para el negocio
    // (RF-TAL-12): antes esta prueba la agregaba solo dentro de su transacción.
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, c.g.cuenta, c.g.negocio]);
      await responder(db, c.id, "para_la_proxima");
      const r = await codigoDeError(db, "select empleo.contacto_de_postulacion($1, $2)", [
        crypto.randomUUID(),
        c.id,
      ]);
      assert.strictEqual(r, "CV079");
    } finally {
      await db.exec("rollback");
    }
  });
});
