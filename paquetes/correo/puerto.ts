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
   * La identidad del correo, de 1 a 256 letras ASCII sin espacios: repetir el mismo
   * con la misma llave no lo manda dos veces, durante `VIGENCIA_DE_LA_LLAVE_MS`.
   * Pasado ese tiempo sí. Nunca lleva un dato de la persona.
   */
  readonly llave: string;
}

/**
 * Por qué no salió:
 * - `apagado`: falta la llave del proveedor o el remitente.
 * - `sin_respuesta`: no respondió a tiempo, o se cayó de su lado. Puede haber salido.
 * - `llave_usada`: esa llave ya mandó otro contenido, y ese correo ya se recibió.
 * - `sin_cupo`: se acabaron los correos del día o del mes.
 * - `muy_seguido`: demasiados pedidos por segundo.
 * - `rechazado`: el correo está mal armado o la dirección no sirve.
 * - `sin_permiso`: la llave o el dominio del proveedor están mal.
 * - `fallo`: el proveedor lo negó por otra razón. No salió.
 */
export type MotivoDeNoSalir =
  | "apagado"
  | "sin_respuesta"
  | "llave_usada"
  | "sin_cupo"
  | "muy_seguido"
  | "rechazado"
  | "sin_permiso"
  | "fallo";

export interface NoSalio {
  readonly salio: false;
  readonly motivo: MotivoDeNoSalir;
  /**
   * Si repetirlo, con la misma llave y el mismo contenido, puede servir ahora o más
   * tarde. Un `sin_respuesta` no se repite pasada la vigencia de su llave: podría
   * llegar dos veces.
   */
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

const NO_SE_REPITEN: readonly MotivoDeNoSalir[] = ["rechazado", "llave_usada"];

export const noSalio = (motivo: MotivoDeNoSalir, codigo: string | null = null): NoSalio => ({
  salio: false,
  motivo,
  sePuedeRepetir: !NO_SE_REPITEN.includes(motivo),
  codigo,
});
