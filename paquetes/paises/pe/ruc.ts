// El RUC del Perú: once números, un prefijo que dice qué clase de contribuyente
// es y un dígito que revisa los diez anteriores (el módulo 11 de la SUNAT).
// Qué clase es cada prefijo es un dato de este catálogo, no una regla escrita
// en el código: el sistema y la base solo preguntan si es de persona natural.

const PESOS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const;

/** La clase de contribuyente que dice un prefijo del RUC. */
export type ClaseDelRuc = "persona_natural" | "persona_juridica" | "otro";

export interface ClaseDePrefijo {
  readonly prefijo: string;
  readonly clase: ClaseDelRuc;
  readonly fuente: string;
}

/**
 * Los prefijos que da la SUNAT y su clase. Cerrado por defecto (decisión de la
 * fundadora del 12-dic-2026): solo el que dice persona_juridica cuenta como no
 * natural; los demás, y cualquiera que llegue sin clase, como persona natural,
 * porque mostrar menos es lo seguro. Si el contador confirma otro prefijo de
 * persona jurídica, entra aquí con su fuente.
 */
export const CLASES_DEL_RUC: readonly ClaseDePrefijo[] = [
  {
    prefijo: "10",
    clase: "persona_natural",
    fuente: "SUNAT: RUC de persona natural, lleva su DNI",
  },
  {
    prefijo: "15",
    clase: "otro",
    fuente: "SUNAT: prefijo de RUC; su clase queda por confirmar con el contador",
  },
  {
    prefijo: "16",
    clase: "otro",
    fuente: "SUNAT: prefijo de RUC; su clase queda por confirmar con el contador",
  },
  {
    prefijo: "17",
    clase: "otro",
    fuente: "SUNAT: prefijo de RUC; su clase queda por confirmar con el contador",
  },
  { prefijo: "20", clase: "persona_juridica", fuente: "SUNAT: RUC de persona jurídica" },
];

const CLASE_POR_PREFIJO = new Map(CLASES_DEL_RUC.map((c) => [c.prefijo, c.clase]));

/** El dígito que cierra un RUC, a partir de sus diez primeros números. */
export function digitoDelRuc(diez: string): number {
  let suma = 0;
  for (let i = 0; i < 10; i++) suma += Number(diez[i]) * (PESOS[i] ?? 0);
  const d = 11 - (suma % 11);
  return d === 10 ? 0 : d === 11 ? 1 : d;
}

/** Si el texto es un RUC bien escrito: once números, un prefijo del catálogo y su dígito. */
export function esRucValido(ruc: string): boolean {
  if (!/^\d{11}$/.test(ruc)) return false;
  if (!CLASE_POR_PREFIJO.has(ruc.slice(0, 2))) return false;
  return digitoDelRuc(ruc.slice(0, 10)) === Number(ruc[10]);
}

/**
 * Si el RUC cuenta como de persona natural: todo el que el catálogo no marca
 * como persona jurídica. Su número puede llevar el DNI y su razón social, el nombre.
 */
export function esDePersonaNatural(ruc: string): boolean {
  return CLASE_POR_PREFIJO.get(ruc.slice(0, 2)) !== "persona_juridica";
}
