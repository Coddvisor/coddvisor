// Los trabajos de fondo de identidad (R44 de Talento, T26): mandar los correos de las
// invitaciones al equipo de Coddvisor y cuidar su lista (RF-TAL-52, RNF-PRI-06), y vaciar
// los códigos viejos para entrar con el correo (R47, T24; RF-TAL-55, RNF-PRI-06). Quién
// los programa, los reparte y los reintenta es del servidor
// (aplicaciones/servidor/src/trabajos.ts). Ninguno lleva datos de una persona: los
// correos se leen de la base al mandarlos.
import {
  type ColaDeTrabajos,
  type DefinicionDeTrabajo,
  SEGUNDOS_POR_TRANSACCION,
} from "@coddvisor/nucleo";
import {
  type DependenciasDeLosCorreosDelEquipo,
  mandarLosCorreosDelEquipo,
  SEGUNDOS_PARA_MANDAR,
} from "./correos-del-equipo.ts";
import type { BaseDeLaApp } from "./portero.ts";

export type TrabajoDeIdentidad = "enviar_correos" | "cuidar_el_equipo" | "limpiar_codigos";

export interface DependenciasDeTrabajosDeIdentidad {
  /** La base: cada transacción con el rol coddvisor_trabajos y sin contexto. */
  readonly base: BaseDeLaApp;
  /** El sistema cuyo equipo cuida, como lo nombra la base. */
  readonly sistema: string;
  /** Por dónde sale el correo y qué dice. Apagado, ninguno sale y todos esperan. */
  readonly correos: Omit<DependenciasDeLosCorreosDelEquipo, "base" | "sistema">;
  readonly cola: ColaDeTrabajos<TrabajoDeIdentidad>;
  /** Cuántas filas cuida o vacía por fase en cada vuelta. */
  readonly lote?: number;
}

const LOTE = 500;
/** La espera al servicio de correo, con margen. */
const SEGUNDOS_DEL_CORREO = 10;

export function trabajosDeIdentidad(
  d: DependenciasDeTrabajosDeIdentidad,
): DefinicionDeTrabajo<TrabajoDeIdentidad>[] {
  return [
    {
      nombre: "enviar_correos",
      cada: "* * * * *",
      soloSi: `identidad.hay_correos_por_mandar('${d.sistema}')`,
      reintentos: 3,
      unoPorClave: true,
      claveFija: "enviar_correos",
      // La peor: empieza el último al final, lo toma, lo manda y lo anota.
      segundosMaximos: SEGUNDOS_PARA_MANDAR + SEGUNDOS_DEL_CORREO + 2 * SEGUNDOS_POR_TRANSACCION,
      async manejar() {
        const { base, sistema, correos } = d;
        const r = await mandarLosCorreosDelEquipo({ base, sistema, ...correos });
        return `${r.enviados} enviados, ${r.esperan} esperan, ${r.fallidos} fallidos`;
      },
    },
    {
      nombre: "cuidar_el_equipo",
      cada: "45 * * * *",
      reintentos: 3,
      unoPorClave: true,
      claveFija: "cuidar_el_equipo",
      segundosMaximos: SEGUNDOS_POR_TRANSACCION + SEGUNDOS_DEL_CORREO,
      async manejar() {
        const [f] = await d.base.enTransaccion((tx) =>
          tx.consultar<{ n: number }>("select identidad.cuidar_el_equipo($1) as n", [
            d.lote ?? LOTE,
          ]),
        );
        const cambio = f?.n ?? 0;
        // Pudo quedar más de lo que cabe en una vuelta: sigue hasta que una no cambie nada.
        if (cambio > 0)
          await d.cola.encolar("cuidar_el_equipo", {}, { unoPorClave: "cuidar_el_equipo" });
        return `${cambio} filas`;
      },
    },
    {
      // Cada hora y no una vez al día: la huella de la conexión no puede llegar a los dos días
      // (datos-personales.json), y si una vuelta falla, la siguiente la recupera.
      nombre: "limpiar_codigos",
      cada: "15 * * * *",
      reintentos: 3,
      unoPorClave: true,
      claveFija: "limpiar_codigos",
      segundosMaximos: SEGUNDOS_POR_TRANSACCION + SEGUNDOS_DEL_CORREO,
      async manejar() {
        const [f] = await d.base.enTransaccion((tx) =>
          tx.consultar<{ n: number }>("select identidad.limpiar_codigos($1) as n", [
            d.lote ?? LOTE,
          ]),
        );
        const cambio = f?.n ?? 0;
        // Lo mismo que cuidar_el_equipo: sigue hasta que una vuelta no cambie nada.
        if (cambio > 0)
          await d.cola.encolar("limpiar_codigos", {}, { unoPorClave: "limpiar_codigos" });
        return `${cambio} filas`;
      },
    },
  ];
}
