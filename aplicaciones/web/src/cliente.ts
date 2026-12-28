// Lo que la web del sistema pide al servidor: el cliente que comparten las webs
// de Coddvisor (paquetes/cliente-web), con los errores dichos como los dice
// identidad y la vuelta de Google a /entrar.
//
// Es el único lugar por donde sale un pedido (RNF-SEG-01): dice en qué persona y
// en qué negocio está la pestaña, y el servidor no hace nada si la sesión ya es
// otra. Una pantalla que pide por otro lado no pasa la revisión
// (herramientas/fronteras/pedir-en-la-web.grit).
import { crearClienteWeb } from "@coddvisor/cliente-web";
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import {
  CLAVE_DE_OTRA_PERSONA,
  CLAVE_DE_OTRO_NEGOCIO,
  ENCABEZADO_DE_LA_CUENTA,
  ENCABEZADO_DEL_NEGOCIO,
} from "@coddvisor/identidad/contratos/pestana";

export type { Respuesta } from "@coddvisor/cliente-web";

/** Sin red el pedido ni salió: se dice así, no «algo falló de nuestro lado». */
export const SIN_RED = "identidad.errores.sin_red";

/** A dónde vuelve Google cuando la entrada falla. */
const RUTA_DE_ENTRAR = "/entrar";

/** La persona de la pestaña, y su negocio si ya eligió uno. */
export interface Pestana {
  readonly cuenta: string;
  readonly negocio: string | null;
}

/** Cuánto se espera al servidor, en milisegundos, antes de decir que no hay internet. */
const TOPE_DE_UN_PEDIDO = 15_000;

let pestana: Pestana | null = null;

/** Dice en qué persona y en qué negocio está la pestaña; null si no entró nadie. */
export function ponerLaPestana(cual: Pestana | null): void {
  pestana = cual;
}

/**
 * Lo que no es de un negocio: quién es la persona, la lista de sus negocios, cuál
 * elige, si sigue ahí y el segundo paso, también el de quien es del equipo. Lo
 * demás es del negocio de la pestaña. Aquí se toma cada prefijo entero y el
 * servidor anota ruta por ruta (modulos/identidad/servidor/pestana.ts):
 * pruebas/pestana-contra-el-servidor.test.ts exige que digan lo mismo de cada
 * ruta que escribe.
 */
const DE_LA_PERSONA = /^\/api\/(cuenta|negocios|sesion|invitaciones|equipo\/segundo-paso)([/?]|$)/;

/** Verdadero si el número pendiente de esa ruta se queda con su negocio. */
export const esDeUnNegocio = (ruta: string): boolean => !DE_LA_PERSONA.test(ruta);

const cliente = crearClienteWeb({
  claves: { sinRed: SIN_RED, algoFallo: claveDelErrorAlEntrar(null) },
  rutaDeEntrar: RUTA_DE_ENTRAR,
  tope: TOPE_DE_UN_PEDIDO,
  pestana: {
    cual: () => pestana,
    encabezados: { cuenta: ENCABEZADO_DE_LA_CUENTA, negocio: ENCABEZADO_DEL_NEGOCIO },
    esPublica: (ruta) => ruta === "/api/entrada" || ruta === "/api/salud",
    esDeUnNegocio,
    claves: { otroNegocio: CLAVE_DE_OTRO_NEGOCIO, otraPersona: CLAVE_DE_OTRA_PERSONA },
    // Qué hace la web cuando otra pestaña cambió de negocio o de persona lo pone
    // la pantalla de elegir negocio (T27). Quien pidió recibe igual su respuesta.
    alNoCoincidir: () => {},
  },
});

export const { pedir, operar, olvidarOperaciones, quedoSinSaberse, entrarConGoogle } = cliente;
