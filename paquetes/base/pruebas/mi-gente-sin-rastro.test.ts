// RF-TAL-64, RF-TAL-20 (R57): lo que ya no hace falta guardar de Mi gente no deja por dónde
// llegar a la persona: ni por su lugar en la lista, ni por la hora en que salió.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { guardarEnMiGente, llamar } from "./mi-gente.ts";
import {
  avisoVisible,
  bloquear,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  postulacionCon,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(() => db.close());

async function vuelta() {
  await db.exec("begin; set local role coddvisor_trabajos");
  await db.query("select empleo.trabajo_anonimizar_vencidos(100, null, false)");
  await db.exec("commit");
}
const terminado = (aviso: string) =>
  db.query(
    "update empleo.aviso_publicado set publicado_en = now() - interval '900 days', vence_en = now() - interval '800 days' where id = $1",
    [aviso],
  );
const filas = async (sql: string, p: unknown[]) => (await db.query(sql, p)).rows;

describe("RF-TAL-64: Mi gente no deja rastro (revisión adversaria de R57, solicitud 1)", () => {
  it("RF-TAL-64, RF-TAL-20: vaciado el aviso, su llamado ya no dice a quién se invitó", async () => {
    const c = await postulacionCon(db, t, "para_la_proxima");
    const otro = await avisoVisible(db, c.g, t);
    await llamar(db, await guardarEnMiGente(db, c), otro);
    await terminado(otro);
    await vuelta();
    assert.deepStrictEqual(
      await filas(
        `select g.cuenta_id, l.aviso_publicado_id, l.situacion from empleo.llamado l
           join empleo.mi_gente g on g.id = l.mi_gente_id
          where l.aviso_publicado_id = $1 and g.cuenta_id is not null`,
        [otro],
      ),
      [],
    );
  });

  it("RF-TAL-64, RF-TAL-13, RF-TAL-20: vaciada la postulación de quien bloqueó, su hora no la vuelve a ligar", async () => {
    const c = await postulacionCon(db, t, "para_la_proxima");
    await guardarEnMiGente(db, c);
    await bloquear(db, c.cuenta, c.id);
    await terminado(c.aviso);
    await vuelta();
    assert.deepStrictEqual(
      await filas(
        `select b.cuenta_id, g.postulacion_id, g.puesto from empleo.mi_gente g
           join empleo.bloqueo b on b.negocio_id = g.negocio_id and b.bloqueado_en = g.terminada_en
          where g.negocio_id = $1 and g.situacion = 'olvidada' and b.cuenta_id is not null`,
        [c.g.negocio],
      ),
      [],
    );
  });

  it("RF-TAL-64, RNF-SEG-01: la aplicación, como negocio dueño, otro negocio u otra persona, no ve ni cambia nada", async () => {
    const c = await postulacionCon(db, t, "para_la_proxima");
    const gente = await guardarEnMiGente(db, c);
    await llamar(db, gente, await avisoVisible(db, c.g, t));
    const otro = await postulacionCon(db, t, null);
    const mira = async () => [
      (await db.query("select 1 from empleo.mi_gente where id = $1", [gente])).rows.length,
      (await db.query("select 1 from empleo.llamado where mi_gente_id = $1", [gente])).rows.length,
    ];
    assert.deepStrictEqual(await enNegocio(db, c.g, mira), [0, 0]);
    assert.deepStrictEqual(await enNegocio(db, otro.g, mira), [0, 0]);
    assert.deepStrictEqual(await enPersona(db, otro.cuenta, mira), [0, 0]);
    assert.deepStrictEqual(await enPersona(db, c.cuenta, mira), [1, 1]);
  });
});
