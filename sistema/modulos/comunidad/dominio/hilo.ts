/**
 * Cómo se ordena un hilo para leerlo (comunidad-etapa-2.md, sección 8). Código
 * puro.
 *
 * Promete: con las respuestas de un hilo, tal como las da la base, el árbol que
 * se muestra. Arriba la respuesta elegida; después las del primer nivel, de la
 * que sirvió a más personas a la que sirvió a menos y, entre iguales, de la más
 * vieja a la más nueva; debajo de cada una, las suyas, por orden de llegada. Lo
 * retirado no se muestra, salvo una respuesta del primer nivel que tiene
 * respuestas de otros: queda su lugar, sin su texto, para que las demás no
 * pierdan a quién responden.
 * Asume: cada respuesta trae su nivel (1 o 2), su padre y si está en circulación.
 */

export interface RespuestaDelHilo {
  readonly id: string;
  readonly nivel: 1 | 2;
  /** La respuesta del primer nivel a la que cuelga una del segundo. En el primer nivel, la publicación. */
  readonly padre: string;
  readonly personas: number;
  readonly publicadoMs: number;
  readonly enCirculacion: boolean;
}

export interface RamaDelHilo<R extends RespuestaDelHilo> {
  readonly respuesta: R;
  readonly esLaElegida: boolean;
  readonly respuestas: readonly R[];
}

const porLlegada = <R extends RespuestaDelHilo>(a: R, b: R): number =>
  a.publicadoMs - b.publicadoMs || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** El árbol de un hilo, listo para mostrar. `elegida` es el id de la respuesta elegida, o null. */
export function armarHilo<R extends RespuestaDelHilo>(respuestas: readonly R[], elegida: string | null): readonly RamaDelHilo<R>[] {
  const hijas = new Map<string, R[]>();
  for (const r of respuestas) {
    if (r.nivel !== 2 || !r.enCirculacion) continue;
    const lista = hijas.get(r.padre) ?? [];
    lista.push(r);
    hijas.set(r.padre, lista);
  }
  const ramas = respuestas
    .filter((r) => r.nivel === 1)
    .map((r) => ({ respuesta: r, esLaElegida: r.enCirculacion && r.id === elegida, respuestas: [...(hijas.get(r.id) ?? [])].sort(porLlegada) }))
    .filter((rama) => rama.respuesta.enCirculacion || rama.respuestas.length > 0);
  return ramas.sort((a, b) =>
    (b.esLaElegida ? 1 : 0) - (a.esLaElegida ? 1 : 0)
    || b.respuesta.personas - a.respuesta.personas
    || porLlegada(a.respuesta, b.respuesta));
}
