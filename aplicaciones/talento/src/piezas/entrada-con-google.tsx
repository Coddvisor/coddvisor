// El botón de Google para entrar, con su error dicho en palabras del dueño (RF-TAL-01, EX-04). Si la
// entrada vuelve con un error, el mismo botón deja reintentar; nunca se muestra el código. Lo usan Entrar
// y «Para negocios».
// Sin el resto de los contratos: la web no carga Zod para decir un error.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, BotonDeGoogle } from "@coddvisor/ui-web";
import { useState } from "react";
import { entrarConGoogle } from "../cliente.ts";
import { entradaConAviso, regresoAlEntrar } from "../regreso-al-aviso.ts";

export function EntradaConGoogle({
  errorDeVuelta,
  siFalla,
  aviso,
}: {
  errorDeVuelta?: string | undefined;
  /** A dónde vuelve si Google falla, cuando no es Entrar. */
  siFalla?: "/para-negocios";
  /** El número del aviso al que iba a postular: al entrar se vuelve a él (RF-TAL-08). */
  aviso?: string | undefined;
}) {
  const [clave, setClave] = useState<string | null>(
    errorDeVuelta === undefined ? null : claveDelErrorAlEntrar(errorDeVuelta),
  );

  async function irAGoogle() {
    setClave(null);
    setClave(await entrarConGoogle(regresoAlEntrar(aviso), siFalla ?? entradaConAviso(aviso)));
  }

  return (
    <>
      {clave ? <AvisoDeError>{texto(clave)}</AvisoDeError> : null}
      <BotonDeGoogle alTocar={irAGoogle}>{texto("talento.entrar.boton")}</BotonDeGoogle>
    </>
  );
}
