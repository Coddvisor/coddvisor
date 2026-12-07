// Entrar con Google (RF-TAL-01). Si la entrada vuelve con un error, se dice en
// palabras del dueño y el mismo botón deja reintentar. Nunca se muestra el código.
// Sin el resto de los contratos: la web no carga Zod para decir un error.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, BotonDeGoogle, Parrafo, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { useState } from "react";
import { raiz } from "./raiz.tsx";

function Entrar() {
  const { error } = entrar.useSearch();
  const [clave, setClave] = useState<string | null>(
    error === undefined ? null : claveDelErrorAlEntrar(error),
  );
  const [yendo, setYendo] = useState(false);

  async function irAGoogle() {
    setYendo(true);
    try {
      const r = await fetch("/api/auth/sign-in/social", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          provider: "google",
          callbackURL: "/cuenta",
          errorCallbackURL: "/entrar",
          disableRedirect: true,
        }),
      });
      const { url } = (await r.json()) as { url?: unknown };
      if (!r.ok || typeof url !== "string") throw new Error("sin dirección de Google");
      window.location.assign(url);
    } catch {
      setClave(claveDelErrorAlEntrar(null));
      setYendo(false);
    }
  }

  return (
    <>
      <Titulo>{texto("talento.entrar.titulo")}</Titulo>
      <Parrafo>{texto("talento.entrar.texto")}</Parrafo>
      {clave ? <AvisoDeError>{texto(clave)}</AvisoDeError> : null}
      <BotonDeGoogle cargando={yendo} onClick={irAGoogle}>
        {texto("talento.entrar.boton")}
      </BotonDeGoogle>
    </>
  );
}

export const entrar = createRoute({
  getParentRoute: () => raiz,
  path: "/entrar",
  validateSearch: (s: Record<string, unknown>): { error?: string } =>
    typeof s.error === "string" ? { error: s.error } : {},
  component: Entrar,
});
