// Lo que debe verse en el teléfono, leído del tema armado desde los tokens
// (tema/tema.movil.json): aquí no se escribe ningún valor.
import tema from "../../tema/tema.movil.json";

export type Modo = keyof typeof tema.valores;
type Clave = keyof typeof tema.valores.claro;

/** Los modos de los tokens, con el nombre que Uniwind le da a cada uno. */
export const MODOS = tema.modos as readonly { readonly nombre: Modo; readonly uniwind: string }[];
/** El modo de fábrica (el primero de los tokens) y el otro. */
export const [MODO_DE_FABRICA, OTRO_MODO] = MODOS as readonly [
  (typeof MODOS)[number],
  (typeof MODOS)[number],
];
export const ESCALAS = tema.escalasDeRadio;
export type Escala = keyof typeof tema.escalasDeRadio;

const dosCifras = (canal: number) => Math.round(canal).toString(16).padStart(2, "0");

/** El color de una clave como lo deja Uniwind en el teléfono: #rrggbb, o #rrggbbaa si es translúcido. */
export function color(modo: Modo, clave: Clave): string {
  const { canales } = tema.valores[modo][clave] as { canales?: number[] };
  if (!canales) throw new Error(`${clave} no es un color`);
  const [r = 0, g = 0, b = 0, a = 1] = canales;
  return `#${dosCifras(r)}${dosCifras(g)}${dosCifras(b)}${a === 1 ? "" : dosCifras(a * 255)}`;
}

/** La medida de una clave, en los píxeles del teléfono. */
export function pixeles(clave: Clave): number {
  const { pixeles: medida } = tema.valores.claro[clave] as { pixeles?: number };
  if (medida === undefined) throw new Error(`${clave} no es una medida`);
  return medida;
}

/** El valor de una clave tal como está en los tokens. */
export function valor(clave: Clave): string {
  return tema.valores.claro[clave].valor;
}

/** Un valor suelto de los tokens que las recetas leen por su variable. */
export function sinClase(nombre: keyof typeof tema.variablesSinClase): string {
  return tema.variablesSinClase[nombre].valor;
}
