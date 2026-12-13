// Los catálogos de empleo (unidades, oficios, motivos del equipo): vienen del
// servidor con la clave de su texto; la pantalla nunca los escribe a mano.
import type { Catalogos } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import { pedir } from "./cliente.ts";

export async function catalogos({ sinCache = false } = {}): Promise<Catalogos> {
  const r = await pedir<Catalogos>("/api/talento/publico/catalogos", { sinCache });
  if (r.ok) return r.datos;
  throw new Error(r.clave);
}

/** El nombre de un código del catálogo, o el código si no está. */
export function nombre(
  lista: readonly { codigo: string; clave: string }[],
  codigo: string | null,
): string {
  const fila = lista.find((f) => f.codigo === codigo);
  return fila ? texto(fila.clave) : (codigo ?? "");
}
