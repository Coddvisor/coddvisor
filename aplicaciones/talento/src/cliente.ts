// Lo que la web de Talento pide al servidor: el cliente que comparten las webs
// de Coddvisor (paquetes/cliente-web), con los errores dichos como los dice
// identidad y la vuelta de Google a /entrar.
import {
  type ClienteWeb,
  crearClienteWeb,
  type NoCoincide,
  type Respuesta,
} from "@coddvisor/cliente-web";
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import {
  CLAVE_DE_OTRA_PERSONA,
  CLAVE_DE_OTRO_NEGOCIO,
  ENCABEZADO_DE_LA_CUENTA,
  ENCABEZADO_DEL_NEGOCIO,
} from "@coddvisor/identidad/contratos/pestana";
import type { Regreso } from "./regreso.ts";

export type { OpcionesDelPedido, Respuesta } from "@coddvisor/cliente-web";

/** Sin red el pedido ni salió: se dice así, no «algo falló de nuestro lado». */
export const SIN_RED = "identidad.errores.sin_red";

type Pestana = { readonly cuenta: string; readonly negocio: string };

// En qué persona y en qué negocio está esta pestaña (R24, decisiones 4 y 6). Vive
// en la memoria de la página. Mientras nadie lo pone, los pedidos no lo dicen y el
// servidor no compara nada: lo ponen las pantallas de elegir (la solicitud 2 de
// R24, T13).
let pestana: Pestana | null = null;
let avisar: (motivo: NoCoincide) => void = () => {};

/** Dice en qué persona y en qué negocio está la pestaña; null si no está en ninguno. */
export function ponerLaPestana(cual: Pestana | null): void {
  pestana = cual;
}

/** Qué hacer cuando el servidor no hizo algo porque la sesión ya no es la de la pestaña. */
export function alNoCoincidirLaPestana(hacer: (motivo: NoCoincide) => void): void {
  avisar = hacer;
}

/**
 * Lo que es de un negocio, y no de quien busca trabajo ni de cualquiera: lo que
 * cuelga de estas tres. El servidor lo dice al revés, con lo que no lo es
 * (aplicaciones/servidor/src/talento.ts), y
 * pruebas/pestana-contra-el-servidor.test.ts exige que digan lo mismo de cada ruta.
 */
export const esDeUnNegocio = (ruta: string): boolean =>
  /^\/api\/(negocio|talento\/avisos|talento\/negocio|talento\/para-publicar|talento\/publicaciones-del-mes)([/?]|$)/.test(
    ruta,
  );

const cliente = crearClienteWeb({
  // Lo desconocido es nuestro: «Algo falló de nuestro lado».
  claves: {
    sinRed: SIN_RED,
    algoFallo: claveDelErrorAlEntrar(null),
    demasiados: "talento.errores.demasiados_pedidos",
  },
  rutaDeEntrar: "/entrar",
  pestana: {
    cual: () => pestana,
    encabezados: { cuenta: ENCABEZADO_DE_LA_CUENTA, negocio: ENCABEZADO_DEL_NEGOCIO },
    esPublica: (ruta) => ruta.startsWith("/api/talento/publico/"),
    esDeUnNegocio,
    claves: { otroNegocio: CLAVE_DE_OTRO_NEGOCIO, otraPersona: CLAVE_DE_OTRA_PERSONA },
    alNoCoincidir: (motivo) => avisar(motivo),
  },
});

export const { olvidarOperacion, olvidarOperaciones, quedoSinSaberse } = cliente;

/** Lo que, al guardarse, puede cambiar las novedades (RF-TAL-63): las de quien busca trabajo, o las de su negocio. */
const cambiaLasNovedades = (ruta: string): boolean =>
  /^\/api\/talento\/(mis-postulaciones|entrevistas|mis-novedades)\//.test(ruta) ||
  esDeUnNegocio(ruta);
const alCambiar = new Set<() => unknown>();

/** Corre `hacer` cada vez que se guarda algo que puede cambiarlas. Devuelve cómo dejar de escuchar. */
export function alCambiarLasNovedades(hacer: () => unknown): () => void {
  alCambiar.add(hacer);
  return () => void alCambiar.delete(hacer);
}
function avisarSiCambian(ruta: string, r: Respuesta<unknown>): void {
  if (r.ok && cambiaLasNovedades(ruta)) for (const hacer of alCambiar) hacer();
}

export const pedir: ClienteWeb["pedir"] = async (ruta, opciones) => {
  const r = await cliente.pedir<never>(ruta, opciones);
  if ((opciones?.metodo ?? "GET") !== "GET") avisarSiCambian(ruta, r);
  return r;
};
export const operar: ClienteWeb["operar"] = async (clave, ruta, opciones) => {
  const r = await cliente.operar<never>(clave, ruta, opciones);
  avisarSiCambian(ruta, r);
  return r;
};

/**
 * Entrar con Google y volver a su cuenta, a la invitación o al aviso que se estaba abriendo; y si Google
 * falla, a dónde. Solo a los lugares de regreso.ts.
 */
export const entrarConGoogle = ({ volverA, siFalla }: Regreso) =>
  cliente.entrarConGoogle(volverA, siFalla);
