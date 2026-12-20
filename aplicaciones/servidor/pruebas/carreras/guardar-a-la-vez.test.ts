// RF-TAL-03 / guardar_aviso: dos avisos nuevos con el mismo id a la vez. El id
// lo crea quien origina el aviso (para que repetir el pedido dé el mismo), así
// que dos pestañas, o un doble toque, pueden mandar el mismo id al mismo tiempo.
// Los dos ven que el aviso todavía no existe: sin un candado que los ponga en
// fila, los dos lo insertan y uno de ellos se rompe a media transacción. Debe
// quedar un solo aviso, con las opciones de uno solo, y ningún pedido en 500.
// Corre sobre la imagen de Supabase (PostgreSQL 17), por las rutas del servidor.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type Negocio, negocio } from "../postulaciones-apoyo.ts";
import { pausarAlGuardarLasOpciones } from "./pausa.ts";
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

const huella = async (id: string) =>
  (
    await t.dueno<{ avisos: number; opciones: number }>(
      `select (select count(*)::int from empleo.aviso where id = $1 and estado = 'activo') as avisos,
              (select count(*)::int from empleo.aviso_opcion where aviso_id = $1 and estado = 'activo') as opciones`,
      [id],
    )
  )[0];

describe("RF-TAL-03: guardar un aviso nuevo con el mismo id a la vez", () => {
  // Lo que respondió cada pedido de la carrera de abajo, para la prueba que le sigue.
  let carrera: { status: number; clave: string | undefined }[] = [];

  it("RF-TAL-03: el mismo id con otro op_id, a la vez: uno guarda y queda un aviso con sus opciones una vez", async () => {
    const g = await negocio(t);
    const id = crypto.randomUUID();
    // La carrera, a propósito y no por suerte de la máquina: el primero se
    // detiene con el aviso ya insertado y sin confirmar; los otros tres llegan
    // mientras tanto, no lo ven todavía, intentan insertarlo y quedan esperando
    // al primero. Recién entonces se suelta. Sin la pausa, en una máquina
    // rápida los tres llegaban después y daban 409 sin que hubiera carrera.
    const pausa = await pausarAlGuardarLasOpciones(t.b.dueno, id);
    const primero = guardar(g, id, crypto.randomUUID(), "Puesto 0");
    await pausa.llego();
    const otros = Promise.all(
      [1, 2, 3].map((i) => guardar(g, id, crypto.randomUUID(), `Puesto ${i}`)),
    );
    await t.esperarEsperas(3);
    await pausa.soltar();
    const respuestas = [await primero, ...(await otros)];
    carrera = await Promise.all(
      respuestas.map(async (r) => ({
        status: r.status,
        clave: ((await r.json().catch(() => ({}))) as { clave?: string }).clave,
      })),
    );
    const estados = carrera.map((r) => r.status);
    // El primero guardó; ninguno de los otros guardó encima.
    expect(estados[0], `estados: ${estados}`).toBe(201);
    expect(
      estados.filter((s) => s === 201),
      `estados: ${estados}`,
    ).toHaveLength(1);
    expect(await huella(id)).toEqual({ avisos: 1, opciones: 1 });
  });

  // FALLA ESPERADA (it.fails), por el código y no por la prueba: quien llega
  // mientras el primero todavía no confirma choca con la clave del aviso
  // (23505 en empleo.aviso) dentro de empleo.guardar_aviso, y falloDeLaBase
  // (modulos/empleo/servidor/problema.ts) no traduce esa unicidad: el pedido
  // sale en 500 en vez de 409 «talento.errores.aviso_cambio». En GitHub salió
  // así: 201, 409, 500, 409. Cuando guardar_aviso ponga en fila a los que
  // guardan el mismo id (o el servidor traduzca ese choque), esta prueba pasa
  // y it.fails la pone en rojo: ese día se le quita el .fails.
  it.fails("RF-TAL-03: en esa misma carrera, quien no guardó recibe un conflicto con su clave, no un error del servidor", () => {
    expect(carrera, "la carrera de arriba no corrió").toHaveLength(4);
    const estados = carrera.map((r) => r.status);
    expect(
      estados.filter((s) => s >= 500),
      `estados: ${estados}`,
    ).toEqual([]);
    for (const r of carrera.filter((x) => x.status !== 201)) {
      expect(r.status).toBe(409);
      expect(r.clave).toBe("talento.errores.aviso_cambio");
    }
  });

  it("RF-TAL-03: el mismo id con el mismo op_id, a la vez (un doble toque): todos reciben lo mismo y queda un aviso", async () => {
    const g = await negocio(t);
    const id = crypto.randomUUID();
    const op = crypto.randomUUID();
    // El mismo op_id los pone en fila con el candado de su operación
    // (empleo.operacion|negocio|op_id): la prueba lo toma antes, espera a que los
    // cuatro lleguen y lo suelta, así que no depende de cómo se reparta el tiempo.
    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.operacion|${g.negocioId}|${op}`}, 0))`;
    const todos = Promise.all(Array.from({ length: 4 }, () => guardar(g, id, op)));
    await t.esperarEsperas(4);
    await candado`commit`;
    candado.release();
    const respuestas = await todos;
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
