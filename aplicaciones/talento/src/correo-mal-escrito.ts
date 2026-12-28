// El correo que parece mal escrito (RF-TAL-55): «rosa@gmial.com» casi siempre quiso ser «rosa@gmail.com». La lista de
// esos errores vive en el catálogo, no aquí: sumar uno no toca el programa.
import { texto } from "@coddvisor/textos";

/** Cada error con lo que se quiso escribir: «gmial.com gmail.com, …». */
const parecidos = (): ReadonlyMap<string, string> =>
  new Map(
    texto("talento.entrar.correos_mal_escritos")
      .split(",")
      .map((par) => par.trim().split(" ") as [string, string]),
  );

/** El correo que quizás quiso escribir, o null si no se parece a un error conocido. */
export function correoQueQuiso(escrito: string): string | null {
  const [cuenta, dominio, ...sobra] = escrito.trim().split("@");
  if (!cuenta || !dominio || sobra.length > 0) return null;
  const bien = parecidos().get(dominio.toLowerCase());
  return bien === undefined ? null : `${cuenta}@${bien}`;
}
