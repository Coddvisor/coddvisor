// R8 de Talento (RF-TAL-23): cuando el aviso termina, quien esperaba deja de
// esperar, sin un trabajo que pueda fallar. El vencimiento del aviso y el
// plazo para corregir que pasó no escriben nada: los lee
// empleo.postulacion_a_la_vista con la hora. El reloj se mueve poniendo las
// fechas del aviso en el pasado con el dueño de la base, como las pruebas de
// RF-TAL-15.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  leer,
  negocioNuevo,
  personaConPerfil,
  postularComo,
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

/** El aviso venció ayer: se publicó hace 40 días. */
const vencerAviso = (aviso: string) =>
  db.query(
    "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day' where id = $1",
    [aviso],
  );

/** Cómo se lee la postulación hoy, y cómo está guardada. */
async function lectura(id: string): Promise<{ a_la_vista: string | null; guardada: string }> {
  const r = await db.query<{ a_la_vista: string | null; guardada: string }>(
    `select empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as a_la_vista,
            p.situacion as guardada
       from empleo.postulacion p join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
      where p.id = $1`,
    [id],
  );
  assert.isDefined(r.rows[0], "la postulación no existe");
  return r.rows[0] as { a_la_vista: string | null; guardada: string };
}

describe("RF-TAL-23: el aviso que termina solo", () => {
  it("RF-TAL-23: vence solo: se lee terminó su plazo, sin trabajo", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const sinRespuesta = await postularComo(db, await personaConPerfil(db), aviso);
    const enMeInteresa = await postularComo(db, await personaConPerfil(db), aviso);
    await enNegocio(db, g, async () => {
      await leer(db, [enMeInteresa]);
      await responder(db, enMeInteresa, "me_interesa");
    });
    assert.strictEqual((await lectura(sinRespuesta)).a_la_vista, "enviada");

    await vencerAviso(aviso);

    const vencida = await lectura(sinRespuesta);
    assert.strictEqual(vencida.a_la_vista, "aviso_vencido", "quien esperaba sigue leyendo que espera");
    assert.strictEqual(vencida.guardada, "enviada", "algo escribió la postulación al vencer");
    // Me interesa sigue su proceso entero.
    assert.strictEqual((await lectura(enMeInteresa)).a_la_vista, "me_interesa");
  });
});
