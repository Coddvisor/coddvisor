// La página de un aviso (RF-TAL-07): se ve sin cuenta. Lo que muestra está en piezas/aviso.tsx.
import { createRoute, notFound } from "@tanstack/react-router";
import { AvisoAbierto, leerAviso } from "../piezas/aviso.tsx";
import { raiz } from "./raiz.tsx";

function Ficha() {
  const { ficha: a, cat } = ficha.useLoaderData();
  return <AvisoAbierto key={a.id} ficha={a} cat={cat} />;
}

export const ficha = createRoute({
  getParentRoute: () => raiz,
  path: "/trabajos/$id",
  staticData: { lado: "persona", pestana: "avisos", ancho: "angosta" },
  loader: async ({ params }) => {
    const leido = await leerAviso(params.id);
    if (!leido) throw notFound();
    return leido;
  },
  component: Ficha,
});
