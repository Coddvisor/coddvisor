/**
 * El sello «Sale de una guía verificada» de una respuesta. Código puro.
 *
 * Promete: el día (AAAA-MM-DD) desde el que una respuesta puede llevar el
 * sello, o null si no puede. Lo usan la tarjeta de la lista y el hilo, así
 * nunca dicen distinto de la misma respuesta.
 *   - Una de ejemplo, solo si cada guía de donde sale está verificada, el sitio
 *     la sigue publicando y no se verificó después: si se verificó después, la
 *     respuesta quedó para revisar (comunidad-contenido-inicial.md, «Atada a su
 *     guía») y el hilo lo avisa en vez de sellarla. El día es el de la
 *     verificación más vieja que usó.
 *   - Una que vino de una guía del sitio, si el equipo la verificó: la copia la
 *     pone al día con la guía.
 *   - Lo que escribió una persona de la comunidad, nunca.
 * Asume: las fechas vienen como AAAA-MM-DD, que se ordenan como texto.
 */

export interface FuenteDelSello {
  readonly verificadaEl: string | null;
  readonly hayVersionNueva: boolean;
  readonly archivada: boolean;
}

export interface ProcedenciaDelSello {
  readonly origen: "comunidad" | "guia" | "contenido_inicial";
  readonly guia: unknown;
  readonly verificadaEl: string | null;
  readonly fuentes: readonly FuenteDelSello[];
}

export function verificadaDesde(p: ProcedenciaDelSello): string | null {
  if (p.origen === "guia") return p.guia === null ? null : p.verificadaEl;
  if (p.origen !== "contenido_inicial" || p.fuentes.length === 0) return null;
  const dias: string[] = [];
  for (const f of p.fuentes) {
    if (f.verificadaEl === null || f.archivada || f.hayVersionNueva) return null;
    dias.push(f.verificadaEl);
  }
  return dias.sort()[0] ?? null;
}
