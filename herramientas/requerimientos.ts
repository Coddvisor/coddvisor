// El informe por ola: qué requerimientos de arquitectura/requerimientos/ tienen
// una prueba que corrió y pasó, y cuáles no.
//
// Promete: leer cada requerimiento (código, nombre y olas), el estado de cada
// ola y lo que corrió Vitest, y decir por ola qué está probado. Da una falta por
// cada requerimiento mal escrito o sin ola, cada código mal escrito o que no
// existe en el nombre de una prueba, y cada ola cerrada con algo sin probar.
// Asume: recibe el texto ya leído. Es código puro, como requisitos.ts:
// requerimientos.mjs lee los archivos y le pasa lo que encontró.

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

export interface Requerimiento {
  readonly codigo: string;
  readonly nombre: string;
  /** En orden y sin repetir. Un requerimiento puede repartirse entre varias olas. */
  readonly olas: readonly number[];
  readonly ruta: string;
}

export interface Leidos {
  readonly requerimientos: readonly Requerimiento[];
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
}

export interface Informe {
  readonly olas: readonly InformeDeOla[];
  readonly faltas: readonly string[];
}

/** Un código bien escrito: RF o RNF, tres letras mayúsculas y dos cifras. */
const CODIGO = /^(RF|RNF)-[A-Z]{3}-\d{2}$/;
const TITULO = /^## ((?:RF|RNF)-[A-Z]{3}-\d{2}) (\S.*)$/;
const ARCHIVO = /^((?:RF|RNF)-[A-Z]{3})\.md$/;
const OLA = /^Ola: (.*)$/;
// Cualquier línea que diga la ola, aunque esté mal escrita: «ola:1», «**Ola:** 1».
const ALGUNA_OLA = /^\s*\**\s*ola\s*\**\s*:/i;
const LISTA_DE_OLAS = /^\d+(?:(?:, \d+)* y \d+)?$/;
const PARTES = ["**La regla.**", "**De fábrica.**", "**Casos que cubre su prueba:**"];
const ESTADOS: readonly EstadoDeOla[] = ["pendiente", "abierta", "cerrada"];
const REQUERIMIENTOS: readonly SusRequerimientos[] = ["completos", "por pasar"];

// Lo que GitHub muestra como título: «### X», « ## X», «##\tX», y dentro de
// una lista o una cita, «- ## X», «1. ## X», «> ## X». Solo «## RF-VEN-01 Su
// nombre», al empezar la línea, abre un requerimiento; otro título haría que uno
// quedara escrito donde el informe no lo lee. «#1 en ventas» o «2026 # de
// boletas» no son títulos.
const ES_TITULO =
  /^[ \t]{0,3}(?:(?:>[ \t]?|[*+-][ \t]+|\d{1,9}[.)][ \t]+)[ \t]*)*#{1,6}(?:[ \t]|$)/;
// Una línea de solo «=» o «-» debajo de un texto lo vuelve título en GitHub.
const SUBRAYADO = /^ {0,3}(?:=+|-+)[ \t]*$/;
// Un bloque de código, un comentario o una etiqueta de HTML esconden lo que
// llevan dentro, o lo muestran distinto de como lo lee el informe.
const ESCONDE = /^\s*(?:```|~~~)|<!--|<\/?[A-Za-z][A-Za-z0-9-]*(?:\s[^<>]*)?\/?>/;
// Un carácter que no se ve (un espacio de ancho cero, un guion suave) hace que
// una línea se vea igual y se lea distinto.
const INVISIBLE = /\p{Cf}/u;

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
  const sinMarcas = linea.trimStart();
  return ALGUNA_OLA.test(linea) || PARTES.some((parte) => sinMarcas.startsWith(parte));
}

/** Lo que tiene de malo una línea del archivo de un módulo, o undefined. */
function problemaDeLinea(linea: string, anterior: string): string | undefined {
  if (INVISIBLE.test(linea)) return "lleva un carácter que no se ve. Escríbala de nuevo";
  if (ESCONDE.test(linea)) {
    return "el archivo de un módulo no lleva bloques de código, comentarios ni HTML, porque esconden lo que llevan dentro";
  }
  if (SUBRAYADO.test(linea) && anterior.trim() !== "") {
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

  for (const archivo of archivos) {
    const modulo = ARCHIVO.exec(archivo.ruta.split("/").pop() ?? "")?.[1];
    if (modulo === undefined) {
      faltas.push(
        `${archivo.ruta}: en arquitectura/requerimientos/ solo van LEEME.md, olas.json y un archivo por módulo (RF-VEN.md, RNF-SEG.md).`,
      );
      continue;
    }

    // Un archivo guardado en Windows trae \r\n, y a veces una marca que no se
    // ve al empezar: se leen como si no estuvieran.
    const lineas = archivo.texto
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .split("\n");
    if (!(lineas[0] ?? "").startsWith(`# ${modulo} `)) {
      faltas.push(`${archivo.ruta}: la primera línea es «# ${modulo} Su nombre».`);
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
      const veces = (prueba: (linea: string) => boolean) => cuerpo.filter(prueba).length;
      if (veces((linea) => ALGUNA_OLA.test(linea)) > 1) {
        faltas.push(
          `${archivo.ruta}: ${codigo} dice su ola dos veces. ¿Hay otro requerimiento dentro, sin su título?`,
        );
      }
      for (const parte of PARTES) {
        const n = veces((linea) => linea.startsWith(parte));
        if (n === 0) faltas.push(`${archivo.ruta}: a ${codigo} le falta «${parte}».`);
        if (n > 1) {
          faltas.push(
            `${archivo.ruta}: ${codigo} tiene «${parte}» ${n} veces. ¿Hay otro requerimiento dentro, sin su título?`,
          );
        }
      }
      requerimientos.push({ codigo, nombre, olas, ruta: archivo.ruta });
    });
  }
  return { requerimientos, faltas };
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

function clavesDeMas(objeto: object, permitidas: readonly string[], donde: string): void {
  const demas = Object.keys(objeto).filter((clave) => !permitidas.includes(clave));
  if (demas.length > 0) {
    throw new Error(
      `olas.json: ${donde} no lleva ${demas.map((c) => `«${c}»`).join(", ")}. Solo lleva ${permitidas.join(", ")}.`,
    );
  }
}

/** Lee olas.json. Si está mal escrito, no hay informe que dar: lanza un error que dice qué arreglar. */
export function leerOlas(texto: string): Ola[] {
  const datos: unknown = JSON.parse(texto);
  const repetida = claveRepetida(texto);
  if (repetida !== undefined) {
    throw new Error(`olas.json: «${repetida}» aparece dos veces en el mismo lugar.`);
  }
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) {
    throw new Error("olas.json: tiene que ser un objeto con la lista «olas».");
  }
  clavesDeMas(datos, CLAVES_DEL_ARCHIVO, "el archivo");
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
    clavesDeMas(fila, CLAVES_DE_UNA_OLA, `la ola ${ola}`);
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
  const demas = nombres.filter((n) => !esperados.includes(n));
  if (demas.length > 0) {
    throw new Error(
      `.resultados/ tiene ${demas.map((n) => `${n}.json`).join(", ")}, que no dejó ninguna corrida de las pruebas. Ahí solo escribe herramientas/pruebas-corridas.ts: «pnpm verificar» vacía la carpeta antes de empezar.`,
    );
  }
  const faltan = esperados.filter((e) => !nombres.includes(e));
  if (faltan.length > 0) {
    throw new Error(
      `Faltan los resultados de ${faltan.map((n) => `${n}.json`).join(", ")} en .resultados/. Los deja Vitest al correr, con herramientas/pruebas-corridas.ts: corra «pnpm verificar», y revise que la configuración de Vitest de esa carpeta lo tenga entre sus reporters.`,
    );
  }
  return archivos.flatMap((archivo) => {
    const datos: unknown = JSON.parse(archivo.texto);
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

/** Junta todo: qué tiene prueba en cada ola, y las faltas que frenan la verificación. */
export function informar(
  leidos: Leidos,
  olas: readonly Ola[],
  pruebas: readonly NombreDePrueba[],
): Informe {
  const faltas = [...leidos.faltas];
  const codigos = new Set(leidos.requerimientos.map((r) => r.codigo));
  const probados = new Set<string>();

  for (const prueba of pruebas) {
    for (const parecido of normalizar(prueba.nombre).matchAll(PARECIDO)) {
      const texto = parecido[0];
      if (parecido.groups?.alfabeto !== undefined && !OTRO_ALFABETO.test(texto)) continue;
      if (!CODIGO.test(texto) || !prueba.nombre.includes(texto)) {
        faltas.push(
          `${prueba.ruta}: «${texto}» en «${prueba.nombre}» está mal escrito. Un código se escribe como RF-VEN-01 o RNF-SEG-01, con letras latinas y guiones comunes.`,
        );
      } else if (!codigos.has(texto)) {
        faltas.push(`${prueba.ruta}: ${texto} no existe en arquitectura/requerimientos/.`);
      } else if (prueba.cuenta) {
        probados.add(texto);
      }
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
    const suyos = leidos.requerimientos
      .filter((r) => r.olas.includes(ola.ola))
      .map((r) => r.codigo);
    const sinPrueba = suyos.filter((c) => !probados.has(c));
    if (ola.estado === "cerrada" && sinPrueba.length > 0) {
      faltas.push(
        `La ola ${ola.ola} (${ola.nombre}) está cerrada y estos requerimientos no tienen una prueba que corrió y pasó: ${sinPrueba.join(", ")}.`,
      );
    }
    return { ola, conPrueba: suyos.filter((c) => probados.has(c)), sinPrueba };
  });
  return { olas: informe, faltas };
}
