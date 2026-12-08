// La consulta del RUC: si está activo y habido. La consulta real (el padrón de
// la SUNAT) llega cuando se decida dónde vive el padrón, que es condición para
// abrir (arquitectura/talento/propuestas/talento.md, lista para abrir). Mientras tanto
// el servidor usa la falsa, con RUC de prueba que nadie tiene.
//
// La forma de la respuesta es la del puerto ConsultaDeIdentificadorTributario
// de empleo, que el servidor conecta: empleo no importa este paquete.
import { esDePersonaNatural, esRucValido } from "./ruc.ts";

export type SituacionDelRuc = "activo_y_habido" | "no_habido" | "de_baja" | "no_existe";

export interface ResultadoDelRuc {
  readonly situacion: SituacionDelRuc;
  /** Verdadero en un RUC 10: no se muestra su número ni su nombre en lo público. */
  readonly personaNatural: boolean;
}

export interface ConsultaDelRuc {
  /** La situación del RUC, o null si la consulta no respondió. Nunca guarda la razón social de un RUC 10. */
  consultar(ruc: string): Promise<ResultadoDelRuc | null>;
}

/** RUC de prueba: válidos por su dígito, inventados, de nadie. */
export const RUC_DE_PRUEBA = {
  activo: "20123456786",
  otroActivo: "20600000013",
  noHabido: "20600000021",
  deBaja: "20600000030",
  personaNatural: "10123456781",
} as const;

/**
 * La consulta falsa: todo RUC válido está activo y habido, salvo los de prueba
 * que dicen otra cosa, o los que se le cambien con poner().
 */
export function consultaFalsaDelRuc(): ConsultaDelRuc & {
  poner(ruc: string, situacion: SituacionDelRuc): void;
  caida(sinRespuesta: boolean): void;
} {
  const situaciones = new Map<string, SituacionDelRuc>([
    [RUC_DE_PRUEBA.noHabido, "no_habido"],
    [RUC_DE_PRUEBA.deBaja, "de_baja"],
  ]);
  let sinRespuesta = false;
  return {
    async consultar(ruc) {
      if (sinRespuesta) return null;
      if (!esRucValido(ruc)) return { situacion: "no_existe", personaNatural: false };
      return {
        situacion: situaciones.get(ruc) ?? "activo_y_habido",
        personaNatural: esDePersonaNatural(ruc),
      };
    },
    poner(ruc, situacion) {
      situaciones.set(ruc, situacion);
    },
    caida(v) {
      sinRespuesta = v;
    },
  };
}
