// Su cuenta: quién entró y su negocio, si ya lo abrió. Sin sesión, a entrar.
// Una tarjeta, un tema (EX-21): la cuenta en una, el negocio en otra.
import type { CuentaActual, MiNegocio } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos";
import { Boton, ListaDeDatos, Parrafo, Tarjeta, Titulo } from "@coddvisor/ui-web";
import { createRoute, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { pedir } from "../api.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { raiz } from "./raiz.tsx";

/** La cuenta que entró, o a entrar si no hay sesión. */
export async function cuentaOEntrar(): Promise<CuentaActual> {
  const r = await pedir<CuentaActual>("/api/cuenta");
  if (r.ok) return r.datos;
  if (r.estado === 401) throw redirect({ to: "/entrar" });
  throw new Error(r.clave);
}

function Cuenta() {
  const { cuenta, negocio } = cuenta_.useLoaderData();
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    await pedir("/api/auth/sign-out", { metodo: "POST", cuerpo: {} });
    await router.invalidate();
    await router.navigate({ to: "/" });
  }

  return (
    <>
      <Titulo>{texto("talento.cuenta.titulo")}</Titulo>
      <Tarjeta>
        <ListaDeDatos
          datos={[
            { etiqueta: texto("talento.cuenta.nombre"), valor: cuenta.nombre },
            { etiqueta: texto("talento.cuenta.correo"), valor: cuenta.correo },
          ]}
        />
      </Tarjeta>
      {negocio ? (
        <Tarjeta etiqueta={texto("talento.cuenta.su_negocio")}>
          <Titulo nivel={2}>{negocio.nombre}</Titulo>
          <ListaDeDatos
            datos={[
              {
                etiqueta: texto("talento.cuenta.ruc"),
                valor: negocio.empresa.identificadorTributario,
              },
              ...negocio.locales.map((l) => ({
                etiqueta: texto("talento.cuenta.local"),
                valor: `${l.nombre}, ${l.direccion}`,
              })),
            ]}
          />
        </Tarjeta>
      ) : (
        <Tarjeta>
          <Titulo nivel={2}>{texto("talento.cuenta.sin_negocio_titulo")}</Titulo>
          <Parrafo>{texto("talento.cuenta.sin_negocio_texto")}</Parrafo>
          <BotonALaPagina to="/abrir-negocio" intent="principal" ancho="completo">
            {texto("talento.cuenta.abrir_negocio")}
          </BotonALaPagina>
        </Tarjeta>
      )}
      <Boton intent="secundario" ancho="completo" cargando={saliendo} onClick={salir}>
        {texto("talento.cuenta.salir")}
      </Boton>
    </>
  );
}

const cuenta_ = createRoute({
  getParentRoute: () => raiz,
  path: "/cuenta",
  loader: async () => {
    const cuenta = await cuentaOEntrar();
    if (!cuenta.negocioActivo) return { cuenta, negocio: null };
    const negocio = await pedir<MiNegocio>("/api/negocio");
    return { cuenta, negocio: negocio.ok ? negocio.datos : null };
  },
  component: Cuenta,
});

export { cuenta_ as cuenta };
