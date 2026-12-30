// El contador de visitas del navegador (RF-TAL-24; R13, fila O y decisión 2).
// Después de pintar cada página, manda al servidor su tipo (portada, aviso…),
// de dónde llegó y la marca del enlace, si la trae. Nunca quién visita; y con la
// visita, tampoco qué aviso. No usa cookies ni guarda nada en el navegador.
//
// No cuenta una recarga, volver atrás o adelante, un navegador manejado por
// un programa ni el panel del equipo. El servidor descarta además los robots
// que se reconocen por su navegador y lo que no viene de la web real.
//
// Si lo que se abrió es un aviso, manda además una vista de ese aviso (RF-TAL-61), que solo lee su negocio. Va en otro
// pedido, sin nada más que el aviso: juntos, el aviso, el origen y el equipo señalarían a alguien. Se cuenta igual que
// la visita, y no cuenta quien está del lado de un negocio: eso lo sabe la web, y el servidor nunca se entera.
//
// Manda con fetch y keepalive, no con sendBeacon: la ruta recibe JSON, y
// sendBeacon no manda ese tipo sin una consulta previa del navegador. Si mandar
// falla, la página ya se vio y sigue igual.
import type { AnotarVisita } from "@coddvisor/empleo/contratos";

/** Cómo se llegó a la página. */
export type Navegacion = "nueva" | "recarga" | "atras_o_adelante";

/** Lo que el contador sabe de una apertura de página. */
export interface Apertura {
  /** La ruta de la página, sin la búsqueda (location.pathname). */
  readonly ruta: string;
  /** La búsqueda de la dirección (location.search), de donde sale la marca. */
  readonly busqueda: string;
  /** La página de donde llegó (document.referrer), o vacío. */
  readonly referente: string;
  readonly navegacion: Navegacion;
  /** Si el navegador lo maneja un programa (navigator.webdriver). */
  readonly automatizado: boolean;
}

/**
 * Las páginas que no se cuentan: el panel del equipo no es una visita a
 * Talento. Sin distinguir mayúsculas, como el enrutador: /Equipo es el panel.
 */
const SIN_CONTAR = [/^\/equipo(\/|$)/i];

/**
 * El tipo de página, de empleo.tipo_de_pagina, por su ruta. Lo que no está
 * aquí va como «otra», que es el resto del catálogo.
 */
const TIPOS: readonly (readonly [RegExp, string])[] = [
  [/^\/$/, "portada"],
  [/^\/para-negocios$/, "para_negocios"],
  [/^\/trabajos\/[^/]+$/, "aviso"],
  [/^\/aviso\/[^/]+$/, "aviso"],
  [/^\/avisos\/nuevo$/, "publicar_aviso"],
];

/**
 * De dónde llegó, solo el sitio (https://www.google.com): el servidor solo mira
 * el dominio, y el camino o la búsqueda pueden decir lo que buscaba la persona.
 */
function sitioDe(referente: string): string | null {
  try {
    const u = new URL(referente);
    if (u.origin !== "null") return u.origin;
    // Una app de Android (android-app://com.whatsapp/) no tiene origen: va su
    // esquema y su nombre, que el catálogo reconoce, sin nada más.
    return u.hostname ? `${u.protocol}//${u.hostname}` : null;
  } catch {
    return null;
  }
}

/** La marca del enlace (?de=cartel), si la trae y tiene la forma del catálogo. */
function marcaDe(busqueda: string): string | null {
  const de = new URLSearchParams(busqueda).get("de");
  return de && /^[a-z][a-z0-9_]{0,63}$/.test(de) ? de : null;
}

/** Lo que se manda por esta apertura, o null si no se cuenta. */
export function visitaDe(a: Apertura): AnotarVisita | null {
  if (a.automatizado || a.navegacion !== "nueva") return null;
  if (SIN_CONTAR.some((r) => r.test(a.ruta))) return null;
  // El aviso elegido al lado de la lista (/?aviso=…) es abrir un aviso, no volver a la portada.
  const ruta =
    a.ruta === "/" && new URLSearchParams(a.busqueda).has("aviso") ? "/trabajos/_" : a.ruta;
  const pagina = TIPOS.find(([r]) => r.test(ruta))?.[1] ?? "otra";
  return {
    pagina,
    referente: sitioDe(a.referente),
    marca: marcaDe(a.busqueda),
  };
}

/** Las direcciones que abren un aviso: su página, por identificador o por la dirección que se comparte. */
const DE_UN_AVISO = /^\/(?:trabajos|aviso)\/([^/]+)$/;
/** La forma de una referencia: un identificador o las palabras y el código. Lo demás no es un aviso. */
const REFERENCIA = /^[A-Za-z0-9-]{1,200}$/;

/** El aviso que se abrió, como lo dice la dirección, o null si no fue un aviso o la apertura no se cuenta. */
export function vistaDe(a: Apertura): string | null {
  if (visitaDe(a) === null) return null;
  const referencia =
    a.ruta === "/"
      ? new URLSearchParams(a.busqueda).get("aviso")
      : (DE_UN_AVISO.exec(a.ruta)?.[1] ?? null);
  return referencia !== null && REFERENCIA.test(referencia) ? referencia : null;
}

/** Lo que falta saber para contar una vista: de qué lado está quien mira, y a dónde se manda. */
export interface CuentaDeVistas {
  /** Si quien mira está del lado de un negocio. null: no se supo, y entonces no se cuenta. */
  readonly delLadoDeUnNegocio: () => Promise<boolean | null> | boolean | null;
  readonly enviar?: (referencia: string) => unknown | Promise<unknown>;
}

/** Manda la vista de un aviso, si se cuenta. Como la visita, lo que falle se traga. */
export async function contarVista(
  a: Apertura,
  { delLadoDeUnNegocio, enviar = enviarVistaAlServidor }: CuentaDeVistas,
): Promise<void> {
  const referencia = vistaDe(a);
  if (referencia === null) return;
  try {
    if ((await delLadoDeUnNegocio()) !== false) return;
    await enviar(referencia);
  } catch {
    // La página ya se vio: no hay nada que hacer.
  }
}

/** Manda la vista sin la cookie de la sesión ni la dirección de la página, igual que la visita. */
export function enviarVistaAlServidor(referencia: string): Promise<unknown> {
  return fetch(`/api/talento/publico/avisos/${referencia}/vista`, {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
}

/**
 * Manda la visita de esta apertura, si se cuenta. Lo que falle al mandar se
 * traga: contar nunca rompe ni cambia la página.
 */
export function contarVisita(
  a: Apertura,
  enviar: (v: AnotarVisita) => unknown | Promise<unknown>,
): void {
  const v = visitaDe(a);
  if (!v) return;
  try {
    const r = enviar(v);
    if (r instanceof Promise) r.catch(() => {});
  } catch {
    // La página ya se vio: no hay nada que hacer.
  }
}

/**
 * Manda una visita al servidor, sin esperar respuesta. Sin la cookie de la
 * sesión (diría quién visita) ni el Referer (diría qué aviso y qué búsqueda):
 * el cuerpo ya dice todo lo que se cuenta.
 */
export function enviarAlServidor(v: AnotarVisita): Promise<unknown> {
  return fetch("/api/talento/visitas", {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(v),
  });
}

/** Cómo se abrió la página al cargar, según el navegador. */
export function navegacionAlCargar(): Navegacion {
  const tipo = (
    performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
  )?.type;
  if (tipo === "reload") return "recarga";
  if (tipo === "back_forward") return "atras_o_adelante";
  return "nueva";
}

/** Después de pintar: el siguiente cuadro, y fuera del camino de la página. */
export function despuesDePintar(fn: () => void): void {
  requestAnimationFrame(() => setTimeout(fn, 0));
}

/** Lo que el contador necesita del enrutador: dónde está y cuándo cambia. */
interface Ubicacion {
  readonly pathname: string;
  readonly searchStr: string;
  readonly href: string;
  readonly state: { readonly __TSR_key?: string };
}
export interface EnrutadorQueSeCuenta {
  readonly state: { readonly resolvedLocation?: Ubicacion | undefined };
  readonly history: {
    subscribe(cb: (a: { action: { type: string } }) => void): () => void;
  };
  subscribe(evento: "onResolved", cb: (e: { toLocation: Ubicacion }) => void): () => void;
}

/** Si el aviso que está por abrirse es una vuelta, no otra vista (RF-TAL-61). */
let esUnaVuelta = false;

/**
 * La persona vuelve al aviso que ya había abierto, después de entrar o de completar su perfil para postular: esa
 * apertura no es otra vista. Lo dice la ruta de vuelta, porque su dirección ya no lo dice al terminar de abrir.
 */
export function laVistaQueSigueEsUnaVuelta(): void {
  esUnaVuelta = true;
}

/** La última página contada: una página no se cuenta dos veces aunque el efecto corra dos. */
let ultimaContada: string | null = null;

/**
 * Sigue las páginas que se abren y cuenta cada una después de pintarla. La
 * primera, según cómo la abrió el navegador; las que siguen, según el
 * historial: ir a otra es nueva, atrás o adelante no se cuenta, y una
 * redirección (REPLACE) es la misma apertura que la redirigió. Devuelve cómo
 * dejar de seguir.
 */
export function seguirLasVisitas(
  router: EnrutadorQueSeCuenta,
  enviar: (v: AnotarVisita) => unknown = enviarAlServidor,
  /** Sin esto, no se cuentan las vistas de cada aviso. */
  vistas?: CuentaDeVistas,
): () => void {
  let navegacion: Navegacion = navegacionAlCargar();
  let referente = document.referrer;
  // Si la apertura de ahora ya se contó: una redirección (REPLACE) no la vuelve a contar.
  let aperturaContada = false;
  const contar = (u: Ubicacion) => {
    const clave = u.state.__TSR_key ?? u.href;
    if (clave === ultimaContada || aperturaContada) return;
    ultimaContada = clave;
    aperturaContada = true;
    const a: Apertura = {
      ruta: u.pathname,
      busqueda: u.searchStr,
      referente,
      navegacion,
      automatizado: navigator.webdriver === true,
    };
    const vuelta = esUnaVuelta;
    esUnaVuelta = false;
    despuesDePintar(() => {
      contarVisita(a, enviar);
      if (vistas && !vuelta) void contarVista(a, vistas);
    });
    // Lo que sigue llega desde esta misma página.
    referente = location.href;
  };
  const quitarHistoria = router.history.subscribe(({ action }) => {
    if (action.type === "REPLACE") return;
    navegacion = action.type === "PUSH" ? "nueva" : "atras_o_adelante";
    aperturaContada = false;
  });
  const quitarResueltas = router.subscribe("onResolved", ({ toLocation }) => contar(toLocation));
  if (router.state.resolvedLocation) contar(router.state.resolvedLocation);
  return () => {
    quitarHistoria();
    quitarResueltas();
  };
}
