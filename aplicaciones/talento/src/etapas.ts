// La lista de Postulantes partida en etapas (RF-TAL-49). En cuál está cada postulación lo dice solo el servidor: aquí
// se guarda lo que mandó, se le suma lo de «Ver más» y se lee otra vez. Nada de esto calcula una etapa.
import type { PostulacionEnLista } from "@coddvisor/empleo/contratos";
import type { ColumnaDelTablero } from "@coddvisor/ui-web";
import {
  type GrupoDeLaLista,
  type ListaPorEtapa,
  type PaginaDeFilas,
  type Pestana,
  TODAS,
} from "./postulantes-del-aviso.ts";

type Pagina = PaginaDeFilas<PostulacionEnLista>;
type TonoDeColumna = NonNullable<ColumnaDelTablero["tono"]>;

/** El color de cada columna, como en la maqueta. Una etapa nueva sin color va en gris. */
export const TONO_DE_LA_ETAPA: Readonly<Partial<Record<Pestana, TonoDeColumna>>> = {
  nuevos: "celeste",
  me_interesan: "ambar",
  entrevista: "azul",
  para_la_proxima: "ambar",
};

export const NOMBRE_DE_LA_ETAPA: Readonly<Record<Pestana, string>> = {
  todas: "talento.postulantes.etapa.todas",
  nuevos: "talento.postulantes.etapa.nuevos",
  me_interesan: "talento.postulantes.etapa.me_interesan",
  entrevista: "talento.postulantes.etapa.entrevista",
  para_la_proxima: "talento.postulantes.etapa.para_la_proxima",
  esta_vez_no: "talento.postulantes.etapa.esta_vez_no",
  cerradas: "talento.postulantes.etapa.cerradas",
};

/** Las etapas que se muestran: Cerradas, solo si hay alguien. */
export const etapasALaVista = (etapas: readonly GrupoDeLaLista[]): readonly GrupoDeLaLista[] =>
  etapas.filter((e) => e.etapa !== "cerradas" || e.cuantas > 0);

/** Cuántas postulaciones hay en total, o null si no se sabe. */
export const cuantasSon = (l: ListaPorEtapa): number | null =>
  l.etapas?.reduce((n, e) => n + e.cuantas, 0) ?? null;

/** Si no postuló nadie. */
export const nadiePostulo = (l: ListaPorEtapa): boolean =>
  (cuantasSon(l) ?? l.todas?.filas.length) === 0;

/** Todas las filas cargadas, sin repetir. */
export function filasCargadas(l: ListaPorEtapa): readonly PostulacionEnLista[] {
  const todas = [...(l.etapas ?? []).flatMap((e) => e.filas), ...(l.todas?.filas ?? [])];
  return [...new Map(todas.map((f) => [f.id, f])).values()];
}

/** Lo que se ve en una pestaña. */
export const deLaPestana = (l: ListaPorEtapa, p: Pestana): Pagina | null =>
  p === TODAS ? l.todas : (l.etapas?.find((e) => e.etapa === p) ?? null);

const cambiar = (
  l: ListaPorEtapa,
  p: Pestana | null,
  con: (pagina: Pagina) => Pagina,
): ListaPorEtapa => ({
  etapas: l.etapas?.map((e) => (p === null || p === e.etapa ? { ...e, ...con(e) } : e)) ?? null,
  todas: l.todas && (p === null || p === TODAS) ? con(l.todas) : l.todas,
});

/** La página que sigue, al final de su pestaña. Una que cambió de etapa entre dos páginas no sale dos veces. */
export const conOtraPagina = (l: ListaPorEtapa, p: Pestana, otra: Pagina): ListaPorEtapa =>
  cambiar(l, p, (antes) => ({
    filas: [...antes.filas, ...otra.filas.filter((f) => !antes.filas.some((a) => a.id === f.id))],
    siguiente: otra.siguiente,
  }));

/** Lo que la ficha abierta ya sabe de su fila, en todas las pestañas donde está. No la cambia de etapa. */
export const conLoAnotado = (l: ListaPorEtapa, a: LoAnotado): ListaPorEtapa =>
  cambiar(l, null, (p) => ({ ...p, filas: p.filas.map((f) => filaAnotada(f, a)) }));

/**
 * Si la ficha sabe algo que pudo cambiar la etapa de su fila (otra respuesta, otra entrevista): la lista se lee otra
 * vez, porque la etapa la dice el servidor.
 */
export function cambioDeEtapa(l: ListaPorEtapa, a: LoAnotado): boolean {
  const fila = filasCargadas(l).find((f) => f.id === a.id);
  if (!fila) return false;
  const ahora = filaAnotada(fila, a);
  return (
    ahora.situacion !== fila.situacion || ahora.entrevistaSituacion !== fila.entrevistaSituacion
  );
}

/** Cada pestaña, leída otra vez hasta donde estaba cargada con «Ver más» (leerHasta). */
export async function leerHastaDondeEstaba(
  nueva: ListaPorEtapa,
  antes: ListaPorEtapa | null,
  pedirla: (p: Pestana, cursor: string) => Promise<Pagina | null>,
): Promise<ListaPorEtapa> {
  const cuantas = (p: Pestana) => (antes && deLaPestana(antes, p)?.filas.length) || 0;
  const hasta = (p: Pestana, pagina: Pagina) =>
    leerHasta(pagina, cuantas(p), (cursor) => pedirla(p, cursor));
  const [etapas, todas] = await Promise.all([
    nueva.etapas
      ? Promise.all(nueva.etapas.map(async (e) => ({ ...e, ...(await hasta(e.etapa, e)) })))
      : null,
    nueva.todas ? hasta(TODAS, nueva.todas) : null,
  ]);
  return { etapas, todas };
}

/**
 * La lista leída otra vez hasta donde estaba cargada con «Ver más»: desde su primera página, pide las que
 * siguen hasta tener tantas filas como había. Todo sale del servidor de ahora, así que no queda a la vista una
 * que ya no está ni un hueco en medio. Si una página no llega (null), se queda con lo leído y su cursor.
 */
export async function leerHasta<F>(
  primera: PaginaDeFilas<F>,
  cuantas: number,
  pedirla: (cursor: string) => Promise<PaginaDeFilas<F> | null>,
): Promise<PaginaDeFilas<F>> {
  let leido = primera;
  while (leido.siguiente !== null && leido.filas.length < cuantas) {
    const otra = await pedirla(leido.siguiente);
    if (!otra) break;
    leido = { filas: [...leido.filas, ...otra.filas], siguiente: otra.siguiente };
  }
  return leido;
}

/** Lo que la ficha abierta sabe de su fila. `entrevista`: la vigente, null si no hay, undefined si no se sabe. */
export interface LoAnotado {
  readonly id: string;
  readonly situacion: PostulacionEnLista["situacion"];
  readonly abiertaEn: string;
  readonly entrevista: { readonly situacion: string; readonly iniciaEn: string } | null | undefined;
  /** El nombre que envió: desde que se abre, su fila lo dice (RF-TAL-10). */
  readonly nombre?: string | null;
  /** Su distrito y sus años de experiencia, con la regla del nombre. */
  readonly distrito?: string | null;
  readonly experiencia?: string | null;
  /** Las respuestas que le quedan: desde que se abre, se dan también desde su fila (RF-TAL-49). */
  readonly pasos?: PostulacionEnLista["pasos"];
}

/** La fila con lo que dice su ficha, sin pedirla otra vez. */
export function filaAnotada(fila: PostulacionEnLista, a: LoAnotado): PostulacionEnLista {
  if (fila.id !== a.id) return fila;
  const base = {
    ...fila,
    situacion: a.situacion,
    // La primera vez que se abrió ya la sabe la fila: no se cambia.
    vistaPrimeraEn: fila.vistaPrimeraEn ?? a.abiertaEn,
    ...(a.nombre === undefined ? {} : { nombre: a.nombre }),
    ...(a.distrito === undefined ? {} : { distrito: a.distrito }),
    ...(a.experiencia === undefined ? {} : { experiencia: a.experiencia }),
    ...(a.pasos === undefined ? {} : { pasos: a.pasos, sePuedeResponder: a.pasos.length > 0 }),
  };
  if (a.entrevista === undefined) return base;
  if (a.entrevista)
    return {
      ...base,
      entrevistaSituacion: a.entrevista.situacion as PostulacionEnLista["entrevistaSituacion"],
      entrevistaEn: a.entrevista.iniciaEn,
    };
  // La ficha solo trae la vigente: sin ella, la que estaba en pie se canceló, y lo demás lo sabe la fila.
  const estabaEnPie =
    fila.entrevistaSituacion === "propuesta" || fila.entrevistaSituacion === "aceptada";
  return estabaEnPie ? { ...base, entrevistaSituacion: "cancelada" } : base;
}
