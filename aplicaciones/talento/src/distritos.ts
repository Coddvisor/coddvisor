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
// Cómo se ordena. Cada distrito toma su mejor coincidencia, de más a menos parecida:
//   1. el nombre es igual a lo escrito, o lo es un nombre conocido («sjl»);
//   2. el nombre, o un nombre conocido, empieza igual;
//   3. cada parte de lo escrito empieza una palabra del nombre («juan lur» halla «San Juan de Lurigancho»);
//   4. cada parte está dentro del nombre («ictoria» halla «La Victoria»);
//   5. las partes se reparten entre el nombre, sus nombres conocidos y la provincia («san juan bautista
//      huamanga» deja el de Huamanga y no el de Maynas).
// En cada paso el nombre oficial va antes que un nombre conocido. Los empates se resuelven por nombre, luego
// por provincia y luego por código, sin depender del idioma del aparato, para que dos aparatos vean la misma
// lista y la prueba no cambie.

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

const MARCAS_QUE_SE_QUITAN = /\p{M}/gu;
const LO_QUE_NO_ES_LETRA_NI_NUMERO = /[^\p{L}\p{N}]+/gu;

/**
 * El texto para comparar, nunca para mostrar: minúsculas, sin tildes (la «ñ» queda «n», porque quien escribe
 * desde un teléfono sin ella igual busca «Ñaña»), con cada grupo de signos o espacios vuelto un solo espacio
 * y sin espacios a los lados.
 */
export function plegarParaBuscar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(MARCAS_QUE_SE_QUITAN, "")
    .toLowerCase()
    .replace(LO_QUE_NO_ES_LETRA_NI_NUMERO, " ")
    .trim();
}

/** Un nombre ya plegado, con sus palabras, para no plegarlo en cada tecla. */
interface Nombre {
  readonly plegado: string;
  readonly palabras: readonly string[];
}

function nombreDe(texto: string): Nombre {
  const plegado = plegarParaBuscar(texto);
  return { plegado, palabras: plegado === "" ? [] : plegado.split(" ") };
}

interface Entrada<D extends DistritoBuscable> {
  readonly distrito: D;
  readonly oficial: Nombre;
  readonly provincia: Nombre;
  readonly conocidos: { readonly original: string; readonly nombre: Nombre }[];
}

/** Lo escrito, ya plegado y partido en palabras. */
interface Consulta {
  readonly plegada: string;
  readonly partes: readonly string[];
}

/**
 * Qué tan parecido es un nombre a lo escrito: 0 igual, 1 empieza igual, 2 cada parte empieza una palabra,
 * 3 cada parte está dentro; `undefined` si no se parece.
 */
function nivelEn(nombre: Nombre, consulta: Consulta): number | undefined {
  if (nombre.plegado === consulta.plegada) return 0;
  if (nombre.plegado.startsWith(consulta.plegada)) return 1;
  if (
    consulta.partes.every((parte) => nombre.palabras.some((palabra) => palabra.startsWith(parte)))
  ) {
    return 2;
  }
  if (consulta.partes.every((parte) => nombre.plegado.includes(parte))) return 3;
  return undefined;
}

/** El peor lugar posible: coincidir repartiendo las partes entre nombre, nombres conocidos y provincia. */
const REPARTIDO = 8;

interface Coincidencia {
  readonly lugar: number;
  readonly conocido?: string;
}

function mejorCoincidencia<D extends DistritoBuscable>(
  entrada: Entrada<D>,
  consulta: Consulta,
): Coincidencia | undefined {
  // El nombre oficial va antes que un conocido en el mismo nivel: 2n contra 2n + 1.
  let mejor: Coincidencia | undefined;
  const nivelOficial = nivelEn(entrada.oficial, consulta);
  if (nivelOficial !== undefined) mejor = { lugar: 2 * nivelOficial };
  for (const conocido of entrada.conocidos) {
    const nivel = nivelEn(conocido.nombre, consulta);
    if (nivel === undefined) continue;
    const lugar = 2 * nivel + 1;
    if (mejor === undefined || lugar < mejor.lugar) mejor = { lugar, conocido: conocido.original };
  }
  if (mejor !== undefined) return mejor;

  // Ninguno solo alcanza: cada parte busca su lugar donde sea, y se anota el nombre conocido si fue el único que la tuvo.
  let conocidoUsado: string | undefined;
  for (const parte of consulta.partes) {
    if (entrada.oficial.plegado.includes(parte) || entrada.provincia.plegado.includes(parte))
      continue;
    const quien = entrada.conocidos.find((conocido) => conocido.nombre.plegado.includes(parte));
    if (quien === undefined) return undefined;
    conocidoUsado ??= quien.original;
  }
  return conocidoUsado === undefined
    ? { lugar: REPARTIDO }
    : { lugar: REPARTIDO, conocido: conocidoUsado };
}

function comparar(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Arma el buscador sobre la lista del país y sus nombres conocidos. Pliega los nombres una sola vez, así que
 * conviene armarlo una vez por lista y llamarlo en cada tecla. No cambia lo que recibe.
 */
export function crearBuscadorDeDistritos<D extends DistritoBuscable>(
  distritos: readonly D[],
  nombresConocidos: readonly NombreConocido[],
): (texto: string, limite?: number) => DistritoHallado<D>[] {
  const entradas = new Map<string, Entrada<D>>();
  for (const distrito of distritos) {
    entradas.set(distrito.codigo, {
      distrito,
      oficial: nombreDe(distrito.nombre),
      provincia: nombreDe(distrito.provincia),
      conocidos: [],
    });
  }
  for (const conocido of nombresConocidos) {
    const entrada = entradas.get(conocido.codigo);
    if (entrada === undefined) continue;
    const nombre = nombreDe(conocido.nombre);
    if (nombre.plegado !== "") entrada.conocidos.push({ original: conocido.nombre, nombre });
  }
  const todas = [...entradas.values()];

  return (texto, limite = LIMITE_DE_DISTRITOS) => {
    const plegada = plegarParaBuscar(texto);
    if (plegada === "" || !(limite > 0)) return [];
    const consulta: Consulta = { plegada, partes: plegada.split(" ") };

    const hallados: { entrada: Entrada<D>; coincidencia: Coincidencia }[] = [];
    for (const entrada of todas) {
      const coincidencia = mejorCoincidencia(entrada, consulta);
      if (coincidencia !== undefined) hallados.push({ entrada, coincidencia });
    }
    hallados.sort(
      (a, b) =>
        a.coincidencia.lugar - b.coincidencia.lugar ||
        comparar(a.entrada.oficial.plegado, b.entrada.oficial.plegado) ||
        comparar(a.entrada.provincia.plegado, b.entrada.provincia.plegado) ||
        comparar(a.entrada.distrito.codigo, b.entrada.distrito.codigo),
    );
    return hallados
      .slice(0, limite)
      .map(({ entrada, coincidencia }) =>
        coincidencia.conocido === undefined
          ? { distrito: entrada.distrito }
          : { distrito: entrada.distrito, nombreConocido: coincidencia.conocido },
      );
  };
}
