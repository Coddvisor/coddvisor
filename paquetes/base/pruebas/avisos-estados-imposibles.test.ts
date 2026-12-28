// Revisión adversaria de R2 (ola 5): estados imposibles del aviso y de la cola
// del equipo, provocados solo con las puertas públicas de empleo. Cada prueba
// nombra el requerimiento que rompe. Corre con PGlite y coddvisor_app.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  baseMigrada,
  codigoDeError,
  comoRol,
  cuentaDePrueba,
  MIRAR_RAZONES_SOCIALES,
} from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");
const opciones = (sueldo = "1300.00") =>
  JSON.stringify([{ sueldo, unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 }]);

interface Negocio {
  negocio: string;
  cuenta: string;
  local: string;
}
interface Equipo {
  cuenta: string;
  sesion: string;
}

async function sembrar(db: PGlite): Promise<void> {
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
  await db.exec(`
    insert into nucleo.moneda (codigo, simbolo, decimales) values ('XAA', 'A', 2) on conflict do nothing;
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values
      ('XA', 'laboral.sueldo_minimo.mensual', '2000-01-01', 'importe', '1000', 'XAA', 'norma de prueba'),
      ('XA', 'laboral.sueldo_minimo.por_unidad.mes', '2000-01-01', 'fraccion', '1/1', null, 'norma de prueba');
  `);
}

async function negocioNuevo(db: PGlite): Promise<Negocio> {
  const cuenta = await cuentaDePrueba(db);
  await db.exec("begin");
  await comoRol(db, "coddvisor_app");
  await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
  const negocio = (
    await db.query<{ n: string }>(
      "select identidad.abrir_negocio($1, 'N', 'ruc-' || gen_random_uuid(), 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as n",
      [crypto.randomUUID()],
    )
  ).rows[0]?.n as string;
  await db.exec("commit");
  const local = (
    await db.query<{ id: string }>("select id from nucleo.establecimiento where tenant_id = $1", [
      negocio,
    ])
  ).rows[0]?.id as string;
  return { negocio, cuenta, local };
}

async function enNegocio<T>(db: PGlite, g: Negocio, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
      LLAVE,
      g.cuenta,
      g.negocio,
    ]);
    assert.isTrue(r.rows[0]?.ok, "el portero no abrió el negocio");
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

async function enEquipo<T>(db: PGlite, t: Equipo, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

const guardar = (db: PGlite, g: Negocio, id: string, puesto: string, ops = opciones()) =>
  db.query(
    "select empleo.guardar_aviso($1, $2, $3, 'cocina', $4, 'Tareas', false, $5::jsonb, (select a.version from empleo.aviso a where a.id = $2))",
    [crypto.randomUUID(), id, g.local, puesto, ops],
  );
const publicar = async (db: PGlite, id: string) =>
  (
    await db.query<{ s: string }>(
      "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s",
      [crypto.randomUUID(), id],
    )
  ).rows[0]?.s;
const cerrar = (db: PGlite, id: string) =>
  db.query(
    "select empleo.cerrar_aviso($1, $2, 'termino', (select a.situacion from empleo.aviso a where a.id = $2))",
    [crypto.randomUUID(), id],
  );
const ruc = (db: PGlite, situacion: string) =>
  db.query(
    "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', clock_timestamp())",
    [situacion],
  );

async function equipo(db: PGlite): Promise<Equipo> {
  const cuenta = await cuentaDePrueba(db);
  const sesion = crypto.randomUUID();
  await db.query(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
    [cuenta],
  );
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
    [sesion, cuenta, resumen(sesion)],
  );
  await db.query(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [cuenta, sesion],
  );
  return { cuenta, sesion };
}

const casoPendiente = async (db: PGlite, aviso: string) =>
  (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
      [aviso],
    )
  ).rows[0]?.id;

async function aprobar(db: PGlite, t: Equipo, aviso: string): Promise<void> {
  const rev = await casoPendiente(db, aviso);
  assert.isDefined(rev, "el aviso no está en la cola");
  await db.exec(MIRAR_RAZONES_SOCIALES);
  await enEquipo(db, t, () => db.query("select empleo.resolver_revision($1, true, null)", [rev]));
}

/** Un aviso publicado, aprobado por el equipo y luego pausado por el RUC. */
async function avisoPausado(db: PGlite, g: Negocio, t: Equipo): Promise<string> {
  const id = crypto.randomUUID();
  const s = await enNegocio(db, g, async () => {
    await ruc(db, "activo_y_habido");
    await guardar(db, g, id, "Ayudante de cocina");
    return publicar(db, id);
  });
  assert.strictEqual(s, "en_revision");
  await aprobar(db, t, id);
  await enNegocio(db, g, () => ruc(db, "no_habido"));
  const sit = (
    await db.query<{ s: string }>("select situacion as s from empleo.aviso where id = $1", [id])
  ).rows[0]?.s;
  assert.strictEqual(sit, "pausado");
  return id;
}

const SQL_GUARDAR =
  "select empleo.guardar_aviso($1, $2, $3, 'cocina', $4, 'Tareas', false, $5::jsonb, (select a.version from empleo.aviso a where a.id = $2))";
/** Intenta cambiar el aviso y devuelve el código de error, o null si lo aceptó. */
const intentarGuardar = (db: PGlite, g: Negocio, id: string, puesto: string, ops: string) =>
  codigoDeError(db, SQL_GUARDAR, [crypto.randomUUID(), id, g.local, puesto, ops]);

describe("empleo: estados imposibles del aviso", () => {
  let db: PGlite;
  let t: Equipo;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrar(db);
    t = await equipo(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-03: un aviso pausado y cambiado no vuelve a 'publicado' con un sueldo bajo el mínimo", async () => {
    const g = await negocioNuevo(db);
    const id = await avisoPausado(db, g, t);
    // Un aviso pausado no se cambia (CV045), o, si se cambiara, publicar revisaría sus opciones.
    const [alGuardar, codigo] = await enNegocio(db, g, async () => {
      const c = await intentarGuardar(db, g, id, "Ayudante de cocina", opciones("1.00"));
      await ruc(db, "activo_y_habido");
      return [
        c,
        await codigoDeError(
          db,
          "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
          [crypto.randomUUID(), id],
        ),
      ] as const;
    });
    const fila = (
      await db.query<{ situacion: string; sueldo: string }>(
        `select a.situacion, o.sueldo::text as sueldo from empleo.aviso a
           join empleo.aviso_opcion o on o.tenant_id = a.tenant_id and o.aviso_id = a.id and o.estado = 'activo'
         where a.id = $1`,
        [id],
      )
    ).rows[0];
    assert.isTrue(
      alGuardar === "CV045" || codigo === "CV049",
      `publicar aceptó (${codigo ?? "sin error"}): el aviso quedó '${fila?.situacion}' con una opción de ${fila?.sueldo}, bajo el mínimo de 1000`,
    );
    assert.isFalse(
      fila?.situacion === "publicado" && fila.sueldo === "1.00",
      "el aviso quedó publicado bajo el mínimo",
    );
  });

  it("RF-TAL-03: un aviso pausado y cambiado a cero opciones no vuelve a 'publicado'", async () => {
    const g = await negocioNuevo(db);
    const id = await avisoPausado(db, g, t);
    const [alGuardar, codigo] = await enNegocio(db, g, async () => {
      const c = await intentarGuardar(db, g, id, "Ayudante de cocina", "[]");
      await ruc(db, "activo_y_habido");
      return [
        c,
        await codigoDeError(
          db,
          "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
          [crypto.randomUUID(), id],
        ),
      ] as const;
    });
    const vivas = (
      await db.query<{ n: string }>(
        "select count(*) as n from empleo.aviso_opcion where aviso_id = $1 and estado = 'activo'",
        [id],
      )
    ).rows[0]?.n;
    assert.isTrue(
      alGuardar === "CV045" || codigo === "CV048",
      `publicar aceptó un aviso sin opciones (${codigo ?? "sin error"})`,
    );
    assert.notStrictEqual(vivas, "0", "el aviso quedó sin opciones");
  });

  it("RF-TAL-07: al reanudar un aviso pausado y cambiado, lo público coincide con el aviso publicado", async () => {
    const g = await negocioNuevo(db);
    const id = await avisoPausado(db, g, t);
    const s = await enNegocio(db, g, async () => {
      await intentarGuardar(db, g, id, "Puesto nuevo nunca expuesto", opciones("1500.00"));
      await ruc(db, "activo_y_habido");
      return publicar(db, id);
    });
    assert.strictEqual(s, "publicado");
    const r = (
      await db.query<{
        vivo: string;
        publico: string;
        situacion: string;
        ops_vivas: string;
        ops_publicas: string;
      }>(
        `select a.puesto as vivo, p.puesto as publico, p.situacion,
           (select string_agg(o.id::text, ',' order by o.id) from empleo.aviso_opcion o
              where o.aviso_id = a.id and o.estado = 'activo') as ops_vivas,
           (select string_agg(q.id::text, ',' order by q.id) from empleo.opcion_publicada q
              where q.aviso_publicado_id = a.id and q.estado = 'activo') as ops_publicas
         from empleo.aviso a join empleo.aviso_publicado p on p.id = a.id where a.id = $1`,
        [id],
      )
    ).rows[0];
    assert.strictEqual(r?.situacion, "visible");
    assert.strictEqual(
      r?.publico,
      r?.vivo,
      "el aviso dice 'publicado' con un puesto y lo público muestra otro",
    );
    assert.strictEqual(
      r?.ops_publicas,
      r?.ops_vivas,
      "lo público muestra opciones que el aviso ya eliminó",
    );
  });

  it("RF-TAL-06: cerrar un aviso que espera al equipo no deja su caso abierto en la cola", async () => {
    const g = await negocioNuevo(db);
    const id = crypto.randomUUID();
    await enNegocio(db, g, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, g, id, "Ayudante de cocina");
      assert.strictEqual(await publicar(db, id), "en_revision");
      await cerrar(db, id);
    });
    const sit = (
      await db.query<{ s: string }>("select situacion as s from empleo.aviso where id = $1", [id])
    ).rows[0]?.s;
    assert.strictEqual(sit, "cerrado");
    assert.isUndefined(
      await casoPendiente(db, id),
      "el aviso está cerrado y su caso sigue pendiente en la cola del equipo",
    );
  });

  it("RF-TAL-06: un aviso cerrado mientras esperaba al equipo, cambiado y publicado otra vez, no choca con su caso viejo", async () => {
    const g = await negocioNuevo(db);
    const id = crypto.randomUUID();
    const codigo = await enNegocio(db, g, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, g, id, "Ayudante de cocina");
      await publicar(db, id);
      await cerrar(db, id);
      await guardar(db, g, id, "Ayudante de cocina, corregido");
      return codigoDeError(
        db,
        "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), id],
      );
    });
    assert.isFalse(
      codigo === "23505",
      "publicar otra vez falla con un choque de índice (23505), no con un error del negocio: el caso viejo pendiente lo bloquea",
    );
  });

  it("RF-TAL-06: lo que sale al público primero es lo que leyó el equipo, no un cambio posterior a su lectura", async () => {
    const g = await negocioNuevo(db);
    const id = crypto.randomUUID();
    await enNegocio(db, g, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, g, id, "Ayudante de cocina");
      assert.strictEqual(await publicar(db, id), "en_revision");
    });
    const rev = (await casoPendiente(db, id)) as string;
    // El equipo lee el caso.
    const leido = await enEquipo(
      db,
      t,
      async () =>
        (await db.query<{ c: { puesto: string } }>("select empleo.leer_caso($1) as c", [rev]))
          .rows[0]?.c,
    );
    assert.strictEqual(leido?.puesto, "Ayudante de cocina");
    // El negocio cierra el aviso, lo cambia y lo deja en borrador; el caso sigue pendiente.
    await enNegocio(db, g, async () => {
      await cerrar(db, id);
      await guardar(db, g, id, "Contenido que el equipo nunca leyó");
    });
    // El equipo aprueba lo que leyó: el caso ya se retiró al cerrar el aviso (CV054).
    await enEquipo(db, t, () =>
      codigoDeError(db, "select empleo.resolver_revision($1, true, null)", [rev]),
    );
    // El negocio publica: sale directo, sin cola.
    const s = await enNegocio(db, g, () => publicar(db, id));
    const publico = (
      await db.query<{ puesto: string; situacion: string }>(
        "select puesto, situacion from empleo.aviso_publicado where id = $1",
        [id],
      )
    ).rows[0];
    assert.isFalse(
      s === "publicado" && publico?.situacion === "visible" && publico.puesto !== leido?.puesto,
      `salió al público '${publico?.puesto}' sin pasar por el equipo, que leyó y aprobó '${leido?.puesto}'`,
    );
  });

  /** Un aviso publicado y aprobado por el equipo: su cara pública, visible. */
  async function avisoVisible(g: Negocio): Promise<string> {
    const id = crypto.randomUUID();
    await enNegocio(db, g, async () => {
      await ruc(db, "activo_y_habido");
      await guardar(db, g, id, "Ayudante de cocina");
      assert.strictEqual(await publicar(db, id), "en_revision");
    });
    await aprobar(db, t, id);
    return id;
  }

  // R8, T10: el plazo para corregir vive en la cara pública y solo tiene
  // sentido mientras está cerrada, dentro de las fechas del aviso.
  it("RF-TAL-23: un aviso visible no tiene plazo para corregir", async () => {
    const g = await negocioNuevo(db);
    const id = await avisoVisible(g);
    const codigo = await codigoDeErrorEnTransaccion(
      "update empleo.aviso_publicado set corregir_hasta = now() + interval '1 day' where id = $1",
      [id],
    );
    assert.strictEqual(
      codigo,
      "23514",
      "la base aceptó un plazo para corregir en un aviso visible",
    );
  });

  it("RF-TAL-23: el plazo para corregir no pasa del vencimiento del aviso", async () => {
    const g = await negocioNuevo(db);
    const id = await avisoVisible(g);
    const despues = await codigoDeErrorEnTransaccion(
      "update empleo.aviso_publicado set situacion = 'cerrado', corregir_hasta = vence_en + interval '1 day' where id = $1",
      [id],
    );
    assert.strictEqual(despues, "23514", "la base aceptó un plazo que pasa del vencimiento");
    const dentro = await codigoDeErrorEnTransaccion(
      "update empleo.aviso_publicado set situacion = 'cerrado', corregir_hasta = vence_en where id = $1",
      [id],
    );
    assert.isNull(dentro, "la base rechazó un plazo que termina el día del vencimiento");
  });

  // R34, T4: un aviso retirado no vuelve sin la aprobación del equipo ni queda
  // con nada por decidir. Se escribe directo en la tabla, como lo haría un
  // camino nuevo que se olvidara de una de estas reglas.
  /** Alguien sin cuenta reporta el aviso a la vista. Devuelve el caso. */
  async function reportado(aviso: string): Promise<string> {
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    await db.query("select empleo.reportar_aviso($1, $2, 'posible_trata')", [
      crypto.randomUUID(),
      aviso,
    ]);
    await db.exec("commit");
    return (await casoPendiente(db, aviso)) as string;
  }
  /** Un aviso que el equipo retiró, y su caso. */
  async function retirado(g: Negocio): Promise<{ aviso: string; caso: string }> {
    const aviso = await avisoVisible(g);
    const caso = await reportado(aviso);
    await enEquipo(db, t, () =>
      db.query("select empleo.resolver_revision($1, false, 'no_es_un_trabajo')", [caso]),
    );
    return { aviso, caso };
  }
  const NUEVO_CASO =
    "insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada) values (gen_random_uuid(), $1, $2, $3)";
  /** Un retiro escrito a mano: solo el caso, como un camino nuevo que se olvidara del aviso. */
  const NUEVO_RETIRO = `insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada,
      situacion, motivo_codigo, resuelto_por, resuelto_en, numero_de_version_retirada)
    values (gen_random_uuid(), $1, $2, 'reporte', 'retirada_por_el_equipo', 'no_es_un_trabajo', $3, now(), $4)`;
  const RETIRAR_EL_CASO = `update control.revision_del_equipo set situacion = 'retirada_por_el_equipo',
      motivo_codigo = 'no_es_un_trabajo', resuelto_por = $2, resuelto_en = now(), numero_de_version_retirada = $3
    where id = $1`;

  it("RF-TAL-17: un aviso retirado no tiene un reporte por decidir, ni nuevo ni uno viejo que se reactiva", async () => {
    const g = await negocioNuevo(db);
    const { aviso } = await retirado(g);
    assert.strictEqual(
      await codigoDeErrorEnTransaccion(NUEVO_CASO, [g.negocio, aviso, "reporte"]),
      "23514",
      "la base aceptó un reporte pendiente de un aviso retirado",
    );
    // Su vuelta sí espera al equipo.
    assert.isNull(
      await codigoDeErrorEnTransaccion(NUEVO_CASO, [g.negocio, aviso, "aviso_retirado"]),
    );
    // Inactivo no está en la cola; activarlo sería lo mismo que abrirlo.
    const dormido = crypto.randomUUID();
    await db.query(
      "insert into control.revision_del_equipo (id, negocio_id, aviso_id, motivo_de_entrada, estado) values ($1, $2, $3, 'reporte', 'inactivo')",
      [dormido, g.negocio, aviso],
    );
    assert.strictEqual(
      await codigoDeErrorEnTransaccion(
        "update control.revision_del_equipo set estado = 'activo' where id = $1",
        [dormido],
      ),
      "23514",
      "la base reactivó un reporte pendiente de un aviso retirado",
    );
  });

  it("RF-TAL-17: un aviso no se retira si le queda otro caso por decidir", async () => {
    for (const motivo of ["primer_aviso", "aviso_retirado"]) {
      const g = await negocioNuevo(db);
      const aviso = await avisoVisible(g);
      const caso = await reportado(aviso);
      await enNegocio(db, g, () => cerrar(db, aviso));
      assert.isNull(
        await codigoDeErrorEnTransaccion(RETIRAR_EL_CASO, [caso, t.cuenta, 1]),
        "control: cerrado y sin otro caso, sí",
      );
      await db.query(NUEVO_CASO, [g.negocio, aviso, motivo]);
      assert.strictEqual(
        await codigoDeErrorEnTransaccion(RETIRAR_EL_CASO, [caso, t.cuenta, 1]),
        "23514",
        `la base retiró un aviso con un caso ${motivo} pendiente`,
      );
      // Y un reporte pendiente frena un retiro que entra por otro lado.
      assert.strictEqual(
        await codigoDeErrorEnTransaccion(NUEVO_RETIRO, [g.negocio, aviso, t.cuenta, 1]),
        "23514",
      );
    }
  });

  it("RF-TAL-17: un caso no pasa a retirado con el aviso a la vista, con su plazo por venir o con otra versión", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(g);
    const caso = await reportado(aviso);
    const retirar = (version = 1) =>
      codigoDeErrorEnTransaccion(RETIRAR_EL_CASO, [caso, t.cuenta, version]);
    assert.strictEqual(
      await retirar(),
      "23514",
      "la base retiró el caso y dejó el aviso publicado",
    );
    await enNegocio(db, g, () =>
      db.query("select empleo.cerrar_aviso($1, $2, 'corregir', 'publicado')", [
        crypto.randomUUID(),
        aviso,
      ]),
    );
    assert.strictEqual(await retirar(), "23514", "la base lo retiró con el plazo para corregir");
    await enNegocio(db, g, () => cerrar(db, aviso));
    assert.strictEqual(await retirar(2), "23514", "la base retiró una versión que no salió");
    assert.isNull(await retirar());
  });

  it("RF-TAL-17: la misma versión de un aviso no se retira dos veces", async () => {
    const g = await negocioNuevo(db);
    const { aviso } = await retirado(g);
    assert.strictEqual(
      await codigoDeErrorEnTransaccion(NUEVO_RETIRO, [g.negocio, aviso, t.cuenta, 1]),
      "23505",
    );
  });

  it("RF-TAL-17 y RF-TAL-23: la cara pública de un aviso retirado no vuelve a la vista ni conserva un plazo", async () => {
    const g = await negocioNuevo(db);
    const { aviso } = await retirado(g);
    const cambiar = (cambio: string) =>
      codigoDeErrorEnTransaccion(`update empleo.aviso_publicado set ${cambio} where id = $1`, [
        aviso,
      ]);
    assert.strictEqual(await cambiar("situacion = 'visible'"), "23514");
    assert.strictEqual(await cambiar("situacion = 'pausado'"), "23514");
    assert.strictEqual(await cambiar("corregir_hasta = now() + interval '1 day'"), "23514");
    // Con una versión nueva ya no es lo retirado: así vuelve cuando el equipo lo aprueba.
    assert.isNull(await cambiar("situacion = 'visible', numero_de_version = 2"));
    // Y lo que hace el trabajo que vacía no se frena.
    assert.isNull(await cambiar("vaciado_en = now()"));
  });

  it("RF-TAL-17: al restaurar una copia, un retiro viejo entra después de un reporte de una versión nueva", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(g);
    // Renovado: a la vista está la versión 2, y alguien la reporta.
    assert.strictEqual(await enNegocio(db, g, () => publicar(db, aviso)), "publicado");
    await reportado(aviso);
    const viejo = [g.negocio, aviso, t.cuenta, 1];
    assert.strictEqual(await codigoDeErrorEnTransaccion(NUEVO_RETIRO, viejo), "23514");
    await db.exec("begin; set local session_replication_role = replica;");
    try {
      assert.isNull(
        await codigoDeError(db, NUEVO_RETIRO, viejo),
        "la copia no se podría restaurar",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-17 y RF-TAL-20: en una sesión que apaga los disparadores comunes, lo retirado tampoco vuelve, no se retira a medias y cerrar dice cuándo", async () => {
    const { aviso } = await retirado(await negocioNuevo(db));
    const otro = await avisoVisible(await negocioNuevo(db));
    const caso = await reportado(otro);
    await db.exec("begin; set local session_replication_role = replica;");
    try {
      assert.strictEqual(
        await codigoDeError(
          db,
          "update empleo.aviso_publicado set situacion = 'visible' where id = $1",
          [aviso],
        ),
        "23514",
        "retirado_no_vuelve no está siempre encendido",
      );
      assert.strictEqual(
        await codigoDeError(db, RETIRAR_EL_CASO, [caso, t.cuenta, 1]),
        "23514",
        "retiro_sin_pendientes no está siempre encendido",
      );
      // Sin su disparador, la regla de la tabla rechazaría este cierre.
      assert.isNull(
        await codigoDeError(
          db,
          "update empleo.aviso_publicado set situacion = 'cerrado' where id = $1",
          [otro],
        ),
        "cerrado_en_al_cambiar no está siempre encendido",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  /** Corre una sentencia como dueño de la base en una transacción que se deshace, y devuelve su código de error. */
  async function codigoDeErrorEnTransaccion(sql: string, params: unknown[]) {
    await db.exec("begin");
    try {
      return await codigoDeError(db, sql, params);
    } finally {
      await db.exec("rollback");
    }
  }
});
