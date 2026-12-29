// Los textos de «Mi negocio» y del cambio de nombre o de frase que lee el equipo de
// Coddvisor (RF-TAL-54): @coddvisor/textos/negocio. Son de dos pantallas que bajan aparte:
// quien busca trabajo no los descarga (RF-TAL-27). Lo que el aviso dice de un negocio, y lo
// que no es de esas dos pantallas, sale del catálogo de la web.
import { crearCatalogo } from "./armar-catalogo.ts";
import talentoNegocio from "./catalogo/es-PE/talento-negocio.json" with { type: "json" };
import { texto as deLaWeb } from "./textos.ts";

const delNegocio = crearCatalogo([talentoNegocio]);

/** La frase de una clave, de esas dos pantallas o de la web. Una clave que no existe es un error. */
export function texto(clave: string, datos?: Readonly<Record<string, string>>): string {
  return delNegocio.existe(clave) ? delNegocio.texto(clave, datos) : deLaWeb(clave, datos);
}
