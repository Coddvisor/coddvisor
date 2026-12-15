// Cómo monta identidad Coddvisor Talento: su origen, su cookie, su pantalla de
// entrar y los orígenes desde donde acepta cambios. identidad no sabe de
// Talento; esto lo pone la aplicación. El sistema de gestión pasará los suyos.
import type { EntradaDeLaAplicacion } from "@coddvisor/identidad/servidor";
import type { Entorno } from "./entorno.ts";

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
    sistema: "talento",
  };
}
