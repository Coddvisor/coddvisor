// Me interesa, Para la próxima y Esta vez no (RF-TAL-12). La postulación
// cambia solo por las transiciones del catálogo, Esta vez no lleva un motivo
// de la lista cerrada que el aviso respalde, y los motivos los ven solo la
// persona y ese negocio.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  integrante,
  leer,
  type Negocio,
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

interface Caso {
  g: Negocio;
  aviso: string;
  cuenta: string;
  id: string;
}

async function caso(pideExperiencia = false, leida = true): Promise<Caso> {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t, pideExperiencia);
  const cuenta = await personaConPerfil(db);
  const id = await postularComo(db, cuenta, aviso);
  if (leida) await enNegocio(db, g, () => leer(db, [id]));
  return { g, aviso, cuenta, id };
}

const intentar = (c: Caso, toque: string, motivo: string | null, version?: number) =>
  enNegocio(db, c.g, async () => {
    const v =
      version ??
      (
        await db.query<{ v: number }>(
          "select version as v from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
          [[c.id]],
        )
      ).rows[0]?.v;
    return codigoDeError(db, "select empleo.responder($1, $2, $3, $4, $5)", [
      crypto.randomUUID(),
      c.id,
      toque,
      motivo,
      v,
    ]);
  });

const situacion = async (id: string) =>
  (
    await db.query<{ s: string; m: string | null }>(
      "select situacion as s, motivo_codigo as m from empleo.postulacion where id = $1",
      [id],
    )
  ).rows[0];

describe("RF-TAL-12: los tres toques", () => {
  it("RF-TAL-12: Me interesa cambia la situación y deja el paso en la línea de tiempo de la persona", async () => {
    const c = await caso();
    const s = await enNegocio(db, c.g, () => responder(db, c.id, "me_interesa"));
    assert.strictEqual(s, "me_interesa");
    const p = await enPersona(
      db,
      c.cuenta,
      async () =>
        (
          await db.query<{ p: { situacion: string; eventos: { hacia: string; quien: string }[] } }>(
            "select empleo.mi_postulacion($1) as p",
            [c.id],
          )
        ).rows[0]?.p,
    );
    assert.strictEqual(p?.situacion, "me_interesa");
    assert.deepStrictEqual(
      (p?.eventos ?? []).map((e) => [e.hacia, e.quien]),
      [
        ["enviada", "persona"],
        ["me_interesa", "negocio"],
      ],
    );
  });

  it("RF-TAL-12: un paso que el catálogo no tiene se rechaza (CV065)", async () => {
    const c = await caso();
    assert.strictEqual(await intentar(c, "retirada", null), "CV065");
    assert.strictEqual(await intentar(c, "olvidada", null), "CV065");
    assert.strictEqual(await intentar(c, "contratada", null), "CV065");
    await enNegocio(db, c.g, () => responder(db, c.id, "me_interesa"));
    // Desde Me interesa, el negocio ya puede responder Para la próxima o Esta
    // vez no (RF-TAL-12, cambio del 8-dic-2026, R8): volver a esperar, no.
    assert.strictEqual(await intentar(c, "enviada", null), "CV065");
    assert.strictEqual(await intentar(c, "me_interesa", null), "CV065");
    assert.strictEqual((await situacion(c.id))?.s, "me_interesa");
  });

  it("RF-TAL-12: en un aviso que no pide experiencia, «le faltó experiencia» se rechaza (CV066)", async () => {
    const c = await caso(false);
    assert.strictEqual(await intentar(c, "esta_vez_no", "experiencia"), "CV066");
    assert.strictEqual((await situacion(c.id))?.s, "enviada");
  });

  it("RF-TAL-12: en un aviso que pide experiencia, «le faltó experiencia» vale", async () => {
    const c = await caso(true);
    assert.strictEqual(await intentar(c, "esta_vez_no", "experiencia"), null);
    assert.deepStrictEqual(await situacion(c.id), { s: "esta_vez_no", m: "experiencia" });
  });

  it("RF-TAL-12: Esta vez no sin motivo, un motivo que no está en la lista o un motivo en otro toque se rechazan (CV066)", async () => {
    const c = await caso();
    assert.strictEqual(await intentar(c, "esta_vez_no", null), "CV066");
    assert.strictEqual(await intentar(c, "esta_vez_no", "no_me_gusto"), "CV066");
    assert.strictEqual(await intentar(c, "me_interesa", "otra_persona"), "CV066");
    assert.strictEqual(await intentar(c, "para_la_proxima", null), null);
  });

  it("RF-TAL-12: el motivo lo ven la persona y ese negocio, y nadie más", async () => {
    const c = await caso();
    await enNegocio(db, c.g, () => responder(db, c.id, "esta_vez_no", "otra_persona"));
    const delNegocio = await enNegocio(db, c.g, () => leer(db, [c.id]));
    assert.strictEqual(delNegocio[0]?.motivo_codigo, "otra_persona");
    const deLaPersona = await enPersona(
      db,
      c.cuenta,
      async () =>
        (await db.query<{ p: { motivo: string } }>("select empleo.mi_postulacion($1) as p", [c.id]))
          .rows[0]?.p.motivo,
    );
    assert.strictEqual(deLaPersona, "otra_persona");

    const otroNegocio = await negocioNuevo(db);
    assert.strictEqual(
      await enNegocio(db, otroNegocio, () =>
        codigoDeError(
          db,
          "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
          [[c.id]],
        ),
      ),
      "CV064",
    );
    const otraPersona = await personaConPerfil(db);
    assert.strictEqual(
      await enPersona(db, otraPersona, () =>
        codigoDeError(db, "select empleo.mi_postulacion($1)", [c.id]),
      ),
      "CV043",
    );
    assert.strictEqual(
      await enNegocio(db, otroNegocio, () =>
        codigoDeError(db, "select empleo.responder($1, $2, 'me_interesa', null, 1)", [
          crypto.randomUUID(),
          c.id,
        ]),
      ),
      "CV064",
    );
  });

  it("RF-TAL-12: si dos integrantes responden sobre la misma versión, el segundo ve que otra persona ya respondió (CV067)", async () => {
    const c = await caso();
    const encargado = await integrante(db, c.g, "encargado");
    const version = (await enNegocio(db, c.g, () => leer(db, [c.id])))[0]?.version as number;
    assert.strictEqual(await intentar(c, "me_interesa", null, version), null);
    const segundo = await enNegocio(
      db,
      c.g,
      () =>
        codigoDeError(db, "select empleo.responder($1, $2, 'para_la_proxima', null, $3)", [
          crypto.randomUUID(),
          c.id,
          version,
        ]),
      encargado,
    );
    assert.strictEqual(segundo, "CV067");
    assert.strictEqual((await situacion(c.id))?.s, "me_interesa");
  });

  it("RF-TAL-12: no se responde una postulación que el negocio no leyó (CV069)", async () => {
    const c = await caso(false, false);
    assert.strictEqual(await intentar(c, "me_interesa", null, 1), "CV069");
  });

  it("RF-TAL-12: un integrante sin permiso de revisar no responde (CV044)", async () => {
    const c = await caso();
    const vendedor = await integrante(db, c.g, "vendedor");
    const codigo = await enNegocio(
      db,
      c.g,
      () =>
        codigoDeError(db, "select empleo.responder($1, $2, 'me_interesa', null, 1)", [
          crypto.randomUUID(),
          c.id,
        ]),
      vendedor,
    );
    assert.strictEqual(codigo, "CV044");
  });

  it("RF-TAL-12: el mismo op_id responde una sola vez", async () => {
    const c = await caso();
    const op = crypto.randomUUID();
    const version = (await enNegocio(db, c.g, () => leer(db, [c.id])))[0]?.version as number;
    const una = () =>
      enNegocio(
        db,
        c.g,
        async () =>
          (
            await db.query<{ s: string }>(
              "select empleo.responder($1, $2, 'me_interesa', null, $3) as s",
              [op, c.id, version],
            )
          ).rows[0]?.s,
      );
    assert.strictEqual(await una(), "me_interesa");
    assert.strictEqual(await una(), "me_interesa");
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion_evento where postulacion_id = $1 and quien = 'negocio'",
      [c.id],
    );
    assert.strictEqual(n.rows[0]?.n, 1);
  });

  it("RF-TAL-15: el negocio responde después de los 10 días, y esa postulación ya no ocupa cupo", async () => {
    const c = await caso();
    await db.query(
      "update empleo.postulacion set enviada_en = now() - interval '11 days', vence_en = now() - interval '1 day' where id = $1",
      [c.id],
    );
    assert.strictEqual(await intentar(c, "para_la_proxima", null), null);
    const cupo = await enPersona(
      db,
      c.cuenta,
      async () =>
        (await db.query<{ ocupadas: number }>("select * from empleo.mi_cupo('XA')")).rows[0]
          ?.ocupadas,
    );
    assert.strictEqual(cupo, 0);
  });
});
