// Lo que empleo necesita de afuera y no importa: la consulta del RUC la da el
// paquete del país, y la conecta el servidor (dependency-cruiser lo revisa).

import type { SITUACIONES_DEL_IDENTIFICADOR } from "./valores.ts";

export type SituacionDelIdentificador = (typeof SITUACIONES_DEL_IDENTIFICADOR)[number];

export interface ConsultaDeIdentificadorTributario {
  /** La situación del identificador, o null si la consulta no respondió. */
  consultar(
    identificador: string,
  ): Promise<{ situacion: SituacionDelIdentificador; personaNatural: boolean } | null>;
}

/** Cada país del negocio, con su consulta. Un país sin consulta no publica. */
export type ConsultasPorPais = Readonly<Record<string, ConsultaDeIdentificadorTributario>>;

/** Los trabajos de fondo de empleo. Sus datos son solo ids, nunca datos de una persona. */
export type NombreDeTrabajo =
  | "planear_revision_de_ruc"
  | "revisar_ruc"
  | "anonimizar_vencidos"
  | "medir_respuestas";

/**
 * La cola de los trabajos de fondo. empleo no sabe qué la implementa (hoy,
 * la cola de la base, en aplicaciones/servidor/src/trabajos.ts): solo encola.
 */
export interface ColaDeTrabajos {
  /**
   * Encola un trabajo con sus ids. Con unoPorClave, no encola otro mientras
   * uno con la misma clave espera, se reintenta o corre; en un trabajo con
   * claveFija, también uno a la vez: lo que encola de sí mismo mientras corre
   * entra al terminar.
   */
  encolar(
    nombre: NombreDeTrabajo,
    datos: Readonly<Record<string, string>>,
    opciones?: { readonly unoPorClave?: string },
  ): Promise<void>;
}

/**
 * El identificador tributario como lo revisa la regla de su país (RF-TAL-02):
 * limpio si pasa, o por qué no. El servidor lo conecta con la regla que usa
 * identidad al abrir un negocio; empleo no sabe de qué país es cada una.
 */
export type RevisarIdentificadorTributario = (
  paisCodigo: string,
  escrito: string,
) =>
  | { readonly pasa: true; readonly identificador: string }
  | { readonly pasa: false; readonly motivo: "mal_escrito" | "pais_sin_regla" };

/**
 * Si un identificador es de una persona natural, con la regla de su país y sin
 * consultar a nadie (RF-TAL-04): lleva su documento. Un país sin regla responde
 * que sí, porque mostrar menos es lo seguro.
 */
export type EsDePersonaNatural = (paisCodigo: string, identificador: string) => boolean;
