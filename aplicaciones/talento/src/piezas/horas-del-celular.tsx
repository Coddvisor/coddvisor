// Las horas que el negocio ve el celular de quien acepta una entrevista (RF-TAL-11). Salen de la
// política y un administrador las puede dejar en una: la frase dice «una hora», nunca «1 horas».
// Las dos frases de la pantalla Una postulación (la que ve quien va a aceptar y la que ve quien ya
// aceptó) pasan por aquí, así que ninguna escribe a mano el número ni su unidad.
import { texto } from "@coddvisor/textos/cuenta";
import { Parrafo } from "@coddvisor/ui-web";
import { numero } from "../formato.ts";
import { claveSegunCantidad } from "../plural.ts";

const HORAS = {
  una: "talento.horas.una_hora",
  varias: "talento.horas.varias_horas",
} as const;

/** «una hora» con una; «24 horas» con 24. */
export const horasEnFrase = (horas: number): string =>
  texto(claveSegunCantidad(horas, HORAS), { horas: numero(horas) });

/** Un párrafo del catálogo con un hueco `{horas}` que se llena con las horas en su plural correcto. */
export function HorasDelCelular({
  clave,
  horas,
}: {
  readonly clave: "talento.entrevista.celular_al_aceptar" | "talento.celular_visto.texto";
  readonly horas: number;
}) {
  return <Parrafo tono="suave">{texto(clave, { horas: horasEnFrase(horas) })}</Parrafo>;
}
