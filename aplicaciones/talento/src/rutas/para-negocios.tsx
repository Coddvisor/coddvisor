// «Para negocios» (RF-TAL-19, EX-08, EX-26): la tarjeta de Entrar del lado del negocio, para quien va a
// publicar. Después de entrar, cada quien llega a donde llega hoy (su cuenta).
// Quien ya entró no necesita el botón de Google: va a su cuenta, desde donde abre su negocio.
import { texto } from "@coddvisor/textos";
import { createRoute } from "@tanstack/react-router";
import { useDelMarco } from "../cuenta-que-mira.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { EntradaConGoogle } from "../piezas/entrada-con-google.tsx";
import { EntradaDesdeOtraApp } from "../piezas/entrada-desde-otra-app.tsx";
import { TarjetaDeEntrada } from "../piezas/tarjeta-de-entrada.tsx";
import { DESDE_PARA_NEGOCIOS } from "../regreso.ts";
import { raiz } from "./raiz.tsx";

function ParaNegocios() {
  // Si entró ya lo leyó el marco (raiz.tsx): no se pregunta otra vez.
  const conCuenta = useDelMarco()?.quien.entro === true;
  const { error } = paraNegocios.useSearch();
  return (
    <TarjetaDeEntrada lado="negocio" yaEntro={conCuenta}>
      {conCuenta ? (
        <BotonALaPagina to="/cuenta" intent="secundario" ancho="completo">
          {texto("talento.para_negocios.ir_a_cuenta")}
        </BotonALaPagina>
      ) : (
        <>
          <EntradaDesdeOtraApp camino="/para-negocios" />
          <EntradaConGoogle errorDeVuelta={error} regreso={DESDE_PARA_NEGOCIOS} />
        </>
      )}
    </TarjetaDeEntrada>
  );
}

export const paraNegocios = createRoute({
  getParentRoute: () => raiz,
  path: "/para-negocios",
  staticData: { lado: "persona", pestana: "para_negocios", ancho: "entrar", valeParaLosDos: true },
  validateSearch: (s: Record<string, unknown>): { error?: string } =>
    typeof s.error === "string" ? { error: s.error } : {},
  component: ParaNegocios,
});
