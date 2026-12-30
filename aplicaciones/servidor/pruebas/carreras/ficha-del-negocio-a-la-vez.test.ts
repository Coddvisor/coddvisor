// RF-TAL-54 y RF-TAL-08 (R46, T12): la ficha del negocio con dos cosas a la vez, en una base de verdad.
// - Dos personas guardan: la segunda lee que cambió y no pisa a la primera.
// - El equipo aprueba mientras el negocio reemplaza lo que espera: solo se ve lo que se leyó.
// - El negocio guarda mientras el equipo aprueba su primer aviso: sale lo que se leyó, o se vuelve a leer.
// - Postular mientras la ficha se copia a los avisos: los dos terminan.
// Cada prueba toma antes el candado del negocio y lo suelta cuando los dos pedidos esperan. Corre sobre la
// imagen de Supabase (PostgreSQL 17).
import type { CambioDeFicha, Caso, FichaDelNegocio } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoEnviado,
  avisoVisible,
  equipo,
  type Negocio,
  negocio,
  type Persona,
  personaConPerfil,
  postular,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let e: TalentoEnSupabase;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
  await e?.cerrar();
});

const RUTA = "/api/talento/negocio/ficha";
const ficha = async (p: Persona) => (await (await p.n.pedir(RUTA)).json()) as FichaDelNegocio;
const guardar = (p: Persona, f: FichaDelNegocio, cambios: Partial<FichaDelNegocio>) =>
  p.n.pedir(RUTA, {
    method: "PUT",
    body: JSON.stringify({
      opId: crypto.randomUUID(),
      version: f.version,
      nombre: f.enEspera?.nombre ?? f.nombre,
      giro: f.giro,
      desdeAnio: f.desdeAnio,
      tamano: f.tamano,
      frase: f.enEspera?.frase ?? f.frase,
      ...cambios,
    }),
  });
const enElAviso = async (aviso: string) =>
  (
    await e.dueno<{ nombre: string; giro: string | null; frase: string | null }>(
      "select nombre_publico as nombre, giro_codigo as giro, frase from empleo.aviso_publicado where id = $1",
      [aviso],
    )
  )[0];
/** Corre los pedidos con el candado del negocio tomado, y lo suelta cuando todos esperan. */
async function aLaVez(g: Negocio, fn: () => Promise<Response>[]): Promise<number[]> {
  const candado = await e.b.dueno.reserve();
  await candado`begin`;
  await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${g.negocioId}`}, 0))`;
  const pedidos = fn();
  const todos = Promise.all(pedidos);
  await e.esperarEsperas(pedidos.length);
  await candado`commit`;
  candado.release();
  return (await todos).map((r) => r.status);
}

describe("RF-TAL-54: la ficha del negocio, a la vez", () => {
  it("RF-TAL-54: dos guardan a la vez: una entra, la otra lee que cambió, y queda un solo cambio en espera", async () => {
    const g = await negocio(e);
    await avisoVisible(e, g);
    const f = await ficha(g);
    const estados = await aLaVez(g, () => [
      guardar(g, f, { nombre: "Uno" }),
      guardar(g, f, { nombre: "Dos" }),
    ]);
    expect(estados.sort()).toEqual([200, 409]);
    const filas = await e.dueno(
      "select 1 from control.cambio_de_ficha where negocio_id = $1 and situacion = 'pendiente'",
      [g.negocioId],
    );
    expect(filas).toHaveLength(1);
    expect((await ficha(g)).version).toBe(1);
  });

  it("RF-TAL-54: aprobar contra reemplazar: nunca se ve un nombre que el equipo no leyó", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    await guardar(g, await ficha(g), { nombre: "El que se leyó" });
    const f = await ficha(g);
    const n = await equipo(e);
    const ruta = `/api/equipo/talento/cambios-de-ficha/${f.enEspera?.id}`;
    const { version } = (await (await n.pedir(ruta)).json()) as CambioDeFicha;
    const [reemplazo, aprobacion] = await aLaVez(g, () => [
      guardar(g, f, { nombre: "Uno que nadie leyó" }),
      n.pedir(`${ruta}/resolver`, {
        method: "POST",
        body: JSON.stringify({ decision: "aprobar", version }),
      }),
    ]);
    // Entra uno solo: el otro responde que cambió.
    expect([reemplazo, aprobacion].sort()).toEqual([200, 409]);
    expect((await enElAviso(aviso))?.nombre).toBe(
      aprobacion === 200 ? "El que se leyó" : "Pollería de Prueba",
    );
    const hoy = await ficha(g);
    expect(hoy.enEspera?.nombre ?? null).toBe(reemplazo === 200 ? "Uno que nadie leyó" : null);
  });

  it("RF-TAL-54, RF-TAL-06: guardar contra aprobar el primer aviso: sale lo que se leyó, y lo de después espera", async () => {
    const g = await negocio(e);
    await guardar(g, await ficha(g), { frase: "La frase que se leyó." });
    const { id: aviso } = await avisoEnviado(g);
    await e.dueno(
      "update nucleo.empresa set razon_social = 'EMPRESA SAC', razon_social_mirada_en = now() where tenant_id = $1",
      [g.negocioId],
    );
    const [fila] = await e.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1",
      [aviso],
    );
    const n = await equipo(e);
    const ruta = `/api/equipo/talento/revisiones/${fila?.id}`;
    const { huellaDeLaFicha } = (await (await n.pedir(ruta)).json()) as Caso;
    const f = await ficha(g);
    const [guardado, aprobacion] = await aLaVez(g, () => [
      guardar(g, f, { nombre: "Uno que nadie leyó", giro: "taller" }),
      n.pedir(`${ruta}/resolver`, {
        method: "POST",
        body: JSON.stringify({ decision: "aprobar", huellaDeLaFicha }),
      }),
    ]);
    expect(guardado).toBe(200);
    if (aprobacion === 200) {
      // El equipo pasó primero: el nombre de después espera, y el dato de lista ya se ve.
      expect(await enElAviso(aviso)).toEqual({
        nombre: "Pollería de Prueba",
        giro: "taller",
        frase: "La frase que se leyó.",
      });
      expect((await ficha(g)).enEspera?.nombre).toBe("Uno que nadie leyó");
    } else {
      // Pasó primero el negocio: el equipo tiene que volver a leer.
      expect(aprobacion).toBe(409);
      expect(await enElAviso(aviso)).toBeUndefined();
      expect((await ficha(g)).enEspera).toBeNull();
      const otraVez = ((await (await n.pedir(ruta)).json()) as Caso).huellaDeLaFicha;
      const r = await n.pedir(`${ruta}/resolver`, {
        method: "POST",
        body: JSON.stringify({ decision: "aprobar", huellaDeLaFicha: otraVez }),
      });
      expect(r.status).toBe(200);
      expect((await enElAviso(aviso))?.nombre).toBe("Uno que nadie leyó");
    }
  });

  it("RF-TAL-08: postular mientras se copia la ficha: los dos terminan bien", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const persona = await personaConPerfil(e);
    const f = await ficha(g);
    // La fila pública del aviso, tomada: guardar espera a copiar, y postular, a leerla.
    const candado = await e.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.aviso_publicado where id = ${aviso} for update`;
    const todos = Promise.all([guardar(g, f, { giro: "ferreteria" }), postular(e, persona, aviso)]);
    await e.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [guardado, postulado] = await todos;
    expect(guardado.status, await guardado.clone().text()).toBe(200);
    expect(postulado.status, await postulado.clone().text()).toBe(201);
    expect((await enElAviso(aviso))?.giro).toBe("ferreteria");
  });
});
