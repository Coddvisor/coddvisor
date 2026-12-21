// Entrar con Google (RF-TAL-01). El botón es el de Google del catálogo, el mismo
// del sistema, con el logo oficial: CLAUDE.md lo permite en ese botón y en ningún
// otro lugar (cambio del 11-dic-2026). No es ámbar, porque las reglas de Google no
// lo dejan: aquí la acción principal es él (EX-10). Mientras va a Google, el botón
// trabaja solo. Si la entrada vuelve con un error, se dice en palabras del dueño y
// el mismo botón deja reintentar. Nunca se muestra el código.
// Sin el resto de los contratos: la web no carga Zod para decir un error.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, BotonDeGoogle, Parrafo, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { useState } from "react";
import { entrarConGoogle } from "../cliente.ts";
import { EntradaDesdeOtraApp } from "../piezas/entrada-desde-otra-app.tsx";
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
    <>
      <Titulo>{texto("talento.entrar.titulo")}</Titulo>
      <Parrafo>{texto("talento.entrar.texto")}</Parrafo>
      {/* Se llega aquí también desde «Postular»: el enlace no lleva al trabajo. */}
      <EntradaDesdeOtraApp camino="/entrar" nota={texto("talento.entrar.otra_app_trabajo")} />
      {clave ? <AvisoDeError>{texto(clave)}</AvisoDeError> : null}
      <BotonDeGoogle alTocar={irAGoogle}>{texto("talento.entrar.boton")}</BotonDeGoogle>
    </>
  );
}

export const entrar = createRoute({
  getParentRoute: () => raiz,
  path: "/entrar",
  staticData: { lado: "ninguno", pestana: null, ancho: "columna" },
  validateSearch: (s: Record<string, unknown>): { error?: string } =>
    typeof s.error === "string" ? { error: s.error } : {},
  component: Entrar,
});
