// Mi cuenta: quién entró y su negocio, si ya lo registró. Sin sesión, a entrar.
// Aquí, lo que se lee antes de pintar; la pantalla, en su propio archivo: pantalla-de-cuenta.tsx.
import type { CuentaActual, MiNegocio, MisNegocios } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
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

/**
 * Dónde trabaja, para que pueda dejarlo (RF-TAL-60). Si no se pudo leer, la cuenta se ve sin
 * esa tarjeta: lo demás de la página no depende de ella.
 */
async function dondeTrabaja(cuenta: CuentaActual): Promise<MisNegocios["negocios"]> {
  if (!cuenta.trabajaEnUnNegocio) return [];
  const r = await pedir<MisNegocios>("/api/cuenta/negocios", { deLaCuenta: cuenta.id });
  return r.ok ? r.datos.negocios : [];
}

const cuenta_ = createRoute({
  getParentRoute: () => raiz,
  path: "/cuenta",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  loader: async () => {
    const cuenta = await cuentaOEntrar();
    const [negocio, lugares] = await Promise.all([negocioActivo(cuenta), dondeTrabaja(cuenta)]);
    // R39: si los catálogos fallan, o el servidor todavía no trae los asuntos, la cuenta se ve sin «Escríbanos».
    const cat = await catalogos().catch(() => null);
    return {
      cuenta,
      negocio,
      lugares,
      escribanos: cat?.escribanos ?? null,
    };
  },
  component: lazyRouteComponent(
    siYaNoEsta(() => import("./pantalla-de-cuenta.tsx")),
    "Cuenta",
  ),
});

export { cuenta_ as cuenta };
