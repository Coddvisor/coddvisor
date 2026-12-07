// El inicio: se ve sin cuenta. Con cuenta, lleva a su cuenta; sin ella, a entrar.
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import { Parrafo, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { pedir } from "../api.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { raiz } from "./raiz.tsx";

function Inicio() {
  const { conCuenta } = inicio.useLoaderData();
  return (
    <>
      <Titulo>{texto("talento.inicio.titulo")}</Titulo>
      <Parrafo>{texto("talento.inicio.texto")}</Parrafo>
      {conCuenta ? (
        <BotonALaPagina to="/cuenta" intent="principal" ancho="completo">
          {texto("talento.inicio.ir_a_cuenta")}
        </BotonALaPagina>
      ) : (
        <BotonALaPagina to="/entrar" intent="principal" ancho="completo">
          {texto("talento.inicio.entrar")}
        </BotonALaPagina>
      )}
    </>
  );
}

export const inicio = createRoute({
  getParentRoute: () => raiz,
  path: "/",
  loader: async () => ({ conCuenta: (await pedir<CuentaActual>("/api/cuenta")).ok }),
  component: Inicio,
});
