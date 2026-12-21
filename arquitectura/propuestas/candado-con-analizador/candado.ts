// PROTOTIPO, no es el candado. El mismo contrato que paquetes/base/candado.ts (revisarCandado), pero
// leyendo cada migración con el analizador de PostgreSQL 17 (libpg-query) en vez de con un lector
// propio. Sirve para medir: ver ../candado-con-analizador.md.
import { loadModule, parsePlPgSQLSync, parseSync, scanSync } from "@libpg-query/parser";
import {
  huella,
  MIGRACIONES_DE_PROVEEDOR,
  type Revision,
  textoDelCandado,
} from "../../../paquetes/base/candado.ts";
import { leerSql } from "../../../paquetes/base/sql.ts";

export * from "../../../paquetes/base/candado.ts";

await loadModule();

type Nodo = Record<string, unknown>;
const esNodo = (x: unknown): x is Nodo => typeof x === "object" && x !== null;
const texto = (x: unknown): string => (x as { String?: { sval?: string } })?.String?.sval ?? "";
const nombres = (x: unknown): string[] => (Array.isArray(x) ? x.map(texto) : []);

/** Recorre todo el árbol: nada se esconde dentro de un WITH, un CASE o un BEGIN ATOMIC. */
function recorrer(x: unknown, visita: (tipo: string, nodo: Nodo) => void): void {
  if (Array.isArray(x)) {
    for (const y of x) recorrer(y, visita);
  } else if (esNodo(x)) {
    for (const [clave, valor] of Object.entries(x)) {
      if (esNodo(valor)) visita(clave, valor);
      recorrer(valor, visita);
    }
  }
}

interface Ajustes {
  /** %s solo vale en nucleo.preparar_tabla y en lo ya unido. */
  readonly aceptaS: boolean;
  readonly yaEnMain: boolean;
  /** El bloque de pgmq: su EXECUTE armado lo fija la huella. */
  readonly perdonaArmado: boolean;
  /** El esquema del bloque de proveedor: un EXECUTE puede armar su SQL con una función suya. */
  readonly esquema?: string;
}

interface Hallazgo {
  readonly clase: string;
  readonly mensaje: string;
  /** Viene de dentro de nucleo.preparar_tabla. */
  readonly enPreparar: boolean;
  /** La sentencia de arriba que lo trae, para decidir si en un bloque de proveedor es ajena. */
  readonly raiz: Nodo;
}

const DESTRUYE = "destruye";
const REEMPLAZA = "reemplaza";
const SIEMPRE = "siempre";

const AJUSTES_PELIGROSOS = new Set(["session_replication_role", "standard_conforming_strings"]);
const DE_POSTGRES = new Set(["", "pg_catalog"]);

const CMDS: Readonly<Record<string, string>> = {
  AT_AlterColumnType: "un cambio de tipo de una columna",
  AT_DisableTrig: "DISABLE de un disparador",
  AT_DisableTrigAll: "DISABLE de un disparador",
  AT_DisableTrigUser: "DISABLE de un disparador",
  AT_DisableRule: "DISABLE de una regla",
  AT_DisableRowSecurity: "DISABLE de la seguridad por fila",
  AT_EnableTrig: "ENABLE sin ALWAYS",
  AT_EnableTrigAll: "ENABLE sin ALWAYS",
  AT_EnableTrigUser: "ENABLE sin ALWAYS",
  AT_EnableReplicaTrig: "ENABLE sin ALWAYS",
  AT_EnableRule: "ENABLE sin ALWAYS",
  AT_EnableReplicaRule: "ENABLE sin ALWAYS",
  AT_NoForceRowSecurity: "NO FORCE ROW LEVEL SECURITY",
};

/** El nombre del ajuste de un A_Const de texto. */
const constante = (x: unknown): string | undefined =>
  (x as { A_Const?: { sval?: { sval?: string } } })?.A_Const?.sval?.sval;

/** Lo que una sentencia hace y el candado cuida. Los cuerpos y los EXECUTE se abren y se miran igual. */
function mirar(
  arbol: unknown,
  sql: Buffer,
  ajustes: Ajustes,
  enPreparar: boolean,
  raiz: Nodo,
  salida: Hallazgo[],
): void {
  const dar = (clase: string, mensaje: string) =>
    salida.push({ clase, mensaje, enPreparar, raiz });
  const destruye = (que: string) =>
    dar(
      DESTRUYE,
      `contiene ${que}. Las migraciones solo agregan; para quitar algo, el archivo lleva «-- contraer: motivo»`,
    );
  recorrer(arbol, (tipo, n) => {
    const relacion = n["relation"] as { schemaname?: string; relname?: string } | undefined;
    if (/^Drop\w*Stmt$|^DropdbStmt$/.test(tipo) || tipo === "DropStmt") destruye("DROP");
    else if (tipo === "RenameStmt") destruye("ALTER ... RENAME");
    else if (tipo === "TruncateStmt") destruye("TRUNCATE");
    else if (tipo === "DeleteStmt" && relacion?.schemaname !== "pg_temp") destruye("DELETE");
    else if (tipo === "MergeWhenClause" && n["commandType"] === "CMD_DELETE")
      destruye("MERGE ... WHEN MATCHED THEN DELETE");
    else if (tipo === "UpdateStmt") {
      const esquema = relacion?.schemaname ?? "";
      if (relacion?.relname === "pg_settings" && DE_POSTGRES.has(esquema))
        destruye("un UPDATE de pg_settings, que cambia un ajuste");
      if (relacion?.relname === "tabla_registrada" && ["", "nucleo"].includes(esquema))
        destruye("UPDATE de nucleo.tabla_registrada");
    } else if (tipo === "AlterTableCmd") {
      const sub = String(n["subtype"]);
      if (sub.startsWith("AT_Drop")) destruye("DROP");
      else if (CMDS[sub]) destruye(CMDS[sub] as string);
    } else if (tipo === "CreatePolicyStmt" || tipo === "AlterPolicyStmt") {
      if (!enPreparar) destruye("una política fuera de nucleo.preparar_tabla");
    } else if (tipo === "VariableSetStmt" && AJUSTES_PELIGROSOS.has(String(n["name"]).toLowerCase()))
      destruye(`un cambio de ${String(n["name"])}`);
    else if (tipo === "A_Const") {
      const v = constante({ A_Const: n })?.trim().toLowerCase();
      if (v !== undefined && AJUSTES_PELIGROSOS.has(v))
        destruye(`«${v}» nombrado en un texto, para cambiarlo con set_config o con un EXECUTE`);
    } else if (tipo === "FuncCall") {
      const [esquema, nombre] = dosPartes(nombres(n["funcname"]));
      if (esquema === "pgmq" && (nombre === "drop_queue" || nombre === "purge_queue"))
        destruye("una llamada que quita o vacía una cola de pgmq");
      if (nombre === "set_config" && DE_POSTGRES.has(esquema)) {
        const primero = (n["args"] as unknown[] | undefined)?.[0];
        if (constante(primero) === undefined)
          dar(SIEMPRE, "un set_config no dice qué ajuste cambia; escriba su nombre como un texto");
      }
    }
    if (
      (/^(CreateFunctionStmt|ViewStmt|CreateTrigStmt|DefineStmt|CreateTransformStmt)$/.test(tipo) &&
        n["replace"] === true) ||
      (tipo === "RuleStmt" && n["replace"] === true)
    )
      dar(REEMPLAZA, "contiene CREATE OR REPLACE sin una línea «-- reemplaza: qué y por qué»");

    if (tipo === "DoStmt") abrirDo(n, sql, ajustes, enPreparar, raiz, salida);
    if (tipo === "CreateFunctionStmt") abrirFuncion(n, sql, ajustes, enPreparar, raiz, salida);
  });
}

const dosPartes = (p: string[]): [string, string] =>
  p.length > 1 ? [p[p.length - 2] ?? "", p[p.length - 1] ?? ""] : ["", p[0] ?? ""];

const opciones = (x: unknown): Nodo[] =>
  (Array.isArray(x) ? x : []).map((o) => (o as { DefElem: Nodo }).DefElem);
const opcion = (x: unknown, nombre: string): unknown =>
  opciones(x).find((o) => o["defname"] === nombre)?.["arg"];

/** El texto de un DO o de una función, tal como lo escribió la migración, para parsePlPgSQL. */
function abrirDo(
  n: Nodo,
  sql: Buffer,
  ajustes: Ajustes,
  enPreparar: boolean,
  raiz: Nodo,
  salida: Hallazgo[],
) {
  const lenguaje = texto(opcion(n["args"], "language")) || "plpgsql";
  const cuerpo = texto(opcion(n["args"], "as"));
  // Se reescribe como DO con un dólar que el cuerpo no tenga: es lo que parsePlPgSQL sabe leer.
  let marca = "$z$";
  while (cuerpo.includes(marca)) marca = `${marca.slice(0, -1)}z$`;
  abrirCuerpo(
    lenguaje,
    cuerpo,
    `do ${marca}${cuerpo}${marca}`,
    ajustes,
    enPreparar,
    raiz,
    salida,
  );
}

function abrirFuncion(
  n: Nodo,
  sql: Buffer,
  ajustes: Ajustes,
  enPreparar: boolean,
  raiz: Nodo,
  salida: Hallazgo[],
) {
  const lenguaje = texto(opcion(n["options"], "language"));
  const como = opcion(n["options"], "as") as { List?: { items?: unknown[] } } | undefined;
  if (!como) return; // BEGIN ATOMIC o RETURN: ya está en el árbol.
  const cuerpo = texto(como.List?.items?.[0]);
  const [esquema, nombre] = dosPartes(nombres(n["funcname"]));
  const tipos = ((n["parameters"] as unknown[] | undefined) ?? []).map((p) => {
    const t = (p as { FunctionParameter: { argType: { names: unknown[] } } }).FunctionParameter;
    return nombres(t.argType.names).at(-1);
  });
  const esPreparar =
    esquema === "nucleo" && nombre === "preparar_tabla" && tipos.join() === "regclass,text";
  // parsePlPgSQL pide la sentencia entera: se rehace con la firma y el cuerpo.
  const ubicacion = sql.indexOf(cuerpo);
  const antes = ubicacion < 0 ? "" : sql.subarray(0, ubicacion).toString();
  const desde = antes.toLowerCase().lastIndexOf("create");
  let marca = "$z$";
  while (cuerpo.includes(marca)) marca = `${marca.slice(0, -1)}z$`;
  const cabecera = desde < 0 ? "" : antes.slice(desde).replace(/(\$\w*\$|')\s*$/, "");
  abrirCuerpo(
    lenguaje,
    cuerpo,
    cabecera ? `${cabecera}${marca}${cuerpo}${marca}` : "",
    ajustes,
    enPreparar || esPreparar,
    raiz,
    salida,
  );
}

function abrirCuerpo(
  lenguaje: string,
  cuerpo: string,
  sentencia: string,
  ajustes: Ajustes,
  enPreparar: boolean,
  raiz: Nodo,
  salida: Hallazgo[],
) {
  const dar = (mensaje: string) => salida.push({ clase: SIEMPRE, mensaje, enPreparar, raiz });
  if (lenguaje === "c" || lenguaje === "internal") return;
  if (lenguaje === "sql") return analizar(cuerpo, ajustes, enPreparar, salida);
  if (lenguaje !== "plpgsql") return dar(`tiene un cuerpo en «${lenguaje}», que no se puede leer`);
  let plpgsql: unknown;
  try {
    plpgsql = parsePlPgSQLSync(sentencia);
  } catch (e) {
    // libpg-query 17 no convierte «variable_compuesta.campo := valor» (ver la propuesta).
    if (!ajustes.yaEnMain)
      dar(`tiene un cuerpo PL/pgSQL que el analizador no puede leer: ${(e as Error).message}`);
    return;
  }
  recorrer(plpgsql, (tipo, n) => {
    if (tipo === "PLpgSQL_expr") {
      const q = String(n["query"]);
      const modo = Number(n["parseMode"] ?? 0);
      if (modo === 0) analizar(q, ajustes, enPreparar, salida);
      else analizarExpresion(q, modo, ajustes, enPreparar, salida, raiz);
      return;
    }
    const dinamico =
      tipo === "PLpgSQL_stmt_dynexecute" || tipo === "PLpgSQL_stmt_dynfors"
        ? n["query"]
        : n["dynquery"];
    if (dinamico)
      ejecutar(
        String((dinamico as { PLpgSQL_expr: { query: string } }).PLpgSQL_expr.query),
        ajustes,
        enPreparar,
        salida,
        raiz,
      );
  });
}

/** Una expresión de PL/pgSQL (una condición, lo de la derecha de :=): solo importan sus llamadas. */
function analizarExpresion(
  q: string,
  modo: number,
  ajustes: Ajustes,
  enPreparar: boolean,
  salida: Hallazgo[],
  raiz: Nodo,
) {
  const derecha = modo >= 3 ? q.slice(q.search(/:?=/)).replace(/^:?=/, "") : q;
  let arbol: unknown;
  try {
    arbol = parseSync(`select ${derecha}`);
  } catch {
    return; // Una expresión que no se lee como SELECT no puede traer una sentencia.
  }
  mirar(arbol, Buffer.from(`select ${derecha}`), ajustes, enPreparar, raiz, salida);
}

const DIRECTIVA = /%(?:\d+\$)?-?(\d+|\*(?:\d+\$)?)?([A-Za-z%])/g;

/**
 * La plantilla de un format como SQL. Cada %I y %L se cambia por una marca, y el analizador dice si la
 * marca quedó entera como un nombre o como un texto: dentro de un comentario, de otro texto o pegada a
 * una palabra, no.
 */
function plantillaComoSql(plantilla: string, aceptaS: boolean): string | undefined {
  const marcas: [string, string][] = [];
  let legible = true;
  const sql = plantilla.replace(DIRECTIVA, (_t, ancho: string | undefined, c: string) => {
    if (ancho?.startsWith("*")) legible = false;
    if (c === "%") return "%";
    const marca = `zz${marcas.length}zz`;
    if (c === "I") {
      marcas.push(["IDENT", marca]);
      return marca;
    }
    if (c === "L") {
      marcas.push(["SCONST", `'${marca}'`]);
      return `'${marca}'`;
    }
    if (c === "s" && aceptaS) return "x";
    legible = false;
    return "x";
  });
  if (!legible) return undefined;
  try {
    const fichas = scanSync(sql).tokens;
    const enteras = marcas.every(([clase, t]) =>
      fichas.some((f) => f.tokenName === clase && f.text === t),
    );
    parseSync(sql);
    return enteras ? sql : undefined;
  } catch {
    return undefined;
  }
}

/** El SQL de un EXECUTE: un texto fijo, o format con su plantilla fija. Lo demás está armado. */
function ejecutar(
  expresion: string,
  ajustes: Ajustes,
  enPreparar: boolean,
  salida: Hallazgo[],
  raiz: Nodo,
) {
  const dar = (mensaje: string) => salida.push({ clase: SIEMPRE, mensaje, enPreparar, raiz });
  const armado = () => {
    if (!ajustes.perdonaArmado)
      dar(
        `contiene un EXECUTE que arma su SQL en el momento («${expresion.slice(0, 80)}»); escríbalo como un texto o como pg_catalog.format con %I y %L`,
      );
  };
  let val: unknown;
  try {
    const arbol = parseSync(`select ${expresion}`) as unknown as Nodo;
    val = (arbol as { stmts: { stmt: { SelectStmt: { targetList: Nodo[] } } }[] }).stmts[0]?.stmt
      .SelectStmt.targetList[0];
    val = (val as { ResTarget: { val: unknown } }).ResTarget.val;
    // Lo que va como argumento también se mira (set_config, pgmq).
    mirar(arbol, Buffer.from(""), ajustes, enPreparar, raiz, salida);
  } catch {
    return armado();
  }
  let sql = constante(val);
  if (sql === undefined) {
    const suya = (val as { FuncCall?: { funcname: unknown[] } }).FuncCall;
    if (suya && ajustes.esquema && dosPartes(nombres(suya.funcname))[0] === ajustes.esquema) return;
    const llamada = (val as { FuncCall?: { funcname: unknown[]; args?: unknown[] } }).FuncCall;
    if (!llamada) return armado();
    const [esquema, nombre] = dosPartes(nombres(llamada.funcname));
    const plantilla = constante(llamada.args?.[0]);
    if (nombre !== "format" || !DE_POSTGRES.has(esquema) || plantilla === undefined) return armado();
    if (esquema === "" && !ajustes.yaEnMain)
      dar("un EXECUTE usa format sin su esquema; escríbalo pg_catalog.format('…', …)");
    const aceptaS = ajustes.aceptaS || enPreparar;
    sql = plantillaComoSql(plantilla, aceptaS);
    // Con %s puede meterse un trozo de sentencia, y eso no se puede leer. Donde ya se confía (lo unido y
    // preparar_tabla) pasa sin analizar: es una pérdida frente al candado de hoy (ver la propuesta).
    if (sql === undefined && aceptaS && /%(\d+\$)?-?\d*s/.test(plantilla)) return;
    if (sql === undefined) return armado();
  }
  analizar(sql, ajustes, enPreparar, salida);
}

/**
 * Lee un SQL entero, sentencia por sentencia, a cualquier profundidad. Cada sentencia se juzga por sí
 * misma (también para decidir si en un bloque de proveedor es ajena).
 */
function analizar(sql: string, ajustes: Ajustes, enPreparar: boolean, salida: Hallazgo[]) {
  let stmts: { stmt: Nodo }[];
  try {
    stmts = (parseSync(sql) as unknown as { stmts?: { stmt: Nodo }[] }).stmts ?? [];
  } catch (e) {
    // Un archivo o un bloque vacío no trae sentencias, y el analizador lo toma por error.
    if ((e as Error).message === "Query cannot be empty") return;
    salida.push({
      clase: SIEMPRE,
      mensaje: `tiene SQL que PostgreSQL no puede leer: ${(e as Error).message.slice(0, 80)}`,
      enPreparar,
      raiz: {},
    });
    return;
  }
  const bytes = Buffer.from(sql);
  for (const { stmt } of stmts) mirar(stmt, bytes, ajustes, enPreparar, stmt, salida);
}

// ─── Los bloques de proveedor ────────────────────────────────────────────────

/** Si la sentencia toca algo que no es del esquema del proveedor, o cambia permisos, roles o caminos. */
function esAjena(sentencia: Nodo, esquema: string): boolean {
  let ajena = false;
  // En pgmq, un esquema que pone un %I lo fija la huella del bloque, como su EXECUTE armado.
  const propio = (x: string) =>
    x === esquema || x === "pg_catalog" || (esquema === "pgmq" && /^zz\d+zz$/.test(x));
  recorrer({ s: sentencia }, (tipo, n) => {
    if (/^(GrantStmt|GrantRoleStmt|AlterDefaultPrivilegesStmt|AlterOwnerStmt)$/.test(tipo))
      ajena = true;
    else if (/^(CreateRoleStmt|AlterRoleStmt|DropRoleStmt|AlterRoleSetStmt)$/.test(tipo))
      ajena = true;
    else if (
      tipo === "VariableSetStmt" &&
      /^(search_path|session_replication_role|role)$/.test(String(n["name"]))
    )
      ajena = true;
    else if (tipo === "DefElem" && n["defname"] === "security") ajena = true;
    // Un objeto sin esquema lo resuelve el camino de búsqueda, y puede ser de otro.
    for (const clave of ["relation", "relations"]) {
      const rs = [n[clave]].flat().filter(esNodo);
      for (const r of rs) {
        const rv = (r["RangeVar"] ?? r) as { schemaname?: string; relname?: string };
        if (rv.relname && !propio(rv.schemaname ?? "")) ajena = true;
      }
    }
    if (tipo === "RangeVar" && n["schemaname"] && !propio(String(n["schemaname"]))) ajena = true;
    if (tipo === "FuncCall" || tipo === "CreateFunctionStmt") {
      const p = nombres(n["funcname"]);
      if (p.length > 1 && !propio(p[0] ?? "")) ajena = true;
      if (tipo === "CreateFunctionStmt" && p.length < 2) ajena = true;
    }
    if (tipo === "DropStmt")
      for (const o of (n["objects"] as unknown[]) ?? []) {
        const partes = nombres(
          (o as { List?: { items: unknown[] } }).List?.items ??
            (o as { ObjectWithArgs?: { objname: unknown[] } }).ObjectWithArgs?.objname,
        );
        if (!/TRIGGER|POLICY|RULE/.test(String(n["removeType"])) && !propio(partes[0] ?? ""))
          ajena = true;
      }
    if (tipo === "CreateSchemaStmt" && !propio(String(n["schemaname"]))) ajena = true;
  });
  return ajena;
}

/** Las faltas del archivo: separa los bloques de proveedor y analiza cada parte. */
function faltasDe(nombre: string, sql: string, yaEnMain: boolean): string[] {
  let propio = sql;
  const bloques: [string, string][] = [];
  const faltas: string[] = [];
  for (const [esquema, suyas] of Object.entries(MIGRACIONES_DE_PROVEEDOR)) {
    if (!suyas.includes(nombre)) continue;
    const desde = `-- proveedor: ${esquema}, desde aquí\n`;
    const hasta = `-- proveedor: ${esquema}, hasta aquí\n`;
    const i = propio.search(new RegExp(`^${desde}`, "m"));
    if (i === -1) continue;
    const j = propio.slice(i + desde.length).search(new RegExp(`^${hasta}`, "m"));
    if (j === -1) continue;
    bloques.push([esquema, propio.slice(i + desde.length, i + desde.length + j)]);
    propio = propio.slice(0, i) + propio.slice(i + desde.length + j + hasta.length);
    if (propio.slice(i).search(new RegExp(`^${desde}`, "m")) !== -1)
      faltas.push(`lleva más de un bloque de proveedor de ${esquema}`);
  }

  // Las marcas se siguen leyendo con el lector de hoy: el partidor en fichas de libpg-query (scanSync)
  // se rompe con un texto largo, como el cuerpo de una función (ver la propuesta).
  const comentarios = leerSql(propio).comentariosDeLinea;
  const contrae = comentarios.some((c) => /^\s*--\s*contraer:\s*\S+/.test(c));
  const reemplaza = comentarios.some((c) => /^\s*--\s*reemplaza:\s*\S+/.test(c));
  const cuenta = (h: Hallazgo) =>
    h.clase === SIEMPRE ||
    (h.clase === DESTRUYE && !contrae) ||
    (h.clase === REEMPLAZA && !reemplaza);

  const nuestros: Hallazgo[] = [];
  analizar(propio, { aceptaS: yaEnMain, yaEnMain, perdonaArmado: false }, false, nuestros);
  faltas.push(...nuestros.filter(cuenta).map((h) => h.mensaje));
  for (const [esquema, bloque] of bloques) {
    const suyos: Hallazgo[] = [];
    analizar(
      bloque,
      { aceptaS: false, yaEnMain: true, perdonaArmado: esquema === "pgmq", esquema },
      false,
      suyos,
    );
    faltas.push(
      ...suyos
        // Lo que no se puede leer se niega siempre; lo demás, solo si la sentencia es ajena.
        .filter((h) => (h.clase === SIEMPRE || esAjena(h.raiz, esquema)) && cuenta(h))
        .map((h) => `entre las marcas de proveedor, ${h.mensaje}`),
    );
  }
  return [...new Set(faltas)];
}

export function revisarCandado(r: Revision): string[] {
  const faltas: string[] = [];
  if (r.textoDelArchivo !== textoDelCandado(r.candado))
    faltas.push("migraciones.candado.json: no está escrito como lo escribe «pnpm candado»");
  for (const m of r.migraciones) {
    for (const f of faltasDe(m.nombre, m.sql, r.candadoDeMain[m.nombre] !== undefined))
      faltas.push(`${m.nombre}: ${f}`);
    const sellada = r.candado[m.nombre];
    if (sellada === undefined) faltas.push(`${m.nombre}: no está sellada; corra «pnpm candado»`);
    else if (sellada !== huella(m.sql))
      faltas.push(`${m.nombre}: cambió después de sellarse; se corrige con una migración nueva`);
  }
  const presentes = new Set(r.migraciones.map((m) => m.nombre));
  for (const nombre of Object.keys(r.candado))
    if (!presentes.has(nombre))
      faltas.push(`${nombre}: está en el candado y el archivo ya no existe; no se borra`);
  for (const [nombre, deMain] of Object.entries(r.candadoDeMain)) {
    const ahora = r.candado[nombre];
    if (ahora === deMain) continue;
    const anotada =
      ahora !== undefined &&
      r.correcciones.some(
        (c) =>
          c.archivo === nombre &&
          c.antes === deMain &&
          c.despues === ahora &&
          /^[0-9a-f]{64}$/.test(c.despues),
      );
    if (!anotada) faltas.push(`${nombre}: ya estaba sellada en main con otra huella`);
  }
  const ultimaDeMain = Object.keys(r.candadoDeMain).sort().at(-1);
  for (const m of r.migraciones)
    if (
      r.candadoDeMain[m.nombre] === undefined &&
      ultimaDeMain !== undefined &&
      m.nombre < ultimaDeMain
    )
      faltas.push(`${m.nombre}: es nueva y su fecha es anterior a ${ultimaDeMain}; van al final`);
  return faltas;
}
