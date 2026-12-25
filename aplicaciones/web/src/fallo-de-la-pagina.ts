// Lo que lanza el cargador de una página cuando el servidor no le dio lo que pide:
// lleva la clave del texto que lo dice (EX-04). La muestra ErrorDeLaPagina.
export class FalloDeLaPagina extends Error {
  readonly clave: string;
  constructor(clave: string) {
    super(clave);
    this.clave = clave;
  }
}
