// R34 de Talento, solicitud 1 (RF-TAL-17 y RF-TAL-23): cerrar no evita el
// retiro. El equipo retira un aviso reportado esté como esté, con el mismo
// corte de R28, y cerrar o reportar después respetan ese retiro.
// Corre sobre PGlite, una conexión: las carreras de verdad están en
// aplicaciones/servidor/pruebas/carreras/cerrar-y-retirar-a-la-vez.test.ts.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import { baseMigrada, baseVacia, codigoDeError, crearMigrador, MIGRADOR } from "./apoyo.ts";
import {
  aceptar,
  bloquear,
  type Caso,
  casoPendiente,
  type Equipo,
  enEquipo,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  leer,
  opcionDe,
  personaConPerfil,
  postulacionCon,
  postularComo,
  proponer,
  reportado,
  sembrarTalento,
  volverAPublicar,
} from "./talento.ts";

/** El equipo retiró el aviso: sus postulaciones ya no se abren. */
const RETIRADO = "CV174";
const MOTIVO = "no_es_un_trabajo";
const ESTA = "20270129090000_cerrar_no_evita_el_retiro.sql";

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

const op = () => crypto.randomUUID();

// ---------------------------------------------------------------------------
// Lo que hace cada lado
// ---------------------------------------------------------------------------
/** El negocio cierra el aviso desde como lo ve hoy. */
const cerrar = (c: Caso, motivo: "termino" | "corregir" = "termino") =>
  enNegocio(
    db,
    c.g,
    async () =>
      (
        await db.query<{ r: Record<string, unknown> }>(
          "select empleo.cerrar_aviso($1, $2, $3, (select a.situacion from empleo.aviso a where a.id = $2)) as r",
          [op(), c.aviso, motivo],
        )
      ).rows[0]?.r,
  );

/** El negocio guarda el aviso con otro puesto: queda en borrador. */
const guardar = (c: Caso, puesto = "Otro puesto") =>
  enNegocio(db, c.g, () =>
    db.query(
      `select empleo.guardar_aviso($1, $2, $3, 'cocina', $4, 'Tareas', false, $5::jsonb,
         (select a.version from empleo.aviso a where a.id = $2))`,
      [
        op(),
        c.aviso,
        c.g.local,
        puesto,
        JSON.stringify([
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ]),
      ],
    ),
  );

/** El equipo retira o desestima: el código de error, o null si lo aceptó. */
const resolver = (caso: string, aprobar: boolean, motivo: string | null = null) =>
  enEquipo(db, t, () =>
    codigoDeError(db, "select empleo.resolver_revision($1, $2, $3)", [caso, aprobar, motivo]),
  );

const reportarDesdePostulacion = (cuenta: string, postulacion: string) =>
  enPersona(db, cuenta, () =>
    codigoDeError(db, "select empleo.reportar_desde_postulacion($1, $2, 'pide_datos_sensibles')", [
      op(),
      postulacion,
    ]),
  );

// ---------------------------------------------------------------------------
// Lo que lee cada lado
// ---------------------------------------------------------------------------
/** Lo que responde cada puerta con que el negocio lee, responde y escribe. */
const puertasDelNegocio = (c: Caso) =>
  enNegocio(db, c.g, async () => ({
    leer: await codigoDeError(
      db,
      "select * from empleo.leer_postulaciones($1, array[$2]::uuid[])",
      [op(), c.id],
    ),
    responder: await codigoDeError(
      db,
      "select empleo.responder($1, $2, 'para_la_proxima', null, 1)",
      [op(), c.id],
    ),
    escribir: await codigoDeError(
      db,
      "select empleo.escribir_mensaje_del_negocio($1, $2, 'escríbame a este número')",
      [op(), c.id],
    ),
  }));

const CORTADAS = { leer: RETIRADO, responder: RETIRADO, escribir: RETIRADO };

/** Los ids que trae la lista del aviso al negocio. */
const lista = (c: Caso) =>
  enNegocio(db, c.g, async () =>
    (
      await db.query<{ id: string }>(
        "select id from empleo.postulaciones_del_aviso($1, null, 50)",
        [c.aviso],
      )
    ).rows.map((f) => f.id),
  );

/** El aviso y su cara pública, leídos sin puertas. */
const comoQuedo = async (aviso: string) =>
  (
    await db.query<{
      situacion: string;
      motivo: string | null;
      cara: string;
      version: number;
      plazo_por_venir: boolean;
      con_plazo: boolean;
    }>(
      `select a.situacion, a.motivo_del_equipo as motivo, p.situacion as cara, p.numero_de_version as version,
              coalesce(p.corregir_hasta > clock_timestamp(), false) as plazo_por_venir,
              p.corregir_hasta is not null as con_plazo
         from empleo.aviso a join empleo.aviso_publicado p on p.id = a.id where a.id = $1`,
      [aviso],
    )
  ).rows[0];

interface CasoEnLaTabla {
  situacion: string;
  motivo: string | null;
  quien: string | null;
  retirada: number | null;
  decisiones: number;
}

/** El caso y cuántas veces quedó anotada su decisión. */
const casoEnLaTabla = async (id: string) =>
  (
    await db.query<CasoEnLaTabla>(
      `select r.situacion, r.motivo_codigo as motivo, r.resuelto_por as quien, r.numero_de_version_retirada as retirada,
              (select count(*)::int from control.lectura_del_equipo l
                where l.revision_id = r.id and l.puerta = 'decision') as decisiones
         from control.revision_del_equipo r where r.id = $1`,
      [id],
    )
  ).rows[0];

/** Lo que la persona lee de su postulación en su lista. */
const loQueLee = (c: Caso) =>
  enPersona(
    db,
    c.cuenta,
    async () =>
      (
        await db.query<{ situacion_a_la_vista: string; ocupa_cupo: boolean }>(
          "select situacion_a_la_vista, ocupa_cupo from empleo.mis_postulaciones(null, 50) where id = $1",
          [c.id],
        )
      ).rows[0],
  );

// ---------------------------------------------------------------------------
// Las siete situaciones en que el equipo puede encontrar un aviso reportado
// ---------------------------------------------------------------------------
/**
 * Un aviso que espera al equipo por su primer aviso, con un reporte pendiente.
 * Con las funciones de hoy no se encontró cómo llegar aquí: se siembra en la
 * tabla, como dueño. Devuelve el caso que espera.
 */
async function esperando(c: Caso): Promise<string> {
  await cerrar(c);
  await db.query("update empleo.aviso set situacion = 'en_revision' where id = $1", [c.aviso]);
  const r = await db.query<{ id: string }>(
    `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada)
       values (gen_random_uuid(), $1, $2, 'primer_aviso') returning id`,
    [c.g.negocio, c.aviso],
  );
  return r.rows[0]?.id as string;
}

const SITUACIONES: { nombre: string; antes: string; preparar: (c: Caso) => Promise<unknown> }[] = [
  { nombre: "a la vista", antes: "publicado", preparar: async () => {} },
  {
    nombre: "pausado",
    antes: "pausado",
    preparar: (c) =>
      enNegocio(db, c.g, () =>
        db.query(
          "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'no_habido', false, 'prueba', clock_timestamp())",
        ),
      ),
  },
  {
    nombre: "vencido",
    antes: "publicado",
    preparar: async (c) => {
      for (const tabla of ["aviso", "aviso_publicado"])
        await db.query(
          `update empleo.${tabla} set publicado_en = now() - interval '31 days', vence_en = now() - interval '1 day' where id = $1`,
          [c.aviso],
        );
    },
  },
  { nombre: "cerrado", antes: "cerrado", preparar: (c) => cerrar(c) },
  {
    nombre: "corrigiéndose",
    antes: "borrador",
    preparar: async (c) => {
      await cerrar(c, "corregir");
      await guardar(c);
    },
  },
  { nombre: "esperando al equipo", antes: "en_revision", preparar: esperando },
  {
    nombre: "no aprobado al volver",
    antes: "rechazado",
    preparar: async (c) => {
      const espera = await esperando(c);
      assert.isNull(await resolver(espera, false, "datos_que_no_cuadran"));
    },
  },
];

describe("RF-TAL-17 y RF-TAL-23: el equipo retira un aviso reportado esté como esté", () => {
  for (const s of SITUACIONES)
    it(`RF-TAL-17: ${s.nombre}, se retira con el mismo corte`, async () => {
      const c = await postulacionCon(db, t);
      const e = await enNegocio(db, c.g, () => proponer(db, c.id));
      await enPersona(db, c.cuenta, () => aceptar(db, e));
      const caso = await reportado(db, c.aviso);
      const { version } = await opcionDe(db, c.aviso);
      await s.preparar(c);
      assert.strictEqual((await comoQuedo(c.aviso))?.situacion, s.antes, "control: la situación");
      assert.strictEqual((await entrevista(db, e)).situacion, "aceptada", "control: la entrevista");

      assert.isNull(await resolver(caso, false, MOTIVO));

      assert.deepEqual(await comoQuedo(c.aviso), {
        situacion: "rechazado",
        motivo: MOTIVO,
        cara: "cerrado",
        version,
        plazo_por_venir: false,
        con_plazo: false,
      });
      assert.deepEqual(await casoEnLaTabla(caso), {
        situacion: "retirada_por_el_equipo",
        motivo: MOTIVO,
        quien: t.cuenta,
        retirada: version,
        decisiones: 1,
      });
      assert.deepEqual(await puertasDelNegocio(c), CORTADAS);
      assert.deepEqual(await lista(c), []);
      const { situacion, lado_que_cancelo } = await entrevista(db, e);
      assert.deepEqual(
        { situacion, lado_que_cancelo },
        { situacion: "cancelada", lado_que_cancelo: "coddvisor" },
      );
      const contadas = await db.query<{ n: number }>(
        "select count(*)::int as n from control.cancelacion_del_negocio where entrevista_id = $1",
        [e],
      );
      assert.strictEqual(contadas.rows[0]?.n, 0, "le contó una cancelación al negocio");
    });

  it("RF-TAL-17: si esperaba al equipo por otro caso, ese caso termina rechazado con el mismo motivo y queda anotado", async () => {
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    const espera = await esperando(c);
    assert.isNull(await resolver(caso, false, MOTIVO));
    assert.deepEqual(await casoEnLaTabla(espera), {
      situacion: "rechazada",
      motivo: MOTIVO,
      quien: t.cuenta,
      retirada: null,
      decisiones: 1,
    });
    // Y ya no se aprueba: habría vuelto a la vista lo recién retirado.
    assert.strictEqual(await resolver(espera, true), "CV054");
    assert.strictEqual((await comoQuedo(c.aviso))?.cara, "cerrado");
  });

  it("RF-TAL-17: un reporte que llega después del cierre también lo retira, y si la persona además bloqueó al negocio", async () => {
    for (const bloquea of [false, true]) {
      const c = await postulacionCon(db, t);
      const otra: Caso = { ...c, cuenta: await personaConPerfil(db), id: "" };
      otra.id = await postularComo(db, otra.cuenta, c.aviso);
      await cerrar(c);
      if (bloquea) await bloquear(db, c.cuenta, c.id);
      assert.isNull(await reportarDesdePostulacion(c.cuenta, c.id));
      const caso = await casoPendiente(db, c.aviso, "reporte");
      assert.isNull(await resolver(caso, false, MOTIVO));
      assert.deepEqual(await puertasDelNegocio(otra), CORTADAS);
      assert.deepEqual(await lista(c), []);
      assert.strictEqual((await comoQuedo(c.aviso))?.situacion, "rechazado");
    }
  });

  it("RF-TAL-17 y RF-TAL-16: si quien reportó pidió que la olviden, el aviso cerrado se retira igual", async () => {
    const c = await postulacionCon(db, t);
    const quien = await personaConPerfil(db);
    const id = await postularComo(db, quien, c.aviso);
    await cerrar(c);
    assert.isNull(await reportarDesdePostulacion(quien, id));
    await enPersona(db, quien, () => db.query("select empleo.olvidar_persona($1)", [op()]));
    const caso = await casoPendiente(db, c.aviso, "reporte");
    assert.isNull(await resolver(caso, false, MOTIVO));
    assert.deepEqual(await puertasDelNegocio(c), CORTADAS);
  });

  it("RF-TAL-17: desestimar el reporte de un aviso cerrado no cambia nada de lo que lee el negocio", async () => {
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    await cerrar(c);
    const antes = await comoQuedo(c.aviso);
    const leida = await enNegocio(db, c.g, () => leer(db, [c.id]));
    assert.isNull(await resolver(caso, true));
    assert.deepEqual(await comoQuedo(c.aviso), antes);
    assert.deepEqual(await enNegocio(db, c.g, () => leer(db, [c.id])), leida);
    assert.deepEqual(await lista(c), [c.id]);
  });

  it("RF-TAL-17: retirar dos veces el mismo caso responde lo mismo, y con otra decisión dice que ya se resolvió (CV054)", async () => {
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    await cerrar(c);
    assert.isNull(await resolver(caso, false, MOTIVO));
    assert.isNull(await resolver(caso, false, MOTIVO));
    assert.strictEqual((await casoEnLaTabla(caso))?.decisiones, 1);
    assert.strictEqual(await resolver(caso, true), "CV054");
    assert.strictEqual(await resolver(caso, false, "datos_que_no_cuadran"), "CV054");
  });

  it("RF-TAL-17: retirado estando cerrado, vuelve con una sola aprobación y lo de antes sigue cortado", async () => {
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    await cerrar(c);
    assert.isNull(await resolver(caso, false, MOTIVO));
    await guardar(c, "Ayudante corregido");
    await volverAPublicar(db, c.g, t, c.aviso);
    assert.strictEqual((await comoQuedo(c.aviso))?.cara, "visible");
    assert.deepEqual(await puertasDelNegocio(c), CORTADAS);
    const cuenta = await personaConPerfil(db);
    const nueva = await postularComo(db, cuenta, c.aviso);
    assert.lengthOf(await enNegocio(db, c.g, () => leer(db, [nueva])), 1);
    assert.deepEqual(await lista(c), [nueva]);
  });
});

describe("RF-TAL-23: el plazo para corregir y el retiro", () => {
  it("RF-TAL-23: retirar termina el plazo para corregir, y quien esperaba no lee que el negocio lo cerró", async () => {
    const c = await postulacionCon(db, t, null);
    const caso = await reportado(db, c.aviso);
    await cerrar(c, "corregir");
    assert.isTrue((await comoQuedo(c.aviso))?.plazo_por_venir, "control: el plazo corre");
    assert.isNull(await resolver(caso, false, MOTIVO));
    assert.isFalse((await comoQuedo(c.aviso))?.con_plazo);
    assert.strictEqual((await loQueLee(c))?.situacion_a_la_vista, "enviada");
  });

  it("RF-TAL-23: retirar no revive lo que la persona ya leía «El aviso se cerró»", async () => {
    const c = await postulacionCon(db, t, null);
    const caso = await reportado(db, c.aviso);
    await cerrar(c, "corregir");
    // El plazo se cumplió ayer sin que el negocio volviera.
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '5 days', corregir_hasta = now() - interval '1 day' where id = $1",
      [c.aviso],
    );
    const antes = await loQueLee(c);
    assert.deepEqual(antes, { situacion_a_la_vista: "aviso_cerrado", ocupa_cupo: false });
    assert.isNull(await resolver(caso, false, MOTIVO));
    assert.deepEqual(await loQueLee(c), antes);
    assert.deepEqual(await puertasDelNegocio(c), CORTADAS);
  });
});

/** Los casos de reporte de un aviso: su situación y cuántos reportes tiene cada uno. */
const casosDeReporte = async (aviso: string) =>
  (
    await db.query<{ id: string; situacion: string; reportes: number; gravedad: number }>(
      `select r.id, r.situacion, r.gravedad,
              (select count(*)::int from control.reporte_de_aviso x where x.revision_id = r.id) as reportes
         from control.revision_del_equipo r
        where r.aviso_id = $1 and r.motivo_de_entrada = 'reporte' order by r.creado_en, r.id`,
      [aviso],
    )
  ).rows;

describe("RF-TAL-17 y RF-TAL-23: cerrar y reportar respetan el retiro", () => {
  it("RF-TAL-23: cerrar después del retiro no cambia nada, también si ya estaba cerrado cuando lo retiraron", async () => {
    for (const antes of ["publicado", "cerrado"]) {
      const c = await postulacionCon(db, t);
      const caso = await reportado(db, c.aviso);
      if (antes === "cerrado") await cerrar(c);
      assert.isNull(await resolver(caso, false, MOTIVO));
      const filas = async () =>
        (
          await db.query(
            "select to_jsonb(a) as aviso, to_jsonb(p) as cara from empleo.aviso a join empleo.aviso_publicado p on p.id = a.id where a.id = $1",
            [c.aviso],
          )
        ).rows;
      const como = await filas();
      for (const motivo of ["termino", "corregir"] as const)
        assert.deepEqual(await cerrar(c, motivo), {
          situacion: "rechazado",
          avisadas: 0,
          yaEstaba: true,
        });
      assert.deepEqual(await filas(), como, antes);
    }
  });

  it("RF-TAL-23: cerrar responde lo mismo con un reporte pendiente que sin él: no le dice al negocio que lo reportaron", async () => {
    const c = await postulacionCon(db, t);
    const otra = await postulacionCon(db, t);
    await reportado(db, c.aviso);
    for (const motivo of ["corregir", "termino"] as const)
      assert.deepEqual(await cerrar(c, motivo), await cerrar(otra, motivo));
  });

  it("RF-TAL-23: uno retirado, corregido y en espera sí se cierra, y su caso sale de la cola", async () => {
    const c = await postulacionCon(db, t);
    assert.isNull(await resolver(await reportado(db, c.aviso), false, MOTIVO));
    await guardar(c);
    await enNegocio(db, c.g, () =>
      db.query("select empleo.publicar_aviso($1, $2, 'borrador')", [op(), c.aviso]),
    );
    const espera = await casoPendiente(db, c.aviso, "aviso_retirado");
    assert.strictEqual((await cerrar(c))?.situacion, "cerrado");
    assert.strictEqual((await comoQuedo(c.aviso))?.situacion, "cerrado");
    assert.strictEqual((await casoEnLaTabla(espera))?.situacion, "cerrada_por_el_negocio");
    assert.deepEqual(await puertasDelNegocio(c), CORTADAS);
  });

  it("RF-TAL-17: otro reporte a lo retirado se suma a su caso, también si es más grave", async () => {
    const c = await postulacionCon(db, t);
    // El primero, leve; el negocio cierra y vuelve a publicar: el caso nació en
    // la versión de antes y el retiro es de la nueva.
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.reportar_aviso($1, $2, 'sueldo_o_datos_distintos')", [op(), c.aviso]),
    );
    await cerrar(c);
    await enNegocio(db, c.g, () =>
      db.query("select empleo.publicar_aviso($1, $2, 'cerrado')", [op(), c.aviso]),
    );
    const caso = await casoPendiente(db, c.aviso, "reporte");
    const leve = (await casosDeReporte(c.aviso))[0]?.gravedad as number;
    assert.isNull(await resolver(caso, false, MOTIVO));

    assert.isNull(await reportarDesdePostulacion(c.cuenta, c.id));
    const casos = await casosDeReporte(c.aviso);
    assert.lengthOf(casos, 1, "abrió otro caso de un aviso ya retirado");
    assert.strictEqual(casos[0]?.id, caso);
    assert.strictEqual(casos[0]?.situacion, "retirada_por_el_equipo");
    assert.strictEqual(casos[0]?.reportes, 2);
    assert.isAbove(casos[0]?.gravedad as number, leve, "control: el segundo es más grave");
  });

  it("RF-TAL-17: corregido y esperando al equipo, un reporte todavía se suma al caso que lo retiró", async () => {
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    assert.isNull(await resolver(caso, false, MOTIVO));
    await guardar(c);
    await enNegocio(db, c.g, () =>
      db.query("select empleo.publicar_aviso($1, $2, 'borrador')", [op(), c.aviso]),
    );
    assert.isNull(await reportarDesdePostulacion(c.cuenta, c.id));
    const casos = await casosDeReporte(c.aviso);
    assert.deepEqual(
      casos.map((x) => [x.id, x.reportes]),
      [[caso, 2]],
    );
  });

  it("RF-TAL-17: vuelto a la vista con su aprobación, un reporte abre un caso nuevo, y ese también lo retira", async () => {
    const c = await postulacionCon(db, t);
    const primero = await reportado(db, c.aviso);
    await cerrar(c);
    assert.isNull(await resolver(primero, false, MOTIVO));
    await volverAPublicar(db, c.g, t, c.aviso);
    const segundo = await reportado(db, c.aviso);
    assert.notStrictEqual(segundo, primero);
    assert.isNull(await resolver(segundo, false, MOTIVO));
    const versiones = [primero, segundo].map(async (x) => (await casoEnLaTabla(x))?.retirada);
    const [v1, v2] = await Promise.all(versiones);
    assert.isAbove(v2 as number, v1 as number);
    assert.strictEqual((await comoQuedo(c.aviso))?.situacion, "rechazado");
  });
});

describe("RF-TAL-17: lo que la migración encuentra", () => {
  it("RF-TAL-17 y RF-TAL-16: un reporte pendiente de un aviso ya retirado sale de la cola con sus reportes, sin decisión y sin la cuenta de quien reportó", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const vieja = await baseVacia();
    try {
      await crearMigrador(vieja);
      const aplicar = (cuales: typeof todas) =>
        aplicarMigraciones((sql) => vieja.exec(sql), cuales, MIGRADOR);
      await aplicar(todas.filter((m) => m.nombre < ESTA));
      await sembrarTalento(vieja);
      const te = await equipo(vieja);
      const publicar = (c: Caso) =>
        enNegocio(vieja, c.g, () =>
          vieja.query(
            "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
            [op(), c.aviso],
          ),
        );
      const reportar = (c: Caso) =>
        enPersona(vieja, c.cuenta, () =>
          vieja.query("select empleo.reportar_desde_postulacion($1, $2, 'discrimina')", [
            op(),
            c.id,
          ]),
        );
      // Reportada la versión 1, renovado a la 2 y retirado: antes de R34, otro
      // reporte abría un caso nuevo de lo que ya estaba retirado.
      const c = await postulacionCon(vieja, te);
      const retirado = await reportado(vieja, c.aviso);
      await publicar(c);
      await enEquipo(vieja, te, () =>
        vieja.query("select empleo.resolver_revision($1, false, $2)", [retirado, MOTIVO]),
      );
      await reportar(c);
      const sobrante = await casoPendiente(vieja, c.aviso, "reporte");
      // Y uno de un aviso a la vista, que no se toca.
      const otra = await postulacionCon(vieja, te);
      await reportar(otra);
      const vigente = await casoPendiente(vieja, otra.aviso, "reporte");

      await aplicar(todas.filter((m) => m.nombre >= ESTA));

      const casos = await vieja.query<{
        id: string;
        estado: string;
        situacion: string;
        quien: string | null;
        reportes: number;
        cuentas: number;
      }>(
        `select r.id, r.estado, r.situacion, r.resuelto_por as quien,
                (select count(*)::int from control.reporte_de_aviso x where x.revision_id = r.id) as reportes,
                (select count(x.cuenta_id)::int from control.reporte_de_aviso x where x.revision_id = r.id) as cuentas
           from control.revision_del_equipo r where r.id = any($1::uuid[])`,
        [[sobrante, vigente]],
      );
      const de = (id: string) => casos.rows.find((x) => x.id === id);
      const comun = { situacion: "pendiente", quien: null, reportes: 1 };
      assert.deepEqual(de(sobrante), { id: sobrante, estado: "inactivo", ...comun, cuentas: 0 });
      assert.deepEqual(de(vigente), { id: vigente, estado: "activo", ...comun, cuentas: 1 });
    } finally {
      await vieja.close();
    }
  }, 180_000);
});
