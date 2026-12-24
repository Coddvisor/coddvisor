// El negocio ofrece las horas de un día y la persona elige una (RF-TAL-56): qué horas quedan, quién se las lleva
// y cómo termina una invitación sin hora. Todo por las puertas, como las llama el servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  type Caso,
  type Equipo,
  elegir,
  enDias,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  ofrecer,
  otraPostulacion,
  postulacionCon,
  postularComo,
  proponer,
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

/** El código, el detalle y el mensaje con que una puerta dijo que no; null si dijo que sí. */
async function negado(hacer: () => Promise<unknown>) {
  try {
    await hacer();
    return null;
  } catch (e) {
    const { code, detail, message } = e as { code?: string; detail?: string; message: string };
    if (!code) throw e;
    return { code, detail, message };
  }
}
const codigo = async (hacer: () => Promise<unknown>) => (await negado(hacer))?.code ?? null;
const aLas = (hora: string, dia = enDias(1)) => `${dia}T${hora}:00Z`;
const ofrece = (c: Caso, desde: string, hasta: string | null, minutos = 20, fecha = enDias(1)) =>
  enNegocio(db, c.g, () => ofrecer(db, c.id, desde, hasta, minutos, fecha));
const elige = (c: Caso, e: string, hora: string) =>
  enPersona(db, c.cuenta, () => elegir(db, e, aLas(hora)));

/** Las horas libres de una entrevista, en UTC, leídas por la envoltura de la persona sin ser la aplicación. */
async function libres(e: string): Promise<string[]> {
  await db.exec("begin");
  try {
    const r = await db.query<{ h: string }>(
      `select to_char(h at time zone 'UTC', 'HH24:MI') as h
         from empleo.entrevista x, unnest(empleo.horas_para_la_persona(x, 'XA', x.cuenta_id, null, now())) as h
        where x.id = $1 order by h`,
      [e],
    );
    return r.rows.map((f) => f.h);
  } finally {
    await db.exec("rollback");
  }
}
const cuantasCanceladas = async (c: Caso) =>
  (
    await db.query<{ n: number }>(
      "select count(*)::int as n from control.cancelacion_del_negocio where negocio_id = $1",
      [c.g.negocio],
    )
  ).rows[0]?.n;
const cierre = async (e: string) =>
  (
    await db.query<{ situacion: string; cierre: string | null; lado: string | null }>(
      "select situacion, cierre_sin_hora as cierre, lado_que_cancelo as lado from empleo.entrevista where id = $1",
      [e],
    )
  ).rows[0];

describe("RF-TAL-56: qué horas se ofrecen", () => {
  it("RF-TAL-56: de 15:00 a 18:00 cada 20 minutos son 9, hasta las 17:40; a 17:50, la última es la de las 17:20", async () => {
    const c = await postulacionCon(db, t);
    const h = await libres(await ofrece(c, "15:00", "18:00"));
    assert.lengthOf(h, 9);
    assert.deepStrictEqual([h[0], h.at(-1)], ["15:00", "17:40"]);
    const otro = await postulacionCon(db, t);
    assert.strictEqual((await libres(await ofrece(otro, "15:00", "17:50"))).at(-1), "17:20");
  });

  it("RF-TAL-56: si el reloj cambia a mitad del rango, cuenta las horas que de verdad hay", async () => {
    // Santiago atrasa su reloj la medianoche del 3 al 4 de abril de 2027: de 21:00 a 23:30 hay 3 horas y media.
    const r = await db.query<{ n: number }>(
      `select cardinality(empleo.horas_libres(gen_random_uuid(), gen_random_uuid(),
         timestamp '2027-04-03 21:00' at time zone 'America/Santiago',
         timestamp '2027-04-03 23:30' at time zone 'America/Santiago', 30, 20, '2027-01-01')) as n`,
    );
    assert.strictEqual(r.rows[0]?.n, 7);
  });

  it("RF-TAL-56: sin decir hasta cuándo ofrece una sola hora, con los minutos de fábrica, como la web de hoy", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id, enDias(1), "10:00"));
    assert.deepStrictEqual(await libres(e), ["10:00"]);
    assert.strictEqual(await enPersona(db, c.cuenta, () => aceptar(db, e)), "aceptada");
  });

  it("RF-TAL-56: un rango donde no cabe ninguna hora, o unos minutos que no se ofrecen, se rechazan (22023)", async () => {
    const c = await postulacionCon(db, t);
    for (const [desde, hasta, minutos] of [
      ["15:00", "15:10", 20],
      ["15:00", "14:00", 20],
      ["15:00", "15:00", 20],
      ["15:00", "18:00", 7],
    ] as const)
      assert.strictEqual(
        await codigo(() => ofrece(c, desde, hasta, minutos)),
        "22023",
        `${desde} a ${hasta} cada ${minutos}`,
      );
  });

  it("RF-TAL-56: la última hora también queda dentro del plazo (CV077, con los días)", async () => {
    const c = await postulacionCon(db, t);
    const ahora = new Date();
    // Desde hace un rato hasta dentro de un rato, el último día del plazo: la primera cabe y la última no.
    const dias = (
      await db.query<{ d: number }>(
        "select empleo.politica_de_hoy('XA', 'talento.dias_maximos_para_entrevista') as d",
      )
    ).rows[0]?.d as number;
    const dia = enDias(dias);
    const no = await negado(() => ofrece(c, "00:00", "23:59", 15, dia));
    // A las 23:44 o después, la última todavía cabe.
    if (ahora.toISOString().slice(11, 16) < "23:44") assert.strictEqual(no?.code, "CV077");
    if (no) assert.strictEqual(no.detail, String(dias));
  });

  it("RF-TAL-56: el mismo op_id repite la misma invitación; con otro rango, CV051", async () => {
    const c = await postulacionCon(db, t);
    const op = crypto.randomUUID();
    const con = (hasta: string) =>
      enNegocio(db, c.g, () => ofrecer(db, c.id, "15:00", hasta, 20, enDias(1), op));
    assert.strictEqual(await con("18:00"), await con("18:00"));
    assert.strictEqual(await codigo(() => con("17:00")), "CV051");
  });
});

describe("RF-TAL-56: qué horas quedan", () => {
  it("RF-TAL-56: la que tomó Ana no se le ofrece a Carlos; si se cancela, vuelve", async () => {
    const ana = await postulacionCon(db, t);
    const carlos = await otraPostulacion(db, ana);
    const [ea, ec] = [await ofrece(ana, "15:00", "16:00"), await ofrece(carlos, "15:00", "16:00")];
    assert.strictEqual(await elige(ana, ea, "15:20"), "aceptada");
    assert.deepStrictEqual(await libres(ec), ["15:00", "15:40"]);
    await enPersona(db, ana.cuenta, async () =>
      db.query("select empleo.cancelar_mi_entrevista($1, $2, $3)", [
        crypto.randomUUID(),
        ea,
        (await entrevista(db, ea)).version,
      ]),
    );
    assert.deepStrictEqual(await libres(ec), ["15:00", "15:20", "15:40"]);
  });

  it("RF-TAL-56: con otros minutos, se van las que se cruzan y no solo la igual", async () => {
    const ana = await postulacionCon(db, t);
    const carlos = await otraPostulacion(db, ana);
    await elige(ana, await ofrece(ana, "15:00", "16:00"), "15:20");
    assert.deepStrictEqual(await libres(await ofrece(carlos, "15:00", "17:00", 30)), [
      "16:00",
      "16:30",
    ]);
  });

  it("RF-TAL-56: una de las 23:50 sigue ocupada pasada la medianoche", async () => {
    const ana = await postulacionCon(db, t);
    const carlos = await otraPostulacion(db, ana);
    await elige(ana, await ofrece(ana, "23:50", null), "23:50");
    const e = await ofrece(carlos, "00:00", "01:00", 20, enDias(2));
    assert.deepStrictEqual(await libres(e), ["00:20", "00:40"]);
  });

  it("RF-TAL-56: otro local del mismo negocio no las tapa", async () => {
    const ana = await postulacionCon(db, t);
    await elige(ana, await ofrece(ana, "15:00", "16:00"), "15:00");
    const local = crypto.randomUUID();
    await db.query(
      `insert into nucleo.establecimiento
         select (jsonb_populate_record(l, jsonb_build_object('id', $2::text, 'nombre', 'Otro', 'codigo', 'OTRO'))).*
           from nucleo.establecimiento l where l.tenant_id = $1`,
      [ana.g.negocio, local],
    );
    const g = { ...ana.g, local };
    const aviso = await avisoVisible(db, g, t);
    const luis = await otraPostulacion(db, { ...ana, g, aviso });
    assert.include(await libres(await ofrece(luis, "15:00", "16:00")), "15:00");
  });

  it("RF-TAL-56: como la aplicación, la persona no puede leer la agenda del local ni llamar a lo de adentro", async () => {
    const ana = await postulacionCon(db, t);
    const e = await ofrece(ana, "15:00", "16:00");
    for (const sql of [
      `select empleo.horas_para_la_persona(x, 'XA', x.cuenta_id, null, now()) from empleo.entrevista x where x.id = '${e}'`,
      `select empleo.horas_libres('${ana.g.negocio}', '${ana.g.local}', now(), now() + interval '1 day', 20, 20, now())`,
      `select empleo.trabar_horas_del_local('${ana.g.negocio}', '${ana.g.local}')`,
    ])
      assert.strictEqual(
        await codigo(() => enPersona(db, ana.cuenta, () => db.query(sql))),
        "42501",
      );
  });

  it("RF-TAL-56: mirar las horas deja el contexto y la puerta como estaban", async () => {
    const ana = await postulacionCon(db, t);
    const e = await ofrece(ana, "15:00", "16:00");
    await enPersona(db, ana.cuenta, async () => {
      const estado = () =>
        db.query(
          "select nucleo.tenant_actual() as t, nucleo.cuenta_actual() as c, nucleo.hay_puerta() as p",
        );
      const antes = (await estado()).rows;
      await db.query("select empleo.mi_entrevista($1)", [ana.id]);
      await elegir(db, e, aLas("15:00"));
      assert.deepStrictEqual((await estado()).rows, antes);
      assert.deepInclude(antes[0], { t: null, c: ana.cuenta, p: false });
    });
  });
});

describe("RF-TAL-56: ofrecer cuando hay horas ocupadas", () => {
  it("RF-TAL-56: con todas ocupadas no se envía (CV361); con algunas, sí", async () => {
    const ana = await postulacionCon(db, t);
    const carlos = await otraPostulacion(db, ana);
    await elige(ana, await ofrece(ana, "15:00", "16:00", 60), "15:00");
    assert.strictEqual(await codigo(() => ofrece(carlos, "15:00", "16:00")), "CV361");
    assert.deepStrictEqual(await libres(await ofrece(carlos, "15:00", "16:20")), ["16:00"]);
  });

  it("RF-TAL-56: a una invitación sin horas libres la cierra la que sigue, y no cuenta como cancelación", async () => {
    const ana = await postulacionCon(db, t);
    const carlos = await otraPostulacion(db, ana);
    const vieja = await ofrece(carlos, "15:00", "15:20");
    // Mientras le quede una hora, sigue siendo la vigente.
    assert.strictEqual(await codigo(() => ofrece(carlos, "17:00", "18:00")), "CV075");
    await elige(ana, await ofrece(ana, "15:00", "16:00"), "15:00");
    const nueva = await ofrece(carlos, "17:00", "18:00");
    assert.deepStrictEqual(await cierre(vieja), {
      situacion: "cancelada",
      cierre: "sin_horas",
      lado: "negocio",
    });
    assert.strictEqual((await entrevista(db, nueva)).situacion, "propuesta");
    assert.strictEqual(await cuantasCanceladas(carlos), 0);
  });

  it("RF-TAL-56, RF-TAL-14: una ya aceptada no se cierra así, aunque sus horas estén ocupadas por ella misma", async () => {
    const ana = await postulacionCon(db, t);
    await elige(ana, await ofrece(ana, "15:00", "15:20"), "15:00");
    assert.strictEqual(await codigo(() => ofrece(ana, "17:00", "18:00")), "CV075");
  });
});

describe("RF-TAL-56: la persona elige una hora", () => {
  it("RF-TAL-56, RF-TAL-11: queda aceptada a esa hora, con lo que se ofreció, y el celular se cuenta desde ella", async () => {
    const c = await postulacionCon(db, t);
    const e = await ofrece(c, "15:00", "18:00");
    const celular = () =>
      enNegocio(
        db,
        c.g,
        async () =>
          (
            await db.query<{ hasta: Date }>(
              "select visible_hasta as hasta from empleo.celular_de_postulacion($1, $2)",
              [crypto.randomUUID(), c.id],
            )
          ).rows[0]?.hasta,
      );
    assert.strictEqual(await codigo(celular), "CV079");
    assert.strictEqual(await elige(c, e, "16:40"), "aceptada");
    const r = await db.query<Record<string, Date>>(
      "select inicia_en, termina_en, ofrece_desde, ofrece_hasta from empleo.entrevista where id = $1",
      [e],
    );
    assert.deepStrictEqual(r.rows[0], {
      inicia_en: new Date(aLas("16:40")),
      termina_en: new Date(aLas("17:00")),
      ofrece_desde: new Date(aLas("15:00")),
      ofrece_hasta: new Date(aLas("18:00")),
    });
    assert.deepStrictEqual(await celular(), new Date(aLas("16:40", enDias(2))));
  });

  it("RF-TAL-56: una que no se ofreció se rechaza (22023), aunque además esté ocupada", async () => {
    const ana = await postulacionCon(db, t);
    const carlos = await otraPostulacion(db, ana);
    await elige(ana, await ofrece(ana, "18:00", "19:00"), "18:00");
    const e = await ofrece(carlos, "15:00", "17:50");
    // Entre dos, después de la última, antes de la primera, y la ocupada que nadie le ofreció.
    for (const h of ["15:10", "17:40", "14:40", "18:00"])
      assert.strictEqual(await codigo(() => elige(carlos, e, h)), "22023", h);
  });

  it("RF-TAL-56: una que se acaba de ocupar se rechaza (CV360) sin decir de quién es, y puede elegir otra", async () => {
    const ana = await postulacionCon(db, t);
    const carlos = await otraPostulacion(db, ana);
    const [ea, ec] = [await ofrece(ana, "15:00", "16:00"), await ofrece(carlos, "15:00", "16:00")];
    await elige(ana, ea, "15:20");
    const no = await negado(() => elige(carlos, ec, "15:20"));
    assert.deepStrictEqual(no, {
      code: "CV360",
      detail: undefined,
      message: "Esa hora se acaba de ocupar",
    });
    assert.strictEqual(await elige(carlos, ec, "15:40"), "aceptada");
  });

  it("RF-TAL-56: la que pasó mientras elegía se rechaza (CV077): hora_ya_paso si queda otra, ya_paso si no", async () => {
    const c = await postulacionCon(db, t);
    const e = await ofrece(c, "15:00", "18:00");
    const mover = (horas: number) =>
      db.query(
        `update empleo.entrevista set inicia_en = date_trunc('hour', now()) - $2 * interval '1 hour',
           ofrece_desde = date_trunc('hour', now()) - $2 * interval '1 hour',
           ofrece_hasta = date_trunc('hour', now()) - $2 * interval '1 hour' + interval '3 hours' where id = $1`,
        [e, horas],
      );
    const laPrimera = () => enPersona(db, c.cuenta, () => aceptar(db, e));
    await mover(1);
    assert.include(await negado(laPrimera), { code: "CV077", detail: "hora_ya_paso" });
    await mover(6);
    assert.include(await negado(laPrimera), { code: "CV077", detail: "ya_paso" });
    // Y sin horas por venir, el negocio puede ofrecer otras.
    await ofrece(c, "15:00", "18:00");
    assert.strictEqual((await cierre(e))?.cierre, "sin_horas");
  });

  it("RF-TAL-56: quien acepta sin decir la hora y ya se ocupó lee que la entrevista cambió (CV076), como en la web de antes", async () => {
    const ana = await postulacionCon(db, t);
    const carlos = await otraPostulacion(db, ana);
    const ec = await ofrece(carlos, "15:00", "16:00");
    await elige(ana, await ofrece(ana, "15:00", "16:00"), "15:00");
    assert.strictEqual(
      await codigo(() => enPersona(db, carlos.cuenta, () => aceptar(db, ec))),
      "CV076",
    );
  });

  it("RF-TAL-56: el mismo op_id elige una vez; con otra hora, CV051", async () => {
    const c = await postulacionCon(db, t);
    const e = await ofrece(c, "15:00", "18:00");
    const op = crypto.randomUUID();
    const con = (h: string) => enPersona(db, c.cuenta, () => elegir(db, e, aLas(h), op));
    assert.strictEqual(await con("15:20"), "aceptada");
    assert.strictEqual(await con("15:20"), "aceptada");
    assert.strictEqual(await codigo(() => con("15:40")), "CV051");
  });

  it("RF-TAL-56: dos entrevistas suyas a la vez en locales distintos las decide la persona", async () => {
    const uno = await postulacionCon(db, t);
    const otro = await postulacionCon(db, t);
    const id = await postularComo(db, uno.cuenta, otro.aviso);
    const aqui: Caso = { ...otro, cuenta: uno.cuenta, id };
    await db.query(
      "update empleo.postulacion set situacion = 'me_interesa', respondida_en = now() where id = $1",
      [id],
    );
    await elige(uno, await ofrece(uno, "15:00", "16:00"), "15:00");
    assert.strictEqual(
      await elige(aqui, await ofrece(aqui, "15:00", "16:00"), "15:00"),
      "aceptada",
    );
  });
});

describe("RF-TAL-56: «Ninguna me acomoda»", () => {
  const ninguna = (c: Caso, e: string, op: string = crypto.randomUUID()) =>
    enPersona(db, c.cuenta, async () => {
      const v = (
        await db.query<{ v: number }>("select version as v from empleo.entrevista where id = $1", [
          e,
        ])
      ).rows[0]?.v;
      return (
        await db.query<{ s: string }>("select empleo.ninguna_me_acomoda($1, $2, $3) as s", [
          op,
          e,
          v,
        ])
      ).rows[0]?.s;
    });

  it("RF-TAL-56: la invitación termina, no cuenta como cancelación y el negocio puede ofrecer otra", async () => {
    const c = await postulacionCon(db, t);
    const e = await ofrece(c, "15:00", "18:00");
    const op = crypto.randomUUID();
    assert.strictEqual(await ninguna(c, e, op), "cancelada");
    assert.strictEqual(await ninguna(c, e, op), "cancelada", "el mismo op_id repetido");
    assert.deepStrictEqual(await cierre(e), {
      situacion: "cancelada",
      cierre: "ninguna_acomoda",
      lado: "persona",
    });
    assert.strictEqual(await cuantasCanceladas(c), 0);
    const p = await db.query("select situacion from empleo.postulacion where id = $1", [c.id]);
    assert.deepStrictEqual(p.rows[0], { situacion: "me_interesa" });
    assert.isString(await ofrece(c, "10:00", "12:00"));
  });

  it("RF-TAL-56: después de elegir ya no vale (CV076), y la de otra persona no existe (CV043)", async () => {
    const c = await postulacionCon(db, t);
    const e = await ofrece(c, "15:00", "18:00");
    const ajena = await postulacionCon(db, t);
    assert.strictEqual(await codigo(() => ninguna(ajena, e)), "CV043");
    await elige(c, e, "15:00");
    assert.strictEqual(await codigo(() => ninguna(c, e)), "CV076");
  });

  it("RF-TAL-56, RF-TAL-16: a quien lo dijo se le puede olvidar, y no queda qué dijo", async () => {
    const c = await postulacionCon(db, t);
    const e = await ofrece(c, "15:00", "18:00");
    await ninguna(c, e);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.olvidar_persona($1)", [crypto.randomUUID()]),
    );
    assert.deepInclude(await cierre(e), { situacion: "olvidada", cierre: null });
  });
});
