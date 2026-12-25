// La primera página: por ahora lleva a la entrada.
import { createRoute, redirect } from "@tanstack/react-router";
import { raiz } from "./raiz.tsx";

export const inicio = createRoute({
  getParentRoute: () => raiz,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/entrar", replace: true });
  },
});
