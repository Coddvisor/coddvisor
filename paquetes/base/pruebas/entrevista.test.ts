// Una entrevista vigente por postulación (RF-TAL-14). El negocio la propone
// desde Me interesa, con un día y una hora dentro del plazo de la política; la
// persona la acepta o la cancela, y cada paso queda en la línea de tiempo que
// ven los dos. Para proponer otra, la anterior se cancela: la base lo impide.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import { comoQuedo, comoSusPuertas, conSuNucleo } from "./restaurar.ts";
import {
  aceptar,
  type Caso,
  direccionVerificada,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  postulacionCon,
  proponer,
  retirarAviso,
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

const intentarProponer = (c: Caso, fecha = enDias(1), hora = "10:00") =>
  enNegocio(db, c.g, () =>
    codigoDeError(
      db,
      "select empleo.proponer_entrevista($1, $2, $3::date, $4::time, 'por_llamada')",
      [crypto.randomUUID(), c.id, fecha, hora],
    ),
  );

const seguimiento = (c: Caso) =>
  enNegocio(
    db,
    c.g,
    async () =>
      (
        await db.query<{
          s: {
            entrevista: { id: string; situacion: string; iniciaEn: string } | null;
            eventos: { hacia: string; quien: string }[];
          };
        }>("select empleo.seguimiento_de_postulacion($1) as s", [c.id])
      ).rows[0]?.s,
  );

describe("RF-TAL-14: una entrevista vigente por postulación", () => {
  it("RF-TAL-14: proponer otra sin cancelar la primera se rechaza (CV075), y la base lo impide aunque se escriba directo", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    assert.strictEqual((await entrevista(db, e)).situacion, "propuesta");
    assert.strictEqual(await intentarProponer(c, enDias(2)), "CV075");

    // Sin la puerta: una segunda fila vigente choca con el índice único parcial.
    await db.exec("begin");
    const directo = await codigoDeError(
      db,
      `insert into empleo.entrevista (id, postulacion_id, cuenta_id, inicia_en, modalidad, situacion, propuesta_en, establecimiento_id)
       select gen_random_uuid(), e.postulacion_id, e.cuenta_id, e.inicia_en + interval '1 day', e.modalidad, 'propuesta', now(), e.establecimiento_id
         from empleo.entrevista e where e.id = $1`,
      [e],
    );
    await db.exec("rollback");
    assert.strictEqual(directo, "23505");
    const indice = await db.query<{ def: string }>(
      "select pg_get_indexdef('empleo.entrevista_una_vigente'::regclass) as def",
    );
    assert.match(indice.rows[0]?.def ?? "", /UNIQUE/);
  });

  it("RF-TAL-14: con la primera cancelada, el negocio propone otra", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    const v = (await entrevista(db, e)).version;
    const s = await enNegocio(
      db,
      c.g,
      async () =>
        (
          await db.query<{ s: string }>(
            "select empleo.cancelar_entrevista_del_negocio($1, $2, $3) as s",
            [crypto.randomUUID(), e, v],
          )
        ).rows[0]?.s,
    );
    assert.strictEqual(s, "cancelada");
    assert.strictEqual((await entrevista(db, e)).lado_que_cancelo, "negocio");
    const otra = await enNegocio(db, c.g, () => proponer(db, c.id, enDias(3)));
    assert.notStrictEqual(otra, e);
  });

  it("RF-TAL-14: cuando la persona cancela una entrevista aceptada, el negocio lo ve en la línea de tiempo", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    assert.strictEqual(await enPersona(db, c.cuenta, () => aceptar(db, e)), "aceptada");
    const v = (await entrevista(db, e)).version;
    const s = await enPersona(
      db,
      c.cuenta,
      async () =>
        (
          await db.query<{ s: string }>("select empleo.cancelar_mi_entrevista($1, $2, $3) as s", [
            crypto.randomUUID(),
            e,
            v,
          ])
        ).rows[0]?.s,
    );
    assert.strictEqual(s, "cancelada");
    assert.strictEqual((await entrevista(db, e)).lado_que_cancelo, "persona");
    const seg = await seguimiento(c);
    assert.deepStrictEqual(
      (seg?.eventos ?? []).map((x) => [x.hacia, x.quien]),
      [
        ["enviada", "persona"],
        ["me_interesa", "negocio"],
        ["entrevista_propuesta", "negocio"],
        ["entrevista_aceptada", "persona"],
        ["entrevista_cancelada", "persona"],
      ],
    );
    assert.isNull(seg?.entrevista ?? null, "una cancelada no está vigente");
  });

  it("RF-TAL-14: fuera de Me interesa no se propone (CV074)", async () => {
    for (const toque of [null, "para_la_proxima", "esta_vez_no"]) {
      const c = await postulacionCon(db, t, toque);
      assert.strictEqual(await intentarProponer(c), "CV074", String(toque));
    }
  });

  it("RF-TAL-14: un día que ya pasó o más allá del plazo de la política se rechaza (CV077)", async () => {
    const c = await postulacionCon(db, t);
    assert.strictEqual(await intentarProponer(c, enDias(-1)), "CV077");
    assert.strictEqual(await intentarProponer(c, enDias(31)), "CV077");
    assert.strictEqual(await intentarProponer(c, enDias(29)), null);
  });

  it("RF-TAL-14: aceptar con una versión vieja se rechaza (CV076), y aceptar una que ya pasó también (CV077)", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    const vieja = (await entrevista(db, e)).version;
    await db.query(
      "update empleo.entrevista set inicia_en = inicia_en + interval '1 hour' where id = $1",
      [e],
    );
    const r = await enPersona(db, c.cuenta, () =>
      codigoDeError(db, "select empleo.aceptar_entrevista($1, $2, $3)", [
        crypto.randomUUID(),
        e,
        vieja,
      ]),
    );
    assert.strictEqual(r, "CV076");
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour' where id = $1",
      [e],
    );
    const actual = (await entrevista(db, e)).version;
    const pasada = await enPersona(db, c.cuenta, () =>
      codigoDeError(db, "select empleo.aceptar_entrevista($1, $2, $3)", [
        crypto.randomUUID(),
        e,
        actual,
      ]),
    );
    assert.strictEqual(pasada, "CV077");
    assert.strictEqual((await entrevista(db, e)).situacion, "propuesta");
  });

  it("RF-TAL-14: otra persona no acepta la entrevista de otra (CV043)", async () => {
    const c = await postulacionCon(db, t);
    const otra = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    const v = (await entrevista(db, e)).version;
    const r = await enPersona(db, otra.cuenta, () =>
      codigoDeError(db, "select empleo.aceptar_entrevista($1, $2, $3)", [
        crypto.randomUUID(),
        e,
        v,
      ]),
    );
    assert.strictEqual(r, "CV043");
  });

  it("RF-TAL-14: otro negocio no propone ni cancela en una postulación ajena (CV064)", async () => {
    const c = await postulacionCon(db, t);
    const otro = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    const v = (await entrevista(db, e)).version;
    const r = await enNegocio(db, otro.g, async () => [
      await codigoDeError(
        db,
        "select empleo.proponer_entrevista($1, $2, $3::date, '10:00'::time, 'en_local')",
        [crypto.randomUUID(), c.id, enDias(2)],
      ),
      await codigoDeError(db, "select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
        crypto.randomUUID(),
        e,
        v,
      ]),
    ]);
    assert.deepStrictEqual(r, ["CV064", "CV064"]);
  });

  it("RF-TAL-14: repetir el mismo op_id devuelve la misma entrevista, y con otros datos es CV051", async () => {
    const c = await postulacionCon(db, t);
    const op = crypto.randomUUID();
    const a = await enNegocio(db, c.g, () => proponer(db, c.id, enDias(2), "10:00", op));
    const b = await enNegocio(db, c.g, () => proponer(db, c.id, enDias(2), "10:00", op));
    assert.strictEqual(a, b);
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.entrevista where postulacion_id = $1",
      [c.id],
    );
    assert.strictEqual(n.rows[0]?.n, 1);
    const otra = await enNegocio(db, c.g, () =>
      codigoDeError(
        db,
        "select empleo.proponer_entrevista($1, $2, $3::date, '11:00'::time, 'en_local')",
        [op, c.id, enDias(2)],
      ),
    );
    assert.strictEqual(otra, "CV051");
  });

  it("RF-TAL-14: retirar la postulación cancela la entrevista vigente, por la persona", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    await enPersona(db, c.cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), c.id],
      ),
    );
    const x = await entrevista(db, e);
    assert.deepStrictEqual([x.situacion, x.lado_que_cancelo], ["cancelada", "persona"]);
    const eventos = await db.query<{ hacia: string }>(
      "select hacia from empleo.postulacion_evento where postulacion_id = $1 order by ocurrido_en, id",
      [c.id],
    );
    assert.includeMembers(
      eventos.rows.map((f) => f.hacia),
      ["entrevista_cancelada", "retirada"],
    );
  });

  it("RF-TAL-14: la persona ve su entrevista y su línea de tiempo; nunca quién del negocio la propuso", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id, enDias(2), "15:30"));
    const p = await enPersona(
      db,
      c.cuenta,
      async () =>
        (
          await db.query<{ p: Record<string, unknown> }>("select empleo.mi_postulacion($1) as p", [
            c.id,
          ])
        ).rows[0]?.p,
    );
    assert.strictEqual(p?.entrevistaSituacion, "propuesta");
    assert.isString(p?.entrevistaEn);
    const mia = await enPersona(
      db,
      c.cuenta,
      async () =>
        (
          await db.query<{ e: Record<string, unknown> }>("select empleo.mi_entrevista($1) as e", [
            c.id,
          ])
        ).rows[0]?.e,
    );
    assert.strictEqual(mia?.id, e);
    assert.strictEqual(mia?.situacion, "propuesta");
    assert.notProperty(mia, "membresiaId");
    assert.notInclude(JSON.stringify(mia), "membresia");
    const lista = await enNegocio(
      db,
      c.g,
      async () =>
        (
          await db.query<{ entrevista_situacion: string; entrevista_en: string | null }>(
            "select entrevista_situacion, entrevista_en from empleo.postulaciones_del_aviso($1, null, null)",
            [c.aviso],
          )
        ).rows[0],
    );
    assert.strictEqual(lista?.entrevista_situacion, "propuesta");
    assert.isNotNull(lista?.entrevista_en);
  });

  it("RF-TAL-14: qué integrante propuso o escribió no queda en las tablas que lee la persona, ni la política acepta cero", async () => {
    const r = await db.query<{ t: string }>(
      `select c.relname as t from pg_attribute a join pg_class c on c.oid = a.attrelid
        where c.relnamespace = 'empleo'::regnamespace and c.relname in ('entrevista', 'mensaje')
          and a.attname = 'membresia_id' and not a.attisdropped`,
    );
    assert.deepStrictEqual(r.rows, []);
    await db.exec("begin");
    const cero = await codigoDeError(
      db,
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', 'talento.mensajes_por_dia', '2026-01-02', 0, 'prueba')",
    );
    await db.exec("rollback");
    assert.strictEqual(cero, "23514");
  });
});

describe("RF-TAL-11: la entrevista recuerda su local (R8, decisión 13)", () => {
  it("RF-TAL-11 y RF-TAL-23: el aviso cambia de local y la entrevista sigue en el suyo", async () => {
    const c = await postulacionCon(db, t);
    await direccionVerificada(db, c.g, t);
    const e = await enNegocio(db, c.g, () =>
      proponer(db, c.id, enDias(2), "10:00", crypto.randomUUID(), "en_local"),
    );
    // Corregir el aviso: se cierra, se guarda en otro local y se vuelve a publicar.
    const otro = await enNegocio(db, c.g, async () => {
      const local = (
        await db.query<{ id: string }>(
          "select identidad.agregar_local($1, 'Otro local', 'Otra calle 456', 'Otro distrito', 'XA-01', 'America/Lima') as id",
          [crypto.randomUUID()],
        )
      ).rows[0]?.id as string;
      await db.query("select empleo.cerrar_aviso($1, $2, 'corregir', 'publicado')", [
        crypto.randomUUID(),
        c.aviso,
      ]);
      await db.query(
        `select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb,
           (select a.version from empleo.aviso a where a.id = $2))`,
        [
          crypto.randomUUID(),
          c.aviso,
          local,
          JSON.stringify([
            { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
          ]),
        ],
      );
      await db.query("select empleo.publicar_aviso($1, $2, 'borrador')", [
        crypto.randomUUID(),
        c.aviso,
      ]);
      return local;
    });
    assert.notStrictEqual(otro, c.g.local);

    // La persona la acepta (la dirección de su local sigue verificada) y va al local que le dijeron.
    assert.strictEqual(await enPersona(db, c.cuenta, () => aceptar(db, e)), "aceptada");
    const mia = await enPersona(
      db,
      c.cuenta,
      async () =>
        (
          await db.query<{ e: Record<string, unknown> }>("select empleo.mi_entrevista($1) as e", [
            c.id,
          ])
        ).rows[0]?.e,
    );
    assert.strictEqual(mia?.local, "L");
    assert.strictEqual(mia?.direccion, "D");
    assert.strictEqual(mia?.distrito, "Distrito");
    assert.strictEqual(mia?.zonaHoraria, "UTC");
    // La lista de sus postulaciones dice la misma hora: el huso es el de ese local, no el del aviso (RF-TAL-09, R30).
    const enLaLista = await enPersona(
      db,
      c.cuenta,
      async () =>
        (
          await db.query<{ s: string; z: string }>(
            `select entrevista_situacion as s, entrevista_zona_horaria as z
               from empleo.mis_postulaciones(null, 50) where id = $1`,
            [c.id],
          )
        ).rows[0],
    );
    assert.deepEqual(enLaLista, { s: "aceptada", z: "UTC" });
    assert.strictEqual(mia?.direccionPorRevisar, false);

    // El negocio la ve en el huso de su local, sin pedirle que revise la dirección del otro.
    const seg = (await seguimiento(c))?.entrevista as unknown as Record<string, unknown>;
    assert.strictEqual(seg.zonaHoraria, "UTC");
    assert.strictEqual(seg.direccionPorRevisar, false);
  });
});

describe("RF-TAL-16: cancelar una entrevista con su núcleo, como al restaurar una copia", () => {
  /** Una entrevista ya aceptada, y cómo la cancela cada lado por su puerta. */
  const conCita = async () => {
    const c = await postulacionCon(db, t);
    const cita = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, cita));
    return { ...c, cita };
  };
  type Cita = Awaited<ReturnType<typeof conCita>>;
  const PUERTAS: Record<string, (c: Cita) => Promise<unknown>> = {
    persona: async (c) => {
      const { version } = await entrevista(db, c.cita);
      return enPersona(db, c.cuenta, () =>
        db.query("select empleo.cancelar_mi_entrevista(gen_random_uuid(), $1, $2)", [
          c.cita,
          version,
        ]),
      );
    },
    negocio: async (c) => {
      const { version } = await entrevista(db, c.cita);
      return enNegocio(db, c.g, () =>
        db.query("select empleo.cancelar_entrevista_del_negocio(gen_random_uuid(), $1, $2)", [
          c.cita,
          version,
        ]),
      );
    },
    coddvisor: (c) => retirarAviso(db, t, c.aviso),
  };
  const cancelarDe = (c: Cita, lado: string) =>
    conSuNucleo<boolean>(db, "empleo.cancelar_entrevista_de($1, $2, $3)", [
      c.g.negocio,
      c.cita,
      lado,
    ]);

  for (const [lado, porSuPuerta] of Object.entries(PUERTAS)) {
    it(`RF-TAL-16: por ${lado}, deja lo mismo que su puerta; solo la del negocio le cuenta al negocio`, async () => {
      const [conPuerta, conNucleo] = [await conCita(), await conCita()];
      await porSuPuerta(conPuerta);
      assert.isTrue(await cancelarDe(conNucleo, lado));
      const quedo = await comoQuedo(db, conNucleo.id);
      assert.deepStrictEqual(quedo, await comoQuedo(db, conPuerta.id));
      assert.deepInclude(quedo as object, {
        entrevistas: [["cancelada", lado, false]],
        cuentan_al_negocio: lado === "negocio" ? 1 : 0,
        accesos: [["entrevista", `cancelada_por_${lado}`]],
      });
      // Repetir, también por otro lado, no cambia nada.
      assert.isFalse(await cancelarDe(conNucleo, "negocio"));
      assert.deepStrictEqual(await comoQuedo(db, conNucleo.id), quedo);
    });
  }

  it("RF-TAL-16: también una cuya hora ya pasó en la copia; una que se hizo, no; ni la de otro negocio", async () => {
    const c = await conCita();
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '1 hour' where id = $1",
      [c.cita],
    );
    assert.isTrue(await cancelarDe(c, "persona"));
    const hecha = await conCita();
    await db.query("update empleo.entrevista set situacion = 'realizada' where id = $1", [
      hecha.cita,
    ]);
    assert.isFalse(await cancelarDe(hecha, "persona"));
    const ajena = await conCita();
    assert.isFalse(await cancelarDe({ ...ajena, g: c.g }, "persona"));
    assert.strictEqual((await entrevista(db, ajena.cita)).situacion, "aceptada");
  });

  it("RF-TAL-16: quien la llama con otro negocio y otra cuenta abiertos vuelve a ellos, la cancele o no", async () => {
    const [c, otra] = [await conCita(), await conCita()];
    const contexto = { tenant: otra.g.negocio, cuenta: otra.g.cuenta };
    for (const cancelo of [true, false]) {
      const quedo = await comoSusPuertas(db, async () => {
        await db.query("select nucleo.firmar_contexto($1, $2)", Object.values(contexto));
        const { rows } = await db.query<{ v: boolean }>(
          "select empleo.cancelar_entrevista_de($1, $2, 'persona') as v",
          [c.g.negocio, c.cita],
        );
        assert.strictEqual(rows[0]?.v, cancelo);
        return (await db.query("select tenant, cuenta from nucleo.contexto_firmado()")).rows[0];
      });
      assert.deepStrictEqual(quedo, contexto);
    }
  });
});
