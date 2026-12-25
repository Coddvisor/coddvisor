// RF-TAL-12: dos integrantes del mismo negocio responden a la vez la misma
// postulación, sobre la misma versión que leyeron. La fila trabada las pone en
// fila: la primera responde y la segunda recibe que otra persona del equipo
// ya respondió. La prueba traba antes la fila y la suelta cuando las dos
// esperan. Corre sobre la imagen de Supabase. Desde R41 (RF-TAL-49) también
// responden desde la lista: quien llegó segundo vuelve a leer y ve en qué etapa
// quedó.
import { PostulacionesPorEtapa, Seguimiento } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { seguimiento } from "../entrevistas-apoyo.ts";
import {
  avisoVisible,
  integrante,
  leer,
  negocio,
  personaConPerfil,
  postulada,
  problema,
  responder,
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

describe("RF-TAL-12: dos respuestas a la vez", () => {
  it("RF-TAL-12: de dos toques a la vez sobre la misma versión, uno responde y el otro sabe que ya se respondió", async () => {
    const duena = await negocio(t);
    const aviso = await avisoVisible(t, duena);
    const id = await postulada(t, await personaConPerfil(t), aviso);
    const socio = await integrante(t, duena, "dueno");
    const { version } = (await (await leer(duena, id)).json()) as { version: number };
    expect((await leer(socio, id)).status).toBe(200);

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${id} for update`;
    const ambas = Promise.all([
      responder(duena, id, "me_interesa", version),
      responder(socio, id, "para_la_proxima", version),
    ]);
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [r1, r2] = await ambas;

    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
    const segunda = r1.status === 409 ? r1 : r2;
    expect((await problema(segunda)).clave).toBe("talento.errores.postulacion_cambio");
    const eventos = await t.dueno<{ hacia: string }>(
      "select hacia from empleo.postulacion_evento where postulacion_id = $1 and quien = 'negocio'",
      [id],
    );
    expect(eventos).toHaveLength(1);
    const [fila] = await t.dueno<{ situacion: string }>(
      "select situacion from empleo.postulacion where id = $1",
      [id],
    );
    expect(fila?.situacion).toBe(eventos[0]?.hacia);
  });

  it("RF-TAL-49: dos que responden a la vez desde la lista: vale la primera, y la segunda lee en qué etapa quedó", async () => {
    const duena = await negocio(t);
    const aviso = await avisoVisible(t, duena);
    const id = await postulada(t, await personaConPerfil(t), aviso);
    const socio = await integrante(t, duena, "dueno");
    // Solo la abrió la dueña: el socio responde con lo que dice el seguimiento.
    expect((await leer(duena, id)).status).toBe(200);
    const seguir = async (g: typeof duena) =>
      Seguimiento.parse(await (await seguimiento(g, id)).json());
    const [vioLaDuena, vioElSocio] = [await seguir(duena), await seguir(socio)];
    expect(vioElSocio.version).toBe(vioLaDuena.version);

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${id} for update`;
    const ambas = Promise.all([
      responder(duena, id, "me_interesa", vioLaDuena.version),
      responder(socio, id, "para_la_proxima", vioElSocio.version),
    ]);
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [r1, r2] = await ambas;

    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
    const [perdio, segunda, quedo] =
      r1.status === 409
        ? ([duena, r1, "para_la_proxima"] as const)
        : ([socio, r2, "me_interesan"] as const);
    expect((await problema(segunda)).clave).toBe("talento.errores.postulacion_cambio");

    const r = await perdio.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones?por=etapa`);
    const { etapas } = PostulacionesPorEtapa.parse(await r.json());
    expect(
      etapas.filter((x) => x.cuantas > 0).map((x) => [x.etapa, x.postulaciones[0]?.id]),
    ).toEqual([[quedo, id]]);
    // Y con qué puede responder ahora, sobre la versión nueva, sin gastar lecturas.
    const ahora = await seguir(perdio);
    expect(ahora.version).toBeGreaterThan(vioElSocio.version);
    expect(ahora.abierta).toBe(true);
    const [vistas] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where postulacion_id = $1",
      [id],
    );
    expect(vistas?.n).toBe(1);
  });
});
