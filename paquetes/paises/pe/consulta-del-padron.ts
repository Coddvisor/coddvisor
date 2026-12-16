// La consulta del RUC en el Perú (R9, T25; RF-TAL-04): el padrón de la SUNAT
// que la carga de cada día deja en la base. La forma de la respuesta es la del
// puerto ConsultaDeIdentificadorTributario de empleo, que el servidor conecta.
//
// Contrato:
// - Ningún RUC se da por bueno sin estar en el padrón: el que no está, o el mal
//   escrito, no existe.
// - Sin un padrón vigente responde null: publicar dice que no está disponible
//   y la revisión de fondo no pausa nada. Si la base falla, el error sube y
//   quien llama lo trata igual.
import type { ConsultaDelRuc, SituacionDelRuc } from "./consulta.ts";
import { ESTADOS_EN_PADRON, rucEnPadron } from "./padron.ts";
import { esDePersonaNatural } from "./ruc.ts";
import { PAIS } from "./semillas.ts";

/** Con qué preguntar a la base: una sentencia suelta, con los permisos de quien llama. */
export type PreguntarALaBase = (
  sql: string,
  params: readonly unknown[],
) => Promise<readonly unknown[]>;

const SITUACION_DE_LOS_BITS: Readonly<Record<number, SituacionDelRuc>> = {
  [ESTADOS_EN_PADRON.noExiste]: "no_existe",
  [ESTADOS_EN_PADRON.activoYHabido]: "activo_y_habido",
  [ESTADOS_EN_PADRON.noHabido]: "no_habido",
  [ESTADOS_EN_PADRON.deBaja]: "de_baja",
};

export function consultaDelPadron(preguntar: PreguntarALaBase): ConsultaDelRuc {
  return {
    async consultar(ruc) {
      const personaNatural = esDePersonaNatural(ruc);
      const donde = rucEnPadron(ruc);
      if (!donde) return { situacion: "no_existe", personaNatural };
      const [fila] = (await preguntar("select nucleo.situacion_en_padron($1, $2, $3) as bits", [
        PAIS,
        donde.tramo,
        donde.numero,
      ])) as readonly { bits: number | null }[];
      const situacion = SITUACION_DE_LOS_BITS[fila?.bits ?? -1];
      return situacion ? { situacion, personaNatural } : null;
    },
  };
}
