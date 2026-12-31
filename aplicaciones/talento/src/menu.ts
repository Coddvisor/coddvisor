// El menú de cada página (EX-26, R12 decisión 7). Cada ruta declara en su `staticData` su lado (quien busca
// trabajo, el negocio, el equipo de Coddvisor o ninguno), su pestaña y su ancho; de ahí sale el menú que
// recibe el Marco: las pestañas del lado, cuál va marcada y la acción de la cabecera. Aquí no hay React ni
// textos escritos: las pestañas dicen la clave de su texto en el catálogo, y quien arma el Marco la lee.
//
// - Cada quien ve el menú de su lado solo si lo tiene: el del negocio, con un negocio; el del equipo, con un rol
//   que deja ver las cifras o revisar avisos, y solo con esas filas. Si no, ve el de quien busca trabajo, que es el de la visita.
// - Los dos lados no se juntan (RF-TAL-59, R52): el menú de la cuenta lleva solo lo del suyo. Quien tiene un
//   negocio está de ese lado también en lo que no es de ninguno (Mi cuenta, la invitación) o vale para los dos (la
//   portada, un aviso), salvo que haya pasado a buscar trabajo en esta pestaña (lado-elegido.ts).
// - La pestaña de una ruta es la de su fila, o ninguna si la página no tiene fila: Publicar y cambiar un
//   aviso son parte de Mis avisos, y Mi perfil no tiene fila.
import type { PropsDeLaPagina } from "@coddvisor/ui-web";

/** De quién es una página. «Ninguno»: de nadie en particular; muestra el lado donde está quien mira. */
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
  /** En el celular no va en la barra de abajo, que ya está llena: es una fila del menú de la cuenta. */
  readonly soloEnLaComputadora?: true;
}

export const PESTANAS = {
  avisos: { lado: "persona", href: "/", texto: "talento.menu.avisos" },
  para_negocios: { lado: "persona", href: "/para-negocios", texto: "talento.menu.para_negocios" },
  mis_postulaciones: {
    lado: "persona",
    href: "/mis-postulaciones",
    texto: "talento.mis_postulaciones.titulo",
  },
  inicio: { lado: "negocio", href: "/negocio/inicio", texto: "talento.inicio_del_negocio.titulo" },
  mis_avisos: { lado: "negocio", href: "/avisos", texto: "talento.avisos.titulo" },
  postulantes: { lado: "negocio", href: "/postulantes", texto: "talento.postulantes.titulo" },
  planes: {
    lado: "negocio",
    href: "/negocio/planes",
    texto: "talento.planes.titulo",
    soloEnLaComputadora: true,
  },
  cifras: { lado: "equipo", href: "/equipo/cifras", texto: "talento.cifras.titulo" },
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
   * Su pestaña es de quien busca trabajo, pero también la mira un negocio (la portada, un aviso): no le cambia el
   * lado a quien tiene uno (RF-TAL-59).
   */
  readonly valeParaLosDos?: true;
  /**
   * La página pone ella misma su portada oscura, con sus datos (el nombre de la persona, el puesto), y
   * debajo su Pagina: la raíz no la envuelve (R36). Va también en las rutas hijas que se ven dentro de ella.
   * Su ancho es «ancha»: el de la cabecera y la portada, para que todo empiece en el mismo borde.
   */
  readonly portada?: true;
  /**
   * Se ve sin saber todavía quién mira (la portada, EX-20): la raíz no espera la cuenta, y mientras llega el
   * menú solo lleva lo que vale para todos.
   */
  readonly sinEsperarLaCuenta?: true;
  /**
   * Ella misma dice que entró otra cuenta en otra pestaña (el perfil, el registro de un negocio): no se esconde
   * mientras llega lo suyo, y lo escrito sigue ahí si la cuenta es la misma.
   */
  readonly diceSiCambio?: boolean;
  /**
   * Cargarla abre los datos de una persona y queda anotado quién los abrió (RF-TAL-10): si cambia quién mira, no se
   * vuelve a cargar a nombre de la otra cuenta, y en su lugar queda esta dirección, con los datos de la suya.
   */
  readonly siCambiaQuienMira?: "/avisos" | "/avisos/$id/postulaciones";
}

declare module "@tanstack/react-router" {
  // Los tres, en toda ruta: lo vigila menu.test.ts.
  interface StaticDataRouteOption extends DatosDeLaRuta {}
}

/**
 * Las páginas que se abren sin cuenta: llegan enteras con la primera bajada (RF-TAL-27), porque son las que abre quien
 * llega de un enlace y partirlas haría esperar dos archivos, uno detrás del otro. Toda ruta que no está aquí baja su
 * pantalla en su propio archivo, al abrirla (archivo-aparte.ts): lo vigila menu.test.ts. Si una de estas
 * crece mucho, se parte también y se quita de aquí.
 */
export const RUTAS_SIN_CUENTA = [
  "/",
  "/entrar",
  "/para-negocios",
  "/invitacion",
  "/aviso/$direccion",
  "/trabajos/$id",
] as const;

/** Lo que falta o está mal en lo que una ruta declara; vacío si está completo. */
export function faltasDeLaRuta(datos: unknown): string[] {
  const d = (typeof datos === "object" && datos !== null ? datos : {}) as Record<string, unknown>;
  const faltas: string[] = [];
  if (!LADOS.includes(d.lado as Lado)) faltas.push("lado: falta o no es uno de la lista");
  if (!("pestana" in d) || (d.pestana !== null && !(String(d.pestana) in PESTANAS)))
    faltas.push("pestana: falta (null si no tiene fila) o no es una de la lista");
  if (!ANCHOS.includes(d.ancho as AnchoDeLaPagina))
    faltas.push("ancho: falta o no es uno de la lista");
  if (d.portada !== undefined && d.portada !== true)
    faltas.push(
      "portada: solo dice que la página la pone (true); el título y los datos van en la página",
    );
  if (d.portada === true && d.ancho !== "ancha")
    faltas.push("ancho: una página con portada va en la ancha, que empieza donde la portada");
  return faltas;
}

/** Lo que el menú necesita saber de quien mira. */
export interface Quien {
  readonly entro: boolean;
  readonly tieneNegocio: boolean;
  /** Su papel le deja ver Su equipo. */
  readonly veSuEquipo: boolean;
  /** Su papel le deja revisar postulantes, en algún local (RF-TAL-18). */
  readonly revisaPostulantes: boolean;
  /** Su papel le deja publicar avisos. */
  readonly publica: boolean;
  /** Su rol en el equipo de Coddvisor le deja revisar avisos. */
  readonly revisaAvisos: boolean;
  /** Su rol en el equipo de Coddvisor le deja ver las cifras. */
  readonly veCifras: boolean;
}

export const VISITA: Quien = {
  entro: false,
  tieneNegocio: false,
  veSuEquipo: false,
  revisaPostulantes: false,
  publica: false,
  revisaAvisos: false,
  veCifras: false,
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

/** Una fila del menú de la cuenta. */
export interface FilaDeLaCuenta {
  readonly href: string;
  /** La clave de su texto. */
  readonly texto: string;
  /** Su ícono, por nombre. */
  readonly icono: "usuario" | "ajustes" | "tienda" | "usuarios" | "lista" | "buscar";
  /** En la computadora no sale: ahí es una pestaña (EX-22). */
  readonly soloEnElCelular?: true;
  /** Tocarla pasa a quien tiene negocio al otro lado: la página a la que lleva vale para los dos. */
  readonly pasaA?: "persona";
}

const FILAS = {
  mi_perfil: { href: "/perfil", texto: "talento.menu.mi_perfil", icono: "usuario" },
  mi_cuenta: { href: "/cuenta", texto: "talento.menu.mi_cuenta", icono: "ajustes" },
  mi_negocio: { href: "/negocio", texto: "talento.negocio.titulo", icono: "tienda" },
  su_equipo: { href: "/negocio/equipo", texto: "talento.integrantes.titulo", icono: "usuarios" },
  planes: {
    href: PESTANAS.planes.href,
    texto: PESTANAS.planes.texto,
    icono: "lista",
    soloEnElCelular: true,
  },
} as const satisfies Readonly<Record<string, FilaDeLaCuenta>>;

/** A dónde lleva el logo en cada lado: su primera página. */
const INICIOS = {
  persona: "/",
  negocio: PESTANAS.inicio.href,
  equipo: "/",
} as const satisfies Readonly<Record<LadoConMenu, string>>;

/** El paso de un lado al otro: solo en Mi cuenta, para quien tiene negocio, y en el menú del equipo de Coddvisor. */
export const PASOS = {
  persona: {
    href: INICIOS.persona,
    texto: "talento.menu.buscar_trabajo",
    icono: "buscar",
    pasaA: "persona",
  },
  negocio: { href: INICIOS.negocio, texto: "talento.menu.ir_a_mi_negocio", icono: "tienda" },
} as const satisfies Readonly<Record<string, FilaDeLaCuenta>>;

/** Los grupos del menú de la cuenta, con una línea entre uno y otro. «Salir» va siempre al final (raiz.tsx). */
function cuentaDe(lado: LadoConMenu, quien: Quien): readonly (readonly FilaDeLaCuenta[])[] {
  if (!quien.entro) return [];
  if (lado === "negocio")
    return [
      [
        FILAS.mi_negocio,
        ...(quien.veSuEquipo ? [FILAS.su_equipo] : []),
        ...(quien.publica ? [FILAS.planes] : []),
        FILAS.mi_cuenta,
      ],
    ];
  const suyo = [FILAS.mi_perfil, FILAS.mi_cuenta];
  if (lado === "persona") return [suyo];
  return [suyo, [PASOS.persona, ...(quien.tieneNegocio ? [PASOS.negocio] : [])]];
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
  /** Lo que lleva el menú de la cuenta, por grupos; vacío sin cuenta. */
  readonly cuenta: readonly (readonly FilaDeLaCuenta[])[];
  /** A dónde lleva el logo. */
  readonly inicio: string;
  /**
   * Si lleva la campana de Novedades (RF-TAL-63). El lado del negocio la recibe con la segunda solicitud de R56; la
   * visita y las páginas del equipo de Coddvisor no la tienen.
   */
  readonly campana: boolean;
  /** Los sitios que la barra de abajo guarda hasta saber quién mira, para que nada salte; 0 si ya se sabe. */
  readonly porLlegar: number;
}

/** El lado de una página, si ella lo decide. */
type LadoDeLaRuta = Pick<DatosDeLaRuta, "lado" | "valeParaLosDos">;

/** El lado que una página le deja puesto a quien tiene un negocio, o null si conserva el que había. */
export function ladoQuePone(datos: LadoDeLaRuta, quien: Quien): "persona" | "negocio" | null {
  if (!quien.tieneNegocio || datos.valeParaLosDos) return null;
  return datos.lado === "persona" || datos.lado === "negocio" ? datos.lado : null;
}

/** El lado cuyo menú ve esta persona en esta página; `buscaTrabajo` si tiene negocio y pasó al otro lado. */
export function ladoDelMenu(datos: LadoDeLaRuta, quien: Quien, buscaTrabajo: boolean): LadoConMenu {
  if (datos.lado === "equipo" && (quien.revisaAvisos || quien.veCifras)) return "equipo";
  if (!quien.tieneNegocio) return "persona";
  return ladoQuePone(datos, quien) ?? (buscaTrabajo ? "persona" : "negocio");
}

function clavesDe(lado: LadoConMenu, quien: Quien): readonly ClaveDePestana[] {
  if (lado === "negocio")
    return [
      "inicio",
      "mis_avisos",
      ...(quien.revisaPostulantes ? (["postulantes"] as const) : []),
      // Lo usado y lo que trae su plan son de quien publica (RF-TAL-62).
      ...(quien.publica ? (["planes"] as const) : []),
    ];
  if (lado === "equipo")
    return [
      ...(quien.veCifras ? (["cifras"] as const) : []),
      ...(quien.revisaAvisos ? (["revision"] as const) : []),
    ];
  return quien.entro ? ["avisos", "mis_postulaciones"] : ["avisos", "para_negocios"];
}

function accionDe(lado: LadoConMenu, quien: Quien): AccionDelMenu | null {
  if (lado === "persona") return quien.entro ? null : ACCIONES.entrar;
  return lado === "negocio" && quien.publica ? ACCIONES.publicar : null;
}

/**
 * Mientras no se sabe quién mira: Avisos vale para todos. La otra pestaña y «Entrar» o «Cuenta» dependen de la
 * cuenta; quien entró, quien no y quien publica avisos y no revisa postulantes tienen los mismos lugares, así que se
 * guardan. Solo a quien revisa postulantes en su negocio le aparece uno más al llegar su cuenta (R51, a la vista): Inicio.
 */
const SIN_SABER_QUIEN = { claves: ["avisos"], porLlegar: 2 } as const;

/**
 * El menú de una página, con su pestaña marcada: una sola, o ninguna si la página no tiene fila. Con `quien` en
 * null todavía no se sabe quién mira: no se ofrece entrar a quien quizá ya entró, ni al revés.
 */
export function menuDeLaRuta(
  datos: DatosDeLaRuta,
  quien: Quien | null,
  buscaTrabajo = false,
): MenuDeLaPagina {
  const lado = quien ? ladoDelMenu(datos, quien, buscaTrabajo) : "persona";
  const claves = quien ? clavesDe(lado, quien) : SIN_SABER_QUIEN.claves;
  return {
    lado,
    pestanas: claves.map((clave) => ({
      ...PESTANAS[clave],
      clave,
      marcada: clave === datos.pestana,
    })),
    accion: quien ? accionDe(lado, quien) : null,
    cuenta: quien ? cuentaDe(lado, quien) : [],
    inicio: INICIOS[lado],
    campana: quien?.entro === true && lado === "persona",
    porLlegar: quien ? 0 : SIN_SABER_QUIEN.porLlegar,
  };
}
