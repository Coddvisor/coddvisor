// Los textos de la página Novedades (RF-TAL-63): @coddvisor/textos/novedades. Son de una pantalla que baja aparte: quien
// solo mira trabajos no los descarga (RF-TAL-27). Lo que dice la campana, que va en todas las páginas, y las frases con
// fecha, que el formateador busca ahí (conFecha), salen del catálogo de la web.
import { crearCatalogo } from "./armar-catalogo.ts";
import talentoNovedades from "./catalogo/es-PE/talento-novedades.json" with { type: "json" };
import { texto as deLaWeb } from "./textos.ts";

const deNovedades = crearCatalogo([talentoNovedades]);

/** La frase de una clave, de esa pantalla o de la web. Una clave que no existe es un error. */
export function texto(clave: string, datos?: Readonly<Record<string, string>>): string {
  return deNovedades.existe(clave) ? deNovedades.texto(clave, datos) : deLaWeb(clave, datos);
}
