// RF-TAL-29: lo que cada país escribe para el CV a toques, como dato. El Perú lo
// escribe en paquetes/paises/pe/cv.json; herramientas/cv-de-paises.mjs lo junta en
// generado/cv.json y la página lo lee de ahí, sin nombrar ningún país. Un dato mal
// escrito frena con el país en el error (PL-04).

/** Una tarea que la persona toca, o una opción de una lista: un código estable y su frase. */
export interface Opcion {
  readonly codigo: string;
  readonly texto: string;
}

/** Los cuatro hechos de «Mi primer trabajo», en el orden en que se preguntan. */
export const CODIGOS_DE_PRIMER_TRABAJO = ["vender", "atender", "organizar", "preparar"] as const;
export type CodigoDePrimerTrabajo = (typeof CODIGOS_DE_PRIMER_TRABAJO)[number];

export interface PreguntaDePrimerTrabajo {
  readonly codigo: CodigoDePrimerTrabajo;
  readonly pregunta: string;
  readonly tareas: readonly Opcion[];
}

/** El oficio de «Otro», que no dice en qué trabajó ni qué busca: usa las tareas generales. */
export const OTRO = "otro";

/** El tamaño de la hoja de un país: el Perú usa A4. */
export const HOJAS = ["A4", "Carta"] as const;
export type Hoja = (typeof HOJAS)[number];

export interface CvDePais {
  readonly hoja: Hoja;
  /** Cómo se llama cada oficio de la base, y «otro», en el CV de este país. */
  readonly nombres: Readonly<Record<string, string>>;
  readonly tiempos: readonly Opcion[];
  readonly estudios: readonly Opcion[];
  readonly horarios: readonly Opcion[];
  /** Las tarjetas de cada oficio de la base, por su código. «Otro» no está: usa las generales. */
  readonly oficios: Readonly<Record<string, readonly Opcion[]>>;
  readonly generales: readonly Opcion[];
  readonly primerTrabajo: readonly PreguntaDePrimerTrabajo[];
}

function frenar(pais: string, que: string): never {
  throw new Error(`CV del país «${pais}»: ${que}.`);
}

function esObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const CODIGO = /^[a-z][a-z0-9_]*$/;

function leerOpciones(v: unknown, pais: string, donde: string, minimo: number): Opcion[] {
  if (!Array.isArray(v) || v.length < minimo) {
    frenar(pais, `«${donde}» necesita al menos ${minimo} opciones`);
  }
  const vistos = new Set<string>();
  return v.map((o) => {
    if (!esObjeto(o) || typeof o.codigo !== "string" || typeof o.texto !== "string") {
      frenar(pais, `«${donde}» lleva opciones con «codigo» y «texto»`);
    }
    if (!CODIGO.test(o.codigo) || o.texto.trim() === "" || vistos.has(o.codigo)) {
      frenar(pais, `«${donde}» tiene una opción mal escrita o repetida: «${o.codigo}»`);
    }
    vistos.add(o.codigo);
    return { codigo: o.codigo, texto: o.texto };
  });
}

/** Lee y revisa el dato de un país; si algo falta o sobra, frena con su código. */
export function leerCvDePais(crudo: unknown, pais: string): CvDePais {
  if (!esObjeto(crudo)) frenar(pais, "no es un objeto");
  if (!HOJAS.includes(crudo.hoja as Hoja)) frenar(pais, `la hoja es una de ${HOJAS.join(", ")}`);
  if (!esObjeto(crudo.oficios)) frenar(pais, "«oficios» va por código de oficio");
  const oficios: Record<string, Opcion[]> = {};
  for (const [codigo, tareas] of Object.entries(crudo.oficios)) {
    oficios[codigo] = leerOpciones(tareas, pais, `oficios.${codigo}`, 6);
  }
  if (Object.keys(oficios).length === 0) frenar(pais, "falta algún oficio");
  const nombres: Record<string, string> = {};
  if (!esObjeto(crudo.nombres)) frenar(pais, "«nombres» va por código de oficio");
  for (const [codigo, nombre] of Object.entries(crudo.nombres)) {
    if (typeof nombre !== "string" || nombre.trim() === "") {
      frenar(pais, `el nombre del oficio «${codigo}» va escrito`);
    }
    nombres[codigo] = nombre;
  }
  for (const codigo of [...Object.keys(oficios), OTRO]) {
    if (nombres[codigo] === undefined) frenar(pais, `falta el nombre del oficio «${codigo}»`);
  }
  const crudas = crudo.primerTrabajo;
  if (!Array.isArray(crudas) || crudas.length !== CODIGOS_DE_PRIMER_TRABAJO.length) {
    frenar(pais, "«primerTrabajo» lleva las cuatro preguntas");
  }
  const primerTrabajo = crudas.map((p, i): PreguntaDePrimerTrabajo => {
    const esperado = CODIGOS_DE_PRIMER_TRABAJO[i] as CodigoDePrimerTrabajo;
    if (
      !esObjeto(p) ||
      p.codigo !== esperado ||
      typeof p.pregunta !== "string" ||
      !p.pregunta.trim()
    ) {
      frenar(pais, `la pregunta ${i + 1} de «primerTrabajo» es «${esperado}», con su texto`);
    }
    return {
      codigo: esperado,
      pregunta: p.pregunta,
      tareas: leerOpciones(p.tareas, pais, `primerTrabajo.${esperado}`, 4),
    };
  });
  return {
    hoja: crudo.hoja as Hoja,
    nombres,
    tiempos: leerOpciones(crudo.tiempos, pais, "tiempos", 3),
    estudios: leerOpciones(crudo.estudios, pais, "estudios", 3),
    horarios: leerOpciones(crudo.horarios, pais, "horarios", 3),
    oficios,
    generales: leerOpciones(crudo.generales, pais, "generales", 6),
    primerTrabajo,
  };
}
