// La pestaña marcada de la barra de abajo (EX-26): el menú siempre dice dónde
// está la persona, también en el celular. Es lógica pura, sin nada de la web ni
// del teléfono: la usan el marco de los dos lados, para que marquen lo mismo.
//
// La regla: siempre hay una pestaña marcada, y solo una. Es la de la fila de la
// pantalla o la de su grupo. Si ni la fila ni su grupo tienen pestaña (Ajustes
// y Ayuda, cuando no caben en la barra), marca «Más». Y una pantalla que no es
// de ninguna fila (la cuenta, elegir negocio) marca la cuenta si la barra la
// tiene, o «Más» si no.

/** Una fila del menú: una pantalla donde puede estar la persona. */
export interface FilaDelMenu {
  /** El código de la pantalla: «historial». */
  readonly codigo: string;
  /** El grupo al que pertenece, si el menú la agrupa: «ventas». */
  readonly grupo?: string | undefined;
}

/** Lo que el menú puso en la barra de abajo. */
export interface BarraDeAbajo {
  /** Las pestañas, en su orden. Cada una es de una fila o de un grupo, y lleva su código. */
  readonly pestanas: readonly string[];
  /** Si la cuenta de la persona es el último lugar de la barra. */
  readonly conCuenta: boolean;
}

/** Cuál de las pestañas va marcada. */
export type PestanaMarcada =
  | { readonly cual: "pestana"; readonly codigo: string }
  | { readonly cual: "mas" }
  | { readonly cual: "cuenta" };

/** Una pestaña de la barra, como se dibuja. */
export type PestanaDeLaBarra = PestanaMarcada & { readonly marcada: boolean };

/**
 * La pestaña que va marcada. `aqui` es el código de la fila de la pantalla donde está la persona, o
 * null si la pantalla no es de ninguna fila. Un código que no es de ninguna fila vale lo mismo que null.
 */
export function pestanaMarcada(
  barra: BarraDeAbajo,
  filas: readonly FilaDelMenu[],
  aqui: string | null,
): PestanaMarcada {
  const fila = aqui === null ? undefined : filas.find((una) => una.codigo === aqui);
  if (fila === undefined) return barra.conCuenta ? { cual: "cuenta" } : { cual: "mas" };
  if (barra.pestanas.includes(fila.codigo)) return { cual: "pestana", codigo: fila.codigo };
  if (fila.grupo !== undefined && barra.pestanas.includes(fila.grupo)) {
    return { cual: "pestana", codigo: fila.grupo };
  }
  return { cual: "mas" };
}

/**
 * Las pestañas que dibuja la barra, en su orden y con su marca: siempre una marcada, y solo una.
 * «Más» va después de las pestañas cuando alguna fila quedó sin la suya, o cuando es lo que toca marcar;
 * la cuenta, al final.
 */
export function pestanasDeLaBarra(
  barra: BarraDeAbajo,
  filas: readonly FilaDelMenu[],
  aqui: string | null,
): readonly PestanaDeLaBarra[] {
  const marcada = pestanaMarcada(barra, filas, aqui);
  // Una pestaña repetida se dibuja una vez: dos iguales quedarían marcadas las dos.
  const pestanas = [...new Set(barra.pestanas)];
  const tienePestana = (fila: FilaDelMenu) =>
    pestanas.includes(fila.codigo) || (fila.grupo !== undefined && pestanas.includes(fila.grupo));
  const llevaMas = marcada.cual === "mas" || filas.some((fila) => !tienePestana(fila));
  return [
    ...pestanas.map(
      (codigo): PestanaDeLaBarra => ({
        cual: "pestana",
        codigo,
        marcada: marcada.cual === "pestana" && marcada.codigo === codigo,
      }),
    ),
    ...(llevaMas ? [{ cual: "mas", marcada: marcada.cual === "mas" } as const] : []),
    ...(barra.conCuenta ? [{ cual: "cuenta", marcada: marcada.cual === "cuenta" } as const] : []),
  ];
}
