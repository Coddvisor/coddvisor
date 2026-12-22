// «Para negocios» (RF-TAL-19, EX-08, EX-26): la página de Entrar para quien va a publicar, con lo que
// antes decía la portada al negocio. Después de entrar, cada quien llega a donde llega hoy (su cuenta).
// Quien ya entró no necesita el botón de Google: va a su cuenta, desde donde abre su negocio.
import { texto } from "@coddvisor/textos";
import { Parrafo, Tarjeta, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { BotonALaPagina } from "../enlaces.ts";
import { EntradaConGoogle } from "../piezas/entrada-con-google.tsx";
import { EntradaDesdeOtraApp } from "../piezas/entrada-desde-otra-app.tsx";
import { raiz } from "./raiz.tsx";

function ParaNegocios() {
  // Si entró ya lo leyó el marco (raiz.tsx): no se pregunta otra vez.
  const conCuenta = raiz.useLoaderData().quien.entro;
  return (
    <Tarjeta>
      <Titulo>{texto("talento.menu.para_negocios")}</Titulo>
      <Titulo nivel={2}>{texto("talento.para_negocios.subtitulo")}</Titulo>
      <Parrafo>{texto("talento.para_negocios.texto")}</Parrafo>
      {conCuenta ? (
        <BotonALaPagina to="/cuenta" intent="secundario" ancho="completo">
          {texto("talento.para_negocios.ir_a_cuenta")}
        </BotonALaPagina>
      ) : (
        <>
          <EntradaDesdeOtraApp camino="/para-negocios" />
          <EntradaConGoogle />
        </>
      )}
    </Tarjeta>
  );
}

export const paraNegocios = createRoute({
  getParentRoute: () => raiz,
  path: "/para-negocios",
  staticData: { lado: "persona", pestana: "para_negocios", ancho: "entrar" },
  component: ParaNegocios,
});
