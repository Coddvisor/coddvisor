// La invitación al equipo de Coddvisor hasta donde llega quien todavía no entró (RF-TAL-52, EX-04): su tarjeta y «Continuar
// con Google». Llega con la primera bajada, porque es lo que abre quien viene de su correo (RF-TAL-27); lo que sigue, casi
// todo con cuenta, baja aparte. El código llega después de «#» y se guarda en esta pestaña mientras entra con Google. A
// quien no entró solo se le dice que hay una invitación: ni quién invita, ni el rol, ni el correo. Lo decide el servidor.
import type { InvitacionAlEquipoVista } from "@coddvisor/identidad/contratos";
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { texto } from "@coddvisor/textos";
import { AvisoDeError, Boton, BotonDeGoogle, Parrafo, Tarjeta, Titulo } from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { entrarConGoogle, pedir } from "../cliente.ts";
import { codigoDelEnlace, GUARDADO_DEL_EQUIPO } from "../codigo-de-invitacion.ts";
import { recuperarElFoco } from "../pagina-abierta.ts";
import { EntradaDesdeOtraApp } from "../piezas/entrada-desde-otra-app.tsx";
import { A_LA_INVITACION_AL_EQUIPO } from "../regreso.ts";

export type AntesDeEntrar =
  | { readonly paso: "sin_codigo" }
  | { readonly paso: "fallo"; readonly clave: string }
  /** Espera respuesta, y quien mira todavía no entró. */
  | { readonly paso: "entrar"; readonly codigo: string };

/** Entró, o la invitación ya no vale: lo dice la pantalla que baja aparte. */
export interface LoQueSigue {
  readonly paso: "sigue";
  readonly codigo: string;
  /** `anterior`: el enlace no es el vigente. `sin_cuenta`: volvió de Google con uno que no tiene cuenta. */
  readonly vista: InvitacionAlEquipoVista | "anterior" | "sin_cuenta";
}

/** Google volvió sin entrar: ese correo no tiene cuenta, y esta invitación, que es de otro, no se la da. */
const SIN_CUENTA = "identidad.entrar.errores.sin_alta";

export async function verLaInvitacion(
  error: string | undefined,
): Promise<AntesDeEntrar | LoQueSigue> {
  const codigo = codigoDelEnlace(GUARDADO_DEL_EQUIPO);
  if (!codigo) return { paso: "sin_codigo" };
  const r = await pedir<InvitacionAlEquipoVista>("/api/equipo/invitacion/ver", {
    metodo: "POST",
    cuerpo: { codigo },
  });
  if (!r.ok) {
    if (r.estado === 400) return { paso: "sin_codigo" };
    // El enlace no es el vigente: se envió otra vez, o nunca fue.
    if (r.estado === 404) return { paso: "sigue", codigo, vista: "anterior" };
    return { paso: "fallo", clave: r.clave };
  }
  const { situacion, esSuya } = r.datos;
  const sinCuenta = error !== undefined && claveDelErrorAlEntrar(error) === SIN_CUENTA;
  if (sinCuenta && (situacion === "de_otro_correo" || (situacion === "pendiente" && !esSuya)))
    return { paso: "sigue", codigo, vista: "sin_cuenta" };
  if (situacion === "pendiente" && !esSuya) return { paso: "entrar", codigo };
  return { paso: "sigue", codigo, vista: r.datos };
}

export function Hoja({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Tarjeta>
      <Titulo>{titulo}</Titulo>
      {children}
    </Tarjeta>
  );
}

/** Lo que dice Google si volvió sin entrar, o nulo. */
export const loQueDijoGoogle = (error: string | undefined): string | null =>
  error === undefined ? null : texto(claveDelErrorAlEntrar(error));

/** Entrar con Google y volver aquí. Dentro de otra aplicación, Google no deja: se dice, con el enlace para llevárselo. */
export function ConGoogle({
  codigo,
  error,
}: {
  codigo: string | null;
  /** La frase, no su clave. */
  error: string | null;
}) {
  const [dice, setDice] = useState(error);
  return (
    <>
      {codigo ? <EntradaDesdeOtraApp camino={`/equipo/invitacion#${codigo}`} /> : null}
      {dice ? <AvisoDeError>{dice}</AvisoDeError> : null}
      <BotonDeGoogle
        alTocar={async () => {
          setDice(null);
          const clave = await entrarConGoogle(A_LA_INVITACION_AL_EQUIPO);
          setDice(clave && texto(clave));
        }}
      >
        {texto("talento.entrar.boton")}
      </BotonDeGoogle>
    </>
  );
}

export function LaInvitacionAntesDeEntrar({
  estado,
  error,
}: {
  estado: AntesDeEntrar;
  error: string | undefined;
}) {
  const router = useRouter();
  return (
    <Hoja titulo={texto("talento.invitacion_al_equipo.titulo")}>
      {estado.paso === "entrar" ? (
        <>
          <Parrafo>{texto("talento.invitacion_al_equipo.entrar_texto")}</Parrafo>
          <ConGoogle codigo={estado.codigo} error={loQueDijoGoogle(error)} />
        </>
      ) : (
        <AvisoDeError>
          {texto(estado.paso === "fallo" ? estado.clave : "identidad.invitacion.sin_codigo")}
        </AvisoDeError>
      )}
      {estado.paso === "fallo" ? (
        <Boton
          intent="secundario"
          ancho="completo"
          onClick={() => void router.invalidate({ sync: true }).then(recuperarElFoco)}
        >
          {texto("talento.error.reintentar")}
        </Boton>
      ) : null}
    </Hoja>
  );
}
