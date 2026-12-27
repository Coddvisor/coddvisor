// El enrutador de la web del sistema: todas las rutas, en un solo lugar.
import { type AnyRoute, createRouter } from "@tanstack/react-router";
import { Cargando, ErrorDeLaPagina, NoExiste } from "./estados.tsx";
import { entrar } from "./rutas/entrar.tsx";
import { inicio } from "./rutas/inicio.tsx";
import { raiz } from "./rutas/raiz.tsx";

/** El enrutador con las rutas de la web y las que sume quien la arma. */
export function armarRouter(ademas: readonly AnyRoute[] = []) {
  return createRouter({
    routeTree: raiz.addChildren([inicio, entrar, ...ademas]),
    defaultPendingComponent: Cargando,
    defaultErrorComponent: ErrorDeLaPagina,
    defaultNotFoundComponent: NoExiste,
  });
}
