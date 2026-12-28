// Lo que piden a la vez la ruta de Postulantes y su pantalla (RF-TAL-10): la lista de un aviso, sus opciones
// publicadas y en qué va una postulación. La ruta va con el programa y la pantalla baja aparte (RF-TAL-27).
import type {
  Aviso,
  AvisosConPostulantes,
  Catalogos,
  EtapaDePostulacion,
  FichaPublica,
  PostulacionEnLista,
  PostulacionesDelAviso,
  PostulacionesPorEtapa,
  PostulacionLeida,
  Seguimiento,
} from "@coddvisor/empleo/contratos";
import { aLoMas } from "./a-lo-mas.ts";
import { olvidarOperacion, pedir, type Respuesta } from "./cliente.ts";
import type { PrimeraPagina } from "./conversacion.tsx";
import type { Fallo } from "./fallo.ts";

/** La pestaña con las de todas las etapas, que se pide aparte. */
export const TODAS = "todas";
export type Pestana = EtapaDePostulacion | typeof TODAS;

/** Una página de la lista, con el cursor de la que sigue. */
export interface PaginaDeFilas<F> {
  readonly filas: readonly F[];
  readonly siguiente: string | null;
}

type Pagina = PaginaDeFilas<PostulacionEnLista>;
export interface GrupoDeLaLista extends Pagina {
  readonly etapa: EtapaDePostulacion;
  /** Cuántas tiene en total, no solo las cargadas. */
  readonly cuantas: number;
}

export interface ListaPorEtapa {
  /** Las etapas, en el orden del servidor; null si es uno de antes de R41, que no las sabe. */
  readonly etapas: readonly GrupoDeLaLista[] | null;
  /** Las de todas las etapas, juntas; null si no se pidieron: en las columnas no se ven. */
  readonly todas: Pagina | null;
}

/** Lo que mandó el servidor por etapa, como lo guarda la pantalla. */
export const gruposDe = (r: PostulacionesPorEtapa): readonly GrupoDeLaLista[] =>
  r.etapas.map(({ postulaciones, ...e }) => ({ ...e, filas: postulaciones }));

/** Lo que la pantalla le dice a su portada, que va con la ruta. */
export interface DeLaPortada {
  readonly puesto: string;
  readonly volver: { readonly texto: string; readonly href: string };
}

type AvisoConPostulantes = AvisosConPostulantes["avisos"][number];

/** Los avisos cuyos postulantes revisa la cuenta, ya en orden: el primero es a donde lleva el menú (RF-TAL-49). */
export const pedirAvisosConPostulantes = () =>
  pedir<AvisosConPostulantes>("/api/talento/negocio/postulantes", { sinCache: true });

/** Los que «Postulantes» del menú acaba de leer: su página no los pide otra vez. Se usan una sola vez. */
let recienLeidos: readonly AvisoConPostulantes[] | null = null;
export const dejarLeidos = (avisos: readonly AvisoConPostulantes[]) => {
  recienLeidos = avisos;
};

/** Cuánto se espera a los avisos del selector: solo ayudan, y sin ellos la lista se ve igual. */
const ESPERA_DEL_SELECTOR = 2_000;

/** Los avisos que ofrece el selector; ninguno, si no llegaron. */
export async function avisosDelSelector(): Promise<readonly AvisoConPostulantes[]> {
  const leidos = recienLeidos;
  recienLeidos = null;
  if (leidos) return leidos;
  const r = await aLoMas(pedirAvisosConPostulantes(), ESPERA_DEL_SELECTOR);
  return r?.ok ? r.datos.avisos : [];
}

/** Lo que carga la ficha de una postulación que se pudo abrir. */
export interface FichaAbierta {
  readonly leida: PostulacionLeida;
  readonly cat: Catalogos;
  readonly seguimiento: Seguimiento | null;
  /** Si no llegó en qué va (la entrevista, lo que pasó), se dice en la página. */
  readonly falloDelSeguimiento: Fallo | null;
  readonly mensajes: PrimeraPagina | null;
  readonly fallo: null;
}

/** Lo que la pantalla muestra de la lista, o por qué no se puede ver. */
export interface LoLeido {
  readonly lista: ListaPorEtapa | null;
  readonly fallo: Fallo | null;
  /** Las opciones con su identificador, para decir a cuál postuló cada quien. */
  readonly publicadas: FichaPublica["opciones"];
}

type DeLaLista = { por: "etapa" } | { etapa?: EtapaDePostulacion; cursor?: string };
const rutaDeLaLista = (aviso: string, de: DeLaLista) => {
  const q = new URLSearchParams(de).toString();
  return `/api/talento/negocio/avisos/${aviso}/postulaciones${q ? `?${q}` : ""}`;
};

const comoPagina = (r: PostulacionesDelAviso): Pagina => ({
  filas: r.postulaciones,
  siguiente: r.siguiente,
});

/**
 * Las primeras de cada etapa con cuántas tiene y, si se van a ver, las primeras de todas juntas (RF-TAL-49). No gasta
 * lecturas. Un servidor de antes de R41 responde a las dos con la lista de siempre: vale esa, sin etapas.
 */
export async function leerLista(
  aviso: string,
  conTodas: boolean,
): Promise<Respuesta<ListaPorEtapa>> {
  const [r, todas] = await Promise.all([
    pedir<PostulacionesPorEtapa | PostulacionesDelAviso>(rutaDeLaLista(aviso, { por: "etapa" })),
    conTodas ? pedir<PostulacionesDelAviso>(rutaDeLaLista(aviso, {})) : null,
  ]);
  if (!r.ok) return r;
  if (!("etapas" in r.datos)) return { ...r, datos: { etapas: null, todas: comoPagina(r.datos) } };
  if (todas && !todas.ok) return todas;
  return { ...r, datos: { etapas: gruposDe(r.datos), todas: todas && comoPagina(todas.datos) } };
}

/** La página que sigue de una pestaña. */
export async function pedirPagina(
  aviso: string,
  pestana: Pestana,
  cursor: string,
): Promise<Respuesta<Pagina>> {
  const de = pestana === TODAS ? { cursor } : { etapa: pestana, cursor };
  const r = await pedir<PostulacionesDelAviso>(rutaDeLaLista(aviso, de));
  return r.ok ? { ...r, datos: comoPagina(r.datos) } : r;
}

/**
 * Las opciones con su identificador: el aviso del negocio no lo trae, y su ficha pública sí. Solo existe con
 * el aviso publicado: si no, o si no llega, la fila no dice la opción. No cuenta como visita ni gasta lecturas.
 */
export async function opcionesPublicadas(aviso: Aviso): Promise<FichaPublica["opciones"]> {
  if (aviso.situacion !== "publicado") return [];
  const r = await pedir<FichaPublica>(`/api/talento/publico/avisos/${aviso.id}`);
  return r.ok ? (r.datos.opciones ?? []) : [];
}

/**
 * En qué va: su entrevista y lo que pasó. No la abre otra vez: ni gasta una lectura ni anota otro acceso.
 * Leído, ya se sabe si una invitación sin respuesta salió: su número no se usa más.
 */
export async function leerSeguimiento(id: string): Promise<Respuesta<Seguimiento>> {
  const r = await pedir<Seguimiento>(`/api/talento/negocio/postulaciones/${id}/seguimiento`, {
    sinCache: true,
  });
  if (r.ok) olvidarOperacion(`invitar:${id}`);
  return r;
}

export const rutaDeMensajes = (id: string) => `/api/talento/negocio/postulaciones/${id}/mensajes`;
