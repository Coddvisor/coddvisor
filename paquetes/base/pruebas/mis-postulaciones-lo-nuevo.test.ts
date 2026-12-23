// R30, T2 (RF-TAL-09): Mis postulaciones trae, sin abrir cada una, la entrevista vigente que aún no pasó, con el
// huso del local, y quién escribió el último mensaje. Silenciar o bloquear calla los mensajes, no la entrevista.
// Corre sobre PGlite, una conexión.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  aceptar,
  bloquear,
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

const op = () => crypto.randomUUID();

interface EnLista {
  id: string;
  entrevista_situacion: string | null;
  entrevista_en: Date | null;
  entrevista_zona: string | null;
  ultimo_mensaje_de: string | null;
}

/** La fila de la postulación en la lista de su persona. */
async function enLaLista(c: Caso): Promise<EnLista> {
  const filas = await enPersona(
    db,
    c.cuenta,
    async () => (await db.query<EnLista>("select * from empleo.mis_postulaciones(null, 50)")).rows,
  );
  const fila = filas.find((f) => f.id === c.id);
  assert.isDefined(fila, "la postulación no está en la lista");
  return fila as EnLista;
}

const propone = (c: Caso) => enNegocio(db, c.g, () => proponer(db, c.id));
const escribeNegocio = (c: Caso) =>
  enNegocio(db, c.g, () =>
    db.query("select empleo.escribir_mensaje_del_negocio($1, $2, '¿Puede venir el lunes?')", [
      op(),
      c.id,
    ]),
  );
const escribePersona = (c: Caso) =>
  enPersona(db, c.cuenta, () =>
    db.query("select empleo.escribir_mi_mensaje($1, $2, 'Sí, puedo.')", [op(), c.id]),
  );

describe("RF-TAL-09: la lista dice la entrevista y el último mensaje sin abrir nada", () => {
  it("RF-TAL-09: sin entrevista ni mensajes, los campos nuevos van vacíos", async () => {
    const c = await postulacionCon(db, t);
    const f = await enLaLista(c);
    assert.deepStrictEqual(
      [f.entrevista_situacion, f.entrevista_en, f.entrevista_zona, f.ultimo_mensaje_de],
      [null, null, null, null],
    );
  });

  it("RF-TAL-09: la propuesta y la aceptada se ven con su día, su hora y el huso del local", async () => {
    const c = await postulacionCon(db, t);
    const e = await propone(c);
    const propuesta = await enLaLista(c);
    assert.strictEqual(propuesta.entrevista_situacion, "propuesta");
    assert.isNotNull(propuesta.entrevista_en);
    assert.strictEqual(propuesta.entrevista_zona, "UTC");
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    assert.strictEqual((await enLaLista(c)).entrevista_situacion, "aceptada");
  });

  it("RF-TAL-09: la cancelada y la que ya pasó no se marcan", async () => {
    const c = await postulacionCon(db, t);
    const e = await propone(c);
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    await db.query(
      "update empleo.entrevista set inicia_en = pg_catalog.now() - interval '1 hour' where id = $1",
      [e],
    );
    assert.isNull((await enLaLista(c)).entrevista_situacion);

    const otra = await postulacionCon(db, t);
    const e2 = await propone(otra);
    await enPersona(db, otra.cuenta, () =>
      db.query(
        "select empleo.cancelar_mi_entrevista($1, $2, (select version from empleo.entrevista where id = $2))",
        [op(), e2],
      ),
    );
    assert.isNull((await enLaLista(otra)).entrevista_situacion);
  });

  it("RF-TAL-09: dice quién escribió el último mensaje", async () => {
    const c = await postulacionCon(db, t);
    await escribeNegocio(c);
    assert.strictEqual((await enLaLista(c)).ultimo_mensaje_de, "negocio");
    await escribePersona(c);
    assert.strictEqual((await enLaLista(c)).ultimo_mensaje_de, "persona");
  });

  it("RF-TAL-09: silenciada o bloqueada no marca mensajes, y la entrevista se marca igual", async () => {
    const silenciada = await postulacionCon(db, t);
    await escribeNegocio(silenciada);
    await propone(silenciada);
    await enPersona(db, silenciada.cuenta, () =>
      db.query("select empleo.silenciar_conversacion($1, $2, true)", [op(), silenciada.id]),
    );
    const f = await enLaLista(silenciada);
    assert.isNull(f.ultimo_mensaje_de);
    assert.strictEqual(f.entrevista_situacion, "propuesta");

    const bloqueada = await postulacionCon(db, t);
    await escribeNegocio(bloqueada);
    await bloquear(db, bloqueada.cuenta, bloqueada.id);
    assert.isNull((await enLaLista(bloqueada)).ultimo_mensaje_de);
  });
});
