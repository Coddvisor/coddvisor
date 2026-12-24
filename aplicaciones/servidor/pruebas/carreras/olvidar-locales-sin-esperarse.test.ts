// Revisión adversaria de R21 (RF-TAL-16): borrar la dirección de los locales no
// se espera en círculo (40P01) con otra puerta. Cada caso arma el círculo con
// un candado puesto por la prueba y lo suelta cuando las dos ya esperan. Corre
// sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { conPlan, darSegundoPaso, invitar, sumarLocal } from "../integrantes-apoyo.ts";
import {
  avisoVisible,
  type Negocio,
  negocio,
  olvidarLocales,
  type Persona,
  personaConPerfil,
  postulada,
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

const post = (g: Persona, ruta: string, cuerpo: unknown) =>
  g.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
const olvidarme = (p: Persona) => post(p, "/api/talento/olvidarme", { opId: crypto.randomUUID() });
const borrar = olvidarLocales;
const datos = (localId: string, puesto: string) => ({
  opId: crypto.randomUUID(),
  establecimientoId: localId,
  oficio: "cocina",
  puesto,
  tareas: "Picar y ordenar.",
  pideExperiencia: false,
  opciones: [
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ],
});
/** Toma un candado en una transacción propia; devuelve cómo soltarlo. */
async function trabar(sql: string, params: unknown[]) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado.unsafe(sql, params as never[]);
  return async () => {
    await candado`commit`;
    candado.release();
  };
}
const cruces = async () => {
  const [f] = await t.b.dueno<{ n: number }[]>`
    select deadlocks::int as n from pg_stat_database where datname = current_database()`;
  return f?.n ?? 0;
};
/** Los bloqueos mutuos que la base cortó desde antes. Su cuenta llega con algo de atraso. */
async function crucesDesde(antes: number) {
  for (let i = 0; i < 40 && (await cruces()) === antes; i++)
    await new Promise((r) => setTimeout(r, 50));
  return (await cruces()) - antes;
}

describe("RF-TAL-16: borrar la dirección no se espera en círculo con otra puerta", () => {
  it("RF-TAL-16: con dos locales, guardar un borrador del segundo a la vez: las dos terminan", async () => {
    const g = await negocio(t);
    const publicado = await avisoVisible(t, g);
    const postulacion = await postulada(t, await personaConPerfil(t), publicado);
    const segundo = await sumarLocal(g);
    const borrador = crypto.randomUUID();
    const creado = await post(g, "/api/talento/avisos", {
      id: borrador,
      ...datos(segundo, "Ayudante"),
    });
    expect(creado.status, await creado.clone().text()).toBe(201);
    const [{ version = 0 } = {}] = await t.dueno<{ version: number }>(
      "select version from empleo.aviso where id = $1",
      [borrador],
    );
    expect((await olvidarme(g)).status).toBe(200);
    const antes = await cruces();

    // Borrar ya vació el primer local y trabó todos los avisos; espera la postulación.
    const soltar = await trabar("select 1 from empleo.postulacion where id = $1 for update", [
      postulacion,
    ]);
    const borrada = borrar(g);
    await t.esperarEsperas(1);
    // Guardar ya trabó el segundo local para compartir; espera el aviso, que tiene borrar.
    const guardado = g.n.pedir(`/api/talento/avisos/${borrador}`, {
      method: "PUT",
      body: JSON.stringify({ ...datos(segundo, "Cocinera"), version }),
    });
    await t.esperarEsperas(2);
    await soltar();
    const [b, s] = await Promise.all([borrada, guardado]);
    expect({ borrar: b.status, guardar: s.status, cruces: await crucesDesde(antes) }).toEqual({
      borrar: 200,
      guardar: expect.not.toBeOneOf([500, 503]),
      cruces: 0,
    });
  });

  it("RF-TAL-16: quien postuló y está invitada pide que la olviden a la vez: las dos terminan", async () => {
    const g = await negocio(t);
    await conPlan(t, g);
    await darSegundoPaso(g.n);
    const aviso = await avisoVisible(t, g);
    const p = await personaConPerfil(t);
    await postulada(t, p, aviso);
    const [{ correo = "" } = {}] = await t.dueno<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [p.cuenta],
    );
    const inv = await invitar(g, correo, "vendedor", g.localId);
    expect(inv.status, await inv.clone().text()).toBe(201);
    expect((await olvidarme(g)).status).toBe(200);
    const antes = await cruces();

    // Borrar ya canceló la invitación y espera el candado del negocio, antes de la postulación.
    const soltar = await trabar("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      `empleo.publicaciones|${g.negocioId}`,
    ]);
    const borrada = borrar(g);
    await t.esperarEsperas(1);
    // Olvidar a la persona ya trabó su postulación; espera la invitación, que tiene borrar.
    // Si ya no se cruzan, termina sin esperar.
    const olvidada = olvidarme(p);
    await Promise.race([olvidada, t.esperarEsperas(2)]);
    await soltar();
    const [b, o] = await Promise.all([borrada, olvidada]);
    expect({ borrar: b.status, olvidar: o.status, cruces: await crucesDesde(antes) }).toEqual({
      borrar: 200,
      olvidar: 200,
      cruces: 0,
    });
  });

  it("RF-TAL-16: el mismo op_id dos veces a la vez y otra después: un solo registro y la misma respuesta", async () => {
    const g = await negocio(t);
    await sumarLocal(g);
    expect((await olvidarme(g)).status).toBe(200);
    const opId = crypto.randomUUID();
    const soltar = await trabar("select identidad.trabar_integrantes($1::uuid)", [g.negocioId]);
    const uno = borrar(g, opId);
    const dos = borrar(g, opId);
    await t.esperarEsperas(2);
    await soltar();
    for (const r of [await uno, await dos, await borrar(g, opId)]) {
      expect(r.status, await r.clone().text()).toBe(200);
      expect(await r.json()).toEqual({ locales: 2 });
    }
    expect(
      await t.dueno(
        "select count(*)::int as n from identidad.operacion where tenant_id = $1 and tipo = 'olvidar_locales'",
        [g.negocioId],
      ),
    ).toEqual([{ n: 1 }]);
  });
});
