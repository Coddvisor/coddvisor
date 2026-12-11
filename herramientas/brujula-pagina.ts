// Arma los datos de la página de la brújula (arquitectura/brujula/) para
// publicarla como artefacto. La brújula cambia a medida que el equipo decide;
// la página se vuelve a armar con un comando y nunca se edita a mano
// (arquitectura/brujula/LEEME.md, «Cómo se actualiza la página»).
//
// Contrato (lo que promete y lo que asume):
//   - Promete: una sección por archivo «NN-nombre.md», en orden, sin la línea
//     de navegación de arriba ni la de abajo, con sus enlaces vueltos de la
//     página (#sN para otra sección, la dirección del repositorio para otro
//     archivo) y la cuenta de cada sello. Y la lista de cambios, del más nuevo
//     al más viejo.
//   - Asume: recibe lo leído de la carpeta, la dirección del repositorio en
//     GitHub y lo que imprime git log con el formato de FORMATO_DEL_LOG.
//
// Código puro: no lee archivos. brujula-pagina.mjs los lee y escribe.

import { posix } from "node:path";

/** Los sellos de la sección 0 de la brújula, en el orden en que se muestran. */
export const SELLOS = ["DECIDIDO", "APROBADO", "PROPUESTA", "HIPÓTESIS", "ABIERTO"] as const;
export type Sello = (typeof SELLOS)[number];

export interface Archivo {
  readonly nombre: string;
  readonly texto: string;
}

export interface Seccion {
  /** El ancla de la página: «s» y el número de la sección. */
  readonly id: string;
  readonly numero: number;
  readonly titulo: string;
  readonly archivo: string;
  readonly md: string;
  readonly sellos: Readonly<Record<Sello, number>>;
}

export interface Cambio {
  /** AAAA-MM-DD. */
  readonly fecha: string;
  readonly resumen: string;
}

/** Lo que se le pide a git log: la fecha corta, un tabulador y el asunto. */
export const FORMATO_DEL_LOG = "--format=%ad%x09%s";

const DE_SECCION = /^(\d{2})-[a-z0-9-]+\.md$/;

/** El ancla que GitHub le pone a un encabezado. */
export function anclaDe(encabezado: string): string {
  return encabezado
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\- ]/gu, "")
    .replaceAll(" ", "-");
}

/** Cuántas veces aparece cada sello: «[DECIDIDO 11-dic]», «[ABIERTO: …]». */
export function contarSellos(md: string): Record<Sello, number> {
  const cuenta = Object.fromEntries(SELLOS.map((s) => [s, 0])) as Record<Sello, number>;
  for (const [, sello] of md.matchAll(/\[(DECIDIDO|APROBADO|PROPUESTA|HIPÓTESIS|ABIERTO)\b/g)) {
    cuenta[sello as Sello] += 1;
  }
  return cuenta;
}

/** Quita el título de arriba y la línea de «Anterior | Índice | Siguiente». */
function sinNavegacion(texto: string): string {
  const desde = texto.search(/^## \d+\. /m);
  const cuerpo = desde === -1 ? texto : texto.slice(desde);
  return cuerpo.replace(/\n---\n\n(?:Anterior:|\[Índice\]).*\s*$/s, "").trimEnd();
}

export function armarSecciones(archivos: readonly Archivo[], repositorio: string): Seccion[] {
  const deSeccion = archivos
    .filter((a) => DE_SECCION.test(a.nombre))
    .toSorted((a, b) => a.nombre.localeCompare(b.nombre));

  const idDeArchivo = new Map(deSeccion.map((a) => [a.nombre, `s${Number(a.nombre.slice(0, 2))}`]));
  const idDeAncla = new Map<string, string>();
  for (const a of deSeccion) {
    for (const [, encabezado = ""] of a.texto.matchAll(/^#{2,6} (.*)$/gm)) {
      const ancla = anclaDe(encabezado);
      if (!idDeAncla.has(ancla)) idDeAncla.set(ancla, idDeArchivo.get(a.nombre) as string);
    }
  }

  const volverEnlace = (texto: string, destino: string): string => {
    if (/^[a-z]+:/.test(destino)) return `[${texto}](${destino})`;
    const [ruta = "", ancla = ""] = destino.split("#");
    if (ruta === "LEEME.md") return `[${texto}](#indice)`;
    if (ruta === "" || idDeArchivo.has(ruta)) {
      const id = idDeAncla.get(ancla) ?? idDeArchivo.get(ruta) ?? "indice";
      return `[${texto}](#${id})`;
    }
    const enRepo = posix.normalize(posix.join("arquitectura/brujula", ruta));
    return `[${texto}](${repositorio}/blob/main/${enRepo}${ancla ? `#${ancla}` : ""})`;
  };

  return deSeccion.map((a) => {
    const md = sinNavegacion(a.texto).replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (_, t, d) =>
      volverEnlace(t, d),
    );
    const titulo = md.match(/^## \d+\. (.*)$/m)?.[1] ?? a.nombre;
    return {
      id: idDeArchivo.get(a.nombre) as string,
      numero: Number(a.nombre.slice(0, 2)),
      titulo,
      archivo: a.nombre,
      md,
      sellos: contarSellos(md),
    };
  });
}

/** Lee lo que imprime git log con FORMATO_DEL_LOG. */
export function leerCambios(log: string): Cambio[] {
  return log
    .split("\n")
    .map((linea) => linea.match(/^(\d{4}-\d{2}-\d{2})\t(.+)$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map(([, fecha, resumen]) => ({ fecha: fecha as string, resumen: resumen as string }));
}

// La portada de la página no repite a mano lo que la brújula ya dice: la
// misión sale de la sección 3 y los planes de la tabla 13.2, como una
// consulta sobre el documento. Lo único que vive aparte (portada.json) son
// las etiquetas de cada plan y las cifras grandes, y cada cifra se comprueba
// contra la sección que la sostiene. Un dato, un solo lugar.

export interface CifraDePortada {
  readonly valor: string;
  readonly texto: string;
  /** La sección que la sostiene: el valor tiene que aparecer en ella. */
  readonly seccion: number;
}

export interface FuenteDePortada {
  /** Quién llega a cada plan, por nombre del plan en la tabla 13.2. */
  readonly publico: Readonly<Record<string, string>>;
  readonly cifras: readonly CifraDePortada[];
  readonly nota: string;
}

export interface PlanDePortada {
  readonly plan: string;
  /** El importe en soles como número, para que la página lo formatee (EX-19). */
  readonly precio: number;
  readonly cajas: string;
  readonly sedes: string;
  readonly publico: string;
}

export interface Portada {
  readonly mision: string;
  readonly planes: readonly PlanDePortada[];
  readonly cifras: readonly CifraDePortada[];
  readonly nota: string;
}

const sinMarcas = (t: string) => t.replaceAll("**", "").trim();
const soloCifras = (t: string) => t.replace(/[^\d]/g, "");

/** El texto que sigue a un encabezado, hasta el próximo del mismo nivel o mayor. */
function bloqueDe(md: string, encabezado: RegExp): string {
  const desde = md.search(encabezado);
  if (desde === -1) return "";
  const resto = md.slice(desde);
  const primera = resto.indexOf("\n") + 1;
  const fin = resto.slice(primera).search(/^#{2,3} /m);
  return fin === -1 ? resto : resto.slice(0, primera + fin);
}

export function armarPortada(
  secciones: readonly Seccion[],
  fuente: FuenteDePortada,
): { portada: Portada; errores: string[] } {
  const errores: string[] = [];
  const md = (n: number) => secciones.find((s) => s.numero === n)?.md ?? "";

  const mision = bloqueDe(md(3), /^### La misión/m)
    .split("\n")
    .filter((l) => l.startsWith(">"))
    .map((l) => l.replace(/^>\s?/, ""))
    .join(" ")
    .replaceAll("**", "")
    .trim();
  if (!mision)
    errores.push("No se encontró la misión en la sección 3 («### La misión», con una cita).");

  const filas = bloqueDe(md(13), /^### 13\.2 /m)
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .map((l) => l.split("|").slice(1, -1).map(sinMarcas));
  const [nombres = [], ...resto] = filas;
  const fila = (inicio: string) => resto.find((f) => f[0]?.startsWith(inicio)) ?? [];
  const precios = fila("Precio al mes");
  const cajas = fila("Cajas");
  const sedes = fila("Sedes");
  const planes = nombres.slice(1).map((plan, i) => {
    const texto = precios[i + 1] ?? "";
    const precio = Number(texto.replace(/[^\d,]/g, "").replace(",", "."));
    if (!texto || Number.isNaN(precio))
      errores.push(`El plan ${plan} no tiene precio en la tabla 13.2.`);
    const publico = fuente.publico[plan];
    if (!publico) errores.push(`portada.json no dice quién llega al plan ${plan}.`);
    return {
      plan,
      precio,
      cajas: cajas[i + 1] ?? "",
      sedes: sedes[i + 1] ?? "",
      publico: publico ?? "",
    };
  });
  if (planes.length === 0)
    errores.push("No se encontró la tabla de planes en la sección 13 («### 13.2»).");
  for (const plan of Object.keys(fuente.publico)) {
    if (!nombres.includes(plan))
      errores.push(`portada.json nombra el plan ${plan}, que la tabla 13.2 ya no tiene.`);
  }

  for (const c of fuente.cifras) {
    const buscada = soloCifras(c.valor);
    const aparece = md(c.seccion)
      .split(/[^\d.,]+/)
      .some((n) => soloCifras(n) === buscada);
    if (!buscada || !aparece) {
      errores.push(`La cifra ${c.valor} («${c.texto}») ya no aparece en la sección ${c.seccion}.`);
    }
  }

  return { portada: { mision, planes, cifras: fuente.cifras, nota: fuente.nota }, errores };
}

export interface Pendiente {
  readonly seccion: string;
  readonly numero: number;
  readonly texto: string;
}

/**
 * Lo que falta decidir: cada párrafo, viñeta o fila de tabla con un sello
 * [ABIERTO], en texto llano. Es la consulta «los abiertos de toda la
 * brújula», para que nadie tenga que leer 80.000 palabras para encontrarlos.
 */
export function listarPendientes(secciones: readonly Seccion[], largo = 240): Pendiente[] {
  const llano = (t: string) =>
    t
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[*`>#|]/g, " ")
      .replace(/^\s*[-\d.]+\s+/, "")
      .replace(/\s+/g, " ")
      .trim();
  // Si el texto es largo, el recorte guarda entero el sello [ABIERTO…]: sin
  // él, la lista no dice qué falta decidir.
  const recortar = (t: string, max: number) => {
    if (t.length <= max) return t;
    const sello = t.indexOf("[ABIERTO");
    const fin = t.indexOf("]", sello) + 1;
    if (fin <= max - 1) return `${t.slice(0, max - 1)}…`;
    const desde = Math.max(0, fin - (max - 2));
    return `${desde > 0 ? "…" : ""}${t.slice(desde, desde + max - 2)}…`;
  };
  // La sección 0 define los sellos: su tabla de ejemplo no es una decisión.
  return secciones
    .filter((s) => s.numero > 0)
    .flatMap((s) =>
      s.md
        .split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+\.|\|) )/)
        .filter((b) => b.includes("[ABIERTO"))
        .map((b) => {
          const t = llano(b);
          return {
            seccion: s.id,
            numero: s.numero,
            texto: recortar(t, largo),
          };
        }),
    );
}
