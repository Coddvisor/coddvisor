// RF-TAL-15 y RF-TAL-08: dos postulaciones a la vez de la misma persona. Con
// un lugar libre en su cupo, de dos a avisos distintos una entra y la otra se
// rechaza; el mismo op_id dos veces a la vez guarda una sola. El candado de la
// persona (empleo.persona|cuenta) las pone en fila; la prueba lo toma antes y
// lo suelta cuando las dos esperan. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  negocio,
  type Persona,
  personaConPerfil,
  postular,
  problema,
} from "../postulaciones-apoyo.ts";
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

/** Corre las dos con el candado de la persona tomado, y lo suelta cuando las dos esperan. */
async function aLaVez(p: Persona, a: () => Promise<Response>, b: () => Promise<Response>) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.persona|${p.cuenta}`}, 0))`;
  const ambas = Promise.all([a(), b()]);
  await t.esperarEsperas(2);
  await candado`commit`;
  candado.release();
  return ambas;
}

describe("RF-TAL-15: dos postulaciones a la vez con un solo lugar en el cupo", () => {
  it("RF-TAL-15: de dos a la vez a avisos distintos, una entra y la otra dice que el cupo está lleno", async () => {
    const g = await negocio(t);
    const [a1, a2, a3] = [
      await avisoVisible(t, g),
      await avisoVisible(t, g),
      await avisoVisible(t, g),
    ];
    const p = await personaConPerfil(t);
    // El cupo es de 2: la primera ya ocupa uno.
    await t.dueno(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (nucleo.uuid_nuevo(), 'PE', 'talento.cupo_de_postulaciones', '2000-01-01', 2, 'prueba')",
    );
    expect((await postular(t, p, a1)).status).toBe(201);

    const [r1, r2] = await aLaVez(
      p,
      () => postular(t, p, a2),
      () => postular(t, p, a3),
    );
    const estados = [r1.status, r2.status].sort();
    expect(estados).toEqual([201, 409]);
    const rechazada = r1.status === 409 ? r1 : r2;
    expect((await problema(rechazada)).clave).toBe("talento.errores.cupo_lleno");
    const [n] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion where cuenta_id = $1 and situacion = 'enviada'",
      [p.cuenta],
    );
    expect(n?.n).toBe(2);
  });
});

describe("RF-TAL-08: el mismo op_id dos veces a la vez", () => {
  it("RF-TAL-08: el mismo op_id enviado dos veces a la vez guarda una sola postulación", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const p = await personaConPerfil(t);
    const opId = crypto.randomUUID();
    const [r1, r2] = await aLaVez(
      p,
      () => postular(t, p, aviso, opId),
      () => postular(t, p, aviso, opId),
    );
    expect([r1.status, r2.status]).toEqual([201, 201]);
    const [b1, b2] = [(await r1.json()) as { id: string }, (await r2.json()) as { id: string }];
    expect(b1.id).toBe(b2.id);
    const [n] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.postulacion where cuenta_id = $1",
      [p.cuenta],
    );
    expect(n?.n).toBe(1);
  });
});
