// Lo común de las carreras del cierre de un aviso (R8, decisión 9): poner dos
// pedidos en fila sobre la misma fila trabada, y leer cómo quedó todo.
import { expect } from "vitest";
import { type Persona, personaConPerfil, postulada } from "../postulaciones-apoyo.ts";
import type { TalentoEnSupabase } from "./talento-en-supabase.ts";

export const LA_POSTULACION = "select 1 from empleo.postulacion where id = $1 for update";
export const LA_CARA_DEL_AVISO = "select 1 from empleo.aviso_publicado where id = $1 for update";

/** Con esa fila trabada, llega la primera, después la segunda, y se suelta. */
export async function enFila(
  t: TalentoEnSupabase,
  trabar: string,
  id: string,
  primera: () => Promise<Response>,
  segunda: () => Promise<Response>,
): Promise<[Response, Response]> {
  const candado = await t.b.dueno.reserve();
  try {
    await candado`begin`;
    await candado.unsafe(trabar, [id]);
    const una = primera();
    await t.esperarEsperas(1);
    const otra = segunda();
    await t.esperarEsperas(2);
    await candado`commit`;
    return await Promise.all([una, otra]);
  } finally {
    candado.release();
  }
}

/** Lo que respondió el cierre, que siempre es 200. */
export async function cierre(r: Response) {
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as { situacion: string; avisadas: number; yaEstaba: boolean };
}

/** Cómo quedó cada postulación del aviso, con los pasos que ve la persona. */
export async function comoQuedaron(t: TalentoEnSupabase, aviso: string) {
  return t.dueno<{ id: string; situacion: string; pasos: string[] }>(
    `select p.id, p.situacion,
            (select array_agg(e.hacia order by e.ocurrido_en, e.id)
               from empleo.postulacion_evento e where e.postulacion_id = p.id) as pasos
       from empleo.postulacion p where p.aviso_publicado_id = $1 order by p.id`,
    [aviso],
  );
}

/** Varias personas postulan al aviso, una tras otra. */
export async function conPostulantes(
  t: TalentoEnSupabase,
  aviso: string,
  cuantas: number,
): Promise<{ p: Persona; id: string }[]> {
  const todas: { p: Persona; id: string }[] = [];
  for (let i = 0; i < cuantas; i++) {
    const p = await personaConPerfil(t);
    todas.push({ p, id: await postulada(t, p, aviso) });
  }
  return todas;
}
