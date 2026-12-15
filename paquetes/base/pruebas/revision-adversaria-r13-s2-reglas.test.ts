// Revisión adversaria de R13, solicitud 2: las reglas propias (03 y 06).
// Cada prueba fue un hallazgo de la revisión y queda como prueba permanente.
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, comoSuperusuario } from "./apoyo.ts";
import { type Equipo, enEquipo, equipo, postulacionCon, sembrarTalento } from "./talento.ts";

let db: PGlite;
let revisa: Equipo;
let cifras: Equipo;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db); // XA: America/Lima desde 2000-01-01
  revisa = await equipo(db);
  cifras = await equipo(db, "solo_cifras");
});
afterAll(async () => {
  await db.close();
});

describe("03 «Toda regla tiene fecha»: la zona del país se lee con la fecha del hecho", () => {
  it("RF-TAL-24: un día de hace 20 días se cuenta con la zona que regía ese día, no con la de hoy", async () => {
    // Una postulación enviada hace 20 días a las 12:00 UTC: en Lima son las 07:00 de ese día.
    const caso = await postulacionCon(db, revisa, null);
    await comoSuperusuario(db);
    const d = (
      await db.query<{ d: string }>(
        "select ((pg_catalog.now() at time zone 'UTC')::date - 20)::text as d",
      )
    ).rows[0]?.d as string;
    await db.exec("set session_replication_role = replica");
    await db.query(
      "update empleo.postulacion set enviada_en = ($2::date + time '12:00') at time zone 'UTC' where id = $1",
      [caso.id, d],
    );
    await db.exec("set session_replication_role = origin");
    const antes = await enEquipo(db, cifras, async () => {
      const r = await db.query<{ c: { serie: { postulaciones: number }[] } }>(
        "select empleo.cifras_de_talento('XA', $1::date, $1::date, 'dia') as c",
        [d],
      );
      return r.rows[0]?.c;
    });
    assert.equal(antes?.serie[0]?.postulaciones, 1, "control: sin el cambio de zona, cuenta 1");
    await comoSuperusuario(db);
    // Hace 10 días, el país cambió de zona (UTC+12): desde entonces, no antes.
    await db.query(
      `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, norma_fuente)
         values ('XA', 'pais.zona_horaria', (pg_catalog.now() at time zone 'UTC')::date - 10, 'texto', 'Etc/GMT-12', 'cambio de prueba')`,
    );
    const c = await enEquipo(db, cifras, async () => {
      const r = await db.query<{ c: { serie: { postulaciones: number }[] } }>(
        "select empleo.cifras_de_talento('XA', $1::date, $1::date, 'dia') as c",
        [d],
      );
      return r.rows[0]?.c;
    });
    // Con la zona de ese día (Lima), la postulación es de d. Con la de hoy (UTC+12), cae en d + 1.
    assert.equal(c?.serie[0]?.postulaciones, 1);
  });
});

describe("textos: cada código que devuelven las cifras tiene su nombre en el catálogo", () => {
  it("RF-TAL-24: los equipos (celular, computadora, tableta) tienen clave de texto, como las páginas y los orígenes", async () => {
    // Que cada clave exista en el catálogo de textos lo revisa el paquete de
    // textos («toda clave que usa el código o la base existe»): aquí, que la tenga.
    await comoSuperusuario(db);
    const equipos = (
      await db.query<{ codigo: string; clave: string }>(
        "select codigo, clave_de_texto as clave from empleo.equipo_de_visita where estado = 'activo'",
      )
    ).rows;
    assert.sameMembers(
      equipos.map((e) => e.codigo),
      ["celular", "computadora", "tableta"],
    );
    const sinNombre = equipos
      .filter((e) => e.clave !== `talento.equipo.equipos.${e.codigo}`)
      .map((e) => e.codigo);
    assert.deepEqual(sinNombre, [], "estos equipos no tienen su nombre en el catálogo");
  });
});
