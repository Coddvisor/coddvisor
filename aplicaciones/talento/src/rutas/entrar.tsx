// Entrar con Google (RF-TAL-01). El botón es el de Google del catálogo, el mismo
// del sistema, con el logo oficial: CLAUDE.md lo permite en ese botón y en ningún
// otro lugar (cambio del 11-dic-2026). No es ámbar, porque las reglas de Google no
// lo dejan: aquí la acción principal es él (EX-10). Mientras va a Google, el botón
// trabaja solo. Si la entrada vuelve con un error, se dice en palabras del dueño y
// el mismo botón deja reintentar. Nunca se muestra el código.
// La página es la tarjeta centrada de la maqueta (R12, T43): su título es el de la página, y el error va
// dentro de ella, antes del botón.
// Sin el resto de los contratos: la web no carga Zod para decir un error.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, BotonDeGoogle, Parrafo, Tarjeta } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { useState } from "react";
import { entrarConGoogle } from "../cliente.ts";
import { raiz } from "./raiz.tsx";

function Entrar() {
  const { error } = entrar.useSearch();
  const [clave, setClave] = useState<string | null>(
    error === undefined ? null : claveDelErrorAlEntrar(error),
  );

  async function irAGoogle() {
    setClave(null);
    setClave(await entrarConGoogle("/cuenta"));
  }

  return (
    <Tarjeta titulo={texto("talento.entrar.titulo")} nivel={1}>
      <Parrafo>{texto("talento.entrar.texto")}</Parrafo>
      {clave ? <AvisoDeError>{texto(clave)}</AvisoDeError> : null}
      <BotonDeGoogle alTocar={irAGoogle}>{texto("talento.entrar.boton")}</BotonDeGoogle>
    </Tarjeta>
  );
}

export const entrar = createRoute({
  getParentRoute: () => raiz,
  path: "/entrar",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  validateSearch: (s: Record<string, unknown>): { error?: string } =>
    typeof s.error === "string" ? { error: s.error } : {},
  component: Entrar,
});
