// RF-TAL-29 (R17, T5): la letra del PDF del CV. El PDF usa las letras estándar de todo
// lector, Helvetica y Helvetica en negrita, sin incluir ninguna fuente dentro del
// archivo, con la codificación WinAnsi (la de Windows en español: tildes, eñe,
// comillas y rayas). Aquí está lo que hace falta para partir las líneas sin un lector
// a mano: el ancho de cada letra y el paso de una letra de hoy a su número.
//
// Los anchos son los de las tablas públicas de esas dos letras (en milésimas de la
// altura de la letra), medidos con el mismo lector con que se prueba el PDF. Del 32 al
// 255, por el número de la letra en WinAnsi. Los números que WinAnsi no usa llevan 0.

export type Letra = "normal" | "negrita";

export const ANCHOS: Readonly<Record<Letra, readonly number[]>> = {
  normal: [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556,
    556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667,
    611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
    667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500,
    222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
    0, 556, 0, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, 0, 222, 222,
    333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556,
    260, 556, 333, 737, 370, 556, 584, 0, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333,
    333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667,
    278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667,
    611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556,
    556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500,
  ],
  negrita: [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556,
    556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667,
    611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
    667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556,
    278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
    0, 556, 0, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, 0, 278, 278,
    500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556,
    280, 556, 333, 737, 370, 556, 584, 0, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333,
    333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667,
    278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667,
    611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611,
    611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556,
  ],
};

/** Lo que WinAnsi pone en los números 128 a 159, que no son las letras de Latin-1. */
const ALTOS = [
  0x20ac, 0, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152,
  0, 0x017d, 0, 0, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161,
  0x203a, 0x0153, 0, 0x017e, 0x0178,
] as const;

const BYTE_DE: ReadonlyMap<number, number> = (() => {
  const mapa = new Map<number, number>();
  for (let b = 32; b <= 126; b++) mapa.set(b, b);
  for (let b = 160; b <= 255; b++) if (b !== 173) mapa.set(b, b);
  ALTOS.forEach((cp, i) => {
    if (cp !== 0) mapa.set(cp, 128 + i);
  });
  return mapa;
})();

/** El número WinAnsi de una letra, o null si la letra no existe en este PDF. */
export function byteDeWinAnsi(punto: number): number | null {
  return BYTE_DE.get(punto) ?? null;
}

/** El ancho de una letra en puntos, con el tamaño dado. Una letra desconocida mide como la «n». */
export function anchoDeLetra(punto: number, letra: Letra, tamano: number): number {
  const b = byteDeWinAnsi(punto);
  const ancho = b === null ? ANCHOS[letra][110 - 32] : ANCHOS[letra][b - 32];
  return ((ancho ?? 0) * tamano) / 1000;
}

/** El ancho de un texto en puntos. */
export function anchoDeTexto(texto: string, letra: Letra, tamano: number): number {
  let suma = 0;
  for (const c of texto) suma += anchoDeLetra(c.codePointAt(0) ?? 0, letra, tamano);
  return suma;
}

/** Lo que se cambió o se quitó de un texto para que la letra del PDF lo tenga. */
export interface TextoParaElPdf {
  readonly texto: string;
  /** Las letras que no existen y se quitaron, sin repetir. */
  readonly quitadas: readonly string[];
  /** Las que se cambiaron por su letra base («ā» por «a»), sin repetir. */
  readonly cambiadas: readonly string[];
  /** Si el texto cambió respecto del que escribió la persona (quitó, cambió letras o espacios). */
  readonly cambio: boolean;
}

/** Los guiones raros que tienen un equivalente exacto. */
const EQUIVALENTES: ReadonlyMap<string, string> = new Map([
  ["\u2010", "-"],
  ["\u2011", "-"],
  ["\u2012", "\u2013"],
  ["\u2212", "-"],
]);

/** Un espacio de cualquier ancho, o un salto: en el PDF, un espacio. Quitarlo juntaría dos palabras. */
const ESPACIO = /[\p{Z}\t-\r]/u;

/**
 * Pasa un texto a las letras que tiene el PDF. Una letra con una marca que el PDF no
 * tiene se cambia por su letra base («ā» por «a»); lo que no se parece a ninguna (un
 * emoji, otro alfabeto) se quita, y se dice cuáles fueron.
 */
export function aLetraDelPdf(original: string): TextoParaElPdf {
  const quitadas = new Set<string>();
  const cambiadas = new Set<string>();
  let salida = "";
  // Una tilde puede llegar como su letra y, aparte, su marca: junta es una letra que el PDF sí tiene.
  for (const c of original.normalize("NFC")) {
    const igual = ESPACIO.test(c) ? " " : EQUIVALENTES.get(c);
    if (igual !== undefined) {
      salida += igual;
      continue;
    }
    if (byteDeWinAnsi(c.codePointAt(0) ?? 0) !== null) {
      salida += c;
      continue;
    }
    const base = c.normalize("NFD").replace(/\p{M}/gu, "");
    if (
      base !== "" &&
      base !== c &&
      [...base].every((b) => byteDeWinAnsi(b.codePointAt(0) ?? 0) !== null)
    ) {
      salida += base;
      cambiadas.add(c);
      continue;
    }
    // Las marcas sueltas, los controles y los joiners no se avisan: no se ven.
    if (!/^[\p{M}\p{Cc}\p{Cf}]$/u.test(c)) quitadas.add(c);
  }
  return {
    texto: salida,
    quitadas: [...quitadas],
    cambiadas: [...cambiadas],
    cambio: salida !== original,
  };
}
