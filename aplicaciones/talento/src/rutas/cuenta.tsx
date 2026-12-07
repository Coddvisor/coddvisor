// Su cuenta: quién entró y su negocio, si ya lo registró. Sin sesión, a entrar.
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

/**
 * El negocio activo de la cuenta. 404 dice que ya no tiene uno vigente; otro
 * error (sin red, el servidor) se muestra como error, nunca como «sin negocio»:
 * eso la llevaría a registrar un segundo negocio.
 */
export async function negocioActivo(cuenta: CuentaActual): Promise<MiNegocio | null> {
  if (!cuenta.negocioActivo) return null;
  const r = await pedir<MiNegocio>("/api/negocio");
  if (r.ok) return r.datos;
  if (r.estado === 404) return null;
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
        <Tarjeta titulo={texto("talento.cuenta.su_negocio")}>
          <ListaDeDatos
            datos={[
              { etiqueta: texto("talento.cuenta.razon_social"), valor: negocio.nombre },
              {
                etiqueta: texto("talento.cuenta.ruc"),
                valor: negocio.empresa.identificadorTributario,
              },
              ...negocio.locales.flatMap((l) => [
                {
                  etiqueta: texto("talento.cuenta.local"),
                  valor: texto("talento.cuenta.local_valor", {
                    nombre: l.nombre,
                    direccion: l.direccion,
                  }),
                },
                ...(l.distrito
                  ? [{ etiqueta: texto("talento.cuenta.distrito"), valor: l.distrito }]
                  : []),
              ]),
            ]}
          />
          <Parrafo tono="suave">{texto("talento.cuenta.negocio_listo")}</Parrafo>
          <BotonALaPagina to="/avisos" intent="principal" ancho="completo">
            {texto("talento.cuenta.ir_a_avisos")}
          </BotonALaPagina>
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
      <Boton intent="enlace" cargando={saliendo} onClick={salir}>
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
    return { cuenta, negocio: await negocioActivo(cuenta) };
  },
  component: Cuenta,
});

export { cuenta_ as cuenta };
