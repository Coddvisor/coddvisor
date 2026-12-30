// Los textos de «Mi negocio» y del cambio de nombre o de frase que lee el equipo de
// Coddvisor (RF-TAL-54), y los de «Su equipo» (RF-TAL-18, desde R52): @coddvisor/textos/negocio.
// Son de pantallas que bajan aparte: quien busca trabajo no los descarga (RF-TAL-27). Lo que el
// aviso dice de un negocio, los nombres del menú y lo que no es de esas pantallas salen del
// catálogo de la web, y también las frases con fecha: las busca ahí el formateador (conFecha).
import { crearCatalogo } from "./armar-catalogo.ts";
import talentoNegocio from "./catalogo/es-PE/talento-negocio.json" with { type: "json" };
import { texto as deLaWeb, existe as deLaWebExiste } from "./textos.ts";

const delNegocio = crearCatalogo([talentoNegocio]);

/** Si hay una frase con esa clave, de esas pantallas o de la web. */
export const existe = (clave: string): boolean => delNegocio.existe(clave) || deLaWebExiste(clave);

/** La frase de una clave, de esas pantallas o de la web. Una clave que no existe es un error. */
export function texto(clave: string, datos?: Readonly<Record<string, string>>): string {
  return delNegocio.existe(clave) ? delNegocio.texto(clave, datos) : deLaWeb(clave, datos);
}
