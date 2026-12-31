// Cómo monta identidad Coddvisor Talento: su origen, su cookie, su pantalla de
// entrar, los orígenes desde donde acepta cambios y qué rutas no son de un
// negocio. identidad no sabe de Talento; esto lo pone la aplicación. El sistema
// de gestión pasará los suyos.
import type { EntradaDeLaAplicacion, Ruta } from "@coddvisor/identidad/servidor";
import type { Entorno } from "./entorno.ts";

/** Cómo se llama Talento en el catálogo de sistemas de la base. */
export const SISTEMA_DE_TALENTO = "talento";

/** La cookie de la sesión de Talento. El prefijo __Host- obliga a Secure, Path=/ y ningún Domain. */
export const COOKIE_DE_TALENTO = "__Host-coddvisor-talento";

export function entradaDeTalento(
  entorno: Pick<Entorno, "TALENTO_ORIGEN" | "ORIGENES_DE_CONFIANZA">,
): EntradaDeLaAplicacion {
  const origen = entorno.TALENTO_ORIGEN;
  return {
    origen,
    origenesDeConfianza: [
      origen,
      ...(entorno.ORIGENES_DE_CONFIANZA ?? []).filter((o) => o !== origen),
    ],
    cookie: { nombre: COOKIE_DE_TALENTO, prefijo: "coddvisor-talento" },
    urlDeError: `${origen}/entrar`,
    nombreParaLaAppDeCodigos: "Coddvisor Talento",
    // Sus sesiones son de Talento: no ve las del sistema.
    sistema: SISTEMA_DE_TALENTO,
  };
}

/**
 * Lo de Talento que no es de una persona ni de un negocio, además de las rutas
 * de identidad: la pestaña no se compara (R24, decisión 4). Abrir un negocio
 * tampoco: crea uno nuevo. Todo lo que no está aquí ni en
 * DE_LA_PERSONA_EN_TALENTO se compara, también una ruta nueva.
 */
export const LIBRES_DE_TALENTO: readonly Ruta[] = [
  { metodo: "GET", camino: /^\/api\/salud$/ },
  // Lo que la pantalla de entrar pregunta sin sesión (RF-TAL-55).
  { metodo: "GET", camino: /^\/api\/entrada$/ },
  { metodo: "POST", camino: /^\/api\/negocios$/ },
  { camino: /^\/api\/talento\/publico\// },
  { metodo: "POST", camino: /^\/api\/talento\/visitas$/ },
  { camino: /^\/api\/equipo\/talento\// },
  // Quien abre su invitación al equipo todavía no es de ningún negocio, y quizás no entró (RF-TAL-52).
  { metodo: "POST", camino: /^\/api\/equipo\/invitacion\/(ver|aceptar)$/ },
];

/**
 * Lo de quien busca trabajo: su perfil, sus términos, postular, sus
 * postulaciones y sus entrevistas. No es de ningún negocio y en
 * Talento no se compara nada, tampoco quién es: quien busca trabajo no nota
 * ningún cambio. Los términos del negocio (/api/talento/negocio/terminos) sí se
 * comparan.
 */
export const DE_LA_PERSONA_EN_TALENTO: readonly Ruta[] = [
  { camino: /^\/api\/talento\/perfil$/ },
  { camino: /^\/api\/talento\/terminos(\/aceptar)?$/ },
  { metodo: "POST", camino: /^\/api\/talento\/postulaciones$/ },
  { camino: /^\/api\/talento\/mis-postulaciones(\/|$)/ },
  { metodo: "POST", camino: /^\/api\/talento\/entrevistas\// },
];

/**
 * Lo de la persona que sí compara quién es, si la pestaña lo dice: escribirle a
 * Coddvisor (RF-TAL-47). Con otra cuenta abierta en otra pestaña, el mensaje
 * saldría a nombre de otra persona y el equipo le respondería a ella. Y olvidarse
 * (RF-TAL-16): olvidaría a la otra, y eso no se deshace. No compara el negocio:
 * también quien tiene uno escribe y se olvida como persona. Y sus
 * novedades (RF-TAL-63): la campana diría el número de la otra, y marcaría vistas las que ella no vio.
 * Y mover el equipo de Coddvisor (RF-TAL-52): invitar o quitar quedaría anotado a
 * nombre de otra persona.
 */
export const DE_LA_PERSONA_CON_SU_CUENTA: readonly Ruta[] = [
  { metodo: "POST", camino: /^\/api\/talento\/mensajes$/ },
  { metodo: "POST", camino: /^\/api\/talento\/olvidarme$/ },
  // El equipo de Coddvisor (RF-TAL-52): lo que se cambia queda anotado con quién.
  { camino: /^\/api\/equipo\/personas(\/|$)/ },
  { camino: /^\/api\/talento\/mis-novedades(\/cuenta|\/vistas)?$/ },
  // De qué lado está, qué se retira si acepta una invitación, y leer que su perfil
  // se borra (RF-TAL-60): lo de otra persona no se le dice a esta pestaña.
  { metodo: "GET", camino: /^\/api\/talento\/mi-lado$/ },
  { metodo: "GET", camino: /^\/api\/talento\/al-aceptar\// },
  { metodo: "POST", camino: /^\/api\/talento\/perfil\/aviso-de-borrado$/ },
  // Dónde trabaja, y dejar un negocio.
  { camino: /^\/api\/cuenta\/negocios(\/|$)/ },
];

/**
 * Lo de Talento que no se deshace y en que la pestaña siempre dice quién es: leer
 * que su perfil se borra fija la fecha (RF-TAL-60), y solo a quien lo leyó.
 */
export const SIN_VUELTA_ATRAS_EN_TALENTO: readonly Ruta[] = [
  { metodo: "POST", camino: /^\/api\/talento\/perfil\/aviso-de-borrado$/ },
];
