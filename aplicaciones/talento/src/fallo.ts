// Un fallo que la pantalla dice con su propio texto, sin salir de la página.
// Algunas frases llevan un dato que manda el servidor en el detalle (el tope de
// lecturas, el tope de mensajes, los días del plazo): se pone en su hueco. Las
// que dicen desde cuándo se puede volver a hacer algo eligen su frase entera,
// una para hoy y otra para los demás días, con la hora (EX-19).
import { type ClavesDeFecha, texto } from "@coddvisor/textos";
import { frase } from "./formato.ts";
import { claveSegunCantidad } from "./plural.ts";

export type Fallo = { readonly clave: string; readonly detalle?: readonly string[] };

const tal = (v: string) => v;

const HUECO: Readonly<Record<string, readonly [string, (v: string) => string]>> = {
  "talento.errores.sin_lecturas": ["tope", tal],
  "talento.errores.tope_de_mensajes": ["tope", tal],
  "talento.errores.entrevista_fuera_de_plazo": ["dias", tal],
};

/** Los fallos con una cantidad de la política: con uno, su frase en singular («el próximo día», no «1 días»). */
const EN_SINGULAR: Readonly<Record<string, string>> = {
  "talento.errores.entrevista_fuera_de_plazo": "talento.errores.entrevista_fuera_de_plazo_un_dia",
};

/** Los fallos que dicen desde cuándo: el detalle trae el instante. */
const DESDE: Readonly<Record<string, ClavesDeFecha>> = {
  "talento.errores.cupo_lleno": {
    hoy: "talento.errores.cupo_lleno_hoy",
    otro: "talento.errores.cupo_lleno",
  },
  "talento.errores.tope_de_reportes": {
    hoy: "talento.errores.tope_de_reportes_hoy",
    otro: "talento.errores.tope_de_reportes",
  },
};

export function textoDelFallo(f: Fallo): string {
  const desde = DESDE[f.clave];
  const instante = f.detalle?.[0];
  if (desde && instante) return frase(desde, instante);
  const hueco = HUECO[f.clave];
  if (!hueco) return texto(f.clave);
  const [nombre, formato] = hueco;
  const valor = f.detalle?.[0];
  const singular = EN_SINGULAR[f.clave];
  const clave =
    singular && valor ? claveSegunCantidad(valor, { una: singular, varias: f.clave }) : f.clave;
  return texto(clave, { [nombre]: valor ? formato(valor) : "" });
}
