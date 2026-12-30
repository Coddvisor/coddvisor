// Entrar con el correo y un código (RF-TAL-55): lo que se pide y lo que se responde.
import { z } from "@hono/zod-openapi";
import { LARGO_DE_LO_ESCRITO_COMO_CODIGO, LARGO_DEL_CORREO, LARGO_DEL_NOMBRE } from "./valores.ts";

/** Pedir un código. Repetir el mismo opId con el mismo correo no manda otro. */
export const PedirCodigo = z
  .object({ opId: z.uuid(), correo: z.string().max(LARGO_DEL_CORREO) })
  .openapi("PedirCodigo");
export type PedirCodigo = z.infer<typeof PedirCodigo>;

/** El correo salió. Nunca dice si ese correo tiene cuenta o invitación. */
export const CodigoEnviado = z
  .object({
    /** Cuántos minutos vale. */
    minutos: z.int().positive(),
    /** Cuántos números tiene. */
    cifras: z.int().positive(),
    /** En cuántos segundos se puede pedir otro. */
    segundos: z.int().nonnegative(),
  })
  .openapi("CodigoEnviado");
export type CodigoEnviado = z.infer<typeof CodigoEnviado>;

export const ComprobarCodigo = z
  .object({ opId: z.uuid(), codigo: z.string().max(LARGO_DE_LO_ESCRITO_COMO_CODIGO) })
  .openapi("ComprobarCodigo");
export type ComprobarCodigo = z.infer<typeof ComprobarCodigo>;

/** Entró, o falta que diga su nombre: hasta entonces no nace ninguna cuenta. */
export const CodigoComprobado = z
  .object({ falta: z.enum(["nombre"]).nullable() })
  .openapi("CodigoComprobado");
export type CodigoComprobado = z.infer<typeof CodigoComprobado>;

export const DecirNombre = z
  .object({ opId: z.uuid(), nombre: z.string().max(LARGO_DEL_NOMBRE) })
  .openapi("DecirNombre");
export type DecirNombre = z.infer<typeof DecirNombre>;

/** Lo que la pantalla de entrar necesita antes de dibujarse. */
export const EntradaConCorreo = z
  .object({
    /**
     * Cómo se entra con el correo, o null si hoy no se puede: la pantalla no ofrece un
     * correo que no va a llegar.
     */
    conCorreo: z.object({ cifras: z.int().positive(), minutos: z.int().positive() }).nullable(),
    /** El código que este navegador pidió y todavía no usó. */
    pendiente: z
      .object({
        correo: z.string(),
        /** «nombre» si ya lo acertó y falta decirlo. */
        falta: z.enum(["codigo", "nombre"]),
        /** En cuántos segundos se puede pedir otro. */
        segundos: z.int().nonnegative(),
      })
      .nullable(),
  })
  .openapi("EntradaConCorreo");
export type EntradaConCorreo = z.infer<typeof EntradaConCorreo>;
