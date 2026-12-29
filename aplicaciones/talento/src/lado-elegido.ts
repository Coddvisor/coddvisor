// El lado que eligió quien tiene un negocio (RF-TAL-59, R52). Con negocio se está del lado del negocio; quien pasa a
// buscar trabajo se queda de ese lado hasta que vuelve, sale o cierra la pestaña. Vive en la pestaña del navegador,
// con el número de la cuenta que eligió: si entra otra, no vale. No va al servidor.
//
// Es provisional: se va cuando haya una cuenta para cada lado (R52, «Fuera de alcance»).

const CLAVE = "coddvisor.talento.busca-trabajo";

/** La cuenta que pasó a buscar trabajo, si el navegador no deja guardarla en la pestaña. */
let enMemoria: string | null = null;

/** Si esta cuenta pasó al lado de quien busca trabajo en esta pestaña. */
export function pasoABuscarTrabajo(cuenta: string | null): boolean {
  if (cuenta === null) return false;
  try {
    return (sessionStorage.getItem(CLAVE) ?? enMemoria) === cuenta;
  } catch {
    return enMemoria === cuenta;
  }
}

/** Pasa al otro lado, o vuelve al del negocio. */
export function elegirLado(cuenta: string, lado: "persona" | "negocio"): void {
  if (lado === "negocio") {
    if (pasoABuscarTrabajo(cuenta)) olvidarLado();
    return;
  }
  enMemoria = cuenta;
  try {
    sessionStorage.setItem(CLAVE, cuenta);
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
