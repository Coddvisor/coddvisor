// La persona y el negocio de la pestaña (RNF-SEG-01; plan de «Entrar con
// Google», decisión 5). La sesión es de la computadora, no de la pestaña: si en
// otra pestaña cambió de negocio, o entró otra persona, lo que intenta la
// primera no tiene que caer donde no corresponde. Cada pestaña manda en qué
// persona y en qué negocio cree estar; si no son los de la sesión, 409, al leer
// y al guardar; si faltan, 400. Los encabezados solo comprueban: la persona y el
// negocio siguen saliendo de la sesión. Lo montan las dos aplicaciones: el
// sistema los exige; Talento compara solo si la pestaña los dice (soloSiLaDice,
// R24).
import type { MiddlewareHandler } from "hono";
import {
  CLAVE_DE_OTRA_PERSONA,
  CLAVE_DE_OTRO_NEGOCIO,
  ENCABEZADO_DE_LA_CUENTA,
  ENCABEZADO_DEL_NEGOCIO,
} from "../contratos/pestana.ts";
import { respuestaDeProblema } from "./problema.ts";

/** Una ruta, por su método (si falta, cualquiera) y su camino. */
export interface Ruta {
  readonly metodo?: string;
  readonly camino: RegExp;
}

export interface ReglasDeLaPestana {
  /** La sesión del pedido: la cuenta y el negocio activo. */
  readonly sesion: (
    headers: Headers,
  ) => Promise<{ readonly cuenta: string; readonly negocioActivo: string | null } | null>;
  /** Lo que no es de una persona ni de un negocio, o que la pestaña todavía no sabe: no pide nada. */
  readonly libres: readonly Ruta[];
  /** Lo que es de la persona y no de un negocio: pide solo la cuenta. */
  readonly deLaPersona: readonly Ruta[];
  /**
   * Verdadero donde la pestaña puede no decir quién es (Talento, plan de R24,
   * decisión 4): su web pide lo suyo a la vez que la cuenta, antes de saberlo.
   * Se compara lo que llega, y sin ningún encabezado se pasa sin leer la
   * sesión. Si falta, falso: los dos se exigen.
   */
  readonly soloSiLaDice?: boolean;
  /** Lo que no se deshace: la pestaña siempre dice quién es y en qué negocio está, también con soloSiLaDice. */
  readonly siempre?: readonly Ruta[];
}

/** Las rutas de identidad que no son de un negocio: entrar, la cuenta, elegir el negocio, una invitación. */
export const LIBRES_DE_IDENTIDAD: readonly Ruta[] = [
  { camino: /^\/api\/auth\// },
  { metodo: "GET", camino: /^\/api\/cuenta$/ },
  { camino: /^\/api\/(cuenta|equipo)\/segundo-paso(\/app)?$/ },
  { metodo: "GET", camino: /^\/api\/negocios$/ },
  { metodo: "POST", camino: /^\/api\/sesion\/negocio$/ },
  { camino: /^\/api\/invitaciones\/(ver|aceptar)$/ },
];

/**
 * Las rutas de identidad que son de la persona y no de un negocio: avisar que usó
 * su sesión, y ver dónde trabaja y dejarlo (RF-TAL-60).
 */
export const DE_LA_PERSONA_EN_IDENTIDAD: readonly Ruta[] = [
  { metodo: "POST", camino: /^\/api\/sesion\/uso$/ },
  { camino: /^\/api\/cuenta\/negocios(\/|$)/ },
];

/**
 * Las rutas de identidad que no se deshacen: borrar la dirección de los locales
 * (RF-TAL-16). Quien tiene dos negocios y repite el pedido después de cambiar de
 * negocio en otra pestaña borraría los del otro. Y dejar un negocio (RF-TAL-60).
 */
export const SIN_VUELTA_ATRAS_EN_IDENTIDAD: readonly Ruta[] = [
  { metodo: "POST", camino: /^\/api\/negocio\/locales\/olvidar$/ },
  // Para volver hace falta otra invitación: la pestaña de otra persona no lo deja por ella.
  { metodo: "POST", camino: /^\/api\/cuenta\/negocios\/[^/]+\/dejar$/ },
];

const coincide = (rutas: readonly Ruta[], metodo: string, camino: string) =>
  rutas.some((r) => (r.metodo === undefined || r.metodo === metodo) && r.camino.test(camino));

/**
 * Todo lo demás bajo /api es de un negocio y pide las dos cosas: falla cerrado
 * para una ruta nueva que nadie anotó.
 */
export function exigirLaPestana(reglas: ReglasDeLaPestana): MiddlewareHandler {
  return async (c, next) => {
    const camino = c.req.path;
    const metodo = c.req.method;
    if (
      !camino.startsWith("/api/") ||
      metodo === "OPTIONS" ||
      coincide(reglas.libres, metodo, camino)
    )
      return next();
    const pideNegocio = !coincide(reglas.deLaPersona, metodo, camino);
    const cuenta = c.req.header(ENCABEZADO_DE_LA_CUENTA) ?? "";
    const negocio = pideNegocio ? (c.req.header(ENCABEZADO_DEL_NEGOCIO) ?? "") : "";
    const soloSiLaDice =
      reglas.soloSiLaDice === true && !coincide(reglas.siempre ?? [], metodo, camino);
    if (soloSiLaDice && cuenta === "" && negocio === "") return next();
    // Sin sesión, la ruta responde lo suyo (401): no hay pestaña que comparar.
    const s = await reglas.sesion(c.req.raw.headers);
    if (s === null) return next();
    if (!soloSiLaDice && (cuenta === "" || (pideNegocio && negocio === "")))
      return respuestaDeProblema(400, "identidad.errores.pestana_sin_datos");
    if (cuenta !== "" && cuenta !== s.cuenta)
      return respuestaDeProblema(409, CLAVE_DE_OTRA_PERSONA);
    if (negocio !== "" && negocio !== s.negocioActivo)
      return respuestaDeProblema(409, CLAVE_DE_OTRO_NEGOCIO);
    return next();
  };
}
