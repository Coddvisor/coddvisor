// R34 de Talento, solicitud 2 (RF-TAL-17): el equipo decide sobre lo que se
// reportó. El caso guarda qué versiones del aviso tocaron sus reportes, y al
// abrirlo se lee ese texto, aunque el negocio lo haya cambiado después. Nada
// dice quién reportó ni cuándo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  crearMigrador,
  cuentaDePrueba,
  MIGRADOR,
} from "./apoyo.ts";
import {
  avisoVisible,
  type Caso,
  casoPendiente,
  type Equipo,
  enEquipo,
  enNegocio,
  enPersona,
  equipo,
  negocioNuevo,
  personaConPerfil,
  postulacionCon,
  postularComo,
  reportado,
  sembrarTalento,
} from "./talento.ts";

const ESTA = "20270207090000_el_caso_dice_lo_que_se_reporto.sql";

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

/** El negocio publica otra vez el aviso, tal como está. */
const publicar = (base: PGlite, c: Caso) =>
  enNegocio(base, c.g, () =>
    base.query(
      "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
      [op(), c.aviso],
    ),
  );

/** Quien postuló reporta desde Mis postulaciones. */
const reportarDesdePostulacion = (base: PGlite, c: Caso) =>
  enPersona(base, c.cuenta, () =>
    base.query("select empleo.reportar_desde_postulacion($1, $2, 'discrimina')", [op(), c.id]),
  );

/** Las versiones anotadas en el caso: «papel número», en orden. */
const versiones = async (base: PGlite, caso: string) =>
  (
    await base.query<{ v: string }>(
      `select x.papel || ' ' || x.numero_de_version as v from control.version_del_caso x
        where x.revision_id = $1 order by x.numero_de_version, x.papel`,
      [caso],
    )
  ).rows.map((f) => f.v);

/** Corre fn con otro valor de una política en el país de prueba. */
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

/** Una cuenta reporta desde la ficha pública. */
const reportarDesdeLaFicha = (cuenta: string, aviso: string) =>
  enPersona(db, cuenta, () =>
    db.query("select empleo.reportar_aviso($1, $2, 'discrimina')", [op(), aviso]),
  );

describe("RF-TAL-17: qué versiones tocó cada caso", () => {
  it("RF-TAL-17: los reportes de antes tienen su versión, y la tabla no guarda ninguna cuenta ni la hora", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const vieja = await baseVacia();
    try {
      await crearMigrador(vieja);
      const aplicar = (cuales: typeof todas) =>
        aplicarMigraciones((sql) => vieja.exec(sql), cuales, MIGRADOR);
      await aplicar(todas.filter((m) => m.nombre < ESTA));
      await sembrarTalento(vieja);
      const te = await equipo(vieja);
      // Dos reportes de la versión 1 y uno de la 2, en el mismo caso.
      const c = await postulacionCon(vieja, te);
      const caso = await reportado(vieja, c.aviso);
      await reportado(vieja, c.aviso);
      await publicar(vieja, c);
      await reportarDesdePostulacion(vieja, c);
      assert.strictEqual(await casoPendiente(vieja, c.aviso, "reporte"), caso);

      await aplicar(todas.filter((m) => m.nombre >= ESTA));

      assert.deepEqual(await versiones(vieja, caso), ["publicada 1", "publicada 2"]);
      const { rows } = await vieja.query<{ filas: number; sin_cuenta: boolean; sin_hora: boolean }>(
        `select count(*)::int as filas, bool_and(creado_por is null) as sin_cuenta,
                bool_and(creado_en = date_trunc('day', creado_en, 'UTC')) as sin_hora
           from control.version_del_caso`,
      );
      assert.deepEqual(rows[0], { filas: 2, sin_cuenta: true, sin_hora: true });
    } finally {
      await vieja.close();
    }
  }, 180_000);

  it("RF-TAL-17: la tabla solo se anexa, y rechaza una cuenta, una hora y un papel que no es de la lista", async () => {
    const c = await postulacionCon(db, t);
    const caso = await reportado(db, c.aviso);
    const poner = (columnas: string, valores: string) =>
      codigoDeError(
        db,
        `insert into control.version_del_caso (revision_id, numero_de_version, ${columnas}) values ($1, 9, ${valores})`,
        [caso],
      );
    await db.exec("begin");
    try {
      assert.strictEqual(await poner("papel", "'reportada'"), "23514");
      // El sello vacía la cuenta y la hora de quien las escriba; sin él, las rechaza la tabla.
      assert.isNull(
        await poner("papel, creado_por, creado_en", "'aceptada', gen_random_uuid(), now()"),
      );
      const fila = await db.query<{ limpia: boolean }>(
        `select creado_por is null and creado_en = date_trunc('day', now(), 'UTC') as limpia
           from control.version_del_caso where revision_id = $1 and numero_de_version = 9`,
        [caso],
      );
      assert.isTrue(fila.rows[0]?.limpia);
      for (const cambio of [
        "update control.version_del_caso set papel = 'publicada' where revision_id = $1",
        "delete from control.version_del_caso where revision_id = $1",
      ]) {
        assert.strictEqual(await codigoDeError(db, cambio, [caso]), "CV002", cambio);
      }
      assert.strictEqual(await codigoDeError(db, "truncate control.version_del_caso"), "CV002");
      await db.exec("set local session_replication_role = replica");
      assert.strictEqual(
        await poner(
          "papel, creado_por, creado_en",
          "'publicada', gen_random_uuid(), date_trunc('day', now(), 'UTC')",
        ),
        "23514",
      );
      assert.strictEqual(
        await poner(
          "papel, creado_en",
          "'publicada', date_trunc('day', now(), 'UTC') + interval '1 minute'",
        ),
        "23514",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-17: se anota la versión publicada y la aceptada, también pasado el tope del día", async () => {
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      // Aceptó la versión 1; el negocio ya publicó la 2 cuando reporta.
      const c = await postulacionCon(db, t);
      await publicar(db, c);
      const caso = await reportado(db, c.aviso);
      assert.deepEqual(await versiones(db, caso), ["publicada 2"]);
      // El aviso ya llegó a su tope: este solo se cuenta, y su versión queda igual.
      await reportarDesdePostulacion(db, c);
      assert.deepEqual(await versiones(db, caso), ["aceptada 1", "publicada 2"]);
      const otra = await cuentaDePrueba(db);
      await publicar(db, c);
      await reportarDesdeLaFicha(otra, c.aviso);
      assert.deepEqual(await versiones(db, caso), ["aceptada 1", "publicada 2", "publicada 3"]);
      const contados = await db.query<{ n: number }>(
        "select count(*)::int as n from control.reporte_contado_de_cuenta where cuenta_id = any($1)",
        [[c.cuenta, otra]],
      );
      assert.strictEqual(contados.rows[0]?.n, 2, "control de la prueba: no pasaron el tope");
      // Ninguna fila comparte la hora con la de quien pasó el tope.
      const juntas = await db.query(
        `select 1 from control.version_del_caso x join control.reporte_contado_de_cuenta k
            on x.creado_en in (k.creado_en, k.reportado_en) where x.revision_id = $1`,
        [caso],
      );
      assert.lengthOf(juntas.rows, 0);
    });
  });

  it("RF-TAL-17: quien postuló y reporta desde la ficha pública también deja la versión que aceptó", async () => {
    const c = await postulacionCon(db, t);
    await publicar(db, c);
    await reportarDesdeLaFicha(c.cuenta, c.aviso);
    const caso = await casoPendiente(db, c.aviso, "reporte");
    assert.deepEqual(await versiones(db, caso), ["aceptada 1", "publicada 2"]);
  });

  it("RF-TAL-17: si aceptó la que estaba a la vista, se anota una sola vez, y repetir el pedido no suma nada", async () => {
    const c = await postulacionCon(db, t);
    const pedido = op();
    const reportar = () =>
      enPersona(db, c.cuenta, () =>
        db.query("select empleo.reportar_desde_postulacion($1, $2, 'discrimina')", [pedido, c.id]),
      );
    await reportar();
    const caso = await casoPendiente(db, c.aviso, "reporte");
    assert.deepEqual(await versiones(db, caso), ["publicada 1"]);
    // El mismo pedido, repetido cuando el negocio ya publicó otra versión.
    await publicar(db, c);
    await reportar();
    assert.deepEqual(await versiones(db, caso), ["publicada 1"]);
  });
});

// ---------------------------------------------------------------------------
// Lo que el equipo lee al abrir el caso
// ---------------------------------------------------------------------------
interface Texto {
  papel: string;
  igualAlDeHoy: boolean;
  puesto: string;
  tareas: string;
  oficio: string;
  pideExperiencia: boolean;
  opciones: Record<string, unknown>[];
}
interface LoQueLee {
  puesto: string;
  tareas: string;
  distrito: string | null;
  avisoHoy: string | null;
  textos: Texto[] | null;
}

/** El caso, como lo abre el equipo. */
const leerCaso = (caso: string) =>
  enEquipo(
    db,
    t,
    async () =>
      (await db.query<{ c: LoQueLee }>("select empleo.leer_caso($1) as c", [caso])).rows[0]
        ?.c as LoQueLee,
  );
/** De cada texto: su papel, sus tareas y si es el de hoy. */
const enBreve = (c: LoQueLee) =>
  c.textos?.map((x) => `${x.papel}: ${x.tareas}${x.igualAlDeHoy ? " (el de hoy)" : ""}`);

const cerrar = (c: Caso, motivo: "termino" | "corregir" = "termino") =>
  enNegocio(db, c.g, () =>
    db.query(
      "select empleo.cerrar_aviso($1, $2, $3, (select a.situacion from empleo.aviso a where a.id = $2))",
      [op(), c.aviso, motivo],
    ),
  );
/** El negocio guarda el aviso con esas tareas y ese sueldo; lo demás, como nació en avisoVisible. */
const guardar = (c: Caso, tareas: string, sueldo = "1300.00") =>
  enNegocio(db, c.g, () =>
    db.query(
      `select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', $4, false, $5::jsonb,
         (select a.version from empleo.aviso a where a.id = $2))`,
      [
        op(),
        c.aviso,
        c.g.local,
        tareas,
        JSON.stringify([
          { sueldo, unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ]),
      ],
    ),
  );
const FRASE = "Traiga 50 soles para su uniforme";
const LIMPIO = "Ayudar en la cocina";
/** El aviso, publicado con la frase por la que lo reportan, y alguien que lo aceptó así. */
async function conLaFrase(): Promise<Caso> {
  const g = await negocioNuevo(db);
  const c = { g, aviso: await avisoVisible(db, g, t), cuenta: "", id: "" };
  await cerrar(c);
  await guardar(c, FRASE);
  await publicar(db, c);
  const cuenta = await personaConPerfil(db);
  return { ...c, cuenta, id: await postularComo(db, cuenta, c.aviso) };
}

describe("RF-TAL-17: el equipo lee lo que se reportó", () => {
  it("RF-TAL-17: cerró y borró la frase, y el caso la muestra", async () => {
    const c = await conLaFrase();
    const caso = await reportado(db, c.aviso);
    assert.deepEqual(enBreve(await leerCaso(caso)), [`publicada: ${FRASE} (el de hoy)`]);
    await cerrar(c);
    await guardar(c, LIMPIO);
    const leido = await leerCaso(caso);
    assert.deepEqual(enBreve(leido), [`publicada: ${FRASE}`]);
    // Lo que ya entregaba sigue siendo el texto de hoy.
    assert.strictEqual(leido.tareas, LIMPIO);
    assert.deepEqual(leido.textos?.[0], {
      papel: "publicada",
      igualAlDeHoy: false,
      puesto: "Ayudante de cocina",
      tareas: FRASE,
      oficio: "cocina",
      pideExperiencia: false,
      opciones: [
        {
          orden: 1,
          sueldo: "1300.00",
          moneda: "XAA",
          unidad: "mes",
          horasPorSemana: 48,
          diasPorSemana: 6,
          personas: 1,
        },
      ],
    });
  });

  it("RF-TAL-17: volvió a publicar limpio, y salen el aceptado y el publicado, también pasado el tope del día", async () => {
    const c = await conLaFrase();
    await cerrar(c, "corregir");
    await guardar(c, LIMPIO);
    await publicar(db, c);
    await conPolitica("talento.reportes_por_aviso_al_dia", 1, async () => {
      const caso = await reportado(db, c.aviso);
      assert.deepEqual(enBreve(await leerCaso(caso)), [`publicada: ${LIMPIO} (el de hoy)`]);
      await reportarDesdePostulacion(db, c);
      assert.deepEqual(enBreve(await leerCaso(caso)), [
        `publicada: ${LIMPIO} (el de hoy)`,
        `aceptada: ${FRASE}`,
      ]);
    });
  });

  it("RF-TAL-17: desestimado el texto limpio, quien aceptó el de antes lo reporta y vuelve a la cola, una sola vez", async () => {
    const c = await conLaFrase();
    await cerrar(c, "corregir");
    await guardar(c, LIMPIO);
    await publicar(db, c);
    const desestimar = (caso: string) =>
      enEquipo(db, t, () => db.query("select empleo.resolver_revision($1, true, null)", [caso]));
    // El motivo de este es el más grave: el de quien postuló no abre otro caso por su gravedad.
    const primero = await reportado(db, c.aviso);
    await desestimar(primero);
    await reportarDesdePostulacion(db, c);
    const segundo = await casoPendiente(db, c.aviso, "reporte");
    assert.notStrictEqual(segundo, primero);
    assert.deepEqual(enBreve(await leerCaso(segundo)), [
      `publicada: ${LIMPIO} (el de hoy)`,
      `aceptada: ${FRASE}`,
    ]);
    assert.deepEqual(await versiones(db, primero), ["publicada 3"]);
    // Leído ese texto y desestimado, repetirlo se suma ahí: no vuelve a la cola cada vez.
    await desestimar(segundo);
    await reportarDesdePostulacion(db, c);
    const pendientes = await db.query(
      "select 1 from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte' and situacion = 'pendiente'",
      [c.aviso],
    );
    assert.lengthOf(pendientes.rows, 0);
  });

  it("RF-TAL-17: un reporte que quedó sin su versión anotada, porque llegó mientras se aplicaba la migración, muestra su texto igual", async () => {
    const c = await conLaFrase();
    const caso = await reportado(db, c.aviso);
    await cerrar(c);
    await guardar(c, LIMPIO);
    await publicar(db, c);
    // Como lo dejaría la función de antes: el reporte, sin su fila en version_del_caso.
    await db.query(
      `insert into control.reporte_de_aviso (id, op_id, aviso_publicado_id, negocio_id, revision_id, motivo_codigo,
                                             origen, numero_de_version, reportado_en)
         select gen_random_uuid(), gen_random_uuid(), r.aviso_publicado_id, r.negocio_id, r.revision_id, r.motivo_codigo,
                r.origen, p.numero_de_version, now()
           from control.reporte_de_aviso r join empleo.aviso_publicado p on p.id = r.aviso_publicado_id
          where r.revision_id = $1`,
      [caso],
    );
    assert.deepEqual(enBreve(await leerCaso(caso)), [
      `publicada: ${LIMPIO} (el de hoy)`,
      `publicada: ${FRASE}`,
    ]);
  });

  it("RF-TAL-17: dos versiones reportadas salen las dos, la más nueva primero", async () => {
    const c = await conLaFrase();
    const caso = await reportado(db, c.aviso);
    await cerrar(c);
    await guardar(c, LIMPIO);
    await publicar(db, c);
    await reportado(db, c.aviso);
    assert.deepEqual(enBreve(await leerCaso(caso)), [
      `publicada: ${LIMPIO} (el de hoy)`,
      `publicada: ${FRASE}`,
    ]);
  });

  it("RF-TAL-17: guardar sin cambiar nada no dice que cambió, ni repite el mismo texto por salir otra vez", async () => {
    const c = await conLaFrase();
    const caso = await reportado(db, c.aviso);
    await cerrar(c);
    // Guardar pone ids nuevos a las opciones, y «1300» es el mismo sueldo que «1300.00».
    await guardar(c, FRASE, "1300");
    assert.deepEqual(enBreve(await leerCaso(caso)), [`publicada: ${FRASE} (el de hoy)`]);
    await publicar(db, c);
    await reportarDesdePostulacion(db, c);
    assert.lengthOf(await versiones(db, caso), 3, "control de la prueba: no hay dos versiones");
    assert.deepEqual(enBreve(await leerCaso(caso)), [`publicada: ${FRASE} (el de hoy)`]);
    // Otro sueldo sí es otro aviso.
    await cerrar(c);
    await guardar(c, FRASE, "1300.50");
    assert.deepEqual(enBreve(await leerCaso(caso)), [`publicada: ${FRASE}`]);
  });

  it("RF-TAL-17: nada dice quién reportó, ni cuántos por versión ni cuándo", async () => {
    const c = await conLaFrase();
    await cerrar(c, "corregir");
    await guardar(c, LIMPIO);
    await publicar(db, c);
    await reportarDesdePostulacion(db, c);
    const caso = await casoPendiente(db, c.aviso, "reporte");
    const uno = await leerCaso(caso);
    // Otro reporte de lo mismo no cambia los textos.
    await reportado(db, c.aviso);
    const dos = await leerCaso(caso);
    assert.lengthOf(dos.textos ?? [], 2);
    assert.deepEqual(dos.textos, uno.textos);
    const claves = [
      "igualAlDeHoy",
      "oficio",
      "opciones",
      "papel",
      "pideExperiencia",
      "puesto",
      "tareas",
    ];
    for (const x of dos.textos ?? []) assert.deepEqual(Object.keys(x).sort(), claves);
    const todo = JSON.stringify(dos);
    const opciones = await db.query<{ id: string }>(
      `select o ->> 'id' as id from empleo.aviso_version v, jsonb_array_elements(v.contenido -> 'opciones') o
        where v.aviso_id = $1`,
      [c.aviso],
    );
    assert.isNotEmpty(opciones.rows);
    for (const oculto of [
      c.cuenta,
      c.id,
      c.g.negocio,
      c.g.local,
      ...opciones.rows.map((f) => f.id),
    ])
      assert.notInclude(todo, oculto);
  });

  it("RF-TAL-17: un caso que no es de un reporte no trae textos ni cómo está el aviso", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const { rows } = await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'primer_aviso'",
      [aviso],
    );
    const leido = await leerCaso(rows[0]?.id as string);
    assert.isNull(leido.avisoHoy);
    assert.isNull(leido.textos);
  });

  it("RF-TAL-17 y RF-TAL-16: con el local olvidado, los textos no traen su distrito ni su dirección", async () => {
    const g = await negocioNuevo(db, {
      nombre: "Bodega de prueba",
      ruc: `ruc-${op()}`,
      direccion: "Jr. Las Flores 123",
    });
    const aviso = await avisoVisible(db, g, t);
    const caso = await reportado(db, aviso);
    await enPersona(db, g.cuenta, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    await enNegocio(db, g, () => db.query("select identidad.olvidar_locales(gen_random_uuid())"));
    const leido = await leerCaso(caso);
    assert.strictEqual(leido.avisoHoy, "cerrado");
    assert.isNull(leido.distrito);
    assert.lengthOf(leido.textos ?? [], 1);
    assert.notMatch(JSON.stringify(leido), /Distrito|Las Flores|XA-01/);
  });
});

describe("RF-TAL-17: el caso dice cómo está el aviso hoy", () => {
  const SITUACIONES: { hoy: string; preparar: (c: Caso, caso: string) => Promise<unknown> }[] = [
    { hoy: "a_la_vista", preparar: async () => {} },
    {
      hoy: "pausado",
      preparar: (c) =>
        enNegocio(db, c.g, () =>
          db.query(
            "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'no_habido', false, 'prueba', clock_timestamp())",
          ),
        ),
    },
    {
      hoy: "vencido",
      preparar: async (c) => {
        for (const tabla of ["aviso", "aviso_publicado"])
          await db.query(
            `update empleo.${tabla} set publicado_en = now() - interval '31 days', vence_en = now() - interval '1 day' where id = $1`,
            [c.aviso],
          );
      },
    },
    { hoy: "cerrado", preparar: (c) => cerrar(c) },
    { hoy: "corrigiendose", preparar: (c) => cerrar(c, "corregir") },
    {
      hoy: "corrigiendose",
      preparar: async (c) => {
        await cerrar(c);
        await guardar(c, LIMPIO);
      },
    },
    {
      hoy: "retirado",
      preparar: (_c, caso) =>
        enEquipo(db, t, () =>
          db.query("select empleo.resolver_revision($1, false, 'no_es_un_trabajo')", [caso]),
        ),
    },
    {
      // Retirado y publicado otra vez: espera la vuelta.
      hoy: "esperando_al_equipo",
      preparar: async (c, caso) => {
        await enEquipo(db, t, () =>
          db.query("select empleo.resolver_revision($1, false, 'no_es_un_trabajo')", [caso]),
        );
        await publicar(db, c);
      },
    },
    {
      // Sin un retiro suyo: se siembra en la tabla (solicitud 1, «dos de las siete casi no pasan»).
      hoy: "no_aprobado",
      preparar: async (c) => {
        await cerrar(c);
        await db.query(
          "update empleo.aviso set situacion = 'rechazado', motivo_del_equipo = 'no_es_un_trabajo' where id = $1",
          [c.aviso],
        );
      },
    },
  ];
  for (const [i, s] of SITUACIONES.entries())
    it(`RF-TAL-17: caso ${i + 1}, ${s.hoy}`, async () => {
      const c = await conLaFrase();
      const caso = await reportado(db, c.aviso);
      await s.preparar(c, caso);
      assert.strictEqual((await leerCaso(caso)).avisoHoy, s.hoy);
    });
});
