// Lo escrito en Mi perfil cuando lo guardado cambió por otro lado (RF-TAL-08,
// EX-12): otra pestaña, o un guardado que llegó y cuya respuesta se perdió. No
// se pierde lo que la persona escribió, ni se pisa lo que no tocó.

/** El formulario de Mi perfil como está escrito, con la versión sobre la que se escribe. */
export interface Escrito<Campo extends string = string> {
  readonly version: number | null;
  readonly valores: Readonly<Record<Campo, string>>;
  readonly oficios: readonly string[];
}

/** Lo guardado: además dice de qué perfil es (null si la persona todavía no tiene uno). */
export interface Guardado<Campo extends string = string> extends Escrito<Campo> {
  readonly id: string | null;
  /** Lo que se envió sobre esto y no tuvo respuesta: pudo haberse guardado. */
  readonly sinRespuesta?: readonly Escrito<Campo>[];
}

const mismos = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((v) => b.includes(v));

/**
 * Si lo escrito todavía no está guardado, hasta donde la página sabe: difiere de
 * lo guardado, o hubo un envío sin respuesta.
 */
export function sinGuardar<Campo extends string>(
  escrito: Escrito<Campo>,
  sobre: Guardado<Campo>,
): boolean {
  return (
    sobre.sinRespuesta !== undefined ||
    (Object.keys(escrito.valores) as Campo[]).some(
      (c) => escrito.valores[c] !== sobre.valores[c],
    ) ||
    !mismos(escrito.oficios, sobre.oficios)
  );
}

/**
 * Cada campo que la persona cambió respecto de `antes`, o de lo que envió sin
 * respuesta (así lo que deshizo no vuelve), se queda como lo escribió; el que no
 * tocó toma lo último. Si el perfil guardado ya es otro (se olvidó y nació de
 * nuevo), nada de lo escrito pasa a él. Que la cuenta sea la misma lo mira la
 * pantalla antes de llegar aquí.
 */
export function sobreLoUltimo<Campo extends string>(
  antes: Guardado<Campo>,
  escrito: Escrito<Campo>,
  ultimo: Guardado<Campo>,
): Escrito<Campo> {
  const otroPerfil = antes.id !== null && antes.id !== ultimo.id;
  const vistos: readonly Escrito<Campo>[] = [antes, ...(antes.sinRespuesta ?? [])];
  const campos = Object.keys(ultimo.valores) as Campo[];
  const valores = Object.fromEntries(
    campos.map((c) => {
      const loCambio = !otroPerfil && vistos.some((v) => escrito.valores[c] !== v.valores[c]);
      return [c, loCambio ? escrito.valores[c] : ultimo.valores[c]];
    }),
  ) as Record<Campo, string>;
  return {
    version: ultimo.version,
    valores,
    oficios:
      otroPerfil || vistos.every((v) => mismos(escrito.oficios, v.oficios))
        ? ultimo.oficios
        : escrito.oficios,
  };
}
