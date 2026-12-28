// Entrar con Google (RF-TAL-01) o con el correo y un código (RF-TAL-55): los pasos
// están en piezas/entrada.tsx. El botón de Google es el del catálogo, el mismo del
// sistema, con el logo oficial: CLAUDE.md lo permite en ese botón y en ningún otro
// lugar (cambio del 11-dic-2026). No es ámbar, porque las reglas de Google no lo
// dejan. Si la entrada vuelve con un error, se dice en palabras del dueño y el mismo
// botón deja reintentar.
//
// Quien tocó Postular sin cuenta llega con el número del aviso (R30): la entrada
// dice a qué puesto va a postular y vuelve a ese aviso. Lo que no es un número de
// aviso se ignora (regreso.ts).
import type { FichaPublica } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { Parrafo } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { pedir } from "../cliente.ts";
import { comoSeEntra } from "../entrada.ts";
import { Entrada } from "../piezas/entrada.tsx";
import { TarjetaDeEntrada } from "../piezas/tarjeta-de-entrada.tsx";
import { conAviso, type NumeroDeAviso, regresoDe } from "../regreso.ts";
import { raiz } from "./raiz.tsx";

/** El puesto de un aviso a la vista, o null: sin él, la entrada dice su texto de siempre. */
async function puestoDe(aviso: NumeroDeAviso): Promise<string | null> {
  const r = await pedir<FichaPublica>(`/api/talento/publico/avisos/${aviso}`);
  return r.ok && typeof r.datos?.puesto === "string" ? r.datos.puesto : null;
}

function Entrar() {
  const { error, aviso } = entrar.useSearch();
  const { puesto, seEntra } = entrar.useLoaderData();
  const regreso = regresoDe(aviso);
  return (
    <Entrada
      comoSeEntra={seEntra}
      errorDeVuelta={error}
      regreso={regreso}
      // El enlace que se copia lleva al mismo aviso, si lo hay; si no, solo a la entrada, y se dice.
      otraApp={
        aviso
          ? { camino: regreso.siFalla }
          : { camino: "/entrar", nota: texto("talento.entrar.otra_app_trabajo") }
      }
    >
      {(formas) => (
        <TarjetaDeEntrada
          lado="persona"
          camino={regreso.siFalla}
          soloGoogle={seEntra.conCorreo === null}
        >
          {puesto === null ? null : (
            <Parrafo>{texto("talento.entrar.para_postular", { puesto })}</Parrafo>
          )}
          {formas}
        </TarjetaDeEntrada>
      )}
    </Entrada>
  );
}

export const entrar = createRoute({
  getParentRoute: () => raiz,
  path: "/entrar",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  validateSearch: (
    s: Record<string, unknown>,
  ): { error?: string; aviso?: NumeroDeAviso | undefined } => ({
    ...(typeof s.error === "string" ? { error: s.error } : {}),
    ...conAviso(s.aviso),
  }),
  loaderDeps: ({ search }) => ({ aviso: search.aviso }),
  // Al volver se pregunta otra vez: el código pendiente de antes ya no es.
  gcTime: 0,
  loader: async ({ deps: { aviso } }) => {
    const [puesto, seEntra] = await Promise.all([aviso ? puestoDe(aviso) : null, comoSeEntra()]);
    return { puesto, seEntra };
  },
  component: Entrar,
});
