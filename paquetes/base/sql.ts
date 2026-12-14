// Un lector mínimo de SQL de PostgreSQL, para revisar migraciones sin
// engañarse con lo que hay dentro de un texto, un comentario o un cuerpo.
// Reconoce comentarios de línea y de bloque (anidados), textos '…' y E'…',
// identificadores "…" y cuerpos $etiqueta$…$etiqueta$. No interpreta nada más.

export interface Lectura {
  /** El código sin comentarios, con cada texto como '' y cada cuerpo como $$. Los identificadores van sin comillas. */
  readonly codigo: string;
  /** Las sentencias de primer nivel, ya limpias y sin el ; final. Las vacías no aparecen. */
  readonly sentencias: readonly string[];
  /** Cada sentencia de primer nivel tal cual, con sus textos y comentarios, en el mismo orden que sentencias. */
  readonly crudas: readonly string[];
  /** El contenido de cada cuerpo $…$, tal cual, para leerlo a su vez. */
  readonly cuerpos: readonly string[];
  /** Los comentarios de línea que empiezan una línea (salvo espacios), fuera de textos y cuerpos. */
  readonly comentariosDeLinea: readonly string[];
}

const EMPIEZA_ETIQUETA = /[A-Za-z_\u0080-￿]/;
const SIGUE_ETIQUETA = /[A-Za-z0-9_\u0080-￿]/;
const DE_IDENTIFICADOR = /[A-Za-z0-9_$\u0080-￿]/;
// Lo que va antes de un cuerpo escrito como texto: as '…' o do '…' (también do language x '…').
const ANTES_DE_UN_CUERPO = /\b(?:as|do(?:\s+language\s+\w+)?)\s*$/i;

/** El texto de un '…' o un E'…' como lo ve PostgreSQL: '' es una comilla, y en E'…' la barra escapa. */
function textoResuelto(texto: string, conEscapes: boolean): string {
  const sinDobladas = texto.replace(/''/g, "'");
  return conEscapes ? sinDobladas.replace(/\\(.)/g, "$1") : sinDobladas;
}

export function leerSql(sql: string): Lectura {
  let codigo = "";
  const cuerpos: string[] = [];
  const comentariosDeLinea: string[] = [];
  const crudasTodas: string[] = [];
  let inicio = 0;
  let i = 0;
  const n = sql.length;
  while (i < n) {
    const c = sql[i] ?? "";
    const d = sql[i + 1] ?? "";
    if (c === "-" && d === "-") {
      const fin = sql.indexOf("\n", i);
      const hasta = fin === -1 ? n : fin;
      const inicioDeLinea = sql.lastIndexOf("\n", i - 1) + 1;
      if (sql.slice(inicioDeLinea, i).trim() === "") comentariosDeLinea.push(sql.slice(i, hasta));
      codigo += " ";
      i = hasta;
    } else if (c === "/" && d === "*") {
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
      ((c === "E" || c === "e") && d === "'" && !DE_IDENTIFICADOR.test(sql[i - 1] ?? " "))
    ) {
      const conEscapes = c !== "'";
      i += conEscapes ? 2 : 1;
      const desde = i;
      while (i < n) {
        if (conEscapes && sql[i] === "\\") i += 2;
        else if (sql[i] === "'" && sql[i + 1] === "'") i += 2;
        else if (sql[i] === "'") break;
        else i += 1;
      }
      // Un texto justo después de «as» (el cuerpo de una función) o de «do»
      // (un bloque anónimo) es un cuerpo, como uno entre $…$: se lee resuelto.
      if (ANTES_DE_UN_CUERPO.test(codigo))
        cuerpos.push(textoResuelto(sql.slice(desde, i), conEscapes));
      i += 1;
      codigo += "''";
    } else if (c === '"') {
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
        const etiqueta = sql.slice(i, j + 1);
        const fin = sql.indexOf(etiqueta, j + 1);
        const hasta = fin === -1 ? n : fin;
        cuerpos.push(sql.slice(j + 1, hasta));
        codigo += "$$";
        i = fin === -1 ? n : fin + etiqueta.length;
      } else {
        codigo += c;
        i += 1;
      }
    } else {
      if (c === ";") {
        crudasTodas.push(sql.slice(inicio, i));
        inicio = i + 1;
      }
      codigo += c;
      i += 1;
    }
  }
  crudasTodas.push(sql.slice(inicio));
  const todas = codigo.split(";").map((s) => s.trim());
  const sentencias: string[] = [];
  const crudas: string[] = [];
  todas.forEach((s, k) => {
    if (s === "") return;
    sentencias.push(s);
    crudas.push(crudasTodas[k] ?? "");
  });
  return { codigo, sentencias, crudas, comentariosDeLinea, cuerpos };
}

/** El código de un archivo y el de todos sus cuerpos, a cualquier profundidad. */
export function todoElCodigo(sql: string): string[] {
  const lectura = leerSql(sql);
  return [lectura.codigo, ...lectura.cuerpos.flatMap(todoElCodigo)];
}
