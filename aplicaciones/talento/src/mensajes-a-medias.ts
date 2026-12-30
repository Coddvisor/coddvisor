// Lo que se escribía en una conversación y no se envió (EX-12): cerrar la ficha, o pasar a otra, no lo borra.
// Vive en la memoria de la página, por cuenta y por conversación: con otra cuenta no aparece (RF-TAL-10).
import { avisarSiQueda } from "./lo-escrito.ts";

const aMedias = new Map<string, string>();
avisarSiQueda(() => aMedias.size > 0);

const clave = (cuenta: string, ruta: string) => `${cuenta} ${ruta}`;

export const mensajeAMedias = (cuenta: string, ruta: string): string =>
  aMedias.get(clave(cuenta, ruta)) ?? "";

export function guardarMensajeAMedias(cuenta: string, ruta: string, valor: string): void {
  if (valor === "") aMedias.delete(clave(cuenta, ruta));
  else aMedias.set(clave(cuenta, ruta), valor);
}

/** Al salir, al olvidar la cuenta o si entra otra. */
export function olvidarMensajesAMedias(): void {
  aMedias.clear();
}
