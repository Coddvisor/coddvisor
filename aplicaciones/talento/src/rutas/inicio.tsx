// El inicio: se ve sin cuenta, con los trabajos publicados (RF-TAL-07). Con
// cuenta, lleva a su cuenta; sin ella, a entrar.
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, Parrafo, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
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
      {trabajos && cat ? (
        <ListaDeTrabajos inicial={trabajos} cat={cat} />
      ) : (
        <AvisoDeError>{texto("talento.publico.no_carga")}</AvisoDeError>
      )}
    </>
  );
}

export const inicio = createRoute({
  getParentRoute: () => raiz,
  path: "/",
  staticData: { lado: "persona", pestana: "avisos", ancho: "columna" },
  loader: async () => {
    // Si la lista no llega, el inicio igual se ve: entrar no depende de ella.
    const [cuenta, trabajos, cat] = await Promise.all([
      pedir<CuentaActual>("/api/cuenta"),
      primeraPagina().catch(() => null),
      catalogos().catch(() => null),
    ]);
    return { conCuenta: cuenta.ok, trabajos, cat };
  },
  component: Inicio,
});
