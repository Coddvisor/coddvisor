// El informe por ola: qué requerimientos de arquitectura/requerimientos/ están
// cumplidos y cuáles no. Casi todos se cumplen con una prueba que corrió y pasó;
// los pocos que ninguna prueba automática puede comprobar (un trámite, un
// ensayo), con una constancia en constancias.json.
//
// Promete: leer cada requerimiento (código, nombre, olas y cómo se comprueba),
// el estado de cada ola, las constancias y lo que corrió Vitest, y decir por ola
// qué está cumplido. Da una falta por cada requerimiento mal escrito o sin ola,
// cada código mal escrito o que no existe en el nombre de una prueba o en una
// constancia, cada constancia de un requerimiento que se comprueba con una
// prueba, y cada ola cerrada con algo sin cumplir.
// Asume: recibe el texto ya leído. Es código puro, como requisitos.ts:
// requerimientos.mjs lee los archivos y le pasa lo que encontró.

import type { PausaDeFlujos } from "./flujos-en-pausa.ts";

/** Un archivo leído: su ruta, para los mensajes, y su texto. */
export interface Archivo {
  readonly ruta: string;
  readonly texto: string;
}

export type EstadoDeOla = "pendiente" | "abierta" | "cerrada";
/** Si la ola ya tiene todos sus requerimientos en la carpeta. */
export type SusRequerimientos = "completos" | "por pasar";

/** Una fila de olas.json. */
export interface Ola {
  readonly ola: number;
  readonly nombre: string;
  readonly estado: EstadoDeOla;
  readonly requerimientos: SusRequerimientos;
}

/** Cómo se comprueba un requerimiento. Lo dice su tercera parte. */
export type SeComprueba = "prueba" | "constancia";

export interface Requerimiento {
  readonly codigo: string;
  readonly nombre: string;
  /** En orden y sin repetir. Un requerimiento puede repartirse entre varias olas. */
  readonly olas: readonly number[];
  readonly comprueba: SeComprueba;
  readonly ruta: string;
}

/** Una fila de constancias.json: lo que acredita que se cumple un requerimiento que ninguna prueba automática comprueba. */
export interface Constancia {
  readonly requerimiento: string;
  /** El día en que se constató, AAAA-MM-DD. */
  readonly fecha: string;
  readonly acredita: string;
  /** Dónde lo puede ver quien aprueba: una página, un archivo, una configuración. */
  readonly donde: string;
}

export interface Leidos {
  readonly requerimientos: readonly Requerimiento[];
  /** El archivo de cada código con título, aunque su requerimiento esté mal escrito. */
  readonly titulos: ReadonlyMap<string, string>;
  readonly faltas: readonly string[];
}

/** El nombre completo de una prueba que corrió, y si cuenta. */
export interface NombreDePrueba {
  readonly ruta: string;
  readonly nombre: string;
  /** Solo cuenta la que pasó. Una saltada, pendiente, que falló o que se espera que falle no prueba nada. */
  readonly cuenta: boolean;
}

export interface InformeDeOla {
  readonly ola: Ola;
  readonly conPrueba: readonly string[];
  readonly sinPrueba: readonly string[];
  readonly conConstancia: readonly string[];
  readonly sinConstancia: readonly string[];
}

export interface Informe {
  readonly olas: readonly InformeDeOla[];
  readonly faltas: readonly string[];
}

/** Un código bien escrito: RF o RNF, tres letras mayúsculas y dos cifras. */
const CODIGO = /^(RF|RNF)-[A-Z]{3}-\d{2}$/;
const TITULO = /^## ((?:RF|RNF)-[A-Z]{3}-\d{2}) (\S.*)$/;
const ARCHIVO = /^((?:RF|RNF)-[A-Z]{3})\.md$/;

/**
 * Dónde viven los requerimientos, desde la raíz del repositorio. En la carpeta
 * del sistema solo van ellos, LEEME.md, olas.json y constancias.json: otro
 * archivo es una falta. Talento tiene su propia carpeta, donde sus
 * requerimientos conviven con sus demás documentos: de ahí se leen solo los
 * archivos con nombre de requerimientos (RF-TAL.md). Un solo informe, con las
 * mismas olas y las mismas constancias para los dos.
 */
export const CARPETAS = {
  sistema: "arquitectura/requerimientos",
  talento: "arquitectura/talento",
} as const;

/**
 * Las carpetas donde toda prueba nombra un requerimiento de su módulo. Son las
 * de Talento, por el principio 1 de su constitución (arquitectura/talento/RF-TAL.md):
 * nada se construye sin su requerimiento. Una prueba de ahí que no nombra
 * ninguno frena la verificación aunque su ola esté abierta, y aunque no haya
 * pasado: lo que falta no es la prueba, es lo que la pidió.
 */
export const PIDEN_SU_REQUERIMIENTO: ReadonlyArray<{
  readonly carpeta: string;
  readonly modulo: string;
}> = [
  { carpeta: "aplicaciones/talento/", modulo: "RF-TAL" },
  { carpeta: "modulos/empleo/", modulo: "RF-TAL" },
];

/** Si el nombre es el del archivo de un módulo: RF-TAL.md, RNF-SEG.md. */
export function esDeUnModulo(nombre: string): boolean {
  return ARCHIVO.test(nombre);
}
const OLA = /^Ola: (.*)$/;
// Cualquier línea que diga la ola, aunque esté mal escrita: «ola:1», «**Ola:** 1»,
// «__Ola:__ 1», «Óla: 1». Se busca en la forma simple de la línea (canonica).
const ALGUNA_OLA = /^\**\s*ola\s*\**\s*:/;
const LISTA_DE_OLAS = /^\d+(?:(?:, \d+)* y \d+)?$/;
const PARTES = ["**La regla.**", "**De fábrica.**"];
// La tercera parte dice cómo se comprueba: los casos de su prueba, o lo que
// acredita su constancia. Lleva una de las dos, una sola vez.
const TERCERA: Readonly<Record<SeComprueba, string>> = {
  prueba: "**Casos que cubre su prueba:**",
  constancia: "**Qué acredita su constancia:**",
};
const TODAS_LAS_PARTES = [...PARTES, ...Object.values(TERCERA)];
const ESTADOS: readonly EstadoDeOla[] = ["pendiente", "abierta", "cerrada"];
const REQUERIMIENTOS: readonly SusRequerimientos[] = ["completos", "por pasar"];

// Lo que va delante de un texto en una lista o una cita: la sangría, «>», «-»,
// «*», «+» o «1.». GitHub muestra el texto igual con o sin eso delante.
const MARCAS = /^[ \t]*(?:(?:>[ \t]?|[*+-][ \t]+|\d{1,9}[.)][ \t]+)[ \t]*)*/;
const sinMarcas = (linea: string) => linea.replace(MARCAS, "");

// La forma simple de una línea, para reconocer la ola aunque esté escrita
// distinto («OLA: 1», «Óla: 1», «__Ola:__ 1»): sin marcas de lista o cita, sin
// tildes, en minúsculas, con «_» como «*» (las dos marcan negrita) y con un solo
// espacio entre palabras.
function canonica(linea: string): string {
  return sinMarcas(linea)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("_", "*")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Si el texto empieza con esta parte, escrita tal cual y seguida de un espacio
 * o del fin de la línea. Pegada a una letra («**La regla.**Algo»), GitHub no la
 * muestra en negrita: muestra los asteriscos.
 */
const empiezaCon = (texto: string, parte: string) =>
  texto.startsWith(parte) && (texto.length === parte.length || texto[parte.length] === " ");
/** La parte con que empieza el texto, escrita tal cual, o undefined. */
const parteDe = (texto: string) => TODAS_LAS_PARTES.find((parte) => empiezaCon(texto, parte));
const esParte = (texto: string) => parteDe(texto) !== undefined;

// Lo que GitHub muestra como título: «### X», « ## X», «##\tX», y dentro de
// una lista o una cita, con cualquier sangría, «- ## X», «1. ## X», «> ## X»,
// «    ## X». Solo «## RF-VEN-01 Su nombre», al empezar la línea, abre un
// requerimiento; otro título haría que uno quedara escrito donde el informe no
// lo lee. «#1 en ventas» o «2026 # de boletas» no son títulos.
const ES_TITULO = new RegExp(`${MARCAS.source}#{1,6}(?:[ \\t]|$)`);
// Una línea de solo «=» o «-» debajo de un texto lo vuelve título en GitHub,
// también con sangría o dentro de una cita. Después de una marca de lista ya es
// otro párrafo: «- - -» es una raya, no un subrayado.
const SUBRAYADO = /^(?:=+|-+)[ \t]*$/;
const SANGRIA_Y_CITA = /^[ \t]*(?:>[ \t]*)*/;
// El archivo de un módulo usa solo el Markdown que necesita: títulos, párrafos,
// listas con «-» o «1.», tablas, citas y código dentro de una línea. Lo demás
// puede esconder un texto o mostrarlo distinto de como lo lee el informe, y
// buscar cada forma de hacerlo no termina nunca: un enlace vacío delante de una
// parte, una etiqueta partida en dos líneas, una nota al pie. Por eso no van:
// - Un bloque de código, un comentario, «<?», «<!» ni «<» pegado a una letra
//   («<div», «</details», «<S/ 700»), que es o puede ser una etiqueta de HTML.
const ESCONDE = /^\s*(?:```|~~~)|<[!?]|<\/?[A-Za-z]/;
// - Una barra delante de un signo («Ola\:») ni una entidad («&#108;», «&amp;»),
//   que GitHub muestra como el signo mientras el informe lee otra cosa.
const DISFRAZA = /\\[!-/:-@[-`{-~]|&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/i;
// - «_», «[», «]» ni «\», que arman negritas, enlaces, imágenes, notas al pie y
//   escapes.
const SIGNO_QUE_NO_VA = /[_[\]\\]/;
const CORCHETES =
  "corchetes, que en GitHub arman enlaces, imágenes y notas al pie: un enlace vacío no se ve, y una definición de enlace o una nota al pie no se muestra donde está escrita";
const SIGNOS_QUE_NO_VAN: Readonly<Record<string, string>> = {
  _: "«_», que en GitHub vuelve negrita o cursiva el texto, como «*»",
  "[": CORCHETES,
  "]": CORCHETES,
  "\\": "una barra invertida («\\»), que en GitHub escapa el signo que sigue",
};
// - «*» fuera de las partes: la negrita es solo de ellas, escritas tal cual al
//   empezar la línea (problemaDeTexto).
// - Una parte o una ola en la celda de una tabla: GitHub muestra la cabecera de
//   una tabla en negrita, como una parte, y el informe no la lee como tal.
const DICE_UNA_PARTE =
  /^(?:la regla[.:]|de fabrica[.:]|casos que cubre su prueba|que acredita su constancia)/;
function celdaConParte(linea: string): boolean {
  if (!linea.includes("|")) return false;
  return linea.split("|").some((celda) => {
    const simple = canonica(celda).replaceAll("*", "").trim();
    return DICE_UNA_PARTE.test(simple) || ALGUNA_OLA.test(simple);
  });
}
// Los caracteres que usan estos archivos: el ASCII que se ve, las letras del
// castellano y del portugués, y unos pocos signos. Cualquier otro puede verse
// como uno de estos y leerse distinto (la «O» cirílica, la «L» de los números
// romanos, las letras de ancho completo) o no verse (un espacio de ancho cero,
// el espacio en blanco del braille). Si hace falta uno más, se agrega aquí, en
// una solicitud.
const PERMITIDOS = "áéíóúÁÉÍÓÚñÑüÜ¿¡«»ãõçâêôàÃÕÇÂÊÔÀ“”‘’–—…°ºª€×→≥≤½²³±";
const AJENO = new RegExp(`[^\\x20-\\x7E${PERMITIDOS}]`, "u");

/** Lo que tiene de malo un carácter que estos archivos no usan, y qué hacer, o undefined. */
function caracterAjeno(texto: string): string | undefined {
  const ajeno = AJENO.exec(texto)?.[0];
  if (ajeno === undefined) return undefined;
  if (INVISIBLE.test(ajeno)) {
    return `lleva un carácter que no se ve (${visible(ajeno)}). Escriba esa parte de nuevo, a mano`;
  }
  if (ajeno === "\t")
    return "lleva un tabulador, un carácter que estos archivos no usan. Use espacios";
  if (OTRO_ESPACIO.test(ajeno)) {
    return `lleva un espacio que no es el común (${visible(ajeno)}), como los que deja copiar de un documento. Escríbalo como espacio común`;
  }
  return `lleva ${visible(ajeno)}, un carácter que estos archivos no usan: puede verse como otro y leerse distinto. Si hace falta, se agrega a PERMITIDOS en herramientas/requerimientos.ts`;
}
// Un carácter que no se ve (un espacio de ancho cero, un guion suave) hace que
// una línea se vea igual y se lea distinto.
const INVISIBLE = /\p{Cf}/u;
// Un espacio que se ve como el común y no lo es: el de no cortar, el fino.
const OTRO_ESPACIO = /\p{Zs}/u;

function leerOlasDeTexto(texto: string): number[] | string {
  if (!LISTA_DE_OLAS.test(texto)) {
    return `«Ola: ${texto}» no se entiende. Se escribe «Ola: 1», «Ola: 0 y 1» o «Ola: 1, 2 y 3»`;
  }
  const numeros = texto.split(/, | y /).map(Number);
  for (let i = 1; i < numeros.length; i++) {
    if ((numeros[i] ?? 0) <= (numeros[i - 1] ?? 0)) {
      return `«Ola: ${texto}» repite o desordena las olas: van de menor a mayor, una vez cada una`;
    }
  }
  return numeros;
}

/** Si la línea dice la ola o empieza una parte: solo va dentro de un requerimiento. */
function esDeUnRequerimiento(linea: string): boolean {
  return ALGUNA_OLA.test(canonica(linea)) || esParte(sinMarcas(linea));
}

/** Un texto con sus caracteres raros a la vista: un guion que no es el común se muestra «RF[U+2011]VEN». */
function visible(texto: string): string {
  return texto.replace(
    new RegExp(`[^\\x20-\\x7E${PERMITIDOS}]`, "gu"),
    (c) => `[U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}]`,
  );
}

/**
 * Lo que tiene de malo cualquier línea del archivo de un módulo, también la
 * primera, o undefined: un carácter que no se ve o se ve como otro, lo que
 * GitHub esconde o muestra lejos, y lo que muestra distinto de como lo lee el
 * informe.
 */
function problemaDeTexto(linea: string): string | undefined {
  const ajeno = caracterAjeno(linea);
  if (ajeno !== undefined) return ajeno;
  if (ESCONDE.test(linea)) {
    return "el archivo de un módulo no lleva bloques de código, comentarios ni HTML, porque esconden lo que llevan dentro. Un «<» pegado a una letra («<div», «<S/ 700») cuenta como HTML: escriba «< S/ 700», con un espacio, o «menos de»";
  }
  if (DISFRAZA.test(linea)) {
    return "lleva una barra de escape o una entidad de HTML («\\:», «&#108;», «&amp;»), que GitHub muestra como otro signo. Escriba el signo tal cual";
  }
  const signo = SIGNO_QUE_NO_VA.exec(linea)?.[0];
  if (signo !== undefined) {
    return `lleva ${SIGNOS_QUE_NO_VAN[signo] ?? signo}. Escríbalo sin ese signo`;
  }
  const parte = parteDe(linea);
  if ((parte === undefined ? linea : linea.slice(parte.length)).includes("*")) {
    return `lleva «*» fuera de una parte. La negrita es solo de las partes, escritas tal cual al empezar la línea, sin sangría, guion ni «>» delante y con un espacio después: ${TODAS_LAS_PARTES.map((p) => `«${p}»`).join(", ")}. Otra negrita o cursiva, o una parte escrita de otra forma, GitHub la muestra y el informe no la lee. Las listas van con «-», y un asterisco de nota o de multiplicar se escribe «(1)» o «por»`;
  }
  if (celdaConParte(linea)) {
    return "lleva una parte o la ola en una celda de tabla. GitHub muestra la cabecera de una tabla en negrita, como una parte, y el informe no la lee como tal. Escriba la parte fuera de la tabla, tal cual";
  }
  return undefined;
}

/** Lo que tiene de malo una línea del archivo de un módulo después de la primera, o undefined. */
function problemaDeLinea(linea: string, anterior: string): string | undefined {
  const problema = problemaDeTexto(linea);
  if (problema !== undefined) return problema;
  // Con sangría o dentro de una cita, «---» debajo de un texto también lo
  // vuelve título.
  if (SUBRAYADO.test(linea.replace(SANGRIA_Y_CITA, "")) && sinMarcas(anterior).trim() !== "") {
    return "una línea de solo «=» o «-» vuelve título el texto de arriba. Los títulos se escriben «## RF-VEN-01 Su nombre»";
  }
  if (TITULO.test(linea)) return undefined;
  if (ES_TITULO.test(linea)) {
    return `«${linea}» parece un título y no es el de un requerimiento. Se escribe «## RF-VEN-01 Su nombre», al empezar la línea`;
  }
  return undefined;
}

/** Lee los archivos de un módulo (RF-VEN.md, RNF-SEG.md). LEEME.md y olas.json no se pasan. */
export function leerRequerimientos(archivos: readonly Archivo[]): Leidos {
  const requerimientos: Requerimiento[] = [];
  const faltas: string[] = [];
  const vistos = new Map<string, string>();
  const titulos = new Map<string, string>();

  for (const archivo of archivos) {
    const modulo = ARCHIVO.exec(archivo.ruta.split("/").pop() ?? "")?.[1];
    if (modulo === undefined) {
      faltas.push(
        `${archivo.ruta}: en arquitectura/requerimientos/ solo van LEEME.md, olas.json, constancias.json y un archivo por módulo (RF-VEN.md, RNF-SEG.md).`,
      );
      continue;
    }

    // Un archivo guardado en Windows trae \r\n, y a veces una marca que no se
    // ve al empezar: se leen como si no estuvieran. Una «é» escrita en dos
    // caracteres («e» y la tilde) se lee como la «é» de siempre.
    const lineas = archivo.texto
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .normalize("NFC")
      .split("\n");
    const tituloDelModulo = lineas[0] ?? "";
    if (!tituloDelModulo.startsWith(`# ${modulo} `)) {
      faltas.push(`${archivo.ruta}: la primera línea es «# ${modulo} Su nombre».`);
    } else {
      // El título del módulo tampoco esconde nada: un «<script>» al final
      // escondería en GitHub todo el archivo.
      const problema = problemaDeTexto(tituloDelModulo);
      if (problema !== undefined) faltas.push(`${archivo.ruta}, línea 1: ${problema}.`);
    }

    const inicios: number[] = [];
    lineas.forEach((linea, i) => {
      if (i === 0) return;
      const problema = problemaDeLinea(linea, lineas[i - 1] ?? "");
      if (problema !== undefined) faltas.push(`${archivo.ruta}, línea ${i + 1}: ${problema}.`);
      else if (TITULO.test(linea)) inicios.push(i);
      // Antes del primer título no va ni una ola ni una parte: serían de un
      // requerimiento escrito sin su título, que el informe no leería.
      else if (inicios.length === 0 && esDeUnRequerimiento(linea)) {
        faltas.push(
          `${archivo.ruta}, línea ${i + 1}: está fuera de un requerimiento. ¿Le falta su título «## RF-VEN-01 Su nombre»?`,
        );
      }
    });

    inicios.forEach((inicio, n) => {
      const partes = TITULO.exec(lineas[inicio] ?? "");
      const cuerpo = lineas.slice(inicio + 1, inicios[n + 1] ?? lineas.length);
      const codigo = partes?.[1] ?? "";
      const nombre = partes?.[2] ?? "";
      if (!titulos.has(codigo)) titulos.set(codigo, archivo.ruta);
      const dondeVa = `${codigo.slice(0, codigo.lastIndexOf("-"))}.md`;
      if (dondeVa !== `${modulo}.md`) {
        faltas.push(`${archivo.ruta}: ${codigo} va en ${dondeVa}, el archivo de su módulo.`);
      }
      const anterior = vistos.get(codigo);
      if (anterior !== undefined) {
        faltas.push(`${codigo} aparece dos veces: en ${anterior} y en ${archivo.ruta}.`);
        return;
      }
      vistos.set(codigo, archivo.ruta);

      const primera = cuerpo.find((linea) => linea.trim() !== "") ?? "";
      const ola = OLA.exec(primera);
      if (!ola) {
        faltas.push(
          `${archivo.ruta}: ${codigo} no dice su ola. La primera línea después del título es «Ola: 1».`,
        );
        return;
      }
      const olas = leerOlasDeTexto(ola[1] ?? "");
      if (typeof olas === "string") {
        faltas.push(`${archivo.ruta}: ${codigo}: ${olas}.`);
        return;
      }
      // Una ola o una parte de más delata otro requerimiento escondido dentro
      // de este, con un título que el informe no ve como título.
      // Se cuentan sin la sangría ni las marcas de lista o cita: GitHub las
      // muestra igual.
      const textos = cuerpo.map(sinMarcas);
      const simples = cuerpo.map(canonica);
      const veces = (prueba: (texto: string) => boolean) => textos.filter(prueba).length;
      if (simples.filter((simple) => ALGUNA_OLA.test(simple)).length > 1) {
        faltas.push(
          `${archivo.ruta}: ${codigo} dice su ola dos veces. ¿Hay otro requerimiento dentro, sin su título?`,
        );
      }
      for (const parte of TODAS_LAS_PARTES) {
        const n = veces((texto) => empiezaCon(texto, parte));
        if (n > 1) {
          faltas.push(
            `${archivo.ruta}: ${codigo} tiene «${parte}» ${n} veces. ¿Hay otro requerimiento dentro, sin su título?`,
          );
        }
      }
      // La ola y cada parte empiezan su propio párrafo. Pegadas a la línea de
      // arriba podrían quedar dentro de algo que GitHub no muestra: el título
      // de un enlace, una etiqueta abierta.
      textos.forEach((texto, k) => {
        const que = ALGUNA_OLA.test(simples[k] ?? "") ? "la ola" : parteDe(texto);
        if (que !== undefined && k > 0 && (textos[k - 1] ?? "").trim() !== "") {
          faltas.push(
            `${archivo.ruta}: en ${codigo}, ${que === "la ola" ? que : `«${que}»`} va en su propio párrafo, con una línea en blanco antes.`,
          );
        }
      });
      for (const parte of PARTES) {
        if (veces((texto) => empiezaCon(texto, parte)) === 0) {
          faltas.push(`${archivo.ruta}: a ${codigo} le falta «${parte}».`);
        }
      }
      // Cada parte dice algo: en su misma línea o debajo, antes de la siguiente.
      for (const parte of TODAS_LAS_PARTES) {
        const desde = textos.findIndex((texto) => empiezaCon(texto, parte));
        if (desde === -1) continue;
        const hasta = textos.findIndex((texto, i) => i > desde && esParte(texto));
        const dice = [
          (textos[desde] ?? "").slice(parte.length),
          ...textos.slice(desde + 1, hasta === -1 ? textos.length : hasta),
        ];
        if (dice.every((texto) => texto.trim() === "")) {
          faltas.push(`${archivo.ruta}: en ${codigo}, «${parte}» está vacía.`);
        }
      }
      const formas = (Object.keys(TERCERA) as SeComprueba[]).filter(
        (forma) => veces((texto) => empiezaCon(texto, TERCERA[forma])) > 0,
      );
      const [comprueba] = formas;
      if (comprueba === undefined) {
        faltas.push(
          `${archivo.ruta}: a ${codigo} le falta «${TERCERA.prueba}» (o «${TERCERA.constancia}», si ninguna prueba automática lo puede comprobar).`,
        );
        return;
      }
      if (formas.length > 1) {
        faltas.push(
          `${archivo.ruta}: ${codigo} lleva «${TERCERA.prueba}» y «${TERCERA.constancia}». Se comprueba con una prueba o con una constancia, no con las dos.`,
        );
        return;
      }
      requerimientos.push({ codigo, nombre, olas, comprueba, ruta: archivo.ruta });
    });
  }
  return { requerimientos, titulos, faltas };
}

// La primera clave repetida de un objeto del JSON. JSON.parse se queda con la
// última sin avisar: con «"estado": "cerrada", "estado": "abierta"» quien revisa
// lee cerrada y el informe, abierta.
function claveRepetida(texto: string): string | undefined {
  const objetos: (Set<string> | null)[] = [];
  const dosPuntos = /\s*:/y;
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    if (c === '"') {
      let fin = i + 1;
      while (fin < texto.length && texto[fin] !== '"') fin += texto[fin] === "\\" ? 2 : 1;
      const cadena = texto.slice(i, fin + 1);
      i = fin + 1;
      dosPuntos.lastIndex = i;
      const claves = objetos.at(-1);
      if (claves && dosPuntos.test(texto)) {
        const clave = JSON.parse(cadena) as string;
        if (claves.has(clave)) return clave;
        claves.add(clave);
      }
      continue;
    }
    if (c === "{") objetos.push(new Set());
    else if (c === "[") objetos.push(null);
    else if (c === "}" || c === "]") objetos.pop();
    i++;
  }
  return undefined;
}

// Una clave que se parece a la de verdad («Estado», «estado » o con una letra
// de otro alfabeto) se lee como otra: quien revisa ve una cosa y el informe usa
// otra. Solo se aceptan estas.
const CLAVES_DEL_ARCHIVO = ["comentario", "olas"];
const CLAVES_DE_UNA_OLA = ["ola", "nombre", "estado", "requerimientos"];
const CLAVES_DE_CONSTANCIAS = ["comentario", "constancias"];
const CLAVES_DE_UNA_CONSTANCIA = ["requerimiento", "fecha", "acredita", "donde"] as const;

function clavesDeMas(
  objeto: object,
  permitidas: readonly string[],
  archivo: string,
  donde: string,
): void {
  const demas = Object.keys(objeto).filter((clave) => !permitidas.includes(clave));
  if (demas.length > 0) {
    throw new Error(
      `${archivo}: ${donde} no lleva ${demas.map((c) => `«${c}»`).join(", ")}. Solo lleva ${permitidas.join(", ")}.`,
    );
  }
}

/** Lee un JSON que tiene que ser un objeto sin claves repetidas. */
function leerObjeto(textoLeido: string, archivo: string): object {
  // La marca que deja Windows al empezar no es parte del JSON.
  const texto = textoLeido.replace(/^\uFEFF/, "");
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch (error) {
    throw new Error(
      `${archivo}: no se entiende (${error instanceof Error ? error.message : String(error)}). Revise las comas, las comillas y las llaves.`,
      { cause: error },
    );
  }
  const repetida = claveRepetida(texto);
  if (repetida !== undefined) {
    throw new Error(`${archivo}: «${repetida}» aparece dos veces en el mismo lugar.`);
  }
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) {
    throw new Error(`${archivo}: tiene que ser un objeto.`);
  }
  return datos;
}

/** Lee olas.json. Si está mal escrito, no hay informe que dar: lanza un error que dice qué arreglar. */
export function leerOlas(texto: string): Ola[] {
  const datos = leerObjeto(texto, "olas.json");
  clavesDeMas(datos, CLAVES_DEL_ARCHIVO, "olas.json", "el archivo");
  const filas = "olas" in datos ? datos.olas : undefined;
  if (!Array.isArray(filas)) throw new Error("olas.json: le falta la lista «olas».");
  const vistas = new Set<number>();
  return filas.map((fila: unknown): Ola => {
    if (typeof fila !== "object" || fila === null || Array.isArray(fila)) {
      throw new Error("olas.json: cada ola es un objeto.");
    }
    const { ola, nombre, estado, requerimientos } = fila as Record<string, unknown>;
    if (typeof ola !== "number" || !Number.isInteger(ola) || ola < 0) {
      throw new Error(`olas.json: «${String(ola)}» no es un número de ola.`);
    }
    clavesDeMas(fila, CLAVES_DE_UNA_OLA, "olas.json", `la ola ${ola}`);
    if (vistas.has(ola)) throw new Error(`olas.json: la ola ${ola} aparece dos veces.`);
    vistas.add(ola);
    if (typeof nombre !== "string" || nombre === "") {
      throw new Error(`olas.json: a la ola ${ola} le falta su nombre.`);
    }
    if (!ESTADOS.includes(estado as EstadoDeOla)) {
      throw new Error(
        `olas.json: el estado de la ola ${ola} es «${String(estado)}». Se escribe ${ESTADOS.join(", ")}.`,
      );
    }
    if (!REQUERIMIENTOS.includes(requerimientos as SusRequerimientos)) {
      throw new Error(
        `olas.json: los requerimientos de la ola ${ola} están «${String(requerimientos)}». Se escribe ${REQUERIMIENTOS.join(" o ")}.`,
      );
    }
    // Los requerimientos de una ola se pasan a la carpeta al empezarla. Sin
    // ellos, cerrarla pediría prueba solo de los pocos que ya están.
    if (estado !== "pendiente" && requerimientos !== "completos") {
      throw new Error(
        `olas.json: la ola ${ola} está «${String(estado)}» y sus requerimientos, «por pasar». Antes de abrirla se pasan todos a la carpeta.`,
      );
    }
    return {
      ola,
      nombre,
      estado: estado as EstadoDeOla,
      requerimientos: requerimientos as SusRequerimientos,
    };
  });
}

const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Si el texto es un día que existe, escrito AAAA-MM-DD. */
function esFecha(texto: string): boolean {
  const partes = FECHA.exec(texto);
  if (!partes) return false;
  const [anio, mes, dia] = partes.slice(1).map(Number) as [number, number, number];
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia
  );
}

/**
 * Lee constancias.json. `hoy` es el día de hoy, AAAA-MM-DD: una constancia no
 * puede ser de un día que no llegó. Si está mal escrito, lanza un error que dice
 * qué arreglar. Que el requerimiento exista y pida constancia lo revisa informar().
 */
export function leerConstancias(texto: string, hoy: string): Constancia[] {
  const datos = leerObjeto(texto, "constancias.json");
  clavesDeMas(datos, CLAVES_DE_CONSTANCIAS, "constancias.json", "el archivo");
  const filas = "constancias" in datos ? datos.constancias : undefined;
  if (!Array.isArray(filas)) {
    throw new Error("constancias.json: le falta la lista «constancias».");
  }
  const vistas = new Set<string>();
  return filas.map((fila: unknown, i): Constancia => {
    const cual = `la constancia ${i + 1}`;
    if (typeof fila !== "object" || fila === null || Array.isArray(fila)) {
      throw new Error(`constancias.json: ${cual} no es un objeto.`);
    }
    clavesDeMas(fila, CLAVES_DE_UNA_CONSTANCIA, "constancias.json", cual);
    const valores = fila as Record<string, unknown>;
    for (const clave of CLAVES_DE_UNA_CONSTANCIA) {
      const valor = valores[clave];
      if (valor !== undefined && typeof valor !== "string") {
        throw new Error(
          `constancias.json: «${clave}» de ${cual} no es un texto: va entre comillas.`,
        );
      }
      if (valor === undefined || valor.trim() === "") {
        throw new Error(`constancias.json: a ${cual} le falta «${clave}».`);
      }
      const ajeno = caracterAjeno(valor.normalize("NFC"));
      if (ajeno !== undefined) {
        throw new Error(`constancias.json: «${clave}» de ${cual} ${ajeno}.`);
      }
    }
    const { requerimiento, fecha, acredita, donde } = valores as Record<
      (typeof CLAVES_DE_UNA_CONSTANCIA)[number],
      string
    >;
    if (!esFecha(fecha)) {
      throw new Error(
        `constancias.json: la fecha de ${requerimiento} es «${fecha}». Se escribe AAAA-MM-DD, con un día que exista: 2026-12-04.`,
      );
    }
    // Las fechas AAAA-MM-DD se ordenan igual como texto que como días.
    if (fecha > hoy) {
      throw new Error(
        `constancias.json: la fecha de ${requerimiento} es ${fecha}, un día que todavía no llegó. La constancia se escribe después de constatar.`,
      );
    }
    if (vistas.has(requerimiento)) {
      throw new Error(`constancias.json: ${requerimiento} tiene su constancia dos veces.`);
    }
    vistas.add(requerimiento);
    return { requerimiento, fecha, acredita, donde };
  });
}

/** Un paquete del monorepo, con su carpeta y sus tareas de package.json. */
export interface Paquete {
  readonly carpeta: string;
  readonly scripts?: Readonly<Record<string, string>>;
}

/**
 * Los archivos de flujos de la app que el informe espera: «<carpeta>-flujos»
 * por cada paquete con la tarea «flujos». Solo cuando GitHub los corrió: los
 * corre el trabajo «App en Android», no «pnpm verificar», y la verificación de
 * GitHub baja sus resultados (herramientas/flujos-corridos.ts) antes del
 * informe. Sin eso no se esperan, y un archivo de flujos que llegue igual frena.
 */
export function flujosEsperados(paquetes: readonly Paquete[], corrieron: boolean): string[] {
  if (!corrieron) return [];
  return paquetes
    .filter(({ scripts }) => scripts?.flujos !== undefined)
    .map(({ carpeta }) => `${carpeta.split("/").join("-")}-flujos`);
}

/** Lo que el informe espera de los flujos de la app, y lo que dice de ellos. */
export interface ComoVanLosFlujos {
  /** Los archivos de flujos que tiene que haber, como en flujosEsperados. */
  readonly esperados: string[];
  /** Lo que el informe dice de los flujos, o null si no hay nada que decir. */
  readonly aviso: string | null;
}

/**
 * Si el informe espera los flujos de la app: solo cuando GitHub los corrió
 * («resultados» es la carpeta donde la verificación los bajó) y no están en
 * pausa. Fuera de GitHub Actions la variable frena: ahí nadie bajó nada, y un
 * archivo puesto a mano contaría. La pausa (herramientas/flujos-en-pausa.json, leída de main) los deja
 * saltados a la vista: no se esperan, sus requerimientos no cuentan, y el aviso
 * dice desde cuándo y por qué. Sin ningún paquete con la tarea «flujos», no
 * hay nada que decir.
 */
export function comoVanLosFlujos(
  paquetes: readonly Paquete[],
  {
    resultados,
    pausa,
    enGitHub,
  }: {
    readonly resultados: string | undefined;
    readonly pausa: PausaDeFlujos | null;
    /** Si corre en GitHub Actions: solo ahí la verificación baja los flujos. */
    readonly enGitHub: boolean;
  },
): ComoVanLosFlujos {
  if (resultados !== undefined && !enGitHub) {
    throw new Error(
      "RESULTADOS_DE_FLUJOS solo vale en GitHub Actions, donde la verificación baja los resultados del trabajo «App en Android». Fuera de GitHub, los flujos no se cuentan: quite la variable.",
    );
  }
  if (flujosEsperados(paquetes, true).length === 0) return { esperados: [], aviso: null };
  if (pausa !== null) {
    return {
      esperados: [],
      aviso: `Los flujos de la app están en pausa desde el ${pausa.desde}: ${pausa.motivo}. Salen saltados: los requerimientos que solo prueban ellos no cuentan. La pausa está en herramientas/flujos-en-pausa.json, en main.`,
    };
  }
  if (resultados === undefined && enGitHub) {
    throw new Error(
      "En GitHub, con la app y sin pausa, los flujos tienen que llegar: falta RESULTADOS_DE_FLUJOS. El trabajo «App en Android» no dejó lo que decidió; revise su paso «decidir».",
    );
  }
  if (resultados === undefined) {
    return {
      esperados: [],
      aviso:
        "Los flujos de la app no cuentan aquí: no corrieron en esta verificación. Los corre el trabajo «App en Android» de GitHub.",
    };
  }
  return { esperados: flujosEsperados(paquetes, true), aviso: null };
}

/**
 * Lee lo que dejó herramientas/pruebas-corridas.ts en .resultados/. `esperados`
 * son los nombres de los archivos que tiene que haber («raiz» y uno por paquete
 * con pruebas). Uno de más (escrito a mano, por una prueba o de otra corrida) o
 * uno que falta no deja dar el informe: lanza un error.
 */
export function leerResultados(
  archivos: readonly Archivo[],
  esperados: readonly string[],
): NombreDePrueba[] {
  const nombres = archivos.map((a) => (a.ruta.split("/").pop() ?? "").replace(/\.json$/, ""));
  // Dos archivos con el mismo nombre (uno en .resultados/ y otro en la carpeta de
  // los flujos) contarían dos veces lo mismo, y uno no lo dejó ninguna corrida.
  const repetidos = nombres.filter((n, i) => nombres.indexOf(n) !== i);
  if (repetidos.length > 0) {
    throw new Error(
      `Llegaron dos veces los resultados de ${[...new Set(repetidos)].map((n) => `${n}.json`).join(", ")}: ${archivos
        .filter((a) => repetidos.some((n) => a.ruta.endsWith(`/${n}.json`)))
        .map((a) => a.ruta)
        .join(", ")}. Cada uno sale de un solo lugar.`,
    );
  }
  const demas = nombres.filter((n) => !esperados.includes(n));
  if (demas.length > 0) {
    throw new Error(
      `.resultados/ tiene ${demas.map((n) => `${n}.json`).join(", ")}, que no dejó ninguna corrida de las pruebas. Ahí solo escriben herramientas/pruebas-corridas.ts, reporter-playwright.ts, reporter-jest.ts y flujos-corridos.ts, o la memoria de Turbo: «pnpm verificar» vacía esas carpetas antes de empezar, y los flujos de la app solo se esperan cuando GitHub los corrió.`,
    );
  }
  const faltan = esperados.filter((e) => !nombres.includes(e));
  if (faltan.length > 0) {
    const deFlujos = faltan.some((n) => n.endsWith("-flujos"))
      ? " Los de «-flujos» los deja el trabajo «App en Android» de GitHub, con herramientas/flujos-corridos.ts, y la verificación los baja antes del informe: revise que ese trabajo terminó bien y subió sus resultados."
      : "";
    throw new Error(
      `Faltan los resultados de ${faltan.map((n) => `${n}.json`).join(", ")} en el .resultados/ de su carpeta. Los deja Vitest al correr, con herramientas/pruebas-corridas.ts (Playwright, con reporter-playwright.ts; jest-expo, con reporter-jest.ts), o la memoria de Turbo cuando repite esas pruebas: corra «pnpm verificar», y revise que la configuración de esa carpeta lo tenga entre sus reporters y que turbo.json guarde .resultados/ en las «outputs» de su tarea.${deFlujos}`,
    );
  }
  return archivos.flatMap((archivo) => {
    // El error de JSON.parse copia un trozo del texto: no se muestra, por si trae algo privado.
    let datos: unknown;
    try {
      datos = JSON.parse(archivo.texto);
    } catch {
      throw new Error(
        `${archivo.ruta}: no es JSON. Ahí solo escriben los cuatro que escriben resultados.`,
      );
    }
    const pruebas =
      typeof datos === "object" && datos !== null && "pruebas" in datos ? datos.pruebas : undefined;
    if (!Array.isArray(pruebas)) throw new Error(`${archivo.ruta}: le falta la lista «pruebas».`);
    return pruebas.map((fila: unknown): NombreDePrueba => {
      const { ruta, nombre, estado, seEsperaQueFalle } = (fila ?? {}) as Record<string, unknown>;
      if (
        typeof ruta !== "string" ||
        typeof nombre !== "string" ||
        typeof estado !== "string" ||
        typeof seEsperaQueFalle !== "boolean"
      ) {
        throw new Error(
          `${archivo.ruta}: una prueba no trae su ruta, nombre, estado y seEsperaQueFalle.`,
        );
      }
      return { ruta, nombre, cuenta: estado === "passed" && !seEsperaQueFalle };
    });
  });
}

// Lo que llega copiado de otro lado se vuelve a su forma simple antes de
// buscar: letras de ancho completo, guiones largos, cortos o de no cortar, el
// signo menos y los caracteres que no se ven. Si el código solo aparece después
// de esto, está mal escrito.
function normalizar(texto: string): string {
  return texto
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    .replace(/[\p{Pd}\u2212]/gu, "-");
}

// Lo que parece un código aunque esté mal escrito, entero, con lo que lleve
// pegado, para que salga en el aviso. Atrapa RF-VEN-1, rf-ven-01, RF_VEN_01,
// RFVEN01, RF VEN 01, RF/VEN/01, RNF-SEG-001, RF-VENTA-01, RFN-SEG-01,
// RF-VEN-01a y xRF-VEN-01. Deja pasar «perfil 3», «RFID 2», «RFC 3339» y
// «R. Fernández paga 2».
const L = "[\\p{L}\\p{M}]";
const S = "[\\s_.\\-/\\\\|\\u00B7\\u2022\\u2044\\p{M}\\p{Sk}]";
const PEGADO = "[\\p{L}\\p{N}\\p{M}]*";
const ANTES = "(?<![\\p{L}\\p{N}_])";
const RF = "[Rr][Nn]?[Ff]";
const PARECIDO = new RegExp(
  [
    // Pegado a otra palabra delante, solo si lo demás tiene la forma de un código.
    `(?<pegado>[\\p{L}\\p{N}_]+RN?F${S}+${L}{3}${S}+\\p{N}{2}${PEGADO})`,
    // RF o RNF, en mayúsculas o no, al empezar una palabra, y después:
    // un separador y una o dos palabras (RF-VEN-01, RF VEN 01, RF-VENTA-01),
    // tres letras sin separador (RFVEN01), o una palabra pegada y otra (RFN-SEG-01).
    `(?<codigo>${ANTES}${RF}(?:${S}+(?:${L}{1,8}${S}*){1,2}|${L}{3}${S}*|${L}{1,8}${S}+${L}{2,8}${S}+)\\p{N}+${PEGADO})`,
    // Con mayúsculas de otro alfabeto que se parecen a las latinas: una R o una
    // E cirílicas en lugar de las latinas. Si todas son latinas, es otra cosa
    // («RUC válido 20601234567», «IVA-BASE-18», «API \u00B5s 200»).
    `(?<alfabeto>${ANTES}\\p{Lu}{2,3}${S}*${L}{2,8}${S}*\\p{N}+)`,
  ].join("|"),
  "gu",
);
const OTRO_ALFABETO = /(?!\p{Script=Latin})\p{Lu}/u;

/** Junta todo: qué está cumplido en cada ola, y las faltas que frenan la verificación. */
export function informar(
  leidos: Leidos,
  olas: readonly Ola[],
  pruebas: readonly NombreDePrueba[],
  constancias: readonly Constancia[],
): Informe {
  const faltas = [...leidos.faltas];
  const codigos = new Set(leidos.requerimientos.map((r) => r.codigo));
  const comprueba = new Map(leidos.requerimientos.map((r) => [r.codigo, r.comprueba]));
  const probados = new Set<string>();
  const constatados = new Set<string>();

  // Un código que no está entre los requerimientos leídos: o no existe, o su
  // requerimiento tiene una falta en su archivo, que ya está en la lista.
  const noLeido = (donde: string, codigo: string) => {
    const archivo = leidos.titulos.get(codigo);
    return archivo === undefined
      ? `${donde}: ${codigo} no existe en ${CARPETAS.sistema}/ ni en ${CARPETAS.talento}/.`
      : `${donde}: ${codigo} está mal escrito en ${archivo}. Arregle primero esa falta.`;
  };

  // Una constancia vale solo para un requerimiento que dice, en su tercera
  // parte, que se comprueba con una constancia. Para los demás manda la prueba.
  for (const { requerimiento } of constancias) {
    if (!CODIGO.test(requerimiento)) {
      faltas.push(
        `constancias.json: «${visible(requerimiento)}» está mal escrito. Un código se escribe como RNF-PRO-03, con letras latinas y guiones comunes.`,
      );
    } else if (!codigos.has(requerimiento)) {
      faltas.push(noLeido("constancias.json", requerimiento));
    } else if (comprueba.get(requerimiento) !== "constancia") {
      faltas.push(
        `constancias.json: ${requerimiento} se comprueba con una prueba, y una constancia no la reemplaza. Si ninguna prueba automática lo puede comprobar, su tercera parte dice «${TERCERA.constancia}», y ese cambio lo aprueba un administrador.`,
      );
    } else {
      constatados.add(requerimiento);
    }
  }

  for (const prueba of pruebas) {
    const nombrados: string[] = [];
    for (const parecido of normalizar(prueba.nombre).matchAll(PARECIDO)) {
      const texto = parecido[0];
      if (parecido.groups?.alfabeto !== undefined && !OTRO_ALFABETO.test(texto)) continue;
      if (!CODIGO.test(texto) || !prueba.nombre.includes(texto)) {
        // Lo mal escrito se muestra como está en el nombre, no como quedó al buscarlo.
        const original = prueba.nombre.includes(texto) ? texto : visible(prueba.nombre);
        faltas.push(
          `${prueba.ruta}: «${visible(original)}» en «${prueba.nombre}» está mal escrito. Un código se escribe como RF-VEN-01 o RNF-SEG-01, con letras latinas y guiones comunes.`,
        );
      } else if (!codigos.has(texto)) {
        faltas.push(noLeido(prueba.ruta, texto));
      } else if (comprueba.get(texto) === "constancia") {
        faltas.push(
          `${prueba.ruta}: ${texto} se comprueba con una constancia, y una prueba no la reemplaza. Si una prueba automática sí lo puede comprobar, su tercera parte vuelve a «${TERCERA.prueba}», y ese cambio lo aprueba un administrador.`,
        );
      } else {
        nombrados.push(texto);
        if (prueba.cuenta) probados.add(texto);
      }
    }
    const pide = PIDEN_SU_REQUERIMIENTO.find(({ carpeta }) => prueba.ruta.startsWith(carpeta));
    if (pide !== undefined && !nombrados.some((c) => c.startsWith(`${pide.modulo}-`))) {
      faltas.push(
        `${prueba.ruta}: «${prueba.nombre}» no nombra ningún requerimiento de ${pide.modulo}. En ${pide.carpeta} toda prueba cumple uno, con su código en el nombre: lo pide el principio 1 de ${CARPETAS.talento}/RF-TAL.md. Si lo que prueba no está en ningún requerimiento, primero se escribe el requerimiento.`,
      );
    }
  }

  const numeros = new Set(olas.map((o) => o.ola));
  for (const requerimiento of leidos.requerimientos) {
    for (const ola of requerimiento.olas) {
      if (!numeros.has(ola)) {
        faltas.push(
          `${requerimiento.ruta}: ${requerimiento.codigo} es de la ola ${ola}, que no está en olas.json.`,
        );
      }
    }
  }

  const informe = olas.map((ola): InformeDeOla => {
    const suyos = (forma: SeComprueba) =>
      leidos.requerimientos
        .filter((r) => r.olas.includes(ola.ola) && r.comprueba === forma)
        .map((r) => r.codigo);
    const conPrueba = suyos("prueba").filter((c) => probados.has(c));
    const sinPrueba = suyos("prueba").filter((c) => !probados.has(c));
    const conConstancia = suyos("constancia").filter((c) => constatados.has(c));
    const sinConstancia = suyos("constancia").filter((c) => !constatados.has(c));
    // Una ola que empezó y no tiene ningún requerimiento que empiece en ella se
    // cerraría con lo que cumplieron las olas de antes.
    if (ola.estado !== "pendiente" && !leidos.requerimientos.some((r) => r.olas[0] === ola.ola)) {
      faltas.push(
        `La ola ${ola.ola} (${ola.nombre}) está ${ola.estado} y no tiene requerimientos que empiecen en ella. Antes de abrirla, sus requerimientos se pasan a arquitectura/requerimientos/.`,
      );
    }
    if (ola.estado === "cerrada" && sinPrueba.length > 0) {
      faltas.push(
        `La ola ${ola.ola} (${ola.nombre}) está cerrada y estos requerimientos no tienen una prueba que corrió y pasó: ${sinPrueba.join(", ")}.`,
      );
    }
    if (ola.estado === "cerrada" && sinConstancia.length > 0) {
      faltas.push(
        `La ola ${ola.ola} (${ola.nombre}) está cerrada y estos requerimientos no tienen su constancia en constancias.json: ${sinConstancia.join(", ")}.`,
      );
    }
    return { ola, conPrueba, sinPrueba, conConstancia, sinConstancia };
  });
  return { olas: informe, faltas };
}
