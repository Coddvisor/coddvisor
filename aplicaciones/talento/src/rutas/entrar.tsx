// Entrar con Google (RF-TAL-01). Si la entrada vuelve con un error, se dice en
// palabras del dueño y el mismo botón deja reintentar. Nunca se muestra el código.
// El botón lleva un ícono de entrar, nunca el logo de Google (CLAUDE.md: no se
// usan logos de otras empresas; se nombra la plataforma para decir por dónde).
// Sin el resto de los contratos: la web no carga Zod para decir un error.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, Boton, IconoEntrar, Parrafo, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { useState } from "react";
import { pedir } from "../api.ts";
import { raiz } from "./raiz.tsx";

function Entrar() {
  const { error } = entrar.useSearch();
  const [clave, setClave] = useState<string | null>(
    error === undefined ? null : claveDelErrorAlEntrar(error),
  );
  const [yendo, setYendo] = useState(false);

  async function irAGoogle() {
    setYendo(true);
    setClave(null);
    const r = await pedir<{ url?: unknown }>("/api/auth/sign-in/social", {
      metodo: "POST",
      cuerpo: {
        provider: "google",
        callbackURL: "/cuenta",
        errorCallbackURL: "/entrar",
        disableRedirect: true,
      },
    });
    if (r.ok && typeof r.datos?.url === "string") {
      window.location.assign(r.datos.url);
      return;
    }
    // Sin red lo dice así; lo demás es nuestro, no de Google.
    setClave(r.ok ? claveDelErrorAlEntrar(null) : r.clave);
    setYendo(false);
  }

  return (
    <>
      <Titulo>{texto("talento.entrar.titulo")}</Titulo>
      <Parrafo>{texto("talento.entrar.texto")}</Parrafo>
      {clave ? <AvisoDeError>{texto(clave)}</AvisoDeError> : null}
      <Boton
        intent="principal"
        ancho="completo"
        icono={<IconoEntrar />}
        cargando={yendo}
        onClick={irAGoogle}
      >
        {texto(yendo ? "talento.entrar.boton_cargando" : "talento.entrar.boton")}
      </Boton>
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
