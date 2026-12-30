// Qué dice cada cambio del historial del equipo de Coddvisor (RF-TAL-52, RF-TAL-25), en una frase. Si la invitación ya se
// cerró, o pasaron los años que se guarda el nombre, no dice a quién. Un cambio que la pantalla no conoce también se dice.
import type { PersonasDelEquipo } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/equipo";
import type { Cambio } from "./datos.ts";
import { nombreDelRol } from "./roles.ts";

const FRASES: Readonly<Record<string, string>> = {
  invitacion_enviada: "talento.equipo_de_coddvisor.cambio.invito",
  invitacion_reenviada: "talento.equipo_de_coddvisor.cambio.reenvio",
  invitacion_cancelada: "talento.equipo_de_coddvisor.cambio.cancelo",
  invitacion_aceptada: "talento.equipo_de_coddvisor.cambio.acepto",
  invitacion_sin_efecto: "talento.equipo_de_coddvisor.cambio.sin_efecto",
  nombre_corregido: "talento.equipo_de_coddvisor.cambio.nombre",
  rol_cambiado: "talento.equipo_de_coddvisor.cambio.rol",
  acceso_quitado: "talento.equipo_de_coddvisor.cambio.quito",
  acceso_devuelto: "talento.equipo_de_coddvisor.cambio.devolvio",
};

export function quePaso(c: Cambio, roles: PersonasDelEquipo["rolesQueSeDan"]): string {
  const clave = FRASES[c.tipo];
  if (!clave) return texto("talento.equipo_de_coddvisor.cambio.otro");
  const unaPersona = texto("talento.equipo_de_coddvisor.una_persona");
  const rol = (codigo: string | null | undefined) => (codigo ? nombreDelRol(codigo, roles) : "");
  const esDeNombre = c.tipo === "nombre_corregido";
  return texto(clave, {
    nombre: c.aQuien ?? unaPersona,
    rol: rol(c.invitacion?.rol),
    antes: esDeNombre ? (c.nombreAntes ?? unaPersona) : rol(c.rolAntes),
    despues: esDeNombre ? (c.nombreDespues ?? unaPersona) : rol(c.rolDespues),
  });
}

/** Quién lo hizo. Lo del flujo revisado y lo que hizo la base sola no dicen quién. */
export const quienLoHizo = (c: Cambio): string =>
  c.quien ??
  texto(
    c.origen === "panel"
      ? "talento.equipo_de_coddvisor.ya_no_se_guarda"
      : "talento.equipo_de_coddvisor.fuera_del_panel",
  );
