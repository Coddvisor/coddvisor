// La página de un aviso (RF-TAL-07): se ve sin cuenta. Lo que muestra está en piezas/aviso.tsx.
import { createRoute, notFound, redirect } from "@tanstack/react-router";
import { AvisoNoEsta } from "../estados.tsx";
import { AvisoAbierto, leerAviso } from "../piezas/aviso.tsx";
import { raiz } from "./raiz.tsx";

function Ficha() {
  const { ficha: a, cat } = ficha.useLoaderData();
  const { postular } = ficha.useSearch();
  return <AvisoAbierto key={a.id} ficha={a} cat={cat} seguirPostulando={postular === 1} />;
}

/** Vuelve de entrar o de su perfil a seguir postulando (RF-TAL-08): solo abre el panel, nunca envía. */
const buscar = (s: Record<string, unknown>): { postular?: 1 } =>
  Number(s.postular) === 1 ? { postular: 1 } : {};

const lugar = { lado: "persona", pestana: "avisos", ancho: "angosta" } as const;

/** Lo que acaba de leer la dirección de antes: la de ahora no lo pide otra vez. Se usa una vez. */
let recienLeido: Awaited<ReturnType<typeof leerAviso>> = null;

/** La ficha, por la dirección que se lee y se comparte (RF-TAL-31). */
export const ficha = createRoute({
  getParentRoute: () => raiz,
  path: "/aviso/$direccion",
  staticData: lugar,
  validateSearch: buscar,
  loader: async ({ params }) => {
    const anterior = recienLeido?.ficha.direccion === params.direccion ? recienLeido : null;
    recienLeido = null;
    const leido = anterior ?? (await leerAviso(params.direccion));
    if (!leido) throw notFound();
    return leido;
  },
  component: Ficha,
  notFoundComponent: AvisoNoEsta,
});

/** La dirección de antes: lleva a la que se lee, sin perder de dónde venía (?de=). */
export const fichaDeAntes = createRoute({
  getParentRoute: () => raiz,
  path: "/trabajos/$id",
  staticData: lugar,
  validateSearch: buscar,
  loader: async ({ params }) => {
    const leido = await leerAviso(params.id);
    if (!leido) throw notFound();
    recienLeido = leido;
    throw redirect({
      to: "/aviso/$direccion",
      params: { direccion: leido.ficha.direccion },
      search: true,
      replace: true,
    });
  },
  notFoundComponent: AvisoNoEsta,
});
