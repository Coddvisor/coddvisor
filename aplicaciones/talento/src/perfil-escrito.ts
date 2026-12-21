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
}

const mismos = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((v) => b.includes(v));

/**
 * Cada campo que la persona cambió respecto de `antes` se queda como lo escribió;
 * el que no tocó toma lo último. Si el perfil guardado ya es otro (otra cuenta,
 * o se olvidó y nació de nuevo), nada de lo escrito pasa a él.
 */
export function sobreLoUltimo<Campo extends string>(
  antes: Guardado<Campo>,
  escrito: Escrito<Campo>,
  ultimo: Guardado<Campo>,
): Escrito<Campo> {
  const otroPerfil = antes.id !== null && antes.id !== ultimo.id;
  const campos = Object.keys(ultimo.valores) as Campo[];
  const valores = Object.fromEntries(
    campos.map((c) => {
      const loCambio = !otroPerfil && escrito.valores[c] !== antes.valores[c];
      return [c, loCambio ? escrito.valores[c] : ultimo.valores[c]];
    }),
  ) as Record<Campo, string>;
  return {
    version: ultimo.version,
    valores,
    oficios:
      otroPerfil || mismos(escrito.oficios, antes.oficios) ? ultimo.oficios : escrito.oficios,
  };
}
