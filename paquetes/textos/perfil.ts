// Los textos de «Mi perfil» (RF-TAL-53): @coddvisor/textos/perfil. Son de una pantalla que baja aparte: quien
// solo mira trabajos no los descarga (RF-TAL-27). Lo que se lee de una persona en su ficha («talento.copia») sale
// del catálogo de la web, porque también lo usan otras pantallas.
import { crearCatalogo } from "./armar-catalogo.ts";
import talentoPerfil from "./catalogo/es-PE/talento-perfil.json" with { type: "json" };
import { texto as deLaWeb } from "./textos.ts";

const delPerfil = crearCatalogo([talentoPerfil]);

/** La frase de una clave, de esa pantalla o de la web. Una clave que no existe es un error. */
export function texto(clave: string, datos?: Readonly<Record<string, string>>): string {
  return delPerfil.existe(clave) ? delPerfil.texto(clave, datos) : deLaWeb(clave, datos);
}
