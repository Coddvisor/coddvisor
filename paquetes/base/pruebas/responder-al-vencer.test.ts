// RF-TAL-23: lo que la persona ya leyó cerrado queda cerrado. responder decide
// si la postulación ya terminó con la hora de después de trabar la fila, no
// con la hora en que empezó su transacción: si la espera por la fila cruzó el
// vencimiento del aviso, la persona ya pudo leer «terminó su plazo» (hallazgo
// 1 de la revisión adversaria de la solicitud 594). PGlite tiene una sola
// conexión: la espera por la fila se imita con pg_sleep dentro de la
// transacción del negocio. La carrera con dos conexiones está en
// aplicaciones/servidor/pruebas/carreras/responder-al-vencer-a-la-vez.test.ts.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  leer,
  negocioNuevo,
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

describe("RF-TAL-23: responder mientras el aviso vence", () => {
  it("RF-TAL-23: si el aviso vence mientras el negocio espera, la respuesta no entra (CV094)", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const id = await postularComo(db, await personaConPerfil(db), aviso);
    const version = await enNegocio(db, g, async () => (await leer(db, [id]))[0]?.version);
    // El aviso vence en medio segundo, por el reloj.
    await db.query(
      "update empleo.aviso_publicado set vence_en = clock_timestamp() + interval '500 milliseconds' where id = $1",
      [aviso],
    );

    const codigo = await enNegocio(db, g, async () => {
      // La transacción del negocio empezó con el aviso vigente; espera, como
      // esperaría la fila de la postulación, y el aviso vence mientras tanto.
      await db.query("select pg_sleep(1)");
      return codigoDeError(db, "select empleo.responder($1, $2, 'me_interesa', null, $3)", [
        crypto.randomUUID(),
        id,
        version,
      ]);
    });

    assert.strictEqual(codigo, "CV094");
    const fila = (
      await db.query<{ situacion: string; a_la_vista: string }>(
        `select p.situacion, empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as a_la_vista
           from empleo.postulacion p join empleo.aviso_publicado a on a.id = p.aviso_publicado_id where p.id = $1`,
        [id],
      )
    ).rows[0];
    assert.strictEqual(fila?.situacion, "enviada");
    assert.strictEqual(fila?.a_la_vista, "aviso_vencido");
  });
  it("RF-TAL-23: la regla de lectura solo la ejecutan las puertas, no la aplicación", async () => {
    const r = await db.query<{ app: boolean; puertas: boolean }>(
      `select has_function_privilege('coddvisor_app', p, 'execute') as app,
              has_function_privilege('coddvisor_puertas_empleo', p, 'execute') as puertas
         from (select 'empleo.postulacion_a_la_vista(text, text, timestamptz, timestamptz, timestamptz)'::regprocedure as p) f`,
    );
    assert.deepStrictEqual(r.rows[0], { app: false, puertas: true });
  });
});
