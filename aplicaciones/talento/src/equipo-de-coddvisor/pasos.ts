// En qué va el panel de «Equipo de Coddvisor» (RF-TAL-52): es uno solo y cambia por dentro. Y lo que se dice de alguien a
// quien se quiso invitar y ya está, con lo que toca hacer en su lugar.
import type { InvitacionAlEquipoHecha, PersonasDelEquipo } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/equipo";
import { frase } from "../formato.ts";
import type { Invitacion, Persona } from "./datos.ts";
import { nombreDelRol } from "./roles.ts";

/** A quién se está invitando. Queda hasta enviarla, aunque se cierre el panel (EX-12). */
export interface Borrador {
  readonly nombre: string;
  readonly correo: string;
  readonly rol: string;
}

export type Panel =
  | { readonly ve: "datos" }
  | {
      readonly ve: "ya_esta";
      /** Distinto del que pidió los datos: quien no ve la pantalla lo oye y sabe que algo pasó. */
      readonly titulo: string;
      readonly dice: string;
      /** Hasta cuándo vale la que ya tiene. */
      readonly ademas?: string;
      /** Lo que toca en su lugar, si desde aquí se puede. */
      readonly sigue?: Sigue | undefined;
    }
  | { readonly ve: "revision" }
  | { readonly ve: "lista"; readonly hecha: InvitacionAlEquipoHecha; readonly para: Borrador }
  | { readonly ve: "invitacion" | "reenviar"; readonly invitacion: Invitacion }
  | {
      readonly ve: "persona" | "rol" | "nombre" | "devolver";
      readonly persona: Persona;
      /** Otra persona llegó primero: qué no se hizo, encima de cómo quedó. */
      readonly nota?: string;
      /** El nombre que se estaba escribiendo cuando hubo que dar otra vez el código (EX-12). */
      readonly escrito?: string;
    };

interface Sigue {
  readonly boton: string;
  readonly panel: Panel;
}

/** Lo que distingue a un paso de otro: al cambiar, el panel empieza arriba y lo escrito en el anterior no pasa. */
export function claveDelPaso(p: Panel): string {
  const de =
    "persona" in p
      ? `${p.persona.correo} ${p.persona.lugarId} ${p.nota ? "nota" : ""}`
      : "invitacion" in p
        ? p.invitacion.id
        : "hecha" in p
          ? `${p.hecha.id} ${p.hecha.envio}`
          : "";
  return `${p.ve} ${de}`;
}

type Roles = PersonasDelEquipo["rolesQueSeDan"];

/** «Vence el 06/01/2027», «Vence hoy a las 15:42». */
export const venceEl = (i: Pick<Invitacion, "venceEn">): string =>
  frase(
    {
      hoy: "talento.integrantes.invitacion_vence_hoy",
      otro: "talento.integrantes.invitacion_vence",
    },
    i.venceEn,
  );

/** Ya tiene una invitación que espera respuesta: se envía otra vez. */
export const yaInvitada = (i: Invitacion, roles: Roles): Panel => ({
  ve: "ya_esta",
  titulo: texto("talento.equipo_de_coddvisor.tiene_invitacion"),
  dice: texto("talento.equipo_de_coddvisor.ya_invitada", {
    nombre: i.nombre,
    rol: nombreDelRol(i.rol, roles),
  }),
  ademas: venceEl(i),
  sigue: {
    boton: texto("talento.equipo_de_coddvisor.enviarla_otra_vez"),
    panel: { ve: "reenviar", invitacion: i },
  },
});

/** Ya es del equipo, o estuvo: se le cambia el rol o se le devuelve el acceso, si desde aquí se puede. */
export function yaEsDelEquipo(p: Persona, roles: Roles): Panel {
  const ya = (dice: string, sigue?: Sigue): Panel => ({
    ve: "ya_esta",
    titulo: texto(
      p.tieneAcceso
        ? "talento.equipo_de_coddvisor.es_del_equipo"
        : "talento.equipo_de_coddvisor.estuvo",
    ),
    dice,
    sigue,
  });
  if (p.esUnoMismo) return ya(texto("talento.equipo_de_coddvisor.es_su_correo"));
  if (p.tieneAcceso)
    return ya(
      texto("talento.equipo_de_coddvisor.ya_es", {
        nombre: p.nombre,
        rol: nombreDelRol(p.rol, roles),
      }),
      p.esDelPiso
        ? undefined
        : {
            boton: texto("talento.integrantes.cambiar_rol"),
            panel: { ve: "rol", persona: p },
          },
    );
  if (!p.cuentaActiva) return ya(texto("identidad.errores.cuenta_ya_no_activa"));
  if (p.eraDelPiso) return ya(texto("identidad.errores.era_del_piso"));
  return ya(texto("identidad.errores.estuvo_en_el_equipo"), {
    boton: texto("talento.integrantes.reactivar"),
    panel: { ve: "devolver", persona: p },
  });
}
