// Adentro, mientras no existe el marco de «La web arranca»: el nombre de su negocio,
// el suyo y «Salir». Sin sesión lleva a la entrada. Elegir entre dos negocios llega
// con /elegir-negocio (T27).
import type { CuentaActual, NegociosDeLaCuenta } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/web";
import { AvisoDeError, Boton, Parrafo } from "@coddvisor/ui-web";
import { createRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { olvidarOperaciones, pedir, ponerLaPestana, type Respuesta, SIN_RED } from "../cliente.ts";
import { Cargando } from "../estados.tsx";
import { FalloDeLaPagina } from "../fallo-de-la-pagina.ts";
import { TarjetaDeEntrada } from "../piezas/tarjeta-de-entrada.tsx";
import { useRed } from "../red.ts";
import { raiz } from "./raiz.tsx";

interface QuienEntro extends NegociosDeLaCuenta {
  readonly nombre: string;
}

/** Lo que respondió el servidor. Sin sesión, a la entrada; ante otra falla, a la página de error. */
function loQueDijo<T>(r: Respuesta<T>): T {
  if (r.ok) return r.datos;
  if (r.estado !== 401) throw new FalloDeLaPagina(r.clave);
  ponerLaPestana(null);
  throw redirect({ to: "/entrar", replace: true });
}

/** La persona que entró y sus negocios. */
async function quienEntro(): Promise<QuienEntro> {
  const { id, nombre, negocioActivo } = loQueDijo(await pedir<CuentaActual>("/api/cuenta"));
  ponerLaPestana({ cuenta: id, negocio: negocioActivo });
  const { negocios } = loQueDijo(await pedir<NegociosDeLaCuenta>("/api/negocios"));
  return { nombre, negocios };
}

function Inicio() {
  const { nombre, negocios }: QuienEntro = inicio.useLoaderData();
  const [clave, setClave] = useState<string | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const [tapada, setTapada] = useState(false);
  const red = useRed();
  const dicho = red.hay ? clave : SIN_RED;
  const [unico, otro] = negocios;

  // El navegador puede guardar esta página como está y mostrarla al volver con «atrás», cuando quizás
  // ya salió. Se tapa antes de que la guarde, y al volver se carga otra vez.
  useEffect(() => {
    const alIrse = () => flushSync(() => setTapada(true));
    const alVolver = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pagehide", alIrse);
    window.addEventListener("pageshow", alVolver);
    return () => {
      window.removeEventListener("pagehide", alIrse);
      window.removeEventListener("pageshow", alVolver);
    };
  }, []);

  async function salir() {
    setClave(null);
    setSaliendo(true);
    const r = await pedir("/api/auth/sign-out", { metodo: "POST", cuerpo: {} });
    if (!r.ok) {
      if (r.clave === SIN_RED) red.seFue();
      else setClave(r.clave);
      setSaliendo(false);
      return;
    }
    ponerLaPestana(null);
    olvidarOperaciones();
    // Ya salió: lo suyo deja de verse ahora, no cuando termine de cargar la entrada.
    setTapada(true);
    // Carga la web de nuevo, en el lugar de esta página: no queda nada en la memoria ni en «atrás».
    window.location.replace("/entrar");
  }

  if (tapada) return <Cargando />;
  return (
    <TarjetaDeEntrada
      titulo={unico && !otro ? unico.nombre : texto("entrada.adentro.sus_negocios")}
      animo="contento"
    >
      {unico ? null : <Parrafo>{texto("identidad.entrar.errores.sin_negocio")}</Parrafo>}
      {otro ? negocios.map((n) => <Parrafo key={n.id}>{n.nombre}</Parrafo>) : null}
      <Parrafo tono="suave">{texto("entrada.adentro.entro_como", { nombre })}</Parrafo>
      {dicho === null ? null : <AvisoDeError>{texto(dicho)}</AvisoDeError>}
      <Boton intent="secundario" cargando={saliendo} onClick={salir}>
        {texto("entrada.adentro.salir")}
      </Boton>
    </TarjetaDeEntrada>
  );
}

export const inicio = createRoute({
  getParentRoute: () => raiz,
  path: "/",
  loader: quienEntro,
  // Se lee otra vez en cada visita: quien salió en otra pestaña no ve lo de antes.
  gcTime: 0,
  component: Inicio,
});
