// R9, T29 (RF-TAL-04): publicar con la consulta del Perú conectada, sobre el
// padrón que dejó la carga. Ningún RUC publica sin estar en él, y sin un padrón
// vigente la consulta no responde.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cargarEnPGlite } from "./padron-apoyo.ts";
import {
  type Escenario,
  escenarioEnPGlite,
  type Negocio,
  negocio,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
let pg: PGlite;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  // Sin pasar consultas: la app usa las de verdad, como al publicarse.
  const x = await escenarioEnPGlite(google, { consultasDeVerdad: true });
  e = x;
  pg = x.s.pg;
});

/** Guarda un aviso y lo publica, como lo hace la pantalla. */
async function publicar(g: Negocio): Promise<Response> {
  const id = crypto.randomUUID();
  const guardado = await g.n.pedir("/api/talento/avisos", {
    method: "POST",
    body: JSON.stringify({
      id,
      opId: crypto.randomUUID(),
      establecimientoId: g.localId,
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
  return g.n.pedir(`/api/talento/avisos/${id}/publicar`, {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
}

describe("RF-TAL-04: publicar con el padrón de la SUNAT", () => {
  it("un RUC activo y habido publica", async () => {
    const g = await negocio(e);
    await cargarEnPGlite(pg, [[g.ruc ?? ""]]);
    const r = await publicar(g);
    expect(r.status, await r.clone().text()).toBe(200);
  });

  it.each([
    ["de baja", [["BAJA DE OFICIO", "-"]], "de_baja", "ruc_no_habilitado"],
    ["no habido", [["ACTIVO", "NO HABIDO"]], "no_habido", "ruc_no_habilitado"],
    ["que no está en el padrón", [], "no_existe", "ruc_no_encontrado"],
  ] as const)(
    "un RUC %s no publica, y se le dice qué hacer",
    async (_, suyas, situacion, clave) => {
      const g = await negocio(e);
      await cargarEnPGlite(
        pg,
        suyas.map(([estado, condicion]) => [g.ruc ?? "", estado, condicion] as const),
      );
      const r = await publicar(g);
      expect(r.status).toBe(422);
      expect(await problema(r)).toMatchObject({
        clave: `talento.errores.${clave}`,
        detalle: [situacion],
      });
    },
  );

  it.each([
    ["pasados los días del país", { dias: 4 }],
    ["sin ninguna carga", null],
  ] as const)("%s, publicar dice que no está disponible", async (_, carga) => {
    const g = await negocio(e);
    if (carga) await cargarEnPGlite(pg, [[g.ruc ?? ""]], carga);
    const r = await publicar(g);
    expect(r.status).toBe(503);
    expect((await problema(r)).clave).toBe("talento.errores.consulta_ruc_caida");
  });
});
