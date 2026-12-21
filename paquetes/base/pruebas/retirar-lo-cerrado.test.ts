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

  it("RF-TAL-23: lo que la persona quitó de su lista no existe para el negocio", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day' where id = $1",
      [aviso],
    );
    assert.strictEqual(await retirar(cuenta, id, "aviso_vencido"), "aviso_vencido");

    const visto = await enNegocio(db, g, async () => ({
      lista: (
        await db.query<{ id: string }>(
          "select id from empleo.postulaciones_del_aviso($1, null, 50)",
          [aviso],
        )
      ).rows.map((p) => p.id),
      seguimiento: await codigoDeError(db, "select empleo.seguimiento_de_postulacion($1)", [id]),
      leer: await codigoDeError(
        db,
        "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
        [[id]],
      ),
      responder: await codigoDeError(
        db,
        "select empleo.responder(gen_random_uuid(), $1, 'me_interesa', null, 1)",
        [id],
      ),
    }));
    // La pantalla del negocio no sabe mostrar aviso_vencido guardado: no le llega.
    assert.notInclude(visto.lista, id, "la lista de postulantes muestra lo que la persona quitó");
    assert.strictEqual(visto.seguimiento, "CV064");
    assert.strictEqual(visto.leer, "CV064");
    assert.strictEqual(visto.responder, "CV064");
  });

  it("RF-TAL-23: se puede quitar lo que se lee cerrado, esté guardado así o solo se lea", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const leida = await personaConPerfil(db);
    const soloLeida = await postularComo(db, leida, aviso);
    const escrita = await personaConPerfil(db);
    const guardadaCerrada = await postularComo(db, escrita, aviso);
    // Una ya escrita aviso_cerrado (como lo hará cerrar el aviso), la otra
    // todavía enviada: las dos se leen cerradas.
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day' where id = $1",
      [aviso],
    );
    await db.query("update empleo.postulacion set situacion = 'aviso_cerrado' where id = $1", [
      guardadaCerrada,
    ]);
    const sePuede = (cuenta: string, id: string) =>
      enPersona(
        db,
        cuenta,
        async () =>
          (
            await db.query<{ j: { sePuedeRetirar: boolean; situacionALaVista: string } }>(
              "select empleo.mi_postulacion($1) as j",
              [id],
            )
          ).rows[0]?.j,
      );
    const a = await sePuede(leida, soloLeida);
    const b = await sePuede(escrita, guardadaCerrada);
    assert.strictEqual(a?.situacionALaVista, "aviso_vencido");
    assert.isTrue(a?.sePuedeRetirar, "lo que solo se lee cerrado no ofrece quitarlo");
    assert.strictEqual(b?.situacionALaVista, "aviso_cerrado");
    assert.isTrue(b?.sePuedeRetirar, "lo que se guardó cerrado no ofrece quitarlo");
    // Y retirar_postulacion acepta lo mismo que ofrece.
    assert.strictEqual(await retirar(escrita, guardadaCerrada, "aviso_cerrado"), "aviso_cerrado");
  });
});
