// R8 de Talento, decisión 5: retirar con lo que vio la persona. Lo que ya se
// lee cerrado conserva su situación: retirarlo vacía la copia y el celular y
// lo quita de su lista (quitada_en), sin volverlo retirada, para que pueda
// postular otra vez si el aviso vuelve (RF-TAL-08). Si la postulación ya no
// está como la vio, no se hace nada y se responde cómo está.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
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

const retirar = (cuenta: string, id: string, desde: string) =>
  enPersona(
    db,
    cuenta,
    async () =>
      (
        await db.query<{ s: string }>("select empleo.retirar_postulacion($1, $2, $3) as s", [
          crypto.randomUUID(),
          id,
          desde,
        ])
      ).rows[0]?.s,
  );

const guardada = async (id: string) =>
  (
    await db.query<{
      situacion: string;
      copia: unknown;
      celular_enviado: string | null;
      quitada_en: Date | null;
    }>(
      "select situacion, copia, celular_enviado, quitada_en from empleo.postulacion where id = $1",
      [id],
    )
  ).rows[0];

describe("RF-TAL-23: retirar con lo que vio la persona", () => {
  it("RF-TAL-08: se quita de la lista una postulación cerrada y conserva su situación", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    // El aviso venció: se lee terminó su plazo, todavía enviada en la tabla.
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day' where id = $1",
      [aviso],
    );

    assert.strictEqual(await retirar(cuenta, id, "aviso_vencido"), "aviso_vencido");

    const fila = await guardada(id);
    assert.strictEqual(fila?.situacion, "aviso_vencido", "retirar lo cerrado lo volvió otra cosa");
    assert.isNull(fila?.copia, "la copia sigue guardada");
    assert.isNull(fila?.celular_enviado, "el celular sigue guardado");
    assert.isNotNull(fila?.quitada_en);
    const lista = await enPersona(
      db,
      cuenta,
      async () =>
        (await db.query<{ id: string }>("select id from empleo.mis_postulaciones(null, 50)")).rows,
    );
    assert.notInclude(
      lista.map((p) => p.id),
      id,
      "Mis postulaciones sigue mostrando lo que quitó",
    );
    // La regla de la tabla: con quitada_en, copia y celular vacíos.
    await db.exec("begin");
    const codigo = await codigoDeError(
      db,
      "update empleo.postulacion set celular_enviado = '999' where id = $1",
      [id],
    );
    await db.exec("rollback");
    assert.strictEqual(codigo, "23514");
  });

  it("RF-TAL-23: si ya cambió, responde cómo está", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    // La persona vio «Esperando respuesta»; mientras, el negocio respondió Me interesa.
    await enNegocio(db, g, async () => {
      await leer(db, [id]);
      await responder(db, id, "me_interesa");
    });
    assert.strictEqual(await retirar(cuenta, id, "enviada"), "me_interesa");
    assert.strictEqual(
      (await guardada(id))?.situacion,
      "me_interesa",
      "retiró sin que la persona lo viera",
    );
    // Con lo que ve ahora, se retira.
    assert.strictEqual(await retirar(cuenta, id, "me_interesa"), "retirada");
  });
});
