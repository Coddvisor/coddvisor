/// <reference types="vite/client" />
// La lista de puestos del país de un negocio (RF-TAL-48). Baja aparte y solo al publicar:
// quien busca trabajo no la descarga (RF-TAL-27). Si el país no tiene lista o el archivo no
// llega, no hay sugerencias: el puesto se escribe a mano y se publica igual.
import type { PuestosDePais } from "./datos.ts";

const ARCHIVOS = import.meta.glob<PuestosDePais>("./generado/*.json", { import: "default" });

export async function puestosDelPais(pais: string): Promise<PuestosDePais | null> {
  try {
    return (await ARCHIVOS[`./generado/${pais}.json`]?.()) ?? null;
  } catch {
    return null;
  }
}
