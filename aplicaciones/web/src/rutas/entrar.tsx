// Entrar al sistema con Google (RF-NEG-01).
import { texto } from "@coddvisor/textos/web";
import { Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { TarjetaDeEntrada } from "../piezas/tarjeta-de-entrada.tsx";
import { raiz } from "./raiz.tsx";

function Entrar() {
  return (
    <TarjetaDeEntrada>
      <Titulo>{texto("entrada.entrar.titulo")}</Titulo>
    </TarjetaDeEntrada>
  );
}

export const entrar = createRoute({
  getParentRoute: () => raiz,
  path: "/entrar",
  component: Entrar,
});
