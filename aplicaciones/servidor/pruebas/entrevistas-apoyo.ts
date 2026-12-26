// Lo que comparten las pruebas de R4 de Talento (RF-TAL-11, 13 y 14), sobre
// PGlite o sobre la imagen de Supabase: una postulación en Me interesa, y la
// entrevista y la conversación por las rutas del servidor.
import { expect } from "vitest";
import {
  avisoVisible,
  type Escenario,
  equipo,
  leer,
  type Negocio,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  responder,
} from "./postulaciones-apoyo.ts";

export interface Caso {
  readonly g: Negocio;
  readonly p: Persona;
  readonly aviso: string;
  readonly id: string;
}

/** Una postulación leída por su negocio y respondida con un toque (Me interesa si no se dice otro). */
export async function postulacionCon(
  e: Escenario,
  toque: string | null = "me_interesa",
  g?: Negocio,
): Promise<Caso> {
  const duena = g ?? (await negocio(e));
  const aviso = await avisoVisible(e, duena);
  const p = await personaConPerfil(e);
  const id = await postulada(e, p, aviso);
  const leida = await leer(duena, id);
  expect(leida.status, await leida.clone().text()).toBe(200);
  if (toque) {
    const { version } = (await leida.json()) as { version: number };
    const motivo = toque === "esta_vez_no" ? "otra_persona" : null;
    const r = await responder(duena, id, toque, version, motivo);
    expect(r.status, await r.clone().text()).toBe(200);
  }
  return { g: duena, p, aviso, id };
}

/** El día de dentro de n días en AAAA-MM-DD (UTC; a las 10:00 del local siempre queda adelante). */
export const enDias = (n: number) =>
  new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const post = (quien: Persona, ruta: string, cuerpo: unknown) =>
  quien.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });

export const proponer = (
  g: Persona,
  id: string,
  fecha = enDias(1),
  hora = "10:00",
  opId: string = crypto.randomUUID(),
  // Por llamada de fábrica: la primera en el local pide la dirección verificada (12-dic-2026).
  modalidad: "en_local" | "por_llamada" = "por_llamada",
) =>
  post(g, `/api/talento/negocio/postulaciones/${id}/entrevistas`, { opId, fecha, hora, modalidad });

/** Propone y devuelve el id de la entrevista. */
export async function propuesta(
  g: Persona,
  id: string,
  modalidad: "en_local" | "por_llamada" = "por_llamada",
): Promise<string> {
  const r = await proponer(g, id, undefined, undefined, undefined, modalidad);
  expect(r.status, await r.clone().text()).toBe(201);
  return ((await r.json()) as { id: string }).id;
}

export const aceptar = (
  p: Persona,
  entrevista: string,
  version: number,
  opId = crypto.randomUUID(),
) => post(p, `/api/talento/entrevistas/${entrevista}/aceptar`, { opId, version });

export const cancelarMia = (
  p: Persona,
  entrevista: string,
  version: number,
  opId = crypto.randomUUID(),
) => post(p, `/api/talento/entrevistas/${entrevista}/cancelar`, { opId, version });

export const cancelarDelNegocio = (
  g: Persona,
  entrevista: string,
  version: number,
  opId = crypto.randomUUID(),
) => post(g, `/api/talento/negocio/entrevistas/${entrevista}/cancelar`, { opId, version });

export const contacto = (g: Persona, id: string, opId = crypto.randomUUID()) =>
  post(g, `/api/talento/negocio/postulaciones/${id}/contacto`, { opId });

export const seguimiento = (g: Persona, id: string) =>
  g.n.pedir(`/api/talento/negocio/postulaciones/${id}/seguimiento`);

export interface MiEntrevistaVista {
  id: string;
  situacion: string;
  version: number;
  direccion: string | null;
  direccionPorRevisar: boolean;
  procesoDetenido: boolean;
  local: string | null;
  canceladaPor: string | null;
}

/** La entrevista que ve la persona en el detalle de su postulación. */
export async function miEntrevista(p: Persona, id: string): Promise<MiEntrevistaVista | null> {
  const r = await p.n.pedir(`/api/talento/mis-postulaciones/${id}`);
  expect(r.status, await r.clone().text()).toBe(200);
  return ((await r.json()) as { entrevista: MiEntrevistaVista | null }).entrevista;
}

/** La entrevista aceptada por la persona, con la versión que ella ve. */
export async function aceptada(
  g: Persona,
  p: Persona,
  id: string,
  modalidad: "en_local" | "por_llamada" = "por_llamada",
): Promise<string> {
  const e = await propuesta(g, id, modalidad);
  const vista = await miEntrevista(p, id);
  const r = await aceptar(p, e, vista?.version ?? 0);
  expect(r.status, await r.clone().text()).toBe(200);
  return e;
}

const rutaDeMensajes = (quien: "persona" | "negocio", id: string) =>
  quien === "persona"
    ? `/api/talento/mis-postulaciones/${id}/mensajes`
    : `/api/talento/negocio/postulaciones/${id}/mensajes`;

export const escribir = (
  quien: Persona,
  lado: "persona" | "negocio",
  id: string,
  texto: string,
  opId = crypto.randomUUID(),
) => post(quien, rutaDeMensajes(lado, id), { opId, texto });

export const mensajes = (quien: Persona, lado: "persona" | "negocio", id: string, query = "") =>
  quien.n.pedir(`${rutaDeMensajes(lado, id)}${query}`);

/**
 * La huella de la dirección que el equipo ve en el caso del primer aviso del
 * negocio, leída por su ruta; sin dirección en el caso (persona natural), una cualquiera.
 */
export async function huellaDelCaso(e: Escenario, g: Negocio): Promise<string> {
  const [caso] = await e.dueno<{ id: string }>(
    "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'primer_aviso'",
    [g.negocioId],
  );
  if (!caso) return "0".repeat(64);
  const r = await (await equipo(e)).pedir(`/api/equipo/talento/revisiones/${caso.id}`);
  const leido = (await r.json()) as { direccionDelLocal?: { huella: string } | null };
  return leido.direccionDelLocal?.huella ?? "0".repeat(64);
}

/** El equipo de Coddvisor verifica (o revoca) la dirección del local del negocio, por su ruta. */
export const verificarDireccion = async (
  e: Escenario,
  g: Negocio,
  verificada = true,
  local: string = g.localId,
  huella?: string,
) =>
  (await equipo(e)).pedir(
    `/api/equipo/talento/negocios/${g.negocioId}/locales/${local}/direccion`,
    {
      method: "POST",
      body: JSON.stringify({ verificada, huella: huella ?? (await huellaDelCaso(e, g)) }),
    },
  );

/**
 * La dirección del local, verificada por el equipo: desde el 12-dic-2026, la
 * primera entrevista en el local la pide (RF-TAL-14).
 */
export async function direccionVerificada(e: Escenario, g: Negocio): Promise<void> {
  const r = await verificarDireccion(e, g);
  expect(r.status, await r.clone().text()).toBe(200);
}
