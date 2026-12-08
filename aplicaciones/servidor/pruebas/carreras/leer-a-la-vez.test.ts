// RF-TAL-10: dos integrantes del mismo negocio abren a la vez dos
// postulaciones distintas con una sola lectura del día libre. El candado de
// las lecturas del negocio (empleo.lecturas|negocio) las pone en fila: una
// abre y la otra no recibe nada. La prueba toma antes el candado y lo suelta
// cuando las dos esperan. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  integrante,
  leer,
  negocio,
  PERFIL_COMPLETO,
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

describe("RF-TAL-10: dos lecturas a la vez", () => {
  it("RF-TAL-10: con una lectura libre en el día, de dos integrantes a la vez una lee y la otra no recibe nada", async () => {
    const duena = await negocio(t);
    const aviso = await avisoVisible(t, duena);
    const a = await postulada(t, await personaConPerfil(t), aviso);
    const b = await postulada(t, await personaConPerfil(t), aviso);
    const socio = await integrante(t, duena, "dueno");
    await t.dueno(
      "update configuracion.derecho set valor = 1 where plan_codigo = 'gratis' and clave = 'talento.lecturas_al_dia'",
    );

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.lecturas|${duena.negocioId}`}, 0))`;
    const ambas = Promise.all([leer(duena, a), leer(socio, b)]);
    await t.esperarEsperas(2);
    await candado`commit`;
    candado.release();
    const [r1, r2] = await ambas;

    expect([r1.status, r2.status].sort()).toEqual([200, 422]);
    const sinLeer = r1.status === 422 ? r1 : r2;
    const texto = await sinLeer.text();
    expect(texto).not.toContain(PERFIL_COMPLETO.nombre);
    expect(JSON.parse(texto)).toMatchObject({ clave: "talento.errores.sin_lecturas" });
    const [gastadas] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where negocio_id = $1 and gasta_cupo",
      [duena.negocioId],
    );
    expect(gastadas?.n).toBe(1);
  });
});
