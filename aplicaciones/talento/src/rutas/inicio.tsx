// El inicio: se ve sin cuenta, con los trabajos publicados (RF-TAL-07). Con
// cuenta, lleva a su cuenta; sin ella, a entrar.
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import { Parrafo, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { pedir } from "../api.ts";
import { catalogos } from "../catalogos.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { raiz } from "./raiz.tsx";
import { ListaDeTrabajos, primeraPagina } from "./trabajos.tsx";

function Inicio() {
  const { conCuenta, trabajos, cat } = inicio.useLoaderData();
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
      <ListaDeTrabajos inicial={trabajos} cat={cat} />
    </>
  );
}

export const inicio = createRoute({
  getParentRoute: () => raiz,
  path: "/",
  loader: async () => {
    const [cuenta, trabajos, cat] = await Promise.all([
      pedir<CuentaActual>("/api/cuenta"),
      primeraPagina(),
      catalogos(),
    ]);
    return { conCuenta: cuenta.ok, trabajos, cat };
  },
  component: Inicio,
});
