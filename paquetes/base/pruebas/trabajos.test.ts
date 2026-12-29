// Los trabajos de fondo de Talento (R5), en la base: revisar_ruc (RF-TAL-04,
// sin que nadie publique) y anonimizar_vencidos (RF-TAL-20). Cada prueba arma
// sus datos con las puertas, y corre el trabajo con coddvisor_trabajos dentro
// de una transacción que se deshace, después de mover fechas al pasado como
// el dueño de la base.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  comoRol,
  crearMigrador,
  cuentaDePrueba,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import {
  avisoVisible,
  type Caso,
  type Equipo,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  guardarPerfil,
  negocioNuevo,
  personaConPerfil,
  postulacionCon,
  postularComo,
  proponer,
  reportado,
  sembrarTalento,
} from "./talento.ts";

/** La migración que guarda cuándo se cerró cada aviso (R34, T1). */
const CON_FECHA_DE_CIERRE = "20270129090000_cerrar_no_evita_el_retiro.sql";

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

interface Vuelta {
  postulaciones: number;
  vistas: number;
  perfiles: number;
  reportes: number;
  cursor: string | null;
}

/** Corre fn con el rol de los trabajos y vuelve al dueño de la base, en la transacción en curso. */
async function comoTrabajos<T>(fn: () => Promise<T>): Promise<T> {
  await db.exec("set local role coddvisor_trabajos");
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

/** Los reportes del caso llegaron hace tantos días. Son un libro: se apaga su guardia un momento. */
async function seReportoHace(caso: string, dias: number) {
  await db.exec("alter table control.reporte_de_aviso disable trigger user");
  await db.query(
    "update control.reporte_de_aviso set reportado_en = now() - make_interval(days => $2) where revision_id = $1",
    [caso, dias],
  );
  await db.exec("alter table control.reporte_de_aviso enable trigger user");
}

const anonimizar = (lote = 500, cursor: string | null = null) =>
  comoTrabajos(
    async () =>
      (
        await db.query<{ r: Vuelta }>("select empleo.trabajo_anonimizar_vencidos($1, $2) as r", [
          lote,
          cursor,
        ])
      ).rows[0]?.r as Vuelta,
  );

/** Vueltas hasta que no quede nada, como el proceso de los trabajos. */
async function anonimizarTodo(): Promise<Vuelta> {
  const total: Vuelta = { postulaciones: 0, vistas: 0, perfiles: 0, reportes: 0, cursor: null };
  let cursor: string | null = null;
  for (let i = 0; i < 50; i++) {
    const v = await anonimizar(500, cursor);
    total.postulaciones += v.postulaciones;
    total.vistas += v.vistas;
    total.perfiles += v.perfiles;
    total.reportes += v.reportes;
    cursor = v.cursor;
    if (v.postulaciones + v.vistas + v.perfiles + v.reportes === 0 && !cursor) break;
  }
  return total;
}

const avisoTerminoHace = (aviso: string, dias: number) =>
  db.query(
    `update empleo.aviso_publicado set publicado_en = now() - make_interval(days => $2 + 30),
       vence_en = now() - make_interval(days => $2) where id = $1`,
    [aviso, dias],
  );

/** El negocio cierra el aviso por ese motivo, desde como lo vio, y confirma. */
const cerrar = (c: Caso, motivo: "termino" | "corregir", desde: string) =>
  enNegocio(db, c.g, () =>
    db.query("select empleo.cerrar_aviso($1, $2, $3, $4)", [
      crypto.randomUUID(),
      c.aviso,
      motivo,
      desde,
    ]),
  );

/** Cuándo se cerró la cara pública del aviso, o null si no está cerrada. */
const cerradoEn = async (aviso: string) =>
  (
    await db.query<{ f: string | null }>(
      "select cerrado_en::text as f from empleo.aviso_publicado where id = $1",
      [aviso],
    )
  ).rows[0]?.f ?? null;

/**
 * Deja el cierre de un aviso ya cerrado hace tantos días. La fecha la pone la
 * base y nadie la cambia: se apaga su disparador un momento, como dueño.
 */
async function seCerroHace(aviso: string, dias: number) {
  await db.exec("alter table empleo.aviso_publicado disable trigger cerrado_en_al_cambiar");
  await db.query(
    "update empleo.aviso_publicado set cerrado_en = now() - make_interval(days => $2) where id = $1",
    [aviso, dias],
  );
  await db.exec("alter table empleo.aviso_publicado enable always trigger cerrado_en_al_cambiar");
}

/** El equipo retira el aviso por ese reporte. */
const retirar = (caso: string) =>
  enEquipo(db, t, () =>
    db.query("select empleo.resolver_revision($1, false, 'no_es_un_trabajo')", [caso]),
  );

/** Los días que pasan antes de vaciar lo que se envió a un aviso terminado. */
const plazoDeVaciar = async () =>
  (
    await db.query<{ n: number }>(
      "select empleo.politica_de_hoy('XA', 'talento.dias_para_anonimizar_postulacion') as n",
    )
  ).rows[0]?.n as number;

/**
 * Mueve al pasado el nacimiento de la cuenta (y de sus sesiones). Los sellos
 * no dejan cambiarlo: se apagan dentro de la transacción de la prueba, que se
 * deshace entera.
 */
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

async function postulacion(id: string) {
  const r = await db.query<{
    copia: unknown;
    celular_enviado: string | null;
    cuenta_id: string | null;
    situacion: string;
  }>("select copia, celular_enviado, cuenta_id, situacion from empleo.postulacion where id = $1", [
    id,
  ]);
  return r.rows[0];
}

/** Una huella de los libros de Talento: no cambian nunca. */
async function libros(): Promise<string> {
  const r = await db.query<{ h: string }>(
    `select md5(coalesce((select string_agg(v::text, '|' order by v.id) from empleo.aviso_version v), '')
             || coalesce((select string_agg(u::text, '|' order by u.id) from empleo.publicacion_usada u), '')) as h`,
  );
  return r.rows[0]?.h as string;
}

// ---------------------------------------------------------------------------
// revisar_ruc
// ---------------------------------------------------------------------------
describe("RF-TAL-04: el trabajo revisar_ruc", () => {
  async function anotar(
    negocio: string,
    situacion: string,
    trabajo = crypto.randomUUID(),
    hora?: string,
  ) {
    return comoTrabajos(async () => {
      const ruc = (
        await db.query<{ identificador: string; consultado_en: string }>(
          "select * from empleo.trabajo_ruc_de($1)",
          [negocio],
        )
      ).rows[0];
      return (
        await db.query<{ r: string }>(
          "select empleo.trabajo_anotar_verificacion($1, $2, $3, $4, false, 'prueba', $5) as r",
          [trabajo, negocio, ruc?.identificador, situacion, hora ?? ruc?.consultado_en],
        )
      ).rows[0]?.r;
    });
  }

  it("RF-TAL-04: un RUC no habido que anota el trabajo pausa los avisos públicos en la misma transacción", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await enTransaccion(db, async () => {
      assert.strictEqual(await anotar(g.negocio, "no_habido"), "anotada");
      const r = await db.query<{ publico: string; vivo: string }>(
        `select p.situacion as publico, a.situacion as vivo from empleo.aviso_publicado p
           join empleo.aviso a on a.id = p.id where p.id = $1`,
        [aviso],
      );
      assert.deepStrictEqual(r.rows[0], { publico: "pausado", vivo: "pausado" });
      // Lo anotó el sistema, sin cuenta.
      const s = await db.query<{ actualizado_por: string | null }>(
        "select actualizado_por from empleo.aviso_publicado where id = $1",
        [aviso],
      );
      assert.isNull(s.rows[0]?.actualizado_por);
    });
  });

  it("RF-TAL-04: un RUC activo y habido no reanuda un aviso pausado", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await enTransaccion(db, async () => {
      await anotar(g.negocio, "de_baja");
      assert.strictEqual(await anotar(g.negocio, "activo_y_habido"), "anotada");
      const r = await db.query<{ s: string }>(
        "select situacion as s from empleo.aviso_publicado where id = $1",
        [aviso],
      );
      assert.strictEqual(r.rows[0]?.s, "pausado");
    });
  });

  it("RF-TAL-04: el mismo trabajo, reintentado, anota una sola vez", async () => {
    const g = await negocioNuevo(db);
    await avisoVisible(db, g, t);
    await enTransaccion(db, async () => {
      const trabajo = crypto.randomUUID();
      assert.strictEqual(await anotar(g.negocio, "no_habido", trabajo), "anotada");
      assert.strictEqual(await anotar(g.negocio, "no_habido", trabajo), "repetida");
      const r = await db.query<{ n: number }>(
        "select count(*)::int as n from control.verificacion_negocio where trabajo_id = $1",
        [trabajo],
      );
      assert.strictEqual(r.rows[0]?.n, 1);
    });
  });

  it("RF-TAL-04: una respuesta vieja que llega tarde queda anotada pero no pausa", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await enTransaccion(db, async () => {
      const vieja = new Date(Date.now() - 3_600_000).toISOString();
      assert.strictEqual(
        await anotar(g.negocio, "no_habido", crypto.randomUUID(), vieja),
        "anotada",
      );
      const r = await db.query<{ s: string }>(
        "select situacion as s from empleo.aviso_publicado where id = $1",
        [aviso],
      );
      assert.strictEqual(r.rows[0]?.s, "visible");
    });
  });

  it("RF-TAL-04: un RUC que ya no es el del negocio no se anota", async () => {
    const g = await negocioNuevo(db);
    await avisoVisible(db, g, t);
    await enTransaccion(db, async () => {
      const r = await comoTrabajos(
        async () =>
          (
            await db.query<{ r: string }>(
              "select empleo.trabajo_anotar_verificacion($1, $2, 'otro', 'no_habido', false, 'prueba', now()) as r",
              [crypto.randomUUID(), g.negocio],
            )
          ).rows[0]?.r,
      );
      assert.strictEqual(r, "otro_ruc");
    });
  });

  it("RF-TAL-04 y RF-TAL-23: solo planea negocios con avisos a la vista o con Me interesa, y su última consulta vieja", async () => {
    const viejo = await negocioNuevo(db);
    await avisoVisible(db, viejo, t);
    const reciente = await negocioNuevo(db);
    await avisoVisible(db, reciente, t);
    const sinAvisos = await negocioNuevo(db);
    const cerrado = await avisoVisible(db, sinAvisos, t);
    await enNegocio(db, sinAvisos, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), cerrado],
      ),
    );
    // Con el aviso cerrado, quien sigue en Me interesa puede recibir una entrevista: su RUC se sigue mirando (R8, decisión 6).
    const conProceso = await postulacionCon(db, t);
    const soloEnviada = await postulacionCon(db, t, null);
    for (const c of [conProceso, soloEnviada])
      await enNegocio(db, c.g, () =>
        db.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [
          crypto.randomUUID(),
          c.aviso,
        ]),
      );
    await enTransaccion(db, async () => {
      await db.exec("alter table control.verificacion_negocio disable trigger inmutable");
      await db.query(
        "update control.verificacion_negocio set consultado_en = now() - interval '25 hours' where negocio_id = any($1::uuid[])",
        [[viejo.negocio, sinAvisos.negocio, conProceso.g.negocio, soloEnviada.g.negocio]],
      );
      await db.exec("alter table control.verificacion_negocio enable always trigger inmutable");
      const planeados = await comoTrabajos(async () =>
        (
          await db.query<{ n: string }>("select n from empleo.trabajo_negocios_por_revisar(1000) n")
        ).rows.map((f) => f.n),
      );
      assert.include(planeados, viejo.negocio);
      assert.include(planeados, conProceso.g.negocio);
      assert.notInclude(planeados, soloEnviada.g.negocio);
      assert.notInclude(planeados, reciente.negocio);
      assert.notInclude(planeados, sinAvisos.negocio);
    });
  });

  it("RF-TAL-04: un negocio que no se pudo consultar no tapa a los demás en la vuelta siguiente", async () => {
    const uno = await negocioNuevo(db);
    await avisoVisible(db, uno, t);
    const otro = await negocioNuevo(db);
    await avisoVisible(db, otro, t);
    await enTransaccion(db, async () => {
      await db.exec("alter table control.verificacion_negocio disable trigger inmutable");
      // Todo lo demás, reciente: solo estos dos esperan, y uno espera más.
      await db.query("update control.verificacion_negocio set consultado_en = now()");
      await db.query(
        "update control.verificacion_negocio set consultado_en = now() - interval '30 hours' where negocio_id = $1",
        [uno.negocio],
      );
      await db.query(
        "update control.verificacion_negocio set consultado_en = now() - interval '26 hours' where negocio_id = $1",
        [otro.negocio],
      );
      await db.exec("alter table control.verificacion_negocio enable always trigger inmutable");
      const planear = () =>
        comoTrabajos(async () =>
          (
            await db.query<{ n: string }>("select n from empleo.trabajo_negocios_por_revisar(1) n")
          ).rows.map((f) => f.n),
        );
      // La primera vuelta toma el de la consulta más vieja; su consulta no
      // responde y no anota nada. La siguiente toma al otro.
      assert.deepStrictEqual(await planear(), [uno.negocio]);
      assert.deepStrictEqual(await planear(), [otro.negocio]);
    });
  });
});

// ---------------------------------------------------------------------------
// anonimizar_vencidos
// ---------------------------------------------------------------------------
describe("RF-TAL-20: lo que vence se anonimiza", () => {
  it("RF-TAL-20: una postulación pasado su plazo queda vacía, sin copia, celular, cuenta, mensajes ni entrevistas", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.escribir_mi_mensaje($1, $2, 'Gracias')", [crypto.randomUUID(), c.id]),
    );
    const reciente = await postulacionCon(db, t);
    await enTransaccion(db, async () => {
      const antes = await libros();
      await avisoTerminoHace(c.aviso, 731);
      const olvidos = await db.query<{ n: number }>(
        "select count(*)::int as n from control.olvido",
      );
      const v = await anonimizarTodo();
      assert.isAtLeast(v.postulaciones, 1);
      assert.deepStrictEqual(await postulacion(c.id), {
        copia: null,
        celular_enviado: null,
        cuenta_id: null,
        situacion: "olvidada",
      });
      const m = await db.query<{ texto: string | null; cuenta_id: string | null }>(
        "select texto, cuenta_id from empleo.mensaje where postulacion_id = $1",
        [c.id],
      );
      assert.deepStrictEqual(m.rows, [{ texto: null, cuenta_id: null }]);
      const x = await db.query<{ situacion: string; cuenta_id: string | null }>(
        "select situacion, cuenta_id from empleo.entrevista where id = $1",
        [e],
      );
      assert.deepStrictEqual(x.rows[0], { situacion: "olvidada", cuenta_id: null });
      const ev = await db.query<{ n: number }>(
        "select count(*)::int as n from empleo.postulacion_evento where postulacion_id = $1 and cuenta_id is not null",
        [c.id],
      );
      assert.strictEqual(ev.rows[0]?.n, 0);
      // Lo reciente sigue igual, y el perfil de la persona también.
      assert.strictEqual((await postulacion(reciente.id))?.situacion, "me_interesa");
      const perfil = await db.query<{ n: number }>(
        "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1",
        [c.cuenta],
      );
      assert.strictEqual(perfil.rows[0]?.n, 1);
      // No anota control.olvido, y los libros no cambian.
      const despues = await db.query<{ n: number }>(
        "select count(*)::int as n from control.olvido",
      );
      assert.strictEqual(despues.rows[0]?.n, olvidos.rows[0]?.n);
      assert.strictEqual(await libros(), antes);
    });
  });

  it("RF-TAL-20: una postulación vaciada queda eliminada y el aviso deja de contarla", async () => {
    const c = await postulacionCon(db, t);
    await enTransaccion(db, async () => {
      // Lo que cuenta en los reportes es lo activo (02, «Nada se borra»).
      const delAviso = async () =>
        (
          await db.query<{ n: number }>(
            "select count(*)::int as n from empleo.postulacion where aviso_publicado_id = $1 and estado = 'activo'",
            [c.aviso],
          )
        ).rows[0]?.n;
      assert.strictEqual(await delAviso(), 1);
      await avisoTerminoHace(c.aviso, 731);
      await anonimizarTodo();
      const p = await db.query<{ situacion: string; estado: string }>(
        "select situacion, estado from empleo.postulacion where id = $1",
        [c.id],
      );
      assert.deepStrictEqual(p.rows[0], { situacion: "olvidada", estado: "eliminado" });
      assert.strictEqual(await delAviso(), 0);
    });
  });

  it("RF-TAL-20: un aviso que se cerró antes de vencer cuenta el plazo desde que se cerró", async () => {
    const c = await postulacionCon(db, t);
    await enNegocio(db, c.g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), c.aviso],
      ),
    );
    await enTransaccion(db, async () => {
      // Sigue con vence_en en el futuro; lo que cuenta es cuándo se cerró.
      await db.query(
        "update empleo.aviso_publicado set publicado_en = now() - interval '800 days' where id = $1",
        [c.aviso],
      );
      await anonimizarTodo();
      assert.strictEqual((await postulacion(c.id))?.situacion, "me_interesa");
      await seCerroHace(c.aviso, 731);
      await anonimizarTodo();
      assert.strictEqual((await postulacion(c.id))?.situacion, "olvidada");
    });
  });

  it("RF-TAL-20: cerrado hace 10 días y cerrado otra vez hoy conserva su fecha y se vacía el día que ya tenía", async () => {
    const c = await postulacionCon(db, t);
    // Cerrado para corregir hace 10 días, con el plazo que da la política…
    await cerrar(c, "corregir", "publicado");
    await seCerroHace(c.aviso, 10);
    const antes = await cerradoEn(c.aviso);
    // … y hoy el negocio decide que ya terminó: eso cambia la fila, no su fecha.
    await cerrar(c, "termino", "cerrado");
    assert.strictEqual(await cerradoEn(c.aviso), antes, "cerrarlo otra vez corrió la fecha");
    // Y terminarlo una vez más, tampoco.
    await cerrar(c, "termino", "cerrado");
    assert.strictEqual(await cerradoEn(c.aviso), antes);
    await enTransaccion(db, async () => {
      // El plazo de vaciar, en su último día: falta un día, y después ya pasó.
      const plazo = await plazoDeVaciar();
      await seCerroHace(c.aviso, plazo - 1);
      await anonimizarTodo();
      assert.strictEqual((await postulacion(c.id))?.situacion, "me_interesa");
      await seCerroHace(c.aviso, plazo + 1);
      await anonimizarTodo();
      assert.strictEqual((await postulacion(c.id))?.situacion, "olvidada");
    });
  });

  it("RF-TAL-20 y RF-TAL-17: cerrado hace 10 días y retirado hoy conserva su fecha y se vacía el día que ya tenía", async () => {
    const plazo = await plazoDeVaciar();
    for (const motivo of ["termino", "corregir"] as const) {
      const c = await postulacionCon(db, t);
      const caso = await reportado(db, c.aviso);
      await cerrar(c, motivo, "publicado");
      await seCerroHace(c.aviso, 10);
      const antes = await cerradoEn(c.aviso);
      await retirar(caso);
      assert.strictEqual(await cerradoEn(c.aviso), antes, `${motivo}: retirarlo corrió la fecha`);
      await enTransaccion(db, async () => {
        await seCerroHace(c.aviso, plazo - 1);
        await anonimizarTodo();
        assert.strictEqual((await postulacion(c.id))?.situacion, "me_interesa");
        await seCerroHace(c.aviso, plazo + 1);
        await anonimizarTodo();
        assert.strictEqual((await postulacion(c.id))?.situacion, "olvidada");
      });
    }
  });

  it("RF-TAL-20 y RF-TAL-17: vencido y retirado después, se vacía contando desde que venció", async () => {
    const plazo = await plazoDeVaciar();
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    await avisoTerminoHace(c.aviso, 10);
    await retirar(caso);
    assert.isNotNull(await cerradoEn(c.aviso), "control: retirarlo lo cerró hoy");
    await enTransaccion(db, async () => {
      await avisoTerminoHace(c.aviso, plazo - 1);
      await anonimizarTodo();
      assert.strictEqual((await postulacion(c.id))?.situacion, "me_interesa");
      await avisoTerminoHace(c.aviso, plazo + 1);
      await anonimizarTodo();
      assert.strictEqual((await postulacion(c.id))?.situacion, "olvidada");
    });
  });

  it("RF-TAL-20: la fecha de cierre la pone la base, no cambia mientras siga cerrado y se vacía al volver a publicar", async () => {
    const c = await postulacionCon(db, t);
    assert.isNull(await cerradoEn(c.aviso), "un aviso a la vista no tiene fecha de cierre");
    await cerrar(c, "termino", "publicado");
    const fecha = await cerradoEn(c.aviso);
    assert.isNotNull(fecha, "cerrar no puso la fecha");
    // Nadie la escribe a mano: la base conserva la suya.
    await db.query(
      "update empleo.aviso_publicado set cerrado_en = now() - interval '900 days' where id = $1",
      [c.aviso],
    );
    assert.strictEqual(await cerradoEn(c.aviso), fecha);
    await db.query("update empleo.aviso_publicado set cerrado_en = null where id = $1", [c.aviso]);
    assert.strictEqual(await cerradoEn(c.aviso), fecha);
    await enNegocio(db, c.g, () =>
      db.query("select empleo.publicar_aviso($1, $2, 'cerrado')", [crypto.randomUUID(), c.aviso]),
    );
    assert.isNull(await cerradoEn(c.aviso), "vuelto a publicar conserva una fecha de cierre");
  });

  it("RF-TAL-20: la tabla rechaza una cara pública cerrada sin su fecha, y una abierta con ella", async () => {
    const c = await postulacionCon(db, t);
    await enTransaccion(db, async () => {
      // Como una carga que copia filas con los disparadores apagados.
      await db.exec("alter table empleo.aviso_publicado disable trigger user");
      for (const cambio of ["situacion = 'cerrado'", "cerrado_en = now()"])
        assert.strictEqual(
          await codigoDeError(db, `update empleo.aviso_publicado set ${cambio} where id = $1`, [
            c.aviso,
          ]),
          "23514",
          cambio,
        );
    });
  });

  it("RF-TAL-20: la migración le da a cada aviso ya cerrado la fecha de su último cambio, y a los demás ninguna", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const vieja = await baseVacia();
    try {
      await crearMigrador(vieja);
      const aplicar = (cuales: typeof todas) =>
        aplicarMigraciones((sql) => vieja.exec(sql), cuales, MIGRADOR);
      await aplicar(todas.filter((m) => m.nombre < CON_FECHA_DE_CIERRE));
      await sembrarTalento(vieja);
      const te = await equipo(vieja);
      const g = await negocioNuevo(vieja);
      const abierto = await avisoVisible(vieja, g, te);
      const cerrado = await avisoVisible(vieja, g, te);
      await enNegocio(vieja, g, () =>
        vieja.query("select empleo.cerrar_aviso($1, $2, 'termino', 'publicado')", [
          crypto.randomUUID(),
          cerrado,
        ]),
      );
      const antes = await vieja.query<{ f: string }>(
        "select actualizado_en::text as f from empleo.aviso_publicado where id = $1",
        [cerrado],
      );
      await aplicar(todas.filter((m) => m.nombre >= CON_FECHA_DE_CIERRE));
      const despues = await vieja.query<{ id: string; f: string | null }>(
        "select id, cerrado_en::text as f from empleo.aviso_publicado where id = any($1::uuid[])",
        [[abierto, cerrado]],
      );
      const de = (id: string) => despues.rows.find((r) => r.id === id)?.f;
      assert.isDefined(antes.rows[0]?.f);
      assert.strictEqual(de(cerrado), antes.rows[0]?.f);
      assert.isNull(de(abierto));
    } finally {
      await vieja.close();
    }
  }, 180_000);

  it("RF-TAL-20: un plazo nuevo con fecha rige desde su día y en su país", async () => {
    const c = await postulacionCon(db, t);
    await enTransaccion(db, async () => {
      await avisoTerminoHace(c.aviso, 10);
      const poner = (pais: string, desde: string, dias: number) =>
        db.query(
          `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
             values (gen_random_uuid(), $1, 'talento.dias_para_anonimizar_postulacion', $2::date, $3, 'prueba')`,
          [pais, desde, dias],
        );
      const hoy = new Date().toISOString().slice(0, 10);
      const manana = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
      // Otro país, y uno que rige desde mañana: no la tocan.
      await poner("XB", hoy, 5);
      await poner("XA", manana, 5);
      await anonimizarTodo();
      assert.strictEqual((await postulacion(c.id))?.situacion, "me_interesa");
      // El de su país, desde hoy: la vacía.
      await poner("XA", hoy, 5);
      await anonimizarTodo();
      assert.strictEqual((await postulacion(c.id))?.situacion, "olvidada");
    });
  });

  it("RF-TAL-20: una vista vieja pierde su postulación, pero la lectura sigue contada", async () => {
    const c = await postulacionCon(db, t);
    await enTransaccion(db, async () => {
      const cuenta = (q: string) =>
        db
          .query<{ n: number }>(`select count(*)::int as n from control.postulacion_vista ${q}`, [
            c.g.negocio,
          ])
          .then((r) => r.rows[0]?.n);
      const lecturas = await cuenta("where negocio_id = $1 and usa_cupo");
      await db.exec("alter table control.postulacion_vista disable trigger inmutable");
      await db.query(
        "update control.postulacion_vista set leido_en = now() - interval '731 days' where postulacion_id = $1",
        [c.id],
      );
      await db.exec("alter table control.postulacion_vista enable always trigger inmutable");
      const v = await anonimizarTodo();
      assert.isAtLeast(v.vistas, 1);
      assert.strictEqual(await cuenta("where negocio_id = $1 and postulacion_id is not null"), 0);
      assert.strictEqual(await cuenta("where negocio_id = $1 and usa_cupo"), lecturas);
      // La postulación misma no vence por la vista.
      assert.strictEqual((await postulacion(c.id))?.situacion, "me_interesa");
    });
  });

  it("RF-TAL-20: un perfil sin uso se olvida entero; el de un integrante de un negocio o del equipo, no", async () => {
    const sola = await personaConPerfil(db);
    const g = await negocioNuevo(db);
    await enPersona(db, g.cuenta, () => guardarPerfil(db));
    const delEquipo = await equipo(db);
    await enPersona(db, delEquipo.cuenta, () => guardarPerfil(db));
    const activa = await personaConPerfil(db);
    await enTransaccion(db, async () => {
      for (const cuenta of [sola, g.cuenta, delEquipo.cuenta]) await cuentaNacioHace(cuenta, 731);
      await db.query(
        "update control.sesion set actualizado_en = now() - interval '731 days', creado_en = now() - interval '731 days' where cuenta_id = $1",
        [delEquipo.cuenta],
      );
      const olvidos = await db.query<{ n: number }>(
        "select count(*)::int as n from control.olvido",
      );
      const v = await anonimizarTodo();
      assert.strictEqual(v.perfiles, 1);
      const perfil = (cuenta: string) =>
        db
          .query<{ n: number }>(
            "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1",
            [cuenta],
          )
          .then((r) => r.rows[0]?.n);
      assert.strictEqual(await perfil(sola), 0);
      // El dueño de un negocio es integrante: su perfil sigue (RF-TAL-20).
      assert.strictEqual(await perfil(g.cuenta), 1);
      assert.strictEqual(await perfil(delEquipo.cuenta), 1);
      assert.strictEqual(await perfil(activa), 1);
      const estado = (cuenta: string) =>
        db
          .query<{ estado: string; nombre: string }>(
            "select estado, nombre from control.cuenta where id = $1",
            [cuenta],
          )
          .then((r) => r.rows[0]);
      // Sin membresías, su identidad se olvida; el dueño de un negocio, ni se toca.
      assert.strictEqual((await estado(sola))?.estado, "eliminado");
      assert.deepStrictEqual(await estado(g.cuenta), {
        estado: "activo",
        nombre: "Persona de Prueba",
      });
      const despues = await db.query<{ n: number }>(
        "select count(*)::int as n from control.olvido",
      );
      assert.strictEqual(despues.rows[0]?.n, olvidos.rows[0]?.n);
    });
  });

  it("RF-TAL-20: el perfil de quien entró hace poco no se toca, aunque su cuenta sea vieja", async () => {
    const p = await personaConPerfil(db);
    await enTransaccion(db, async () => {
      await cuentaNacioHace(p, 800);
      await db.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values (gen_random_uuid(), $1, md5(random()::text) || md5(random()::text), now() + interval '1 day')",
        [p],
      );
      await anonimizarTodo();
      const r = await db.query<{ n: number }>(
        "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1",
        [p],
      );
      assert.strictEqual(r.rows[0]?.n, 1);
    });
  });

  it("RF-TAL-20: la cuenta de quien reportó se vacía pasado el plazo desde que se resolvió el caso", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const quien = await cuentaDePrueba(db);
    await enPersona(db, quien, () =>
      db.query("select empleo.reportar_aviso($1, $2, 'no_es_un_trabajo')", [
        crypto.randomUUID(),
        aviso,
      ]),
    );
    const caso = (
      await db.query<{ id: string }>(
        "select revision_id as id from control.reporte_de_aviso where cuenta_id = $1",
        [quien],
      )
    ).rows[0]?.id as string;
    await enEquipo(db, t, () =>
      db.query("select empleo.resolver_revision($1, true, null)", [caso]),
    );
    await enTransaccion(db, async () => {
      const deQuien = () =>
        db
          .query<{ n: number }>(
            "select count(*)::int as n from control.reporte_de_aviso where cuenta_id = $1",
            [quien],
          )
          .then((r) => r.rows[0]?.n);
      await anonimizarTodo();
      assert.strictEqual(await deQuien(), 1);
      await db.query(
        "update control.revision_del_equipo set resuelto_en = now() - interval '181 days' where id = $1",
        [caso],
      );
      // Se reportó antes de resolverse: también hace más que el plazo.
      await seReportoHace(caso, 182);
      const v = await anonimizarTodo();
      assert.isAtLeast(v.reportes, 1);
      assert.strictEqual(await deQuien(), 0);
      // El reporte sigue en su caso.
      const r = await db.query<{ n: number }>(
        "select count(*)::int as n from control.reporte_de_aviso where revision_id = $1",
        [caso],
      );
      assert.strictEqual(r.rows[0]?.n, 1);
    });
  });

  it("RF-TAL-20 y RF-TAL-17: la cuenta de un reporte sumado a un retiro viejo se vacía a su propio plazo", async () => {
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    await retirar(caso);
    // Retirado hace más que el plazo de los reportes; hoy lo reporta quien postuló.
    await db.query(
      "update control.revision_del_equipo set resuelto_en = now() - interval '181 days' where id = $1",
      [caso],
    );
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.reportar_desde_postulacion($1, $2, 'pide_datos_sensibles')", [
        crypto.randomUUID(),
        c.id,
      ]),
    );
    const suyos = async () =>
      (
        await db.query<{ n: number }>(
          "select count(*)::int as n from control.reporte_de_aviso where cuenta_id = $1 and revision_id = $2",
          [c.cuenta, caso],
        )
      ).rows[0]?.n;
    assert.strictEqual(await suyos(), 1, "no se sumó al caso que lo retiró");
    await enTransaccion(db, async () => {
      await anonimizarTodo();
      assert.strictEqual(await suyos(), 1, "se vació el mismo día en que reportó");
    });
    await enTransaccion(db, async () => {
      await seReportoHace(caso, 181);
      await anonimizarTodo();
      assert.strictEqual(await suyos(), 0, "pasado su plazo, no se vació");
    });
  });

  it("RF-TAL-20: correr dos veces da lo mismo y los libros no cambian", async () => {
    const c = await postulacionCon(db, t);
    const otra = await personaConPerfil(db);
    await postularComo(db, otra, c.aviso);
    await enTransaccion(db, async () => {
      const antes = await libros();
      await avisoTerminoHace(c.aviso, 800);
      await anonimizarTodo();
      const foto = await db.query(
        "select id, situacion, cuenta_id, copia, actualizado_en from empleo.postulacion where aviso_publicado_id = $1 order by id",
        [c.aviso],
      );
      const v = await anonimizarTodo();
      assert.deepStrictEqual(v, {
        postulaciones: 0,
        vistas: 0,
        perfiles: 0,
        reportes: 0,
        cursor: null,
      });
      const otraVez = await db.query(
        "select id, situacion, cuenta_id, copia, actualizado_en from empleo.postulacion where aviso_publicado_id = $1 order by id",
        [c.aviso],
      );
      assert.deepStrictEqual(otraVez.rows, foto.rows);
      assert.strictEqual(await libros(), antes);
    });
  });

  it("RF-TAL-20: el lote corta cada fase y el cursor sigue con las cuentas sin uso", async () => {
    const a = await personaConPerfil(db);
    const b = await personaConPerfil(db);
    await enTransaccion(db, async () => {
      await cuentaNacioHace(a, 731);
      await cuentaNacioHace(b, 731);
      const primera = await anonimizar(1, null);
      assert.isAtMost(primera.perfiles, 1);
      assert.isNotNull(primera.cursor);
      await anonimizarTodo();
      const r = await db.query<{ n: number }>(
        "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = any($1::uuid[])",
        [[a, b]],
      );
      assert.strictEqual(r.rows[0]?.n, 0);
    });
  });

  it("RF-TAL-20: sin una política vigente, el trabajo no adivina el plazo (CV070)", async () => {
    await postulacionCon(db, t);
    await enTransaccion(db, async () => {
      await db.exec(
        "update empleo.politica set estado = 'inactivo' where clave = 'talento.dias_para_anonimizar_postulacion'",
      );
      await db.exec("set local role coddvisor_trabajos");
      assert.strictEqual(
        await codigoDeError(db, "select empleo.trabajo_anonimizar_vencidos(10, null)"),
        "CV070",
      );
    });
  });
});

describe("RF-TAL-20: el vaciado lee solo lo pendiente (R10, decisión 9)", () => {
  /** Cuándo se vació el aviso, o null si sigue pendiente. */
  const vaciadoEn = async (aviso: string) =>
    (
      await db.query<{ v: string | null }>(
        "select vaciado_en::text as v from empleo.aviso_publicado where id = $1",
        [aviso],
      )
    ).rows[0]?.v ?? null;

  /**
   * Cierra el aviso y deja su cierre hace tantos días. Cada
   * paso confirma: las puertas abren y confirman su propia transacción.
   */
  async function cerradoHace(c: Caso, dias: number) {
    await cerrar(c, "termino", "publicado");
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - make_interval(days => $2 + 30) where id = $1",
      [c.aviso, dias],
    );
    await seCerroHace(c.aviso, dias);
  }

  /** Vueltas hasta que no quede nada, confirmadas, como el proceso de los trabajos. */
  async function anonimizarYConfirmar(): Promise<void> {
    await db.exec("begin");
    try {
      await anonimizarTodo();
      await db.exec("commit");
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
  }

  it("RF-TAL-20: una vuelta no vuelve a leer un aviso ya vaciado", async () => {
    const c = await postulacionCon(db, t);
    await enTransaccion(db, async () => {
      await avisoTerminoHace(c.aviso, 731);
      assert.isNull(await vaciadoEn(c.aviso));
      await anonimizarTodo();
      assert.strictEqual((await postulacion(c.id))?.situacion, "olvidada");
      // Vaciado: queda marcado, y la vuelta siguiente no lo toca.
      const marcado = await vaciadoEn(c.aviso);
      assert.isNotNull(marcado);
      await anonimizarTodo();
      assert.strictEqual(await vaciadoEn(c.aviso), marcado);
      // Lo que la fase 1 busca ya no lo trae: los índices del vaciado no lo tienen.
      const pendientes = await db.query<{ n: number }>(
        `select count(*)::int as n from empleo.aviso_publicado a
          where a.vaciado_en is null and a.id = $1`,
        [c.aviso],
      );
      assert.strictEqual(pendientes.rows[0]?.n, 0);
    });
  });

  it("RF-TAL-20: un aviso vaciado que se vuelve a publicar se vacía otra vez cuando termina", async () => {
    const c = await postulacionCon(db, t);
    await cerradoHace(c, 731);
    await anonimizarYConfirmar();
    assert.strictEqual((await postulacion(c.id))?.situacion, "olvidada");
    assert.isNotNull(await vaciadoEn(c.aviso));

    // Se vuelve a publicar: queda pendiente otra vez.
    const s = await enNegocio(
      db,
      c.g,
      async () =>
        (
          await db.query<{ s: string }>("select empleo.publicar_aviso($1, $2, 'cerrado') as s", [
            crypto.randomUUID(),
            c.aviso,
          ])
        ).rows[0]?.s,
    );
    assert.strictEqual(s, "publicado");
    assert.isNull(await vaciadoEn(c.aviso));

    // Alguien postula, el aviso termina otra vez y pasa el plazo: se vacía.
    const otra = await postularComo(db, await personaConPerfil(db), c.aviso);
    await cerradoHace(c, 731);
    await anonimizarYConfirmar();
    assert.strictEqual((await postulacion(otra))?.situacion, "olvidada");
    assert.isNotNull(await vaciadoEn(c.aviso));
  });
  it("RF-TAL-20: un aviso de un país con plazo más largo no impide marcar los demás", async () => {
    const g = await negocioNuevo(db);
    const uno = await avisoVisible(db, g, t);
    const dos = await avisoVisible(db, g, t);
    const [primero, segundo] = [uno, dos].sort() as [string, string];
    await enTransaccion(db, async () => {
      // Un segundo país con un plazo más largo que el de todo país.
      await db.query(
        `insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente)
         values (nucleo.uuid_nuevo(), 'XX', 'talento.dias_para_anonimizar_postulacion', '2026-01-01', 5000, 'prueba')`,
      );
      const menor = (
        await db.query<{ n: number }>(
          "select empleo.plazo_menor_de_hoy('talento.dias_para_anonimizar_postulacion') as n",
        )
      ).rows[0]?.n as number;
      // Los dos vencieron hace más que el plazo menor, sin postulaciones.
      await db.query(
        `update empleo.aviso_publicado set publicado_en = now() - make_interval(days => $2 + 30),
           vence_en = now() - make_interval(days => $2) where id = any($1)`,
        [[primero, segundo], menor + 10],
      );
      // El de id menor es del país de plazo largo: todavía no se puede vaciar.
      await db.query("update empleo.aviso_publicado set pais_codigo = 'XX' where id = $1", [
        primero,
      ]);
      // Vueltas con un lote de 1: lo que todavía no se puede marcar no lo llena.
      for (let i = 0; i < 5; i++) await anonimizar(1);
      assert.isNull(await vaciadoEn(primero), "el del plazo largo sigue pendiente");
      assert.isNotNull(await vaciadoEn(segundo), "el que ya se puede marcar quedó sin marcar");
    });
  });
});

describe("RF-TAL-20: las funciones de los trabajos son solo de su rol", () => {
  const llamadas = [
    "select empleo.trabajo_anonimizar_vencidos(10, null)",
    "select empleo.trabajo_negocios_por_revisar(10)",
    "select empleo.trabajo_ruc_de(gen_random_uuid())",
    "select empleo.trabajo_anotar_verificacion(gen_random_uuid(), gen_random_uuid(), '1', 'no_habido', false, 'x', now())",
  ];

  it("RF-TAL-20: la aplicación no puede ejecutarlas", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      for (const sql of llamadas) assert.strictEqual(await codigoDeError(db, sql), "42501", sql);
    });
  });

  it("RF-TAL-20: con otro rol que coddvisor_trabajos, o con un negocio o una persona abiertos, CV083", async () => {
    const g = await negocioNuevo(db);
    await enTransaccion(db, async () => {
      // El dueño de la base, sin cambiar de rol.
      for (const sql of llamadas) assert.strictEqual(await codigoDeError(db, sql), "CV083", sql);
      for (const [negocio, cuenta] of [
        [g.negocio, null],
        [null, g.cuenta],
      ]) {
        await db.query("select nucleo.firmar_contexto($1, $2)", [negocio, cuenta]);
        await db.exec("set local role coddvisor_trabajos");
        for (const sql of llamadas) assert.strictEqual(await codigoDeError(db, sql), "CV083", sql);
        await db.exec("reset role");
      }
    });
  });
});

describe("RF-TAL-20: anonimizar busca por índice (BD-11)", () => {
  const plan = async (sql: string, params: unknown[] = []) =>
    (await db.query<{ "QUERY PLAN": string }>(`explain ${sql}`, params)).rows
      .map((r) => r["QUERY PLAN"])
      .join("\n");

  it("RF-TAL-20: las vistas vencidas se buscan por leido_en con su índice", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local enable_seqscan = off");
      const p = await plan(`select x.id from control.postulacion_vista x
          join empleo.postulacion p on p.id = x.postulacion_id
          join empleo.aviso_publicado a on a.id = p.aviso_publicado_id
          where x.postulacion_id is not null
            and x.leido_en < now() - make_interval(days => empleo.plazo_menor_de_hoy('talento.dias_de_vistas'))
          order by x.leido_en limit 500`);
      assert.match(p, /postulacion_vista_leida/, p);
    });
  });

  it("RF-TAL-20: los avisos terminados que falta vaciar se buscan por su fin con índice, no recorriendo todos", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local enable_seqscan = off");
      const p = await plan(
        `select v.id from empleo.aviso_publicado v where v.vaciado_en is null and v.vence_en < $1
         union
         select c.id from empleo.aviso_publicado c
          where c.vaciado_en is null and c.situacion = 'cerrado' and c.cerrado_en < $1`,
        [new Date()],
      );
      // Los dos índices del vaciado tienen solo lo pendiente (R10, decisión 9),
      // y cada rama los busca por su fin, no los recorre enteros.
      assert.match(p, /aviso_publicado_por_vaciar/, p);
      assert.match(p, /aviso_publicado_cerrado/, p);
      assert.match(p, /Index Cond: \(vence_en < /, p);
      assert.match(p, /Index Cond: \(cerrado_en < /, p);
    });
  });

  it("RF-TAL-20: vaciar una postulación busca las operaciones del negocio por su resultado", async () => {
    await enTransaccion(db, async () => {
      await db.exec("set local enable_seqscan = off");
      const p = await plan(
        "select 1 from empleo.operacion o where o.tenant_id = $1 and o.resultado_id = $2",
        [crypto.randomUUID(), crypto.randomUUID()],
      );
      assert.match(p, /operacion_resultado/, p);
    });
  });

  it("RF-TAL-20: el plazo más corto de hoy mira todos los países con su propia política", async () => {
    await enTransaccion(db, async () => {
      await db.query(
        "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (nucleo.uuid_nuevo(), 'PE', 'talento.dias_de_vistas', '2026-01-01', 100, 'prueba')",
      );
      const r = await db.query<{ n: number }>(
        "select empleo.plazo_menor_de_hoy('talento.dias_de_vistas') as n",
      );
      assert.strictEqual(r.rows[0]?.n, 100);
    });
  });
});
