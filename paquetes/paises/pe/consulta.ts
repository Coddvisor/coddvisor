// La consulta del RUC: si está activo y habido. La consulta real (el padrón de
// la SUNAT) llega cuando se decida dónde vive el padrón, que es condición para
// abrir (arquitectura/talento/propuestas/talento.md, lista para abrir). Mientras tanto
// el servidor usa la falsa, con RUC de prueba que nadie tiene.
//
// La forma de la respuesta es la del puerto ConsultaDeIdentificadorTributario
// de empleo, que el servidor conecta: empleo no importa este paquete.
import { digitoDelRuc, esDePersonaNatural, esRucValido } from "./ruc.ts";

export type SituacionDelRuc = "activo_y_habido" | "no_habido" | "de_baja" | "no_existe";

export interface ResultadoDelRuc {
  readonly situacion: SituacionDelRuc;
  /** Verdadero en todo RUC que CLASES_DEL_RUC no marca como persona jurídica: no se muestra su número ni su nombre en lo público. */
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
 * Las familias de los RUC de prueba: los cuatro primeros números dicen el
 * estado que responde la consulta falsa. Ningún RUC real empieza así en las
 * pruebas: son inventados y de nadie.
 */
const FAMILIAS = {
  activo: "2091",
  noHabido: "2092",
  deBaja: "2093",
  personaNatural: "1091",
} as const;

export type FamiliaDeRuc = keyof typeof FAMILIAS;

const ESTADO_DE_LA_FAMILIA: Readonly<Record<string, SituacionDelRuc>> = {
  [FAMILIAS.noHabido]: "no_habido",
  [FAMILIAS.deBaja]: "de_baja",
};

// Un contador que empieza en un número al azar: cada llamada da un RUC nuevo
// en este proceso, y dos procesos casi nunca empiezan en el mismo lugar.
let siguiente = Math.floor(Math.random() * 1_000_000);

/**
 * Un RUC de prueba válido y distinto en cada llamada, de la familia pedida.
 * Desde «un RUC, un negocio» (R10), cada negocio de una prueba necesita el suyo.
 */
export function rucDePrueba(familia: FamiliaDeRuc = "activo"): string {
  siguiente = (siguiente + 1) % 1_000_000;
  const diez = `${FAMILIAS[familia]}${String(siguiente).padStart(6, "0")}`;
  return `${diez}${digitoDelRuc(diez)}`;
}

/** Si el RUC es inventado para las pruebas: uno de RUC_DE_PRUEBA o de una familia de rucDePrueba. */
export function esRucDePrueba(ruc: string): boolean {
  return (
    (Object.values(RUC_DE_PRUEBA) as string[]).includes(ruc) ||
    (esRucValido(ruc) && (Object.values(FAMILIAS) as string[]).includes(ruc.slice(0, 4)))
  );
}

/**
 * La consulta falsa: todo RUC válido está activo y habido, salvo los de prueba
 * que dicen otra cosa (por su valor o por su familia), o los que se le cambien
 * con poner().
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
      // Cerrado por defecto: lo que CLASES_DEL_RUC no marca como persona
      // jurídica cuenta como persona natural, también un RUC que no existe.
      if (!esRucValido(ruc))
        return { situacion: "no_existe", personaNatural: esDePersonaNatural(ruc) };
      return {
        situacion:
          situaciones.get(ruc) ?? ESTADO_DE_LA_FAMILIA[ruc.slice(0, 4)] ?? "activo_y_habido",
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
