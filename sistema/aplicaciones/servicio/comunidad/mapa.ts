/**
 * Lo que la comunidad les da a los buscadores (comunidad-etapa-2.md, sección 3):
 * la lista de sus páginas y lo que pueden recorrer.
 *
 * Promete: la lista lleva el inicio, el índice de los espacios, cada espacio del
 * índice y las publicaciones en circulación más nuevas, hasta su tope
 * (LIMITES_DE_LA_COMUNIDAD.paginasEnElMapa), cada una con su dirección única; con
 * la comunidad cerrada, ninguna. La búsqueda no se recorre: cada búsqueda es
 * otra dirección, Google no la guarda, y es lo que más le cuesta a la base.
 * Asume: el origen ya viene revisado (solo https, sin ruta); las publicaciones
 * son ids y los espacios, códigos de la base.
 */
import type { Espacio } from "#modulos/comunidad";
import { escapar } from "./html.ts";
import { CAMINOS } from "./paginas.ts";

/** Lo que va en la lista con la comunidad abierta: sus publicaciones y los espacios del índice. */
export interface LoDelMapa {
  readonly publicaciones: readonly string[];
  readonly espacios: readonly Espacio[];
}

/** La lista de páginas para los buscadores (el protocolo de sitemaps.org). null: la comunidad está cerrada, y va vacía. */
export function mapaDelSitio(origen: string, abierta: LoDelMapa | null): string {
  const caminos = abierta === null ? [] : [
    CAMINOS.inicio,
    CAMINOS.espacios,
    ...abierta.espacios.map((e) => `${CAMINOS.espacio}${e.codigo}`),
    ...abierta.publicaciones.map((id) => `${CAMINOS.hilo}${id}`),
  ];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...caminos.map((camino) => `<url><loc>${escapar(`${origen}${camino}`)}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");
}

/** Lo que los buscadores pueden recorrer: todo menos la búsqueda, y dónde está la lista. */
export function robots(origen: string): string {
  return ["User-agent: *", `Disallow: ${CAMINOS.buscar}`, "", `Sitemap: ${origen}${CAMINOS.mapa}`, ""].join("\n");
}
