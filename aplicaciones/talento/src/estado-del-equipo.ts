// En qué paso está quien abre el panel del equipo (RF-TAL-06, R13 decisión 6): lo leen la ruta, antes de
// pintar, y la pantalla, después de dar el código.
import type { Catalogos, Cola } from "@coddvisor/empleo/contratos";
import type { CuentaActual } from "@coddvisor/identidad/contratos";
import { redirect } from "@tanstack/react-router";
import { catalogos } from "./catalogos.ts";
import { pedir } from "./cliente.ts";

export type Estado =
  | { paso: "fuera" }
  // Entró con un código: el panel se abre solo entrando con Google (RF-TAL-55). Se dice igual a quien no es del equipo.
  | { paso: "con_google" }
  | { paso: "sin_la_cola" }
  // Su rol no revisa avisos y ve las cifras, ya abiertas: esa es su parte del panel.
  | { paso: "a_las_cifras" }
  // `deCifras`: su rol solo ve las cifras; la página lleva ese nombre, que es el de su fila (EX-22).
  | { paso: "anotar"; deCifras: boolean }
  // `pendiente`: preparó su app y todavía no la confirmó con un código; puede preparar otra.
  | { paso: "codigo"; direccion: string | null; pendiente: boolean; deCifras: boolean }
  | { paso: "cola"; cola: Cola; cat: Catalogos };

export type SituacionDeLaApp = "sin_anotar" | "pendiente" | "activo";
export type PasoDeLaApp = Extract<Estado, { paso: "anotar" | "codigo" }>;
/** Lo que falta para abrir una pantalla del panel, o que no es para quien mira (piezas/entrar-al-panel.tsx). */
export type PasoParaEntrar = PasoDeLaApp | Extract<Estado, { paso: "fuera" | "con_google" }>;

export const pasoDeLaApp = (situacion: SituacionDeLaApp, deCifras: boolean): PasoDeLaApp =>
  situacion === "sin_anotar"
    ? { paso: "anotar", deCifras }
    : { paso: "codigo", direccion: null, pendiente: situacion === "pendiente", deCifras };

export async function estadoDelEquipo(): Promise<Estado> {
  const cola = await pedir<Cola>("/api/equipo/talento/revisiones");
  if (cola.ok) return { paso: "cola", cola: cola.datos, cat: await catalogos() };
  // Sin el segundo paso, sin ser del equipo o con un rol que no ve la cola, la
  // cola responde que no existe (R13, decisión 6). El segundo paso dice si es del
  // equipo, y la cuenta, qué partes ve su rol.
  if (cola.estado !== 404) throw new Error(cola.clave);
  const app = await pedir<{ situacion: SituacionDeLaApp }>("/api/equipo/segundo-paso");
  if (app.estado === 401) throw redirect({ to: "/entrar" });
  const cuenta = await pedir<CuentaActual>("/api/cuenta", { sinCache: true });
  if (cuenta.ok && cuenta.datos.entroCon === "codigo") return { paso: "con_google" };
  if (!app.ok) return { paso: "fuera" };
  // Es del equipo. Si su rol no ve la cola, el código no se la abre. Si ve las
  // cifras, va a ellas; si todavía están cerradas, el código las abre. Sin ninguna
  // de las dos se dice, y no se le pide el código, o lo pediría sin fin. Si la
  // cuenta no responde, se sigue al código.
  const partes = cuenta.ok ? cuenta.datos.partesDelEquipo : undefined;
  const deCifras = partes?.includes("cola") === false;
  if (partes && deCifras) {
    if (!partes.includes("cifras")) return { paso: "sin_la_cola" };
    // Cerradas responden 404. Con cualquier otro fallo, la pantalla de las cifras lo dice: el código no lo arregla.
    const lasCifras = await pedir("/api/equipo/talento/cifras?periodo=dia");
    if (lasCifras.ok || lasCifras.estado !== 404) return { paso: "a_las_cifras" };
  }
  return pasoDeLaApp(app.datos.situacion, deCifras);
}
