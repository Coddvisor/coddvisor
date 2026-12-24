// RF-TAL-16 (R21, T40): se borra la dirección de un local mientras alguien
// guarda un aviso en él. Guardar traba la fila del local para compartir y el
// olvido la cambia: si se borra primero, el aviso no se guarda; si se guarda
// primero, el olvido lo encuentra y lo cierra. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, type Negocio, negocio, problema } from "../postulaciones-apoyo.ts";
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

const post = (g: Negocio, ruta: string, cuerpo: unknown) =>
  g.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
const borrar = (g: Negocio) =>
  post(g, "/api/negocio/locales/olvidar", { opId: crypto.randomUUID() });
const datos = (g: Negocio) => ({
  opId: crypto.randomUUID(),
  establecimientoId: g.localId,
  oficio: "cocina",
  puesto: "Ayudante de cocina",
  tareas: "Picar y ordenar.",
  pideExperiencia: false,
  opciones: [
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ],
});
const guardar = (g: Negocio, id: string) => post(g, "/api/talento/avisos", { id, ...datos(g) });

/** Un negocio con un aviso publicado, cuya dueña ya pidió que la olviden. */
async function negocioQueSeVa(): Promise<{ g: Negocio; publicado: string }> {
  const g = await negocio(t);
  const publicado = await avisoVisible(t, g);
  expect((await post(g, "/api/talento/olvidarme", { opId: crypto.randomUUID() })).status).toBe(200);
  return { g, publicado };
}
const avisos = (g: Negocio) =>
  t.dueno<{ id: string; situacion: string }>(
    "select id, situacion from empleo.aviso where tenant_id = $1 order by creado_en",
    [g.negocioId],
  );
/** Toma la fila que sql dice en una transacción propia; devuelve cómo soltarla. */
async function trabar(sql: string, params: unknown[]) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado.unsafe(sql, params as never[]);
  return async () => {
    await candado`commit`;
    candado.release();
  };
}

describe("RF-TAL-16: borrar la dirección y guardar un aviso a la vez", () => {
  it("RF-TAL-16: si se borra primero, el aviso no se guarda", async () => {
    const { g, publicado } = await negocioQueSeVa();
    // El olvido ya cambió el local y espera el candado del negocio; guardar espera la fila del local.
    const soltar = await trabar("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `empleo.publicaciones|${g.negocioId}`,
    ]);
    const borrada = borrar(g);
    await t.esperarEsperas(1);
    const guardado = guardar(g, crypto.randomUUID());
    await t.esperarEsperas(2);
    await soltar();
    expect((await borrada).status, await (await borrada).clone().text()).toBe(200);
    expect((await guardado).status).toBe(404);
    expect((await problema(await guardado)).clave).toBe("talento.errores.no_encontrado");
    expect(await avisos(g)).toEqual([{ id: publicado, situacion: "cerrado" }]);
  });

  it("RF-TAL-16: si se guarda primero, el olvido espera y lo cierra, con las palabras de su dirección vacías", async () => {
    const { g, publicado } = await negocioQueSeVa();
    // Guardar cambia un borrador que otra transacción tiene: ya trabó el local para compartir.
    const borrador = crypto.randomUUID();
    expect((await guardar(g, borrador)).status).toBe(201);
    const [{ version = 0 } = {}] = await t.dueno<{ version: number }>(
      "select version from empleo.aviso where id = $1",
      [borrador],
    );
    const soltar = await trabar("select 1 from empleo.aviso where id = $1 for update", [borrador]);
    const guardado = g.n.pedir(`/api/talento/avisos/${borrador}`, {
      method: "PUT",
      body: JSON.stringify({ ...datos(g), puesto: "Cocinera", version }),
    });
    await t.esperarEsperas(1);
    const borrada = borrar(g);
    await t.esperarEsperas(2);
    await soltar();
    expect((await guardado).status, await (await guardado).clone().text()).toBeLessThan(300);
    expect((await borrada).status, await (await borrada).clone().text()).toBe(200);
    const puesto = await t.dueno<{ puesto: string }>(
      "select puesto from empleo.aviso where id = $1",
      [borrador],
    );
    expect(puesto).toEqual([{ puesto: "Cocinera" }]);
    expect(await avisos(g)).toEqual([
      { id: publicado, situacion: "cerrado" },
      { id: borrador, situacion: "cerrado" },
    ]);
    const palabras = await t.dueno(
      "select palabras from empleo.direccion_de_aviso where id = any($1::uuid[])",
      [[publicado, borrador]],
    );
    expect(palabras).toEqual([{ palabras: "" }]);
  });
});
