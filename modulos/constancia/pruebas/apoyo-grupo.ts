// Lo que usan las pruebas del grupo, en un solo import.
import { type Dinero, dineroDesdeTexto } from "@coddvisor/nucleo";

export * from "../dominio/publico.ts";

function soles(texto: string): Dinero {
  const r = dineroDesdeTexto("PEN", texto);
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

export const dineroDeHoy = soles("150.0000");
