// Entrar con Google (RF-TAL-01). El botón es el de Google del catálogo, el mismo
// del sistema, con el logo oficial: CLAUDE.md lo permite en ese botón y en ningún
// otro lugar (cambio del 11-dic-2026). No es ámbar, porque las reglas de Google no
// lo dejan: aquí la acción principal es él (EX-10). Mientras va a Google, el botón
// trabaja solo. Si la entrada vuelve con un error, se dice en palabras del dueño y
// el mismo botón deja reintentar. Nunca se muestra el código.
// Sin el resto de los contratos: la web no carga Zod para decir un error.
//
// Si viene de Postular, trae el número de ese aviso: dice a qué puesto va a postular y vuelve a él
// (RF-TAL-08). Si el aviso ya no está a la vista, dice lo de siempre.
import type { FichaPublica } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { Parrafo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { pedir } from "../cliente.ts";
import { EntradaConGoogle } from "../piezas/entrada-con-google.tsx";
import { EntradaDesdeOtraApp } from "../piezas/entrada-desde-otra-app.tsx";
import { TarjetaDeEntrada } from "../piezas/tarjeta-de-entrada.tsx";
import { avisoPedido, entradaConAviso } from "../regreso-al-aviso.ts";
import { raiz } from "./raiz.tsx";

function Entrar() {
  const { error, aviso } = entrar.useSearch();
  const { puesto } = entrar.useLoaderData();
  return (
    <TarjetaDeEntrada lado="persona">
      {puesto ? <Parrafo>{texto("talento.entrar.para_postular", { puesto })}</Parrafo> : null}
      {/* Sin aviso, el enlace para copiar no lleva a ningún trabajo: se dice. */}
      <EntradaDesdeOtraApp
        camino={entradaConAviso(aviso)}
        {...(aviso ? {} : { nota: texto("talento.entrar.otra_app_trabajo") })}
      />
      <EntradaConGoogle errorDeVuelta={error} aviso={aviso} />
    </TarjetaDeEntrada>
  );
}

export const entrar = createRoute({
  getParentRoute: () => raiz,
  path: "/entrar",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  // Lo que no es el número de un aviso se cambia aquí por vacío, siempre escrito: el enrutador completa lo
  // que falte con lo que llegó en la dirección, y ese texto terminaría en el pedido al servidor.
  validateSearch: (s: Record<string, unknown>): { error?: string; aviso?: string | undefined } => ({
    ...(typeof s.error === "string" ? { error: s.error } : {}),
    aviso: avisoPedido(s.aviso),
  }),
  loaderDeps: ({ search }) => ({ aviso: search.aviso }),
  loader: async ({ deps: { aviso } }): Promise<{ puesto: string | null }> => {
    if (!aviso) return { puesto: null };
    const r = await pedir<FichaPublica>(`/api/talento/publico/avisos/${aviso}`);
    return { puesto: r.ok ? r.datos.puesto : null };
  },
  component: Entrar,
});
