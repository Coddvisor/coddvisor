// Cómo se muestra un rol del equipo de Coddvisor (RF-TAL-52, RF-TAL-25). Cuáles se pueden dar, en qué orden y con qué
// nombre lo dice el servidor; aquí va lo que explica a los que ya se conocen. Uno nuevo sale con su nombre, sin explicación.
import type { PersonasDelEquipo } from "@coddvisor/identidad/contratos";
import { existe, texto } from "@coddvisor/textos/equipo";
import type { Opcion } from "@coddvisor/ui-web";

type Roles = PersonasDelEquipo["rolesQueSeDan"];

const LO_QUE_PUEDE: Readonly<Record<string, string>> = {
  solo_cifras: "talento.equipo_de_coddvisor.roles.solo_cifras",
  revisor: "talento.equipo_de_coddvisor.roles.revisor",
  administrador: "talento.equipo_de_coddvisor.roles.administrador",
};
/** A qué rol del panel del sitio se parece: ayuda a quien ya conoce ese. */
const EN_EL_SITIO: Readonly<Record<string, string>> = {
  solo_cifras: "talento.equipo_de_coddvisor.en_el_sitio.solo_cifras",
  revisor: "talento.equipo_de_coddvisor.en_el_sitio.revisor",
  administrador: "talento.equipo_de_coddvisor.en_el_sitio.administrador",
};
/** El que viene marcado al invitar, si se puede dar: es para lo que más se invita (la maqueta aprobada). */
const EL_DE_SIEMPRE = "revisor";

/** El nombre de un rol: el que dice el servidor, el del catálogo o, si nadie lo conoce, su código. */
export function nombreDelRol(codigo: string, roles: Roles = []): string {
  const clave =
    roles.find((r) => r.codigo === codigo)?.clave ?? `identidad.roles_del_equipo.${codigo}`;
  return existe(clave) ? texto(clave) : codigo;
}

export const loQuePuede = (codigo: string): string | null => {
  const clave = LO_QUE_PUEDE[codigo];
  return clave ? texto(clave) : null;
};

export const rolDeSiempre = (roles: Roles): string =>
  (roles.find((r) => r.codigo === EL_DE_SIEMPRE) ?? roles[0])?.codigo ?? "";

/** Los que se pueden dar y, si se está cambiando el de alguien, también el que tiene. */
export function opcionesDeRol(roles: Roles, elQueTiene?: string): Opcion[] {
  const codigos = roles.map((r) => r.codigo);
  if (elQueTiene && !codigos.includes(elQueTiene)) codigos.unshift(elQueTiene);
  return codigos.map((valor) => ({
    valor,
    texto: nombreDelRol(valor, roles),
    detalles: [LO_QUE_PUEDE[valor], EN_EL_SITIO[valor]].flatMap((c) => (c ? [texto(c)] : [])),
  }));
}
