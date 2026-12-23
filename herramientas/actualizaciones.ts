// La lógica pura de las pruebas de las versiones nuevas: lee el catálogo de
// pnpm-workspace.yaml y .github/dependabot.yml, y dice qué les falta. Recibe
// textos y devuelve datos o faltas. La usan actualizaciones.test.ts,
// catalogo-de-expo.test.ts y linea-de-expo.test.ts.
//
// Los dos archivos son YAML. Aquí se lee solo la parte de YAML que usan (mapas,
// listas y textos, con comentarios y comillas), sin sumar un paquete al
// repositorio para eso. Lo que este lector no entiende no lo adivina: falla y
// dice el renglón. Así una prueba nunca pasa por haber leído mal.
//
// Lo que hace Dependabot con un grupo y con una regla de «ignore» se leyó en
// su código (dependabot-core, el 23-dic-2026: DependencyGroup#contains?,
// WildcardMatcher y Config::IgnoreCondition) y en su registro del 22-dic-2026.
// Qué archivos trae de las carpetas de arriba y cómo compara «exclude-paths»
// también se leyó en su código, el 23-dic-2026, en la versión que corrió ese
// día (la 1dfbdccd: NpmAndYarn::FileFetcher, FileParser, FileUpdater y
// FileFiltering), y en sus registros del 3 al 23-dic-2026.

/** Un valor de YAML: un texto, una lista o un mapa. Los números se quedan como texto. */
export type Valor = string | Valor[] | { [clave: string]: Valor };

interface Renglon {
  readonly numero: number;
  readonly sangria: number;
  readonly texto: string;
}

const noSeLee = (archivo: string, r: Renglon | undefined, porQue: string): Error =>
  new Error(
    r
      ? `${archivo}, renglón ${r.numero}: ${porQue}. El lector de herramientas/actualizaciones.ts no lo sabe leer: escríbalo como los demás renglones del archivo, o enséñele a leerlo, con su prueba.`
      : `${archivo}: ${porQue}.`,
  );

/** El renglón sin su comentario: «#» empieza uno al principio o después de un espacio, fuera de comillas. */
function sinComentario(renglon: string): string {
  let comilla = "";
  for (let i = 0; i < renglon.length; i++) {
    const letra = renglon[i] ?? "";
    if (comilla) {
      if (letra === comilla) comilla = "";
    } else if (letra === '"' || letra === "'") {
      comilla = letra;
    } else if (letra === "#" && (i === 0 || /\s/.test(renglon[i - 1] ?? ""))) {
      return renglon.slice(0, i);
    }
  }
  return renglon;
}

/**
 * Los renglones con algo que leer. El único espacio que se acepta es el espacio
 * común. JavaScript cuenta como espacio otros signos (el espacio duro, un
 * retorno de carro suelto, la marca de orden) que para YAML son parte del texto
 * o cortan el renglón: «expo» más un espacio duro no es el patrón «expo». Ante
 * uno de esos, falla. Tampoco acepta tabuladores: YAML los deja pasar en
 * algunos lugares y en otros no, y aquí no hacen falta.
 */
function renglones(texto: string, archivo: string): Renglon[] {
  const salida: Renglon[] = [];
  for (const [i, conFin] of texto.split("\n").entries()) {
    // Un renglón puede terminar como en Windows, con retorno de carro antes del salto.
    const crudo = conFin.endsWith("\r") ? conFin.slice(0, -1) : conFin;
    const raro = /[^\S ]/u.exec(crudo)?.[0];
    if (raro !== undefined) {
      const signo =
        raro === "\t"
          ? "un tabulador"
          : `el signo U+${raro.codePointAt(0)?.toString(16).toUpperCase().padStart(4, "0")}`;
      throw noSeLee(
        archivo,
        { numero: i + 1, sangria: 0, texto: crudo },
        `tiene ${signo}, que no es un espacio común`,
      );
    }
    const limpio = sinComentario(crudo).trimEnd();
    if (limpio.trim() === "") continue;
    const sangria = limpio.length - limpio.trimStart().length;
    salida.push({ numero: i + 1, sangria, texto: limpio.trimStart() });
  }
  return salida;
}

const CLAVE = /^(?:"([^"\\]*)"|'([^']*)'|(\w[\w./@-]*))\s*:(?:\s+(.*))?$/;
const esItem = (texto: string) => texto === "-" || texto.startsWith("- ");

/** Un texto suelto: entre comillas, o sin ellas si no empieza con un signo que en YAML quiere decir otra cosa. */
function suelto(crudo: string, archivo: string, r: Renglon): string {
  const t = crudo.trim();
  const doble = /^"([^"\\]*)"$/.exec(t);
  if (doble) return doble[1] ?? "";
  const simple = /^'([^']*)'$/.exec(t);
  if (simple) return simple[1] ?? "";
  if (
    t === "" ||
    /^[&*!|>%@`{}[\],?]|^-(\s|$)/.test(t) ||
    /["']|:\s|\s#/.test(t) ||
    t.endsWith(":")
  )
    throw noSeLee(archivo, r, `el valor «${t}» no es un texto simple`);
  return t;
}

/** Un valor escrito en el mismo renglón: un texto o una lista entre corchetes. */
function enElRenglon(crudo: string, archivo: string, r: Renglon): Valor {
  const t = crudo.trim();
  if (!t.startsWith("[")) return suelto(t, archivo, r);
  if (!t.endsWith("]"))
    throw noSeLee(archivo, r, "la lista entre corchetes no cierra en el renglón");
  const dentro = t.slice(1, -1).trim();
  if (dentro === "") return [];
  if (/[[\]{}]/.test(dentro)) throw noSeLee(archivo, r, "hay una lista dentro de otra");
  return dentro.split(",").map((parte) => suelto(parte, archivo, r));
}

function leerNodo(rs: Renglon[], i: number, archivo: string): [Valor, number] {
  const primero = rs[i];
  if (!primero) throw noSeLee(archivo, rs[i - 1], "falta el valor de la clave");
  return esItem(primero.texto)
    ? leerLista(rs, i, primero.sangria, archivo)
    : leerMapa(rs, i, primero.sangria, archivo);
}

function leerLista(
  rs: Renglon[],
  desde: number,
  sangria: number,
  archivo: string,
): [Valor[], number] {
  const lista: Valor[] = [];
  let i = desde;
  for (let r = rs[i]; r && r.sangria === sangria && esItem(r.texto); r = rs[i]) {
    const resto = r.texto.slice(1).trimStart();
    if (resto === "") {
      const siguiente = rs[i + 1];
      if (!siguiente || siguiente.sangria <= sangria)
        throw noSeLee(archivo, r, "el guion no trae nada");
      const [valor, sigue] = leerNodo(rs, i + 1, archivo);
      lista.push(valor);
      i = sigue;
    } else if (CLAVE.test(resto)) {
      // Un mapa que empieza en el renglón del guion: sus otras claves siguen debajo, alineadas con la primera.
      const propio = { ...r, sangria: sangria + (r.texto.length - resto.length), texto: resto };
      const [valor, sigue] = leerMapa(rs.with(i, propio), i, propio.sangria, archivo);
      lista.push(valor);
      i = sigue;
    } else {
      lista.push(enElRenglon(resto, archivo, r));
      i++;
    }
  }
  const sobra = rs[i];
  if (sobra && sobra.sangria > sangria)
    throw noSeLee(archivo, sobra, "la sangría no corresponde a nada");
  return [lista, i];
}

function leerMapa(
  rs: Renglon[],
  desde: number,
  sangria: number,
  archivo: string,
): [{ [clave: string]: Valor }, number] {
  const mapa = new Map<string, Valor>();
  let i = desde;
  for (let r = rs[i]; r && r.sangria === sangria && !esItem(r.texto); r = rs[i]) {
    const partes = CLAVE.exec(r.texto);
    if (!partes) throw noSeLee(archivo, r, `«${r.texto}» no es «clave: valor»`);
    const clave = partes[1] ?? partes[2] ?? partes[3] ?? "";
    if (mapa.has(clave)) throw noSeLee(archivo, r, `la clave «${clave}» está dos veces`);
    const resto = (partes[4] ?? "").trim();
    const siguiente = rs[i + 1];
    if (resto !== "") {
      mapa.set(clave, enElRenglon(resto, archivo, r));
      i++;
    } else if (siguiente && siguiente.sangria > sangria) {
      const [valor, sigue] = leerNodo(rs, i + 1, archivo);
      mapa.set(clave, valor);
      i = sigue;
    } else if (siguiente && siguiente.sangria === sangria && esItem(siguiente.texto)) {
      // YAML deja escribir la lista de una clave a su misma altura.
      const [valor, sigue] = leerLista(rs, i + 1, sangria, archivo);
      mapa.set(clave, valor);
      i = sigue;
    } else {
      throw noSeLee(archivo, r, `la clave «${clave}» no tiene valor`);
    }
  }
  const sobra = rs[i];
  if (sobra && sobra.sangria > sangria)
    throw noSeLee(archivo, sobra, "la sangría no corresponde a nada");
  return [Object.fromEntries(mapa), i];
}

/** Lee un archivo YAML de los que usa este repositorio. Falla, con el renglón, ante lo que no sabe leer. */
export function leerYaml(texto: string, archivo: string): Valor {
  const todos = renglones(texto, archivo);
  // Un archivo puede empezar con «---». Otro más abajo sería un segundo documento: eso falla.
  const rs = todos[0]?.sangria === 0 && todos[0].texto === "---" ? todos.slice(1) : todos;
  const primero = rs[0];
  if (!primero) throw noSeLee(archivo, undefined, "está vacío");
  if (primero.sangria !== 0) throw noSeLee(archivo, primero, "el archivo empieza con sangría");
  const [valor, fin] = leerNodo(rs, 0, archivo);
  const sobra = rs[fin];
  if (sobra) throw noSeLee(archivo, sobra, "no sigue la forma de lo anterior");
  return valor;
}

const esMapa = (valor: Valor | undefined): valor is { [clave: string]: Valor } =>
  typeof valor === "object" && !Array.isArray(valor);

/**
 * La lista de textos de una clave, o null si la clave no está. Tiene que estar
 * escrita como lista, que es lo que acepta Dependabot. Solo donde él acepta
 * también un texto suelto («sueltoVale»), ese texto vale por una lista de uno.
 */
function textos(
  mapa: { [clave: string]: Valor },
  clave: string,
  donde: string,
  sueltoVale = false,
): readonly string[] | null {
  const valor = mapa[clave];
  if (valor === undefined) return null;
  if (!Array.isArray(valor) && !(sueltoVale && typeof valor === "string"))
    throw new Error(`${donde}: «${clave}» tiene que ser una lista.`);
  const lista = Array.isArray(valor) ? valor : [valor];
  return lista.map((uno) => {
    if (typeof uno !== "string") throw new Error(`${donde}: «${clave}» no es una lista de textos.`);
    return uno;
  });
}

function soloClaves(mapa: { [clave: string]: Valor }, conocidas: readonly string[], donde: string) {
  for (const clave of Object.keys(mapa)) {
    if (!conocidas.includes(clave))
      throw new Error(
        `${donde}: usa «${clave}», que las pruebas de herramientas/actualizaciones.ts no saben leer. Conocen: ${conocidas.join(", ")}.`,
      );
  }
}

const CATALOGO = "pnpm-workspace.yaml";

/** El catálogo de pnpm-workspace.yaml: el nombre de cada paquete y su versión, como está escrita. */
export function leerCatalogo(texto: string): Map<string, string> {
  const raiz = leerYaml(texto, CATALOGO);
  const catalogo = esMapa(raiz) ? raiz.catalog : undefined;
  if (!esMapa(catalogo)) throw new Error(`${CATALOGO}: no tiene «catalog», o no es un mapa.`);
  return new Map(
    Object.entries(catalogo).map(([nombre, version]) => {
      if (typeof version !== "string")
        throw new Error(`${CATALOGO}: la versión de «${nombre}» no es un texto.`);
      return [nombre, version];
    }),
  );
}

/** «58.0.16» da [58, 0, 16]. Lo que no es una versión exacta da undefined. */
export function partesDeVersion(version: string): [number, number, number] | undefined {
  const partes = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return partes ? [Number(partes[1]), Number(partes[2]), Number(partes[3])] : undefined;
}

/** ¿Es un paquete de Expo? Por su nombre: «expo», «expo-router», «@expo/metro-runtime», «jest-expo». */
export const esDeExpo = (nombre: string): boolean => /(^|[@/-])expo([/-]|$)/.test(nombre);

/** Lo que el catálogo se aparta de Expo a propósito, y por qué. */
export const SE_APARTA_DE_EXPO: Readonly<Record<string, string>> = {
  react: "uno solo para la web y la app; su mayor y su menor las cuida version-de-react.test.ts",
  "react-dom": "va con react",
};

/**
 * ¿Es un paquete de la app del teléfono? Por su nombre (Expo, React Native y
 * React), o porque Expo dice qué versión suya pide. «pideExpo» es el
 * bundledNativeModules.json del Expo instalado. Lo que el catálogo se aparta
 * de Expo a propósito solo cuenta por su nombre.
 */
export function esDeLaApp(nombre: string, pideExpo: Readonly<Record<string, string>>): boolean {
  if (esDeExpo(nombre) || /^react(-dom|-native(-.+)?)?$|^@react-native\//.test(nombre)) return true;
  return Object.hasOwn(pideExpo, nombre) && !Object.hasOwn(SE_APARTA_DE_EXPO, nombre);
}

/**
 * Paquetes de Expo que no llevan el número de su línea: por qué, y qué subidas
 * los sacarían de la línea en uso (ninguna, si no son de ninguna línea).
 */
export const CON_SU_PROPIO_NUMERO: Readonly<
  Record<string, { readonly motivo: string; readonly cambiaConLaLinea: readonly Subida[] }>
> = {
  "@expo/fingerprint": {
    motivo:
      "lleva su propio número, que cambia con la línea: por ejemplo, Expo 58 pide el 0.22 y Expo 59, el 0.23",
    cambiaConLaLinea: ["minor", "major"],
  },
  "@expo/repack-app": {
    motivo: "no es de ninguna línea: Expo no lo nombra en su bundledNativeModules.json",
    cambiaConLaLinea: [],
  },
};

const ES_DE_REACT_O_DE_REACT_NATIVE = /^react-native$|^@react-native\/|^(@types\/)?react(-dom)?$/;

/**
 * Las subidas que sacarían a un paquete de la línea en uso: esas no las debe
 * ofrecer Dependabot. La línea son tres números que se eligen juntos («La app
 * arranca», decisión 13): la versión mayor de Expo, la menor de React Native
 * que esa línea pide y la menor de React que trae el motor de React Native.
 * - Un paquete de Expo con el número de la línea: su mayor.
 * - Uno con su propio número: lo que diga CON_SU_PROPIO_NUMERO. Si no está
 *   ahí, undefined: alguien tiene que decidirlo.
 * - React Native y sus paquetes, y React, React DOM y sus tipos: su menor y su
 *   mayor.
 * - Lo demás no es de ninguna línea: ninguna.
 */
export function fueraDeLaLinea(
  nombre: string,
  version: string,
  expo: string,
): readonly Subida[] | undefined {
  if (esDeExpo(nombre)) {
    const linea = partesDeVersion(expo)?.[0];
    if (linea !== undefined && partesDeVersion(version)?.[0] === linea) return ["major"];
    return CON_SU_PROPIO_NUMERO[nombre]?.cambiaConLaLinea;
  }
  if (ES_DE_REACT_O_DE_REACT_NATIVE.test(nombre)) return ["minor", "major"];
  return [];
}

/**
 * Lo que «ignore» debe frenar de un paquete de la app. undefined si es un
 * paquete de Expo con su propio número y nadie decidió qué lo saca de la línea.
 * - **De la línea** (Expo, React Native, React): lo que dice fueraDeLaLinea, y
 *   nada más. Así llegan sus arreglos y nada frena de más.
 * - **De otros, que Expo pide en una versión exacta:** todo. Dependabot
 *   ofrecería la más nueva, que Expo no pide, y la solicitud del grupo saldría
 *   en rojo cada semana. Se mueve a mano cuando Expo pide otra.
 * - **De lo demás, nada.** Si alguien suma una regla (frenar la menor de un
 *   paquete que Expo pide con «~», o la mayor de Jest), es su decisión, con su
 *   motivo escrito en el archivo.
 */
export function loQueSeFrena(
  nombre: string,
  version: string,
  expo: string,
  pideExpo: Readonly<Record<string, string>>,
): Exigido | undefined {
  const subidas = fueraDeLaLinea(nombre, version, expo);
  if (subidas === undefined) return undefined;
  if (esDeExpo(nombre) || ES_DE_REACT_O_DE_REACT_NATIVE.test(nombre))
    return { paquete: nombre, subidas, deLaLinea: true };
  const pedido = pideExpo[nombre];
  const exacto =
    pedido !== undefined &&
    partesDeVersion(pedido) !== undefined &&
    !Object.hasOwn(SE_APARTA_DE_EXPO, nombre);
  if (!exacto) return { paquete: nombre, subidas: [], deLaLinea: false };
  return {
    paquete: nombre,
    subidas: ["patch", "minor", "major"],
    deLaLinea: false,
    motivo: `Expo lo pide en una versión exacta, la ${pedido}: se frena entero y se mueve a mano cuando Expo pida otra`,
  };
}

/**
 * ¿La versión es la que pide Expo? Su bundledNativeModules.json pide de dos
 * formas: la exacta («0.88.1» es esa y ninguna otra) y «~» («~58.0.16» es ese
 * parche o uno posterior de la misma menor). Otra forma no se sabe leer, y no
 * cumple.
 */
export function cumpleLoQuePideExpo(version: string, pedido: string): boolean {
  if (!pedido.startsWith("~")) return partesDeVersion(pedido) !== undefined && version === pedido;
  const tiene = partesDeVersion(version);
  const pide = partesDeVersion(pedido.slice(1));
  if (!tiene || !pide) return false;
  return tiene[0] === pide[0] && tiene[1] === pide[1] && tiene[2] >= pide[2];
}

/**
 * Los paquetes del catálogo que no están en la versión que pide Expo. «pide»
 * es el bundledNativeModules.json del Expo instalado; «aparte», lo que el
 * catálogo se aparta de Expo a propósito.
 */
export function faltasContraExpo(
  catalogo: ReadonlyMap<string, string>,
  pide: Readonly<Record<string, string>>,
  aparte: readonly string[],
): string[] {
  return [...catalogo]
    .filter(([nombre]) => Object.hasOwn(pide, nombre) && !aparte.includes(nombre))
    .filter(([nombre, version]) => !cumpleLoQuePideExpo(version, pide[nombre] ?? ""))
    .map(
      ([nombre, version]) => `${nombre}: el catálogo tiene ${version} y Expo pide ${pide[nombre]}`,
    );
}

/** Un grupo de Dependabot. null quiere decir que el archivo no escribe esa clave. */
export interface Grupo {
  readonly nombre: string;
  readonly patrones: readonly string[] | null;
  readonly fuera: readonly string[] | null;
  readonly tipos: readonly string[] | null;
}

/** Una regla de «ignore». null quiere decir que el archivo no escribe esa clave. */
export interface ReglaDeIgnore {
  readonly paquete: string;
  readonly tipos: readonly string[] | null;
  readonly versiones: readonly string[] | null;
}

/** Una entrada de «updates»: de qué ecosistema y carpetas, cuánto espera, qué deja fuera, y sus grupos y sus reglas. */
export interface Entrada {
  readonly ecosistema: string;
  readonly carpetas: readonly string[];
  /** Los días que espera una versión nueva antes de proponerse («cooldown», «default-days»), o null si no dice. */
  readonly dias: number | null;
  /** Los patrones de los archivos que deja fuera al buscar («exclude-paths»), como están escritos, o null si no dice. */
  readonly rutasFuera: readonly string[] | null;
  readonly grupos: readonly Grupo[];
  readonly ignore: readonly ReglaDeIgnore[];
}

const DEPENDABOT = ".github/dependabot.yml";

/**
 * Las claves que estas pruebas conocen en una entrada. Otras que Dependabot
 * acepta cambian lo que llega («allow», «open-pull-requests-limit»,
 * «versioning-strategy»): con una de esas, el lector falla, y quien la suma
 * decide aquí qué se revisa de ella. De «exclude-paths» se revisa lo que dice
 * faltasDeRutasFuera.
 */
const CLAVES_DE_UNA_ENTRADA = [
  "package-ecosystem",
  "directory",
  "directories",
  "exclude-paths",
  "schedule",
  "cooldown",
  "groups",
  "ignore",
];

/** Lo mismo, dentro del horario y de la espera: «cooldown» acepta, por ejemplo, dejar paquetes fuera de la espera. */
const CLAVES_DENTRO_DE: Readonly<Record<string, readonly string[]>> = {
  schedule: ["interval", "day", "time", "timezone"],
  cooldown: ["default-days"],
};

/**
 * Las entradas de .github/dependabot.yml, con lo que cada una deja fuera, sus
 * grupos y sus reglas de «ignore». Falla si el archivo, una entrada, su
 * horario, su espera, un grupo o una regla usa una clave que estas pruebas no
 * conocen: una clave nueva cambia lo que hace Dependabot, y alguien tiene que
 * decidir qué revisan de ella.
 */
export function leerDependabot(texto: string): Entrada[] {
  const raiz = leerYaml(texto, DEPENDABOT);
  if (!esMapa(raiz)) throw new Error(`${DEPENDABOT}: no es un mapa.`);
  soloClaves(raiz, ["version", "updates"], DEPENDABOT);
  const entradas = raiz.updates;
  if (!Array.isArray(entradas)) throw new Error(`${DEPENDABOT}: no tiene la lista «updates».`);
  return entradas.map((entrada, i) => {
    const donde = `${DEPENDABOT}, entrada ${i + 1}`;
    if (!esMapa(entrada)) throw new Error(`${donde}: no es un mapa.`);
    soloClaves(entrada, CLAVES_DE_UNA_ENTRADA, donde);
    for (const [clave, conocidas] of Object.entries(CLAVES_DENTRO_DE)) {
      const dentro = entrada[clave];
      if (dentro === undefined) continue;
      if (!esMapa(dentro)) throw new Error(`${donde}: «${clave}» no es un mapa.`);
      soloClaves(dentro, conocidas, `${donde}, «${clave}»`);
    }
    const ecosistema = entrada["package-ecosystem"];
    if (typeof ecosistema !== "string") throw new Error(`${donde}: falta «package-ecosystem».`);
    if (entrada.directory !== undefined && typeof entrada.directory !== "string")
      throw new Error(`${donde}: «directory» tiene que ser un texto.`);
    const carpetas =
      textos(entrada, "directory", donde, true) ?? textos(entrada, "directories", donde);
    if (!carpetas) throw new Error(`${donde}: falta «directory» o «directories».`);
    const espera = esMapa(entrada.cooldown) ? entrada.cooldown["default-days"] : undefined;
    if (espera !== undefined && (typeof espera !== "string" || !/^\d+$/.test(espera)))
      throw new Error(`${donde}: «default-days» tiene que ser un número de días.`);
    const grupos = entrada.groups ?? {};
    if (!esMapa(grupos)) throw new Error(`${donde}: «groups» no es un mapa.`);
    const ignore = entrada.ignore ?? [];
    if (!Array.isArray(ignore)) throw new Error(`${donde}: «ignore» no es una lista.`);
    return {
      ecosistema,
      carpetas,
      dias: espera === undefined ? null : Number(espera),
      rutasFuera: textos(entrada, "exclude-paths", donde),
      grupos: Object.entries(grupos).map(([nombre, grupo]) => {
        const aqui = `${donde}, grupo «${nombre}»`;
        if (!esMapa(grupo)) throw new Error(`${aqui}: no es un mapa.`);
        soloClaves(grupo, ["patterns", "exclude-patterns", "update-types"], aqui);
        return {
          nombre,
          patrones: textos(grupo, "patterns", aqui),
          fuera: textos(grupo, "exclude-patterns", aqui),
          tipos: textos(grupo, "update-types", aqui),
        };
      }),
      ignore: ignore.map((regla, j) => {
        const aqui = `${donde}, regla ${j + 1} de «ignore»`;
        if (!esMapa(regla)) throw new Error(`${aqui}: no es un mapa.`);
        soloClaves(regla, ["dependency-name", "update-types", "versions"], aqui);
        const paquete = regla["dependency-name"];
        if (typeof paquete !== "string") throw new Error(`${aqui}: falta «dependency-name».`);
        return {
          paquete,
          tipos: textos(regla, "update-types", aqui),
          versiones: textos(regla, "versions", aqui, true),
        };
      }),
    };
  });
}

/** ¿El patrón alcanza al paquete? Como en Dependabot: «*» vale por cualquier texto, sin distinguir mayúsculas. */
export function alcanza(patron: string, paquete: string): boolean {
  const forma = patron
    .toLowerCase()
    .split("*")
    .map((parte) => parte.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${forma}$`).test(paquete.toLowerCase());
}

/**
 * Los grupos en los que cabe un paquete. Cabe si el grupo no lo deja fuera
 * («exclude-patterns») y lo alcanza uno de sus patrones; un grupo sin patrones
 * los alcanza a todos.
 */
export function gruposDondeCabe(grupos: readonly Grupo[], paquete: string): string[] {
  return grupos
    .filter((g) => !(g.fuera ?? []).some((patron) => alcanza(patron, paquete)))
    .filter((g) => g.patrones === null || g.patrones.some((patron) => alcanza(patron, paquete)))
    .map((g) => g.nombre);
}

/** Una subida de versión, como la cuenta Dependabot: de «1.2.3», «major» es 2.0.0; «minor», 1.3.0; «patch», 1.2.4. */
export type Subida = "major" | "minor" | "patch";

const TIPO_DE_IGNORE: Readonly<Record<string, Subida>> = {
  "version-update:semver-major": "major",
  "version-update:semver-minor": "minor",
  "version-update:semver-patch": "patch",
};

/** Lo que una entrada le pide a «ignore» para un paquete. */
export interface Exigido {
  readonly paquete: string;
  /** Las subidas que no debe ofrecer. */
  readonly subidas: readonly Subida[];
  /**
   * Si es de la línea, «ignore» frena esas subidas y ninguna otra, y cada regla
   * que lo alcanza se tiene que saber leer. Si no lo es, una regla de más es
   * decisión de quien la escribe.
   */
  readonly deLaLinea: boolean;
  /** Por qué se le exige, cuando no es por la línea. */
  readonly motivo?: string;
}

/**
 * Lo que les falta a las reglas de «ignore» para que Dependabot no ofrezca las
 * subidas exigidas de cada paquete y, de los de la línea, sí sus arreglos.
 * - Una regla sin «update-types» ni «versions» frena todas las versiones.
 * - Una regla con «versions» frena lo que diga su lista, que aquí no se sabe
 *   leer: para un paquete de la línea se pide escribirla con «update-types».
 * - Un tipo mal escrito no frena nada, y Dependabot no avisa.
 */
export function faltasDeIgnore(
  reglas: readonly ReglaDeIgnore[],
  exigidos: readonly Exigido[],
): string[] {
  const faltas: string[] = [];
  for (const { paquete, subidas, deLaLinea, motivo } of exigidos) {
    const frenadas = new Set<Subida>();
    let todas = false;
    for (const regla of reglas.filter((r) => alcanza(r.paquete, paquete))) {
      const cual = `la regla «${regla.paquete}»`;
      if (regla.versiones !== null) {
        if (deLaLinea)
          faltas.push(`${paquete}: ${cual} usa «versions»; escríbala con «update-types»`);
      } else if (regla.tipos === null || regla.tipos.length === 0) {
        todas = true;
        if (deLaLinea)
          faltas.push(`${paquete}: ${cual} no dice «update-types» y frena todas sus versiones`);
      }
      for (const tipo of regla.tipos ?? []) {
        const subida = TIPO_DE_IGNORE[tipo];
        if (subida) frenadas.add(subida);
        else
          faltas.push(
            `${paquete}: ${cual} tiene el tipo «${tipo}»; los que hay son ${Object.keys(TIPO_DE_IGNORE).join(", ")}`,
          );
      }
    }
    for (const subida of subidas) {
      if (!todas && !frenadas.has(subida))
        faltas.push(`${paquete}: falta frenar «${subida}»${motivo ? ` (${motivo})` : ""}`);
    }
    if (!deLaLinea) continue;
    if (frenadas.has("patch")) faltas.push(`${paquete}: una regla frena sus arreglos («patch»)`);
    for (const subida of frenadas) {
      if (subida !== "patch" && !subidas.includes(subida))
        faltas.push(`${paquete}: una regla frena «${subida}», y no hace falta`);
    }
  }
  return faltas;
}

/** El candado de pnpm y el archivo de su monorepo, donde vive el catálogo. */
const CANDADO_DE_PNPM = "pnpm-lock.yaml";
const MONOREPO_DE_PNPM = "pnpm-workspace.yaml";
const CANDADO_DE_NPM = "package-lock.json";

/**
 * Los archivos de una carpeta sin los que Dependabot no la actualiza bien: su
 * package.json y su candado, de npm o de pnpm, y pnpm-workspace.yaml si es la
 * raíz de un monorepo de pnpm.
 */
export const PROPIOS = ["package.json", CANDADO_DE_NPM, CANDADO_DE_PNPM, MONOREPO_DE_PNPM] as const;

/** Los tramos de una carpeta escrita como en Dependabot: «/sistema/herramientas» da sistema y herramientas; «/», ninguno. */
const tramosDe = (carpeta: string): string[] => carpeta.split("/").filter((tramo) => tramo !== "");

/**
 * Los archivos de pnpm que Dependabot trae de las carpetas de arriba al mirar
 * una carpeta que no es de pnpm, con el nombre que les da:
 * «../pnpm-lock.yaml». «hay» dice si el repositorio guarda una ruta, escrita
 * desde la raíz («sistema/package.json»).
 *
 * Si la carpeta no tiene pnpm-lock.yaml, Dependabot lo busca hacia arriba y se
 * queda con el más cercano. Si lo encuentra, cree que la carpeta es de pnpm y
 * trae también pnpm-workspace.yaml, el de la carpeta o el más cercano de
 * arriba. Con él llega su catálogo, y cree que cada paquete del catálogo es
 * una dependencia de la carpeta. No comprueba que la carpeta sea parte de ese
 * monorepo (dependabot-core, NpmAndYarn::FileFetcher#pnpm_lock,
 * #pnpm_workspace_yaml y #fetch_file_from_parent_directories, y
 * FileParser#workspace_catalog_dependencies; lo cuenta dependabot-core #16712).
 *
 * Esta función mira solo eso, y deja dos casos sin mirar:
 * - No lee el package.json de la carpeta. Dependabot sí. Si su
 *   «packageManager» dijera otro gestor («npm@…»), no traería esos archivos. Si
 *   dijera pnpm, o lo dijera «engines», traería pnpm-workspace.yaml aunque no
 *   hubiera un candado arriba (PackageManagerHelper#setup). Aquí se pide
 *   dejarlos fuera igual, para no depender de un dato más.
 * - Una carpeta con su propio candado de pnpm es de pnpm. Que Dependabot le
 *   traiga el pnpm-workspace.yaml de arriba es lo esperado: aquí no cuenta.
 */
export function pnpmDeArriba(carpeta: string, hay: (ruta: string) => boolean): string[] {
  const tramos = tramosDe(carpeta);
  const aqui = (nombre: string) => hay([...tramos, nombre].join("/"));
  const deArriba = (nombre: string): string | undefined => {
    for (let sube = 1; sube <= tramos.length; sube++) {
      if (hay([...tramos.slice(0, tramos.length - sube), nombre].join("/")))
        return `${"../".repeat(sube)}${nombre}`;
    }
    return undefined;
  };
  const candado = aqui(CANDADO_DE_PNPM) ? undefined : deArriba(CANDADO_DE_PNPM);
  if (candado === undefined) return [];
  const monorepo = aqui(MONOREPO_DE_PNPM) ? undefined : deArriba(MONOREPO_DE_PNPM);
  return monorepo === undefined ? [candado] : [candado, monorepo];
}

// La única forma de patrón que se sabe leer, como «**/pnpm-lock.yaml»: dos
// asteriscos, una barra y un nombre de archivo, sin comodines ni carpetas.
const EN_CUALQUIER_CARPETA = /^\*\*\/([\w.@-]+)$/;

/** El nombre del archivo que deja fuera un patrón de «exclude-paths». Ante un patrón de otra forma, falla. */
function nombreQueDejaFuera(patron: string): string {
  const nombre = EN_CUALQUIER_CARPETA.exec(patron)?.[1];
  if (nombre === undefined || nombre === "." || nombre === "..")
    throw new Error(
      `${DEPENDABOT}: el patrón «${patron}» de «exclude-paths» no se sabe leer. Las pruebas de herramientas/actualizaciones.ts conocen una sola forma, «**/nombre-del-archivo»: deja fuera el archivo con ese nombre, esté en la carpeta que esté. Escríbalo así, o enséñeles la forma nueva, con su prueba.`,
    );
  return nombre;
}

/**
 * ¿El patrón de «exclude-paths» deja fuera el archivo? Se sabe leer una sola
 * forma, la de EN_CUALQUIER_CARPETA: deja fuera el archivo que se llama así,
 * esté en la carpeta que esté, y ningún otro. Ante otra forma, falla.
 *
 * Esta forma deja fuera lo mismo con las dos maneras en que compara
 * Dependabot. Hoy compara el patrón con el nombre del archivo visto desde la
 * carpeta de la entrada, y a uno que trajo de arriba lo llama
 * «../pnpm-lock.yaml» (dependabot-core, NpmAndYarn::FileFetcher#fetch_files y
 * FileFiltering.exclude_path?). En otros ecosistemas ya lo compara visto desde
 * la raíz, «pnpm-lock.yaml» (dependabot-core #15703, para Terraform).
 * «../pnpm-lock.yaml» y «pnpm-lock.yaml» alcanzan una sola manera cada uno, y
 * por eso no se leen. Se probó con el Ruby de la imagen de Dependabot, el
 * 4.0.10, el 23-dic-2026.
 */
export function dejaFuera(patron: string, archivo: string): boolean {
  return archivo.split("/").at(-1) === nombreQueDejaFuera(patron);
}

/**
 * Lo que le falta, o le sobra, a «exclude-paths» de una entrada.
 * - **A cada carpeta de npm le deja fuera los archivos de pnpm que Dependabot
 *   le trae de arriba** (pnpmDeArriba). Si no, Dependabot cree que los paquetes
 *   del catálogo son dependencias de la carpeta. Lo que está solo en el
 *   catálogo lo intenta subir desde ahí, y el trabajo termina en rojo. A lo que
 *   está en los dos lados le sube la versión en package.json sin tocar su
 *   candado de npm, o deja de ofrecerle arreglos. Hacen falta los dos. Con
 *   pnpm-workspace.yaml adentro sigue viendo el catálogo. Y con solo el
 *   candado afuera ya no falla: propondría cambiar el catálogo de la raíz desde
 *   la carpeta, porque lo que hoy lo frena mira si hay un candado de pnpm
 *   (FileUpdater#handle_pnpm_support_file_no_change!).
 * - **Una carpeta sin package-lock.json no es de npm.** Si Dependabot le trae
 *   lo de pnpm, la cree un paquete de ese monorepo. Dejarle fuera el candado no
 *   es la salida: si es un paquete del monorepo, la cubre la entrada de su raíz.
 * - **No deja fuera un archivo propio de una carpeta** (PROPIOS). Sin su
 *   package.json, Dependabot se la salta o falla; sin su candado, sube las
 *   versiones sin él. En la raíz, los archivos de pnpm son propios: ahí son el
 *   monorepo.
 * - **Cada patrón hace falta:** deja fuera algo que Dependabot trae de arriba.
 *   Otro patrón cambia lo que Dependabot mira (un «.npmrc», una carpeta
 *   entera), y aquí nadie decidió qué se revisa de él.
 * - En una entrada que no es de npm, la clave no se sabe revisar.
 */
export function faltasDeRutasFuera(entrada: Entrada, hay: (ruta: string) => boolean): string[] {
  const donde = entrada.carpetas.join(", ");
  if (entrada.ecosistema !== "npm")
    return entrada.rutasFuera === null
      ? []
      : [
          `${entrada.ecosistema} en ${donde}: usa «exclude-paths», que estas pruebas saben revisar solo en una entrada de npm. Quítela, o enséñeles a revisarla ahí, con su prueba`,
        ];
  const patrones = entrada.rutasFuera ?? [];
  // Un patrón que no se sabe leer frena aunque a la entrada no le falte nada.
  for (const patron of patrones) nombreQueDejaFuera(patron);
  const faltas: string[] = [];
  const traidos: string[] = [];
  for (const carpeta of entrada.carpetas) {
    const aqui = (nombre: string) => hay([...tramosDe(carpeta), nombre].join("/"));
    const deArriba = pnpmDeArriba(carpeta, hay);
    if (deArriba.length > 0 && !aqui(CANDADO_DE_NPM)) {
      faltas.push(
        `${carpeta}: no guarda un package-lock.json y Dependabot le trae «${deArriba[0]}» de una carpeta de arriba: la cree un paquete de ese monorepo de pnpm. Si lo es, la cubre la entrada de su raíz: quítela de esta entrada. Si es de npm, guarde su candado`,
      );
    } else {
      traidos.push(...deArriba);
      for (const traido of deArriba) {
        if (!patrones.some((patron) => dejaFuera(patron, traido)))
          faltas.push(
            `${carpeta}: falta dejar fuera «${traido}», que Dependabot trae de una carpeta de arriba: escriba «**/${traido.split("/").at(-1)}» en «exclude-paths»`,
          );
      }
    }
    for (const propio of PROPIOS.filter(aqui)) {
      const patron = patrones.find((uno) => dejaFuera(uno, propio));
      if (patron !== undefined)
        faltas.push(
          `${carpeta}: «${patron}» deja fuera su propio «${propio}», y sin él Dependabot no actualiza bien la carpeta. Quite ese patrón de esta entrada`,
        );
    }
  }
  for (const patron of patrones) {
    if (!traidos.some((traido) => dejaFuera(patron, traido)))
      faltas.push(
        `${donde}: «${patron}» no hace falta: no deja fuera nada que Dependabot traiga de una carpeta de arriba. Quítelo, o enséñeles a estas pruebas qué revisar de él`,
      );
  }
  return faltas;
}
