// RF-TAL-13 / CV078: el tope de mensajes del día de cada lado, con mensajes a
// la vez. Sin un candado sobre la postulación, N mensajes del mismo lado ven
// todos el conteo en 0 y todos se guardan: el freno contra el abuso no frena
// nada justo cuando alguien abusa. Cada lado cuenta lo suyo: la persona
// frenada no frena al negocio. La prueba traba antes la postulación (el mismo
// candado que toman las rutas) y la suelta cuando todos los pedidos esperan, así
// que no depende de cómo se reparta el tiempo. Corre sobre la imagen de
// Supabase (PostgreSQL 17), la de la base real, por las rutas del servidor.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { escribir, postulacionCon } from "../entrevistas-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

describe("RF-TAL-13: mensajes a la vez contra el tope del día", () => {
  it("RF-TAL-13: cada lado escribe tope+2 mensajes a la vez, todos esperando el candado de la postulación, y los dos quedan exactamente en su tope (CV078)", async () => {
    // Un tope chico y pocos pedidos de más: la carrera es de pocos pedidos, y
    // los de los dos lados caben juntos en el grupo de conexiones del servidor
    // (diez), para que todos puedan esperar el candado a la vez.
    const SOBRAN = 2;
    await t.dueno(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (nucleo.uuid_nuevo(), 'PE', 'talento.mensajes_por_dia', '2000-01-01', 2, 'prueba')",
    );
    const { g, p, id } = await postulacionCon(t);
    const [fila] = await t.dueno<{ tope: number }>(
      "select empleo.politica_de_hoy('PE', 'talento.mensajes_por_dia') as tope",
    );
    const tope = fila?.tope ?? 0;
    expect(tope).toBe(2);

    // Con la postulación trabada, los pedidos de los dos lados llegan y esperan.
    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${id} for update`;
    const pedidos = tope + SOBRAN;
    const ambos = Promise.all([
      Promise.all(
        Array.from({ length: pedidos }, (_, i) => escribir(p, "persona", id, `persona ${i}`)),
      ),
      Promise.all(
        Array.from({ length: pedidos }, (_, i) => escribir(g, "negocio", id, `negocio ${i}`)),
      ),
    ]);
    await t.esperarEsperas(pedidos * 2);
    await candado`commit`;
    candado.release();
    const [dePersona, deNegocio] = await ambos;

    for (const [lado, respuestas] of [
      ["persona", dePersona],
      ["negocio", deNegocio],
    ] as const) {
      const estados = respuestas.map((r) => r.status);
      expect(
        estados.filter((s) => s >= 500),
        `${lado}: ${estados}`,
      ).toEqual([]);
      // Exactamente el tope escribe; el resto recibe el freno, con su clave.
      expect(
        estados.filter((s) => s === 201),
        `${lado}: ${estados}`,
      ).toHaveLength(tope);
      expect(
        estados.filter((s) => s === 422),
        `${lado}: ${estados}`,
      ).toHaveLength(SOBRAN);
      const frenado = respuestas.find((r) => r.status === 422);
      if (!frenado) throw new Error(`${lado}: ninguno recibió el freno`);
      expect(((await frenado.json()) as { clave: string }).clave).toBe(
        "talento.errores.tope_de_mensajes",
      );
      const [guardados] = await t.dueno<{ n: number }>(
        "select count(*)::int as n from empleo.mensaje where postulacion_id = $1 and quien = $2 and estado = 'activo'",
        [id, lado],
      );
      expect(guardados?.n, lado).toBe(tope);
    }
  });
});
