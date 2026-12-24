// La migración de R48 de Talento que le da a cada entrevista las horas que ofrece (RF-TAL-56), sobre una base
// que ya tiene entrevistas: una propuesta a hora fija y dos aceptadas que se cruzan en el mismo local. Migra con
// el camino real: todas las de antes, los datos con las puertas de antes, y después las de esta ronda.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { baseVacia, codigoDeError, crearMigrador, MIGRADOR } from "./apoyo.ts";
import {
  aceptar,
  type Caso,
  enDias,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  otraPostulacion,
  postulacionCon,
  proponer,
  sembrarTalento,
} from "./talento.ts";

const PRIMERA = "20270119090000_horas_de_la_entrevista.sql";

type Fila = Record<string, unknown> & { id: string; version: number };
let db: PGlite;
let antes: Fila[];
let despues: Fila[];
type ConEntrevista = Caso & { entrevista: string };
let una: ConEntrevista;
let otra: ConEntrevista;
let propuesta: ConEntrevista;

const entrevistas = async () =>
  (await db.query<Fila>("select * from empleo.entrevista order by id")).rows;

beforeAll(async () => {
  const todas = await migracionesDe("talento-comunidad");
  assert.isTrue(
    todas.some((m) => m.nombre === PRIMERA),
    `no está ${PRIMERA}`,
  );
  const aplicar = (cuales: (nombre: string) => boolean) =>
    aplicarMigraciones(
      (sql) => db.exec(sql),
      todas.filter((m) => cuales(m.nombre)),
      MIGRADOR,
    );
  db = await baseVacia();
  await crearMigrador(db);
  await aplicar((n) => n < PRIMERA);
  await sembrarTalento(db);
  const t = await equipo(db);
  const c = await postulacionCon(db, t);
  const conEntrevista = async (p: Caso, hora: string, acepta = true) => {
    const e = await enNegocio(db, c.g, () => proponer(db, p.id, enDias(1), hora));
    if (acepta) await enPersona(db, p.cuenta, () => aceptar(db, e));
    return { ...p, entrevista: e };
  };
  una = await conEntrevista(c, "10:00");
  otra = await conEntrevista(await otraPostulacion(db, c), "10:00");
  propuesta = await conEntrevista(await otraPostulacion(db, c), "16:00", false);
  antes = await entrevistas();
  await aplicar((n) => n >= PRIMERA);
  despues = await entrevistas();
}, 300_000);
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-56: las entrevistas de antes de ofrecer horas", () => {
  it("RF-TAL-56: la migración pasa aunque dos aceptadas ya se crucen, y no cambia ninguna", () => {
    assert.lengthOf(antes, 3);
    const nuevas = ["ofrece_desde", "ofrece_hasta", "minutos", "termina_en", "cierre_sin_hora"];
    assert.deepStrictEqual(
      despues,
      antes.map((f) => ({ ...f, ...Object.fromEntries(nuevas.map((c) => [c, null])) })),
    );
  });

  it("RF-TAL-56: dos cruzadas de antes se pueden cancelar", async () => {
    await db.exec("begin");
    for (const e of [una, otra])
      assert.isNull(
        await codigoDeError(
          db,
          "update empleo.entrevista set situacion = 'cancelada', lado_que_cancelo = 'persona', cancelada_en = now() where id = $1",
          [e.entrevista],
        ),
      );
    await db.exec("rollback");
  });

  it("RF-TAL-56: una propuesta de antes a hora fija se acepta como una sola hora, y queda con sus minutos", async () => {
    assert.strictEqual(
      await enPersona(db, propuesta.cuenta, () => aceptar(db, propuesta.entrevista)),
      "aceptada",
    );
    assert.strictEqual((await entrevista(db, propuesta.entrevista)).situacion, "aceptada");
    const r = await db.query<{ minutos: number; dura: number }>(
      "select minutos, extract(epoch from termina_en - inicia_en)::int / 60 as dura from empleo.entrevista where id = $1",
      [propuesta.entrevista],
    );
    assert.deepStrictEqual(r.rows[0], { minutos: 20, dura: 20 });
  });
});
