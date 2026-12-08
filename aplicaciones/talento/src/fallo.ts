// Un fallo que la pantalla dice con su propio texto, sin salir de la página.
// Algunas frases llevan un dato que manda el servidor en el detalle (el tope de
// lecturas, el tope de mensajes, los días del plazo, desde cuándo puede volver
// a reportar): se pone en su hueco, con su formato si es una fecha.
import { texto } from "@coddvisor/textos";
import { momento } from "./formato.ts";

export type Fallo = { readonly clave: string; readonly detalle?: readonly string[] };

const tal = (v: string) => v;

const HUECO: Readonly<Record<string, readonly [string, (v: string) => string]>> = {
  "talento.errores.sin_lecturas": ["tope", tal],
  "talento.errores.tope_de_mensajes": ["tope", tal],
  "talento.errores.entrevista_fuera_de_plazo": ["dias", tal],
  "talento.errores.tope_de_reportes": ["fecha", momento],
};

export function textoDelFallo(f: Fallo): string {
  const hueco = HUECO[f.clave];
  if (!hueco) return texto(f.clave);
  const [nombre, formato] = hueco;
  const valor = f.detalle?.[0];
  return texto(f.clave, { [nombre]: valor ? formato(valor) : "" });
}
