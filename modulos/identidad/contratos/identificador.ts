// El puerto «identificador tributario del país» (R29, RF-TAL-02 y RF-TAL-38):
// qué es un identificador bien escrito lo dice el paquete de cada país (en el
// Perú, el RUC), y el servidor lo conecta por código de país, como empleo
// conecta la consulta del padrón. identidad no sabe de qué país es cada regla.
// Lo usan abrir un negocio y, después, corregir su RUC y el reclamo de R27.

/** Lo que dice la regla de un país sobre lo que la persona escribió. */
export type RevisionDelIdentificador =
  | { readonly pasa: true; readonly identificador: string }
  | { readonly pasa: false };

export interface ReglaDelIdentificadorTributario {
  /**
   * Limpia lo escrito (espacios, guiones) y dice si el identificador pasa la
   * regla del país: su largo, su prefijo y su dígito. Sin red, sin base: no
   * consulta a nadie, así que un identificador que nadie ha registrado también pasa.
   */
  revisar(escrito: string): RevisionDelIdentificador;
  /**
   * Si un identificador bien escrito es de una persona natural (RF-TAL-04): lleva
   * su documento, y ni el público ni quien solo trabaja en el negocio lo leen.
   */
  esDePersonaNatural(identificador: string): boolean;
}

/** La regla de cada país, por su código. Un país sin regla no abre negocios. */
export type ReglasDeIdentificadorPorPais = Readonly<
  Record<string, ReglaDelIdentificadorTributario>
>;
