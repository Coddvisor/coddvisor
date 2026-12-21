// RF-TAL-29 (R17, T4): lo que la persona escribe en el CV a toques, sus topes y lo
// que entra al documento. Todo son funciones que devuelven un CV nuevo: nada se
// guarda ni sale de aquí. Solo entra al documento lo que la persona tocó o escribió.
//
// Los topes vienen de topes.json y las tarjetas de los datos del país (datos.ts):
// ningún número ni país escrito a mano.
import {
  CODIGOS_DE_PRIMER_TRABAJO,
  type CodigoDePrimerTrabajo,
  type CvDePais,
  type Opcion,
} from "./datos.ts";
import topes from "./topes.json" with { type: "json" };

export type Respuesta = "si" | "todavia";
export type SiONo = "si" | "no";

export interface Trabajo {
  /** El código del oficio de la base, o «otro». Vacío hasta que lo elige. */
  readonly oficio: string;
  readonly lugar: string;
  readonly tiempo: string;
  /** Los códigos de las tarjetas que tocó. */
  readonly tareas: readonly string[];
  /** Las que escribió con sus palabras. */
  readonly propias: readonly string[];
}

export interface PrimerTrabajo {
  readonly respuestas: Readonly<Partial<Record<CodigoDePrimerTrabajo, SiONo>>>;
  readonly tareas: Readonly<Partial<Record<CodigoDePrimerTrabajo, readonly string[]>>>;
  readonly propias: readonly string[];
}

export interface Cv {
  /** «¿Ha trabajado antes?»: null hasta que responde. */
  readonly respuesta: Respuesta | null;
  readonly trabajos: readonly Trabajo[];
  readonly estudios: string;
  readonly primer: PrimerTrabajo;
  readonly nombre: string;
  readonly distrito: string;
  readonly celular: string;
  readonly buscaOficios: readonly string[];
  readonly horarios: readonly string[];
}

export type Motivo =
  | "tope_de_trabajos"
  | "tope_de_tareas"
  | "tope_de_propias"
  | "propia_muy_larga"
  | "propia_vacia"
  | "campo_muy_largo"
  | "celular_invalido"
  | "campo_desconocido"
  | "trabajo_inexistente";

export type Cambio =
  | { readonly ok: true; readonly cv: Cv }
  | { readonly ok: false; readonly motivo: Motivo };

export function crearCv(): Cv {
  return {
    respuesta: null,
    trabajos: [],
    estudios: "",
    primer: { respuestas: {}, tareas: {}, propias: [] },
    nombre: "",
    distrito: "",
    celular: "",
    buscaOficios: [],
    horarios: [],
  };
}

const bien = (cv: Cv): Cambio => ({ ok: true, cv });
const mal = (motivo: Motivo): Cambio => ({ ok: false, motivo });
const letras = (texto: string): number => [...texto].length;
/** Un solo renglón: los saltos y los espacios de más se vuelven un espacio. */
const limpio = (texto: string): string => texto.replace(/\s+/g, " ").trim();

export function cambiarRespuesta(cv: Cv, respuesta: Respuesta): Cambio {
  // Cambiar la respuesta no borra nada de lo escrito: solo cambia qué entra al documento.
  return bien({ ...cv, respuesta });
}

export function agregarTrabajo(cv: Cv): Cambio {
  if (cv.trabajos.length >= topes.trabajos) return mal("tope_de_trabajos");
  const nuevo: Trabajo = { oficio: "", lugar: "", tiempo: "", tareas: [], propias: [] };
  return bien({ ...cv, trabajos: [...cv.trabajos, nuevo] });
}

export function quitarTrabajo(cv: Cv, indice: number): Cambio {
  if (!cv.trabajos[indice]) return mal("trabajo_inexistente");
  return bien({ ...cv, trabajos: cv.trabajos.filter((_, i) => i !== indice) });
}

type CampoDeTrabajo = "oficio" | "lugar" | "tiempo";
type CampoGeneral = "nombre" | "distrito" | "celular" | "estudios" | "buscaOficios" | "horarios";
export type Campo = CampoDeTrabajo | CampoGeneral;

const LARGO_DEL = { nombre: topes.letrasDelNombre, distrito: topes.letrasDelDistrito } as const;

function conTrabajo(cv: Cv, indice: number, cambiar: (t: Trabajo) => Trabajo): Cambio {
  const trabajo = cv.trabajos[indice];
  if (!trabajo) return mal("trabajo_inexistente");
  return bien({ ...cv, trabajos: cv.trabajos.map((t, i) => (i === indice ? cambiar(t) : t)) });
}

/**
 * Cambia un campo. Los de un trabajo (oficio, lugar, tiempo) piden su índice. Cambiar
 * el oficio quita las tarjetas marcadas, que eran de otro oficio.
 */
export function cambiarCampo(
  cv: Cv,
  campo: Campo,
  valor: string | readonly string[],
  indice?: number,
): Cambio {
  if (campo === "buscaOficios" || campo === "horarios") {
    if (typeof valor === "string") return mal("campo_desconocido");
    const sin_repetir = [...new Set(valor)];
    if (campo === "buscaOficios" && sin_repetir.length > topes.oficiosQueBusca) {
      return mal("campo_muy_largo");
    }
    return bien({ ...cv, [campo]: sin_repetir });
  }
  if (typeof valor !== "string") return mal("campo_desconocido");
  if (campo === "celular") {
    const texto = valor.trim();
    if (!/^[+\d\s-]*$/.test(texto)) return mal("celular_invalido");
    if (texto.replace(/\D/g, "").length > topes.numerosDelCelular) return mal("campo_muy_largo");
    return bien({ ...cv, celular: texto });
  }
  if (campo === "estudios") return bien({ ...cv, estudios: valor });
  if (campo === "nombre" || campo === "distrito") {
    if (letras(valor) > LARGO_DEL[campo]) return mal("campo_muy_largo");
    return bien({ ...cv, [campo]: valor });
  }
  if (campo === "oficio" || campo === "lugar" || campo === "tiempo") {
    if (indice === undefined) return mal("trabajo_inexistente");
    if (campo === "lugar" && letras(valor) > topes.letrasDelLugar) return mal("campo_muy_largo");
    return conTrabajo(cv, indice, (t) =>
      campo === "oficio"
        ? t.oficio === valor
          ? t
          : { ...t, oficio: valor, tareas: [] }
        : { ...t, [campo]: valor },
    );
  }
  return mal("campo_desconocido");
}

/** Las tarjetas de un oficio; «Otro» y un oficio sin tarjetas usan las generales. */
export function tarjetasDelOficio(datos: CvDePais, oficio: string): readonly Opcion[] {
  return datos.oficios[oficio] ?? datos.generales;
}

/** Toca una tarjeta: la marca, o la quita si ya estaba. La séptima pide quitar una. */
export function alternarTarea(cv: Cv, indice: number, codigo: string): Cambio {
  const trabajo = cv.trabajos[indice];
  if (!trabajo) return mal("trabajo_inexistente");
  if (trabajo.tareas.includes(codigo)) {
    return conTrabajo(cv, indice, (t) => ({ ...t, tareas: t.tareas.filter((c) => c !== codigo) }));
  }
  if (trabajo.tareas.length + trabajo.propias.length >= topes.tareasPorTrabajo) {
    return mal("tope_de_tareas");
  }
  return conTrabajo(cv, indice, (t) => ({ ...t, tareas: [...t.tareas, codigo] }));
}

/** Revisa una frase propia: no vacía y de a lo más 120 letras. */
function revisarPropia(texto: string): { ok: true; texto: string } | { ok: false; motivo: Motivo } {
  const dicho = limpio(texto);
  if (dicho === "") return { ok: false, motivo: "propia_vacia" };
  if (letras(dicho) > topes.letrasPorPropia) return { ok: false, motivo: "propia_muy_larga" };
  return { ok: true, texto: dicho };
}

/** Suma una tarea con sus palabras a un trabajo, o a «Mi primer trabajo» con «primer». */
export function agregarPropia(cv: Cv, donde: number | "primer", texto: string): Cambio {
  const revisada = revisarPropia(texto);
  if (!revisada.ok) return mal(revisada.motivo);
  if (donde === "primer") {
    if (cv.primer.propias.length >= topes.propiasPorTrabajo) return mal("tope_de_propias");
    if (totalDePrimerTrabajo(cv.primer) >= topes.tareasPorTrabajo) return mal("tope_de_tareas");
    return bien({
      ...cv,
      primer: { ...cv.primer, propias: [...cv.primer.propias, revisada.texto] },
    });
  }
  const trabajo = cv.trabajos[donde];
  if (!trabajo) return mal("trabajo_inexistente");
  if (trabajo.propias.length >= topes.propiasPorTrabajo) return mal("tope_de_propias");
  if (trabajo.tareas.length + trabajo.propias.length >= topes.tareasPorTrabajo) {
    return mal("tope_de_tareas");
  }
  return conTrabajo(cv, donde, (t) => ({ ...t, propias: [...t.propias, revisada.texto] }));
}

export function quitarPropia(cv: Cv, donde: number | "primer", posicion: number): Cambio {
  if (donde === "primer") {
    return bien({
      ...cv,
      primer: { ...cv.primer, propias: cv.primer.propias.filter((_, i) => i !== posicion) },
    });
  }
  return conTrabajo(cv, donde, (t) => ({
    ...t,
    propias: t.propias.filter((_, i) => i !== posicion),
  }));
}

/** Cuántas tareas lleva «Mi primer trabajo»: las tocadas de los hechos con «sí» y las propias. */
function totalDePrimerTrabajo(primer: PrimerTrabajo): number {
  const tocadas = CODIGOS_DE_PRIMER_TRABAJO.reduce(
    (n, hecho) => n + (primer.respuestas[hecho] === "si" ? (primer.tareas[hecho]?.length ?? 0) : 0),
    0,
  );
  return tocadas + primer.propias.length;
}

/** «Mi primer trabajo»: responde sí o no a uno de los cuatro hechos. */
export function responderHecho(cv: Cv, hecho: CodigoDePrimerTrabajo, respuesta: SiONo): Cambio {
  return bien({
    ...cv,
    primer: { ...cv.primer, respuestas: { ...cv.primer.respuestas, [hecho]: respuesta } },
  });
}

/** Marca o quita una tarjeta de un hecho; marcarla es contestar «sí» a ese hecho. */
export function marcarTareaDeHecho(
  cv: Cv,
  hecho: CodigoDePrimerTrabajo,
  codigo: string,
  marcada: boolean,
): Cambio {
  const actuales = cv.primer.tareas[hecho] ?? [];
  const siFuera = { ...cv.primer, respuestas: { ...cv.primer.respuestas, [hecho]: "si" as const } };
  if (
    marcada &&
    !actuales.includes(codigo) &&
    totalDePrimerTrabajo(siFuera) >= topes.tareasPorTrabajo
  ) {
    return mal("tope_de_tareas");
  }
  const nuevas = marcada
    ? actuales.includes(codigo)
      ? actuales
      : [...actuales, codigo]
    : actuales.filter((c) => c !== codigo);
  return bien({
    ...cv,
    primer: {
      ...cv.primer,
      respuestas: marcada ? { ...cv.primer.respuestas, [hecho]: "si" } : cv.primer.respuestas,
      tareas: { ...cv.primer.tareas, [hecho]: nuevas },
    },
  });
}

/** Lo que entra al CV, ya con sus frases y sin lo que quedó vacío. */
export interface Documento {
  readonly nombre: string;
  readonly distrito: string;
  /** Solo si la persona lo escribió. */
  readonly celular?: string;
  readonly busca: readonly string[];
  readonly horarios: readonly string[];
  readonly trabajos: readonly {
    readonly oficio: string;
    readonly lugar: string;
    readonly tiempo: string;
    readonly tareas: readonly string[];
  }[];
  readonly primerTrabajo: readonly string[];
  readonly estudios?: string;
  /** Lo que falta para poder bajarlo. */
  readonly falta: readonly ("nombre" | "distrito")[];
}

function frasesElegidas(lista: readonly Opcion[], codigos: readonly string[]): string[] {
  return lista.filter((o) => codigos.includes(o.codigo)).map((o) => o.texto);
}

/** Arma lo que sale en el PDF: solo lo que la persona tocó o escribió, según su camino. */
export function armarDocumento(cv: Cv, datos: CvDePais): Documento {
  const nombreDelOficio = (codigo: string) => datos.nombres[codigo] ?? codigo;
  const nombre = limpio(cv.nombre);
  const distrito = limpio(cv.distrito);
  const celular = cv.celular.trim();
  const camino = cv.respuesta;
  const trabajos =
    camino === "si"
      ? cv.trabajos
          .map((t) => ({
            oficio: t.oficio === "" ? "" : nombreDelOficio(t.oficio),
            lugar: limpio(t.lugar),
            tiempo: datos.tiempos.find((x) => x.codigo === t.tiempo)?.texto ?? "",
            tareas: [...frasesElegidas(tarjetasDelOficio(datos, t.oficio), t.tareas), ...t.propias],
          }))
          .filter((t) => t.oficio !== "" || t.lugar !== "" || t.tareas.length > 0)
      : [];
  const primerTrabajo =
    camino === "todavia"
      ? [
          ...CODIGOS_DE_PRIMER_TRABAJO.flatMap((hecho) => {
            if (cv.primer.respuestas[hecho] !== "si") return [];
            const pregunta = datos.primerTrabajo.find((p) => p.codigo === hecho);
            return frasesElegidas(pregunta?.tareas ?? [], cv.primer.tareas[hecho] ?? []);
          }),
          ...cv.primer.propias,
        ]
      : [];
  const estudios =
    camino === "si" ? datos.estudios.find((e) => e.codigo === cv.estudios)?.texto : undefined;
  return {
    nombre,
    distrito,
    ...(celular === "" ? {} : { celular }),
    busca: cv.buscaOficios.map(nombreDelOficio),
    horarios: frasesElegidas(datos.horarios, cv.horarios),
    trabajos,
    primerTrabajo,
    ...(estudios === undefined ? {} : { estudios }),
    falta: [
      ...(nombre === "" ? (["nombre"] as const) : []),
      ...(distrito === "" ? (["distrito"] as const) : []),
    ],
  };
}
