// Entrar con Google (RF-TAL-01). El botón es el de Google del catálogo, el mismo
// del sistema, con el logo oficial: CLAUDE.md lo permite en ese botón y en ningún
// otro lugar (cambio del 11-dic-2026). No es ámbar, porque las reglas de Google no
// lo dejan: aquí la acción principal es él (EX-10). Mientras va a Google, el botón
// trabaja solo. Si la entrada vuelve con un error, se dice en palabras del dueño y
// el mismo botón deja reintentar. Nunca se muestra el código.
//
// Quien tocó Postular sin cuenta llega con el número del aviso (R30): la entrada
// dice a qué puesto va a postular y vuelve a ese aviso. Lo que no es un número de
// aviso se ignora (regreso.ts).
import type { FichaPublica } from "@coddvisor/empleo/contratos";
// Sin el resto de los contratos: la web no carga Zod para decir un error.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, BotonDeGoogle, Parrafo, Titulo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { useState } from "react";
import { entrarConGoogle, pedir } from "../cliente.ts";
import { EntradaDesdeOtraApp } from "../piezas/entrada-desde-otra-app.tsx";
import { conAviso, type NumeroDeAviso, regresoDe } from "../regreso.ts";
import { raiz } from "./raiz.tsx";

/** El puesto de un aviso a la vista, o null: sin él, la entrada dice su texto de siempre. */
async function puestoDe(aviso: NumeroDeAviso): Promise<string | null> {
  const r = await pedir<FichaPublica>(`/api/talento/publico/avisos/${aviso}`);
  return r.ok && typeof r.datos?.puesto === "string" ? r.datos.puesto : null;
}

function Entrar() {
  const { error, aviso } = entrar.useSearch();
  const puesto = entrar.useLoaderData();
  const [clave, setClave] = useState<string | null>(
    error === undefined ? null : claveDelErrorAlEntrar(error),
  );

  async function irAGoogle() {
    setClave(null);
    setClave(await entrarConGoogle(regresoDe(aviso)));
  }

  return (
    <>
      <Titulo>{texto("talento.entrar.titulo")}</Titulo>
      {puesto === null ? null : (
        <Parrafo>{texto("talento.entrar.para_postular", { puesto })}</Parrafo>
      )}
      {/* Se queda también con un puesto: es la que dice que se entra con el correo, no con el celular. */}
      <Parrafo tono={puesto === null ? "normal" : "suave"}>{texto("talento.entrar.texto")}</Parrafo>
      {/* El enlace que se copia lleva al mismo aviso, si lo hay; si no, solo a la entrada, y se dice. */}
      {aviso ? (
        <EntradaDesdeOtraApp camino={regresoDe(aviso).siFalla} />
      ) : (
        <EntradaDesdeOtraApp camino="/entrar" nota={texto("talento.entrar.otra_app_trabajo")} />
      )}
      {clave ? <AvisoDeError>{texto(clave)}</AvisoDeError> : null}
      <BotonDeGoogle alTocar={irAGoogle}>{texto("talento.entrar.boton")}</BotonDeGoogle>
    </>
  );
}

export const entrar = createRoute({
  getParentRoute: () => raiz,
  path: "/entrar",
  staticData: { lado: "ninguno", pestana: null, ancho: "columna" },
  validateSearch: (
    s: Record<string, unknown>,
  ): { error?: string; aviso?: NumeroDeAviso | undefined } => ({
    ...(typeof s.error === "string" ? { error: s.error } : {}),
    ...conAviso(s.aviso),
  }),
  loaderDeps: ({ search }) => ({ aviso: search.aviso }),
  loader: ({ deps: { aviso } }) => (aviso ? puestoDe(aviso) : null),
  component: Entrar,
});
