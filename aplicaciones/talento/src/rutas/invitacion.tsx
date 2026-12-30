// La invitación a un equipo (RF-TAL-18), en una tarjeta centrada (EX-08): la
// ficha con el negocio, el rol y el local, y «Aceptar la invitación». El enlace
// trae su código después de «#», que nunca llega al servidor en la dirección: la
// página lo lee, lo guarda en esta pestaña y lo saca de la barra. Si no entró,
// entra (piezas/entrada.tsx) y vuelve aquí; al aceptar, el negocio queda activo y va a
// sus avisos.
import type { EntradaConCorreo, InvitacionVista } from "@coddvisor/identidad/contratos";
import { existe, texto } from "@coddvisor/textos";
import { AvisoDeError, Boton, ListaDeDatos, Parrafo, Tarjeta, Titulo } from "@coddvisor/ui-web";
import { createRoute, useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { pedir } from "../cliente.ts";
import { codigoDelEnlace, GUARDADO } from "../codigo-de-invitacion.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { comoSeEntra } from "../entrada.ts";
import { momento } from "../formato.ts";
import { Entrada } from "../piezas/entrada.tsx";
import { A_LA_INVITACION } from "../regreso.ts";
import { raiz } from "./raiz.tsx";

type Vista = (typeof InvitacionVista)["_output"];

type Estado =
  | { paso: "sin_codigo" }
  | { paso: "entrar"; codigo: string; seEntra: EntradaConCorreo }
  | { paso: "fallo"; clave: string }
  | { paso: "ver"; codigo: string; vista: Vista };

async function cargar(): Promise<Estado> {
  const codigo = codigoDelEnlace();
  if (!codigo) return { paso: "sin_codigo" };
  const r = await pedir<Vista>("/api/invitaciones/ver", {
    metodo: "POST",
    cuerpo: { codigo },
  });
  if (r.ok) return { paso: "ver", codigo, vista: r.datos };
  if (r.estado === 401) return { paso: "entrar", codigo, seEntra: await comoSeEntra() };
  // Ya no vale o no existe: el código guardado no sirve para nada más.
  if (r.estado === 404 || r.estado === 410 || r.estado === 400) sessionStorage.removeItem(GUARDADO);
  if (r.estado === 400) return { paso: "sin_codigo" };
  return { paso: "fallo", clave: r.clave };
}

function Ficha({ codigo, vista }: { codigo: string; vista: Vista }) {
  const router = useRouter();
  const [aceptando, setAceptando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function aceptar() {
    setAceptando(true);
    setError(null);
    const r = await pedir<{ negocioId: string }>("/api/invitaciones/aceptar", {
      metodo: "POST",
      cuerpo: { codigo },
    });
    if (r.ok) {
      sessionStorage.removeItem(GUARDADO);
      await router.invalidate();
      await router.navigate({ to: "/negocio/inicio" });
      return;
    }
    setAceptando(false);
    setError(texto(r.clave));
  }

  const aceptada = vista.situacion === "aceptada";
  return (
    <>
      <ListaDeDatos
        datos={[
          { etiqueta: texto("identidad.invitacion.negocio"), valor: vista.negocio },
          {
            etiqueta: texto("identidad.invitacion.rol"),
            valor: existe(vista.rol.clave) ? texto(vista.rol.clave) : vista.rol.codigo,
          },
          {
            etiqueta: texto("identidad.invitacion.local"),
            valor: vista.local ?? texto("identidad.invitacion.todo_el_negocio"),
          },
          ...(aceptada
            ? []
            : [{ etiqueta: texto("identidad.invitacion.vence"), valor: momento(vista.venceEn) }]),
        ]}
      />
      {error ? <AvisoDeError>{error}</AvisoDeError> : null}
      {aceptada ? (
        <>
          <Parrafo>{texto("identidad.invitacion.ya_aceptada")}</Parrafo>
          <BotonALaPagina to="/negocio/inicio" intent="secundario" ancho="completo">
            {texto("identidad.invitacion.ir_a_inicio")}
          </BotonALaPagina>
        </>
      ) : (
        <Boton intent="principal" ancho="completo" cargando={aceptando} onClick={aceptar}>
          {texto("identidad.invitacion.aceptar")}
        </Boton>
      )}
    </>
  );
}

/** La tarjeta de la invitación, con lo que toque en cada paso. */
function TarjetaDeLaInvitacion({ children }: { readonly children: ReactNode }) {
  return (
    <Tarjeta>
      <Titulo>{texto("identidad.invitacion.titulo")}</Titulo>
      <Parrafo>{texto("identidad.invitacion.texto")}</Parrafo>
      {children}
    </Tarjeta>
  );
}

function Invitacion() {
  const estado = invitacion.useLoaderData();
  const { error } = invitacion.useSearch();
  if (estado.paso === "entrar")
    return (
      <Entrada
        comoSeEntra={estado.seEntra}
        errorDeVuelta={error}
        regreso={A_LA_INVITACION}
        // Con su código, a la vista: la barra ya no lo tiene y otro navegador no lo
        // guardó. El servidor solo se lo muestra al correo invitado.
        otraApp={{ camino: `/invitacion#${estado.codigo}` }}
      >
        {(formas) => (
          <TarjetaDeLaInvitacion>
            <Titulo nivel={2}>{texto("identidad.invitacion.entrar_titulo")}</Titulo>
            <Parrafo>{texto("identidad.invitacion.entrar_texto")}</Parrafo>
            {formas}
          </TarjetaDeLaInvitacion>
        )}
      </Entrada>
    );
  return (
    <TarjetaDeLaInvitacion>
      {estado.paso === "sin_codigo" ? (
        <AvisoDeError>{texto("identidad.invitacion.sin_codigo")}</AvisoDeError>
      ) : null}
      {estado.paso === "fallo" ? <AvisoDeError>{texto(estado.clave)}</AvisoDeError> : null}
      {estado.paso === "ver" ? <Ficha codigo={estado.codigo} vista={estado.vista} /> : null}
    </TarjetaDeLaInvitacion>
  );
}

export const invitacion = createRoute({
  getParentRoute: () => raiz,
  path: "/invitacion",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  validateSearch: (s: Record<string, unknown>): { error?: string } =>
    typeof s.error === "string" ? { error: s.error } : {},
  loader: cargar,
  component: Invitacion,
});
