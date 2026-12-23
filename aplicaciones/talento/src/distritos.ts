// El buscador de distritos (RF-TAL-32, R20 T5). La persona escribe unas letras y toca su distrito, que sale
// con su provincia al lado. Se busca en el teléfono, sobre la lista que baja una vez (R20, plan: «La lista
// de distritos baja una vez al teléfono»), así que aquí no hay red, ni React, ni el servidor: es una función
// pura que recibe la lista y devuelve los que coinciden.
//
// Contrato:
//   Promete: dado lo que la persona escribió, devuelve los distritos cuyo nombre, nombre conocido o
//     provincia coinciden, sin mirar mayúsculas, tildes ni signos, los más parecidos primero y siempre en
//     el mismo orden; vacío si ninguno coincide o si no se escribió nada.
//   Asume: la lista y los nombres conocidos son datos del país (del paquete del país, no de este archivo) y
//     ya vienen con solo lo vigente: no mira si un distrito está retirado. No hay ningún nombre de distrito
//     aquí; los de la prueba son de prueba.
//
// Cómo se ordena lo dice buscador.ts: el mismo orden de toda búsqueda por nombre.
import { crearBuscador } from "./buscador.ts";

export { plegarParaBuscar } from "./buscador.ts";

/** Lo que la búsqueda necesita de un distrito. Lo demás que traiga (el departamento, un estado) pasa tal cual. */
export interface DistritoBuscable {
  readonly codigo: string;
  /** El nombre oficial, con sus tildes: «Breña». */
  readonly nombre: string;
  /** La provincia, que distingue a dos distritos con el mismo nombre. */
  readonly provincia: string;
}

/** Un nombre con el que la gente conoce un distrito sin ser el oficial: «SJL», «Surco», «Gamarra». */
export interface NombreConocido {
  /** El código del distrito al que lleva. Si no está en la lista, el nombre se ignora. */
  readonly codigo: string;
  readonly nombre: string;
}

/** Un distrito hallado, y el nombre conocido por el que se halló cuando el oficial no bastó. */
export interface DistritoHallado<D extends DistritoBuscable = DistritoBuscable> {
  readonly distrito: D;
  readonly nombreConocido?: string;
}

/** Cuántos distritos se ofrecen de una vez si la pantalla no pide otro número. */
export const LIMITE_DE_DISTRITOS = 8;

/**
 * Arma el buscador sobre la lista del país y sus nombres conocidos. Pliega los nombres una sola vez, así que
 * conviene armarlo una vez por lista y llamarlo en cada tecla. No cambia lo que recibe.
 */
export function crearBuscadorDeDistritos<D extends DistritoBuscable>(
  distritos: readonly D[],
  nombresConocidos: readonly NombreConocido[],
): (texto: string, limite?: number) => DistritoHallado<D>[] {
  const conocidos = new Map<string, string[]>();
  for (const { codigo, nombre } of nombresConocidos) {
    conocidos.set(codigo, [...(conocidos.get(codigo) ?? []), nombre]);
  }
  const buscar = crearBuscador(distritos, (distrito) => ({
    codigo: distrito.codigo,
    nombre: distrito.nombre,
    otros: conocidos.get(distrito.codigo) ?? [],
    contexto: distrito.provincia,
  }));
  return (texto, limite = LIMITE_DE_DISTRITOS) =>
    buscar(texto, limite).map(({ dato, otroNombre }) =>
      otroNombre === undefined
        ? { distrito: dato }
        : { distrito: dato, nombreConocido: otroNombre },
    );
}
