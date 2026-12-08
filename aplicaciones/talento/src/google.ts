// Entrar con Google y volver a una página de la web: a su cuenta, o a la
// invitación que se estaba abriendo. Si sale bien, el navegador se va a Google
// y no vuelve de aquí; si no, devuelve la clave del error para decirlo.
import { claveDelErrorAlEntrar } from "@coddvisor/identidad/contratos/errores";
import { pedir } from "./api.ts";

export async function entrarConGoogle(volverA: "/cuenta" | "/invitacion"): Promise<string> {
  const r = await pedir<{ url?: unknown }>("/api/auth/sign-in/social", {
    metodo: "POST",
    cuerpo: {
      provider: "google",
      callbackURL: volverA,
      errorCallbackURL: "/entrar",
      disableRedirect: true,
    },
  });
  if (r.ok && typeof r.datos?.url === "string") {
    window.location.assign(r.datos.url);
    return new Promise<string>(() => {});
  }
  // Sin red lo dice así; lo demás es nuestro, no de Google.
  return r.ok ? claveDelErrorAlEntrar(null) : r.clave;
}
