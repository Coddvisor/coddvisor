// El menú de cada página (EX-26, R12 decisión 7). Cada ruta declara en su `staticData` su lado (quien busca
// trabajo, el negocio, el equipo de Coddvisor o ninguno), su pestaña y su ancho; de ahí sale el menú que
// recibe el Marco: las pestañas del lado, cuál va marcada y la acción de la cabecera. Aquí no hay React ni
// textos escritos: las pestañas dicen la clave de su texto en el catálogo, y quien arma el Marco la lee.
//
// - Una página que no es de ningún lado (Mi cuenta, Abrir su negocio, la invitación, Entrar) muestra el
//   menú de quien busca trabajo, y no marca ninguna pestaña.
// - Cada quien ve el menú de su lado solo si lo tiene: el del negocio, con un negocio; el del equipo, con un rol
//   que deja revisar avisos. Si no, ve el de quien busca trabajo, que es el de la visita.
// - La pestaña de una ruta es la de su fila, o ninguna si la página no tiene fila: Publicar y cambiar un
//   aviso son parte de Mis avisos, y Mi perfil no tiene fila.
import type { PropsDeLaPagina } from "@coddvisor/ui-web";

/** De quién es una página. «Ninguno»: de nadie en particular; muestra el lado de quien busca trabajo. */
export const LADOS = ["persona", "negocio", "equipo", "ninguno"] as const;
export type Lado = (typeof LADOS)[number];
/** Los lados que tienen menú propio. */
export type LadoConMenu = Exclude<Lado, "ninguno">;

/** Los anchos de página que una ruta puede pedir (ui-web, Pagina). */
export const ANCHOS = [
  "ancha",
  "angosta",
  "entrar",
  "columna",
] as const satisfies readonly NonNullable<PropsDeLaPagina["ancho"]>[];
export type AnchoDeLaPagina = (typeof ANCHOS)[number];

/** Una fila del menú de un lado. */
export interface Pestana {
  readonly lado: LadoConMenu;
  readonly href: string;
  /** La clave de su nombre en el catálogo: el mismo de la fila, el título y el buscador (EX-22). */
  readonly texto: string;
}

export const PESTANAS = {
  avisos: { lado: "persona", href: "/", texto: "talento.menu.avisos" },
  para_negocios: { lado: "persona", href: "/para-negocios", texto: "talento.menu.para_negocios" },
  mis_postulaciones: {
    lado: "persona",
    href: "/mis-postulaciones",
    texto: "talento.mis_postulaciones.titulo",
  },
  mis_avisos: { lado: "negocio", href: "/avisos", texto: "talento.avisos.titulo" },
  su_equipo: { lado: "negocio", href: "/negocio/equipo", texto: "talento.integrantes.titulo" },
  revision: { lado: "equipo", href: "/equipo", texto: "talento.equipo.titulo" },
} as const satisfies Readonly<Record<string, Pestana>>;
export type ClaveDePestana = keyof typeof PESTANAS;

/** Lo que cada ruta declara en su `staticData`. */
export interface DatosDeLaRuta {
  readonly lado: Lado;
  /** Su fila del menú, o null si la página no tiene la suya. */
  readonly pestana: ClaveDePestana | null;
  readonly ancho: AnchoDeLaPagina;
  /**
   * La portada oscura de una página de inicio, con las claves de su título y su bajada en el catálogo. La
   * pinta el marco a todo el ancho, antes de la página, como la banda de la maqueta. Sin ella, ninguna.
   */
  readonly portada?: PortadaDeLaRuta | undefined;
}

/** Las claves del título y la bajada de una portada, y la de su rótulo, si lo lleva. */
export interface PortadaDeLaRuta {
  readonly antetitulo?: string | undefined;
  readonly titulo: string;
  readonly bajada: string;
}

declare module "@tanstack/react-router" {
  // Los tres, en toda ruta: lo vigila menu.test.ts.
  interface StaticDataRouteOption extends DatosDeLaRuta {}
}

/** Lo que falta o está mal en lo que una ruta declara; vacío si está completo. */
export function faltasDeLaRuta(datos: unknown): string[] {
  const d = (typeof datos === "object" && datos !== null ? datos : {}) as Record<string, unknown>;
  const faltas: string[] = [];
  if (!LADOS.includes(d.lado as Lado)) faltas.push("lado: falta o no es uno de la lista");
  if (!("pestana" in d) || (d.pestana !== null && !(String(d.pestana) in PESTANAS)))
    faltas.push("pestana: falta (null si no tiene fila) o no es una de la lista");
  if (!ANCHOS.includes(d.ancho as AnchoDeLaPagina))
    faltas.push("ancho: falta o no es uno de la lista");
  if (d.portada !== undefined) {
    const p = (typeof d.portada === "object" && d.portada !== null ? d.portada : {}) as Record<
      string,
      unknown
    >;
    if (typeof p.titulo !== "string" || typeof p.bajada !== "string")
      faltas.push("portada: le falta la clave de su título o de su bajada");
    if (p.antetitulo !== undefined && typeof p.antetitulo !== "string")
      faltas.push("portada: la clave de su rótulo no es un texto");
  }
  return faltas;
}

/** Lo que el menú necesita saber de quien mira. */
export interface Quien {
  readonly entro: boolean;
  readonly tieneNegocio: boolean;
  /** Su papel le deja ver Su equipo. */
  readonly veSuEquipo: boolean;
  /** Su papel le deja publicar avisos. */
  readonly publica: boolean;
  /** Su rol en el equipo de Coddvisor le deja revisar avisos. */
  readonly revisaAvisos: boolean;
}

export const VISITA: Quien = {
  entro: false,
  tieneNegocio: false,
  veSuEquipo: false,
  publica: false,
  revisaAvisos: false,
};

/** La acción de la cabecera, secundaria (EX-10). */
export interface AccionDelMenu {
  readonly href: string;
  /** La clave de su texto. */
  readonly texto: string;
  /** Su ícono, por nombre: quien lo dibuja no adivina por la ruta. */
  readonly icono: "mas" | "entrar";
}

const ACCIONES = {
  publicar: { href: "/avisos/nuevo", texto: "talento.menu.publicar", icono: "mas" },
  entrar: { href: "/entrar", texto: "talento.menu.entrar", icono: "entrar" },
} as const satisfies Readonly<Record<string, AccionDelMenu>>;

/** Una vuelta al otro lado, en el menú de la cuenta: «Ir a mi negocio» o «Buscar trabajo». */
export interface OtroLado {
  readonly href: string;
  /** La clave de su texto. */
  readonly texto: string;
  /** Su ícono, por nombre. */
  readonly icono: "buscar" | "tienda";
}

const BUSCAR_TRABAJO: OtroLado = {
  href: "/",
  texto: "talento.menu.buscar_trabajo",
  icono: "buscar",
};
const IR_A_MI_NEGOCIO: OtroLado = {
  href: "/avisos",
  texto: "talento.menu.ir_a_mi_negocio",
  icono: "tienda",
};

/** A dónde más lleva el menú de la cuenta, según el lado donde está. */
function otrosLadosDe(lado: LadoConMenu, quien: Quien): readonly OtroLado[] {
  if (!quien.entro) return [];
  if (lado === "negocio") return [BUSCAR_TRABAJO];
  const alNegocio = quien.tieneNegocio ? [IR_A_MI_NEGOCIO] : [];
  return lado === "equipo" ? [BUSCAR_TRABAJO, ...alNegocio] : alNegocio;
}

export interface PestanaDelMenu extends Pestana {
  readonly clave: ClaveDePestana;
  readonly marcada: boolean;
}

export interface MenuDeLaPagina {
  /** El lado cuyo menú se ve. */
  readonly lado: LadoConMenu;
  readonly pestanas: readonly PestanaDelMenu[];
  readonly accion: AccionDelMenu | null;
  /** Lo que el menú de la cuenta ofrece para pasar al otro lado. */
  readonly otrosLados: readonly OtroLado[];
}

/** El lado cuyo menú ve esta persona en una página de este lado. */
export function ladoDelMenu(lado: Lado, quien: Quien): LadoConMenu {
  if (lado === "negocio" && quien.tieneNegocio) return "negocio";
  if (lado === "equipo" && quien.revisaAvisos) return "equipo";
  return "persona";
}

function clavesDe(lado: LadoConMenu, quien: Quien): readonly ClaveDePestana[] {
  if (lado === "negocio") return quien.veSuEquipo ? ["mis_avisos", "su_equipo"] : ["mis_avisos"];
  if (lado === "equipo") return ["revision"];
  return quien.entro ? ["avisos", "mis_postulaciones"] : ["avisos", "para_negocios"];
}

function accionDe(lado: LadoConMenu, quien: Quien): AccionDelMenu | null {
  if (lado === "persona") return quien.entro ? null : ACCIONES.entrar;
  return lado === "negocio" && quien.publica ? ACCIONES.publicar : null;
}

/** El menú de una página, con su pestaña marcada: una sola, o ninguna si la página no tiene fila. */
export function menuDeLaRuta(datos: DatosDeLaRuta, quien: Quien): MenuDeLaPagina {
  const lado = ladoDelMenu(datos.lado, quien);
  return {
    lado,
    pestanas: clavesDe(lado, quien).map((clave) => ({
      ...PESTANAS[clave],
      clave,
      marcada: clave === datos.pestana,
    })),
    accion: accionDe(lado, quien),
    otrosLados: otrosLadosDe(lado, quien),
  };
}
