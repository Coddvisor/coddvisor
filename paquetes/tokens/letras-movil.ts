// Qué archivos de letra lleva la app de cada producto (generado/letras.movil.ts).
// En el teléfono la letra va dentro de la app: un TTF fijo por peso, en
// marca/fuentes/, para que se vea igual sin internet. Cada letra dice sus
// archivos en fuente/ ($extensions.coddvisor.archivos); aquí se arma, para un
// producto, la lista de lo que pide cada peso de los tokens.

/** Lo que una letra dice de sus archivos en fuente/. */
export interface LetraDeLaFuente {
  /** El nombre de la letra: el primero de su lista. */
  readonly familia: string;
  /** El archivo de cada peso que la letra tiene: { "400": "geist-400.ttf" }. Sin esto, la letra no
   * va dentro de ninguna app. */
  readonly archivos?: Readonly<Record<string, string>>;
  /** Los pesos que la letra no tiene, y con cuál se ven: { "500": 400 }. La web hace lo mismo sola. */
  readonly pesosPrestados?: Readonly<Record<string, number>>;
}

/** Un archivo de una letra que va dentro de la app. */
export interface ArchivoDeLetra {
  readonly familia: string;
  /** El peso que pide una clase: font-regular, font-medium o font-bold. */
  readonly peso: number;
  /** El nombre del archivo, dentro de la carpeta de las letras. */
  readonly archivo: string;
  /** Si la letra no tiene ese peso: el peso del archivo con que se ve. */
  readonly prestadoDe?: number;
}

/**
 * Los archivos que lleva la app de un producto: uno por cada letra y cada peso.
 * Devuelve null si alguna de sus letras no dice ningún archivo: ese producto
 * todavía no lleva sus letras dentro de una app. Si una letra dice archivos pero
 * le falta el de un peso, lanza: un peso sin archivo se vería con una letra
 * inventada por el teléfono.
 */
export function letrasDeUnProducto(
  producto: string,
  letras: readonly LetraDeLaFuente[],
  pesos: readonly number[],
): ArchivoDeLetra[] | null {
  if (letras.length === 0 || pesos.length === 0) {
    throw new Error(
      `El producto ${producto} no trae ${letras.length === 0 ? "ninguna letra" : "ningún peso"}: saldría «con sus letras» y sin ningún archivo.`,
    );
  }
  if (letras.some((letra) => letra.archivos === undefined)) return null;
  const lista: ArchivoDeLetra[] = [];
  for (const { familia, archivos = {}, pesosPrestados = {} } of letras) {
    /** El archivo de un peso, solo si la letra lo dice ella misma y es un nombre de archivo. */
    const archivoDe = (peso: unknown): string | undefined => {
      if (typeof peso !== "number" || !Object.hasOwn(archivos, String(peso))) return undefined;
      const archivo: unknown = archivos[String(peso)];
      if (typeof archivo !== "string" || archivo === "") {
        throw new Error(
          `La letra ${familia} dice un archivo vacío para el peso ${peso}, que pide el producto ${producto}: escriba su nombre en fuente/.`,
        );
      }
      return archivo;
    };
    for (const peso of pesos) {
      const propio = archivoDe(peso);
      if (propio !== undefined) {
        lista.push({ familia, peso, archivo: propio });
        continue;
      }
      const prestadoDe: unknown = Object.hasOwn(pesosPrestados, String(peso))
        ? pesosPrestados[String(peso)]
        : undefined;
      const prestado = archivoDe(prestadoDe);
      if (typeof prestadoDe !== "number" || prestado === undefined) {
        throw new Error(
          `La letra ${familia} no tiene archivo para el peso ${peso}, que pide el producto ${producto}: súmelo en marca/fuentes/ y en fuente/, o diga en «pesosPrestados» con qué peso se ve.`,
        );
      }
      lista.push({ familia, peso, archivo: prestado, prestadoDe });
    }
  }
  return lista;
}
