// Arma un catálogo de textos con los espacios que se le pasan, en orden: un
// espacio es un archivo de catalogo/<idioma>/ (identidad, talento, movil...).
// Es puro: cada entrada del paquete (la web, la app, las pruebas) junta los
// suyos, y así la app no carga los textos de Talento («La app arranca»,
// decisión 12).

/** Un catálogo armado: sus claves, sus frases y la frase de una clave con sus datos. */
export interface Catalogo {
  /** Si la clave existe en el catálogo. */
  existe(clave: string): boolean;
  /**
   * La frase de una clave, con sus datos puestos en cada {nombre}. Una clave que
   * no existe es un error del programa: se lanza, no se muestra la clave.
   */
  texto(clave: string, datos?: Readonly<Record<string, string>>): string;
  /** Todas las claves con su frase. */
  todas(): Readonly<Record<string, string>>;
}

/** El catálogo de unos espacios: si dos tienen la misma clave, queda la del último. */
export function crearCatalogo(espacios: readonly Readonly<Record<string, string>>[]): Catalogo {
  // Congelado: `todas()` lo entrega a cualquier pantalla, y una que lo cambiara
  // cambiaría lo que ven todas las demás del mismo proceso.
  const catalogo: Readonly<Record<string, string>> = Object.freeze(Object.assign({}, ...espacios));
  return {
    existe: (clave) => Object.hasOwn(catalogo, clave),
    texto: (clave, datos = {}) => {
      const frase = catalogo[clave];
      if (frase === undefined) {
        throw new Error(`La clave «${clave}» no está en el catálogo de textos`);
      }
      return frase.replace(/\{(\w+)\}/g, (todo, nombre: string) => datos[nombre] ?? todo);
    },
    todas: () => catalogo,
  };
}
