// Retirar la postulación vacía también la huella del texto que la persona
// guardó para repetir sus mensajes (RF-TAL-13, RF-TAL-20). Lo encontró la
// revisión adversaria de R11, y ya pasaba antes: empleo.retirar_postulacion
// buscaba «los mensajes de la persona» después de vaciarles la cuenta, y la
// búsqueda no encontraba nada. Ahora vacía lo que la persona guardó antes de
// vaciar la conversación.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { hastaLaEntrevista, postulante } from "./salida.ts";
import {
  avisoVisible,
  enPersona,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let g: Negocio;
let aviso: string;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  const t = await equipo(db);
  g = await negocioNuevo(db);
  aviso = await avisoVisible(db, g, t);
}, 180_000);
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-13: retirar vacía también la huella de lo que la persona escribió", () => {
  it("RF-TAL-13: después de retirar, la operación guardada de su mensaje no guarda la huella ni el resultado", async () => {
    const p = await postulante(db);
    const { id } = await hastaLaEntrevista(db, g, aviso, p);
    const antes = await db.query<{ n: number }>(
      `select count(*)::int as n from empleo.operacion_de_persona o
        where o.tipo = 'escribir_mensaje' and o.huella is not null
          and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = $1)`,
      [id],
    );
    assert.strictEqual(antes.rows[0]?.n, 1, "control: su mensaje dejó su operación con huella");

    await enPersona(db, p.cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion(gen_random_uuid(), $1, empleo.mi_postulacion($1) ->> 'situacionALaVista')",
        [id],
      ),
    );

    const mensajes = await db.query<{ texto: string | null; cuenta_id: string | null }>(
      "select texto, cuenta_id from empleo.mensaje where postulacion_id = $1 and quien = 'persona'",
      [id],
    );
    assert.deepEqual(
      mensajes.rows,
      [{ texto: null, cuenta_id: null }],
      "control: retirar vació el mensaje",
    );
    const quedan = await db.query<{ n: number }>(
      `select count(*)::int as n from empleo.operacion_de_persona o
        where o.tipo = 'escribir_mensaje' and (o.huella is not null or o.resultado is not null)
          and o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = $1)`,
      [id],
    );
    assert.strictEqual(
      quedan.rows[0]?.n,
      0,
      "el mensaje quedó vacío y su operación guardada sigue con la huella de su texto",
    );
  });
});
