// La forma de una función en arquitectura/funciones/ (las siete fases antes del
// código, arquitectura/propuestas/siete-fases-antes-del-codigo.md). El formato
// está en arquitectura/funciones/LEEME.md.
//
// Contrato (lo que promete y lo que asume):
//   - Promete: una falta por cada cosa que no tiene la forma del LEEME, con la
//     carpeta y el archivo. No juzga si la especificación o el plan son buenos:
//     eso lo ve quien une la solicitud.
//   - Asume: recibe lo leído de la carpeta, el equipo, los códigos que existen
//     (requerimientos y reglas de las bases) y el día de hoy, AAAA-MM-DD.
//
// Código puro: no lee archivos. funciones.mjs los lee y le pasa lo que encontró.

import type { Archivo } from "./requerimientos.ts";

export interface Integrante {
  readonly iniciales: string;
  readonly estado: "activo" | "inactivo";
}

export interface Carpeta {
  readonly nombre: string;
  readonly archivos: readonly Archivo[];
}

const ESPECIFICACION = "especificacion.md";
const PLAN = "plan.md";
const TAREAS = "tareas.md";
const PERMITIDOS = new Set([ESPECIFICACION, PLAN, TAREAS]);

const INICIALES = /^[A-Z]{2,3}$/;
const ESTADOS = new Set(["activo", "inactivo"]);
const NOMBRE = /^(\d{4}-\d{2}-\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Un requerimiento (RF-VEN-03, RNF-SEG-01) o una regla de las bases (BD-01). */
const CODIGO = /^(?:(?:RF|RNF)-[A-Z]{3}-\d{2}|[A-Z]{2,3}-\d{2})$/;
const REGLA_EN_NEGRITA = /^(?:- )?\*\*([A-Z]{2,3}-\d{2})\./;
const REGLA_EN_TABLA = /^\|\s*([A-Z]{2,3}-\d{2})\s*\|/;
const SIN_ACLARAR = "[NECESITA ACLARACIÓN";
const CASILLA = /^- \[/;
const MARCADA = /^- \[( |x)\] (.*)$/;
const TAREA = /^T(\d+) (.*)$/;
const HECHA = /\(hecha por ([A-Z]{2,3}), (\d{4}-\d{2}-\d{2})\)$/;

/** Si el texto es un día que existe, AAAA-MM-DD. */
function esFecha(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const dia = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(dia.getTime()) && dia.toISOString().slice(0, 10) === texto;
}

export function leerEquipo(texto: string): Integrante[] {
  const datos: unknown = JSON.parse(texto);
  const lista =
    typeof datos === "object" && datos !== null && "integrantes" in datos
      ? datos.integrantes
      : null;
  if (!Array.isArray(lista)) throw new Error('equipo.json: se espera { "integrantes": [...] }.');
  const vistas = new Set<string>();
  return lista.map((fila: unknown) => {
    const { iniciales, estado } = (typeof fila === "object" && fila !== null ? fila : {}) as Record<
      string,
      unknown
    >;
    if (typeof iniciales !== "string" || !INICIALES.test(iniciales))
      throw new Error(`equipo.json: «${String(iniciales)}» no son iniciales: 2 o 3 mayúsculas.`);
    if (typeof estado !== "string" || !ESTADOS.has(estado))
      throw new Error(`equipo.json: el estado de ${iniciales} es «activo» o «inactivo».`);
    if (vistas.has(iniciales)) throw new Error(`equipo.json: ${iniciales} aparece dos veces.`);
    vistas.add(iniciales);
    return { iniciales, estado: estado as Integrante["estado"] };
  });
}

export function codigosDeLasBases(archivos: readonly Archivo[]): Set<string> {
  const codigos = new Set<string>();
  for (const { texto } of archivos) {
    for (const linea of texto.split("\n")) {
      const encontrado = linea.match(REGLA_EN_NEGRITA)?.[1] ?? linea.match(REGLA_EN_TABLA)?.[1];
      if (encontrado) codigos.add(encontrado);
    }
  }
  return codigos;
}

/** La línea «Nombre: valor» de la cabecera, o null. */
function linea(texto: string, nombre: string): string | null {
  const encontrada = texto.split("\n").find((l) => l.startsWith(`${nombre}:`));
  return encontrada === undefined ? null : encontrada.slice(nombre.length + 1).trim();
}

/** Los códigos de «a, b, c», o las faltas si alguno no es un código o no existe. */
function revisarCodigos(segmento: string, codigos: ReadonlySet<string>): string[] {
  const piezas = segmento
    .replace(/\.\s*$/, "")
    .split(",")
    .map((p) => p.trim());
  if (piezas.length === 1 && piezas[0] === "") return ["no dice qué cumple"];
  return piezas.flatMap((pieza) => {
    if (!CODIGO.test(pieza)) return [`«${pieza}» no es un código de requerimiento ni de regla`];
    if (!codigos.has(pieza))
      return [`${pieza} no existe en arquitectura/requerimientos/ ni en las bases`];
    return [];
  });
}

function revisarCabecera(texto: string, equipo: readonly Integrante[], hoy: string): string[] {
  const faltas: string[] = [];
  const autor = linea(texto, "Autor");
  if (autor === null)
    faltas.push("le falta la línea «Autor:» con las iniciales de quien lo escribió");
  else if (!equipo.some((i) => i.iniciales === autor))
    faltas.push(`«${autor}» no son iniciales de arquitectura/funciones/equipo.json`);
  const fecha = linea(texto, "Fecha");
  if (fecha === null) faltas.push("le falta la línea «Fecha:» (AAAA-MM-DD)");
  else if (!esFecha(fecha)) faltas.push(`«${fecha}» no es una fecha AAAA-MM-DD`);
  else if (fecha > hoy) faltas.push(`la fecha ${fecha} todavía no llegó`);
  return faltas;
}

/** Las tareas: cada ítem con sus líneas de abajo que llevan sangría. */
/** Una casilla de tareas.md: hecha o no, con su texto (sus líneas de abajo unidas), o la que no se entiende. */
export type Casilla =
  | { readonly hecha: boolean; readonly texto: string }
  | { readonly ilegible: string };

/**
 * Las casillas de una lista de tareas, en orden. Cada tarea sigue en las líneas
 * de abajo que llevan sangría; se unen con un espacio. Es la única lectura de
 * las tareas: la usan esta revisión, la revisión de GitHub y el gancho.
 */
export function leerCasillas(texto: string): Casilla[] {
  const items: string[] = [];
  for (const renglon of texto.replace(/\r\n?/g, "\n").split("\n")) {
    if (CASILLA.test(renglon)) items.push(renglon.trimEnd());
    else if (/^\s+\S/.test(renglon) && items.length > 0)
      items[items.length - 1] += ` ${renglon.trim()}`;
  }
  return items.map((item) => {
    const partes = item.match(MARCADA);
    return partes ? { hecha: partes[1] === "x", texto: partes[2] ?? "" } : { ilegible: item };
  });
}

/** Lo que no es una casilla en una lista de tareas (títulos, cabecera, párrafos), línea por línea. */
export function sinCasillas(texto: string): string[] {
  const resto: string[] = [];
  let enCasilla = false;
  for (const renglon of texto.replace(/\r\n?/g, "\n").split("\n")) {
    if (CASILLA.test(renglon)) enCasilla = true;
    else if (enCasilla && /^\s+\S/.test(renglon)) continue;
    else {
      enCasilla = false;
      resto.push(renglon.trimEnd());
    }
  }
  return resto;
}

/** El número de una tarea, en la forma de las funciones («T1 …») o de las rondas de Talento («**T1** …»). */
export function numeroDeTarea(texto: string): number | null {
  const numero = texto.match(/^(?:\*\*)?T(\d+)(?:\*\*)?(?=\s|$)/)?.[1];
  return numero === undefined ? null : Number(numero);
}

function revisarTareas(
  texto: string,
  equipo: readonly Integrante[],
  codigos: ReadonlySet<string>,
  hoy: string,
): string[] {
  const casillas = leerCasillas(texto);
  if (casillas.length === 0) return ["no tiene ninguna tarea («- [ ] T1 …»)"];
  return casillas.flatMap((casilla, i) => {
    const partes = "ilegible" in casilla ? null : casilla.texto.match(TAREA);
    if ("ilegible" in casilla || !partes)
      return [
        `«${("ilegible" in casilla ? casilla.ilegible : `- [ ] ${casilla.texto}`).slice(0, 40)}» no se entiende: se escribe «- [ ] T${i + 1} …» o «- [x] T${i + 1} …»`,
      ];
    const marca = casilla.hecha ? "x" : " ";
    const [, numero, resto = ""] = partes;
    const faltas: string[] = [];
    if (Number(numero) !== i + 1)
      faltas.push(`T${numero} tendría que ser T${i + 1}: van de corrido`);
    const cumple = resto.match(/Cumple:(.*?)(?:Hecho cuando:|$)/);
    if (!cumple) faltas.push(`T${numero} no dice qué cumple («Cumple:»)`);
    else faltas.push(...revisarCodigos(cumple[1] ?? "", codigos).map((f) => `T${numero}: ${f}`));
    if (!/Hecho cuando:\s*\S/.test(resto))
      faltas.push(`T${numero} no dice cuándo está hecha («Hecho cuando:»)`);
    if (marca === "x") {
      const hecha = resto.trim().match(HECHA);
      if (!hecha) faltas.push(`T${numero} está marcada sin «(hecha por XX, AAAA-MM-DD)»`);
      else {
        const [, iniciales = "", dia = ""] = hecha;
        if (!equipo.some((p) => p.iniciales === iniciales))
          faltas.push(`T${numero}: «${iniciales}» no son iniciales del equipo`);
        if (!esFecha(dia) || dia > hoy)
          faltas.push(`T${numero}: «${dia}» no es un día que ya pasó`);
      }
    }
    return faltas;
  });
}

export function revisarFunciones(
  carpetas: readonly Carpeta[],
  equipo: readonly Integrante[],
  codigos: ReadonlySet<string>,
  hoy: string,
): string[] {
  return carpetas.flatMap(({ nombre, archivos }) => {
    const faltas: string[] = [];
    const en = (archivo: string) => (falta: string) =>
      `arquitectura/funciones/${nombre}/${archivo}: ${falta}`;

    const fechaDelNombre = nombre.match(NOMBRE)?.[1];
    if (fechaDelNombre === undefined || !esFecha(fechaDelNombre))
      faltas.push(
        `arquitectura/funciones/${nombre}: el nombre se escribe AAAA-MM-DD-nombre-corto, en minúsculas y con guiones`,
      );
    else if (fechaDelNombre > hoy)
      faltas.push(`arquitectura/funciones/${nombre}: la fecha ${fechaDelNombre} todavía no llegó`);

    for (const { ruta } of archivos)
      if (!PERMITIDOS.has(ruta))
        faltas.push(en(ruta)("aquí solo van especificacion.md, plan.md y tareas.md"));

    const texto = (archivo: string) => archivos.find((a) => a.ruta === archivo)?.texto ?? null;
    const especificacion = texto(ESPECIFICACION);
    const plan = texto(PLAN);
    const tareas = texto(TAREAS);

    if (especificacion === null) {
      faltas.push(`arquitectura/funciones/${nombre}: le falta especificacion.md`);
    } else {
      faltas.push(...revisarCabecera(especificacion, equipo, hoy).map(en(ESPECIFICACION)));
      const cumple = linea(especificacion, "Cumple");
      if (cumple === null)
        faltas.push(en(ESPECIFICACION)("le falta la línea «Cumple:» con los códigos que cumple"));
      else faltas.push(...revisarCodigos(cumple, codigos).map(en(ESPECIFICACION)));
      if (plan !== null && especificacion.includes(SIN_ACLARAR))
        faltas.push(
          en(ESPECIFICACION)(
            "tiene dudas «[NECESITA ACLARACIÓN]» y ya hay plan: primero se aclaran",
          ),
        );
    }
    if (plan !== null) faltas.push(...revisarCabecera(plan, equipo, hoy).map(en(PLAN)));
    if (tareas !== null) {
      if (plan === null) faltas.push(en(TAREAS)("no hay tareas sin plan.md"));
      faltas.push(...revisarCabecera(tareas, equipo, hoy).map(en(TAREAS)));
      faltas.push(...revisarTareas(tareas, equipo, codigos, hoy).map(en(TAREAS)));
    }
    return faltas;
  });
}
