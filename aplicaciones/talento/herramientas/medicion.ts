// Las cuentas de herramientas/medir.ts (R12, decisión 13; EX-20): la mediana y el 95 % de cada toque, la meta y las
// condiciones en que se mide. Aquí no hay navegador, para poder probarlas sin él (src/medicion-del-toque.test.ts).

/** Lo que pide EX-20 para la respuesta a un toque: 200 milisegundos o menos. */
export const META_EN_MS = 200;

/** Las condiciones de la medición, tal como las fija la decisión 13 del plan de R12. */
export const CONDICIONES = {
  /** El ancho del teléfono, en px. */
  ancho: 360,
  /** Cuántas veces más lenta corre la CPU. */
  frenoDeCpu: 4,
  /** La red de quien tiene mala señal. */
  red: { megabitsPorSegundo: 1.6, idaYVueltaEnMs: 150 },
} as const;

export interface Red {
  readonly megabitsPorSegundo: number;
  readonly idaYVueltaEnMs: number;
}

/** La red como la pide el protocolo de Chromium (Network.emulateNetworkConditions): bytes por segundo, no bits. */
export function redDelProtocolo(red: Red) {
  const bytesPorSegundo = Math.round((red.megabitsPorSegundo * 1_000_000) / 8);
  return {
    offline: false,
    latency: red.idaYVueltaEnMs,
    downloadThroughput: bytesPorSegundo,
    uploadThroughput: bytesPorSegundo,
  };
}

/** Las medidas, de menor a mayor, sin tocar la lista que llegó. Una que no es un tiempo se rechaza. */
function ordenadas(medidas: readonly number[]): number[] {
  if (medidas.length === 0) throw new Error("No hay ninguna medida: no se puede resumir nada.");
  for (const m of medidas) {
    if (!Number.isFinite(m) || m < 0)
      throw new Error(`Una medida no es un tiempo válido: ${String(m)}.`);
  }
  return [...medidas].sort((a, b) => a - b);
}

/** El valor del medio; con un número par de medidas, el promedio de los dos del medio. */
export function mediana(medidas: readonly number[]): number {
  const v = ordenadas(medidas);
  const medio = v.length >> 1;
  return v.length % 2 === 1
    ? (v[medio] as number)
    : ((v[medio - 1] as number) + (v[medio] as number)) / 2;
}

/** El valor que deja por debajo al 95 % de las medidas, por rango más cercano: con 20 medidas, la 19.ª. */
export function percentil95(medidas: readonly number[]): number {
  const v = ordenadas(medidas);
  return v[Math.ceil(0.95 * v.length) - 1] as number;
}

export interface Resumen {
  /** Cuántas medidas entraron. */
  readonly n: number;
  /** En milisegundos enteros. */
  readonly mediana: number;
  readonly noventaYCinco: number;
  readonly maximo: number;
  readonly cumpleLaMediana: boolean;
  readonly cumpleElNoventaYCinco: boolean;
}

/** Las medidas de un toque, en milisegundos, resumidas y puestas frente a la meta. */
export function resumir(medidas: readonly number[]): Resumen {
  const m = Math.round(mediana(medidas));
  const p = Math.round(percentil95(medidas));
  return {
    n: medidas.length,
    mediana: m,
    noventaYCinco: p,
    maximo: Math.round(Math.max(...medidas)),
    cumpleLaMediana: m <= META_EN_MS,
    cumpleElNoventaYCinco: p <= META_EN_MS,
  };
}

/** Lo que se anota de cada toque: su nombre y su resumen. */
export interface ToqueMedido {
  readonly nombre: string;
  readonly resumen: Resumen;
}

/** La tabla de lo medido, en Markdown: una fila por toque. Cumple solo si la mediana y el 95 % cumplen. */
export function tablaDeResultados(toques: readonly ToqueMedido[]): string {
  const filas = toques.map(({ nombre, resumen: r }) => {
    const cumple = r.cumpleLaMediana && r.cumpleElNoventaYCinco ? "Sí" : "No";
    return `| ${nombre} | ${r.n} | ${r.mediana} ms | ${r.noventaYCinco} ms | ${cumple} |`;
  });
  return [
    `| Toque | Medidas | Mediana | 95 % | ¿Cumple ${META_EN_MS} ms? |`,
    "|---|---|---|---|---|",
    ...filas,
  ].join("\n");
}
