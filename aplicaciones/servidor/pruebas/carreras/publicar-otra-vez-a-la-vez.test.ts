// RF-TAL-04: dos «Publicar otra vez» a la vez sobre el mismo aviso pausado
// (la dueña y su encargada, o dos pestañas). Las dos lo vieron pausado. El
// candado del negocio las ordena: la primera lo vuelve a mostrar sin gastar
// otra publicación, y la segunda encuentra que ya cambió y no hace nada. No lo
// renueva, no gasta una publicación del mes ni alarga su vencimiento. Para que
// la carrera ocurra siempre, la prueba toma antes el mismo candado y lo suelta
// cuando las dos esperan. Corre sobre la imagen de Supabase (PostgreSQL 17).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { RUC_DE_PRUEBA } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, negocio } from "../postulaciones-apoyo.ts";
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

describe("RF-TAL-04: dos «Publicar otra vez» a la vez", () => {
  it("RF-TAL-04: de dos «Publicar otra vez» a la vez, uno vuelve a mostrar el aviso y el otro no lo renueva ni gasta otra publicación", async () => {
    const g = await negocio(t);
    const id = await avisoVisible(t, g);

    // El RUC deja de figurar habido: al publicar otro aviso se anota, y el visible se pausa.
    t.consulta.poner(RUC_DE_PRUEBA.activo, "no_habido");
    const otro = crypto.randomUUID();
    const guardado = await g.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify({
        id: otro,
        opId: crypto.randomUUID(),
        establecimientoId: g.localId,
        oficio: "caja",
        puesto: "Cajera o cajero",
        tareas: "Cobrar y cuadrar la caja.",
        pideExperiencia: false,
        opciones: [
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ],
      }),
    });
    expect(guardado.status).toBe(201);
    const rechazado = await g.n.pedir(`/api/talento/avisos/${otro}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    expect(rechazado.status).toBe(422);
    t.consulta.poner(RUC_DE_PRUEBA.activo, "activo_y_habido");

    const huella = async () =>
      (
        await t.dueno<{ situacion: string; usadas: number; versiones: number; vence: string }>(
          `select a.situacion, a.vence_en::text as vence,
                  (select count(*)::int from empleo.publicacion_usada u where u.tenant_id = a.tenant_id and u.aviso_id = a.id) as usadas,
                  (select count(*)::int from empleo.aviso_version v where v.tenant_id = a.tenant_id and v.aviso_id = a.id) as versiones
             from empleo.aviso a where a.tenant_id = $1 and a.id = $2`,
          [g.negocioId, id],
        )
      )[0];
    const antes = await huella();
    expect(antes?.situacion).toBe("pausado");

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${g.negocioId}`}, 0))`;
    const otraVez = () =>
      g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
        method: "POST",
        body: JSON.stringify({ opId: crypto.randomUUID(), desde: "pausado" }),
      });
    const ambas = Promise.all([otraVez(), otraVez()]);
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const respuestas = await ambas;

    expect(respuestas.map((r) => r.status)).toEqual([200, 200]);
    for (const r of respuestas)
      expect((await r.json()) as unknown).toEqual({ id, situacion: "publicado" });
    expect(await huella()).toEqual({ ...antes, situacion: "publicado" });
  });
});
