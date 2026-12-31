// Los planes del negocio que usan varias pantallas (RF-TAL-62, R55): lo que carga su página y cuántas postulaciones deja
// abrir por día el suyo. Lo que trae un plan son derechos de la base (RF-PLA-02): aquí nadie pregunta por su nombre.
// Lo usa también una ruta de la primera bajada: sin los textos del negocio, que viajan aparte (RF-TAL-27).
import type { Catalogos, PlanesDelNegocio, PublicacionesDelMes } from "@coddvisor/empleo/contratos";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { pedir } from "./cliente.ts";

export type Plan = PlanesDelNegocio["planes"][number];

export const RUTA_DE_LOS_PLANES = "/negocio/planes";

/** El derecho que se dice en grande, donde la maqueta ponía el precio. */
export const PUBLICACIONES_AL_MES = "talento.publicaciones_al_mes";
const LECTURAS_AL_DIA = "talento.lecturas_al_dia";

/**
 * Cómo se dice cada derecho: su fila en la tabla y lo que trae un plan, con uno y con varios. Los que trae cada plan y
 * su orden los da el servidor; el que no está aquí no se muestra, porque la pantalla no sabría qué decir de él.
 */
export const TEXTOS_DEL_DERECHO: Readonly<
  Record<string, { readonly fila: string; readonly una: string; readonly varias: string }>
> = {
  "identidad.integrantes_por_negocio": {
    fila: "talento.planes.fila.personas",
    una: "talento.planes.trae.personas.una",
    varias: "talento.planes.trae.personas.varias",
  },
  "talento.opciones_por_aviso": {
    fila: "talento.planes.fila.formas",
    una: "talento.planes.trae.formas.una",
    varias: "talento.planes.trae.formas.varias",
  },
  [LECTURAS_AL_DIA]: {
    fila: "talento.planes.fila.postulaciones",
    una: "talento.planes.trae.postulaciones.una",
    varias: "talento.planes.trae.postulaciones.varias",
  },
  "talento.dias_publicado": {
    fila: "talento.planes.fila.dias",
    una: "talento.planes.trae.dias.una",
    varias: "talento.planes.trae.dias.varias",
  },
  [PUBLICACIONES_AL_MES]: {
    fila: "talento.planes.fila.publicaciones",
    una: "talento.planes.trae.publicaciones.una",
    varias: "talento.planes.trae.publicaciones.varias",
  },
};

/** El asunto del mensaje que pide otro plan (RF-TAL-47): no se elige en «Escríbanos». */
export const OTRO_PLAN = "otro_plan";

export interface LoCargadoDeLosPlanes {
  readonly cuenta: Pick<CuentaActual, "id" | "correo">;
  readonly planes: readonly Plan[];
  /** Para qué negocio se pide: quien le escribe a Coddvisor puede tener varios. */
  readonly negocio: string;
  /** Lo que usó este mes, o null si no se pudo leer: se dice, y nunca con un cero. */
  readonly uso: PublicacionesDelMes | null;
  readonly escribanos: Catalogos["escribanos"] | null;
}

/** Cuánto trae de un derecho, o null si no lo tiene. */
export const cuantoTrae = (plan: Plan | undefined, derecho: string): number | null =>
  plan?.trae.find((t) => t.derecho === derecho)?.cuanto ?? null;

/** Cuántas postulaciones deja abrir por día su plan; null si no se sabe. A quien no publica, el servidor no se lo dice. */
export async function abrePorDia(): Promise<number | null> {
  const r = await pedir<PlanesDelNegocio>("/api/talento/negocio/planes");
  return r.ok
    ? cuantoTrae(
        r.datos.planes.find((p) => p.esElSuyo),
        LECTURAS_AL_DIA,
      )
    : null;
}
