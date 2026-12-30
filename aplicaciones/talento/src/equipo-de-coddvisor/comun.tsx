// Lo que comparten los pasos del panel de «Equipo de Coddvisor» (RF-TAL-52): lo que reciben de la pantalla, las piezas que
// se repiten y qué se hace cuando otra persona cambió algo primero.
import { texto } from "@coddvisor/textos/equipo";
import { Boton, IconoVolver } from "@coddvisor/ui-web";
import type { ReactNode } from "react";
import type { Respuesta } from "../cliente.ts";
import type { Fallo } from "../fallo.ts";
import type { Listas } from "./datos.ts";
import { Correo } from "./estados.tsx";
import type { Borrador, Panel } from "./pasos.ts";

/** Cambió desde que se vio: vale lo de quien llegó primero. */
export const CAMBIO = "identidad.errores.equipo_cambio";
export type Rechazo = Exclude<Respuesta<unknown>, { ok: true }>;

/** Lo que cada paso necesita de la pantalla. */
export interface DeLaPantalla {
  readonly listas: Listas;
  /** Puede invitar, cambiar un rol y devolver el acceso: nace apagado. */
  readonly sumaGente: boolean;
  readonly borrador: Borrador;
  readonly alEscribir: (borrador: Borrador) => void;
  /** Lo escrito ya no hace falta: se envió, o se resolvió por otro lado. */
  readonly alResolver: (correo: string) => void;
  readonly ir: (panel: Panel) => void;
  /** Lee otra vez las listas. Si ya no se puede, la página pide el código: `noSeGuardo` dice que lo último no se hizo. */
  readonly releer: (noSeGuardo?: boolean) => Promise<void>;
  /** Cierra el panel, lee otra vez las listas y dice qué pasó. El foco vuelve a la fila de ese correo, si sigue. */
  readonly terminar: (mensaje: string, correo?: string) => Promise<void>;
  /** Lo mismo cuando no se hizo: lo que se dice queda a la vista. */
  readonly noSeHizo: (mensaje: string) => Promise<void>;
}

export interface DelPaso extends DeLaPantalla {
  readonly formulario: string;
  readonly alOcupar: (ocupado: boolean) => void;
}

/** Lo que hace el botón de volver, arriba: a dónde se estaba, sin perder nada. */
export function Volver({ children, alTocar }: { children: ReactNode; alTocar: () => void }) {
  return (
    <Boton intent="discreto" icono={<IconoVolver />} onClick={alTocar}>
      {children}
    </Boton>
  );
}

/** A qué correo va, primero y tal como se escribió: un error de tecleo se ve aquí. Si hoy no salen, no lo promete. */
export const paraQuien = (correo: string, saleUnCorreo: boolean) => ({
  etiqueta: texto(
    saleUnCorreo
      ? "talento.equipo_de_coddvisor.le_llegara_a"
      : "talento.equipo_de_coddvisor.su_correo",
  ),
  valor: <Correo>{correo}</Correo>,
});

/** Lo que tiene de malo un nombre, o nulo. El servidor no acepta los signos de una dirección: sale en un correo. */
export function loMaloDelNombre(nombre: string): string | null {
  if (nombre === "") return texto("talento.equipo_de_coddvisor.nombre_falta");
  return /[/\\:@<>]/.test(nombre) ? texto("talento.equipo_de_coddvisor.nombre_mal") : null;
}

/** Sin sesión o sin el código de la sesión: se lee otra vez, y la página pide lo que falta. */
export async function siSePerdioElPaso(
  r: Rechazo,
  releer: (noSeGuardo?: boolean) => Promise<void>,
): Promise<Fallo> {
  if (r.estado === 401 || r.estado === 404) await releer(true);
  return r;
}
