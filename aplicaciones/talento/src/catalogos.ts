// Los catálogos de empleo (unidades, oficios, motivos del equipo): vienen del
// servidor con la clave de su texto; la pantalla nunca los escribe a mano.
import type { Catalogos } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { pedir } from "./cliente.ts";

/**
 * Cuánto se recuerdan: el minuto que el servidor dice que valen. A la web le llega «no guardar» (el
 * repartidor reescribe toda /api), así que el navegador no los guarda y cada pantalla los pedía otra vez.
 */
const VIGENCIA_EN_MS = 60_000;
let recordados: { readonly datos: Catalogos; readonly hasta: number } | null = null;

/** Los catálogos, de la memoria mientras valgan. `sinCache` va al servidor y recuerda lo nuevo. */
export async function catalogos({ sinCache = false } = {}): Promise<Catalogos> {
  if (!sinCache && recordados && Date.now() < recordados.hasta) return recordados.datos;
  const r = await pedir<Catalogos>("/api/talento/publico/catalogos", { sinCache });
  if (!r.ok) throw new Error(r.clave);
  recordados = { datos: r.datos, hasta: Date.now() + VIGENCIA_EN_MS };
  return r.datos;
}

/** El nombre de un código del catálogo, o el código si no está. */
export function nombre(
  lista: readonly { codigo: string; clave: string }[],
  codigo: string | null,
): string {
  const fila = lista.find((f) => f.codigo === codigo);
  return fila ? texto(fila.clave) : (codigo ?? "");
}
