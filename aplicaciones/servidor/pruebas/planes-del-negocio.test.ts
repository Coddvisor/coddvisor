// R55: la ruta de los planes (RF-TAL-62). Qué plan tiene el negocio, hasta cuándo vale y qué trae cada uno
// (RF-PLA-02), solo para quien publica en algún local (RF-TAL-18). Nunca un precio.
import type { PlanesDelNegocio } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { todas } from "@coddvisor/textos";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { cambiarSituacion, conPlan, invitada, sumarLocal } from "./integrantes-apoyo.ts";
import {
  type Escenario,
  entrar,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  type Persona,
  problema,
} from "./postulaciones-apoyo.ts";

const RUTA = "/api/talento/negocio/planes";
let google: GoogleFalso;
let e: Escenario;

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

async function planes(p: Persona): Promise<PlanesDelNegocio["planes"]> {
  const r = await p.n.pedir(RUTA);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  return ((await r.json()) as PlanesDelNegocio).planes;
}
const suyo = async (p: Persona) => (await planes(p)).filter((x) => x.esElSuyo);
/** Contrata seguido hasta ese instante, para ese negocio. */
const hasta = (g: Negocio, fin: string) =>
  e.dueno(
    `insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde, vigente_hasta)
     values ($1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 day', $2::timestamptz)`,
    [g.negocioId, fin],
  );

describe("RF-TAL-62: los planes que ve el negocio", () => {
  it("RF-TAL-62, RF-PLA-02: el gratis es el suyo, y cada plan dice lo que trae, del menor al mayor", async () => {
    const filas = await planes(await negocio(e));
    expect(filas.map((p) => [p.codigo, p.esElSuyo, p.valeHasta])).toEqual([
      ["gratis", true, null],
      ["contrata_seguido", false, null],
      ["varias_sedes", false, null],
    ]);
    expect(filas[0]?.trae).toEqual([
      { derecho: "talento.publicaciones_al_mes", cuanto: 3 },
      { derecho: "identidad.integrantes_por_negocio", cuanto: 1 },
      { derecho: "talento.opciones_por_aviso", cuanto: 3 },
      { derecho: "talento.lecturas_al_dia", cuanto: 30 },
      { derecho: "talento.dias_publicado", cuanto: 30 },
    ]);
    expect(filas.map((p) => p.esDeFabrica)).toEqual([true, false, false]);
    // Su nombre está en el catálogo de textos.
    for (const p of filas) expect(todas()[p.clave], p.clave).toBeTruthy();
  });

  it("RF-TAL-62: nunca llega un precio ni un campo que no sea del plan", async () => {
    const [p] = await planes(await negocio(e));
    expect(Object.keys(p ?? {}).toSorted()).toEqual(
      ["codigo", "clave", "esDeFabrica", "esElSuyo", "trae", "valeHasta"].toSorted(),
    );
    const cuerpo = JSON.stringify(await planes(await negocio(e)));
    expect(cuerpo).not.toMatch(/S\/|precio|monto|moneda/i);
  });

  it("RF-TAL-62: el último día que vale es el del local, sin contar el instante en que termina", async () => {
    const g = await negocio(e);
    // Medianoche del 1 de febrero en Lima: el último día es el 31 de enero.
    await hasta(g, "2099-02-01T00:00:00-05:00");
    expect(await suyo(g)).toMatchObject([{ codigo: "contrata_seguido", valeHasta: "2099-01-31" }]);
    await e.dueno("update nucleo.establecimiento set zona_horaria = 'Pacific/Kiritimati'");
    expect(await suyo(g)).toMatchObject([{ valeHasta: "2099-02-01" }]);
    // Con otro local donde ese instante todavía es el día anterior, se dice el que llega antes.
    const segundo = await sumarLocal(g);
    await e.dueno(
      "update nucleo.establecimiento set zona_horaria = 'Pacific/Pago_Pago' where id = $1",
      [segundo],
    );
    expect(await suyo(g)).toMatchObject([{ valeHasta: "2099-01-31" }]);
  });

  it("RF-PLA-02: un derecho que cambia en la base se lee nuevo; uno que un plan no tiene no llega", async () => {
    const g = await negocio(e);
    await e.dueno(
      "update configuracion.derecho set valor = 5 where plan_codigo = 'gratis' and clave = 'talento.publicaciones_al_mes'",
    );
    await e.dueno(
      "update configuracion.derecho set estado = 'inactivo' where plan_codigo = 'gratis' and clave = 'talento.dias_publicado'",
    );
    const [gratis] = await suyo(g);
    expect(gratis?.trae[0]).toEqual({ derecho: "talento.publicaciones_al_mes", cuanto: 5 });
    expect(gratis?.trae.map((t) => t.derecho)).not.toContain("talento.dias_publicado");
  });

  it("RF-TAL-62, RF-TAL-47: pedir otro plan le llega a Coddvisor y no cambia el del negocio", async () => {
    const g = await negocio(e);
    await hasta(g, "2099-02-01T00:00:00-05:00");
    const antes = await planes(g);
    const r = await g.n.pedir("/api/talento/mensajes", {
      method: "POST",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        pais: "PE",
        asunto: "otro_plan",
        texto: "Me interesa el plan Varios locales.",
      }),
    });
    expect(r.status, await r.clone().text()).toBe(201);
    expect(await planes(g)).toEqual(antes);
    expect(antes.find((p) => p.esElSuyo)?.codigo).toBe("contrata_seguido");
  });

  it("RF-TAL-62: el plan de un negocio no cambia lo que ve otro", async () => {
    const uno = await negocio(e);
    const otro = await negocio(e);
    await conPlan(e, uno);
    expect((await suyo(uno)).map((p) => p.codigo)).toEqual(["varias_sedes"]);
    expect((await suyo(otro)).map((p) => p.codigo)).toEqual(["gratis"]);
  });
});

describe("RF-TAL-18: solo lo ve quien publica", () => {
  it("RF-TAL-62, RF-TAL-18: quien solo revisa recibe 403; un encargado de un local, los planes", async () => {
    const g = await negocio(e);
    const vendedor = await integrante(e, g, "vendedor");
    const r = await vendedor.n.pedir(RUTA);
    expect(r.status).toBe(403);
    expect((await problema(r)).clave).toBe("talento.errores.sin_permiso");

    await conPlan(e, g);
    const encargada = await invitada(e, g, "encargado", g.localId);
    expect((await suyo(encargada)).map((p) => p.codigo)).toEqual(["varias_sedes"]);
    expect((await cambiarSituacion(g, encargada.membresiaId, "suspender")).ok).toBe(true);
    expect((await encargada.n.pedir(RUTA)).status).toBe(404);
  });

  it("RF-TAL-18: sin sesión o desde otra página, 403; sin negocio, 404", async () => {
    const g = await negocio(e);
    expect((await new Navegador(e.app).pedir(RUTA)).status).toBe(403);
    expect((await g.n.pedir(RUTA, { headers: { "sec-fetch-site": "cross-site" } })).status).toBe(
      403,
    );
    expect((await (await entrar(e)).n.pedir(RUTA)).status).toBe(404);
  });
});
