// Los textos de «Publicar un aviso»: @coddvisor/textos/publicar. Son del editor, que baja
// aparte: quien busca trabajo no los descarga (RF-TAL-27). Lo que no es del editor sale
// del catálogo de la web, el mismo de las demás páginas.
import { crearCatalogo } from "./armar-catalogo.ts";
import talentoPublicar from "./catalogo/es-PE/talento-publicar.json" with { type: "json" };
import { texto as deLaWeb } from "./textos.ts";

const delEditor = crearCatalogo([talentoPublicar]);

/** La frase de una clave, del editor o de la web. Una clave que no existe es un error. */
export function texto(clave: string, datos?: Readonly<Record<string, string>>): string {
  return delEditor.existe(clave) ? delEditor.texto(clave, datos) : deLaWeb(clave, datos);
}
