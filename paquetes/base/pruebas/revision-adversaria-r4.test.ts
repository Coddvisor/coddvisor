// La revisión adversaria de R4 de Talento (RF-TAL-11, 13 y 14): las pruebas
// que trajeron los revisores (estados imposibles, privacidad y la revisión de
// R4), adoptadas como permanentes, y las de lo que se corrigió con ellas
// (20261210120000_correcciones_de_la_revision_r4.sql).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  aceptar,
  type Caso,
  corridaA,
  direccionVerificada,
  type Equipo,
  enDias,
  enEquipo,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  leer,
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

const contacto = (c: Caso) =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, "select empleo.contacto_de_postulacion($1, $2)", [crypto.randomUUID(), c.id]),
  );

const celularCon = (c: Caso, op: string) =>
  enNegocio(
    db,
    c.g,
    async () =>
      (
        await db.query<{ celular: string }>(
          "select celular from empleo.celular_de_postulacion($1, $2)",
          [op, c.id],
        )
      ).rows[0]?.celular,
  );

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

const proponerOtra = (c: Caso) =>
  enNegocio(db, c.g, () =>
    codigoDeError(
      db,
      "select empleo.proponer_entrevista($1, $2, $3::date, '10:00'::time, 'en_local')",
      [crypto.randomUUID(), c.id, enDias(2)],
    ),
  );

const cancelarDelNegocio = (c: Caso, e: string, v: number) =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, "select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
      crypto.randomUUID(),
      e,
      v,
    ]),
  );

const contadas = async (e: string) =>
  (
    await db.query<{ n: number }>(
      "select count(*)::int as n from control.cancelacion_del_negocio where entrevista_id = $1",
      [e],
    )
  ).rows[0]?.n;

/** Una entrevista aceptada cuya hora ya pasó hace las horas dadas. */
async function aceptadaQuePaso(
  c: Caso,
  horas: number,
  modalidad: "en_local" | "por_llamada" = "por_llamada",
): Promise<string> {
  const e = await enNegocio(db, c.g, () =>
    proponer(db, c.id, undefined, undefined, undefined, modalidad),
  );
  await enPersona(db, c.cuenta, () => aceptar(db, e));
  await db.query(
    `update empleo.entrevista set ${corridaA("now() - make_interval(hours => $2)")} where id = $1`,
    [e, horas],
  );
  return e;
}

describe("Revisión adversaria R4: una entrevista aceptada que ya pasó", () => {
  it("RF-TAL-14: hecha la entrevista aceptada, el negocio propone la siguiente sin cancelarla antes", async () => {
    const c = await postulacionCon(db, t);
    const e = await aceptadaQuePaso(c, 48);
    assert.isNull(
      await proponerOtra(c),
      "una entrevista que ya pasó no debería impedir la siguiente",
    );
    // La que pasó quedó realizada, con su paso en la línea de tiempo y la hora de la entrevista.
    assert.strictEqual((await entrevista(db, e)).situacion, "realizada");
    const ev = await db.query<{ quien: string; en_la_hora: boolean }>(
      `select x.quien, x.ocurrido_en = e.inicia_en as en_la_hora
         from empleo.postulacion_evento x join empleo.entrevista e on e.id = x.entrevista_id
        where x.entrevista_id = $1 and x.hacia = 'entrevista_realizada'`,
      [e],
    );
    assert.deepStrictEqual(ev.rows, [{ quien: "negocio", en_la_hora: true }]);
    assert.strictEqual(await contadas(e), 0);
  });

  it("RF-TAL-14: pasada la entrevista aceptada (fuera de la ventana del celular), el negocio propone otra sin cancelar ni ir a la cola", async () => {
    const c = await postulacionCon(db, t);
    const e = await aceptadaQuePaso(c, 72);
    const otra = await proponerOtra(c);
    assert.isNull(otra, "pasada la entrevista, el negocio debería poder proponer otra");
    assert.strictEqual(await contadas(e), 0);
  });

  it("RF-TAL-14: cancelar una entrevista aceptada que ya pasó no cuenta para la cola del equipo (CV077 ya_paso)", async () => {
    const c = await postulacionCon(db, t);
    const e = await aceptadaQuePaso(c, 48);
    const v = (await entrevista(db, e)).version;
    assert.strictEqual(await cancelarDelNegocio(c, e, v), "CV077");
    assert.strictEqual(
      await contadas(e),
      0,
      "la única salida para una segunda entrevista no debería sumar hacia las 3 cancelaciones",
    );
    assert.strictEqual((await entrevista(db, e)).situacion, "aceptada");
  });

  it("RF-TAL-14: cancelar una entrevista aceptada cuya hora ya pasó (por el reloj) no cuenta como cancelación del negocio", async () => {
    const c = await postulacionCon(db, t);
    // El local de prueba está en UTC: la entrevista empieza en 3 segundos.
    const inicio = new Date(Date.now() + 3_000);
    const fecha = inicio.toISOString().slice(0, 10);
    const hora = inicio.toISOString().slice(11, 19);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id, fecha, hora));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    await new Promise((r) => setTimeout(r, 4_500));
    // Ya ocurrió: cancelarla no se puede ni cuenta para la cola del equipo.
    const v = (await entrevista(db, e)).version;
    assert.strictEqual(await cancelarDelNegocio(c, e, v), "CV077");
    assert.strictEqual(
      await contadas(e),
      0,
      "una entrevista que ya pasó no es una cancelación del negocio",
    );
    // Y el negocio puede proponer la siguiente sin cancelarla.
    const otra = await enNegocio(db, c.g, () =>
      codigoDeError(
        db,
        "select empleo.proponer_entrevista($1, $2, current_date + 2, '10:00', 'en_local')",
        [crypto.randomUUID(), c.id],
      ),
    );
    assert.isNull(otra);
  }, 20_000);

  it("RF-TAL-14: la persona no cancela ni acepta una entrevista que ya pasó: CV077 con ya_paso en el detalle", async () => {
    const c = await postulacionCon(db, t);
    const e = await aceptadaQuePaso(c, 2);
    const v = (await entrevista(db, e)).version;
    const r = await enPersona(db, c.cuenta, async () => {
      try {
        await db.query("select empleo.cancelar_mi_entrevista($1, $2, $3)", [
          crypto.randomUUID(),
          e,
          v,
        ]);
        return null;
      } catch (x) {
        return x as { code?: string; detail?: string };
      }
    });
    assert.strictEqual(r?.code, "CV077");
    assert.strictEqual(r?.detail, "ya_paso");

    const d = await postulacionCon(db, t);
    const p = await enNegocio(db, d.g, () => proponer(db, d.id));
    await db.query(
      `update empleo.entrevista set ${corridaA("now() - interval '1 hour'")} where id = $1`,
      [p],
    );
    const a = await enPersona(db, d.cuenta, async () => {
      try {
        await aceptar(db, p);
        return null;
      } catch (x) {
        return x as { code?: string; detail?: string };
      }
    });
    assert.strictEqual(a?.code, "CV077");
    assert.strictEqual(a?.detail, "ya_paso");
  });

  it("RF-TAL-14: la persona y el negocio la ven realizada, con la dirección y sin poder cancelarla", async () => {
    const c = await postulacionCon(db, t);
    // En el local, la primera pide la dirección verificada (decisión del 12-dic-2026).
    await direccionVerificada(db, c.g, t);
    await aceptadaQuePaso(c, 2, "en_local");
    const m = await miEntrevista(c);
    assert.strictEqual(m?.situacion, "realizada");
    assert.isNotNull(m?.direccion, "la dirección se ve después de aceptar, sin ventana (decisión)");
    const s = await enNegocio(
      db,
      c.g,
      async () =>
        (await db.query<{ s: Json }>("select empleo.seguimiento_de_postulacion($1) as s", [c.id]))
          .rows[0]?.s as Json,
    );
    assert.strictEqual((s.entrevista as Json).situacion, "realizada");
    // Dentro de la ventana del celular, el negocio todavía lo recibe.
    assert.strictEqual(await celularCon(c, crypto.randomUUID()), PERFIL_COMPLETO.celular);
  });
});

describe("Revisión adversaria R4: el aviso cerrado", () => {
  // Cambio de R8 (RF-TAL-23, decisión 6): cerrar el aviso ya no corta a quien
  // está en Me interesa. Lo que sí lo corta (el RUC, el retiro del equipo) se
  // prueba en cerrar-un-aviso.test.ts.
  it("RF-TAL-14 y RF-TAL-23: una propuesta hecha con el aviso publicado se acepta después de cerrar el aviso", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enNegocio(db, c.g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), c.aviso],
      ),
    );
    // Cerrar el aviso deja la propuesta vigente.
    assert.strictEqual((await entrevista(db, e)).situacion, "propuesta");
    const v = (await entrevista(db, e)).version;
    const r = await enPersona(db, c.cuenta, () =>
      codigoDeError(db, "select empleo.aceptar_entrevista($1, $2, $3)", [
        crypto.randomUUID(),
        e,
        v,
      ]),
    );
    assert.isNull(r, "cerrar el aviso cortó la entrevista de quien está en Me interesa");
    assert.isNull(await contacto(c), "aceptada, el celular sale aunque el aviso esté cerrado");
  });

  it("RF-TAL-11 y RF-TAL-23: aceptada la entrevista, cerrar el aviso sigue entregando el celular", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    assert.isNull(await contacto(c));
    await enNegocio(db, c.g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), c.aviso],
      ),
    );
    assert.isNull(await contacto(c));
  });
});

describe("Revisión adversaria R4: el celular, con su rastro y su ventana", () => {
  it("RF-TAL-11: cada entrega del celular queda en celular_visto; un op_id viejo no la esconde", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    const op = crypto.randomUUID();
    let entregas = 0;
    // El cliente del negocio manda siempre el mismo op_id (lo elige él: el
    // servidor lo toma del cuerpo). Sin límite de tiempo ni de veces.
    for (let i = 0; i < 10; i++) {
      if ((await celularCon(c, op)) === PERFIL_COMPLETO.celular) entregas++;
    }
    assert.strictEqual(entregas, 10, "el celular salió las diez veces");
    const p = await miPostulacion(c);
    assert.strictEqual(
      p.celularVistoVeces,
      entregas,
      "la persona debería ver cada vez que el negocio recibió su celular",
    );
  });

  it("RF-TAL-11: la ventana se lee con la política vigente al aceptar, no con la de hoy", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    // Aceptó hace tres días, con la ventana de 24 horas; la entrevista fue hace 30 horas.
    await db.query(
      `update empleo.entrevista set aceptada_en = now() - interval '3 days', ${corridaA("now() - interval '30 hours'")} where id = $1`,
      [e],
    );
    // Hoy la política cambia a 72 horas.
    await db.query(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', 'talento.horas_celular_despues', (now() at time zone 'UTC')::date, 72, 'prueba de revisión')",
    );
    try {
      assert.strictEqual(
        await contacto(c),
        "CV079",
        "aceptó con 24 horas: a las 30 horas el celular ya no debería salir",
      );
      // La persona ve las horas con las que aceptó; quien no aceptó todavía, las de hoy.
      assert.strictEqual((await miEntrevista(c))?.horasCelularDespues, 24);
      const d = await postulacionCon(db, t);
      await enNegocio(db, d.g, () => proponer(db, d.id));
      assert.strictEqual((await miEntrevista(d))?.horasCelularDespues, 72);
    } finally {
      await db
        .query("delete from empleo.politica where fuente = 'prueba de revisión'")
        .catch(() => undefined);
    }
  });
});

describe("Revisión adversaria R4: retirar deja la huella del texto del negocio", () => {
  it("RF-TAL-13: retirada la postulación, no queda la huella del texto de ningún lado (como al olvidar)", async () => {
    const c = await postulacionCon(db, t);
    const m = await enNegocio(
      db,
      c.g,
      async () =>
        (
          await db.query<{ id: string }>(
            "select empleo.escribir_mensaje_del_negocio($1, $2, 'Venga el lunes') as id",
            [crypto.randomUUID(), c.id],
          )
        ).rows[0]?.id as string,
    );
    await enPersona(db, c.cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), c.id],
      ),
    );
    const texto = await db.query<{ texto: string | null }>(
      "select texto from empleo.mensaje where id = $1",
      [m],
    );
    assert.isNull(texto.rows[0]?.texto, "el mensaje sí queda vacío");
    const h = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.operacion where tipo = 'escribir_mensaje' and resultado_id = $1 and huella is not null",
      [m],
    );
    assert.strictEqual(h.rows[0]?.n, 0);
  });

  it("RF-TAL-13: retirada la postulación, el op_id del mensaje del negocio ya no confirma su texto", async () => {
    const c = await postulacionCon(db, t);
    const texto = "Rosa, la esperamos el lunes; traiga su DNI";
    const op = crypto.randomUUID();
    await enNegocio(db, c.g, () =>
      db.query("select empleo.escribir_mensaje_del_negocio($1, $2, $3)", [op, c.id, texto]),
    );
    await enPersona(db, c.cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), c.id],
      ),
    );
    const h = await db.query<{ huella: string | null; resultado: unknown }>(
      "select huella, resultado from empleo.operacion where tenant_id = $1 and op_id = $2",
      [c.g.negocio, op],
    );
    assert.deepStrictEqual(h.rows, [{ huella: null, resultado: null }]);
    const repetir = await enNegocio(db, c.g, () =>
      codigoDeError(db, "select empleo.escribir_mensaje_del_negocio($1, $2, $3)", [
        op,
        c.id,
        texto,
      ]),
    );
    assert.strictEqual(repetir, "CV051", "repetir con el texto adivinado no debería confirmarlo");
    // Retirar no deja la cuenta de la persona en lo que el negocio guardó.
    const sellos = await db.query<{ actualizado_por: string | null }>(
      "select actualizado_por from empleo.operacion where tenant_id = $1 and op_id = $2",
      [c.g.negocio, op],
    );
    assert.notStrictEqual(sellos.rows[0]?.actualizado_por, c.cuenta);
  });
});

describe("Revisión adversaria R4: bloquear cierra la conversación para los dos", () => {
  it("RF-TAL-13: la persona que bloqueó al negocio tampoco le escribe (CV081)", async () => {
    const c = await postulacionCon(db, t);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), c.id]),
    );
    const r = await enPersona(db, c.cuenta, () =>
      codigoDeError(db, "select empleo.escribir_mi_mensaje($1, $2, 'Hola')", [
        crypto.randomUUID(),
        c.id,
      ]),
    );
    assert.strictEqual(r, "CV081");
  });
});

describe("Revisión adversaria R4: un caso de cancelaciones en la cola del equipo", () => {
  it("RF-TAL-14: el caso dice cuántas cancelaciones y cuándo; solo se marca como revisado", async () => {
    const c = await postulacionCon(db, t);
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) {
      const x = i === 0 ? c : await otraDelMismoAviso(c);
      const e = await enNegocio(db, x.g, () => proponer(db, x.id));
      await enPersona(db, x.cuenta, () => aceptar(db, e));
      const v = (await entrevista(db, e)).version;
      assert.isNull(await cancelarDelNegocio(x, e, v));
      ids.push(e);
    }
    const [caso] = (
      await db.query<{ id: string }>(
        "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'cancelaciones'",
        [c.g.negocio],
      )
    ).rows;
    const leido = await enEquipo(
      db,
      t,
      async () =>
        (await db.query<{ c: Json }>("select empleo.leer_caso($1) as c", [caso?.id])).rows[0]
          ?.c as Json,
    );
    const cancelaciones = leido.cancelaciones as { veces: number; fechas: string[] };
    assert.strictEqual(cancelaciones.veces, 3);
    assert.lengthOf(cancelaciones.fechas, 3);
    assert.notInclude(JSON.stringify(leido), c.cuenta);
    // No publicar no tiene sentido aquí: no hay aviso que esperar.
    const rechazar = await enEquipo(db, t, () =>
      codigoDeError(db, "select empleo.resolver_revision($1, false, $2)", [
        caso?.id,
        "datos_falsos",
      ]),
    );
    assert.strictEqual(rechazar, "22023");
    // Un caso de primer aviso no trae cancelaciones.
    const [primero] = (
      await db.query<{ id: string }>(
        "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'primer_aviso'",
        [c.g.negocio],
      )
    ).rows;
    if (primero) {
      const p = await enEquipo(
        db,
        t,
        async () =>
          (await db.query<{ c: Json }>("select empleo.leer_caso($1) as c", [primero.id])).rows[0]
            ?.c as Json,
      );
      assert.isNull(p.cancelaciones);
    }
  });
});

describe("Revisión adversaria R4: las funciones internas no las ejecuta la aplicación", () => {
  it("RF-TAL-11: empleo.lugar_de_la_entrevista, empleo.negocio_bloqueado y las de apoyo no las ejecuta coddvisor_app", async () => {
    const r = await db.query<{ f: string; puede: boolean }>(
      `select f, has_function_privilege('coddvisor_app', f, 'execute') as puede
         from unnest(array['empleo.lugar_de_la_entrevista(uuid, uuid, uuid, uuid, boolean)',
                           'empleo.negocio_bloqueado(uuid, uuid)',
                           'empleo.revisar_cancelaciones(uuid, uuid, text)',
                           'empleo.anotar_vista_sin_cupo(uuid, uuid, text, text)',
                           'empleo.trabar_postulacion_del_negocio(uuid, uuid)',
                           'empleo.situacion_a_la_vista(text, timestamptz)',
                           'empleo.horas_celular_despues(text, timestamptz)']) f`,
    );
    for (const x of r.rows) assert.isFalse(x.puede, x.f);
  });
});

const pasosCancelada = async (e: string) =>
  (
    await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion_evento where entrevista_id = $1 and hacia = 'entrevista_cancelada'",
      [e],
    )
  ).rows[0]?.n;

describe("Revisión de base R4: retirar o bloquear no cancelan la entrevista que ya pasó", () => {
  it("RF-TAL-14: retirar la postulación no cancela una entrevista aceptada que ya ocurrió", async () => {
    const c = await postulacionCon(db, t);
    const e = await aceptadaQuePaso(c, 2);
    await enPersona(db, c.cuenta, () =>
      db.query(
        "select empleo.retirar_postulacion($1, $2, empleo.mi_postulacion($2) ->> 'situacionALaVista')",
        [crypto.randomUUID(), c.id],
      ),
    );
    assert.notStrictEqual(
      (await entrevista(db, e)).situacion,
      "cancelada",
      "una entrevista que ya ocurrió no se cancela (CV077 ya_paso en cancelar_mi_entrevista)",
    );
    assert.strictEqual((await entrevista(db, e)).situacion, "realizada");
    assert.strictEqual(
      await pasosCancelada(e),
      0,
      "la línea de tiempo no debería decir que la persona la canceló",
    );
  });

  it("RF-TAL-14: bloquear al negocio no cancela una entrevista aceptada que ya ocurrió", async () => {
    const c = await postulacionCon(db, t);
    const e = await aceptadaQuePaso(c, 2);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), c.id]),
    );
    assert.notStrictEqual((await entrevista(db, e)).situacion, "cancelada");
    assert.strictEqual(await pasosCancelada(e), 0);
  });
});

describe("Revisión de base R4: el caso cuenta con los días vigentes cuando entró", () => {
  it("RF-TAL-14: el caso dice las cancelaciones que lo trajeron aunque después cambien los días de la política", async () => {
    const c = await postulacionCon(db, t);
    // Dos cancelaciones de hace 10 y 5 días (anotadas en el libro como las
    // anota cancelar_entrevista_del_negocio) y la tercera, hoy, por la puerta.
    for (let i = 0; i < 3; i++) {
      const x = i === 0 ? c : await otraDelMismoAviso(c);
      const e = await enNegocio(db, x.g, () => proponer(db, x.id));
      await enPersona(db, x.cuenta, () => aceptar(db, e));
      if (i < 2) {
        await db.query(
          "insert into control.cancelacion_del_negocio (entrevista_id, negocio_id, cancelada_en) values ($1, $2, now() - make_interval(days => $3))",
          [e, c.g.negocio, i === 0 ? 10 : 5],
        );
        continue;
      }
      const v = (await entrevista(db, e)).version;
      assert.isNull(
        await enNegocio(db, x.g, () =>
          codigoDeError(db, "select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
            crypto.randomUUID(),
            e,
            v,
          ]),
        ),
      );
    }
    const [caso] = (
      await db.query<{ id: string }>(
        "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'cancelaciones'",
        [c.g.negocio],
      )
    ).rows;
    assert.isDefined(caso, "tres cancelaciones dejan un caso");
    // El caso entró hace dos días (la política del día del cambio no lo alcanza).
    // El sello no deja cambiar creado_en: se apaga solo para este update.
    await db.exec("alter table control.revision_del_equipo disable trigger sello");
    try {
      await db.query(
        "update control.revision_del_equipo set creado_en = now() - interval '2 days' where id = $1",
        [caso?.id],
      );
    } finally {
      await db.exec("alter table control.revision_del_equipo enable always trigger sello");
    }
    // Desde hoy la política cuenta 1 día; el caso entró con 30.
    await db.query(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), 'XA', 'talento.dias_de_cancelaciones', (now() at time zone 'UTC')::date, 1, 'prueba de hallazgo')",
    );
    try {
      const leido = await enEquipo(
        db,
        t,
        async () =>
          (
            await db.query<{ c: Record<string, unknown> }>("select empleo.leer_caso($1) as c", [
              caso?.id,
            ])
          ).rows[0]?.c,
      );
      const cancelaciones = leido?.cancelaciones as { veces: number };
      assert.strictEqual(
        cancelaciones.veces,
        3,
        "el caso debería contar con la política vigente cuando entró, no con la de hoy",
      );
    } finally {
      await db
        .query("delete from empleo.politica where fuente = 'prueba de hallazgo'")
        .catch(() => undefined);
    }
  });
});

/** Otra persona que postula al mismo aviso, leída y en Me interesa. */
async function otraDelMismoAviso(c: Caso): Promise<Caso> {
  const cuenta = await personaConPerfil(db);
  const id = await postularComo(db, cuenta, c.aviso);
  await enNegocio(db, c.g, async () => {
    await leer(db, [id]);
    await responder(db, id, "me_interesa", null);
  });
  return { ...c, cuenta, id };
}
