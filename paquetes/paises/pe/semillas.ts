// Lo que el Perú pone en los catálogos de la base: su moneda, sus parámetros
// legales, cada uno con su norma y la fecha desde la que rige, y los medios de
// cobro con que nace un negocio (03, «Nada fijo en el código»; skill
// dinero-y-leyes). Ninguna fila de un país vive en una
// migración (05, regla 5): las siembra este paquete, con quien migra, y se
// puede repetir sin daño.

import { sembrarDistritos } from "./distritos.ts";
import { DIAS_DE_VIGENCIA_DEL_PADRON } from "./padron.ts";

export const PAIS = "PE";
export const ZONA_HORARIA = "America/Lima";

export interface Moneda {
  readonly codigo: string;
  readonly simbolo: string;
  readonly decimales: number;
}

export interface ParametroLegal {
  readonly clave: string;
  /** Primer día en que rige, en la fecha del país. */
  readonly vigenteDesde: string;
  readonly tipo: "importe" | "fraccion" | "entero" | "texto";
  readonly valor: string;
  readonly monedaCodigo?: string;
  readonly normaFuente: string;
}

// biome-ignore lint/plugin/vf-05: el paquete del país es donde vive su moneda como dato; de aquí la siembra en nucleo.moneda
const MONEDA_DEL_PAIS: Moneda = { codigo: "PEN", simbolo: "S/", decimales: 2 };

export const MONEDAS: readonly Moneda[] = [MONEDA_DEL_PAIS];

/**
 * El sueldo mínimo (la remuneración mínima vital) y cómo se lleva a cada
 * unidad de pago. La conversión es una fracción exacta del mínimo mensual:
 * el día es la treintava parte, la hora la octava parte del día y la semana
 * siete días. La confirma el abogado antes de abrir (talento.md). Un mínimo
 * nuevo entra como otra fila con su fecha y su norma, cuando se publique, sin
 * tocar la anterior: lo calculado antes sigue saliendo igual.
 */
export const PARAMETROS: readonly ParametroLegal[] = [
  {
    clave: "laboral.sueldo_minimo.mensual",
    vigenteDesde: "2025-01-01",
    tipo: "importe",
    valor: "1130",
    monedaCodigo: "PEN",
    normaFuente: "DS 006-2024-TR",
  },
  // El primer tramo del aumento. El segundo, hasta S/ 1,300, lo fija otro
  // decreto del primer semestre de 2027: entra cuando se publique.
  {
    clave: "laboral.sueldo_minimo.mensual",
    vigenteDesde: "2026-10-01",
    tipo: "importe",
    valor: "1230",
    monedaCodigo: "PEN",
    normaFuente: "DS 015-2026-TR, art. 1",
  },
  ...(
    [
      ["mes", "1/1"],
      ["semana", "7/30"],
      ["dia", "1/30"],
      ["hora", "1/240"],
    ] as const
  ).map(([unidad, fraccion]) => ({
    clave: `laboral.sueldo_minimo.por_unidad.${unidad}`,
    vigenteDesde: "1993-12-31",
    tipo: "fraccion" as const,
    valor: fraccion,
    normaFuente:
      "Constitución, art. 25 (jornada de 8 horas) y mes de 30 días para la remuneración diaria; por confirmar con el abogado",
  })),
  // RF-TAL-03: con un promedio de 4 horas o más al día, lo que se gana en la
  // semana, llevado al mes con la fracción de la semana, no baja del mínimo
  // mensual. El promedio son las horas por semana entre los días por semana
  // de la opción. Con menos, rige solo la conversión por unidad.
  {
    clave: "laboral.sueldo_minimo.completo_desde_horas_al_dia",
    vigenteDesde: "1993-12-31",
    tipo: "entero",
    valor: "4",
    normaFuente:
      "Tribunal de SUNAFIL, resolución 942-2022, y Casación 18749-2016 (con 4 horas o más al día en promedio corresponde el mínimo completo); misma fecha de referencia que la conversión por unidad; por confirmar con el abogado",
  },
  // RF-TAL-03: el promedio del día divide las horas de la semana entre 5 o 6
  // días, los de la semana laboral de la empresa, no los que trabaja la
  // persona. Coddvisor no sabe la semana de la empresa: con 6 días o más en
  // la opción usa 6; con menos, 5, que protege a la persona (el mínimo
  // completo empieza en 20 horas por semana en vez de 24).
  {
    clave: "laboral.semana_laboral.dias_minimos",
    vigenteDesde: "1996-01-26",
    tipo: "entero",
    valor: "5",
    normaFuente:
      "DS 001-96-TR, art. 12 (la jornada semanal se divide entre 6 o 5 días, según corresponda) y MTPE, informe 136-2018 (son los días de la semana laboral de la empresa); por confirmar con el abogado",
  },
  {
    clave: "laboral.semana_laboral.dias_maximos",
    vigenteDesde: "1996-01-26",
    tipo: "entero",
    valor: "6",
    normaFuente:
      "DS 001-96-TR, art. 12 (la jornada semanal se divide entre 6 o 5 días, según corresponda) y MTPE, informe 136-2018 (son los días de la semana laboral de la empresa); por confirmar con el abogado",
  },
  // RF-TAL-03: quien cobra por día o por hora también cobra su día de
  // descanso de la semana, como una jornada más, en proporción a los días que
  // trabajó de la semana laboral. Por eso S/ 41 al día, seis días a la semana,
  // son S/ 1,230 al mes: siete jornadas pagadas por semana.
  {
    clave: "laboral.descanso_semanal.jornadas_pagadas",
    vigenteDesde: "1991-11-08",
    tipo: "entero",
    valor: "1",
    normaFuente:
      "Decreto Legislativo 713, art. 1 (24 horas seguidas de descanso cada semana) y art. 4 (se paga como una jornada ordinaria, en proporción a los días trabajados); por confirmar con el abogado",
  },
  // RF-TAL-08: la edad mínima para postular en Coddvisor Talento. La de la
  // política de Talento puede pedir más; rige la mayor.
  {
    clave: "laboral.edad_minima_para_postular",
    vigenteDesde: "1984-11-14",
    tipo: "entero",
    valor: "18",
    normaFuente: "Código Civil, art. 42 (mayoría de edad); por confirmar con el abogado",
  },
  // RF-TAL-04: cuántos días puede tener el padrón de la SUNAT antes de que la
  // consulta del RUC cuente como que no responde. No lo fija una norma: es la
  // fecha en que se decidió y vale desde ahí (plan de R9, decisión 8).
  {
    clave: "padron.dias_de_vigencia",
    vigenteDesde: "2026-12-08",
    tipo: "entero",
    valor: String(DIAS_DE_VIGENCIA_DEL_PADRON),
    normaFuente:
      "Decisión de la fundadora del 8-dic-2026 (RF-TAL-04, R9): no la fija una norma; el padrón de un día puede no llegar, y vale el anterior hasta este plazo",
  },
  // RF-TAL-24: el día de las cifras de Talento es el del país. La zona es un
  // nombre de la base de zonas horarias de IANA, que PostgreSQL entiende.
  // Rige desde el fin del último horario de verano del Perú.
  {
    clave: "pais.zona_horaria",
    vigenteDesde: "1994-04-01",
    tipo: "texto",
    valor: ZONA_HORARIA,
    normaFuente:
      "Hora oficial del Perú, UTC-5 sin horario de verano desde el 1-abr-1994 (base de zonas horarias de IANA, America/Lima); la norma que la fija, por confirmar con el abogado",
  },
];

export interface MedioDeFabrica {
  /** El plan que lo trae (configuracion.plan). Un plan sin medios propios toma los del plan de fábrica. */
  readonly planCodigo: string;
  readonly nombre: string;
  /** Desde cuándo rige. Vale para los negocios que se abren después. */
  readonly vigenteDesde: string;
  readonly orden: number;
  readonly destino: "caja" | "cuenta" | "aplicativo";
  /** No se apaga, no se elimina, cae en la caja y da vuelto. Cada plan trae uno. */
  readonly siempreEsta: boolean;
}

/**
 * RF-CAJ-01: los medios de cobro del Básico, que es el plan de fábrica. Para
 * cambiarlos se agrega una fila con su fecha, sin tocar las de antes. El
 * número de operación y el monto por confirmar (RF-VEN-06) son de la ola 6.
 */
export const MEDIOS_DE_COBRO: readonly MedioDeFabrica[] = (
  [
    ["Efectivo", "caja", true],
    ["Yape", "cuenta", false],
    ["Plin", "cuenta", false],
  ] as const
).map(([nombre, destino, siempreEsta], i) => ({
  planCodigo: "gratis",
  nombre,
  vigenteDesde: "2026-12-11T00:00:00-05:00",
  orden: i + 1,
  destino,
  siempreEsta,
}));

/** Ejecuta un texto SQL con parámetros, con el rol de quien migra. */
export type EjecutarConParametros = (sql: string, params: readonly unknown[]) => Promise<unknown>;

// La siembra va en dos partes porque desde el 20-dic-2026 hay dos bases (plan
// «Cada migración dice para qué base es», D4): la pública, de Talento y la
// comunidad, y la del ERP. La moneda y los parámetros los necesitan las dos.
// Los medios de cobro son del ERP, pero su tabla sigue en la base pública
// hasta el paso 11, y hasta entonces llegan a las dos. Lo que sume el ERP va
// solo en semillas-de-gestion.ts, nunca aquí: la corrida de Talento lo
// sembraría en la base pública y, si fallara, frenaría su publicación. Los
// distritos van solo en la pública: la del ERP no tiene su tabla.

/** Siembra la moneda y los parámetros legales del Perú, lo que necesitan las dos bases. Repetirla no cambia nada. */
export async function sembrarComunPeru(ejecutar: EjecutarConParametros): Promise<void> {
  for (const m of MONEDAS)
    await ejecutar(
      "insert into nucleo.moneda (codigo, simbolo, decimales) values ($1, $2, $3) on conflict do nothing",
      [m.codigo, m.simbolo, m.decimales],
    );
  for (const p of PARAMETROS)
    await ejecutar(
      `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
       values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing`,
      [PAIS, p.clave, p.vigenteDesde, p.tipo, p.valor, p.monedaCodigo ?? null, p.normaFuente],
    );
}

/**
 * Siembra los medios de cobro de fábrica del Perú. Necesita la moneda, que
 * siembra sembrarComunPeru, y el plan de fábrica, que traen las migraciones:
 * va después de las dos. Repetirla no cambia nada.
 */
export async function sembrarMediosPeru(ejecutar: EjecutarConParametros): Promise<void> {
  // Todos en una sola sentencia: la base no guarda un plan a medias, sin el
  // medio que da vuelto. Va como texto y la base lo lee como JSON: si el
  // parámetro fuera jsonb, el conector de PostgreSQL lo convertiría otra vez.
  await ejecutar(
    `insert into tesoreria.medio_de_fabrica
       (pais_codigo, plan_codigo, nombre, vigente_desde, orden, destino, esta_siempre, permite_vuelto, moneda_codigo, moneda_decimales)
     select $1, m."planCodigo", m.nombre, m."vigenteDesde", m.orden, m.destino, m."siempreEsta", m."siempreEsta", $2, $3
       from jsonb_to_recordset($4::text::jsonb) as m("planCodigo" text, nombre text, "vigenteDesde" timestamptz,
                                               orden int, destino text, "siempreEsta" boolean)
     on conflict do nothing`,
    [PAIS, MONEDA_DEL_PAIS.codigo, MONEDA_DEL_PAIS.decimales, JSON.stringify(MEDIOS_DE_COBRO)],
  );
}

/**
 * Siembra la base pública: la moneda, los parámetros, los medios de cobro y
 * los distritos del Perú, en ese orden.
 * Repetirla no cambia nada.
 */
export async function sembrarPeru(ejecutar: EjecutarConParametros): Promise<void> {
  await sembrarComunPeru(ejecutar);
  await sembrarMediosPeru(ejecutar);
  await sembrarDistritos(ejecutar);
}
