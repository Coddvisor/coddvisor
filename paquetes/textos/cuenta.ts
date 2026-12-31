// Los textos de las pantallas de quien entró a buscar trabajo (Mis postulaciones y cada postulación, Novedades y Mi
// cuenta) y los de la conversación, que también abre el negocio: @coddvisor/textos/cuenta. Son de pantallas que bajan
// aparte: quien solo mira trabajos no los descarga (RF-TAL-27). Lo que usa además otra pantalla sale del catálogo de
// la web, y también las frases con fecha: las busca ahí el formateador (conFecha).
import { crearCatalogo } from "./armar-catalogo.ts";
import talentoCuenta from "./catalogo/es-PE/talento-cuenta.json" with { type: "json" };
import { texto as deLaWeb } from "./textos.ts";

const deLaCuenta = crearCatalogo([talentoCuenta]);

/** La frase de una clave, de esas pantallas o de la web. Una clave que no existe es un error. */
export function texto(clave: string, datos?: Readonly<Record<string, string>>): string {
  return deLaCuenta.existe(clave) ? deLaCuenta.texto(clave, datos) : deLaWeb(clave, datos);
}
