// RF-TAL-65, RF-TAL-04 y RF-TAL-18 (R58, T7 y T8): quién lee cómo responde un negocio. El público, por la puerta del
// aviso; el negocio, por la suya. Todo se llama con el rol de la aplicación.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import { conHistoria, enPublico, unaVuelta } from "./respuesta.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  integrante,
  type Negocio,
  negocioNuevo,
  rucConsultado,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 180_000);
afterAll(async () => {
  await db.close();
});

interface MiRespuesta {
  publica: { porcentaje: number | null; dias: number | null; rapido: boolean } | null;
  laVe: boolean;
  completa: { porcentaje: number; dias: number | null } | null;
  minimoDePersonas: number;
  diasParaResponder: number;
}
const mia = (g: Negocio, cuenta = g.cuenta) =>
  enNegocio(
    db,
    g,
    async () =>
      (await db.query<{ r: MiRespuesta }>("select empleo.mi_respuesta() as r")).rows[0]
        ?.r as MiRespuesta,
    cuenta,
  );

/** Un negocio de empresa con su aviso a la vista y su cifra ya medida. */
async function medido(historia: Parameters<typeof conHistoria>[3]): Promise<[Negocio, string]> {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t);
  await conHistoria(db, g, aviso, historia);
  await unaVuelta(db);
  return [g, aviso];
}

describe("RF-TAL-65: lo que lee el público en un aviso", () => {
  it("RF-TAL-65: de una empresa, el porcentaje y los días, alta o baja", async () => {
    const [, alta] = await medido({ respondidas: 5 });
    assert.deepStrictEqual(await enPublico(db, alta), {
      porcentaje: 100,
      dias: 2,
      es_rapida: true,
    });
    const [, baja] = await medido({ respondidas: 1, sinRespuesta: 4 });
    assert.deepStrictEqual(await enPublico(db, baja), {
      porcentaje: 20,
      dias: 2,
      es_rapida: false,
    });
  });

  it("RF-TAL-65 y RF-TAL-04: de una persona, solo la etiqueta; y si no la gana, nada", async () => {
    const [g, aviso] = await medido({ respondidas: 5 });
    await rucConsultado(db, g, true);
    assert.deepStrictEqual(await enPublico(db, aviso), {
      porcentaje: null,
      dias: null,
      es_rapida: true,
    });
    const [lento, otro] = await medido({ respondidas: 1, sinRespuesta: 4 });
    await rucConsultado(db, lento, true);
    assert.isNull(await enPublico(db, otro));
  });

  it("RF-TAL-65 y RF-TAL-04: si el RUC se corrigió y todavía no se consulta, no salen números", async () => {
    const [g, aviso] = await medido({ respondidas: 5 });
    await db.exec("alter table control.verificacion_negocio disable trigger user");
    await db.query(
      "update control.verificacion_negocio set estado = 'inactivo' where negocio_id = $1",
      [g.negocio],
    );
    await db.exec("alter table control.verificacion_negocio enable trigger user");
    assert.deepStrictEqual(await enPublico(db, aviso), {
      porcentaje: null,
      dias: null,
      es_rapida: true,
    });
  });

  it("RF-TAL-65: sin cifra, o con el aviso que ya no está a la vista, nada", async () => {
    const [, pocas] = await medido({ respondidas: 4 });
    assert.isNull(await enPublico(db, pocas));
    const [g, aviso] = await medido({ respondidas: 5 });
    await enNegocio(db, g, () =>
      db.query("select empleo.cerrar_aviso(gen_random_uuid(), $1, 'termino', 'publicado')", [
        aviso,
      ]),
    );
    assert.isNull(await enPublico(db, aviso));
    assert.isNull(await enPublico(db, crypto.randomUUID()));
  });
});

describe("RF-TAL-65 y RF-TAL-18: lo que lee el negocio", () => {
  it("RF-TAL-65: la dueña lee lo público, la completa y con qué se mide", async () => {
    const [g] = await medido({ respondidas: 4, sinRespuesta: 1 });
    assert.deepStrictEqual(await mia(g), {
      publica: { porcentaje: 80, dias: 2, rapido: true },
      laVe: true,
      completa: { porcentaje: 80, dias: 2 },
      minimoDePersonas: 5,
      diasParaResponder: 10,
    });
  });

  it("RF-TAL-65: sin cifra lee desde cuántas personas sale", async () => {
    const g = await negocioNuevo(db);
    const r = await mia(g);
    assert.isNull(r.publica);
    assert.isNull(r.completa);
    assert.strictEqual(r.minimoDePersonas, 5);
  });

  it("RF-TAL-65 y RF-TAL-18: el encargado de un local lee solo lo público", async () => {
    const [g] = await medido({ respondidas: 5 });
    const encargado = await integrante(db, g, "encargado", g.local);
    const r = await mia(g, encargado);
    assert.deepInclude(r, { laVe: false, completa: null });
    assert.deepStrictEqual(r.publica, { porcentaje: 100, dias: 2, rapido: true });
  });

  it("RF-TAL-65 y RF-TAL-04: con RUC de persona, la completa solo a quien administra", async () => {
    const [g] = await medido({ respondidas: 5 });
    await rucConsultado(db, g, true);
    const encargado = await integrante(db, g, "encargado", g.local);
    assert.deepStrictEqual((await mia(g)).completa, { porcentaje: 100, dias: 2 });
    const r = await mia(g, encargado);
    assert.deepStrictEqual(r.publica, { porcentaje: null, dias: null, rapido: true });
    assert.isNull(r.completa);
  });

  it("RF-TAL-65 y RF-TAL-04: con RUC de persona, tampoco quien revisa en todo el negocio y no administra", async () => {
    const [g] = await medido({ respondidas: 5 });
    const encargado = await integrante(db, g, "encargado");
    assert.isTrue((await mia(g, encargado)).laVe, "control: con RUC de empresa la ve");
    await rucConsultado(db, g, true);
    assert.deepInclude(await mia(g, encargado), { laVe: false, completa: null });
  });

  it("RF-TAL-65: quien dejó de ser parte del negocio con la pantalla abierta no lee nada", async () => {
    const [g] = await medido({ respondidas: 5 });
    const antes = await integrante(db, g, "encargado");
    const error = await enNegocio(
      db,
      g,
      async () => {
        await db.exec("reset role");
        await db.query(
          "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
          [g.negocio, antes],
        );
        await db.exec("set local role coddvisor_app");
        return codigoDeError(db, "select empleo.mi_respuesta()");
      },
      antes,
    );
    assert.strictEqual(error, "CV042");
  });

  it("RF-TAL-65: sin un negocio abierto no responde, y las de adentro no las ejecuta la aplicación", async () => {
    const g = await negocioNuevo(db);
    for (const llamada of [
      "select * from empleo.respuesta_publica(gen_random_uuid())",
      "select * from empleo.medir_respuesta(gen_random_uuid(), 'XA', now(), now())",
      "select identidad.puede_en_todo_el_negocio('talento.revisar_postulantes')",
    ])
      assert.strictEqual(
        await enNegocio(db, g, () => codigoDeError(db, llamada)),
        "42501",
        llamada,
      );
    await db.exec("begin; set local role coddvisor_app;");
    assert.isNotNull(await codigoDeError(db, "select empleo.mi_respuesta()"));
    await db.exec("rollback");
  });
});
