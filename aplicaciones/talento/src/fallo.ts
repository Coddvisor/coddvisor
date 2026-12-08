// Un fallo que la pantalla dice con su propio texto, sin salir de la página.
// Algunas frases llevan un dato que manda el servidor en el detalle (el tope de
// lecturas, el tope de mensajes, los días del plazo): se pone en su hueco.
import { texto } from "@coddvisor/textos";

export type Fallo = { readonly clave: string; readonly detalle?: readonly string[] };

const HUECO: Readonly<Record<string, string>> = {
  "talento.errores.sin_lecturas": "tope",
  "talento.errores.tope_de_mensajes": "tope",
  "talento.errores.entrevista_fuera_de_plazo": "dias",
};

export function textoDelFallo(f: Fallo): string {
  const hueco = HUECO[f.clave];
  return hueco ? texto(f.clave, { [hueco]: f.detalle?.[0] ?? "" }) : texto(f.clave);
}
