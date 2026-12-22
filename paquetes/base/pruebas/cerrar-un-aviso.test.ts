// R8 de Talento (RF-TAL-23): cerrar un aviso le responde a quien esperaba.
// Esta solicitud trae lo que lee cada lado; el cierre con motivo llega con
// empleo.cerrar_aviso(op_id, aviso, motivo, desde) en la solicitud 3. Hasta
// entonces, las pruebas cierran la cara pública como el dueño de la base, como
// lo dejará esa puerta.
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

/** La cara pública cerrada para corregir, con su plazo dentro de las fechas del aviso. */
const cerrarParaCorregir = (aviso: string, plazo = "2 days") =>
  db.query(
    `update empleo.aviso_publicado set situacion = 'cerrado', publicado_en = now() - interval '5 days',
       corregir_hasta = now() + $2::interval where id = $1`,
    [aviso, plazo],
  );

interface EnLista {
  id: string;
  situacion: string;
  situacion_a_la_vista: string;
  corregir_hasta: Date | null;
  ocupa_cupo: boolean;
}

const miLista = (cuenta: string) =>
  enPersona(
    db,
    cuenta,
    async () => (await db.query<EnLista>("select * from empleo.mis_postulaciones(null, 50)")).rows,
  );

const miPostulacion = (cuenta: string, id: string) =>
  enPersona(
    db,
    cuenta,
    async () =>
      (
        await db.query<{
          p: {
            situacion: string;
            situacionALaVista: string;
            corregirHasta: string | null;
            ocupaCupo: boolean;
          };
        }>("select empleo.mi_postulacion($1) as p", [id])
      ).rows[0]?.p,
  );

describe("RF-TAL-23: lo que lee la persona", () => {
  it("RF-TAL-23: la persona ve que el negocio lo está corrigiendo", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    await cerrarParaCorregir(aviso);

    const [enLista] = await miLista(cuenta);
    assert.strictEqual(enLista?.id, id);
    assert.strictEqual(
      enLista?.situacion_a_la_vista,
      "enviada",
      "mientras se corrige, sigue esperando",
    );
    assert.isNotNull(
      enLista?.corregir_hasta,
      "la lista no dice que el negocio lo está corrigiendo",
    );
    assert.isTrue(enLista?.ocupa_cupo);

    const detalle = await miPostulacion(cuenta, id);
    assert.strictEqual(detalle?.situacionALaVista, "enviada");
    assert.isNotNull(
      detalle?.corregirHasta,
      "el detalle no dice que el negocio lo está corrigiendo",
    );

    // Pasó el plazo sin volver: se lee que el negocio lo cerró y no ocupa cupo.
    await db.query(
      "update empleo.aviso_publicado set corregir_hasta = now() - interval '1 day' where id = $1",
      [aviso],
    );
    const [cerrada] = await miLista(cuenta);
    assert.strictEqual(cerrada?.situacion_a_la_vista, "aviso_cerrado");
    assert.isFalse(cerrada?.ocupa_cupo, "lo que se lee cerrado sigue ocupando cupo");
    const detalleCerrado = await miPostulacion(cuenta, id);
    assert.strictEqual(detalleCerrado?.situacionALaVista, "aviso_cerrado");
    assert.isFalse(detalleCerrado?.ocupaCupo);
  });
});

describe("RF-TAL-23: lo que lee el negocio", () => {
  it("RF-TAL-23: lo que ya se lee cerrado no recibe respuesta", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const id = await postularComo(db, await personaConPerfil(db), aviso);
    await enNegocio(db, g, () => leer(db, [id]));
    // El aviso venció: quien esperaba ya lee que terminó su plazo.
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day' where id = $1",
      [aviso],
    );

    const [leida] = await enNegocio(db, g, () => leer(db, [id]));
    const fila = leida as unknown as { situacion_a_la_vista: string; pasos: unknown[] };
    assert.strictEqual(fila.situacion_a_la_vista, "aviso_vencido");
    assert.deepEqual(fila.pasos, [], "el negocio ve toques sobre lo que ya se lee cerrado");

    const codigo = await enNegocio(db, g, () =>
      codigoDeError(db, "select empleo.responder($1, $2, 'me_interesa', null, $3)", [
        crypto.randomUUID(),
        id,
        (leida as { version: number }).version,
      ]),
    );
    assert.strictEqual(codigo, "CV094", "el negocio respondió lo que la persona ya leyó cerrado");

    const lista = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<{ id: string; situacion_a_la_vista: string }>(
            "select id, situacion_a_la_vista from empleo.postulaciones_del_aviso($1, null, 50)",
            [aviso],
          )
        ).rows,
    );
    assert.strictEqual(lista.find((p) => p.id === id)?.situacion_a_la_vista, "aviso_vencido");

    const seguimiento = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<{ s: { situacionALaVista: string } }>(
            "select empleo.seguimiento_de_postulacion($1) as s",
            [id],
          )
        ).rows[0]?.s,
    );
    assert.strictEqual(seguimiento?.situacionALaVista, "aviso_vencido");
  });
});
