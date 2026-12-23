// Cada pedido de Talento lee la sesión una sola vez (R24, decisión 5;
// RNF-SEG-01), aunque la ruta abra varias transacciones y aunque identidad y
// empleo tengan cada una su lector. Publicar la pide tres veces.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Navegador, negocioEnPeru, perfil, permitirAlta } from "./apoyo.ts";
import { escenarioEnPGlite } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
});

/** Las veces que Better Auth buscó la sesión por su token mientras corre fn, y lo que devolvió. */
async function contando<T>(
  fn: () => Promise<T>,
): Promise<{ r: T; lecturas: number; cambios: number }> {
  const consultas = vi.spyOn(e.s.pg, "query");
  try {
    const r = await fn();
    const textos = consultas.mock.calls.map(([sql]) => sql);
    return {
      r,
      lecturas: textos.filter((t) => /^select .* from "control"\."sesion"/i.test(t)).length,
      cambios: textos.filter((t) => /^(insert|update|delete)/i.test(t)).length,
    };
  } finally {
    consultas.mockRestore();
  }
}

/** Una dueña con un aviso sin publicar, y una sesión recién nacida, sin negocio. */
async function sesionNuevaConUnAviso() {
  const p = perfil();
  await permitirAlta((q, v) => e.dueno(q, v), p.email);
  const antes = new Navegador(e.app);
  await antes.entrar(google, p);
  const abierto = await antes.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(rucDePrueba("activo"))),
  });
  expect(abierto.status, await abierto.clone().text()).toBe(201);
  const { locales } = (await (await antes.pedir("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  const id = crypto.randomUUID();
  const guardado = await antes.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({
      id,
      opId: crypto.randomUUID(),
      establecimientoId: locales[0]?.id,
      oficio: "cocina",
      puesto: "Ayudante de cocina",
      tareas: "Picar, lavar y ordenar la cocina.",
      pideExperiencia: false,
      opciones: [
        { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
      ],
    }),
  });
  expect(guardado.status, await guardado.clone().text()).toBe(201);
  const n = new Navegador(e.app);
  await n.entrar(google, p);
  return { n, aviso: id };
}

describe("RNF-SEG-01: cada pedido lee la sesión una sola vez", () => {
  it("RNF-SEG-01: publicar como primer pedido de una sesión nueva, con un solo negocio, lee una vez y no anota nada", async () => {
    const { n, aviso } = await sesionNuevaConUnAviso();
    const { r, lecturas, cambios } = await contando(() =>
      n.pedir(`/api/talento/avisos/${aviso}/publicar`, {
        method: "POST",
        body: JSON.stringify({ opId: crypto.randomUUID() }),
      }),
    );
    expect(r.status, await r.clone().text()).toBe(200);
    expect(lecturas).toBe(1);
    expect(cambios).toBe(0);
    const [ultima] = await e.dueno<{ negocio: string | null }>(
      "select negocio_activo_id as negocio from control.sesion order by creado_en desc limit 1",
    );
    expect(ultima?.negocio).toBeNull();
  });
});
