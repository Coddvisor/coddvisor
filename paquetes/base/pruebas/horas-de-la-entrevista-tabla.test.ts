// Lo que impide la tabla de las entrevistas, aunque se escriba sin las puertas (RF-TAL-56): que dos se crucen en
// el mismo local, que se acepte una hora que no se ofreció o que una aceptada no diga cuándo termina. Y los
// minutos que se pueden ofrecer, que son un dato con fecha.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, afterEach, assert, beforeAll, beforeEach, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  type Caso,
  type Equipo,
  equipo,
  otraPostulacion,
  postulacionCon,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
let ana: Caso;
let carlos: Caso;
let deOtroNegocio: Caso;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  ana = await postulacionCon(db, t);
  carlos = await otraPostulacion(db, ana);
  deOtroNegocio = await postulacionCon(db, t);
});
afterAll(async () => {
  await db.close();
});
// Cada caso escribe directo en la tabla y lo deshace.
beforeEach(async () => {
  await db.exec("begin");
});
afterEach(async () => {
  await db.exec("rollback");
});

const DIA = "2027-03-06";
interface Escrita {
  situacion?: string;
  desde?: string;
  hasta?: string;
  minutos?: number | null;
  empieza?: string;
  termina?: string | null;
  cierre?: string | null;
  lado?: string | null;
}
/** Escribe una entrevista sin las puertas. Devuelve la regla que la frenó, o null. */
async function escribir(
  de: { id: string; cuenta: string },
  local: string,
  e: Escrita,
): Promise<string | null> {
  const hora = (h: string | null | undefined) => (h ? `${DIA} ${h}+00` : null);
  const situacion = e.situacion ?? "aceptada";
  await db.exec("savepoint escribir");
  try {
    await db.query(
      `insert into empleo.entrevista (id, postulacion_id, cuenta_id, establecimiento_id, modalidad, propuesta_en, situacion,
         inicia_en, ofrece_desde, ofrece_hasta, minutos, termina_en, cierre_sin_hora, lado_que_cancelo, aceptada_en, cancelada_en)
       values (gen_random_uuid(), $1, $2, $3, 'por_llamada', now(), $4, $5, $6, $7, $8, $9, $10, $11,
               case when $4 in ('aceptada', 'realizada') then now() end, case when $4 = 'cancelada' then now() end)`,
      [
        de.id,
        de.cuenta,
        local,
        situacion,
        hora(e.empieza ?? e.desde),
        hora(e.desde),
        hora(e.hasta),
        e.minutos === undefined ? 20 : e.minutos,
        hora(e.termina),
        e.cierre ?? null,
        e.lado ?? null,
      ],
    );
    return null;
  } catch (x) {
    await db.exec("rollback to savepoint escribir");
    return (x as { constraint?: string }).constraint ?? String(x);
  }
}
const aLas = (
  desde: string,
  termina: string,
  minutos: number,
  situacion = "aceptada",
): Escrita => ({
  desde,
  hasta: termina,
  termina,
  minutos,
  situacion,
});

describe("RF-TAL-56: en un local, una entrevista a la vez", () => {
  it("RF-TAL-56: la de las 15:20 por 20 minutos choca con las 15:00 y las 15:30 por 30, y no con las 15:40", async () => {
    assert.isNull(await escribir(ana, ana.g.local, aLas("15:20", "15:40", 20)));
    for (const [desde, termina] of [
      ["15:00", "15:30"],
      ["15:30", "16:00"],
      ["15:20", "15:50"],
    ] as const)
      assert.strictEqual(
        await escribir(carlos, ana.g.local, aLas(desde, termina, 30)),
        "entrevista_sin_cruces",
        desde,
      );
    assert.isNull(await escribir(carlos, ana.g.local, aLas("15:40", "16:10", 30)));
  });

  it("RF-TAL-56: una ya realizada sigue ocupando sus minutos; una cancelada, no", async () => {
    assert.isNull(await escribir(ana, ana.g.local, aLas("15:20", "15:40", 20, "realizada")));
    assert.strictEqual(
      await escribir(carlos, ana.g.local, aLas("15:30", "15:50", 20)),
      "entrevista_sin_cruces",
    );
    await db.exec("rollback; begin");
    assert.isNull(
      await escribir(ana, ana.g.local, {
        ...aLas("15:20", "15:40", 20, "cancelada"),
        lado: "persona",
      }),
    );
    assert.isNull(await escribir(carlos, ana.g.local, aLas("15:30", "15:50", 20)));
  });

  it("RF-TAL-56: la misma hora en otro local no choca", async () => {
    assert.isNull(await escribir(ana, ana.g.local, aLas("15:20", "15:40", 20)));
    assert.isNull(await escribir(deOtroNegocio, deOtroNegocio.g.local, aLas("15:20", "15:40", 20)));
  });

  it("RF-TAL-56: una aceptada que no dice cuándo termina se rechaza: otra podría cruzársele sin que nadie lo note", async () => {
    assert.strictEqual(
      await escribir(ana, ana.g.local, { ...aLas("15:20", "15:40", 20), termina: null }),
      "entrevista_aceptada_termina",
    );
  });
});

describe("RF-TAL-56: solo una hora de las que se ofrecieron", () => {
  const oferta = { desde: "15:00", hasta: "17:50", minutos: 20 };
  it("RF-TAL-56: de 15:00 a 17:50 cada 20 minutos valen las 15:00 y las 17:20; ni las 15:10, ni las 17:40, ni las 14:40", async () => {
    const con = (empieza: string) =>
      escribir(ana, ana.g.local, { ...oferta, empieza, situacion: "propuesta" });
    for (const vale of ["15:00", "17:20"]) {
      assert.isNull(await con(vale), vale);
      await db.exec("rollback; begin");
    }
    for (const no of ["15:10", "17:40", "14:40"])
      assert.strictEqual(await con(no), "entrevista_hora_ofrecida", no);
  });

  it("RF-TAL-56: lo que se ofrece va entero, y termina con sus minutos", async () => {
    assert.strictEqual(
      await escribir(ana, ana.g.local, { ...oferta, minutos: null, situacion: "propuesta" }),
      "entrevista_ofrece_completa",
    );
    assert.strictEqual(
      await escribir(ana, ana.g.local, { ...oferta, termina: "15:30" }),
      "entrevista_termina_con_sus_minutos",
    );
  });
});

describe("RF-TAL-56: cómo terminó una invitación sin hora", () => {
  const invitacion = { desde: "15:00", hasta: "18:00", minutos: 20 };
  it("RF-TAL-56: que ninguna le acomode lo dice la persona; que se acabaron, el negocio", async () => {
    const con = (cierre: string, lado: string, situacion = "cancelada") =>
      escribir(ana, ana.g.local, { ...invitacion, cierre, lado, situacion });
    assert.isNull(await con("ninguna_acomoda", "persona"));
    assert.isNull(await con("sin_horas", "negocio"));
    for (const [cierre, lado, situacion] of [
      ["ninguna_acomoda", "negocio", "cancelada"],
      ["sin_horas", "persona", "cancelada"],
      ["otra_cosa", "persona", "cancelada"],
      ["ninguna_acomoda", "persona", "propuesta"],
    ] as const)
      assert.include(
        ["entrevista_cierre_sin_hora_valido", "entrevista_vigente_sin_cancelar"],
        await con(cierre, lado, situacion),
      );
  });
});

describe("RF-TAL-56: cada cuántos minutos se ofrece es un dato con fecha", () => {
  const paraOfrecer = async (pais: string) =>
    (await db.query<{ m: number[] }>("select empleo.minutos_para_ofrecer($1) as m", [pais])).rows[0]
      ?.m;
  it("RF-TAL-56, EX-13: hoy son 15, 20, 30 y 60, y el de fábrica es uno de ellos", async () => {
    assert.deepStrictEqual(await paraOfrecer("PE"), [15, 20, 30, 60]);
    const r = await db.query<{ v: number }>(
      "select empleo.politica_de_hoy('PE', 'talento.minutos_de_entrevista') as v",
    );
    assert.strictEqual(r.rows[0]?.v, 20);
  });

  it("RF-TAL-56: un país con los suyos usa esos, y uno que todavía no rige no cuenta", async () => {
    await db.exec(`
      insert into empleo.minutos_de_entrevista (id, pais_codigo, minutos, vigente_desde, fuente) values
        (gen_random_uuid(), 'XA', 45, '2026-01-01', 'prueba'),
        (gen_random_uuid(), 'XA', 90, current_date + 30, 'prueba')`);
    assert.deepStrictEqual(await paraOfrecer("XA"), [45]);
    assert.deepStrictEqual(await paraOfrecer("PE"), [15, 20, 30, 60]);
  });

  it("RF-TAL-56: el catálogo no se borra", async () => {
    assert.isNotNull(await codigoDeError(db, "delete from empleo.minutos_de_entrevista"));
  });
});
