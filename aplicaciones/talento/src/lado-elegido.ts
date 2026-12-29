// El lado que eligió quien tiene un negocio (RF-TAL-59, R52). Con negocio se está del lado del negocio; quien pasa a
// buscar trabajo se queda de ese lado hasta que vuelve, sale o cierra la pestaña. Vive en la pestaña del navegador,
// con quién lo eligió: su cuenta y su negocio (la huella de al-volver.ts). Si entra otra cuenta, o la misma registra
// o pasa a otro negocio, no vale. No va al servidor.
//
// Es provisional: se va cuando haya una cuenta para cada lado (R52, «Fuera de alcance»).

const CLAVE = "coddvisor.talento.busca-trabajo";

/** Quién pasó a buscar trabajo, si el navegador no deja guardarla en la pestaña. */
let enMemoria: string | null = null;

/** Si quien mira pasó al lado de quien busca trabajo en esta pestaña. */
export function pasoABuscarTrabajo(huella: string | null): boolean {
  if (huella === null) return false;
  try {
    return (sessionStorage.getItem(CLAVE) ?? enMemoria) === huella;
  } catch {
    return enMemoria === huella;
  }
}

/** Pasa al otro lado, o vuelve al del negocio. */
export function elegirLado(huella: string, lado: "persona" | "negocio"): void {
  if (lado === "negocio") {
    if (pasoABuscarTrabajo(huella)) olvidarLado();
    return;
  }
  enMemoria = huella;
  try {
    sessionStorage.setItem(CLAVE, huella);
  } catch {
    // Vale hasta recargar.
  }
}

/** Al salir de la cuenta. */
export function olvidarLado(): void {
  enMemoria = null;
  try {
    sessionStorage.removeItem(CLAVE);
  } catch {
    // No había nada guardado.
  }
}
