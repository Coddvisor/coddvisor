// Revisión de base de 20261213090000_minimo_con_dias_por_semana.sql
// (RF-TAL-03), con el camino real: migraciones en dos tiempos, publicar con la
// puerta de antes y aprobar con la de ahora. Corre con PGlite 0.4
// (PostgreSQL 17) y cambia a coddvisor_app para todo lo que hace la
// aplicación; el equipo entra con su portero.
import { PGlite } from "@electric-sql/pglite";
import { assert, describe, it } from "vitest";
import { aplicarMigraciones, listarMigraciones } from "../publico.ts";
import { crearMigrador, MIGRADOR } from "./apoyo.ts";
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

/** El primer aviso del negocio, guardado y publicado: espera al equipo. */
async function aLaCola(
  db: PGlite,
  g: Negocio,
  opciones: unknown[],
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
    return (
      await db.query<{ s: string }>("select empleo.publicar_aviso($1, $2) as s", [
        crypto.randomUUID(),
        aviso,
      ])
    ).rows[0]?.s;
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
    const todas = await listarMigraciones();
    const db = await PGlite.create();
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
    const { aviso, revision } = await aLaCola(db, g, [
      { sueldo: "4.17", unidad: "hora", horasPorSemana: 40, personas: 1 },
    ]);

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
