// El puerto del correo: lo que pide quien quiere mandar uno, y lo que recibe de
// vuelta. No sabe de Resend, de Talento ni de quién es la persona.

export interface CorreoPorEnviar {
  /** Una sola dirección. */
  readonly para: string;
  readonly asunto: string;
  readonly html: string;
  /** Lo mismo, sin formato, para quien no ve el HTML. */
  readonly texto: string;
  /**
   * La identidad del correo, de 1 a 256 letras: repetir el mismo con la misma
   * llave no lo manda dos veces. Nunca lleva un dato de la persona.
   */
  readonly llave: string;
}

/**
 * Por qué no salió:
 * - `apagado`: falta la llave del proveedor o el remitente.
 * - `sin_respuesta`: no respondió a tiempo. Puede haber salido.
 * - `sin_cupo`: se acabaron los correos del día o del mes.
 * - `muy_seguido`: demasiados pedidos por segundo.
 * - `rechazado`: el correo está mal armado o la dirección no sirve.
 * - `sin_permiso`: la llave o el dominio del proveedor están mal.
 * - `fallo`: cualquier otra cosa del proveedor.
 */
export type MotivoDeNoSalir =
  | "apagado"
  | "sin_respuesta"
  | "sin_cupo"
  | "muy_seguido"
  | "rechazado"
  | "sin_permiso"
  | "fallo";

export interface NoSalio {
  readonly salio: false;
  readonly motivo: MotivoDeNoSalir;
  /** Si repetirlo, con la misma llave y el mismo contenido, puede servir ahora o más tarde. */
  readonly sePuedeRepetir: boolean;
  /** El nombre del error del proveedor, para el registro. Nunca trae datos de la persona. */
  readonly codigo: string | null;
}

export type Envio = { readonly salio: true; readonly id: string } | NoSalio;

export interface Correo {
  /** Falso si no puede mandar nada. Se sabe sin intentar. */
  readonly encendido: boolean;
  /** Nunca lanza: lo que sale mal vuelve dicho. */
  enviar(correo: CorreoPorEnviar): Promise<Envio>;
}

export const noSalio = (
  motivo: MotivoDeNoSalir,
  sePuedeRepetir: boolean,
  codigo: string | null = null,
): NoSalio => ({ salio: false, motivo, sePuedeRepetir, codigo });
