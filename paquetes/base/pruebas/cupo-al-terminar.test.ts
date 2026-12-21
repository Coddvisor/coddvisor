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
  enPersona,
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
    assert.strictEqual(
      vencida.a_la_vista,
      "aviso_vencido",
      "quien esperaba sigue leyendo que espera",
    );
    assert.strictEqual(vencida.guardada, "enviada", "algo escribió la postulación al vencer");
    // Me interesa sigue su proceso entero.
    assert.strictEqual((await lectura(enMeInteresa)).a_la_vista, "me_interesa");
  });
});

/** El cupo que ve la persona, por la misma puerta que lee la pantalla. */
const cupoDe = (cuenta: string) =>
  enPersona(db, cuenta, async () => {
    const r = await db.query<{ ocupadas: number; se_libera_en: Date | null }>(
      "select ocupadas, se_libera_en from empleo.mi_cupo('XA')",
    );
    return r.rows[0] as { ocupadas: number; se_libera_en: Date | null };
  });

describe("RF-TAL-23: el aviso que terminó no ocupa cupo", () => {
  it("RF-TAL-23: vence solo libera el cupo", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    await postularComo(db, cuenta, aviso);
    assert.strictEqual((await cupoDe(cuenta)).ocupadas, 1);

    await vencerAviso(aviso);

    assert.strictEqual(
      (await cupoDe(cuenta)).ocupadas,
      0,
      "la postulación a un aviso vencido sigue ocupando el cupo",
    );
  });

  it("RF-TAL-23: fuera del plazo para corregir libera el cupo", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    await postularComo(db, cuenta, aviso);
    // Cerrado para corregir: mientras dura el plazo, sigue esperando y ocupa.
    await db.query(
      `update empleo.aviso_publicado set situacion = 'cerrado', publicado_en = now() - interval '5 days',
         corregir_hasta = now() + interval '2 days' where id = $1`,
      [aviso],
    );
    const corrigiendo = await cupoDe(cuenta);
    assert.strictEqual(
      corrigiendo.ocupadas,
      1,
      "mientras se corrige, quien esperaba sigue esperando",
    );
    const plazo = (
      await db.query<{ c: Date }>(
        "select corregir_hasta as c from empleo.aviso_publicado where id = $1",
        [aviso],
      )
    ).rows[0]?.c;
    assert.strictEqual(
      corrigiendo.se_libera_en?.getTime(),
      plazo?.getTime(),
      "el cupo no dice que se libera cuando termina el plazo para corregir",
    );

    // El negocio no volvió dentro del plazo.
    await db.query(
      "update empleo.aviso_publicado set corregir_hasta = now() - interval '1 day' where id = $1",
      [aviso],
    );
    assert.strictEqual(
      (await cupoDe(cuenta)).ocupadas,
      0,
      "la postulación de un aviso que no volvió dentro del plazo sigue ocupando el cupo",
    );
  });
});
