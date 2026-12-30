// El camino de una postulación (R12, T48): las cuatro etapas de Talento, cuál
// es la de ahora y cuáles ya pasaron. Mis postulaciones lo muestra compacto, en
// cada fila; Una postulación, con sus hitos y lo que dice cada uno.
//
// Una postulación que ya terminó (el negocio respondió, la persona la retiró o
// se borraron sus datos) no lleva camino: la pantalla dice lo que pasó.
import type { SituacionDeEntrevista, SituacionDePostulacion } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/cuenta";
import { type EstadoDelPaso, LineaDeTiempo } from "@coddvisor/ui-web";
import type { ReactNode } from "react";

/** Las etapas, en el orden en que se recorren. */
export const ETAPAS = ["enviada", "le_interesa", "entrevista", "respuesta"] as const;
export type Etapa = (typeof ETAPAS)[number];

/** Lo que el camino necesita saber de una postulación. */
export interface PostulacionEnCamino {
  readonly situacion: SituacionDePostulacion;
  /**
   * En qué va su última entrevista, o null si no tiene. La lista de la persona
   * no la trae: sin ella, el camino dice hasta donde se sabe.
   */
  readonly entrevista?: SituacionDeEntrevista | null | undefined;
}

/** La etapa de ahora, o null si la postulación ya terminó y no lleva camino. */
export function etapaDeHoy({ situacion, entrevista }: PostulacionEnCamino): Etapa | null {
  if (situacion === "enviada") return "enviada";
  if (situacion !== "me_interesa") return null;
  // Una entrevista cancelada, o con sus datos borrados, no cuenta: sigue en «le interesa».
  if (!entrevista || entrevista === "cancelada" || entrevista === "olvidada") return "le_interesa";
  // Cuando la entrevista ya fue, lo que la persona espera es la respuesta.
  return entrevista === "realizada" ? "respuesta" : "entrevista";
}

export interface PasoDelCamino {
  readonly etapa: Etapa;
  readonly estado: EstadoDelPaso;
}

/** Cada etapa con su estado: lo de antes de la de ahora ya está hecho. */
export function pasosDelCamino(p: PostulacionEnCamino): readonly PasoDelCamino[] | null {
  const hoy = etapaDeHoy(p);
  if (hoy === null) return null;
  const k = ETAPAS.indexOf(hoy);
  return ETAPAS.map((etapa, i) => ({
    etapa,
    estado: i < k ? "hecho" : i === k ? "actual" : "pendiente",
  }));
}

const NOMBRE: Readonly<Record<Etapa, string>> = {
  enviada: "talento.camino.etapa.enviada",
  le_interesa: "talento.camino.etapa.le_interesa",
  entrevista: "talento.camino.etapa.entrevista",
  respuesta: "talento.camino.etapa.respuesta",
};

/**
 * El camino dibujado. `compacto` deja solo los puntos y se anuncia con el paso
 * de ahora. `detalles` es lo que dice cada hito debajo de su nombre (cuándo se
 * envió, el día de la entrevista). No dibuja nada si la postulación ya terminó.
 */
export function Camino({
  postulacion,
  compacto = false,
  detalles,
}: {
  readonly postulacion: PostulacionEnCamino;
  readonly compacto?: boolean;
  readonly detalles?: Readonly<Partial<Record<Etapa, ReactNode>>>;
}) {
  const pasos = pasosDelCamino(postulacion);
  if (pasos === null) return null;
  const n = pasos.findIndex((p) => p.estado === "actual");
  const hoy = pasos[n] as PasoDelCamino;
  return (
    <LineaDeTiempo
      compacta={compacto}
      nombre={
        compacto
          ? texto("talento.camino.resumen", {
              paso: String(n + 1),
              pasos: String(pasos.length),
              etapa: texto(NOMBRE[hoy.etapa]),
            })
          : texto("talento.camino.titulo")
      }
      estados={{
        hecho: texto("talento.camino.estado.hecho"),
        actual: texto("talento.camino.estado.actual"),
        pendiente: texto("talento.camino.estado.pendiente"),
      }}
      pasos={pasos.map((p) => ({
        titulo: texto(NOMBRE[p.etapa]),
        detalle: detalles?.[p.etapa],
        estado: p.estado,
      }))}
    />
  );
}
