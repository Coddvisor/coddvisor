// Revisión de base de 20261213090000_minimo_con_dias_por_semana.sql
// (RF-TAL-03), con el camino real: migraciones en dos tiempos, publicar con la
// puerta de antes y aprobar con la de ahora. Corre con PGlite 0.4
// (PostgreSQL 17) y cambia a coddvisor_app para todo lo que hace la
// aplicación; el equipo entra con su portero.
import type { PGlite } from "@electric-sql/pglite";
import { assert, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe } from "../publico.ts";
import {
  baseMigrada,
  baseVacia,
  crearMigrador,
  MIGRADOR,
  MIRAR_RAZONES_SOCIALES,
} from "./apoyo.ts";
import {
  type Equipo,
  enEquipo,
  enNegocio,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

const ESTA = "20261213090000_minimo_con_dias_por_semana.sql";

/** XA con lo que la regla de la semana lee, como el Perú y con su mínimo de 1000. */
async function sembrarSemana(db: PGlite): Promise<void> {
  await db.exec(`
    insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente) values
      ('XA', 'laboral.sueldo_minimo.por_unidad.hora', '2000-01-01', 'fraccion', '1/240', null, 'norma de prueba'),
      ('XA', 'laboral.sueldo_minimo.por_unidad.semana', '2000-01-01', 'fraccion', '7/30', null, 'norma de prueba'),
      ('XA', 'laboral.sueldo_minimo.completo_desde_horas_al_dia', '2000-01-01', 'entero', '4', null, 'norma de prueba'),
      ('XA', 'laboral.semana_laboral.dias_minimos', '2000-01-01', 'entero', '5', null, 'norma de prueba'),
      ('XA', 'laboral.semana_laboral.dias_maximos', '2000-01-01', 'entero', '6', null, 'norma de prueba'),
      ('XA', 'laboral.descanso_semanal.jornadas_pagadas', '2000-01-01', 'entero', '1', null, 'norma de prueba')
      on conflict do nothing;
  `);
}

/** Publicar con la puerta de antes de 20261214090000 (dos entradas) o con la de ahora, desde lo que hay. */
const PUBLICAR_ANTES = "select empleo.publicar_aviso($1, $2) as s";
const PUBLICAR =
  "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2)) as s";

/** El primer aviso del negocio, guardado y publicado: espera al equipo. */
async function aLaCola(
  db: PGlite,
  g: Negocio,
  opciones: unknown[],
  publicar = PUBLICAR,
): Promise<{ aviso: string; revision: string }> {
  const aviso = crypto.randomUUID();
  const s = await enNegocio(db, g, async () => {
    await db.query(
      "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
    );
    await db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
      [crypto.randomUUID(), aviso, g.local, JSON.stringify(opciones)],
    );
    return (await db.query<{ s: string }>(publicar, [crypto.randomUUID(), aviso])).rows[0]?.s;
  });
  assert.strictEqual(s, "en_revision", "el primer aviso del negocio espera al equipo");
  const revision = (
    await db.query<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
      [aviso],
    )
  ).rows[0]?.id as string;
  return { aviso, revision };
}

/** El equipo aprueba el caso. Si la base lo frena, devuelve su código y no sale nada. */
async function aprobar(db: PGlite, t: Equipo, revision: string): Promise<string | null> {
  await db.exec(MIRAR_RAZONES_SOCIALES);
  try {
    await enEquipo(db, t, () =>
      db.query("select empleo.resolver_revision($1, true, null)", [revision]),
    );
    return null;
  } catch (e) {
    return (e as { code?: string }).code ?? String(e);
  }
}

describe("20261213090000: lo público después de la migración", () => {
  // Un aviso que entró a la cola del equipo con publicar_aviso de antes (sin
  // días) no puede salir a lo público después de la migración sin sus días y
  // sin pasar la regla de la semana: la copia pública exige los días. S/ 4.17 la hora pasa la conversión por
  // unidad (4.17 × 240 ≥ 1000), pero con 40 horas queda debajo del mes con
  // cualquier semana: con 5 días, 4.17 × 40 × 6 × 30 = 30 024 < 1000 × 7 × 5;
  // con 6, 4.17 × 40 × 7 × 30 = 35 028 < 1000 × 7 × 6.
  it("RF-TAL-03: un aviso que esperaba al equipo antes de la migración no sale a lo público sin sus días por semana", async () => {
    const todas = await migracionesDe("talento-comunidad");
    const db = await baseVacia();
    await crearMigrador(db);
    await aplicarMigraciones(
      (sql) => db.exec(sql),
      todas.filter((m) => m.nombre < ESTA),
      MIGRADOR,
    );
    await sembrarTalento(db);
    await sembrarSemana(db);
    const g = await negocioNuevo(db);
    const t = await equipo(db);
    const { aviso, revision } = await aLaCola(
      db,
      g,
      [{ sueldo: "4.17", unidad: "hora", horasPorSemana: 40, personas: 1 }],
      PUBLICAR_ANTES,
    );

    await aplicarMigraciones(
      (sql) => db.exec(sql),
      todas.filter((m) => m.nombre >= ESTA),
      MIGRADOR,
    );
    await aprobar(db, t, revision);

    const sinDias = (
      await db.query<{ n: number }>(
        `select count(*)::int as n from empleo.opcion_publicada
          where aviso_publicado_id = $1 and estado = 'activo' and dias_por_semana is null`,
        [aviso],
      )
    ).rows[0]?.n;
    assert.strictEqual(
      sinDias,
      0,
      "la aprobación del equipo sacó a lo público, después de la migración, una opción sin días por semana que nadie revisó con la regla de la semana",
    );
  }, 180_000);
});

describe("Anterior a esta migración: la aprobación del equipo no mira el mínimo de ese día", () => {
  // Hueco conocido, anterior a esta migración (revisión de base del
  // 8-dic-2026): la regla del mínimo vive solo en publicar_aviso, pero a lo
  // público se llega también por la aprobación del equipo (resolver_revision →
  // exponer_aviso) y al reanudar un aviso pausado. Un aviso que entra a la
  // cola con el mínimo de un día y se aprueba el día en que rige el siguiente
  // sale a lo público debajo del mínimo. Aquí el aumento se anota después de
  // publicar, con fecha de hoy: es lo mismo que publicar la víspera y aprobar
  // el día del aumento, sin mover el reloj. Marcada «fails» hasta que se
  // cierre: cuando la aprobación revise el mínimo, esta prueba avisa y se le
  // quita la marca.
  it.fails("RF-TAL-03: si el mínimo sube mientras el aviso espera al equipo, aprobarlo no lo deja visible debajo del mínimo nuevo", async () => {
    const db = await baseMigrada();
    await sembrarTalento(db);
    await sembrarSemana(db);
    const g = await negocioNuevo(db);
    const t = await equipo(db);
    const { aviso, revision } = await aLaCola(db, g, [
      { sueldo: "1000.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ]);
    await db.query(
      `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
       values ('XA', 'laboral.sueldo_minimo.mensual', (now() at time zone 'UTC')::date, 'importe', '1100', 'XAA', 'norma de prueba: el aumento')`,
    );

    await aprobar(db, t, revision);

    const debajo = (
      await db.query<{ n: number }>(
        `select count(*)::int as n
           from empleo.opcion_publicada o join empleo.aviso_publicado p on p.id = o.aviso_publicado_id
          where p.id = $1 and p.situacion = 'visible' and p.estado = 'activo' and o.estado = 'activo'
            and o.sueldo < 1100`,
        [aviso],
      )
    ).rows[0]?.n;
    assert.strictEqual(
      debajo,
      0,
      "la aprobación del equipo dejó visible una opción de 1000 al mes con un mínimo vigente de 1100",
    );
  }, 60_000);
});
