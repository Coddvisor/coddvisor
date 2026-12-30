// Entrar con el correo y un código (RF-TAL-55): lo que la entrada le pregunta al servidor, cómo se pide un código y cómo
// se dice cuánto falta. La pantalla está en piezas/entrada.tsx.
import type {
  CodigoComprobado,
  CodigoEnviado,
  EntradaConCorreo,
} from "@coddvisor/identidad/contratos";
import { IDIOMA } from "@coddvisor/textos";
import { operar, pedir, type Respuesta } from "./cliente.ts";

/** Cómo se entra hoy. Si no responde, como si el correo estuviera apagado: nunca se ofrece uno que no va a llegar. */
const SOLO_GOOGLE: EntradaConCorreo = { conCorreo: null, pendiente: null };

export async function comoSeEntra(): Promise<EntradaConCorreo> {
  const r = await pedir<EntradaConCorreo>("/api/entrada", { sinCache: true });
  // Un portal cautivo responde 200 con otra cosa.
  return r.ok && r.datos?.conCorreo ? r.datos : SOLO_GOOGLE;
}

/**
 * Pide un código. El mismo pedido sin respuesta se repite con su número, y el servidor no manda otro. Si ese número ya
 * se gastó (410), se pide una vez más con uno nuevo: la persona quiere un código, no el de antes.
 */
export async function pedirCodigo(correo: string): Promise<Respuesta<CodigoEnviado>> {
  const pedirlo = () =>
    operar<CodigoEnviado>("entrar:pedir", "/api/auth/codigo/pedir", { cuerpo: { correo } });
  const r = await pedirlo();
  return !r.ok && r.estado === 410 ? pedirlo() : r;
}

export const comprobarCodigo = (codigo: string): Promise<Respuesta<CodigoComprobado>> =>
  operar("entrar:comprobar", "/api/auth/codigo/comprobar", { cuerpo: { codigo } });

export const decirNombre = (nombre: string): Promise<Respuesta<CodigoComprobado>> =>
  operar("entrar:nombre", "/api/auth/codigo/nombre", { cuerpo: { nombre } });

/** Desde aquí la cuenta atrás no se mira segundo a segundo: se dice «40 minutos». */
const MUCHO = 600;

/** «0:42»: la cuenta atrás que se ve en el botón. */
export const reloj = (segundos: number): string =>
  segundos >= MUCHO
    ? cuantoEsperar(segundos)
    : `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;

const UNIDADES = [
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
] as const;

/** «40 minutos», «1 hora»: cuánto esperar, en la unidad más grande que entra y hacia arriba. */
export function cuantoEsperar(segundos: number): string {
  const [unidad, dura] = UNIDADES.find(([, d]) => segundos >= d) ?? UNIDADES[2];
  return new Intl.NumberFormat(IDIOMA, {
    style: "unit",
    unit: unidad,
    unitDisplay: "long",
  }).format(Math.max(1, Math.ceil(segundos / dura)));
}

/** Lo escrito en la entrada, en la memoria de la página: pasar de «Busco trabajo» a «Busco gente» no lo borra (EX-12). */
export const escritoEnLaEntrada = { correo: "", nombre: "" };
