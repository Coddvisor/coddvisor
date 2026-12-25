// Lo que comparten las rutas de empleo: cómo se describe una respuesta en el
// contrato, y cómo corre cada pedido en una transacción que abre el portero
// (la persona, el negocio activo o el equipo de Coddvisor). Los errores de la
// base salen traducidos a su clave; lo que no se reconoce es del servidor.
import { z } from "@hono/zod-openapi";
import { ProblemaDeEmpleo } from "../contratos/problema.ts";
import { type Fallo, falloDeLaBase, NO_ENCONTRADO, NO_ESTA_EN_EL_PANEL } from "./problema.ts";
import type {
  BaseDeEmpleo,
  LeerSesion,
  PorteroDeEmpleo,
  SesionDelPedido,
  Transaccion,
} from "./puertas.ts";

export const SIN_SESION: Fallo = { status: 403, clave: "talento.errores.sin_sesion" } as const;

/** Los valores de Sec-Fetch-Site de un pedido que nació en otra página (RF-TAL-25). */
const DE_OTRA_PAGINA: ReadonlySet<string> = new Set(["cross-site", "same-site"]);

export const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
export const problema = (description: string) => ({
  content: { "application/problem+json": { schema: ProblemaDeEmpleo } },
  description,
});
export const cuerpo = <T extends z.ZodType>(schema: T) => ({
  body: { content: { "application/json": { schema } }, required: true },
});
export const ConId = z.object({ id: z.uuid() });

/**
 * Cuántos avisos trae de una vez una lista del negocio con lo que lo espera: los
 * que cuenta empleo.lo_que_espera_al_negocio, que rechaza más (22023).
 */
export const AVISOS_POR_VEZ = 200;

/** Una fecha de la base como texto ISO, o null. */
export const fecha = (v: Date | string | null): string | null =>
  v === null ? null : new Date(v).toISOString();

export type EnContexto<T> = { ok: T } | { fallo: Fallo };

interface Dependencias {
  readonly base: BaseDeEmpleo;
  readonly portero: PorteroDeEmpleo;
  readonly sesion: LeerSesion;
  /**
   * La sesión para lo que pide un negocio: donde nadie lo elige en una pantalla,
   * con el único de la persona. Si falta, la misma de arriba.
   */
  readonly sesionConNegocio?: LeerSesion;
}

export function crearContextos(d: Dependencias) {
  /** Corre fn en una transacción después de abrir; traduce los errores de la base. */
  const correr = async <T>(
    leer: LeerSesion,
    headers: Headers,
    abrir: (tx: Transaccion, s: SesionDelPedido) => Promise<Fallo | null>,
    fn: (tx: Transaccion, s: SesionDelPedido) => Promise<T>,
  ): Promise<EnContexto<T>> => {
    // Un pedido que el navegador marca como venido de otra página (un enlace o
    // un formulario de otro sitio, o de otra dirección de Coddvisor, como
    // comunidad o app, que llega «same-site») no cuenta con la sesión: la
    // cookie Lax viaja en esa navegación, y algunas lecturas dejan huella
    // (quién leyó un caso, que el negocio vio los mensajes). La web de Talento
    // siempre pide desde su propio origen. Sin el encabezado (un navegador
    // viejo, la app del teléfono) todo sigue igual (RF-TAL-25).
    if (DE_OTRA_PAGINA.has(headers.get("sec-fetch-site") ?? "")) return { fallo: SIN_SESION };
    const s = await leer(headers);
    if (!s) return { fallo: SIN_SESION };
    try {
      return await d.base.enTransaccion(async (tx): Promise<EnContexto<T>> => {
        const fallo = await abrir(tx, s);
        if (fallo) return { fallo };
        return { ok: await fn(tx, s) };
      });
    } catch (e) {
      const fallo = falloDeLaBase(e);
      if (fallo) return { fallo };
      throw e;
    }
  };

  return {
    /** Con el negocio activo de la sesión; sin uno, o sin membresía vigente, 404. */
    conNegocio<T>(headers: Headers, fn: (tx: Transaccion) => Promise<T>) {
      return correr(
        d.sesionConNegocio ?? d.sesion,
        headers,
        async (tx, s) =>
          s.negocioActivo && (await d.portero.abrirNegocio(tx, s.cuenta, s.negocioActivo))
            ? null
            : NO_ENCONTRADO,
        (tx) => fn(tx),
      );
    },
    /**
     * Con la persona del equipo de Coddvisor, si en esta sesión dio su segundo
     * paso o entró hace poco con Google (R50): qué partes abre cada una lo dice
     * la base. Si no, 404, igual que a quien no es del equipo (R13, decisión 6):
     * el panel no dice qué existe. La pantalla sabe si falta el segundo paso
     * por /api/equipo/segundo-paso.
     */
    conEquipo<T>(headers: Headers, fn: (tx: Transaccion) => Promise<T>) {
      return correr(
        d.sesion,
        headers,
        async (tx, s) =>
          (await d.portero.abrirEquipo(tx, s.cuenta, s.sesion)) ? null : NO_ESTA_EN_EL_PANEL,
        (tx) => fn(tx),
      );
    },
    /** Con la persona de la sesión, sin negocio. Una cuenta que no está activa no entra. */
    conPersona<T>(headers: Headers, fn: (tx: Transaccion, cuenta: string) => Promise<T>) {
      return correr(
        d.sesion,
        headers,
        async (tx, s) => ((await d.portero.abrirPersona(tx, s.cuenta)) ? null : SIN_SESION),
        (tx, s) => fn(tx, s.cuenta),
      );
    },
  };
}
