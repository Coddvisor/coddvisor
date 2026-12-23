// Lo que la web de Talento pide al servidor: el cliente que comparten las webs
// de Coddvisor (paquetes/cliente-web), con los errores dichos como los dice
// identidad y la vuelta de Google a /entrar.
import { crearClienteWeb } from "@coddvisor/cliente-web";
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";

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
 * Entrar con Google y volver a su cuenta, o a la invitación que se estaba abriendo. Si Google falla, se
 * vuelve a Entrar, o a «Para negocios» si de ahí se salió.
 */
export const entrarConGoogle = (volverA: "/cuenta" | "/invitacion", siFalla?: "/para-negocios") =>
  cliente.entrarConGoogle(volverA, siFalla);
