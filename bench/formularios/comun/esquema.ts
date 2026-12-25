// Las reglas del formulario, una sola vez, con Zod. Las usan igual las tres
// versiones. El mensaje de cada regla es una clave del catálogo, nunca la
// frase: quien dibuja el error pide la frase con esa clave.
import { z } from "zod";
import { CAMPOS, ERRORES, REGLAS } from "./definicion.ts";

function valoresDe(nombre: "rol" | "unidad" | "oficios"): readonly string[] {
  const campo = CAMPOS.find((c) => c.nombre === nombre);
  return campo !== undefined && "opciones" in campo ? campo.opciones.map((o) => o.valor) : [];
}

const roles = valoresDe("rol");
const unidades = valoresDe("unidad");
const oficios = valoresDe("oficios");

export const esquema = z.object({
  ruc: z.string().min(1, ERRORES.obligatorio).regex(REGLAS.ruc, ERRORES.ruc),
  // Se guarda sin los espacios de los lados: lo enviado no es lo escrito.
  razonSocial: z.string().trim().min(1, ERRORES.obligatorio),
  correo: z.email(ERRORES.correo),
  celular: z.string().regex(REGLAS.celular, ERRORES.celular),
  sueldo: z.string().regex(REGLAS.sueldo, ERRORES.sueldo),
  presentacion: z.string().trim().min(1, ERRORES.obligatorio),
  rol: z.string().refine((v) => roles.includes(v), ERRORES.obligatorio),
  unidad: z.string().refine((v) => unidades.includes(v), ERRORES.obligatorio),
  oficios: z
    .array(z.string().refine((v) => oficios.includes(v), ERRORES.obligatorio))
    .min(REGLAS.oficiosComoMinimo, ERRORES.obligatorio),
  // Sí o no, y solo vale sí. No es z.literal(true): con él, lo escrito tendría que
  // ser siempre «sí», y React Hook Form no deja abrir el formulario sin marcar
  // (medir/tipos/rhf.tipos.tsx).
  acepta: z.boolean().refine((v) => v, ERRORES.acepta),
});

/** Lo que la persona tiene escrito mientras llena el formulario. */
export type Escrito = z.input<typeof esquema>;

/** Lo que sale del esquema cuando todo está bien. */
export type Enviado = z.output<typeof esquema>;

export type NombreDeCampo = keyof Escrito;

/** El formulario al abrir: vacío. */
export const VACIO: Escrito = {
  ruc: "",
  razonSocial: "",
  correo: "",
  celular: "",
  sueldo: "",
  presentacion: "",
  rol: "",
  unidad: "",
  oficios: [],
  acepta: false,
};
