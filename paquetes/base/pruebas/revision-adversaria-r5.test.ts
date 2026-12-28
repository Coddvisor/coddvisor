// Lo que encontró la revisión adversaria de R5 de Talento (RF-TAL-13,
// RF-TAL-17 y RF-TAL-20), y después la revisión de sus correcciones, en la base: estados que nunca deberían ocurrir. Cada prueba
// falló antes de su corrección.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  guardarPerfil,
  leer,
  negocioNuevo,
  personaConPerfil,
  postulacionCon,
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

async function reportarSinCuenta(aviso: string, motivo: string, op = crypto.randomUUID()) {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const c = await codigoDeError(db, "select empleo.reportar_aviso($1, $2, $3)", [
      op,
      aviso,
      motivo,
    ]);
    await db.exec("commit");
    return c;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
const reportarCon = (cuenta: string, aviso: string, motivo: string, op = crypto.randomUUID()) =>
  enPersona(db, cuenta, () =>
    codigoDeError(db, "select empleo.reportar_aviso($1, $2, $3)", [op, aviso, motivo]),
  );
const reportarDesdePostulacion = (cuenta: string, postulacion: string, motivo: string) =>
  enPersona(db, cuenta, () =>
    codigoDeError(db, "select empleo.reportar_desde_postulacion($1, $2, $3)", [
      crypto.randomUUID(),
      postulacion,
      motivo,
    ]),
  );
const casoDeReporte = async (aviso: string, situacion = "pendiente") =>
  (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte' and situacion = $2",
      [aviso, situacion],
    )
  ).rows.map((r) => r.id);
const resolver = (id: string, aprobar: boolean, motivo: string | null = null) =>
  enEquipo(db, t, () =>
    codigoDeError(db, "select empleo.resolver_revision($1, $2, $3)", [id, aprobar, motivo]),
  );
async function conPolitica<T>(clave: string, valor: number, fn: () => Promise<T>): Promise<T> {
  const id = crypto.randomUUID();
  await db.query(
    "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values ($1, 'XA', $2, '2000-01-01', $3, 'prueba')",
    [id, clave, valor],
  );
  try {
    return await fn();
  } finally {
    await db.query("update empleo.politica set estado = 'eliminado' where id = $1", [id]);
  }
}
const deMas = async (aviso: string) =>
  (
    await db.query<{ n: number }>(
      "select coalesce(sum(de_mas), 0)::int as n from control.reportes_del_dia where aviso_publicado_id = $1",
      [aviso],
    )
  ).rows[0]?.n;

// --- los trabajos ------------------------------------------------------------
async function comoTrabajos<T>(fn: () => Promise<T>): Promise<T> {
  await db.exec("set local role coddvisor_trabajos");
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}
/** Vueltas hasta que no quede nada, como el proceso de los trabajos. */
async function anonimizarTodo() {
  let cursor: string | null = null;
  for (let i = 0; i < 50; i++) {
    const v = await comoTrabajos(
      async () =>
        (
          await db.query<{ r: Record<string, number | string | null> }>(
            "select empleo.trabajo_anonimizar_vencidos(500, $1) as r",
            [cursor],
          )
        ).rows[0]?.r,
    );
    cursor = (v?.cursor as string | null) ?? null;
    const n = ["postulaciones", "vistas", "perfiles", "reportes"].reduce(
      (s, k) => s + Number(v?.[k] ?? 0),
      0,
    );
    if (n === 0 && !cursor) break;
  }
}
async function cuentaNacioHace(cuenta: string, dias: number) {
  await db.exec("alter table control.cuenta disable trigger user");
  await db.exec("alter table control.sesion disable trigger user");
  await db.query(
    "update control.cuenta set creado_en = now() - make_interval(days => $2) where id = $1",
    [cuenta, dias],
  );
  await db.query(
    "update control.sesion set creado_en = now() - make_interval(days => $2), actualizado_en = now() - make_interval(days => $2) where cuenta_id = $1",
    [cuenta, dias],
  );
}
const avisoTerminoHace = (aviso: string, dias: number) =>
  db.query(
    `update empleo.aviso_publicado set publicado_en = now() - make_interval(days => $2 + 30),
       vence_en = now() - make_interval(days => $2) where id = $1`,
    [aviso, dias],
  );

describe("RF-TAL-17: los topes y el aviso retirado", () => {
  it("RF-TAL-17: pasado el tope del aviso, la cuenta sigue con su propio tope del día (CV082)", async () => {
    const aviso = await avisoVisible(db, await negocioNuevo(db), t);
    const cuenta = await personaConPerfil(db);
    const codigos: (string | null)[] = [];
    await conPolitica("talento.reportes_por_cuenta_al_dia", 2, () =>
      conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
        assert.isNull(await reportarSinCuenta(aviso, "discrimina"));
        for (let i = 0; i < 6; i++) codigos.push(await reportarCon(cuenta, aviso, "posible_trata"));
      }),
    );
    assert.deepStrictEqual(
      codigos,
      [null, null, "CV082", "CV082", "CV082", "CV082"],
      `la cuenta reportó sin tope: ${await deMas(aviso)} de más`,
    );
    // Lo que la cuenta reportó de más se sigue contando sin fila propia.
    assert.strictEqual(await deMas(aviso), 2);
  });

  // Hasta R34, ese reporte posterior abría otro caso, el equipo lo desestimaba y
  // el aviso retirado podía volver sin su aprobación. Ahora se suma al caso que
  // lo retiró: no queda nada que desestimar.
  it("RF-TAL-17: un aviso retirado no vuelve a lo público sin el equipo, aunque lo reporten otra vez o se desestime otro caso suyo", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const persona = await personaConPerfil(db);
    const postulacion = await postularComo(db, persona, aviso);
    // Un reporte sobre la versión 1 queda pendiente.
    assert.isNull(await reportarSinCuenta(aviso, "posible_trata"));
    const [r1] = await casoDeReporte(aviso);
    // El negocio lo cierra y lo vuelve a publicar: sale sin revisión (versión 2).
    const publicar = () =>
      enNegocio(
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
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), aviso],
      ),
    );
    assert.strictEqual(await publicar(), "publicado");
    // El equipo retira el aviso por el caso pendiente.
    assert.isNull(await resolver(r1 as string, false, "no_es_un_trabajo"));
    // Quien postuló reporta desde su postulación: se suma al caso retirado, aunque sus reportes eran de otra versión.
    assert.isNull(await reportarDesdePostulacion(persona, postulacion, "discrimina"));
    assert.deepEqual(await casoDeReporte(aviso), [], "abrió un caso nuevo de lo retirado");
    // Y el equipo ya no lo desestima: ese caso se resolvió.
    assert.strictEqual(await resolver(r1 as string, true), "CV054");
    // Uno desestimado después del retiro, como los que dejaba la base antes de R34, no cuenta como vuelta aprobada.
    await db.query(
      `insert into control.revision_del_equipo
         (id, negocio_id, aviso_id, motivo_de_entrada, situacion, resuelto_por, resuelto_en)
       values (gen_random_uuid(), $1, $2, 'reporte', 'desestimada', $3, now() + interval '1 second')`,
      [g.negocio, aviso, t.cuenta],
    );
    // El negocio publica otra vez: espera al equipo.
    assert.strictEqual(
      await publicar(),
      "en_revision",
      "el aviso retirado volvió a lo público sin revisión",
    );
  });
});

describe("RF-TAL-20: lo que el trabajo anonimizar_vencidos no debe dejar ni tocar", () => {
  it("RF-TAL-20: dado un perfil sin entrar hace más que el plazo, si la cuenta es integrante de un negocio, no se olvida", async () => {
    const g = await negocioNuevo(db);
    await enPersona(db, g.cuenta, () => guardarPerfil(db));
    await enTransaccion(db, async () => {
      await cuentaNacioHace(g.cuenta, 731);
      await anonimizarTodo();
      const r = await db.query<{ n: number }>(
        "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1",
        [g.cuenta],
      );
      assert.strictEqual(r.rows[0]?.n, 1, "el perfil del dueño del negocio se olvidó");
    });
  });

  it("RF-TAL-20: una postulación vaciada no queda unida a su cuenta por el bloqueo", async () => {
    const c = await postulacionCon(db, t);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), c.id]),
    );
    await enTransaccion(db, async () => {
      await avisoTerminoHace(c.aviso, 731);
      await anonimizarTodo();
      const p = await db.query<{ cuenta_id: string | null; situacion: string }>(
        "select cuenta_id, situacion from empleo.postulacion where id = $1",
        [c.id],
      );
      assert.deepEqual(p.rows[0], { cuenta_id: null, situacion: "olvidada" });
      const b = await db.query<{ n: number }>(
        "select count(*)::int as n from empleo.bloqueo where postulacion_id = $1 and cuenta_id = $2",
        [c.id, c.cuenta],
      );
      assert.strictEqual(b.rows[0]?.n, 0, "el bloqueo dice de quién era la postulación vaciada");
    });
  });

  it("RF-TAL-20: una postulación vaciada no queda unida a su cuenta por sus operaciones guardadas ni guarda la huella de su mensaje", async () => {
    const c = await postulacionCon(db, t);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.escribir_mi_mensaje($1, $2, 'Puedo ir el lunes')", [
        crypto.randomUUID(),
        c.id,
      ]),
    );
    await enTransaccion(db, async () => {
      await avisoTerminoHace(c.aviso, 731);
      await anonimizarTodo();
      const p = await db.query<{ cuenta_id: string | null; situacion: string }>(
        "select cuenta_id, situacion from empleo.postulacion where id = $1",
        [c.id],
      );
      assert.deepStrictEqual(p.rows[0], { cuenta_id: null, situacion: "olvidada" });
      // Ni postular ni escribir el mensaje la vuelven a ligar a su cuenta.
      const ops = await db.query<{ tipo: string; con_huella: boolean }>(
        `select o.tipo, o.huella is not null as con_huella from empleo.operacion_de_persona o
          where o.cuenta_id = $1
            and (o.resultado_id = $2
                 or o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = $2))
          order by o.tipo`,
        [c.cuenta, c.id],
      );
      assert.deepStrictEqual(ops.rows, [], "la cuenta sigue ligada a la postulación vaciada");
      const huellas = await db.query<{ n: number }>(
        `select count(*)::int as n from empleo.operacion_de_persona o
          where (o.resultado_id = $1 or o.resultado_id in (select m.id from empleo.mensaje m where m.postulacion_id = $1))
            and (o.huella is not null or o.resultado is not null)`,
        [c.id],
      );
      assert.strictEqual(huellas.rows[0]?.n, 0, "queda la huella de lo que escribió");
    });
  });

  it("RF-TAL-20: la aplicación no ejecuta los núcleos que vacían u olvidan", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      for (const sql of [
        "select empleo.vaciar_postulacion(gen_random_uuid())",
        "select empleo.olvidar_persona_de(gen_random_uuid(), false)",
        "select empleo.anotar_verificacion_de(gen_random_uuid(), 'no_habido', false, 'x', now(), null)",
        "select * from identidad.ultima_entrada_antes_de(now(), array[gen_random_uuid()])",
      ])
        assert.strictEqual(await codigoDeError(db, sql), "42501", sql);
    });
  });
});

describe("RF-TAL-13 y RF-TAL-20: vaciar una postulación vieja no deshace el bloqueo de la persona", () => {
  it("RF-TAL-13: dado un bloqueo hecho desde una postulación que el trabajo vació, el negocio sigue sin poder escribirle en otra postulación vigente (CV064)", async () => {
    const g = await negocioNuevo(db);
    const viejo = await avisoVisible(db, g, t);
    const vigente = await avisoVisible(db, g, t);
    const persona = await personaConPerfil(db);
    const p1 = await postularComo(db, persona, viejo);
    const p2 = await postularComo(db, persona, vigente);
    await enNegocio(db, g, async () => {
      await leer(db, [p1, p2]);
      await responder(db, p1, "me_interesa");
      await responder(db, p2, "me_interesa");
    });
    // La persona bloquea al negocio desde la primera postulación.
    await enPersona(db, persona, () =>
      db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), p1]),
    );
    const escribir = () =>
      enNegocio(db, g, () =>
        codigoDeError(db, "select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola de nuevo')", [
          crypto.randomUUID(),
          p2,
        ]),
      );
    assert.strictEqual(await escribir(), "CV064", "el bloqueo no valía antes del trabajo");
    // El primer aviso terminó hace dos años: el trabajo vacía su postulación (y confirma).
    await avisoTerminoHace(viejo, 731);
    await db.exec("begin");
    try {
      await anonimizarTodo();
      await db.exec("commit");
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
    const p = await db.query<{ situacion: string }>(
      "select situacion from empleo.postulacion where id = $1",
      [p1],
    );
    assert.strictEqual(p.rows[0]?.situacion, "olvidada");
    // La vigente sigue en pie: si no, CV064 saldría igual sin que el bloqueo valiera.
    const v = await db.query<{ situacion: string; estado: string }>(
      "select situacion, estado from empleo.postulacion where id = $1",
      [p2],
    );
    assert.deepStrictEqual(v.rows, [{ situacion: "me_interesa", estado: "activo" }]);
    // La persona no pidió desbloquear: el negocio no le escribe.
    assert.strictEqual(
      await escribir(),
      "CV064",
      "vaciar la postulación vieja deshizo el bloqueo: el negocio vuelve a escribirle",
    );
    const b = await db.query<{ cuenta: boolean; postulacion: string | null; estado: string }>(
      "select cuenta_id = $1 as cuenta, postulacion_id as postulacion, estado from empleo.bloqueo where negocio_id = $2",
      [persona, g.negocio],
    );
    assert.deepStrictEqual(b.rows, [{ cuenta: true, postulacion: null, estado: "activo" }]);
  });
});
