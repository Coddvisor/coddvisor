// Las decisiones de la fundadora del 7-dic-2026 sobre R4 de Talento
// (arquitectura/talento/propuestas/talento.md): la modalidad de la entrevista, el
// celular con ventana y rastro, las cancelaciones que llevan al negocio a la
// cola del equipo, el freno de 180 mensajes, silenciar y bloquear, y que con
// el aviso pausado o cerrado no se propone.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  type Caso,
  direccionVerificada,
  type Equipo,
  enDias,
  enEquipo,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  leer,
  negocioNuevo,
  PERFIL_COMPLETO,
  personaConPerfil,
  postulacionCon,
  postularComo,
  proponer,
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

type Json = Record<string, unknown>;

const miPostulacion = (c: Caso) =>
  enPersona(
    db,
    c.cuenta,
    async () =>
      (await db.query<{ p: Json }>("select empleo.mi_postulacion($1) as p", [c.id])).rows[0]
        ?.p as Json,
  );

const miEntrevista = (c: Caso) =>
  enPersona(
    db,
    c.cuenta,
    async () =>
      (await db.query<{ e: Json | null }>("select empleo.mi_entrevista($1) as e", [c.id])).rows[0]
        ?.e ?? null,
  );

const contacto = (c: Caso) =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, "select empleo.contacto_de_postulacion($1, $2)", [crypto.randomUUID(), c.id]),
  );

const intentarProponer = (c: Caso, modalidad = "en_local") =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, "select empleo.proponer_entrevista($1, $2, $3::date, '10:00'::time, $4)", [
      crypto.randomUUID(),
      c.id,
      enDias(2),
      modalidad,
    ]),
  );

const escribeNegocio = (c: Caso, texto = "Hola") =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, "select empleo.escribir_mensaje_del_negocio($1, $2, $3)", [
      crypto.randomUUID(),
      c.id,
      texto,
    ]),
  );

const cancelarDelNegocio = async (c: Caso, e: string) => {
  const v = (await entrevista(db, e)).version;
  await enNegocio(db, c.g, () =>
    db.query("select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
      crypto.randomUUID(),
      e,
      v,
    ]),
  );
};

/** Otra persona que postula al mismo aviso del mismo negocio, en Me interesa. */
async function otraDelMismoAviso(c: Caso): Promise<Caso> {
  const cuenta = await personaConPerfil(db);
  const id = await postularComo(db, cuenta, c.aviso);
  await enNegocio(db, c.g, async () => {
    await leer(db, [id]);
    await responder(db, id, "me_interesa", null);
  });
  return { ...c, cuenta, id };
}

/** Una entrevista propuesta, aceptada por la persona y cancelada por el negocio. */
async function aceptadaYCancelada(c: Caso): Promise<void> {
  const e = await enNegocio(db, c.g, () => proponer(db, c.id));
  await enPersona(db, c.cuenta, () => aceptar(db, e));
  await cancelarDelNegocio(c, e);
}

const casosDeCancelaciones = async (negocio: string) =>
  (
    await db.query<{ id: string; situacion: string }>(
      "select id, situacion from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'cancelaciones' order by creado_en, id",
      [negocio],
    )
  ).rows;

describe("RF-TAL-14: la modalidad de la entrevista (decisión 1)", () => {
  it("RF-TAL-14: el negocio elige en el local o por llamada; otra modalidad o ninguna se rechaza", async () => {
    const c = await postulacionCon(db, t);
    assert.strictEqual(await intentarProponer(c, "por_video"), "22023");
    assert.strictEqual(await intentarProponer(c, "https://enlace"), "22023");
    const sin = await enNegocio(db, c.g, () =>
      codigoDeError(
        db,
        "select empleo.proponer_entrevista($1, $2, $3::date, '10:00'::time, null)",
        [crypto.randomUUID(), c.id, enDias(2)],
      ),
    );
    assert.strictEqual(sin, "22004");
    const e = await enNegocio(db, c.g, () =>
      proponer(db, c.id, enDias(2), "10:00", undefined, "por_llamada"),
    );
    const fila = await db.query<{ modalidad: string }>(
      "select modalidad from empleo.entrevista where id = $1",
      [e],
    );
    assert.strictEqual(fila.rows[0]?.modalidad, "por_llamada");
  });

  it("RF-TAL-14: la persona ve la modalidad antes de aceptar, y el negocio en el seguimiento", async () => {
    const c = await postulacionCon(db, t);
    await enNegocio(db, c.g, () =>
      proponer(db, c.id, enDias(2), "10:00", undefined, "por_llamada"),
    );
    const mia = await miEntrevista(c);
    assert.deepStrictEqual([mia?.situacion, mia?.modalidad], ["propuesta", "por_llamada"]);
    const seg = await enNegocio(
      db,
      c.g,
      async () =>
        (
          await db.query<{ s: { entrevista: Json | null } }>(
            "select empleo.seguimiento_de_postulacion($1) as s",
            [c.id],
          )
        ).rows[0]?.s,
    );
    assert.strictEqual(seg?.entrevista?.modalidad, "por_llamada");
  });

  it("RF-TAL-11: por llamada, ni aceptada se entrega la dirección; en el local, aceptada, sí", async () => {
    const llamada = await postulacionCon(db, t);
    const e1 = await enNegocio(db, llamada.g, () =>
      proponer(db, llamada.id, enDias(2), "10:00", undefined, "por_llamada"),
    );
    await enPersona(db, llamada.cuenta, () => aceptar(db, e1));
    const vista1 = await miEntrevista(llamada);
    assert.strictEqual(vista1?.situacion, "aceptada");
    assert.isNull(vista1?.direccion ?? null, "por llamada no hace falta la dirección");

    const local = await postulacionCon(db, t);
    // En el local, la primera pide la dirección verificada (decisión del 12-dic-2026).
    await direccionVerificada(db, local.g, t);
    const e2 = await enNegocio(db, local.g, () =>
      proponer(db, local.id, enDias(2), "10:00", undefined, "en_local"),
    );
    assert.isNull((await miEntrevista(local))?.direccion ?? null, "propuesta, sin dirección");
    await enPersona(db, local.cuenta, () => aceptar(db, e2));
    assert.strictEqual((await miEntrevista(local))?.direccion, "D");
  });
});

describe("RF-TAL-11: el celular, con ventana y rastro (decisión 2)", () => {
  it("RF-TAL-11: el celular se entrega hasta 24 horas después de la hora de la entrevista aceptada", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    assert.isNull(await contacto(c), "aceptada y antes de la hora, se entrega");
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '23 hours' where id = $1",
      [e],
    );
    assert.isNull(await contacto(c), "a las 23 horas de la entrevista, todavía");
    await db.query(
      "update empleo.entrevista set inicia_en = now() - interval '25 hours' where id = $1",
      [e],
    );
    assert.strictEqual(await contacto(c), "CV079", "pasadas las 24 horas, ya no");
  });

  it("RF-TAL-11: la ventana sale de la política talento.horas_celular_despues, con fecha, que no acepta cero", async () => {
    const r = await db.query<{ v: number; f: string }>(
      "select empleo.politica_de_hoy('PE', 'talento.horas_celular_despues') as v, (select fuente from empleo.politica where clave = 'talento.horas_celular_despues' limit 1) as f",
    );
    assert.strictEqual(r.rows[0]?.v, 24);
    assert.match(r.rows[0]?.f ?? "", /RF-TAL-11/);
    for (const clave of [
      "talento.horas_celular_despues",
      "talento.cancelaciones_para_revisar",
      "talento.dias_de_cancelaciones",
    ]) {
      await db.exec("begin");
      const cero = await codigoDeError(
        db,
        "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', $1, '2026-01-02', 0, 'prueba')",
        [clave],
      );
      await db.exec("rollback");
      assert.strictEqual(cero, "23514", clave);
    }
  });

  it("RF-TAL-11: cada vez que el negocio ve el celular queda anotado, y la persona ve cuándo, sin saber quién", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    assert.deepStrictEqual((await miPostulacion(c)).celularVistoEn, []);
    const op = crypto.randomUUID();
    for (let i = 0; i < 3; i++) {
      // Dos con el mismo op_id y una con otro: cada entrega es una vista, también
      // la del reintento (decisión 2: cada vez que el negocio lo ve queda anotado).
      const r = await enNegocio(
        db,
        c.g,
        async () =>
          (
            await db.query<{ celular: string }>(
              "select celular from empleo.celular_de_postulacion($1, $2)",
              [i < 2 ? op : crypto.randomUUID(), c.id],
            )
          ).rows[0]?.celular,
      );
      assert.strictEqual(r, PERFIL_COMPLETO.celular);
    }
    const p = await miPostulacion(c);
    assert.lengthOf(p.celularVistoEn as string[], 3);
    assert.strictEqual(p.celularVistoVeces, 3);
    assert.notInclude(JSON.stringify(p), c.g.cuenta);
    const columnas = await db.query<{ c: string }>(
      "select attname as c from pg_attribute where attrelid = 'empleo.celular_visto'::regclass and attnum > 0 and not attisdropped",
    );
    assert.notInclude(
      columnas.rows.map((f) => f.c),
      "membresia_id",
    );
  });

  it("RF-TAL-11: cancelada la entrevista, el celular se oculta en el acto y ya no se anota", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    assert.isNull(await contacto(c));
    await cancelarDelNegocio(c, e);
    assert.strictEqual(await contacto(c), "CV079");
    assert.lengthOf((await miPostulacion(c)).celularVistoEn as string[], 1);
  });
});

describe("RF-TAL-11: el rastro del celular tiene límite (revisión de base)", () => {
  it("RF-TAL-11: la persona recibe las últimas 20 veces que se vio su celular y cuántas fueron", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    await enNegocio(db, c.g, async () => {
      for (let i = 0; i < 25; i++)
        await db.query("select empleo.contacto_de_postulacion($1, $2)", [
          crypto.randomUUID(),
          c.id,
        ]);
    });
    const p = await miPostulacion(c);
    const vistas = p.celularVistoEn as string[];
    assert.lengthOf(vistas, 20);
    assert.strictEqual(p.celularVistoVeces, 25);
    assert.deepStrictEqual(
      vistas,
      [...vistas].sort((a, b) => Date.parse(a) - Date.parse(b)),
      "en orden",
    );
  });
});

describe("RF-TAL-14: las cancelaciones llevan al negocio a la cola del equipo (decisión 2)", () => {
  it("RF-TAL-14: tres cancelaciones de entrevistas aceptadas en 30 días llevan al negocio a la cola del equipo", async () => {
    const c = await postulacionCon(db, t);
    // Cancelar una solo propuesta no cuenta.
    const propuesta = await enNegocio(db, c.g, () => proponer(db, c.id));
    await cancelarDelNegocio(c, propuesta);
    await aceptadaYCancelada(await otraDelMismoAviso(c));
    await aceptadaYCancelada(await otraDelMismoAviso(c));
    assert.deepStrictEqual(await casosDeCancelaciones(c.g.negocio), [], "con dos, todavía no");
    await aceptadaYCancelada(await otraDelMismoAviso(c));
    const casos = await casosDeCancelaciones(c.g.negocio);
    assert.lengthOf(casos, 1);
    assert.strictEqual(casos[0]?.situacion, "pendiente");

    // Una cuarta no abre otro caso: uno pendiente por negocio.
    await aceptadaYCancelada(await otraDelMismoAviso(c));
    assert.lengthOf(await casosDeCancelaciones(c.g.negocio), 1);

    // El equipo lo ve en su cola, con el motivo, y lo lee.
    const cola = await enEquipo(db, t, async () => {
      const filas = (
        await db.query<{ revision_id: string; motivo_de_entrada: string }>(
          "select revision_id, motivo_de_entrada from empleo.cola_del_equipo(100)",
        )
      ).rows;
      const caso = (await db.query<{ c: Json }>("select empleo.leer_caso($1) as c", [casos[0]?.id]))
        .rows[0]?.c;
      return { filas, caso };
    });
    assert.deepInclude(cola.filas, {
      revision_id: casos[0]?.id as string,
      motivo_de_entrada: "cancelaciones",
    });
    assert.strictEqual(cola.caso?.motivoDeEntrada, "cancelaciones");
    // Las cuatro cancelaciones de aceptadas, con su fecha; la de la propuesta no.
    assert.strictEqual((cola.caso?.cancelaciones as { veces: number } | undefined)?.veces, 4);

    // Cerrar el aviso no retira el caso de cancelaciones.
    await enNegocio(db, c.g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), c.aviso],
      ),
    );
    assert.strictEqual((await casosDeCancelaciones(c.g.negocio))[0]?.situacion, "pendiente");

    // Resolverlo no toca avisos; desde ahí se vuelve a contar.
    const s = await enEquipo(
      db,
      t,
      async () =>
        (
          await db.query<{ s: string }>("select empleo.resolver_revision($1, true, null) as s", [
            casos[0]?.id,
          ])
        ).rows[0]?.s,
    );
    assert.strictEqual(s, "revisada");
    const aviso = await db.query<{ situacion: string }>(
      "select situacion from empleo.aviso where id = $1",
      [c.aviso],
    );
    assert.strictEqual(aviso.rows[0]?.situacion, "cerrado");
    assert.deepStrictEqual(
      (await casosDeCancelaciones(c.g.negocio)).map((x) => x.situacion),
      ["revisada"],
    );
  });

  it("RF-TAL-14: las cancelaciones de fuera de la ventana de 30 días no cuentan", async () => {
    const c = await postulacionCon(db, t);
    // Una cancelación de hace 31 días, anotada a mano: la tabla solo se anexa.
    const vieja = await enNegocio(db, c.g, () => proponer(db, c.id));
    await cancelarDelNegocio(c, vieja);
    await db.query(
      "insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en) values ($1, $2, now() - interval '31 days')",
      [vieja, c.g.negocio],
    );
    await db.exec("begin");
    const cambiar = await codigoDeError(
      db,
      "update control.cancelacion_del_negocio set cancelada_en = now() where entrevista_id = $1",
      [vieja],
    );
    await db.exec("rollback");
    assert.isNotNull(cambiar, "una cancelación anotada no se cambia");
    await aceptadaYCancelada(await otraDelMismoAviso(c));
    await aceptadaYCancelada(await otraDelMismoAviso(c));
    assert.deepStrictEqual(await casosDeCancelaciones(c.g.negocio), [], "dos dentro y una fuera");
    await aceptadaYCancelada(await otraDelMismoAviso(c));
    assert.lengthOf(await casosDeCancelaciones(c.g.negocio), 1, "con tres dentro, sí");
  });

  it("RF-TAL-14: la persona que cancela no lleva al negocio a la cola", async () => {
    const c = await postulacionCon(db, t);
    for (const x of [c, await otraDelMismoAviso(c), await otraDelMismoAviso(c)]) {
      const e = await enNegocio(db, x.g, () => proponer(db, x.id));
      await enPersona(db, x.cuenta, () => aceptar(db, e));
      const v = (await entrevista(db, e)).version;
      await enPersona(db, x.cuenta, () =>
        db.query("select empleo.cancelar_mi_entrevista($1, $2, $3)", [crypto.randomUUID(), e, v]),
      );
    }
    assert.deepStrictEqual(await casosDeCancelaciones(c.g.negocio), []);
  });
});

describe("RF-TAL-13: mensajes sin tope visible, silenciar y bloquear (decisión 4)", () => {
  it("RF-TAL-13: el freno contra el abuso de fábrica es de 180 mensajes al día por lado", async () => {
    const r = await db.query<{ v: number }>(
      "select empleo.politica_de_hoy('PE', 'talento.mensajes_por_dia') as v",
    );
    assert.strictEqual(r.rows[0]?.v, 180);
  });

  it("RF-TAL-13: la persona silencia la conversación y vuelve a oírla; el negocio nunca lo sabe", async () => {
    const c = await postulacionCon(db, t);
    assert.isFalse((await miPostulacion(c)).silenciada);
    const silenciar = (valor: boolean, op = crypto.randomUUID()) =>
      enPersona(
        db,
        c.cuenta,
        async () =>
          (
            await db.query<{ s: boolean }>(
              "select empleo.silenciar_conversacion($1, $2, $3) as s",
              [op, c.id, valor],
            )
          ).rows[0]?.s,
      );
    const op = crypto.randomUUID();
    assert.isTrue(await silenciar(true, op));
    assert.isTrue(await silenciar(true, op), "el mismo op_id devuelve lo mismo");
    assert.isTrue((await miPostulacion(c)).silenciada);
    const otraVez = await enPersona(db, c.cuenta, () =>
      codigoDeError(db, "select empleo.silenciar_conversacion($1, $2, false)", [op, c.id]),
    );
    assert.strictEqual(otraVez, "CV051");
    // El negocio sigue escribiendo y no ve nada del silencio.
    assert.isNull(await escribeNegocio(c));
    const seg = await enNegocio(
      db,
      c.g,
      async () =>
        (await db.query<{ s: Json }>("select empleo.seguimiento_de_postulacion($1) as s", [c.id]))
          .rows[0]?.s,
    );
    assert.notInclude(JSON.stringify(seg), "silenc");
    assert.isFalse(await silenciar(false));
    assert.isFalse((await miPostulacion(c)).silenciada);
    const filas = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.silencio where postulacion_id = $1",
      [c.id],
    );
    assert.strictEqual(filas.rows[0]?.n, 1);
  });

  it("RF-TAL-13: otra persona no silencia ni bloquea en una postulación ajena (CV043)", async () => {
    const c = await postulacionCon(db, t);
    const otra = await postulacionCon(db, t);
    const r = await enPersona(db, otra.cuenta, async () => [
      await codigoDeError(db, "select empleo.silenciar_conversacion($1, $2, true)", [
        crypto.randomUUID(),
        c.id,
      ]),
      await codigoDeError(db, "select empleo.bloquear_negocio($1, $2)", [
        crypto.randomUUID(),
        c.id,
      ]),
    ]);
    assert.deepStrictEqual(r, ["CV043", "CV043"]);
  });

  it("RF-TAL-13: bloqueado, el negocio no le escribe ni le propone (CV064, como si se hubiera retirado), y su entrevista vigente se cancela por ella", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const bloquear = (op = crypto.randomUUID()) =>
      enPersona(
        db,
        c.cuenta,
        async () =>
          (await db.query<{ s: string }>("select empleo.bloquear_negocio($1, $2) as s", [op, c.id]))
            .rows[0]?.s,
      );
    const op = crypto.randomUUID();
    assert.strictEqual(await bloquear(op), "bloqueado");
    assert.strictEqual(await bloquear(op), "bloqueado");
    assert.strictEqual(await bloquear(), "bloqueado", "bloquear otra vez no cambia nada");
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.bloqueo where cuenta_id = $1",
      [c.cuenta],
    );
    assert.strictEqual(n.rows[0]?.n, 1);

    const x = await entrevista(db, e);
    assert.deepStrictEqual([x.situacion, x.lado_que_cancelo], ["cancelada", "persona"]);
    assert.strictEqual(await contacto(c), "CV064", "el celular se oculta");
    assert.strictEqual(await escribeNegocio(c), "CV064");
    assert.strictEqual(await intentarProponer(c), "CV064");
    // Cancelada por la persona: no cuenta para la cola del negocio.
    assert.deepStrictEqual(await casosDeCancelaciones(c.g.negocio), []);
    assert.isTrue((await miPostulacion(c)).negocioBloqueado);
  });

  it("RF-TAL-13: el bloqueo es del negocio: alcanza a sus otros avisos, no a otro negocio", async () => {
    const c = await postulacionCon(db, t);
    const otroNegocio = await postulacionCon(db, t);
    // La misma persona postula también al aviso del otro negocio.
    const id = await postularComo(db, c.cuenta, otroNegocio.aviso);
    await enNegocio(db, otroNegocio.g, async () => {
      await leer(db, [id]);
      await responder(db, id, "me_interesa", null);
    });
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), c.id]),
    );
    assert.strictEqual(await escribeNegocio(c), "CV064");
    assert.isNull(await escribeNegocio({ ...otroNegocio, cuenta: c.cuenta, id }));
  });
});

describe("RF-TAL-14: pausado por el RUC no se propone; cerrado, sí (R8, decisión 6)", () => {
  it("RF-TAL-14 y RF-TAL-23: con el aviso cerrado se propone; pausado por el RUC, CV043", async () => {
    const cerrado = await postulacionCon(db, t);
    await enNegocio(db, cerrado.g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), cerrado.aviso],
      ),
    );
    // Cambio de R8 (RF-TAL-23): quien está en Me interesa sigue su proceso entero.
    assert.isNull(await intentarProponer(cerrado, "por_llamada"));

    const pausado = await postulacionCon(db, t);
    await enNegocio(db, pausado.g, () =>
      db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'no_habido', false, 'prueba', clock_timestamp())",
      ),
    );
    assert.strictEqual(await intentarProponer(pausado, "por_llamada"), "CV043");
  });
});

describe("RF-TAL-16: olvidar vacía el rastro del celular, los silencios y los bloqueos", () => {
  it("RF-TAL-16: olvidada la persona, no queda su cuenta en celular_visto, silencio ni bloqueo", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    assert.isNull(await contacto(c));
    await enPersona(db, c.cuenta, async () => {
      await db.query("select empleo.silenciar_conversacion($1, $2, true)", [
        crypto.randomUUID(),
        c.id,
      ]);
      await db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), c.id]);
      await db.query("select empleo.olvidar_persona($1)", [crypto.randomUUID()]);
    });
    for (const tabla of ["empleo.celular_visto", "empleo.silencio", "empleo.bloqueo"]) {
      const r = await db.query<{ n: number; vivas: number }>(
        `select count(*)::int as n, count(*) filter (where cuenta_id is not null or estado <> 'eliminado')::int as vivas
           from ${tabla} where postulacion_id = $1`,
        [c.id],
      );
      assert.strictEqual(r.rows[0]?.n, 1, tabla);
      assert.strictEqual(r.rows[0]?.vivas, 0, tabla);
    }
  });
});

describe("RF-TAL-13: el bloqueo no se delata fuera de Me interesa (revisión de base)", () => {
  it("RF-TAL-13: en otra postulación de la misma persona que no está en Me interesa, el negocio recibe lo mismo (CV064)", async () => {
    const c = await postulacionCon(db, t);
    const otroAviso = await avisoVisible(db, c.g, t);
    const id = await postularComo(db, c.cuenta, otroAviso);
    await enNegocio(db, c.g, () => leer(db, [id]));
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), c.id]),
    );
    const otra = { ...c, aviso: otroAviso, id };
    assert.strictEqual(await escribeNegocio(otra), "CV064");
    assert.strictEqual(await intentarProponer(otra), "CV064");
    assert.strictEqual(await escribeNegocio(c), "CV064");
  });
});

describe("RF-TAL-06: un caso de cancelaciones aprobado no aprueba al negocio (revisión de base)", () => {
  it("RF-TAL-06: con solo un caso de cancelaciones aprobado, el primer aviso del negocio va a la cola", async () => {
    const g = await negocioNuevo(db);
    const aviso = crypto.randomUUID();
    const opciones = JSON.stringify([
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ]);
    await enNegocio(db, g, async () => {
      await db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
      );
      await db.query(
        "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
        [crypto.randomUUID(), aviso, g.local, opciones],
      );
    });
    // Un estado que hoy no se alcanza: se deja a mano para la prueba.
    await db.query(
      "insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, situacion, resuelto_por, resuelto_en) values (gen_random_uuid(), $1, $2, 'cancelaciones', 'revisada', $3, now())",
      [g.negocio, aviso, t.cuenta],
    );
    const s = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<{ s: string }>(
            "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s",
            [crypto.randomUUID(), aviso],
          )
        ).rows[0]?.s,
    );
    assert.strictEqual(s, "en_revision");
  });
});

describe("RF-TAL-14: resolver un caso de cancelaciones toma el candado que las cuenta (revisión de base)", () => {
  it("RF-TAL-14: resolver un caso de cancelaciones toma también el candado empleo.cancelaciones del negocio", async () => {
    const c = await postulacionCon(db, t);
    for (const x of [c, await otraDelMismoAviso(c), await otraDelMismoAviso(c)])
      await aceptadaYCancelada(x);
    const caso = (await casosDeCancelaciones(c.g.negocio))[0]?.id;
    assert.isString(caso);
    const llave = await db.query<{ k: string }>(
      "select hashtextextended('empleo.cancelaciones|' || $1::text, 0)::text as k",
      [c.g.negocio],
    );
    const tomado = await enEquipo(db, t, async () => {
      await db.query("select empleo.resolver_revision($1, true, null)", [caso]);
      const r = await db.query<{ n: number }>(
        `select count(*)::int as n from pg_locks
          where locktype = 'advisory' and pid = pg_backend_pid()
            and ((classid::bigint << 32) | objid::bigint) = $1::bigint`,
        [llave.rows[0]?.k],
      );
      return r.rows[0]?.n;
    });
    assert.strictEqual(tomado, 1);
  });
});
