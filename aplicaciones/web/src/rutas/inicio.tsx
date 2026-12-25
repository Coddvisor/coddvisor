// Adentro, mientras no existe el marco de «La web arranca»: el nombre de su negocio,
// el suyo y «Salir». Sin sesión lleva a la entrada. Elegir entre dos negocios llega
// con /elegir-negocio (T27).
import type { CuentaActual, NegociosDeLaCuenta } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/web";
import { AvisoDeError, Boton, Parrafo } from "@coddvisor/ui-web";
import { createRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { olvidarOperaciones, pedir, ponerLaPestana } from "../cliente.ts";
import { FalloDeLaPagina } from "../fallo-de-la-pagina.ts";
import { TarjetaDeEntrada } from "../piezas/tarjeta-de-entrada.tsx";
import { raiz } from "./raiz.tsx";

interface QuienEntro extends NegociosDeLaCuenta {
  readonly nombre: string;
}

/** La persona que entró y sus negocios. Sin sesión, a la entrada. */
async function quienEntro(): Promise<QuienEntro> {
  const cuenta = await pedir<CuentaActual>("/api/cuenta");
  if (!cuenta.ok) {
    if (cuenta.estado !== 401) throw new FalloDeLaPagina(cuenta.clave);
    ponerLaPestana(null);
    throw redirect({ to: "/entrar", replace: true });
  }
  const { id, nombre, negocioActivo } = cuenta.datos;
  ponerLaPestana({ cuenta: id, negocio: negocioActivo });
  const suyos = await pedir<NegociosDeLaCuenta>("/api/negocios");
  if (!suyos.ok) throw new FalloDeLaPagina(suyos.clave);
  return { nombre, negocios: suyos.datos.negocios };
}

function Inicio() {
  const { nombre, negocios }: QuienEntro = inicio.useLoaderData();
  const [clave, setClave] = useState<string | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const [unico, otro] = negocios;

  // El navegador puede traer esta página de su memoria al volver con «atrás»: quizás ya salió.
  useEffect(() => {
    const alVolver = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", alVolver);
    return () => window.removeEventListener("pageshow", alVolver);
  }, []);

  async function salir() {
    setClave(null);
    setSaliendo(true);
    const r = await pedir("/api/auth/sign-out", { metodo: "POST", cuerpo: {} });
    if (!r.ok) {
      setClave(r.clave);
      setSaliendo(false);
      return;
    }
    ponerLaPestana(null);
    olvidarOperaciones();
    // Carga la web de nuevo, en el lugar de esta página: no queda nada en la memoria ni en «atrás».
    window.location.replace("/entrar");
  }

  return (
    <TarjetaDeEntrada
      titulo={unico && !otro ? unico.nombre : texto("entrada.adentro.sus_negocios")}
      animo="contento"
    >
      {unico ? null : <Parrafo>{texto("identidad.entrar.errores.sin_negocio")}</Parrafo>}
      {otro ? negocios.map((n) => <Parrafo key={n.id}>{n.nombre}</Parrafo>) : null}
      <Parrafo tono="suave">{texto("entrada.adentro.entro_como", { nombre })}</Parrafo>
      {clave === null ? null : <AvisoDeError>{texto(clave)}</AvisoDeError>}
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
