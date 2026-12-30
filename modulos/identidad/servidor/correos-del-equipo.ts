// Mandar los correos de las invitaciones al equipo de Coddvisor (RF-TAL-52; R44 de
// Talento, T24). La base dice cuál sale y lo esconde mientras tanto
// (identidad.tomar_correo_al_equipo); el correo se manda fuera de toda transacción; y
// la base anota cómo le fue. Si esto se cae a la mitad, el mismo vuelve a salir con la
// misma llave, y el servicio de correo reconoce que ya lo había mandado.
//
// La invitación no espera al correo: queda hecha aunque no salga ninguno, y quien
// invitó tiene el enlace. En el registro no va nada de la persona (registro.ts).
import { Buffer } from "node:buffer";
import type { CartaArmada, Correo, Envio } from "@coddvisor/correo";
import type { BaseDeLaApp } from "./portero.ts";
import { PREFIJO_DEL_REGISTRO, resumenDelFallo } from "./registro.ts";

/** Lo que dice el correo de una invitación, sin decir a qué dirección va. */
export interface InvitacionEnCarta {
  readonly enlace: string;
  readonly nombre: string;
  readonly invita: string;
  /** La clave de texto del nombre del rol. */
  readonly claveDelRol: string;
  readonly venceEn: Date;
  /** La zona horaria del país: en ella se dice hasta cuándo vale. */
  readonly zona: string;
}

export interface DependenciasDeLosCorreosDelEquipo {
  /** La base de los trabajos: cada transacción con el rol coddvisor_trabajos. */
  readonly base: BaseDeLaApp;
  /** Por dónde salen. Apagado, ninguno sale y todos esperan. */
  readonly correo: Correo;
  /** El país donde opera, en ISO 3166-1: su zona dice hasta qué día vale. */
  readonly pais: string;
  /** El origen de la web donde se acepta. */
  readonly origen: string;
  readonly carta: (invitacion: InvitacionEnCarta) => CartaArmada;
}

export interface CorreosMandados {
  readonly enviados: number;
  /** No salieron y se intentan otra vez. */
  readonly esperan: number;
  /** No salieron y no se intentan más. */
  readonly fallidos: number;
}

/**
 * El enlace de una invitación al equipo. La parte secreta va después de «#»: el
 * navegador no la manda al servidor, y así no queda en ningún registro. La base la da
 * en hexadecimal y aquí va en base64url, más corta.
 */
export const enlaceAlEquipo = (origen: string, invitacion: string, parteSecreta: string): string =>
  `${origen}/equipo/invitacion#${invitacion}.${Buffer.from(parteSecreta, "hex").toString("base64url")}`;

/** La parte secreta de un enlace, otra vez como la da la base: de ella guarda el resumen. */
export const parteSecretaDelEnlace = (enBase64url: string): string =>
  Buffer.from(enBase64url, "base64url").toString("hex");

// Límites técnicos, no reglas del negocio: por eso no son datos.
/** Cuánto se esconde un correo mientras sale: más que mandarlo y anotarlo. */
const SEGUNDOS_MIENTRAS_SALE = 120;
/** Hasta cuándo se empieza a mandar otro en la misma vuelta: lo que falte sale en la siguiente. */
export const SEGUNDOS_PARA_MANDAR = 20;
/** La espera después del primer intento; se dobla en cada uno. */
const PRIMERA_ESPERA = 60;
/** La espera más larga: menos que lo que dura la llave que evita el repetido (24 horas). */
const ESPERA_MAS_LARGA = 3_600;

const esperaDespuesDe = (intento: number) =>
  Math.min(PRIMERA_ESPERA * 2 ** Math.min(intento - 1, 10), ESPERA_MAS_LARGA);

interface PorMandar {
  readonly id: string;
  readonly intento: number;
  readonly invitacion_id: string;
  readonly correo: string;
  readonly nombre: string;
  readonly clave_del_rol: string;
  readonly invita: string;
  readonly vence_en: Date | string;
  readonly zona: string;
  readonly enlace: string;
}

type Como = "enviado" | "fallido" | "pendiente";

/** Cómo queda en la bandeja lo que respondió el servicio de correo. */
function comoQueda(envio: Envio): Como {
  if (envio.salio) return "enviado";
  // Esa llave ya mandó otro contenido (cambió, por ejemplo, el nombre de quien invita): ese correo ya se recibió.
  if (envio.motivo === "llave_usada") return "enviado";
  return envio.sePuedeRepetir ? "pendiente" : "fallido";
}

/** Manda los que esperan, de a uno, hasta que no quede ninguno o se acabe el tiempo de la vuelta. */
export async function mandarLosCorreosDelEquipo(
  d: DependenciasDeLosCorreosDelEquipo,
): Promise<CorreosMandados> {
  const cuantos: Record<Como, number> = { enviado: 0, pendiente: 0, fallido: 0 };
  const hasta = Date.now() + SEGUNDOS_PARA_MANDAR * 1000;
  while (Date.now() < hasta) {
    const [c] = await d.base.enTransaccion((tx) =>
      tx.consultar<PorMandar>("select * from identidad.tomar_correo_al_equipo($1, $2)", [
        SEGUNDOS_MIENTRAS_SALE,
        d.pais,
      ]),
    );
    if (!c) break;
    const como = await mandarUno(d, c);
    await d.base.enTransaccion((tx) =>
      tx.consultar("select identidad.anotar_correo_al_equipo($1, $2, $3, $4)", [
        c.id,
        c.intento,
        como,
        como === "pendiente" ? esperaDespuesDe(c.intento) : null,
      ]),
    );
    cuantos[como] += 1;
  }
  return { enviados: cuantos.enviado, esperan: cuantos.pendiente, fallidos: cuantos.fallido };
}

async function mandarUno(d: DependenciasDeLosCorreosDelEquipo, c: PorMandar): Promise<Como> {
  try {
    const carta = d.carta({
      enlace: enlaceAlEquipo(d.origen, c.invitacion_id, c.enlace),
      nombre: c.nombre,
      invita: c.invita,
      claveDelRol: c.clave_del_rol,
      venceEn: new Date(c.vence_en),
      zona: c.zona,
    });
    const envio = await d.correo.enviar({ para: c.correo, ...carta, llave: c.id });
    const como = comoQueda(envio);
    if (!envio.salio)
      console.warn(
        `${PREFIJO_DEL_REGISTRO} el correo de una invitación al equipo no salió (${envio.motivo}${envio.codigo ? `, ${envio.codigo}` : ""}): ${como}, intento ${c.intento}`,
      );
    return como;
  } catch (e) {
    // Una carta que no se puede armar no frena a las demás.
    console.error(
      `${PREFIJO_DEL_REGISTRO} el correo de una invitación al equipo no se pudo armar: ${resumenDelFallo(e)}`,
    );
    return "pendiente";
  }
}
