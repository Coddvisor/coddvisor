// RF-TAL-03 / guardar_aviso: dos avisos nuevos con el mismo id a la vez. El id
// lo crea quien origina el aviso (para que repetir el pedido dé el mismo), así
// que dos pestañas, o un doble toque, pueden mandar el mismo id al mismo tiempo.
// Los dos ven que el aviso todavía no existe: sin un candado que los ponga en
// fila, los dos lo insertan y uno de ellos se rompe a media transacción. Debe
// quedar un solo aviso, con las opciones de uno solo, y ningún pedido en 500.
// La prueba toma antes el candado de la operación de cada pedido (el que toma
// guardar_aviso, empleo.operacion|negocio|op_id) y lo suelta cuando todos
// esperan, así que no depende de cómo se reparta el tiempo. Corre sobre la
// imagen de Supabase (PostgreSQL 17), por las rutas del servidor.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type Negocio, negocio } from "../postulaciones-apoyo.ts";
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

/** El pedido de guardar un aviso nuevo, con el id y el op_id que se le den. */
const guardar = (g: Negocio, id: string, opId: string, puesto = "Ayudante de cocina") =>
  g.n.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({
      id,
      opId,
      establecimientoId: g.localId,
      oficio: "cocina",
      puesto,
      tareas: "Picar, lavar y ordenar la cocina.",
      pideExperiencia: false,
      opciones: [
        { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
      ],
    }),
  });

/**
 * Lanza los pedidos con el candado de la operación de cada op_id tomado, y los
 * suelta cuando todos esperan: llegan juntos al mismo punto de guardar_aviso.
 */
async function aLaVez(
  g: Negocio,
  pedidos: (() => Promise<Response>)[],
  opIds: string[],
): Promise<Response[]> {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  for (const op of new Set(opIds))
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.operacion|${g.negocioId}|${op}`}, 0))`;
  const todos = Promise.all(pedidos.map((p) => p()));
  await t.esperarEsperas(pedidos.length);
  await candado`commit`;
  candado.release();
  return todos;
}

const huella = async (id: string) =>
  (
    await t.dueno<{ avisos: number; opciones: number }>(
      `select (select count(*)::int from empleo.aviso where id = $1 and estado = 'activo') as avisos,
              (select count(*)::int from empleo.aviso_opcion where aviso_id = $1 and estado = 'activo') as opciones`,
      [id],
    )
  )[0];

describe("RF-TAL-03: guardar un aviso nuevo con el mismo id a la vez", () => {
  it("RF-TAL-03: el mismo id con otro op_id, a la vez: uno guarda, los demás se rechazan sin romperse, y queda un aviso con sus opciones una vez", async () => {
    const g = await negocio(t);
    const id = crypto.randomUUID();
    const ops = Array.from({ length: 4 }, () => crypto.randomUUID());
    const respuestas = await aLaVez(
      g,
      ops.map((op, i) => () => guardar(g, id, op, `Puesto ${i}`)),
      ops,
    );
    const estados = respuestas.map((r) => r.status);
    expect(
      estados.filter((s) => s >= 500),
      `estados: ${estados}`,
    ).toEqual([]);
    expect(
      estados.filter((s) => s === 201),
      `estados: ${estados}`,
    ).toHaveLength(1);
    // Quien no guardó recibe un conflicto con su clave, no un error del servidor.
    for (const r of respuestas.filter((x) => x.status !== 201)) {
      expect(r.status).toBe(409);
      expect(((await r.json()) as { clave: string }).clave).toBe("talento.errores.aviso_cambio");
    }
    expect(await huella(id)).toEqual({ avisos: 1, opciones: 1 });
  });

  it("RF-TAL-03: el mismo id con el mismo op_id, a la vez (un doble toque): todos reciben lo mismo y queda un aviso", async () => {
    const g = await negocio(t);
    const id = crypto.randomUUID();
    const op = crypto.randomUUID();
    const respuestas = await aLaVez(
      g,
      Array.from({ length: 4 }, () => () => guardar(g, id, op)),
      [op],
    );
    const estados = respuestas.map((r) => r.status);
    expect(
      estados.filter((s) => s >= 500),
      `estados: ${estados}`,
    ).toEqual([]);
    expect(
      estados.filter((s) => s === 201),
      `estados: ${estados}`,
    ).toHaveLength(4);
    const versiones = await Promise.all(
      respuestas.map(async (r) => (await r.json()) as { id: string; version: number }),
    );
    expect(new Set(versiones.map((v) => `${v.id}:${v.version}`)).size).toBe(1);
    expect(await huella(id)).toEqual({ avisos: 1, opciones: 1 });
  });
});
