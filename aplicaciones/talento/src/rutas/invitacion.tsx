// La invitación a un equipo (RF-TAL-18): la ficha con el negocio, el rol y el
// local, y «Aceptar la invitación». El enlace trae su código después de «#»,
// que nunca llega al servidor en la dirección: la página lo lee, lo guarda en
// esta pestaña y lo saca de la barra. Si no entró, entra con Google y vuelve
// aquí; al aceptar, el negocio queda activo y va a sus avisos.
import type { InvitacionVista } from "@coddvisor/identidad/contratos";
import { existe, texto } from "@coddvisor/textos";
import {
  AvisoDeError,
  Boton,
  BotonDeGoogle,
  ListaDeDatos,
  Parrafo,
  Tarjeta,
  Titulo,
} from "@coddvisor/ui-web";
import { createRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { entrarConGoogle, pedir } from "../cliente.ts";
import { BotonALaPagina } from "../enlaces.ts";
import { momento } from "../formato.ts";
import { EntradaDesdeOtraApp } from "../piezas/entrada-desde-otra-app.tsx";
import { raiz } from "./raiz.tsx";

type Vista = (typeof InvitacionVista)["_output"];

/** Dónde se guarda el código mientras la persona entra con Google: solo en esta pestaña. */
const GUARDADO = "coddvisor.invitacion";

/** El código del enlace: el de la dirección, o el guardado si volvió de Google. */
function codigoDelEnlace(): string | null {
  const delEnlace = window.location.hash.slice(1);
  if (delEnlace) {
    sessionStorage.setItem(GUARDADO, delEnlace);
    // Fuera de la barra. Solo dentro de otra aplicación se vuelve a escribir, en
    // el enlace para copiar; ver y aceptar la invitación pide su correo.
    history.replaceState(history.state, "", window.location.pathname);
    return delEnlace;
  }
  return sessionStorage.getItem(GUARDADO);
}

type Estado =
  | { paso: "sin_codigo" }
  | { paso: "entrar"; codigo: string }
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
  if (r.estado === 401) return { paso: "entrar", codigo };
  // Ya no vale o no existe: el código guardado no sirve para nada más.
  if (r.estado === 404 || r.estado === 410 || r.estado === 400) sessionStorage.removeItem(GUARDADO);
  if (r.estado === 400) return { paso: "sin_codigo" };
  return { paso: "fallo", clave: r.clave };
}

/** Entrar desde la invitación: el botón de Google del catálogo, el mismo de «Entrar» (EX-18). */
function Entrar({ codigo }: { readonly codigo: string }) {
  const [clave, setClave] = useState<string | null>(null);
  return (
    <Tarjeta titulo={texto("identidad.invitacion.entrar_titulo")}>
      <Parrafo>{texto("identidad.invitacion.entrar_texto")}</Parrafo>
      {/* Con su código, a la vista: la barra ya no lo tiene y otro navegador no lo
          guardó. El servidor solo se lo muestra al correo invitado. */}
      <EntradaDesdeOtraApp camino={`/invitacion#${codigo}`} />
      {clave ? <AvisoDeError>{texto(clave)}</AvisoDeError> : null}
      <BotonDeGoogle
        alTocar={async () => {
          setClave(null);
          setClave(await entrarConGoogle("/invitacion"));
        }}
      >
        {texto("talento.entrar.boton")}
      </BotonDeGoogle>
    </Tarjeta>
  );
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
      await router.navigate({ to: "/avisos" });
      return;
    }
    setAceptando(false);
    setError(texto(r.clave));
  }

  const aceptada = vista.situacion === "aceptada";
  return (
    <Tarjeta>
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
          <BotonALaPagina to="/avisos" intent="secundario" ancho="completo">
            {texto("identidad.invitacion.ir_a_avisos")}
          </BotonALaPagina>
        </>
      ) : (
        <Boton intent="principal" ancho="completo" cargando={aceptando} onClick={aceptar}>
          {texto("identidad.invitacion.aceptar")}
        </Boton>
      )}
    </Tarjeta>
  );
}

function Invitacion() {
  const estado = invitacion.useLoaderData();
  return (
    <>
      <Titulo>{texto("identidad.invitacion.titulo")}</Titulo>
      <Parrafo>{texto("identidad.invitacion.texto")}</Parrafo>
      {estado.paso === "sin_codigo" ? (
        <AvisoDeError>{texto("identidad.invitacion.sin_codigo")}</AvisoDeError>
      ) : null}
      {estado.paso === "fallo" ? <AvisoDeError>{texto(estado.clave)}</AvisoDeError> : null}
      {estado.paso === "entrar" ? <Entrar codigo={estado.codigo} /> : null}
      {estado.paso === "ver" ? <Ficha codigo={estado.codigo} vista={estado.vista} /> : null}
    </>
  );
}

export const invitacion = createRoute({
  getParentRoute: () => raiz,
  path: "/invitacion",
  staticData: { lado: "ninguno", pestana: null, ancho: "columna" },
  loader: cargar,
  component: Invitacion,
});
