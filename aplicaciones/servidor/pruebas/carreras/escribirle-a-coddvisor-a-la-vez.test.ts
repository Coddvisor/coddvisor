// RF-TAL-47 (R39 de Talento, T9): escribirle a Coddvisor por las rutas, con
// varios pedidos a la vez en una base de verdad. Cada pedido responde algo que
// la persona entiende, nunca un 500, y queda lo que debe. Lo que pasa dentro de
// la base, con el orden forzado, está en mensajes-a-coddvisor-a-la-vez.test.ts.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Navegador } from "../apoyo.ts";
import { entrar, equipo, type Persona } from "../postulaciones-apoyo.ts";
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
  await e?.cerrar();
  await google?.cerrar();
});

const enviar = (p: Persona, texto = "Una consulta", opId: string = crypto.randomUUID()) =>
  p.n.pedir("/api/talento/mensajes", {
    method: "POST",
    body: JSON.stringify({ opId, pais: "PE", asunto: "una_consulta", texto }),
  });
const estados = async (pedidos: Promise<Response>[]) =>
  (await Promise.all(pedidos)).map((r) => r.status).sort();
const guardados = async (p: Persona) =>
  (
    await e.dueno<{ id: string }>(
      "select id from control.mensaje_a_coddvisor where cuenta_id = $1",
      [p.cuenta],
    )
  ).map((f) => f.id);
const ruta = (id: string | undefined) => `/api/equipo/talento/mensajes/${id}`;
const marcar = (n: Navegador, id: string | undefined) =>
  n.pedir(`${ruta(id)}/respondido`, { method: "POST" });

describe("RF-TAL-47: escribirle a Coddvisor por las rutas, a la vez", () => {
  it("RF-TAL-47: diez envíos distintos dejan cinco, y los otros dicen que llegó a su tope", async () => {
    const p = await entrar(e);
    const r = await estados(Array.from({ length: 10 }, () => enviar(p)));
    expect(r).toEqual([...Array(5).fill(201), ...Array(5).fill(429)]);
    expect(await guardados(p)).toHaveLength(5);
  });

  it("RF-TAL-47: el mismo envío ocho veces deja uno, y todas responden que se recibió", async () => {
    const p = await entrar(e);
    const opId = crypto.randomUUID();
    const r = await estados(Array.from({ length: 8 }, () => enviar(p, "Una consulta", opId)));
    expect(r).toEqual(Array(8).fill(201));
    expect(await guardados(p)).toHaveLength(1);
  });

  it("RF-TAL-47: lo raro que se puede escribir se guarda o se rechaza, nunca falla", async () => {
    for (const [texto, estado] of [
      ["hola que\u0000tal", 400],
      ["hola \ud83d todos", 201],
      ["😀".repeat(1000), 201],
      ["e\u0301".repeat(501), 400],
    ] as const)
      expect((await enviar(await entrar(e), texto)).status, JSON.stringify(texto.slice(0, 9))).toBe(
        estado,
      );
  });

  it("RF-TAL-47, RF-TAL-16: el equipo lee y marca mientras la persona se olvida, y no queda nada suyo", async () => {
    // Dos personas: el apoyo guarda una por escenario, y la copia pide otra.
    const [lee, marca] = [await equipo(e), await equipo({ ...e })];
    const p = await entrar(e);
    await enviar(p);
    const [id] = await guardados(p);
    expect(await estados([marcar(lee, id), marcar(marca, id)])).toEqual([200, 409]);
    for (let i = 0; i < 3; i++) {
      const q = await entrar(e);
      await enviar(q);
      const [suyo] = await guardados(q);
      const [leido, marcado, olvidada] = await Promise.all([
        lee.pedir(ruta(suyo)),
        marcar(marca, suyo),
        q.n.pedir("/api/talento/olvidarme", {
          method: "POST",
          body: JSON.stringify({ opId: crypto.randomUUID() }),
        }),
      ]);
      expect([200, 404]).toContain(leido.status);
      expect([200, 404]).toContain(marcado.status);
      expect(olvidada.status).toBe(200);
      expect(await guardados(q)).toHaveLength(0);
    }
  });
});
