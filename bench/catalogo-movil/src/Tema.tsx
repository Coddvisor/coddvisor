// El modo y las esquinas del catálogo (plan, decisión 7), en lo mínimo que
// hace falta para medir: pone el modo con Uniwind.setTheme y las esquinas con
// Uniwind.updateCSSVariables. Los nombres salen de los tokens
// (tema/tema.movil.json); aquí no se escribe ningún valor.
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Uniwind } from "uniwind";
import tema from "../tema/tema.movil.json";

export type Modo = (typeof tema.modos)[number]["nombre"];
export type Radios = keyof typeof tema.escalasDeRadio;

export const MODOS = tema.modos.map((modo) => modo.nombre);
export const ESCALAS = Object.keys(tema.escalasDeRadio) as Radios[];
export const [MODO_DE_FABRICA] = MODOS as [Modo, ...Modo[]];
export const [ESCALA_DE_FABRICA] = ESCALAS as [Radios, ...Radios[]];

/** El nombre que Uniwind le da a un modo de los tokens. */
function enUniwind(modo: Modo): string {
  const encontrado = tema.modos.find((m) => m.nombre === modo);
  if (!encontrado) throw new Error(`El tema no trae el modo «${modo}»`);
  return encontrado.uniwind;
}

/** Pone el modo: Uniwind abre siguiendo al aparato, así que siempre se le dice. */
export function ponerModo(modo: Modo) {
  Uniwind.setTheme(enUniwind(modo) as Parameters<typeof Uniwind.setTheme>[0]);
}

/**
 * Cambia las esquinas sin cerrar nada. Uniwind guarda las variables por modo:
 * se escriben en los dos, para que al cambiar de modo las esquinas sigan.
 */
export function ponerRadios(radios: Radios) {
  for (const modo of tema.modos) {
    Uniwind.updateCSSVariables(
      modo.uniwind as Parameters<typeof Uniwind.updateCSSVariables>[0],
      tema.escalasDeRadio[radios],
    );
  }
}

interface Props {
  readonly modo?: Modo;
  readonly radios?: Radios;
  readonly children: ReactNode;
}

export function Tema({ modo = MODO_DE_FABRICA, radios = ESCALA_DE_FABRICA, children }: Props) {
  // Antes del primer dibujo: lo de adentro ya nace con su modo y sus esquinas.
  const primerDibujo = useRef(true);
  if (primerDibujo.current) {
    primerDibujo.current = false;
    ponerModo(modo);
    ponerRadios(radios);
  }
  // Después, cuando cambian, con lo de adentro ya dibujado.
  useLayoutEffect(() => ponerModo(modo), [modo]);
  useLayoutEffect(() => ponerRadios(radios), [radios]);
  return children;
}
