// Buscar por nombre mientras se escribe: distritos (RF-TAL-32) y puestos (RF-TAL-48).
// Se busca en el teléfono, sobre una lista que ya bajó: aquí no hay red ni React.
//
// Promete: dado lo que la persona escribió, devuelve los datos cuyo nombre, otro nombre
//   o contexto coinciden, sin mirar mayúsculas, tildes ni signos, los más parecidos
//   primero y siempre en el mismo orden; vacío si ninguno coincide o no se escribió nada.
//
// Cómo se ordena. Cada dato toma su mejor coincidencia, de más a menos parecida:
//   1. el nombre es igual a lo escrito, o lo es otro nombre («sjl»);
//   2. el nombre, u otro nombre, empieza igual;
//   3. cada parte de lo escrito empieza una palabra del nombre («juan lur» halla «San Juan de Lurigancho»);
//   4. cada parte está dentro del nombre («ictoria» halla «La Victoria»);
//   5. las partes se reparten entre el nombre, sus otros nombres y el contexto («san juan bautista
//      huamanga» deja el de Huamanga y no el de Maynas).
// En cada paso el nombre va antes que otro nombre. Los empates se resuelven por nombre, luego por contexto y
// luego por código, sin depender del idioma del aparato: dos aparatos ven la misma lista.

/** Con qué se busca un dato. */
export interface ComoSeBusca {
  /** Lo distingue de los demás: con dos iguales, vale el último. */
  readonly codigo: string;
  readonly nombre: string;
  readonly otros?: readonly string[];
  /** Lo que ayuda a distinguirlo sin ser su nombre: la provincia de un distrito. */
  readonly contexto?: string;
}

/** Un dato hallado, y el otro nombre por el que se halló cuando el suyo no bastó. */
export interface Hallado<T> {
  readonly dato: T;
  readonly otroNombre?: string;
}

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

interface Entrada<T> {
  readonly dato: T;
  readonly codigo: string;
  readonly suyo: Nombre;
  readonly contexto: Nombre;
  readonly otros: readonly { readonly original: string; readonly nombre: Nombre }[];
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

/** El peor lugar posible: coincidir repartiendo las partes entre nombre, otros nombres y contexto. */
const REPARTIDO = 8;

interface Coincidencia {
  readonly lugar: number;
  readonly otro?: string;
}

function mejorCoincidencia<T>(entrada: Entrada<T>, consulta: Consulta): Coincidencia | undefined {
  // El nombre va antes que otro nombre en el mismo nivel: 2n contra 2n + 1.
  let mejor: Coincidencia | undefined;
  const nivelSuyo = nivelEn(entrada.suyo, consulta);
  if (nivelSuyo !== undefined) mejor = { lugar: 2 * nivelSuyo };
  for (const otro of entrada.otros) {
    const nivel = nivelEn(otro.nombre, consulta);
    if (nivel === undefined) continue;
    const lugar = 2 * nivel + 1;
    if (mejor === undefined || lugar < mejor.lugar) mejor = { lugar, otro: otro.original };
  }
  if (mejor !== undefined) return mejor;

  // Ninguno solo alcanza: cada parte busca su lugar donde sea, y se anota el otro nombre si fue el único que la tuvo.
  let usado: string | undefined;
  for (const parte of consulta.partes) {
    if (entrada.suyo.plegado.includes(parte) || entrada.contexto.plegado.includes(parte)) continue;
    const quien = entrada.otros.find((otro) => otro.nombre.plegado.includes(parte));
    if (quien === undefined) return undefined;
    usado ??= quien.original;
  }
  return usado === undefined ? { lugar: REPARTIDO } : { lugar: REPARTIDO, otro: usado };
}

function comparar(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Arma el buscador sobre una lista. Pliega los nombres una sola vez, así que conviene armarlo una vez por
 * lista y llamarlo en cada tecla. No cambia lo que recibe.
 */
export function crearBuscador<T>(
  lista: readonly T[],
  comoSeBusca: (dato: T) => ComoSeBusca,
): (texto: string, limite: number) => Hallado<T>[] {
  const entradas = new Map<string, Entrada<T>>();
  for (const dato of lista) {
    const { codigo, nombre, otros = [], contexto = "" } = comoSeBusca(dato);
    entradas.set(codigo, {
      dato,
      codigo,
      suyo: nombreDe(nombre),
      contexto: nombreDe(contexto),
      otros: otros
        .map((original) => ({ original, nombre: nombreDe(original) }))
        .filter((otro) => otro.nombre.plegado !== ""),
    });
  }
  const todas = [...entradas.values()];

  return (texto, limite) => {
    const plegada = plegarParaBuscar(texto);
    if (plegada === "" || !(limite > 0)) return [];
    const consulta: Consulta = { plegada, partes: plegada.split(" ") };

    const hallados: { entrada: Entrada<T>; coincidencia: Coincidencia }[] = [];
    for (const entrada of todas) {
      const coincidencia = mejorCoincidencia(entrada, consulta);
      if (coincidencia !== undefined) hallados.push({ entrada, coincidencia });
    }
    hallados.sort(
      (a, b) =>
        a.coincidencia.lugar - b.coincidencia.lugar ||
        comparar(a.entrada.suyo.plegado, b.entrada.suyo.plegado) ||
        comparar(a.entrada.contexto.plegado, b.entrada.contexto.plegado) ||
        comparar(a.entrada.codigo, b.entrada.codigo),
    );
    return hallados
      .slice(0, limite)
      .map(({ entrada, coincidencia }) =>
        coincidencia.otro === undefined
          ? { dato: entrada.dato }
          : { dato: entrada.dato, otroNombre: coincidencia.otro },
      );
  };
}
