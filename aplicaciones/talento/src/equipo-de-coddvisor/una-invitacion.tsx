// Una invitación al equipo de Coddvisor que espera respuesta (RF-TAL-52): cómo va su correo, enviarla otra vez y cancelarla.
import type { InvitacionAlEquipoHecha } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/equipo";
import {
  AvisoDeError,
  AvisoFijo,
  Boton,
  IconoEnviar,
  IconoQuitar,
  ListaDeDatos,
  Parrafo,
  Pila,
} from "@coddvisor/ui-web";
import { useState } from "react";
import { operar } from "../cliente.ts";
import { type Fallo, textoDelFallo } from "../fallo.ts";
import { momento } from "../formato.ts";
import {
  CAMBIO,
  type DelPaso,
  leLlegaraA,
  type Rechazo,
  siSePerdioElPaso,
  Volver,
} from "./comun.tsx";
import { ConCodigo } from "./con-codigo.tsx";
import { buscarPorCorreo, type Invitacion, RUTA } from "./datos.ts";
import { ComoVaElCorreo, Correo, noSalio } from "./estados.tsx";
import type { Panel } from "./pasos.ts";
import { nombreDelRol } from "./roles.ts";

/** Ya no espera respuesta: el detalle dice cómo quedó. */
const CERRADA = "identidad.errores.invitacion_al_equipo_cerrada";

/**
 * Lo que hizo otra persona primero con una invitación: si ya se aceptó, se muestra a quien aceptó; si no, se dice y las
 * listas quedan al día. Falso si el fallo era otro.
 */
async function siYaNoEspera(
  r: Rechazo,
  i: Invitacion,
  { ir, releer, terminar }: DelPaso,
): Promise<boolean> {
  if (r.clave === CERRADA) {
    const persona =
      r.detalle?.[0] === "aceptada" ? await buscarPorCorreo("personas", i.correo) : null;
    if (!persona) {
      await terminar(texto(r.clave));
      return true;
    }
    await releer();
    ir({
      ve: "persona",
      persona,
      nota: {
        texto: texto("talento.equipo_de_coddvisor.acepto_antes", { nombre: persona.nombre }),
      },
    });
    return true;
  }
  if (r.clave !== CAMBIO) return false;
  await terminar(texto(r.clave));
  return true;
}

export function UnaInvitacion(
  p: DelPaso & { panel: Extract<Panel, { ve: "invitacion" | "reenviar" }> },
) {
  const { listas, sumaGente, ir, terminar, alOcupar } = p;
  const i = p.panel.invitacion;
  const [cancelando, setCancelando] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);

  async function cancelar() {
    setFallo(null);
    setCancelando(true);
    alOcupar(true);
    const r = await operar(`equipo:cancelar:${i.id}`, `${RUTA}/invitaciones/${i.id}/cancelar`, {
      cuerpo: { envio: i.envio },
    });
    alOcupar(false);
    setCancelando(false);
    if (r.ok) return terminar(texto("talento.equipo_de_coddvisor.invitacion_cancelada"));
    if (await siYaNoEspera(r, i, p)) return;
    setFallo(textoDelFallo(await siSePerdioElPaso(r, p.releer)));
  }

  return (
    <>
      {noSalio(i, listas.invitaciones.correoEncendido) ? (
        <AvisoFijo tono="aviso">
          {texto("talento.equipo_de_coddvisor.correo_no_salio_todavia")}
        </AvisoFijo>
      ) : null}
      <ListaDeDatos
        datos={[
          {
            etiqueta: texto("talento.equipo_de_coddvisor.su_correo"),
            valor: <Correo>{i.correo}</Correo>,
          },
          {
            etiqueta: texto("talento.equipo_de_coddvisor.rol"),
            valor: nombreDelRol(i.rol, listas.personas.rolesQueSeDan),
          },
          {
            etiqueta: texto("talento.equipo_de_coddvisor.quien_invito"),
            valor:
              i.invita && i.enviadaEn
                ? texto("talento.equipo_de_coddvisor.quien_y_cuando", {
                    quien: i.invita,
                    cuando: momento(i.enviadaEn),
                  })
                : i.invita,
          },
          {
            etiqueta: texto("talento.equipo_de_coddvisor.vale_hasta"),
            valor: momento(i.venceEn),
          },
          {
            etiqueta: texto("talento.equipo_de_coddvisor.como_va_el_correo"),
            valor: <ComoVaElCorreo i={i} encendido={listas.invitaciones.correoEncendido} />,
          },
        ]}
      />
      {sumaGente ? (
        <Boton
          intent="secundario"
          ancho="completo"
          icono={<IconoEnviar />}
          onClick={() => ir({ ve: "reenviar", invitacion: i })}
        >
          {texto("talento.equipo_de_coddvisor.enviar_otra_vez")}
        </Boton>
      ) : null}
      <Pila>
        <Parrafo tono="suave">{texto("talento.equipo_de_coddvisor.al_cancelar")}</Parrafo>
        {fallo ? <AvisoDeError>{fallo}</AvisoDeError> : null}
        <Boton
          intent="discreto"
          icono={<IconoQuitar />}
          cargando={cancelando}
          onClick={() => void cancelar()}
        >
          {texto("talento.integrantes.cancelar_invitacion")}
        </Boton>
      </Pila>
    </>
  );
}

export function EnviarOtraVez(
  p: DelPaso & { panel: Extract<Panel, { ve: "invitacion" | "reenviar" }> },
) {
  const { formulario, alOcupar, alResolver, ir, releer } = p;
  const i = p.panel.invitacion;
  async function enviar(codigo: string): Promise<Fallo | null> {
    const r = await operar<InvitacionAlEquipoHecha>(
      `equipo:reenviar:${i.id}`,
      `${RUTA}/invitaciones/${i.id}/reenviar`,
      { cuerpo: { envio: i.envio, codigo } },
    );
    if (r.ok) {
      ir({ ve: "lista", hecha: r.datos, para: i });
      alResolver(i.correo);
      await releer();
      return null;
    }
    return (await siYaNoEspera(r, i, p)) ? null : siSePerdioElPaso(r, releer);
  }
  return (
    <>
      <Volver alTocar={() => ir({ ve: "invitacion", invitacion: i })}>
        {texto("talento.equipo_de_coddvisor.volver")}
      </Volver>
      <ConCodigo id={formulario} alOcupar={alOcupar} alDar={enviar}>
        <ListaDeDatos datos={[leLlegaraA(i.correo)]} />
        <Parrafo>{texto("talento.equipo_de_coddvisor.enlace_nuevo")}</Parrafo>
      </ConCodigo>
    </>
  );
}
