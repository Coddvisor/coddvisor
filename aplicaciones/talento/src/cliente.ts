// Lo que la web de Talento pide al servidor: el cliente que comparten las webs
// de Coddvisor (paquetes/cliente-web), con los errores dichos como los dice
// identidad y la vuelta de Google a /entrar.
import { crearClienteWeb } from "@coddvisor/cliente-web";
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import type { Regreso } from "./regreso.ts";

export type { Respuesta } from "@coddvisor/cliente-web";

/** Sin red el pedido ni salió: se dice así, no «algo falló de nuestro lado». */
export const SIN_RED = "identidad.errores.sin_red";

const cliente = crearClienteWeb({
  // Lo desconocido es nuestro: «Algo falló de nuestro lado».
  claves: { sinRed: SIN_RED, algoFallo: claveDelErrorAlEntrar(null) },
  rutaDeEntrar: "/entrar",
});

export const { pedir, operar, olvidarOperacion, olvidarOperaciones, quedoSinSaberse } = cliente;

/**
 * Entrar con Google y volver a su cuenta, a la invitación o al aviso que se estaba abriendo; y si Google
 * falla, a dónde. Solo a los lugares de regreso.ts.
 */
export const entrarConGoogle = ({ volverA, siFalla }: Regreso) =>
  cliente.entrarConGoogle(volverA, siFalla);
