// Las columnas con datos de una persona que ya existían sin marca en la base
// real (plan de R21, fila 18 y decisión 12). Marcarlas con SET STATISTICS 0 no
// borra el resumen que ANALYZE ya guardó en pg_statistic, con muestras de lo
// que guardan (BD-17): la migración lo vacía. Comparten esta lista la prueba
// con PGlite (pruebas/marcas-sin-resumen.test.ts) y la de la imagen de
// Supabase
// (aplicaciones/servidor/pruebas/carreras/marcas-sin-resumen-en-supabase.test.ts).
import type { Base } from "../bases.ts";

/** La primera migración que pone estas marcas: lo de antes es la base real de hoy. */
export const PRIMERA_DE_LAS_MARCAS = "20270107090000_el_nombre_del_local_es_personal.sql";

export interface MarcaNueva {
  esquema: string;
  tabla: string;
  columna: string;
  /** Las bases donde existe la columna. */
  bases: readonly Base[];
  /**
   * Filas de prueba con la forma que la tabla tenía antes de la marca. Corre
   * con los disparadores apagados (session_replication_role = replica): solo
   * importa que la columna tenga resumen.
   */
  carga: string;
}

export const MARCAS_NUEVAS: readonly MarcaNueva[] = [
  {
    esquema: "nucleo",
    tabla: "establecimiento",
    columna: "nombre",
    bases: ["talento-comunidad", "gestion"],
    carga: `insert into nucleo.establecimiento
              (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria,
               creado_en, actualizado_en, version)
            select gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'Bodega de Rosa ' || g,
                   'Jr. Las Flores ' || g, 'Comas', 'America/Lima', now(), now(), 1
              from generate_series(1, 50) g`,
  },
  {
    esquema: "empleo",
    tabla: "operacion",
    columna: "huella",
    bases: ["talento-comunidad"],
    carga: `insert into empleo.operacion
              (tenant_id, id, op_id, tipo, resultado_id, huella, creado_en, actualizado_en, version)
            select gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'escribir_mensaje', gen_random_uuid(),
                   encode(sha256(convert_to('Hola, la esperamos el lunes ' || g, 'UTF8')), 'hex'), now(), now(), 1
              from generate_series(1, 50) g`,
  },
  {
    esquema: "empleo",
    tabla: "operacion_de_persona",
    columna: "huella",
    bases: ["talento-comunidad"],
    carga: `insert into empleo.operacion_de_persona
              (id, cuenta_id, op_id, tipo, resultado_id, huella, creado_en, actualizado_en, version)
            select gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'guardar_perfil', gen_random_uuid(),
                   encode(sha256(convert_to('987654' || lpad(g::text, 3, '0'), 'UTF8')), 'hex'), now(), now(), 1
              from generate_series(1, 50) g`,
  },
  {
    esquema: "control",
    tabla: "olvido",
    columna: "resumen",
    bases: ["talento-comunidad"],
    carga: `insert into control.olvido (id, resumen)
            select gen_random_uuid(), encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'hex')
              from generate_series(1, 50) g`,
  },
];

/** Las marcas de una base. */
export const marcasDe = (base: Base): readonly MarcaNueva[] =>
  MARCAS_NUEVAS.filter((m) => m.bases.includes(base));

/** Carga las filas de prueba y deja el resumen de cada tabla en pg_statistic. */
export function sqlDeLaCarga(marcas: readonly MarcaNueva[]): string {
  const tablas = [...new Set(marcas.map((m) => `${m.esquema}.${m.tabla}`))];
  return `begin;
    set local session_replication_role = replica;
    ${marcas.map((m) => `${m.carga};`).join("\n")}
    commit;
    analyze ${tablas.join(", ")};`;
}

/**
 * Lo que dice la base de una columna: cuántas filas tiene en pg_statistic
 * (solo la ve un superusuario), su objetivo de estadísticas, si su
 * comentario la marca y el archivo de su tabla en disco, que cambia si la
 * tabla se reescribe. Parámetros: $1 la tabla con su esquema, $2 la columna.
 */
export const SQL_DE_LA_COLUMNA = `
  select (select count(*)::int from pg_catalog.pg_statistic s
           where s.starelid = a.attrelid and s.staattnum = a.attnum) as resumenes,
         a.attstattarget as estadisticas,
         coalesce(pg_catalog.col_description(a.attrelid, a.attnum), '') ~ '^\\[(personal|sensible)\\]' as marcada,
         pg_catalog.pg_relation_filenode(a.attrelid)::text as archivo
    from pg_catalog.pg_attribute a
   where a.attrelid = ($1)::regclass and a.attname = $2 and not a.attisdropped`;

export interface EstadoDeLaColumna {
  resumenes: number;
  estadisticas: number | null;
  marcada: boolean;
  archivo: string;
}
