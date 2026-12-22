// «Para negocios» (RF-TAL-19, EX-08, EX-26): la tarjeta de Entrar del lado del negocio, para quien va a
// publicar. Después de entrar, cada quien llega a donde llega hoy (su cuenta).
// Quien ya entró no necesita el botón de Google: va a su cuenta, desde donde abre su negocio.
import { texto } from "@coddvisor/textos";
import { createRoute } from "@tanstack/react-router";
import { BotonALaPagina } from "../enlaces.ts";
import { EntradaConGoogle } from "../piezas/entrada-con-google.tsx";
import { EntradaDesdeOtraApp } from "../piezas/entrada-desde-otra-app.tsx";
import { TarjetaDeEntrada } from "../piezas/tarjeta-de-entrada.tsx";
import { raiz } from "./raiz.tsx";

function ParaNegocios() {
  // Si entró ya lo leyó el marco (raiz.tsx): no se pregunta otra vez.
  const conCuenta = raiz.useLoaderData().quien.entro;
  return (
    <TarjetaDeEntrada lado="negocio" soloGoogle={!conCuenta}>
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
    </TarjetaDeEntrada>
  );
}

export const paraNegocios = createRoute({
  getParentRoute: () => raiz,
  path: "/para-negocios",
  staticData: { lado: "persona", pestana: "para_negocios", ancho: "entrar" },
  component: ParaNegocios,
});
