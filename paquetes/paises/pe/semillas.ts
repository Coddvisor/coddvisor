// Lo que el Perú pone en los catálogos de la base: su moneda y sus parámetros
// legales, cada uno con su norma y la fecha desde la que rige (03, «Nada fijo
// en el código»; skill dinero-y-leyes). Ninguna fila de un país vive en una
// migración (05, regla 5): las siembra este paquete, con quien migra, y se
// puede repetir sin daño.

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

export const MONEDAS: readonly Moneda[] = [
  // biome-ignore lint/plugin/vf-05: el paquete del país es donde vive su moneda como dato; de aquí la siembra en nucleo.moneda
  { codigo: "PEN", simbolo: "S/", decimales: 2 },
];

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
  // RF-TAL-08: la edad mínima para postular en Coddvisor Talento. La de la
  // política de Talento puede pedir más; rige la mayor.
  {
    clave: "laboral.edad_minima_para_postular",
    vigenteDesde: "1984-11-14",
    tipo: "entero",
    valor: "18",
    normaFuente: "Código Civil, art. 42 (mayoría de edad); por confirmar con el abogado",
  },
];

/** Ejecuta un texto SQL con parámetros, con el rol de quien migra. */
export type EjecutarConParametros = (sql: string, params: readonly unknown[]) => Promise<unknown>;

/** Siembra la moneda y los parámetros del Perú. Repetirla no cambia nada. */
export async function sembrarPeru(ejecutar: EjecutarConParametros): Promise<void> {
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
