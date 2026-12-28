// RF-TAL-17: reportar un aviso (R5, decisiones D1 a D6 del plan del 7-dic-2026).
// Cualquiera, con cuenta o sin ella, reporta un aviso visible con un motivo de
// la lista cerrada; el reporte llega a la cola del equipo, que lo desestima o
// retira el aviso. Nunca se sabe quién reportó.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  type Equipo,
  enDias,
  enEquipo,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  LLAVE,
  negocioNuevo,
  personaConPerfil,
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

type Json = Record<string, unknown>;

/** Reporta sin cuenta, como la ficha pública sin sesión: el código de error o null. */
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

/** Reporta con la cuenta abierta por el portero. */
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

const cola = () =>
  enEquipo(
    db,
    t,
    async () =>
      (
        await db.query<{
          revision_id: string;
          motivo_de_entrada: string;
          gravedad: number;
          reportes: number;
          motivo_mas_grave: string | null;
        }>("select * from empleo.cola_del_equipo(100)")
      ).rows,
  );

const casoDeReporte = async (aviso: string, situacion = "pendiente") =>
  (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte' and situacion = $2",
      [aviso, situacion],
    )
  ).rows.map((r) => r.id);

const leerCaso = (id: string) =>
  enEquipo(
    db,
    t,
    async () =>
      (await db.query<{ c: Json }>("select empleo.leer_caso($1) as c", [id])).rows[0]?.c as Json,
  );

const resolver = (id: string, aprobar: boolean, motivo: string | null = null) =>
  enEquipo(db, t, () =>
    codigoDeError(db, "select empleo.resolver_revision($1, $2, $3)", [id, aprobar, motivo]),
  );

/** Una política de XA solo mientras corre fn: después queda eliminada. */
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

const avisoNuevo = async () => avisoVisible(db, await negocioNuevo(db), t);

describe("RF-TAL-17: reportar un aviso", () => {
  it("RF-TAL-17: un reporte sin cuenta aparece en la cola del equipo con su motivo", async () => {
    const aviso = await avisoNuevo();
    assert.isNull(await reportarSinCuenta(aviso, "posible_trata"));
    const [caso] = await casoDeReporte(aviso);
    assert.isDefined(caso, "el reporte no abrió un caso");
    const fila = (await cola()).find((c) => c.revision_id === caso);
    assert.isDefined(fila, "el caso no está en la cola");
    assert.strictEqual(fila?.motivo_de_entrada, "reporte");
    assert.strictEqual(fila?.motivo_mas_grave, "posible_trata");
    assert.strictEqual(fila?.reportes, 1);
  });

  it("RF-TAL-17: «posible trata» va primero en la cola, antes que un caso más antiguo", async () => {
    const leve = await avisoNuevo();
    await reportarSinCuenta(leve, "sueldo_o_datos_distintos");
    const grave = await avisoNuevo();
    await reportarSinCuenta(grave, "posible_trata");
    const ids = (await cola()).map((c) => c.revision_id);
    const [casoLeve] = await casoDeReporte(leve);
    const [casoGrave] = await casoDeReporte(grave);
    assert.isBelow(ids.indexOf(casoGrave as string), ids.indexOf(casoLeve as string));
    assert.strictEqual((await cola())[0]?.gravedad, 3);
  });

  it("RF-TAL-17: diez reportes del mismo aviso son un solo caso pendiente con diez reportes", async () => {
    const aviso = await avisoNuevo();
    for (let i = 0; i < 10; i++)
      assert.isNull(await reportarSinCuenta(aviso, i % 2 ? "discrimina" : "cobra_a_quien_postula"));
    const casos = await casoDeReporte(aviso);
    assert.lengthOf(casos, 1);
    const c = await leerCaso(casos[0] as string);
    const reportes = c.reportes as { motivos: { motivo: string; veces: number }[]; deMas: number };
    assert.deepEqual(reportes.motivos, [
      { motivo: "cobra_a_quien_postula", veces: 5 },
      { motivo: "discrimina", veces: 5 },
    ]);
    assert.strictEqual(reportes.deMas, 0);
  });

  it("RF-TAL-17: el mismo op_id con lo mismo responde lo mismo sin sumar; con otro motivo, CV051", async () => {
    const aviso = await avisoNuevo();
    const op = crypto.randomUUID();
    assert.isNull(await reportarSinCuenta(aviso, "discrimina", op));
    assert.isNull(await reportarSinCuenta(aviso, "discrimina", op));
    assert.strictEqual(await reportarSinCuenta(aviso, "posible_trata", op), "CV051");
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from control.reporte_de_aviso where aviso_publicado_id = $1",
      [aviso],
    );
    assert.strictEqual(n.rows[0]?.n, 1);
  });

  it("RF-TAL-17: un aviso cerrado, vencido o inexistente no se reporta desde la ficha (CV043)", async () => {
    const g = await negocioNuevo(db);
    const cerrado = await avisoVisible(db, g, t);
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), cerrado],
      ),
    );
    assert.strictEqual(await reportarSinCuenta(cerrado, "discrimina"), "CV043");
    const vencido = await avisoVisible(db, g, t);
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 day' where id = $1",
      [vencido],
    );
    assert.strictEqual(await reportarSinCuenta(vencido, "discrimina"), "CV043");
    assert.strictEqual(await reportarSinCuenta(crypto.randomUUID(), "discrimina"), "CV043");
  });

  it("RF-TAL-17: un motivo que no es de la lista se rechaza (22023)", async () => {
    const aviso = await avisoNuevo();
    assert.strictEqual(await reportarSinCuenta(aviso, "no_me_gusto"), "22023");
    assert.lengthOf(await casoDeReporte(aviso), 0);
  });

  it("RF-TAL-17: la cuenta que llega a su tope del día recibe CV082 con cuándo se libera", async () => {
    const cuenta = await personaConPerfil(db);
    await conPolitica("talento.reportes_por_cuenta_al_dia", 2, async () => {
      assert.isNull(await reportarCon(cuenta, await avisoNuevo(), "discrimina"));
      assert.isNull(await reportarCon(cuenta, await avisoNuevo(), "discrimina"));
      const aviso = await avisoNuevo();
      const detalle = await enPersona(db, cuenta, async () => {
        await db.exec("savepoint s");
        try {
          await db.query("select empleo.reportar_aviso($1, $2, 'discrimina')", [
            crypto.randomUUID(),
            aviso,
          ]);
          return null;
        } catch (e) {
          await db.exec("rollback to savepoint s");
          return e as { code?: string; detail?: string };
        }
      });
      assert.strictEqual(detalle?.code, "CV082");
      // Se libera a la próxima medianoche del local del aviso (UTC en este negocio).
      const libre = Date.parse(detalle?.detail ?? "");
      const medianoche = new Date();
      medianoche.setUTCHours(24, 0, 0, 0);
      assert.strictEqual(libre, medianoche.getTime(), "no dice cuándo se libera");
      assert.lengthOf(await casoDeReporte(aviso), 0);
    });
  });

  it("RF-TAL-17: pasado el tope del aviso en el día, el reporte solo se cuenta, sin fila", async () => {
    const aviso = await avisoNuevo();
    await conPolitica("talento.reportes_por_aviso_al_dia", 3, async () => {
      for (let i = 0; i < 5; i++) assert.isNull(await reportarSinCuenta(aviso, "discrimina"));
    });
    const filas = await db.query<{ n: number }>(
      "select count(*)::int as n from control.reporte_de_aviso where aviso_publicado_id = $1",
      [aviso],
    );
    assert.strictEqual(filas.rows[0]?.n, 3);
    const [caso] = await casoDeReporte(aviso);
    const c = await leerCaso(caso as string);
    assert.strictEqual((c.reportes as { deMas: number }).deMas, 2);
  });

  it("RF-TAL-17: un caso de cancelaciones pendiente y un reporte del mismo aviso conviven", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await db.query(
      "insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada) values (gen_random_uuid(), $1, $2, 'cancelaciones')",
      [g.negocio, aviso],
    );
    assert.isNull(await reportarSinCuenta(aviso, "discrimina"));
    const r = await db.query<{ motivo_de_entrada: string }>(
      "select motivo_de_entrada from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente' order by 1",
      [aviso],
    );
    assert.deepEqual(
      r.rows.map((x) => x.motivo_de_entrada),
      ["cancelaciones", "reporte"],
    );
  });

  it("RF-TAL-17: desestimar deja el aviso a la vista y lo que llega después se suma al caso", async () => {
    const aviso = await avisoNuevo();
    await reportarSinCuenta(aviso, "no_es_un_trabajo");
    const [caso] = await casoDeReporte(aviso);
    assert.isNull(await resolver(caso as string, true));
    const p = await db.query<{ situacion: string }>(
      "select situacion from empleo.aviso_publicado where id = $1",
      [aviso],
    );
    assert.strictEqual(p.rows[0]?.situacion, "visible");
    assert.isNull(await reportarSinCuenta(aviso, "no_es_un_trabajo"));
    assert.lengthOf(await casoDeReporte(aviso), 0, "abrió otro caso antes de los días");
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from control.reporte_de_aviso where revision_id = $1",
      [caso],
    );
    assert.strictEqual(n.rows[0]?.n, 2);
    // Pasados los días de talento.dias_tras_desestimar, un reporte abre un caso nuevo.
    await db.query(
      "update control.revision_del_equipo set resuelto_en = now() - interval '8 days' where id = $1",
      [caso],
    );
    assert.isNull(await reportarSinCuenta(aviso, "no_es_un_trabajo"));
    assert.lengthOf(await casoDeReporte(aviso), 1);
  });

  it("RF-TAL-17: retirar quita el aviso de lo público con su motivo y cancela sus entrevistas vigentes", async () => {
    const c = await postulacionCon(db, t);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id, enDias(2)));
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    await reportarSinCuenta(c.aviso, "cobra_a_quien_postula");
    const [caso] = await casoDeReporte(c.aviso);
    // Retirar pide un motivo del equipo.
    assert.strictEqual(await resolver(caso as string, false, null), "22023");
    assert.isNull(await resolver(caso as string, false, "cobra_a_quien_postula"));
    const p = await db.query<{ situacion: string }>(
      "select situacion from empleo.aviso_publicado where id = $1",
      [c.aviso],
    );
    assert.strictEqual(p.rows[0]?.situacion, "cerrado");
    const a = await db.query<{ situacion: string; motivo_del_equipo: string }>(
      "select situacion, motivo_del_equipo from empleo.aviso where id = $1",
      [c.aviso],
    );
    assert.deepEqual(a.rows[0], {
      situacion: "rechazado",
      motivo_del_equipo: "cobra_a_quien_postula",
    });
    const x = await entrevista(db, e);
    assert.strictEqual(x.situacion, "cancelada");
    assert.strictEqual(x.lado_que_cancelo, "coddvisor");
    const ev = await db.query<{ quien: string }>(
      "select quien from empleo.postulacion_evento where entrevista_id = $1 and hacia = 'entrevista_cancelada'",
      [e],
    );
    assert.deepEqual(
      ev.rows.map((r) => r.quien),
      ["coddvisor"],
    );
    // El celular deja de entregarse en el acto, y no cuenta como cancelación del negocio.
    const celular = await enNegocio(db, c.g, () =>
      codigoDeError(db, "select empleo.contacto_de_postulacion($1, $2)", [
        crypto.randomUUID(),
        c.id,
      ]),
    );
    // Desde R28 lo dice el retiro: la postulación entera queda cerrada (antes, CV079).
    assert.strictEqual(celular, "CV174");
    const cancelaciones = await db.query<{ n: number }>(
      "select count(*)::int as n from control.cancelacion_del_negocio where entrevista_id = $1",
      [e],
    );
    assert.strictEqual(cancelaciones.rows[0]?.n, 0);
  });

  // Hasta R34 decía «solo se desestima (CV054 al retirar)». Lo que fijaba era la
  // laguna: un negocio reportado cerraba su aviso antes de que el equipo
  // decidiera y conservaba la copia de quienes lo reportaron. CV054 queda para
  // el caso que ya se resolvió.
  it("RF-TAL-17: un aviso que ya no está a la vista se retira igual", async () => {
    const c = await postulacionCon(db, t);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), c.id]),
    );
    await enNegocio(db, c.g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), c.aviso],
      ),
    );
    assert.isNull(await reportarDesdePostulacion(c.cuenta, c.id, "pide_datos_sensibles"));
    const [caso] = await casoDeReporte(c.aviso);
    assert.isNull(await resolver(caso as string, false, "no_es_un_trabajo"));
    assert.strictEqual(await resolver(caso as string, true), "CV054");
    assert.deepEqual(await casoDeReporte(c.aviso, "retirada_por_el_equipo"), [caso]);
  });

  it("RF-TAL-17: leer el caso nunca dice quién reportó", async () => {
    const aviso = await avisoNuevo();
    const cuenta = await personaConPerfil(db);
    assert.isNull(await reportarCon(cuenta, aviso, "discrimina"));
    const [caso] = await casoDeReporte(aviso);
    const c = await leerCaso(caso as string);
    const texto = JSON.stringify(c);
    assert.notInclude(texto, cuenta);
    assert.notInclude(texto, "origen");
    assert.notInclude(texto, "cuenta");
    const r = await db.query<{ creado_por: string | null; actualizado_por: string | null }>(
      "select creado_por, actualizado_por from control.revision_del_equipo where id = $1",
      [caso],
    );
    assert.deepEqual(r.rows[0], { creado_por: null, actualizado_por: null });
  });

  it("RF-TAL-17: quien bloqueó reporta el aviso de su postulación aunque esté cerrado; otra cuenta, CV043", async () => {
    const c = await postulacionCon(db, t);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.bloquear_negocio($1, $2)", [crypto.randomUUID(), c.id]),
    );
    await enNegocio(db, c.g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), c.aviso],
      ),
    );
    assert.isNull(await reportarDesdePostulacion(c.cuenta, c.id, "posible_trata"));
    const otra = await personaConPerfil(db);
    assert.strictEqual(await reportarDesdePostulacion(otra, c.id, "posible_trata"), "CV043");
    const r = await db.query<{ origen: string; cuenta_id: string }>(
      "select origen, cuenta_id from control.reporte_de_aviso where aviso_publicado_id = $1",
      [c.aviso],
    );
    assert.deepEqual(r.rows, [{ origen: "postulacion", cuenta_id: c.cuenta }]);
  });

  it("RF-TAL-17: sin sesión no se reporta desde una postulación (CV058)", async () => {
    const c = await postulacionCon(db, t, null);
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    const codigo = await codigoDeError(
      db,
      "select empleo.reportar_desde_postulacion($1, $2, 'discrimina')",
      [crypto.randomUUID(), c.id],
    );
    await db.exec("rollback");
    assert.strictEqual(codigo, "CV058");
  });

  it("RF-TAL-17: olvidar a la persona vacía la cuenta de sus reportes, que siguen en su caso", async () => {
    const aviso = await avisoNuevo();
    const cuenta = await personaConPerfil(db);
    await reportarCon(cuenta, aviso, "discrimina");
    await enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
    const r = await db.query<{ cuenta_id: string | null }>(
      "select cuenta_id from control.reporte_de_aviso where aviso_publicado_id = $1",
      [aviso],
    );
    assert.deepEqual(r.rows, [{ cuenta_id: null }]);
  });

  it("RF-TAL-17: un reporte solo se anexa: cambiar su motivo se rechaza (CV002)", async () => {
    const aviso = await avisoNuevo();
    await reportarSinCuenta(aviso, "discrimina");
    const codigo = await enTransaccion(db, () =>
      codigoDeError(
        db,
        "update control.reporte_de_aviso set motivo_codigo = 'posible_trata' where aviso_publicado_id = $1",
        [aviso],
      ),
    );
    assert.strictEqual(codigo, "CV002");
  });

  it("RF-TAL-17: la aplicación no lee los reportes", async () => {
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    const codigo = await codigoDeError(db, "select * from control.reporte_de_aviso");
    await db.exec("rollback");
    assert.strictEqual(codigo, "42501");
  });

  it("RF-TAL-17: postular sigue igual después de reportar (el reporte no pausa el aviso)", async () => {
    const aviso = await avisoNuevo();
    await reportarSinCuenta(aviso, "posible_trata");
    const cuenta = await personaConPerfil(db);
    const id = await postularComo(db, cuenta, aviso);
    assert.isString(id);
  });

  it("RF-TAL-17: pasado el tope, el motivo se sigue contando y sube la gravedad del caso", async () => {
    const aviso = await avisoNuevo();
    await conPolitica("talento.reportes_por_aviso_al_dia", 3, async () => {
      for (let i = 0; i < 3; i++)
        assert.isNull(await reportarSinCuenta(aviso, "sueldo_o_datos_distintos"));
      for (let i = 0; i < 5; i++) assert.isNull(await reportarSinCuenta(aviso, "posible_trata"));
    });
    const [caso] = await casoDeReporte(aviso);
    const fila = (await cola()).find((f) => f.revision_id === caso);
    assert.strictEqual(fila?.motivo_mas_grave, "posible_trata");
    assert.strictEqual(fila?.reportes, 8);
    const c = await leerCaso(caso as string);
    assert.deepEqual((c.reportes as { motivos: unknown }).motivos, [
      { motivo: "posible_trata", veces: 5 },
      { motivo: "sueldo_o_datos_distintos", veces: 3 },
    ]);
    assert.strictEqual((c.reportes as { deMas: number }).deMas, 5);
  });

  it("RF-TAL-17: la cola corta en su límite con el caso más grave primero", async () => {
    await reportarSinCuenta(await avisoNuevo(), "no_es_un_trabajo");
    const grave = await avisoNuevo();
    await reportarSinCuenta(grave, "posible_trata");
    const [caso] = await casoDeReporte(grave);
    const primero = await enEquipo(
      db,
      t,
      async () =>
        (
          await db.query<{ revision_id: string; gravedad: number }>(
            "select revision_id, gravedad from empleo.cola_del_equipo(1)",
          )
        ).rows,
    );
    assert.lengthOf(primero, 1);
    assert.strictEqual(primero[0]?.gravedad, 3);
    const g = await db.query<{ gravedad: number }>(
      "select gravedad from control.revision_del_equipo where id = $1",
      [caso],
    );
    assert.strictEqual(g.rows[0]?.gravedad, 3);
  });

  it("RF-TAL-17: un motivo más grave que los del caso desestimado abre un caso nuevo", async () => {
    const aviso = await avisoNuevo();
    await reportarSinCuenta(aviso, "sueldo_o_datos_distintos");
    const [caso] = await casoDeReporte(aviso);
    assert.isNull(await resolver(caso as string, true));
    // Igual de leve: se suma al desestimado.
    assert.isNull(await reportarSinCuenta(aviso, "no_es_un_trabajo"));
    assert.lengthOf(await casoDeReporte(aviso), 0);
    // Más grave: vuelve a la cola, en un caso nuevo.
    assert.isNull(await reportarSinCuenta(aviso, "posible_trata"));
    const [nuevo] = await casoDeReporte(aviso);
    assert.isString(nuevo);
    assert.notStrictEqual(nuevo, caso);
  });

  it("RF-TAL-17: el primer reporte de un caso nuevo se guarda aunque el aviso ya llegó al tope del día", async () => {
    const aviso = await avisoNuevo();
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      assert.isNull(await reportarSinCuenta(aviso, "discrimina"));
      const [caso] = await casoDeReporte(aviso);
      assert.isNull(await resolver(caso as string, true));
      await db.query(
        "update control.revision_del_equipo set resuelto_en = now() - interval '8 days' where id = $1",
        [caso],
      );
      assert.isNull(await reportarSinCuenta(aviso, "discrimina"));
    });
    const [nuevo] = await casoDeReporte(aviso);
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from control.reporte_de_aviso where revision_id = $1",
      [nuevo],
    );
    assert.strictEqual(n.rows[0]?.n, 1);
  });

  it("RF-TAL-17: un aviso retirado que el negocio vuelve a publicar espera al equipo; cerrarlo retira ese caso", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    await reportarSinCuenta(aviso, "posible_trata");
    const [caso] = await casoDeReporte(aviso);
    assert.isNull(await resolver(caso as string, false, "no_es_un_trabajo"));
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
    assert.strictEqual(await publicar(), "en_revision");
    const visible = async () =>
      (
        await db.query<{ situacion: string }>(
          "select situacion from empleo.aviso_publicado where id = $1",
          [aviso],
        )
      ).rows[0]?.situacion;
    assert.notStrictEqual(await visible(), "visible");
    const vuelta = await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'aviso_retirado' and situacion = 'pendiente'",
      [aviso],
    );
    assert.lengthOf(vuelta.rows, 1);
    // Cerrarlo mientras espera retira ese caso.
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), aviso],
      ),
    );
    const r = await db.query<{ situacion: string }>(
      "select situacion from control.revision_del_equipo where id = $1",
      [vuelta.rows[0]?.id],
    );
    assert.strictEqual(r.rows[0]?.situacion, "cerrada_por_el_negocio");
    // Publicado otra vez y aprobado por el equipo, vuelve a lo público.
    assert.strictEqual(await publicar(), "en_revision");
    const [otra] = (
      await db.query<{ id: string }>(
        "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'aviso_retirado' and situacion = 'pendiente'",
        [aviso],
      )
    ).rows;
    assert.isNull(await resolver(otra?.id as string, true));
    assert.strictEqual(await visible(), "visible");
  });
});

describe("RF-TAL-17: cada caso de la cola dice cómo terminó (R10, decisión 12)", () => {
  const situacion = async (id: string) =>
    (
      await db.query<{ s: string }>(
        "select situacion as s from control.revision_del_equipo where id = $1",
        [id],
      )
    ).rows[0]?.s;
  const decidir = (id: string, aprobar: boolean, motivo: string | null = null) =>
    enEquipo(
      db,
      t,
      async () =>
        (
          await db.query<{ s: string }>("select empleo.resolver_revision($1, $2, $3) as s", [
            id,
            aprobar,
            motivo,
          ])
        ).rows[0]?.s,
    );
  /** Un primer aviso que espera al equipo, sin que el equipo lo lea. */
  async function avisoQueEspera() {
    const g = await negocioNuevo(db);
    const aviso = crypto.randomUUID();
    const opciones = JSON.stringify([
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ]);
    const s = await enNegocio(db, g, async () => {
      await db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
      );
      await db.query(
        "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
        [crypto.randomUUID(), aviso, g.local, opciones],
      );
      return (
        await db.query<{ s: string }>(
          "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s",
          [crypto.randomUUID(), aviso],
        )
      ).rows[0]?.s;
    });
    assert.strictEqual(s, "en_revision");
    return { g, aviso };
  }
  const casosDe = async (aviso: string) =>
    (
      await db.query<{ motivo_de_entrada: string; situacion: string }>(
        "select motivo_de_entrada, situacion from control.revision_del_equipo where aviso_id = $1 order by creado_en, id",
        [aviso],
      )
    ).rows.map((r) => `${r.motivo_de_entrada} ${r.situacion}`);

  it("RF-TAL-17: desestimar un reporte lo deja desestimada; retirar el aviso, retirada_por_el_equipo", async () => {
    const a = await avisoNuevo();
    await reportarSinCuenta(a, "no_es_un_trabajo");
    const [desestimado] = await casoDeReporte(a);
    assert.strictEqual(await decidir(desestimado as string, true), "desestimada");
    assert.strictEqual(await situacion(desestimado as string), "desestimada");
    // Repetir la misma decisión responde la misma palabra.
    assert.strictEqual(await decidir(desestimado as string, true), "desestimada");

    const b = await avisoNuevo();
    await reportarSinCuenta(b, "no_es_un_trabajo");
    const [retirado] = await casoDeReporte(b);
    assert.strictEqual(
      await decidir(retirado as string, false, "cobra_a_quien_postula"),
      "retirada_por_el_equipo",
    );
    assert.strictEqual(await situacion(retirado as string), "retirada_por_el_equipo");
  });

  it("RF-TAL-17: un caso que se cerró porque el negocio cerró su aviso queda cerrada_por_el_negocio y no cuenta como retirado por el equipo", async () => {
    const { g, aviso } = await avisoQueEspera();
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), aviso],
      ),
    );
    assert.deepStrictEqual(await casosDe(aviso), ["primer_aviso cerrada_por_el_negocio"]);
    // Publicarlo otra vez es otro primer aviso: nadie del equipo lo retiró.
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
    assert.deepStrictEqual(await casosDe(aviso), [
      "primer_aviso cerrada_por_el_negocio",
      "primer_aviso pendiente",
    ]);
  });

  it("RF-TAL-17: la base ata cada palabra a su motivo de entrada (23514)", async () => {
    const a = await avisoNuevo();
    await reportarSinCuenta(a, "no_es_un_trabajo");
    const [reporte] = await casoDeReporte(a);
    const { aviso } = await avisoQueEspera();
    const [primero] = (
      await db.query<{ id: string }>(
        "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'primer_aviso'",
        [aviso],
      )
    ).rows.map((r) => r.id);
    // Una palabra de otro motivo de entrada, con lo demás en regla: solo la
    // regla que ata la palabra a su motivo lo frena.
    const poner = (id: string, palabra: string, motivo: string | null = null) =>
      enTransaccion(db, () =>
        codigoDeError(
          db,
          "update control.revision_del_equipo set situacion = $2, motivo_codigo = $3, resuelto_por = $4, resuelto_en = now() where id = $1",
          [id, palabra, motivo, t.cuenta],
        ),
      );
    assert.strictEqual(await poner(reporte as string, "aprobada"), "23514");
    assert.strictEqual(
      await poner(reporte as string, "rechazada", "cobra_a_quien_postula"),
      "23514",
    );
    assert.strictEqual(await poner(reporte as string, "cerrada_por_el_negocio"), "23514");
    assert.strictEqual(await poner(primero as string, "desestimada"), "23514");
    assert.strictEqual(await poner(primero as string, "revisada"), "23514");
    assert.strictEqual(
      await poner(primero as string, "retirada_por_el_equipo", "cobra_a_quien_postula"),
      "23514",
    );
    // Las suyas, sí.
    assert.isNull(await poner(reporte as string, "desestimada"));
    assert.isNull(await poner(primero as string, "cerrada_por_el_negocio"));
  });
});

describe("RF-TAL-17: el día de los topes es el del local del aviso (R10, decisión 13)", () => {
  const LIMA = "America/Lima";
  /** Un aviso a la vista de un negocio cuyo local está en Lima. */
  async function avisoEnLima() {
    const g = await negocioNuevo(db);
    await db.query("update nucleo.establecimiento set zona_horaria = $1 where tenant_id = $2", [
      LIMA,
      g.negocio,
    ]);
    return avisoVisible(db, g, t);
  }
  /**
   * Lleva esas filas a las 11 de la noche de ayer en Lima. Un reporte solo se
   * anexa: su candado se apaga solo dentro de esta transacción y vuelve antes
   * de confirmarla.
   */
  async function aAyerEnLima(sql: string, params: unknown[]) {
    await db.exec("begin");
    try {
      await db.exec("alter table control.reporte_de_aviso disable trigger solo_vacia_la_cuenta");
      await db.query(sql, params);
      await db.exec("alter table control.reporte_de_aviso enable trigger solo_vacia_la_cuenta");
      await db.exec("commit");
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
  }
  const AYER_EN_LIMA = `empleo.inicio_de_hoy('${LIMA}') - interval '1 hour'`;
  /** El reporte de la cuenta: el código y el detalle del error, o null. */
  const reportarYVer = (cuenta: string, aviso: string) =>
    enPersona(db, cuenta, async () => {
      await db.exec("savepoint s");
      try {
        await db.query("select empleo.reportar_aviso($1, $2, 'discrimina')", [
          crypto.randomUUID(),
          aviso,
        ]);
        return null;
      } catch (e) {
        await db.exec("rollback to savepoint s");
        return e as { code?: string; detail?: string };
      }
    });

  it("RF-TAL-17: el tope de la cuenta se libera a la medianoche de Lima, y CV082 dice esa medianoche", async () => {
    const cuenta = await personaConPerfil(db);
    await conPolitica("talento.reportes_por_cuenta_al_dia", 2, async () => {
      assert.isNull(await reportarCon(cuenta, await avisoEnLima(), "discrimina"));
      assert.isNull(await reportarCon(cuenta, await avisoEnLima(), "discrimina"));
      const aviso = await avisoEnLima();
      const e = await reportarYVer(cuenta, aviso);
      assert.strictEqual(e?.code, "CV082");
      const medianoche = (
        await db.query<{ m: string }>(
          `select to_char(((now() at time zone $1)::date + 1)::timestamp at time zone $1 at time zone 'UTC',
                          'YYYY-MM-DD"T"HH24:MI:SS"Z"') as m`,
          [LIMA],
        )
      ).rows[0]?.m;
      assert.strictEqual(e?.detail, medianoche, "no dice la próxima medianoche de Lima");
      // Los dos de antes, a las 11 de la noche de ayer en Lima: hoy ya no cuentan.
      await aAyerEnLima(
        `update control.reporte_de_aviso set reportado_en = ${AYER_EN_LIMA} where cuenta_id = $1`,
        [cuenta],
      );
      assert.isNull(await reportarYVer(cuenta, aviso));
    });
  });

  it("RF-TAL-17: el tope del aviso se libera a la medianoche de Lima, y lo que solo se contó queda en la fecha de Lima", async () => {
    const aviso = await avisoEnLima();
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      assert.isNull(await reportarSinCuenta(aviso, "discrimina"));
      assert.isNull(await reportarSinCuenta(aviso, "discrimina"));
      const contado = await db.query<{ fecha: string; hoy: string }>(
        `select d.fecha_local::text as fecha, ((now() at time zone $2)::date)::text as hoy
           from control.reportes_del_dia d where d.aviso_publicado_id = $1`,
        [aviso, LIMA],
      );
      assert.lengthOf(contado.rows, 1);
      assert.strictEqual(contado.rows[0]?.fecha, contado.rows[0]?.hoy);
      // El guardado, a las 11 de la noche de ayer en Lima: hoy el aviso vuelve a guardar uno.
      await aAyerEnLima(
        `update control.reporte_de_aviso set reportado_en = ${AYER_EN_LIMA} where aviso_publicado_id = $1`,
        [aviso],
      );
      assert.isNull(await reportarSinCuenta(aviso, "discrimina"));
      const filas = await db.query<{ n: number }>(
        "select count(*)::int as n from control.reporte_de_aviso where aviso_publicado_id = $1",
        [aviso],
      );
      assert.strictEqual(filas.rows[0]?.n, 2);
    });
  });

  /** Un aviso que ya pasó su tope del día (uno) y lo que hay anotado de una cuenta que lo reporta. */
  const deMas = async (aviso: string) =>
    (
      await db.query<{ n: number }>(
        "select coalesce(sum(de_mas), 0)::int as n from control.reportes_del_dia where aviso_publicado_id = $1",
        [aviso],
      )
    ).rows[0]?.n;
  const conSuCuenta = async (cuenta: string) =>
    (
      await db.query<{ contados: number; guardados: number }>(
        `select (select count(*)::int from control.reporte_contado_de_cuenta where cuenta_id = $1) as contados,
                (select count(*)::int from control.reporte_de_aviso where cuenta_id = $1) as guardados`,
        [cuenta],
      )
    ).rows[0];
  const avisoEnSuTope = async () => {
    const aviso = await avisoNuevo();
    assert.isNull(await reportarSinCuenta(aviso, "discrimina"));
    return aviso;
  };

  it("RF-TAL-17: con cuenta, repetir con el mismo op_id lo que solo se contó responde lo mismo y no suma otro", async () => {
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      const aviso = await avisoEnSuTope();
      const { cuenta } = await negocioNuevo(db);
      const op = crypto.randomUUID();
      assert.isNull(await reportarCon(cuenta, aviso, "discrimina", op));
      assert.isNull(await reportarCon(cuenta, aviso, "discrimina", op));
      assert.strictEqual(await deMas(aviso), 1);
      assert.deepStrictEqual(await conSuCuenta(cuenta), { contados: 1, guardados: 0 });
      // Uno nuevo sí suma.
      assert.isNull(await reportarCon(cuenta, aviso, "discrimina"));
      assert.strictEqual(await deMas(aviso), 2);
      assert.deepStrictEqual(await conSuCuenta(cuenta), { contados: 2, guardados: 0 });
      // El op_id de una cuenta no vale para otra ni para quien reporta sin cuenta.
      assert.strictEqual(
        await reportarCon((await negocioNuevo(db)).cuenta, aviso, "discrimina", op),
        "CV051",
      );
      assert.strictEqual(await reportarSinCuenta(aviso, "discrimina", op), "CV051");
      assert.strictEqual(await deMas(aviso), 2);
    });
  });

  it("RF-TAL-16, RF-TAL-17: repetido después de olvidar, lo que solo se contó no vuelve a anotar su cuenta, tampoco con el tope ya libre", async () => {
    const { cuenta } = await negocioNuevo(db);
    const op = crypto.randomUUID();
    let aviso = "";
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      aviso = await avisoEnSuTope();
      assert.isNull(await reportarCon(cuenta, aviso, "discrimina", op));
      await enPersona(db, cuenta, () =>
        db.query("select empleo.olvidar_persona(gen_random_uuid())"),
      );
      assert.deepStrictEqual(await conSuCuenta(cuenta), { contados: 0, guardados: 0 }, "control");
      assert.strictEqual(await reportarCon(cuenta, aviso, "discrimina", op), "CV051");
    });
    assert.strictEqual(await reportarCon(cuenta, aviso, "discrimina", op), "CV051");
    assert.deepStrictEqual(await conSuCuenta(cuenta), { contados: 0, guardados: 0 });
    assert.strictEqual(await deMas(aviso), 1);
    // Sigue siendo integrante: un reporte nuevo sí se anota.
    assert.isNull(await reportarCon(cuenta, aviso, "discrimina"));
    assert.deepStrictEqual(await conSuCuenta(cuenta), { contados: 0, guardados: 1 });
  });

  it("RF-TAL-17: de lo que solo se contó no se comparan los datos: el mismo op_id con otro motivo no suma ni sube el caso", async () => {
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      const aviso = await avisoEnSuTope();
      const { cuenta } = await negocioNuevo(db);
      const op = crypto.randomUUID();
      const gravedad = async () =>
        (
          await db.query<{ g: number }>(
            "select gravedad as g from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte'",
            [aviso],
          )
        ).rows[0]?.g;
      assert.isNull(await reportarCon(cuenta, aviso, "discrimina", op));
      const antes = await gravedad();
      assert.isNull(await reportarCon(cuenta, aviso, "posible_trata", op));
      assert.strictEqual(await deMas(aviso), 1);
      assert.strictEqual(await gravedad(), antes);
    });
  });

  it("RF-TAL-17: lo que solo se contó, repetido cuando su cuenta ya se vació a los dos días, se rechaza (CV051)", async () => {
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      const aviso = await avisoEnSuTope();
      const { cuenta } = await negocioNuevo(db);
      const op = crypto.randomUUID();
      await db.query(
        `insert into control.reporte_contado_de_cuenta (id, cuenta_id, op_id, reportado_en)
           values (gen_random_uuid(), $1, $2, now() - interval '50 hours')`,
        [cuenta, op],
      );
      await enTransaccion(db, async () => {
        await db.exec("set local role coddvisor_trabajos");
        await db.query("select empleo.trabajo_anonimizar_vencidos(500, null)");
        await db.exec("reset role");
        await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
        assert.strictEqual(
          await codigoDeError(db, "select empleo.reportar_aviso($1, $2, 'discrimina')", [
            op,
            aviso,
          ]),
          "CV051",
        );
      });
    });
  });

  it("RF-TAL-17: sin cuenta, lo que solo se contó no deja una fila con su número: repetirlo suma otra vez (D3)", async () => {
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      const aviso = await avisoEnSuTope();
      const op = crypto.randomUUID();
      const filas = async () =>
        (
          await db.query<{ n: number }>(
            "select count(*)::int as n from control.reporte_contado_de_cuenta",
          )
        ).rows[0]?.n;
      const antes = await filas();
      assert.isNull(await reportarSinCuenta(aviso, "discrimina", op));
      assert.isNull(await reportarSinCuenta(aviso, "discrimina", op));
      assert.strictEqual(await deMas(aviso), 2);
      assert.strictEqual(await filas(), antes);
    });
  });

  it("RF-TAL-17: del reporte contado solo cambia su cuenta, que se vacía: su op_id no (CV002)", async () => {
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      const { cuenta } = await negocioNuevo(db);
      const op = crypto.randomUUID();
      await reportarCon(cuenta, await avisoEnSuTope(), "discrimina", op);
      await enTransaccion(db, async () => {
        for (const cambio of [
          "op_id = gen_random_uuid()",
          "op_id = null",
          "cuenta_id = null, op_id = null",
        ])
          assert.strictEqual(
            await codigoDeError(
              db,
              `update control.reporte_contado_de_cuenta set ${cambio} where op_id = $1`,
              [op],
            ),
            "CV002",
            cambio,
          );
        assert.isNull(
          await codigoDeError(
            db,
            "update control.reporte_contado_de_cuenta set cuenta_id = null where op_id = $1",
            [op],
          ),
        );
      });
    });
  });

  it("RF-TAL-17: lo que solo se contó con una cuenta se vacía a los dos días, porque un día puede durar 25 horas", async () => {
    const cuenta = await personaConPerfil(db);
    const [reciente, vieja] = [crypto.randomUUID(), crypto.randomUUID()];
    await enTransaccion(db, async () => {
      await db.query(
        `insert into control.reporte_contado_de_cuenta (id, cuenta_id, reportado_en)
           values ($1, $3, now() - interval '30 hours'), ($2, $3, now() - interval '50 hours')`,
        [reciente, vieja, cuenta],
      );
      await db.exec("set local role coddvisor_trabajos");
      await db.query("select empleo.trabajo_anonimizar_vencidos(500, null)");
      await db.exec("reset role");
      const r = await db.query<{ id: string; con_cuenta: boolean }>(
        "select id, cuenta_id is not null as con_cuenta from control.reporte_contado_de_cuenta where id in ($1, $2)",
        [reciente, vieja],
      );
      const conCuenta = Object.fromEntries(r.rows.map((f) => [f.id, f.con_cuenta]));
      assert.deepStrictEqual(conCuenta, { [reciente]: true, [vieja]: false });
    });
  });
});
