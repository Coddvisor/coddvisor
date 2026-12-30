// Los textos de «Equipo de Coddvisor» y de su invitación (RF-TAL-52): @coddvisor/textos/equipo. Son de pantallas que
// bajan aparte y que abren unas pocas personas: quien busca trabajo no los descarga (RF-TAL-27). Lo que esas pantallas
// dicen igual que «Su equipo» (el correo, cambiar su rol, copiar el enlace) sale de su catálogo, y lo demás, del de la web:
// ahí están el nombre del menú y las frases con fecha, donde las busca el formateador (conFecha). Los errores de las rutas
// del equipo también viven aquí (identidad-equipo.json): esas rutas las llaman solo estas pantallas.
import { crearCatalogo } from "./armar-catalogo.ts";
import identidadEquipo from "./catalogo/es-PE/identidad-equipo.json" with { type: "json" };
import talentoEquipo from "./catalogo/es-PE/talento-equipo.json" with { type: "json" };
import { texto as deSuEquipo, existe as deSuEquipoExiste } from "./negocio.ts";

const delEquipo = crearCatalogo([talentoEquipo, identidadEquipo]);

/** Si hay una frase con esa clave, de esas pantallas, de «Su equipo» o de la web. */
export const existe = (clave: string): boolean =>
  delEquipo.existe(clave) || deSuEquipoExiste(clave);

/** La frase de una clave, de esas pantallas, de «Su equipo» o de la web. Una clave que no existe es un error. */
export function texto(clave: string, datos?: Readonly<Record<string, string>>): string {
  return delEquipo.existe(clave) ? delEquipo.texto(clave, datos) : deSuEquipo(clave, datos);
}
