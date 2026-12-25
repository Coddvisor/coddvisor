// Los períodos de las cifras del equipo (RF-TAL-24), aparte de la pantalla: la dirección se lee antes de
// que la pantalla baje.
import type { Periodo } from "@coddvisor/empleo/contratos";

/** Los períodos, en el orden en que se ofrecen, con la clave de su nombre y de lo que abarca. */
export const PERIODOS = {
  dia: { nombre: "talento.cifras.dia", bajada: "talento.cifras.bajada_dia" },
  semana: { nombre: "talento.cifras.semana", bajada: "talento.cifras.bajada_semana" },
  mes: { nombre: "talento.cifras.mes", bajada: "talento.cifras.bajada_mes" },
} as const satisfies Readonly<Record<Periodo, { nombre: string; bajada: string }>>;

/** El que se ve si la dirección no dice ninguno, o dice uno que no existe. */
export const DE_ENTRADA: Periodo = "semana";
export const periodoDe = (v: unknown): Periodo =>
  typeof v === "string" && Object.hasOwn(PERIODOS, v) ? (v as Periodo) : DE_ENTRADA;
