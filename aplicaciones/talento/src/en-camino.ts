// Lo que una página muestra sin esperarlo (EX-20). La portada no espera a saber quién mira: la raíz deja esa
// lectura en camino (raiz.tsx) y lo que depende de ella no dice nada hasta que llega. Las demás páginas la
// esperan, y ahí lo leído es lo de siempre; si se llega a una desde la portada con la lectura todavía en camino,
// su sitio dice que está cargando.
//
// Lo que llegó se guarda junto a la lectura, y no en el componente: el siguiente que la mire ya la tiene, sin
// pasar otra vez por «todavía no se sabe».
import { useCallback, useSyncExternalStore } from "react";

export interface EnCamino<T> {
  /** Se cumple al llegar, con `llego` ya puesto. */
  readonly llegada: Promise<T>;
  /** Lo que llegó, o null mientras tanto. */
  readonly llego: T | null;
}

/** Deja una lectura en camino. La lectura no puede fallar: quien la hace dice qué se muestra si no responde. */
export function enCamino<T>(lectura: Promise<T>): EnCamino<T> {
  const cosa: { llegada: Promise<T>; llego: T | null } = {
    llegada: lectura.then((v) => {
      cosa.llego = v;
      return v;
    }),
    llego: null,
  };
  return cosa;
}

const vieneEnCamino = <T>(leido: T | EnCamino<T>): leido is EnCamino<T> =>
  typeof leido === "object" && leido !== null && "llegada" in leido;

/** Lo leído si ya se sabe, o null si sigue en camino o no se leyó nada. */
export function loQueLlego<T>(leido: T | EnCamino<T> | undefined): T | null {
  if (leido === undefined) return null;
  return vieneEnCamino(leido) ? leido.llego : leido;
}

/** La llegada de lo que sigue en camino, o null si ya se sabe o no se leyó nada. */
export function loQueFalta(leido: unknown): Promise<unknown> | null {
  return vieneEnCamino(leido) && leido.llego === null ? leido.llegada : null;
}

/** Lo mismo que loQueLlego, en un componente: se pinta otra vez al llegar. */
export function useLoQueLlego<T>(leido: T | EnCamino<T>): T | null {
  const suscribir = useCallback(
    (avisar: () => void) => {
      let sigue = true;
      if (vieneEnCamino(leido)) void leido.llegada.then(() => sigue && avisar());
      return () => {
        sigue = false;
      };
    },
    [leido],
  );
  const ahora = () => loQueLlego(leido);
  return useSyncExternalStore(suscribir, ahora, ahora);
}
