// Lo escrito en Mi perfil (RF-TAL-08, RF-TAL-53, EX-12) y qué pasa cuando lo guardado cambió por otro lado:
// otra pestaña, o un guardado que llegó y cuya respuesta se perdió. No se pierde lo que la persona escribió o
// tocó, ni se pisa lo que no tocó. Sin React ni red: funciones puras.
import type { Perfil, PerfilParaGuardar, TrabajoAnterior } from "@coddvisor/empleo/contratos";
import { SIN_EXPERIENCIA } from "@coddvisor/empleo/contratos/valores";

/** Lo que se escribe o se elige una sola vez. Vacío es que no lo dijo. */
export const CAMPOS = [
  "nombre",
  "fechaNacimiento",
  "distrito",
  "distritoCodigo",
  "celular",
  "presentacion",
  "experiencia",
  "estudios",
  "aniosDeExperiencia",
  /** «si» o vacío. */
  "puedeEmpezarYa",
] as const;
export type Campo = (typeof CAMPOS)[number];

/** De lo que se eligen varios, por su código. */
export const LISTAS = [
  "oficios",
  "horarios",
  "jornadas",
  "distritosDondePuede",
  "sabeHacer",
] as const;
export type Lista = (typeof LISTAS)[number];

/** El formulario como está, con la versión sobre la que se escribe. */
export interface Escrito {
  readonly version: number | null;
  readonly valores: Readonly<Record<Campo, string>>;
  readonly listas: Readonly<Record<Lista, readonly string[]>>;
  /** En su orden. Uno a medias lleva vacío lo que falta. */
  readonly trabajos: readonly TrabajoAnterior[];
  /** Cómo se llama cada distrito elegido: su lista baja solo si se usa. No cuenta como un cambio. */
  readonly nombresDeDistritos: Readonly<Record<string, string>>;
}

/** Lo guardado: además dice de qué perfil es (null si la persona todavía no tiene uno). */
export interface Guardado extends Escrito {
  readonly id: string | null;
  /** Lo que se envió sobre esto y no tuvo respuesta: pudo haberse guardado. */
  readonly sinRespuesta?: readonly Escrito[];
}

export function desdeElPerfil(p: Perfil | null): Guardado {
  return {
    id: p?.id ?? null,
    version: p?.version ?? null,
    valores: {
      nombre: p?.nombre ?? "",
      fechaNacimiento: p?.fechaNacimiento ?? "",
      distrito: p?.distrito ?? "",
      distritoCodigo: p?.distritoCodigo ?? "",
      celular: p?.celular ?? "",
      presentacion: p?.presentacion ?? "",
      experiencia: p?.experiencia ?? "",
      estudios: p?.estudios ?? "",
      aniosDeExperiencia: p?.aniosDeExperiencia ?? "",
      puedeEmpezarYa: p?.puedeEmpezarYa ? "si" : "",
    },
    listas: {
      oficios: p?.oficios ?? [],
      horarios: p?.horarios ?? [],
      jornadas: p?.jornadas ?? [],
      distritosDondePuede: (p?.distritosDondePuede ?? []).map((d) => d.codigo),
      sabeHacer: p?.sabeHacer ?? [],
    },
    trabajos: p?.trabajosAnteriores ?? [],
    nombresDeDistritos: Object.fromEntries(
      (p?.distritosDondePuede ?? []).map((d) => [d.codigo, d.nombre]),
    ),
  };
}

const mismos = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((v) => b.includes(v));
const mismosTrabajos = (a: readonly TrabajoAnterior[], b: readonly TrabajoAnterior[]) =>
  a.length === b.length &&
  a.every(
    (t, i) => t.oficio === b[i]?.oficio && t.negocio === b[i]?.negocio && t.tiempo === b[i]?.tiempo,
  );

export const trabajoCompleto = (t: TrabajoAnterior) =>
  t.oficio !== "" && t.negocio !== "" && t.tiempo !== "";
export const trabajoVacio = (t: TrabajoAnterior) =>
  t.oficio === "" && t.negocio === "" && t.tiempo === "";
const sinVacios = (l: readonly TrabajoAnterior[]) => l.filter((t) => !trabajoVacio(t));

/** El distrito y su código son un solo dato: uno sin el otro diría dos lugares. */
const MISMO_DATO: Partial<Record<Campo, readonly Campo[]>> = {
  distrito: ["distrito", "distritoCodigo"],
  distritoCodigo: ["distrito", "distritoCodigo"],
};

/** Qué cambió la persona respecto de lo guardado, o de lo que envió sin respuesta. */
function cambios(antes: Guardado, escrito: Escrito) {
  const vistos: readonly Escrito[] = [antes, ...(antes.sinRespuesta ?? [])];
  return {
    campo: (c: Campo) =>
      vistos.some((v) => (MISMO_DATO[c] ?? [c]).some((x) => escrito.valores[x] !== v.valores[x])),
    lista: (l: Lista) => vistos.some((v) => !mismos(escrito.listas[l], v.listas[l])),
    trabajos: vistos.some(
      (v) => !mismosTrabajos(sinVacios(escrito.trabajos), sinVacios(v.trabajos)),
    ),
  };
}

/**
 * Si lo escrito todavía no está guardado, hasta donde la página sabe: difiere de
 * lo guardado, o hubo un envío sin respuesta.
 */
export function sinGuardar(escrito: Escrito, sobre: Guardado): boolean {
  const c = cambios(sobre, escrito);
  return (
    sobre.sinRespuesta !== undefined || CAMPOS.some(c.campo) || LISTAS.some(c.lista) || c.trabajos
  );
}

/**
 * Cada dato que la persona cambió respecto de `antes`, o de lo que envió sin
 * respuesta (así lo que deshizo no vuelve), se queda como lo dejó; el que no
 * tocó toma lo último. Si el perfil guardado ya es otro (se olvidó y nació de
 * nuevo), nada de lo escrito pasa a él. Que la cuenta sea la misma lo mira la
 * pantalla antes de llegar aquí.
 */
export function sobreLoUltimo(antes: Guardado, escrito: Escrito, ultimo: Guardado): Escrito {
  const otroPerfil = antes.id !== null && antes.id !== ultimo.id;
  const c = cambios(antes, escrito);
  const suyo = (cambio: boolean) => (cambio && !otroPerfil ? escrito : ultimo);
  return {
    version: ultimo.version,
    valores: Object.fromEntries(
      CAMPOS.map((x) => [x, suyo(c.campo(x)).valores[x]]),
    ) as Escrito["valores"],
    listas: Object.fromEntries(
      LISTAS.map((l) => [l, suyo(c.lista(l)).listas[l]]),
    ) as Escrito["listas"],
    trabajos: suyo(c.trabajos).trabajos,
    nombresDeDistritos: otroPerfil
      ? ultimo.nombresDeDistritos
      : { ...escrito.nombresDeDistritos, ...ultimo.nombresDeDistritos },
  };
}

const oNada = (v: string) => (v.trim() === "" ? null : v.trim());

/** El celular como lo escribe la persona («987 654 321», «+51-987…»), solo con números. */
export const celularLimpio = (v: string) => v.replace(/[\s\-().]/g, "");

/** Lo que queda escrito al guardar: con «Sin experiencia» no quedan trabajos anteriores, y los vacíos se van. */
export const alGuardar = (e: Escrito): Escrito => ({
  ...e,
  trabajos: e.valores.aniosDeExperiencia === SIN_EXPERIENCIA ? [] : sinVacios(e.trabajos),
});

/**
 * Lo que se envía. Los siete datos de siempre van siempre; lo que se elige, solo si la persona lo cambió: así
 * una lista que no se pudo bajar no borra nada, y guardar otra cosa no renueva «Puedo empezar ya».
 */
export function paraEnviar(
  sobre: Guardado,
  escrito: Escrito,
  pais: string,
): Omit<PerfilParaGuardar, "opId" | "version"> {
  const { valores: v, listas, trabajos } = alGuardar(escrito);
  const c = cambios(sobre, alGuardar(escrito));
  const elegido = {
    ...(c.campo("distritoCodigo") ? { distritoCodigo: oNada(v.distritoCodigo) } : {}),
    ...(c.campo("estudios") ? { estudios: oNada(v.estudios) } : {}),
    ...(c.campo("aniosDeExperiencia") ? { aniosDeExperiencia: oNada(v.aniosDeExperiencia) } : {}),
    ...(c.trabajos ? { trabajosAnteriores: [...trabajos] } : {}),
    ...(c.lista("horarios") ? { horarios: [...listas.horarios] } : {}),
    ...(c.lista("jornadas") ? { jornadas: [...listas.jornadas] } : {}),
    ...(c.lista("distritosDondePuede")
      ? { distritosDondePuede: [...listas.distritosDondePuede] }
      : {}),
    ...(c.lista("sabeHacer") ? { sabeHacer: [...listas.sabeHacer] } : {}),
  };
  return {
    nombre: oNada(v.nombre),
    fechaNacimiento: oNada(v.fechaNacimiento),
    distrito: oNada(v.distrito),
    celular: oNada(celularLimpio(v.celular)),
    presentacion: oNada(v.presentacion),
    oficios: [...listas.oficios],
    experiencia: oNada(v.experiencia),
    // Lo que se elige de una lista dice de qué país es.
    ...(Object.keys(elegido).length > 0 ? { pais, ...elegido } : {}),
    ...(c.campo("puedeEmpezarYa") ? { puedeEmpezarYa: v.puedeEmpezarYa !== "" } : {}),
  };
}
