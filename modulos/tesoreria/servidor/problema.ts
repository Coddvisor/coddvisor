// Un error de tesorería como problem+json con la clave de su texto. El código
// de la base (CVxxx) se traduce aquí; su mensaje nunca sale.
import type { ProblemaDeTesoreria } from "../contratos/problema.ts";

export interface Fallo {
  readonly status: 400 | 401 | 403 | 404 | 409 | 503;
  readonly clave: string;
}
export const SIN_SESION: Fallo = { status: 401, clave: "identidad.errores.sin_sesion" };
export const NO_ENCONTRADO: Fallo = { status: 404, clave: "identidad.errores.no_encontrado" };
export const OTRO_NEGOCIO: Fallo = {
  status: 409,
  clave: "identidad.errores.otro_negocio_activo",
};
export const DATOS_INVALIDOS: Fallo = { status: 400, clave: "identidad.errores.datos_invalidos" };

export function respuesta({ status, clave }: Fallo): Response {
  const cuerpo: ProblemaDeTesoreria = { type: "about:blank", title: clave, status, clave };
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "content-type": "application/problem+json" },
  });
}

/** El fallo de un error de la base, o null si es del servidor (500). */
export function falloDeLaBase(e: unknown): Fallo | null {
  const { code, detail } = e as { code?: unknown; detail?: unknown };
  switch (code) {
    case "CV043":
      return { status: 404, clave: "tesoreria.errores.medio_no_esta" };
    case "CV090":
      return NO_ENCONTRADO;
    case "CV044":
      return { status: 403, clave: "identidad.errores.sin_permiso" };
    case "CV051":
      return { status: 409, clave: "identidad.errores.operacion_repetida" };
    case "CV057":
      return { status: 409, clave: "tesoreria.errores.medios_cambiaron" };
    case "CV125":
      return { status: 409, clave: "tesoreria.errores.sin_medios" };
    case "CV120":
      return {
        status: 400,
        clave:
          detail === "largo" ? "tesoreria.errores.nombre_largo" : "tesoreria.errores.nombre_vacio",
      };
    case "CV121":
      return { status: 409, clave: "tesoreria.errores.nombre_repetido" };
    case "CV122":
      return { status: 409, clave: "tesoreria.errores.medio_siempre_esta" };
    case "CV123":
      return { status: 409, clave: "tesoreria.errores.medio_usado" };
    // La contabilidad de cada pago (RF-CON-01). El pago y su asiento se guardan
    // juntos: con cualquiera de estos, no quedó nada.
    case "CV150":
      return { status: 503, clave: "contabilidad.errores.no_cuadra" };
    case "CV151":
      return { status: 409, clave: "contabilidad.errores.sin_regla" };
    case "CV152":
      return { status: 409, clave: "contabilidad.errores.sin_cuenta" };
    case "CV153":
      return NO_ENCONTRADO;
    case "CV154":
      return { status: 409, clave: "contabilidad.errores.otro_monto" };
    case "CV155":
      return DATOS_INVALIDOS;
    case "CV156":
      return { status: 400, clave: "contabilidad.errores.anulacion_antes" };
    // El nombre de un proveedor (terceros): su texto no lleva el nombre.
    case "CV160":
      return { status: 400, clave: "tesoreria.pago.errores.proveedor" };
    case "22003":
    case "22021":
    case "22023":
    case "22004":
    case "22P02":
      return DATOS_INVALIDOS;
    case "CV055":
    case "40P01":
    case "55P03":
    case "40001":
      // Se cruzó con otra operación: nada quedó a medias y se repite con el mismo op_id.
      return { status: 503, clave: "identidad.errores.intente_de_nuevo" };
    default:
      return null;
  }
}
