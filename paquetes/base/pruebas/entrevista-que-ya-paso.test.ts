// Arreglo de Talento (RF-TAL-09, RF-TAL-11, RF-TAL-14). Una invitación cuya
// hora ya pasó no se acepta, y empleo.mi_entrevista lo dice con el reloj de la
// base. Con el proceso detenido, aceptar no responde que la entrevista no
// existe, y un extraño no distingue la ajena de la que no existe.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  aceptar,
  type Caso,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  postulacionCon,
  proponer,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 180_000);
afterAll(async () => {
  await db.close();
});

const propuesta = (c: Caso) => enNegocio(db, c.g, () => proponer(db, c.id));
const yaPaso = (id: string) =>
  db.query(
    "update empleo.entrevista set inicia_en = now() - interval '1 hour', propuesta_en = now() - interval '2 days' where id = $1",
    [id],
  );
const miEntrevista = (c: Caso) =>
  enPersona(db, c.cuenta, async () => {
    const r = await db.query<{ e: { yaPaso: boolean } }>("select empleo.mi_entrevista($1) as e", [
      c.id,
    ]);
    return r.rows[0]?.e as { yaPaso: boolean };
  });

/** El código y el detalle con que la base niega aceptar. */
const negativa = (cuenta: string, entrevista: string) =>
  enPersona(db, cuenta, async () => {
    await db.exec("savepoint negativa");
    try {
      await db.query("select empleo.aceptar_entrevista($1, $2, 1)", [
        crypto.randomUUID(),
        entrevista,
      ]);
      return null;
    } catch (error) {
      const e = error as { code?: string; detail?: string };
      return { codigo: e.code, detalle: e.detail || null };
    } finally {
      await db.exec("rollback to savepoint negativa");
    }
  });

/** Deja el aviso esperando al equipo: una de las ramas de empleo.el_proceso_sigue. */
const detener = (c: Caso) =>
  db.query(
    `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
       values (nucleo.uuid_nuevo(), $1, $2, 'aviso_retirado')`,
    [c.g.negocio, c.aviso],
  );

describe("RF-TAL-09 y RF-TAL-14: la invitación cuya hora ya pasó", () => {
  it("RF-TAL-14: mi entrevista dice que su hora pasó solo en una propuesta", async () => {
    const c = await postulacionCon(db, t);
    const id = await propuesta(c);
    assert.isFalse((await miEntrevista(c)).yaPaso, "control: la hora no llegó");
    await yaPaso(id);
    assert.isTrue((await miEntrevista(c)).yaPaso);

    const aceptada = await postulacionCon(db, t);
    const a = await propuesta(aceptada);
    await enPersona(db, aceptada.cuenta, () => aceptar(db, a));
    await yaPaso(a);
    assert.isFalse((await miEntrevista(aceptada)).yaPaso, "aceptada y pasada ya es realizada");
  });
});

describe("RF-TAL-09 y RF-TAL-04: aceptar con el proceso detenido", () => {
  it("RF-TAL-14: la suya dice que el proceso está detenido; ajena o inexistente, nada", async () => {
    const c = await postulacionCon(db, await equipo(db));
    const id = await propuesta(c);
    await detener(c);
    assert.deepEqual(await negativa(c.cuenta, id), {
      codigo: "CV043",
      detalle: "proceso_detenido",
    });
    const extrano = await postulacionCon(db, t);
    const ajena = await negativa(extrano.cuenta, id);
    assert.deepEqual(ajena, { codigo: "CV043", detalle: null });
    assert.deepEqual(await negativa(extrano.cuenta, crypto.randomUUID()), ajena);
  });
});

describe("RF-TAL-09: los comentarios dicen quién llama a las reglas", () => {
  it("RF-TAL-09: las dos reglas nombran a mi_entrevista y a mis_postulaciones", async () => {
    for (const firma of [
      "empleo.el_proceso_sigue(uuid, uuid)",
      "empleo.motivo_sin_en_local_de_la_entrevista(uuid, uuid, uuid, uuid)",
    ]) {
      const r = await db.query<{ c: string }>(
        "select obj_description($1::regprocedure, 'pg_proc') as c",
        [firma],
      );
      assert.include(r.rows[0]?.c, "empleo.mi_entrevista", firma);
      assert.include(r.rows[0]?.c, "empleo.mis_postulaciones", firma);
    }
  });
});
