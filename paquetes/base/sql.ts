// Un lector mínimo de SQL de PostgreSQL, para revisar migraciones sin
// engañarse con lo que hay dentro de un texto, un comentario o un cuerpo.
// Reconoce comentarios de línea y de bloque (anidados), textos '…', E'…' y
// U&'…', identificadores "…" y cuerpos $etiqueta$…$etiqueta$. De las palabras,
// solo sigue las que dicen si un texto es el cuerpo de una función o de un DO.

export interface Lectura {
  /** El código sin comentarios, con cada texto como '' y cada cuerpo como $$. Los identificadores van sin comillas. */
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
  /** Los comentarios de línea que empiezan una línea (salvo espacios), fuera de textos y cuerpos. */
  readonly comentariosDeLinea: readonly string[];
}

const EMPIEZA_ETIQUETA = /[A-Za-z_\u0080-￿]/;
const SIGUE_ETIQUETA = /[A-Za-z0-9_\u0080-￿]/;
const DE_IDENTIFICADOR = /[A-Za-z0-9_$\u0080-￿]/;

/** Lo último que se leyó antes de un texto. */
type Anterior = "palabra" | "texto" | "cuerpo" | "otra";

export function leerSql(sql: string): Lectura {
  let codigo = "";
  const cuerpos: string[] = [];
  const comentariosDeLinea: string[] = [];
  const crudasTodas: string[] = [];
  const cuerposEntreComillas: string[] = [];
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
      const fin = sql.indexOf("\n", i);
      const hasta = fin === -1 ? n : fin;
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
      const desde = i;
      const conEscapes = c === "E" || c === "e";
      i = sql.indexOf("'", i) + 1;
      while (i < n) {
        if (conEscapes && sql[i] === "\\") i += 2;
        else if (sql[i] === "'" && sql[i + 1] === "'") i += 2;
        else if (sql[i] === "'") break;
        else i += 1;
      }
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
      codigo += nombre;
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
      }
      codigo += c;
      i += 1;
    }
  }
  cerrarPalabra();
  crudasTodas.push(sql.slice(inicio));
  const todas = codigo.split(";").map((s) => s.trim());
  const sentencias: string[] = [];
  const crudas: string[] = [];
  todas.forEach((s, k) => {
    if (s === "") return;
    sentencias.push(s);
    crudas.push(crudasTodas[k] ?? "");
  });
  return { codigo, sentencias, crudas, comentariosDeLinea, cuerpos, cuerposEntreComillas };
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
