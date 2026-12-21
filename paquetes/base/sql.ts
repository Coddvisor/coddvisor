// Un lector mínimo de SQL de PostgreSQL, para revisar migraciones sin
// engañarse con lo que hay dentro de un texto, un comentario o un cuerpo.
// Reconoce comentarios de línea y de bloque (anidados), textos '…', E'…' y
// U&'…', identificadores "…" y cuerpos $etiqueta$…$etiqueta$. De las palabras,
// solo sigue las que dicen si un texto es el cuerpo de una función o de un DO.

/** Un texto entre comillas simples. */
export interface Texto {
  /** Lo de adentro. En un texto simple, con '' ya hecho '; en uno E'…' o U&'…', sin resolver sus escapes. */
  readonly valor: string;
  /** Es un '…' sin escapes: su valor es exactamente el texto. */
  readonly simple: boolean;
}

export interface Lectura {
  /**
   * El código sin comentarios, con cada texto como '' y cada cuerpo como $$. Los identificadores van
   * sin comillas, separados de lo que tengan pegado y con _ en lugar de lo que no sea letra o número.
   * Cada letra que no es del inglés (á, ñ) va también como _: así \w la reconoce en un nombre.
   */
  readonly codigo: string;
  /** Las sentencias de primer nivel, ya limpias y sin el ; final. Las vacías no aparecen. */
  readonly sentencias: readonly string[];
  /** Cada sentencia de primer nivel tal cual, con sus textos y comentarios, en el mismo orden que sentencias. */
  readonly crudas: readonly string[];
  /** El contenido de cada cuerpo $…$, tal cual, para leerlo a su vez. */
  readonly cuerpos: readonly string[];
  /**
   * Cada cuerpo de función o de DO escrito como texto ('…', E'…' o U&'…'),
   * tal cual y con sus comillas. No se lee: tiene demasiadas formas.
   */
  readonly cuerposEntreComillas: readonly string[];
  /**
   * Los textos '…', E'…' y U&'…' de cada sentencia de primer nivel, en el orden en que aparecen
   * (cada uno es un '' en su sentencia), alineados con sentencias y con crudas.
   */
  readonly textos: readonly (readonly Texto[])[];
  /** Los comentarios de línea que empiezan una línea (salvo espacios), fuera de textos y cuerpos. */
  readonly comentariosDeLinea: readonly string[];
  /** Cada nombre U&"…", sin resolver sus escapes: no se puede saber qué nombra. */
  readonly nombresConEscapes: readonly string[];
}

const EMPIEZA_ETIQUETA = /[A-Za-z_\u0080-￿]/;
const SIGUE_ETIQUETA = /[A-Za-z0-9_\u0080-￿]/;
const DE_IDENTIFICADOR = /[A-Za-z0-9_$\u0080-￿]/;

/** Lo último que se leyó antes de un texto. */
type Anterior = "palabra" | "texto" | "cuerpo" | "otra";

// Los nombres en los que el candado confía. Uno entre comillas que solo se les parece ("PG_CATALOG",
// "pg catalog") es otro objeto, y no se puede leer como si fuera ellos.
const DE_CONFIANZA = /^(pg_catalog|pg_temp|pgmq|nucleo|preparar_tabla)$/i;
const comoSeLee = (nombre: string) => {
  const limpio = nombre.replace(/[^A-Za-z0-9_]/g, "_");
  return DE_CONFIANZA.test(limpio) && nombre !== limpio.toLowerCase() ? `otro_${limpio}` : limpio;
};

// Entre dos partes de un texto E'…' que sigue: blancos y comentarios de línea, con un salto de línea.
const SIGUE_EL_TEXTO = /^(?:[ \t\f\v]|--[^\n\r]*)*[\n\r](?:\s|--[^\n\r]*[\n\r])*'/;

export function leerSql(sql: string): Lectura {
  let codigo = "";
  const cuerpos: string[] = [];
  const comentariosDeLinea: string[] = [];
  const nombresConEscapes: string[] = [];
  const crudasTodas: string[] = [];
  const cuerposEntreComillas: string[] = [];
  const cortes: number[] = [];
  const textosPorSentencia: Texto[][] = [];
  let textosDeAhora: Texto[] = [];
  let inicio = 0;
  // Qué vino antes, para saber si un texto es un cuerpo: después de «as», de
  // otro cuerpo-texto (PostgreSQL une dos textos separados por un salto de
  // línea) o, en un DO, todo texto que no sea el nombre del lenguaje.
  let palabra = "";
  let anterior: Anterior = "otra";
  let palabraAnterior = "";
  let empiezaSentencia = true;
  let enDo = false;
  let esperaLenguaje = false;
  const cerrarPalabra = () => {
    if (palabra === "") return;
    const p = palabra.toLowerCase();
    palabra = "";
    if (empiezaSentencia && p === "do") enDo = true;
    else if (enDo && p === "language") esperaLenguaje = true;
    else esperaLenguaje = false;
    empiezaSentencia = false;
    anterior = "palabra";
    palabraAnterior = p;
  };
  const otraCosa = () => {
    cerrarPalabra();
    esperaLenguaje = false;
    empiezaSentencia = false;
    anterior = "otra";
  };
  let i = 0;
  const n = sql.length;
  while (i < n) {
    const c = sql[i] ?? "";
    const d = sql[i + 1] ?? "";
    if (c === "-" && d === "-") {
      cerrarPalabra();
      // PostgreSQL corta el comentario en el salto de línea o en el retorno de carro.
      const fin = sql.slice(i).search(/[\n\r]/);
      const hasta = fin === -1 ? n : i + fin;
      const inicioDeLinea = sql.lastIndexOf("\n", i - 1) + 1;
      if (sql.slice(inicioDeLinea, i).trim() === "") comentariosDeLinea.push(sql.slice(i, hasta));
      codigo += " ";
      i = hasta;
    } else if (c === "/" && d === "*") {
      cerrarPalabra();
      let nivel = 1;
      i += 2;
      while (i < n && nivel > 0) {
        if (sql[i] === "/" && sql[i + 1] === "*") {
          nivel += 1;
          i += 2;
        } else if (sql[i] === "*" && sql[i + 1] === "/") {
          nivel -= 1;
          i += 2;
        } else i += 1;
      }
      codigo += " ";
    } else if (
      c === "'" ||
      ((c === "E" || c === "e") && d === "'" && palabra === "") ||
      ((c === "U" || c === "u") && d === "&" && sql[i + 2] === "'" && palabra === "")
    ) {
      cerrarPalabra();
      const desde = i;
      const conEscapes = c === "E" || c === "e";
      const abre = sql.indexOf("'", i) + 1;
      i = abre;
      while (i < n) {
        if (conEscapes && sql[i] === "\\") i += 2;
        else if (sql[i] === "'" && sql[i + 1] === "'") i += 2;
        else if (sql[i] === "'") {
          // Un E'…' que sigue en la línea de abajo es el mismo texto, con los mismos escapes.
          const sigue = c === "'" ? null : SIGUE_EL_TEXTO.exec(sql.slice(i + 1));
          if (!sigue) break;
          i += 1 + sigue[0].length;
        } else i += 1;
      }
      const adentro = sql.slice(abre, Math.min(i, n));
      textosDeAhora.push(
        c === "'"
          ? { valor: adentro.replace(/''/g, "'"), simple: true }
          : { valor: adentro, simple: false },
      );
      i += 1;
      // TypeScript no ve que cerrarPalabra y otraCosa cambian «anterior».
      const antes = anterior as Anterior;
      const esCuerpo: boolean =
        (antes === "palabra" && palabraAnterior === "as") ||
        antes === "cuerpo" ||
        (enDo && !esperaLenguaje);
      if (esCuerpo) cuerposEntreComillas.push(sql.slice(desde, i));
      esperaLenguaje = false;
      empiezaSentencia = false;
      anterior = esCuerpo ? "cuerpo" : "texto";
      codigo += "''";
    } else if (c === '"') {
      const conEscapes = /(^|[^A-Za-z0-9_$])u&$/i.test(sql.slice(Math.max(0, i - 3), i));
      otraCosa();
      let nombre = "";
      i += 1;
      while (i < n) {
        if (sql[i] === '"' && sql[i + 1] === '"') {
          nombre += '"';
          i += 2;
        } else if (sql[i] === '"') break;
        else {
          nombre += sql[i];
          i += 1;
        }
      }
      i += 1;
      if (conEscapes) nombresConEscapes.push(nombre);
      // Pegado a una palabra (execute"v", from"t") sigue siendo otra cosa: va con un espacio a cada
      // lado. Y dentro de un nombre, un ; un ( o un ' no cortan ni abren nada.
      codigo += ` ${comoSeLee(nombre)} `;
    } else if (c === "$" && !DE_IDENTIFICADOR.test(sql[i - 1] ?? " ")) {
      let j = i + 1;
      if (EMPIEZA_ETIQUETA.test(sql[j] ?? "")) {
        j += 1;
        while (j < n && SIGUE_ETIQUETA.test(sql[j] ?? "")) j += 1;
      }
      if (sql[j] === "$") {
        otraCosa();
        const etiqueta = sql.slice(i, j + 1);
        const fin = sql.indexOf(etiqueta, j + 1);
        const hasta = fin === -1 ? n : fin;
        cuerpos.push(sql.slice(j + 1, hasta));
        codigo += "$$";
        i = fin === -1 ? n : fin + etiqueta.length;
      } else {
        palabra += c;
        codigo += c;
        i += 1;
      }
    } else {
      if (DE_IDENTIFICADOR.test(c)) palabra += c;
      else if (/\s/.test(c)) cerrarPalabra();
      else otraCosa();
      if (c === ";") {
        crudasTodas.push(sql.slice(inicio, i));
        inicio = i + 1;
        empiezaSentencia = true;
        enDo = false;
        cortes.push(codigo.length);
        textosPorSentencia.push(textosDeAhora);
        textosDeAhora = [];
      }
      codigo += c < "\u0080" ? c : "_";
      i += 1;
    }
  }
  cerrarPalabra();
  crudasTodas.push(sql.slice(inicio));
  textosPorSentencia.push(textosDeAhora);
  // Se corta donde se cortó la lectura, no donde haya un ; en el código: un nombre entre comillas dobles puede llevarlo.
  const todas: string[] = [];
  let desdeCorte = 0;
  for (const corte of cortes) {
    todas.push(codigo.slice(desdeCorte, corte).trim());
    desdeCorte = corte + 1;
  }
  todas.push(codigo.slice(desdeCorte).trim());
  const sentencias: string[] = [];
  const crudas: string[] = [];
  const textos: (readonly Texto[])[] = [];
  todas.forEach((s, k) => {
    if (s === "") return;
    sentencias.push(s);
    crudas.push(crudasTodas[k] ?? "");
    textos.push(textosPorSentencia[k] ?? []);
  });
  return {
    codigo,
    sentencias,
    crudas,
    textos,
    comentariosDeLinea,
    cuerpos,
    cuerposEntreComillas,
    nombresConEscapes,
  };
}

/** Los cuerpos entre comillas de un archivo, también los que hay dentro de sus cuerpos $…$. */
export function cuerposEntreComillas(sql: string): string[] {
  const lectura = leerSql(sql);
  return [...lectura.cuerposEntreComillas, ...lectura.cuerpos.flatMap(cuerposEntreComillas)];
}

/** El código de un archivo y el de todos sus cuerpos, a cualquier profundidad. */
export function todoElCodigo(sql: string): string[] {
  const lectura = leerSql(sql);
  return [lectura.codigo, ...lectura.cuerpos.flatMap(todoElCodigo)];
}
