// El avance de Mi perfil (RF-TAL-53): «Ya completó 5 de 7» y qué sigue. Lo ve solo la persona: no llega al
// negocio ni cambia qué avisos ve. Lo que falta para postular va primero, porque sin eso no se postula.
import { SIN_EXPERIENCIA } from "@coddvisor/empleo/contratos/valores";
import { type Escrito, trabajoCompleto } from "./perfil-escrito.ts";

/** Lo que postular pide del perfil, por el nombre de su campo (RF-TAL-08). */
export const PARA_POSTULAR = ["nombre", "fechaNacimiento", "distrito", "celular"] as const;
export type ParaPostular = (typeof PARA_POSTULAR)[number];

export type Parte =
  | "datos"
  | "oficios"
  | "estudios"
  | "anios"
  | "trabajos"
  | "horarios"
  | "sabe_hacer";

export interface Avance {
  readonly completas: number;
  readonly partes: number;
  /** Lo que le falta para postular, en el orden de la pantalla. */
  readonly paraPostular: readonly ParaPostular[];
  /** La primera parte por completar, o null si ya están todas. «datos» es lo que falta para postular. */
  readonly sigue: Parte | null;
}

export function avanceDelPerfil({ valores, listas, trabajos }: Escrito): Avance {
  const paraPostular = PARA_POSTULAR.filter((c) => valores[c].trim() === "");
  const partes: readonly (readonly [Parte, boolean])[] = [
    ["datos", paraPostular.length === 0],
    ["oficios", listas.oficios.length > 0],
    ["estudios", valores.estudios !== ""],
    ["anios", valores.aniosDeExperiencia !== ""],
    // Quien busca su primer trabajo no tiene trabajos anteriores que contar. Lo que escribió antes también cuenta.
    [
      "trabajos",
      valores.aniosDeExperiencia === SIN_EXPERIENCIA ||
        trabajos.some(trabajoCompleto) ||
        valores.experiencia.trim() !== "",
    ],
    ["horarios", listas.horarios.length > 0],
    ["sabe_hacer", listas.sabeHacer.length > 0],
  ];
  return {
    completas: partes.filter(([, si]) => si).length,
    partes: partes.length,
    paraPostular,
    sigue: partes.find(([, si]) => !si)?.[0] ?? null,
  };
}
