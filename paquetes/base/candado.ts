// El candado de las migraciones (BD-15, RNF-PRO-05): una migración aceptada no
// se edita ni se borra, y las migraciones solo agregan. Guarda la huella de cada
// archivo en el sello de cada base que lo recibe (migraciones.candado.json, la
// pública; migraciones-gestion.candado.json, la del ERP). Portado de sistema/base-de-datos/verificador,
// con una diferencia: además se compara con el candado de main, para que nadie
// edite una migración ya unida y vuelva a sellarla en la misma solicitud.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { Migracion } from "./aplicar.ts";
import { archivoDe, BASES, type Base, NOMBRES_DE_BASES } from "./bases.ts";
import { cuerposEntreComillas, leerSql, type Texto, todoElCodigo } from "./sql.ts";

// Cada base tiene su sello y sus correcciones (plan del paso 7, D2): sus
// nombres están en bases.ts. Un cambio común queda en los dos sellos, con la
// misma huella.

/** Nombre de archivo → huella sha256 de su contenido. */
export type Candado = Readonly<Record<string, string>>;

/** La única excepción de BD-15: una migración unida que nunca llegó a una base real y no se puede aplicar. */
export interface Correccion {
  readonly archivo: string;
  readonly antes: string;
  readonly despues: string;
  readonly fecha: string;
  readonly motivo: string;
  readonly aprobo: string;
}

export function huella(contenido: string): string {
  return createHash("sha256").update(contenido).digest("hex");
}

// Una línea por migración, en orden de punto de código: la migración nueva
// queda siempre al final, y dos solicitudes que sellan una cada una chocan.
const porPuntoDeCodigo = ([a]: [string, string], [b]: [string, string]) =>
  a < b ? -1 : a > b ? 1 : 0;

export function textoDelCandado(candado: Candado): string {
  return `${JSON.stringify(Object.fromEntries(Object.entries(candado).sort(porPuntoDeCodigo)), null, 2)}\n`;
}

/** El candado con las migraciones nuevas selladas. Nunca cambia la huella de una ya sellada. */
export function sellar(
  migraciones: readonly Migracion[],
  candado: Candado,
): { candado: Candado; cambiadas: string[] } {
  const nuevo: Record<string, string> = { ...candado };
  const cambiadas: string[] = [];
  for (const m of migraciones) {
    const h = huella(m.sql);
    const sellada = candado[m.nombre];
    if (sellada === undefined) nuevo[m.nombre] = h;
    else if (sellada !== h) cambiadas.push(m.nombre);
  }
  return { candado: nuevo, cambiadas };
}

// Lo que quita, cambia o apaga algo que ya existe. Se busca en el código sin
// comentarios ni textos, y también dentro de cada cuerpo $…$ (un bloque DO o
// una función). Solo vale en una migración que lo declara con «-- contraer: motivo».
// Crear o cambiar una política: solo lo hace nucleo.preparar_tabla, con un EXECUTE.
const POLITICA = /\b(create|alter)\s+policy\b/i;
const CREA_PREPARAR_TABLA =
  /^\s*create\s+(?:or\s+replace\s+)?function\s+nucleo\s*\.\s*preparar_tabla\s*\(\s*p_tabla\s+regclass\s*,\s*p_clase\s+text\s*\)/i;

const DESTRUCTIVAS: readonly [RegExp, string][] = [
  [/\bdrop\s+\w/i, "DROP"],
  [/\balter\s+[^;]*\brename\b/i, "ALTER ... RENAME"],
  [
    /\balter\s+table\b[^;]*\balter\s+(column\s+)?\w+\s+(set\s+data\s+)?type\b/i,
    "un cambio de tipo de una columna",
  ],
  [/\btruncate\s+(?!on\b)\w/i, "TRUNCATE"],
  [/\bdelete\s+from\s+(?!\s*(only\s+)?pg_temp\s*\.)/i, "DELETE"],
  [
    /(?<!\b(?:function|procedure|routine)\s+)\bpgmq\s*\.\s*(?:drop_queue|purge_queue)\s*\(/i,
    "una llamada que quita o vacía una cola de pgmq",
  ],
  [
    /\bupdate\s+(?:only\s+)?(?:pg_catalog\s*\.\s*)?pg_settings\b/i,
    "un UPDATE de pg_settings, que cambia un ajuste",
  ],
  [
    /\bdisable\s+(row\s+level\s+security|trigger|rule)\b/i,
    "DISABLE de la seguridad por fila, un disparador o una regla",
  ],
  [
    /\benable\s+(replica\s+)?(trigger|rule)\b/i,
    "ENABLE sin ALWAYS, que deja apagar un disparador con session_replication_role",
  ],
  [/\bno\s+force\s+row\s+level\s+security\b/i, "NO FORCE ROW LEVEL SECURITY"],
  [POLITICA, "una política fuera de nucleo.preparar_tabla"],
  [
    /\bupdate\s+(only\s+)?(nucleo\s*\.\s*)?tabla_registrada\b/i,
    "UPDATE de nucleo.tabla_registrada",
  ],
  [
    /\bsession_replication_role\b/i,
    "un cambio de session_replication_role, que apaga los disparadores",
  ],
  // Con él apagado, un texto '…' se lee de otra forma que como lo lee el candado.
  [
    /\bstandard_conforming_strings\b/i,
    "un cambio de standard_conforming_strings, que cambia cómo se lee un texto",
  ],
  [/\bwhen\s+(?:not\s+)?matched\b[^;]*\bthen\s+delete\b/i, "MERGE ... WHEN MATCHED THEN DELETE"],
];
const CONTRAER = /^\s*--\s*contraer:\s*\S+/;

// Los ajustes que apagan los disparadores o cambian cómo se lee un texto: si un texto es solo su nombre, se está cambiando con set_config.
const AJUSTES_PELIGROSOS = new Set(["session_replication_role", "standard_conforming_strings"]);

/** Los ajustes peligrosos que un texto '…' nombra solo, a cualquier profundidad de cuerpos. */
function ajustesEnTextos(sql: string): string[] {
  const lectura = leerSql(sql);
  const hallados = lectura.textos
    .flat()
    .map((t) => t.valor.trim().toLowerCase())
    .filter((v) => AJUSTES_PELIGROSOS.has(v));
  for (const c of lectura.cuerpos) hallados.push(...ajustesEnTextos(c));
  return hallados;
}

/**
 * Lo que no deja saber qué ajuste cambia un set_config: un nombre que no es un texto '…' simple
 * (armado con ||, con escapes o puesto por un format), a cualquier profundidad de cuerpos.
 */
function ajustesArmados(sql: string): string[] {
  const lectura = leerSql(sql);
  const armados: string[] = [];
  lectura.sentencias.forEach((sentencia, k) => {
    // Solo las llamadas: en «function set_config(…)» (un permiso, un comentario) no se cambia nada.
    for (const m of sentencia.matchAll(
      /(?<!\b(?:function|procedure|routine)\s+(?:\w+\s*\.\s*)?)\bset_config\s*\(\s*/gi,
    )) {
      const desde = m.index + m[0].length;
      const literal = sentencia.slice(desde).startsWith("''")
        ? textoDeUnExecute(sentencia, desde, lectura.textos[k] ?? [])
        : undefined;
      if (!literal?.simple || !/^''\s*,/.test(sentencia.slice(desde)))
        armados.push(sentencia.slice(m.index, m.index + 60));
    }
  });
  for (const c of lectura.cuerpos) armados.push(...ajustesArmados(c));
  return armados;
}

/** Los nombres U&"…" de un archivo y de sus cuerpos. */
function nombresConEscapes(sql: string): string[] {
  const lectura = leerSql(sql);
  return [...lectura.nombresConEscapes, ...lectura.cuerpos.flatMap(nombresConEscapes)];
}

/**
 * La migración que trae, tal cual, el SQL de cada esquema de proveedor
 * (02, «Esquemas de proveedor»). Solo en ella valen sus marcas: en cualquier
 * otra, lo que va entre ellas se revisa como lo nuestro. Subir la versión de
 * la herramienta es una migración nueva, que se agrega aquí.
 *
 * Es una lista histórica, aparte de la de los esquemas vivos
 * (ESQUEMAS_DE_PROVEEDOR, en verificador.ts): una migración sellada no se
 * edita, así que su bloque se sigue reconociendo aunque su esquema deje de
 * vivir en la base.
 */
export const MIGRACIONES_DE_PROVEEDOR: Readonly<Record<string, readonly string[]>> = {
  trabajos: ["20261211100000_trabajos.sql"],
  pgmq: ["20261226090000_pgmq.sql"],
};

/**
 * Los proveedores cuyo bloque se compara entero con el SQL de su versión
 * (pgmq: paquetes/base/pruebas/pgmq-sql.test.ts). En su bloque, el candado
 * les perdona solo los EXECUTE que arman su SQL en el momento: ese texto ya lo
 * fija la huella, y pgmq lo usa para nombrar sus tablas. Todo lo demás, a
 * cualquier profundidad de cuerpos, se sigue revisando (plan de R9, decisión
 * 4, cambio del 14-dic-2026, con lo que encontró la revisión de la base).
 */
const EXECUTE_ARMADO_PERDONADO: ReadonlySet<string> = new Set(["pgmq"]);

// Lo que cambia permisos, roles o el camino de búsqueda, o apaga disparadores:
// entre las marcas también se sigue revisando, aunque no nombre otro esquema.
const DELICADA =
  /\b(grant|revoke|search_path|session_replication_role|security\s+definer|owner\s+to|set\s+(local\s+|session\s+)?role|default\s+privileges|(create|alter|drop)\s+(role|user))\b/i;
// Un objeto con su esquema: después de una palabra que nombra un objeto, o
// una función llamada con su esquema. «on x.y» sin comparar después es un
// objeto (un índice, un disparador, un permiso); «on a.b = …» es una columna.
const OBJETO =
  /\b(?:from|join|into|update|table|references|truncate|function|procedure|trigger|sequence|view|type|domain|using|only|exists|call|perform)\s+(\w+)\s*\.\s*\w/gi;
const LLAMADA = /\b(\w+)\s*\.\s*\w+\s*\(/g;
const EN = /\bon\s+(\w+)\s*\.\s*\w+\b(?!\s*[=<>!])/gi;
const ESQUEMA = /\bschema\s+(?:if\s+(?:not\s+)?exists\s+)?(\w+)/gi;

// Lo que borra o vacía una lista de objetos: cada nombre de la lista lleva el
// esquema del proveedor. DROP TRIGGER, POLICY y RULE nombran su tabla con «on».
const LISTA =
  /\b(?:drop\s+(?!(?:not|default|constraint|column|identity|expression|trigger|policy|rule)\b)(?:materialized\s+view|foreign\s+table|\w+)|truncate(?:\s+table)?)\s+(?:concurrently\s+)?(?:if\s+exists\s+)?(?:only\s+)?([^;]*)/gi;
// Lo que escribe en un objeto o lo cambia: el objeto lleva su esquema. Uno
// sin esquema lo resuelve el camino de búsqueda, y puede ser de otro.
const DESTINO =
  /(?:\b(?:delete\s+from|insert\s+into|merge\s+into|copy)|(?<!\b(?:on|for|key|or|before|after|of|do)\s+)\bupdate|\balter\s+(?:materialized\s+view|foreign\s+table|table|view|sequence|function|procedure|type|domain|index)(?:\s+if\s+exists)?|\bcreate\s+(?:or\s+replace\s+)?(?:unlogged\s+|temp\s+|temporary\s+)?(?:materialized\s+view|table|view|sequence|function|procedure|type|domain)(?:\s+if\s+not\s+exists)?)\s+(?:only\s+)?(\w+)(\s*\.)?/gi;

/** Los nombres de una lista separada por comas, sin lo que va entre paréntesis ni lo que sigue al último. */
function nombresDeLaLista(lista: string): string[] {
  const fin = lista.search(/\b(cascade|restrict|on|restart|continue)\b/i);
  const sinCola = fin === -1 ? lista : lista.slice(0, fin);
  let nivel = 0;
  let plano = "";
  for (const c of sinCola) {
    if (c === "(") nivel += 1;
    else if (c === ")") nivel -= 1;
    else if (nivel === 0) plano += c;
  }
  return plano
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x !== "");
}

/** Si la sentencia nombra un esquema que no es el del proveedor ni pg_catalog, un objeto sin esquema, o es delicada. */
function esAjena(sentencia: string, esquema: string): boolean {
  if (DELICADA.test(sentencia)) return true;
  const propios = new Set([esquema, "pg_catalog"]);
  const propio = (x: string | undefined) => propios.has((x ?? "").toLowerCase());
  for (const patron of [OBJETO, LLAMADA, EN, ESQUEMA])
    for (const m of sentencia.matchAll(patron)) if (!propio(m[1])) return true;
  for (const m of sentencia.matchAll(DESTINO)) if (!m[2] || !propio(m[1])) return true;
  for (const m of sentencia.matchAll(LISTA))
    for (const nombre of nombresDeLaLista(m[1] ?? "")) {
      const partes = nombre.split(/\s*\.\s*/);
      if (partes.length < 2 || !propio(partes[0])) return true;
    }
  return false;
}

// Un EXECUTE (de PL/pgSQL), que no sea el de un disparador ni un permiso (grant execute on).
// El de un disparador es «execute function|procedure nombre(» y el de un permiso,
// «grant|revoke execute on»; «function», «procedure» y «on» pueden ser también el
// nombre de una variable (execute procedure;), y entonces sí es un EXECUTE.
const EJECUTA = /\bexecute\b(?!\s*(?:function|procedure)\s+\w+(?:\s*\.\s*\w+)*\s*\()/gi;

/** Cada EXECUTE de una sentencia, con lo que sigue hasta el EXECUTE siguiente (un loop puede traer otro). */
export function ejecuciones(
  sentencia: string,
): { readonly index: number; readonly fin: number; readonly argumento: string }[] {
  const permiso = /\b(grant|revoke)\b/i.test(sentencia);
  const hallados = [...sentencia.matchAll(EJECUTA)].filter(
    (m) => !(permiso && /^\s*on\b/i.test(sentencia.slice(m.index + m[0].length))),
  );
  return hallados.map((m, k) => {
    const fin = m.index + m[0].length;
    const hasta = hallados[k + 1]?.index ?? sentencia.length;
    return { index: m.index, fin, argumento: sentencia.slice(fin, hasta).trim() };
  });
}

// Después del SQL de un EXECUTE solo pueden ir USING, INTO o LOOP (un FOR … IN EXECUTE).
const COLA_DE_EXECUTE = /^(\s*$|\s*(using|into|loop)\b)/i;

/**
 * Si el argumento de un EXECUTE es un texto fijo: un '…' suelto, un $$…$$ (que
 * el candado ya lee como cuerpo) o format('…', …) con su plantilla como primer
 * argumento, y nada más. Un texto partido (''  || '…', o dos textos separados
 * por un salto de línea) no lo es.
 */
function esTextoFijo(argumento: string): boolean {
  if (argumento.startsWith("''") || argumento.startsWith("$$"))
    return COLA_DE_EXECUTE.test(argumento.slice(2));
  const f = /^(?:pg_catalog\s*\.\s*)?format\s*\(\s*''\s*[,)]/i.exec(argumento);
  if (!f) return false;
  let nivel = 0;
  for (let k = argumento.indexOf("("); k < argumento.length; k++) {
    if (argumento[k] === "(") nivel += 1;
    else if (argumento[k] === ")") {
      nivel -= 1;
      if (nivel === 0) return COLA_DE_EXECUTE.test(argumento.slice(k + 1));
    }
  }
  return false;
}

// Lo que format reemplaza: %I un nombre, %L un valor, %s lo que venga tal cual, %% un %.
// También con su posición y su ancho (%1$s, %-5s).
// El ancho puede venir de otro argumento (%*s, %1$*2$s): eso no se lee.
const DIRECTIVA = /%(?:\d+\$)?(-?)(\d+|\*(?:\d+\$)?)?([A-Za-z%])/g;

// Después de estas palabras va un nombre: ahí un %I no puede ser el verbo.
const ANTES_DE_UN_NOMBRE = new Set(
  "table index on policy schema trigger view function procedure sequence type column constraint from into to as exists only extension role user using for domain join update references database routine language collation server publication subscription".split(
    " ",
  ),
);

/**
 * Dónde cae cada directiva, según el texto de la plantilla: en un comentario,
 * en un texto o en un nombre entre comillas dobles, o dentro de un $tag$ no se
 * puede leer (el valor las cierra); pegada a una palabra tampoco (dr%Ip). Un %I
 * solo vale donde va un nombre: después de un punto, un paréntesis, una coma,
 * un = o una palabra de ANTES_DE_UN_NOMBRE, nunca como el verbo (quote_ident
 * no cita DROP, TRUNCATE ni DELETE).
 */
function directivaEnSuLugar(plantilla: string, donde: number, c: string): boolean {
  let estado: "" | "linea" | "bloque" | "texto" | "nombre" | { dolar: string } = "";
  for (let k = 0; k < donde; k++) {
    const resto = plantilla.slice(k);
    if (estado === "") {
      if (resto.startsWith("--")) estado = "linea";
      else if (resto.startsWith("/*")) estado = "bloque";
      else if (resto[0] === "'") estado = "texto";
      else if (resto[0] === '"') estado = "nombre";
      else {
        const d = /^\$(\w*)\$/.exec(resto);
        if (d && !/\w/.test(plantilla[k - 1] ?? "")) {
          estado = { dolar: d[0] };
          k += d[0].length - 1;
        }
      }
    } else if (estado === "linea") {
      if (resto[0] === "\n") estado = "";
    } else if (estado === "bloque") {
      if (resto.startsWith("*/")) {
        estado = "";
        k += 1;
      }
    } else if (estado === "texto") {
      if (resto[0] === "'") estado = "";
    } else if (estado === "nombre") {
      if (resto[0] === '"') estado = "";
    } else if (resto.startsWith(estado.dolar)) {
      k += estado.dolar.length - 1;
      estado = "";
    }
  }
  if (estado !== "") return false;
  const antes = plantilla.slice(0, donde);
  const despues = plantilla[donde + 2] ?? "";
  if (/\w$/.test(antes) || /^\w/.test(despues)) return false;
  if (c !== "I") return true;
  const previo = antes.trimEnd();
  if (/[.(,=]$/.test(previo)) return true;
  const palabra = /(\w+)$/.exec(previo)?.[1];
  return palabra !== undefined && ANTES_DE_UN_NOMBRE.has(palabra.toLowerCase());
}

/**
 * La plantilla de un format como SQL: %I como un nombre y %L como un valor. %s
 * mete en el SQL lo que se le pase, y solo vale donde ya se confía (aceptaS).
 * Cualquier otra directiva, o un %s donde no vale, no se puede leer.
 */
function leerPlantilla(plantilla: string, aceptaS: boolean): string | undefined {
  let legible = true;
  const texto = plantilla.replace(
    DIRECTIVA,
    (todo: string, _signo: string, ancho: string | undefined, c: string, donde: number) => {
      if (ancho?.startsWith("*")) {
        legible = false;
        return "";
      }
      if (c === "%") return "%";
      if ((c === "I" || c === "L") && directivaEnSuLugar(plantilla, donde, c))
        return c === "I" ? "x" : "''";
      if (c === "s" && aceptaS) return "x";
      legible = false;
      return todo;
    },
  );
  return legible ? texto : undefined;
}

/** El primer texto que sigue a un EXECUTE, según el lector (no según una expresión sobre el SQL original). */
function textoDeUnExecute(
  sentencia: string,
  desde: number,
  deLaSentencia: readonly Texto[],
): Texto | undefined {
  const pos = sentencia.indexOf("''", desde);
  if (pos === -1) return undefined;
  return deLaSentencia[(sentencia.slice(0, pos).match(/''/g) ?? []).length];
}

interface Ejecutados {
  readonly textos: string[];
  readonly armados: string[];
  readonly entreComillas: string[];
  /** Un format sin decir de qué esquema, donde se exige. */
  readonly sinEsquema: string[];
}

/**
 * El SQL que corren los EXECUTE de un trozo, a cualquier profundidad de
 * cuerpos y de textos de otro EXECUTE: un '…' simple o format('…', …) con
 * %I y %L leídos como un nombre y un valor (y %s, solo donde aceptaS). Lo que
 * se arma en el momento, o lleva escapes (E'…', U&'…'), no se puede leer: va
 * en armados. Un texto que sea el cuerpo de una función o de un DO entre
 * comillas simples va en entreComillas.
 *
 * Con exigeEsquema, el format se escribe pg_catalog.format: sin el esquema, una función propia o un
 * dominio llamados format le ganan al de PostgreSQL y lo que corre no es lo que aquí se lee. Nadie
 * puede crear nada en pg_catalog.
 */
export function ejecutados(sql: string, aceptaS: boolean, exigeEsquema = false): Ejecutados {
  const lectura = leerSql(sql);
  const salida: Ejecutados = { textos: [], armados: [], entreComillas: [], sinEsquema: [] };
  const sumar = (otro: Ejecutados) => {
    salida.textos.push(...otro.textos);
    salida.armados.push(...otro.armados);
    salida.entreComillas.push(...otro.entreComillas);
    salida.sinEsquema.push(...otro.sinEsquema);
  };
  lectura.sentencias.forEach((sentencia, k) => {
    // Una sentencia puede traer más de un EXECUTE (un FOR … IN EXECUTE … LOOP EXECUTE …).
    for (const { index, argumento } of ejecuciones(sentencia)) {
      const armado = () => salida.armados.push(sentencia.slice(index, index + 80));
      if (!esTextoFijo(argumento)) {
        armado();
        continue;
      }
      // Un $$…$$ ya se lee como cuerpo: no hace falta leerlo aquí otra vez.
      if (argumento.startsWith("$$")) continue;
      const literal = textoDeUnExecute(sentencia, index, lectura.textos[k] ?? []);
      if (literal === undefined || !literal.simple) {
        armado();
        continue;
      }
      if (exigeEsquema && /^format\b/i.test(argumento))
        salida.sinEsquema.push(sentencia.slice(index, index + 80));
      const plantilla = argumento.startsWith("''")
        ? literal.valor
        : leerPlantilla(literal.valor, aceptaS);
      if (plantilla === undefined) {
        armado();
        continue;
      }
      salida.textos.push(plantilla);
      salida.entreComillas.push(...cuerposEntreComillas(plantilla));
      sumar(ejecutados(plantilla, aceptaS, exigeEsquema));
    }
  });
  for (const c of lectura.cuerpos) sumar(ejecutados(c, aceptaS, exigeEsquema));
  return salida;
}

interface Bloque {
  /** Las sentencias, a cualquier profundidad de cuerpos y de textos de un EXECUTE, que se siguen revisando. */
  readonly ajenas: string[];
  /** Lo que no se puede revisar: un EXECUTE con SQL armado en el momento. */
  readonly faltas: string[];
}

/**
 * Revisa un bloque de proveedor. Un EXECUTE solo vale con un texto fijo
 * ('…' o format('…', …), sin %s) o con una función del propio esquema del
 * proveedor; su texto se lee como SQL y se revisa igual. Cualquier otro
 * EXECUTE es una falta: lo que arma en el momento nadie lo puede revisar.
 * Salvo con perdonaArmado, el de EXECUTE_ARMADO_PERDONADO: ahí ese EXECUTE no
 * es una falta, y todo lo demás se revisa igual.
 */
function revisarBloque(bloque: string, esquema: string, perdonaArmado = false): Bloque {
  const lectura = leerSql(bloque);
  const ajenasDelBloque: string[] = [];
  const faltas: string[] = [];
  lectura.sentencias.forEach((sentencia, k) => {
    const ajena = esAjena(sentencia, esquema);
    const lasQueHay = ejecuciones(sentencia);
    if (lasQueHay.length === 0) {
      if (ajena) ajenasDelBloque.push(sentencia);
      return;
    }
    const delProveedor = new RegExp(`^${esquema}\\s*\\.\\s*\\w+\\s*\\(`, "i");
    // Una sentencia con más de un EXECUTE se revisa EXECUTE por EXECUTE; ella entra una sola vez.
    let ajenaYaDada = false;
    const darAjena = (texto: string) => {
      if (ajenaYaDada) return;
      ajenaYaDada = true;
      ajenasDelBloque.push(texto);
    };
    for (const { index: i, argumento } of lasQueHay) {
      if (delProveedor.test(argumento)) {
        if (ajena) darAjena(sentencia);
        continue;
      }
      const fijo = esTextoFijo(argumento) && !argumento.startsWith("$$");
      const literal = fijo ? textoDeUnExecute(sentencia, i, lectura.textos[k] ?? []) : undefined;
      // Lo que format pone en %I y %L es un nombre o un valor donde va uno: se lee como uno cualquiera.
      const sql =
        literal?.simple === true
          ? argumento.startsWith("''")
            ? literal.valor
            : leerPlantilla(literal.valor, false)
          : undefined;
      if (sql === undefined) {
        if (perdonaArmado) {
          // El EXECUTE armado se perdona; lo que lo antecede en la sentencia (un IF EXISTS sobre otro esquema) se sigue revisando.
          const antes = sentencia.slice(0, i);
          if (ajena && esAjena(antes, esquema)) darAjena(antes);
          continue;
        }
        if (ajena) darAjena(sentencia);
        faltas.push(
          `entre las marcas de proveedor, contiene un EXECUTE que arma su SQL en el momento: «${sentencia.slice(i, i + 80)}»`,
        );
        continue;
      }
      if (ajena) darAjena(sentencia);
      // Dentro del texto vale lo mismo que en el bloque.
      const dentro = revisarBloque(sql, esquema, perdonaArmado);
      ajenasDelBloque.push(...dentro.ajenas);
      faltas.push(...dentro.faltas);
    }
  });
  for (const c of lectura.cuerpos) {
    const r = revisarBloque(c, esquema, perdonaArmado);
    ajenasDelBloque.push(...r.ajenas);
    faltas.push(...r.faltas);
  }
  return { ajenas: ajenasDelBloque, faltas };
}

/**
 * Separa el SQL de un proveedor, tal cual lo da su herramienta, de lo que se
 * revisa (02, «Esquemas de proveedor»): va entre las líneas «-- proveedor:
 * esquema, desde aquí» y «-- proveedor: esquema, hasta aquí», y la migración
 * es la de ese esquema en la lista histórica (MIGRACIONES_DE_PROVEEDOR). Vale un solo bloque por esquema, el que
 * fija su prueba (pgmq: pruebas/pgmq-sql.test.ts; pg-boss, hasta R9:
 * trabajos-sql.test.ts): un segundo bloque se revisa como lo nuestro y es una
 * falta. Sus cuerpos borran sus propios mensajes. Dentro del bloque se
 * sigue revisando, a cualquier profundidad (también el texto de un EXECUTE),
 * toda sentencia que nombre otro esquema que el suyo (salvo pg_catalog),
 * escriba, cambie, borre o vacíe un objeto sin esquema o de otro esquema
 * (cada nombre de una lista), o toque permisos, roles, el camino de búsqueda
 * o los disparadores; lo de fuera de las marcas, como siempre.
 */
export function separarProveedor(
  sql: string,
  nombre: string,
): { readonly propio: string; readonly faltas: readonly string[] } {
  let propio = sql;
  const faltas: string[] = [];
  for (const [esquema, suyas] of Object.entries(MIGRACIONES_DE_PROVEEDOR)) {
    if (!suyas.includes(nombre)) continue;
    const marcaDesde = `-- proveedor: ${esquema}, desde aquí\n`;
    const marcaHasta = `-- proveedor: ${esquema}, hasta aquí\n`;
    const desde = new RegExp(`^${marcaDesde}`, "m");
    const hasta = new RegExp(`^${marcaHasta}`, "m");
    const i = propio.search(desde);
    if (i === -1) continue;
    const inicio = i + marcaDesde.length;
    const j = propio.slice(inicio).search(hasta);
    if (j === -1) continue;
    const bloque = propio.slice(inicio, inicio + j);
    const fin = inicio + j + marcaHasta.length;
    const r = revisarBloque(bloque, esquema, EXECUTE_ARMADO_PERDONADO.has(esquema));
    faltas.push(...r.faltas);
    const revisado = r.ajenas.map((s) => `${s};\n`).join("");
    propio = propio.slice(0, i) + revisado + propio.slice(fin);
    if (propio.slice(i + revisado.length).search(desde) !== -1)
      faltas.push(
        `lleva más de un bloque de proveedor de ${esquema}; vale solo el primero y lo demás se revisa como lo nuestro`,
      );
  }
  return { propio, faltas };
}

/** El SQL de la migración sin el del proveedor (separarProveedor). */
export function sinProveedor(sql: string, nombre: string): string {
  return separarProveedor(sql, nombre).propio;
}
const REEMPLAZO = /\bcreate\s+or\s+replace\b/i;
const MARCA_DE_REEMPLAZO = /^\s*--\s*reemplaza:\s*\S+/;

export interface Revision {
  /** La base que se revisa: sus mensajes nombran su sello y sus correcciones. Por omisión, la pública. */
  readonly base?: Base;
  readonly migraciones: readonly Migracion[];
  readonly candado: Candado;
  /** El texto del archivo tal como está, para exigir que lo haya escrito «pnpm candado». */
  readonly textoDelArchivo: string;
  /** El candado de main: lo ya unido. */
  readonly candadoDeMain: Candado;
  /**
   * El candado del main que la rama trae: el de cada ancestro común con main.
   * Main puede haber avanzado desde ahí, y eso no es una falta de la rama. Nunca
   * vacío: sin ancestro no se sabe quién hizo la diferencia. Por omisión, la
   * rama trae el main de ahora y toda diferencia es suya.
   */
  readonly candadosQueTrae?: readonly [Candado, ...Candado[]];
  /**
   * Los archivos que un ancestro común tenía y la rama cambió o quitó, aunque el
   * sello de ese ancestro no lo diga: su diferencia con main es de la rama.
   */
  readonly cambiadasEnLaRama?: ReadonlySet<string>;
  readonly correcciones: readonly Correccion[];
}

/** Cada falta en una línea. Vacío si las migraciones cumplen BD-15. */
export function revisarCandado(r: Revision): string[] {
  const faltas: string[] = [];
  const { sello, correcciones } = BASES[r.base ?? "talento-comunidad"];
  if (r.textoDelArchivo !== textoDelCandado(r.candado)) {
    faltas.push(
      `${sello}: no está escrito como lo escribe «pnpm candado»; córralo y suba el archivo`,
    );
  }

  for (const m of r.migraciones) {
    const separado = separarProveedor(m.sql, m.nombre);
    const propio = separado.propio;
    for (const f of separado.faltas) faltas.push(`${m.nombre}: ${f}`);
    // Un cuerpo entre comillas simples no se lee (02, BD-15): se niega en todo el archivo, también entre las marcas de proveedor.
    for (const cuerpo of cuerposEntreComillas(m.sql)) {
      faltas.push(
        `${m.nombre}: tiene un cuerpo de función o de DO entre comillas simples («${cuerpo.slice(0, 60)}»); escríbalo entre $$, que el candado sí lee`,
      );
    }
    for (const nombre of nombresConEscapes(m.sql)) {
      faltas.push(
        `${m.nombre}: tiene un nombre con escapes (U&"${nombre.slice(0, 60)}"), que no se puede leer; escríbalo tal cual`,
      );
    }
    // Lo que corre un EXECUTE se revisa como el resto (02, BD-15). Lo de
    // nucleo.preparar_tabla, aparte: allí sí se crean las políticas.
    const deArriba = leerSql(propio);
    const ejecutadosAfuera: string[] = [];
    const ejecutadosEnPreparar: string[] = [];
    // %s mete en el SQL lo que se le pase: solo vale en nucleo.preparar_tabla y
    // en lo ya unido a main (que ya se revisó y no cambia). En una migración
    // nueva se usa %I para un nombre y %L para un valor.
    const yaEnMain = r.candadoDeMain[m.nombre] !== undefined;
    deArriba.crudas.forEach((cruda, k) => {
      const deLaFuncion = CREA_PREPARAR_TABLA.test(deArriba.sentencias[k] ?? "");
      const e = ejecutados(cruda, yaEnMain || deLaFuncion, !yaEnMain);
      for (const sinEsquema of e.sinEsquema) {
        faltas.push(
          `${m.nombre}: un EXECUTE usa format sin su esquema («${sinEsquema}»); escríbalo pg_catalog.format('…', …). Sin el esquema, algo propio llamado format le gana al de PostgreSQL y el candado leería otro SQL`,
        );
      }
      for (const armado of e.armados) {
        faltas.push(
          `${m.nombre}: contiene un EXECUTE que arma su SQL en el momento («${armado}»); escríbalo como un texto '…' o format('…', …) simples, con %I para un nombre y %L para un valor, que el candado lee`,
        );
      }
      for (const cuerpo of e.entreComillas) {
        faltas.push(
          `${m.nombre}: un EXECUTE crea un cuerpo de función o de DO entre comillas simples («${cuerpo.slice(0, 60)}»); escríbalo entre $$, que el candado sí lee`,
        );
      }
      (deLaFuncion ? ejecutadosEnPreparar : ejecutadosAfuera).push(...e.textos);
    });
    const codigos = [...todoElCodigo(propio), ...ejecutadosAfuera.flatMap(todoElCodigo)];
    const codigosEnPreparar = ejecutadosEnPreparar.flatMap(todoElCodigo);
    for (const armado of [m.sql, ...ejecutadosAfuera, ...ejecutadosEnPreparar].flatMap(
      ajustesArmados,
    )) {
      faltas.push(
        `${m.nombre}: un set_config no dice qué ajuste cambia («${armado}»); escriba su nombre como un texto '…' simple`,
      );
    }
    const comentarios = leerSql(propio).comentariosDeLinea;
    if (!comentarios.some((c) => CONTRAER.test(c))) {
      // Un ajuste que se nombra en un texto (set_config('session_replication_role', …), también como argumento de un format) no se ve en el código.
      for (const ajuste of ajustesEnTextos(m.sql)) {
        faltas.push(
          `${m.nombre}: nombra «${ajuste}» en un texto, para cambiarlo con set_config o con un EXECUTE. Las migraciones solo agregan; para quitar algo, el archivo lleva «-- contraer: motivo»`,
        );
      }
      for (const [patron, nombre] of DESTRUCTIVAS) {
        const dondeMirar = patron === POLITICA ? codigos : [...codigos, ...codigosEnPreparar];
        if (dondeMirar.some((c) => patron.test(c))) {
          faltas.push(
            `${m.nombre}: contiene ${nombre}. Las migraciones solo agregan; para quitar algo, el archivo lleva «-- contraer: motivo»`,
          );
        }
      }
    }
    if (
      [...codigos, ...codigosEnPreparar].some((c) => REEMPLAZO.test(c)) &&
      !comentarios.some((c) => MARCA_DE_REEMPLAZO.test(c))
    ) {
      faltas.push(
        `${m.nombre}: contiene CREATE OR REPLACE sin una línea «-- reemplaza: qué y por qué»`,
      );
    }
    const sellada = r.candado[m.nombre];
    if (sellada === undefined) faltas.push(`${m.nombre}: no está sellada; corra «pnpm candado»`);
    else if (sellada !== huella(m.sql))
      faltas.push(`${m.nombre}: cambió después de sellarse; se corrige con una migración nueva`);
  }

  const presentes = new Set(r.migraciones.map((m) => m.nombre));
  for (const nombre of Object.keys(r.candado)) {
    if (!presentes.has(nombre))
      faltas.push(
        `${nombre}: está en el candado y el archivo ya no existe; una migración aceptada no se borra`,
      );
  }

  // Una migración está en la rama igual que en el main que trae, o falta en los
  // dos: si main dice otra cosa, es que avanzó, y git la une al traerlo.
  const comoLaTrajo = (nombre: string): boolean => {
    if (r.cambiadasEnLaRama?.has(nombre)) return false;
    const traidas = (r.candadosQueTrae ?? [r.candadoDeMain])
      .map((c) => c[nombre])
      .filter((h) => h !== undefined);
    const ahora = r.candado[nombre];
    return traidas.length === 0 ? ahora === undefined : traidas.every((h) => h === ahora);
  };

  // Lo unido en main no cambia, salvo una corrección anotada con su huella de antes y de después.
  for (const [nombre, deMain] of Object.entries(r.candadoDeMain)) {
    const ahora = r.candado[nombre];
    if (ahora === deMain || comoLaTrajo(nombre)) continue;
    const anotada =
      ahora !== undefined &&
      r.correcciones.some(
        (c) =>
          c.archivo === nombre &&
          c.antes === deMain &&
          c.despues === ahora &&
          /^[0-9a-f]{64}$/.test(c.despues),
      );
    if (!anotada) {
      faltas.push(
        `${nombre}: ya estaba sellada en main con otra huella. Una migración unida no se edita; la única excepción va en ${correcciones}`,
      );
    }
  }

  // Una migración nueva va después de todas las ya unidas, también de las que
  // entraron a main después de que salió la rama: el migrador se negaría.
  const ultimaDeMain = Object.keys(r.candadoDeMain).sort().at(-1);
  const faltaTraerla =
    ultimaDeMain !== undefined &&
    r.candado[ultimaDeMain] === undefined &&
    comoLaTrajo(ultimaDeMain);
  // Los 14 primeros signos son la fecha y la hora. Con la misma que la última, el
  // orden lo decidiría la descripción, y BD-15 pide una posterior.
  const fecha = (nombre: string) => nombre.slice(0, 14);
  for (const m of r.migraciones) {
    if (
      r.candadoDeMain[m.nombre] === undefined &&
      ultimaDeMain !== undefined &&
      fecha(m.nombre) <= fecha(ultimaDeMain)
    ) {
      const falta = `${m.nombre}: es nueva y su fecha es anterior o igual a la de ${ultimaDeMain}`;
      faltas.push(
        faltaTraerla
          ? `${falta}, que ya entró a main y esta rama todavía no la tiene. Traiga main (git fetch origin main, git merge origin/main) y deje los sellos como los tiene main. Después póngale a la suya una fecha posterior y corra «pnpm candado» y «pnpm foto»`
          : `${falta}; las migraciones nuevas van al final`,
      );
    }
  }
  return faltas;
}

export async function leerJson<T>(archivo: string, siNoExiste: T): Promise<T> {
  try {
    return JSON.parse(await readFile(archivo, "utf8")) as T;
  } catch (e) {
    if ((e as { code?: unknown }).code === "ENOENT") return siNoExiste;
    throw e;
  }
}

/** El sello de una base en este repositorio; vacío si aún no hay. */
export const leerCandado = (base: Base): Promise<Candado> =>
  leerJson<Candado>(archivoDe(BASES[base].sello), {});

/** Las correcciones del sello de una base; vacías si aún no hay. */
export const leerCorrecciones = (base: Base): Promise<Correccion[]> =>
  leerJson<Correccion[]>(archivoDe(BASES[base].correcciones), []);

/**
 * El sello de main contra el que se revisa una base (D2). Si main todavía no
 * tiene el sello de esa base (la primera solicitud del ERP), se usa el de la
 * base pública sin lo que vive en una carpeta que esta base no recibe: así lo
 * primero del ERP va después de todo lo despachado. `deMain` lee un sello de
 * main por su nombre; `carpetaDe`, la carpeta de cada migración de hoy.
 */
export function selloDeMain(
  base: Base,
  deMain: (sello: string) => Candado | undefined,
  carpetaDe: ReadonlyMap<string, string>,
): Candado {
  const propio = deMain(BASES[base].sello);
  if (propio !== undefined) return propio;
  const publico = deMain(BASES["talento-comunidad"].sello) ?? {};
  const recibe: readonly string[] = BASES[base].carpetas;
  return Object.fromEntries(
    Object.entries(publico).filter(([n]) => {
      const c = carpetaDe.get(n);
      return c === undefined || recibe.includes(c);
    }),
  );
}

/**
 * Lo que está en todos los sellos es exactamente lo de las dos bases (lo
 * despachado y lo común), con la misma huella en cada uno (D2). `deLasDos`
 * son los nombres de las migraciones de las carpetas que reciben todas las
 * bases.
 */
export function revisarSellos(
  sellos: Readonly<Record<Base, Candado>>,
  deLasDos: ReadonlySet<string>,
): string[] {
  const faltas: string[] = [];
  for (const nombre of [...deLasDos].sort()) {
    for (const base of NOMBRES_DE_BASES) {
      if (sellos[base][nombre] === undefined)
        faltas.push(
          `${nombre}: es de las dos bases y no está en ${BASES[base].sello}; corra «pnpm candado»`,
        );
    }
  }
  const [primera, ...otras] = NOMBRES_DE_BASES;
  if (primera === undefined) return faltas;
  for (const [nombre, h] of Object.entries(sellos[primera]).sort(porPuntoDeCodigo)) {
    if (!otras.every((b) => sellos[b][nombre] !== undefined)) continue;
    if (!deLasDos.has(nombre)) {
      faltas.push(
        `${nombre}: está en los dos sellos y no es de las dos bases; una migración de una sola base va en un solo sello`,
      );
    }
    for (const b of otras) {
      if (sellos[b][nombre] !== h)
        faltas.push(
          `${nombre}: tiene otra huella en ${BASES[b].sello} que en ${BASES[primera].sello}; un cambio común lleva la misma en los dos`,
        );
    }
  }
  return faltas;
}
